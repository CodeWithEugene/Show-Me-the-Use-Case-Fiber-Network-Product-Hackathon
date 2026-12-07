# Contract: SEO and Open Graph

Canonical origin `https://dakika.codewitheugene.top` (set as `metadataBase` in `client/app/(marketing)/layout.tsx`).

## Metadata per page

| Tag | Rule |
|---|---|
| `<title>` | From the site map, template `%s | Dakika, pay by the minute tutoring`, at most 60 characters, unique |
| `meta description` | At most 155 characters, unique |
| `link rel=canonical` | Absolute URL without query string or trailing slash |
| `og:title`, `og:description`, `og:url`, `og:type` (`website`, `article` for help and stories), `og:site_name` "Dakika", `og:locale` `en_KE` | Absolute URLs |
| `og:image`, `og:image:width` 1200, `og:image:height` 630, `og:image:alt` | From the route's `opengraph-image.tsx` |
| `twitter:card` | `summary_large_image` |
| `html lang` | `en` (per locale later) |
| `alternates.languages` | Added when a second locale ships, with `x-default` |

## `/sitemap.xml` (`client/app/sitemap.ts`)

Entries for every site map page with `status: "live"` and `indexable: true`, plus every published help article. `lastModified` from `updatedOn` or the article's `updated`. Excludes `later` and `hidden` pages, `/waitlist/confirm`, `/unsubscribe`, and all app, room, booking, receipt, embed, ops, demo and design system routes.

## `/robots.txt` (`client/app/robots.ts`)

Production (`VERCEL_ENV === "production"`).

```text
User-agent: *
Allow: /
Disallow: /tutor
Disallow: /wallet
Disallow: /sessions
Disallow: /receipts
Disallow: /bookings
Disallow: /account
Disallow: /ops
Disallow: /s/
Disallow: /signin
Disallow: /design-system
Disallow: /embed/
Disallow: /unsubscribe
Disallow: /waitlist/confirm
Disallow: /developers/keys
Disallow: /developers/webhooks
Sitemap: https://dakika.codewitheugene.top/sitemap.xml
```

Any other environment.

```text
User-agent: *
Disallow: /
```

Plus `X-Robots-Tag: noindex, nofollow` on every preview response (header rule in `client/next.config.ts`, owned by 001). `/r/` and `/b/` are not disallowed, they carry `noindex` meta from 005, 007 and 008 unless the tutor opts in.

## Structured data (JSON-LD via `client/components/marketing/json-ld.tsx`)

Home.

```json
[
  { "@context": "https://schema.org", "@type": "Organization", "name": "Dakika", "url": "https://dakika.codewitheugene.top", "logo": "https://dakika.codewitheugene.top/brand/dakika-symbol-jacaranda-on-paper-512.png", "description": "Pay by the minute tutoring. Tutors keep 100 percent of their rate.", "sameAs": ["<GitHub repository URL>"] },
  { "@context": "https://schema.org", "@type": "WebSite", "name": "Dakika", "url": "https://dakika.codewitheugene.top" }
]
```

Pricing. `Service` with `name` "Dakika live tutoring payments", `provider` Organization, `areaServed` "KE", `offers` with `description` "Students pay a 2.5 percent fee on top of the tutor's rate. Tutors pay nothing." (rendered from `HUB_FEE_PPM`). Help articles. `BreadcrumbList` (Help, topic, article). Stories (later). `Article` with `datePublished`, `dateModified`, `author` Organization. No `Review`, `AggregateRating` or `FAQPage`.

## Per page Open Graph images

Each folder in `client/app/(marketing)/` has `opengraph-image.tsx` that calls 002's `renderOgCard({ eyebrow, title: ogHeadline })`. `alt` is the OG headline. Generated at build time. Help articles share one image per topic.

## Tutor link preview, `GET /og/tutor/{slug}`

| Item | Value |
|---|---|
| File | `client/app/og/tutor/[slug]/route.tsx` |
| Query | `v` (optional cache key, the card version) |
| Upstream | 005 public tutor card (see `integrations.md`), 2 second timeout |
| Response | `200 image/png`, 1200 by 630, under 300 KB |
| Content | `renderOgCard({ variant: "tutor", eyebrow: "Pay by the minute", title: display_name, subtitle: subject, amount: "{rate an hour} an hour", footnote: "Testnet demo" })`. Rate formatted by 006's money module in the tutor's display currency |
| Fallback | Unknown slug, `ready: false`, upstream error or timeout returns the generic home card with status 200 and `Cache-Control: public, max-age=300` |
| Caching | `Cache-Control: public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800` |
| Privacy | Only fields the tutor already shows on their public card. No email, no student data |
| Consumers | 007 sets `openGraph.images` on `/r/[slug]` and 008 on `/b/[slug]` to `https://dakika.codewitheugene.top/og/tutor/{slug}?v={card_version}`, with `og:title` "{display_name}, {subject} on Dakika" and `og:description` from the S5 promise line |

WhatsApp check. Paste the URL into a chat on Android and iOS before the demo. If an old preview sticks, change `v`.
