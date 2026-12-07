# Feature Specification: Operator console and observability

**Feature Branch**: `012-operator-console`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Health endpoint, ops console (/ops) for operators. Hub and node status, channels and liquidity, sessions live view, tick success rate and latency, reconciliation issues, treasury balance, unresolved holds, alerts (email or Telegram) and uptime monitoring, support actions (pause a session, resend sign in code, disable an account, refill demo tutor liquidity), append-only audit log service used by every feature, metrics from docs/5. solution/07-business-model-and-metrics.md."

## User Scenarios & Testing *(mandatory)*

Actors are the **operator** (a Dakika team member with the operator role, often on call from a phone during the pilot), **judges** and the **uptime monitor** (who read the public health endpoint), and **every other feature** (which writes to the audit log). All stories are hackathon scope (**MVP**) except User Story 8, which is **Later**. This feature implements F18 and journey J8.

### User Story 1 - Anyone can see that Dakika is healthy (Priority: P1)

A judge, the uptime monitor or a curious developer opens the public health address and sees, in one small JSON document, whether Dakika is up, which Fiber release every node runs, how many hub channels are ready, when the last minute was paid and whether payments are flowing. It never reveals who is using Dakika.

**Why this priority**: The health endpoint is the judges' first piece of evidence (F18, J8), feeds the uptime monitor that keeps the demo alive through February 2027, and is used by the deploy script and smoke test.

**Independent Test**: With the stack running, request the health address from outside. Stop the hub container and request it again. Then restart the hub.

**Acceptance Scenarios**:

1. **Given** the stack is healthy, **When** anyone requests the health address, **Then** it answers within one second with overall status `ok`, the expected and reported Fiber release for the hub, counts of usable and unusable user nodes, the number of ready hub channels, the time of the last paid minute, the paid minute count and success rate for the last 24 hours, the number of active sessions and the app release.
2. **Given** the hub is stopped, **When** the next check has run, **Then** the overall status is `down`, the response signals failure to monitors, and the hub is shown as unreachable.
3. **Given** one user node is on the wrong release, **When** the health address is read, **Then** the overall status is `degraded` and the mismatch count is 1, with no user identifiers in the response.
4. **Given** many requests arrive at once, **When** the health address is read, **Then** responses come from the latest stored check, no Fiber node is contacted per request, and excess requests are rate limited.

---

### User Story 2 - The operator sees the whole system at a glance (Priority: P1)

The operator signs in and opens the console. The overview shows open alerts, the hub (release, peers, channels), every user's payment account status, liquidity toward each tutor, the treasury balance, deposits still held past their resolution time, open reconciliation issues, the last 50 minutes paid and recent errors. The nodes page lists every channel with its state, balances and fee.

**Why this priority**: F18 requires hub peers and channels, every user node's status, the last 50 ticks and recent errors. The pilot runbook has the on call engineer watching this page during real lessons.

**Independent Test**: Sign in as an operator with seeded data from a local session, open the overview and nodes page on a 360 px wide screen and on a desktop, and compare every figure with the node records and database.

**Acceptance Scenarios**:

1. **Given** an operator is signed in, **When** they open the overview, **Then** they see open alerts first, then hub status, node status counts, treasury balance with its low threshold, held deposits past resolution time, open reconciliation issues, the last 50 paid minutes with payment references and the 20 most recent errors.
2. **Given** a tutor whose hub channel has less remaining capacity than the alert threshold, **When** the operator opens the nodes page, **Then** that tutor's row is marked "Low liquidity" in words and with an icon.
3. **Given** a user who is not an operator, **When** they open any console page or call any operator interface, **Then** they get a permission error and see nothing.
4. **Given** the operator leaves the overview open, **When** new minutes are paid, **Then** the page refreshes on its own within 10 seconds while visible, and stops refreshing while the tab is hidden.

---

### User Story 3 - The operator watches live sessions and can pause or end one (Priority: P1)

During the pilot, the operator sees every running and paused session, who is in it, its state and pause reason, minutes paid, money moved and the last paid minute. If a meter is clearly wrong (for example both people left but presence still shows one connected), the operator pauses the session with a reason. Nobody is charged while it is paused. If a session cannot be saved, the operator ends it, exactly as 007 ends any session, with reason `ended_by_operator`.

