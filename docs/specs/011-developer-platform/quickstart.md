# Quickstart validation: Developer platform

How to prove feature 011 works end to end on the hosted testnet deployment. Each scenario lists steps and the expected outcome. This is a validation guide, not the developer facing quickstart (that page is `/developers/docs/quickstart` and follows Scenario 1 to 5 in the same order).

## Prerequisites

* Hosted stack up. `curl -s https://api.dakika.codewitheugene.top/health` reports healthy.
* A demo tutor and a demo student from 013, the tutor ready to receive, the student with demo money (Scenarios 1 to 4).
* For Scenario 5, an own tutor account that is not a demo account, ready to receive, and a second own account as the student with money added through the labelled simulated top up. Demo accounts cannot register webhooks (DR-045) and a demo student cannot pay a real tutor (DR-029).
* Two browser profiles (tutor, student). A terminal with `curl` and Node 26.
* A request inspector URL for webhooks (any public HTTPS echo service), or the local receiver below behind a tunnel.
* A static host page on a second origin. The demo uses `client/examples/acme-bootcamp/index.html` deployed separately, called `$HOST_ORIGIN` below.

```bash
export API=https://api.dakika.codewitheugene.top
export APP=https://dakika.codewitheugene.top
```

## Scenario 1. Developer access and a first call (US1)

1. As the demo tutor open `$APP/developers/keys`. Expect the developer access gate. Accept the API terms and turn it on.
2. Create a key "Quickstart", scope "Read and write". Expect the reveal dialog with a `dk_test_` secret, which closes only with "I have saved my key". Copy it to `DAKIKA_KEY`.
3. Run.

   ```bash
   curl -s -i $API/v1/account -H "Authorization: Bearer $DAKIKA_KEY"
   ```

   Expect 200, `object: "account"`, `role: "tutor"`, `livemode: false`, and headers `X-Request-Id: req_…`, `Dakika-Version: 2026-12-18`, `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`.
4. Reload the keys page within a minute. Expect "Last used" to show a time.
5. `curl -s $API/v1/sessions?limit=2 -H "Authorization: Bearer $DAKIKA_KEY"`. Expect `object: "list"`, at most 2 items newest first, `has_more` correct.
6. Pick a finished session id and call `/v1/sessions/{id}/receipt`. Expect one line per paid minute with `payment_reference`, and totals equal to the sum of lines, matching the receipt in the app.

## Scenario 2. Errors, scopes and limits (US1)

| Step | Command | Expected |
|---|---|---|
| No key | `curl -s $API/v1/account` | 401 `authentication` `api_key_missing`, `request_id` present |
| Bad key | `-H "Authorization: Bearer dk_test_nope"` | 401 `api_key_malformed` |
| Live key shape | a `dk_live_` value of the right length | 401 `live_mode_unavailable` |
| Key in query | `$API/v1/account?api_key=$DAKIKA_KEY` | 401 `api_key_in_query` |
| Read key writing | create a "Read only" key, then `POST /v1/session_links` | 403 `permission` `insufficient_scope` |
| Unknown field | `GET /v1/sessions?colour=red` | 400 `parameter_unknown`, `param: "colour"` |
| Bad limit | `GET /v1/sessions?limit=0` | 400 `parameter_invalid`, `param: "limit"` |
| Unknown version | `-H "Dakika-Version: 2020-01-01"` | 400 `invalid_version` |
| Browser call | `curl -s -i -X OPTIONS $API/v1/account -H "Origin: https://evil.example" -H "Access-Control-Request-Method: GET"` | 403, no `Access-Control-Allow-Origin` header |
| Rate limit | 101 calls in one minute with one key (script in `server/scripts/smoke/developers.ts`) | 101st is 429 `rate_limited` with `Retry-After` |
| Revoke | revoke the "Quickstart" key, repeat step 3 of Scenario 1 | 401 `api_key_revoked` |

## Scenario 3. Session link and idempotency (US2)

```bash
IDEM=$(node -e "console.log(crypto.randomUUID())")
curl -s $API/v1/session_links \
  -H "Authorization: Bearer $DAKIKA_KEY" \
  -H "Idempotency-Key: $IDEM" \
  -H "Content-Type: application/json" \
  -d '{"client_reference_id":"lesson_8812","metadata":{"course":"B2 English"},"expires_in_minutes":120,"suggested_cap_minutes":30}'
```

1. Expect 201, `object: "session_link"`, `state: "open"`, `url` on `$APP/r/...?link=sln_...`, `embed_url` on `$APP/embed/sln_...`, `expires_at` two hours ahead.
2. Repeat the identical command. Expect the same body and `Idempotent-Replayed: true`. `GET /v1/session_links` shows one link.
3. Repeat with the same `IDEM` and a different body. Expect 400 `idempotency_key_reused`.
4. Omit the header. Expect 400 `idempotency_key_required`.
5. With a student account's key, create a link. Expect 403 `not_a_tutor`.

## Scenario 4. Embed on an allowed and a foreign origin (US2)

