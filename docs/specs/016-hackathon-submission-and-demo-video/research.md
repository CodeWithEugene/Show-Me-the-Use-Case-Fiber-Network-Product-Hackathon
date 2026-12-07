# Research: Hackathon submission and demo video

Every open question in the plan's Technical Context is resolved here. Each entry records the decision, why, and what else was considered. Sources are the hackathon docs in `docs/1. all-hackathon-info`, the winner forensics in `docs/2. previous-ckboost-hackathon-winners`, the scoring plan in `docs/3. what-to-build-research/07-scoring-strategy-and-submission-plan.md`, the video runbook in `docs/7. build-steps/07-demo-video-runbook.md`, the drafts in `docs/8. submission`, and the tooling notes in `docs/_research/notes/H-tech-stack-2026-12.md` and `docs/_research/notes/I-brand-marketing-devplatform.md`.

## R1. When and how to submit

- **Decision**: One complete submission, confirmed by 18:00 Nairobi (15:00 UTC) on Friday 18 December, pasted field by field from the offline drafts. No placeholder submission earlier.
- **Rationale**: CKBoost has auto filled old values, lost progress on refresh and rejected large images. Submitting nine hours early leaves room for two full retries and an email fallback. Whether a sent quest can be edited is unknown, so a placeholder could end up judged as is.
- **Alternatives considered**: Submitting a skeleton on 17 December and editing it (rejected, editing behaviour unknown). Submitting in the last hours (rejected, the scoring plan lists it under "things that would sink us").

## R2. Source of truth for answers

- **Decision**: The drafts in `docs/8. submission/submission/` are the only source. `10-ckboost-field-answers.md` holds the paste ready text and the field contract maps each quest field to it. A short variant of 600 characters or fewer exists for each long answer.
- **Rationale**: The organiser exports answers to a spreadsheet, so plain text that pastes cleanly reads best. Keeping one source avoids drift between README, video and answers.
- **Alternatives considered**: Writing directly in CKBoost (rejected, lost progress risk). A separate answers spreadsheet (rejected, a second copy to keep in step).

## R3. Video length and structure

- **Decision**: Eight scenes, target runtime 4 minutes 30 seconds, hard cap 4 minutes 45 seconds, with a fixed cut order if it runs long (embed insert, then failure clip shortened, then roadmap detail).
- **Rationale**: The limit is 5 minutes. Winning videos ran 1 minute 17 seconds to 7 minutes 49 seconds, and the July overall winner ran 3 minutes 23 seconds. Fifteen seconds of margin protects against platform rounding and intro frames. The scene order follows the runbook and the scoring plan's script.
- **Alternatives considered**: A 3 minute cut (rejected, it drops either failure handling or market evidence, and both are scored). Two videos, product and technical (rejected, judges watch one link).

## R4. Recording tools and setup

- **Decision**: Screen Studio on macOS records at 1920 by 1080, 30 frames per second, with OBS Studio as the fallback recorder. Voice over is recorded separately in Descript with a USB microphone, normalised to about minus 16 LUFS. Descript edits, captions and exports H.264 MP4.
- **Rationale**: These are the pinned tools in `docs/specs/README.md` and research note H. Separate voice over removes retakes caused by narration slips while the app runs live on testnet.
- **Alternatives considered**: Live narration during recording (rejected, testnet timing makes clean takes rare). CapCut for captions (kept as the backup in note H).

## R5. Captions

- **Decision**: Burned in English captions for every spoken line, plus a corrected SRT file uploaded to the video platform. Fiber and product terms are checked by hand.
- **Rationale**: Judges may watch without sound. Burned in captions show by default, the SRT serves screen reader and translation users. This follows note H.
- **Alternatives considered**: Platform auto captions only (rejected, they mangle "Dakika", "fnn" and "Fiber"). SRT only (rejected, off by default).

## R6. Music

- **Decision**: Either no music, or one instrumental track from the YouTube Audio Library whose licence states it can be used in any video without attribution, mixed well under the voice. Track name, source, licence wording and download date go in the asset inventory.
- **Rationale**: A content claim can add ads, block playback in some countries or mute the video, which a judge would see. Library tracks issued for free use carry no claims on the same platform.
- **Alternatives considered**: Popular commercial music (rejected, claims). Paid stock libraries (rejected, cost and licence review time for little gain).

