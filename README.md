# KcalLift — AI Calorie Tracking & Adaptive Fitness Coach

A mobile-first fitness and nutrition platform combining instant AI meal logging (via photo or natural-language notes), Mifflin-St Jeor TDEE/macro planning, and adaptive workout recommendations—built with a **2-Repo API-First architecture** (`backend/` + `web/`) ready for cross-platform **Expo Mobile (`KcalLift-mobile`)** in Phase 2.

---

## 1. Getting Started

### 1.1. Run Full Stack with Docker Compose (Recommended)
> *(Full Docker Compose stack is activated starting in Sprint 3.)*

```bash
# 1. Copy environment template (never commit real .env files)
cp .env.example .env

# 2. Start Postgres 16, Redis 7, MinIO, Prometheus, Grafana, Go API & Next.js Web
docker compose up -d --build

# 3. Run database migrations & one-command seeder (exercises, food references, demo accounts)
docker compose exec backend go run ./cmd/seed
```

### 1.2. Local Development (Web & Backend)
- **Prerequisites**: Node.js `>= 22`, `pnpm`, Go `>= 1.26`, PostgreSQL 16, Redis 7.
- **Web (`web/`)**:
  ```bash
  cd web
  pnpm install
  pnpm dev
  ```
- **Backend (`backend/`)**:
  ```bash
  cd backend
  go mod download
  go run ./cmd/seed    # Seed reference data & demo accounts
  go run ./cmd/api     # Start RESTful API server on :8080
  ```

---

## 2. Project Overview & Tech Stack

### 2.1. Architecture Highlights
- **Two-Repo API-First Design**: Repo 1 (`KcalLift`: `backend/` + `web/`) acts as the **Single Source of Truth**. All business logic lives in the Go backend (`Thin Client` on Web), exposing versioned `/api/v1/*` JSON endpoints (`{ data, meta, error }`) and auto-generated `openapi.json` so Repo 2 (`KcalLift-mobile` — React Native Expo for iOS & Android) can generate its TypeScript client with zero backend refactoring.
- **Resilient User Experience**: Dark Athletic Minimalism UI with client-side WebP compression (`< 500KB`), a real-time **Human-in-the-Loop portion slider (`0.25x`–`2.5x`)**, **Closed-Loop Nutrition ↔ Training Sync**, and automatic **Demo Fallback** when external AI calls time out (`> 3s`).

### 2.2. Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Web (`web/`)** | Next.js `16.5.x` (App Router, SSR/Prefetching, React 19, TypeScript strict), Tailwind CSS `4.3.x`, `zod`, `lucide-react`, Client WebP Compression (`< 500KB`) |
| **Backend (`backend/`)** | Go `1.26+`, Gin, Clean Architecture (`Handler -> Service -> Repository -> Domain`), Goroutines Worker Pool |
| **Database & Seeding** | PostgreSQL 16, GORM, `golang-migrate` (3NF + Indexes), One-command Seeder (`cmd/seed`) |
| **Auth & API Docs** | JWT Access/Refresh Tokens with **Token Scopes** (`read:meals`, `write:meals`, `admin`, ...), `bcrypt`, CSRF protection, `swaggo/swag` + Scalar (`/docs` & `openapi.json`) |
| **External AI & Storage** | `google.golang.org/genai` (`gemini-2.5-flash` Structured JSON Output), S3-compatible (Cloudflare R2 / MinIO) |
| **Monitoring & Caching** | Redis 7 (`Cache-Control` / `ETag` + Invalidation + Rate Limit), `log/slog`, Error Webhook, GORM Slow Query Alert (`> 200ms`), `pprof`, Prometheus + Grafana |
| **Testing & DevOps** | Go `testing` + `testify` + `httptest` (`> 70%` Coverage), Multi-stage `Dockerfile`, GitHub Actions CI, `/health` |

---

## 3. Core Features & Screenshots