1. On `$APP/developers/embed` add `$HOST_ORIGIN` to the key's allowlist.
2. Open `$HOST_ORIGIN` with the iframe pointing at `embed_url` plus `?embed_origin=<HOST_ORIGIN encoded>&theme=dark`. Expect the compact room in dark colours, the testnet banner, "Open in a new tab", and a `dakika.ready` message logged by the host page.
3. Response headers of the frame (browser devtools). Expect `Content-Security-Policy` with `frame-ancestors $HOST_ORIGIN` and no `X-Frame-Options`.
4. Load the same iframe from any other origin (for example a local file server). Expect the browser to refuse to display it.
5. Change `embed_origin` to an origin not in the list. Expect the "not allowed" developer state and a `dakika.error` with `origin_not_allowed` is not received by anyone (target origin mismatch).
6. As the demo student, sign in inside the frame, keep the suggested cap of 30 minutes, start. In the tutor profile join from the room page. Expect `dakika.session_started`, then a `dakika.minute_paid` each paid minute with `minutes_paid` increasing, no email or name in any message.
7. From the host page console run `frame.contentWindow.postMessage({type:"set_cap",cap:"1"}, "*")`. Expect nothing to change.
8. Open the link in a browser profile that blocks third party cookies. Expect the "sign in blocked" state and a working "Open in a new tab" that continues the same session.
9. Remove `$HOST_ORIGIN` from the allowlist and reload the host page. Expect the frame to be refused.

## Scenario 5. Webhooks (US3)

0. As the demo tutor open `$APP/developers/webhooks`. Expect the demo account notice instead of the add form, and `POST /app/developers/webhooks` answers 403 `demo_webhooks_disabled`.
1. As the own tutor, turn on developer access, create a write key and a session link as in Scenarios 1 and 3, and add `$HOST_ORIGIN` to its allowlist. On `$APP/developers/webhooks` add the inspector URL. Expect a reveal dialog with `whsec_…`. Save it as `DAKIKA_WEBHOOK_SECRET`.
2. Press "Send test event". Expect a delivery of `endpoint.test` with headers `webhook-id`, `webhook-timestamp`, `webhook-signature`, and a log row with status 200 and a duration.
3. Verify the captured request with the official library.

   ```bash
   node -e '
   const { Webhook } = require("standardwebhooks");
   const wh = new Webhook(process.env.DAKIKA_WEBHOOK_SECRET);
   console.log(wh.verify(process.env.BODY, { "webhook-id": process.env.ID, "webhook-timestamp": process.env.TS, "webhook-signature": process.env.SIG }).type);'
   ```

   Expect `endpoint.test`. Change one character in `BODY`. Expect a verification error.
4. As the own student, run a session from the own tutor's link for two paid minutes, then end it. Expect `session.started`, two `session.minute_paid` and `session.ended`, each within 10 seconds of the event in the app, with `client_reference_id: "lesson_8812"` and the metadata. Each `payment_reference` matches a line in `GET /v1/sessions/{id}/receipt`.
5. Point the endpoint at a URL that returns 500. Trigger the test event. Expect attempts at once and after about 5 seconds and 5 minutes in the log, each with the same event id.
6. Try to save `http://example.com/hook`, `https://127.0.0.1/hook` and `https://10.0.0.5/hook`. Expect "Use an address that starts with https://" for the first and "This address is not reachable from the internet" for the others.
7. Disable the endpoint and run another minute. Expect no new delivery.
8. In the inspector, confirm no internal event type (`account.*`, `report.created`, `money.*`, `api_key.created`, `webhook_endpoint.created`, `developer.first_api_call`) ever arrived (DR-044).

## Scenario 6. Portal and reference (US4)

1. Open `$APP/developers` on a 360 px wide phone emulation. Expect the honesty note, the x402 line with its analogy footnote, links to quickstart, reference, changelog and the status page, no horizontal page scroll.
2. Open `$APP/developers/api`. Expect one page per operation tagged MVP in `contracts/openapi-v1.yaml` (13 operations, server URL `https://api.dakika.codewitheugene.top/v1`) and the webhook catalogue for the four MVP types, each with examples and error codes, and no in browser request panel (DR-052).
3. In the repository, change a `/v1` route schema without regenerating. Expect CI to fail on `server/openapi/public-v1.json` drift.
4. Run the accessibility checks (Playwright with axe) on the landing, keys, webhooks, embed settings and the embed. Expect no WCAG 2.2 AA violations.
5. Run Lighthouse CI on `/developers`. Expect Largest Contentful Paint under 2.5 seconds on the mobile profile.
6. Time an outside developer through `/developers/docs/quickstart`. Part one with the demo logins ends at a `dakika.minute_paid` message in under 10 minutes. Part two on their own ready tutor account ends at a verified `session.minute_paid` in under 10 minutes (SC-001).

## Scenario 7. Secrets and logs

1. After Scenarios 1 to 5, search the API logs and the error tracker for `dk_test_`, `whsec_`, `authorization` and `webhook-signature` values. Expect no matches (only `key_` ids).
2. Query `api_keys` in the database. Expect only hashes and `last4`.

## Local receiver for webhooks (optional)

```js
// save as receiver.mjs, run with: node receiver.mjs, expose with any HTTPS tunnel
import http from "node:http";
import { Webhook } from "standardwebhooks";
const wh = new Webhook(process.env.DAKIKA_WEBHOOK_SECRET);
http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    try { const e = wh.verify(body, req.headers); console.log(e.type, e.data.object.minute ?? ""); res.writeHead(204).end(); }
    catch { res.writeHead(400).end(); }
  });
}).listen(8787);
```
