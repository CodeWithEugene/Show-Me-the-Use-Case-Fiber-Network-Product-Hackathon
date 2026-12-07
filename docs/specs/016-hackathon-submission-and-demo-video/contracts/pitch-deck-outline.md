# Contract: Pitch deck outline

Ten slides for two audiences. First the VC advice session with Markus Liman Rahardja (BRI Ventures) and Alvin Evander (MDI Ventures), who want the customer and use case, distribution through existing networks, compliance and a clear path to profitability. Second the judges, who want a closed loop, Fiber depth and honesty. The text source is `docs/8. submission/submission/12-pitch-deck.md`, designed in Figma with 002 brand tokens, exported to `dakika-pitch-deck.pdf` under 5 MB.

## Rules

1. One message per slide, 30 words or fewer of body text, numerals large.
2. Every factual claim cites a file in `docs/` or `11-evidence-snapshot.md` in the speaker notes.
3. No partner, licence, customer or traction claims that do not exist. Targets are labelled "Targets" or "We will approach".
4. No crypto words on slides 1 to 6 and 8 to 10. Slide 7 is for the technical audience.
5. Text contrast at WCAG AA, alt text on every image in the PDF, readable on a phone.
6. 16 by 9, Bricolage Grotesque titles, Inter body, JetBrains Mono for any reference.

## Slides

| # | Title | Message | Content | Sources | VC angle |
|---|---|---|---|---|---|
| 1 | Dakika | Get paid by the minute while you teach | Logo, tagline, one line "Live tutoring paid every minute, from students anywhere to tutors in Kenya", team name, the DR-037 testnet banner sentence | `01-project-summary.md` | Use case first, technology absent |
| 2 | Amina's problem | Tutors lose a third, wait two weeks, and absorb no-shows | Persona illustration labelled "Persona" (PD-03), three numbers (up to 33 percent commission, 5 to 14 days, no-show cost), one pilot quote with consent | `docs/4. problem/03-evidence-and-numbers.md`, interview results | Obsess with the customer |
| 3 | Who we serve first | Kenyan tutors with direct students abroad | Beachhead definition, market size range with source, Kenya online work numbers, why this group first (no marketplace cold start, team in Nairobi) | `02-audience-market-pmf-acquisition.md` | A named segment, not "everyone" |
| 4 | How it works | Lesson and payment happen at the same time | Three step picture (share link, both join, paid every minute), the four guarantees in plain words | `docs/5. solution/01-solution-overview.md` | Simple enough for a bank product team |
| 5 | It works today | A real tutor was paid every minute by a real student | Screenshots 04 and 07 (demo account references only, DR-048), pilot counts from the snapshot, "testnet money" label, link to the video | `11-evidence-snapshot.md` | Evidence over promises |
| 6 | Business model | 2.5 percent per session, paid by the student, tutor keeps 100 percent | $15 lesson comparison table, revenue per active tutor, 1,000 tutors scenario labelled as assumptions, path to profitability (Tutor Pro, Teams) | `docs/5. solution/07-business-model-and-metrics.md` | Clear path to profitability |
| 7 | Why Fiber | 60 payments an hour only work on a payment channel network | Diagram, per minute invoices confirmed on the tutor's node, hold invoice deposits, hub routing fee as revenue, fnn 0.10.1, what is mocked | `06-technical-breakdown-and-fiber.md`, `08-real-vs-mocked.md` | For judges. For advisors, "instant final settlement at near zero cost" |
| 8 | Getting to users | Every tutor brings their own students | First 100 tutors plan, growth loop, targets (agencies and language schools, licensed on and off ramp providers, telcos and mobile money as distribution), labelled as targets | `07-roadmap-and-go-to-market.md` | Distribution through existing networks (MDI telco, BRI micro business) |
| 9 | Compliance and roadmap | Licensed partners hold and convert money, Dakika stays a technology provider | Kenya VASP Act 2025 path, Indonesia rupiah at the user edge, phases 1 to 4 with dates | `07`, `docs/1. all-hackathon-info/03-organisers-partners-and-advisors.md` | Compliance understood, Indonesia relevance |
| 10 | Team and ask | A Nairobi builder who has already shipped and piloted | Members and roles (solo entry by CodeWithEugene under the PD-01 default, every role documented), how we worked in two numbers, the next step (pilot with 50 tutors, Spark grant, partner introductions we want from the advisors) | `03-team.md` | Coachable, specific ask |

## Appendix (optional, for judges and questions)

| # | Title | Content |
|---|---|---|
| A1 | The tick, step by step | The six tick steps and guards |
| A2 | Failure handling | Retry delays by name (`TICK_RETRY_DELAYS_SECONDS`), pause reasons, reconciliation |
| A3 | Security and custody | Gateway allow list, RPC never public, custodial on testnet stated plainly, non custodial plan with the Fiber hosted LSP |
| A4 | Competition | Marketplaces, transfers, contractor payroll, Serio, and why Dakika differs |

## Speaker notes

Each slide carries notes of 60 to 90 seconds of talk, the sources, and the one question the advisors are likely to ask with a prepared answer (for example slide 6, "What does a tutor pay to cash out in production?").
