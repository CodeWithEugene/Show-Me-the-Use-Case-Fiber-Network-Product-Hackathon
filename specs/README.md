# Dakika product specifications

The complete, end to end specification of Dakika, produced with GitHub Spec Kit. This file is the **master product map**. Every feature spec under this folder must agree with it. If a spec needs to change something here (an owned entity, a route, an event name), change this file in the same pull request.

* Constitution, [`.specify/memory/constitution.md`](../.specify/memory/constitution.md)
* Product docs this map is built from, [`docs/`](../docs) (problem in folder 4, solution in folder 5, features in folder 6, build steps in folder 7, submission in folder 8)
* Cross feature decisions, [`decisions.md`](decisions.md). Binding on every folder
* Constants registry, [`constants.md`](constants.md)
* Authoring procedure, [`AUTHORING.md`](AUTHORING.md)
* Cross feature analysis, [`analysis-report.md`](analysis-report.md)

## How each feature folder is organised

```
specs/NNN-feature-name/
├── spec.md                  what and why (user stories, requirements, success criteria)
├── checklists/requirements.md   spec quality checklist
├── plan.md                  how (technical context, constitution check, structure)
├── research.md              decisions with rationale and alternatives
├── data-model.md            entities, fields, validation, state transitions
├── contracts/               interfaces (REST, WebSocket, webhooks, UI routes, events)
├── quickstart.md            how to prove the feature works end to end
└── tasks.md                 ordered, file level tasks grouped by user story
```

## Product in one paragraph

Dakika lets independent tutors in Kenya get paid by the minute, live, by students anywhere in the world. A tutor shares a room link. While both are in the session, the student's Fiber node pays the tutor's Fiber node once a minute through Dakika's hub on Fiber Network (fnn 0.10.1, testnet). Tutors keep 100 percent of their rate, students pay a 2.5 percent fee as the hub's routing fee, booked sessions hold a 10 minute deposit in a hold invoice, and every minute appears on a receipt. Around that core sit a brand and marketing site, accounts, a tutor workspace, a money layer, notifications, a developer platform with a public API, webhooks and an embeddable room, an operator console, a judge friendly demo mode, legal and trust pages, analytics and research tooling, and the hackathon submission package.

## Actors

| Actor | Who | Main features |
|---|---|---|
| Visitor | Anyone on the marketing site | 003, 014, 015 |
| Tutor | Independent tutor who sells live time and receives payment | 004, 005, 006, 007, 008, 009, 010 |
| Student | Learner or parent who pays for sessions | 004, 006, 007, 008, 009, 010 |
| Developer | Engineer at a tutoring agency, school or platform integrating Dakika through the API, webhooks or embed | 011 |
| Operator | Dakika team member running the hub, support and monitoring | 012, 013 |
| Judge | Hackathon judge evaluating the product with no setup | 013, 016 |
| Pilot participant | Real tutor or student taking part in user research | 015 |
| External systems | Fiber nodes and hub, CKB testnet, email provider, on and off ramp partners (production only) | 001, 006, 010 |

## Feature index

Hackathon scope column. **MVP** is built for the 18 December submission. **Partial** has an MVP slice now and the rest later. **Later** is specified now for completeness and roadmap but not built in the hackathon.