## R7. Where the video lives

- **Decision**: YouTube, unlisted, as the primary link. The same MP4 is attached to the `v1.0.0-hackathon` GitHub release as the backup link.
- **Rationale**: The quest asks for a video "uploaded to an appropriate media-sharing site". YouTube plays everywhere without login. A release asset is immutable after the freeze and was used by the July winner Fiber Paid HTTP.
- **Alternatives considered**: Google Drive (rejected, permission prompts for judges). Vimeo (no advantage over YouTube).

## R8. Demo speed versus real time on camera

- **Decision**: Product scenes run in demo mode (`DEMO_TICK_SECONDS`, labelled "Demo speed") so several paid minutes fit on screen. The no-show scene uses `DEMO_NO_SHOW_GRACE_MINUTES` with a labelled time skip. If pilot footage exists, a few seconds of a real time pilot session are shown with the label "Real session, normal speed".
- **Rationale**: Judges must see money moving within seconds, and honesty rules require the speed to be labelled.
- **Alternatives considered**: Speeding up real time footage in the edit (rejected, looks like manipulation of evidence).

## R9. Who appears in scene 1

- **Decision**: A consenting pilot tutor if 015 has recorded consent for video, otherwise the persona Amina from `docs/4. problem/02-personas-and-scenarios.md`, labelled "Persona", voiced by a teammate with real interview quotes only where consented.
- **Rationale**: "A real user on camera" is the most memorable element in the scoring plan, but consent and honesty come first.
- **Alternatives considered**: Stock footage of a tutor (rejected, misleading).

## R10. Screenshot format and compression

- **Decision**: JPEG at 1280 px wide, produced with the macOS built in `sips` tool, lowering quality from 80 in steps of 5 until the file is under 81,920 bytes. The architecture diagram stays PNG if it fits under the limit with fewer colours, otherwise JPEG.
- **Rationale**: `sips` ships with macOS, so no dependency is added. JPEG at 1280 px reliably lands at 40 to 75 KB for app screens. CKBoost's handling of WebP is unknown.
- **Alternatives considered**: pngquant or ImageMagick (rejected, extra install for the same result). WebP (rejected, unknown support on CKBoost and the Nostr relays).

## R11. Fallback for image uploads

- **Decision**: Every screenshot is committed under `docs/8. submission/submission/screenshots/` and copied to `client/public/submission/screenshots/`, so it loads at `https://dakika.codewitheugene.top/submission/screenshots/<file>` from the deployment that is tagged and frozen.
- **Rationale**: The repository is private (PD-02), so raw GitHub URLs need a sign in. The hosted site is public, is frozen with the tag, and stays live through February 2027.
- **Alternatives considered**: Raw tag URLs (rejected while the repository is private). Image hosts such as Imgur (rejected, third party retention and privacy).

## R12. Repository visibility and judge access

- **Decision**: The repository stays private under MIT, as the PD-02 default in `docs/specs/decisions.md` states. Judges named by the organiser are invited as read only collaborators, a test account confirms access, and the gitleaks secret scan that 001 runs in CI must be green on the tag. The submission names a contact address for judges who still lack access.
- **Rationale**: PD-02 binds this folder until the product owner decides otherwise. The secret scan protects the repository whichever way PD-02 is decided. The hosted demo and video do not need repository access, so a pending invitation never blocks judging.
- **Alternatives considered**: Public from the start (deferred to the product owner under PD-02). Sharing a zip of the code (rejected, unverifiable against the tag).

## R13. How to freeze

- **Decision**: On 18 December, after the final checks and before pasting, tag `v1.0.0-hackathon` on the deployed commit and publish a release from it with the backup video, so every submitted link points at the tag. After the confirmation, add a repository ruleset that blocks pushes, force pushes, deletions and tag changes on all branches and tags. The repository is not archived.
- **Rationale**: A ruleset gives a verifiable lock while keeping a path to restore service if the organiser allows a logged outage fix. Archiving would also lock issues and could look like abandonment.
- **Alternatives considered**: Archiving (rejected, above). Trusting the team not to push (rejected, one accidental merge risks points).

