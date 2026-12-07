# Analysis report: 007 Live sessions

Pass run on 4 December 2026 with the `speckit-analyze` procedure (`SPECIFY_FEATURE_DIRECTORY=docs/specs/007-live-sessions`, `SPECIFY_FEATURE_NO_PERSIST=1`). No extension hooks.

## Findings before alignment

| Severity | Count | Main items |
|---|---|---|
| CRITICAL | 2 | Demo speed now comes from 013's `demoPolicy`, for demo tutors only, and demo students are refused with real tutors (DR-029). Animation loops replaced by one i dot pulse per paid minute (DR-056) |
| HIGH | several | The booking's frozen rate for attached sessions (DR-011). 008's final method names and terminal states (DR-021 to DR-023). Embedded sessions use 004's partitioned cookie and 011's `isEmbedAllowed` on the WebSocket (DR-006, DR-051). `session_link_id` redeemed in the join with the cap prefilled from the link. The `operator` pause reason with `pauseByOperator`. 012's real method names. `Tick.payment_started_at` |
| MEDIUM | several | Phone backgrounding pause copy with `phoneHint` (DR-028). The Later `safety_report` end reason. Reads that 013 and 015 need. Old slugs redirect. A pause reason string table for 002's LiveCounter. Registered constant and environment names |

## What changed

FR-125 to FR-128 and tasks T091 to T097 were added. G1's two bounded exceptions are disclosed (DR-027). 007 reuses the frozen demo values that 008's `findAttachableBooking` now returns.

## Final status

No CRITICAL, HIGH or MEDIUM finding remains inside the folder.

## Coverage

| Measure | Value |
|---|---|
| Functional requirements | 128 |
| FRs with at least one task | 128 of 128 |
| Tasks | 97 |

## Cross feature items

002's LiveCounter now includes the seventh pause reason `operator`. 012 alerts on 007's payment anomaly codes (012 T071). 015 maps `session_paused` to 007's seven reasons.