| # | Feature | Owns | Hackathon scope | Depends on |
|---|---|---|---|---|
| [001](001-platform-foundations/spec.md) | Platform foundations | Repo, environments, config, CI and CD, error envelope, IDs, logging, i18n framework, test harness, deployment | MVP | none |
| [002](002-brand-identity-design-system/spec.md) | Brand identity and design system | Name, logo, colour, type, voice, design tokens, components, motion, brand kit | MVP | 001 |
| [003](003-marketing-website/spec.md) | Marketing website | Public pages, help centre, SEO, Open Graph, waitlist entry points | MVP | 001, 002, 014, 015 |
| [004](004-identity-and-accounts/spec.md) | Identity and accounts | Sign in, roles, sessions, account settings, export and deletion | MVP | 001, 010 |
| [005](005-tutor-workspace/spec.md) | Tutor workspace | Onboarding, profile, rate, links, share kit, tutor home, students list | MVP | 004, 006 |
| [006](006-money-layer/spec.md) | Money layer | Payment accounts (user nodes), hub and liquidity, top up, balances, withdrawal, display currency, treasury | MVP | 001, 004 |
| [007](007-live-sessions/spec.md) | Live sessions | Rooms, preflight, per minute payments, presence, cap, pause and resume, end, in room call | MVP (core) | 006 |
| [008](008-bookings-and-deposits/spec.md) | Bookings and deposits | Booking page, hold invoice deposits, no-show resolution, cancellation policy, reminders | MVP | 006, 007, 010 |
| [009](009-receipts-and-statements/spec.md) | Receipts and statements | Receipts, history, downloads, earnings statements, reconciliation | MVP | 007, 008 |
| [010](010-notifications/spec.md) | Notifications | Transactional email, in app notifications, templates, preferences | Partial | 001, 002 |
| [011](011-developer-platform/spec.md) | Developer platform | Public API v1, API keys, webhooks, embeddable room, developer portal, sandbox | Partial | 004, 006, 007, 008 |
| [012](012-operator-console/spec.md) | Operator console and observability | Health, ops console, metrics, alerts, reconciliation view, support actions, audit log | MVP | 001, 006, 007, 009 |
| [013](013-demo-mode-and-judge-experience/spec.md) | Demo mode and judge experience | Demo accounts, demo speed, demo status page, judge guide, resets | MVP | 004, 006, 007, 008 |
| [014](014-trust-safety-and-legal/spec.md) | Trust, safety and legal | Policies, consent, safeguarding, abuse reports, security headers, compliance path | Partial | 001, 003 |
| [015](015-analytics-research-and-growth/spec.md) | Analytics, research and growth | Product analytics, consent, metrics, waitlist, pilot operations, referrals | Partial | 001, 003, 014 |
| [016](016-hackathon-submission-and-demo-video/spec.md) | Hackathon submission and demo video | Video, screenshots, README evidence, CKBoost answers, pitch deck, freeze | MVP | all, especially 013 (receipts kept through resets) and 015 (video consent) |

## Build order for the hackathon

```
001 ──► 002 ──► 003 (marketing can ship early, then grows)
  │
  ├──► 004 ──► 006 ──► 007 ──► 008 ──► 009
  │              │       │
  │              └──► 005│
  │                      └──► 012, 013
  ├──► 010 (email for sign in first)
  ├──► 014 (legal pages before any pilot user signs up)
  ├──► 015 (consent and analytics before marketing goes live)
  └──► 011 (after 007 and 008 work end to end)
016 runs from day 10 to submission
```

Critical path for the demo is 001, 004, 006, 007, 008, 009, 013. If time slips, 011 shrinks to the embed and the API reference first, and 015 to consent plus a handful of events.

## Data ownership

Each entity has exactly one owning feature. Other features read it through the owner's service, never by writing its tables directly.

| Entity | Owner | Notes |
|---|---|---|
| User (including display currency and status), SignInCode (with its sign in throttles), AuthSession, AccountDeletionRequest, DataExportRequest | 004 | Roles are tutor, student, operator. Developer access is a capability on any account. Display currency is stored here and formatted by 006 (DR-010) |
| TutorProfile, ShareKit | 005 | Slug, subject, rate, display currency, policies |
| PaymentAccount, Channel, TreasuryTransfer, WalletEvent, BalanceSnapshot | 006 | PaymentAccount is a user's Fiber node. Channels mirror node state |
| Room, Session, Tick, PresenceEvent | 007 | Tick is one billed minute. Sessions may reference a SessionLink (011) |
| Booking, Deposit | 008 | Deposit is the hold invoice record |
| Receipt, Statement, ReconciliationRun, ReconciliationCheck, ReconciliationIssue, ReceiptShareLink (later) | 009 | Receipt lines are derived from ticks and deposits, totals frozen at session end |
| Notification, EmailMessage, EmailSuppression, NotificationPreference, Template | 010 | |
| ApiKey, SessionLink, WebhookEndpoint, WebhookDelivery, IdempotencyRecord, EmbedConfig | 011 | |
| AuditLogEntry, OperatorAction, Alert, HealthCheck | 012 | Audit log is append only and written by every feature through 012's service |
| DemoAccount marker, DemoReset | 013 | |
| PolicyDocument, PolicyAcceptance, ConsentRecord, AbuseReport, UserBlock (later), PrivacyRequest (later) | 014 | 015 writes consent through 014's service (DR-032) |
| AnalyticsEvent, WaitlistSignup, ResearchParticipant, Referral, OfferEnrollment | 015 | |
| SubmissionAsset | 016 | Tracked in docs, not the database |
| DomainEvent, EventDelivery | 001 | Transactional outbox and per subscriber delivery |

