# Contract: Embeddable room

The room for one session link, shown inside a developer's page.

## Iframe

```html
<iframe
  src="https://dakika.codewitheugene.top/embed/sln_6Hq2Pr8Ys1Kd4Mv7Tz0Wb3?embed_origin=https%3A%2F%2Fschool.example.com&theme=auto"
  title="Live lesson with your tutor"
  allow="camera; microphone; fullscreen; clipboard-write"
  style="width:100%;min-height:560px;border:0"
></iframe>
```

`allow` delegates camera, microphone and fullscreen for 007's embedded call (spike D4). Without them the room uses "use your own call" mode. `clipboard-write` lets the student copy a payment reference from the receipt.

## URL

`https://dakika.codewitheugene.top/embed/{sln_id}`

| Parameter | Required | Values | Effect |
|---|---|---|---|
| `embed_origin` | Yes | Exact origin of the host page, URL encoded, for example `https://school.example.com` | Must equal one origin in the creating key's allowlist. Used as the `postMessage` target |
| `theme` | No | `light`, `dark`, `auto` (default from EmbedConfig, else `auto`) | Sets `color-scheme` on the embed root |
| `accent` | Later | 6 digit hex without `#` | Ignored with a console note when contrast would fall below WCAG AA |

No other parameter is accepted. Rate, payee, amounts, cap and student identity can never come from the URL or the host page.

## Frame policy (set by `client/proxy.ts` for `/embed/*`)

1. Fetch `GET https://api.dakika.codewitheugene.top/app/embed/{sln_id}/policy` (see `app-api.md`), no caching.
2. If the link is unknown, cancelled, or its key's allowlist is empty, respond with `Content-Security-Policy: frame-ancestors 'none'` and a page that says the link cannot be shown here.
3. Otherwise respond with `Content-Security-Policy: frame-ancestors <allowlisted origins separated by spaces>` plus the rest of 014's policy, and do not send `X-Frame-Options`.
4. If `embed_origin` is missing or not in the allowlist, render the developer error state ("This page is not allowed to show this lesson. Add its origin on /developers/embed.") without session data.

All other app routes keep `frame-ancestors 'none'` and `X-Frame-Options: DENY` (014).

Example header for a key with two origins.

```http
Content-Security-Policy: frame-ancestors https://school.example.com https://www.school.example.com; script-src 'nonce-…' 'strict-dynamic'; object-src 'none'; base-uri 'none'
```

## Allowlist rules

Up to `EMBED_ORIGINS_MAX_PER_KEY` per key. Each value is a serialised origin, scheme `https`, lowercase host, explicit port only when not 443, no path, query, fragment or wildcard. `http://localhost:<port>` is accepted for local development in test mode only. Edited on `/developers/embed`. Applies to links created by that key, including after the key is revoked.

## Student sign in inside the frame

Sign in uses 004's email code flow with `context: "embed"` and `session_link: sln_…`. 004 sets the embed session cookie `__Host-dakika_embed` (DR-064) from `api.dakika.codewitheugene.top` with `Secure; HttpOnly; SameSite=None; Partitioned; Path=/`, bound to that link and expiring when the link completes or expires. The WebSocket (007) and App API calls from the frame send it. 007 accepts it only from the app origin and only after `developers.isEmbedAllowed(sln_id, embed_origin)` returns true. If the browser blocks the cookie, the frame shows "Open in a new tab", which opens the link's `url` as a first party page and continues the same link.

## Messages to the host

Sent with `window.parent.postMessage(message, embed_origin)`. Never `"*"`. The frame registers no `message` listener and ignores everything it receives.

Envelope.

```json
{ "source": "dakika", "version": "2026-12-18", "type": "dakika.minute_paid", "data": { } }
```

| Type | When | `data` |
|---|---|---|
| `dakika.ready` | The room has loaded and can be used | `{ session_link, state }` where `state` is the link state |
| `dakika.session_started` | Session moved to running the first time | `{ session, session_link }` |
| `dakika.minute_paid` | A minute was confirmed paid | `{ session, minute, amount, currency, minutes_paid, demo_speed }` |
| `dakika.session_paused` | Session paused | `{ session, reason }` |
| `dakika.session_resumed` | Session running again | `{ session }` |
| `dakika.session_ended` | Session ended | `{ session, reason, minutes_paid, total_paid, currency }` |
| `dakika.resize` | Content height changed (debounced 100 ms) | `{ height }` in CSS pixels |
| `dakika.error` | The frame cannot work | `{ code }` with `origin_not_allowed` (same name as 001's shared 403 code), `link_expired`, `link_completed`, `link_in_use`, `link_cancelled`, `tutor_not_ready`, `sign_in_blocked` |

No message carries an email, display name, cap or balance. Amounts are decimal strings of shannons. Browser messages are for interface updates only. Servers must rely on webhooks.

## Host page listener (published in the embed guide)

```js
const DAKIKA = "https://dakika.codewitheugene.top";
const frame = document.querySelector("#dakika-room");

function fromDakika(event) {
  if (event.source !== frame.contentWindow) return false;
  if ("Origin" in globalThis) {
    try { return Origin.from(event).isSameOrigin(Origin.from(DAKIKA)); } catch { return false; }
  }
  return event.origin !== "null" && event.origin === DAKIKA;
}

window.addEventListener("message", (event) => {
  if (!fromDakika(event)) return;
  const msg = event.data;
  if (msg?.source !== "dakika") return;
  if (msg.type === "dakika.minute_paid") updateProgress(msg.data.minutes_paid);
  if (msg.type === "dakika.resize") frame.style.height = `${msg.data.height}px`;
});
```

## One line script (later, FR-066)

```html
<script src="https://dakika.codewitheugene.top/embed.js" data-dakika-link="sln_…" data-theme="auto" async></script>
```

Creates the iframe after the script tag with `embed_origin` set to `location.origin`, applies `dakika.resize`, and dispatches `dakika:<type>` `CustomEvent`s on the iframe element. Served with a version in the path and a Subresource Integrity hash in the guide.

## Layout and accessibility

Compact layout from 320 px wide. Shows tutor card, rate, cap, live counter, state in words and icons (paid, retrying, paused, ended), end control, the testnet banner, and "Open in a new tab". Touch targets at least 44 px. Minute updates announced politely at most once a minute. WCAG 2.2 AA in light and dark.
