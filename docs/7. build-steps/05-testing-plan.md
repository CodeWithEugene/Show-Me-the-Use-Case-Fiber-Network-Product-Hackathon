# Testing plan

What we test, how, and when. Judges are core engineers and the July winners were praised for testing pending, failed and unknown payment states.

## Layers

| Layer | Tool | What |
|---|---|---|
| Unit | Vitest | Session state machine transitions, tick scheduler, cap arithmetic, guards, money conversions, deposit resolution rules |
| Integration (local Fiber) | fiber-forge network (CKB dev chain plus three fnn nodes) | Real invoices and payments through a hub, hold invoice settle and cancel, idempotent retries |
| Failure scenarios | Fiber Test Lab scenarios where applicable, plus manual node stops | Route failure mid session, tutor node offline, student balance exhausted |
| End to end (hosted testnet) | `server/scripts/smoke.sh` plus a Playwright script for two browsers in `client/tests` | Sign up, top up, session with 3 ticks, receipt, deposit no-show |
| Manual | Checklist below | Copy, mobile layout, accessibility |

## Must have tests (by day 11)

1. **State machine.** Every transition in `docs/5. solution/05-data-model-and-api.md`, including that only `running` issues ticks.
2. **Guards.** Payment rejected for a wrong payee, a wrong amount, a wrong currency and an amount over the cap.
3. **Idempotency.** Retrying a tick never produces two paid ticks for the same minute.
4. **Presence.** Missing heartbeat for 15 seconds pauses before the next tick. Return resumes after preflight.
5. **Deposits.** Settle at minute 10 with both present, cancel and bill completed minutes when a session ends before minute 10, settle on student no-show, cancel on tutor no-show, cancel on neither present, and a room link session attaches to the pair's open booking so the deposit is never resolved twice.
6. **Money.** Conversions between shannons, hex strings and display currency are exact (property test with random values).
7. **Reconciliation.** A mismatch between the database and node records is detected.
8. **Cap.** The cap includes the deposit and fees, and no tick is paid that would take total spend over the cap.

## Failure scenarios to run and record on video

| Scenario | How to cause it | Expected |
|---|---|---|
| Tutor node offline mid session | `docker stop fnn-tutor-demo-1` | Retrying, then paused with a plain reason, no charge. Restart and resume |
| Student closes the tab | Close the browser | Pause within 15 seconds, no further ticks |
| Balance runs out | Tiny top up, long session | Paused, prompt to add money |
| Cap reached | Low cap | Paused, extend prompt |
| Route not ready right after a channel opens | Start immediately after activation | Retries then success |

## Manual checklist before freeze

- [ ] No crypto words on any user facing screen
- [ ] Every mocked action shows the testnet banner
- [ ] All screens usable at 360 px wide
- [ ] Keyboard only path through sign in, start session and end session
- [ ] Contrast passes WCAG AA
- [ ] External port scan shows 8227 closed on the VPS
- [ ] Logs contain no preimages or keys
- [ ] `GET /health` reports 0.10.1 and ready channels
- [ ] Judge guide works on a fresh browser profile
