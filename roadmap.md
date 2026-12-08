# Sign-up attribution and server registration
- [x] Capture UTM campaign parameters and consent-permitted Meta click identifiers across pages.
- [x] Save server-verified signup attribution and send deduplicated CompleteRegistration through Meta CAPI for email and Google signups.
- [x] Add an admin-only signup attribution list and focused privacy/deduplication tests.
- [x] Verify real email signup in both consent states with matching browser/server IDs, owner/non-admin access, desktop/mobile, cleanup and all 187 tests; declined-consent sends remain blocked.
- [ ] Google signup and Events Manager deduplication receipt remain externally unverified; use a new Google account and a Meta test event code for those checks.

# Private Ads Dashboard
- [x] Add owner-only `/app/ads` with live Meta journey metrics, 7/30/90-day ranges, daily chart, campaign results and clear attribution/empty states.
- [x] Add an Admin-page link; enforce admin authorization in both route and server function; test calculations, owner/non-admin access, desktop/mobile and preview build. Live 7-day report, 30-day switch, refresh and 178 tests passed; no ad changes or publishing.

# Checkout, teen-only prep and account-scoped Free limits
- [ ] Checkout serialization is repaired and the $24 form loads; full purchase/Pro activation remains blocked by Stripe's external test form staying on Processing in two attempts (no failed app or Stripe HTTP responses).
- [x] Use each state's under-18 permit format throughout; remove adult-only wording/questions and keep Coach on the active state for permit and road-test help.
- [x] Replace browser Free-usage counters with authoritative per-user server/database checks; fresh account used three Coach credits (fourth rejected), one 15-question exam and one 10-question topic quiz with matching saved counts.
- [x] Correct sample pass lines, Hub mastery/current unique misses and full review question text.
- [x] Make homepage previews state-neutral, vary correct-answer positions and use action-based sign questions; source audit found no copy-to-clipboard behavior to remove.
- [x] Run all 170 tests and signed-in Free/Pro checks; existing Pro retains full 46-question access. Stripe purchase completion remains the only unverified flow.

# Design improvements

# App header and study displays
- [x] Align and shrink the shared Upgrade control inside every study header; desktop, 390px and 320px checked.
- [x] Show current sample/state exam numbers without relabeling legacy saved attempts; California Pro 46/38/83 and Free 15 tested.
- [x] Hide review locks when no questions are missed; completed all four Free topic quizzes and verified available recommendations and exhausted upgrade state after reload.
- [x] Run focused rule tests and signed-in desktop/mobile checks; no runtime errors. Existing owner is Free in preview, so Pro display is covered by pure rule tests, not a paid-account browser check.

# $24 Pro and new Free allowances
- [x] Update Stripe to USD 2400 cents, displayed pricing, emails/legal and Meta value 24; preserve prior lifetime buyers and old Stripe prices.
- [x] Enforce 10-question topic quizzes, 15-question sample exam, three daily Coach questions, one sim run, Pro review/study plan; preserve progress and free demos.
- [x] Audit source/database/templates; real Free account completed every one-time allowance, three AI questions and server rejection of fourth/review. Sandbox paid USD 2400 cents and unlocked Pro; existing owner Pro remains unrestricted. Desktop/mobile verified; audit records exceptions and publishing requirement.

# Multiple-choice-only permit questions
- [x] Convert all 15 shared binary authored concepts to direct three-choice questions (no verified per-state option-count metadata); zero deletions, no authored Yes/No pairs. Keep explanations and concept IDs, and shuffle correct positions.
- [x] Repair 130 question snapshots across 72 saved attempts and 27 binary progress snapshots across 10 topic rows. Verify all 85 non-simulation attempts and 239 progress entries preserve scores, answers, exam lengths, mastery and recovery; remaining stored binary counts zero. Read/commit compatibility retains original correct slots for queued answers.
- [x] All 152 tests pass, including all-state full-length exam selection and binary-free banks/demo. Signed-in exam answered and resumed, converted school-zone question and topic feedback verified; desktop/mobile demo remains multiple choice. Preview build OK; nothing published.

