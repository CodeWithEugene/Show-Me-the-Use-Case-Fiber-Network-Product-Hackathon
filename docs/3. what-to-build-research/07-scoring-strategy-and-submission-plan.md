# Scoring strategy and submission plan

How Dakika is designed to score on every published criterion, and how to package the submission so judges see it.

## Criterion by criterion

| Criterion | How we score high | Evidence to show |
|---|---|---|
| Functional completeness | One closed loop on testnet. Book, deposit, session, per minute payments, end, receipt, withdrawal (labelled mock) | Hosted app, video, payment hashes in receipts |
| User flow and experience | Email login, no crypto words, one tap to start, live earnings counter, clear pause and resume states | Screen recording of a tutor onboarding in under 2 minutes |
| Relevance to Fiber Network and CKB | Per minute payments, hold invoice deposits, unilateral finality, multi hop through a hub, channel liquidity toward tutors | Architecture diagram, a "why not M-Pesa or Stripe" section, RPC calls listed |
| Technical soundness | Pinned fnn 0.10.1, gateway with three allow listed operations, retries, dry run preflight, tests | Test results, failure scenario video clip |
| User friendliness | Local currency display, caps, plain language receipts, mobile layout | Pilot tutor quotes |
| Market viability | Named beachhead, public commission tables, interviews and pilot data, revenue model, licensed partner path | Market write up with sources |
| Documentation quality | Evidence first README, runbook, what is mocked, architecture, Fiber explanation | README and docs folder |
| Practical usefulness | Real tutors used it with real students during the hackathon | Session counts and quotes |
| Potential for further development | Expansion to all paid time, shift work and Indonesia, Spark and DAO path, mainnet plan | Roadmap |

## What makes it memorable for first place

1. **A real user on camera.** A Kenyan tutor teaching a real student abroad, money arriving each minute. Almost no other entry will have this.
2. **The two money moments.** The student disappears and the tutor keeps every minute. The tutor no-shows and the deposit is cancelled automatically.
3. **A number judges can repeat.** "Keep 100 percent of your rate instead of 67."
4. **Fiber depth that core devs respect.** Hold invoices, invoice per tick with receiver side confirmation (because keysend is invisible to receivers), hub liquidity toward tutors, pinned versions, failure handling.

## Submission package checklist

1. Project summary in two sentences.
2. Target audience, market research with sources, product market fit evidence (interviews, pilot sessions), user acquisition plan.
3. Team name, members and roles.
4. Hosted app URL that stays live through January, with demo tutor and student accounts listed.
5. Video under 5 minutes.
6. Technical breakdown with an architecture diagram and a section on how and why Fiber is used.
7. Roadmap and go to market.
8. A table of what is real and what is mocked.
9. AI allowance claim with receipt.
10. Repository access for judges, tested from an outside account.
11. Screenshots compressed under 80 KB each.

## README structure (evidence first, as the winners did)

1. Evidence block. Live URL, video, demo accounts, network (Fiber testnet, fnn 0.10.1), example payment hashes, what is mocked.
2. The problem in three lines with one number.
3. How it works (diagram).
4. Why Fiber.
5. Run it locally (fiber-forge based) and deploy it (runbook).
6. Tests and failure handling.
7. Limitations and roadmap.

## Video script (about 4 minutes)

| Time | Scene |
|---|---|
| 0:00 to 0:30 | Amina, a tutor in Nairobi. "Preply kept my first lesson and a third of the rest. My student in Dubai pays me late." One number on screen |
| 0:30 to 1:00 | Amina signs up with email and shares her room link on WhatsApp. No wallet, no seed phrase |
| 1:00 to 1:30 | Student books and pays a deposit. "Held, released only if you miss the session" |
| 1:30 to 2:30 | Live lesson. Earnings counter ticks every minute, receipts stream in. The student sets a cap |
| 2:30 to 3:00 | Student closes the laptop. Payments stop, Amina's minutes are already hers |
| 3:00 to 3:20 | Tutor no-show scenario. Deposit cancelled automatically |
| 3:20 to 3:50 | Under the hood. Hub, channels, hold invoices, invoice per minute, what is mocked |
| 3:50 to 4:10 | Pilot results, business model, roadmap |

## Things that would sink us (avoid)

* A happy path only demo. Show failure and recovery on camera.
* Any crypto vocabulary in the user interface.
* A hosted demo that goes down in January. Keep the VPS paid and monitored.
* Editing the submitted repo during judging. Fork instead.
* Claiming stablecoin or M-Pesa features that are actually mocked without saying so.
* Submitting in the last hour. CKBoost has had bugs and uploads can fail.
