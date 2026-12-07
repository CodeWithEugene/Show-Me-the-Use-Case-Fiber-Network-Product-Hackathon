# Contract: Screens, components and copy

**Owner**: 014 | **Client paths**: `client/app/(marketing)/legal/`, `client/app/(marketing)/report/`, `client/app/(app)/account/privacy/`, `client/components/legal/`, `client/lib/legal/`. The `/unsubscribe` page belongs to 010 (DR-033)

All copy lives in `client/messages/en.json` under the `legal.*` keys (next-intl, DR-055) and follows the glossary. No banned crypto word (channel, node, invoice, wallet, token, hash) appears in any string here. All forms are native `form` elements with visible labels, `required` where required, help text through `aria-describedby`, and errors shown only after interaction (Modern Web Guidance `forms` and `accessible-error-announcement`). Touch targets are at least 44 px. Every state is in words and icons, never colour alone.

## 1. `SignupAgreement` component (rendered by 004 on `/signin/verify` for a new email)

Heading "Before you start".

| Element | Type | Copy | Required |
|---|---|---|---|
| Testnet line | Note with icon | "Dakika is a testnet demo. No real money moves." with link "What this means" to `/legal/testnet-demo` | Shown |
| Age | Checkbox `name="age_attestation" value="adult_18_plus"` | "I am 18 or older." Help text "Under 18? A parent or guardian can create the account and join sessions with you." | Yes |
| Terms | Checkbox `name="agree_to_terms"` | "I agree to the Terms of Service, which include the Acceptable Use, Deposits and Refunds, Safeguarding and Testnet Demo policies." Each name is a link opening in the same tab after the form state is kept, or in a new tab with `rel="noopener"` | Yes |
| Privacy line | Text | "We use your email, name and session details to run Dakika. Read the Privacy Notice and Cookie Notice." | Shown |
| Optional consents | `fieldset` with `legend` "Optional" | "Send me product updates by email, including when real money is live." and "Invite me to help improve Dakika through short interviews or surveys." Both unticked | No |
| Submit | `button type="submit"` | "Create my account" | |

Hidden inputs carry the versions from `GET /app/legal/policies` loaded with the page. Errors.

| Error | Message |
|---|---|
| `age_attestation_required` | "Please confirm you are 18 or older. If you are under 18, ask a parent or guardian to create the account." |
| `terms_agreement_required` | "Please agree to the Terms of Service to continue." |
| `policy_version_stale` | "Our terms changed a moment ago. Please review the updated version." The component reloads versions and clears the Terms checkbox |
| Network failure | "We could not create your account. Check your connection and try again." Submit stays enabled, double submission is safe |

Parents. When a student account states it pays for a learner under 18, 004 asks for the learner's first name only (DR-035). This component adds no child fields.

## 1a. `ApiTermsAgreement` component (rendered by 004 where developer access is turned on, DR-034)

| Element | Type | Copy | Required |
|---|---|---|---|
| Terms | Checkbox `name="agree_to_api_terms"` | "I agree to the API Terms." with a link to `/legal/api-terms` | Yes |
| Testnet line | Note with icon | "Test keys move test money only. Nothing here has real value." | Shown |

Hidden input carries the API Terms version from `GET /app/legal/policies`. Errors `api_terms_agreement_required` ("Please agree to the API Terms to turn on developer access.") and `policy_version_stale` (same message and reload as section 1).

## 2. Legal pages

Structure per `policy-pages.md`. The footer component (owned by 002 or 003) MUST include "Legal" (`/legal`), "Privacy" (`/legal/privacy`), "Terms" (`/legal/terms`), "Report a problem" (`/report`) and "What is real in this demo" (`/demo-status`) on every page.

## 3. `/report` (Report a problem)

Opens from the footer, the live session controls (007), the session summary (007), receipts (009), the booking detail (008) and the tutor card (005), with query parameters `session`, `booking` or `tutor` holding public ids only.

