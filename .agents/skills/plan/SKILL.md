---
name: plan
description: >-
  Reads PRD.md, ARCHITECTURE.md, DESIGN.md, and PLAN.md to research library
  versions/pitfalls and decompose work into small, independent Sprint tasks
  aligned with the project's phased roadmap in PLAN.md. Use this skill whenever
  starting a new sprint/milestone, planning a feature, or decomposing work before coding.
---

# Plan — Spec-first Sprint & Task Decomposition

This skill ensures every implementation step traces back to the root specification documents, verifies current library pitfalls before planning, and decomposes work into single-session tasks aligned with Sprints, Issues, and engineering quality bars.

## Mandatory Procedure

1. **Read Root Context**:
   - Read `PRD.md` to confirm MVP scope, engineering quality standards, and Definition of Done.
   - Read `ARCHITECTURE.md` to verify the locked tech stack, layered architecture, normalized data model, API contracts, caching/monitoring requirements, and documented pitfalls.
   - Read `DESIGN.md` for UI/UX criteria, dynamic filtering expectations, error pages, and required UI states.
   - Read `docs/specs/PLAN.md` and `AGENTS.md` to confirm the active phase, Sprint, Issue ID, branching rules, and verification/coverage gates.
2. **Research Before Locking the Plan**:
   - Check the latest stable versions and breaking pitfalls of any framework, ORM, SDK, monitoring tool, or external API used in the task before writing steps into `PLAN.md`.
3. **Enforce KISS, SOLID, DRY & YAGNI Scope Discipline**:
   - Map every place the task must reach before coding: callers, tests, fixtures, configs, exports, and user-facing data risks.
   - **SOLID**: Keep one domain responsibility per module (SRP), define narrow interfaces at the consumer side (ISP), and preserve strict inward dependency direction (DIP — never couple domain/services to infrastructure or production UI hooks to mock modules).
   - **KISS, DRY & YAGNI Escalation Ladder**: Take the first option that fully satisfies the spec without cutting required architecture layers:
     1. Skip unrequested features, speculative config flags, or unused UI variants (YAGNI).
     2. Reuse an existing codebase helper, primitive, constant, or pattern (DRY).
     3. Use the language standard library or platform feature (KISS).
     4. Use an already-installed dependency (never add a new dependency for a few lines of logic).
     5. Write the minimum clear code that works.
4. **Decompose by Sprint & Phase Labels**:
   - Break work into small, verifiable checkboxes in `PLAN.md` under the active Sprint and phase label defined in `PLAN.md` (Phase 1 for demo-first UI/mock flows; Phase 2 for backend persistence, security, caching, monitoring, testing, and deployment).
   - Map each task to its Issue ID and acceptance criteria so one session implements one cohesive feature on a dedicated topic branch.
5. **Stay Within Scope**: Do not pull future-Sprint or out-of-scope features into the active task.

## Anti-rationalization

| Rationalization | Counter-rule |
| :--- | :--- |
| "This task is small, so I can skip reading `PRD.md`, `ARCHITECTURE.md`, and `PLAN.md`." | Always read all root specification files before planning or coding; hidden schema, API contract, or layering constraints prevent costly rework. |
| "I will wire the real database and external APIs immediately instead of finishing Phase 1 first." | Respect the phased roadmap in `PLAN.md` and `ARCHITECTURE.md`. Complete demoable flows cleanly before backend hardening unless `PLAN.md` directs otherwise. |
| "I can bundle multiple unrelated features or Sprints into one plan." | Enforce one feature/issue per session so each topic branch, PR, and test run stays focused and auditable. |
| "I already remember how this library works, no need to check pitfalls." | Context rot causes doom loops. Always verify current library versions and the pitfalls section of `ARCHITECTURE.md` first. |
| "Adding a generic wrapper, extra config option, or helper library now will save time later." | Violates KISS and YAGNI. Follow the reuse escalation ladder, define narrow consumer interfaces only where boundaries require them, and avoid speculative indirection. |
