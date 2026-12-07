# Hosted product and access for judges (draft)

## Links

| Item | Link |
|---|---|
| Hosted app | https://dakika.codewitheugene.top |
| Both sides of a lesson in one window | https://dakika.codewitheugene.top/demo/live |
| Health endpoint (node version, channels, last payment) | https://dakika-api.codewitheugene.top/health |
| What is real in this demo | https://dakika.codewitheugene.top/demo-status |
| Repository | {TO FILL} (MIT licensed) |
| Video | {TO FILL} |

The hosted app stays live through at least February 2027.

## Try it in two minutes (judge guide)

Quickest path (added 7 December). Open https://dakika.codewitheugene.top/demo/live. The tutor is on the left and the student on the right, each already signed in. On the right press "Join", on the left "Open my room" then "Join", then "Start session" on the right. A paid minute arrives every 15 seconds. Press "Drop the connection" on either side to watch the session pause with nothing paid, and bring it back to watch it resume. End the session and open the receipt.

The longer path with two windows is below.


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

* The repository is MIT licensed and currently private (PD-02 in `docs/specs/decisions.md`). Judges are invited as read only collaborators, listed here, and access is tested from an outside account before submission. {TO FILL judge GitHub handles}
* Screenshots and the deck are also served from the hosted app under `/submission/`, so they open without repository access.
* Run locally using the README, "Run it yourself". It runs real fnn 0.10.1 nodes on the public testnet, funded from the faucet.

## Network details

| Item | Value |
|---|---|
| Network | Fiber testnet on CKB testnet |
| Node version | fnn 0.10.1 on every node |
| Hub node pubkey | `0255b7239ddae2bc593f29d14f4b2932e9f2af57c582864992fa1d62156e23a669` |
| Example payment references | Minutes `0x193be24dcc81222fea8af9fcd4bc1a69155c6a0df400edd56445a78cbab5eb9d` and `0xa91eaf81000269ad76fefd6a632056e91985c12577aac4c515773280e48f4a52`, settled deposit `0x849bae91402f9a5cf72472fe1655fd88cabe423ca3e8045a2f3823daa7bc0b42`. These are demo payments, pilot references will be added |