| Step | Content |
|---|---|
| Intro | `h1` "Report a problem". "Tell us what happened. We read every report. The person you report is not told who reported them." |
| Context | When a context id is present, a read only line "About your session with {display name} on {date}" or "About {tutor display name}". A link "Not about this? Remove" clears it |
| Category | `fieldset` `legend` "What is it about?" radio list, in this order. "A child may be at risk" (`child_safety`). "Someone is in danger now" (`immediate_danger`). "Harassment or abuse" (`harassment`). "Inappropriate content or behaviour" (`inappropriate_content`). "Fraud or a scam" (`fraud_or_scam`). "Someone is pretending to be someone else" (`impersonation`). "My account was used without me" (`account_compromised`). "A problem with a payment or deposit" (`payment_problem`). "A privacy concern" (`privacy_concern`). "Something else" (`other`) |
| Emergency guidance | Shown when `child_safety` or `immediate_danger` is chosen, before the description. "If anyone is in immediate danger, contact emergency services now. In Kenya call 999 or 112. Childline Kenya is 116, free. Outside Kenya, call your local emergency number. You can still send this report." |
| Payment note | Shown for `payment_problem`. "Paid minutes are final. We will check your receipt and presence records. See the Deposits and Refunds Policy." |
| Description | `textarea` 20 to 5,000 characters, label "What happened?", help "Include times if you can. Do not include passwords or codes." Live character count announced politely at most every 500 characters |
| Contact | Signed out only. Email input, label "Your email (optional)", help "So we can reply. Leave empty to stay anonymous." `autocomplete="email"` |
| Honeypot | Visually hidden input `name="website"`, `tabindex="-1"`, `autocomplete="off"`, `aria-hidden="true"` |
| Submit | "Send report" |
| Confirmation | "Thank you. Your reference is {rpt_id}." "We will respond by {date and time in your time zone}." "{contact address} for anything to add." Signed in users also get "See your reports" linking to `/account/privacy#reports` |
| Rate limited | "You have sent several reports in the last hour. Please wait before sending another. If someone is in danger, contact emergency services." |

## 4. `/account/privacy`

| Section | Content |
|---|---|
| Your agreements | Table of documents, version, date accepted or acknowledged, link to that exact version |
| Your choices | One checkbox per user managed consent with visible state text "On" or "Off" next to it and "Changed {date}". Saving is per change through `PUT /app/consents/{purpose}`. Success announced with `role="status"` ("Product update emails turned off") |
| Your reports | List from `GET /app/reports` with reference, category, status words and icon, last change date (`id="reports"`) |
| Your data | "Download my data" and "Delete my account" links to 004's flows, with the `legal.deletion.balanceForfeit` line "If you delete your account, any test balance is lost. Payment records are kept as the Privacy Notice explains." (DR-036). "Questions or other requests? Email privacy@dakika.codewitheugene.top. We reply within the times in the Privacy Notice." |

## 5. `/unsubscribe` (owned by 010, DR-033)

010 builds and serves this page. This feature only provides `unsubscribeUrl` and `verifyUnsubscribeToken` (`legal-and-consent-api.md` section 7). For a marketing link, 010 shows "Stop product update emails?" with one button, then "You will not get product update emails any more. Account and session emails still arrive."

## 6. Testnet disclaimer placement

The disclaimer string is `legal.testnetBanner` in `client/messages/en.json`, the DR-037 text "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value." (Testnet Demo Disclaimer X1), with links "What is real" (`/demo-status`) and "Testnet disclaimer" (`/legal/testnet-demo`). The banner component itself is the existing F21 banner owned by 002. Money routes are listed once in `client/lib/legal/money-routes.ts` and checked by `client/tests/e2e/legal-disclaimers.spec.ts`.

| Route | Owner | Extra line |
|---|---|---|
| `/wallet` | 006 | |
| `/wallet/add` | 006 | "Simulated top up. Test money is sent from Dakika's test treasury." |
| `/wallet/withdraw` | 006 | "Simulated M-Pesa withdrawal. No money is sent to this number." |
| `/tutor/setup` | 005 | Rate shown in USD and KES at the demo exchange rate |
| `/tutor` | 005 | |
| `/tutor/earnings` | 009 | |
| `/r/[slug]` | 007 | |
| `/s/[ses_id]` | 007 | Compact form inside the session header |
| `/s/[ses_id]/summary` | 007 | |
| `/b/[slug]` | 008 | |
| `/bookings`, `/bookings/[bkg_id]` | 008 | |
| `/sessions`, `/receipts/[ses_id]` | 009 | Also printed in CSV and PDF headers |
| `/developers/keys`, `/developers/embed` | 011 | "Test keys move test money only." |
| `/embed/[sln_id]` | 011 | Compact form, cannot be hidden by the host page |
| `/demo` | 013 | |
| `/pricing` | 003 | "Prices shown use a demo exchange rate during the testnet demo." |

Emails from 010 that show an amount end with the X1 line and a link to `/legal/testnet-demo`.

## 7. Live session controls (Later parts marked)

* MVP. A "Report a problem" link in the session menu opening `/report?session={ses_id}` in a new tab, so the session keeps running.
* Later. "Report or leave" button opening a native modal `dialog` named "Report or leave" with three choices. "Report and keep going", "Report and end the session" (ends with reason `safety_report`), "Block {name} and end". Safe action autofocused. Explains "Paid minutes stay paid. You will not be charged for more minutes."

## 8. Material change dialog (Later)

Native `dialog` opened with `showModal()`, `aria-labelledby` its heading "We updated our {document}", `closedby="none"`. Shows the change summary list, links to the full text and a diff summary, and two buttons, "Accept and continue" and "Not now". "Not now" closes it and leaves read only access, export, deletion, consent withdrawal and withdraw available, while starting sessions and bookings shows it again. Never opens during a running session.