**Why this priority**: A live view is how the on call engineer protects pilot lessons without interrupting them, and pausing is the one safe intervention that never moves money.

**Independent Test**: Start a local session between a seeded tutor and student, open the live sessions page, pause the session with a reason and confirm no further minute is paid, both participants see a support pause message, and the action appears in the audit log.

**Acceptance Scenarios**:

1. **Given** sessions are running and paused, **When** the operator opens the sessions page, **Then** each shows tutor and student display names, state in words and icon, pause reason, minutes paid, deposit minutes, total spent, total received by the tutor, last paid minute time, whether it is a demo session, and presence of each participant.
2. **Given** a running session, **When** the operator chooses Pause, types a reason of at least 10 characters and confirms, **Then** the session pauses before its next minute, no further minute is paid, both participants see "Paused by Dakika support", and an operator action and audit entry are recorded.
3. **Given** a paused session, **When** the operator presses Pause again, **Then** nothing changes and the console says it is already paused.
4. **Given** the operator double taps Confirm, **When** both requests arrive, **Then** exactly one operator action is recorded.
5. **Given** a running or paused session, **When** the operator chooses End, gives a reason and confirms, **Then** 007 ends the session with reason `ended_by_operator`, completed minutes stay paid, any deposit follows 008's normal rules, and an operator action and audit entry are recorded.

---

### User Story 4 - Every feature writes to one append only audit log (Priority: P1)

Every state change that matters (session transitions, payments attempted and confirmed, deposit holds, settlements and releases, sign ins, operator actions, demo resets) is written to one audit log with who did it, what it was about, the outcome and the request id. Nobody, including the operator and the application itself, can edit or delete an entry.

**Why this priority**: The data model requires an audit log of every gateway call and state transition (`docs/5. solution/05-data-model-and-api.md`). It is the evidence for disputed minutes (threat T5) and for every operator intervention.

**Independent Test**: Record entries from a test feature, try to update and delete one through the database, and confirm both are refused. Publish a domain event and confirm it appears in the audit log.

**Acceptance Scenarios**:

1. **Given** a feature records an entry inside its own transaction, **When** the transaction rolls back, **Then** the entry does not exist, and when it commits, it does.
2. **Given** any audit entry, **When** anyone tries to change or remove it, **Then** the database refuses.
3. **Given** a domain event is published, **When** it is delivered, **Then** one audit entry with the event type and subject exists, even if delivery is retried.
4. **Given** an entry whose details include a secret field (preimage, key, code, token, password, email), **When** it is stored, **Then** those values are replaced by `[redacted]`.
5. **Given** an operator viewing a user or a session, **When** they open its history, **Then** they see that subject's audit entries newest first, with paging.

---

### User Story 5 - The team is alerted when something goes wrong (Priority: P1)

When the hub is down, a node is on the wrong release, a tutor is not ready after 15 minutes, the minute success rate drops below target, payments stop during the pilot, the treasury runs low, a deposit stays held past its resolution time, a booking is flagged for review (for example a student who never started, DR-024), reconciliation finds a mismatch, or a background job keeps failing, the team gets an email and a Telegram message within two minutes. A separate uptime monitor alerts if the whole server or tunnel disappears.

**Why this priority**: Unresolved holds lock student money for up to 16 hours (threat T7), a drained treasury breaks top ups (T10), and the hosted demo must survive January without anyone watching (risk R11).

**Independent Test**: Lower the treasury threshold above the current balance and confirm one email and one Telegram message arrive, that the alert appears on the overview, that it reminds hourly until acknowledged and that it resolves itself when the threshold is restored.

**Acceptance Scenarios**:

