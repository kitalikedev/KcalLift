# KcalLift — AI Calorie Tracking & Adaptive Fitness Coach

A mobile-first fitness and nutrition platform combining instant AI meal logging (via photo or natural-language notes), Mifflin-St Jeor TDEE/macro planning, and adaptive workout recommendations—built with a **2-Repo API-First architecture** (`backend/` + `web/`) ready for cross-platform **Expo Mobile (`KcalLift-mobile`)** post-v1.0.

---

## 1. Getting Started

### 1.1. Run Full Stack with Docker Compose (Recommended)

```bash
# 1. Copy environment template (never commit real .env files)
cp .env.example .env

# 2. Start Postgres 16, Redis 7, MinIO, Go API, Next.js Web, Prometheus & Grafana
docker compose --profile app --profile monitoring up -d --build

# 3. Apply SQL migrations and run the idempotent seeder (references + demo accounts)
psql "$DATABASE_URL" -f backend/migrations/000001_init_schema.up.sql
docker compose exec backend kcallift-seed
```

- **Web App**: `http://localhost:3000`
- **Go API**: `http://localhost:8080` (`GET /health`, `GET /metrics`)
- **Interactive API Docs (Scalar)**: `http://localhost:8080/docs` (`GET /docs/openapi.json`)
- **Grafana / Prometheus**: `http://localhost:3001` / `http://localhost:9090`

### 1.2. Local Development (Web & Backend)
- **Prerequisites**: Node.js `>= 22`, `pnpm` (`12.29+`), Go `>= 1.27`, PostgreSQL 16, Redis 7.
- **Web (`web/`)**:
  ```bash
  cd web
  pnpm install
  pnpm dev            # http://localhost:3000 (supports offline Demo Mode)
  ```
- **Backend (`backend/`)**:
  ```bash
  cd backend
  go mod download
  go run ./cmd/seed   # Seed reference foods, exercises, splits & dev accounts
  go run ./cmd/api    # Start RESTful API server on :8080
  ```

---

## 2. Project Overview & Tech Stack

### 2.1. Architecture Highlights
- **Two-Repo API-First Design**: Repo 1 (`KcalLift`: `backend/` + `web/`) acts as the **Single Source of Truth**. All business logic lives in the Go backend (**Thin Client** on Web), exposing versioned `/api/v1/*` JSON endpoints (`{ data, meta, error }`) and an embedded OpenAPI `3.0.3` spec (`backend/docs/openapi.json`) so future Repo 2 (`KcalLift-mobile` — React Native Expo for iOS & Android) consumes the same contract with zero backend refactoring.
- **Resilient User Experience**: Single-font (`Plus Jakarta Sans` + `tabular-nums`) Periwinkle-Violet & Teal **Liquid Glass** UI supporting both Obsidian Dark and Pearlescent Light modes, client-side WebP compression (`< 500KB`), a real-time **Human-in-the-Loop portion slider (`0.25x`–`2.50x`)**, tactile hover/click motion, **Closed-Loop Nutrition ↔ Training Sync**, and automatic **Demo Fallback** when external AI calls time out (`> 3.5s`) or run offline.

### 2.2. Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Web (`web/`)** | Next.js `16.5.1` (App Router, Cache Components, React `19.3.1`, TypeScript strict), Tailwind CSS `4.3.3`, `zod` `4.6`, `lucide-react`, Client WebP Compression (`< 500KB`) |
| **Backend (`backend/`)** | Go `1.27.5`, Gin `v1.12`, Clean Architecture (`Handler -> Service -> Repository -> Domain`), bounded Goroutines Worker Pool |
| **Database & Seeding** | PostgreSQL 16, GORM `v1.31`, SQL migrations (`000001_init_schema.{up,down}.sql`, 11 3NF tables + indexes), idempotent Seeder (`cmd/seed`) |
| **Auth & API Docs** | HS256 JWT Access/Refresh Tokens with rotation & **Token Scopes** (`read:meals`, `write:meals`, `ai:analyze`, `admin`, ...), `bcrypt`, double-submit CSRF, embedded OpenAPI `3.0.3` + Scalar UI (`/docs`) |
| **External AI & Storage** | `google.golang.org/genai` `v1.85` (`gemini-3.5-flash-lite` Structured JSON Output + `10s` timeout/retry/fallback), S3-compatible endpoint health (MinIO dev / R2 prod) + path-guarded local fallback |
| **Monitoring & Caching** | Redis 7 (`go-redis/v9` fail-soft + `ETag`/`304` + prefix invalidation + fixed-window rate limit), `log/slog` JSON logs, webhook alerter, GORM Slow Query Alert (`> 200ms`), `pprof` (`admin`, non-prod), Prometheus + Grafana |
| **Testing & DevOps** | Go `testing` + `httptest` + SQLite in-memory GORM integration tests (`76.2%` coverage), Vitest `5.1` (`24/24` tests), Playwright E2E (`5/5` specs), multi-stage non-root `Dockerfile`s, GitHub Actions CI |

