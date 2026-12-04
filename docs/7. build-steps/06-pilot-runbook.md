# Pilot runbook

How to run real sessions with real tutors and students on 13 and 14 December. The research plan is in `docs/4. problem/06-user-research-plan.md`.

## Before the pilot (by day 9)

1. Shortlist 5 to 8 tutors from interviews who said they would try it with a real student.
2. Send each a one page guide (what Dakika is, that it is a testnet demo, no real money moves, how to sign up, how to share the link, what we will ask afterwards).
3. Agree a session time with each tutor and their student. Prefer short sessions (20 to 30 minutes) of real tutoring.
4. Pre fund each student with a mock top up so they do not wait for a channel during the session.
5. Make sure every tutor is "Ready to get paid" before the day.
6. Get consent for anonymised quotes and screenshots, and for named quotes where people agree. Record it in the research registry (spec 015), including consent to appear in the video.
7. Pilot participants are adults. A parent may run the account for a child and pay for the child's sessions, giving the child's first name only (DR-035).
8. The pilot window is 13 to 15 December, Nairobi time (`PILOT_WINDOW_START` and `PILOT_WINDOW_END`).

## On the day

| When | Who | What |
|---|---|---|
| 30 minutes before | F | Check the hub, both nodes, channels and the operator page |
| 10 minutes before | P | Message the tutor and student with the link and a reminder |
| During | F | Watch the operator page, ready to fix, never interrupt the lesson |
| During | P | Silent observer only if both agree, otherwise wait for the debrief |
| After | P | 10 minute debrief with the tutor, 5 minutes with the student |

## What to capture

* Session metrics from the operator page (minutes paid, ticks, failures, latency).
* Answers to the post session questions.
* Quotes, especially about getting paid, fees and trust.
* Every point of confusion, with the screen it happened on.
* With permission, a short clip of the tutor reacting to the earnings counter for the video.

## If something breaks

* A tick fails. The app pauses and explains. Let it retry or tap resume. Note it.
* A node is down. Tell the pair that the meter is paused and they are not being charged, fix, resume.
* Total failure. Apologise, thank them, offer to reschedule, record what happened. A pilot failure we fix is still useful evidence.

## After the pilot

Write `docs/4. problem/07-research-results.md` with counts, ranked pains, quotes, survey charts and pilot metrics, and feed it into the submission answers in `docs/8. submission/submission`.
