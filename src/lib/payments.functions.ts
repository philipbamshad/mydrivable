import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type Stripe from "stripe";
import { isCurrentProPrice } from "@/lib/order-confirmation";
import { PRO_PASS_PRICE_ID } from "@/lib/checkout";
import {
  type StripeEnv,
  createStripeClient,
  getStripeErrorMessage,
} from "@/lib/stripe.server";

type CheckoutSessionResult = { clientSecret: string } | { error: string };
type PortalSessionResult = { url: string } | { error: string };

async function resolveOrCreateCustomer(
  stripe: ReturnType<typeof createStripeClient>,
  options: { email?: string; userId?: string },
): Promise<string> {
  if (options.userId && !/^[a-zA-Z0-9_-]+$/.test(options.userId)) {
    throw new Error("Invalid userId");
  }
  if (options.userId) {
    const found = await stripe.customers.search({
      query: `metadata['userId']:'${options.userId}'`,
      limit: 1,
    });
    if (found.data.length) return found.data[0].id;
  }
  if (options.email) {
    const existing = await stripe.customers.list({ email: options.email, limit: 1 });
    if (existing.data.length) {
      const customer = existing.data[0];
      if (options.userId && customer.metadata?.userId !== options.userId) {
        await stripe.customers.update(customer.id, {
          metadata: { ...customer.metadata, userId: options.userId },
        });
      }
      return customer.id;
    }
  }
  const created = await stripe.customers.create({
    ...(options.email && { email: options.email }),
    ...(options.userId && { metadata: { userId: options.userId } }),
  });
  return created.id;
}

export const createCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: {
      priceId: string;
      returnUrl: string;
      environment: StripeEnv;
      meta?: { eventId: string; fbp?: string; fbc?: string; sourceUrl: string };
    }) => {
      const fb = z.string().max(200).regex(/^fb\.\d\.[\w.-]+$/).optional();
      return z.object({
        priceId: z.literal(PRO_PASS_PRICE_ID), returnUrl: z.string().url(), environment: z.enum(["sandbox", "live"]),
        // Present only when the visitor granted advertising consent.
        meta: z.object({ eventId: z.string().uuid(), fbp: fb, fbc: fb, sourceUrl: z.string().url().max(500) }).optional(),
      }).parse(data);
    },
  )
  .handler(async ({ data, context }): Promise<CheckoutSessionResult> => {
    try {
      const { userId, supabase } = context;
      const email = typeof context.claims.email === "string" ? context.claims.email : undefined;

      const stripe = createStripeClient(data.environment);

      const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
      if (!prices.data.length) throw new Error("Price not found");
      const stripePrice = prices.data[0];
      if (!isCurrentProPrice(stripePrice)) throw new Error("Pro Pass checkout requires the current $24.00 USD one-time price. Publish the updated Stripe catalog before accepting new payments.");

      const customerId = await resolveOrCreateCustomer(stripe, {
        email,
        userId,
      });

      const productId = typeof stripePrice.product === "string"
        ? stripePrice.product
        : stripePrice.product.id;
      const product = await stripe.products.retrieve(productId);

      // Technical fields only (no personal data), kept so the webhook can send a consented Purchase.
      const { getRequestHeader, getRequestIP } = await import("@tanstack/react-start/server");
      const metaCtx = data.meta && {
        ip: getRequestIP({ xForwardedFor: true }), userAgent: getRequestHeader("user-agent")?.slice(0, 450),
        fbp: data.meta.fbp, fbc: data.meta.fbc, sourceUrl: data.meta.sourceUrl,
      };
      const metaMetadata: Record<string, string> = metaCtx ? Object.fromEntries(Object.entries({
        meta_consent: "granted", meta_ip: metaCtx.ip, meta_ua: metaCtx.userAgent, meta_fbp: metaCtx.fbp, meta_fbc: metaCtx.fbc,
      }).filter((e): e is [string, string] => typeof e[1] === "string")) : {};

      const params: Stripe.Checkout.SessionCreateParams & { managed_payments: { enabled: boolean } } = {
        line_items: [{ price: stripePrice.id, quantity: 1 }],
        mode: "payment",
        ui_mode: "embedded_page",
        return_url: data.returnUrl,
        customer: customerId,
        metadata: {
          userId,
          priceId: data.priceId,
          productId: product.metadata?.lovable_external_id || productId,
          ...metaMetadata,
        },
        payment_intent_data: { description: product.name },
        managed_payments: { enabled: true },
      };
      const session = await stripe.checkout.sessions.create(params);
      if (data.meta && metaCtx) {
        const { buildMetaEvent, sendMetaEvent } = await import("@/lib/meta-capi.server");
        const { PRO_META } = await import("@/lib/meta-pixel-id");
        await sendMetaEvent(buildMetaEvent("InitiateCheckout", data.meta.eventId, metaCtx, { ...PRO_META }));
      }

      return { clientSecret: session.client_secret ?? "" };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

export const createPortalSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: { returnUrl?: string; environment: StripeEnv }) => data,
  )
  .handler(async ({ data, context }): Promise<PortalSessionResult> => {
    const { supabase, userId } = context;

    const { data: sub, error: subError } = await supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (subError || !sub?.stripe_customer_id) {
      return { error: "No subscription found" };
    }

    try {
      const stripe = createStripeClient(data.environment);
      const portal = await stripe.billingPortal.sessions.create({
        customer: sub.stripe_customer_id as string,
        ...(data.returnUrl && { return_url: data.returnUrl }),
      });
      return { url: portal.url };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

/** Confirms a finished Pro checkout with Stripe for the signed-in buyer; used to gate the Meta Purchase event. */
export const confirmCheckoutPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { sessionId: string; environment: StripeEnv }) =>
    z.object({ sessionId: z.string().regex(/^cs_[A-Za-z0-9_]+$/), environment: z.enum(["sandbox", "live"]) }).parse(data))
  .handler(async ({ data, context }): Promise<{ paid: boolean; pro: boolean } | { error: string }> => {
    try {
      const { isConfirmedPayment } = await import("@/lib/order-confirmation");
      const session = await createStripeClient(data.environment).checkout.sessions.retrieve(data.sessionId);
      const paid = session.metadata?.userId === context.userId
        && session.metadata?.priceId === PRO_PASS_PRICE_ID
        && isConfirmedPayment(session, data.environment);
      const { data: pro } = paid ? await context.supabase.rpc("has_pro_access", { p_user: context.userId }) : { data: false };
      return { paid, pro: paid && pro === true };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });
