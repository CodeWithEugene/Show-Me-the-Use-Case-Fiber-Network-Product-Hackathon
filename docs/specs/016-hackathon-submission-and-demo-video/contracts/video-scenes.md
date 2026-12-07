# Contract: Demo video scenes, shot list, voice over and captions

The final video follows this contract. Target runtime 4 minutes 30 seconds, hard cap 4 minutes 45 seconds. It extends `docs/7. build-steps/07-demo-video-runbook.md` with exact actions, words and checks. On screen copy is quoted from `docs/6. features/03-screens-and-copy.md` and must match the built product, so re-check each quoted line against the app on recording day.

## Recording setup

| Item | Setting |
|---|---|
| Recorder | Screen Studio on macOS, OBS Studio as fallback |
| Canvas | 1920 by 1080 at 30 frames per second |
| Layout | Two Chrome windows side by side, each 960 by 1080. Tutor on the left, student on the right. Operator page in a third window for scene 7 |
| Browser profiles | Two fresh profiles with no extensions, bookmarks bar hidden, zoom 110 percent, English locale. Two profiles are used because two normal windows of one profile share one sign in (DR-049) |
| Accounts | Demo tutor and demo student from 013, pre funded, payment accounts ready, a booking prepared for scene 6 |
| Product mode | Demo mode on (`DEMO_TICK_SECONDS`), "Demo speed" label visible |
| Machine | Do Not Disturb on, notifications off, clean desktop, wired network, power connected |
| Pre flight | `pnpm smoke https://api.dakika.codewitheugene.top` (001's `server/scripts/smoke.ts`) passes against the hosted stack within 30 minutes before recording |
| Voice | USB microphone, quiet room, recorded separately in Descript, normalised to about minus 16 LUFS |
| Captions | Burned in, two lines at most, 42 characters per line at most, on screen 1.5 to 6 seconds each, high contrast box. SRT exported from the same transcript |
| Brand | Overlays and title cards use 002 colours and fonts (Bricolage Grotesque for titles, Inter for captions, JetBrains Mono for payment references) |
| Music | None, or one licensed track mixed at least 18 dB under the voice (research R6) |

## Scene list

Each scene lists time, routes, exact on screen actions, overlays, the voice over draft and what must be visible. Voice over lines are the caption text.

### Scene 1. The problem (0:00 to 0:25)

* **Shows**. A pilot tutor on camera with consent recorded by 015, otherwise the persona Amina with a "Persona" label over a still of the tutor home screen (PD-03 default).
* **Overlay**. "Preply keeps 100% of trial lessons and up to 33% after." Source line under it "Preply help centre". Then "Paid 5 to 14 days later."
* **Voice over**.
  * "I teach IGCSE English from Nairobi to students in Dubai and London."
  * "The platform keeps my first lesson and a third of the rest. Direct students pay me late, or not at all."
  * "And when a student does not show up, I earn nothing."
* **Must show**. One number on screen. Real person or a labelled persona.

### Scene 2. A tutor is ready in under two minutes (0:25 to 0:55)

* **Routes**. `/signin`, `/signin/verify`, `/tutor/setup`, `/tutor`.
* **Actions**. Left window. Type the demo tutor email, tap "Send code", enter the code. On setup, enter name, subject "IGCSE English", rate per hour, see the per minute rate. Tap save. Tutor home shows "Ready to get paid". Tap the WhatsApp share button and show the share sheet with the room link (cut before sending).
* **Overlay**. A stopwatch in the corner from sign in to "Ready to get paid". "No wallet. No seed phrase."
* **Voice over**.
  * "With Dakika, a tutor signs up with just an email."
  * "She sets her rate and gets a room link to share on WhatsApp."
  * "Ready to get paid, in under two minutes."
* **Must show**. Readiness copy "Ready to get paid". No crypto words.

### Scene 3. The student books and a deposit is held (0:55 to 1:25)

* **Routes**. `/b/[slug]`, `/bookings/[bkg_id]`.
* **Actions**. Right window. Open the booking link, pick a time in the next 12 hours, see the estimate and the deposit explanation, tap confirm. Show "Deposit held. See you at {time}."
* **Overlay**. Highlight the deposit sentence. Small label "Held, not taken".
* **Voice over**.
  * "Her student books a lesson. Dakika holds a ten minute deposit."
  * "If they both stay ten minutes, it pays for those minutes. If the student misses the lesson, it goes to the tutor. If the tutor misses it, it comes straight back."
* **Must show**. The deposit copy from S7.

### Scene 4. The live session pays every minute (1:25 to 2:25)

* **Routes**. `/r/[slug]`, `/s/[ses_id]`.
* **Actions**. Both windows join the room. Student sets the cap ("Stop me at {amount}, including fees"), sees the fee line, and taps "Start session". Preflight message shows. The session runs. The tutor counter "Earned {amount}. {n} minutes paid." rises. The receipt ticker adds lines "{time}, minute {n}, {amount}, paid." Hold on at least three lines. Zoom on one payment reference.
* **Overlay**. "Demo speed. 1 minute billed every {DEMO_TICK_SECONDS} seconds", with the number read from `docs/specs/constants.md` on the day. Arrow to a payment reference from the demo session with "A real Fiber payment on testnet". Optional 4 second inset "Real session, normal speed" from pilot footage with consent, with every payment reference blurred (DR-048).
* **Voice over**.
  * "At lesson time they both join. The student sets a spending cap once."
  * "Now, every minute, the student pays the tutor. Not at the end of the month. During the lesson."
  * "Every minute lands on a receipt with its own payment reference. The tutor keeps her full rate. The student pays a small fee on top."
* **Must show**. Counters moving, three or more receipt lines, the "Demo speed" label, G4 (full rate to tutor).

### Scene 5. The student leaves, payments stop, then recover (2:25 to 3:00)

* **Routes**. `/s/[ses_id]`, `/s/[ses_id]/summary`, `/receipts/[ses_id]`, `/wallet/withdraw`.
* **Actions**. Close the student window. Within one tick the tutor sees "Paused. Waiting for {name} to reconnect. Nobody is charged while paused." Reopen the student window, the session resumes. End the session. Show the summary card and open the receipt. Tutor taps Withdraw, sees the testnet banner, cut after 3 seconds.
* **Overlay**. A timer from close to pause showing it is within `PRESENCE_TIMEOUT_SECONDS`. "Every paid minute is already hers."
* **Voice over**.
  * "If the call drops, the meter stops within seconds. Nobody pays for time they did not get."
  * "And every minute already paid belongs to the tutor. She can never be owed more than one minute."
* **Must show**. G1 and G2. The paused copy. The receipt. The testnet label on withdrawal.

### Scene 6. The tutor does not show, the deposit is released (3:00 to 3:20)

* **Routes**. `/bookings/[bkg_id]` on the student side.
* **Actions**. Student joins a prepared booking, the tutor never joins. Time skip card "2 minutes later (demo grace period)". Student sees "{tutor} did not join. Your deposit has been released back to you."
* **Overlay**. "Demo grace period. Real grace period is 10 minutes" (named constants `DEMO_NO_SHOW_GRACE_MINUTES` and `NO_SHOW_GRACE_MINUTES`, values read from `docs/specs/constants.md` on the day).
* **Voice over**.
  * "And if the tutor is the one who does not show up, the deposit is released back to the student automatically."
* **Must show**. G3. The labelled time skip.

### Scene 7. Under the hood, for the people who built Fiber (3:20 to 3:55)

* **Routes**. Architecture diagram, `/ops`, `https://api.dakika.codewitheugene.top/health`.
* **Actions**. Show the diagram (student node, Dakika hub, tutor node, CKB testnet). Cut to the operator page with ticks, latency and channels. Show the health JSON with "0.10.1". Show a 6 second failure clip. The tutor's payment account is stopped, the student sees "Retrying this minute's payment", then "Paused. We could not complete this minute's payment. You are not being charged." Restart, tap Resume, payments continue.
* **Overlay**. Labels on the diagram. "One invoice per minute, confirmed Paid on the tutor's node". "Deposits are hold invoices, settled or released" (DR-021). "Dakika's fee is the hub's routing fee". "fnn 0.10.1".
* **Voice over**.
  * "Under the hood, every user has a Fiber node, and every payment routes through the Dakika hub on testnet, running fnn 0.10.1."
  * "Each minute is its own invoice, confirmed paid on the tutor's node before the counter moves. Deposits are hold invoices. Our fee is the hub's routing fee."
  * "Failures retry, then pause with a plain reason. Card and M-Pesa top ups, withdrawals and the dollar rate are simulated on testnet, and we label them everywhere."
* **Must show**. Fiber depth, failure and recovery, and the one sentence on what is mocked (FR-012, FR-013).

### Scene 8. Proof, business and team (3:55 to 4:25)

* **Shows**. Title cards with numbers from `11-evidence-snapshot.md`, one pilot quote with consent, the price comparison card, the roadmap line, the team.
* **Overlay**. "{n} real tutors, {n} sessions, {n} paid minutes, {x}% of minutes paid first time (testnet money)". "On a $15 lesson. Preply $10.05 to $12.30. Dakika $15.00, during the lesson." "Next. Licensed M-Pesa partner, stablecoin settlement, mainnet." Team names and roles.
* **Optional insert (cut first if long)**. 10 seconds of the embeddable room on a sample school page, only if 011 ships it, labelled "Developer preview".
* **Voice over**.
  * "During the hackathon, real tutors taught real students on Dakika, with test money."
  * "Dakika earns two and a half percent as the hub's fee. Next we add a licensed M-Pesa partner and move to mainnet."
  * "Dakika. Get paid by the minute while you teach."
* **Must show**. Market, practical usefulness and team. Every number matches the snapshot.

### End card (4:25 to 4:30)

Logo, live app URL, repository URL, and the full testnet banner from DR-037, "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value."

## Cut order if the edit runs past 4:45

1. Scene 8 optional insert.
2. Scene 7 failure clip trimmed to 4 seconds.
3. Scene 8 roadmap line.
4. Scene 2 share sheet.

Never cut. Scene 4 receipt lines, scene 5 pause, scene 6 deposit release, the mocked sentence in scene 7.

## Fallback cut (13 December)

One unedited take of scenes 2 to 7 in a single run, with a short title card for scene 1 and scene 8, voice over optional, captions optional. Uploaded unlisted the same day. It must still show demo speed labels, at least three paid minutes, a pause and the mocked sentence on a title card.

## Upload and link checks

| Check | Pass condition |
|---|---|
| Visibility | Unlisted |
| Title | "Dakika. Get paid by the minute while you teach (Fiber Network demo)" |
| Description | Two sentence summary, live app, repository tag, real versus mocked line, chapter timestamps per scene |
| Captions | Burned in visible. SRT uploaded and selectable |
| Logged out playback | Plays in a private window on a laptop and on a phone over mobile data |
| Quality | 1080p and 720p renditions available |
| Claims | No copyright claim shown in the platform's checks |
| Audience | Not made for kids, no age restriction |
| Embedding | Allowed |
| Backup | Same MP4 attached to the `v1.0.0-hackathon` release and plays from the release page for a judge account with read access (PD-02) |
