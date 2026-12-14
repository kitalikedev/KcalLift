---
name: review
description: >-
  Reviews implemented changes against the engineering quality bar, Definition of
  Done, and Git workflow rules in PRD.md, ARCHITECTURE.md, DESIGN.md, PLAN.md,
  and GEMINI.md before updating PLAN.md, README.md, and creating an issue-linked
  commit/PR. Use this skill at the end of every feature, Sprint, or milestone.
---

# Review — Quality Bar, DoD & Issue-Linked Commit Gate

This skill acts as the final quality checkpoint before updating `PLAN.md` / `README.md` and committing or opening a PR for an Issue.

## Mandatory Procedure

1. **Inspect Scope & Git Hygiene**:
   - Inspect version control status, current branch name, and diffs to confirm no secret files, debug logs, dead code, or out-of-scope edits are included.
   - Confirm work sits on an appropriate topic branch when required by `GEMINI.md` / `PLAN.md`.
2. **Cross-Check All 5 Root Documents**:
   - **`PRD.md`**: Meets MVP requirements, stays out of V2/Out-of-Scope, and satisfies the Engineering Quality Bar and Definition of Done criteria.
   - **`ARCHITECTURE.md`**: Respects Clean Architecture/layering boundaries, client/server separation, DB 3NF/transactions/seeding, token scopes/RBAC, API versioning & response envelope contracts, synced OpenAPI spec generation, caching + invalidation, and monitoring/logging requirements.
   - **`DESIGN.md`**: Complies with design tokens, anti-AI-slop rules, responsiveness, dynamic filter UX, friendly error pages, media/loading optimizations, and all required UI states.
   - **`GEMINI.md`**: Respects all red lines and coding standards.
3. **Confirm Verification, Coverage & Security Gates**:
   - Confirm `qa-guard` verification commands (including unit/integration/API tests and any required coverage threshold such as `> 70%`) passed after the final edit with exit code `0`.
   - Confirm `rls-audit` passed if persistence, auth/scopes, uploads, caching, or API routes were modified.
4. **Update `PLAN.md`, Sync `README.md` & Link Commit/PR**:
   - Check off (`[x]`) only the items in `PLAN.md` that fully satisfy every criterion above.
   - Update `README.md` deliverables (setup steps, features/screenshots, Mermaid ERD, or demo/API links) if affected by the change.
   - Inspect `git status` and split additions, edits, or deletions across multiple files into **multiple small, focused atomic commits grouped by logical layer/concern** (e.g., docs/specs, configs/templates, schema/migrations, domain/services, transport/API, UI views, tests, or cleanup deletions) — **never bundle excessive unrelated files into a single commit**.
   - Every single commit must use a **plain, clear, human-readable message starting with an action verb without colon prefixes** (e.g., `Add feature logic (Refs #12)` or `Fix validation bug (Closes #5)`) and explicitly reference its target issue (`Refs #<id>` for incremental commits; `Closes #<id>` for the final closing commit or PR), and PR notes must align with the repository PR template.

## Anti-rationalization

| Rationalization | Counter-rule |
| :--- | :--- |
| "The main happy path works in my browser, so the feature meets Definition of Done." | Happy path alone fails DoD. Verify layering, tests, coverage, error/empty states, responsiveness, docs, and quality standards in `PRD.md`. |
| "I will check off `PLAN.md` now and add the missing tests, docs, or `README.md` updates later." | Never check off incomplete work; unverified checkboxes and stale `README.md` deliverables cause context rot. |
| "I can commit straight to the default branch or bundle multiple features without issue links." | Follow the Git workflow in `GEMINI.md` and `PRD.md`: topic branches, atomic commits referencing `#issue`, and PRs linked to their Issues. |
| "Staging all added, edited, and deleted files into one big commit saves time." | Oversized commits break auditability, rollback safety, and code review clarity. Split multi-file changes into small atomic commits by concern, each referencing its issue (`Refs #<id>` / `Closes #<id>`). |
