# PRD.md — KcalLift Product Requirements Document

> **Status**: v1.0 Complete — Implemented, verified (`71.4%` Go coverage, `17/17` Web tests), and ready for release  
> **Horizon**: 5-week delivery cadence (**5 Sprints**)  
> **Multi-Platform Architecture (Polyrepo)**: **Repo 1 (`KcalLift`)** contains `backend/` (Go) + `web/` (Next.js) — **Repo 2 (`KcalLift-mobile`, Phase 2)** is **React Native (Expo + TypeScript)** for iOS & Android sharing the same Go RESTful API & `openapi.json`  
> **Application Language**: English (AI meal analysis supports both international and Vietnamese dishes)

---

## 1. Product Vision & Goals

**KcalLift** is a fitness-oriented calorie and macro tracking platform paired with adaptive workout recommendations, engineered around three core principles:

1. **Production-Grade Engineering**: Clean Architecture (`Handler -> Service -> Repository -> Domain` + DI), normalized 3NF PostgreSQL schema with atomic transactions, JWT Token Scopes, auto-generated `openapi.json`, observability (slow query alerts, structured logging, Prometheus + Grafana), Redis/HTTP caching with invalidation, and `> 70%` automated test coverage.
2. **Frictionless UX & Resilience**: Crisp **Dark Athletic Minimalism** UI, solving AI portion estimation drift with an interactive **Human-in-the-Loop portion slider (`0.25x`–`2.5x`)**, and staying resilient offline or under API latency via **Demo Mode / Graceful Fallback**.
3. **Two-Repo API-First Portability (Zero Refactor)**: 100% of business logic lives in the Go backend (**Thin Client** for Web and Mobile). Every endpoint serves `/api/v1/*` with a standardized `{ data, meta, error }` JSON envelope, `Authorization: Bearer <token>` auth, and synced `openapi.json` so Repo 2 (Expo) can plug in seamlessly.

---

## 2. Target Personas

| Persona | Primary Goal | Context & Behavior | Core Needs |
| :--- | :--- | :--- | :--- |
| **Alex — Busy Professional (Cut)** | Fat loss while preserving lean mass (~300–500 kcal deficit) | Eats takeout and meal prep; trains 3–4x/week | Snap meal photo or type a quick note, drag portion slider to adjust rice/carbs, filter meal history by calories/date |
| **Ryan — Intermediate Lifter (Lean Bulk)** | Controlled muscle gain (~200–300 kcal surplus) | Cooks + eats out; runs Upper/Lower or PPL 4–5x/week | Hit daily Protein & Carbs around training days, track 7-day intake trend, filter exercises by muscle group |
| **Maya — Fitness Beginner (Maintain / Recomp)** | Sustainable body recomposition & habit building | Trains at home (dumbbells) or calisthenics 3x/week | Simple TDEE onboarding, equipment-filtered workouts without gym machines, effortless daily check-ins |

---

## 3. Feature Scope: MVP (v1.0) vs. Phase 2

### 3.1. MVP Features (v1.0 — 5 Core Modules)

#### Module 1: Auth & Profile
- Registration, login, and logout (`bcrypt` password hashing, JWT Access + Refresh Tokens with **Token Scopes**).
- **CSRF protection** for web cookie/form flows and strict server-side input validation + sanitization with clear per-field error messages.
- **Profile & Weight Tracking**: Update body metrics, equipment, daily weight (atomic DB Transaction updating `weight_logs` + `profiles`), and recalculate TDEE/Macro targets.

#### Module 2: Onboarding & TDEE Engine
- 3-step Onboarding stepper collecting: biological sex, age, height (cm), weight (kg), activity level (`1.2`–`1.9`), experience level (`beginner` / `intermediate` / `advanced`), weekly frequency (`2`–`6` days), equipment (`full_gym` / `home_dumbbell` / `bodyweight`), and goal (`cut` / `maintain` / `bulk`).
- Server-side calculation of **BMR** (Mifflin-St Jeor), **TDEE**, and daily **Calorie & Macro (Protein / Carbs / Fat)** targets (with optional user override).

