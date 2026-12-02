export const ADS_RANGES = [7, 30, 90] as const;
export type AdsRange = (typeof ADS_RANGES)[number];

export type AdsMetrics = {
  impressions: number | null;
  reach: number | null;
  allClicks: number | null;
  clicks: number | null;
  landingPageViews: number | null;
  signups: number | null;
  purchases: number | null;
  spend: number | null;
};

export type DailyAdsPoint = AdsMetrics & {
  date: string;
  label: string;
};

export type CampaignAdsResult = AdsMetrics & {
  id: string;
  name: string;
  objective: string;
  status: string;
  effectiveStatus: string;
};

export type AdsDashboardData = {
  accountName: string;
  currency: string;
  timezone: string;
  range: AdsRange;
  start: string;
  end: string;
  fetchedAt: string;
  attribution: string;
  conversionGoal: string;
  summary: AdsMetrics;
  daily: DailyAdsPoint[];
  campaigns: CampaignAdsResult[];
  reportingNote: string;
};

export type MetaAction = { action_type?: string; value?: string | number };
export type MetaInsightRow = {
  date_start?: string;
  campaign_id?: string;
  impressions?: string | number;
  reach?: string | number;
  clicks?: string | number;
  inline_link_clicks?: string | number;
  spend?: string | number;
  actions?: MetaAction[];
};

const SIGNUP_ACTIONS = ["offsite_conversion.fb_pixel_complete_registration", "complete_registration"];
const PURCHASE_ACTIONS = ["offsite_conversion.fb_pixel_purchase", "purchase"];
const LANDING_PAGE_ACTIONS = ["landing_page_view"];

export function parseAdsRange(value: unknown): AdsRange {
  const number = Number(value);
  return ADS_RANGES.includes(number as AdsRange) ? (number as AdsRange) : 7;
}

export function actionValue(actions: MetaAction[] | undefined, candidates: string[]): number | null {
  if (!actions) return null;
  for (const candidate of candidates) {
    const match = actions.find((action) => action.action_type === candidate);
    if (match) return numeric(match.value);
  }
  return 0;
}

function numeric(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function addMetric(current: number | null, next: number | null): number | null {
  if (current === null && next === null) return null;
  return (current ?? 0) + (next ?? 0);
}

export function emptyMetrics(): AdsMetrics {
  return { impressions: 0, reach: 0, allClicks: 0, clicks: 0, landingPageViews: 0, signups: 0, purchases: 0, spend: 0 };
}

export function metricsFromInsight(row: MetaInsightRow | undefined, goalVerified = true): AdsMetrics {
  if (!row) return emptyMetrics();
  return {
    impressions: numeric(row.impressions),
    reach: numeric(row.reach),
    allClicks: numeric(row.clicks),
    clicks: numeric(row.inline_link_clicks),
    landingPageViews: actionValue(row.actions, LANDING_PAGE_ACTIONS),
    signups: goalVerified ? actionValue(row.actions, SIGNUP_ACTIONS) : null,
    purchases: goalVerified ? actionValue(row.actions, PURCHASE_ACTIONS) : null,
    spend: numeric(row.spend),
  };
}

export function totalMetrics(rows: MetaInsightRow[], goalVerified = true): AdsMetrics {
  if (rows.length === 0) return emptyMetrics();
  return rows.reduce<AdsMetrics>((total, row) => {
    const metrics = metricsFromInsight(row, goalVerified);
    return {
      impressions: addMetric(total.impressions, metrics.impressions),
      reach: addMetric(total.reach, metrics.reach),
      allClicks: addMetric(total.allClicks, metrics.allClicks),
      clicks: addMetric(total.clicks, metrics.clicks),
      landingPageViews: addMetric(total.landingPageViews, metrics.landingPageViews),
      signups: goalVerified ? addMetric(total.signups, metrics.signups) : null,
      purchases: goalVerified ? addMetric(total.purchases, metrics.purchases) : null,
      spend: addMetric(total.spend, metrics.spend),
    };
  }, emptyMetrics());
}

export function dailyMetrics(rows: MetaInsightRow[], goalVerified = true): DailyAdsPoint[] {
  return rows.map((row) => ({
    ...metricsFromInsight(row, goalVerified),
    date: row.date_start ?? "",
    label: formatShortDate(row.date_start ?? ""),
  }));
}

export function formatShortDate(date: string): string {
  const parsed = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!parsed) return date;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(Number(parsed[1]), Number(parsed[2]) - 1, Number(parsed[3]))));
}

export function dateWindow(days: AdsRange, now: Date, timezone: string): { start: string; end: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  const endDate = new Date(Date.UTC(year, month - 1, day));
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1));
  return { start: startDate.toISOString().slice(0, 10), end: endDate.toISOString().slice(0, 10) };
}

export function rate(numerator: number | null, denominator: number | null): number | null {
  if (numerator === null || denominator === null || denominator <= 0) return null;
  return (numerator / denominator) * 100;
}

export function cost(spend: number | null, results: number | null): number | null {
  if (spend === null || results === null || results <= 0) return null;
  return spend / results;
}

export function attributionLabel(spec: unknown): string {
  if (!Array.isArray(spec)) return "Attribution settings unavailable";
  const labels = spec.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const entry = item as { event_type?: string; window_days?: number };
    if (entry.event_type === "CLICK_THROUGH") return [`${entry.window_days ?? "?"}-day click`];
    if (entry.event_type === "VIEW_THROUGH") return [`${entry.window_days ?? "?"}-day view`];
    return [];
  });
  return labels.length ? labels.join(" · ") : "Attribution settings unavailable";
}
