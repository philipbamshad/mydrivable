<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Use the shared Button component and semantic action/status tokens for changed controls so contrast and states remain consistent across themes.
- Keep study navigation and page-heading labels identical except the compact “Driving Sim” sidebar label retains “Driving Test Simulation” as its page title; emphasize only the active page.
- Create simulation sessions with the pure session shuffler, retaining authored action order and original indices to preserve scoring; replay retains the current session.
- Keep simulation decision timing/results in a pure tested module and stable action IDs through session shuffling; use existing semantic app styles without changing global styles or sibling tabs.
- Derive missed-scenario review sequences and choices from the shared result helper and render the shared action icons, so multi-step answers and Stop shapes stay consistent with live feedback.
- Serve simulation uploads as CDN-backed WebM assets so autoplay and ended events work in Chromium as well as other modern browsers.
- Fit the simulation's 16:9 frame using its available container width and height; anchor overlays to that frame so controls and feedback remain visible without letterboxing.
- Keep intent, subtitle and freeze time in each simulation scenario definition so presentation and review use the same source; hold the final frame when an unchanged video ends before its configured freeze time.
- Derive simulation signal direction and activity through the tested intent helper; scope signal tokens and synchronized CSS animations to the video so other tab styles stay unchanged.
- Keep mock-exam wording, topic analytics and limit/scoring rules in the tested exam-only helper; preserve sibling banks and use existing history rows for saved summary statistics.
- Load exam history through authenticated route/query integration and await confirmed attempt writes; topic remediation uses a validated topic search value with existing Test Hub gates.
- Keep Test Hub progress state-scoped in its owner-only table; derive mastery and missed-question recovery in the pure Hub helper, use stable question identities across answer shuffles, and await answer/score saves before advancing.
- Derive Hub mastery from latest-correct identities divided by the canonical topic bank size; best scores never inflate it, and missed recovery remains separate.
- Use fixed semantic simulation actions with pure timing and scenario data; instruction and legend preferences are browser-only presentation state.
- Keep timing visit-local and action colors live-row-scoped to preserve other previews.
- Gate Meta Pixel through shared per-purpose consent; revoke on withdrawal and omit noscript so no path bypasses permission.
- Author simulation steps in scenario data; aggregate scenario correctness across every required step and reaction averages across individual decisions. Active study layouts share a viewport-bounded question frame so feedback stays visible.
- Resolve Coach jurisdiction from the authenticated profile and consume free usage through the owner-scoped atomic RPC; client request state and browser counters are never authoritative.
- Reserve study sessions atomically in study_attempts; service-only versioned answer commits score the server-authored payload and write history/progress together, preventing duplicate Free slots and answer edits while preserving resume state.
- Read AI allowance from the database local-day RPC; legacy browser counters never gate practice or reset daily credits.
- Supply missing resolved CSS defaults through the Vite compatibility plugin so the preview stylesheet compiler receives the same configuration shape as production.
- Public app access requires authentication, not beta allowlisting; owner-scoped RLS, server authorization, admin roles and paid entitlements remain authoritative.
- Public waitlist joins use a same-origin server function and service-only atomic database RPC for duplicate/visitor checks; sends use the existing authenticated App email route with narrowly scoped server credentials so browser callers cannot bypass signup checks.
- Derive order email totals, masked card labels and receipt links from confirmed Stripe checkout/charge data; require matching payment environment and persist the upgrade before sending.

- Propagate canonical authored concept IDs through bank variations, exam selection and Hub progress so phrasing or option edits cannot duplicate concepts or change scoring identity.
- Queue study answers by owner, attempt and version in browser storage; replay through an authenticated raw POST sharing the existing atomic scoring helper, and gate results on confirmed draining to preserve limits and recovery.
- Gate app content on saved state setup; every state's under-18 exam format is authoritative for new sessions, and saved payload formats remain compatible on resume.
- Public demo uses browser-local state and existing authored questions/media only; never reserve attempts, call live AI or write progress, so it cannot consume free allowances.
- Scope hero-specific simulation preview scenes and signal styles through an opt-in prop so shared feature previews and live simulation remain unchanged.
- Merge legacy exam answers only for identities missing from Hub progress, preserving recovered misses and canonical question counts.
- Select exam/Hub sessions with the tested ID/text/concept deduplicator and owner-scoped recent attempt payloads, so question variety is shared across tools without browser-authoritative history.
- Normalize Hub progress keys before legacy merges and on database writes; keep database concept aliases aligned with canonicalConcept, and preserve miss counts/dates across upserts and recovery.
- Keep public demo completion/answers browser-local through the tested demo-results helper; every tab has an explicit completion screen, with no live AI or study writes.
- Share authored marketing examples in ProductPreview; isolate its five-second rotation and manual-stop state from feature previews and study sessions.
- Share tested limits/prices; retain legacy answer slots.

- Send Meta CAPI copies only with advertising consent, sharing one event ID with the pixel (Purchase uses the Stripe session ID); technical fields only, never personal data.
- Keep the private ads dashboard admin-only in both route and server authorization; use read-only connector-gateway reports, verified conversion goals, explicit unavailable states, and 15-minute query freshness without worker-global caching.
