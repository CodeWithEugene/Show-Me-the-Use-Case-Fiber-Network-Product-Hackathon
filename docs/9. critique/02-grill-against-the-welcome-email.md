# Grilling Dakika against the welcome email

A hostile review on 7 December 2026, 11 days before the deadline. Every point is tested against what the organiser, the four speakers and the CKBoost quest actually said, as recorded in [the welcome email notes](../1.%20all-hackathon-info/welcome-email-2026-12-05-complete.md). It builds on [the earlier critique](README.md) and does not repeat what that critique already settled.

How it was checked. The README, build log, real versus mocked table, team draft, quest answer draft, problem evidence and the node pool code were read. The unit tests were run (33 of 33 pass). The live site, `/demo/live` and `/health` were opened. No account was created on the live site and no code was run against testnet.

## The verdict in one paragraph

The engineering is real and better than most entries will be. The money loop works on the public testnet, the hold invoice deposit is a genuine use of Fiber, and the numbers are measured. But the email told you exactly how this event is scored, and on the things it stressed hardest Dakika is weakest. It is a solo entry when the organiser bolded that investors want teams. It has zero user evidence when a scored field asks for validation during the hackathon. It carries half a million words of generated documentation when the email says unedited AI content is easy to spot. Every Fiber node, including the payer, belongs to Dakika and sits on one laptop, when the Fiber talk presented a model where users keep their keys. Fix those four and this can win. Leave them and it is a strong technical demo that loses to a smaller entry with a real user and a teammate.

## 1. You are a solo founder in an event that keeps telling you not to be

**What the sources say.** The email bolds that investors are much more interested in teams with complementary skills, not single founder projects, and says teammates do not need to be developers. CKBoost field 1 strongly advises a one person team to bring someone on. Alvin calls a solo or part time founder a red flag and says it is very unlikely a solo founder succeeds alone. The Best Team prize is $1,000 and post hackathon support requires a team.

**Where Dakika is.** [03-team.md](../8.%20submission/submission/03-team.md) is a table of four imaginary roles marked `{TO FILL}`. The README says "CodeWithEugene and team". There is no team.

**Why it hurts.** A judge reads "and team" next to a solo commit history and sees the gap between claim and fact, which is the exact thing the AI rules warn about. Field 1 is the first thing they read.

**The fix.** Recruit one real person this week, ideally a tutor or someone who knows tutors, to own interviews, the pilot and the video voice over. That one hire answers sections 1, 2 and part of 7 at once. If nobody joins by 11 December, delete "and team" everywhere and say plainly that it is a solo entry and why.

## 2. There is no customer, only a persona

**What the sources say.** Markus says talk to customers, not your friends, and that a commitment (time, money, a pilot) is the only strong signal. Alvin wants paying customers and cohort retention, and sizes markets bottom up as reachable customers times willingness to pay times a way to reach them. CKBoost asks for market research (field 7), product market fit evidence (field 9) and real testing during the hackathon (field 10).

**Where Dakika is.** No interview has happened. Every pain figure in [the evidence file](../4.%20problem/03-evidence-and-numbers.md) is about freelancers in the UK, the US or the world, and the file itself says no Kenya figure was found. The market size is a top down $8B to $12B for online tutoring. There is no SAM or SOM number anywhere. Wanjiru and Kofi are invented.

**Hard questions a judge will ask.**
* How many Kenyan tutors with direct overseas students have you spoken to, and how many were stiffed last month?
* Why would a tutor who already gets paid by Wise ask an existing student to switch to a crypto rail?
* Who pays the student's on ramp fee, and is the total still below Wise?

**The fix.** Ten real conversations by 11 December, recorded in one table (lessons unpaid, amount owed, days late, how no-shows are handled, would they send the link to one student). Then a bottom up SOM, for example the number of tutors you can actually reach through named Kenyan groups, times sessions a month, times the fee. One real tutor running one real lesson on testnet with one real student is worth more than everything in `specs/`.

## 3. The documentation is the AI red flag the email described

**What the sources say.** Unedited AI content is easy to spot and will not score highly. A small working project you understand beats a large codebase you cannot explain. Do not turn every AI suggestion into a feature. Write the README yourself. Avoid long introductions, repeated claims and nonexistent features.

