# Dakika client

Everything that runs in the browser lives here, including the marketing site, the tutor and student app, the live session view, bookings, receipts, the developer portal, the embeddable room, the demo status page and the operator console. It is one Next.js app deployed to Vercel Pro at **https://dakika.codewitheugene.top**.

> **Status.** Specified end to end, being built during the hackathon (4 to 18 December 2026). The specs in [`specs/`](../docs/specs/README.md) are the contract. This README is the map of the client.

## What the client is responsible for

| Does | Never does |
|---|---|
| Render every public, product, developer and operator screen | Hold keys, seeds or wallets |
| Sign in with an email code (the API sets the session cookie) | Call Fiber RPC or talk to any Fiber node |
| Show money in the user's display currency using the shared formatter | Store or compute money as floating point |
| Keep the session presence heartbeat over WebSocket | Decide whether a payment happens |
| Show every state (paid, retrying, paused, ended) in words and icons | Show crypto words to users (channel, node, invoice, wallet, token, hash) |
| Label every simulated capability with the testnet banner | Load analytics on `/ops` |

All money movement and every payment decision happens on the [server](../server/README.md). The client shows what the server reports.

## Tech stack (pinned, see `docs/specs/README.md`)

| Area | Choice | Version |
|---|---|---|
| Runtime and package manager | Node.js, pnpm | 26.14.0, 12.26.0 |
| Framework | Next.js App Router (pinned exactly) | 16.5.0 |
| UI runtime | React | 19.3.1 |
| Language | TypeScript strict | 6.0.3 |
| Styling | Tailwind CSS v4 with design tokens from spec 002 | 4.3.5 |
| Components | shadcn/ui on `radix-ui`, native `dialog` and `popover` where enough | 4.24.0, 1.8.1 |
| Icons | lucide-react | 1.87.0 |
| Validation | zod shapes shared with the server | 4.6.7 |
| Data | Server components on public pages, TanStack Query in the app | 5.108.4 |
| Docs, help centre and stories | Fumadocs, one `source.config.ts` shared by 003 and 011 | 16.19.10 |
| API reference | fumadocs-openapi from the server's OpenAPI document | 12.6.10 |
| Charts | Recharts | 3.11.3 |
| Strings and i18n | next-intl, strings in `messages/en.json` | 4.16.3 |
| Fonts | Bricolage Grotesque, Inter, JetBrains Mono, self hosted with `next/font/local` | |
| Analytics | Self hosted Umami at `stats.dakika.codewitheugene.top`, cookieless | 3.5.1 |
| Errors | Sentry for Next | 11.23.0 |
| Tests | Vitest, Playwright, Lighthouse CI | 5.1.2, 1.65.2, 0.16.1 |

## Route map

Owned routes per feature (from the master map in [`docs/specs/README.md`](../docs/specs/README.md)).