---

## 3. Core Features & Screenshots

### Core MVP Capabilities
- **Auth, CSRF & TDEE Onboarding**: Secure registration/login, refresh token rotation, Mifflin-St Jeor BMR/TDEE calculation, and daily Protein/Carbs/Fat targets.
- **Dual-Mode Calorie Logger**: Snap/upload a meal photo (compressed client-side to WebP `< 500KB`) or enter natural-language notes → Gemini Vision Structured JSON → **Interactive Portion Slider (`0.25x`–`2.50x`)** + transactional save + **Graceful Demo Fallback**.
- **Adaptive Workout Recommender & Dynamic Filters**: Rule-based split scoring engine + dynamic database filtering across the exercise library (muscle group, equipment, difficulty, keyword) and meal history (date range, meal type, calorie range, keyword).
- **Dashboard & Closed-Loop Sync**: Macro donut/ring chart, daily calorie progress bar, 7-day trend chart, Training/Rest Day status, and a deterministic **Smart Daily Protein/Food Insight** powered by `food_references`.
- **Observability & Monitoring**: Structured `slog` JSON logs, error webhook alerts, GORM slow query detection (`> 200ms`), `pprof`, Scalar OpenAPI UI, and Prometheus + Grafana alert rules.

### Live Application Previews

| Editorial Landing — Dark (`/`) | Editorial Landing — Light (`/`) |
| :---: | :---: |
| ![Editorial Landing Dark](docs/screenshots/landing.png) | ![Editorial Landing Light](docs/screenshots/landing-light.png) |

| Daily Dashboard — Dark (`/dashboard`) | Daily Dashboard — Light (`/dashboard`) |
| :---: | :---: |
| ![Daily Dashboard Dark](docs/screenshots/dashboard.png) | ![Daily Dashboard Light](docs/screenshots/dashboard-light.png) |

| Dual-Mode Calorie Logger & Portion Slider (`/log`) | Mobile Dashboard (`390px`) |
| :---: | :---: |
| ![Calorie Logger and Portion Slider](docs/screenshots/ai-logger.png) | ![Mobile Dashboard](docs/screenshots/dashboard-mobile.png) |

| Adaptive Workouts Split (`/workouts`) | Dynamic Exercise Library (`/workouts`) |
| :---: | :---: |
| ![Adaptive Workouts Split](docs/screenshots/workouts.png) | ![Dynamic Exercise Library](docs/screenshots/exercise-library.png) |

| Profile, Weight Sparkline & TDEE (`/profile`) | Scalar OpenAPI 3.0.3 Reference (`/docs`) |
| :---: | :---: |
| ![Profile and TDEE Breakdown](docs/screenshots/profile.png) | ![Scalar OpenAPI Docs](docs/screenshots/api-docs.png) |

| Grafana + Prometheus Metrics (`:3001`) |
| :---: |
| ![Grafana Prometheus Monitoring](docs/screenshots/grafana.png) |

<details>
<summary><strong>Initial Figma Wireframe Sheets (Design Archive)</strong></summary>

| Tokens & App Shell (`375px` / `>= 768px`) | Landing & Friendly Error Pages |
| :---: | :---: |
| ![Tokens and App Shell](docs/wireframes/00-tokens-and-app-shell.png) | ![Landing and Friendly Error Pages](docs/wireframes/01-landing-and-errors.png) |

| Auth & Onboarding | Daily Dashboard & Closed-Loop Sync |
| :---: | :---: |
| ![Auth and Onboarding](docs/wireframes/02-auth-and-onboarding.png) | ![Daily Dashboard and Closed-Loop Sync](docs/wireframes/03-dashboard-sync.png) |

| Dual-Mode Calorie Logger & Portion Slider | Adaptive Workouts & Profile |
| :---: | :---: |
| ![Calorie Logger and Portion Slider](docs/wireframes/04-calorie-logger-slider.png) | ![Workouts and Profile](docs/wireframes/05-workouts-and-profile.png) |

</details>

---

## 4. Verification & Quality Snapshot

| Check | Command | Latest Result |
| :--- | :--- | :--- |
| **Go Backend** | `go vet ./... && go test -race -coverpkg=./... ./... && go build ./...` | Passing (**`75.3%`** total coverage, CI enforces `> 70%`) |
| **Web Client** | `pnpm typecheck && pnpm lint && pnpm test && pnpm build` | Passing (**`23/23`** Vitest tests, **`11/11`** routes) |
| **Playwright E2E** | `pnpm test:e2e` | Passing (**`5/5`** core journeys, Dark/Light & `375px`/`1440px`) |
| **Docker Compose** | `docker compose --profile monitoring --profile app config --quiet` | Valid (`postgres`, `redis`, `minio`, `backend`, `web`, `prometheus`, `grafana`) |

