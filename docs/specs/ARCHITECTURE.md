# ARCHITECTURE.md — KcalLift System Architecture

> **Purpose**: Locks the production tech stack (**Go + Next.js + PostgreSQL + Redis + Prometheus/Grafana**), Clean Architecture boundaries, 3NF schema + seeding, JWT Token Scopes, Slow Query Alerting, Caching + Invalidation, and the **2-Repo API-First contract** for future mobile expansion.

---

## 1. Fixed Tech Stack & Target Versions

| Layer | Technology / Library | Role & Scope |
| :--- | :--- | :--- |
| **Backend Core** | **Go `1.27.5`** + **Gin `v1.12`** (`github.com/gin-gonic/gin`) | Clean Architecture (`Handler -> Service -> Repository -> Domain`), REST API |
| **Database, Migrations & Seeder** | **PostgreSQL 16** + **GORM** (`gorm.io/gorm`) + **`golang-migrate`** + **Seeder (`cmd/seed`)** | 3NF schema, FK constraints, filter/join indexes, ACID `db.Transaction`, one-command seeder |
| **Validation & Security** | `go-playground/validator/v10` + string/HTML sanitization + **CSRF Protection** | Server-side validation, XSS/SQLi/CSRF defenses |
| **Auth & Token Scopes** | **JWT** (`golang-jwt/jwt/v5`, Access + Refresh Token with **`scopes`** claim) + `bcrypt` + **RBAC** | Stateless AuthN/AuthZ shared across Web and future Mobile |
| **API Docs & Contract** | Embedded OpenAPI `3.0.3` (`backend/docs/openapi.json`) + **Scalar** (`/docs`) + `API_DOCS.md` | Versioned OpenAPI spec for Web & Repo 2 client codegen |
| **External AI API** | **`google.golang.org/genai`** (`gemini-3.5-flash-lite`) | Multimodal Vision + Text Structured JSON Output, `context.WithTimeout` (`10s`), Demo Fallback |
| **Observability & Alerts** | `log/slog`, **Error Reporting Webhook**, **GORM Slow Query Alert Hook (`> 200ms`)**, `pprof`, **Prometheus + Grafana** | Structured JSON logs, critical alerts, slow-query tracking, CPU/RAM/Disk/Network monitoring |
| **Scalability & Caching** | **Goroutines Worker Pool**, **Redis 7** (`go-redis/v9`), **HTTP Cache Headers (`Cache-Control`, `ETag`)** + **Cache Invalidation** | Async image upload, cached workouts/dashboard, write-through invalidation, zero N+1 queries |
| **Object Storage** | **S3-Compatible** (**Cloudflare R2** prod / **MinIO** dev, local disk fallback) | Private meal photo storage (WebP `< 500KB`) with signed URL access |
| **Web (`web/`)** | **Next.js `16.5.x`** (App Router, SSR/Prefetching, React 19, TS strict) + **Tailwind CSS `4.3.x`** (`pnpm`) | Thin Client UI, mobile-first responsive, WebP `< 500KB` compression, `next/dynamic` |
| **Testing** | Go `testing` + `httptest` + SQLite in-memory GORM integration tests (`-race -coverpkg=./...`) + Web Vitest `5.1` | Unit, Integration & API tests exceeding **70% code coverage** (`71.4%` verified) |
| **Deploy & CI/CD** | `docker-compose.yml` (`backend`, `web`, `db`, `redis`, `minio`, `prometheus`, `grafana`), Multi-stage `Dockerfile`, GitHub Actions CI | `/health` probe, Vercel (`web/`) + Render/Railway/Fly.io (`backend/`) |

---

## 2. Verified Technical Pitfalls (Must Avoid)

### 2.1. Go / Gin / Goroutines
1. **NEVER pass `*gin.Context` into a Goroutine**: Gin recycles context objects immediately after the handler returns. Copy required values into a plain struct and use `context.Background()` with `context.WithTimeout` inside worker pools.
2. **Propagate `c.Request.Context()`**: Pass request context into every GORM, Redis, S3, and Gemini call so canceled client requests abort cleanly.
3. **Route Registration Order**: Register static routes (e.g., `/meals/summary`, `/workouts/exercises`) before parameterized routes (`/meals/:id`).