1. **Given** an alert condition starts, **When** the next evaluation runs, **Then** one alert opens, the team receives one email and one Telegram message naming the problem and a link to the console, and the alert shows on the overview.
2. **Given** an alert is open and the condition persists, **When** evaluations repeat, **Then** no duplicate alert opens, and critical alerts remind every hour until acknowledged.
3. **Given** the condition clears, **When** the next evaluation runs, **Then** the alert is resolved and a short resolved message is sent.
4. **Given** the server or the tunnel is down, **When** the external uptime monitor checks the health address, **Then** it alerts the team even though nothing inside the server can.
5. **Given** a scheduled job such as the nightly backup, the health check, the deposit sweep or the reconciliation run stops running, **When** its expected time passes, **Then** the uptime monitor's missed heartbeat alerts the team.
6. **Given** Telegram or email is failing, **When** an alert opens, **Then** the other channel is still used and the failure is logged, and the alert is still visible on the console.

---

### User Story 6 - The operator and judges can see the numbers that matter (Priority: P2)

The operator sees the operational metrics 012 owns (minute success rate, median and 95th percentile payment time, liquidity, alerts, deposit resolutions, hub fees and session count) for the last 24 hours, 7 days, 30 days or all time, split by pilot, demo or all. On `/ops/metrics/product` the console hosts 015's product metrics panel (paid session minutes as the north star, activated tutors, onboarding, funnels and repeat intent), computed by 015 (DR-042). The marketing site shows a public counter of paid minutes from 012's public stats. The submission quotes these numbers.

**Why this priority**: The metrics are how the submission shows real usage, but the product works without them, so they follow the operational views.

**Independent Test**: Seed known sessions, ticks, deposits and events, open the metrics section and confirm each operational figure equals a hand calculation for each window and population, open `/ops/metrics/product` and see 015's panel, and request `GET /app/public/stats` twice within a minute and get the same cached figures.

**Acceptance Scenarios**:

1. **Given** seeded data, **When** the operator selects a window and a population, **Then** every operational metric matches its definition in the metrics contract, and no product metric is computed by 012.
2. **Given** demo sessions exist, **When** the population is "Pilot", **Then** no demo session, tick, deposit or account contributes to any figure.
3. **Given** there is no data in the window, **When** the metrics load, **Then** each figure shows "No data yet" rather than zero or an error.
4. **Given** a chart, **When** a screen reader user reaches it, **Then** the same figures are available as a table.
5. **Given** a visitor on the marketing home page, **When** it loads, **Then** the paid minutes counter comes from `GET /app/public/stats`, which is public, cached for 60 seconds and holds no ids, names or money amounts.

---

### User Story 7 - The operator resolves support requests safely (Priority: P2)

The operator finds a user by email or id and can resend a sign in code, disable or re-enable the account, refill a demo tutor's liquidity, re-run the automatic deposit resolution for an overdue booking, mark a reconciliation issue as reviewed with a note, acknowledge an alert, retry a failed event delivery, and see the account's API keys and webhook endpoints (011) to revoke a key or disable an endpoint. The console also hosts the abuse report queue from 014 on `/ops/reports` and the research registry from 015 on `/ops/research`. Every action needs a written reason and a confirmation, applies the same rules as the automatic system, and is recorded.

**Why this priority**: Support actions make the pilot and judging manageable, but each one is a fallback for an automatic path that should usually work.

**Independent Test**: Perform each action on seeded data and confirm the effect, the operator action record and the audit entry. Try each action as a non operator and confirm it is refused.

**Acceptance Scenarios**:

1. **Given** a user asks for a new code, **When** the operator resends it, **Then** a fresh code goes to the user's email, the sign in rate limits still apply, and the operator never sees the code.
2. **Given** an abusive account, **When** the operator disables it with a reason, **Then** the user is signed out everywhere, cannot sign in, their active sessions pause, their held deposits still follow the normal deposit rules, and the operator can re-enable the account later.
3. **Given** a demo tutor running low on liquidity, **When** the operator refills it, **Then** the demo refill from 013 runs, the console shows the new remaining capacity, and the action is recorded. The refill action is refused for any tutor who is not a demo account.
4. **Given** a deposit still held past its resolution time, **When** the operator re-runs resolution, **Then** the same rules as the automatic job decide settle or release, and the operator cannot choose the outcome.
5. **Given** a request sent twice with the same idempotency key, **When** both arrive, **Then** the action runs once and both requests get the same result.

