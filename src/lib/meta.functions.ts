import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { finalizeSignupRegistration } from "./signup-registration.server";

const cookie = z.string().max(300).regex(/^fb\.\d\.[\w.-]+$/).optional();
const attribution = z.object({
  utmSource: z.string().max(200).nullable(),
  utmMedium: z.string().max(200).nullable(),
  utmCampaign: z.string().max(200).nullable(),
  utmContent: z.string().max(200).nullable(),
  fbclid: z.string().max(300).nullable(),
  landingUrl: z.string().url().max(500).nullable(),
});
const registrationFields = {
  eventId: z.string().uuid(),
  attribution,
  fbp: cookie,
  fbc: cookie,
  sourceUrl: z.string().url().max(500),
  marketingConsent: z.boolean(),
  consentGrantedAt: z.string().datetime().nullable(),
};
const registrationInput = z.object(registrationFields);

function technicalContext() {
  return { ip: getRequestIP({ xForwardedFor: true }), userAgent: getRequestHeader("user-agent") };
}

/** Email signup: the random event ID saved in Auth metadata verifies this session-less callback. */
export const trackRegistrationServer = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({
    ...registrationFields,
    userId: z.string().uuid(),
    createdAt: z.string().datetime(),
  }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: lookup, error } = await supabaseAdmin.auth.admin.getUserById(data.userId);
    if (error || !lookup.user) return { registered: false, browserEvent: false, serverSent: false };
    const user = lookup.user;
    const metadata = user.user_metadata as { signup_event_id?: unknown };
    if (metadata.signup_event_id !== data.eventId || Date.parse(user.created_at) !== Date.parse(data.createdAt)) {
      return { registered: false, browserEvent: false, serverSent: false };
    }
    return finalizeSignupRegistration(supabaseAdmin, user, data, technicalContext());
  });

/** Google callback and email-confirmation recovery require a verified signed-in account. */
export const completeRegistrationServer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => registrationInput.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: lookup, error } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    if (error || !lookup.user) return { registered: false, browserEvent: false, serverSent: false };
    const user = lookup.user;
    const metadata = user.user_metadata as { signup_event_id?: unknown };
    const age = Date.now() - Date.parse(user.created_at);
    const isRecentOAuthAccount = age >= -5 * 60_000 && age <= 15 * 60_000;
    if (!isRecentOAuthAccount && metadata.signup_event_id !== data.eventId) {
      return { registered: false, browserEvent: false, serverSent: false };
    }
    return finalizeSignupRegistration(supabaseAdmin, user, data, technicalContext());
  });
