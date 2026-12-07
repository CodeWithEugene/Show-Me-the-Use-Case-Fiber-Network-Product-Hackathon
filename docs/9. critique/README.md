# 9. Critique of the pre-work (7 December 2026)

An honest review of everything done before and during the first build days, the research, the product choice, the docs, the specs and the first code commit (`0c33652`), with 11 days to the deadline (23:59 UTC Friday 18 December). It combines three independent reviews with our own reading. The underlying notes are in `docs/_research/notes/`.

| Note | What it covers |
|---|---|
| [J](../_research/notes/J-updates-2026-12-07.md) | Everything that changed since 4 December (competitors, CKBoost quests, Fiber) |
| [K](../_research/notes/K-strategy-red-team.md) | Adversarial red team of the strategy, with a score estimate per criterion |
| [L](../_research/notes/L-scope-and-code-review.md) | Feasibility of the specs and a line by line review of the first commit, with a revised 11 day plan |
| [Grill](02-grill-against-the-welcome-email.md) | Hostile review of the whole project against the welcome email, the four workshops and the CKBoost fields |

## Verdict

**Keep Dakika and the tutor audience, sharpen the story, and cut about 80 percent of the scope.** The product idea is sound and the first code commit is a real asset, but the plan as written would most likely reach the shortlist and lose the final tally. The red team scores the plan as it would likely be delivered at 28 of 45 and a sharpened version at 34 of 45, with the strongest rivals around 31 to 35.

The three things that decide first place now are these.

1. **Prove the money loop on hosted testnet this week.** Today no payment has moved student to hub to tutor on testnet, and four P0 bugs (below) block or break it.
2. **Answer the custody objection.** As designed, Dakika runs the student, hub and tutor nodes and funds the student's channel, so every demo payment is Dakika moving its own money between its own keys. Let at least the booking deposit be paid from a node Dakika does not control.
3. **Bring real evidence.** No tutor interview has been recorded yet, and CKBoost now scores "validation and traction during the hackathon" directly.

## What changed since 4 December

1. **A direct competitor appeared.** Sesh (published 6 December, solo builder) pays a coach by the second during a video call. One Fiber keysend every 10 seconds from a hosted payer node, a stop within about 4 seconds of a drop, a public ledger, receipts with payment hashes and measured testnet numbers (30 of 30 payments, median about 375 ms). It targets Mobile Legends coaches in Indonesia, then Bahasa tutors, and it cut booking, accounts, ratings and cash out. "Pay per minute for a live session" is no longer unique, and judges will compare the two side by side.
2. **The submission form is known.** CKBoost Quest 2 "Share your project details" opened on 5 December with 15 required fields. They are team update, team name, overview, problem, value proposition, target audience, market research and size (TAM, SAM, SOM with assumptions), competition and differentiation, product market fit, validation and traction during the hackathon, onboarding and go to market, revenue model, Fiber use and system design, technical implementation and roadmap, and security, regulation and key risks. It warns against unedited AI text. The final deliverables quest opens in the last week.
3. **Submissions are public.** CKBoost answers are plaintext on Nostr relays, readable by every competitor. Submit late in the window (well before the deadline) and keep sensitive detail out.
4. **The field is growing.** Registrations rose from 84 to 104 and 9 teams have completed Quest 2. None of the 9 is about tutoring or no-show deposits, but BidLock uses the same hold invoice and fast cancel primitive.
5. **Spike D3 is answered on paper.** Fiber PR #1813 (merged 3 December) documents that a `Received` hold invoice can be cancelled when the node holds no preimage, finishing asynchronously. Still test it on testnet, because the change is documentation on `develop`, not a release.
6. **No new Fiber release.** v0.10.1 stays the pin. The RUSD faucet is still broken and the Fiber team says it is not theirs, so stay on CKB with USD and KES display.
7. **CKB KeyWay cannot drive payments from our server.** Payments run in the user's page and can require an emailed code mid session. Spike D1 should pick our own node pool.
8. **Preparation week talks are recorded,** including BRI Ventures and MDI Ventures on investability and a past judge's AI guidance that a small working project you understand beats a large one.

## What the pre-work got right