---

### User Story 8 - Tamper evident audit and public status page (Priority: P3, Later)

Each audit entry carries a hash linking it to the previous one so any tampering is detectable, entries can be exported for a period, and a public status page at `status.dakika.codewitheugene.top` shows uptime history.

**Why this priority**: Valuable for production trust and partners, not needed for the hackathon.

**Independent Test**: Verify the hash chain over a range and detect a modified entry in a copy. Open the status page.

**Acceptance Scenarios**:

1. **Given** a range of audit entries, **When** the chain is verified, **Then** any modified or missing entry is reported.
2. **Given** the status page, **When** a visitor opens it, **Then** it shows current status and 90 day uptime for the app and API.

---

### Edge Cases

- **Health with no data yet.** Before the first paid minute, last paid time is null and the success rate is null, not zero, and overall status is still `ok` when infrastructure is healthy.
- **Stale health.** If the stored check is older than three check intervals (for example the leader process died), the health response reports `degraded` with a stale flag, so monitors notice.
- **Health abuse.** The health address is rate limited per address and cached, so floods cannot reach Fiber nodes or the database.
- **Health privacy.** No user ids, emails, display names, session ids or payment references appear in health output. The hub's public key is shown because it is public by nature.
- **Operator signs in on a phone.** Every console page works at 360 px wide with 44 px touch targets. Wide tables become stacked cards with labels.
- **Operator session expires mid action.** The action fails with an authentication error, nothing changes, and the console asks the operator to sign in again.
- **Two operators act at once.** Pausing an already paused session, acknowledging an acknowledged alert or reviewing a reviewed issue are no-ops with a clear message. Disabling an already disabled account is a no-op.
- **Action on a demo account.** Allowed for pause, end and refill. Resend is refused with an explanation, because demo accounts use a fixed code. Disabling a demo account is refused, because the nightly reset would undo it and judges depend on it.
- **Operator tries to act on their own account.** Disabling oneself is refused so the console cannot be locked out.
- **Owner service unavailable.** If one owner's read service fails (for example the treasury balance query times out), only that panel shows "Could not load, retrying" and the rest of the console works.
- **Fiber node unreachable during a probe.** The probe records the node as unreachable without blocking other probes, using short timeouts.
- **Alert storm.** Many nodes failing at once opens one alert per node but sends one combined message per evaluation, so the team is not flooded.
- **Flapping conditions.** An alert resolves only after its condition has been clear for two consecutive evaluations, and reopening within an hour reuses the same alert.
- **Notification channel down.** Email and Telegram failures are logged and retried, never block the evaluation, and do not mark the alert as notified.
- **Audit write fails.** Because audit entries are written in the caller's transaction, a failed audit write fails the business change too, so there is never a change without its record.
- **Audit volume.** Status polling (for example each payment status check) is logged but not audited, only decisions and outcomes are, so the audit log grows with business events, not with polling.
- **Large lists.** Audit, sessions and users lists use cursor paging, and searches by email match exactly (case insensitive) to avoid scanning.
- **Time zones.** Times are shown in the operator's time zone with the zone named, and stored in UTC.
- **Accessibility.** Status is conveyed with words and icons, refreshes are not announced on every update (only alert changes are announced), and every action is reachable by keyboard.
- **Testnet problems.** If CKB testnet or the public Fiber nodes are down, the hub may stay healthy but channel counts toward public nodes drop. The console separates public peer channels from user channels so the cause is clear.
- **Treasury check failure.** If the CKB testnet node used for balances is unreachable, the treasury panel shows the last known balance with its time, and a warning, rather than zero.

## Requirements *(mandatory)*

### Functional Requirements

#### Public health

