# Contract: Screenshot spec

The screenshots that go into the CKBoost submission, the README and the deck. Files live in `docs/8. submission/submission/screenshots/`. This replaces the planned `.png` names in the current `screenshots/README.md` with `.jpg` (research R10). The architecture diagram may stay `.png` if it fits.

## Technical requirements

| Item | Requirement |
|---|---|
| Size | Under 81,920 bytes each (FR-026) |
| Width | Desktop shots at 1280 px wide (at least 1,200). Phone shots at 390 px wide |
| Format | JPEG. PNG allowed for the diagram only |
| Capture | Chrome fresh profile, no extensions, zoom 100 percent, window 1280 by 800 for desktop, device emulation 390 by 844 for phone |
| Compression | `sips -s format jpeg -s formatOptions <q> in.png --out out.jpg`, start `q` at 80 and lower by 5 until under the limit. `sips -Z 1280` to resize first |
| Data | Demo accounts only. Names "Amina (demo)" and "Student (demo)". Payment references from demo sessions only (DR-048). No real email, phone number or personal data |
| Mode | Demo mode on with the "Demo speed" label visible in session shots |
| Privacy | Passes `14-privacy-and-consent-check.md` (no secrets, keys, preimages, real personal data, browser chrome with personal bookmarks) |
| Words | User facing shots show no channel, node, invoice, wallet, token or hash. Shots 09 and 10 are for judges and are exempt |
| Fallback | Each file is copied to `client/public/submission/screenshots/` and reachable without a sign in at `https://dakika.codewitheugene.top/submission/screenshots/<file>`. Raw repository URLs are not used because the repository is private (PD-02) |

## The list

| File | Route and screen | State captured | Viewport | Alt text (125 characters or fewer) |
|---|---|---|---|---|
| `01-home.jpg` | `/` (S1) | Hero with "Get paid by the minute while you teach." and the testnet banner in its DR-037 wording | Desktop | Dakika home page headline, get paid by the minute while you teach, with I teach and I'm a student buttons |
| `02-tutor-ready.jpg` | `/tutor` (S4) | "Ready to get paid", room link, booking link, WhatsApp share | Phone | Tutor home on a phone showing Ready to get paid, her room link, booking link and a WhatsApp share button |
| `03-booking-deposit.jpg` | `/b/[slug]` (S7) | Deposit explanation before confirming | Phone | Student booking screen explaining the 10 minute deposit is held, not taken, and when it is released |
| `04-live-session-tutor.jpg` | `/s/[ses_id]` (S9) tutor | Earned amount, at least 4 minutes paid, receipt ticker with lines | Desktop | Tutor's live session with earnings rising and a list of paid minutes, each with a payment reference |
| `05-live-session-student.jpg` | `/s/[ses_id]` (S9) student | Minutes and spend against the cap | Phone | Student's live session on a phone showing minutes so far and spending against the cap they set |
| `06-paused.jpg` | `/s/[ses_id]` (S9) tutor | Paused, waiting for the student to reconnect | Desktop | Session paused after the student disconnected, with the message that nobody is charged while paused |
| `07-receipt.jpg` | `/receipts/[ses_id]` (S12) | Lines, totals, deposit status | Desktop | Session receipt listing every paid minute with its payment reference, totals and the deposit status |
| `08-demo-status.jpg` | `/demo-status` (S15) | Real versus mocked table rendered from `client/content/demo/real-vs-mocked.ts` (DR-047) and the judge guide | Desktop | What is real in this demo page with the real and simulated table and the two minute judge guide |
| `09-operator.jpg` | `/ops` (S16) | Hub status, channels, ticks, latency, errors | Desktop | Operator page with hub version 0.10.1, ready channels, recent payments, success rate and latency |
| `10-architecture.png` | Diagram from Figma | Student node, hub, tutor node, gateway, CKB testnet | Desktop | Architecture, student node pays tutor node through the Dakika hub on Fiber testnet, gateway guards every payment |

Upload order on CKBoost if a limit on count exists. 04, 07, 02, 03, 06, 10, then the rest.

## Review before upload

1. Run `server/scripts/submission-check.sh` and confirm the size and width lines pass.
2. A second teammate opens each file at 100 percent and ticks the privacy and words rules in `14-privacy-and-consent-check.md`.
3. Alt text is copied into `screenshots/README.md` next to each file and used wherever the image is embedded in the README or deck.
