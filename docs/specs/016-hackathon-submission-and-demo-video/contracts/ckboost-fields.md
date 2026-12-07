# Contract: CKBoost submission fields

The interface between our drafts and the CKBoost submission quests. The quests are not published yet (expected around 11 December). This contract lists the expected fields from the July quests and the December deliverables, maps each to its draft, and sets the rules for pasting. Update the "Published label" column the day the quest unlocks (task T008).

Campaign https://ckboost.netlify.app/campaign/0x279c0e333974713deec12ddb210bb787ae07ae54b884cbc141d26fe9f03ca450

## Rules for every field

1. Text comes only from `docs/8. submission/submission/10-ckboost-field-answers.md`. Never type into the platform.
2. Plain text. No markdown tables, no headings, no emoji, no placeholder tokens (`{TO FILL}`, `TODO`, `TBD`, `coming soon`).
3. Links are absolute `https://` URLs. Repository links point at the `v1.0.0-hackathon` tag, which is created before pasting on 18 December.
4. Every answer longer than 600 characters has a short variant of 600 characters or fewer that ends with a link to the full draft on the tag.
5. Numbers match `11-evidence-snapshot.md` exactly.
6. Glossary words for the product (tutor, student, session, minute, deposit, cap, receipt, payment reference). Fiber terms appear only in the technical fields (system design, tooling, technical breakdown).
7. Paste one field at a time, re-read it on the platform, tick `pasted_check` in the inventory, then move on.
8. Images under 81,920 bytes. If an upload fails twice, paste the public URL of the same image under `https://dakika.codewitheugene.top/submission/screenshots/` (the repository is private under PD-02, so raw tag URLs need a sign in).

## Field map

| # | Expected quest | Expected label | Published label | Source draft | Short variant needed | Notes |
|---|---|---|---|---|---|---|
| 1 | Share project details | Category | | `10-ckboost-field-answers.md` "Category" | No | Answer "Metered services and pay-as-you-go access". Secondary "Regional and cross-border payments" if multiple are allowed (research R22) |
| 2 | Share project details | Project name and team name | | `03-team.md` | No | Team name must match registration |
| 3 | Share project details | Team members and roles | | `03-team.md` | No | Names, roles, GitHub links. No emails or phone numbers. PD-01 default is a solo entry by CodeWithEugene with roles documented |
| 4 | Share project details | Project overview (what it does and who it is for) | | `01-project-summary.md` two sentence summary plus `10` overview | Yes | Lead with the tutor, not the protocol |
| 5 | Share project details | What problem does it solve | | `01`, `02` | Yes | Three problems with one number each |
| 6 | Share project details | Target audience and market research | | `02-audience-market-pmf-acquisition.md` | Yes | Sources named in the text |
| 7 | Share project details | Product market fit evidence | | `02`, `11-evidence-snapshot.md` | Yes | Pilot counts from the snapshot only. Say testnet money |
| 8 | Share project details | User acquisition strategy | | `02`, `07` | Yes | First 100 then 1,000 tutors |
| 9 | Share project details | System design (important user and developer flows) | | `06-technical-breakdown-and-fiber.md` | Yes | Tick steps, deposit flow, guards |
| 10 | Share project details | Setup environment (local environment and stack) | | `06` | Yes | Must match the pinned stack in `docs/specs/README.md` (see corrections below) |
| 11 | Share project details | Tooling (CKB and Fiber scripts, tools, SDKs) | | `06`, `10` | No | Real RPC methods used, fnn 0.10.1, CCC, fiber-forge, Fiber Test Lab, with attribution |
| 12 | Share project details | Current functionality (in detail) | | `10`, `08-real-vs-mocked.md` | Yes | Only what works on the hosted stack at the freeze |
| 13 | Share project details | What is mocked or simulated | | `08-real-vs-mocked.md` | No | Verbatim statement, matches the single source `client/content/demo/real-vs-mocked.ts` rendered on `/security` and `/demo-status` (DR-047) |
| 14 | Share project details | Future functionality, roadmap and go to market | | `07-roadmap-and-go-to-market.md` | Yes | Phases with dates, revenue model, compliance path |
| 15 | Project submission | GitHub link | | `04-hosted-product-and-access.md` | No | Tag URL `.../tree/v1.0.0-hackathon`, plus one line that the repository is private, judges are invited read only, and the contact address for access (PD-02) |
| 16 | Project submission | Video link | | `05-video.md` | No | Unlisted YouTube link, then the release asset as backup in the same field if text is allowed |
| 17 | Project submission | Hosted demo link | | `04` | No | Link to the judge guide on `/demo-status`, plus the app home, with the line "Use one normal and one private window, or two devices" (DR-049) |
| 18 | Project submission | Screenshots | | `screenshots/README.md` | No | Upload 01 to 06 at least. Fallback public URLs on the hosted site |
| 19 | Project submission or own quest | AI allowance claim | | `09-ai-allowance-claim.md` | No | Tool, period, amount at most $20, redacted receipt. "Not claimed" if none |
| 20 | Any, if present | Best Team or team process | | `03-team.md` "How we worked" | Yes | Counts from the repository at the freeze |
| 21 | Any, if present | Pitch deck or extra links | | `12-pitch-deck.md` | No | Public PDF link `https://dakika.codewitheugene.top/submission/dakika-pitch-deck.pdf` |

