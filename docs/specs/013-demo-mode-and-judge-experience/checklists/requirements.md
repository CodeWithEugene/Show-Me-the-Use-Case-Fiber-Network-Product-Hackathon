# Specification Quality Checklist: Demo mode and judge experience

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

- Validation pass 1 (2026-12-04). Requirements reference product constants by name (`DEMO_TICK_SECONDS`, `DEMO_NO_SHOW_GRACE_MINUTES` and the new demo settings) as the authoring rules require, and name no frameworks. Accepted as passing.
- Pass 1 found that "demo mode applies to sessions involving demo accounts" was ambiguous for mixed pairs. Resolved in FR-007 and FR-008 (the tutor decides demo mode, demo students cannot pay non demo tutors), with the reasoning in Assumptions.
- Pass 1 found the two window guide breaks because windows share cookies. Added FR-013 and an edge case, and reported the doc change.
- Pass 1 found refills could open a new channel each night. Resolved in FR-025 by refilling over existing accounts, recorded in Assumptions.
- Pass 1 found the vocabulary rule conflicts with judge evidence. Resolved in FR-022 with a labelled "For engineers" section, raised in the final report.
- Hackathon scope. User Stories 1 to 7 are MVP, User Story 8 is Later, consistent with the feature index in `docs/specs/README.md`.
- Consistency pass 3 (4 December) aligned the spec with `docs/specs/decisions.md`. The two window rule is DR-049, the vocabulary exception is DR-038 inside 002's `ForEngineers` section, pilot references are never published (DR-048), the real versus mocked source is `client/content/demo/real-vs-mocked.ts` (DR-047), demo booking slots start 2 minutes ahead (DR-025). FR-032 was added for protected receipts across resets.
