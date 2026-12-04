# Email templates requested from 010 contract

010 owns rendering, sending, the sending domain, bounces and the daily budget. Waitlist emails are marketing consent emails. They are lower priority than 004's sign in codes when the daily budget is low (010 queues them).

| Template id | To | Subject | Body essentials | Variables | Headers |
|---|---|---|---|---|---|
| `waitlist_confirmation` | Signup email | "Confirm you want to hear from Dakika" | "Tap the button to confirm you want emails about Dakika, the way tutors get paid by the minute. If you didn't sign up, ignore this email and we won't contact you." One "Confirm" button linking to `/waitlist/confirm?token=...`. Link expiry in days | `confirm_url`, `days` | `List-Unsubscribe`, `List-Unsubscribe-Post` |
| `waitlist_update` (Later, for launch announcements) | Confirmed signups | Set per send | Announcement content written by the team, with the testnet and honesty rules of constitution III | `unsubscribe_url` | `List-Unsubscribe`, `List-Unsubscribe-Post` |

Rules for 010.

* Disable click and open tracking for these templates (the confirmation link must not be rewritten through a tracking domain).
* The unsubscribe URL and one click target come from 014's `ConsentService.unsubscribeUrl({ type: "waitlist_signup", id }, "marketing_email")` and point at 010's `/unsubscribe` route (DR-033).
* 015 checks 014's `isGranted` before asking 010 to send.
* `waitlist_confirmation` is in 010's hackathon scope (DR-031) and is defined in `010/contracts/email-templates.md`. `waitlist_update` is a Later request to 010.
* Never send waitlist email from staging or demo environments to real addresses. Addresses on the demo email domain are never emailed (DR-045).
* Plain text part required. No crypto words.