## Shared conventions every spec and plan must follow

### Identifiers

Public identifiers are prefixed, random (22 URL safe characters after the prefix) and are the primary keys (DR-001), in the style developers expect from payment platforms.

| Prefix | Entity |
|---|---|
| `usr_` | User |
| `tut_` | Tutor profile |
| `pac_` | Payment account |
| `room_` | Room |
| `ses_` | Session |
| `tick_` | Tick |
| `bkg_` | Booking |
| `dep_` | Deposit |
| `stm_` | Statement |
| `ntf_` | Notification |
| `key_` | API key record (the secret itself starts `dk_test_` on testnet and `dk_live_` on mainnet) |
| `whe_` | Webhook endpoint |
| `evt_` | Webhook event |
| `req_` | Request id, returned in the `X-Request-Id` header and in every error |
| `eml_` | Email message |
| `pev_` | Presence event |
| `wev_` | Wallet event |
| `sln_` | Session link |
| `whd_` | Webhook delivery |
| `rpt_` | Abuse report |
| `rrn_` | Reconciliation run |
| `rci_` | Reconciliation issue |
| `rsl_` | Receipt share link (later) |
| `aud_` | Audit log entry |
| `opa_` | Operator action |
| `alt_` | Alert |
| `hck_` | Health check |
| `drs_` | Demo reset |
| `sic_` | Sign in code |
| `aus_` | Auth session |
| `adr_` | Account deletion request |
| `dxr_` | Data export request |
| `sup_` | Sign in throttle (supply bucket) |
| `pol_` | Policy document version |
| `pla_` | Policy acceptance |
| `cns_` | Consent record |
| `rpe_` | Report event |
| `ubk_` | User block (later) |
| `prq_` | Privacy request (later) |
| `anf_` | Analytics fact |
| `wls_` | Waitlist signup |
| `rsp_` | Research participant |
| `rfl_` | Referral (later) |

Payment references shown to users are Fiber payment hashes.

### Money

* Stored and transported as integer shannons, serialised as decimal strings in JSON (`"amount": "2500000000"`), with `currency` (`CKB` on testnet, `RUSD` when available).
* Display amounts are computed only by the client's money module using the labelled demo exchange rate on testnet.

### Time

UTC everywhere in storage and APIs (ISO 8601). Displayed in the viewer's time zone. Nairobi is UTC+3.

### API surface

| Surface | Base | Auth | Owner |
|---|---|---|---|
| App API (used by the client) | `https://api.dakika.codewitheugene.top/app/*` | Session cookie | features 004 to 010, 012, 013 |
| Public API v1 (for developers) | `https://api.dakika.codewitheugene.top/v1/*` | `Authorization: Bearer dk_test_...` | 011 |
| Session live channel | `wss://api.dakika.codewitheugene.top/ws/sessions/{ses_id}` | Session cookie or embed token | 007 |
| Health | `https://api.dakika.codewitheugene.top/health` and `/livez` | Public | 012, 001 |
| Public stats for the marketing counter | `GET /app/public/stats` (cached 60 seconds) | Public | 012 |
| Public tutor card | `GET /app/tutors/{slug}/public` | Public | 005 |
| Waitlist | `POST /app/waitlist` | Public | 015 |
| Receipts and history | `GET /app/receipts`, `GET /app/sessions/{ses_id}/receipt` | Session cookie | 009 |
| Provider callbacks (email events) | `https://api.dakika.codewitheugene.top/hooks/*` | Provider signature | 010 |
| Ops API | `https://api.dakika.codewitheugene.top/ops/*` | Operator session | 012 |

