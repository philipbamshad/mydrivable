import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { BarChart3, ArrowUpRight } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getAdminStatus, getWaitlistCount, runReminderJobNow, sendTestEmails } from "@/lib/email-prefs.functions";
import { getSignupAttributions } from "@/lib/signup-attribution.functions";
import { PageShell } from "@/components/dashboard/PageShell";
import type { ReminderRun } from "@/lib/reminders.server";

export const Route = createFileRoute("/_authenticated/app/admin")({
  head: () => ({ meta: [
    { title: "Admin · Drivable" },
    { name: "description", content: "Drivable admin tools." },
    { property: "og:title", content: "Admin · Drivable" },
    { property: "og:description", content: "Drivable admin tools." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  beforeLoad: async () => {
    const { admin } = await getAdminStatus();
    if (!admin) throw redirect({ to: "/app" });
  },
  loader: async () => {
    const [{ count }, { signups }] = await Promise.all([getWaitlistCount(), getSignupAttributions()]);
    return { count, signups };
  },
  component: AdminPage,
});

function EmailTestsCard() {
  const run = useServerFn(sendTestEmails);
  const [busy, setBusy] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<{ sentTo: string; results: { template: string; ok: boolean; reason?: string }[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const go = async (templateName?: "launch-announcement" | "order-confirmation") => {
    setBusy(templateName ?? "all"); setError(null); setOutcome(null);
    try { setOutcome(await run({ data: templateName ? { templateName } : {} })); }
    catch (e) { setError(e instanceof Error ? e.message : "Send failed"); }
    finally { setBusy(null); }
  };
  return <Card className="mt-6 max-w-xl space-y-4 p-6">
    <div><h2 className="font-semibold">Email tests</h2>
      <p className="mt-1 text-sm text-muted-foreground">Sends the app emails to your own inbox so you can review them. The launch announcement uses the "Drivable is live" template.</p></div>
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => go()} disabled={busy !== null}>{busy === "all" ? "Sending…" : "Send all app emails to me"}</Button>
      <Button variant="outline" onClick={() => go("launch-announcement")} disabled={busy !== null}>{busy === "launch-announcement" ? "Sending…" : "Send launch announcement test"}</Button>
      <Button variant="outline" onClick={() => go("order-confirmation")} disabled={busy !== null}>{busy === "order-confirmation" ? "Sending…" : "Send Pro Pass order confirmation test"}</Button>
    </div>
    {error && <p className="text-sm text-destructive">{error}</p>}
    {outcome && <div className="space-y-1 text-sm">
      <p>Sent to {outcome.sentTo}:</p>
      {outcome.results.map(r => <p key={r.template} className={r.ok ? "text-muted-foreground" : "text-destructive"}>{r.template}: {r.ok ? "sent" : `failed (${r.reason ?? "unknown"})`}</p>)}
    </div>}
  </Card>;
}

function AdminPage() {
  const { count, signups } = Route.useLoaderData();
  const run = useServerFn(runReminderJobNow);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ReminderRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  const go = async () => {
    setBusy(true); setError(null);
    try { setResult(await run()); } catch (e) { setError(e instanceof Error ? e.message : "Job failed"); } finally { setBusy(false); }
  };
  return <PageShell title="Admin" headerClassName="pl-12 md:pl-0">
    <Card className="mb-6 max-w-xl space-y-4 p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><BarChart3 className="h-5 w-5" /></span>
        <div><h2 className="font-semibold">Ads Dashboard</h2><p className="mt-1 text-sm text-muted-foreground">See your private Meta ads journey from impressions to sign-ups and purchases.</p></div>
      </div>
      <Button asChild className="gap-2"><Link to="/app/ads" search={{ days: 7 }}>Open Ads Dashboard<ArrowUpRight className="h-4 w-4" /></Link></Button>
    </Card>
    <Card className="mb-6 max-w-5xl space-y-4 p-6">
      <div>
        <h2 className="font-semibold">Signup attribution</h2>
        <p className="mt-1 text-sm text-muted-foreground">Latest 100 new accounts. Ad content identifies which creative brought each signup.</p>
      </div>
      {signups.length === 0 ? (
        <p className="text-sm text-muted-foreground">No attributed signups recorded yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead><tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-3 py-2 font-medium">Signed up</th>
              <th className="px-3 py-2 font-medium">User</th>
              <th className="px-3 py-2 font-medium">Source / medium</th>
              <th className="px-3 py-2 font-medium">Campaign</th>
              <th className="px-3 py-2 font-medium">Ad content</th>
              <th className="px-3 py-2 font-medium">Click ID</th>
            </tr></thead>
            <tbody>{signups.map((signup) => (
              <tr key={signup.userId} className="border-b border-border/60 last:border-0">
                <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">{new Date(signup.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                <td className="max-w-52 truncate px-3 py-3" title={signup.email ?? signup.userId}>{signup.email ?? `Account ${signup.userId.slice(0, 8)}`}</td>
                <td className="px-3 py-3">{[signup.source, signup.medium].filter(Boolean).join(" / ") || "Direct / unknown"}</td>
                <td className="px-3 py-3">{signup.campaign || "—"}</td>
                <td className="px-3 py-3 font-medium">{signup.content || "—"}</td>
                <td className="max-w-40 truncate px-3 py-3 text-xs text-muted-foreground" title={signup.fbclid ?? undefined}>{signup.fbclid || "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </Card>
    <Card className="mb-6 max-w-xl space-y-4 p-6">
      <h2 className="font-semibold">Waitlist</h2><p className="text-3xl font-bold tabular-nums">{count}</p>
      <Button disabled>Send launch email to waitlist</Button>
      <p className="text-sm text-muted-foreground">Sign-ups are locked. Launch announcements require a dedicated marketing email service.</p>
    </Card>
    <Card className="max-w-xl space-y-4 p-6">
      <div><h2 className="font-semibold">Test date reminders</h2>
        <p className="mt-1 text-sm text-muted-foreground">Runs the same job as the hourly schedule, without waiting for 9 AM.</p></div>
      <Button onClick={go} disabled={busy}>{busy ? "Running…" : "Run reminder job now"}</Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {result && <div className="space-y-1 text-sm">
        <p>Sent {result.sent.length} email{result.sent.length === 1 ? "" : "s"}{result.failed.length ? ` · ${result.failed.length} failed` : ""}.</p>
        {result.sent.map(s => <p key={s.email + s.kind} className="text-muted-foreground">{s.kind === "7d" ? "7-day" : "1-day"} reminder → {s.email} (test {s.testDate})</p>)}
        {result.failed.map(s => <p key={s.email + s.kind} className="text-destructive">Failed: {s.kind} → {s.email}</p>)}
      </div>}
    </Card>
    <EmailTestsCard />
  </PageShell>;
}