# Pro Pass price update
- [x] Replace the previous Stripe checkout price; old Stripe price remains and existing lifetime entitlement rows are unchanged.
- [x] Update public/app/legal/email prices and Meta Purchase value; source/template and all 19 public-table audits found no obsolete monetary literals. Non-price timing/layout/image matches remain unchanged.
- [x] Complete a sandbox checkout at the then-current price with no subscription; official receipt showed the charged amount, webhook granted lifetime Pro and the UI read it back. Consented Meta Purchase emitted the charged value once, with no repeat after reload. Disposable-account order email was suppressed; receipt rendering verified separately. All 147 tests passed.

# Homepage hero cleanup
- [x] Replace the grey trust line with 5 amber stars plus Hudson P.'s short quote, shorten the paragraph to one sentence, drop the headline ~15% (72→61px desktop), tighten hero spacing (preview card top 514→406px, fully visible at 1226×809 and 390×844), and make both hero buttons the same 56px pill. Nothing below the hero changed.

# Homepage testimonial
- [x] Add a "From a learner" testimonial section between features and pricing: five amber stars, Hudson P. quote in an Instrument Serif Italic quote-mark style, "Individual results vary." note; white card with soft shadow, verified at 1280px and 390px, build OK.

# Sidebar simulation label
- [x] Rename sidebar row to "Driving Test Sim" with a smaller Beta pill; label and pill fit one line with no truncation at 1280px and 390px, pill vertically centered. Page title stays "Driving Test Simulation".

# Navigation, question variety and demo polish
- [x] Fit sidebar labels and center homepage navigation; desktop center differs by less than 0.01px, mobile menu verified.
- [x] Add rotating hero previews with manual stop, equal-height centered feature cards, complete simulation preview, section spacing and brand accents.
- [x] Prevent duplicate question IDs/text and prefer less-recent questions across study tools; all state pools tested, saved 46-question exam and fresh 8-question quiz checked.
- [x] Normalize saved missed identities, retain miss counts/dates and unique review totals; existing duplicate text groups now zero, repeated review misses increment 1→2→3→4→5 without duplicate entries.
- [x] Add demo results, missed explanations, local completion marks and untried-tab links; all five tabs completed on desktop/mobile and persisted after reload.
- [x] Verify signed-in study flows and layouts at 1440/1214/768/390/320px; 131 tests pass, preview build OK, no signed-in runtime errors. Nothing published.

# Public launch and demo
- [x] Public signup and authenticated access open; owner-only policies, Free limits, Pro/payment logic preserved.
- [x] State/date-only setup; saved legacy exam formats retained; signup age/terms notice added. Real disposable signup returned 200 and reached /app after setup.
- [x] Homepage section order preserved; requested CTAs, real previews, italic accents, feature colors, navy pricing and Beta labels verified desktop/mobile.
- [x] All five demo tabs verified at 1440px and 390px; both five-question sets completed, simulation Stop feedback confirmed, no demo writes or live AI calls. Non-allowlisted Free account saved/resumed an exam answer and loaded Hub/simulation. All 117 tests and build pass; no new Stripe purchase or inbox delivery test.

# Simulation missed-scenario review
- [x] Show all authored correct steps, recorded choices/timeouts, and the correct-scenario summary; reuse shared octagonal Stop icons everywhere.
- [x] Signed-in ten-scenario run verified complete missed sequences, red choices, timeout, correct count and octagonal icons; desktop/mobile screenshots checked, 50 tests passed, build OK.

# Simulation video layout
- [x] Replace four uploaded scenes, preserve explanations and steps, and apply requested freeze times.
- [x] Keep the video frame exactly 16:9 within available space, with overlays attached to its edges.
- [x] Completed all ten scenarios at 1280×720 and 390×844: no letterboxing, frame/glow edges match, feedback and Next fit without scrolling, saved results appear, no runtime errors. All 45 simulation tests pass, including future-scenario inclusion; build OK.

