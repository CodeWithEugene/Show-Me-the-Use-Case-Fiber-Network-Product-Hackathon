# H. Tech stack for Dakika, December 2026

Checked on 4 December 2026. Every npm version and date below comes from `npm view <pkg> version time --json` run that day. Node, Postgres, Caddy, Compose, Fiber and Umami come from their official release feeds (see Sources). Pin exact versions in `package.json` and lockfiles, since the build window (4 to 18 December) is shorter than most release cycles.

## Headline decisions

1. **Node 26 LTS everywhere.** Node 26 became Active LTS on 28 October 2026. Node 24 is now in maintenance.
2. **TypeScript 6.0.3, not 7.** TypeScript 7.0.2 (the Go native compiler) is `latest`, but `typescript-eslint` 8.74.0 still declares `typescript <6.1.0`. Use 7 only as an optional fast `tsgo` type check.
3. **Talk to fnn 0.10.1 over plain JSON-RPC in `src/fiber`.** None of the JS Fiber SDKs is a clean match for fnn 0.10.1 today (details in the Fiber section).
4. **Fumadocs for the docs portal.** Nextra's last release is 4.6.1 from 4 December 2025, a year old. Fumadocs shipped yesterday and has first party OpenAPI rendering.
5. **One Postgres, no Redis.** Drizzle for schema and migrations, pg-boss for jobs, both on Postgres 18.
6. **Beware two `latest` tags that are pre-releases.** `prisma@latest` is `8.0.0-rc.40` and `@ckb-ccc/fiber@latest` is a March canary.

## Client (`client/`)

