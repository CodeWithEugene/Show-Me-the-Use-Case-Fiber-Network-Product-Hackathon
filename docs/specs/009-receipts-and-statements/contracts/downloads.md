# Download formats for Receipts and statements

Both formats are produced in the browser from the `Receipt` JSON (research R9, R10). Only final receipts can be downloaded.

## Receipt CSV

File name `dakika-receipt-{YYYY-MM-DD}-{ses_id}.csv`. UTF-8 with a byte order mark, CRLF line ends, RFC 4180 quoting. Built by `client/lib/receipt-csv.ts`.

| Column | Example | Notes |
|---|---|---|
| `receipt_id` | `ses_9fQ2` | |
| `line` | `minute` | `deposit`, `minute`, `early_end_bundle`, `fee`, `total` |
| `minute_from` | `11` | Empty on the total row |
| `minute_to` | `11` | |
| `status` | `paid` | `paid` or `released`. Only counted lines and the released deposit are exported. Failed attempts are omitted |
| `counted` | `yes` | `no` for a released deposit |
| `paid_at_utc` | `2026-12-09T14:11:02Z` | |
| `paid_at_local` | `2026-12-09 17:11:02` | In the viewer's zone |
| `time_zone` | `Africa/Nairobi` | |
| `amount_shannons` | `2500000000` | Exact |
| `amount_ckb` | `25.00000000` | Exact, 8 decimals, string arithmetic |
| `fee_shannons` | `62500000` | |
| `fee_ckb` | `0.62500000` | |
| `amount_display` | `0.25` | Rounded to 2 decimals. On the total row, converted from the exact total |
| `display_currency` | `USD` | |
| `display_rate` | `0.01 USD per CKB (demo rate)` | Labelled on testnet |
| `network` | `testnet` | |
| `payment_reference` | `0x3f...` | Full value |
| `tutor` | `Amina` | Display name |
| `student` | `Brian` | Display name |

Total row. `line` is `total`, `amount_shannons` and `fee_shannons` are the receipt totals, `minute_to` is the minutes paid. A unit test asserts the total row equals the sum of the counted rows.

Injection guard. Any cell that starts with `=`, `+`, `-`, `@`, a tab or a carriage return is prefixed with `'`. Every cell is quoted when it contains a comma, quote or line break.

## Receipt PDF

"Save as PDF" calls `window.print()` on `/receipts/[ses_id]`. The `@media print` stylesheet in `client/app/receipts/[ses_id]/print.css`.

* Hides navigation, banners other than the testnet label, buttons and the verify actions.
* Expands the payment details table, repeats its header on each page, avoids breaking a row across pages.
* Prints a header block. "Dakika receipt", receipt reference, tutor and student display names, session date and times in the viewer's zone with the zone name, generated at, "Testnet demo. No real money moves." on testnet.
* Prints totals in the display currency and CKB, and the rounding note when it applies.
* Uses black text on white, at least 10 pt, A4 and Letter safe margins.
* The document title is `Dakika receipt {date} {ses_id}` so the suggested file name is meaningful.

## Statement CSV and PDF (later, US7)

Same rules. File name `dakika-statement-{YYYY-MM}-{stm_id}.csv`. One row per entry (`receipt_id`, `kind`, `date_local`, `student`, `minutes`, `received_shannons`, `received_ckb`, `received_display`, `outcome`) and a total row. The PDF header adds the tutor's display name, the month, the time zone, the statement reference, the status (draft or final) and the finalisation date.