# Solid-green left-turn simulation
- [x] Add uploaded clip with Turning left intent/glow, single Yield decision and supplied explanation; freeze at 0.75 seconds before the line with the first car approaching.
- [x] Authenticated playback froze at 0.78 seconds with first car approaching; Yield showed Correct and the supplied explanation. Intent helper assigns left-edge signal; all 42 simulation tests pass and build OK.

# Pedestrian crosswalk simulation
- [x] Add uploaded clip with Stop as its single required action and the supplied explanation; freeze at 1.5 seconds while the pedestrian remains in the lane.
- [x] Verified authenticated randomized-session playback freezes at 1.53 seconds with the pedestrian still in the lane; Stop produces Correct and the supplied explanation. All 40 simulation tests pass and build OK.

# Complimentary tester access
- [x] Add hpaul2029@bwscampus.com to existing app access allowlist, without admin privileges.
- [x] Grant lifetime complimentary Pro, marked separately from sales with no Stripe customer/payment; zero order confirmations. Authenticated app checks returned allowlisted=true and Pro=true; 12 relevant tests passed. First-sign-in setup awaits the tester's own state/age answers; no profile answers were invented.
- [ ] Invite auth email is blocked: this account already exists and is confirmed; it can sign in at /auth instead of creating a new account.

# Checkout and first-sign-in fixes
- [x] Stable router-aware embedded checkout with explicit errors and validated inputs; sandbox and published live forms load. Original Seroval failure was not reproduced before edits.
- [ ] Sandbox purchase/Pro/email verification: Stripe form did not complete automated submission; no new confirmed payment or email. Recipient inbox delivery requires user confirmation.
- [x] Required first-sign-in state and age setup; optional test date, saved and used throughout. Verified adult California server-authored exam has 36 questions and existing attempts retain their format.
- [x] Restriction-only badges, unattempted topic labels, primary locked-screen upgrade and removed duplicate results upgrades.
- [x] Include historical exam misses in both review count and playable review payload without resurrecting recovered identities; simulation header Upgrade.
- [x] Mobile settings/account/sign-out work through one independent panel; cache cleared and navigation replaced. Instrumented Free/Pro sign-out produced zero clipboard writes; none existed in source.
- [x] Free/Pro exam, Hub and simulation desktop/mobile checks; Pro practice answer persisted and adult exam started. All 102 tests pass and build OK. Nothing published.

# Homepage menu and beta access
- [x] Remove homepage Log in link; retain waitlist and /auth sign-in.
- [x] Add ngfinanceai@gmail.com to app allowlist without new admin sections.
- [ ] Send Invite auth email: blocked because this email already has a confirmed account; invitation service returned email_exists. Existing account can sign in.

# Progress colors and restricted badges
- [x] Restrict Pro badges to Free locked/limited features, preserving sidebar plan and homepage pricing.
- [x] Shared blue progress/highlight/sidebar tokens; navy buttons and green/red answer states unchanged.
- [x] Checked Coach, exam, Hub, simulation and Admin with owner Pro and Free test sessions; no Pro feature badges for Pro, lock+Pro only at restrictions for Free. Blue text contrast 4.65–7.44:1; 97 tests passed.

# Instant durable study answers
- [x] Immediate feedback and usable Next controls in exam, Hub and simulation.
- [x] Persistent owner-scoped queue, three retries, entry replay and authenticated keepalive with idempotent version checks; offline browser test retained two answers and replay cleared both.
- [x] Confirmed completion and end-only cache refresh; latency with one-second saves: exam 5.3ms, Hub 5.5ms, simulation 18.7ms. Existing atomic mastery/scoring writes remain in the single background commit.

