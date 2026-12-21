# AGENTS.md — Workspace Engineering Rules for KcalLift

This file defines mandatory rules always active across the **KcalLift** workspace. Every session must follow these instructions strictly.

---

## 1. Mandatory Specification Context

Before writing or modifying any code, **ALWAYS** read the 5 core specification files:
1. [PRD.md](./docs/specs/PRD.md) — Product scope, personas, 2-repo strategy, quality bar, user flows, Definition of Done.
2. [ARCHITECTURE.md](./docs/specs/ARCHITECTURE.md) — Fixed stack (**Go Gin/GORM + Postgres/Redis + Next.js/Tailwind v4**), pitfalls, Clean Architecture, 3NF schema + seeding, Token Scopes, `{ data, meta, error }` envelope, `openapi.json`, caching + invalidation, monitoring.
3. [DESIGN.md](./docs/specs/DESIGN.md) — Dark Athletic Minimalism, `@theme` tokens, anti-AI-slop rules, dynamic filters, friendly `404`/`500` pages, Demo Fallback.
4. [PLAN.md](./docs/specs/PLAN.md) — **5 Sprints / 20 Issues** across `phase-1-core` and `phase-2-platform`.
5. [AGENTS.md](./AGENTS.md) — Engineering rules, red lines, Verification Gate, and Git/PR workflow.

---

## 2. Operating Workflow (Git, PR & Anti-Doom-Loop Hygiene)

1. **Research before planning**: Verify current library versions and pitfalls (Go/Gin/GORM/GenAI and Next.js/Tailwind) before locking steps in `docs/specs/PLAN.md`.
2. **Two-phase delivery (5 Sprints)**: Complete `phase-1-core` (Sprints 1–2) before `phase-2-platform` (Sprints 3–5).
3. **1 Issue = 1 Topic Branch = 1 PR = 1 Session**:
   - Read all 5 specification docs at the start of every session.
   - Work on a dedicated topic branch (`feat/issue-N-short-slug`, `fix/...`, `docs/...`, or `chore/...`) and open a PR using `.github/PULL_REQUEST_TEMPLATE.md`.
   - **Strict Atomic Commit Discipline**:
     - Every commit must represent **one complete, logical, self-contained change** that passes build/typecheck independently and can be safely `git revert`-ed without breaking the app.
     - **NEVER commit self-canceling trial-and-error pairs** (e.g., adding a draft file and deleting it in the next commit). Clean up or drop drafts locally before committing/pushing.
     - Keep feature branch history clean so PRs merge cleanly via `Create a merge commit` or `Rebase and merge` (do not rely on Squash and Merge to hide messy WIP commits).
     - Use **short, plain imperative messages starting with an action verb — omit colon prefixes** (e.g., `Add TDEE domain engine (Refs #12)`, `Fix meal filter pagination (Closes #13)`), always referencing its GitHub Issue (`Refs #N` / `Closes #N`) when tied to an Issue.
     - **Split multi-file changes by logical concern** (e.g., separate commits for configs/CI, DB migrations/seeder, domain/service, handlers/API, UI components, unit/integration tests).
   - **Strict PR Scope Separation**:
     - Never mix unrelated documentation tweaks (`README.md` edits, embedded images) or agent rule/config edits into feature (`feat`) or bugfix (`fix`) PRs. Keep `docs` and `chore` changes in dedicated PRs.
   - **No Progress-Ticking Commits**:
     - Do **NOT** create standalone commits solely to check off roadmap items (e.g., `Mark issue X complete in roadmap`).
     - Reference `Closes #<issue-number>` in the PR description so GitHub auto-closes the issue on merge.
     - Batch `docs/specs/PLAN.md` checkbox updates **once at the end of each Sprint** in a dedicated `docs` PR.
   - **Asset & README Hygiene**:
     - Avoid repeatedly committing updated PNG wireframes to Git history. Prefer compressed `.webp` for new static assets or link directly to Figma for ongoing design iterations.
     - Once live production screenshots are added in Sprints 2–5, collapse the wireframe preview table in `README.md` inside a `<details>` block so live demos stay prominent.

---

## 3. Clean Engineering Rules