## R14. Where work continues

- **Decision**: A new repository, `dakika`, created by pushing the tag's history, becomes the continuation. It deploys to the `next` subdomain with its own database and Fiber nodes. Post submission logs (outages, weekly checks, Spark and DAO drafts) live there.
- **Rationale**: GitHub cannot fork a repository into the same owner account. A separate deployment keeps the judged deployment untouched, as the operations runbook requires.
- **Alternatives considered**: A branch in the submitted repository (rejected, the ruleset blocks all pushes and a branch still counts as editing the repository in the organiser's eyes). A fork into an organisation account (possible, but adds an organisation for no gain).

## R15. Evidence snapshot

- **Decision**: At the freeze, record the public health output, the operator metrics (sessions, paid minutes, tick success rate, median payment latency, deposits resolved), the hub node identity, the hub channel funding transaction hashes and three chosen payment references, with a UTC timestamp, in `docs/8. submission/submission/11-evidence-snapshot.md`.
- **Rationale**: Numbers in the README, answers and deck must match one record that judges can read, even if the live metrics move later.
- **Alternatives considered**: Quoting live dashboards only (rejected, numbers change during judging and would look inconsistent).

## R16. Choosing payment references

- **Decision**: Three references from demo account sessions, for example the rehearsal on 17 December, each on a receipt owned by a demo account or shown on the demo status page, and listed in 013's reset exemption so resets never remove them. Pilot references are never published (DR-048).
- **Rationale**: Fiber payments are off chain, so judges cannot look them up on an explorer. A receipt they can open is the verifiable path. Channel funding transactions are on chain and are linked to the testnet explorer for an independent check.
- **Alternatives considered**: References from pilot accounts (rejected, DR-048 forbids publishing them and judges cannot open them).

## R17. Automated package check

- **Decision**: One shell script, `server/scripts/submission-check.sh`, checks placeholder tokens in the drafts and README, screenshot sizes and widths, that each link in the evidence block answers with HTTP 200, and the payment reference format. A small Vitest test runs it against a passing and a failing package tree built at test time.
- **Rationale**: The checks repeat on 15, 16, 17 and 18 December. A script makes them cheap and consistent. It sits beside 001's smoke test in the existing `server/scripts/` folder and uses only `grep`, `curl` and `sips`.
- **Alternatives considered**: A manual checklist only (rejected, humans skip steps at 02:00). A Node script with dependencies (rejected, more code than a short shell script).

## R18. Pitch deck tool and format

- **Decision**: Built in Figma with the 002 brand tokens, 16 by 9, exported to PDF under 5 MB, with the text source kept in `docs/8. submission/submission/12-pitch-deck.md` so content is reviewed in pull requests.
- **Rationale**: Figma is the pinned design tool. A markdown source keeps every claim traceable and reviewable.
- **Alternatives considered**: PowerPoint or Google Slides (acceptable fallback, no gain). A web slide deck (rejected, advisors open PDFs).

## R19. Deck narrative for the advisors

- **Decision**: Customer first. Tutor problem with numbers, the product in one picture, live proof, why Fiber in one slide, business model and path to profitability, distribution through communities, agencies and telco or bank partners as targets (stated as targets, not partners), compliance under Kenya's VASP Act 2025, roadmap and funding ask, team.
- **Rationale**: Markus Liman Rahardja says "not to sell the technology but to deliver the use cases". Alvin Evander wants enterprise clients and a clear path to profitability (`docs/1. all-hackathon-info/03-organisers-partners-and-advisors.md`).
- **Alternatives considered**: A technology led deck (rejected for the advisors, kept as the technical appendix for judges).

## R20. AI allowance receipt

- **Decision**: Claim the lesser of the receipt total and $20. The redacted receipt is uploaded or emailed as the platform requires and kept in the team vault, never committed.
- **Rationale**: Receipts carry billing details, and judges and later collaborators can read the repository.
- **Alternatives considered**: Committing the receipt (rejected, privacy).

## R21. Best Team evidence

- **Decision**: Counts are taken from the repository at the freeze (merged pull requests per author, pull requests reviewed by a teammate, entries in `docs/7. build-steps/04-spikes-and-decisions.md`, ticked day plan items) and quoted in `03-team.md`.
- **Rationale**: Judges reward what they can verify. Counts from git cannot be inflated.
- **Alternatives considered**: A narrative only (rejected, unverifiable).

## R22. Category field

- **Decision**: "Metered services and pay-as-you-go access", with "Regional and cross-border payments" named as the secondary fit if the field allows more than one.
- **Rationale**: Per minute paid sessions are metered access, and the payer and payee are in different countries. The announcement treats areas as inspiration, not categories, so this is a label only.
- **Alternatives considered**: "Social or community payments" (weaker fit).

## R23. Wallet funding for CKBoost

- **Decision**: Fund the submitting wallet and the backup wallet named under PD-01 (a second wallet held by the submitter while the entry is solo) to at least 1,000 testnet CKB each from the Pudge faucet by 16 December, and check both at 12:00 Nairobi on 18 December.
- **Rationale**: Each quest action costs a little testnet CKB. The faucet has had outages, so funding early with margin removes a single point of failure.
- **Alternatives considered**: Funding on the day (rejected, faucet risk).

## R24. Community posts

- **Decision**: One Nervos Talk post in the project showcase style and one Build on CKB Telegram message of five lines or fewer, both within 24 hours of confirmation, both approved by the team lead before posting, both linking only to frozen assets.
- **Rationale**: The organiser values follow through, and pilot recruitment benefits from a public post. Approval is required because posting is a public action on the team's behalf.
- **Alternatives considered**: Waiting for results (rejected, loses the early momentum and the chance to recruit pilot tutors in January).

## R25. Results period monitoring

- **Decision**: Better Stack free tier monitors for the home page and the health endpoint every 3 minutes, alerting two members by email and Telegram. A Monday weekly check runs the smoke test and confirms demo balances and renewals.
- **Rationale**: Better Stack is the pinned uptime tool. Results may come as late as late January, and the constitution requires the product live through February 2027.
- **Alternatives considered**: UptimeRobot (equal, not pinned).

## R26. Spark, DAO and advice session timing

- **Decision**: Spark application drafted by 15 January 2027 and posted within 14 days of the results, scoped to one phase 1 milestone (for example licensed M-Pesa withdrawal integration for 50 pilot tutors). DAO discussion post for phase 2 mainnet drafted by 31 March 2027. Advice session pack ready within 7 days of a prize.
- **Rationale**: Spark gives up to $2,000 for small, fast work. The DAO funds sustained work, and the roadmap puts the DAO proposal at mainnet in Q2 2027. Spark has declined proposals that overlap a winner, which Dakika does not.
- **Alternatives considered**: Applying during judging (rejected, it could read as using the hackathon to pre-empt results, and the pilot numbers are stronger in January).

## R27. Modern Web Guidance

- **Decision**: Not applicable. This feature adds no HTML, CSS or client JavaScript. Accessibility of its assets (captions, alt text, deck contrast) follows WCAG 2.2 directly.
- **Rationale**: Modern Web Guidance covers web platform code. The judge guide page is built by 013, which runs it.
- **Alternatives considered**: None.

## R28. Binding cross feature decisions applied here

- **Decision**: This folder follows `docs/specs/decisions.md`. Two step freeze and the new repository `dakika` with a `next` deployment (DR-050). Demo account payment references only (DR-048). The judge guide tells judges to use one normal and one private window, or two devices (DR-049). The real versus mocked table comes from `client/content/demo/real-vs-mocked.ts` (DR-047). The testnet banner uses the DR-037 sentence. Deposits end `settled` or `released` (DR-021). Constants are named from `docs/specs/constants.md` (DR-014). Hosting is Vercel plus the VPS behind the Cloudflare Tunnel, with no Caddy (DR-040). Pending defaults apply until decided, a solo entry by CodeWithEugene (PD-01), a private repository with judges invited read only and gitleaks in CI (PD-02), and the persona Amina labelled "Persona" (PD-03).
- **Rationale**: Decisions bind every feature folder, and the submission package is where any drift would be seen by judges.
- **Alternatives considered**: None.