#### Module 3: Dual-Mode Calorie Logger
- Users **capture/upload a meal photo** (compressed client-side to **WebP `< 500KB`**) OR **type a natural-language note** (e.g., *"Grilled chicken breast 180g, 1 cup jasmine rice, iced coffee"* or *"1 bowl beef pho"*), or combine both.
- Backend invokes **Gemini Vision API** with **Structured JSON Schema Output** returning itemized foods, portion estimates, Calories/P/C/F, and confidence level (`high` | `medium` | `low`).
- **Human-in-the-Loop Review (Mandatory before save)**:
  - Interactive **Portion Multiplier Slider (`0.25x`–`2.5x`)** scaling all items in real time.
  - Inline edit, add, or remove individual items before saving (persisted via atomic **DB Transaction** across `meal_logs` + `meal_items`).
- **Graceful Fallback (Demo Mode)**: If the external AI call fails or times out (`> 3s`), or when **Demo Mode** is toggled on, smoothly fall back to reference food estimates (backed by seeded `food_references`) or direct manual entry.
- **Nutrition Disclaimer**: Clearly state that AI nutrition estimates are informational approximations and not a substitute for clinical dietary advice.

#### Module 4: Adaptive Workout Recommender & Dynamic Filtering
- **Rule-based Scoring Engine**: Scores and recommends optimal training splits and exercise prescriptions (Muscle Group, Sets × Reps, Rest seconds, Technique cue) tailored to TDEE goal, experience, weekly days, and equipment.
- Mark weekly sessions complete and track consistency.
- **Dynamic Database Query & Filtering**:
  - **Exercise Library**: Filter dynamically by search query, muscle group (`chest`, `back`, `legs`, `shoulders`, `arms`, `core`), equipment (`full_gym`, `home_dumbbell`, `bodyweight`), and difficulty.
  - **Meal History**: Query and filter dynamically by date range, meal type (`breakfast`/`lunch`/`dinner`/`snack`), calorie range, and food keyword.

#### Module 5: Visual Dashboard & Closed-Loop Sync
- Daily **Macro Donut/Ring chart** (Protein / Carbs / Fat) and **Calories Remaining / Consumed / Target** progress bar.
- **Closed-Loop Nutrition ↔ Training Sync**:
  - Connects the active weekly workout plan to the Dashboard to show **Training Day** vs. **Rest Day** and today's scheduled session.
  - Displays a **1-line Smart Daily Insight** (pure deterministic rule engine, `0ms`, zero AI calls): computes remaining Calories & Protein relative to training status and suggests 1–2 high-protein foods from seeded `food_references` (e.g., *"Upper Body Day — 38g Protein remaining. Quick add: 150g chicken breast or Greek yogurt + banana."*).
- **7-Day Calorie Trend Chart** and today's meal list (view WebP thumbnails, edit, delete).

### 3.2. Phase 2 / Post-v1.0 & Out of Scope
- **Phase 2 (Repo 2 — `KcalLift-mobile` with React Native Expo + TypeScript for iOS & Android)**: Initialized in a separate repository post-v1.0, syncing `openapi.json` from Repo 1 via `openapi-typescript` / `orval`, adding native camera capture, haptics, Sign in with Apple, Apple HealthKit / Google Health Connect sync, granular set/rep/weight Workout Logger, 14-day adaptive TDEE, Barcode Scanner & Saved Meals, and SaaS Billing.
- **Out of Scope (Repo 1)**: Never create Expo/Mobile directories or packages inside Repo 1; no social feed/community, 1-on-1 coaching chat, self-hosted exercise video streaming, medical meal plans, or billing/payment integrations in v1.0.

---

## 4. Engineering Quality Bar

