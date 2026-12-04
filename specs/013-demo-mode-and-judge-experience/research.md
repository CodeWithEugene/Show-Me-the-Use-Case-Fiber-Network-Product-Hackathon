# Research: Demo mode and judge experience

## R1. Who decides demo mode for a session

**Decision.** The tutor. `demoPolicy(tutor, student)` returns demo values when the tutor is a demo account. A demo student with a non demo tutor is refused. Two non demo accounts get normal values.

| Tutor | Student | Allowed | Tick seconds | No-show grace | Label |
|---|---|---|---|---|---|
| demo | demo | yes | `DEMO_TICK_SECONDS` | `DEMO_NO_SHOW_GRACE_MINUTES` | Demo speed |
| demo | non demo | yes | `DEMO_TICK_SECONDS` | `DEMO_NO_SHOW_GRACE_MINUTES` | Demo speed |
| non demo | demo | no (`demo_student_real_tutor`) | none | none | none |
| non demo | non demo | yes | `TICK_SECONDS` | `NO_SHOW_GRACE_MINUTES` | none |

**Rationale.** A judge who creates their own student and opens a demo tutor's room still sees demo speed, while a real tutor's lessons can never be sped up or paid by a shared demo account. The tutor card warns before anyone starts.

**Alternatives considered.** Demo if either party is demo (would let a demo student bill a pilot tutor at demo speed). Demo only if both are demo (judges creating their own student would wait 60 seconds per minute). A global demo switch (would affect pilot users, forbidden by F19).

## R2. Freezing policy values

