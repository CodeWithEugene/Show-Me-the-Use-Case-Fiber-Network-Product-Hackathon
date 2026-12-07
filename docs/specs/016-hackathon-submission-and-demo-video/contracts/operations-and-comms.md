# Contract: Freeze, judging operations, communication and funding follow up

Covers US6, US8, US10, US11, US12 and US13. Times are UTC with Nairobi in brackets.

## 1. Feature freeze, DR-050 step one (17 December, 09:00 UTC, 12:00 Nairobi)

1. On the morning of 17 December, before 12:00 Nairobi, run the constitution's gates before the feature freeze. A converge pass over every feature, `pnpm smoke https://api.dakika.codewitheugene.top` on the hosted stack, the judge guide on a fresh browser profile with one normal and one private window (quickstart Q4).
2. At 12:00 Nairobi announce the freeze in team chat. From now only bugs found in the rehearsal are merged, each with a pull request that names the bug.
3. Capture the evidence snapshot (`11-evidence-snapshot.md`) after the last merge, then re-run `server/scripts/submission-check.sh`.

## 2. Full freeze, DR-050 step two. Tag before pasting, lock after confirmation (18 December)

Tag and release at about 13:00 Nairobi, after the final checks pass and before pasting, so every submitted link can point at the tag. Add the ruleset right after the confirmation.

```bash
# in the submitted repository, on the commit that is deployed (check /health or the deploy log for the SHA)
git switch main && git pull --ff-only
git rev-parse HEAD                      # must equal the deployed commit
git tag -a v1.0.0-hackathon -m "Show Me the Use Case submission, 18 December 2026"
git push origin v1.0.0-hackathon
gh release create v1.0.0-hackathon --title "Dakika, hackathon submission" \
  --notes-file "docs/8. submission/submission/01-project-summary.md" dakika-demo.mp4
```

After the CKBoost confirmation, in GitHub settings, add a ruleset named `hackathon-freeze` targeting all branches and all tags that restricts creations, updates and deletions and blocks force pushes, with no bypass list. Test it with a dry push of an empty commit from a teammate's clone and confirm it is rejected.

Release notes carry no AI or tool attribution.

Continuation.

```bash
gh repo create <owner>/dakika --private --description "Dakika, continued after the hackathon"
git push git@github.com:<owner>/dakika.git v1.0.0-hackathon:refs/heads/main
```

The continuation deploys to the `next` deployment at `next.dakika.codewitheugene.top` (a separate Vercel project) with its own database, its own Fiber nodes, its own secrets and its own Cloudflare Tunnel hostname for its API, never Caddy (DR-040). It never shares the submitted deployment's data directories. Its visibility follows PD-02 and can be made public after results.

## 3. Results period operations (19 December 2026 to 28 February 2027)

| When | Check | Record in |
|---|---|---|
| Continuous | Better Stack monitors on the home page and `/health` every 3 minutes, alert to two members by email and Telegram after 10 minutes down | Monitor history |
| Every Monday from 21 Dec to 22 Feb | `pnpm smoke https://api.dakika.codewitheugene.top` against the submitted deployment, pending judge invitations re-sent (PD-02), judge guide spot check, demo balances enough for five judge sessions, treasury above the alert level in the operations runbook, hosting and domain renewals through 28 Feb, video still plays logged out | `ops/judging-log.md` in the continuation repository |
| Daily | Email (the address registered on CKBoost), Build on CKB, the announcement thread on Nervos Talk | Reply within 24 hours |
| On incident | Follow `docs/7. build-steps/09-deploy-and-operations-runbook.md`. Restore service without changing submitted code where possible. Add a short notice on the demo status page if the outage passes 30 minutes | `ops/outage-log.md` with UTC start, end, cause, fix, and whether any submitted file changed |
| 1 Feb 2027 | Re-check renewals and that results timing has not moved past February | `ops/judging-log.md` |

Never during judging. Redeploy the submitted Fiber nodes casually, rotate demo accounts without keeping the evidence receipts, merge to the submitted repository, change the video at the submitted link.