# November private-beta fixes
- [x] Coach driving-test coverage, newest-message scrolling and solid header.
- [x] Correct new permit-age questions, unique concept sessions, 191 revised answer sets and complete changed-question list; exam misses now save in Hub review.
- [ ] Legacy saved malformed permit-age attempts and historical exam misses: controlled one-time repair/replay remains unverified; do not overwrite existing progress.
- [x] Neutral octagonal simulation controls, mobile stats/toggle and matching progress bars/tab titles.
- [x] Admin waitlist count/disabled launch control; confirmed account deletion and App email implemented. Real deletion/email delivery deliberately not exercised on existing users.
- [x] Homepage beta badge, concise feature heading, your-state wording and Log in link.
- [x] All 94 tests passed; authenticated exam answer persisted with feedback, Hub review available and mobile simulation has no overflow.

# Pro Pass receipt update and sandbox test
- [x] Add actual paid amount, safe card label and optional official Stripe receipt; send only on confirmed success.
- [x] Test the previous sandbox payment with pm_card_visa through the real Stripe success webhook; verify sent email, receipt and Pro UI, then restore Free without deleting Stripe test payment. Inbox arrival cannot be observed.

# Permit and driving prep plans
- [x] Update simulation counts/statistics, branding, homepage plans and existing welcome/waitlist/order App emails; launch campaign remains skipped by prior user choice.
- [x] Enforce five daily AI questions and one reserved, resumable free attempt per exam, Hub topic and simulation; server-authored scoring and atomic topic progress.
- [x] Add philipbamshad+free@gmail.com without Pro; verify sixth AI endpoint denial/new-local-day allowance, Free full-length exam/all topics/simulation completion locks and refresh resume, direct-write refusal, owner repeated Pro starts and email rendering.

# Waitlist App emails
- [x] Save validated signups through a protected server action with duplicate, honeypot and three-per-hour visitor checks.
- [x] Send branded confirmation and fixed-owner notification using Lovable App emails; retain signups when sending fails.
- [x] Test the real confirmation address, duplicate/honeypot behavior and both successful send records; clean up only the test signup. Inbox arrival requires recipient confirmation.

# Compact practice and two-step simulation
- [x] Fit active simulation, exam and Hub questions in the available window; fix tablet heading/menu spacing.
- [x] Add authored two-step decisions, fresh timers and scenario-level results with all-decision reaction averages.
- [x] Test all scenarios timed/untimed at 1440×820, 1280×720, 390×844 and 768×700; check exam/Hub feedback visibility.
 
# App-wide professional polish
- [x] Calm tone, truthful homepage and consistent answer/exam wording.
- [x] Active-state AI, supported image uploads and atomic five-message free cap.
- [x] Improve ambiguous/joke answer choices, True/False order and STOP visuals; automated distinct-choice checks passed.
- [x] Ever-correct topic mastery and past DMV date notice.
- [x] Fixed three-action simulation, instructions/legend, 2.5-second timing and mobile layout.
- [x] Verify signup/signin/cookies, saved exams, Hub progress, Active-state AI and simulation on desktop/mobile; 44 rule tests passed.
- [x] Purchase-to-Pro test: confirmed previous sandbox payment, automatic Stripe webhook upgrade and email send, official receipt and restored Free UI.
- [ ] Complete manual factual review of every state question: current tests establish unique choices, not handbook accuracy.
- [ ] Complete remaining account/date/image flow checks: signout, changing target date, and a live uploaded-image reply remain unverified.
- [x] Tighten homepage spacing and reduce competing motion.
- [x] Improve sign-in, sidebar, and chat readability.
- [x] Unify study-page labels and active navigation emphasis.
- [x] Verify signed-in screens and compact layouts.

