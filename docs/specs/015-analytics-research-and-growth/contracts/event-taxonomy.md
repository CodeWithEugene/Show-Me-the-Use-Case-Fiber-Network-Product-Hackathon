# Event taxonomy contract

The single list of analytics event names. Adding or changing an event means changing this file first. Owners emit client events through `track()` in `client/lib/analytics.ts` and server facts through domain events consumed by `server/src/growth/facts.ts`.

## Naming rules

* Lowercase words joined by underscores, object first then past tense action, for example `cta_clicked`, `booking_created`.
* Server facts reuse the master map domain event name with the dot replaced by an underscore (`session.ended` becomes `session_ended`). Facts are written only from domain events consumed internally (DR-030, DR-044), never from direct calls. Payload field names follow the owner, including `start_at` for booking times and `reason` values from DR-022.
* Properties are enumerations, booleans or small integers. No free text, no amounts, no ids in client events.

## Global privacy rules (apply to every event)

| Rule | Enforcement |
|---|---|
| No email, name, phone, slug, prefixed id, payment reference, amount, query string or fragment in client events | `track()` allow lists, route pattern rewrite, Playwright network assertion |
| Addresses are route patterns | `toRoutePattern()` |
| Referrer is a domain only | `referrerDomain()` |
| Campaign values come from the allow list below | Unknown values become `other` |
| No request at all with Do Not Track, Global Privacy Control or opt out | Checked before the script loads |
| Every client event carries `audience` (`public`, `demo`, `internal`, `operator`) | Read from `GET /app/me` when signed in, `public` otherwise |

Campaign allow list for `utm_source`. `whatsapp`, `facebook`, `tiktok`, `youtube`, `x`, `linkedin`, `telegram`, `email`, `ckb_community`, `university`, `talk_nervos`, `ckboost`, `other`. `utm_medium` and `utm_campaign` are dropped in the MVP.

## Shared property values

| Property | Values |
|---|---|
| `role` | `tutor`, `student` |
| `intent` | `tutor`, `student`, `none` |
| `entry` | `home`, `tutors_page`, `students_page`, `room_link`, `booking_link`, `developers`, `waitlist_email`, `direct` |
| `minutes_band` | `0`, `1_10`, `11_30`, `31_60`, `60_plus` |
| `booked` | `true`, `false` |
| `demo_speed` | `true`, `false` |

## Client events (sent to Umami)

### Marketing funnel (owner 003, waitlist parts 015)

| Event | Trigger | Allowed properties |
|---|---|---|
| page view | Every page load and App Router navigation, sent by `Analytics.tsx` | url pattern, referrer domain, `utm_source` (marketing pages only) |
| `cta_clicked` | A primary call to action is pressed | `cta` (`i_teach`, `im_student`, `join_waitlist`, `try_demo`, `read_docs`, `watch_video`, `see_pricing`, `talk_to_us`), `placement` (`hero`, `header`, `section`, `pricing`, `footer`) |
| `outbound_link_clicked` | A link to another site is pressed | `target` (`github`, `demo_video`, `ckboost`, `fiber_docs`, `community`, `status_page`, the public health and status link) |
| `fee_calculator_used` | The fee calculator on `/` or `/pricing` shows a result after a change, sent once per page view | `currency` (`KES`, `USD`) |
| `help_article_rated` | "Was this helpful" answered on `/help/[slug]`. 015 owned instrumentation of a 003 page, Later until 003 adds the control | `helpful` (`yes`, `no`) |
| `waitlist_submitted` | Waitlist form accepted by the API | `interest`, `placement` |
| `waitlist_confirmed` | Confirm button succeeded on `/waitlist/confirm` | none |

### Sign up (owner 004)

| Event | Trigger | Allowed properties |
|---|---|---|
| `signin_started` | `/app/auth/start` accepted | `intent`, `entry` |
| `signin_code_resent` | Resend accepted | none |
| `signin_failed` | Verify or start refused | `reason` (`code_invalid`, `code_expired`, `locked`, `rate_limited`, `email_unavailable`, `cookie_blocked`) |
| `signin_completed` | Verify returned `signed_in` | `is_new_account` (`false`) |
| `signup_completed` | Signup returned `201` | `role`, `pays_for_minor` |

### Activation (owner 005, 006)

| Event | Trigger | Allowed properties |
|---|---|---|
| `tutor_setup_completed` | "Create my room" succeeded on `/tutor/setup` | `rate_entry` (`per_hour`, `per_minute`), `currency` (`USD`, `KES`) |
| `share_link_clicked` | A share button on the tutor home or share kit | `link` (`room`, `booking`), `channel` (`whatsapp`, `copy`, `native_share`) |
| `topup_started` | "Add money" confirmed | `amount_choice` (`chip_1`, `chip_2`, `chip_3`, `custom`) |

### Sessions and payments (owner 007, 009, 006)

