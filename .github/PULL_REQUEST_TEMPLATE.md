## Linked Issue
Closes #

## Summary
- Concise summary of changes and phase (`phase-1-core` or `phase-2-platform`).

## Engineering Checklist
- [ ] Verified alignment with `docs/specs/PRD.md`, `docs/specs/ARCHITECTURE.md`, `docs/specs/DESIGN.md`, `docs/specs/PLAN.md`, and `AGENTS.md`.
- [ ] Confirmed no `.env*`, hardcoded secrets, or debug leftovers are included.
- [ ] (UI) Verified `375px–1440px` responsiveness and Loading/Empty/Error/Fallback states (`@impeccable`).
- [ ] (Backend/API) Verified AuthN/Token Scopes, DB transactions, cache invalidation, and synced `openapi.json` (`@rls-audit`).
- [ ] Confirmed strict PR scope separation (no unrelated `README.md` edits, agent rule updates, or standalone roadmap-ticking commits).

## Verification Gate & Test Coverage (`@qa-guard`)
Paste actual command results after the final edit:
- [ ] Web: `pnpm typecheck && pnpm lint && pnpm build` (exit code 0)
- [ ] Backend: `go vet ./... && go test -race -coverprofile=coverage.out ./... && go build ./...` (exit code 0)
- [ ] Total Backend Coverage (Phase 2): `___%` (must exceed `70%`)
