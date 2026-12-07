# Contract: Security baseline

**Owner**: 014 (baseline and verification). Implementation hooks belong to 001 (Next config, Fastify bootstrap, CI), 004 (cookie), 007 (WebSocket), 011 (embed allow list).

Hosts, from Domains and hosting in `docs/specs/README.md`.

Placeholders below are the environment names from DR-016 and `docs/specs/constants.md`. Retired origin names are never used.

| Env name | Value |
|---|---|
| `APP_URL` | `https://dakika.codewitheugene.top` (Vercel Pro) |
| `APP_ORIGINS` | Allow list of web origins for CORS with credentials and Origin checks. `https://dakika.codewitheugene.top` in production, the local client origin in development, never a Vercel preview origin |
| `API_URL`, `NEXT_PUBLIC_API_URL` | `https://api.dakika.codewitheugene.top` (VPS through Cloudflare Tunnel) |
| `NEXT_PUBLIC_WS_URL` | `wss://api.dakika.codewitheugene.top` |
| `NEXT_PUBLIC_UMAMI_ORIGIN` | `https://stats.dakika.codewitheugene.top`, self hosted Umami through the tunnel (015, DR-041) |
| `NEXT_PUBLIC_SENTRY_ORIGIN` | Sentry ingest origin from the DSN |
| `CSP_REPORT_URI` | Sentry security report URL for the web project |
| `NEXT_PUBLIC_CALL_ORIGIN` | Embedded call provider origin from spike D4, empty if "use your own call" |

The parent zone `codewitheugene.top` is shared with unrelated hosts through a wildcard record. Treat every other `*.codewitheugene.top` host as untrusted even though browsers call it "same site".

## 1. Web app headers on every response (`client/next.config.ts`)

