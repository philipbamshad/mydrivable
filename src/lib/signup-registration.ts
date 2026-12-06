export type SignupEventState = {
  signup_event_id: string | null;
  signup_event_status: string;
};

export type RegistrationDecision = {
  registered: boolean;
  browserEvent: boolean;
  shouldSend: boolean;
  blocked: boolean;
};

/** One browser event per account; server retries retain the ID and never replay blocked events. */
export function registrationDecision(existing: SignupEventState | null, eventId: string, marketingConsent: boolean): RegistrationDecision {
  if (existing?.signup_event_id && existing.signup_event_id !== eventId) {
    return { registered: false, browserEvent: false, shouldSend: false, blocked: false };
  }
  if (existing?.signup_event_status === "sent" || existing?.signup_event_status === "consent_blocked") {
    return { registered: true, browserEvent: false, shouldSend: false, blocked: existing.signup_event_status === "consent_blocked" };
  }
  return {
    registered: true,
    browserEvent: !existing?.signup_event_id,
    shouldSend: marketingConsent,
    blocked: !marketingConsent,
  };
}