**Where Dakika is.**
* About 567,000 words in `docs/` and `specs/`, of which 404,000 are specs for 16 features, 967 requirements and 1,251 tasks. That is longer than the complete Lord of the Rings, for an eleven day product.
* The README's "Start here" section tells readers to run `/speckit-implement` per feature. That is agent instructions, published to judges.
* `.specify/` ships 1,700 lines of Spec Kit shell scripts unrelated to the product.
* Three package scripts point at files that do not exist (`db:seed`, `forge:env`, `env:check`).
* Twenty commits on 7 December include modelled 3D art, an animated 3D logo, a theme switch, marketing pages and a developer page. None of that moves a judging criterion, and the email names extra screens as a distraction.

**The fix.** Move `specs/` and most of `docs/` out of the judges' path (a branch, or one "Background" link at the bottom). Cut the README to what the email asked for, which is what it does, how it uses Fiber, what it needs, exact run steps, configuration, limitations. Delete the three dead scripts and the "Start here" agent section. Write every CKBoost answer in your own words, then let a tool fix only spelling.

## 4. Every node is yours, so what does Fiber prove here?

**What the sources say.** JJy's talk and the email present Hosted LSP as the way mobile users get Fiber while keeping their own signing keys. Judging includes relevance to Fiber and CKB, and technical soundness.

**Where Dakika is.** The hub, both tutor nodes and both student nodes run on the founder's Mac. The student "funded a channel from its own on chain balance", but that balance and that node are Dakika's. The demo refill job sends money from the hub back to the students every minute. The `/health` figure of 105 minutes and 99 percent success is Dakika paying Dakika. The README does say custodial, which is honest, but the strongest claims (cannot be reversed, nobody can owe more than a minute) only hold if the payer is not also the operator.

**Hard questions a judge will ask.**
* If you run the student's node, what stops you from simply crediting the tutor in a database? What does Fiber add that a ledger does not?
* Your roadmap says keys move to the device with the official Hosted LSP in Q2 2027. That LSP is a release candidate, you pin `v0.10.1`, and `v0.10.1` payers cannot even read hosted invoices. What is the actual migration path?

**The fix.** Make one side independent before the video. Let a judge or a friend run `fnn` on their own laptop, open a channel to your hub and pay a booking deposit you cannot touch. Show it on camera. Then answer the database question in one sentence in field 13. The honest answer is that the tutor's money is final once paid, and the next step is the tutor's own node, so Dakika can never hold their earnings.

## 5. The product works for four accounts and nobody else

**What the code says.** New users get a node from a pool (`server/src/wallet/pool.ts`). The pool has four nodes and the two demo pairs hold all four (`/health` shows `user_nodes.total` of 4). A real sign up finds no pooled node, and `wallet/module.ts` retries every minute forever with `pool_empty`. Read from the code, not tested on the live site.

**Why it hurts.** Functional completeness is the first judging criterion. A judge who signs up as a tutor, which is the main flow the README describes, reaches a dashboard that never becomes ready to be paid.

**The fix.** Either keep two spare funded nodes in the pool and a script that tops it up, or make the sign up page say clearly that new accounts are paused in the demo and send the judge to `/demo/live`. Test the real sign up path end to end on the live site before the video.

## 6. The hosted demo lives on a laptop

**What the sources say.** A publicly hosted interface plus a video is required. Judging happens after 18 December, and past results came weeks later.

**Where Dakika is.** The build log says the API, Postgres and all five nodes run on the founder's Mac and the demo is down whenever it sleeps. The quest draft promises the demo "stays live through February 2027". `/health` reports `release: dev`.

**The fix.** Move the API, database and nodes to a VPS this week, with a restart on boot and an uptime check. This is the single most likely way to lose points for something that already works.

## 7. The quest draft is stale and answers the wrong form

[10-ckboost-field-answers.md](../8.%20submission/submission/10-ckboost-field-answers.md) was written on 4 December against guessed fields. Against the real 15 fields it has no value proposition, competition, product market fit, revenue model or security and regulation answer. It also contradicts the build.

| Draft says | Reality |
|---|---|
| VPS with Docker Compose, `api.dakika.codewitheugene.top` | Founder's Mac, `dakika-api.codewitheugene.top` |
| fnn Docker images | Official release binaries |
| CCC for treasury transfers, CKB KeyWay if chosen | Neither is used |
| Node 26.14.0, pnpm 12 | Engines say Node 26.12 or later |
| Disconnects pause within 15 seconds | README says within one minute |
| Tutors keep 100 percent | The evidence file still says keep 97 percent |

