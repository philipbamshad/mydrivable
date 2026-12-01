import { META_PIXEL_ID } from "@/lib/meta-pixel-id";

/** Technical, non-personal fields only: no email, name, phone, age or user ID ever reaches Meta. */
export type MetaTechContext = { ip?: string; userAgent?: string; fbp?: string; fbc?: string; sourceUrl?: string };

export function buildMetaEvent(name: string, eventId: string, ctx: MetaTechContext, customData: Record<string, string | number | boolean>, eventTime = Math.floor(Date.now() / 1000)) {
  const user_data: Record<string, string> = {};
  if (ctx.ip) user_data.client_ip_address = ctx.ip;
  if (ctx.userAgent) user_data.client_user_agent = ctx.userAgent;
  if (ctx.fbp) user_data.fbp = ctx.fbp;
  if (ctx.fbc) user_data.fbc = ctx.fbc;
  return {
    event_name: name,
    event_time: eventTime,
    event_id: eventId,
    action_source: "website",
    ...(ctx.sourceUrl && { event_source_url: ctx.sourceUrl }),
    user_data,
    custom_data: customData,
  };
}

/** Sends one event through the Meta connector; failures are logged, never thrown into payment/sign-up flows. */
export async function sendMetaEvent(event: ReturnType<typeof buildMetaEvent>) {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const metaKey = process.env.META_ADS_API_KEY;
  if (!lovableKey || !metaKey) { console.error("Meta Conversions API credentials missing"); return false; }
  if (!event.user_data.client_user_agent) return false; // Meta requires it for website events.
  const testCode = process.env.META_TEST_EVENT_CODE;
  try {
    const res = await fetch(`https://connector-gateway.lovable.dev/meta_ads/v26.0/${META_PIXEL_ID}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": metaKey },
      body: JSON.stringify({ data: [event], partner_agent: "lovable", ...(testCode && { test_event_code: testCode }) }),
    });
    if (!res.ok) { console.error(`Meta CAPI ${event.event_name} failed [${res.status}]: ${await res.text()}`); return false; }
    return true;
  } catch (e) {
    console.error("Meta CAPI request error:", e);
    return false;
  }
}
