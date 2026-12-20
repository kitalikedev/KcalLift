# PLAN.md — 5-Sprint Engineering Roadmap

> **Operating Rules**:
> 1. **1 Issue = 1 Topic Branch (`feat/issue-N-...`) = 1 PR = 1 Session**.
> 2. Read all 5 core specifications (`docs/specs/PRD.md`, `docs/specs/ARCHITECTURE.md`, `docs/specs/DESIGN.md`, `docs/specs/PLAN.md`, `AGENTS.md`) before writing code.
> 3. **Two-Phase Delivery**: Complete **Phase 1 (`phase-1-core`, Sprints 1–2)** before starting **Phase 2 (`phase-2-platform`, Sprints 3–5)**.
> 4. **Git Hygiene**: Write plain, revertible atomic commits starting with an action verb (no colon prefixes), keep PR scopes strictly separated (`feat` vs `docs`/`chore`), use `Closes #N` in PR descriptions (batch `PLAN.md` checkbox updates once at Sprint end), and pass `qa-guard` (`> 70%` backend coverage in Phase 2) + `review`.

---

## Verified Library Versions & Pitfalls

- **Go (`1.27.5`) + Gin + GORM + `golang-migrate` + Embedded OpenAPI `3.0.3`**:
  - Never pass `*gin.Context` into Goroutines; copy values and use `context.Background()` with timeout.
  - Propagate `c.Request.Context()` into all DB/Redis/External API calls; wrap multi-table writes in `db.WithContext(ctx).Transaction(...)`.
  - GORM `Updates(&struct)` skips zero values (`0`, `false`, `""`) — use `map[string]any` or `.Select(...)`; always check `errors.Is(err, gorm.ErrRecordNotFound)`.
  - Keep `backend/docs/openapi.json` (embedded via `backend/docs/embed.go`) and `API_DOCS.md` updated whenever handlers or DTOs change.
- **Gemini AI (`google.golang.org/genai`)**:
  - Never use legacy `github.com/google/generative-ai-go/genai`. Wrap calls with `context.WithTimeout` (`3.5s`), structured `ResponseSchema`, 1 transient retry, and **Graceful Demo Fallback**.
- **Next.js `16.5.x` + Tailwind CSS `4.3.x`**:
  - Do not create `tailwind.config.js`; use `@import "tailwindcss";`, `@theme`, and `@layer base`, `bg-linear-to-*`, static class names only, client-side WebP `< 500KB` compression, `<Link prefetch>`, and `next/dynamic`.

---

## Sprint 0 — Project Specifications & Workflow Setup (`#1` • `phase-1-core`)
- [x] Author 5 root specification docs (`PRD.md`, `ARCHITECTURE.md`, `DESIGN.md`, `PLAN.md`, `GEMINI.md`) for Go + Next.js, 2-Repo API-First (`Thin Client`), `{ data, meta, error }` envelope, and `openapi.json`.
- [x] Author `README.md` (setup, architecture, features, 11-table 3NF Mermaid ERD, links), `.gitignore`, and `.github/` Issue/PR templates.
- [x] Author 6 stack-agnostic workflow skills in `.agents/skills/`.
- [x] Set up GitHub labels, 6 Sprint milestones, 20 granular issues (`#1`–`#20`), and clean atomic commit history (`Closes #1`).
- [x] **Final specification sign-off before starting Sprint 1 (`#2`).**

---

## PHASE 1 — `phase-1-core` (Sprints 1–2: Web UX & Mock Contract)

### Sprint 1 — Web Foundation & Design System
- [x] `#2` (`feat/issue-2-web-scaffold`): Scaffold `web/` (Next.js 16 App Router, TS strict, Tailwind v4 `@theme` tokens, `pnpm`, `lucide-react`, `zod`), configure `Plus Jakarta Sans` + `JetBrains Mono` (`tabular-nums`), and build friendly `not-found.tsx` (`404`) & `error.tsx` (`500`) pages.
- [x] `#23` (`docs/web-wireframes`): Design full web UI wireframes in Figma and export lightweight PNG sheets into `docs/wireframes/` (`00`–`05`).
- [x] `#3` (`feat/issue-3-ui-primitives-shell`): Build `web/src/components/ui/` primitives (`Button`, `Card`, `Input`, `Slider`, `Badge`, `ProgressBar`, `Skeleton`, `EmptyState`) and responsive App Shell (`<Link prefetch>`, mobile Bottom Nav with safe-area, desktop Sidebar with **Demo Mode** toggle).
- [x] `#28` (`feat/issue-28-editorial-landing`): Refactor `/` to Editorial Athletic Minimalism (`hero-athlete.webp`, `habit-nutrition.webp`, `habit-training.webp`, pill CTAs, asymmetric Habit Bento grid).
- [x] `#4` (`feat/issue-4-webp-mock-contract`): Implement client-side **WebP `< 500KB`** image compressor, UI `zod` validators, Thin-Client **Mock API Adapter** (`{ data, meta, error }`), and Unit Tests.

