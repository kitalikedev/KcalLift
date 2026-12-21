---
name: review
description: >-
  Reviews implemented changes against the engineering quality bar, Definition of
  Done, and Git/PR workflow rules in docs/specs/* and AGENTS.md before creating
  strictly scoped, revertible atomic commits and issue-linked PRs. Use this
  skill at the end of every feature, Sprint, or milestone.
---

# Review — Quality Bar, DoD & Issue-Linked Commit Gate

This skill acts as the final quality checkpoint before committing or opening a PR for an Issue.

## Mandatory Procedure

1. **Inspect Scope, Blast Radius & Git Hygiene**:
   - Inspect version control status, current branch name, and diffs to confirm no secret files, debug logs, dead code, or out-of-scope edits are included.
   - Read connected code beyond the diff: whenever a signature, return value, or behavior changes, search every caller, test, fixture, and export across the repository.
   - Enforce **Strict PR Scope Separation**: never mix unrelated `README.md` tweaks, static image embeds, or agent rule edits into feature (`feat`) or bugfix (`fix`) PRs; keep `docs` and `chore` updates in dedicated PRs.
   - Confirm work sits on an appropriate topic branch when required by `AGENTS.md` / `docs/specs/PLAN.md`.
2. **Cross-Check All 5 Specification Documents**:
   - **`docs/specs/PRD.md`**: Meets MVP requirements, stays out of V2/Out-of-Scope, and satisfies the Engineering Quality Bar and Definition of Done criteria.
   - **`docs/specs/ARCHITECTURE.md`**: Respects Clean Architecture/layering boundaries, client/server separation, DB 3NF/transactions/seeding, token scopes/RBAC, API versioning & response envelope contracts, synced OpenAPI spec generation, caching + invalidation, and monitoring/logging requirements.
   - **`docs/specs/DESIGN.md`**: Complies with design tokens, anti-AI-slop rules, responsiveness, dynamic filter UX, friendly error pages, media/loading optimizations, and all required UI states.
   - **`AGENTS.md`**: Respects all red lines, Demo Mode contract guardrails, and coding standards.
3. **Audit KISS, SOLID, DRY & YAGNI Compliance**:
   - Evaluate changes in strict priority order: **Correct** (bugs, edge cases, broken callers) -> **Safe** (security, data loss, transactions) -> **Scale** (concurrency races, N+1 queries, unbounded memory/lists) -> **Tested** (risky paths have tests that fail when broken) -> **Fast** (real bottlenecks) -> **Lean (KISS / SOLID / DRY / YAGNI)**.
   - **SOLID**: Verify single domain responsibility per handler/service/component (SRP), consistent error/return contracts (LSP), narrow consumer-side interfaces (ISP), and strict inward dependency direction without handlers bypassing services or services importing infrastructure/mocks (DIP).
   - **KISS & DRY**: Eliminate duplicate validation/auth/error boilerplate, duplicate UI controls or option lists, redundant double-queries/double-fetches, and convoluted state/callback plumbing.
   - **YAGNI & Concrete-Case Gate**: Remove dead exports, unused config fields, uncalled methods, and unused variants. Every review finding must cite a concrete failing input or scenario; treat `shortcut: <limit>, <upgrade trigger>` comments as documented decisions unless expected load crosses the limit.
4. **Confirm Verification, Coverage & Security Gates**:
   - Confirm `qa-guard` verification commands (including unit/integration/API tests and any required coverage threshold such as `> 70%`) passed after the final edit with exit code `0`.
   - Confirm `rls-audit` passed if persistence, auth/scopes, uploads, caching, or API routes were modified.
5. **Create Clean, Revertible Atomic Commits & Issue-Linked PR**:
   - **No Progress-Ticking Commits**: Do NOT create standalone commits solely to check off roadmap items (`Mark issue X complete`). Reference `Closes #<id>` in the PR description so GitHub auto-closes the issue on merge, and batch `docs/specs/PLAN.md` checkbox updates once at the end of each Sprint in a dedicated `docs` PR.
   - **Self-Contained & Non-Canceling Commits**: Every commit must pass build/typecheck independently and be safely `git revert`-able. Never commit self-canceling draft-then-delete pairs; drop drafts locally before committing.
   - Inspect `git status` and split additions, edits, or deletions across multiple files into **small, focused atomic commits grouped by logical layer/concern** so PRs merge cleanly via `Create a merge commit` or `Rebase and merge`.
   - Every commit must use a **plain, clear imperative message starting with an action verb without colon prefixes** (e.g., `Add feature logic (Refs #12)` or `Fix validation bug (Closes #5)`) and align PR notes with `.github/PULL_REQUEST_TEMPLATE.md`.

## Anti-rationalization

| Rationalization | Counter-rule |
| :--- | :--- |
| "The main happy path works in my browser, so the feature meets Definition of Done." | Happy path alone fails DoD. Verify layering, tests, coverage, error/empty states, responsiveness, and quality standards in `docs/specs/PRD.md`. |
| "Let me toss a quick README tweak or roadmap checkbox commit into this feature PR." | Violates PR Scope Separation and No Progress-Ticking Commits in `AGENTS.md`. Keep `feat` PRs strictly focused; batch `PLAN.md` updates once at Sprint end in a dedicated `docs` PR. |
| "We can squash messy WIP or draft+delete commits when merging the PR." | Feature branch history must stay clean and revertible for Merge Commit / Rebase and Merge. Clean up drafts locally before committing. |
| "Staging all unrelated changes into one big commit saves time." | Oversized commits break auditability and rollback safety. Split multi-file changes into small, independently verifiable atomic commits by concern. |
| "Copy-pasting handler/hook boilerplate or leaving unused config/exports is harmless." | Violates DRY and YAGNI. Extract shared primitives/helpers, delete unused code, and keep every module aligned with KISS and SOLID boundaries. |