### 2.2. GORM (`gorm.io/gorm`) & `golang-migrate`
1. **Zero-Value `Updates` Trap**: `db.Model(&m).Updates(struct{...})` silently skips `0`, `false`, and `""`. Use `map[string]any{...}` or `.Select(...)` whenever updating zero values.
2. **Always bind context**: Use `db.WithContext(ctx)` and explicitly check `errors.Is(err, gorm.ErrRecordNotFound)`.
3. **Prevent N+1 Queries**: Use selective `Preload("Items")` or explicit `JOIN` + pagination on dynamic filters.
4. **Atomic Transactions**: Wrap all multi-table mutations (`meal_logs + meal_items`, `weight_logs + profiles`) inside `db.WithContext(ctx).Transaction(...)`.
5. **Schema Management**: Use `golang-migrate` SQL files for 3NF tables, FKs, and indexes instead of GORM `AutoMigrate` in production.

### 2.3. `google.golang.org/genai` & OpenAPI Contract
1. **Use Unified SDK Only**: Import `google.golang.org/genai`; never use deprecated `github.com/google/generative-ai-go/genai`.
2. **Timeout & Graceful Fallback**: Wrap Gemini calls with `context.WithTimeout(ctx, 3500*time.Millisecond)`, perform at most 1 transient retry, and return a **Graceful Demo Fallback** payload from `food_references` (`is_fallback: true`) if upstream fails or exceeds timeout.
3. **OpenAPI Sync Convention**: Keep `backend/docs/openapi.json` (embedded via `backend/docs/embed.go`) and `API_DOCS.md` synchronized with every route, scope, and DTO update in `internal/handler/router.go`.

### 2.4. Next.js 16 + Tailwind CSS v4 (`web/`)
1. **No `tailwind.config.js` / `.ts`**: Configure `@import "tailwindcss";`, `@theme`, and `@layer base` inside `web/src/app/globals.css`.
2. **v4 Utilities & Static Classes**: Use `bg-linear-to-*` instead of `bg-gradient-to-*`; never interpolate dynamic class strings (`text-${color}-400`).
3. **Web Performance**: Use `<Link prefetch>`, SSR where appropriate, client-side WebP `< 500KB` compression, `loading="lazy"` on meal thumbnails, and `next/dynamic` for heavy charts/sheets.

---

## 3. Two-Phase Delivery, Clean Architecture & 2-Repo API-First Strategy

### 3.1. Two-Phase Rollout (5 Sprints)
- **Phase 1 (`phase-1-core`, Sprints 1–2)**: Build 100% of the Web UX, responsive layouts, dynamic filter controls, and demo flows backed by a Thin-Client **Mock API Adapter** matching the exact `{ data, meta, error }` contract.
- **Phase 2 (`phase-2-platform`, Sprints 3–5)**: Build the Go backend, 3NF migrations + seeder, JWT Scopes, Gemini Vision + Worker Pool, Redis + HTTP caching/invalidation, Slow Query Alert + Prometheus/Grafana, `> 70%` test coverage, `openapi.json`, and production deployment.

### 3.2. Clean Architecture & Design Patterns
- **Backend (`backend/internal/`)**: `Handler -> Service -> Repository -> Domain` with centralized Dependency Injection in `cmd/api/main.go`.
  - **Strategy Pattern**: `TDEECalculator`, `WorkoutScorer`, `DailyInsightEngine`.
  - **Adapter Pattern**: `VisionAnalyzer` (Gemini vs. Demo Fallback), `ObjectStorage` (S3/MinIO vs. Local Disk).
- **Web (`web/src/`)**: `Component -> Hook -> Service` (**Thin Client** — zero TDEE/workout/AI business logic in UI components; zero raw `fetch` inside JSX).