Quest 2 had zero completions on 7 December. Submitting a careful, human written set early is a cheap way to stand out.

## 8. Sesh beats you on the headline and you still lead with it

Sesh pays coaches every 10 seconds. Dakika bills every 60 seconds in production and every 15 seconds in the demo. The build log agreed to lead with the booking guarantee instead, but the README still opens with "Get paid by the minute while you teach" and the demo page with "A lesson that pays as it happens". Markus's grandma test says one sentence. Pick "Lessons that cannot go unpaid" everywhere, put the held deposit and the no-show outcomes first in the video, and stop competing on tick length.

## 9. Money, regulation and safety have no answer yet

**What the sources say.** Markus says get legal advice before launch. Alvin wants gross margin including infrastructure, CAC against LTV, and a known regulatory status for payments and digital assets. CKBoost field 15 asks for jurisdictions, safeguards and where expert advice is needed.

**Gaps.**
* Dakika holds users' funds and routes their payments. Under Kenya's VASP Act 2025, now in force, that is very likely a licensed activity. Name it in field 15 and name the licensed partner type you would use.
* The hub locks 5,900 CKB per tutor channel. On mainnet that is capital per tutor that never earns more than 2.5 percent of what flows through it. Put the number and the payback in the revenue answer.
* Many tutoring students are minors, and the product now has a video call. Say who can book a minor, that there is no recording, and that parents pay.
* The real cost to a student is the on ramp, which is mocked. The fee comparison against Preply ignores it. Compare against Wise for a direct student with the on ramp included.

## 10. Smaller things a judge will notice

* `/demo/live` takes about 14 seconds to show anything, with "Loading..." in both frames.
* The banner on `/demo/live` says "Shared demo account, Brian (demo student)" while the frames show Wanjiru and Kofi.
* WebRTC with STUN only fails behind strict NAT, which is common on Kenyan mobile data, the network your users are on. Add a TURN relay or say it is a known limit.
* The README needs 140,000 testnet CKB from the faucet. Nobody has checked that a fresh clone can get that much in a day, and the email says run the README from a fresh checkout.
* The repository is private. Decide now who gets read access and test the invite.
* Demo video is "coming soon" and the AI allowance claim needs a receipt.

## Score estimate against the nine criteria

A judgement, not a measurement. Each out of 5.

| Criterion | Today | After the fixes above |
|---|---|---|
| Functional completeness | 3, demo works but new users stall | 4 |
| User flow and experience | 3, slow load, confusing banner | 4 |
| Relevance to Fiber and CKB | 3, all nodes custodial | 4, with one independent payer |
| Technical soundness | 4 | 4 |
| User friendliness | 3 | 4 |
| Market viability | 2, no users, no SOM, no legal answer | 3 |
| Documentation quality | 2, volume reads as generated | 4, short and human |
| Practical usefulness | 3 | 4, with one real tutor |
| Potential for further development | 3, solo | 4, with a teammate |
| Total | 26 of 45 | 35 of 45 |

## Status after the fixes (7 December, evening)

| Section | State |
|---|---|
| 1. Solo founder | Open. Needs a person. The team file now says the truth and names the one hire that matters |
| 2. No customer | Open. Needs ten tutor conversations |
| 3. Generated feel | README rewritten short. Specs stay in the repo as background, linked last |
| 4. Every node is yours | Fixed. A student can pay the deposit from their own node, proven over the internet against the public hub |
| 5. Sign ups stall | Fixed. Four free pool nodes and a job that hands them out |
| 6. Demo on a laptop | Fixed. AWS EC2 with services that start on boot |
| 7. Stale quest draft | Replaced by a kit against the real 15 fields. The answers themselves must be written by hand |
| 8. Headline | Demo page and README lead with "Lessons that cannot go unpaid" |
| 9. Money and regulation | Facts listed in the quest kit, fields 12 and 15 |
| 10. Small things | Banner fixed, dead scripts removed. TURN relay and the video still open |

## The order to do it in

1. Move the backend off the laptop.
2. Fix or fence the sign up pool.
3. Recruit one teammate and start ten tutor conversations.
4. Get one payer node you do not control and film it.
5. Cut the README and hide the specs from the judges' path.
6. Rewrite all 15 quest answers by hand against the real fields and submit.
7. Record the video around the booking guarantee.
