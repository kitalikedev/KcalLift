---
name: qa-guard
description: >-
  Blocks destructive database, filesystem, and git commands, protects forbidden
  files (.env*, billing configs), and enforces running all verification commands
  and coverage thresholds defined in AGENTS.md before reporting completion. Use
  this skill before executing risky commands or concluding any implementation task.
---

# QA Guard — Safety Gate, Verification & Coverage Enforcement

This skill prevents destructive actions, enforces workspace red lines, and blocks claiming task completion without running every verification command and coverage check declared in `AGENTS.md`.

## Mandatory Procedure

1. **Enforce Red Lines Before Acting (`AGENTS.md`)**:
   - Block reading, modifying, logging, or staging secret environment files (`.env`, `.env.*`; only `.env.example` with dummy placeholders is permitted).
   - Block unrequested billing/payment configurations or out-of-scope features defined in `PRD.md`.
   - Block destructive commands against databases, filesystems, or git history (recursive force deletes, table/schema drops, truncates, remote DB resets, hard resets, or force pushes).
   - Respect Specification/Milestone 0 locks: do not scaffold application code while awaiting specification approval.
2. **Read & Execute the Verification Gate (`AGENTS.md`)**:
   - Read the Verification Gate section of `AGENTS.md` (and `docs/specs/ARCHITECTURE.md` if applicable) to get the exact commands for every touched layer (linters, static analyzers, typecheckers, unit/integration/API tests, race detectors, coverage checks, builds, and API doc generation).
   - Ensure every new non-trivial logic path (branches, parsers, domain calculations, security/auth checks, data writes, or bug fixes) leaves at least one targeted test that fails when broken.
   - Confirm YAGNI & shortcut hygiene: zero dead config variables blocking startup, and any deliberate simplification with a known limit carries a `shortcut: <limit>, <upgrade trigger>` comment without cutting trust-boundary validation, data-loss error handling, security, or accessibility.
   - Run every applicable command **after your final edit** and inspect actual exit codes and output.
   - Where `AGENTS.md` defines a minimum **code coverage threshold** (e.g., `> 70%`), run the coverage command and verify the measured percentage meets or exceeds the threshold.
3. **Report Truthfully**:
   - Never claim checks or coverage passed from memory, and never suppress errors with compiler-ignore pragmas or unsafe casts.
   - Report the exact commands executed, pass/fail results, and measured coverage percentage.

## Anti-rationalization

| Rationalization | Counter-rule |
| :--- | :--- |
| "I only changed one line of styling or copy, so running the full verification gate is overkill." | Any code change after scaffolding requires running all applicable verification commands in `AGENTS.md` before completion. |
| "The tests pass, so checking coverage percentage is unnecessary." | If `AGENTS.md` / `PRD.md` mandates a coverage threshold, measure and report the actual coverage percentage before finishing. |
| "Adding a quick type bypass or disabling a lint rule gets the build green faster." | Bypassing static checks hides real defects and violates `AGENTS.md`. Fix the underlying type, schema, or contract issue properly. |
| "Wiping and recreating the database/history is faster than a forward fix." | Destructive reset/force commands violate project red lines. Use safe forward migrations and non-destructive git workflows. |
