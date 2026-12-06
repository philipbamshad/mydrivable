import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildMetaEvent, sendMetaEvent } from "./meta-capi.server";
import { metaFbcFromClick, safeSignupSourceUrl, type SignupAttribution } from "./signup-attribution";
import { registrationDecision } from "./signup-registration";

export type RegistrationInput = {
  eventId: string;
  attribution: SignupAttribution;
  fbp?: string;
  fbc?: string;
  sourceUrl: string;
  marketingConsent: boolean;
  consentGrantedAt: string | null;
};

export type VerifiedSignupUser = { id: string; created_at: string };

/** Persists the account outcome before sending; Meta receives no account ID or personal details. */
export async function finalizeSignupRegistration(
  admin: SupabaseClient<Database>,
  user: VerifiedSignupUser,
  data: RegistrationInput,
  technical: { ip?: string; userAgent?: string },
) {
  const { data: existing, error: readError } = await admin
    .from("user_profiles")
    .select("signup_event_id,signup_event_status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (readError) throw readError;

  const decision = registrationDecision(existing, data.eventId, data.marketingConsent);
  if (!decision.registered) return { registered: false, browserEvent: false, serverSent: false };
  if (!decision.browserEvent && !decision.shouldSend) {
    return { registered: true, browserEvent: false, serverSent: existing?.signup_event_status === "sent" };
  }

  const attribution = {
    ...data.attribution,
    fbclid: data.marketingConsent ? data.attribution.fbclid : null,
    landingUrl: safeSignupSourceUrl(data.attribution.landingUrl),
  };
  const status = decision.blocked ? "consent_blocked" : "pending";
  const { error: saveError } = await admin.from("user_profiles").upsert({
    user_id: user.id,
    signup_utm_source: attribution.utmSource,
    signup_utm_medium: attribution.utmMedium,
    signup_utm_campaign: attribution.utmCampaign,
    signup_utm_content: attribution.utmContent,
    signup_fbclid: attribution.fbclid,
    signup_created_at: user.created_at,
    signup_event_id: data.eventId,
    signup_event_status: status,
    signup_consent_granted_at: data.marketingConsent ? data.consentGrantedAt ?? new Date().toISOString() : null,
  }, { onConflict: "user_id" });
  if (saveError) throw saveError;

  if (!decision.shouldSend) return { registered: true, browserEvent: decision.browserEvent, serverSent: false };

  const eventTime = Math.floor(Date.parse(user.created_at) / 1000);
  const event = buildMetaEvent("CompleteRegistration", data.eventId, {
    ip: technical.ip,
    userAgent: technical.userAgent,
    fbp: data.fbp,
    fbc: metaFbcFromClick(attribution.fbclid, eventTime) ?? data.fbc,
    sourceUrl: attribution.landingUrl ?? safeSignupSourceUrl(data.sourceUrl) ?? undefined,
  }, { content_name: "signup", status: true }, eventTime);
  const serverSent = await sendMetaEvent(event);
  if (serverSent) {
    const { error: sentError } = await admin.from("user_profiles").update({
      signup_event_status: "sent",
      signup_event_sent_at: new Date().toISOString(),
    }).eq("user_id", user.id).eq("signup_event_id", data.eventId);
    if (sentError) console.error("Signup Meta event sent but its receipt state could not be saved", sentError);
  }
  return { registered: true, browserEvent: decision.browserEvent, serverSent };
}
