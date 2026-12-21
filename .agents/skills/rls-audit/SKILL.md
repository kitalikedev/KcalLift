---
name: rls-audit
description: >-
  Audits database normalization/indexes, ORM transactions, authentication,
  token scopes/RBAC/ownership, CSRF/XSS defenses, upload validation, rate
  limiting, cache invalidation, secret hygiene, and API docs against
  ARCHITECTURE.md and AGENTS.md. Use this skill before applying migrations,
  writing backend services/handlers, or modifying auth, cache, and upload/AI routes.
---

# RLS & Security Audit — Auth, Data Integrity & API Hardening

This skill audits persistence, authorization (RBAC/token scopes/row policies), caching safety, input sanitization, and API documentation against `docs/specs/ARCHITECTURE.md` and `AGENTS.md` before backend changes are finalized.

## Mandatory 6-Point Audit

Read the schema, transaction, security, caching, monitoring, and API contract sections in `docs/specs/ARCHITECTURE.md` and the red lines in `AGENTS.md`, then inspect every layer:

1. **Authentication, Token Scopes & Authorization (AuthN / AuthZ / RBAC)**:
   - Every protected endpoint enforces verified authentication (never trust unverified client cookies/sessions).
   - Every endpoint checks explicit **token scopes / RBAC roles** and **resource ownership** (`user_id` matching the authenticated subject).
   - If the database enforces row-level security policies, verify row-level security is enabled, forced, and covers `SELECT`, `INSERT`, `UPDATE` (`USING` + `WITH CHECK`), and `DELETE`.
2. **Data Integrity, 3NF, Validation, Transactions & Scale Risks**:
   - Verify schema normalization, foreign keys, and indexes on filtered/joined columns match `ARCHITECTURE.md`.
   - Validate and sanitize all incoming inputs server-side against strict schemas; use parameterized ORM/query-builder APIs (zero raw concatenated SQL).
   - Wrap multi-table writes (`meal` + `items`, `weight` + `profile`, etc.) in atomic database transactions, and avoid redundant double-selects outside transactions (KISS).
   - Check multi-user scale risks: check-then-write races, per-process state that must be shared, query-per-item (N+1) loops, and unbounded memory or list growth.
   - Enforce SOLID layering on caching and security: keep cache reads, writes, and invalidation inside the service layer behind narrow interfaces (never leaked as ad-hoc HTTP handler callbacks), and never cut trust-boundary validation or data-loss error handling.
3. **Upload, Storage, Rate Limiting & External APIs**:
   - Validate upload size limits and actual file content signatures/MIME magic bytes on the server (never trust extensions alone).
   - Keep private media buckets/objects restricted via signed URLs or authorized endpoints.
   - Enforce per-user rate limiting, explicit request timeouts, retries, and graceful fallbacks on external AI/API routes.
4. **CSRF, XSS, Cache Invalidation & Secret Hygiene**:
   - Confirm CSRF protections for cookie/form flows, safe security headers, and strict CORS allowlists.
   - Confirm `Cache-Control`/`ETag` and shared cache keys are invalidated immediately after mutating transactions so stale or cross-user data is never served.
   - Confirm zero API keys, JWT secrets, DB passwords, or webhook URLs appear in client code, logs, or versioned files (only placeholders in `.env.example`).
5. **Observability & API Docs Sync**:
   - Confirm structured logs and error/slow-query alerts exclude secrets/PII.
   - Confirm generated OpenAPI/Swagger specs and markdown API docs match all implemented endpoints, scopes, and status codes.

## Anti-rationalization

| Rationalization | Counter-rule |
| :--- | :--- |
| "We are still building MVP endpoints, so token scopes, CSRF, and strict ownership checks can wait." | Authorization gaps become silent security failures. Enforce AuthN, token scopes, ownership checks, and CSRF protection from the first backend implementation. |
| "The UI hides admin or edit actions, so the API endpoint does not need role/scope validation." | Attackers call APIs directly. Every handler must enforce scopes and ownership independently of UI state. |
| "Two sequential writes rarely fail, so wrapping them in a DB transaction is unnecessary." | Partial writes corrupt totals and state. Multi-table mutations defined in `ARCHITECTURE.md` must execute inside an atomic transaction. |
| "I will add cache invalidation later once caching works." | Stale cache after mutations breaks data consistency immediately. Wire cache invalidation alongside every mutating service method. |