* The research is broad and well sourced, and the hackathon rules, judging history and Fiber constraints are understood in depth.
* The choice of a paid live time product avoided the crowded areas (remittance, payment links, checkout, AI pay per call), and only one rival has entered the space.
* The Fiber design is correct on the details that matter. Every RPC method and parameter matches v0.10.1, invoices per minute instead of keysend, hold invoices for deposits with no short timeout, pinned versions, nothing exposed.
* The first code commit is solid. Typecheck is clean, 31 tests pass, money is `bigint` end to end, the cap guard counts deposit and fees, the database enforces the totals, preimages are sealed, Origin and CORS are right.

## What the pre-work got wrong

### Strategy and evidence

1. **Demand is assumed, not observed.** Every pain figure is about freelancers in general. There is no Kenya specific number, the persona is invented, and no interview has been run, although the plan put them on days 1 to 3.
2. **The answer to our own Sablier and Blendle evidence concedes too much.** Saying "we sell outcomes, not per minute" invites the reply that a prepaid balance with metering gives the same outcomes. The stronger defence is that live time is already sold by the minute (Cambly, phone interpreting, expert call platforms, to be verified and cited) and that what is new is settlement at the pace of the lesson.
3. **The fee comparison flatters us.** Preply's 33 percent applies to students a tutor has not found yet, not to the direct students Dakika targets. The honest comparison is the direct student status quo (Wise or PayPal monthly, prepaid blocks, chasing, unpaid no-shows) with the full all in cost including an on ramp and cash out, which no partner has yet been named for.
4. **The advisor story is thin.** The Indonesia angle is small and the "session history for lending" idea is already Serio's pitch. Three honest lines (agencies and schools as the business channel, a named licensed off ramp per country, domestic Indonesian use waiting for regulation) beat a section.

### Fiber relevance and honesty

5. **Custody is the weakest point for Fiber engineer judges.** Hosted tutor nodes are acceptable (KeyWay placed second with them), but Dakika also holds the student's keys and funds the student's channel. Several claims are overstated as a result. "Cannot be reversed by the student" means little when the student never holds keys, "verifiable" receipts depend on trusting our own nodes, and "bounded authority" is our software checking itself. Every guarantee needs its trust boundary in the same sentence.
6. **Things a core developer will ask.** Who holds the keys and funded each channel, whether a held deposit really cancels, how the 16 hour minimum hold ties up tutor inbound across bookings, the measured success rate for 60 payments an hour, what a user sees after a forced channel close, and how much the hub must lock per tutor on mainnet.

### Scope and process

7. **The specs describe a company, not a two week entry.** 16 features, 967 requirements and 1,251 tasks is about six minutes per task for the time left. The analysis report called the specs "ready for implementation", which was true about internal consistency and wrong about feasibility. That verdict is corrected here.
8. **The volume of generated documentation is itself a risk.** The organiser penalised entries that "lacked uniqueness and character" from leaning on AI, and Quest 2 warns against unedited AI text. Judges should meet a short README and answers in the team's own voice, with the specs as supporting depth.
9. **The plan slipped and nothing was measured.** On 7 December no spike has a result, no task is ticked, and there is no hub, VPS or node setup in the repo, while the day plan expected a first 10 minute testnet session by 7 December.

### Code (first commit)

The full table with file and line is in note L section 4. The blockers are these.

| # | Severity | Issue | Fix |
|---|---|---|---|
| 1 | P0 | Student top up works only on the local test chain, and config forbids that on testnet, so no session can start on the hosted stack (`server/src/wallet/flows.ts:133`) | Hub funded student channel plus a hub refill payment (DR-046), no on chain treasury step |
| 2 | P0 | A failed invoice status lookup is treated as expired, so a new invoice is paid while the first may still succeed, paying a minute twice (`server/src/sessions/ticks.ts:95`) | Treat a lookup error as retryable, check the old payment on the student node before superseding |
| 3 | P0 | Ending a booked session during the minute 10 settle charges the first 9 minutes twice, and the release reports `released` when it was refused (`deposit.ts:56`, `bookings/service.ts:247`) | Await the running settle, skip the bundle when settling or settled, return the real deposit state |
| 4 | P0 | The early end payment creates and pays a fresh invoice on every retry without checking the previous attempt (`server/src/sessions/deposit.ts:87`) | Reuse the open invoice, check the stored payment before creating another, cancel superseded invoices |