### Sprint 2 — Core Web Experience & Demo Flows
- [x] `#5` (`feat/issue-5-auth-onboarding-ui`): Build `/login` and `/signup` screens (CSRF + per-field validation + 1-click Demo login) and 3-step TDEE Onboarding stepper (`/onboarding`).
- [x] `#6` (`feat/issue-6-dashboard-ui`): Build `/dashboard` with Macro Ring, Calorie progress bar, **Closed-Loop Sync** strip (Training/Rest Day + Smart Daily Insight), `next/dynamic` 7-day trend chart, and dynamic meal history filters.
- [x] `#7` (`feat/issue-7-calorie-logger-ui`): Build `/log` Dual-Mode Calorie Logger (photo WebP + natural-language note), **Human-in-the-Loop Portion Slider (`0.25x`–`2.5x`)**, item editor, Graceful Demo Fallback (`> 3s`), and nutrition disclaimer.
- [x] `#8` (`feat/issue-8-workouts-profile-ui`): Build `/workouts` (adaptive split view, weekly completion toggle, and dynamic Exercise Library filters) and `/profile` (body metrics, daily weight logger, TDEE recalculation).
- [x] `#36` (`feat/issue-36-ui-liquid-glass-motion`): Refine Liquid Glass surface system, purposeful CSS motion (`prefers-reduced-motion`), Landing telemetry pill & workflow switcher, live Sidebar target sync, and non-blocking filter transitions.

---

## PHASE 2 — `phase-2-platform` (Sprints 3–5: Go Backend, Hardening, Tests & Release)

### Sprint 3 — Go Backend, Schema, Seeding & Auth
- [x] `#9` (`feat/issue-9-go-backend-bootstrap`): Bootstrap `backend/` (Go `1.27`, Gin, GORM, `validator/v10`, `slog`, Clean Architecture `Handler -> Service -> Repository -> Domain` + DI), `docker-compose.yml` (Postgres 16, Redis 7, MinIO), `.env.example`, and `GET /health`.
- [x] `#10` (`feat/issue-10-db-migrations-seeder`): Write `golang-migrate` SQL migrations for all 11 3NF tables with FKs and filter/join indexes, plus 1-command Seeder (`go run ./cmd/seed`) for exercises, `food_references`, splits, and demo accounts.
- [x] `#11` (`feat/issue-11-jwt-scopes-csrf`): Implement `/api/v1/auth/*` (`bcrypt`, JWT Access/Refresh rotation with **Token Scopes** `RequireScopes`), web CSRF protection, and input sanitization.
- [x] `#12` (`feat/issue-12-tdee-profile-weights`): Implement Single-Source-of-Truth TDEE Engine in `backend/internal/domain/` (with JSON test vectors) and transactional `/api/v1/profile` & `/api/v1/weights` endpoints.

### Sprint 4 — Transactions, AI Vision, Caching & OpenAPI
- [x] `#13` (`feat/issue-13-meal-crud-filters`): Implement transactional `/api/v1/meals` CRUD (`db.Transaction`), ownership checks, `Preload` anti-N+1 queries, and dynamic filter endpoints for meal history & `/api/v1/workouts/exercises`.
- [x] `#14` (`feat/issue-14-workout-insight-api`): Implement Rule-based Adaptive Workout Scoring Engine, `/api/v1/workouts/recommendations`, `/api/v1/workouts/completions`, `admin`-scoped `/api/v1/workouts/programs`, and **Closed-Loop Daily Insight** in `GET /api/v1/dashboard/summary`.
- [x] `#15` (`feat/issue-15-gemini-worker-pool`): Integrate Gemini 2.5 Flash (`google.golang.org/genai`, `context.WithTimeout`, retry, Demo Fallback) on `POST /api/v1/ai/analyze-meal` (`multipart/form-data` + `http.DetectContentType` magic-byte MIME validation) and bounded **Goroutines Worker Pool** for S3/MinIO/local photo uploads.
- [x] `#16` (`feat/issue-16-redis-cache-openapi`): Implement **Redis Cache + HTTP `Cache-Control`/`ETag` (`304`) + Cache Invalidation** on writes, Redis rate limiter, embedded **`openapi.json` + Scalar (`/docs`)**, and `API_DOCS.md`.

### Sprint 5 — Observability, Testing, Integration & Release
- [x] `#17` (`feat/issue-17-observability-monitoring`): Configure `slog` error reporting webhook, **GORM Slow Query Alert Hook (`> 200ms`)**, `pprof` (admin/dev guard), and **Prometheus + Grafana** (`docker-compose.yml` + alert rules).
- [x] `#18` (`feat/issue-18-backend-tests-coverage`): Build comprehensive Go Unit, Integration, and API test suites (`go test -race -coverpkg=./... -coverprofile=coverage.out ./...`) exceeding **70% code coverage** (`71.4%`).
- [x] `#19` (`feat/issue-19-web-openapi-integration`): Build strict TypeScript OpenAPI-aligned HTTP client matching `backend/docs/openapi.json` and connect `web/` to Go API (enforcing Thin Client + Graceful Demo Fallback).
- [x] `#20` (`feat/issue-20-ci-deploy-release`): Finalize multi-stage `backend/Dockerfile` & `web/Dockerfile`, `app` profile in `docker-compose.yml`, and `.github/workflows/ci.yml` *(external cloud hosting deployment & walkthrough video require user credentials)*.

---

## Phase 2 Post-v1.0 (Separate Repository: `KcalLift-mobile`)
- Initialize Expo (React Native + TypeScript) in a separate repo for iOS & Android and generate the mobile client directly from Repo 1's `openapi.json` (never add mobile packages inside Repo 1).
