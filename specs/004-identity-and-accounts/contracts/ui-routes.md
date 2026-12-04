# UI routes and screens contract

Routes owned by 004 in the master route map. Every screen works at 360 px wide, has 44 px touch targets, shows the testnet banner from 002 and the footer link to the demo status page. Copy lives in `client/messages/en.json`. Screen ids refer to `docs/6. features/03-screens-and-copy.md`.

## /signin (S2, email step)

| Item | Contract |
|---|---|
| Access | Anyone. A signed in person is redirected to `next` or their home |
| Query | `as=tutor` or `as=student` (role preselection), `next=/r/amina-math` (relative in app path only, otherwise ignored) |
| Heading | "Sign in or create your account" |
| Field | Label "Email". `type="email"`, `name="email"`, `autocomplete="username"`, `spellcheck="false"`, `enterkeyhint="send"`, `required` |
| Help text | "We'll email you a 6 digit code. No password needed." |
| Shared device | Checkbox "This is a shared or borrowed device". Help "We'll sign you out when you close the browser." |
| Typo hint | "Did you mean amina@gmail.com?" as a button that fills the field |
| Button | "Send code". Busy state "Sending..." and disabled while in flight |
| Errors | Shown under the field, linked with `aria-describedby`, `aria-invalid` synced with `:user-invalid`. Messages from the `error.code` table below |
| On success | Navigate to `/signin/verify?email=...&next=...&as=...` (the email in the query is the person's own and is never sent to analytics) |

## /signin/verify (S2, code step and new account step)

### Code step

| Item | Contract |
|---|---|
| Heading | "Check your email" |
| Status line | "We sent a code to amina@example.com." with a "Use a different email" link back to `/signin`. Announced in a polite live region |
| Hint above field | "Enter the 6 digit code. It works for 10 minutes. Check spam or Promotions if you don't see it." (the minutes value is rendered from `expires_in_seconds`) |
| Field | Label "Code". `type="text"`, `inputmode="numeric"`, `autocomplete="one-time-code"`, `pattern="\d{6}"`, `maxlength="6"`, `required`, monospace with letter spacing. Paste of "042 917" or "042-917" is accepted |
| Button | "Sign in" |
| Resend | "Send a new code" button, disabled with "Send a new code in 0:42" until `resend_available_at` |
| Lockout | "Too many wrong codes. Try again at 10:42." The field and buttons are disabled until then |
| Cookie check | After `signed_in`, the client calls `GET /app/me`. A `401` shows "Your browser is blocking the cookie Dakika needs to keep you signed in" with help |
| Focus | Moves to the code field on load and to the error summary after a failed submit |

### New account step (after `needs_signup`)

| Item | Contract |
|---|---|
| Heading | "Welcome to Dakika" |
| Role | Radio group "How will you use Dakika?" with "I teach" and "I'm a student or parent". Preselected from `as` or from a `/r` or `/b` `next` path |
| Name | Label "Your name". `autocomplete="name"`. Help "Shown to your students" or "Shown to your tutor" |
| Guardian | Students only. Checkbox "I'm paying for my child's lessons". When checked, field "Your child's first name" (required while checked, 40 characters, first name only per DR-035) and the line "Only a first name. We never ask for your child's surname, age or school." |
| Agreement | 014's `SignupAgreement` component ("Before you start", age attestation, Terms, privacy line, optional product updates and research choices), rendered below the fields above. It owns its copy and its error messages |
| Button | "Create my account" (part of the component's form) |
| On success | Tutor to `/tutor/setup` (005). Student to `next` or `/wallet` (006) |

### Error copy by code

| code | Message |
|---|---|
| invalid_email | Enter an email address like name@example.com. |
| resend_too_soon | You can ask for a new code in {n} seconds. |
| code_requests_exceeded | Please wait {n} minutes before asking for another code. |
| email_locked | Too many wrong codes. Try again at {time}. |
| email_unavailable | We cannot send codes right now. Please try again in a few minutes. |
| code_invalid | That code is not right. You have {n} tries left. |
| code_expired | This code has expired. Send a new code. |
| signup_token_invalid | That took a little too long. Enter your email again to get a new code. |
| account_suspended | This account is paused. Contact support at the help page. |
| ip_rate_limited | Too many attempts from this network. Please wait a few minutes. |
| bounce (from 010) | We could not deliver to this address. Check it and try again. |

## /account

| Section | Contract |
|---|---|
| Access | Signed in, any role. Otherwise redirect to `/signin?next=/account` |
| Your details | Name, email (with "Change email"), display currency select "Show amounts in" (USD, KES) with the demo rate note from 006, time zone select (searchable native `<select>` grouped by region, current zone first), language select (English only in the MVP) |
| Save | "Save changes", confirmation "Saved" in the live region |
| Change email | Inline form for the new address, then a code field with the same rules as `/signin/verify`. Success "Your email is now amina.new@example.com. We signed you out on other devices." |
| Child's lessons | Students only. The guardian checkbox and name as in sign up |
| Developer access | 014's API Terms checkbox "I agree to the API Terms" linking to `/legal/api-terms`, then the "Turn on developer access" button, disabled until ticked (DR-034). When on "Developer access is on" and a link to `/developers/keys` |
| Sign out | "Sign out" button |
| Sign out everywhere | Button opens a native `<dialog>` "Sign out on all devices? You'll need a new code on each device, including this one." with "Sign out everywhere" and "Cancel". Hidden for demo accounts with the shared demo note instead |
| Notifications | Link to `/account/notifications` (010) |
| Privacy | Link to `/account/privacy` |

## /account/privacy (sections owned by 004)

014 owns the consent sections of this page and 010 the notification preferences link. 004 owns these two sections.

| Section | Contract |
|---|---|
| Download your data | "Download my data" button. Help "A file with everything Dakika holds about you." When rate limited "You can download again after {time}." |
| Delete your account | Shows blockers from `GET /app/account/deletion` as a list with links to fix them. When none, "Delete my account" opens a `<dialog>` explaining what is erased and what is kept ("We keep payment records for {years} years because the law requires it, without your name or email.", where `{years}` is `RECORD_RETENTION_YEARS`) and, when `testnet_balance_forfeit` is true, the warning "You still have testnet money in your balance. It is demo money with no value and it will be removed when your account is deleted." with a required checkbox "I understand" (DR-036) Then the code step and the confirmation "Your account will be deleted on {date}. Sign in before then to keep it." |
| Scheduled state | When signed in during the grace period, every page shows a banner "Your account will be deleted on {date}" with "Keep my account" |

## /ops (gate only)

`client/app/(ops)/layout.tsx` calls `GET /app/me`. Non operators see "You do not have access" with a link home and no ops data is fetched. 012 owns everything inside.