| Area | Routes | Spec |
|---|---|---|
| Marketing | `/`, `/tutors`, `/students`, `/how-it-works`, `/pricing`, `/security`, `/technology`, `/about`, `/help`, `/help/[slug]`, `/stories`, `/stories/[slug]`, `/contact`, `/waitlist`, `/og/tutor/[slug]` | [003](../docs/specs/003-marketing-website/spec.md) |
| Waitlist confirm | `/waitlist/confirm` | [015](../docs/specs/015-analytics-research-and-growth/spec.md) |
| Legal and trust | `/legal`, `/legal/terms`, `/legal/privacy`, `/legal/cookies`, `/legal/acceptable-use`, `/legal/deposits-and-refunds`, `/legal/safeguarding`, `/legal/testnet-demo`, `/legal/responsible-disclosure`, `/legal/api-terms`, `/report`, `/.well-known/security.txt` | [014](../docs/specs/014-trust-safety-and-legal/spec.md) |
| Unsubscribe | `/unsubscribe` (works signed out) | [010](../docs/specs/010-notifications/spec.md) |
| Sign in and account | `/signin`, `/signin/verify`, `/account`, `/account/notifications`, `/account/privacy` | [004](../docs/specs/004-identity-and-accounts/spec.md) |
| Tutor workspace | `/tutor/setup`, `/tutor`, `/tutor/profile`, `/tutor/students`, `/tutor/earnings` | [005](../docs/specs/005-tutor-workspace/spec.md), [009](../docs/specs/009-receipts-and-statements/spec.md) |
| Money | `/wallet`, `/wallet/add`, `/wallet/withdraw` | [006](../docs/specs/006-money-layer/spec.md) |
| Rooms and live sessions | `/r/[slug]` (room entry and waiting room), `/s/[ses_id]` (live session), `/s/[ses_id]/summary` | [007](../docs/specs/007-live-sessions/spec.md) |
| Bookings | `/b/[slug]`, `/bookings`, `/bookings/[bkg_id]` | [008](../docs/specs/008-bookings-and-deposits/spec.md) |
| Receipts | `/sessions`, `/receipts/[ses_id]` | [009](../docs/specs/009-receipts-and-statements/spec.md) |
| Developers | `/developers`, `/developers/docs/...`, `/developers/api`, `/developers/keys`, `/developers/webhooks`, `/developers/embed`, `/developers/changelog` | [011](../docs/specs/011-developer-platform/spec.md) |
| Embed | `/embed/[sln_id]` (frameable only by the key's allow list) | [011](../docs/specs/011-developer-platform/spec.md) |
| Demo | `/demo`, `/demo-status` | [013](../docs/specs/013-demo-mode-and-judge-experience/spec.md) |
| Operator console | `/ops` and its sub pages | [012](../docs/specs/012-operator-console/spec.md) |
| Design system preview | `/design-system` (development and previews only) | [002](../docs/specs/002-brand-identity-design-system/spec.md) |

## Planned structure

```
client/
├── app/
│   ├── (marketing)/            public pages, help centre, stories, legal
│   ├── (app)/                  signed in product (tutor, wallet, rooms, sessions, bookings, receipts, account)
│   ├── (developers)/           developer portal and dashboards
│   ├── (ops)/                  operator console, operator only
│   ├── embed/[sln_id]/         embeddable room
│   ├── demo/ and demo-status/  judge experience
│   └── layout.tsx              fonts, theme, providers (owned by 001 and 002)
├── components/                 design system components (spec 002) and feature components
├── content/                    MDX for help, stories, developer docs, legal pages, and demo/real-vs-mocked.ts
├── lib/
│   ├── api.ts                  typed client for the App API
│   ├── socket.ts               session WebSocket and heartbeat
│   ├── money.ts                display formatting through the shared formatter (spec 006)
│   └── analytics.ts            the single track() function (spec 015)
├── messages/en.json            every user facing string
├── public/                     fonts, logo files, icons
├── proxy.ts                    per request headers (CSP, frame rules for the embed)
├── source.config.ts            Fumadocs configuration shared by help, stories and developer docs
└── tests/
```

The exact file list for each feature is in that feature's `plan.md` and `tasks.md`.

## Rules for client code

1. **Vocabulary.** Use the glossary in [`docs/5. solution/00-glossary.md`](../docs/5.%20solution/00-glossary.md). The operator console and sections labelled "For engineers" are the only exceptions (DR-038).
2. **Money.** Amounts arrive as integer shannons in decimal strings. Format only through `lib/money.ts`, using the labelled demo exchange rate on testnet.
3. **Honesty.** Every mocked action shows "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value." The real versus mocked table comes from `content/demo/real-vs-mocked.ts` (DR-047).
4. **Presence.** Heartbeat every `PRESENCE_HEARTBEAT_SECONDS` while a session page is open. The server pauses after `PRESENCE_TIMEOUT_SECONDS` without one.
5. **Motion.** Nothing loops. The i dot pulses once per confirmed paid minute, and reduced motion swaps the pulse for a colour change (DR-056).
6. **Mobile first and accessible.** 360 px wide, 44 px touch targets, WCAG 2.2 AA, live counter announced politely at most once a minute.
7. **Platform first.** Check Modern Web Guidance before choosing a front end pattern, and prefer native elements.

## Environment variables

Defined in [`docs/specs/constants.md`](../docs/specs/constants.md). The client uses only `NEXT_PUBLIC_` values plus build time secrets for Sentry.

```bash
NEXT_PUBLIC_ENV=testnet
NEXT_PUBLIC_API_URL=https://api.dakika.codewitheugene.top
NEXT_PUBLIC_WS_URL=wss://api.dakika.codewitheugene.top
NEXT_PUBLIC_NETWORK_LABEL=Testnet demo
NEXT_PUBLIC_UMAMI_ORIGIN=https://stats.dakika.codewitheugene.top
NEXT_PUBLIC_UMAMI_WEBSITE_ID=
NEXT_PUBLIC_SENTRY_DSN=
NEXT_PUBLIC_SENTRY_ORIGIN=
NEXT_PUBLIC_CALL_ORIGIN=        # set after spike D4 picks the call provider
```

No secrets belong in `NEXT_PUBLIC_` variables.

## Getting started (once the code lands)

```bash
pnpm install          # from the repository root (pnpm workspace)
pnpm --dir client dev
```

The client expects the server running locally (see [`server/README.md`](../server/README.md)).

| Script | Does |
|---|---|
| `pnpm dev` | Local development server |
| `pnpm build` | Production build |
| `pnpm test` | Unit tests |
| `pnpm test:e2e` | Two browser flows with Playwright |
| `pnpm lint` | Lint, type check and the banned word check |

## Deploying

The Vercel project is linked to this folder with the custom domain `dakika.codewitheugene.top`. Pull requests get preview URLs, which are never indexed. See section 3a of [`docs/7. build-steps/01-environment-setup.md`](../docs/7.%20build-steps/01-environment-setup.md).

## Specs that drive the client

[001](../docs/specs/001-platform-foundations/spec.md) foundations, [002](../docs/specs/002-brand-identity-design-system/spec.md) brand and design system, [003](../docs/specs/003-marketing-website/spec.md) marketing, [004](../docs/specs/004-identity-and-accounts/spec.md) accounts, [005](../docs/specs/005-tutor-workspace/spec.md) tutor workspace, [006](../docs/specs/006-money-layer/spec.md) money, [007](../docs/specs/007-live-sessions/spec.md) live sessions, [008](../docs/specs/008-bookings-and-deposits/spec.md) bookings, [009](../docs/specs/009-receipts-and-statements/spec.md) receipts, [010](../docs/specs/010-notifications/spec.md) notifications, [011](../docs/specs/011-developer-platform/spec.md) developer platform, [012](../docs/specs/012-operator-console/spec.md) operator console, [013](../docs/specs/013-demo-mode-and-judge-experience/spec.md) demo mode, [014](../docs/specs/014-trust-safety-and-legal/spec.md) trust and legal, [015](../docs/specs/015-analytics-research-and-growth/spec.md) analytics and research, [016](../docs/specs/016-hackathon-submission-and-demo-video/spec.md) submission.