| Area | Choice | Version (release date) | Why | Alternative | Gotchas |
|---|---|---|---|---|---|
| Framework | Next.js App Router | `next` 16.5.0 (2026-12-02) | Server components for marketing, docs and blog, client components for the live session | Vite plus TanStack Start | 16.5.0 is two days old. Pin exact and fall back to the last 16.4.x patch if a regression appears. Next 16 renamed `middleware.ts` to `proxy.ts` and uses Turbopack by default |
| UI runtime | React | `react` and `react-dom` 19.3.1 (2026-10-14) | Required by Next 16, Fumadocs needs `^19.2.0` | none sensible | Keep `react` and `react-dom` on the same exact version |
| Language | TypeScript strict | `typescript` 6.0.3 (2026-04-16) | Last line with the JS compiler API that lint and editor tooling expect | `typescript` 7.0.2 (2026-07-08) for `tsgo --noEmit` in CI only | Set `erasableSyntaxOnly` so the server can run on Node's built in type stripping |
| Styling | Tailwind CSS v4 | `tailwindcss` and `@tailwindcss/postcss` 4.3.5 (2026-11-06) | v4 is the stable line, CSS first config with `@theme` | Plain CSS modules | No `tailwind.config.js`. Tokens live in CSS. Old v3 plugin snippets do not apply |
| Components | shadcn/ui copied into `components/ui`, built on the unified `radix-ui` package | `shadcn` CLI 4.24.0 (2026-12-03), `radix-ui` 1.8.1 (2026-10-12) | Accessible focus handling, keyboard support and 44 px targets for little code. The code is owned in repo | Native `<dialog>` and `popover` attribute with no library | Use native `<dialog>` or `popover` for simple cases (cap dialog, tooltips) per modern-web-guidance. Do not mix two dialog systems on one screen |
| Icons | Lucide | `lucide-react` 1.87.0 (2026-12-03) | Tree shaken, matches shadcn | Heroicons | Import icons one by one. Pair every state icon with words (README rule 5) |
| Validation | Zod 4 | `zod` 4.6.7 (2026-10-12) | Shared schema language with the server | Valibot | Zod 4 changed error formatting (`z.treeifyError`). Old v3 examples break |
| Forms | Native `<form>` with Zod parse on submit | none extra | Forms are tiny (email, code, rate, cap) | `react-hook-form` 7.92.0 (2026-11-11) with `@hookform/resolvers` 7.0.10 for the tutor setup form if it grows | Use `required`, `inputmode="numeric"` and `autocomplete="one-time-code"` on the code field |
| Data fetching | TanStack Query for signed in app screens, server components for public pages | `@tanstack/react-query` 5.108.4 (2026-11-23) | The API is a separate Fastify origin. Query gives caching, retries and lets WebSocket ticks write into the cache | Server components plus `fetch` only | Send cookies with `credentials: "include"` and set CORS on the server. Money arrives as strings, convert to `bigint` only in `lib/money.ts` |
| Docs portal and blog | Fumadocs | `fumadocs-core` and `fumadocs-ui` 16.19.10 (2026-12-03), `fumadocs-mdx` 15.6.5 (2026-12-02) | Built for App Router, search included, MDX blog and docs in the same app | Nextra 4.6.1 (2025-12-04, stale) | Fumadocs UI ships its own Tailwind v4 preset. Import it once in the global CSS |
| OpenAPI reference | `fumadocs-openapi` generating MDX pages from the server's `openapi.json` | `fumadocs-openapi` 12.6.10 (2026-12-03) | Reference pages live inside the same docs nav and search | Scalar `@scalar/nextjs-api-reference` 0.12.27 (2026-12-03) as one route, or Redoc 3.3.0 (2026-12-02) | Its peer `@scalar/api-client-react` adds the "try it" playground. Point it at testnet only |
| Charts | Recharts | `recharts` 3.11.3 (2026-11-29) | Enough for earnings and operator charts, works with React 19 | Hand written SVG for one or two sparklines | Client component only. Give each chart a text summary or table for screen readers |
| i18n | next-intl | `next-intl` 4.16.3 (2026-12-03) | App Router native, ICU plurals for minutes, Swahili and Bahasa Indonesia (F32) | Plain typed dictionaries in `lib/copy.ts` | Wire it through `proxy.ts` in Next 16. Decide early whether locales sit in the URL. Keep `lib/copy.ts` as the English source |
| Unit tests | Vitest | `vitest` 5.1.2 (2026-11-25) | Same runner as the server | Node's built in `node:test` | Needs Node 22.12, 24 or 26 |
| Browser tests | Playwright | `@playwright/test` 1.65.2 (2026-12-01) | Two browser contexts in one test for student and tutor | Cypress | Run `pnpm exec playwright install --with-deps chromium` in CI |
| Performance budget | Lighthouse CI | `@lhci/cli` 0.16.1 (2026-11-11) | Checks Core Web Vitals and accessibility per PR | PageSpeed Insights by hand | Run against the production build, not `next dev` |
| Analytics | Umami, cookieless | Umami v3.5.1 (2026-12-02), Cloud Hobby or self hosted on the same Postgres | No cookies, so no consent banner. Kenya's Data Protection Act 2019 still needs a short privacy notice | Plausible (cloud EU, or CE v3.2.2) or PostHog EU | PostHog sets cookies unless run with memory persistence, which would bring back the banner. Do not send emails or slugs in event names |
| OG images | `next/og` `ImageResponse` | built into Next 16.5.0 | No extra dependency | `@vercel/og` 1.0.3 (only outside Next) | Bundle the font file you render with. Edge size limit applies |
| Fonts | Self hosted through `next/font/local` or the `geist` package | `geist` 1.9.2 (2026-11-06), or `@fontsource-variable/inter` 5.3.0 | Served from your own origin, no third party request | `next/font/google` (also self hosts but downloads at build) | Use tabular numerals (`font-variant-numeric: tabular-nums`) on the counter so digits do not jitter |

## Server (`server/`)

