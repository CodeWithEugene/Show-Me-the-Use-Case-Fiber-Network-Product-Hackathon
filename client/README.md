# Dakika client

The web app tutors and students use. Everything that runs in the browser lives here, including screens, the live session view, the earnings counter, receipts, the booking flow and the operator page.

> **Status.** Being built during the hackathon (4 to 18 December 2026). This README describes the planned client so the build matches the docs.

## What the client is responsible for

| Does | Never does |
|---|---|
| Sign in with an email code | Hold keys, seeds or wallets |
| Tutor setup, room and booking links, share to WhatsApp | Call Fiber RPC or talk to any Fiber node |
| Add money (mocked on testnet), balances in USD and KES | Decide whether a payment happens |
| Waiting room, spending cap, live session with counters and receipt ticker | Store money amounts as floating point numbers |
| Presence heartbeat over WebSocket | Show crypto words to users |
| Session summary, receipts, history, mock M-Pesa withdrawal | |
| The "What is real in this demo" page and every testnet banner | |
| The protected operator page (read only views from the server) | |

All money movement and every decision about paying happens on the [server](../server/README.md). The client shows what the server reports.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) with TypeScript in strict mode |
| Styling | Tailwind CSS |
| Live updates | WebSocket to the server (`/ws/sessions/{id}`) |
| Video call | Embedded call (Jitsi or Daily) or "use your own call" mode, decided by spike D4 |
| Tests | Vitest for logic, Playwright for the two browser session flow |
| Hosting | Vercel or Fly.io |

No cross origin isolation headers are needed, because the MVP runs no Fiber node in the browser.

## Planned structure

```
client/
├── app/
│   ├── page.tsx                  home (S1)
│   ├── signin/                   email code sign in (S2)
│   ├── tutor/                    tutor setup and home (S3, S4)
│   ├── r/[slug]/                 room page, waiting room and live session (S5, S8, S9, S10)
│   ├── b/[slug]/                 booking page with deposit (S5, S7)
│   ├── wallet/                   add money and withdraw, testnet mocks (S6, S14)
│   ├── sessions/                 history, summary and receipts (S11, S12, S13)
│   ├── demo-status/              what is real in this demo, judge guide (S15)
│   └── ops/                      operator page (S16)
├── components/                   counter, receipt ticker, banners, cards, cap dialog
├── lib/
│   ├── api.ts                    typed client for the server REST API
│   ├── socket.ts                 session WebSocket and heartbeat
│   ├── money.ts                  the only place shannons become USD or KES for display
│   └── copy.ts                   every user facing string, matching the copy doc
├── public/
├── tests/
└── package.json
```

Screen ids (S1 to S16) come from [docs/6. features/03-screens-and-copy.md](../docs/6.%20features/03-screens-and-copy.md).

## Rules for client code

1. **Words.** Use the glossary in [docs/5. solution/00-glossary.md](../docs/5.%20solution/00-glossary.md). Users see minutes, money, balances, deposits and receipts. Never channel, node, invoice, wallet, token or CKB (except small print on receipts).
2. **Money.** Amounts arrive from the server as integer shannons in strings. Convert to `bigint` and format only in `lib/money.ts`, using the labelled demo exchange rate on testnet.
3. **Honesty.** Every mocked action shows the "Testnet demo. No real money moves" banner. The footer links to the demo status page on every screen.
4. **Presence.** Send a heartbeat every 5 seconds while a session page is open. The server pauses the session after 15 seconds without one.
5. **States.** Paid, retrying, paused and ended are always shown in words and icons, never colour alone.
6. **Mobile first.** Every screen works at 360 px wide with touch targets of at least 44 px.
7. **Accessibility.** WCAG 2.2 AA. Counter updates are announced politely to screen readers at most once a minute.

## Environment variables

```bash
NEXT_PUBLIC_API_URL=https://api.dakika.example
NEXT_PUBLIC_WS_URL=wss://api.dakika.example
NEXT_PUBLIC_NETWORK_LABEL=Testnet demo
```

Only `NEXT_PUBLIC_` values reach the browser. No secrets belong in the client.

## Getting started (once the code lands)

```bash
cd client
pnpm install
pnpm dev
```

The client expects the server running locally (see [server/README.md](../server/README.md)) at the URL in `NEXT_PUBLIC_API_URL`.

| Script | Does |
|---|---|
| `pnpm dev` | Local development server |
| `pnpm build` | Production build |
| `pnpm test` | Unit tests |
| `pnpm test:e2e` | Two browser session test with Playwright |
| `pnpm lint` | Lint and type check |

## Features owned by the client

Feature ids from [docs/6. features/01-feature-list-and-priorities.md](../docs/6.%20features/01-feature-list-and-priorities.md).

| Must | Should and Could |
|---|---|
| F01 sign in screens, F02 tutor setup, F04 links and sharing, F06 add money screen, F07 balance display, F09 live counter and receipt ticker, F10 pause banners and heartbeat, F11 cap dialog, F12 summary, F13 receipts, F14 booking page, F17 withdraw screen, F20 mobile layout, F21 banners and demo status page | F22 embedded call, F23 history, F24 receipt downloads, F26 onboarding tips, F27 judge guide, F30 earnings dashboard, F32 Swahili and Bahasa Indonesia strings |

## Related docs

* Journeys, [docs/5. solution/02-user-journeys.md](../docs/5.%20solution/02-user-journeys.md)
* Acceptance criteria, [docs/6. features/02-must-feature-specs.md](../docs/6.%20features/02-must-feature-specs.md)
* Screens and copy, [docs/6. features/03-screens-and-copy.md](../docs/6.%20features/03-screens-and-copy.md)
* Quality targets, [docs/6. features/04-non-functional-requirements.md](../docs/6.%20features/04-non-functional-requirements.md)
