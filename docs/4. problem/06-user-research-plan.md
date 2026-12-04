# User research plan

Real user evidence is the strongest differentiator on the market criteria, and almost no rival team will have it. This plan runs alongside the build, so the submission contains real interviews and real paid sessions.

## Goals

1. Confirm or reject the problem hypotheses in `01-problem-statement.md`.
2. Collect quotes and numbers for the submission (amounts owed, days late, fees paid).
3. Recruit 3 to 5 pilot tutors who run real sessions with real students on testnet before 18 December.
4. Learn what tutors and students misunderstand in the product, and fix it before submission.

## Timeline

| Dates | Activity |
|---|---|
| 4 to 7 Dec | Recruit and run 10 to 15 tutor interviews (20 to 30 minutes each, voice or video) |
| 6 to 9 Dec | Short survey to a wider tutor group (target 30 or more responses) |
| 10 to 11 Dec | Show clickable screens to 5 tutors, note confusion |
| 13 to 14 Dec | Pilot. 3 to 5 tutors each run at least one real session with a real student |
| 14 to 15 Dec | Post session interviews with tutors and students, write up results |

## Where to recruit

* Kenyan online tutoring Facebook groups and WhatsApp groups.
* TikTok and YouTube creators who teach Kenyans how to tutor online. Ask them to share the survey.
* University networks (students and graduates who tutor), including campuses visited by the Kaze university tours.
* The CKB Off-Chain Nairobi community and Catalyst's Kenyan CKBuilders, who may know tutors.
* Personal networks. Teachers who tutor on the side.

## Interview script for tutors (20 to 30 minutes)

Consent first. Explain who we are, that we are researching how online tutors get paid, that quotes may be used anonymously in a hackathon submission, and ask permission to take notes.

**Background**
1. What do you teach, and to whom? Where are your students?
2. How many hours a week do you teach online? How many students are on a platform and how many are direct?
3. How did you get your direct students?

**Getting paid today**
4. Walk me through how your last direct student paid you, step by step.
5. How long from teaching to money on M-Pesa?
6. What fees do you pay along the way? Roughly what percentage of your income goes to fees?
7. Has a student ever paid late? Tell me about the last time. How much and how late?
8. Has anyone never paid? How much did you lose?
9. Has a student ever not shown up? What happened to the payment?
10. Has PayPal or any service ever held your money? What happened?

**Ranking**
11. Rank these from most to least painful. Platform commission, waiting to be paid, chasing late payments, no-shows, transfer and withdrawal fees.

**Concept test (after showing a one line description or a screen)**
12. Imagine your student pays you every minute while you teach and you can see it arrive. What would you think?
13. What would worry you about it?
14. Would you send a link like this to one of your direct students this week? Which student and why?
15. What would make your students say no?

**Close**
16. Can we follow up, and would you try it with a real student next week?

## Short survey (Google Form, 3 minutes)

1. What do you teach? (choices plus other)
2. Where are most of your students? (Kenya, Gulf, Europe, North America, Asia, other)
3. How many direct (non platform) students do you have?
4. How do they pay you? (PayPal, Wise, bank, WorldRemit or similar, M-Pesa, crypto, other)
5. In the last 6 months, have you experienced late payment, non payment, no-shows, held or frozen funds? (multi select)
6. Roughly how much were you owed or lost in the last 6 months? (ranges)
7. What percentage of your tutoring income goes to fees? (ranges)
8. How interested are you in being paid per minute, live, during the lesson? (1 to 5)
9. Would you like to try it with a student this month? (yes, maybe, no, plus contact)

## Questions for students and parents (5 minutes, after a pilot session)

1. How do you usually pay your tutor?
2. How did it feel to pay per minute during the lesson? (1 to 5)
3. Was anything confusing?
4. Would you use this again? What would stop you?
5. How would you prefer to top up? (card, bank, mobile money, Lightning, other)

## What to measure in the pilot

| Metric | Target |
|---|---|
| Tutors onboarded | 3 to 5 |
| Real sessions completed | 5 or more |
| Paid minutes | 150 or more |
| Payment success rate per tick | 98 percent or more |
| Median tutor onboarding time | under 2 minutes |
| Students who would use it again | majority |

## Ethics and data

* Get explicit consent for quotes and screenshots. Anonymise names unless people ask to be named.
* Do not ask for passwords, ID numbers or bank details. The pilot uses testnet CKB, so no real money moves.
* Explain clearly to pilot users that it is a testnet demo and no real money is paid or earned.
* Store interview notes in the team drive, not in the public repo. Put only anonymised summaries in the repo.

## Output

A results file (`docs/4. problem/07-research-results.md`, created during the hackathon) with interview counts, ranked pains, key quotes, survey charts and pilot metrics. It feeds the market section of the submission.