| Area | Choice | Version (release date) | Why | Alternative | Gotchas |
|---|---|---|---|---|---|
| Runtime | Node.js LTS "Lithium" | 26.14.0 (2026-11-30), Active LTS since 2026-10-28, end of life 2029-04-30 | Longest support window, native TypeScript type stripping | Node 24.23.0 (maintenance) | Corepack is no longer bundled with Node 25 and later. Install pnpm directly. Use `node:26-bookworm-slim` images |
| HTTP | Fastify | `fastify` 5.12.8 (2026-11-02) | Fast, schema first, plugin model fits gateway isolation | Hono | Set `trustProxy` behind Caddy so rate limits see real IPs |
| WebSocket | `@fastify/websocket` | 11.3.8 (2026-12-01) | Shares Fastify auth hooks and lifecycle | `ws` directly | Register the plugin before routes. Authenticate the cookie in `preValidation` on the upgrade request. Handler gets `(socket, request)` |
| Validation and types | Zod with `fastify-type-provider-zod` | `fastify-type-provider-zod` 7.0.0 (2026-06-24), `zod` 4.6.7 | Route schemas give runtime checks, types and OpenAPI from one source | TypeBox with `@fastify/type-provider-typebox` | Peers are `zod >=4.1.5`, `fastify ^5.5.0`, `@fastify/swagger >=9.5.1`. Call `setValidatorCompiler` and `setSerializerCompiler` |
| OpenAPI generation | `@fastify/swagger` with the provider's `jsonSchemaTransform`, written to `openapi.json` at build | `@fastify/swagger` 9.9.5 (2026-11-16) | Spec comes from live routes, so it cannot drift | `@asteasolutions/zod-to-openapi` 9.1.0 (2026-07-19) | Skip `@fastify/swagger-ui`, the docs portal renders the spec. Commit the generated file so the client build does not need the server |
| ORM and migrations | Drizzle ORM and drizzle-kit | `drizzle-orm` 0.45.4 (2026-10-08), `drizzle-kit` 0.31.11 (2026-09-21) | SQL shaped, no engine binary, plain SQL migration files | Prisma 7.10.1 (2026-10-15) | Ignore the `1.0.0-rc.6` tag. Declare money columns as `numeric(39,0)` or `bigint` with `{ mode: "bigint" }`. If you pick Prisma, pin 7.10.1 because `prisma@latest` is an 8.0 RC |
| Driver | node-postgres | `pg` 8.23.1 (2026-09-30) | One driver shared by Drizzle and pg-boss | `postgres` (postgres.js) 4.2.0 | Return `int8` and `numeric` as strings, never JS numbers |
| Database | PostgreSQL 18 | 18.7 (2026-11-12) | Mature major. 19.0 only shipped on 2026-11-19 | PostgreSQL 19.0 | The postgres 18 Docker image moved data to `/var/lib/postgresql/18/docker`. Mount `/var/lib/postgresql`, not `/var/lib/postgresql/data` |
| Jobs | pg-boss | 12.41.0 (2026-12-04) | Queues, cron and retries on the existing Postgres, no Redis | BullMQ 6.7.12 with Redis or Valkey | Needs Node 22.12 or later. Cron is minute granular. Do not drive per session ticks with it. Ticks run in process with the `(session_id, seq)` unique key. Use pg-boss for no-show resolution, reconciliation, nightly refill and email |
| Email | Resend | `resend` 6.41.0 (2026-11-27) | Simple API, React Email native, free tier covers a demo | Postmark 5.1.1 (2026-11-10), stronger transactional deliverability | Verify the sending domain (SPF, DKIM, DMARC) on day one, DNS can take hours. Free tier has a daily cap |
| Email templates | React Email | `react-email` 6.11.18 (2026-12-01), `@react-email/components` 1.0.12, `@react-email/render` 2.3.1 | Same JSX as the client, preview server | Plain text sign in codes only | `@react-email/components` was last published in April. Check whether `react-email` 6 re-exports the components and drop the extra package if so |
| Logging | pino through Fastify's logger | `pino` 10.4.0 (2026-10-02), `pino-pretty` 13.2.0 for dev | Built into Fastify, JSON lines | Console only | Configure `redact` for keys, preimages, codes, cookies and `authorization` headers (rule 7) |
| Error tracking | Sentry | `@sentry/node` 11.23.0 and `@sentry/nextjs` 11.23.0 (2026-12-02) | Same version on both sides, free Developer plan | GlitchTip (Sentry compatible, self hosted) | Load `instrument.mjs` with `node --import` before the app for ESM. Scrub in `beforeSend`. Turn off session replay or mask all text |
| API key hashing | 32 random bytes, a short visible prefix for lookup, SHA-256 hash stored, `timingSafeEqual` compare | `node:crypto` | High entropy keys do not need a slow hash | `@node-rs/argon2` 2.2.2 for low entropy secrets | Store email sign in codes as an HMAC with `SESSION_SECRET`, with an attempt limit and a short expiry |
| Rate limiting | `@fastify/rate-limit` | 11.3.0 (2026-11-20) | In memory store is enough on one VPS | Caddy `rate_limit` plugin | Tight limits on `/auth/start` and `/auth/verify` per IP and per email |
| Webhook signing | Standard Webhooks spec | `standardwebhooks` 1.4.1 (2026-12-02) | `webhook-id`, `webhook-timestamp`, `webhook-signature` headers with HMAC SHA-256, a spec developers already know | `svix` 2.11.2 for managed delivery and retries | Reject timestamps older than 5 minutes. Store the `webhook-id` to stay idempotent. Rotate secrets with a `whsec_` prefix |
| CKB treasury | CCC core | `@ckb-ccc/core` 1.24.0 (2026-11-20) | Official CKB JS SDK, testnet client and private key signer | Lumos (legacy) | Amounts are `bigint` shannons. Keep a fee buffer and wait for commit before marking a top up done |
| Fiber client | Own thin JSON-RPC client in `src/fiber` with `fetch` and Zod response schemas | none extra | fnn 0.10.1 (2026-11-13) is the pinned target and the gateway only needs a few methods | `@fiber-pay/sdk` 0.3.3 (2026-10-27) as a reference | See the Fiber section |
| Fiber in browser and email wallets | CKB KeyWay, only if spike D1 chooses it | `@ckb-keyway/react` 0.2.16 (2026-12-02) | Email authenticated wallets with a fnn 0.10.1 runtime | Docker nodes per user (current plan) | It bundles `@ckb-ccc/core` 1.16.1 and `@fiber-pay/sdk` 0.2.8, so you get two CCC copies. 0.x API, expect breaking changes |
| Reverse proxy and HTTPS | Caddy | 2.11.9 (2026-11-05), image `caddy:2.11` | Automatic HTTPS, proxies WebSockets with no extra config | nginx with certbot | Open only 80, 443 and the hub's 8228. Never proxy 8227 |
| Orchestration | Docker Compose plugin | v5.8.1 (2026-11-27) | One file for api, postgres, hub, caddy | Plain `docker run` scripts | Use `docker compose`, drop the obsolete `version:` key, add healthchecks and `restart: unless-stopped` |
| Uptime | Better Stack free tier | SaaS | 10 monitors and heartbeats, 3 minute checks, a status page. Heartbeats suit pg-boss jobs | UptimeRobot free, 50 monitors at 5 minutes | Both free tiers are scoped to personal or non commercial use. Fine for a hackathon, recheck before launch |
| Package manager | pnpm | 12.26.0 (2026-12-02) | Fast, strict, workspace support for `client` and `server` | npm 11 | Pin with the `packageManager` field. Dependency build scripts are blocked by default, so allow list `esbuild`, `sharp` and any native modules |

