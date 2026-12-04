# Contract: Portal and embed routes

All on `https://dakika.codewitheugene.top`. Portal routes live in 001's `(developers)` route group. The embed lives in a new `(embed)` route group. Copy keys live under `developers.*` in `client/messages/en.json` (MDX content for docs, in the `client/source.config.ts` shared with 003, DR-054). No crypto vocabulary, except inside 002's `ForEngineers` sections or `*.engineers.*` keys (DR-038).

| Route | Access | Screen | Hackathon |
|---|---|---|---|
| `/developers` | Public | Landing | MVP |
| `/developers/docs` and `/developers/docs/[...slug]` | Public | Guides (Fumadocs) | MVP |
| `/developers/api` and `/developers/api/[...slug]` | Public | API reference (fumadocs-openapi, in browser request panel turned off, DR-052) | MVP |
| `/developers/changelog` | Public | Changelog | MVP |
| `/developers/keys` | Signed in, developer gate | Keys dashboard | MVP |
| `/developers/webhooks` | Signed in, developer gate | Endpoints list | MVP |
| `/developers/webhooks/[whe_id]` | Signed in, developer gate | Endpoint detail and delivery log | MVP |
| `/developers/embed` | Signed in, developer gate | Embed allowlists per key | MVP |
| `/embed/[sln_id]` | Public, framed | Compact room | MVP |

Signed out visitors on dashboard routes go to `/signin?next=<route>` (004). Accounts without the capability see the developer access gate on every dashboard route.

## Landing (`/developers`)

| Area | Content |
|---|---|
| Heading | "Pay by the minute live sessions, inside your product" |
| Lead | "Create a session link with one API call, show the room in one iframe, and get a signed webhook for every paid minute." |
| Comparison line | "Like x402, for live sessions." with a footnote "An analogy. Dakika does not implement x402 or L402." |
| Honesty note | "Test mode only. Everything runs on a test network with demo money. No live keys yet." Link "What is real in this demo" (`/demo-status`) |
| Calls to action | "Start the quickstart" (`/developers/docs/quickstart`), "API reference" |
| Code sample | `curl` creating a session link, in a Fumadocs code block with a copy button |
| Three cards | Session links, Embed, Webhooks, each linking to its guide |
| Footer links | Changelog, Status (`https://status.dakika.codewitheugene.top`, 012, the health endpoint until it exists), Technology (`/technology`), API terms (`/legal/api-terms`, 014) |
| Signed in card | From `GET /app/developers/overview`. Keys, last API call, open links, failed deliveries in 24 hours |

## Guides (`/developers/docs/...`)

`quickstart`, `authentication` (keys, scopes, leaks), `errors` (code table anchors used by `doc_url`), `idempotency`, `pagination`, `rate-limits`, `versioning`, `session-links`, `webhooks` (verification in TypeScript and Python with the official libraries), `embed` (iframe, allowlist, messages, host listener, frame policy, sign in and the new tab fallback), `sandbox` (test mode, demo accounts, demo speed, what is simulated), `security` (server side only, key leak response, webhook verification, origin checks). Each page ends with the status link and "Last updated".

## Keys dashboard (`/developers/keys`)

| State | What shows |
|---|---|
| Gate | "Turn on developer access" with the API terms link and a checkbox "I accept the API terms". Button "Turn on developer access" |
| Empty | "No keys yet. Create a test key to start." and the create form |
| Loading | "Loading your keys" text with a busy indicator |
| Error | "We could not load your keys. Try again." with a retry button and the request id |
| List | Table with caption "Your API keys". Columns Name, Scope, Key (`dk_test_…Q7mZ`), Created, Last used ("Never used" or relative time with exact UTC in a `time` element), State (word and icon), Actions (Revoke) |
| Create form | Name (required, 1 to 60), Scope radio "Read only" or "Read and write" with a one line explanation each. Button "Create key" |
| Reveal dialog | Native modal dialog, title "Copy your new key", text "This is the only time we show it. Store it in your server's secrets.", the key in a monospace read only field, a copy button labelled "Copy key" with a "Copied" status, button "I have saved my key" (the only way to close) |
| Revoke dialog | "Revoke School website?" "Requests using this key will fail at once. Session links it created keep working." Buttons "Keep key" (focused) and "Revoke key" |
| Limit | "You have the most keys allowed. Revoke one to create another." |

## Webhooks (`/developers/webhooks`, `/developers/webhooks/[whe_id]`)

| State | What shows |
|---|---|
| Empty | "No endpoints yet. Add an HTTPS address that should receive events." |
| Add form | URL (`type="url"`, required, `https://` hint), Description (optional). Button "Add endpoint" |
| Secret dialog | Same pattern as the key reveal, title "Copy your signing secret" |
| List | Table with URL, State (Enabled or Disabled, word and icon), Last delivery (state, status, time), Actions (Open) |
| Detail | URL, description, state toggle "Enabled", events received (`session.started`, `session.minute_paid`, `session.ended`), button "Send test event", button "Delete endpoint" with a confirm dialog, delivery log table (Event, Event id, Time, State, Attempts, Last status, Duration) with an expandable row per delivery showing each attempt and the response excerpt |
| Validation errors | "Use an address that starts with https://", "This address is not reachable from the internet", "You have the most endpoints allowed" |
| Demo account | Instead of the add form. "Webhooks are not available on shared demo accounts. They reset every night. Use your own account to try webhooks." (013 `demo_webhooks_disabled`, DR-045) |

## Embed settings (`/developers/embed`)

One card per active or revoked key that has links, with a form "Sites allowed to show your rooms". Origins list with add and remove, hint "Exact origin such as https://school.example.com, no path", theme select "Match the visitor's setting", "Light", "Dark". A copyable iframe snippet using the newest open link or a placeholder. Errors "Use https and an origin without a path", "Up to 10 sites per key".

## Embed (`/embed/[sln_id]`)

States, all with the testnet banner and "Open in a new tab".

| State | Copy |
|---|---|
| Not allowed | Developer facing. "This page is not allowed to show this lesson. Add its origin on Dakika's embed settings." |
| Expired | "This lesson link has expired. Ask your school for a new one." |
| Completed | "This lesson has ended." and a link to the receipt for the signed in student |
| In use by someone else | "This lesson link is already being used." |
| Tutor not ready | "Your tutor is not ready to be paid yet. Please try again in a few minutes." |
| Sign in | 004's email code form, compact |
| Sign in blocked | "Your browser blocks sign in inside this page. Open the lesson in a new tab to continue." |
| Room | 007's waiting room, cap, live counter, receipt ticker and end control in the compact layout |