---

## 5. Database Schema (3NF ERD)

```mermaid
erDiagram
    users ||--o{ refresh_tokens : has
    users ||--|| profiles : owns
    users ||--o{ weight_logs : records
    users ||--o{ meal_logs : logs
    users ||--o{ workout_completions : completes
    meal_logs ||--|{ meal_items : contains
    food_references ||--o{ meal_items : references
    workout_programs ||--|{ workout_program_exercises : includes
    exercises ||--o{ workout_program_exercises : scheduled_in
    workout_programs ||--o{ workout_completions : tracked_by

    users {
        uuid id PK
        string email UK
        string password_hash
        string role
        text_array scopes
        timestamptz created_at
    }
    refresh_tokens {
        uuid id PK
        uuid user_id FK
        string token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
    }
    profiles {
        uuid user_id PK,FK
        string display_name
        string sex
        integer age
        numeric height_cm
        numeric current_weight_kg
        string activity_level
        string goal
        string experience_level
        string equipment
        integer workout_days_per_week
        int bmr
        int tdee
        int target_calories
        int target_protein_g
        int target_carbs_g
        int target_fat_g
        string timezone
        boolean onboarding_completed
    }
    weight_logs {
        uuid id PK
        uuid user_id FK
        numeric weight_kg
        date logged_date
        string note
    }
    food_references {
        uuid id PK
        string name
        string normalized_name UK
        string serving_unit
        int calories_per_serving
        numeric protein_g
        numeric carbs_g
        numeric fat_g
        string category
    }
    meal_logs {
        uuid id PK
        uuid user_id FK
        date logged_date
        string meal_type
        string title
        string source
        string raw_note
        string image_key
        string ai_confidence
        numeric portion_multiplier
        int total_calories
        numeric total_protein_g
        numeric total_carbs_g
        numeric total_fat_g
    }
    meal_items {
        uuid id PK
        uuid meal_log_id FK
        uuid food_ref_id FK
        string name
        string portion_text
        int calories
        numeric protein_g
        numeric carbs_g
        numeric fat_g
        int sort_order
    }
    workout_programs {
        string id PK
        string name
        string goal
        string experience_level
        string equipment
        integer days_per_week
        boolean is_active
    }
    exercises {
        uuid id PK
        string name UK
        string muscle_group
        string equipment
        string difficulty
        integer default_sets
        string default_reps
        integer rest_sec
    }
    workout_program_exercises {
        uuid id PK
        string program_id FK
        uuid exercise_id FK
        integer day_index
        string session_title
        string session_focus
        integer sets
        string reps
        integer rest_sec
        integer sort_order
    }
    workout_completions {
        uuid id PK
        uuid user_id FK
        string program_id FK
        integer session_day_index
        date week_start_date
        timestamptz completed_at
    }
```

---

## 6. Seeded Development Accounts

Running `go run ./cmd/seed` (or `docker compose exec backend kcallift-seed`) idempotently inserts `10` food references, `14` exercises, `3` workout programs (`17` scheduled links), and two dev accounts:

| Role | Email | Non-Production Default Password | Notes |
| :--- | :--- | :--- | :--- |
| Standard User | `alex@kcallift.app` | `DemoPass123!` | Full user scopes + completed profile (`Alex Morgan`) |
| Admin | `admin@kcallift.app` | `AdminPass123!` | Includes `admin` scope for `/api/v1/workouts/programs` & `/debug/pprof` |

> In `APP_ENV=production`, `SEED_DEMO_PASSWORD` and `SEED_ADMIN_PASSWORD` are strictly required (defaults are disabled).

---

## 7. Specifications & Documentation

- **Product Requirements**: [`docs/specs/PRD.md`](./docs/specs/PRD.md)
- **System Architecture**: [`docs/specs/ARCHITECTURE.md`](./docs/specs/ARCHITECTURE.md)
- **Design System**: [`docs/specs/DESIGN.md`](./docs/specs/DESIGN.md)
- **5-Sprint Roadmap**: [`docs/specs/PLAN.md`](./docs/specs/PLAN.md)
- **REST API Reference**: [`API_DOCS.md`](./API_DOCS.md) • [`backend/docs/openapi.json`](./backend/docs/openapi.json) • Scalar UI at `/docs`
- **Monitoring Config**: [`monitoring/`](./monitoring/) (`prometheus.yml`, `alert_rules.yml`, Grafana datasource provisioning)
- **UI Wireframes (Figma & Archive PNGs)**: [`docs/wireframes/`](./docs/wireframes/) • [Figma Design File](https://www.figma.com/design/QH8yqClbKPfpmQl1O8hKjc)