## Fiber client options in detail

| Option | Latest | Status against fnn 0.10.1 | Verdict |
|---|---|---|---|
| Direct JSON-RPC to fnn | fnn v0.10.1, 2026-11-13. v0.11.0-rc2 exists, do not use (README rule 3) | Exact match. 0.10 introduced V2 P2P messaging, new channels cannot open between 0.10 and older nodes | **Use.** About 10 methods (`node_info`, `new_invoice`, `send_payment`, `get_payment`, `get_invoice`, `list_channels`, `settle_invoice`, `cancel_invoice`). Hex conversion stays in `src/fiber` |
| `@ckb-ccc/fiber` | `latest` 0.0.0-canary-20260330023358, `canary` 0.0.0-canary-20260505020844 | Canary only, published before fnn 0.10 | Avoid |
| `@fiber-pay/sdk` | 0.3.3 (2026-10-27) | Peer deps are `@nervosnetwork/fiber-js ~0.9.1` and `express`, so it targets the 0.9 line | Read for method shapes, do not depend on it |
| `@ckb-keyway/react` | 0.2.16 (2026-12-02) | Ships `@nervosnetwork/fiber-js` 0.10.1 as its runtime | Only for the KeyWay branch of spike D1 |

## Demo video and brand tooling

| Job | Pragmatic choice | Alternative | Note |
|---|---|---|---|
| Screen recording | Screen Studio (macOS, automatic zoom on clicks) | OBS Studio (free, all platforms) | Record at 1920 by 1080, two browser windows side by side for student and tutor |
| Editing and captions | Descript (transcript editing, auto captions, SRT export) | CapCut auto captions | Burn captions in and also upload the SRT. Check Swahili terms by hand |
| Voice over | Record in Descript with a USB mic | QuickTime plus Descript cleanup | Keep it under the submission time limit |
| Logo and brand | Figma (free Starter plan), export SVG | Penpot (open source) | Export a monochrome SVG for the favicon and the `next/og` card |
| Favicons | RealFaviconGenerator from the SVG | Hand made `icon.svg` in `app/` | Next picks up `app/icon.svg` and `app/apple-icon.png` automatically |

