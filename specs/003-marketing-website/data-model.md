# Data model: Marketing website

This feature owns no database tables. Its entities are content records in `client/content/` validated with zod at build time, plus value objects for the calculator and read models it consumes. Schemas are spelled out in [contracts/content-schema.md](contracts/content-schema.md).

## SitePage (`client/content/site/pages.ts`)

| Field | Type | Constraints |
|---|---|---|
| id | string | Unique, kebab case, for example `home`, `pricing` |
| path | string | Must match a route in the README route map. Unique |
| owner | feature id | `003`, or `011`, `013`, `014`, `015` for linked pages |
| status | enum | `live`, `later`, `hidden` (owner page not ready) |
| titleKey, descriptionKey | message keys in `client/messages/en.json` | Resolved strings at most 60 and 155 characters |
| ogHeadlineKey | message key | Resolved string at most 90 characters |
| indexable | boolean | False for `later`, `hidden` and every non marketing route |
| primaryCta | CtaRef | Exactly one per page |
| navGroup | enum or null | `header`, `footer-product`, `footer-company`, `footer-help`, `footer-developers`, `footer-legal` |
| updatedOn | ISO date | Used as sitemap last modified |

Validation. Paths unique. A `later` or `hidden` page never appears in nav, footer or sitemap. Every `live` page has an existing route file (checked in `client/content/site/pages.test.ts`).

## CtaRef

| Field | Type | Constraints |
|---|---|---|
| id | enum | A `cta` value from 015's event taxonomy (`i_teach`, `im_student`, `join_waitlist`, `try_demo`, `read_docs`, `watch_video`, `see_pricing`, `talk_to_us`), sent as the `cta` property of `cta_clicked` |
| placement | enum | 015's `placement` values (`hero`, `header`, `section`, `pricing`, `footer`) |
| labelKey | message key | |
| href | string | Internal path or allow listed external URL |
| as | enum or null | `tutor`, `student`, passed to 004's sign in as `as=` |

## Claim (`client/content/site/claims.ts`)

| Field | Type | Constraints |
|---|---|---|
| id | string | Unique |
| wordingKey | message key | Sentence that shows the value |
| value | string or constant name | Constants by name (`HUB_FEE_PPM`), never retyped numbers |
| sourceUrl | URL | Required |
| sourceLabel | string | Required |
| checkedOn | ISO date | Must be within 90 days of the build date |
| owner | role | P, F, W or D |
| kind | enum | `competitor`, `own-constant`, `pilot-metric`, `market` |

## Testimonial (`client/content/site/testimonials.ts`)

| Field | Type | Constraints |
|---|---|---|
| id | string | |
| firstName | string | First name only unless `fullNameAgreed` |
| subject, town | string | |
| quote | string | Exact words from the pilot note, at most 240 characters |
| consentRef | string | Required, opaque id of the signed consent held by 014 |
| photo | ImageRecord id (002) or null | Photo needs its own consent in 002's register |
| status | enum | `draft`, `published`, `withdrawn` |
| collectedOn | ISO date | On or after 13 December 2026 (pilot), checked by the content test |

Lifecycle. `draft` to `published` (consent present) to `withdrawn` (removed from pages within 7 days, matching 002's image rule).

## TeamMember (`client/content/site/team.ts`)

`name`, `role`, `bio` (at most 200 characters), `photo` (002 ImageRecord id or null), `links` (optional GitHub or LinkedIn), `agreedOn` (ISO date, required to publish).

## HelpArticle (MDX front matter, `client/content/help/<locale>/<slug>.mdx`)

| Field | Type | Constraints |
|---|---|---|
| slug | from file name | Kebab case, unique per locale |
| title | string | At most 60 characters |
| description | string | At most 155 characters |
| topic | enum | `getting-started`, `payments`, `sessions`, `bookings`, `account-and-data`, `safety` |
| audience | enum | `tutor`, `student`, `both` |
| order | integer | Order within topic |
| updated | ISO date | Shown on the page |
| related | slug list | At most 4, each must exist |
| policyRef | string or null | 014 policy path when the article restates policy |
| status | enum | `draft`, `published` |

## Story (MDX front matter, later)

`title`, `description`, `published` (date), `updated`, `subjectFirstName`, `subjectTown`, `subject`, `consentRef` (required), `cover` (002 ImageRecord id, consent required), `tags`, `status`.

## FeeInput and FeeResult (value objects, `client/lib/fee-calculator.ts`)

| FeeInput field | Type | Constraints |
|---|---|---|
| hourlyRateMinor | bigint | 1 to 100,000 (USD cents, 1,000.00) or 1 to 15,000,000 (KES cents, 150,000.00) |
| currency | `"USD" \| "KES"` | |

| FeeResult field | Type | Rule |
|---|---|---|
| perMinuteMinor | bigint | `hourly / 60`, half up |
| feePerHourMinor | bigint | `hourly * HUB_FEE_PPM / 1_000_000`, half up |
| studentPaysPerHourMinor | bigint | `hourly + feePerHour` |
| tutorReceivesPerHourMinor | bigint | `hourly` |
| depositMinor | bigint | `perMinute * DEPOSIT_MINUTES` |
| comparisons | list | `{ id, keptMinor, keptLowMinor?, keptHighMinor?, whenPaidKey, riskKey, claimId }` for Preply, PayPal to M-Pesa, Dakika |
| aboveTestnetCap | boolean | USD only, `perMinute > TESTNET_RATE_MAX_USD_PER_MINUTE` |

## PublicStats (read model consumed from 012's `GET /app/public/stats`)

| Field | Type | Notes |
|---|---|---|
| network | `"testnet"` | Label source |
| minutes_paid_total | integer | Count, not money |
| sessions_completed_total | integer | Optional display |
| last_paid_at | ISO time or null | |
| as_of | ISO time | Shown as "as of" in the viewer's time zone |

## TutorPublicCard (read model consumed from 005)

`slug`, `display_name`, `subject`, `rate_per_minute` (shannons as decimal string), `currency` (`CKB` on testnet), `display_currency` (`USD` or `KES`), `ready` (boolean), `card_version` (string, changes when any field changes). Served by 005 at `GET /app/tutors/{slug}/public`. The preview image uses 006's money module, exported through 001's shared module (DR-010), to show the rate an hour.

## Waitlist submission (owned by 015)

Not modelled here. 015's `WaitlistForm` builds the request defined in 015's `contracts/app-api-waitlist.md` (`email`, `interest`, `country`, `source_path`, `campaign_source`, `consent_wording_version`, `consent`, `website`). 003 passes only `placement` and `defaultInterest`.
