---
name: systematic-debug
description: >-
  Enforces evidence-based root-cause analysis and minimal reproduction before
  editing code when diagnosing bugs, build/test failures, UI layout defects,
  slow queries, auth/database errors, or external API timeouts. Use this skill
  whenever any command, test, or feature fails unexpectedly.
---

# Systematic Debug — Root-Cause First, Zero Guessing

This skill prevents trial-and-error doom loops by requiring reproducible evidence, log/metric inspection, and architectural isolation before applying a minimal fix.

## Mandatory 5-Step Procedure

1. **Capture Exact Symptoms & Reproduce Minimally**:
   - Record the exact failing action, inputs, HTTP status, structured logs, slow-query warnings, or compiler/test output.
   - Do not modify application code until you have observed the actual failure or narrowed down the failing log/line.
2. **Inspect Context & Documented Pitfalls**:
   - Read the failing module and check the pitfalls and architecture rules in `docs/specs/ARCHITECTURE.md` and `AGENTS.md`.
3. **Isolate by Architectural Layer**:
   - **Presentation / Styling Layer**: Check layout rules, responsive constraints, framework styling pitfalls, or client/server boundaries.
   - **Domain / Business Logic Layer**: Check pure calculation edge cases, boundary conditions, validation schemas, and test fixtures.
   - **Persistence / Auth / Caching Layer**: Check request context propagation, transaction boundaries, zero-value update quirks, token scopes/RBAC/CSRF checks, slow-query alerts, N+1 queries, cache invalidation, or async worker/context lifecycle bugs.
   - **External API / Infrastructure Layer**: Check timeouts, payload/MIME validation, environment configuration, rate limits, fallback triggers, and container/health checks.
4. **Prove the Root Cause Before Editing**:
   - State the exact file, symbol, and mechanism causing the failure based on observed evidence. If the first hypothesis is disproven, stop and gather fresh evidence rather than stacking speculative edits.
5. **Apply Minimal Fix & Re-Verify**:
   - Fix only the root cause, add or run a regression test covering the failure case, and run the full verification gate via `qa-guard`.

## Anti-rationalization

| Rationalization | Counter-rule |
| :--- | :--- |
| "Let me tweak a few lines and re-run to see if the error disappears." | Guess-and-check triggers doom loops. Prove the root cause from structured logs, stack traces, and code inspection before editing. |
| "I can wrap the call in a broad try/catch and return a default value to stop the crash." | Swallowing errors masks security, transaction, or contract failures. Surface real errors properly or use explicit graceful fallbacks defined in `PRD.md` and `DESIGN.md`. |
| "It must be a stale cache issue; let me wipe caches and retry without reading the trace." | Read the full diagnostic output and inspect cache-invalidation or layer behavior before assuming stale artifacts. |
| "Let me temporarily relax auth, scopes, or validation checks to see if the rest works." | Weakening security or validation violates `rls-audit` and `AGENTS.md`. Inspect tokens, scopes, headers, and payloads cleanly instead. |
