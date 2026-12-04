# Quickstart: validating the submission package

Runnable scenarios that prove each user story. Run them in order on 15 to 18 December, then the operations scenarios weekly during judging. Each scenario names who runs it, the steps and the expected outcome. Record results in the inventory in `docs/8. submission/submission/README.md` (asset status `verified`).

## Prerequisites

* Hosted stack deployed and `pnpm smoke https://api.dakika.codewitheugene.top` (001's `server/scripts/smoke.ts`) passing.
* 013 demo accounts and `/demo-status` live.
* A reviewer who did not author the asset under test (an outside reviewer while the entry is solo under PD-01), a fresh Chrome profile with no extensions, a phone on mobile data, and a test GitHub account invited read only the way judges are (PD-02).

## Q1. Package check (US1, US3, US5)

```bash
cd server
pnpm test -- submission-check     # the script's own test
./scripts/submission-check.sh     # the real package, with link checks
```

Expected. The test passes. The script prints `PASS` for C1 to C7 and exits 0. Any `FAIL` line names the file and the problem.

## Q2. CKBoost field map (US1)

1. Open the published quests on CKBoost.
2. For each field, find its row in `contracts/ckboost-fields.md` and its text in `10-ckboost-field-answers.md`.
3. Count characters of each answer and check the short variant exists where the answer exceeds 600 characters.

Expected. Every published field has a row and a reviewed draft, no draft contains a placeholder, and every number matches `11-evidence-snapshot.md`.

## Q3. README evidence block (US3)

1. Open the README on GitHub signed in as the read only test account.
2. Click every link in the evidence block.
3. Sign in to `/demo-status` as the demo tutor and open the receipt named for each payment reference. Find the reference.
4. Open each hub channel funding transaction on the CKB testnet explorer.
5. Compare the pilot line with `11-evidence-snapshot.md`.

Expected. All 15 rows present in order, every link loads, all three references found on receipts, both transactions exist, numbers equal. Done in under 10 minutes.

## Q4. Judge guide on a fresh profile (US4)

1. On a fresh Chrome profile, signed out of GitHub, open only the hosted demo link from the CKBoost draft.
2. Follow the judge guide. Open the demo tutor in the normal window and the demo student in a private window (DR-049). Start a session as the demo student, watch at least two paid minutes, close the student window, see the pause, open the receipt.
3. Repeat with the student on a phone at 360 px wide.
4. Sign in as the read only test account, open the repository link and browse `server/src/fiber`. Confirm the gitleaks job in CI is green for the tag commit.

Expected. Completed in under 5 minutes on each device with no help. The guide states the one normal and one private window, or two devices, rule. The repository is readable with the invited account and not readable signed out (PD-02).

## Q5. Video (US2)

1. Measure the final MP4 runtime in Descript or QuickTime.
2. Three people outside the team watch once with sound off, then answer four questions. Who is the user. What problem is solved. Why is Fiber needed. Name one thing that is mocked.
3. Open the unlisted link in a private window on a laptop and on a phone over mobile data.
4. Signed in as the read only test account, open the release asset link and play it.
5. Check the platform shows no copyright claim, the SRT track is selectable, and the visibility is unlisted.

Expected. Runtime 4:45 or less. Three of three viewers answer all four correctly. The unlisted link plays logged out and the release copy plays for the invited account. The end card shows the DR-037 banner sentence and no pilot payment reference is readable in any frame (DR-048). Every scene in `contracts/video-scenes.md` appears in order with demo speed labels.

## Q6. Screenshots (US5)

1. Run Q1 and read lines C2 to C4.
2. A second teammate opens each image at 100 percent and checks the words and privacy rules in `contracts/screenshots.md`.
3. Open each public URL under `https://dakika.codewitheugene.top/submission/screenshots/` in a private window.

Expected. All under 81,920 bytes, widths correct, alt text present, no crypto words on user facing shots, no personal data, only demo account payment references, every public URL loads.

## Q7. Freeze (US6)

```bash
git ls-remote --tags origin v1.0.0-hackathon       # tag exists
git rev-parse v1.0.0-hackathon^{commit}            # equals the deployed SHA
git commit --allow-empty -m "freeze test" && git push origin HEAD:main   # from a teammate clone
```

Expected. The tag exists and matches the deployed commit, the release shows the backup video, the push is rejected by the `hackathon-freeze` ruleset, and the new repository `dakika` exists with the `next` deployment at `next.dakika.codewitheugene.top` serving it (DR-050). Reset the local clone after the test (`git reset --hard origin/main`).

## Q8. Scoring map review (US7)

1. On 16 December, open `13-scoring-map.md` with the whole team.
2. Open both evidence links for each criterion.
3. Agree a self score with a one sentence reason.

Expected. Nine rows, each with two working links and a score. Every score of 3 or lower has an owner and a due time before 12:00 Nairobi on 17 December, or a written acceptance.

## Q9. Deck (US9)

1. Open `dakika-pitch-deck.pdf` on a phone.
2. Give it to someone without a blockchain background for 5 minutes, then ask for the customer, problem, revenue model, first market and next funding step.
3. Trace three random claims to their sources in the speaker notes.

Expected. Exactly 10 content slides, file under 5 MB, five of five answers correct, three of three claims traced, no partner or traction claim that does not exist.

## Q10. AI claim and Best Team (US10, US11)

1. Check the AI claim amount against the redacted receipt and the $20 limit.
2. Confirm the receipt is not in the repository (`git log --all -- '*receipt*'` returns nothing).
3. Recount merged pull requests and reviews per member with `gh pr list --state merged --limit 500 --json author,reviews` and compare with `03-team.md`.

Expected. Amount correct and redacted receipt ready, nothing committed, counts match.

## Q11. Submission day (US1)

1. 12:00 Nairobi. Both wallets above the threshold.
2. 13:00 Nairobi. Q1 passes, then tag and release (T041) and check the public screenshot URLs.
3. 14:00 Nairobi. Start pasting field by field and re-read each.
4. Before sending, a second reader (an outside reviewer for a solo entry) reads every field on the platform.
5. Send. Screenshot the confirmation with the clock.

Expected. Confirmed by 18:00 Nairobi (15:00 UTC). Confirmation saved and its time recorded.

## Q12. Posts (US12)

1. Team lead reads both drafts and approves in writing.
2. Post and open each post logged out.

Expected. Both live within 24 hours of confirmation, links resolve to frozen assets, no claims beyond the submission.

## Q13. Weekly judging check (US8)

Every Monday from 21 December 2026 to 22 February 2027.

```bash
cd server && pnpm smoke https://api.dakika.codewitheugene.top     # against the submitted deployment
```

Then check uptime in the monitor, run the judge guide once, check demo balances on `/ops`, confirm renewals, and read email, Build on CKB and the announcement thread.

Expected. Smoke passes, uptime at least 99 percent for the week, judge guide works, balances cover five sessions, renewals paid through 28 February 2027, all messages answered within 24 hours. Logged in `ops/judging-log.md` in the continuation repository.

## Q14. Funding follow up (US13, Later)

Expected. Spark draft exists by 15 January 2027 and is posted within 14 days of results. Advice session pack within 7 days of a prize. DAO draft by 31 March 2027.
