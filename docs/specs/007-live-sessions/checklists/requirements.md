# Specification Quality Checklist: Live Sessions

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

## Project Rules (from `docs/specs/AUTHORING.md` and the constitution)

- [x] Every user story is prioritised and marked for hackathon scope consistent with `docs/specs/README.md` (007 is MVP core)
- [x] Functional requirements numbered from FR-001, cross feature references use `NNN/FR-xxx` style or name the owning feature
- [x] Constants referenced by name, none restated with a different number
- [x] Owned entities match Data ownership in `docs/specs/README.md` (Room, Session, Tick, PresenceEvent)
- [x] Emitted events match the master event list (`session.started`, `session.minute_paid`, `session.paused`, `session.resumed`, `session.ended`)
- [x] Routes match the client route map (`/r/[slug]`, `/s/[ses_id]`, `/s/[ses_id]/summary`)
- [x] Every requirement can be traced to a guarantee (G1 to G4) or a constitution principle
- [x] User facing copy uses the glossary and no crypto words
- [x] Prose avoids dashes, colons and semicolons as punctuation

## Validation Notes

- Iteration 1 found three issues and fixed them. (1) The spec named a WebSocket library and a database lock function, now described as "live connection" and "database lock". (2) FR-043 did not define "present for a minute", now defined by `PRESENCE_TIMEOUT_SECONDS` before the boundary. (3) The cap check did not say which fee estimate to use, now the larger of the preflight fee and the last real fee (FR-030).
- Some requirements name protocol level facts (route paths, event names, constants) because they are shared contracts in `docs/specs/README.md`, not implementation choices. This is consistent with the other feature specs.
- Every constant is registered in `docs/specs/constants.md` (DR-014). Cross feature decisions DR-011, DR-012, DR-020, DR-021, DR-023, DR-027, DR-028, DR-029 and DR-056 are reflected (consistency review, 4 December 2026).
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`. None remain.
