# Contract: Client UI

Screens and components 010 owns in `client/`. All strings come from next-intl messages (`notifications` namespace) or from the API's rendered text. WCAG 2.2 AA, 360 px wide, 44 px touch targets, keyboard operable (principle V).

## Notification bell (MVP)

Mounted in the signed in app header on every app route (tutor, student, wallet, bookings, receipts, sessions, account, developers). Not on marketing, legal, auth, room live view or ops pages.

| Element | Contract |
|---|---|
| Trigger | `<button popovertarget="notifications-panel">` with a bell icon (lucide `Bell`, `aria-hidden`), accessible name "Notifications" or "Notifications, {n} unread". Visible badge text `{n}` or `9+`, hidden when zero |
| Panel | `<div id="notifications-panel" popover="auto">`, light dismiss and Escape. Anchored below the bell with `position-area` inside `@supports`, and a fixed bottom sheet under 480 px or without anchor positioning |
| Heading | `<h2>` "Notifications" |
| List | `<ul>` of up to 20 items. Each item is one link with title, body and relative time (`<time datetime>`). Unread items carry a visible "Unread" label and a dot icon |
| Actions | "Mark all as read" button (hidden when nothing is unread). "Show older" button when `has_more` |
| Empty | "Nothing here yet. We will let you know about bookings, deposits and receipts." |
| Loading | Skeleton rows the first time only. Later refreshes keep the current list |
| Error | "We could not load your notifications." with a "Try again" button. The bell keeps the last known count |
| Live region | One polite region announces "{n} new notifications" only when the count increases |
| Focus | Opening moves focus to the heading. Closing returns focus to the bell |
| Data | `GET /app/notifications/unread-count` every 60 seconds and on window focus. List fetched on open. Mark read calls invalidate both queries |
| Activation | Selecting an item calls `POST .../read` without waiting, then navigates to `href` |

## Preferences screen `/account/notifications` (Later)

Signed in. A native `<form>`.

* `<h1>` "Email notifications".
* Fieldset "Always on" lists security and money outcome emails as text with the reason "These protect your account and explain where your money went."
* Fieldset "You choose" with a switch per optional category (`<input type="checkbox" role="switch">`, visible label, one line description). Developer appears only for developer accounts.
* Note "Notifications in the app are always on."
* Save button. Success message in a polite status region "Saved". Errors follow the shared error copy.

## Unsubscribe screen `/unsubscribe?t=...` (MVP for product update emails, DR-033)

Works signed out, in `client/app/unsubscribe/page.tsx`. Reads the link with `GET /app/unsubscribe`, shows `<h1>` "Stop product update emails?" with "We will stop sending product update emails to {email_masked}. Account and session emails still arrive." and one "Stop these emails" button in a native `<form>` that posts. Success, announced in a polite status region, "Done. You will not get product update emails any more." with a link to `/account/notifications` for signed in people. Invalid or erased link "This link does not work. Sign in to change your email settings." No navigation chrome beyond the logo and footer. The page sets `Referrer-Policy: no-referrer` and keeps the link value out of analytics (015 strips query strings). Later, a category link shows "Stop {category name} emails to {email_masked}?" with the same flow.
