# Contract: README evidence block

The first section of the root `README.md` after the title and tagline, on the `v1.0.0-hackathon` tag. It replaces the current "Evidence" table that shows "coming soon". Modelled on the evidence first READMEs of Lightr, Fiber Paid HTTP and CKB KeyWay (`docs/2. previous-ckboost-hackathon-winners/03-winner-repository-forensics.md`).

## Shape

* Heading `## Evidence for judges`.
* One sentence under it. "Everything below can be checked in under 10 minutes without installing anything."
* One two column Markdown table with a header row (`Item`, `Where and how to check`), rows in the order below.
* One line after the table linking to the real versus mocked section and to `docs/8. submission/submission/11-evidence-snapshot.md`.
* Link text is descriptive (never "here" or a bare URL in the text column), so screen readers read it well.

## Rows (all required, in this order)

| # | Key | Value format | How a judge verifies it |
|---|---|---|---|
| 1 | `live_app` | Link to the hosted home page | Opens over HTTPS, shows the testnet banner with the DR-037 wording |
| 2 | `judge_guide` | Link to `/demo-status` | Lists the demo tutor and demo student and the two minute guide (owned by 013), with the instruction to use one normal and one private window, or two devices (DR-049) |
| 3 | `demo_video` | YouTube unlisted link, runtime in minutes and seconds, plus "Backup copy" link to the release asset | Plays logged out, at most 4:45 |
| 4 | `health` | Link to `https://api.dakika.codewitheugene.top/health` | Shows fnn 0.10.1 and ready channels |
| 5 | `network` | "Fiber testnet on CKB testnet, fnn 0.10.1 on every node" | Matches the health output |
| 6 | `hub_node` | Hub node public key in a code span | Matches the health output |
| 7 | `hub_channels` | Two or more channel funding transaction hashes, each linked to the CKB testnet explorer | Each transaction exists on CKB testnet |
| 8 | `payment_refs` | Three payment references in code spans from demo account sessions only (DR-048), each with its `ses_` id and the demo account receipt where it appears | Sign in as the demo tutor, open the named receipt, find the same reference |
| 9 | `pilot` | One line with sessions, paid minutes, tutors, students and tick success rate, all from the snapshot, plus "testnet money" | Equals `11-evidence-snapshot.md` |
| 10 | `tests` | Test count and the command to run them, with the CI badge or last CI run link on the tag | CI run is green for the tag commit |
| 11 | `real_vs_mocked` | Link to the README section and to `/demo-status`, which renders the single source `client/content/demo/real-vs-mocked.ts` (DR-047) | States every mocked capability |
| 12 | `pitch_deck` | Link to the public copy `https://dakika.codewitheugene.top/submission/dakika-pitch-deck.pdf`, with the repository path on the tag beside it | Opens as PDF |
| 13 | `submission_tag` | `v1.0.0-hackathon` linked to the release | Release exists, dated 18 December 2026 |
| 14 | `team` | Team name linking to the team section | Matches CKBoost |
| 15 | `licence` | MIT, linking to `LICENSE.md`, plus one line that the repository is private and judges are invited read only (PD-02) | File exists |

## Rules

1. No placeholder tokens and no "coming soon" (FR-022). The submission check fails the build of the package if any appear.
2. `payment_refs` values match the `PaymentRef` format and come from demo account receipts exempt from 013's demo reset (research R16). Pilot references are never listed (DR-048).
3. `hub_channels` values match the `TxHash` format and link to the CKB testnet explorer (`https://pudge.explorer.nervos.org/transaction/<hash>`). Confirm the explorer URL pattern on the day.
4. Every link outside GitHub answers HTTP 200 from a logged out client when the submission check runs on 17 and 18 December. Links into the private repository are checked by a signed in reviewer instead (PD-02).
5. The block is in English only and uses no emoji or AI attribution.

## Sections that follow the block

The order from the scoring plan stays. The problem in three lines with one number, how it works with the diagram, why Fiber, run it locally and deploy, tests and failure handling, real versus mocked, limitations and roadmap, team and how we worked, acknowledgements (KeyWay, fiber-forge, Fiber Test Lab, Clasp style gateway pattern, with links) and licence.

The setup section states the versions from the pinned stack (Node.js 26.14.0, pnpm 12.26.0, Fastify, PostgreSQL 18.7), the Cloudflare Tunnel ingress with no Caddy (DR-040), and the time a reviewer measured to run it locally.