- **FR-001**: The system MUST expose a public, read only health address that needs no sign in and returns a small JSON document with overall status (`ok`, `degraded`, `down`), network name, app release, check time, expected Fiber release, hub status (reported release, usable, public key, peer count, ready channel count split into public peer channels and user channels), user node counts (total, usable, wrong release, unreachable), last paid minute time, paid minute count and minute success rate for the last 24 hours, median payment time for the last 24 hours, active session count, held deposit count and overdue hold count, database status and background job status.
- **FR-002**: The overall status MUST be `down` when the database or the hub is unusable, `degraded` when any user node is unusable, any hold is overdue, any job has failed in the last hour, the 24 hour success rate is below `TICK_SUCCESS_TARGET_PERCENT` with at least 20 attempts, or the stored check is stale, and `ok` otherwise. `down` MUST be signalled to monitors with a failure status code, while `ok` and `degraded` use a success code.
- **FR-003**: The health address MUST be served from the latest stored check and MUST NOT contact Fiber nodes or run heavy queries per request. It MUST be rate limited per client address and cacheable for 10 seconds.
- **FR-004**: The health response MUST NOT contain user ids, emails, names, session ids, booking ids or payment references.
- **FR-005**: A health check job MUST run every `HEALTH_PROBE_SECONDS` on the leader, check the database, the hub, every user node (through the version check in 001 and the gateway read operations in 006), job status, treasury balance and payment figures, store the result, and ping the uptime monitor's heartbeat for this job.

#### Operator access

- **FR-006**: Every console page and operator interface MUST require a signed in account with the operator role from 004. Others MUST receive a permission error and no data.
- **FR-007**: Operator accounts MUST be created only by a command run on the server by the team, never through the web app.
- **FR-008**: Console pages MUST NOT be indexed by search engines, MUST NOT load analytics (Umami is never loaded on `/ops`, DR-041), and MUST NOT be cached by shared caches.
- **FR-009**: Console pages MAY use technical terms (node, channel, invoice, payment hash) because operators are Dakika staff. These strings MUST live in the `ops` message namespace, which is exempt from the vocabulary check together with sections labelled "For engineers" (DR-038).

#### Overview and infrastructure views

- **FR-010**: The overview MUST show, in this order, open alerts, hub status, user node status counts, treasury balance against `TREASURY_LOW_CKB`, held deposits past their resolution time, open reconciliation issues, the last 50 paid minutes (time, session, amount, fee, payment reference, latency) and the 20 most recent errors (time, feature, code, message, request id).
- **FR-011**: The nodes page MUST list the hub's peers and channels and every user payment account with its owner, role, demo flag, provisioning status, reported release, usability reason, last check time and, for each channel, state, capacity, local and remote balance and fee rate.
- **FR-012**: For each tutor, the nodes page MUST show the hub's remaining capacity toward that tutor, both as an amount and as the number of minutes it covers at the tutor's rate, and MUST mark it "Low liquidity" when it covers fewer than `DEMO_TUTOR_REFILL_BELOW_MINUTES` minutes for demo tutors or `TUTOR_INBOUND_LOW_MINUTES` minutes (006) for other tutors.
- **FR-013**: The reconciliation page MUST list reconciliation issues from 009 with session, receipt line, what the database says, what the node says, detected time and review status, and MUST show the time and result of the last reconciliation run.
- **FR-014**: The overview and the reconciliation page MUST list every deposit that is still held after its resolution time, with booking, tutor, student, amount, booked start, resolution time and how long it is overdue.
- **FR-015**: Console data MUST refresh automatically every 10 seconds on the overview and every 5 seconds on the sessions page while the page is visible, and MUST pause refreshing while it is hidden.
- **FR-016**: When one panel's data cannot be loaded, that panel MUST say so and retry, and the other panels MUST keep working.

#### Live sessions

- **FR-017**: The sessions page MUST list running and paused sessions first, then sessions ended in the last 24 hours, each with tutor and student display names and ids, state with words and icon, pause or end reason, minutes paid, deposit minutes, total spent, total paid to the tutor, total fees, last paid minute time, participant presence and demo flag.
- **FR-018**: A session detail view MUST show its paid minutes with payment references, its deposit status and its audit history.
- **FR-019**: The operator MUST be able to pause a running session with a reason of 10 to 500 characters after a confirmation, through 007's `sessions.pauseByOperator`. The pause MUST take effect before the session's next minute, MUST NOT move money, MUST show participants "Paused by Dakika support", and MUST then follow the normal pause rules of 007 (participants may resume through preflight, and the session ends as abandoned after `ABANDON_AFTER_MINUTES`).