- **KISS, SOLID, DRY & YAGNI Discipline (Mandatory Across All Code)**:
  - **KISS (Keep It Simple, Stupid)**: Prefer straightforward control flow, single-pass queries/fetches, reusable SDK/client instances, and language standard-library builtins over convoluted callback plumbing, over-segmented state hooks, or clever one-liners.
  - **SOLID**:
    - **SRP**: One cohesive domain responsibility per handler, service, repository, hook, and UI component (split by job, never by arbitrary line count).
    - **OCP & LSP**: Extend behavior via clean interfaces/composition (`TDEECalculator`, `WorkoutScorer`, UI primitive props) and preserve consistent error/return contracts across implementations.
    - **ISP & DIP**: Define narrow interfaces on the **consumer** side (`service`, `middleware`, `hooks` -> `KcalLiftApi`); never import `infrastructure` into `service`/`domain` or `services/mock` into production UI hooks, and never let HTTP handlers bypass `service` to call `repository` directly or own cache invalidation.
  - **DRY (Don't Repeat Yourself)**: Maintain a single authoritative source for auth claim extraction, request binding/validation, domain-to-HTTP error mapping, UI form primitives (`Select`, `PasswordInput`, error banners), option constants, and validation helpers.
  - **YAGNI (You Aren't Gonna Need It)**: Never ship unused config fields, uncalled repository/service methods, dead hook exports, unused UI variants, or half-wired infrastructure; reuse existing helpers -> stdlib -> installed dependencies before writing new code, and tag any deliberate temporary limit with `shortcut: <limit>, <upgrade trigger>`.
- **Clean Architecture, Thin Client & 2-Repo API-First**:
  - **Backend (`backend/`)**: `Handler -> Service -> Repository -> Domain` + DI. 100% of business logic (TDEE, Workout Scoring, Closed-Loop Insight, Gemini AI) lives in the Go backend. Every endpoint goes through `/api/v1/*`, returns `{ data, meta, error }`, enforces JWT `Authorization: Bearer` with **Token Scopes**, and exports `openapi.json` (`swaggo/swag` + Scalar) for `web/` and future Repo 2 (`KcalLift-mobile`).
  - **Web (`web/`)**: `Component -> Hook -> Service` (**Thin Client**). TypeScript `strict: true`, zero `any` or `@ts-ignore`; validate forms/responses with `zod`; use `<Link prefetch>` & `next/dynamic`; consume types generated from `openapi.json`.
  - **Demo Mode Contract Guardrail (Prevent Drift)**: Before building UI screens (`#5`–`#8`) on top of the Demo Mode store, define strict TypeScript interfaces and `zod` schemas in `web/` matching the 3NF ERD and `/api/v1/*` `{ data, meta, error }` contract in `docs/specs/ARCHITECTURE.md` (completed in `#4`).
- **Database, Transactions, Seeding & Concurrency**:
  - Wrap all multi-table writes (`meal_logs` + `meal_items`; `weight_logs` + `profiles`) in `db.WithContext(ctx).Transaction(...)`.
  - **Never** pass `*gin.Context` into a Goroutine; copy data first and use `context.Background()` with timeout.
  - Prevent N+1 queries (selective `Preload`/joins + pagination); check `errors.Is(err, gorm.ErrRecordNotFound)`; keep the **GORM Slow Query Alert (`> 200ms`)** hook active; invalidate affected Redis keys immediately after mutating transactions.
- **External AI, Security & Web Performance**:
  - Call `google.golang.org/genai` only from the Go backend with `context.WithTimeout`, 1 transient retry, and **Graceful Demo Fallback** on timeout (`> 3s`) or error.
  - Enforce CSRF protection for web cookie/form flows, magic-byte MIME validation (`http.DetectContentType`), Redis rate limiting, and structured JSON logging via `log/slog` + error webhook (never log secrets or PII).
  - **Tailwind CSS v4**: Do not create `tailwind.config.js`; use `@theme` & `@layer base` in `globals.css`, `bg-linear-to-*`, and static class names only. Compress meal images client-side to WebP `< 500KB`.

---

## 4. Red Lines (Strictly Forbidden)

1. **Secrets & Environment Files**:
   - **NEVER** read, modify, log, or stage `.env` or `.env.*` files (only `.env.example` with dummy placeholders is allowed).
   - **NEVER** hardcode `GEMINI_API_KEY`, `JWT_SECRET`, database passwords, S3 secrets, webhook URLs, or prefix any secret with `NEXT_PUBLIC_`.
2. **Mobile Scope, Billing & Feature Creep**:
   - **NEVER** create Expo, React Native, or mobile directories/packages (`mobile/`, `ios/`, `android/`) inside Repo 1 (belongs strictly to Repo 2 post-v1.0).
   - **NEVER** add billing/payment integrations or out-of-scope features listed in `docs/specs/PRD.md`.
3. **Destructive DB / Filesystem / Git Commands**:
   - **NEVER** run `rm -rf`, `DROP TABLE`, `DROP SCHEMA`, `TRUNCATE`, `git reset --hard`, `git push --force`, or delete production data.

---

## 5. Verification Gate (> 70% Backend Coverage)

From Sprint 1 onward, **before reporting any code task complete**, run the applicable commands after your final edit and verify exit code `0`:

- **Web (`web/`)**:
  ```bash
  pnpm typecheck
  pnpm lint
  pnpm build
  ```
  *(Run `pnpm test` as well whenever Web unit/integration tests exist.)*

- **Backend (`backend/`)**:
  ```bash
  go vet ./...
  go test -race -coverprofile=coverage.out ./...
  go tool cover -func=coverage.out
  go build ./...
  ```
  *(From Sprint 3 onward, **total Go test coverage must exceed 70%**. Whenever handlers or DTOs change, re-run `swag init -g cmd/api/main.go -o docs` to update `openapi.json` & Swagger.)*

---

## 6. Agent Workflow Skills (`.agents/skills/` — Stack-Agnostic)

| Skill | Activation Trigger | Primary References |
| :--- | :--- | :--- |
| `plan` | Starting a Sprint/Issue or decomposing tasks in `docs/specs/PLAN.md` | `docs/specs/PRD.md`, `docs/specs/ARCHITECTURE.md`, `docs/specs/PLAN.md` |
| `impeccable` | Building/updating UI, dynamic filters, error pages, media optimization, UI states | `docs/specs/DESIGN.md`, `docs/specs/PRD.md` |
| `rls-audit` | DB 3NF/transactions, JWT Token Scopes, CSRF/XSS, uploads, caching, OpenAPI docs | `docs/specs/ARCHITECTURE.md`, `AGENTS.md` |
| `qa-guard` | Before risky commands or concluding tasks (enforces gates & `> 70%` coverage) | `AGENTS.md`, `docs/specs/ARCHITECTURE.md` |
| `systematic-debug` | Diagnosing bugs, slow query alerts, test/build failures, or API/DB integration issues | `docs/specs/ARCHITECTURE.md`, `AGENTS.md` |
| `review` | Final DoD, API contract, PR scope separation, and revertible atomic commit check | `docs/specs/PRD.md`, all 5 spec docs |
