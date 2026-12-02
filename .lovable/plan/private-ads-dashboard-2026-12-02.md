# Private Ads Dashboard

## What you will get
- A new **Ads Dashboard** page at `/app/ads`, available only after sign-in and only to your existing admin account. Other signed-in users are redirected away, and the data endpoint independently rejects them.
- A 7-day default view with 30-day and 90-day options, plus a manual refresh control. No campaign, budget, status, targeting, or landing-page controls.
- A clear journey from **impressions → destination clicks → landing page views → sign-ups → purchases**, with spend and conversion rates. Meta-attributed purchases remain separate from sign-ups because the campaign is optimized for CompleteRegistration.
- Headline cards for spend, impressions, destination clicks, sign-ups, purchases, click-through rate, cost per destination click, and cost per sign-up.
- A daily performance chart, campaign-level results, live campaign status, attribution details, and a plain-language reporting note.
- Useful loading, empty, partial-data, and connection-error states. Missing conversion data stays “Unavailable,” never an invented zero.
- A link from your existing Admin page to the new dashboard.

## Technical approach
- Add an authenticated server function that checks the existing server-side admin role before making read-only Meta requests through the linked connector gateway.
- Reuse the saved Drivable ad account, its USD currency and America/Los_Angeles reporting time zone, and its current CompleteRegistration optimization goal. Request only the required fields and date range.
- Cache dashboard queries in the browser for 15 minutes and retain a 15-minute server-side response cache only if supported by durable project infrastructure; do not use worker-global state.
- Keep response parsing, metric formatting, funnel rates, and date-range logic in a pure tested module. Never expose connection credentials to the browser.
- Use the existing responsive app shell, shared buttons, semantic colors, and chart library. Add route-specific metadata with `noindex`.

## Verification
- Test metric extraction, rates, unavailable values, and date windows.
- Sign in as the owner and verify live data, range switching, refresh, and mobile layout.
- Verify a non-admin account cannot open the page or call the data function.
- Check the preview build and relevant test suite; make no ad changes and do not publish.