**Decision.** 007 stores `tick_seconds` on the session at creation (already in the data model as frozen at start) and 008 stores the grace as `Booking.grace_minutes` and the flag as `Booking.is_demo` at creation (008's data model, DR-029). 013 is called once at creation.

**Rationale.** Settings changes or a demo marker change cannot alter a session or booking in flight.

**Alternatives considered.** Looking up the policy at each tick (a demo marker change mid session would change speed).

## R3. Sign in for judges

**Decision.** Two paths. One tap `POST /app/demo/signin` calling 004's `auth.createSessionForUser(usrId, { method: 'demo' })`, and the normal email and code screen where 004 calls `demo.acceptsFixedCode(email, code)` before its normal check. Both refuse when demo mode is off or on mainnet. Both are rate limited and audited.

**Rationale.** One tap is fastest on desktop. The fixed code supports phones and the documented guide (F27).

**Alternatives considered.** Magic links (need an inbox). Per judge accounts (Later, User Story 8).

## R4. Two windows share cookies

**Decision.** The guide and entry page say to open the second role in a private window or on another device. The entry page reads `/app/me` and, if signed in, shows a native modal `<dialog>` (Modern Web Guidance `dialog`) that names the current account and asks for an explicit switch.

**Rationale.** Windows of one browser profile share cookies, so the draft guide's "two browser windows" would sign the tutor out when the student signs in.

**Alternatives considered.** A split screen view running both roles (heavy, and less convincing than two real devices). Separate cookie names per role (changes 004's auth model).

## R5. Pair assignment

**Decision.** `GET /app/demo/accounts` returns each pair's availability from 007 (`sessions.activeForTutor`). The entry page preselects the free pair with the oldest `last_assigned_at` and updates it on one tap sign in.

**Rationale.** Spreads concurrent judges across pairs without locks. Collisions fall back to 007's one live session per tutor rule.

**Alternatives considered.** Reserving a pair for a time window (stale reservations block judges who leave).

## R6. Refills without new channels

**Decision.** The money already moves in a loop. Student pays hub, hub pays tutor. A tutor refill is a payment from the demo tutor's node to a hub invoice for the tutor's spendable balance (the same operation as 006's mock withdrawal, without a wallet event). A student refill is a payment from the hub to an invoice on the demo student's node for `DEMO_STUDENT_BALANCE_CKB - balance`, over the student's existing channel, where the hub's side holds what the student paid. Both are through 006's gateway with guards (`money.demoReturnTutorBalance`, `money.demoRefillStudent`). The student refill uses the gateway kind `hub_refill`, which 006 allows only when the payee is a demo account (DR-046).

**Rationale.** No on chain transactions, no treasury spend, no channel accumulation over two months of nightly runs.

**Alternatives considered.** Mock top ups from the treasury each night (opens a new channel per top up in the MVP and drains the treasury). Closing and reopening channels (slow, on chain fees, risk R3).

## R7. Refill thresholds and timing

**Decision.** Hourly check refills when remaining capacity covers fewer than `DEMO_TUTOR_REFILL_BELOW_MINUTES` (60) minutes at the demo rate. Nightly reset at `DEMO_RESET_CRON` (00:00 UTC) refills fully regardless. Busy pairs are retried every 10 minutes for 2 hours.

**Rationale.** At 25 CKB a minute, 6,000 CKB covers 240 minutes, so an hourly check at 60 minutes leaves ample margin for a burst of judges. Midnight UTC is 03:00 Nairobi and early evening in the Americas, a low traffic time for this audience.

**Alternatives considered.** Refilling after every session (more payments and more failure points). Nightly only (a busy judging day could drain a tutor).

## R8. Real versus mocked single source

**Decision.** `client/content/demo/real-vs-mocked.ts` holds the rows (DR-047). 013's `real-vs-mocked-table.tsx` renders them on `/demo-status`, and 003 places the same component on `/security`. `client/tests/unit/real-vs-mocked.test.ts` parses the markdown table in `docs/5. solution/08-real-vs-mocked-and-assumptions.md` and fails if the capability and status columns differ.

**Rationale.** The page and the doc must say the same thing (constitution III), and the submission copy is drafted from the doc.

**Alternatives considered.** Rendering the markdown at build time (couples the client build to the docs folder layout with spaces in paths, and the page needs the plain language status column only). Manual review (drifts).

## R9. Public snapshot

**Decision.** `GET /app/demo/snapshot` composes 012's latest health document, 012's `operationalMetrics({ from, to, population })` for `pilot` and `demo` (tick success, latency, sessions), 007's `tickStats` raw paid minute counts per population through 012, and 015's `productMetrics` for paid session minutes and activated tutors (DR-042). Demo paid minutes are 012's raw count because 015 excludes demo accounts. It keeps only non personal aggregate fields and memoises for 60 seconds.

**Rationale.** One definition of each metric, shared with the operator console (FR-019). No judge accounts or operator role needed.

**Alternatives considered.** A read only operator role for judges (a new role in 004, more risk). Static numbers in the page (stale).

## R10. Payment check

**Decision.** `GET /app/demo/payments/{payment_hash}` validates `^0x[0-9a-f]{64}$`, looks the hash up in 007's ticks (`sessions.findTickByPaymentHash`) and accepts it only when the tick's tutor is a demo account. Pilot references are never accepted or listed (DR-048). It then calls 006's `money.invoiceStatusForTutor(tutorId, hash)` (gateway `get_invoice`) and returns status, amount and the check time. 20 per minute per address, 30 second cache per hash.

**Rationale.** Live evidence in one tap without exposing pilot data or letting anyone probe arbitrary hashes.

**Alternatives considered (pilot references).** Publishing consented pilot references (superseded by DR-048, pilot references are never published).

**Alternatives considered.** Showing stored status only (not live evidence). Allowing any hash (lets anyone use the hub as an oracle for pilot users' payments).

## R11. Vocabulary on judge pages

**Decision.** Plain language everywhere, the real versus mocked table included. Technical terms appear only inside 002's `ForEngineers` section on `/demo-status`, whose message keys sit under `demo.engineers.*`, the namespace 002's banned word check exempts (DR-038). The check script and its term table are owned by 002 (`pnpm --dir client check:copy`) and 001 runs it in CI as a required check on every pull request. The payment check button says "Check this payment live", not "query the node".

**Rationale.** Judges need checkable terms, ordinary visitors need plain words.

**Alternatives considered.** A separate engineering page (one more route to maintain and link).

## R12. Page rendering and live islands

**Decision.** Both pages are server components with static content rendered on the server. Live status, snapshot, examples and pair availability are small client components using TanStack Query with `refetchInterval` (30 seconds for live status, 10 seconds for pair availability) and `refetchIntervalInBackground: false`. Copy buttons follow the Modern Web Guidance `copy-button` guide (`aria-label` naming the value, a `role="status"` bubble outside the button, failure shown too). The real versus mocked table follows the `responsive-table` guide. Overall status changes are announced with a polite `role="status"` region.

**Rationale.** Fast first paint for Lighthouse, honest content even with scripts off (FR-021), accessible live updates.

**Alternatives considered.** A fully client rendered page (slower, empty without scripts).

## R13. Email suppression for demo accounts

**Decision.** 010 skips sending when the recipient's domain is `DEMO_EMAIL_DOMAIN` and logs `suppressed_demo`. `demo.dakika.codewitheugene.top` has no MX record so a leak would bounce harmlessly.

**Rationale.** Avoids bounces that hurt the sending domain's reputation with Resend.

**Alternatives considered.** Real inboxes for demo accounts (nobody reads them).

## Modern Web Guidance used

Searched and retrieved on 2026-12-04 with `npx -y modern-web-guidance@latest`.

* `copy-button` for emails, code, hub public key and payment references.
* `responsive-table` for the real versus mocked table and the examples list.
* `dialog` for the switch account confirmation.
* `efficient-background-processing` together with TanStack's background option for pausing polling when hidden.
* `security` section 1.3 for the demo sign in cookie (same cookie as 004).