## 4. AI allowance claim text (template for `09-ai-allowance-claim.md`)

```
Tool. {vendor and plan}. Period. {dates}. Receipt total. {amount and currency}.
Claimed. {lesser of total and 20.00} USD{, converted at {rate} on {date} from {source}}.
How we used it. AI tools helped with research, code and documentation. Every AI assisted change was read and approved by the teammate who merged it, Fiber behaviour was verified against real fnn 0.10.1 nodes on testnet, and the product decisions, user research and copy are the team's own.
Receipt. Attached, with card and billing details removed.
```

If no AI tooling was paid for during the window, the field says "Not claimed".

## 5. Best Team statement (template for `03-team.md`)

```
Solo entry (PD-01 default). {Team name} is CodeWithEugene in Nairobi, who held every role (product and research, the Fiber hub, gateway and session engine, the web app, the brand and the video).
Team variant, only if PD-01 changes. {Team name} is {n} people in {city}. {Name} led product and research, {Name} built the Fiber hub, gateway and session engine, {Name} built the web app, {Name} designed the brand and made the video.
How we worked. Daily 09:00 Nairobi stand ups for 15 days. {n} pull requests, every one reviewed before merge ({n} reviews, by a teammate or, for a solo entry, by an outside reviewer named in the inventory). {n} decisions recorded in docs/7. build-steps/04-spikes-and-decisions.md. Research came first, with {n} tutor interviews before the first payment, and the pilot from 13 to 15 December (`PILOT_WINDOW_START` to `PILOT_WINDOW_END`) changed {n} things we then fixed.
After the hackathon we keep going together. {next step}.
```

Every `{n}` comes from the repository or the snapshot at the freeze.

## 6. Post submission communication

Both drafts live in the continuation repository and are approved by the team lead before posting. They link only to frozen assets (tag, unlisted video, hosted app). The repository link says it is private with read only access for judges (PD-02).

**Nervos Talk post** (category used by other hackathon project posts, checked on the day).

* Title. "Dakika, get paid by the minute while you teach (Show Me the Use Case submission)"
* Body outline. Two sentence summary. The problem with one number. What we built in five bullets. How it uses Fiber (invoice per minute, hold invoice deposits, hub routing fee, fnn 0.10.1). What is real and what is mocked, verbatim. Pilot numbers from the snapshot. Links (video, app, repository tag). Call for Kenyan tutors to join the January pilot. Thanks to the organiser, CKBA, Fiber DevRel and the libraries we built on.
* No claims beyond the submission. No AI attribution.

**Build on CKB message** (five lines or fewer).

```
We just submitted Dakika to Show Me the Use Case. Tutors in Kenya get paid by the minute, live, over Fiber, with hold invoice deposits for no-shows.
Video {link}
Try it {link to /demo-status}, one normal and one private window
Code {link to tag, judges invited read only}
Thanks to the Fiber DevRel team for the help during the build.
```

## 7. Funding follow up (Later)

| Programme | What | When | Scope and ask | Evidence used |
|---|---|---|---|---|
| Spark Program | Micro grant application on Nervos Talk | Draft by 15 Jan 2027, posted within 14 days of results | One roadmap phase 1 milestone, for example licensed M-Pesa withdrawal integration and RUSD settlement for 50 pilot tutors, within the programme maximum (up to $2,000) | Hackathon package, January pilot metrics |
| Advice session (if Dakika places) | Meeting with BRI Ventures and MDI Ventures advisors | Pack ready within 7 days of results | Updated deck, January numbers, three questions per advisor (for example BRI on micro lending from verified session history, MDI on telco distribution of pay by the minute services) | Deck, snapshot |
| Community Fund DAO | Discussion post, then proposal | Draft by 31 Mar 2027 for roadmap phase 2 (mainnet, Q2 2027) | Mainnet hub with redundancy, non custodial user nodes with the Fiber hosted LSP, milestones and budget | Pilot results, Spark outcome |
| CKBuilders | Ask the organiser about the programme for team members | January 2027 | Stipend and mentoring | Team page |

Each application states custody and licensing honestly and avoids overlap with existing winners' scope.