### 3.3. Two-Repo Polyrepo & 5 API-First Invariants (Zero Refactor for Repo 2 Expo)
Repository 1 (`KcalLift`: `backend/` + `web/`) is strictly isolated from Repository 2 (`KcalLift-mobile` — React Native Expo for iOS & Android, post-v1.0) to keep builds, CI/CD, and agent context clean:
1. **Zero Business Logic on Client (Thin Client)**: 100% of BMR/TDEE/Macro math, Gemini Vision analysis, adaptive workout scoring, and closed-loop daily insights run in the Go backend (`backend/internal/domain/` & `service/`). UI portion sliders (`0.25x`–`2.5x`) only preview scaled numbers locally at 60fps; on save, the Go backend recomputes authoritative totals inside `db.Transaction`.
2. **Mobile-Ready Auth**: JWT Access + Refresh Tokens (`scopes` claim) via `Authorization: Bearer <token>` serve as the primary auth mechanism; Web CSRF guards cookie/form flows without blocking mobile Bearer clients.
3. **Strict Versioning & JSON Envelope (`/api/v1/...`)**:
   - Success: `{ "data": <payload>, "meta": { "request_id": "...", "pagination": {...}, "cache": "HIT|MISS" }, "error": null }`
   - Error (`4xx`/`5xx`): `{ "data": null, "meta": { "request_id": "..." }, "error": { "code": "ERROR_CODE", "message": "Human-readable message", "fields": {...} } }`
4. **Embedded `openapi.json`**: `backend/docs/openapi.json` (OpenAPI `3.0.3`, served at `/docs/openapi.json` and rendered via Scalar UI at `/docs`) defines the contract shared by `web/src/services/openapi/client.ts` and future Repo 2 (`KcalLift-mobile`).
5. **Mobile-Friendly Upload**: `POST /api/v1/ai/analyze-meal` accepts `multipart/form-data` (with optional Presigned URL support), enforced size limits, and server-side magic-byte MIME validation (`http.DetectContentType`).

---

## 4. Monorepo Directory Structure (Repo 1)

```text
KcalLift/
├── README.md
├── AGENTS.md
├── API_DOCS.md
├── docs/
│   ├── screenshots/                # Live UI captures (compact PNG)
│   ├── specs/                      # PRD.md, ARCHITECTURE.md, DESIGN.md, PLAN.md
│   └── wireframes/                 # Lightweight Figma wireframe PNG sheets
├── docker-compose.yml              # backend, web, postgres, redis, minio, prometheus, grafana
├── .env.example
├── .github/
│   ├── ISSUE_TEMPLATE/feature_task.md
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/ci.yml            # Go vet/test -race -cover (>70%) + Web typecheck/lint/build
├── .agents/skills/                 # 6 stack-agnostic agent skills
├── monitoring/
│   ├── prometheus.yml
│   ├── alert_rules.yml
│   └── grafana/
├── backend/
│   ├── Dockerfile
│   ├── go.mod
│   ├── cmd/
│   │   ├── api/main.go             # Entrypoint & DI wiring
│   │   └── seed/main.go            # One-command database seeder
│   ├── docs/                       # Embedded OpenAPI 3.0.3 (embed.go + openapi.json)
│   ├── migrations/                 # golang-migrate 3NF SQL files
│   └── internal/
│       ├── config/
│       ├── domain/                 # Single Source of Truth: Entities, TDEE, Workout Scoring, Daily Insight + JSON fixtures
│       ├── repository/             # GORM repositories + Slow Query Alert hook
│       ├── service/                # Business services, Transactions, Worker Pool, Cache Invalidation
│       ├── handler/                # Gin handlers, /health, /metrics, /docs, /debug/pprof
│       ├── middleware/             # JWT + RequireScopes, CSRF, Redis Rate Limit, ETag/Cache, slog + Alert webhook
│       └── infrastructure/         # Postgres, Redis, S3/MinIO, Gemini client
└── web/
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── app/                    # (auth), onboarding, (app)/*, error.tsx, not-found.tsx
        ├── components/             # ui/ + features/ (lazy-loaded charts, filter bars, portion slider)
        ├── hooks/
        ├── services/               # Generated OpenAPI client (/api/v1) + mockAdapter (Phase 1)
        └── lib/                    # WebP < 500KB compressor + UI zod schemas (Thin Client)
```

