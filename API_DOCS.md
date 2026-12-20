# KcalLift REST API Documentation

> **Interactive Reference**: Start the Go API and open **`GET /docs`** (Scalar UI) or fetch the machine-readable OpenAPI 3.0.3 schema at **`GET /docs/openapi.json`**.

## 1. Response Envelope (`/api/v1/*`)

Every endpoint returns a uniform envelope:

```json
{
  "data": {},
  "meta": {
    "request_id": "uuid",
    "cache": "HIT | MISS",
    "pagination": { "page": 1, "page_size": 20, "total_items": 42, "total_pages": 3 }
  },
  "error": null
}
```

Errors return `data: null` and `error: { code, message, fields }`.

## 2. Authentication, Token Scopes & CSRF

- **Primary Auth**: `Authorization: Bearer <access_token>` (HS256 JWT with `sub`, `email`, `role`, `scopes`).
- **Web CSRF**: Cookie-based unsafe requests (`POST`/`PUT`/`DELETE`) verify double-submit cookie `kcallift_csrf` matches `X-CSRF-Token` (issued via `GET /api/v1/auth/csrf`). Stateless Bearer API/mobile clients are unaffected.
- **Scopes**: `read:profile`, `write:profile`, `read:meals`, `write:meals`, `ai:analyze`, `read:workouts`, `write:workouts`, `admin`.

## 3. Caching, ETag & Rate Limiting

- **ETag (`304 Not Modified`)**: `GET` JSON endpoints emit a SHA-256 `ETag`; pass `If-None-Match` to receive `304`.
- **Cache Invalidation**: Mutating profile, weight, meal, completion, or workout program endpoints invalidate affected `dashboard:{userID}:*` and `workout:*` Redis keys immediately after transaction commit.
- **Rate Limiting**: Redis-backed fixed-window limits (with fail-soft in-memory fallback) apply to `/api/v1/auth/*` (`30 req/min`) and `/api/v1/ai/analyze-meal` (`10 req/min`), emitting `X-RateLimit-Limit` / `X-RateLimit-Remaining` headers and returning `429 RATE_LIMITED`.

## 4. Endpoints

| Method | Path | Scope / Auth | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Postgres, Redis & MinIO readiness (`200 ok` / `503 degraded`) |
| `GET` | `/metrics` | Internal | Prometheus exposition |
| `GET` | `/docs` | Public | Scalar interactive UI (`/docs/openapi.json` embedded OpenAPI 3.0.3) |
| `GET` | `/debug/pprof/*` | `admin` (non-prod) | Go runtime profiling (`index`, `cmdline`, `profile`, `symbol`, `trace`) |
| `GET` | `/api/v1/auth/csrf` | Public | Double-submit CSRF cookie & token |
| `POST` | `/api/v1/auth/register` | Public (rate-limited) | Creates user + issues JWT pair |
| `POST` | `/api/v1/auth/login` | Public (rate-limited) | Issues JWT pair |
| `POST` | `/api/v1/auth/refresh` | Public (rate-limited) | Atomic refresh rotation |
| `POST` | `/api/v1/auth/logout` | Bearer | Revokes refresh token |
| `GET` / `PUT` | `/api/v1/profile` | `read:profile` / `write:profile` | Mifflin-St Jeor targets (`Cache-Control: private, max-age=60`) |
| `GET` / `POST` | `/api/v1/weights` | `read:profile` / `write:profile` | Atomic `weight_logs` + `profiles` transaction |
| `GET` | `/api/v1/dashboard/summary` | `read:meals` | Daily totals, 7-day trend & Closed-Loop Insight |
| `GET` / `POST` | `/api/v1/meals` | `read:meals` / `write:meals` | Dynamic filters (`from`, `to`, `meal_type`, `min_cal`, `max_cal`, `q`, `page`, `page_size`) + atomic `meal_logs`/`meal_items` write |
| `PUT` / `DELETE` | `/api/v1/meals/:id` | `write:meals` (owner) | Cross-user requests return `403` |
| `POST` | `/api/v1/ai/analyze-meal` | `ai:analyze` (rate-limited) | Multipart photo (`<= 5MB`, magic-byte check) / JSON note, `3.5s` Gemini + Demo Fallback |
| `GET` | `/api/v1/workouts/recommendations` | `read:workouts` | Rule-based split scoring |
| `GET` | `/api/v1/workouts/exercises` | `read:workouts` | Dynamic filters (`muscle_group`, `equipment`, `difficulty`, `q`; `Cache-Control: public, max-age=300`) |
| `GET` / `POST` | `/api/v1/workouts/completions` | `read:workouts` / `write:workouts` | Weekly session tracking |
| `DELETE` | `/api/v1/workouts/completions/:id` | `write:workouts` (owner) | Undo completion |
| `POST` / `PUT` / `DELETE` | `/api/v1/workouts/programs(/:id)` | `admin` | Program management |
