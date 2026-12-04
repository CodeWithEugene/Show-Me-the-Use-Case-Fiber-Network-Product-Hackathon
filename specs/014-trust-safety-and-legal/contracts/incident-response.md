# Contract: Incident response runbook

**Owner**: 014 (privacy and safety parts), with 012 (alerts, audit log) and the operations runbook in `docs/7. build-steps/09-deploy-and-operations-runbook.md` (technical recovery). This runbook decides who does what, when the law starts a clock, and what users are told. It is a draft for review by a Kenyan advocate.

## Roles

| Role | Who in the hackathon team | Does |
|---|---|---|
| Incident lead | F (Fiber and backend engineer), P as backup | Declares the incident and severity, coordinates, decides when it is over |
| Communications | P (product lead) | Status page, user emails, ODPC notification draft, judges' channel |
| Scribe | Whoever is free, else the lead | Timeline with UTC times in the incident record |
| Data protection lead | P until a named person is appointed | Decides whether a breach is notifiable, signs the ODPC notification |
| Safeguarding lead | P until a named person is appointed | Owns child safety incidents and referrals |

Contacts and phone numbers live in the team vault, never in the repository.

## Severity

| Level | Examples | First action within |
|---|---|---|
| SEV1 | Personal data exposed or likely exposed. Node keys, treasury key, preimages or the encryption key leaked. A child at risk. Funds moved by an attacker, even testnet | 30 minutes during pilot hours, 4 hours otherwise |
| SEV2 | Payments stopped for all users. Hub down. Sign in broken. Security control disabled (headers, rate limits) | 1 hour during pilot hours, 8 hours otherwise |
| SEV3 | One user affected. A degraded feature with a workaround | Next working day |
| SEV4 | Cosmetic or a near miss | Logged for review |

## Steps

1. **Detect and declare.** Sources are 012 alerts, an urgent report, a security email, Sentry, the uptime monitor, or a teammate. Open an incident record in the team tracker named `INC-YYYYMMDD-N`, set severity, note the time of awareness in UTC. For personal data incidents, the awareness time starts the 72 hour clock.
2. **Contain.** Stop the harm first. Options by type.
   * Leaked secret. Rotate it (session secret, encryption key, API keys, webhook secrets, Resend key, Cloudflare tunnel token). Invalidate sessions by rotating `SESSION_SECRET`. For node or treasury keys, move testnet funds to a fresh key and close affected channels per the operations runbook.
   * Exposed data. Remove the exposure (revoke access, take the endpoint down behind a maintenance response, purge caches).
   * Abuse in progress. Suspend the account through 012 operator actions, end live sessions with the owning feature.
   * Child at risk. Follow the Safeguarding Policy. End the session, preserve session metadata with `legal_hold`, contact the parent where appropriate, refer to the police or Childline as the case needs. Never investigate in a way that alerts a suspect.
3. **Preserve evidence.** Set `legal_hold` on related reports, export the relevant audit log range, keep logs beyond their normal 30 days for this incident only, snapshot the database. Never copy personal data to personal devices.
4. **Assess the breach.** The data protection lead decides within 24 hours of awareness whether personal data was affected and whether regulation 37 of the General Regulations makes it notifiable (for example account identifiers together with access codes, or data in its Second Schedule) or whether there is a real risk of harm.
5. **Notify.**
   * Data Commissioner. For a notifiable breach, within 72 hours of awareness (section 43 of the Act), with the contents regulation 38 requires (when and how it was discovered, what happened, data and number of people affected, likely consequences, measures taken, contact). If facts are incomplete, notify with what is known and follow up.
   * Affected users. Without undue delay, in plain words, unless the data was protected so that it is unintelligible. Email through 010 from `noreply@dakika.codewitheugene.top` with replies directed to `privacy@dakika.codewitheugene.top`.
   * Processors and partners. Tell any processor involved (Vercel, Cloudflare, Resend, Sentry) and require their cooperation.
   * Judges and the community. For SEV1 and SEV2 during judging, a short factual note in the judges' channel, never hiding a testnet money incident. Remember the submission freeze allows outage fixes only, recorded with timestamps.
6. **Recover.** Restore service per the operations runbook. Verify with `pnpm smoke` and `server/scripts/check-headers.ts`.
7. **Review.** Within 5 days for SEV1 and SEV2, a blameless review recorded in `docs/7. build-steps/04-spikes-and-decisions.md` (decisions) and the incident record (timeline, root cause, actions). Update this runbook, the threat table and tests.

## Message templates (plain language, testnet aware)

* User notice, data. "On {date} we found {what happened}. It affected {data}. We have {what we did}. You should {action, if any}. Dakika is a testnet demo and no real money was at risk. Questions go to privacy@dakika.codewitheugene.top. You can also contact the Office of the Data Protection Commissioner."
* Status note, payments. "Payments are paused for all sessions. Nobody is being charged while paused. Paid minutes stay paid."

## Readiness

* Tabletop exercise of a leaked key scenario before the pilot (tasks.md T114) and before real money (FR-068).
* This runbook is linked from the operations runbook (requested change listed in `analysis.md`).
