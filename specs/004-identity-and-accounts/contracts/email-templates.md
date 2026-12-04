# Email templates requested from 010 contract

010 owns rendering, sending, the sending domain, bounces and the daily budget (`010/contracts/email-templates.md` and `010/contracts/internal-service.md`). This file lists what 004 needs and how it calls 010. All are mandatory security emails, sent regardless of marketing choices, in plain language with no crypto words, and with a plain text part.

| 004 need | 010 function and template | Variables 004 passes | Status in 010 |
|---|---|---|---|
| Sign in code | `sendCode` purpose `sign_in`, template `code` | `sourceId` (SignInCode id), `toEmail`, `code`, `expiresAt`, `locale` | MVP |
| Email change code to the new address | `sendCode` purpose `email_change` | as above, plus `userId` | MVP |
| Deletion confirmation code | `sendCode` purpose `deletion` | as above, plus `userId` | MVP |
| Notice to the old address after an email change, and confirmation to the new one | Direct `sendSecurityNotice` kind `email_changed` (templates `email_changed_old`, `email_changed_new`), no domain event exists | `sourceId`, `userId`, `oldEmail`, `newEmail` | Hackathon scope in 010 (DR-031) |
| Deletion scheduled notice | Event driven. 010 consumes `account.deletion_scheduled` and sends template `account_deletion`. 004 makes no direct call (DR-030) | From the event, `user_id` and `scheduled_for`. 010 reads the address with `getEmailForNotification` | Hackathon scope in 010 (DR-031) |
| "This address already has an account" for an email change to a taken address | Direct `sendSecurityNotice` kind `email_change_address_taken` addressed to the new address, no domain event exists | `sourceId`, `toEmail` | Hackathon scope in 010 (DR-031) |

Agreed rules (from 010's contract, adopted here).

* Codes never appear in subjects or preview text. The subject is "Your Dakika sign in code" and the code is in the body only.
* Codes are never put in links or tracking parameters, and code emails have no buttons.
* No completion notice is sent after the deletion job runs, because the email address no longer exists by then.
* Demo accounts never receive email, since 010 suppresses `DEMO_EMAIL_DOMAIN` (DR-045).
* `sendCode` returns within 5 seconds. `unavailable` means 004 stores no usable code and returns `email_unavailable`. `suppressed` with reason `demo` is the expected result for demo accounts (013 hook).
* A repeat call with the same `sourceId` sends nothing, so retries are safe.