| Event | Trigger | Allowed properties |
|---|---|---|
| `waiting_room_opened` | `/r/[slug]` waiting room rendered for a signed in person | `role`, `booked` |
| `session_start_clicked` | Student pressed "Start session" | `cap_choice` (`suggested`, `custom`) |
| `cap_extended` | Student approved a higher cap | `choice` (`plus_5`, `plus_10`, `custom`) |
| `session_end_clicked` | Either person pressed "End session" | `role` |
| `receipt_viewed` | `/receipts/[ses_id]` rendered | `role` |
| `receipt_downloaded` | Download pressed | `format` (`csv`, `pdf`) |
| `withdraw_started` | "Withdraw to M-Pesa" confirmed | none |

### Bookings (owner 008)

| Event | Trigger | Allowed properties |
|---|---|---|
| `booking_started` | A time and duration selected on `/b/[slug]` | `duration_band` (`under_30`, `30_59`, `60_plus`) |
| `booking_confirm_clicked` | "Book and hold deposit" pressed | none |
| `booking_cancel_clicked` | Cancel confirmed | `role` |

### Developer portal (owner 011)

| Event | Trigger | Allowed properties |
|---|---|---|
| `developer_access_enabled` | Developer access turned on (004 endpoint) | none |
| `docs_search_used` | Search submitted in the docs portal | `has_results` (`true`, `false`) |
| `code_sample_copied` | Copy pressed on a code block | `language` (`curl`, `javascript`, `typescript`, `python`, `other`) |
| `embed_snippet_copied` | Embed snippet copied on `/developers/embed` | none |

### Demo and judges (owner 013)

| Event | Trigger | Allowed properties |
|---|---|---|
| `demo_guide_opened` | `/demo-status` or `/demo` rendered | none |
| `demo_signin_copied` | Demo email or code copied | `account` (`tutor`, `student`) |

## Server facts (Dakika database only)

| Fact | Source domain event | Owner | Stored properties |
|---|---|---|---|
| `account_created` | `account.created` | 004 | `role`, `pays_for_minor` |
| `tutor_ready` | `tutor.ready` | 006 | none |
| `topup_completed` | `topup.completed` | 006 | none |
| `withdrawal_completed` | `withdrawal.completed` | 006 | none |
| `session_started` | `session.started` | 007 | `booked`, `demo_speed` |
| `session_paused` | `session.paused` | 007 | `reason`, exactly 007's seven pause reasons (`presence_lost`, `cap_reached`, `low_balance`, `payment_failed`, `preflight_failed`, `service_interrupted`, `operator`) |
| `session_ended` | `session.ended` | 007 | `reason` (the 007 end reasons), `minutes_band`, `booked`, `paid` (`true` when at least one paid minute or a settled deposit) |
| `booking_created` | `booking.created` | 008 | none |
| `booking_cancelled` | `booking.cancelled` | 008 | `cancelled_by` (`tutor`, `student`) from the event payload. Whether it was in time is read from the matching deposit fact's `reason` |
| `deposit_settled` | `deposit.settled` | 008 | `reason` (`minute_10`, `student_no_show`, `cancelled_late`), DR-022 |
| `deposit_released` | `deposit.released` | 008 | `reason` (`tutor_no_show`, `neither_present`, `not_started`, `cancelled_in_time`, `tutor_cancelled`, `ended_early`, `hold_lost`, `safety_release`), DR-022 |
| `receipt_ready` | `receipt.ready` | 009 | none |
| `tutor_activated` | derived from `session_ended` | 015 | none (`user_id` is the tutor, `counterpart_user_id` the student) |
| `waitlist_confirmed` | waitlist confirm | 015 | `interest` |
| `waitlist_converted` | `account.created` matching a waitlist email | 015 | `role` |
| `api_key_created` | 011 internal event `api_key.created` (never a webhook, DR-044) | 011 | `mode` (`test`) |
| `webhook_endpoint_created` | 011 internal event `webhook_endpoint.created` (never a webhook, DR-044) | 011 | none |
| `first_api_call` | 011 internal event `developer.first_api_call`, once per account (never a webhook, DR-044) | 011 | none |

## Funnels (aggregate step counts per week)

| Funnel | Steps |
|---|---|
| Tutor acquisition | page view of `/` or `/tutors` → `cta_clicked` `i_teach` → `signin_started` intent `tutor` → `signup_completed` role `tutor` → `tutor_setup_completed` → fact `tutor_ready` → `share_link_clicked` → fact `session_ended` with `paid` → fact `tutor_activated` |
| Student | page view `/r/[slug]` or `/b/[slug]` → `signin_started` entry `room_link` or `booking_link` → `signup_completed` role `student` → fact `topup_completed` → fact `session_started` → fact `session_ended` with `paid` |
| Booking | page view `/b/[slug]` → `booking_started` → `booking_confirm_clicked` → fact `booking_created` → fact `deposit_settled` or `deposit_released` |
| Developer | page view `/developers` → `developer_access_enabled` → fact `api_key_created` → fact `first_api_call` |
| Waitlist | page view `/waitlist` → `waitlist_submitted` → fact `waitlist_confirmed` → fact `waitlist_converted` |

Client steps come from Umami, server steps from `analytics_events`. They are compared as counts per week, never joined per person.