P1 items include the idempotency check running outside the per node queue, the "covered by deposit" counter never showing correctly, a Resume button that errors after a restart, low balance misread as a routing failure, a leader lock that can silently disable the sweeps, no tests for ticks, deposits or the gateway, four package scripts pointing at missing files with no `server/.env.example`, and no demo refill so judges would drain the demo pairs.

## What to do, in order

1. **Today, 7 December.** Provision the VPS, run the hub on fnn 0.10.1 connected to the public testnet nodes, and fund it.
2. **Fix the four P0 bugs** with a fake gateway test for each (tick double pay, bundle double pay, the settle and release race), then add `server/.env.example`.
3. **Run spikes D2 and D3 on testnet** and record the results in `docs/7. build-steps/04-spikes-and-decisions.md`. Pick our own node pool for D1.
4. **Prove 10, then 60, real paid minutes in a row** on hosted testnet, and publish the measured success rate and latency the way Sesh does.
5. **Cut scope** to the demo critical path in note L section 2 and record the cut as a decision. Freeze 011, 015 and most of 003, 010, 012 and 014, keeping one landing page, one terms and privacy page, `/health`, `/demo-status` and a read only live sessions view. Move the frozen spec folders under "Later" in `docs/specs/README.md` so they still show as roadmap.
6. **Differentiate from Sesh** on what Sesh cut. Booked sessions with hold invoice deposits and fair no-show handling, tutor accounts and payouts, Kenya and KES, and real tutor evidence. Justify the one minute tick (fewer payments, a fee per minute anyone can check, a grace window) or shorten it.
7. **Let one side of the money be independent.** At minimum let a judge or a teammate pay the booking deposit from their own testnet Fiber node and watch it settle or release by protocol. If the loop is green by Friday 11 December, try a student payer node we do not control.
8. **Interview ten tutors by 11 December** with one quantified table (lessons unpaid, amount owed, days late, how no-shows are handled, why they do not ask for payment up front). Present any pilot sessions as usability tests, not traction.
9. **Rewrite the pitch** with trust boundaries next to every guarantee, an honest all in cost next to Wise, and the right per minute precedents, then draft the 15 Quest 2 answers by hand from it.
10. **Follow the revised day plan** in note L section 2.3, with the full judge path on hosted testnet by Friday 11 December as the checkpoint.

## Status at the end of 7 December

| Step | State |
|---|---|
| 1. Hub on fnn 0.10.1, connected and funded | Done, on the founder's Mac rather than a VPS |
| 2. Fix the four P0 bugs with tests, add `server/.env.example` | Done, plus most P1 items and one new bug found on testnet |
| 3. Spikes D2 and D3 on testnet, D1 decided | Done, results in `docs/7. build-steps/04-spikes-and-decisions.md` |
| 4. 10 then 60 paid minutes in a row, published numbers | 22 of 22 so far, median 0.57 s. The 60 minute run is still to do |
| 5. Cut scope | Agreed in practice, frozen specs not yet moved under "Later" |
| 6. Differentiate from Sesh | Booked lesson with held deposit and tutor no-show return proven, landing page rewritten around it |
| 7. One side of the money independent | Not started |
| 8. Ten tutor interviews | Not started |
| 9. Rewrite the pitch | Landing page and README done, Quest 2 answers not started |
| 10. Full judge path hosted by Friday 11 December | Live at https://dakika.codewitheugene.top/demo/live |

The full record is in `docs/7. build-steps/10-build-log.md`.

## Decisions only you can make

| Question | Why it matters |
|---|---|
| Accept the 80 percent scope cut | It is the difference between a finished loop and many half features |
| Who joins the team | Best Team prize, interviews and the video all need more than one person |
| Shorten the tick below 60 seconds | Sesh pays every 10 seconds, and judges will compare |
| One real money lesson on Fiber mainnet, a few cents a minute between two consenting people | A memorable first that no rival has, but it moves real funds and is entirely optional |
| Repository visibility for judges | Still private by default, with judges invited read only |
| When to submit Quest 2 | Answers become public on submission, so late but safe |

## What this critique did not check

The Build on CKB Telegram group and the talk recordings were not reviewed. Sesh's numbers are its builder's own claims. The per minute precedents and the all in fee ranges are from reviewers' general knowledge and must be verified before they appear in the submission. No code was run against testnet, so the code findings come from reading the code, typechecking and the existing unit tests.
