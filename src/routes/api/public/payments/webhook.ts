import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { type StripeEnv, createStripeClient, verifyWebhook } from "@/lib/stripe.server";
import { isConfirmedPayment, orderConfirmationDetails } from "@/lib/order-confirmation";

let _supabase: ReturnType<typeof createClient<any>> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createClient<any>(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );
  }
  return _supabase;
}


function resolvePriceId(item: any): string {
  return (
    item?.price?.lookup_key ||
    item?.price?.metadata?.lovable_external_id ||
    item?.price?.id
  );
}

async function handleSubscriptionCreated(subscription: any, env: StripeEnv) {
  const userId = subscription.metadata?.userId;
  if (!userId) {
    console.error("No userId in subscription metadata");
    return;
  }

  const item = subscription.items?.data?.[0];
  const priceId = resolvePriceId(item);
  const productId = item?.price?.product;
  const periodStart = item?.current_period_start ?? subscription.current_period_start;
  const periodEnd = item?.current_period_end ?? subscription.current_period_end;

  await getSupabase().from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: subscription.customer,
      product_id: productId,
      price_id: priceId,
      status: subscription.status,
      current_period_start: periodStart
        ? new Date(periodStart * 1000).toISOString()
        : null,
      current_period_end: periodEnd
        ? new Date(periodEnd * 1000).toISOString()
        : null,
      environment: env,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "stripe_subscription_id" },
  );
}

async function handleSubscriptionUpdated(subscription: any, env: StripeEnv) {
  const item = subscription.items?.data?.[0];
  const priceId = resolvePriceId(item);
  const productId = item?.price?.product;
  const periodStart = item?.current_period_start ?? subscription.current_period_start;
  const periodEnd = item?.current_period_end ?? subscription.current_period_end;

  await getSupabase()
    .from("subscriptions")
    .update({
      status: subscription.status,
      product_id: productId,
      price_id: priceId,
      current_period_start: periodStart
        ? new Date(periodStart * 1000).toISOString()
        : null,
      current_period_end: periodEnd
        ? new Date(periodEnd * 1000).toISOString()
        : null,
      cancel_at_period_end: subscription.cancel_at_period_end || false,
      updated_at: new Date().toISOString(),
    })
    .eq("stripe_subscription_id", subscription.id)
    .eq("environment", env);
}

async function handleSubscriptionDeleted(subscription: any, env: StripeEnv) {
  await getSupabase()
    .from("subscriptions")
    .update({
      status: "canceled",
      updated_at: new Date().toISOString(),
    })
    .eq("stripe_subscription_id", subscription.id)
    .eq("environment", env);
}

async function handleCheckoutSessionCompleted(session: any, env: StripeEnv) {
  // Only handle one-time payment sessions here. Subscription sessions
  // are covered by customer.subscription.* events.
  if (!isConfirmedPayment(session, env)) return;
  const userId = session.metadata?.userId;
  if (!userId) {
    console.error("No userId in checkout session metadata");
    return;
  }
  const priceId = session.metadata?.priceId || "pro_pass_lifetime_9";
  const productId = session.metadata?.productId || "pro_pass";
  const { error: upgradeError } = await getSupabase().from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_subscription_id: session.id,
      stripe_customer_id: session.customer,
      product_id: productId,
      price_id: priceId,
      status: "active",
      current_period_start: new Date().toISOString(),
      current_period_end: null,
      cancel_at_period_end: false,
      environment: env,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "stripe_subscription_id" },
  );
  if (upgradeError) throw upgradeError;

  // Server Purchase, deduplicated with the browser pixel by the checkout session ID.
  // Sent only when the buyer granted advertising consent at checkout; no personal data.
  if (session.metadata?.meta_consent === "granted") {
    const { buildMetaEvent, sendMetaEvent } = await import("@/lib/meta-capi.server");
    const { PRO_META } = await import("@/lib/meta-pixel-id");
    const m = session.metadata;
    await sendMetaEvent(buildMetaEvent("Purchase", session.id, {
      ip: m.meta_ip, userAgent: m.meta_ua, fbp: m.meta_fbp, fbc: m.meta_fbc, sourceUrl: "https://mydrivable.com/checkout/return",
    }, { ...PRO_META }, typeof session.created === "number" ? Math.max(session.created, Math.floor(Date.now() / 1000) - 6 * 86400) : undefined));
  }

  // Fire the Pro Pass order confirmation email once the profile is upgraded.
  try {
    const stripe = createStripeClient(env);
    const intentId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
    if (!intentId) throw new Error('Paid checkout has no payment intent');
    const intent = await stripe.paymentIntents.retrieve(intentId, { expand: ['latest_charge'] });
    if (intent.status !== 'succeeded') return;
    const charge = typeof intent.latest_charge === 'string'
      ? await stripe.charges.retrieve(intent.latest_charge)
      : intent.latest_charge;
    if (!charge || !charge.paid) throw new Error('Payment has no successful charge');
    const supabase = getSupabase();
    const { data: userLookup } = await supabase.auth.admin.getUserById(userId);
    const email =
      session.customer_details?.email ||
      session.customer_email ||
      userLookup?.user?.email;
    if (!email) {
      console.warn("No email available for Pro Pass confirmation", { userId });
      return;
    }
    const meta = (userLookup?.user?.user_metadata ?? {}) as Record<string, any>;
    const name =
      meta.full_name || meta.name || meta.first_name || email.split("@")[0];

    const { sendLoggedTemplateEmail } = await import(
      "@/lib/email/send-transactional.server"
    );
    await sendLoggedTemplateEmail({
      templateName: "order-confirmation",
      recipientEmail: email,
      idempotencyKey: `order-confirmation-${session.id}`,
      templateData: {
        name,
        appUrl: "https://mydrivable.com/app",
        ...orderConfirmationDetails(session, charge),
      },
    });
  } catch (err) {
    console.error("Failed to send Pro Pass confirmation email", err);
  }
}

async function handleWebhook(req: Request, env: StripeEnv) {
  const event = await verifyWebhook(req, env);

  switch (event.type) {
    case "customer.subscription.created":
      await handleSubscriptionCreated(event.data.object, env);
      break;
    case "customer.subscription.updated":
      await handleSubscriptionUpdated(event.data.object, env);
      break;
    case "customer.subscription.deleted":
      await handleSubscriptionDeleted(event.data.object, env);
      break;
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await handleCheckoutSessionCompleted(event.data.object, env);
      break;
    case "payment_intent.succeeded": {
      // Direct Stripe payments use the same confirmed fulfillment path. Checkout
      // intents carry no order metadata, so their checkout event remains owner.
      const intent = event.data.object;
      if (intent.metadata?.priceId !== 'pro_pass_lifetime_9' || !intent.metadata?.userId) break;
      await handleCheckoutSessionCompleted({
        id: intent.id, mode: 'payment', payment_status: 'paid',
        livemode: intent.livemode, customer: intent.customer,
        payment_intent: intent.id, metadata: intent.metadata,
        amount_total: intent.amount_received, currency: intent.currency,
        created: intent.created,
      }, env);
      break;
    }
    default:
      console.log("Unhandled event:", event.type);
  }
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live") {
          console.error("Webhook received with invalid env:", rawEnv);
          return Response.json({ received: true, ignored: "invalid env" });
        }
        const env: StripeEnv = rawEnv;
        try {
          await handleWebhook(request, env);
          return Response.json({ received: true });
        } catch (e) {
          console.error("Webhook error:", e);
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});