| Area | Standard Enforced | Controlling Doc / Skill |
| :--- | :--- | :--- |
| **Architecture** | Clean Architecture (`Handler -> Service -> Repository -> Domain`), DI, Strategy/Adapter patterns, Thin Client Web | `ARCHITECTURE.md` / `@review` |
| **Frameworks & UX** | Idiomatic Go (Gin/GORM) & Next.js/Tailwind v4; responsive `375px–1440px`; usability, aesthetics, user-friendliness | `DESIGN.md` / `@impeccable` |
| **Data Integrity** | 3NF PostgreSQL schema, `golang-migrate`, indexes, 1-command Seeder, validation/sanitization, ACID DB Transactions | `ARCHITECTURE.md` / `@rls-audit` |
| **API Security & Docs** | JWT AuthN + Token Scopes/RBAC + ownership checks, standardized `{ data, meta, error }` envelope, embedded `openapi.json` + Scalar (`/docs`) + `API_DOCS.md` | `@rls-audit` / `@review` |
| **External AI Resilience** | `context.WithTimeout`, retry policy, HTTP error handling, **Graceful Demo Fallback**, strict secret isolation | `AGENTS.md` / `@qa-guard` |
| **Scale & Caching** | Bounded Goroutines Worker Pool, Redis + `Cache-Control`/`ETag` + Cache Invalidation on writes, zero N+1 queries | `ARCHITECTURE.md` / `@review` |
| **Testing** | Automated Unit, Integration & API test suites exceeding **70% code coverage** | `@qa-guard` / `@review` |
| **Web Performance** | Client-side WebP `< 500KB`, `next/dynamic` code-splitting, `<Link prefetch>`, lazy images (`< 1.5s` load target) | `DESIGN.md` / `@impeccable` |
| **Observability & SecOps** | OWASP defenses (XSS/SQLi/CSRF, magic-bytes MIME, Redis rate limits), `slog` JSON + error webhook, GORM Slow Query Alert (`> 200ms`) | `@rls-audit` / `@systematic-debug` |
| **Deployment & Ops** | Multi-stage Dockerfiles, `docker-compose.yml`, GitHub Actions CI/CD, `/health`, Prometheus + Grafana server monitoring | `ARCHITECTURE.md` / `@qa-guard` |

---

## 5. Core User Flows

1. **Auth & TDEE Onboarding**: `Register/Login (CSRF + validation)` → `3-Step Onboarding` → `Review BMR/TDEE/Macro` → `Enter Dashboard`.
2. **Dual-Mode Calorie Logger**: `Log Meal` → `Photo (WebP < 500KB) or Note` → `Gemini Vision API (or Demo Fallback if > 3s)` → `Drag Portion Slider 0.25x–2.5x & edit items` → `Save (DB Transaction + Cache Invalidation)` → `Dashboard updates Macro Ring & Smart Daily Insight immediately`.
3. **Workout Recommender & Dynamic Filter**: `Workouts Tab` → `View Top-Scored Split` → `Mark Session Complete` (syncs Training Day badge to Dashboard) / `Switch to Exercise Library and filter dynamically`.
4. **History & Weight Tracking**: `Filter meal history by date/calories/type` or `Log daily weight in Profile (DB Transaction) & recalculate TDEE`.

---

## 6. Definition of Done (DoD)

An Issue / PR is complete and ready to merge (`Closes #N`) only when:
1. Developed on a dedicated topic branch (`feat/issue-N-...`), with small atomic commits referencing `#N` and a PR linked via the repository template.
2. Matches the MVP scope in `PRD.md` and architectural constraints in `ARCHITECTURE.md`.
3. Satisfies `DESIGN.md` (all 4 UI states + Demo Fallback, responsive `375px–1440px`, zero AI-slop).
4. Passes all Verification Gates in `AGENTS.md`, including **> 70% code coverage** for Phase 2 backend domain and API suites.
5. Respects strict PR scope separation (`Closes #N` auto-closes issues on merge; `docs/specs/PLAN.md` and `README.md` updates are batched in dedicated `docs` PRs).
