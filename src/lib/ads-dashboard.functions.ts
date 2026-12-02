import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  attributionLabel,
  dailyMetrics,
  dateWindow,
  metricsFromInsight,
  totalMetrics,
  type AdsDashboardData,
  type CampaignAdsResult,
  type MetaInsightRow,
} from "./ads-dashboard";

const ACCOUNT_ID = "1656387789552214";
const ACCOUNT_NAME = "Drivable";
const GRAPH_VERSION = "v26.0";
const FIELDS = "date_start,impressions,reach,clicks,inline_link_clicks,spend,actions";

type GraphResponse = {
  data?: unknown[];
  paging?: { cursors?: { after?: string } };
  [key: string]: unknown;
};

type GatewayCredentials = { gatewayKey: string; connectionKey: string };

async function graphRequest(credentials: GatewayCredentials, path: string, params: Record<string, string> = {}): Promise<GraphResponse> {
  const { gatewayKey, connectionKey } = credentials;
  const url = new URL(`https://connector-gateway.lovable.dev/meta_ads/${GRAPH_VERSION}/${path}`);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${gatewayKey}`, "X-Connection-Api-Key": connectionKey },
  });
  const body = await response.text();
  if (!response.ok) {
    console.error(`Meta dashboard request failed [${response.status}]: ${body}`);
    throw new Error(`Meta could not load this report (${response.status}). Please try again.`);
  }
  return JSON.parse(body) as GraphResponse;
}

async function graphList(credentials: GatewayCredentials, path: string, params: Record<string, string> = {}): Promise<unknown[]> {
  const rows: unknown[] = [];
  let after: string | undefined;
  for (let page = 0; page < 10; page += 1) {
    const response: GraphResponse = await graphRequest(credentials, path, { ...params, ...(after ? { after } : {}) });
    rows.push(...(response.data ?? []));
    after = response.paging?.cursors?.after;
    if (!after) return rows;
  }
  throw new Error("This report has too many pages to load safely. Please contact support.");
}

export const getAdsDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]) }))
  .handler(async ({ data, context }): Promise<AdsDashboardData> => {
    const { data: admin } = await context.supabase.rpc("is_admin");
    if (admin !== true) throw new Error("Forbidden");

    const gatewayKey = process.env["LOVABLE_API_KEY"];
    const connectionKey = process.env["META_ADS_API_KEY"];
    if (!gatewayKey || !connectionKey) throw new Error("Meta Ads is not connected to this app.");
    const credentials = { gatewayKey, connectionKey };

    const account = await graphRequest(credentials, `act_${ACCOUNT_ID}`, { fields: "currency,timezone_name" });
    const currency = typeof account.currency === "string" ? account.currency : "USD";
    const timezone = typeof account.timezone_name === "string" ? account.timezone_name : "America/Los_Angeles";
    const window = dateWindow(data.days, new Date(), timezone);
    const timeRange = JSON.stringify({ since: window.start, until: window.end });

    const [campaignRows, adsetRows, summaryRows, dailyRows, campaignInsights] = await Promise.all([
      graphList(credentials, `act_${ACCOUNT_ID}/campaigns`, {
        fields: "id,name,objective,status,effective_status",
        limit: "100",
        filtering: JSON.stringify([{ field: "effective_status", operator: "IN", value: ["ACTIVE", "PAUSED", "PENDING", "IN_PROCESS", "WITH_ISSUES"] }]),
      }),
      graphList(credentials, `act_${ACCOUNT_ID}/adsets`, {
        fields: "id,campaign_id,optimization_goal,promoted_object,attribution_spec",
        limit: "100",
      }),
      graphList(credentials, `act_${ACCOUNT_ID}/insights`, {
        fields: FIELDS,
        time_range: timeRange,
        level: "account",
        limit: "500",
      }),
      graphList(credentials, `act_${ACCOUNT_ID}/insights`, {
        fields: FIELDS,
        time_range: timeRange,
        time_increment: "1",
        level: "account",
        limit: "500",
      }),
      graphList(credentials, `act_${ACCOUNT_ID}/insights`, {
        fields: `campaign_id,${FIELDS}`,
        time_range: timeRange,
        level: "campaign",
        limit: "500",
      }),
    ]);

    const adsets = adsetRows as Array<{
      campaign_id?: string;
      optimization_goal?: string;
      promoted_object?: { custom_event_type?: string; custom_conversion_id?: string };
      attribution_spec?: unknown;
    }>;
    const goalVerified = adsets.length > 0 && adsets.every((adset) =>
      adset.optimization_goal === "OFFSITE_CONVERSIONS" &&
      adset.promoted_object?.custom_event_type === "COMPLETE_REGISTRATION" &&
      !adset.promoted_object.custom_conversion_id
    );
    const conversionGoal = goalVerified
      ? "Sign-ups (CompleteRegistration)"
      : "Mixed or unverified goals — conversion totals unavailable";
    const typedSummary = summaryRows as MetaInsightRow[];
    const typedDaily = dailyRows as MetaInsightRow[];
    const typedCampaignInsights = campaignInsights as MetaInsightRow[];
    const campaigns = campaignRows as Array<{
      id: string;
      name?: string;
      objective?: string;
      status?: string;
      effective_status?: string;
    }>;
    const campaignResults: CampaignAdsResult[] = campaigns.map((campaign) => {
      const rows = typedCampaignInsights.filter((row) => row.campaign_id === campaign.id);
      const campaignAdsets = adsets.filter((adset) => adset.campaign_id === campaign.id);
      const campaignGoalVerified = campaignAdsets.length > 0 && campaignAdsets.every((adset) =>
        adset.optimization_goal === "OFFSITE_CONVERSIONS" &&
        adset.promoted_object?.custom_event_type === "COMPLETE_REGISTRATION" &&
        !adset.promoted_object.custom_conversion_id
      );
      return {
        ...totalMetrics(rows, campaignGoalVerified),
        id: campaign.id,
        name: campaign.name ?? "Untitled campaign",
        objective: campaign.objective ?? "Unknown",
        status: campaign.status ?? "UNKNOWN",
        effectiveStatus: campaign.effective_status ?? "UNKNOWN",
      };
    });

    return {
      accountName: ACCOUNT_NAME,
      currency,
      timezone,
      range: data.days,
      ...window,
      fetchedAt: new Date().toISOString(),
      attribution: attributionLabel(adsets[0]?.attribution_spec),
      conversionGoal,
      summary: totalMetrics(typedSummary, goalVerified),
      daily: dailyMetrics(typedDaily, goalVerified),
      campaigns: campaignResults,
      reportingNote: "Meta-attributed results use the ad account’s attribution settings and calendar days. Sign-ups and purchases can overlap with other observed events and are not added together. This is not a deduplicated funnel of individual people.",
    };
  });
