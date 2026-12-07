# Specification Quality Checklist: Marketing website

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-04
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- Validation pass 1 (2026-12-04). "MDX" in FR-026 and FR-027 names the content format the user asked for, which is a content authoring decision rather than an implementation detail. Framework, rendering and caching choices are only in plan.md.
- The scope table in Context and the MVP, Partial and Later tag on each story match the 003 row (MVP) and the route map in `docs/specs/README.md`. `/developers` (011), `/legal/*` (014), `/demo` and `/demo-status` (013) and `/signin` (004) are linked, not built.
- Constants (`HUB_FEE_PPM`, `DEPOSIT_MINUTES`, `TESTNET_RATE_MAX_USD_PER_MINUTE`) are referenced by name. Worked numbers in acceptance scenarios are derived from them and from `docs/5. solution/07-business-model-and-metrics.md`.
- Open dependencies (public stats endpoint from 012, tutor public card from 005, waitlist endpoint from 015, `next` parameter on sign in from 004) are recorded as assumptions with fallbacks in edge cases.
- Validation pass 2 (2026-12-04). Aligned with `docs/specs/decisions.md` and `docs/specs/constants.md`. Banned words on `/technology` only inside "For engineers" sections (constitution III, DR-038). Waitlist form, events and confirmation follow 015's contracts. Sign in uses 004's `as` parameter. Messages in `client/messages/en.json` (DR-055). Real versus mocked from 013's single source (DR-047). Contact addresses gated on Cloudflare Email Routing (DR-053). Testnet wording from DR-037. All items still pass.