Error envelope for every API.

```json
{ "error": { "type": "invalid_request", "code": "cap_too_low", "message": "Plain language message", "param": "cap_amount", "request_id": "req_...", "doc_url": "https://dakika.codewitheugene.top/developers/docs/errors#cap_too_low" } }
```

`param` and `doc_url` are optional (DR-003). Every domain event envelope uses `occurred_at` for its timestamp (DR-063). Shared error codes include `origin_not_allowed` (403, `permission`) from 001's Origin check (DR-059). Error `type` values are `invalid_request`, `authentication`, `permission`, `not_found`, `conflict`, `rate_limited`, `payment_failed`, `fiber_unavailable`, `internal`.

Writes on the public API accept an `Idempotency-Key` header. Lists use cursor pagination (`limit`, `starting_after`).

### Domain events

Emitted by the owning feature, consumed internally (notifications, analytics, audit) and exposed to developers as webhooks by 011.

| Event | Owner | When |
|---|---|---|
| `tutor.ready` | 006 | A tutor's payment account can receive |
| `topup.completed` | 006 | A top up channel is ready |
| `withdrawal.completed` | 006 | A withdrawal finishes (mocked on testnet) |
| `session.started` | 007 | Preflight passed and the session is running |
| `session.minute_paid` | 007 | A tick is confirmed paid on the tutor node |
| `session.paused` | 007 | Presence lost, cap reached, low balance or payment failure |
| `session.resumed` | 007 | Back to running |
| `session.ended` | 007 | Ended for any reason, with the reason |
| `booking.created` | 008 | Booking confirmed with a held deposit |
| `booking.cancelled` | 008 | Cancelled by either side, carries `cancelled_by` |
| `deposit.held` | 008 | Hold invoice is `Received` |
| `deposit.settled` | 008 | Settled at minute 10, on a student no-show, or on a late cancel by the student. Carries `reason`, `amount`, `currency`, `fee` (DR-022) |
| `deposit.released` | 008 | Released on a tutor no-show, neither present, not started, timely cancel, tutor cancel, early end or safety release. Carries `reason` (DR-022) |
| `receipt.ready` | 009 | Receipt finalised after session end |
| `reconciliation.issue` | 009 | A receipt line disagrees with node records |

Internal events, never delivered as webhooks (DR-044). Every `account.*` event, including `account.created`, `account.deletion_scheduled`, `account.deletion_cancelled`, `account.deleted`, `account.suspended` (004), `report.created` (014), `endpoint.test` (011 test sends only), `api_key.created`, `webhook_endpoint.created`, `developer.first_api_call` (011), `money.*` alert signals (006). Booking times are named `start_at` in every payload. Webhook event ids are the domain event ids (`evt_`).

### Client route map

