# UI routes, components and screens contract

All screens work at 360 px with 44 px targets, use glossary vocabulary, and meet WCAG 2.2 AA. Copy lives in `client/messages/en.json`.

## Analytics loader (every page)

`client/components/analytics/Analytics.tsx`, mounted in the `(marketing)`, `(app)` and `(developers)` group layouts. Never in `(ops)`, which 001 defines as having no analytics.

| Item | Contract |
|---|---|
| Loads when | Not Do Not Track, not Global Privacy Control, and no `umami.disabled` in local storage |
| Script | `next/script` `src={NEXT_PUBLIC_UMAMI_ORIGIN + "/script.js"}`, `strategy="lazyOnload"`, `fetchPriority="low"`, `data-website-id={NEXT_PUBLIC_UMAMI_WEBSITE_ID}`, `data-auto-track="false"`, `data-do-not-track="true"`, `data-exclude-search="true"`, and the request nonce from the `x-nonce` header on pages with 014's nonce policy |
| Opt out toggle | `AnalyticsToggle` component ("Share anonymous usage statistics" switch that sets or clears `umami.disabled`) for 014's Cookie Notice page and `/account/privacy` |
| Page views | On first load and every pathname change, with the route pattern and referrer domain |
| Failure | Silent. No console errors in production, no effect on the page |

`track(name, props)` from `client/lib/analytics.ts` is the only way any component sends an event.

## WaitlistForm component (placed by 003)

`client/components/waitlist/WaitlistForm.tsx`, props `placement` (`hero`, `section`, `footer`, `page`) and `defaultInterest`.

| Item | Contract |
|---|---|
| Heading (page variant) | "Be first to get paid by the minute" |
| Email | Label "Email". `type="email"`, `autocomplete="email"`, `spellcheck="false"`, `required`, with the 004 "Did you mean" hint |
| Interest | Fieldset "I am..." radios "A tutor", "A student or parent", "A developer or organisation", "Something else" |
| Country | Optional native select "Country (optional)" with Kenya first, then a short list, then "Other" |
| Consent | Checkbox, required, with the wording of 014's `marketing_email@1` purpose and a link to `/legal/privacy`. Inline note "We only use your email for this. You can unsubscribe any time." |
| Trap field | Text input `name="website"`, `tabindex="-1"`, `autocomplete="off"`, hidden from view and from the accessibility tree |
| Button | "Join the waitlist", busy state "Joining..." |
| Success | Replaces the form with "Check your email to confirm. If it's not there, look in spam or Promotions." in a polite live region, then `track("waitlist_submitted")` |
| Errors | Under the field with `aria-describedby`, after interaction only |

## /waitlist/confirm (owned by 015 in the master route map)

| Item | Contract |
|---|---|
| Access | Public, no sign in |
| On load | Reads the `t` query parameter (named `t` so no banned word shows in the email link), stores it in memory, removes it from the address with `history.replaceState`, sets `Referrer-Policy: no-referrer` |
| Content | Heading "Confirm you want to join the Dakika waitlist" and a "Confirm" button. Page view is tracked only after the token is removed |
| Success | "You're on the list. We'll email you when Dakika opens to more tutors and students." with links to `/how-it-works` and `/demo` |
| Expired | "This link has expired." with the WaitlistForm |
| Invalid | "This link doesn't work." with the WaitlistForm |

## /ops/research (012's route with 015's service, inside 012's ops shell)

| Item | Contract |
|---|---|
| Access | Operators only (004's ops gate) |
| Banner | "Interview notes stay in the team drive. Only anonymised summaries go into the repository." |
| List | Semantic table with code, role, channel, stage, consents as words ("Anonymous quotes, screenshots"), linked yes or no. Filters for stage and role. Reflows to stacked rows under 600 px |
| Add and edit | Native form sections for details, consent (each consent a checkbox, then date, method and script version), contact (with "No phone numbers" hint), notes location (with "A folder name, not notes" hint), account link by email, pilot window, debrief answers, approved uses |
| Approved uses | Rows of kind, label and named. Adding a use without the consent shows "P07 has not agreed to named quotes" |
| Withdraw | Native `<dialog>` "Withdraw P07? Their contact details and future permissions are removed." Then lists the items to remove from drafts |
| Survey links | Section with each survey link per source and a copy button |
| Conflict | "Someone else saved P07 a moment ago. Review their changes." with the newer values |

## ProductMetricsPanel component (placed by 012 on /ops)

`client/components/metrics/ProductMetricsPanel.tsx`, reads `GET /ops/metrics/product`.

| Item | Contract |
|---|---|
| Controls | Cohort toggle "All" and "Pilot", week range picker using native date inputs |
| Tiles | One per metric with name, value in words and numbers, target, and a "How this is measured" disclosure (`<details>`) with the definition and source |
| North star chart | Recharts bar chart of weekly paid minutes with a visible data table below it (`<table>` with caption) |
| Empty | "No data yet" with the definition, never zero |
| Notes | Shows `notes`, including the testnet money statement |