| Header | Value |
|---|---|
| `Strict-Transport-Security` | `max-age=300; includeSubDomains` at first deploy, then `max-age=31536000; includeSubDomains` (`HSTS_MAX_AGE_SECONDS`) before 13 December 2026. Never `preload` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Cross-Origin-Opener-Policy` | `same-origin-allow-popups` |
| `Cross-Origin-Resource-Policy` | `same-origin` on HTML documents, omitted on `/embed/[sln_id]` |
| `X-Frame-Options` | `DENY`, omitted on `/embed/[sln_id]` |
| `Permissions-Policy` | Default `camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=(), browsing-topics=()` |
| `Permissions-Policy` on `/r/*`, `/s/*`, `/embed/[sln_id]` | `camera=(self "NEXT_PUBLIC_CALL_ORIGIN"), microphone=(self "NEXT_PUBLIC_CALL_ORIGIN"), display-capture=(self "NEXT_PUBLIC_CALL_ORIGIN"), fullscreen=(self "NEXT_PUBLIC_CALL_ORIGIN"), geolocation=(), payment=(), usb=()` (drop the call origin when empty) |
| `Reporting-Endpoints` | `csp="CSP_REPORT_URI"` |

Sign out responses (004) clear the session cookie with a matching `Set-Cookie` and add only `Clear-Site-Data: "cache"`. A `"cookies"` or `"storage"` directive is not sent, because it would also remove the partitioned embed cookie (011) and the analytics opt out (015). The web app clears its own in memory state.

## 2. Content Security Policy tiers (research R9)

### Tier A, strict (set per request in `client/proxy.ts`)

Applies to `/r/*`, `/s/*`, `/b/*`, `/account/*`, `/tutor/*`, `/wallet/*`, `/bookings/*`, `/sessions/*`, `/receipts/*`, `/ops/*`, `/developers/keys`, `/developers/webhooks`, `/signin/*`, `/report`, `/unsubscribe` (010, DR-033), `/demo`.

```
Content-Security-Policy:
  default-src 'self';
  script-src 'nonce-{NONCE}' 'strict-dynamic' 'report-sample';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob:;
  font-src 'self';
  connect-src 'self' NEXT_PUBLIC_API_URL NEXT_PUBLIC_WS_URL NEXT_PUBLIC_UMAMI_ORIGIN NEXT_PUBLIC_SENTRY_ORIGIN;   (no Umami origin on /ops/*)
  frame-src NEXT_PUBLIC_CALL_ORIGIN;   (only on /r/* and /s/*, otherwise 'none')
  media-src 'self' blob:;
  worker-src 'self' blob:;
  object-src 'none';
  base-uri 'none';
  form-action 'self' NEXT_PUBLIC_API_URL;
  frame-ancestors 'none';
  upgrade-insecure-requests;
  report-to csp
Content-Security-Policy-Report-Only:
  require-trusted-types-for 'script'; report-to csp
```

`{NONCE}` is 16 random bytes, base64, fresh per request, passed to Next through the `x-nonce` request header so framework scripts and the Umami loader receive it. The Umami loader is never rendered on `/ops/*` and the Umami origin is left out of that route's policy (DR-041). Never stamp nonces by rewriting rendered HTML.

### Tier B, static public pages (`client/next.config.ts`)

Applies to all other routes (`/`, marketing pages, `/legal/*`, `/help/*`, `/developers` docs, `/demo-status`).

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'unsafe-inline' NEXT_PUBLIC_UMAMI_ORIGIN;
  style-src 'self' 'unsafe-inline';
  img-src 'self' data:;
  font-src 'self';
  connect-src 'self' NEXT_PUBLIC_API_URL NEXT_PUBLIC_UMAMI_ORIGIN NEXT_PUBLIC_SENTRY_ORIGIN;
  frame-src 'none';
  object-src 'none';
  base-uri 'none';
  form-action 'self' NEXT_PUBLIC_API_URL;
  frame-ancestors 'none';
  upgrade-insecure-requests;
  report-to csp
Content-Security-Policy-Report-Only:
  require-trusted-types-for 'script'; report-to csp
```

Tier B pages MUST NOT render user generated text. A page that starts doing so moves to Tier A in the same change.

### Tier C, embed (`/embed/[sln_id]`, owned by 011, DR-051)

Tier A, with `frame-ancestors {allowed origins}` where the list is the exact `https` origins on the allow list of the API key that created the session link (011), at most `EMBED_ORIGINS_MAX_PER_KEY`, no wildcards, and nothing else (no `'self'`, no room owner list). `http` is refused except `http://localhost:<port>` on keys in test mode, as 011's allow list rules accept. No `X-Frame-Options`. The only cookie read is the partitioned embed session cookie set by 004 for that session link (section 4). Payment parameters are never taken from the host page or `postMessage`. Outgoing `postMessage` uses an explicit target origin from the allow list. Incoming messages are ignored unless `event.origin` is on the list.

## 3. API headers on every response (`server/src/security/headers.ts`, `@fastify/helmet` 13.2.0)

| Header | Value |
|---|---|
| `Strict-Transport-Security` | Same as the web app |
| `Content-Security-Policy` | `default-src 'none'; frame-ancestors 'none'; base-uri 'none'` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `no-referrer` |
| `Cross-Origin-Resource-Policy` | `same-site` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `X-Frame-Options` | `DENY` |
| `Cache-Control` | `no-store` on every authenticated response and every `/app/*`, `/ops/*` response |
| `Vary` | `Origin, Sec-Fetch-Site, Sec-Fetch-Mode, Sec-Fetch-Dest` on `/app/*` and `/ops/*` |

`/.well-known/security.txt` on the API host is served `text/plain; charset=utf-8`.

## 4. Cookies (implemented by 004)

| Cookie | Attributes |
|---|---|
| `__Secure-dakika_session` | `Secure; HttpOnly; SameSite=Lax; Path=/; Domain=dakika.codewitheugene.top`, set by the API (`API_URL`) so the Vercel server components and the API both receive it (DR-006) |
| `__Host-dakika_embed` (004/FR-054, 011) | `Secure; HttpOnly; SameSite=None; Partitioned; Path=/`, set by the API only inside `/embed/[sln_id]`, bound to that session link and partitioned to the embedding site (011) |

Because the session cookie carries a `Domain`, the exact Origin check in section 5 is the control that stops other `*.codewitheugene.top` hosts from using it. No other cookies in the MVP. No authentication data in `localStorage` or `sessionStorage`. The public API never uses cookies.

## 5. Cross origin rules on the API (`server/src/security/origin.ts`)

| Surface | CORS | Origin check | Fetch Metadata |
|---|---|---|---|
| `/app/*` | `Access-Control-Allow-Origin` echoing an origin in `APP_ORIGINS` with credentials, no wildcard, preflight cached 600 seconds | State changing methods require `Origin` exactly equal to an origin in `APP_ORIGINS`, else 403 `origin_not_allowed`, before auth | Reject `Sec-Fetch-Site: cross-site` unless navigation `GET`. `same-site` passes only together with the Origin check |
| `/app/unsubscribe` (010, DR-033) | No credentials | Exempt, the signed link can only withdraw | Exempt |
| `/ops/*` | Same as `/app/*` | Same | Same |
| `/v1/*` (011) | None. No CORS headers on any response, so browsers cannot call it (DR-052) | Bearer key, no Origin check | Exempt |
| `/ws/sessions/*` (007) | Not applicable | Upgrade requires `Origin` exactly equal to an origin in `APP_ORIGINS`, or an origin on the embed allow list of the session link the embed session is bound to, else 403 before the handshake | Not applicable |
| `/health` | Public | None | Exempt |

Vercel preview origins are never allowed with credentials.

## 6. Client address and rate limits (`@fastify/rate-limit` 11.3.0)

Key. `CF-Connecting-IP` when present (all production traffic arrives through Cloudflare Tunnel), else the socket address. For signed in requests, limits key on the user id and the address separately.

| Name | Endpoint | Limit | On exceed |
|---|---|---|---|
| `report_submit` | `POST /app/reports` | `REPORT_RATE_LIMIT_PER_HOUR` per user or address, and 20 per day | 429, except urgent categories accepted with `burst = true` |
| `consent_change` | `PUT /app/consents/*` | `CONSENT_CHANGE_RATE_LIMIT_PER_HOUR` per user | 429 |
| `unsubscribe` | `GET` and `POST /app/unsubscribe` (010 applies it) | 60 per hour per address | 429 |
| `signup_agreement` | 004's account creation and developer access change | 10 per hour per address | 429 |
| Sign in codes | 004 | Owned by 004 | |
| Simulated top ups | 006 | Owned by 006 (threat T10) | |
| Public API | 011 | Owned by 011 | |

## 7. Logging redaction (pino `redact`, configured by 001)

Redact `req.headers.cookie`, `req.headers.authorization`, `res.headers["set-cookie"]`, `*.code`, `*.token`, `*.t`, `*.description`, `*.note`, `*.evidence_note`, `*.contact_email`, `*.email`, plus 001's existing list (keys, preimages). Query string `t` is removed from logged URLs.

## 8. `security.txt` (`client/public/.well-known/security.txt` and `server/src/security/security-txt.ts`)

```
Contact: mailto:security@dakika.codewitheugene.top
Expires: 2027-11-30T23:59:59Z
Policy: https://dakika.codewitheugene.top/legal/responsible-disclosure
Preferred-Languages: en, sw
Canonical: https://dakika.codewitheugene.top/.well-known/security.txt
```

The API copy uses `Canonical: https://api.dakika.codewitheugene.top/.well-known/security.txt`. CI fails when `Expires` is within `SECURITY_TXT_RENEW_DAYS`.

## 9. CI scanning (jobs added to 001's workflow)

| Job | Runs | Fails when |
|---|---|---|
| `audit-client` | `pnpm audit --prod --audit-level high` in `client/` | Any high or critical advisory in production dependencies |
| `audit-server` | Same in `server/` | Same |
| `secrets` | gitleaks container pinned by digest, full history on `main`, diff on pull requests, config `.gitleaks.toml` allowing only documented placeholders (`change-me`) | Any finding |
| `policy-registry` | `pnpm --filter server legal:check-registry` | Policy file changed without a new version, or registry and files disagree |
| `copy-guarantees` | `pnpm --filter client test legal-copy` | G2 or G3 sentences differ between the Deposits and Refunds Policy and `client/messages/en.json`, or the X1 sentence differs from `legal.testnetBanner` |
| `security-txt-expiry` | Part of `policy-registry` | `Expires` within `SECURITY_TXT_RENEW_DAYS` |

Dependabot (`.github/dependabot.yml`) enables security updates for `/client`, `/server` (pnpm) and GitHub Actions, weekly version updates grouped per folder. If the repository is public, enable GitHub secret scanning with push protection too.

## 10. Verification

`server/scripts/check-headers.ts {origin}` fetches a list of sample routes per tier and asserts every header and directive above, printing a pass or fail table. It runs in the smoke test (`pnpm smoke`) against the hosted stack and in the quickstart.