### Core MVP Capabilities
- **Auth, CSRF & TDEE Onboarding**: Secure registration/login, Mifflin-St Jeor BMR/TDEE calculation, and daily Protein/Carbs/Fat targets.
- **Dual-Mode Calorie Logger**: Snap/upload a meal photo (compressed client-side to WebP `< 500KB`) or enter natural-language notes → Gemini Vision Structured JSON → **Interactive Portion Slider (`0.25x`–`2.5x`)** + transactional save + **Graceful Demo Fallback**.
- **Adaptive Workout Recommender & Dynamic Filters**: Rule-based split scoring engine + dynamic database filtering across the exercise library (muscle group, equipment, difficulty, keyword) and meal history (date range, meal type, calorie range, keyword).
- **Dashboard & Closed-Loop Sync**: Macro donut/ring chart, daily calorie progress bar, 7-day trend chart, Training/Rest Day status, and a deterministic **Smart Daily Protein/Food Insight** powered by `food_references`.
- **Observability & Monitoring**: Structured `slog` JSON logs, error webhook alerts, GORM slow query detection (`> 200ms`), `pprof`, Swagger/Scalar UI, and Prometheus + Grafana dashboards.

### UI Previews & Screenshots

#### Responsive Shell & Core Screens (Figma Wireframes)
| Tokens & App Shell (`375px` / `>= 768px`) | Daily Dashboard & Closed-Loop Sync |
| :---: | :---: |
| ![Tokens and App Shell](docs/wireframes/00-tokens-and-app-shell.png) | ![Daily Dashboard and Closed-Loop Sync](docs/wireframes/03-dashboard-sync.png) |

| Dual-Mode Calorie Logger & Portion Slider | Adaptive Workouts & Profile |
| :---: | :---: |
| ![Calorie Logger and Portion Slider](docs/wireframes/04-calorie-logger-slider.png) | ![Workouts and Profile](docs/wireframes/05-workouts-and-profile.png) |

#### Live Production Captures
> *(Live runtime screenshots will be added upon completion of Sprint 2 and Sprint 5.)*

| View | Preview |
| :--- | :--- |
| **Daily Dashboard (Macro Ring, Insight & 7-Day Trend)** | `![Dashboard](docs/screenshots/dashboard.png)` *(Pending)* |
| **AI Calorie Logger & Portion Slider** | `![AI Logger](docs/screenshots/ai-logger.png)` *(Pending)* |
| **Adaptive Workouts & Dynamic Filters** | `![Workouts](docs/screenshots/workouts.png)` *(Pending)* |
| **Swagger / Scalar OpenAPI Docs** | `![API Docs](docs/screenshots/api-docs.png)` *(Pending)* |
| **Grafana Server & Slow Query Monitoring** | `![Grafana](docs/screenshots/grafana.png)` *(Pending)* |

---

## 4. Database Schema (3NF ERD)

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
        string sex
        smallint age
        numeric height_cm
        numeric current_weight_kg
        string activity_level
        string goal
        string equipment
        int bmr
        int tdee
        int target_calories
        string timezone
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
        string normalized_name
        string serving_unit
        int calories_per_serving
        numeric protein_g
        numeric carbs_g
        numeric fat_g
    }
    meal_logs {
        uuid id PK
        uuid user_id FK
        date logged_date
        string meal_type
        string title
        string source
        string image_key
        numeric portion_multiplier
        int total_calories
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
    }
    workout_programs {
        string id PK
        string name
        string goal
        string experience_level
        string equipment
        smallint days_per_week
        boolean is_active
    }
    exercises {
        uuid id PK
        string name
        string muscle_group
        string equipment
        string difficulty
        smallint default_sets
        string default_reps
        smallint rest_sec
    }
    workout_program_exercises {
        uuid id PK
        string program_id FK
        uuid exercise_id FK
        smallint day_index
        string session_title
        smallint sets
        string reps
    }
    workout_completions {
        uuid id PK
        uuid user_id FK
        string program_id FK
        smallint session_day_index
        date week_start_date
        timestamptz completed_at
    }
```

---

## 5. Additional Resources

- **UI Wireframes (Figma & PNG Sheets)**: [`docs/wireframes/`](./docs/wireframes/) • [Figma Design File](https://www.figma.com/design/QH8yqClbKPfpmQl1O8hKjc)
- **Live Demo (Web & API)**: *(Updated in Sprint 5)*
- **API Documentation (Scalar / Swagger, `openapi.json` & `API_DOCS.md`)**: *(Available at `/docs` in Sprint 4)*
- **Walkthrough Video**: *(Updated in Sprint 5)*
- **Demo Accounts (Database Seeder)**: *(Seeded via `cmd/seed` starting Sprint 3)*
