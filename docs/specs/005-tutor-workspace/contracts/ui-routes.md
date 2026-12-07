# UI routes, screens and copy: Tutor workspace

Screen ids from `docs/6. features/03-screens-and-copy.md`. All strings go into `client/messages/en.json` under `tutor.*` keys (next-intl, DR-055). `{}` marks a variable. Money variables are formatted by `client/lib/money.ts`, the wrapper over 006's shared formatter (DR-010), in the viewer's display currency, with the "Demo rate" label on testnet.

## Routes

| Route | Screen | Access | Notes |
|---|---|---|---|
| `/tutor/setup` | S3 Tutor setup wizard | Tutor without a published profile. Published tutors are redirected to `/tutor` | Step in the URL hash (`#step-2`) so back and forward work. Draft restored from the server |
| `/tutor` | S4 Tutor home | Tutor with a published profile. Others redirected to `/tutor/setup` | Default landing route for tutors after sign in (004) |
| `/tutor/profile` | Profile edit | Tutor with a published profile | New route, requested addition to the route map. Sections Profile, Rate, Link name, Bookings and policy |
| `/tutor/students` | Students list | Tutor with a published profile | US8 |
| `/r/[slug]`, `/b/[slug]` | S5 Tutor card | Public | Pages owned by 007 and 008. They render `TutorCard` from this feature. Previous slugs redirect with a permanent redirect |

Students and operators visiting `/tutor/*` see "This account is set up for learning. Tutor accounts use a separate email for now" with a link to `/account`.

## S3 Tutor setup wizard

Progress shown as "Step {n} of 4" in text plus a native `<progress max="4" value="{n}">`.

| Step | Heading | Fields | Primary action | Secondary |
|---|---|---|---|---|
| 1 | What should students call you? | Display name (help text "This is shown on your room link"), Subjects (up to 3, help "Pick the first one you teach most") | Continue | |
| 2 | Set your rate | Rate unit radio "Per minute" or "Per hour", amount, live line "That is {per minute} a minute, {per hour} an hour", display currency radio USD or KES, bounds line "On the testnet demo, rates are between {min} and {max} a minute" | Continue | Back |
| 3 | Tell students about you | Bio (counter "{n} of 280"), Languages, Time zone (prefilled), avatar shows initials and "Photo upload is coming soon" | Continue | Skip for now, Back |
| 4 | Check your room card | Live `TutorCard` preview, summary list with edit links | Create my room | Back |

Validation messages (shown after interaction, announced, field gets `aria-invalid`).

| Code | Message |
|---|---|
| `name_invalid` | Use 2 to 40 characters, including at least one letter. |
| `subjects_invalid` | Choose between 1 and 3 subjects. |
| `rate_out_of_range` | On the testnet demo, rates are between {min} and {max} a minute. |
| `bio_too_long` | Keep your bio to 280 characters. |
| `bio_has_link` | Links are not allowed in your bio. Students reach you through your room link. |
| `time_zone_invalid` | Choose a time zone from the list. |

After "Create my room" the same page shows the completion state.

- Heading. Your room is ready to share.
- Room link card with `ShareKit`. Booking link card with `ShareKit`.
- `ReadinessStatus` beneath the links.
- Button "Go to my home" to `/tutor`.

## ReadinessStatus copy (FR-021)

| 006 state | Icon (lucide) | Text |
|---|---|---|
| `provisioning`, `activating` | `loader-circle` plus indeterminate `<progress>` | Getting your payments ready. This usually takes a minute or two. |
| `ready` | `circle-check` | Ready to get paid. |
| `low_capacity` | `circle-check` | Ready to get paid. We are topping up your payment account in the background. |
| `delayed`, `action_needed`, `not_started` | `clock` | We are still setting up your payment account. You can share your links now, and sessions will start once it is ready. |

The text node sits in a `role="status"` region so a change is announced once. The icon is decorative (`aria-hidden`).

## ShareKit component

Rendered once per link (room, booking).

| Control | Label | Behaviour |
|---|---|---|
| Link text | `{url}` | Selectable, wraps on small screens |
| Copy | Copy link (visible text, `aria-label` "Copy room link" or "Copy booking link") | `command="--copy"` with a sibling `role="status"` bubble. "Copied" or "Copy failed. Press and hold the link to copy it" |
| WhatsApp | Share on WhatsApp | Opens `whatsapp_*_url` in a new tab |
| Native share | Share | Shown only when `navigator.canShare({ title, text, url })` is true |
| QR | Show QR code | Expands a `<details>` with the SVG QR, the URL as text, and "Download QR code" (SVG download, PNG via canvas when supported) |
| Email signature | Email signature | `<details>` with a preview and two copy buttons "Copy for email" (rich) and "Copy as plain text". Should scope |

