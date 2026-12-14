# GEMINI.md — Workspace Engineering Rules for KcalLift

This file defines mandatory rules always active across the **KcalLift** workspace. Every session must follow these instructions strictly.

---

## 1. Mandatory Root Context

Before writing or modifying any code, **ALWAYS** read the 5 root specification files:
1. [PRD.md](./PRD.md) — Product scope, personas, 2-repo strategy, quality bar, user flows, Definition of Done.
2. [ARCHITECTURE.md](./ARCHITECTURE.md) — Fixed stack (**Go Gin/GORM + Postgres/Redis + Next.js/Tailwind v4**), pitfalls, Clean Architecture, 3NF schema + seeding, Token Scopes, `{ data, meta, error }` envelope, `openapi.json`, caching + invalidation, monitoring.
3. [DESIGN.md](./DESIGN.md) — Dark Athletic Minimalism, `@theme` tokens, anti-AI-slop rules, dynamic filters, friendly `404`/`500` pages, Demo Fallback.
4. [PLAN.md](./PLAN.md) — **5 Sprints / 20 Issues** across `phase-1-core` and `phase-2-platform`.
5. [GEMINI.md](./GEMINI.md) — Engineering rules, red lines, Verification Gate, and Git workflow.

---

## 2. Operating Workflow (Anti-Doom-Loop & Git Hygiene)

1. **Research before planning**: Verify current library versions and pitfalls (Go/Gin/GORM/GenAI and Next.js/Tailwind) before locking steps in `PLAN.md`.
2. **Two-phase delivery (5 Sprints)**: Complete `phase-1-core` (Sprints 1–2) before `phase-2-platform` (Sprints 3–5).
3. **1 Issue = 1 Topic Branch = 1 PR = 1 Session**:
   - Read all 5 root docs at the start of every session.
   - Work on a dedicated topic branch (`feat/issue-N-short-slug`) and open a PR closing the issue.
   - **Atomic Plain Commits & Issue Linking**:
     - Every commit message must be **short, clear, and readable**, starting with an action verb — **omit colon prefixes** (e.g., `Add TDEE domain engine (Refs #12)`, `Fix meal filter pagination (Closes #13)`) and **always reference its GitHub Issue** (`Refs #N` for intermediate commits; `Closes #N` on the final commit or PR).
     - **Split multi-file changes into multiple small commits**: Never bundle unrelated edits into one big commit. Stage and commit by independent logical concern (e.g., separate commits for specs/docs, configs/CI/templates, skills, DB migrations/seeder, domain/service, handlers/API, UI components, unit/integration tests, or file cleanup deletions).
   - Keep `README.md` (setup, tech stack, features/screenshots, Mermaid ERD, resource links) synced whenever architecture, schema, or features change.

---

## 3. Clean Engineering Rules

- **Clean Architecture, Thin Client & 2-Repo API-First**:
  - **Backend (`backend/`)**: `Handler -> Service -> Repository -> Domain` + DI. 100% of business logic (TDEE, Workout Scoring, Closed-Loop Insight, Gemini AI) lives in the Go backend. Every endpoint goes through `/api/v1/*`, returns `{ data, meta, error }`, enforces JWT `Authorization: Bearer` with **Token Scopes**, and exports `openapi.json` (`swaggo/swag` + Scalar) for `web/` and future Repo 2 (`KcalLift-mobile`).
  - **Web (`web/`)**: `Component -> Hook -> Service` (**Thin Client**). TypeScript `strict: true`, zero `any` or `@ts-ignore`; validate forms/responses with `zod`; use `<Link prefetch>` & `next/dynamic`; consume types generated from `openapi.json`.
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
   - **NEVER** add billing/payment integrations or out-of-scope features listed in `PRD.md`.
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
| `plan` | Starting a Sprint/Issue or decomposing tasks in `PLAN.md` | `PRD.md`, `ARCHITECTURE.md`, `PLAN.md` |
| `impeccable` | Building/updating UI, dynamic filters, error pages, media optimization, UI states | `DESIGN.md`, `PRD.md` |
| `rls-audit` | DB 3NF/transactions, JWT Token Scopes, CSRF/XSS, uploads, caching, OpenAPI docs | `ARCHITECTURE.md`, `GEMINI.md` |
| `qa-guard` | Before risky commands or concluding tasks (enforces gates & `> 70%` coverage) | `GEMINI.md`, `ARCHITECTURE.md` |
| `systematic-debug` | Diagnosing bugs, slow query alerts, test/build failures, or API/DB integration issues | `ARCHITECTURE.md`, `GEMINI.md` |
| `review` | Final DoD, API contract, `PLAN.md`/`README.md` sync, and atomic commit/PR check | `PRD.md`, all 5 root docs |
