# Contract: Console routes and screens

All pages live in `client/app/(ops)/ops/` on `https://dakika.codewitheugene.top`, use 001's ops layout (`noindex, nofollow`, no analytics), and the `ops` message namespace. Every page checks the signed in user's role through 004's `/app/me` and shows "This page is for the Dakika team" with a sign in link for anyone else. The API enforces the same rule.

## Shared screen rules

* Works at 360 px. Tables use the responsive table pattern and become labelled cards under 640 px of container width.
* Every status uses `status-label.tsx`, which renders an icon and a word (Healthy, Degraded, Down, Running, Paused, Ended, Paid, Failed, Held, Overdue, Low liquidity, Open, Acknowledged, Resolved).
* Ids and payment references are shown shortened with a copy button whose `aria-label` names the full value.
* Times are shown in the operator's time zone with the zone named, with the UTC instant in a `title` and `<time datetime>`.
* Data refreshes silently. A `role="status"` region announces only "New alert" or "Alert resolved".
* Action buttons open `confirm-action-dialog.tsx`, a native modal `<dialog>` with the action summary, a required reason textarea (10 to 500 characters, live counter), Cancel (autofocus) and Confirm. Confirm is disabled while the request is in flight. Errors show inside the dialog with the request id.

## Pages

| Route | Sections | Refresh | Actions |
|---|---|---|---|
| `/ops` | Open alerts (acknowledge), hub card, user node counts, treasury, overdue holds and bookings needing review, reconciliation summary, last 50 paid minutes, last 20 errors, operational metrics (window and population selectors, cards with a table view) and a link to product metrics | 10 s | Acknowledge alert, re-run deposit resolution, run demo reset |
| `/ops/sessions` | Live and recent tabs, session table | 5 s | Pause, End |
| `/ops/sessions/[ses_id]` | Session summary, paid minutes, deposit, audit history | 5 s while live | Pause, End |
| `/ops/nodes` | Hub detail (release, pubkey, peers, public peer channels), user payment accounts with channels and liquidity, failed event deliveries, job status | 10 s | Refill demo tutor, retry delivery |
| `/ops/reconciliation` | Last run, open issues, overdue holds | 30 s | Mark reviewed, re-run deposit resolution |
| `/ops/users` | Search by exact email or id | none | none |
| `/ops/users/[usr_id]` | Account, payment account, recent sessions, developer keys and webhook endpoints (011), operator actions, audit history | none | Resend code, disable, enable, refill (demo tutors), revoke key, disable endpoint |
| `/ops/audit` | Filters (subject id, actor id, action prefix, from, to), results table with paging | none | none |
| `/ops/metrics/product` | 015's `ProductMetricsPanel` (north star, activation, funnels) | none | none |
| `/ops/reports`, `/ops/reports/[rpt_id]` | 014's report queue and detail, built by 014 | none | 014's actions |
| `/ops/research` | 015's research registry, built by 015 | none | 015's actions |

The ops navigation lists every page above. Hosted pages use the same layout, guard and `ops` namespace rules, and never load analytics (DR-041).

## Empty, loading and error states

| State | Text (English source, `ops.*`) |
|---|---|
| Loading | "Loading" in a `role="status"` element |
| Panel failed | "Could not load this panel. Retrying." with the request id |
| No alerts | "No open alerts." |
| No sessions | "No live sessions right now." |
| No metric data | "No data yet" |
| Owner not landed | "Not available yet" |
