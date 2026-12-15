---
name: Feature Task
about: Create a scoped engineering issue aligned with KcalLift Sprint milestones
title: "[Sprint X] "
labels: []
assignees: []
---

## 1. Specification & Context
- **Sprint**: `Sprint X`
- **Phase**: `phase-1-core` or `phase-2-platform`
- **Topic Branch**: `feat/issue-<number>-<short-slug>`
- **References**: `docs/specs/PRD.md`, `docs/specs/ARCHITECTURE.md`, `docs/specs/DESIGN.md`, `docs/specs/PLAN.md`, `AGENTS.md`

## 2. Objective
Concise description of the single feature or engineering milestone covered by this issue.

## 3. Acceptance Criteria
- [ ] Matches the scope and contracts defined in `PRD.md` and `ARCHITECTURE.md`.
- [ ] (UI) Complies with `DESIGN.md` (responsive `375px–1440px`, Loading/Empty/Error/Success + Demo Fallback, anti-AI-slop).
- [ ] (Backend/API) Enforces Clean Architecture, atomic DB transactions, JWT Token Scopes/ownership, input validation/sanitization, and cache invalidation.
- [ ] Includes automated tests meeting `AGENTS.md` thresholds (`> 70%` backend coverage in Phase 2).
- [ ] Passes all verification gates (`typecheck`, `lint`, `build` / `go vet`, `go test -race`, `go build`).

## 4. Git Workflow
- Create topic branch from `main`: `feat/issue-<number>-<short-slug>`
- Split multi-file changes into small, plain atomic commits referencing `Refs #<number>`
- Open a PR using the repository template with `Closes #<number>`