## Versions to pin today

```text
node 26.14.0, pnpm 12.26.0, typescript 6.0.3
next 16.5.0, react 19.3.1, react-dom 19.3.1, tailwindcss 4.3.5, @tailwindcss/postcss 4.3.5
shadcn 4.24.0, radix-ui 1.8.1, lucide-react 1.87.0, zod 4.6.7, @tanstack/react-query 5.108.4
fumadocs-core 16.19.10, fumadocs-ui 16.19.10, fumadocs-mdx 15.6.5, fumadocs-openapi 12.6.10
recharts 3.11.3, next-intl 4.16.3, geist 1.9.2
vitest 5.1.2, @playwright/test 1.65.2, @lhci/cli 0.16.1
fastify 5.12.8, @fastify/websocket 11.3.8, fastify-type-provider-zod 7.0.0, @fastify/swagger 9.9.5
@fastify/rate-limit 11.3.0, @fastify/cors 11.4.3, @fastify/helmet 13.2.0
drizzle-orm 0.45.4, drizzle-kit 0.31.11, pg 8.23.1, pg-boss 12.41.0
resend 6.41.0, react-email 6.11.18, @react-email/components 1.0.12, pino 10.4.0
@sentry/node 11.23.0, @sentry/nextjs 11.23.0, standardwebhooks 1.4.1, @ckb-ccc/core 1.24.0
postgres:18.7, caddy:2.11.9, nervos/fiber:v0.10.1, docker compose v5.8.1
```

## Sources

* npm registry, `npm view <pkg> version time dist-tags peerDependencies engines --json`, run 2026-12-04
* [Node.js release index](https://nodejs.org/dist/index.json) and [Node.js release schedule](https://github.com/nodejs/Release/blob/main/schedule.json)
* [PostgreSQL versions](https://www.postgresql.org/versions.json)
* [Caddy releases](https://github.com/caddyserver/caddy/releases)
* [Docker Compose releases](https://github.com/docker/compose/releases)
* [Fiber releases](https://github.com/nervosnetwork/fiber/releases), including the v0.10.1 notes on V2 P2P messaging
* [CCC releases](https://github.com/ckb-devrel/ccc/releases)
* [Umami releases](https://github.com/umami-software/umami/releases) and [Plausible releases](https://github.com/plausible/analytics/releases)
* [Standard Webhooks spec](https://www.standardwebhooks.com/)
* [Better Stack vs UptimeRobot](https://betterstack.com/community/comparisons/better-stack-vs-uptimerobot/) and [UptimeRobot free plan limits in 2026](https://dev.to/r0tten0x/uptimerobot-free-plan-in-2026-the-limits-thatll-actually-bite-you-445g)