Any published field not in this table gets a new row, a draft in `10-ckboost-field-answers.md`, and a review by a second teammate before 12:00 Nairobi on 17 December.

## Corrections the current drafts need before pasting

| Draft | Current text | Required change | Reason |
|---|---|---|---|
| `06-technical-breakdown-and-fiber.md`, `10` "Setup environment" | "Node 20, pnpm, Docker" | Node.js 26.14.0, pnpm 12.26.0, Docker Compose v5.8.1, PostgreSQL 18.7 | Pinned stack in `docs/specs/README.md` |
| `06` stack table | "Node, TypeScript" API, hosting `{TO FILL}` | Fastify 5.12.8 with @fastify/websocket, Next.js 16.5.0, hosting as deployed | Pinned stack |
| `06`, `08`, `10` | Spike placeholders (D1, D2, D4, RUSD) | Replace with the decisions recorded in `docs/7. build-steps/04-spikes-and-decisions.md` | No placeholders, honesty |
| `04-hosted-product-and-access.md` | "Run locally in about 30 minutes" | Use the time measured by a teammate following the README on 15 December | Evidence, not estimate |
| `05-video.md` | Fallback "made on 13 December is kept in the team drive" | Link the unlisted fallback upload | Judges cannot open the team drive |
| `04-hosted-product-and-access.md` | Any wording that says the repository is public or readable without an invitation | Private repository, judges invited read only, gitleaks in CI | PD-02 |

## Wallet and timing

| Item | Value |
|---|---|
| Submitting wallet | The wallet that completed the registration quest, held by role P |
| Backup wallet | The holder named under PD-01. While the entry is solo, a second wallet registered by the submitter |
| Funding threshold | At least 1,000 testnet CKB in each, from https://faucet.nervos.org/, by 16 December |
| Re-check | 12:00 Nairobi (09:00 UTC) on 18 December |
| Paste window | 14:00 to 18:00 Nairobi (11:00 to 15:00 UTC) on 18 December |
| Target confirmation | 18:00 Nairobi (15:00 UTC) on 18 December |
| Email fallback trigger | Platform still failing at 21:00 UTC. Email neon@nervos.community with every link and answer before 23:59 UTC |
| Hard deadline | 23:59 UTC on 18 December (02:59 Saturday in Nairobi) |

## Confirmation evidence

* Screenshot of the CKBoost confirmation with the system clock visible, saved as `submission/ckboost-confirmation.png` in the continuation repository.
* The time is copied into `FreezeRecord.submitted_at`.