Messages (no colons in product copy).

- Room message. Hi, this is my Dakika room for live lessons with {name}. You only pay for the minutes you get. {room_url}
- Booking message. Hi, you can book a lesson with {name} here. A small deposit holds your time and pays for your first 10 minutes. {booking_url}
- Native share title. Lessons with {name} on Dakika
- Email signature (plain). {name} · {primary subject} tutor · Book a lesson at {booking_url}
- Email signature (rich). Same text, with `Book a lesson` as the link text.

The booking message refers to the deposit minutes through `DEPOSIT_MINUTES`.

## S5 TutorCard

Container query layout (`@container`) so the same component fits the room page, booking page and wizard preview.

| Element | Content |
|---|---|
| Avatar | Initials (up to 2 letters) on the seeded background, or photo when US9 ships. `alt` is empty because the name is adjacent |
| Name | `{display_name}`, with a "Demo tutor" badge when `is_demo` |
| Subjects | Comma separated, primary first |
| Rate | "{per minute} a minute" large, "{per hour} an hour" small, "Demo rate" label linked to `/demo-status` on testnet |
| Languages | "Teaches in {languages}" |
| Bio | Plain text, line breaks preserved |
| Promise line | You only pay for the minutes you get. If the call drops, the meter stops. |
| Not ready note | {name} is finishing setting up payments. Lessons can start once that is done. |
| Bookings paused note (booking page) | {name} is not taking bookings right now. |
| Currency toggle | USD or KES radio pair, remembered for the visit |

Not found page copy. We could not find that tutor. Check the link with the person who sent it. Button "Go to Dakika home".

## S4 Tutor home

Panel order on mobile (single column) and two columns from 768 px.

| Panel | Content | Empty state | Error state |
|---|---|---|---|
| Readiness | `ReadinessStatus` | n/a | Hidden error falls back to the "still setting up" copy |
| Your links | Room and booking `ShareKit` (collapsed QR and signature) | n/a | n/a |
| Earned today | "{amount} today" and "You keep 100 percent of your rate" small print | "Nothing yet today. Share your room link to start a lesson." | We could not load this right now. Try again |
| Balance | "{withdrawable} available to withdraw", button "Withdraw to M-Pesa" to `/wallet/withdraw`, testnet label | "Your earnings will appear here after your first lesson." | Same |
| Upcoming bookings | List of name, local start time, duration, "Deposit held" | "No bookings in the next 12 hours. Send your booking link to a student." | Same |
| Recent sessions | Five rows of name, date, minutes, received, "Receipt" link | "Your lessons will appear here." | Same |

Every "Try again" is a button that refetches only that panel.

## Profile edit (`/tutor/profile`)

Same fields and messages as the wizard, grouped by section, each with its own "Save changes" button.

- Rate section note. Lessons already running or booked keep their rate.
- Link name section, when available. "You can change your link name once. Your old link will keep working." Field with live availability ("Available" or "Taken. Try {suggestion}"). Confirmation dialog (native `<dialog>`) "Change your link to {new}? You cannot change it again."
- Link name section, after the change. "Your link name is {slug}. Old links to {previous} still work."
- Bookings section. Switch "Taking bookings". Window "From {start} to {end} every day ({time zone})". Policy radio "If a student cancels late, the deposit goes to me" or "If a student cancels late, refund the student", with the sentence "Late means less than {LATE_CANCEL_WINDOW_HOURS} hours before the lesson."
- Conflict message. This profile changed in another tab. Reload to see the latest.

## Students list (`/tutor/students`)

Table on wide screens, stacked cards under 600 px. Columns Student, Lessons, Minutes, Received, Last lesson, Next booking. "Missed {n}" note in words. "Show more" button for the next page. Empty state "Students you teach will appear here after your first lesson."

## Accessibility notes

- One `<h1>` per page. Wizard step headings are `<h2>` inside one form per step with `aria-labelledby`.
- Focus moves to the step heading on step change and to the first invalid field on a failed submit.
- Readiness and copy confirmations use `role="status"`. Nothing uses `aria-live="assertive"`.
- Touch targets at least 44 px. Text resizable to 200 percent without horizontal scroll at 360 px.
