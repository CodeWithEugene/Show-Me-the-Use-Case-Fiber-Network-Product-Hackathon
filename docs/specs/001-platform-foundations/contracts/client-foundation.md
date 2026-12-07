# Contract: Client foundation

The web app is served from `https://dakika.codewitheugene.top` on Vercel. This contract fixes the shells and shared modules every client feature uses. Page content belongs to the owning features.

## Route groups

Route groups do not change URLs. Every URL in the master map's client route map stays as written.

| Group | Folder | Routes placed in it | Layout responsibilities | Indexing |
|---|---|---|---|---|
| marketing | `client/app/(marketing)/` | `/`, `/tutors`, `/students`, `/how-it-works`, `/pricing`, `/security`, `/technology`, `/about`, `/help`, `/help/[slug]`, `/stories`, `/stories/[slug]`, `/contact`, `/waitlist`, `/waitlist/confirm`, `/press` (Later), `/legal/*`, `/report`, `/unsubscribe`, `/demo-status`, `/demo`, `/design-system` (development and previews only, `noindex`) | Public header and footer. The footer links to `/demo-status` on every page (F21). Server components by default | Indexable unless the page opts out |
| app | `client/app/(app)/` | `/signin`, `/signin/verify`, `/account/*`, `/tutor/*`, `/wallet/*`, `/r/[slug]`, `/s/[ses_id]`, `/s/[ses_id]/summary`, `/b/[slug]`, `/bookings/*`, `/sessions`, `/receipts/[ses_id]`, `/receipts/shared/[token]` (Later) | Signed in shell, TanStack Query provider, testnet banner slot, footer link to `/demo-status` | `noindex` except `/r/[slug]` and `/b/[slug]` (decided by 005 and 007) |
| developers | `client/app/(developers)/` | `/developers/*` | Developer portal shell (Fumadocs layout from 011) | Indexable docs, `noindex` for keys and webhooks pages |
| ops | `client/app/(ops)/` | `/ops/*` | Operator shell, `robots: noindex, nofollow`, no analytics | Never indexed |

Routes outside the four groups, each with only the root layout.

| Route | Owner | Why outside a group |
|---|---|---|
| `/embed/[sln_id]` | 011 | Frameable only by the key's allow list and exempt from the site wide `frame-ancestors 'none'` (DR-051), so it must not inherit any shell |
| `/og/tutor/[slug]` | 003 | Route handler that returns an image |
| `/.well-known/security.txt` | 014 | Static text file |

The root layout `client/app/layout.tsx` renders `<html lang={locale}>`, loads the self hosted fonts from the pinned stack with `next/font/local` (Bricolage Grotesque for headings and the wordmark, Inter for interface text and the counter, JetBrains Mono for references, keys and code, font files supplied by 002), provides `NextIntlClientProvider`, and contains no page chrome.

The testnet banner slot in the marketing and app layouts renders the catalogue key owned by 002, whose English text is exactly the DR-037 sentence "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value."

## Shared states

| File | Contract |
|---|---|
| `client/app/not-found.tsx` | One `h1` from `errors.route_not_found`, a link home, works at 360 px |
| `client/app/error.tsx` | Client component. Message from `errors.internal_error`, a "Try again" button calling `reset()`, the request id when known in small print with a copy button (Modern Web Guidance `copy-button`) |
| `client/app/global-error.tsx` | Same text, own `<html>` and `<body>`, reports to Sentry |
| Loading states | Visible text in a `role="status"` element, not a spinner alone |

## API client (`client/lib/api.ts`)

```ts
export async function api<T>(path: `/app/${string}` | `/ops/${string}`, init?: {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown              // serialised as JSON
  schema: z.ZodType<T>        // response validated with the shared schema
  signal?: AbortSignal
}): Promise<T>
// Base URL from NEXT_PUBLIC_API_URL, credentials 'include', Accept and Content-Type JSON.
// Non 2xx throws ApiError (see error-envelope.md). Network failure throws ApiError with
// code 'network_unavailable' and a catalogue message ("You appear to be offline").
```

TanStack Query defaults. `retry` only for `network_unavailable` and `fiber_unavailable` (up to 2 times), never for 4xx. `refetchOnWindowFocus` on. Money fields stay strings until `client/lib/money.ts`.

## Internationalisation

* Configuration in `client/i18n/request.ts` returns `{ locale: 'en', messages, timeZone: undefined }`. The viewer's time zone is used at render time on the client.
* Catalogue `client/messages/en.json`, namespaces `common`, `errors`, `marketing`, `legal`, `auth`, `account`, `tutor`, `wallet`, `session`, `booking`, `receipts`, `notifications`, `developers`, `ops`, `demo`. Each owning feature edits only its namespace.
* Server components use `getTranslations(namespace)`, client components `useTranslations(namespace)`.
* Plurals use ICU, for example `"minutesPaid": "{count, plural, one {# minute paid} other {# minutes paid}}"`.
* `client/scripts/check-copy.ts` fails on the banned words (case insensitive, whole word) `channel`, `node`, `invoice`, `wallet`, `token`, `hash`, `CKB`, `tick`, `inflight`, `HTLC`, `TLC`, `faucet`, `devnet`, `escrow`, except keys under `receipts.smallPrint.*`, keys in the `ops` namespace, keys under a `forEngineers` segment (for example `demo.status.forEngineers.*` and `developers.forEngineers.*`, DR-038), and any key listed with a reason in `client/messages/allowlist.json`. There is no `client/lib/copy.ts` (DR-055).
* A future locale adds `client/messages/<locale>.json` and an entry in `client/i18n/locales.ts`. Missing keys fall back to English through next-intl's `getMessageFallback`.

## Client modules

| Module | Exports | Owner of content |
|---|---|---|
| `client/lib/env.ts` | `env` with the `NEXT_PUBLIC_` settings, parsed with zod at import | 001 |
| `client/lib/api.ts` | `api`, `ApiError` | 001 |
| `client/lib/errors.ts` | `errorMessage` | 001 (codes from owners) |
| `client/lib/money.ts` | Thin wrapper over the shared display formatter, re-exports `parseShannons` from shared | 006 owns the formatter (DR-010), 001 owns the file's place and export path |
| `client/lib/time.ts` | `formatInstant`, `formatRelative`, `viewerTimeZone` | 001 |

## Performance budget (Lighthouse CI, `client/lighthouserc.json`)

* URLs `/`, `/how-it-works`, `/pricing`, `/demo-status`, against `next start` of the production build.
* Preset mobile with simulated throttling, 3 runs, median.
* Assertions `categories:performance >= 0.9`, `categories:accessibility >= 1`, `largest-contentful-paint <= 2500`, `cumulative-layout-shift <= 0.1`.
* Pages that do not exist yet are skipped until their feature lands (the list is edited by 003 and 013).
