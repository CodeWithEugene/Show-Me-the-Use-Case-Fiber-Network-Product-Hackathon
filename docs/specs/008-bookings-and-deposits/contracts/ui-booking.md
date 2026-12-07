# UI contract for Bookings and deposits

Routes from the client route map in `docs/specs/README.md`. All copy below goes into `client/messages/en.json` (next-intl, DR-055) under `booking.*` and `deposit.*` keys and matches `docs/6. features/03-screens-and-copy.md`. No crypto vocabulary. Amounts are formatted only by `client/lib/money.ts` with the "Demo rate" label on testnet. Times are formatted with `Intl.DateTimeFormat` in the viewer's zone.

## Routes

| Route | Screen | Auth | Rendering |
|---|---|---|---|
| `/b/[slug]` | S7 Book (with S5 tutor card) | Public, sign in at submit | Server component for the tutor card and first paint, client component for the form |
| `/bookings` | Bookings list | Tutor or student | Client, TanStack Query |
| `/bookings/[bkg_id]` | Booking detail | Participant | Client, TanStack Query, polls every 2 seconds while `deposit.state` is `holding` or `updating`, every 30 seconds otherwise |

Tutor home (S4, owned by 005) embeds `UpcomingBookings`, which renders the first five items of `GET /app/bookings?scope=upcoming`.

## S7 Book, structure

1. Tutor card (005 component) with the testnet banner from 006 when on testnet.
2. `<form method="post" aria-labelledby="book-heading">`
   * `<h1 id="book-heading">` "Book a lesson with {tutor}"
   * `<fieldset>` with `<legend>` "How long" and five radio buttons (20, 30, 45, 60, 90 minutes), default 45.
   * `<label for="start">` "Start time" and `<select id="start" name="start_at" required>` with one `<optgroup label="Today, Wednesday 9 December">` per local day. Option text "2:00 pm" in the viewer's zone. When zones differ, a hint below the select reads "That is {time} for {tutor} ({zone})".
   * Estimate block, live as choices change. "About {total} for {n} minutes, including Dakika's fee." and "{rate} a minute."
   * Deposit block. Heading "Deposit" and the policy text below.
   * Cancellation line with the tutor's policy.
   * Submit `<button type="submit">` "Book and hold deposit".
3. Holding state replaces the button with a `<progress>` (indeterminate) and "Holding your deposit. This usually takes a few seconds."
4. Result panel, focus moves to its heading.

Demo bookings show the "Demo speed" label next to the start time select.

## S7 Book, copy

| Key | Text |
|---|---|
| `booking.title` | Book a lesson with {tutor} |
| `booking.duration.legend` | How long |
| `booking.duration.option` | {n} minutes |
| `booking.start.label` | Start time |
| `booking.start.otherZone` | That is {time} for {tutor} ({zone}). |
| `booking.start.empty` | {tutor} has no free times in the next {hours} hours. Try again later or start a session now from their room. |
| `booking.estimate` | About {total} for {n} minutes, including Dakika's fee. |
| `booking.rate` | {rate} a minute. |
| `deposit.policy` | We hold a 10 minute deposit of {amount}. If you both stay 10 minutes, it pays for those minutes. If the lesson ends sooner, it comes back and you only pay for the minutes you had. It only goes to {tutor} without a lesson if you miss the session, and comes straight back to you if {tutor} does not join. |
| `deposit.feeNote` | Dakika's fee of {fee} is added only if the deposit is used. |
| `booking.cancelPolicy.depositToTutor` | Free to cancel until {time}. After that, the deposit goes to {tutor}. |
| `booking.cancelPolicy.refund` | Free to cancel any time before the lesson. |
| `booking.submit` | Book and hold deposit |
| `booking.signInToBook` | Sign in to book |
| `deposit.holding` | Holding your deposit. This usually takes a few seconds. |
| `booking.confirmed` | Deposit held. See you at {time}. |
| `booking.confirmed.next` | Join from this link at the start time. We will remind you before the lesson. |
| `booking.addToCalendar` | Add to calendar |
| `booking.copyRoomLink` | Copy room link |
| `booking.copied` | Copied |
| `deposit.notHeld` | We could not hold your deposit, so the booking was not made. Nothing was taken from your balance. |
| `booking.error.insufficient` | You need {amount} in your balance to hold the deposit. |
| `booking.error.insufficient.action` | Add money |
| `booking.error.slotTaken` | That time was just booked. Please pick another. |
| `booking.error.slotGone` | That time is no longer available. |
| `booking.error.depositChanged` | {tutor} changed their rate. The deposit is now {amount}. Please check and confirm again. |
| `booking.error.tutorNotReady` | {tutor} is still setting up payments. Booking opens once they are ready. |
| `booking.error.tutorUnreachable` | We could not reach {tutor}'s payment account. Nothing was taken. Please try again in a few minutes. |
| `booking.error.bookingsPaused` | {tutor} is not taking bookings right now. |
| `booking.error.ownProfile` | You cannot book yourself. |
| `booking.error.tooMany` | You already have 3 upcoming bookings. Finish or cancel one to book another. |
| `booking.error.notStudent` | Booking is for student accounts. Sign in with your student account to book. |
| `booking.error.demoRealTutor` | Demo accounts can only book demo tutors. |
| `booking.demoSpeed` | Demo speed |

