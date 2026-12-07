# Contract: Integrations and hand offs

API origin `https://api.dakika.codewitheugene.top`. All JSON errors use the shared envelope `{ "error": { "type", "code", "message", "param"?, "request_id", "doc_url"? } }` from `docs/specs/README.md` (DR-003), and every response carries `X-Request-Id` with the `req_` prefix (DR-002). The marketing 500 page shows that value when the failure came from an API call.

## Consumed. Public stats (owner 012, master map API surface)

```http
GET /app/public/stats
Auth: none
Cache-Control: public, max-age=60
```

```json
{ "network": "testnet", "minutes_paid_total": 1284, "sessions_completed_total": 97, "last_paid_at": "2026-12-14T09:12:44Z", "as_of": "2026-12-14T09:13:00Z" }
```

Counts are integers (not money). `minutes_paid_total` counts confirmed paid ticks plus settled deposit minutes, matching the north star metric in `docs/5. solution/07-business-model-and-metrics.md`. 003 fetches from the server with `next: { revalidate: 60 }` and a 2 second timeout in `client/lib/public-stats.ts`. Any error, timeout or `minutes_paid_total` of 0 renders the fallback copy.

## Consumed. Tutor public card (owner 005)

```http
GET /app/tutors/{slug}/public
Auth: none
```

```json
{ "slug": "achieng-chem", "display_name": "Achieng", "subject": "Chemistry", "rate_per_minute": "3250000000", "currency": "CKB", "display_currency": "KES", "ready": true, "card_version": "2026-12-08T10:00:00Z" }
```

`404 not_found` for unknown or deleted tutors. 003 only reads it in the `/og/tutor/[slug]` route.

## Placed. Waitlist form (owner 015)

003 places 015's `WaitlistForm` (`client/components/waitlist/WaitlistForm.tsx`) with `placement="page"` on `/waitlist` and `placement="section"` with `defaultInterest="tutor"` on `/tutors`. Request, responses, double opt in, consent wording and rate limits are defined only in 015's `contracts/app-api-waitlist.md` and `contracts/ui-routes.md` (`POST /app/waitlist`, `202 { "status": "check_email" }`, confirmation on `/waitlist/confirm`). 003 does not restate or duplicate them. Without JavaScript `/waitlist` shows a note with `hello@dakika.codewitheugene.top`.

## Consumed. Real versus mocked table (owner 013, DR-047)

The single source is `client/content/demo/real-vs-mocked.ts`, owned by 013 and checked against `docs/5. solution/08-real-vs-mocked-and-assumptions.md` by 013's test. 003 places 013's `client/components/demo/real-vs-mocked-table.tsx` on `/security` and a summary of the same rows on `/technology`. 003 never copies rows.

## Hand off. Sign in (owner 004)

"Start teaching" links to `/signin?as=tutor&next=/tutor/setup`. "Sign in" links to `/signin`. 004's `contracts/ui-routes.md` accepts `as` (`tutor` or `student`) and a relative in app `next` path and ignores anything else (open redirect protection).

## Hand off. Developer landing (owner 011)

003 provides the marketing layout (011's `/developers` page can sit in the `(marketing)` group or reuse `SiteChrome`), the brand components, the audience line and footer links. 011 flips the `developers` site page to `live`.

## Hand off. Legal pages (owner 014)

014 builds `/legal/*` and `/report` inside `client/app/(marketing)/` to inherit the layout, provides `/legal/responsible-disclosure` and `/.well-known/security.txt`, response times for contact addresses, the consent records for testimonials and photos, and the policy strings help articles quote. 014 flips each `legal-*` site page to `live`. Until then each link goes to 014's "being reviewed" page.

## Hand off. Demo pages (owner 013)

Links to `/demo` and `/demo-status` from the testnet banner, home and footer.

## Hand off. Tutor link preview (consumers 007, 008)

See `seo-and-og.md`. 007 and 008 set the image URL with the card version.

## Analytics events (owner 015)

015's `Analytics` loader is mounted in `client/app/(marketing)/layout.tsx` (self hosted Umami at `stats.dakika.codewitheugene.top`, never on `/ops`, DR-041). Events are sent only with 015's `track()` from `client/lib/analytics.ts`, using names and values from 015's `contracts/event-taxonomy.md`. Properties never contain emails, names, slugs or free text.

| Event | Properties | Where |
|---|---|---|
| `cta_clicked` | `cta` (the CtaRef id, for example `i_teach` for Start teaching, `im_student`, `try_demo`, `see_pricing`, `join_waitlist`), `placement` | Every primary and secondary CTA |
| `outbound_link_clicked` | `target` (`github` for the repository and its evidence section, `fiber_docs`) | Technology, footer |
| `waitlist_submitted` | Sent by 015's form | Waitlist form |

Page views are sent by 015's loader. A calculator event and a health link target are not in 015's taxonomy, so 003 sends neither until 015 adds them.
