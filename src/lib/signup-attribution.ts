import { readChoice } from "@/lib/consent";

const ATTRIBUTION_KEY = "drivable.signup-attribution.v1";
const PENDING_KEY = "drivable.pending-registration.v1";

export type SignupAttribution = {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  fbclid: string | null;
  landingUrl: string | null;
};

export type PendingRegistration = {
  eventId: string;
  userId: string | null;
  createdAt: string | null;
};

export const emptySignupAttribution = (): SignupAttribution => ({
  utmSource: null,
  utmMedium: null,
  utmCampaign: null,
  utmContent: null,
  fbclid: null,
  landingUrl: null,
});

function clean(value: string | null, maxLength = 200): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed ? trimmed.slice(0, maxLength) : null;
}

export function safeSignupSourceUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return `${url.origin}${url.pathname}`;
  } catch {
    return null;
  }
}

export function attributionFromSearch(search: string, landingUrl: string): SignupAttribution | null {
  const params = new URLSearchParams(search);
  const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "fbclid"];
  if (!keys.some((key) => clean(params.get(key)))) return null;
  return {
    utmSource: clean(params.get("utm_source")),
    utmMedium: clean(params.get("utm_medium")),
    utmCampaign: clean(params.get("utm_campaign")),
    utmContent: clean(params.get("utm_content")),
    fbclid: clean(params.get("fbclid"), 300),
    landingUrl: safeSignupSourceUrl(landingUrl),
  };
}

export function metaFbcFromClick(fbclid: string | null, eventTime: number): string | null {
  const click = clean(fbclid, 300);
  if (!click || !Number.isInteger(eventTime) || eventTime < 0) return null;
  return `fb.1.${eventTime}.${click}`;
}

function readStoredAttribution(): SignupAttribution | null {
  try {
    const value = JSON.parse(localStorage.getItem(ATTRIBUTION_KEY) ?? "null") as Partial<SignupAttribution> | null;
    if (!value) return null;
    return {
      utmSource: clean(value.utmSource ?? null),
      utmMedium: clean(value.utmMedium ?? null),
      utmCampaign: clean(value.utmCampaign ?? null),
      utmContent: clean(value.utmContent ?? null),
      fbclid: clean(value.fbclid ?? null, 300),
      landingUrl: safeSignupSourceUrl(value.landingUrl ?? null),
    };
  } catch {
    return null;
  }
}

function writeStoredAttribution(value: SignupAttribution) {
  try {
    localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(value));
  } catch {
    // Sign-up still works when browser storage is unavailable.
  }
}

let consentPendingClick: string | null = null;

/** Saves campaign context locally. Meta click IDs persist only with Marketing consent. */
export function captureSignupAttribution() {
  if (typeof window === "undefined") return;
  const incoming = attributionFromSearch(window.location.search, window.location.href);
  const permission = readChoice("advertising");
  const existing = readStoredAttribution();

  if (permission !== "granted") {
    consentPendingClick = permission === null ? incoming?.fbclid ?? consentPendingClick : null;
    if (incoming) writeStoredAttribution({ ...incoming, fbclid: null });
    else if (existing?.fbclid) writeStoredAttribution({ ...existing, fbclid: null });
    return;
  }

  const click = incoming?.fbclid ?? consentPendingClick;
  if (incoming) {
    writeStoredAttribution({ ...incoming, fbclid: incoming.fbclid });
  } else if (click) {
    const base = existing ?? emptySignupAttribution();
    writeStoredAttribution({ ...base, fbclid: click });
  }
}

export function getSignupAttribution(): SignupAttribution {
  return readStoredAttribution() ?? emptySignupAttribution();
}

export function savePendingRegistration(value: PendingRegistration) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(value));
  } catch {
    // The direct server call still completes registration measurement.
  }
}

export function readPendingRegistration(): PendingRegistration | null {
  try {
    const value = JSON.parse(localStorage.getItem(PENDING_KEY) ?? "null") as Partial<PendingRegistration> | null;
    if (!value || typeof value.eventId !== "string") return null;
    return {
      eventId: value.eventId,
      userId: typeof value.userId === "string" ? value.userId : null,
      createdAt: typeof value.createdAt === "string" ? value.createdAt : null,
    };
  } catch {
    return null;
  }
}

export function clearPendingRegistration() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    // Storage cleanup is best-effort.
  }
}

export function marketingConsentGrantedAt(): string | null {
  if (readChoice("advertising") !== "granted") return null;
  try {
    const saved = JSON.parse(localStorage.getItem("cookie_consent_advertising") ?? "null") as { at?: number } | null;
    return typeof saved?.at === "number" ? new Date(saved.at).toISOString() : null;
  } catch {
    return null;
  }
}