## Deposit states (booking list, detail and tutor home)

Each state shows an icon (lucide) and words. Colour is never the only signal.

| `deposit.state` and `outcome` | Icon | Student sees | Tutor sees |
|---|---|---|---|
| `holding` | `loader` | Holding your deposit | Waiting for the deposit |
| `held` | `lock` | Deposit held. It pays for your first 10 minutes. | Deposit held. You are protected if {student} does not come. |
| `updating` | `refresh-cw` | Updating your deposit | Updating the deposit |
| `used_for_lesson` (`minute_10`) | `check-circle` | Your deposit paid for your first 10 minutes. | The deposit paid for the first 10 minutes. |
| `returned` (`ended_early`) | `undo-2` | The lesson ended before 10 minutes, so your deposit was released and you paid only for the {n} minutes you had. | The lesson ended before 10 minutes. {student} paid for the {n} minutes you taught. |
| `paid_to_tutor` (`student_no_show`) | `user-x` | You missed your session with {tutor}. Your deposit went to {tutor}. | {student} missed the session. You received the {amount} deposit. |
| `returned` (`tutor_no_show`) | `undo-2` | {tutor} did not join. Your deposit has been released back to you. | You missed a booked session with {student}. Their deposit was returned. |
| `returned` (`neither_present`) | `undo-2` | You and {tutor} both missed the session. Your deposit was released back to you. | Neither of you joined, so the deposit was released back to {student}. |
| `returned` (`not_started`) | `undo-2` | The lesson did not start, so your deposit was released back to you. | The lesson did not start, so {student}'s deposit was released. |
| `returned` (`cancelled_in_time`) | `undo-2` | Booking cancelled. Your deposit was released back to you. | {student} cancelled. Their deposit was released. |
| `paid_to_tutor` (`cancelled_late`) | `clock-alert` | You cancelled less than {window} hours before the lesson, so your deposit went to {tutor}, as their policy says. | {student} cancelled late. You received the {amount} deposit. |
| `returned` (`cancelled_late`) | `undo-2` | Booking cancelled. Your deposit was released back to you. | {student} cancelled late. Your policy returns their deposit. |
| `returned` (`tutor_cancelled`) | `undo-2` | {tutor} cancelled the lesson. Your deposit was released back to you. | You cancelled the lesson. {student}'s deposit was released. |
| `returned` (`safety_release`) | `shield-check` | We released your deposit back to you because the lesson did not go ahead in time. | The lesson with {student} did not go ahead in time, so their deposit was released. |
| `returned` (`hold_lost`) | `info` | Your deposit is no longer held and is back in your balance. | The deposit for this lesson is no longer held. Our team has been told. |
| `not_held` | `x-circle` | We could not hold your deposit, so the booking was not made. Nothing was taken from your balance. | Not shown to tutors |

Detail pages also show "Payment reference" with the reference shortened to its first 10 and last 6 characters, a copy button, and a link to verify it (009) once the deposit is settled or released.

## Booking status labels

| `status` | Label |
|---|---|
| `requested` | Booking |
| `confirmed` | Booked |
| `completed` | Lesson done |
| `student_no_show` | Student did not attend |
| `tutor_no_show` | Tutor did not attend |
| `missed` | Lesson did not happen |
| `cancelled` | Cancelled |
| `failed` | Not booked |

## Cancel dialog

Native `<dialog>` opened with `command="show-modal"`, `aria-labelledby` its `<h1>`.

| Key | Text |
|---|---|
| `booking.cancel.open` | Cancel booking |
| `booking.cancel.title` | Cancel this lesson? |
| `booking.cancel.returned` | If you cancel now, your deposit comes back to you. |
| `booking.cancel.toTutor` | If you cancel now, your {amount} deposit goes to {tutor}, as their policy says. |
| `booking.cancel.tutor` | {student}'s deposit will be released back to them. |
| `booking.cancel.keep` | Keep booking (autofocus) |
| `booking.cancel.confirm` | Cancel lesson |
| `booking.cancel.changed` | The free cancellation time has just passed. If you cancel now, your {amount} deposit goes to {tutor}. |
| `booking.cancel.started` | This lesson has started. End the session instead. |

## Room page hint (007 renders, 008 supplies)

When a student opens the room of a tutor they have an open booking with, the waiting room shows "This session will use your booking for {time}. Your deposit covers the first 10 minutes."

## Accessibility

* One polite live region per page announces deposit state changes once, using the student or tutor text above.
* Every control is a native element with a visible label. Touch targets at least 44 px. Works at 360 px with no horizontal scroll.
* Focus moves to the result heading after submit, and to the first invalid field on a validation error.