#### Audit log service

- **FR-020**: The system MUST provide one audit service that any feature calls inside its own database transaction to record an entry with time, actor type and id, action, subject type and id, outcome, details and request id.
- **FR-021**: Audit entries MUST be append only. The database MUST refuse any update, delete or truncate of audit entries, for every database user the application uses.
- **FR-022**: Every domain event MUST be recorded in the audit log exactly once through an event subscriber, using the event type as the action and the event subject as the subject.
- **FR-023**: Features MUST record, at minimum, every session state transition, every payment attempt outcome and deposit hold, settle and release, every mutating Fiber gateway operation and its result, sign in successes and lockouts, account disable and enable, every operator action, and every demo reset and refill. Read only and polling Fiber calls MUST go to the structured log, not the audit log.
- **FR-024**: Audit details MUST be passed through the shared redaction list before storage, and MUST NOT contain email addresses, sign in codes, preimages, keys, tokens or passwords.
- **FR-025**: Operators MUST be able to read audit entries filtered by subject, actor, action prefix and time range, newest first, with cursor paging.
- **FR-026**: Audit entries MUST be kept for the life of the hackathon deployment and at least one year. User deletion in 004 MUST NOT delete audit entries, which hold only ids.

#### Alerts and uptime

- **FR-027**: An alert evaluation job MUST run every minute on the leader and evaluate the rules in the alerts contract (hub unusable, user node unusable, tutor not ready after `NODE_NOT_READY_ALERT_MINUTES`, minute success rate below target, payment time above target, no paid minute for `PAYMENTS_STALE_ALERT_MINUTES` when that setting is above zero, treasury below `TREASURY_LOW_CKB`, a hold still held `HOLD_UNRESOLVED_ALERT_MINUTES` after its resolution time, an open reconciliation issue, a booking flagged for operator review by 008 (`deposit_needs_review`, DR-024), a job or event delivery that exhausted its retries, and demo liquidity low from 013).
- **FR-028**: Each rule and subject MUST have at most one open alert at a time. An alert MUST resolve only after its condition has been clear for two consecutive evaluations, and a condition that returns within an hour of resolving MUST reopen the same alert.
- **FR-029**: Opening an alert MUST notify every address in `OPS_ALERT_EMAILS` by email (through 010's sending service) and the team Telegram chat, within two minutes of the condition starting. Critical alerts MUST remind every `ALERT_REMIND_MINUTES` until acknowledged. Resolving MUST send a short resolved message to Telegram. Several alerts opening in one evaluation MUST be combined into one message per channel.
- **FR-030**: A failure of one notification channel MUST NOT stop the other or the evaluation, MUST be logged, and MUST be retried on the next evaluation.
- **FR-031**: An external uptime monitor MUST check the public health address and the web app home page every 3 minutes and alert the team by email and Telegram when either fails, and MUST receive heartbeats from the health check job, the nightly database backup (001), the nightly demo reset (013), the deposit sweep (`deposits_sweep`, 008) and the reconciliation run (`reconciliation_run`, 009), alerting when a heartbeat is missed. The API is reached only through the Cloudflare Tunnel and the VPS accepts only SSH inbound (DR-040), so the monitor checks the public hosts, never the VPS address.

#### Metrics

- **FR-032**: The console MUST show the operational metrics 012 owns (DR-042), for a selected window (24 hours, 7 days, 30 days, all time) and population (pilot, demo, all), minute success rate, median and 95th percentile payment time, tutor liquidity, alerts, deposit resolutions (due, resolved correctly, overdue, needing review), hub fees earned and session count, each defined exactly as in the metrics contract. Product metrics (paid session minutes, activation, onboarding, funnels, repeat intent) MUST NOT be computed by 012.
- **FR-033**: The pilot population MUST exclude every demo account and any session or deposit that involves one. Demo membership MUST come from 013.
- **FR-034**: The console MUST host 015's `ProductMetricsPanel` on `/ops/metrics/product`, reading 015's `GET /ops/metrics/product`, inside the ops shell with the same operator guard, and MUST export `operationalMetrics(from, to, population)` so 015 shows tick success rate and latency from 012 (DR-042). Charts MUST have an equivalent table.
- **FR-035**: Metrics with no data in the window MUST show "No data yet".

#### Support actions

- **FR-036**: The operator MUST be able to search users by exact email (case insensitive) or by id, and see a user's role, status, demo flag, payment account status, recent sessions and audit history.
- **FR-037**: The operator MUST be able to resend a sign in code to a user through 004, subject to the same rate limits as the user. The code MUST never be shown to the operator. For demo accounts the action MUST be refused with an explanation.
- **FR-038**: The operator MUST be able to disable an account through 004, which signs the user out everywhere, blocks sign in and pauses the user's active sessions, and MUST be able to re-enable it. Disabling an operator's own account or a demo account MUST be refused.
- **FR-039**: The operator MUST be able to refill a demo tutor's liquidity through 013. The action MUST be refused for tutors who are not demo accounts and for demo tutors in an active session.
- **FR-040**: The operator MUST be able to re-run the automatic deposit resolution for one overdue booking through 008. The outcome MUST be decided by 008's normal rules, never chosen by the operator.
- **FR-041**: The operator MUST be able to mark a reconciliation issue as reviewed with a note through 009, acknowledge an alert, and retry a failed event delivery through 001.
- **FR-042**: Every support action MUST require a reason of 10 to 500 characters and an explicit confirmation, MUST accept an idempotency key so a repeated request runs once, MUST create an operator action record with its outcome, and MUST write an audit entry in the same transaction as its effect.
- **FR-043**: The demo reset run and demo refill actions listed by 013 MUST be offered on the console and follow FR-042.

#### Hosted surfaces and public stats

- **FR-044**: The system MUST serve `GET /app/public/stats`, public and without cookies, with all time paid minutes (paid ticks plus settled deposit minutes), completed sessions, last paid time and `as_of`, cached for 60 seconds and rate limited per address, holding no ids, names or money amounts, for 003's marketing counter.
- **FR-045**: The console MUST host `/ops/reports`, rendering 014's abuse report queue and detail through 014's `/ops/reports` service inside the ops shell and operator guard. 012 owns the shell and navigation only, 014 owns the data, rules and actions.
- **FR-046**: The console MUST host `/ops/research`, rendering 015's research registry through 015's `/ops/research/*` service inside the ops shell and operator guard. 015 owns the data and screen.
- **FR-047**: The operator MUST be able to end a running or paused session through 007's `endSession` with an operator actor, giving end reason `ended_by_operator`, following FR-042. Completed minutes stay paid and any deposit follows 008's rules.
- **FR-048**: The user detail view MUST show the account's API keys (name, scope, last four characters, state, last used, never the secret) and webhook endpoints with failed deliveries in the last 24 hours, through 011's `listForOperator`, and the operator MUST be able to revoke a key (011 `revokeKey`) or disable an endpoint (011 `disableEndpoint`), following FR-042.
- **FR-049**: Ops routes registered by other features (`/ops/reports/*` by 014, `/ops/research/*` and `/ops/metrics/product` by 015) MUST be mounted on 012's ops router so they share the operator guard, rate limit, `Cache-Control: no-store` and audit service.

### Key Entities *(include if feature involves data)*

- **Audit log entry**: An immutable record of something that happened, with time, actor (user, operator, system or API key), action, subject, outcome, redacted details and request id. Written by every feature through this feature's service.
- **Operator action**: A support action requested by an operator, with operator, action kind, subject, reason, idempotency key, status (requested, succeeded, failed), result and error. Every operator action also produces an audit entry.
- **Alert**: A detected problem, with rule, subject, severity (critical or warning), state (open, acknowledged, resolved), first and last seen times, acknowledgement, resolution, summary, details and notification history.
- **Health check**: The stored result of one check of one component (database, hub, user node, jobs, treasury, payments) with status, details, duration and time. The public health address reads the latest set.
- **Metric snapshot (derived, not stored)**: Operational figures computed on request from owners' read services and domain events. Product metrics are 015's.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The health address answers in under 1 second for 99 percent of requests and reflects a hub outage within 2 minutes.
- **SC-002**: An operator on a phone can tell within 10 seconds of opening the console whether anything needs attention.
- **SC-003**: Every alert condition in the alerts contract produces exactly one alert and one message per channel within 2 minutes in a test of each rule.
- **SC-004**: 100 percent of operator actions and session state changes in a full test session have a matching audit entry, and 0 attempts to change or delete audit entries succeed.
- **SC-005**: Every metric shown equals an independent hand calculation on a seeded data set, for every window and population.
- **SC-006**: During the pilot and judging period, the team learns of any outage of the API or tunnel within 5 minutes.
- **SC-007**: A pause requested by the operator stops the meter before the next minute in 100 percent of tests, and no money moves as a result of any support action except the demo refill and the normal 007 and 008 end rules after an operator end.
- **SC-008**: Every console page meets WCAG 2.2 AA and works at 360 px wide.

## Assumptions

- The operator role and account management (sign in, sign out everywhere, disable, enable, resend code) are owned by 004. This feature calls 004's service and never writes 004's tables.
- Payment accounts, channels, hub status and treasury balance come from 006's service, which uses the Fiber gateway. This feature never calls Fiber RPC directly. The health check uses 001's version check and 006's read operations.
- Session data, ticks, the operator pause (`sessions.pauseByOperator`) and the operator end (`endSession` with an operator actor, 007/FR-022) come from 007. 007 must record when each minute's payment started so payment time can be measured, and must accept an operator pause reason.
- Deposits and the resolution rules come from 008. Reconciliation runs and issues come from 009. Demo membership, demo refill and demo reset come from 013. Product metrics, including student repeat intent, come from 015 (DR-042). The abuse report queue comes from 014.
- Alert email uses 010's transactional email service and sender `noreply@dakika.codewitheugene.top`. Telegram uses a bot owned by the team posting to one team chat.
- The external uptime monitor is Better Stack's free tier, as pinned in `docs/specs/README.md`. A public status page on `status.dakika.codewitheugene.top` (Better Stack, CNAME in Cloudflare) is Later. The developer portal (011) links to it and to `/health` until it exists.
- Ingress is the Cloudflare Tunnel, Caddy is not used, and the VPS allows only SSH inbound (DR-040). `/health`, `/ops/*` and `/app/public/stats` are reached only through the tunnel on `api.dakika.codewitheugene.top`.
- Disk, memory and CPU alerts come from the VPS provider's own monitoring, set at 80 percent, as in the deploy and operations runbook. The API container cannot see host disk usage.
- `TREASURY_LOW_CKB` defaults to 5,000 CKB, the threshold in `docs/7. build-steps/01-environment-setup.md` section 7. `HOLD_UNRESOLVED_ALERT_MINUTES` defaults to 30 and `NODE_NOT_READY_ALERT_MINUTES` to 15, from F15 and F03. `TICK_SUCCESS_TARGET_PERCENT` defaults to 98, `TICK_LATENCY_P50_TARGET_SECONDS` to 5 and `TICK_LATENCY_P95_TARGET_SECONDS` to 15, from the metrics and non functional requirements. `PAYMENTS_STALE_ALERT_MINUTES` defaults to 0 (off) and is set to 60 for the pilot days. These names are registered under 012 in `docs/specs/constants.md` (DR-014).
- Operators are trusted team members. Support actions are guarded against mistakes (reasons, confirmations, idempotency, refusals) rather than against a malicious operator, which is acceptable for testnet.
- The console lives at the master map routes `/ops`, `/ops/sessions`, `/ops/sessions/[ses_id]`, `/ops/nodes`, `/ops/reconciliation`, `/ops/users`, `/ops/users/[usr_id]`, `/ops/audit`, `/ops/reports` (014 service) and `/ops/research` (015 service), plus `/ops/metrics/product` for 015's panel (requested for the master route map). Alerts and operational metrics are sections of `/ops`.
