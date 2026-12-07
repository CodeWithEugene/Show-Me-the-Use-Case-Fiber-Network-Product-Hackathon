# Fiber hackathon welcome email, complete notes

Everything from the 5 December 2026 welcome email from Neon at Nervos Community Catalyst in one file. It covers the message, every link in it, the four workshop recordings, the Fiber release, the CKBoost quests, the resources, and an audit of the notes. Sources were read on 7 December 2026.

## Contents

1. [Welcome email from Nervos Community Catalyst](#welcome-email-from-nervos-community-catalyst)
2. [Announcement, CKBoost, and support](#announcement-ckboost-and-support)
3. [Fiber release and Hosted LSP](#fiber-release-and-hosted-lsp)
4. [Workshop 1. Building a successful blockchain startup](#workshop-1-building-a-successful-blockchain-startup)
5. [Workshop 2. Introduction to CKB development](#workshop-2-introduction-to-ckb-development)
6. [Workshop 3. Introduction to Fiber Network and Hosted LSP](#workshop-3-introduction-to-fiber-network-and-hosted-lsp)
7. [Workshop 4. What makes a startup investable](#workshop-4-what-makes-a-startup-investable)
8. [Resource and file index](#resource-and-file-index)
9. [Audit of the first set of notes](#audit-of-the-first-set-of-notes)

## What matters for the submission

* The welcome email confirms successful registration. CKBoost showed **Registration** and **Share your project details** on 7 December. The organizer says a separate final deliverables quest opens during the last week.
* The organizer sets the deadline at **23:59 UTC on Friday 18 December 2026**. That is **02:59 on Saturday 19 December in Nairobi**. CKBoost's campaign end date display says 19 December.
* A new product for a defined audience must work end to end. The public interface and demo video together can show the Fiber flow. Give judges private code access and identify simulated or incomplete parts.
* The email's two Fiber release links both lead to `v0.11.0-rc1`, the first Hosted LSP release candidate. The release is for devnet and testnet. The event provides no shared public LSP, and ordinary Fiber nodes remain an option.
* The workshops explain what counts as customer evidence, how to build on CKB, how Fiber payments and Hosted LSP work, and how investors judge a young business.

## Source boundaries

The [public announcement](https://talk.nervos.org/t/11371) and the [5 December update](https://talk.nervos.org/t/11371/10) provide official rules and public counterparts to the private email. Each workshop file cites its recording and uses timestamps from the YouTube transcript or the publisher's chapter list. Technical implementation details use the tagged Fiber guide when the version matters.

Gmail displayed four YouTube previews and no separate downloadable attachment. The participant has requested to join Build on CKB. The public invite shows the group's purpose and does not show its messages. Updates shared only in the group remain unverified.


---

## Welcome email from Nervos Community Catalyst

| Item | What Gmail showed |
|---|---|
| Subject | “Welcome to the Fiber Network Product Hackathon! (latest updates)” |
| From | Neon CKB Community, `neon@nervos.community` |
| Date | 5 December 2026, 5:40 p.m. as displayed by Gmail |
| Signoff | Neon, Nervos Community Catalyst |
| Attachments area | Four YouTube previews that match the workshop links in the message body |

The welcome email confirms successful registration for the Show Me the Use Case Fiber Network Product Hackathon. The organizer directs participants to the announcement for the mission, resources, judging criteria, example demos, and important dates. The [public update posted on the same day](https://talk.nervos.org/t/11371/10) covers the project's CKBoost quest, expands the four workshop summaries, and repeats the AI guidance.

### Instructions from the organizer

1. Read the [Nervos Talk announcement](https://talk.nervos.org/t/11371) for the full event brief, rules, resources, and examples.
2. Use [Build on CKB](https://t.me/+FpFa74ubID4xNzg0) for day to day updates, questions, and issue reports.
3. Submit through the [CKBoost campaign](https://ckboost.netlify.app/campaign/0x279c0e333974713deec12ddb210bb787ae07ae54b884cbc141d26fe9f03ca450). The final quest opens during the last week. The [campaign notes](#announcement-ckboost-and-support) describe the separate project details quest already visible on 7 December.
4. Review AI output before submitting it. The email says unedited AI content in quest answers is easy to spot and will score poorly.
5. Use the registration week sessions to prepare a case for the product. Explain the problem, the market size, the exact end user, how users find and start using the product, and how the product earns revenue and covers ongoing costs.
6. Build a team with complementary skills where possible. Neon encourages participants to recruit people who bring skills the team lacks, including people who do not write code. The email informally calls the MDI speaker its CEO. The workshop identifies the speaker as Alvin Evander, and the [official announcement](https://talk.nervos.org/t/11371) lists him as a vice president. Solo entries remain eligible under the rules.
7. Teams can use Fiber's Hosted LSP implementation. Both linked words in the relevant sentence, “latest” and “deployment of Fiber,” resolve to the same [`v0.11.0-rc1` release](https://github.com/nervosnetwork/fiber/releases/tag/v0.11.0-rc1). The hackathon offers no shared public LSP. Teams operate the Fiber service they need locally or on a public server. See the [release and deployment notes](#fiber-release-and-hosted-lsp).

### How the organizer expects teams to use AI

The organizer permits AI to help build faster and holds the submitting team responsible for the result. A small working project the team can explain is stronger than a large project the team does not understand. The public update credits `chenyukang` for these guidelines.

#### Seven things to do

| Guidance | What the email asks teams to demonstrate |
|---|---|
| Understand every accepted change | Read and review generated code. Explain how it works, why it exists, and how it can fail. Verify any explanation an AI gives you. |
| Keep the scope focused | Choose one clear problem. Finish the essential flow before adding anything. Add a feature only if it helps show why the idea works. |
| Keep code simple | Use clear names, small modules, and straightforward logic. Remove unused code, needless dependencies, and abstractions that have no purpose. |
| Make the interface clear | Use legible layouts and consistent styling. Make the main action easy to find and carry out. |
| Make the demo runnable locally | Start with setup and verify the complete path to the result. Mark anything mocked, unfinished, or reliant on an external service. |
| Write a useful README | Explain what the product does, how it uses Fiber, what it needs, and the exact demo steps. Include configuration examples and limitations. Write it yourself where possible and use AI to edit for accuracy and readability. |
| Test what matters | Test the main user flow and important failure cases. Run the README commands from a fresh checkout before submitting. |

#### Five things to avoid

1. Do not submit content or code you have not checked and cannot explain. The team owns the result even if AI generated it.
2. Do not turn each AI suggestion into a feature. Extra screens, options, and frameworks can obscure the main idea.
3. Do not assume generated code is correct. Verify APIs, dependencies, error handling, and behavior that affects security.
4. Do not treat a passing build or a screenshot as a working demo. Show the whole flow operating end to end.
5. Do not submit an unreviewed generated README. Remove long introductions, repeated claims, and references to features or setup steps that do not work.

### Registration week recordings

| Recording | Speaker | Points covered in the email |
|---|---|---|
| [Building a Successful Blockchain Startup](#workshop-1-building-a-successful-blockchain-startup) | Markus Liman Rahardja, CEO of BRI Venture | Start with a painful, frequent, or costly problem. Speak with users, explain the outcome they get, and look for repeat use without rewards. Consider market size, user experience, security, regulation, token economics, and funding. Build, measure, and learn. |
| [Introduction to CKB development](#workshop-2-introduction-to-ckb-development) | Retric, CKB DevRel | Covers the Cell model, CKB-VM, and proof of work. The paid reading example shows user owned access rights, script authoring and testing, debugging, local deployment, and wallet and transaction support through CCC. The recording points to Spore, RGB++, and Fiber. The email says English and Vietnamese subtitles are available. |
| [Introduction to Fiber Network and Hosted LSP](#workshop-3-introduction-to-fiber-network-and-hosted-lsp) | JJy, CKB Dev | Covers fast, low cost payments off chain, micropayments, channels, routing across multiple hops, and liquidity. A Hosted LSP handles network connectivity when a mobile app cannot stay online. The wallet keeps the keys that authorize its funds. |
| [What Makes a Startup Investable? An Investor's Perspective](#workshop-4-what-makes-a-startup-investable) | Alvin Evander, MDI Ventures | Covers team, market, solution, monetization, traction, and defensibility. The talk discusses founder fit and commitment, complementary skills and execution, recurring revenue, margins, customer acquisition cost, market timing, competition, retention, funding stages, investor meetings, and red flags. |

### Getting help

Use [Build on CKB](https://t.me/+FpFa74ubID4xNzg0) for technical and administrative questions. Neon and DevRel answer there. Contact `neon@nervos.community` for private questions or to report a teammate missing from the mailing list. Neon asks participants to allow **one to two days** for a reply because team members are in different time zones.

Gmail presents the four recordings under **Attachments area**. Each preview corresponds to a workshop in the message. There is no separate PDF, slide deck, spreadsheet, archive, or Drive file attached. The [resource and file index](#resource-and-file-index) records the verified destinations.

---

## Announcement, CKBoost, and support

Sources are the [official Nervos Talk announcement](https://talk.nervos.org/t/11371), its [registration update](https://talk.nervos.org/t/11371/9) and [5 December update](https://talk.nervos.org/t/11371/10), the [CKBoost campaign](https://ckboost.netlify.app/campaign/0x279c0e333974713deec12ddb210bb787ae07ae54b884cbc141d26fe9f03ca450), and the welcome email. The quest list and fields below were visible in CKBoost on 7 December 2026.

### Mission and eligibility

Build a new product people can use that solves a real problem for a clearly defined audience. Explain why the payment properties of Fiber solve that problem, how the audience will hear about the product, how people will get started, and what supports ongoing use. Fiber is a payment channel network for peer to peer payments on CKB. The announcement describes regional and cross border payments, merchant checkout, gaming and digital goods, social and community payments, and metered services as examples. All entries compete together.

The event follows the July [Fiber Network Infrastructure Hackathon](https://talk.nervos.org/t/10418). The July event sought infrastructure. The December rules require a viable product for an end user and exclude infrastructure focused, preexisting, and repurposed projects from prize eligibility. Developers who are new to CKB can enter. Individuals and teams are eligible. The organizer encourages a mix of skills and says team size alone does not affect judging. A team is required for projects seeking support after the hackathon. Plagiarism disqualifies the entry from prizes.

Nervos Community Catalyst organizes the event. The Common Knowledge Base Association supports it together with the CKB, CKB DevRel, and Fiber teams. [BlockDev](https://x.com/blockdev_org) is the business advisory partner. The announcement identifies Markus Liman Rahardja of BRI Venture and Alvin Evander of MDI Venture as advisors. Prizewinning projects are invited to follow up with the venture advisors. The invitation is an opportunity to discuss next steps rather than an investment commitment.

### Dates

| Date in 2026 | What the sources say |
|---|---|
| 26 November | The organizer posted the announcement. |
| 27 November | Registration opened on CKBoost. The forum update says registration is required to submit and receive updates. |
| 30 November to 4 December | Preparation sessions and business advice. The four recordings have their own [workshop notes](#contents). |
| 4 to 18 December | The two week build window. The campaign and announcement specify UTC for event dates and deadlines. |
| 5 December | Neon said the event was live with more than 100 confirmed participants, posted the workshop recordings and AI guidance, and announced the project details quest. |
| Final week | The separate deliverables quest opens. The email and forum update give no precise unlock time. |
| Friday 18 December at 23:59 UTC | Official submission cutoff. In Nairobi this is Saturday 19 December at 02:59 EAT. |

The CKBoost overview displays an end date of 19 December. Use the stated cutoff of 18 December at 23:59 UTC for submission. The published rules say there are no deadline extensions and that late submissions without prior permission may be ineligible for prizes.

### Required deliverables

| Deliverable | What to cover |
|---|---|
| Project summary | What the product does and for whom |
| Market and audience | Target users, research, product and market fit, and acquisition strategy |
| Team | Team name and members |
| Hosted interface | A publicly accessible product interface |
| Video demonstration | A working product flow, including any Fiber actions that the public interface cannot perform on its own |
| Technical breakdown | The system and the role of Fiber in the product |
| Roadmap and market entry | Next product steps and how users will be reached |
| AI allowance claim | Up to $20 for AI tooling on a successful submission, if applicable |

Functional demonstrations are required. The announcement accepts a publicly hosted product interface together with a video that shows the Fiber connected flow. A written proposal alone does not qualify. Code can remain private if the judges get access. State which parts actually work and which are simulated or mocked. All entries go through CKBoost.

### Judging and prizes

The announcement lists nine criteria without assigning weights. They are functional completeness, user flow and experience, relevance to Fiber Network and CKB, technical soundness, user friendliness, market viability, documentation quality, practical usefulness, and potential for further development.

| Award | Amount |
|---|---:|
| First place | $6,500 |
| Second place | $4,000 |
| Third place | $3,000 |
| Fourth place | $2,000 |
| Fifth place | $1,000 |
| Commendations | $500 each for five projects |
| Best Team | $1,000 |
| Total | $20,000 |

### CKBoost campaign and quests

The campaign page is titled “Show Me the Use Case: Fiber Network Product Hackathon.” Its description mirrors the public announcement and tells participants to follow the Nervos Talk thread for updates. CKBoost requires CKB testnet tokens to complete quests. The campaign points to the [Nervos Pudge Faucet](https://faucet.nervos.org/). Both quest cards and all project questions are visible before starting a quest.

| Quest | Status on 7 December | What it asks for |
|---|---|---|
| Registration | Visible. 100 points, difficulty 1, estimate 30 minutes. | Enter your Telegram handle and email address. Add teammates' handles and email addresses if applicable. The welcome email confirms the intended recipient's registration. |
| Share your project details | Visible. 1,000 points, difficulty 2, estimate 30 minutes. | Complete all 15 fields. The card expressly says not to submit unedited AI generated content. |
| Final deliverables | Absent from the quest list at review. | The organizer says this quest opens during the last week. The announcement lists deliverables while the final form is still unpublished. |

The campaign summary displayed **active**, **Easy**, **48%** progress, **2** quests, **10,600** total points, and **106** completions. The Registration card displayed 106 completions and the project details card displayed zero. Those are labels shown by CKBoost at the time of review. The page does not establish the actual count of projects, the official deadline, or the status of any individual wallet.

The Rewards tab showed 10,600 points, no user defined token rewards distributed, and no token rewards configured for the campaign. The $20,000 prize table appears in the written event rules.

#### All 15 questions in Share your project details

| No. | CKBoost field | What the instructions ask for |
|---:|---|---|
| 1 | Team update | Update the roster if it changed after registration. Give each person's contribution and show how the skills complement each other. Nondevelopers are welcome. If you are solo, enter `N/A`. The field adds that the organiser strongly advises a one person team to bring someone on. |
| 2 | Team name | Give a name or enter `N/A`. |
| 3 | Project overview | Describe what you are building, who it is for, and what users can do. |
| 4 | Problem or pain point | Describe the real problem, its frequency, pain, or cost, and how people handle it today. |
| 5 | Value proposition | Give the principal user benefit or outcome in one or two sentences. |
| 6 | Target audience | Identify the specific people or organizations, their needs, and who is outside the target audience. |
| 7 | Market research and size | Show research with users or other sources. Estimate the total addressable, serviceable addressable, and serviceable obtainable markets and give the assumptions. |
| 8 | Competition and differentiation | List alternatives and competitors, explain the timing, and say why the product might be hard to copy or replace. |
| 9 | Product-market fit | State the evidence or assumptions for adoption and repeat use. Explain how you would tell whether use continues beyond temporary incentives. |
| 10 | Validation and traction | Report real world tests or validation conducted during the hackathon, if any. |
| 11 | User experience, onboarding and go-to-market | Explain discovery, first use, onboarding, ease of use, and the plan to reach and acquire customers. |
| 12 | Revenue model and sustainability | Explain pricing or the revenue model, ongoing costs, and assumptions about margins, acquisition cost, or token incentives. |
| 13 | Fiber use and system design | Explain where Fiber fits, why it improves the solution, the main user flow, and how the system parts work together. |
| 14 | Technical implementation and roadmap | List the stack and CKB or Fiber tools, scripts, or SDKs. Identify what works, what is incomplete or mocked, and what comes next. |
| 15 | Security, regulation and key risks | Identify material risks, relevant jurisdictions, safeguards, and topics that need expert advice. |

CKBoost labels the first three fields `social`, fields 13 and 14 `technical`, and the rest `content`. The requirement to fill all fields appears on the quest card. The organizer's public update explicitly names market research, user validation, the market entry plan, and how the project uses Fiber as required topics.

### Support and updates

The two Telegram links in the welcome email lead to the same [Build on CKB invite](https://t.me/+FpFa74ubID4xNzg0). The public page describes a developer group that offers CKB learning, access to DevRel, peer collaboration, weekly contribution prizes, and preparation for hackathons and community funding. It says the group is for developers only and asks members to be respectful and welcoming. The invite showed 213 members on 7 December.

Use the group for day to day updates, technical or administrative questions, and issue reports. The Fiber DevRel team can help with technical questions. The forum says registrants missing the welcome email can tell Neon in Telegram. The email offers `neon@nervos.community` for private questions or teammates missing from the list. The email asks for one to two days for a reply.

The participant has already requested to join. The public invite was readable. Group messages and any instructions posted only there remain unverified.

---

## Fiber release and Hosted LSP

Both Fiber hyperlinks in the welcome email, “latest” and “deployment of Fiber,” open the same [Fiber `v0.11.0-rc1` release](https://github.com/nervosnetwork/fiber/releases/tag/v0.11.0-rc1). GitHub dates the release to **27 November 2026** and marks it as a prerelease. The [tagged Hosted LSP guide](https://github.com/nervosnetwork/fiber/blob/v0.11.0-rc1/docs/lsp.md) documents the implementation in that version. The [Fiber workshop notes](#workshop-3-introduction-to-fiber-network-and-hosted-lsp) explain the protocol and the mobile wallet use case.

### Which version the sources mean

| Version | What the source says |
|---|---|
| [`v0.10.1`](https://github.com/nervosnetwork/fiber/releases/tag/v0.10.1) | Published 13 November and marked as the latest stable release on 7 December. It supports V2 peer messaging and lets existing V1 channels continue. It does not include Hosted LSP. The release fixes V2 shutdown and reestablishment recovery and aborts an unconfirmed externally funded channel when an input is already spent. |
| [`v0.11.0-rc1`](https://github.com/nervosnetwork/fiber/releases/tag/v0.11.0-rc1) | Published 27 November. This is the exact version the email links and the version the hackathon Hosted LSP tutorial pins. It includes the first Hosted LSP implementation and removes V1. Use it only on devnet or testnet. |
| [`v0.11.0-rc2`](https://github.com/nervosnetwork/fiber/releases/tag/v0.11.0-rc2) | Published 2 December. This was the newest prerelease on 7 December. The maintainers restrict it to devnet and testnet as well. RPC types and Hosted LSP APIs may change between candidates. |

The organizer does not provide a shared public LSP for this hackathon. Teams can run the Fiber service they need locally or on a public server. For a working demo, the organizer accepts a hosted interface and a recording that shows any Fiber connected actions the interface cannot expose. Public Fiber testnet peers and a shared public Hosted LSP are different services. Nothing in the email requires a team to adopt Hosted LSP.

Dakika's deployment runbook pins [`v0.10.1`](../../DEPLOYMENT.md#rules-that-are-easy-to-break). The email describes a new option for projects. It does not change the application's node version.

### Changes in the linked release

| Area | Release note and consequence |
|---|---|
| Peer protocol | V2 is the only channel protocol in `v0.11`. A peer must advertise `CHANNEL_V2` during `Init`. A V1 only peer is disconnected. Reserved V1 message IDs stay reserved, so V2 traffic remains compatible with `v0.10.x` peers that support V2, subject to the release's stated limitations. |
| Database | The database epoch changes to `20261113000001`. Supported V2 channel records from `v0.10.0-rc2` through `v0.10.1` migrate in place. Signing intents, nonce seeds, signatures, and replay history are kept. |
| V1 migration guard | An unfinished V1 channel blocks migration before any writes. The release says to finish or close such channels with the old binary first. Completed V1 records are archived outside V2 runtime tables. |
| State backup | Back up the complete data directory before migration. The old binary cannot use the migrated database. A stale backup is unsafe as live channel state once the upgraded node has signed newer commitments. |
| Public channel contracts | The deployed commitment lock must accept the 58 byte V2 arguments, including its feature byte, and the full 32 byte payment hash. The Fiber repository does not version the deployed contract code hash. |
| Watchtower | Its RPC clients must pass `channel_features: "0x1"` explicitly. Hosted watchtower settlement uses external funding and signatures from the tenant wallet. The operator no longer sponsors that settlement. Keep the service and database that cover old third party watchtower records. |
| Known issues | The release flags a V2 reconnect and nonce counter problem on affected `v0.10.1` channels. Those channels do not recover on their own, and migration can fail with `V2 active nonce counter mismatch`. V2 recovery, nonce rotation, and cooperative close replay are still stabilizing. |

The [full release comparison](https://github.com/nervosnetwork/fiber/compare/v0.10.1...v0.11.0-rc1) is linked from the release. The prerelease notes ask for the node version, migration outcome, and relevant channel and RPC logs when reporting problems. In particular, maintainers ask for reports from mixed version setups.

### Release assets

The linked release lists six built packages. GitHub also lists source archives in ZIP and tarball form. These are public release downloads, separate from the email's four video previews.

| Platform | Published asset |
|---|---|
| macOS, Apple silicon | `fnn_v0.11.0-rc1-aarch64-darwin-portable.tar.gz` |
| macOS, Intel | `fnn_v0.11.0-rc1-x86_64-darwin-portable.tar.gz` |
| Linux, ARM64 | `fnn_v0.11.0-rc1-aarch64-linux-portable.tar.gz` |
| Linux, x86_64 portable | `fnn_v0.11.0-rc1-x86_64-linux-portable.tar.gz` |
| Linux, x86_64 | `fnn_v0.11.0-rc1-x86_64-linux.tar.gz` |
| Windows, x86_64 | `fnn_v0.11.0-rc1-x86_64-windows.tar.gz` |

### Hosted LSP operator and wallet responsibilities

The service runs one public trampoline node and multiple isolated tenant runtimes. The public node peers with other Fiber nodes, advertises routes, and forwards payments. Each hosted tenant has one or more private channels to that public node. A tenant has no public peer listener or separate gossip actor. The service stores tenant channel, invoice, and payment data in separate namespaces within its Fiber database. It keeps the tenant protocol key in tenant runtime storage and limits which tenants are active at once. An active tenant cannot be evicted while relevant payments, signing, channel work, or deliveries are still live.

| Actor | Holds or does |
|---|---|
| LSP operator | Runs the Fiber node and tenant runtimes, keeps the tenant protocol identity key, creates and signs tenant invoices, forwards payments, and can hold an upstream conditional transfer for a limited time. |
| Wallet and signer | Holds `RootSigner` for registration and separate secret channel signing material. Verifies and signs channel updates. The CKB account that signs a funding transaction is a separate key domain. |
| Operator backend | Submits a signed registration proof with operator permission. Keeps operator credentials on the backend and returns a tenant token for the wallet's own scoped RPC calls. |
| CKB and independent chain access | The client verifies funding, settlement, and relevant chain state independently of the LSP. CKB enforces the funding and closing transactions. |

The tenant protocol key lets the LSP sign tenant invoices. It cannot authorize a valid external channel signature. The LSP does have control over availability, invoice construction, and buffered relay. This distinction is why the tagged guide says external signing by itself does not make the service trustless.

### Lifecycle in the tagged guide

1. The client verifies the trampoline public key and signs a registration proof with `RootSigner`. The proof binds the two public keys, a fresh 32 byte request ID, and a timestamp. The server accepts a proof up to five minutes old and tolerates up to 30 seconds of future clock skew. If a registration response is lost, sign a new proof with the same root key and a new request ID.
2. The operator calls `lsp_register_tenant`. The LSP derives the tenant ID and returns a tenant scoped Biscuit token. The default lifetime is 30 days. Operators can revoke tokens for future authenticated requests. Existing subscriptions require a separate disconnect for immediate removal.
3. The wallet calls `open_channel_with_external_funding` and submits a signed funding transaction. The private channel must exist before the wallet can receive. Sending needs spendable liquidity on the tenant's side, and receiving needs it on the trampoline side. The on chain wallet balance does not itself supply liquidity to an open channel.
4. The node stores pending signing requests. The client reads them by RPC or subscribes over WebSocket, checks each request with its SDK, and returns the signature. The wallet persists its signer state, reconciles pending requests after reconnecting, and verifies funding and chain state independently. WebSocket subscriptions replay current pending state and are not a complete delivery log.
5. The tenant sends with `send_payment` and checks `get_payment`. The payment enters the public network through the payer's trampoline. The recipient's hosted invoice can include a `TrampolineRouteHint` for the receiving trampoline. A payer must understand that invoice attribute. The [Hosted LSP concept page](https://www.fiber.world/docs/concept/liquidity/hosted-lsp) says `v0.10.1` payers cannot decode it, despite wider compatibility at the peer protocol layer.
6. To receive, the wallet creates an invoice. For a hold invoice where the wallet retains the secret, send only `payment_hash` to the LSP and keep the preimage in the wallet. Supplying `payment_preimage` gives the secret to the service. The tagged implementation does not accept incoming hosted invoices with `allow_mpp: true`, although a downstream send can split a payment.
7. When a supported incoming payment arrives, the public node can buffer the incoming conditional transfer until the tenant can settle. The tagged guide describes a default 24 hour buffer and a maximum configurable cap of seven days. The actual deadline can arrive sooner because invoice expiry and the remaining time on the conditional transfer also limit it. When the deadline passes, the transfer fails. Treat a pending payment as pending until the final result is confirmed.

The tagged guide describes durable delivery through `Deferred`, `Dispatching`, `InFlight`, and `SettlingUpstream` before a success or failure result. The operator can inspect a pending delivery, including attempt count and the most recent error. A transient route or peer failure can return a delivery to `Deferred` until the deadline. A permanent error, cancellation, or expiry fails the incoming transfer.

The `fnn` binary includes the LSP feature by default, but an operator enables `fiber`, `ckb`, `rpc`, and `lsp` in configuration and sets up Biscuit authentication. The built in watchtower must remain enabled. An operator needs `read("lsp")` for status and `write("lsp")` for registration and management. The guide describes tenant, pending delivery, and watchtower limits. These caps do not supply complete resource isolation or a push notification service for offline wallets. The official [operator guide](https://www.fiber.world/docs/operate/hosted-lsp) and [wallet guide](https://www.fiber.world/docs/build/sdk/hosted-lsp) show the setup and integration flow.

### What the linked learning material adds

The [hackathon onboarding guide](https://github.com/RetricSu/fiber-hackathon-docs/blob/master/onboarding.md) first teaches Fiber concepts, how to run a node, the initial transfer, and how to use the JavaScript SDK `@ckb-ccc/fiber` with an existing node. The optional Hosted LSP section is for apps that cannot keep a node on the user's device. It pins `v0.11.0-rc1` and the community TypeScript `fiber-lsp-sdk@0.1.1`, which requires Node.js 24 or later. The [tutorial](https://github.com/RetricSu/fiber-hackathon-docs/blob/master/tutorials/hosted-lsp.md) covers registering a tenant, opening a private channel, and sending or receiving about 1 CKB on devnet. Its generic prerequisites mention an organizer run LSP as one possibility. For this event, the welcome email and announcement explicitly say there is no shared public LSP.

The [official Rust signer SDK](https://github.com/nervosnetwork/fiber/tree/v0.11.0-rc1/crates/fiber-lsp-sdk) is a library for wallets. The app supplies networking and durable storage, including the signer state, and handles user confirmation. The community [TypeScript SDK integration guide](https://github.com/joii2020/fiber-lsp-sdk-ts/blob/ea859f95095a812160da0c9ca8972baea90b8370/docs/integration.md) targets the RC1 interface. The website's Hosted LSP guides were [merged on 7 December](https://github.com/nervosnetwork/fiber-docs/pull/140). Use the tagged guide for exact RC1 behavior.

---

## Workshop 1. Building a successful blockchain startup

**Speaker.** Markus Liman Rahardja, CEO of BRI Venture. **Recording.** [Nervos Nation on YouTube](https://youtu.be/-06aWaIQ04c), 29 minutes 24 seconds, published 30 November 2026. These notes use the English YouTube transcript, the publisher's description, and the [organizer's recap](https://talk.nervos.org/t/11371/10). Timestamps are approximate entry points into the talk.

### Workshop map

| Time | Topic |
|---|---|
| [0:05](https://youtu.be/-06aWaIQ04c?t=5) | Introduction and the sequence from customer validation to business model validation |
| [1:50](https://youtu.be/-06aWaIQ04c?t=110) | A real problem, the market opportunity, and where blockchain helps |
| [7:13](https://youtu.be/-06aWaIQ04c?t=433) | Market sizing and the share a team can realistically reach |
| [8:43](https://youtu.be/-06aWaIQ04c?t=523) | Customer interviews and demand validation |
| [12:57](https://youtu.be/-06aWaIQ04c?t=777) | Explain the value clearly in one sentence |
| [17:29](https://youtu.be/-06aWaIQ04c?t=1049) | Product market fit, repeat use, and misleading signals |
| [22:54](https://youtu.be/-06aWaIQ04c?t=1374) | What makes a product feasible, repeatable, profitable, and defensible |
| [24:04](https://youtu.be/-06aWaIQ04c?t=1444) | Six recurring challenges and the closing advice |

### Start with a problem worth solving

The workshop opens with three questions. Does a customer have a real problem a solution can address? Will people keep using a product for that problem? Can the team turn the product into a sustainable business? Technical feasibility matters, but it answers only one part of the first question.

The speaker looks for problems that are painful, frequent, or costly, and groups that existing products underserve. A problem can qualify without meeting all four conditions. A useful starting point is a problem the founder has experienced or observed in an industry the team understands. Check what changed to make a solution possible now, whether the customer needs it now, and which customers existing options miss.

Blockchain can help when several parties need a shared record, those parties cannot fully trust one another, value must move across borders or in very small increments, or ownership and history should be independently verifiable. Use those properties to explain why the technology matters to the customer. The choice of chain and list of technical features do not establish demand.

### Size the opportunity

| Term | Meaning in the workshop |
|---|---|
| Total addressable market, TAM | Everyone who experiences the problem or could buy a solution at the broadest level. |
| Serviceable addressable market, SAM | The part the product can serve under its market, geography, product, and distribution constraints. |
| Serviceable obtainable market, SOM | The share the team can realistically win. Markus uses the next two or three years as a planning window. |

Keep the inputs behind each estimate. A smaller realistic share linked to a reachable audience says more about the business than a large market figure without a way to reach those customers. The [investability workshop](#workshop-4-what-makes-a-startup-investable) expands on how to calculate the estimate from individual customers and distribution.

### Validate the customer and the demand

Describe who the customer is, what they try to do, what they used the last time, and what it cost them. Start with one group before broadening. Interview people beyond the team's friends. Ask about actual behavior and alternatives so that the conversation does not collapse into compliments about the idea.

Early signals get stronger when participants make a commitment. Start with conversations to verify the problem. An interested person who leaves contact information for a waitlist has done more than say they like an idea. A customer who signs up for a pilot, places a preorder, or pays has provided stronger evidence. Distinguish customers who ask when they can use the product or bring a use case from people who respond only while a reward is available.

### State a clear value proposition

Describe the customer, their problem, the benefit they get, and how the result compares with their current alternative. The speaker uses a plain language test. If a grandparent can explain what the company does after one sentence, the idea is easier to communicate. A proposition should be clear, specific to the problem, and believable.

Map the customer's job, pain, and desired gains to what the product does. The speaker contrasts a feature description about off chain payment channels with a user benefit about paying small amounts promptly. A technical mechanism belongs in the explanation after the reader understands the result it produces.

### Recognize product market fit

The speaker looks for people who come back without reminders or rewards, recommend the product to others, and would miss it if it disappeared. In a retention chart, a group that continues using the product after the initial drop can reveal the customers receiving ongoing value. Follow the cohort over time. A short test can provide early evidence of repeat use without proving broad product market fit.

High token prices, large total value locked, and airdrop activity can coexist with weak adoption. Measure product behavior after incentives end. Launching a token ahead of a useful product and making the interface so complex that only crypto experts can use it can obscure demand. Build for one audience, measure what it does, and change the product based on what the team learns.

The workshop describes a progression. A feasible solution can become a repeatable product. Repeatable use gives the team a chance to scale. Scaling still requires revenue, a path to profitability, and a defensible position that can last when competitors appear.

### Six recurring challenges

| Challenge | Advice given |
|---|---|
| User experience | Keep wallet, key, and fee complexity out of the main path where possible. Use familiar interactions and make fees understandable. |
| Security | Review and audit the code before launch. Plan what to do if something goes wrong. |
| Regulation | Learn the rules for the market and product. Get qualified advice before launch, especially when institutions or regulated payments are involved. |
| Cold start | Work with one small community before launch. Bring the two sides of a network together early enough that early users get value. |
| Token design | Tie the token to a concrete product function where one is needed. A costly incentive cannot substitute for demand. |
| Funding and runway | Know cash burn and account for market cycles while balancing fundraising, building, and survival. Spend as if capital may be hard to replace. |

The closing guidance returns to the same order. Start with the problem, validate before building, measure retention without rewards, and have a fallback plan for known risks.

### Where the workshop maps to CKBoost

The discussion directly supports [the fields](#all-15-questions-in-share-your-project-details) on problem, value proposition, audience, market size, product market fit, validation, and onboarding. Separate what an actual user did during the hackathon from what the team expects a larger market to do. Retention, a paid commitment, and a stated preference are three different kinds of evidence.

---

## Workshop 2. Introduction to CKB development

**Speaker.** Retric, CKB DevRel, identified as `RetricSu` on Nervos Talk. **Recording.** [Nervos Nation on YouTube](https://youtu.be/qteVuDGQbTc), 21 minutes 33 seconds, published 1 December 2026. These notes use the English YouTube transcript, the publisher's chapters and description, the [organizer's recap](https://talk.nervos.org/t/11371/10), and the linked CKB documentation. The publisher and email say English and Vietnamese subtitles are available. They are burned into the picture. YouTube's only selectable caption track is auto generated English. Retric says the slot was about 15 minutes, so the talk covers ideas and tools and does not build the app.

### Chapters

| Time | Topic |
|---|---|
| [0:00](https://youtu.be/qteVuDGQbTc?t=0) | Scope of the talk |
| [1:06](https://youtu.be/qteVuDGQbTc?t=66) | CKB architecture and client side computation |
| [3:20](https://youtu.be/qteVuDGQbTc?t=200) | Cells and the RISC-V CKB virtual machine |
| [4:41](https://youtu.be/qteVuDGQbTc?t=281) | Paid reading example with user owned access |
| [8:29](https://youtu.be/qteVuDGQbTc?t=509) | Implement the script that validates ownership rules |
| [13:34](https://youtu.be/qteVuDGQbTc?t=814) | Test and debug valid and invalid transactions |
| [14:48](https://youtu.be/qteVuDGQbTc?t=888) | Deploy on a local CKB chain with OffCKB |
| [16:49](https://youtu.be/qteVuDGQbTc?t=1009) | Connect wallets and construct transactions with CCC |
| [17:45](https://youtu.be/qteVuDGQbTc?t=1065) | Prove ownership for repeated reading |
| [19:00](https://youtu.be/qteVuDGQbTc?t=1140) | Walk through an example AI prompt |
| [19:54](https://youtu.be/qteVuDGQbTc?t=1194) | Possible next steps with Spore, RGB++, and Fiber |

### CKB's design

Nervos CKB is a layer 1 blockchain with NC-Max proof of work and a generalized unspent transaction output model. Generalized outputs are called Cells. The application constructs a transaction off chain. CKB-VM verifies the scripts against its inputs and outputs, and an accepted transaction consumes the old Cells and creates new ones. The main design decision is what data and verification logic need to live on chain. Application work can stay off chain.

The virtual machine uses the RISC-V instruction set. Projects can compile compatible programs from Rust, C, and other languages. The official [CKB fundamentals](https://docs.nervos.org/docs/ckb-fundamentals/nervos-blockchain) and [transaction walkthrough](https://docs.nervos.org/docs/getting-started/how-ckb-works) explain how the node verifies transactions and measures script execution in cycles.

| Cell field | Meaning |
|---|---|
| Capacity | The Cell's CKB amount provides storage capacity. One CKByte corresponds to one byte of capacity. Required capacity depends on the fields, scripts, and data the Cell holds. |
| Data | State or arbitrary bytes, including an article ID, collection ID, or code stored in a code Cell. |
| Lock script | The rule for authorizing the spend of a Cell. A reading ticket can use an existing lock supported by the owner's wallet. |
| Type script | An optional rule that validates the creation, change, or consumption of Cells of that type. A ticket uses a type script for its own business rules. |

### Paid reading example

An author publishes material behind an access check. A reader pays the author and receives an access Cell controlled by the reader. The example is a design walkthrough. The recording does not build or deploy the complete reading app.

A conventional app could keep permissions in a central database. An account based blockchain contract could keep a shared permission mapping at a contract address. The CKB design gives each reader their own access Cell. The provider can check the live Cell and the reader's ability to authorize its lock. The access right moves with the Cell. A shared pool of constantly updated state can be a less natural fit for this model because several users may need the same current state at once.

The example divides responsibility between the lock and the type script. The lock tracks who can spend the Cell. The Cell data identifies the article or collection. The type script handles three operations.

| Operation | What the transaction has to establish |
|---|---|
| Purchase and mint | Pay the author the required amount and create an eligible access Cell in the same transaction. A ticket with no matching payment must fail validation. |
| Transfer | Spend the owner's current access Cell and create the replacement controlled by the new owner. The old ticket must not remain usable as a second copy. |
| Upgrade | If the app supports tiers, validate the transition to the higher tier. The example contrasts access to one article with access to more articles. |

For repeat reading, the application connects a wallet, queries the live access Cell, checks that it qualifies, and verifies a signed challenge from the wallet. The content service returns only the permitted article. The reader can prove control without spending the ticket each time. The talk suggests a short app session so readers need fewer repeated signatures. The stored entitlement and the protected content are separate parts of the application.

### Development tools and what each verifies

| Tool | Purpose |
|---|---|
| [`ckb-script-templates`](https://github.com/nervosnetwork/ckb-script-templates) | Start a Rust script project with a CKB build and test setup. The Cell business rules belong in the script. |
| [`ckb-std`](https://github.com/nervosnetwork/ckb-std) | Access CKB-VM through Rust APIs, including transaction and Cell data needed by validation logic. |
| [`ckb-testtool`](https://github.com/nervosnetwork/ckb-testtool) | Exercise scripts against constructed transactions in tests. Cover valid purchases and transfers and invalid cases such as insufficient payment or a duplicated entitlement. |
| [`ckb-debugger`](https://github.com/nervosnetwork/ckb-standalone-debugger/blob/develop/ckb-debugger/guide.md) | Run a local script or a mock transaction without broadcasting. Inspect failure, logs, and execution cycles. The mock transaction format supplies dependency data in addition to the transaction itself. |
| [`OffCKB`](https://github.com/ckb-devrel/offckb) | Start a local devnet with funded test wallets, deploy the script, and send real transactions to the local chain. |
| Type ID | Keep a stable identity for a code Cell across authorized updates. The talk suggests it for local deployment when code will change. The code can change while the logical reference remains stable. |
| [`CCC`](https://docs.ckbccc.com/) | Connect supported wallets, find Cells, construct transactions, ask for signatures, and send transactions from JavaScript or TypeScript. |

The order matters. Define the rules, test both acceptance and rejection offline, deploy the script locally, and verify transactions on a local chain before relying on them in the interface. The AI prompt near the end illustrates how to describe that workflow and give an agent the relevant documentation. Retric says he had not tested the example prompt. The [organizer's AI review rules](#how-the-organizer-expects-teams-to-use-ai) still apply to any generated output.

### Where the example could go next

* **Spore.** Model reading tickets as NFTs if the product needs transferable digital objects.
* **RGB++.** Explore access or payments tied to Bitcoin wallets through the RGB++ ecosystem.
* **Fiber.** Use a payment channel when the product needs frequent small payments rather than a separate on chain transaction for each reading action. This is a suggested variant of the example, not an implementation shown in this video.

### Files linked in the recording description

| Link | What it contains |
|---|---|
| [Nervos CKB developer docs](https://docs.nervos.org/) | Fundamentals, application tutorials, script development, and node guides. |
| [Nervos CKB text index for coding agents](https://docs.nervos.org/llms.txt) | A text index to current official CKB reference pages. It distinguishes general concepts from interfaces that need release specific verification. |
| [CCC agent skills index](https://docs.ckbccc.com/skill.md) | Guidance by task, including SDK fundamentals, signer setup, transactions, fungible assets, Spore, and examples. |
| [CKB script templates workspace guide](https://github.com/nervosnetwork/ckb-script-templates/blob/main/workspace/AGENTS.md) | RISC-V and Rust target conventions, memory, `ckb-std`, script size, and native tests. |
| [CKB debugger user guide](https://github.com/nervosnetwork/ckb-standalone-debugger/blob/develop/ckb-debugger/guide.md) | Mock transaction format, local execution, debugging committed and uncommitted transactions, profiling, and coverage. |

---

## Workshop 3. Introduction to Fiber Network and Hosted LSP

**Speaker.** JJy from CKB Dev. **Recording.** [Nervos Nation on YouTube](https://youtu.be/e_rr0K62XxY), 9 minutes 21 seconds, published 2 December 2026. These notes use the English YouTube transcript, the publisher's description, the [organizer's recap](https://talk.nervos.org/t/11371/10), and the [tagged Hosted LSP guide](https://github.com/nervosnetwork/fiber/blob/v0.11.0-rc1/docs/lsp.md) for implementation details. Timestamps are approximate entry points into the talk.

### Workshop map

| Time | Topic |
|---|---|
| [0:25](https://youtu.be/e_rr0K62XxY?t=25) | Why repeated small transactions benefit from a separate payment layer |
| [1:27](https://youtu.be/e_rr0K62XxY?t=87) | How two nodes open, use, and close a channel |
| [2:35](https://youtu.be/e_rr0K62XxY?t=155) | Routing a payment through other nodes |
| [3:10](https://youtu.be/e_rr0K62XxY?t=190) | Invoice, conditional transfer, and settlement with a preimage |
| [4:52](https://youtu.be/e_rr0K62XxY?t=292) | Assets and liquidity in each direction |
| [5:56](https://youtu.be/e_rr0K62XxY?t=356) | Why a phone benefits from a hosted service |
| [6:48](https://youtu.be/e_rr0K62XxY?t=408) | Hosted tenants, wallet keys, and the public trampoline node |
| [7:46](https://youtu.be/e_rr0K62XxY?t=466) | Sending, receiving, and handling temporary disconnection |
| [9:06](https://youtu.be/e_rr0K62XxY?t=546) | Start with one real test payment |

### Why use Fiber on CKB

CKB can secure ownership and settle funds, but a product that makes thousands of small payments cannot wait for a block confirmation on every action. The speaker uses AI services billing for requests and people exchanging game items as examples. Fiber processes payments off chain. CKB anchors the funds at channel opening and enforces final settlement at closing. The separation makes repeated transfers quicker and less expensive than separate on chain payments for the same actions.

### What changes during a payment

1. Alice and Bob open a channel by locking funds in a CKB transaction. Once the channel is ready, they exchange signed messages that update their local channel state and reallocate the balance.
2. The channel can handle many payments without submitting a new on chain transaction for each one. The signatures authorize the updates. When the channel closes, a CKB transaction settles the relevant state.
3. Alice can pay Bob without opening a direct channel to him if there is a usable route. In the talk's example, Alice pays through `R1` and `R2` to Bob. Each intermediate node forwards through its own outgoing channel and can charge a fee.
4. Bob creates an invoice with the terms for payment, including a payment hash. Alice pays by creating conditional transfers along the route. Fiber calls these time lock contracts, or TLCs. Intermediate nodes know the condition but do not initially know the secret that satisfies it.
5. Bob can fulfill the condition by revealing the preimage that matches the payment hash. Fulfillment propagates back through the route and balances update at each channel. If the condition is not met in time, a transfer can fail or expire.

This design uses signed channel states and cryptographic conditions to enforce the payment across nodes. For a walkthrough of opening, confirming, paying, and checking a channel, see the [official transfer example](https://www.fiber.world/docs/quick-start/basic-transfer).

### Liquidity is directional and tied to an asset

An open channel is not a promise that a payment will route. In the speaker's example, Alice has 70 spendable units on her side and Bob has 30 on his. Alice can use her side to send to Bob. If she sends all 70 in the simplified example, the resulting split is zero for Alice and 100 for Bob. The total is unchanged, but the useful direction is reversed. Each outgoing channel on a routed path needs enough spendable balance for the relevant amount and any fee. A missing channel and an existing channel with insufficient outbound balance can both prevent a payment.

The talk compares CKB user defined tokens to the role of ERC-20 tokens on Ethereum. Fiber can carry native CKB or compatible CKB tokens. A channel's asset and balance matter when finding a route. The [Fiber network resources](https://www.fiber.world/docs/quick-start/network-resources) and [technical quick start](https://www.fiber.world/docs/how-it-works) describe how to find supported public peers and inspect route and funding information for testnet.

### Why Hosted LSP exists

A full Fiber node normally needs to be available to exchange channel messages and signatures. Mobile systems can suspend the application in the background and change or remove connectivity. A Hosted Lightning Service Provider runs the continuously available network and channel logic on a server. The operator runs a public trampoline node and an isolated tenant runtime for each wallet. Tenants reach the network through private channels to the trampoline. The network can route to the public node without each of the wallet's channels appearing in the public graph.

The wallet keeps the keys that authorize its channel state and signs locally. The LSP separately holds a Fiber protocol identity key so it can operate the tenant and sign its invoices. The [tagged implementation guide](#hosted-lsp-operator-and-wallet-responsibilities) explains the distinction. The service has a role in routing, availability, and delivery even though it cannot supply the wallet's channel signature.

| Situation | What happens |
|---|---|
| Wallet sends | The wallet requests payment through its private channel. The public trampoline chooses how the payment reaches the rest of the network. The wallet verifies and signs updates when required. |
| Wallet receives while connected | A payer reaches the public trampoline. The trampoline routes the payment to the tenant's private channel. The wallet completes its part of settlement. |
| Wallet is temporarily disconnected | The service may hold the incoming conditional transfer. The wallet has to return, verify and sign the necessary state, and settle before the deadline. A pending transfer is not a completed payment. |
| Wallet is unavailable past the deadline | The transfer can fail or expire. Returning after expiry does not complete the old payment. |

The talk ends with two short pieces of advice. Try a real payment, and because Fiber is open source, ask your LLM anything you want to know about it. JJy gives no step list. Our own suggestion for a first payment is to connect two test nodes, open a channel, create an invoice, pay it, and check the final outcome. He also describes Hosted LSP as one approach the team is exploring, so expect it to change. The event allows teams to use ordinary Fiber nodes or to operate their own experimental Hosted LSP. The [release and deployment notes](#fiber-release-and-hosted-lsp) explain version requirements and why the organizer's release announcement does not supply a shared LSP endpoint.

---

## Workshop 4. What makes a startup investable

**Speaker.** Alvin Evander, VP of strategy and synergy at MDI Ventures, the corporate venture capital arm of Telkom Indonesia. He is a former startup founder who joined MDI in 2017, and deputy secretary general of Indonesia's venture capital association. He credits Sequoia Capital and Y Combinator for the six question framework and a 2023 CB Insights survey for the failure causes. **Recording.** [Nervos Nation on YouTube](https://youtu.be/UeVrk3Q4Zg0), 27 minutes 27 seconds, published 3 December 2026 UTC. These notes use the English YouTube transcript, the publisher's chapters and description, and the [organizer's recap](https://talk.nervos.org/t/11371/10).

### Chapters

| Time | Topic |
|---|---|
| [0:00](https://youtu.be/UeVrk3Q4Zg0?t=0) | Speaker introduction and corporate venture capital |
| [0:52](https://youtu.be/UeVrk3Q4Zg0?t=52) | How investors evaluate early stage startups |
| [8:52](https://youtu.be/UeVrk3Q4Zg0?t=532) | Founders, team, and business model |
| [13:07](https://youtu.be/UeVrk3Q4Zg0?t=787) | Market sizing, traction, and defensibility |
| [19:25](https://youtu.be/UeVrk3Q4Zg0?t=1165) | Funding stages and investor alignment |
| [22:21](https://youtu.be/UeVrk3Q4Zg0?t=1341) | Investor meeting preparation and red flags |
| [25:10](https://youtu.be/UeVrk3Q4Zg0?t=1510) | Five closing points and what comes after demo day |

In his introduction, Alvin describes MDI as a global investor with 96 portfolio companies, six active funds, three unicorns, and 19 exits, including four public listings. He reports more than $1 billion in value from work between portfolio companies and corporate partners. These are figures he gives in the recording, and he uses them to explain the kind of relationships a corporate investor can bring.

### What investors ask and how deals proceed

Builders often ask whether the technology is impressive, whether the demo works, and how much the team can ship. Investors also ask whether the pain is real, whether enough customers have it, how quickly the team can execute and learn, how the business earns revenue and scales, and how an investment can ultimately return capital.

Alvin cites [How Do Venture Capitalists Make Decisions?](https://www.nber.org/papers/w22587). The authors surveyed 885 institutional venture capitalists at 681 firms. In that survey the management team ranked above product or technology when investors selected investments. Alvin uses the finding to explain why teams with little revenue or history are assessed heavily on the founders.

| Step | What the speaker describes |
|---|---|
| Sourcing | Deals come through research, referrals, events, accelerator or ecosystem programs, and incoming decks. |
| Screening | Investors read a deck or overview and look for credible claims about the team, market, and traction. |
| Partner or founder meeting | Founders give the story and answer questions about the product, company, and market. The meeting also tests how well they know the problem. |
| Due diligence | Investors talk to customers and examine financial, legal, product, and technical information. |
| Investment committee and terms | The investor seeks internal approval. A successful decision can lead to a term sheet. |

### Six questions behind investability

| Area | Investor question |
|---|---|
| Team | Why are these founders the right people? What relevant experience and skills help them win? |
| Problem and market | Is the problem painful, is the market large enough, and why is now the right time? |
| Solution | What makes the approach useful or different, and how does it compare with the solutions customers use today? |
| Monetization | Who pays, how much, and what can the business retain after its costs? |
| Traction | What shows that people want the product and keep using it? |
| Scale and defensibility | Can the business reach more users without costs rising as fast? What makes replacing it difficult? |

### Founders and the business model

Alvin looks for founders who know the industry and have direct insight into the customer problem. One person might lead engineering while another sells or builds distribution. The talk advises teams to demonstrate speed through progress between conversations, agree on roles and commitments, and keep sensible ownership and vesting arrangements. It warns that disagreements between founders can stop an otherwise promising company. Complementary skills matter more than adding names without responsibilities. Alvin is blunt on this point. He thinks a solo founder is very unlikely to succeed alone, says going full time is the only way, and lists a part time or single founder as a red flag. The hackathon rules still allow solo entries, but the email, the CKBoost team field and the Best Team prize all push the same way.

| Measure | What to report |
|---|---|
| Revenue quality | Recurring product revenue shows repeat behavior. One time work, bookings, letters of intent, and verbal commitments should be reported separately from earned revenue. |
| Gross margin | Show what remains after direct costs. Discuss infrastructure, chain fees, and security or audit costs where they affect the business model. Put the metric and its assumptions in plain language. |
| Customer acquisition cost, CAC | Estimate what it costs to gain a customer through the channels you plan to use. Count token rewards or other incentives used for acquisition as a cost. |
| Customer lifetime value, LTV | Estimate the value a customer brings over their expected relationship with the business. The workshop calls for a credible gap between LTV and the cost to acquire a customer. |

### Market, traction, and defensibility

Size the market from the bottom up. Start with the number of reachable customers, their willingness to pay, and a route to reach and convert them. Show how those assumptions relate to the total addressable, serviceable addressable, and serviceable obtainable market. Explain what changed in technology, regulation, or behavior to make the idea timely. Name direct and indirect alternatives, including the existing customer workflow. A claim of having no competitors tells the reader little about the market.

| Evidence that helps | Signals to report separately |
|---|---|
| Paying customers and realized revenue | Followers, signups, or a large community without product usage |
| Repeat behavior in defined cohorts over several weeks | Cumulative totals that hide inactive or lost users |
| Use after a promotion or token incentive ends | Short spikes caused by airdrops or a one time campaign |
| A pilot with clear conditions for a paid contract | Free trials, verbal interest, or a letter of intent presented as revenue |

Explain what each metric counts and use time windows that match the company's stage. A small uneven series can still be useful if the team reports the customers and period honestly. Show how higher volume changes cost as well as revenue.

The talk identifies four ways a position can become harder to copy. A network effect makes the service more useful as relevant users join. Distribution relationships give access to customers that competitors cannot reach as easily. Proprietary data can improve the product if the team has a right to use it. Valuable integrations can make the service part of an existing workflow. For Fiber projects, Alvin asks what will keep users, merchants, and liquidity in the product after the event, when a small payment network can still be difficult to use.

### Match funding to the stage

| Stage | What the talk says early investors look for |
|---|---|
| Preseed | Team, problem insight, and a credible concept. The company may have no customers yet. |
| Seed | First users and signs of product market fit. |
| Series A | Repeatable growth, stronger evidence of fit, and understandable economics. |
| Series B and later | A proven model to scale, often into new markets, geographies, or products. |

Angels can provide a small early cheque, domain advice, or introductions. Traditional venture firms can lead or follow larger rounds and support governance and later funding. A corporate venture investor can supply capital, customers, and distribution if the product fits its partners. Alvin uses MDI and the Telkom group as his example of strategic fit. Ecosystem grants can be a source of funding without dilution and can give a team access to technical and community support. The funding source should match both the company's stage and the help it needs.

### Preparation and red flags

* **Story.** Have a one sentence description, the problem and solution, why it matters now, the funding ask, and what the funds will pay for.
* **Numbers.** Know current revenue, burn, margins, and the assumptions behind projections and milestones for the next 12 to 18 months.
* **Company and ownership.** Be able to explain incorporation, the capitalization table, founder vesting, and who owns the intellectual property.
* **Compliance.** Identify where the product operates, its regulatory status for payments or digital assets, and its data protection practices.

Examples of red flags include a product in search of a problem, a token model without users, weak product market fit, unsustainable unit economics, dependence on a solo or part time founder, ownership that leaves founders poorly aligned, and projections with no evidence behind them. Running out of cash may be the last visible symptom of those problems. The talk does not make investor readiness a condition of entering the hackathon.

### Closing advice and follow up

Alvin closes with five ideas. Explain why the team can solve the problem. Make the problem and outcome clear. Use real traction rather than flattering metrics. Check what a prospective investor cares about before meeting. Prepare the story, numbers, company records, and compliance position early.

At the end of the recording Alvin mentions 30 minute coaching for three winning teams. The [organizer's written announcement](https://talk.nervos.org/t/11371) more generally says prizewinning projects will be invited to an advice session. It does not specify the same count or duration. The recording is a record of what Alvin offered, and the written event rules establish the published terms.

The talk supports the [CKBoost questions](#all-15-questions-in-share-your-project-details) on team, market size, competition, adoption, evidence, revenue, and risks. The [startup workshop](#workshop-1-building-a-successful-blockchain-startup) gives more detail on validating demand before building.

---

## Resource and file index

The source review on 7 December 2026 began with the 5 December welcome message from `neon@nervos.community`. Below are the destinations of the links in that message, the four media previews shown by Gmail, and the main event and developer references available through those destinations. Dates, official rules, and observed quest fields are recorded in the [announcement and CKBoost notes](#announcement-ckboost-and-support).

### Links in the email

The message body contains ten links to eight distinct destinations. The two Telegram links resolve to the same invite. The two links in the Fiber LSP sentence resolve to the same release. Gmail's four media previews repeat the recordings from the message body.

| Email link label | Destination | What was available |
|---|---|---|
| Show Me the Use Case: Fiber Network Product Hackathon | [Nervos Talk announcement](https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371) | Original brief, rules, resource list, prizes, and updates. Post [9](https://talk.nervos.org/t/11371/9) announces registration. Post [10](https://talk.nervos.org/t/11371/10) supplies the project quest update, workshop recaps, and AI guidance. |
| Build on CKB Telegram channel, Build on CKB | [Telegram invite](https://t.me/+FpFa74ubID4xNzg0) | Public group title and description. Group messages are visible only to members. A join request has already been sent. |
| CKBoost campaign page | [CKBoost campaign](https://ckboost.netlify.app/campaign/0x279c0e333974713deec12ddb210bb787ae07ae54b884cbc141d26fe9f03ca450) | Campaign overview, two quest cards, the 15 project details fields, and the Rewards tab. The final deliverables quest was not listed. |
| latest, deployment of Fiber | [Fiber `v0.11.0-rc1` on GitHub](https://github.com/nervosnetwork/fiber/releases/tag/v0.11.0-rc1) | Release notes, version and support restrictions, changelog, and archive list. See [release notes for the hackathon](#fiber-release-and-hosted-lsp). |
| Building a Successful Blockchain Startup | [Nervos Nation recording](https://youtu.be/-06aWaIQ04c) | English YouTube transcript, description, and video. See [workshop 1 notes](#workshop-1-building-a-successful-blockchain-startup). |
| Introduction to CKB development | [Nervos Nation recording](https://youtu.be/qteVuDGQbTc) | English YouTube transcript, description, chapters, and five resource links. English and Vietnamese subtitles are advertised. See [workshop 2 notes](#workshop-2-introduction-to-ckb-development). |
| Introduction to Fiber Network and Hosted LSP | [Nervos Nation recording](https://youtu.be/e_rr0K62XxY) | English YouTube transcript, video, publisher description, and organizer recap. See [workshop 3 notes](#workshop-3-introduction-to-fiber-network-and-hosted-lsp). |
| What Makes a Startup Investable? An Investor's Perspective | [Nervos Nation recording](https://youtu.be/UeVrk3Q4Zg0) | English YouTube transcript, description, and chapters. See [workshop 4 notes](#workshop-4-what-makes-a-startup-investable). |

### Gmail attachments and linked files

| What Gmail shows | File type or duration |
|---|---|
| Fiber Hackathon Workshop 1: Building a Successful Blockchain Startup | YouTube preview, 29 minutes 24 seconds |
| Introduction to CKB development | YouTube preview, 21 minutes 33 seconds |
| Introduction to Fiber Network and Hosted LSP | YouTube preview, 9 minutes 21 seconds |
| What Makes a Startup Investable? An Investor's Perspective | YouTube preview, 27 minutes 27 seconds |

The four video previews are the entire Gmail attachments area for this message. There is no separate file attachment or Drive link in the message. The [announcement poster](https://talk.nervos.org/uploads/default/original/2X/d/d74499a50ab26134d53185b57c7deea83cb16d85.jpeg) is a 1920 by 1081 JPEG that shows the event name, the 4 to 18 December dates, and the $20,000 prize pool. Other files at linked destinations include the Markdown guides and the six [Fiber release packages](#release-assets). The GitHub archives were catalogued from the release list. The guides were read as documentation.

### Resources linked from the announcement

#### Event and CKB basics

| Resource | What it is useful for |
|---|---|
| [July Fiber Infrastructure Hackathon](https://talk.nervos.org/t/10418) | Earlier phase of the program. It sought reusable infrastructure rather than end user products. Its categories and rules do not carry over to the December event. |
| [Nervos Network](https://www.nervos.org/) and [Nervos blockchain introduction](https://docs.nervos.org/docs/ckb-fundamentals/nervos-blockchain) | Read what CKB does at layer 1, what a CKByte represents, and how the Cell model, virtual machine, and proof of work fit together. |
| [How CKB works](https://docs.nervos.org/docs/getting-started/how-ckb-works) | Follow how Cells, transactions, locks, type scripts, witnesses, and execution cycles fit together. The page points to a quick start and application tutorials. |
| [AI resources for CKB](https://docs.nervos.org/docs/ai-agents/ai-resource) | Find machine readable reference files, starter prompts, and tools that put CKB documentation in context. Use the [workshop's developer file list](#files-linked-in-the-recording-description) for the CCC, Rust script, and debugger references. |
| [Learning CKB](https://website-sooty-chi-72.vercel.app/lessons) | Community sequence of 24 lessons across foundations, scripts and smart contracts, token standards and composability, infrastructure, and production. |
| [Learn CKB in 45 minutes](https://github.com/truthixify/learn-ckb-in-45-minutes) | Community guide with reading notes, comprehension questions, and a first script exercise. |
| [BlockDev](https://x.com/blockdev_org) and [BlockDev's website](https://blockdev.org/) | Indonesian builder community and the hackathon's business advisory partner. It runs learning programs, workshops, incubation, and hackathons. |
| [CKBoost](https://ckboost.netlify.app/) | The CKB campaign and quest app. Use the specific event campaign when looking up project requirements. |
| [Nervos Pudge Faucet](https://faucet.nervos.org/) | Get testnet CKB for CKBoost or a Fiber testnet workflow. Testnet tokens are separate from mainnet funds. |

#### Fiber development

| Resource | What it is useful for |
|---|---|
| [Fiber Network](https://www.fiber.world/) and [Fiber developer documentation](https://www.fiber.world/docs) | Overview of payments backed by CKB and product patterns such as usage billing, checkout, access control, creator payments, and automated payments. |
| [Fiber toolchain overview](https://www.fiber.world/docs/build/toolchain) | Compare `fnn`, browser `fiber-js`, mobile `fiber-ffi`, HTTP RPC, SDKs, the CLI, and runtime specific operations. A client SDK for an existing node and a browser node running the protocol are different choices. |
| [Fiber interactive tutorials](https://www.fiber.world/docs/build/interactive-tutorials) | Testnet labs for connecting a WASM node, opening and closing channels, directional liquidity, routing, hold invoices, paying for a verified result, unlocking encrypted data, and cWBTC. The organizer highly recommends the tutorials. |
| [Fiber Showcase](https://www.fiber.world/showcase) | Browse open projects, including audio metering, checkout, game payments, escrow, API access, node tools, and wallets. Use projects as references for flow design and verify version compatibility before reusing an example. |
| [Fiber hackathon docs](https://github.com/RetricSu/fiber-hackathon-docs/tree/master) | The repository's `README.md`, [resources](https://github.com/RetricSu/fiber-hackathon-docs/blob/master/resources.md), and [onboarding path](https://github.com/RetricSu/fiber-hackathon-docs/blob/master/onboarding.md) cover the ecosystem, running `fnn`, paying an invoice, SDK integration, and an optional Hosted LSP route. |
| [Fiber game tutorial](https://github.com/RetricSu/fiber-hackathon-docs/blob/master/tutorials/fiber-game.md) | Example of a two player game that uses conditional payments and held invoices as part of a game result. |
| [Fiber L402 tutorial](https://github.com/RetricSu/fiber-hackathon-docs/blob/master/tutorials/fiber-l402.md) | Example of gatekeeping a web resource with HTTP `402` and a Fiber payment before authorizing access. |
| [Hosted LSP tutorial](https://github.com/RetricSu/fiber-hackathon-docs/blob/master/tutorials/hosted-lsp.md) | Devnet wallet tutorial that registers a tenant, opens an externally funded private channel, and tests a payment of about 1 CKB. The event's instructions to run the service yourself take priority over the tutorial's generic prerequisites. |

#### Product demos the announcement calls out

| Demo | What the source shows |
|---|---|
| [Fiber Storybook](https://talk.nervos.org/t/10251), [interactive story](https://fiber-storybook-seven.vercel.app/) | Pico pays for a nap pod based on actual usage, then uses one airport pass for multiple services through a hub. The story simplifies channels and illustrates cross asset routes as a direction for Fiber. It is a conceptual demo. |
| [Charge as you go for EV charging](https://talk.nervos.org/t/10293), [code](https://github.com/HappySonnyDev/fiber-charge-sim) | A browser WASM node routes through a hub to a simulated charger. The example's UI shows an invoice payment every five seconds during charging, a payment success indicator, a visible transaction log, and a stop control. The networking and settlement example is distinct from operating real chargers. |
| [Fiber Chat](https://talk.nervos.org/t/10166), [code](https://github.com/chenyukang/fiber-chat) | A small keysend payment carries a JSON chat message in `send_payment.custom_records`. The author illustrates forwarding fees, a cost to send messages, and the payload privacy properties of onion routing. This is an example application, not a general messaging service on which the hackathon depends. |

### Verification boundaries

The email was read in Gmail and the external destinations were opened. The workshop notes use accessible YouTube material, and the official recaps provide an independent check of names and terminology. Machine captions can garble names and abbreviations, so the notes use spellings from the organizer and the documented tools.

The Telegram invite was readable and did not expose messages. The participant reports having asked to join. The final deliverables quest was not visible on CKBoost during the review. Neither source establishes the contents of future or restricted updates.

---

## Audit of the first set of notes

A second, independent pass over the same prompt on 7 December 2026. The email was read again in Gmail, every link in it was opened, and the notes in this folder were checked line by line against what the sources say. This file records what the first pass got wrong, left out or never connected to Dakika, and what was done about each item.

### Verdict

The first pass did the job. It read the email, opened all eight destinations, and its facts on dates, rules, prizes, the 15 CKBoost fields, the Fiber release and the four talks match the sources. Nothing in it is badly wrong. Its weaknesses are one invented detail, several softened or dropped points that matter for a solo entry, no update to the older notes the email makes stale, and no list of what Dakika should now do.

### How the second pass checked

| Source | How it was read on 7 December | Result |
|---|---|---|
| Gmail message | Opened in the signed in browser. Body text, bold text, link targets, images and the attachments area were all extracted. | One message, no images, no trimmed text, no file attachment. Ten body links to eight destinations. Four YouTube previews. Delivered by BCC from Neon to Neon. |
| Nervos Talk thread 11371 | All ten posts fetched through the forum's JSON view. | Posts 1, 9 and 10 are the organiser's. Posts 2 to 8 are short community replies. Nothing was posted after 5 December. |
| CKBoost campaign | Overview and Quests tabs read in the browser. Start Quest was not pressed because it needs a wallet signature. | Two quests, 10,600 points, 106 completions. Registration has 106 completions, project details has zero. No final quest yet. |
| Fiber `v0.11.0-rc1` | Release body and asset list fetched with the GitHub CLI. | Prerelease dated 27 November. Six binaries. `v0.11.0-rc2` followed on 2 December and `v0.10.1` is still marked latest. |
| Telegram invite | Public preview page fetched. | Group title, description and size only. Messages need membership. |
| Four YouTube recordings | Each opened in the browser and the complete transcript read from YouTube's own transcript panel, plus the description and metadata. | Lengths 29:24, 21:33, 9:21 and 27:27. Every recording has one caption track, English and auto generated. |

Second level links (the Fiber docs site, the hackathon docs repository, the demo threads) were not opened again in this pass. The first pass's summaries of those pages are unverified by the second pass.

### What the first pass got wrong

| Where | Problem | Fix |
|---|---|---|
| [Workshop 3](#workshop-3-introduction-to-fiber-network-and-hosted-lsp), closing paragraph | It says the talk suggests connecting two test nodes, opening a channel, creating an invoice and paying it. JJy never lists those steps. The talk ends with two short pieces of advice. Try a real payment, and because Fiber is open source, ask your LLM anything about it. The step list was added by the note taker. | Rewritten to say what the talk says and to label the step list as our own suggestion. |
| [Workshop 2](#workshop-2-introduction-to-ckb-development), subtitles | It repeats the claim of English and Vietnamese subtitles without checking. YouTube offers only an auto generated English caption track. The English and Vietnamese subtitles are burned into the picture, seen in the frame at 5:00. They cannot be switched off or copied as text. | Corrected in the header. |
| [Workshop 4](#workshop-4-what-makes-a-startup-investable), team section | It softens the message on solo founders to a preference. Alvin says plainly that he thinks a solo founder is very unlikely to succeed alone, that going full time is the only way, and he lists a part time or single founder as a red flag. | Strengthened, with the consequence for Dakika stated below. |
| [CKBoost notes](#announcement-ckboost-and-support), field 1 | It drops the bracketed line in the Team update field where the organiser strongly advises a one person team to bring someone on. | Added. |
| [CKBoost notes](#announcement-ckboost-and-support), Telegram | It drops the group's statement that it is for developers only, and the size shown on the invite (213 members). | Added. |

### What the first pass left out

#### From the email itself

* The message reached this inbox by BCC. It is a bulk mailing to all registrants, so it is not proof that the organiser has looked at this entry.
* The email says the announcement thread is linked above, yet its link has no topic number. It still resolves to thread 11371.
* Gmail shows a Gemini summary above the message with two more links. They are Gmail's, they repeat the Telegram and CKBoost links, and they are not part of what Neon wrote.
* No copy of the original wording is stored in this repository. The notes are paraphrase. The original stays in Gmail under the subject line recorded in [the email notes](#welcome-email-from-nervos-community-catalyst).

#### From the recordings

| Talk | Detail missing from the first notes |
|---|---|
| Workshop 1 | Markus says he has been a venture capitalist for more than 15 years, mostly in fintech and now blockchain. He names the vanity numbers to distrust (wallets created, total value locked, token price). He gives two sentence patterns for a value proposition (for this customer, our product does this, unlike today's alternative, and who has the problem, what helps them, why us). His full ladder runs feasible, repeatable, scalable, profitable, defensible, sustainable, valuable. His five closing points end with always having a plan B. His test for fit is whether users would be disappointed if the product vanished. |
| Workshop 1 | His own example of feature against benefit is a payment channel product. The feature is payment channels with off chain settlement. The benefit is paying instantly in tiny amounts with almost no fee. This is the closest any talk comes to Dakika's pitch and the notes only hint at it. |
| Workshop 2 | Retric says the slot was only about 15 minutes, so the talk is ideas and tools and not a build. He states that a shared pool design such as DeFi is a poor fit for the Cell model. |
| Workshop 3 | JJy's two motivating examples are an AI agent paying per API request and players trading game items. He says the hosted design is one approach the team is exploring, which signals that it is early. |
| Workshop 4 | Alvin's full role is VP of strategy and synergy at MDI Ventures since 2017. He is a former startup founder, deputy secretary general of the Indonesian venture capital association, and a Monash graduate. |
| Workshop 4 | He names his sources. The six question framework comes from Sequoia Capital and Y Combinator. The failure causes come from a CB Insights survey of 2023. He points to Sequoia's business plan guide as a checklist. |
| Workshop 4 | Among the builder questions he lists is whether the team can win the hackathon, which he contrasts with what an investor asks. He closes by telling teams to keep building after demo day. No written source mentions a demo day for this event, so treat it as a figure of speech until the organiser says otherwise. |
| Workshop 4 | He tells Fiber builders to ask which of the four defences (network effect, distribution, proprietary data, switching cost) they could realistically build in the next 12 months. |

#### From CKBoost and the release

* The campaign page still carries an old line saying the registration link goes live on 27 November, and shows the creator as Unknown. Neither matters, both show the page text was not refreshed after launch.
* The Registration quest has two fields, both typed `social`, for Telegram handles and email addresses of every team member.
* Release asset sizes run from about 24.8 MB (Windows) to 30.7 MB (Linux ARM64). The release names one first time contributor.
* `v0.11.0-rc2` has the same headline notes as `rc1`.

#### Work the first pass did not do

1. **It did not update the older notes.** [06-action-checklist-and-open-questions.md](06-action-checklist-and-open-questions.md) still lists questions the email answers. That file now has a dated update block.
2. **It did not say what the email changes for Dakika.** See the next section.
3. **It did not flag that the project details quest is open and unanswered.** Nobody had completed it on 7 December, and it is worth 1,000 of the campaign's 10,600 points. The only draft in this repository was written on 4 December against guessed fields, before the quest was published. The files in `docs/8. submission/submission/` cover the final deliverables, which is a different form.
4. **It could not read the Telegram group, and neither could this pass.** The email names that group as the place for all day to day updates. Until the join request is approved, anything said only there is unknown. This is the largest remaining hole.

### What this means for Dakika

| Point from the email or talks | Where Dakika stands | Action |
|---|---|---|
| A solo entry is allowed, but the email, CKBoost field 1, the Best Team prize and Alvin's talk all push hard against it. Post hackathon support requires a team. | `docs/8. submission/submission/03-team.md` defaults to a solo entry. | Decide this week whether to add one non developer teammate (tutor outreach, user interviews or design). It changes field 1, the team file and the Best Team chance. |
| The project details quest is open now and scored. Unedited AI text will score poorly. | A draft from 4 December exists in `docs/8. submission/submission/10-ckboost-field-answers.md`, but it was written against guessed fields, not the 15 real ones, and several of its facts are now out of date. | Rewrite the 15 answers by hand against the real fields, then edit. Submit well before the final week. |
| Market research, user validation, go to market and Fiber use are required fields. | Field 10 asks for real testing during the hackathon. | Run a small number of real tutor and student conversations and record what they did, not what they said they liked. |
| No shared public LSP. Hosted LSP exists only in `v0.11.0-rc1` and `rc2`, for devnet and testnet. | Dakika pins `v0.10.1` and runs its own node. | No change. Do not migrate. The `v0.11` database change cannot be undone and `v0.10.1` payers cannot read hosted invoices. |
| The demo must run locally and the README commands must work from a fresh checkout. Mocked parts must be labelled. | Not verified by this pass. | Before submitting, clone into an empty folder and follow the README exactly. List what is mocked. |
| A hosted interface plus a video that shows the Fiber flow is enough. | Hosted app exists. | Make sure the video shows the Fiber payments the public site cannot show by itself. |
| Deadline is 23:59 UTC on Friday 18 December, which is 02:59 on Saturday 19 December in Nairobi. Replies from the organiser take one to two days. | Eleven days left on 7 December. | Ask any question by 15 December at the latest. |

### Still unverified after both passes

* Everything posted only in the Build on CKB Telegram group.
* The fields of the final deliverables quest, which has not opened.
* Who the judges are and how the nine criteria are weighted.
* Whether there is a live demo day.
* The second level pages summarised in [the resource index](#resource-and-file-index), which only the first pass opened.