---

## 5. Database Schema (3NF, Indexes & Seeding)

1. **`users`**: `id (uuid PK)`, `email (unique)`, `password_hash`, `role ('user'|'admin')`, `scopes (text[])`, `created_at`, `updated_at`.
2. **`refresh_tokens`**: `id (uuid PK)`, `user_id (FK -> users ON DELETE CASCADE)`, `token_hash (unique)`, `expires_at`, `revoked_at`, `created_at`. Index `(user_id)`.
3. **`profiles`**: `user_id (PK, FK -> users ON DELETE CASCADE)`, `display_name`, `sex`, `age`, `height_cm`, `current_weight_kg`, `activity_level`, `goal`, `experience_level`, `equipment`, `workout_days_per_week`, `bmr`, `tdee`, `target_calories`, `target_protein_g`, `target_carbs_g`, `target_fat_g`, `timezone (default 'UTC')`, `onboarding_completed`, `updated_at`.
4. **`weight_logs`**: `id (uuid PK)`, `user_id (FK -> users)`, `weight_kg`, `logged_date (date)`, `note`, `created_at` — `UNIQUE (user_id, logged_date)`.
5. **`food_references`**: `id (uuid PK)`, `name`, `normalized_name`, `serving_unit`, `calories_per_serving`, `protein_g`, `carbs_g`, `fat_g`, `category` — Index `(normalized_name)` *(populated by seeder for quick suggestions and Demo Fallback)*.
6. **`meal_logs`**: `id (uuid PK)`, `user_id (FK -> users)`, `logged_date (date)`, `meal_type`, `title`, `source`, `raw_note`, `image_key`, `ai_confidence`, `portion_multiplier`, `total_calories`, `total_protein_g`, `total_carbs_g`, `total_fat_g`, `created_at`, `updated_at`. Indexes: `(user_id, logged_date DESC)`, `(user_id, meal_type)`, `(total_calories)`.
7. **`meal_items`**: `id (uuid PK)`, `meal_log_id (FK -> meal_logs ON DELETE CASCADE)`, `food_ref_id (uuid NULLABLE FK -> food_references ON DELETE SET NULL)`, `name`, `portion_text`, `calories`, `protein_g`, `carbs_g`, `fat_g`, `sort_order`. Index `(meal_log_id)`.
8. **`workout_programs`**: `id (text PK)`, `name`, `goal`, `experience_level`, `equipment`, `days_per_week`, `summary`, `is_active`, `created_at`, `updated_at`. Index `(goal, equipment, experience_level)`.
9. **`exercises`**: `id (uuid PK)`, `name`, `muscle_group`, `equipment`, `difficulty`, `default_sets`, `default_reps`, `rest_sec`, `cue`. Indexes: `(muscle_group, equipment, difficulty)`.
10. **`workout_program_exercises`** *(3NF join table)*: `id (uuid PK)`, `program_id (FK)`, `exercise_id (FK)`, `day_index`, `session_title`, `session_focus`, `sets`, `reps`, `rest_sec`, `sort_order`. Index `(program_id, day_index)`.
11. **`workout_completions`**: `id (uuid PK)`, `user_id (FK)`, `program_id (FK)`, `session_day_index`, `week_start_date (date)`, `completed_at` — `UNIQUE (user_id, program_id, session_day_index, week_start_date)`.

---

## 6. RESTful API Contract, Token Scopes, Caching & Monitoring

### 6.1. Endpoints & Token Scopes