# Simulation videos
- [x] Replace the simulation with the three supplied videos and scenario-specific questions.
- [x] Trim the lane-change video before the maneuver.
- [x] Randomize clip and answer order on each start, preserving correct-answer scoring.
- [x] Test the rules and verify the signed-in simulation flow.
- [x] Add an exit control to the simulation matching the other study tabs.
- [x] Add the uploaded left-turn green-arrow clip (starts after the first road arrow, cut at the stop line) with a protected-turn question.
- [x] Add the uploaded right-turn-on-green clip with a yield-to-pedestrians question.
- [x] Add the uploaded right-turn-on-red clip, cut at three seconds before the line, with safe-turn checks; verify playback and scoring.

# Driving simulation game
- [x] Convert existing clips to timed action scenarios and preserve session randomization.
- [x] Build simulation-only immersive video, countdown, HUD, feedback, sound and results.
- [x] Test scoring rules and verify signed-in gameplay on desktop and mobile.

# Simulation test prep redesign
- [x] Replace arcade presentation with existing exam styling, optional five-second timing and manual feedback.
- [x] Add accuracy/decision-time results and frozen-frame missed-scenario review.
- [x] Verify timed and untimed flows, completion, retry and mobile layout without changing other pages or global styles.

# Simulation scenario update
- [x] Replace the six scenario definitions and freeze times, keeping existing videos.
- [x] Add intent badges/subtitles and equal-height wrapping actions in the specified order.
- [x] Test scenario rules and verify signed-in playback, feedback and compact layout.

# Simulation turn signals
- [x] Add intent-derived edge glow and synchronized arrow, active only during playback/decision.
- [x] Verify all six directions, feedback removal and steady reduced-motion display.

# Mock Permit Exam upgrade
- [x] Add saved best/last/attempt statistics and state-appropriate exam description.
- [x] Add concise exam-only questions, sign/signal/marking visuals, keyboard answers, flags and pre-submit navigation without answer feedback.
- [x] Add pass results, topic breakdown/practice links, missed-answer explanations and saved attempts.
- [x] Test pass/topic/free-limit rules and verify signed-in completion, saved history and topic navigation.

# Permit Test Hub upgrade
- [x] Add saved per-topic mastery, last scores, recommendations and missed-question tracking.
- [x] Upgrade practice feedback, visuals, keyboard answers and mastery results within existing Hub style.
- [x] Test mastery/missed-question/free-limit rules and verify signed-in practice, persistence and review.

# Spacing and layout pass
- [x] Content-height question cards, single-column answers, right-aligned Next, 4px progress bars (exam + Hub).
- [x] Sign images: contained 160/120px boxes; every sign shows its real symbol.
- [x] App-wide spacing pass: 16/24px padding, 24px under headers, 900px max width, checked at 1440/1280/768/375.

# Simulation look and clarity
- [x] Solid action buttons (octagon Stop), freeze-only prompt/countdown/step label, 10% freeze overlay.
- [x] Two-step check badge and "Correct. Now choose your next action."; result chips per step; timeout never marks correct answers ✕.
- [x] Update How it works text/icon and full-width progress bar; test all 6 scenarios timed/untimed.

- [x] Ad images: added approved headlines to A/B/C square + 9:16 versions; inspected all six, retained clean originals; all six headline pictures approved.

- [x] Campaign copy: recorded approval of all six pictures; drafted and length-checked three text options for separate approval.

# Simulation defaults and decision labels
- [x] Default each visit to untimed while retaining the toggle within the visit.
- [x] Label and color the existing decision buttons; verify desktop/mobile and timing tests.

# Consent-gated Meta Pixel
- [x] Install only the confirmed base pixel after explicit Marketing acceptance; no noscript bypass.
- [x] Extend existing consent and notices, retaining refusals and separate Analytics choices.
- [x] Test no-choice, rejection, acceptance, withdrawal and cross-tab privacy gates; record receipt limits.

# Ten new sim scenarios, Beta removal, reviewer name
- [x] Add all 10 new single-decision scenarios (clips hold their final frame); remove every Driving Sim Beta label; rename Hannah B. to Julian S.
