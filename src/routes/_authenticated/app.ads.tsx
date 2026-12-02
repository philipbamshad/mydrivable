import { createFileRoute, Link, redirect, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowUpRight, CheckCircle2, CircleDollarSign, Eye, MousePointerClick, RefreshCw, ShoppingBag, UserPlus } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageShell } from "@/components/dashboard/PageShell";
import { getAdminStatus } from "@/lib/email-prefs.functions";
import { getAdsDashboard } from "@/lib/ads-dashboard.functions";
import { ADS_RANGES, cost, parseAdsRange, rate, type AdsDashboardData, type AdsMetrics, type AdsRange } from "@/lib/ads-dashboard";
import { cn } from "@/lib/utils";

const dashboardQuery = (days: AdsRange) => queryOptions({
  queryKey: ["owner-ads-dashboard", days],
  queryFn: () => getAdsDashboard({ data: { days } }),
  staleTime: 15 * 60 * 1000,
  gcTime: 30 * 60 * 1000,
  retry: 1,
});

export const Route = createFileRoute("/_authenticated/app/ads")({
  validateSearch: (search: Record<string, unknown>) => ({ days: parseAdsRange(search.days) }),
  loaderDeps: ({ search }: { search: { days: AdsRange } }) => ({ days: search.days }),
  beforeLoad: async () => {
    const { admin } = await getAdminStatus();
    if (!admin) throw redirect({ to: "/app" });
  },
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(dashboardQuery(deps.days)),
  head: () => ({ meta: [
    { title: "Ads Dashboard · Drivable" },
    { name: "description", content: "Private Drivable ads performance from first impression to conversion." },
    { property: "og:title", content: "Ads Dashboard · Drivable" },
    { property: "og:description", content: "Private Drivable ads performance from first impression to conversion." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: AdsDashboardPage,
  errorComponent: AdsDashboardError,
  notFoundComponent: () => <PageShell title="Ads Dashboard"><p>Dashboard not found.</p></PageShell>,
});

function AdsDashboardError({ error }: ErrorComponentProps) {
  const router = useRouter();
  return <PageShell title="Ads Dashboard">
    <Card className="p-6" role="alert">
      <h2 className="font-semibold">We couldn’t load your ads report</h2>
      <p className="mt-2 text-sm text-muted-foreground">{error instanceof Error && error.message ? error.message : "Meta reporting is temporarily unavailable."}</p>
      <Button className="mt-5" onClick={() => void router.invalidate({ sync: true })}>Try again</Button>
    </Card>
  </PageShell>;
}

const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
function number(value: number | null) { return value === null ? "Unavailable" : integer.format(value); }
function money(value: number | null, currency = "USD") {
  if (value === null) return "Unavailable";
  return new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: 2 }).format(value);
}
function percent(value: number | null) { return value === null ? "—" : `${value.toFixed(2)}%`; }
function longDate(date: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

function MetricCard({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: typeof Eye }) {
  return <Card className="min-w-0 p-4 shadow-none md:p-5">
    <div className="flex items-center justify-between gap-3">
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
    </div>
    <p className="mt-4 truncate font-display text-2xl font-bold tabular-nums tracking-tight md:text-[28px]" title={value}>{value}</p>
    <p className="mt-1 text-xs leading-5 text-muted-foreground">{detail}</p>
  </Card>;
}

function Funnel({ data }: { data: AdsDashboardData }) {
  const metrics = data.summary;
  const steps = [
    { label: "Impressions", value: metrics.impressions, note: "Times ads were shown" },
    { label: "Destination clicks", value: metrics.clicks, note: `${percent(rate(metrics.clicks, metrics.impressions))} of impressions` },
    { label: "Landing page views", value: metrics.landingPageViews, note: `${percent(rate(metrics.landingPageViews, metrics.clicks))} of destination clicks` },
    { label: "Sign-ups", value: metrics.signups, note: `${percent(rate(metrics.signups, metrics.landingPageViews))} of landing page views` },
    { label: "Purchases", value: metrics.purchases, note: `${percent(rate(metrics.purchases, metrics.signups))} of sign-ups` },
  ];
  return <Card className="p-5 shadow-none md:p-6">
    <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
      <div><h2 className="font-display text-lg font-semibold">Your ads journey</h2><p className="mt-1 text-sm text-muted-foreground">From first impression to Meta-attributed conversion</p></div>
      <p className="text-xs text-muted-foreground">{data.attribution}</p>
    </div>
    <ol className="mt-6 grid gap-3 md:grid-cols-5 md:gap-0">
      {steps.map((step, index) => <li key={step.label} className="relative flex items-center gap-4 rounded-xl bg-secondary/70 p-4 md:mx-1 md:block md:min-h-36 md:bg-transparent md:p-3">
        {index < steps.length - 1 && <span className="absolute -bottom-3 left-7 h-3 w-px bg-border md:-right-1 md:bottom-auto md:left-auto md:top-7 md:h-px md:w-3" aria-hidden />}
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{index + 1}</span>
        <div className="min-w-0 md:mt-4">
          <p className="text-xs font-medium text-muted-foreground">{step.label}</p>
          <p className="mt-1 font-display text-xl font-bold tabular-nums">{number(step.value)}</p>
          <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{step.note}</p>
        </div>
      </li>)}
    </ol>
  </Card>;
}

function PerformanceChart({ data }: { data: AdsDashboardData }) {
  if (data.daily.length === 0) return <Card className="flex min-h-72 flex-col items-center justify-center p-6 text-center shadow-none">
    <h2 className="font-display text-lg font-semibold">No delivery in this period</h2>
    <p className="mt-2 max-w-md text-sm text-muted-foreground">Try a longer date range or check back after your ads have started delivering.</p>
  </Card>;
  return <Card className="min-w-0 p-5 shadow-none md:p-6">
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div><h2 className="font-display text-lg font-semibold">Daily performance</h2><p className="mt-1 text-sm text-muted-foreground">Spend and Meta-attributed sign-ups by account-local day</p></div>
      <div className="flex gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-chart-1" />Spend</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-chart-4" />Sign-ups</span></div>
    </div>
    <div className="mt-5 h-72 w-full" role="img" aria-label="Daily spend and sign-up chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data.daily} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} dy={8} minTickGap={22} />
          <YAxis yAxisId="spend" axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(value: number) => `$${value}`} />
          <YAxis yAxisId="signups" orientation="right" hide />
          <Tooltip content={<ChartTooltip currency={data.currency} />} cursor={{ stroke: "var(--border)" }} />
          <Area yAxisId="spend" type="monotone" dataKey="spend" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.08} strokeWidth={2} connectNulls />
          <Area yAxisId="signups" type="monotone" dataKey="signups" stroke="var(--chart-4)" fill="var(--chart-4)" fillOpacity={0.05} strokeWidth={2} connectNulls />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  </Card>;
}

type TooltipEntry = { dataKey?: string | number; value?: number | string; payload?: { label?: string } };
function ChartTooltip({ active, payload, label, currency }: { active?: boolean; payload?: TooltipEntry[]; label?: string; currency: string }) {
  if (!active || !payload?.length) return null;
  return <div className="rounded-xl border bg-popover p-3 text-xs shadow-lg">
    <p className="font-semibold text-popover-foreground">{label}</p>
    {payload.map((entry) => <p key={String(entry.dataKey)} className="mt-1.5 text-muted-foreground">
      {entry.dataKey === "spend" ? "Spend" : "Sign-ups"}: <span className="font-medium text-popover-foreground">{entry.dataKey === "spend" ? money(Number(entry.value), currency) : number(Number(entry.value))}</span>
    </p>)}
  </div>;
}

function CampaignTable({ data }: { data: AdsDashboardData }) {
  return <Card className="overflow-hidden shadow-none">
    <div className="p-5 md:p-6"><h2 className="font-display text-lg font-semibold">Campaign results</h2><p className="mt-1 text-sm text-muted-foreground">Read-only performance for the selected period</p></div>
    {data.campaigns.length === 0 ? <p className="px-5 pb-6 text-sm text-muted-foreground">No current campaigns were returned by Meta.</p> : <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead className="border-y bg-secondary/60 text-xs text-muted-foreground"><tr><th className="px-5 py-3 font-medium">Campaign</th><th className="px-3 py-3 font-medium">Delivery</th><th className="px-3 py-3 text-right font-medium">Spend</th><th className="px-3 py-3 text-right font-medium">Impressions</th><th className="px-3 py-3 text-right font-medium">Clicks</th><th className="px-3 py-3 text-right font-medium">Sign-ups</th><th className="px-3 py-3 text-right font-medium">Purchases</th><th className="px-5 py-3 text-right font-medium">Cost / sign-up</th></tr></thead>
        <tbody>{data.campaigns.map((campaign) => <tr key={campaign.id} className="border-b last:border-0">
          <td className="max-w-64 px-5 py-4"><p className="truncate font-medium" title={campaign.name}>{campaign.name}</p><p className="mt-1 text-xs text-muted-foreground">{campaign.objective.replaceAll("OUTCOME_", "").replaceAll("_", " ").toLowerCase()}</p></td>
          <td className="px-3 py-4"><span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", campaign.effectiveStatus === "ACTIVE" ? "bg-marketing-green/10 text-marketing-green" : "bg-secondary text-muted-foreground")}><span className="h-1.5 w-1.5 rounded-full bg-current" />{campaign.effectiveStatus.replaceAll("_", " ").toLowerCase()}</span></td>
          <td className="px-3 py-4 text-right tabular-nums">{money(campaign.spend, data.currency)}</td>
          <td className="px-3 py-4 text-right tabular-nums">{number(campaign.impressions)}</td>
          <td className="px-3 py-4 text-right tabular-nums">{number(campaign.clicks)}</td>
          <td className="px-3 py-4 text-right tabular-nums">{number(campaign.signups)}</td>
          <td className="px-3 py-4 text-right tabular-nums">{number(campaign.purchases)}</td>
          <td className="px-5 py-4 text-right tabular-nums">{money(cost(campaign.spend, campaign.signups), data.currency)}</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </Card>;
}

function AdsDashboardPage() {
  const { days } = Route.useSearch();
  const navigate = Route.useNavigate();
  const fetchDashboard = useServerFn(getAdsDashboard);
  const query = useSuspenseQuery({ ...dashboardQuery(days), queryFn: () => fetchDashboard({ data: { days } }) });
  const data = query.data;
  const metrics: AdsMetrics = data.summary;
  const cards = [
    { label: "Spend", value: money(metrics.spend, data.currency), detail: `${money(cost(metrics.spend, metrics.signups), data.currency)} per sign-up`, icon: CircleDollarSign },
    { label: "Impressions", value: number(metrics.impressions), detail: `${number(metrics.reach)} people reached`, icon: Eye },
    { label: "Destination clicks", value: number(metrics.clicks), detail: `${percent(rate(metrics.clicks, metrics.impressions))} click-through rate`, icon: MousePointerClick },
    { label: "Sign-ups", value: number(metrics.signups), detail: data.conversionGoal, icon: UserPlus },
    { label: "Purchases", value: number(metrics.purchases), detail: `${money(cost(metrics.spend, metrics.purchases), data.currency)} cost per purchase`, icon: ShoppingBag },
  ];
  const updated = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(data.fetchedAt));
  return <PageShell title="Ads Dashboard" headerClassName="pl-12 md:pl-0" headerRight={<Button asChild variant="ghost" size="sm" className="gap-1.5"><Link to="/app/admin"><ArrowLeft className="h-4 w-4" />Admin</Link></Button>}>
    <div className="space-y-5">
      <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground"><CheckCircle2 className="h-4 w-4" /></span><div><p className="font-medium">Meta · {data.accountName}</p><p className="text-xs text-muted-foreground">Read-only owner dashboard</p></div></div><p className="mt-3 text-xs text-muted-foreground">{longDate(data.start)} – {longDate(data.end)} · {data.timezone.replaceAll("_", " ")} · Updated {updated}</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-secondary p-1" aria-label="Reporting period">{ADS_RANGES.map((range) => <Button key={range} variant="ghost" size="sm" aria-pressed={days === range} className={cn("h-8 px-3 text-xs", days === range && "bg-card shadow-sm hover:bg-card")} onClick={() => void navigate({ search: { days: range }, replace: true })}>{range} days</Button>)}</div>
          <Button variant="outline" size="sm" className="gap-1.5" disabled={query.isRefetching} onClick={() => void query.refetch()}><RefreshCw className={cn("h-3.5 w-3.5", query.isRefetching && "animate-spin")} />{query.isRefetching ? "Refreshing" : "Refresh"}</Button>
        </div>
      </section>
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{cards.map((card) => <div key={card.label} className={card.label === "Purchases" ? "col-span-2 md:col-span-1" : ""}><MetricCard {...card} /></div>)}</section>
      <Funnel data={data} />
      <PerformanceChart data={data} />
      <CampaignTable data={data} />
      <section className="rounded-2xl border bg-secondary/40 p-5 text-xs leading-5 text-muted-foreground">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div className="max-w-2xl"><p className="font-medium text-foreground">About these numbers</p><p className="mt-1">{data.reportingNote}</p><p className="mt-2">Clicks in this dashboard mean destination clicks, not all clicks on an ad. Cost per result is unavailable until at least one result is recorded.</p></div><Button asChild variant="outline" size="sm" className="shrink-0 gap-1.5"><a href="https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=1656387789552214" target="_blank" rel="noreferrer">Open Ads Manager<ArrowUpRight className="h-3.5 w-3.5" /></a></Button></div>
      </section>
    </div>
  </PageShell>;
}
