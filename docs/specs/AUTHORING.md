# How to author a Dakika feature spec

The procedure every author (human or agent) follows to produce a complete feature folder under `specs/`. It applies GitHub Spec Kit 1.4.7 as installed in this repo.

## 1. Read first

1. [`.specify/memory/constitution.md`](../../.specify/memory/constitution.md), the rules every artifact must pass.
2. [`docs/specs/README.md`](README.md), the master product map. Ownership, routes, events, identifiers, error envelope, pinned stack. Do not contradict it.
3. The product docs in `docs/` (folders have spaces, quote paths). Most relevant are `docs/4. problem`, `docs/5. solution` (glossary, journeys, architecture, Fiber design, data model, security, business model, real versus mocked), `docs/6. features` (feature list, acceptance criteria, screens and copy, non functional requirements) and `docs/7. build-steps`.
4. Research notes in `docs/_research/notes/` (B Fiber technical, E market, F idea space, G validation, H tech stack, I brand, marketing and developer platform).
5. The Spec Kit command files you are executing, `.claude/skills/speckit-specify/SKILL.md`, `.claude/skills/speckit-plan/SKILL.md`, `.claude/skills/speckit-tasks/SKILL.md`, and the templates in `.specify/templates/`.

## 2. Target your feature folder

Run every Spec Kit script with these two environment variables, so parallel authors never overwrite each other's active feature.

```bash
export SPECIFY_FEATURE_DIRECTORY=docs/specs/NNN-feature-name
export SPECIFY_FEATURE_NO_PERSIST=1
```

## 3. Specify (`spec.md` and `checklists/requirements.md`)

Follow `speckit-specify` exactly, with these project rules.

* Replace every template placeholder. Keep the template's section order and headings.
* User stories are prioritised (P1 is hackathon critical) and each is independently testable. Mark which stories are in hackathon scope and which are later, consistent with the feature index in `docs/specs/README.md`.
* Every functional requirement is testable. Number `FR-001` onward. Reference other features as `NNN/FR-xxx`.
* Cover edge cases thoroughly. Failure states, empty states, loading states, permission errors, abuse, concurrency, retries, time zones, mobile, accessibility, slow networks, testnet problems.
* Success criteria are measurable and technology agnostic.
* Do not leave `[NEEDS CLARIFICATION]` markers. Make an informed decision from the docs and research, and record it in Assumptions.
* Generate the quality checklist at `checklists/requirements.md`, validate the spec against it, fix failures, and tick the items.

## 4. Plan (`plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`)

Follow `speckit-plan` exactly. Run `.specify/scripts/bash/setup-plan.sh --json` to copy the plan template, then fill it.

* Technical Context uses the pinned stack in `docs/specs/README.md`. No `NEEDS CLARIFICATION` left.
* Constitution Check evaluates every principle (I to VII) with pass or justified exception.
* Project Structure lists the real paths in `client/` and `server/` this feature touches.
* `research.md` records each decision as Decision, Rationale, Alternatives considered.
* `data-model.md` covers only entities this feature owns (see Data ownership in `docs/specs/README.md`), with fields, types, constraints, indexes, relationships and state transitions.
* `contracts/` holds the interfaces this feature exposes. REST endpoints (method, path, auth, request, response, errors, idempotency), WebSocket messages, emitted events and webhook payloads, UI route and screen contracts for client features, email templates for notification features. Markdown is fine. Use the shared error envelope and identifier prefixes.
* Front end features run Modern Web Guidance before choosing patterns, for example `npx -y modern-web-guidance@latest search "dialog accessible"`, then `retrieve <id>`, and cite the guides used in `research.md`.
* `quickstart.md` is a validation guide with runnable scenarios and expected outcomes, not implementation code.

## 5. Tasks (`tasks.md`)

Follow `speckit-tasks` exactly. Run `.specify/scripts/bash/setup-tasks.sh --json`.

* Strict checklist format `- [ ] T001 [P] [US1] Description with exact file path`.
* Phases. Setup, Foundational, one phase per user story in priority order, Polish.
* Include test tasks for money logic, state machines, guards, deposit rules, authentication, API keys and webhook signing (constitution principle IV). Other tests only where they protect a user story.
* File paths are real paths under `client/` or `server/` consistent with `client/README.md`, `server/README.md` and the plan.
* Cite `data-model.md` entity fields where tasks implement constrained fields.
* Include a dependency graph, parallel examples and an MVP first strategy that matches the hackathon day plan in `docs/7. build-steps/03-day-by-day-plan.md`.

## 6. Writing rules

* Use the glossary vocabulary. Users never see crypto words.
* Prose avoids dashes, colons and semicolons as punctuation (hyphens inside words, code, URLs, paths and Spec Kit metadata lines such as `**Status**: Draft` are fine). Rephrase with commas, full stops, "and" or "to".
* Constants are referenced by name from `docs/5. solution/04-fiber-integration-design.md`, never restated with different numbers.
* Do not edit `docs/specs/README.md`, the constitution, `docs/` or another feature's folder. If you find a conflict or need a change elsewhere, list it in your final report.

## 7. Definition of done for a feature folder

* `spec.md` complete, checklist all ticked.
* `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` complete.
* `tasks.md` complete, every user story covered, every FR traceable to at least one task.
* Final report lists open questions, cross feature conflicts and requested changes to shared files.