| Endpoint | Method | Scopes / Access | Caching & Behavior |
| :--- | :--- | :--- | :--- |
| `/health` | `GET` | Public | Pings PostgreSQL, Redis, and storage availability |
| `/metrics` | `GET` | Internal / Prometheus | Prometheus metrics (HTTP latency, status codes, Go runtime, slow queries) |
| `/docs/*` | `GET` | Public | Scalar / Swagger UI + `openapi.json` for Web & Mobile codegen |
| `/debug/pprof/*` | `GET` | `admin` scope or Dev only | Go runtime profiling |
| `/api/v1/auth/*` | `POST` | Public (except `/logout`) | Register, Login, Refresh (token rotation), Logout + CSRF token |
| `/api/v1/profile` | `GET`, `PUT` | `read:profile` / `write:profile` | `Cache-Control: private, max-age=60`, `ETag`; invalidated on `PUT` |
| `/api/v1/weights` | `GET`, `POST` | `read:profile` / `write:profile` | `POST` runs `db.Transaction` (`weight_logs` + `profiles`) + invalidates cache |
| `/api/v1/dashboard/summary` | `GET` | `read:meals` | Daily totals, 7-day trend, `training_context` & `daily_insight` (`food_references`); Redis + `ETag` |
| `/api/v1/meals` | `GET`, `POST` | `read:meals` / `write:meals` | `GET` supports dynamic filters (`from`, `to`, `meal_type`, `min_cal`, `max_cal`, `q`, pagination); `POST` uses `db.Transaction` |
| `/api/v1/meals/:id` | `PUT`, `DELETE` | `write:meals` (Owner only) | Verifies `user_id == token.UserID`; `db.Transaction` + cache invalidation |
| `/api/v1/ai/analyze-meal` | `POST` | `ai:analyze` (Rate-limited) | `multipart/form-data`, Gemini Vision (`3.5s` timeout + fallback), Worker Pool S3 upload, magic-bytes MIME check |
| `/api/v1/workouts/recommendations` | `GET` | `read:workouts` | Rule-based Scoring Engine + Redis cache (`TTL 1h`) |
| `/api/v1/workouts/exercises` | `GET` | `read:workouts` | Dynamic filter (`muscle_group`, `equipment`, `difficulty`, `q`) + `Cache-Control: public, max-age=300` + `ETag` |
| `/api/v1/workouts/completions` | `GET`, `POST`, `DELETE` | `read:workouts` / `write:workouts` | Owner only; invalidates `dashboard` cache |
| `/api/v1/workouts/programs` | `POST`, `PUT`, `DELETE` | **`admin` scope only** | Invalidates `workouts:*` cache on mutation |

### 6.2. Observability, Slow Query Alert & Server Monitoring
- **Structured Logging (`log/slog`)**: JSON logs for every request (`request_id`, `user_id`, `method`, `path`, `status`, `latency_ms`); never log passwords, JWTs, or `GEMINI_API_KEY`.
- **Error Reporting Webhook**: Panic recovery and 5xx middleware dispatch alerts to Sentry or Discord/Telegram webhook (`ALERT_WEBHOOK_URL`).
- **GORM Slow Query Alert Hook**: Custom GORM logger measures every SQL query; queries exceeding `200ms` (`SLOW_QUERY_THRESHOLD_MS=200`) emit a `WARN slow_query` log, increment Prometheus `db_slow_queries_total`, and trigger an alert.
- **Prometheus + Grafana**: `docker-compose.yml` (`--profile monitoring`) provisions Prometheus scraping `/metrics` (`http_requests_total`, `http_request_errors_5xx_total`, `http_request_duration_ms_sum`, `db_slow_queries_total`) and Grafana, with alert rules in `monitoring/alert_rules.yml` for 5xx rate > 5%, slow query spikes, and host CPU/RAM > 85% (ready for `node-exporter`/`cadvisor` in cloud deployments).

### 6.3. Caching Strategy & Cache Invalidation
- **Redis Keys**: Prefix-invalidated keys (`dashboard:{userID}:*`, `workout:*`) plus fixed-window rate-limit keys (`rl:auth:*` at `30 req/min`, `rl:ai:*` at `10 req/min`, emitting `X-RateLimit-Limit` and `X-RateLimit-Remaining`).
- **HTTP Headers**: Return SHA-256 `ETag` (handling `If-None-Match` → `304 Not Modified`) on `200 GET` JSON endpoints alongside route-specific `Cache-Control` headers.
- **Invalidation**: Every mutating handler (`POST/PUT/DELETE` on meals, weights, profile, `workout_completions`, or workout programs) immediately invalidates affected Redis keys after the database transaction commits.
