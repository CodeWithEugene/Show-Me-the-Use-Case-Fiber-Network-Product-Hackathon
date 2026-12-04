# Hosted product and access for judges (draft)

## Links

| Item | Link |
|---|---|
| Hosted app | {TO FILL} |
| Health endpoint (node version, channels, last payment) | {TO FILL}/health |
| What is real in this demo | {TO FILL}/demo-status |
| Repository | {TO FILL} (MIT licensed) |
| Video | {TO FILL} |

The hosted app stays live through at least February 2027.

## Try it in two minutes (judge guide)

1. Open the hosted app in one normal and one private browser window (or on two devices), because two normal windows share the same sign in.
2. Window one. Sign in as the demo tutor with {TO FILL demo tutor email}. The sign in code for demo accounts is shown on the demo status page. The tutor is already "Ready to get paid".
3. Window two. Sign in as the demo student with {TO FILL demo student email}. The student already has demo money.
4. In window two, open the tutor's room link {TO FILL}, keep the default cap and tap Start session. Demo speed is on, so one "minute" is 15 seconds.
5. Watch both counters and the receipt lines with payment references.
6. Close window two. Within 15 seconds the tutor sees the session paused, and no further payments are made.
7. Open the receipt from the tutor's history. Each line's payment reference is a real Fiber payment on testnet.
8. Optional. Book a session from the booking link, then do not join, and watch the deposit resolve after the grace period (set to 2 minutes in demo mode).

Or create your own tutor and student accounts with any email.

## Code access

* The repository is MIT licensed and currently private (PD-02 in `specs/decisions.md`). Judges are invited as read only collaborators, listed here, and access is tested from an outside account before submission. {TO FILL judge GitHub handles}
* Screenshots and the deck are also served from the hosted app under `/submission/`, so they open without repository access.
* Run locally in about 30 minutes using the README (fiber-forge local network plus Docker).

## Network details

| Item | Value |
|---|---|
| Network | Fiber testnet on CKB testnet |
| Node version | fnn 0.10.1 on every node |
| Hub node pubkey | {TO FILL} |
| Example payment references | {TO FILL three payment hashes from the pilot} |
