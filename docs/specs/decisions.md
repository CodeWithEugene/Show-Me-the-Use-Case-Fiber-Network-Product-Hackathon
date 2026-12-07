# Cross feature decisions

Conflicts and open choices raised while the 16 feature specs were written in parallel, each resolved once here. Where a feature folder disagrees with this file, this file wins and the folder must be updated. New decisions are appended with the next number. Decisions that need the product owner are listed at the end as pending.

Recorded 4 December 2026.

## Identity, ids and request conventions

| Id | Decision | Affects |
|---|---|---|
| DR-001 | Primary keys are the public prefixed ids (prefix plus 22 random URL safe characters) stored as `text`. No uuid columns. `docs/5. solution/05-data-model-and-api.md` is superseded by the feature data models | all |
| DR-002 | Every response carries `X-Request-Id` (`req_` prefix). No `Request-Id` header | 001, 004, 011 |
| DR-003 | The error envelope gains two optional fields, `param` (the offending field) and `doc_url` (public API only) | 001, 011 |
| DR-004 | New id prefixes are registered in `docs/specs/README.md`, `eml_`, `pev_`, `wev_`, `sln_`, `whd_`, `rpt_`, `rrn_`, `rci_`, `rsl_`, `aud_`, `opa_`, `alt_`, `hck_`, `drs_` | all |
| DR-005 | App API paths are under `/app/*` on `api.dakika.codewitheugene.top`. Short paths in older docs (`/auth/*`, `/sessions`) are superseded | all |
| DR-006 | The session cookie is `__Secure-dakika_session`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Domain=dakika.codewitheugene.top`, set by the API, so both the Vercel server components and the API receive it. Every state changing request checks `Origin` against an allow list. The embed uses a separate partitioned cookie designed by 004 and 011 | 001, 004, 011, 014 |

## Money, rates and constants

| Id | Decision | Affects |
|---|---|---|
| DR-010 | Display currency is stored on the User (004). Conversion and formatting belong to 006, exported through 001's shared module so server rendered documents (emails, printable receipts) use the same formatter as `client/lib/money.ts`. Tutors default to KES, students to USD, anonymous visitors to KES when their time zone is Africa/Nairobi and USD otherwise | 004, 005, 006, 009, 010 |
| DR-011 | A booking freezes the tutor's rate and late cancel policy when it is confirmed. A session attached to a booking uses the booking's rate. Walk in sessions freeze the rate at session creation | 005, 007, 008 |
| DR-012 | The cap covers everything the student pays in a session, the settled deposit, every paid minute and every routing fee. 008 reports the routing fee paid on the deposit so 007 can count it | 007, 008 |
| DR-013 | The late cancellation window constant is `LATE_CANCEL_WINDOW_HOURS` (2). `LATE_CANCEL_HOURS` is retired | 005, 006, 008, 014 |
| DR-014 | The single constants registry is [`docs/specs/constants.md`](constants.md), grouped by owning feature, mirrored by `server/src/config.ts` and `server/.env.example`. The table in `docs/5. solution/04-fiber-integration-design.md` keeps only the Fiber core constants and points to the registry | all |
| DR-016 | Environment names follow 001. `API_URL`, `APP_URL`, `APP_ORIGINS` on the server, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, `NEXT_PUBLIC_UMAMI_ORIGIN`, `NEXT_PUBLIC_SENTRY_ORIGIN`, `NEXT_PUBLIC_CALL_ORIGIN` on the client. Feature specific origin names are retired | 001, 007, 014, 015 |
| DR-015 | The founding tutor offer (Later) waives the student's 2.5 percent fee for that tutor's sessions by setting the hub's channel toward that tutor to `tlc_fee_proportional_millionths` 0 (through 006's `update_channel`) for the waiver period. Tutors still receive 100 percent of their rate, so guarantee G4 holds and no constitution change is needed | 015, 006 |

## Sessions, bookings and deposits

| Id | Decision | Affects |
|---|---|---|
| DR-020 | The live session page is `/s/[ses_id]`. `/r/[slug]` is the room entry (waiting room and walk in start) and redirects into `/s/[ses_id]` once a session exists | 007, client README |
| DR-021 | The deposit's terminal states are `settled` and `released`. The word `cancelled` is used only for the Fiber RPC call and the invoice status | 007, 008, 009, docs |
| DR-022 | Deposit events carry `reason` from this fixed list, `minute_10`, `student_no_show`, `tutor_no_show`, `neither_present`, `not_started`, `cancelled_in_time`, `cancelled_late`, `ended_early`, `tutor_cancelled`, `hold_lost`, `safety_release`, plus `amount`, `currency` and `fee`. `booking.cancelled` carries `cancelled_by`. Booking times are named `start_at` everywhere, including event payloads. `hold_not_confirmed` is used only on bookings that fail before the deposit is held, and never on a settled or released deposit. The earlier draft reasons `operator_release` and `hold_settled_unexpectedly` are retired | 008, 010, 011 |
| DR-023 | A session opened from the room link by a pair with an open booking is attached to that booking (`findAttachableBooking`). The booking row is locked while its deposit changes state. Resolution jobs skip bookings attached to a running session | 007, 008 |
| DR-024 | A student who reaches the waiting room but never starts gets the deposit released with reason `not_started`, and the booking is flagged for operator review | 008, 012 |
| DR-025 | Booking limits are at most 3 open bookings per student, durations 20, 30, 45, 60 and 90 minutes, 15 minute slots, and demo slots that start 2 minutes ahead | 008, 013 |
| DR-026 | Reminders are sent at 60 and 10 minutes before a booking (`BOOKING_REMINDER_OFFSETS_MINUTES`, owned by 010). There is no 24 hour reminder while bookings are limited to 12 hours ahead | 008, 010 |
| DR-027 | Guarantee G1 is stated with its two bounded exceptions. While the current minute's payment is being retried, the tutor's exposure is that one minute. During the first 10 minutes of a booked session, the held deposit covers the tutor instead of per minute payments | constitution, 007 |
| DR-028 | A session pauses if a phone browser backgrounds the page (operating systems suspend it). The product recommends the embedded call or a second device, and the copy explains why the session paused | 007, 002 |
| DR-029 | Demo speed and demo grace apply only when the tutor is a demo account, and are frozen on the session or booking when it is created. A demo student cannot pay a real tutor | 007, 008, 013 |

## Notifications, consent and legal

| Id | Decision | Affects |
|---|---|---|
| DR-030 | Notifications are driven only by domain events. No feature calls 010 directly for a message that also has an event. 008's direct call for deposit outcomes is removed | 008, 010 |
| DR-031 | Security notices for `email_changed` and `account_deletion`, and the templates `email_change_address_taken` and `waitlist_confirmation`, move into the hackathon scope of 010, since 004 and 015 need them before the pilot | 004, 010, 015 |
| DR-032 | Consent records are owned by 014. 015 writes waitlist and marketing consent through 014's service. The research registry in 015 is the single record for research consents and named quotes, and 014 keeps only `research_participation` as a consent type | 014, 015 |
| DR-033 | The one click unsubscribe route is `/unsubscribe` (works signed out), served by 010 using 014's consent service. `/account/notifications` keeps the preferences screen | 010, 014 |
| DR-034 | 014 adds an `api_terms` policy, served at `/legal/api-terms` with the slug `api-terms` (one policy, two spellings of the same name). Turning on developer access in 004 requires accepting it | 004, 011, 014 |
| DR-035 | For the pilot, account holders are adults. A parent may pay for a child and gives the child's first name only. Age bands and a child profile are Later and owned by 014 | 004, 014 |
| DR-036 | Payment records are kept for 5 years (`RECORD_RETENTION_YEARS`), pending confirmation by a Kenyan advocate. On deletion a student's testnet balance is forfeited with a clear warning | 004, 009, 014 |
| DR-037 | The testnet banner reads "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value." The word "token" stays banned | 002, 014, docs |
| DR-038 | The banned crypto word rule applies to every user facing screen and email. It does not apply to the operator console, to the real versus mocked table (DR-047), or to sections wrapped in 002's `ForEngineers` component or stored under `*.engineers.*` message keys. There is no blanket exemption for a whole page such as `/technology`, `/developers` or `/legal` | constitution, 002, 003, 011, 012, 013, 014 |

## Platform, operations and demo

| Id | Decision | Affects |
|---|---|---|
| DR-040 | Ingress is the Cloudflare Tunnel for the API and for self hosted analytics (`stats.dakika.codewitheugene.top`). Caddy is not used. The VPS allows only SSH inbound | 001, 012, 015, docs |
| DR-041 | Product analytics is self hosted Umami at `stats.dakika.codewitheugene.top`, cookieless, never loaded on `/ops` | 015, 014 |
| DR-042 | Metrics are split. 012 owns operational metrics (tick success rate, payment latency, liquidity, alerts). 015 owns product metrics (north star, activation, funnels), shown as a panel inside 012 | 012, 015 |
| DR-043 | "Returning student" means a student who already had a paid session with that tutor. A tutor is activated at the second paid session of the same pair | 015 |
| DR-044 | Webhooks deliver only public events. Internal events (`account.*`, `report.created`, `endpoint.test` used only for test sends, money alert signals) are never delivered. The webhook event id is the domain event id (`evt_`) | 001, 011 |
| DR-045 | Demo accounts never receive email (010 suppresses the demo email domain) and cannot register webhooks (011) | 010, 011, 013 |
| DR-046 | 006's gateway allows hub to user refill payments only for demo accounts, so 013 can keep demo liquidity alive without on chain transactions | 006, 013 |
| DR-047 | The real versus mocked table has one source, `client/content/demo/real-vs-mocked.ts`, owned by 013, rendered on `/security` and `/demo-status`, and checked against the docs table by a test | 003, 013, docs |
| DR-048 | `/demo-status` shows payment references from demo accounts only. Pilot references are never published | 013, 016 |
| DR-049 | The judge guide tells judges to use one normal and one private browser window, or two devices, because two normal windows share cookies | 013, 016, docs |
| DR-050 | Freeze happens in two steps. Feature freeze at 12:00 Nairobi on Thursday 17 December. Full freeze at submission, with the tag `v1.0.0-hackathon`. Work after submission continues in a new repository (`dakika`) with a `next` deployment, because GitHub cannot fork into the same account | constitution, 016, docs |
| DR-051 | The embed route is `/embed/[sln_id]`, exempt from the site wide `frame-ancestors 'none'` and limited to the allow list of the key that created the session link | 011, 014 |
| DR-052 | `/v1` refuses browser calls (no CORS). Browsers use the embed | 011 |
| DR-053 | Inbound mail for `support@`, `privacy@`, `security@`, `safeguarding@` and `hello@dakika.codewitheugene.top` is routed with Cloudflare Email Routing to the team inbox before any page shows those addresses | 003, 010, 014, docs |
| DR-054 | Help centre articles, stories and developer docs share one Fumadocs configuration in `client/source.config.ts` | 003, 011 |
| DR-055 | UI strings live in `client/messages/en.json` (next-intl). There is no `lib/copy.ts` | 001, 002, client README |
| DR-056 | No animation loops anywhere. The i dot pulses once per confirmed paid minute, and reduced motion replaces the pulse with a colour change | 002, 007 |
| DR-057 | The "Built on Fiber Network" badge is text only until Nervos brand guidance allows the logo | 003 |
| DR-058 | 011's day plan slots are days 9, 11, 12 and 13, after sessions and deposits work end to end | 011, docs |
| DR-059 | 001 owns one Origin check for every state changing App API request, returning `origin_not_allowed` (403, type `permission`). 004, 011 and 014 reuse it and define no Origin check of their own | 001, 004, 011, 014 |
| DR-060 | 005 owns the contract for `GET /app/tutors/{slug}/public` and 012 owns the contract for `GET /app/public/stats`, both consumed by 003 | 003, 005, 012 |
| DR-062 | The audit log (012) is kept for `RECORD_RETENTION_YEARS`, the same as payment records, because audit entries are the evidence for money actions | 004, 012, 014 |
| DR-063 | Every domain event envelope (001) uses `occurred_at`. No feature uses `created_at` in an event payload | 001, 004, 008, 009 |
| DR-064 | The embed's partitioned cookie is `__Host-dakika_embed` (`SameSite=None`, `Secure`, `HttpOnly`, `Partitioned`), issued by the API for embed sign in only | 004, 011, 014 |
| DR-061 | The banned word copy check script is owned by 002 and run in CI by 001. It scans `client/messages/*.json`, client source and `server/src/notifications/templates/` | 001, 002, 010 |

## Pending product owner decisions

| Id | Question | Default until decided |
|---|---|---|
| PD-01 | Team members and roles (Best Team prize, backup wallet holder, CKBoost registration) | Solo entry by CodeWithEugene with roles documented |
| PD-02 | Repository visibility for judges. The repo is currently private on GitHub | Stay private, invite judges as read only collaborators, gitleaks in CI |
| PD-03 | A pilot tutor willing to be filmed for the video's first scene | Persona Amina with a "Persona" label |
| PD-04 | Destination inbox for Cloudflare Email Routing (DR-053) | The owner's existing inbox |
| PD-05 | Resend plan and limits | Free tier, demo accounts never emailed, upgrade before the pilot grows |
| PD-06 | Advocate review of policies, retention period and the Regulation 26 reading | Drafts labelled "for review by a Kenyan advocate" |
| PD-07 | Kenyan trademark search for "Dakika" before any public launch beyond the hackathon | Keep the name, fallbacks Kila Dakika, Lipa Dakika, Kipindi |
| PD-08 | VPS provider and its backup option | Decided on day 1 |
