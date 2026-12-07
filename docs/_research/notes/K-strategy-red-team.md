# K. Strategy red team for Dakika

Written 7 December 2026, day 4 of 15, from the seat of a skeptical judge who is also an early stage VC partner. The brief was to find the reasons Dakika would not win first place, not to praise it. Every claim below points at a file in this repo. Where I give my own judgement rather than a sourced fact, I say so.

## Verdict in one paragraph

Keep the engine, sharpen the story, cut the scope by about 80 percent. As currently planned, Dakika is a very well researched entry that would probably make the shortlist and then lose the tally, for three reasons. First, every Fiber node in the system (student, hub, tutor) is run by Dakika, so a Fiber core engineer can fairly say the channel properties the pitch relies on ("final", "cannot be reversed", "never stiffed") are guarantees Dakika makes to itself. Second, the market evidence is a plan rather than a result, the pilot moves testnet money while the tutor is really paid some other way, and the headline comparison (Preply's 33 percent) is not the alternative a direct student actually uses. Third, the scope (16 features, 967 requirements, 1,251 tasks, apparently one builder) is the classic July losing pattern of a wide product half finished. The fix is not a pivot. It is to make one side of the payment genuinely independent of Dakika, prove the two money moments on camera, reframe the value against Wise and PayPal rather than Preply, and build only the closed loop. My estimate is 28 of 45 for the current plan as it is likely to be delivered, and 34 of 45 for the sharpened version.

## 1. Problem and demand

### 1.1 The pain is borrowed, not yet observed

Every pain figure in `docs/4. problem/03-evidence-and-numbers.md` is about freelancers in general or platforms in general. The file itself admits the gap.

> "No Kenya specific survey of unpaid freelancers was found" (`03-evidence-and-numbers.md`, Late payment table)

The persona that carries the whole story is invented and says so. `02-personas-and-scenarios.md` calls the personas "illustrative composites" and labels Amina's quote "to verify in interviews". The research plan scheduled 10 to 15 interviews for 4 to 7 December (`06-user-research-plan.md`), but on 7 December there is no `07-research-results.md`, and the submission draft still reads "{TO FILL. N tutor interviews and N survey responses ...}" (`docs/8. submission/submission/02-audience-market-pmf-acquisition.md`). Today the problem is a hypothesis with good secondary sources, not evidence.

What a judge will ask. How many Kenyan tutors teach students abroad directly, off platform, today? Nobody in the docs has a number. The 1.5M "earn in foreign currency" figure is labelled "Unaudited press" and covers all freelancing. The beachhead may be in the low thousands. That is fine for a wedge, but the docs size the market with the $8B to $12B global tutoring figure, which a VC will discount to zero.

### 1.2 Does per minute survive the team's own Sablier and Blendle evidence?

Partly, and the team has the wrong defence. The docs answer the Sablier evidence by saying "we do not sell per minute, we sell outcomes" (`04-recommendation-dakika-paid-live-sessions.md`, Honest risks). That concedes the point and leaves a gap. If per minute is only a mechanism, then the judge asks why the outcome needs that mechanism, and the honest answer is that most of the outcomes do not.

* "Never stiffed" is delivered by the student prefunding a balance, not by per minute settlement. A prepaid balance with a cap, charged at the end of the lesson, gives the tutor the same protection in a database. The per minute part only protects the tutor against the party holding the balance, which in this design is Dakika.
* "Pay only for minutes received" is metering. Clarity.fm and Cambly meter per minute and charge at the end. Metering needs no channel.
* "Paid today" is a payout policy, not a rail property.
* "No-shows are paid for" is the one guarantee where a hold invoice is genuinely better than a ledger, because the money is conditionally committed without anyone holding it. Note that Nyebrang (the most advanced December rival) already ships "hold invoice deposits with auto refund" (`F-occupied-idea-space.md`, line 173), so this is not unique either.

The better defence, which the docs miss entirely, is that live time is already priced per minute in real markets. Cambly pays tutors per minute. Over the phone interpretation is billed per minute across the industry. Clarity.fm prices expert calls per minute. That is evidence that buyers accept per minute pricing for live time, which Sablier (vesting and payroll) and Blendle (articles) do not contradict. Use it. (These analogues are my knowledge, not sourced in the repo. Verify before citing.)

The Blendle lesson still bites on the student side. `03-evidence-and-numbers.md` says "Per item decisions kill micropayments", and the product answers with a single cap. Good. But a parent watching a meter tick during a child's lesson is a mental transaction cost the cap does not remove. Parents of IGCSE students buy packages because they want a predictable monthly bill. Persona Fatima's stated wish is to "top up once a month", which is a prepaid package with a refund for unused minutes, not a meter.

### 1.3 Who actually pays, and would they fund this balance?

The payer is a parent in Dubai or an adult learner in Poland. In production that person must fund a balance through an on ramp partner the docs have not named, holding a stablecoin (RUSD) that today cannot be obtained ("the RUSD faucet was failing on 4 December", `04-fiber-integration-design.md`). Today that parent pays by Wise, WorldRemit or bank transfer, which takes minutes and costs roughly 1 to 3 percent. The docs compare Dakika to Preply's 33 percent, but Preply is the alternative for students the tutor does not have yet. For the direct students Dakika targets, the alternative is a monthly Wise transfer.

Do the full cost honestly. 2.5 percent hub fee, plus the on ramp partner's card or bank fee (often 1 to 4 percent, and the partner prices in chargebacks, because a card top up can still be charged back at the partner), plus about 1 percent cash out spread, plus FX into KES. That is roughly 5 to 8 percent all in, against Wise at roughly 1 to 2 percent. "Keep 100 percent of your rate" is technically true only because the cost moved to the student and to the cash out step. A VC will do this sum in the first five minutes. (Fee ranges are my estimates for illustration, not sourced in the repo.)

The other question nobody asks in the docs is whether tutors already have a simpler fix. A tutor whose direct students pay late can ask for payment in advance for a block of lessons. The real pain may be bargaining power, not rails. The interview script should test this directly ("Why not ask for payment up front?").

### 1.4 Is the custodial hosted node model fatal?

Custody alone is not fatal. CKB KeyWay won second place in July with hosted nodes behind email login, and judges praised that "wallet, node, and channel complexity is largely hidden" (`02-rules-deliverables-and-judging.md`). The problem is narrower and worse. In Dakika, Dakika runs all three nodes and also funds the student's channel from its own treasury (`04-fiber-integration-design.md`, section C, "Treasury sends testnet CKB on chain to the student node"). So in the demo, every payment is Dakika moving Dakika's CKB between three keys Dakika holds, with a 2.5 percent fee paid by Dakika to Dakika.

That is the "database with extra steps" critique in its strongest form, and an engineer judge does not need to dig to see it. The docs already know. `05-root-causes-and-why-fiber.md` concedes the unilateral claim "holds against the student but not against Dakika". But the student is also Dakika hosted, so it does not really hold against the student either. The student cannot reverse a payment because the student never had keys.

## 2. Fiber relevance

### 2.1 What is genuinely Fiber native

* Hold invoices for deposits, with settle and cancel. This is real and respected (quake wrote the official escrow demo with hold invoices).
* Multi hop routing through a hub with inbound liquidity opened toward each receiver. This is how an LSP works and judges will recognise it.
* Using the hub's `tlc_fee_proportional_millionths` as the business fee is a neat idea, if spike D2 passes.
* Per tick invoices instead of keysend, because receivers cannot see keysend over RPC. This is a correct, non obvious choice that shows real reading of the RPC.

### 2.2 Claims that are overstated

| Claim in the docs | Where | Problem |
|---|---|---|
| "Each settled minute is final in the tutor's channel and cannot be reversed by the student" | `05-root-causes-and-why-fiber.md` | The student holds no keys, so reversal was never possible. The guarantee is that Dakika will not reverse it |
| "Settled channel payments cannot be reversed or clawed back, unlike PayPal or card payments" | `04-recommendation...md`, guarantees table | True at protocol level, but the tutor's channel is with Dakika's hub and Dakika holds the tutor's key. Dakika can move the money. Say so in the same sentence |
| "Receipts are verifiable against the Fiber payment records" | `04-recommendation...md`, End and receipts | Off chain payments leave no public record. Records live on nodes Dakika runs, so verification means trusting Dakika |
| "This is a Fiber native business model. Dakika is a routing node that earns fees for liquidity" | `04-fiber-integration-design.md` | Tutors have exactly one channel, to the hub. That is a monopoly fee on a captive route, not a market routing fee |
| "Bounded authority. Dakika can only pay the agreed tutor at the agreed rate" | `04-recommendation...md` | These are checks in Dakika's own gateway on Dakika's own nodes. Hanssen in particular rewards bounds enforced by CKB scripts or by keys the user holds, not operator software |
| "Idea A is the only candidate that uses all four" channel properties | `03-candidates-evaluated.md` | Unilateral claim and no shared trusted operator, two of the four, are absent in the hosted build. The 5 on "Fiber beats ledger" in the scoreboard is generous. I would score it 3 as designed |
| "Real Fiber nodes" for tutors and students, "Real people, testnet money" pilot | `08-real-vs-mocked-and-assumptions.md` | Honest, but it means the pilot cannot test the core promise. The tutor's real pay still arrives by PayPal or Wise |

### 2.3 What chenyukang and quake would poke at

1. "Who holds the keys for each of the three nodes in your demo, and who funded the student's channel?" The answer is Dakika, Dakika, Dakika, and Dakika.
2. "Your D3 spike relies on `cancel_invoice` working on a `Received` hold invoice, which the RPC docs say is not supported. You read it in the source. Did you test it?" `04-spikes-and-decisions.md` shows D1, D2 and D3 as "Result. _to fill_" on day 4.
3. "A hold invoice locks liquidity on the student to hub and hub to tutor channels for at least 16 hours (`final_expiry_delta` minimum). What happens when one tutor has ten bookings?" The hub channel to a pilot tutor is 3,000 CKB and each deposit is 250 CKB, so a tutor's inbound is visibly consumed by held deposits.
4. "Sixty `new_invoice`, `parse_invoice`, `send_payment`, `get_payment`, `get_invoice` cycles an hour per session on testnet. What is your measured success rate and latency?" The pilot target is 98 percent per tick, never measured yet.
5. "Known issue 1791 can force close a channel on a 14 to 30 second network drop during an in flight payment." The docs list it. A judge will ask what the user sees after a force close mid lesson.
6. "At mainnet, the hub must pre-fund inbound for every tutor. How much capital per tutor, and who pays for it?" The testnet budget is 3,000 to 6,000 CKB per tutor. At scale that is locked working capital, which erodes the "high margin" claim in `06-business-model-go-to-market-and-roadmap.md`.
7. "Why CKB priced at a fixed demo rate, not RUSD?" Volatility is the first objection a tutor and a VC will raise, and RUSD is a stretch goal.

## 3. Market viability for BRI Ventures and MDI Ventures

The docs are candid that the advisor fit is weak (Advisor fit scored 3 in `03-candidates-evaluated.md`) and then try to bridge it with an Indonesia paragraph. The bridge does not hold.

* The only Indonesian use the docs allow is "Indonesians who sell time to clients abroad (for example teaching Bahasa Indonesia)" (`06-business-model...md`). That is a niche of a niche. Domestic Indonesian tutoring, where the volume is, cannot use a stablecoin rail because "Law 7 of 2011 makes the rupiah the only" legal payment currency (`E-market-research.md`).
* The BRI angle ("verified session history is a cash flow record that can support micro lending") is already Serio's pitch, which ships "an ed25519 signed income credential for lenders" today (`F-occupied-idea-space.md`, line 177). Using it would look derivative.
* Unit economics are stated honestly. 1,000 active tutors is about $28,000 a month (`06-business-model...md`). A corporate VC sees a lifestyle business unless the "Dakika for Teams" agency or school channel is real.
* Against the competitor field. Nyebrang already has a live demo, a video, its own LSP, hold invoice deposits and a licensed rupiah off ramp roadmap, all pointed straight at the advisors' home market. Serio already owns cross border worker payouts with credit evidence. Dakika avoids both crowds, which is good for the shortlist, but it cannot win the VC lens against them. It should not try. Win the engineer lens and the product lens, and present the advisor angle as one honest line about agencies and schools, not a paragraph about Indonesia.
* Kenya is not empty. Dular has 30 real Kenyan users on Fiber (`05-judges-and-likely-competitors.md`) and published that "reliability and offline receivers were its hardest problems". Cite Dular's lessons in the technical breakdown. It shows you read the ecosystem and it pre-empts the comparison.

## 4. Execution risk

### 4.1 Scope

`docs/specs/analysis-report.md` totals 144 user stories, 967 requirements, 159 success criteria and 1,251 tasks. `docs/8. submission/submission/03-team.md` defaults to "A solo entry by CodeWithEugene". With 11 days left that is over 100 tasks a day. The scope includes a public API with webhooks and API keys (011), an operator console (012), analytics and referrals (015), a marketing site with a help centre and SEO (003), a brand system (002), and legal and safeguarding pages (014). None of these move a criterion as much as one more failure path working on camera. July's lesson, quoted in `06-patterns-and-lessons-for-december.md`, is that "A narrow scope finished beats a wide scope half done".

A second risk is perception. The July organiser warned that "purely AI generated projects are likely to score poorly". A 1,251 task spec, 16 feature folders with identical structure and 57 numbered decisions in the first two days will read to a judge as agent output unless the README and video carry an obvious human voice and real user footage.

### 4.2 Where the build actually is

On 7 December the plan says day 4 should end with "A 10 minute session pays 10 ticks and every tick is `Paid` on the tutor node" (`03-day-by-day-plan.md`). The repo has about 7,500 lines of TypeScript including a gateway and a session engine, but the last commit is 5 December, the infra folder holds only a dev compose file, and spikes D1, D2 and D3 have no recorded result. There is no evidence yet in the repo that a single payment has moved student to hub to tutor on testnet. Everything above the gateway is unproven until that happens.

### 4.3 The real demo critical path

1. Hub running on a VPS, funded, `ChannelReady` to bottle or bracer.
2. Two hosted user nodes, hub channel toward the tutor, student channel to the hub.
3. One tick paid, then sixty in a row, measured.
4. Hold invoice paid, settled. Hold invoice paid, cancelled while `Received` (D3).
5. Session engine with presence pause and resume, cap, end.
6. One live screen for each side, one receipt.
7. Demo mode with two demo accounts and demo speed.
8. Hosted, video recorded, README written.

That is the whole thing that scores. Everything else is optional.

### 4.4 Single points of failure

| Risk | Why it is a single point | Likelihood in my judgement |
|---|---|---|
| Testnet liquidity | The budget needs about 45,000 testnet CKB (`04-fiber-integration-design.md`). If the faucet and DevRel do not deliver, channel sizes and demo sessions shrink | Medium |
| D3 hold invoice cancel in `Received` | The tutor no-show money moment, one of the two video highlights, depends on behaviour the RPC docs say is unsupported. The fallback (settle then refund) is visibly worse | Medium |
| D2 hub fee | The "Fiber native business model" claim rests on it. Fallback is a separate fee invoice, which is fine but loses the line | Low to medium |
| Pilot recruitment | Needs Kenyan tutors plus their real foreign students, coached through a testnet balance, in one week, with minors likely involved. The pilot is scheduled for 13 to 14 December, leaving no slack | High |
| Testnet stability | Force close on network drops (issue 1791), gossip delay after `ChannelReady`, a live demo by judges in January | Medium |
| One builder | Any illness or a two day bug on the Fiber side ends the plan | High impact |

## 5. What a first place entry looks like

### 5.1 Options considered

| Option | What changes | Cost with 11 days left | Verdict |
|---|---|---|---|
| Keep as planned | Nothing | Very high scope | Likely shortlist, unlikely first |
| Sharpen | Same audience and engine. Make the payer side independent of Dakika, reframe value, cut scope to one loop | Low, mostly cuts | **Recommended** |
| Pivot to interpreters or expert calls | Same engine, buyers who already pay per minute and are often businesses | Rewrite docs, recruit a new audience in a week | Better market story, worse evidence and timing. Keep as roadmap proof that per minute pricing is normal |
| Pivot to deposit bookings only | Drop the meter, keep hold invoices | Low build risk | Thinner Fiber use, and Nyebrang already does deposits |
| Pivot to shift pay | Same engine, Indonesian EWA angle for the advisors | High, needs an employer pilot this week | No, the docs' own reasons in `08-alternatives...md` still hold |

### 5.2 The sharpened Dakika, concretely

1. **Make one side of the payment genuinely not Dakika's.** The smallest credible version is to let the deposit, and ideally the session, be paid by a node Dakika does not control. Options in order of effort. (a) A "pay from your own Fiber node" path for the booking deposit, so a judge with any testnet node pays the hold invoice and sees it settle or cancel. (b) A tiny payer script or page that a judge runs against their own node to pay per minute ticks. (c) The student as a browser node with keys in the browser (fiber-js), with the call outside the room, which removes the COOP and COEP conflict the docs cite. Even (a) alone turns "Dakika moves its own money" into "a stranger's money was conditionally committed and released by protocol". Keep hosted tutor nodes, KeyWay style, and say so plainly.
2. **Rewrite every guarantee with its trust boundary in the same sentence.** For example, "Once a minute is paid, the student cannot take it back. In this testnet build Dakika hosts your account, the same way a bank does, and the roadmap moves the keys to your phone." Delete "verifiable against Fiber records" or replace it with "matched against both nodes by our reconciliation job, with payment hashes listed".
3. **Change the comparison.** Stop leading with Preply's 33 percent. Lead with the direct student status quo (monthly Wise or PayPal, prepaid blocks, chasing, no-shows unpaid) and with the two outcomes only Dakika gives, which are no-shows paid by protocol and a lesson that is paid when it ends. Show the full all in cost honestly next to Wise.
4. **Defend per minute with the right evidence.** Cambly, over the phone interpretation and Clarity.fm already price live time per minute (verify and cite). Then say metering is common and the new part is settlement at the pace of the lesson with no card and no custodian on the payer side.
5. **Cut scope to the critical path in 4.3.** Freeze 011, 012 (keep a public health endpoint and the `/demo-status` page), 015 (keep a consent line), 010 (demo accounts need no email), most of 003 (one landing page) and 014 (one terms and privacy page). Move their spec folders under a "Later" heading in the README so the work still shows as roadmap.
6. **Make the evidence real and small.** Ten tutor interviews with one quantified table (lessons unpaid, amount owed, days late, how they handle no-shows, why they do not ask for prepayment) beats a pilot of three testnet sessions. Run one or two pilot sessions only if they come easily, and present them as usability tests, not traction.
7. **One memorable artifact.** Optional and only with your explicit decision, because real money is involved. A single real money lesson on Fiber mainnet for a few cents a minute between two crypto literate people (for example a Kiswahili lesson for a CKB community member abroad), with payment hashes in the README. That would be the first per minute paid lesson on Fiber mainnet and no rival will have it. If custody of real funds on hosted nodes is uncomfortable, skip it.
8. **Answer the advisors in three lines, not a section.** Agencies and language schools paying tutors as the B2B channel, a licensed off ramp named per country, and a frank statement that domestic Indonesian use waits for regulation.
9. **Make the human visible.** A short README written in your own voice, real interview quotes, a video with a real tutor on camera. This directly answers the "lacked the uniqueness and character" critique.

### 5.3 Scoring estimate, 1 to 5 per criterion

The current plan is scored as I expect it to be delivered on 18 December given the scope, not as specified.

| Criterion | Current plan | Sharpened | Why the difference |
|---|---|---|---|
| Functional completeness | 3 | 4 | Wide scope risks half finished features. A narrow loop with two failure paths on camera reads as complete |
| User flow and experience | 4 | 4 | Already strong design intent, no crypto words, live counter |
| Relevance to Fiber and CKB | 3 | 4 | An independent payer, or a judge paying a hold invoice from their own node, removes the "own money between own keys" objection |
| Technical soundness | 3 | 4 | Time saved goes into measured tick success rate, D3 tested, force close handling shown |
| User friendliness | 4 | 4 | Unchanged |
| Market viability | 2 | 3 | Honest all in cost, real interview numbers and the right comparison move it from assertion to evidence. Still a small wedge |
| Documentation quality | 4 | 4 | Docs are thorough. Shorter human README offsets the AI volume perception |
| Practical usefulness | 2 | 3 | Testnet pilot is theatre today. Real interviews and, optionally, one real money lesson make it concrete |
| Potential for further development | 3 | 4 | Agencies, interpreters and expert calls as a credible expansion, non custodial payer already started |
| **Total of 45** | **28** | **34** | |

For reference, I would put the strongest likely rivals at roughly 31 to 35 (Nyebrang strong on completeness and advisor fit, Serio strong on completeness and Fiber use, a late entry from a previous winner strong on everything). 34 is a first place contender. 28 is a shortlist entry.

## 6. What to do this week, in order

1. Today. Get one tick from student to hub to tutor on testnet and write the result into D1. Then sixty in a row with a measured success rate.
2. Tomorrow. Run D3 (cancel a `Received` hold invoice) and D2 (hub fee). If D3 fails, decide the fallback immediately and adjust the video script.
3. Cut the scope as in 5.2 point 5 and write the cut list into `docs/specs/decisions.md` so the spec stays honest.
4. In parallel, ten tutor interviews with the added "why not prepay" question. Results file by 11 December.
5. By 12 December. Independent payer path (option a at minimum).
6. 13 to 15 December. Failure paths on camera, demo mode, hosted.
7. 16 to 17 December. README in your own voice, video, submission fields. Submit on 18 December by midday Nairobi.

## Sources used

`docs/1. all-hackathon-info/02-rules-deliverables-and-judging.md`, `docs/2. previous-ckboost-hackathon-winners/05-judges-and-likely-competitors.md` and `06-patterns-and-lessons-for-december.md`, `docs/3. what-to-build-research/02`, `03`, `04`, `06`, `07` and `08`, all of `docs/4. problem/`, `docs/5. solution/01`, `04` and `08`, `docs/7. build-steps/03-day-by-day-plan.md` and `04-spikes-and-decisions.md`, `docs/8. submission/submission/02` and `03`, `docs/_research/notes/E`, `F` and `G`, `docs/specs/README.md`, `docs/specs/decisions.md`, `docs/specs/analysis-report.md`, and the `server/src` tree. Analogues (Cambly, interpretation billing, Clarity.fm) and fee ranges for on ramps and Wise are my own knowledge and are marked for verification.