| Area | Routes | Owner |
|---|---|---|
| Marketing | `/`, `/tutors`, `/students`, `/how-it-works`, `/pricing`, `/security`, `/technology`, `/about`, `/help`, `/help/[slug]`, `/stories`, `/stories/[slug]`, `/contact`, `/waitlist`, `/og/tutor/[slug]`, `/press` (later) | 003 |
| Waitlist confirm | `/waitlist/confirm` | 015 |
| Design system preview | `/design-system` (development and previews only) | 002 |
| Legal and trust | `/legal`, `/legal/terms`, `/legal/privacy`, `/legal/cookies`, `/legal/acceptable-use`, `/legal/deposits-and-refunds`, `/legal/safeguarding`, `/legal/testnet-demo`, `/legal/responsible-disclosure`, `/legal/api-terms`, `/legal/[slug]/versions`, `/legal/[slug]/v/[version]`, `/report`, `/.well-known/security.txt` | 014 |
| Unsubscribe | `/unsubscribe` (works signed out) | 010 with 014's consent service (DR-033) |
| Auth | `/signin`, `/signin/verify` | 004 |
| Account | `/account`, `/account/notifications`, `/account/privacy` | 004, 010, 014 |
| Tutor | `/tutor/setup`, `/tutor`, `/tutor/profile`, `/tutor/students`, `/tutor/earnings` | 005, 009 |
| Wallet | `/wallet`, `/wallet/add`, `/wallet/withdraw` | 006 |
| Rooms and sessions | `/r/[slug]` (room entry and waiting room), `/s/[ses_id]` (live session), `/s/[ses_id]/summary` (DR-020) | 007 |
| Bookings | `/b/[slug]`, `/bookings`, `/bookings/[bkg_id]` | 008 |
| Receipts | `/sessions`, `/receipts/[ses_id]`, `/receipts/shared/[token]` (later) | 009 |
| Developers | `/developers`, `/developers/docs/...`, `/developers/api`, `/developers/keys`, `/developers/webhooks`, `/developers/embed`, `/developers/changelog` | 011 |
| Embed | `/embed/[sln_id]` (frameable only by the key's allow list, DR-051) | 011 |
| Ops | `/ops`, `/ops/sessions`, `/ops/sessions/[ses_id]`, `/ops/nodes`, `/ops/reconciliation`, `/ops/users`, `/ops/users/[usr_id]`, `/ops/audit`, `/ops/reports` (014 service), `/ops/research` and `/ops/metrics/product` (015 services) | 012 |
| Demo | `/demo-status`, `/demo` | 013 |

### Vocabulary

Use [`docs/5. solution/00-glossary.md`](../docs/5.%20solution/00-glossary.md) everywhere. Users see tutor, student, room, session, minute, deposit, cap, balance, add money, withdraw, receipt, payment reference. Never channel, node, invoice, wallet, token or hash in user facing copy.

### Constants

The single list of constants, environment variables and secrets is [`constants.md`](constants.md) (DR-014). `server/src/config.ts` and `server/.env.example` mirror it. Specs reference constants by name, never by repeating a different number.

## Domains and hosting

| Host | Serves | Where it runs | How it is wired |
|---|---|---|---|
| `dakika.codewitheugene.top` | Marketing site, product app, developer portal, demo status, ops console (all of `client/`) | Vercel Pro | Vercel project with this custom domain. Cloudflare DNS record for the host pointed at Vercel as Vercel instructs (`vercel domains add`) |
| `api.dakika.codewitheugene.top` | App API, public API v1, WebSockets, health, ops API (all of `server/`) | The VPS | Cloudflare Tunnel (`cloudflared`) from the VPS straight to the API, routed with `cloudflared tunnel route dns`. No inbound ports open on the VPS |
| `stats.dakika.codewitheugene.top` | Self hosted Umami analytics | The VPS | Same Cloudflare Tunnel (DR-041) |
| `status.dakika.codewitheugene.top` | Public status page | Better Stack | CNAME as Better Stack instructs (later) |
| Inbound addresses `support@`, `privacy@`, `security@`, `safeguarding@`, `hello@` on `dakika.codewitheugene.top` | Contact mail | Cloudflare Email Routing to the team inbox | Set up before any page shows the addresses (DR-053) |
| `dakika.codewitheugene.top` (mail) | Sender for transactional email, `noreply@dakika.codewitheugene.top` | Resend | SPF, DKIM and DMARC TXT records added in Cloudflare for the sending domain |
| Vercel preview URLs | Pull request previews | Vercel | Automatic |

The parent zone `codewitheugene.top` is on Cloudflare with a wildcard record, and specific records for the hosts above take precedence over the wildcard. The Fiber hub dials out to the public testnet nodes, so no inbound peer port is required. Opening port 8228 is optional and only needed if other nodes should be able to dial the hub.

## Pinned technology stack

Every plan uses these choices and versions (verified 4 December 2026, see [`docs/_research/notes/H-tech-stack-2026-12.md`](../docs/_research/notes/H-tech-stack-2026-12.md)). A plan that needs something else records the exception in its complexity table.

| Area | Choice | Version |
|---|---|---|
| Package manager | pnpm (installed directly, Node 26 no longer bundles Corepack) | 12.26.0 |
| Runtime | Node.js Active LTS | 26.14.0 |
| Language | TypeScript (strict). Not 7.x, typescript-eslint supports below 6.1 only | 6.0.3 |
| Client framework | Next.js App Router, pinned exactly (fall back to 16.4.x if 16.5 breaks) | 16.5.0 |
| UI runtime | React | 19.3.1 |
| Styling | Tailwind CSS v4 with `@tailwindcss/postcss` | 4.3.5 |
| Components | shadcn/ui on `radix-ui`, native `dialog` and `popover` where enough | shadcn 4.24.0, radix-ui 1.8.1 |
| Icons | lucide-react | 1.87.0 |
| Validation | zod, shared shapes between client and server | 4.6.7 |
| Forms | Native forms plus zod, react-hook-form only for complex forms | 7.92.0 |
| Client data | Server components on public pages, TanStack Query in the app | 5.108.4 |
| Docs portal and blog | Fumadocs (core, ui, mdx) | 16.19.10, 16.19.10, 15.6.5 |
| API reference | fumadocs-openapi rendering the server's OpenAPI document | 12.6.10 |
| Charts | Recharts | 3.11.3 |
| i18n | next-intl (English first, Kiswahili and Bahasa Indonesia later) | 4.16.3 |
| Fonts | Bricolage Grotesque (headings, wordmark), Inter (interface, counter), JetBrains Mono (references, keys, code), self hosted with `next/font/local`, SIL Open Font License | |
| OG images | next/og | built in |
| Analytics | Umami, cookieless | 3.5.1 |
| Server framework | Fastify with @fastify/websocket | 5.12.8, 11.3.8 |
| Typed routes | fastify-type-provider-zod | 7.0.0 |
| Cookies | @fastify/cookie | current |
| Security headers | @fastify/helmet | 13.2.0 |
| CORS (App API only, `/v1` sends none) | @fastify/cors | 11.4.3 |
| OpenAPI | @fastify/swagger with the zod transform | 9.9.5 |
| Database | PostgreSQL (Docker volume at `/var/lib/postgresql`) | 18.7 |
| ORM and migrations | Drizzle ORM and drizzle-kit on `pg` | 0.45.4, 0.31.11, pg 8.23.1 |
| Jobs | pg-boss (no Redis) | 12.41.0 |
| Email | Resend with React Email templates | 6.41.0, 6.11.18 |
| Logging | pino through Fastify | 10.4.0 |
| Error tracking | Sentry for Node and Next | 11.23.0 |
| API keys | Random secret, SHA-256 hash stored, constant time compare | node:crypto |
| Rate limiting | @fastify/rate-limit | 11.3.0 |
| Webhooks | Standard Webhooks signing (`standardwebhooks`) | 1.4.1 |
| CKB transfers | @ckb-ccc/core | 1.24.0 |
| Fiber client | Our own typed JSON-RPC client in `server/src/fiber` (SDKs target older Fiber) | fnn 0.10.1 |
| Onboarding option | @ckb-keyway/react, only if spike D1 picks it | 0.2.16 |
| Unit and integration tests | Vitest | 5.1.2 |
| End to end tests | Playwright | 1.65.2 |
| Performance checks | Lighthouse CI | 0.16.1 |
| Ingress | Cloudflare Tunnel (`cloudflared`). Caddy is not used (DR-040) | |
| Containers | Docker Compose plugin | v5.8.1 |
| Uptime | Better Stack free tier | SaaS |
| Video | Screen Studio or OBS, Descript for captions | |
| Design | Figma | |

## Requirement numbering across specs

Requirements are numbered per feature (`FR-001` onward) and referenced across features as `NNN/FR-xxx`, for example `007/FR-012`. Success criteria use `NNN/SC-xxx`, user stories `NNN/US1`.

## Status

All 16 folders contain spec, checklist, plan, research, data model, contracts, quickstart and tasks (written 4 December 2026). Cross feature conflicts are resolved in [decisions.md](decisions.md) and the analyze pass is in [analysis-report.md](analysis-report.md).
