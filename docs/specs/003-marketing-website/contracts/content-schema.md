# Contract: Content schemas

All schemas are zod 4 objects exported from `client/lib/content.ts` and enforced at build time. A schema failure fails `pnpm build`. Field meanings are in [../data-model.md](../data-model.md).

## Site map (`client/content/site/pages.ts`)

```ts
export const sitePage = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  path: z.string().startsWith("/"),
  owner: z.enum(["003", "011", "013", "014", "015"]),
  status: z.enum(["live", "later", "hidden"]),
  titleKey: z.string(),
  descriptionKey: z.string(),
  ogHeadlineKey: z.string(),
  indexable: z.boolean(),
  primaryCta: z.object({
    id: z.enum(["i_teach", "im_student", "join_waitlist", "try_demo", "read_docs", "watch_video", "see_pricing", "talk_to_us"]), // 015 taxonomy
    placement: z.enum(["hero", "header", "section", "pricing", "footer"]),
    labelKey: z.string(),
    href: z.string(),
    as: z.enum(["tutor", "student"]).nullable(),
  }),
  navGroup: z.enum(["header", "footer-product", "footer-company", "footer-help", "footer-developers", "footer-legal"]).nullable(),
  updatedOn: z.iso.date(),
});
export const pages: SitePage[] = [/* one entry per route in contracts/routes.md */];
```

Hackathon initial statuses. `home`, `tutors`, `how-it-works`, `pricing`, `security`, `technology`, `about`, `contact`, `help` are `live`. `students`, `stories`, `press` are `later`. `waitlist` is `hidden` until 015's endpoint passes its smoke test. `/waitlist/confirm` (015) is not a site page and never appears in nav, footer or sitemap. `developers` (011) and each `legal-*` page (014) start `hidden` and the owners flip them to `live`.

## Help article front matter (`client/content/help/<locale>/<slug>.mdx`)

```ts
export const helpFrontmatter = z.object({
  title: z.string().max(60),
  description: z.string().max(155),
  topic: z.enum(["getting-started", "payments", "sessions", "bookings", "account-and-data", "safety"]),
  audience: z.enum(["tutor", "student", "both"]),
  order: z.number().int().min(0),
  updated: z.iso.date(),
  related: z.array(z.string()).max(4).default([]),
  policyRef: z.string().startsWith("/legal/").nullable().default(null),
  status: z.enum(["draft", "published"]),
});
```

Example.

```mdx
---
title: How do deposits and no-shows work?
description: Booked lessons hold a 10 minute deposit. Here is when it pays the tutor and when it comes back to you.
topic: bookings
audience: both
order: 1
updated: 2026-12-10
related: [per-minute-payments, call-drops]
policyRef: /legal/deposits-and-refunds
status: published
---
```

Allowed MDX components (no others). `Callout` (info, warning), `Steps`, `MoneyExample` (renders a calculator figure from the fee calculator, never a typed number), `PolicyQuote` (renders a named string from 014's policy copy), `Link`. Raw HTML and images without alt text fail the build.

## Story front matter (Later, `client/content/stories/<locale>/<slug>.mdx`)

```ts
export const storyFrontmatter = z.object({
  title: z.string().max(70),
  description: z.string().max(155),
  published: z.iso.date(),
  updated: z.iso.date(),
  subjectFirstName: z.string(),
  subjectTown: z.string(),
  subject: z.string(),
  consentRef: z.string().min(1),
  cover: z.string().nullable(), // 002 ImageRecord id, must itself have consent
  tags: z.array(z.string()).max(5),
  status: z.enum(["draft", "published", "withdrawn"]),
});
```

## Claims (`client/content/site/claims.ts`)

```ts
export const claim = z.object({
  id: z.string(),
  wordingKey: z.string(),
  value: z.union([z.string(), z.object({ constant: z.enum(["HUB_FEE_PPM", "DEPOSIT_MINUTES", "TESTNET_RATE_MAX_USD_PER_MINUTE", "FIBER_VERSION"]) })]),
  sourceUrl: z.url(),
  sourceLabel: z.string(),
  checkedOn: z.iso.date(),
  owner: z.enum(["P", "F", "W", "D"]),
  kind: z.enum(["competitor", "own-constant", "pilot-metric", "market"]),
});
```

Content test (`client/content/site/content.test.ts`). Fails when `checkedOn` is more than 90 days before the build date, when a page references an unknown claim id, when a testimonial or story is `published` without `consentRef`, when a team member has no `agreedOn`, when a testimonial `collectedOn` is before 2026-12-13, when a `related` slug does not exist, and when a `live` site page has no route file.

## Testimonials and team

```ts
export const testimonial = z.object({
  id: z.string(), firstName: z.string(), subject: z.string(), town: z.string(),
  quote: z.string().max(240), consentRef: z.string().min(1), photo: z.string().nullable(),
  status: z.enum(["draft", "published", "withdrawn"]), collectedOn: z.iso.date(),
});
export const teamMember = z.object({
  name: z.string(), role: z.string(), bio: z.string().max(200), photo: z.string().nullable(),
  links: z.array(z.url()).max(3), agreedOn: z.iso.date(),
});
```

## Messages (`client/messages/en.json`, DR-055)

Under the `marketing` namespace, then by page id, for example `marketing.home.hero.title`, `marketing.pricing.calculator.rateLabel`. Strings that repeat product copy (S1 sub headline, S5 promise line, S7 deposit, S9 pause lines, testnet banner in the DR-037 wording) are referenced from the shared product namespace rather than duplicated, so both stay identical. All strings pass 002's copy check.
