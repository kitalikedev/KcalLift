---
name: impeccable
description: >-
  Enforces the project design system in DESIGN.md, UX quality (usability,
  aesthetics, user-friendliness), responsive layout, media/bundle performance,
  and anti-AI-slop rules. Use this skill whenever creating, styling,
  refactoring, or reviewing any UI view or component.
---

# Impeccable — Design System, UX & Web Performance Gate

This skill enforces visual restraint, usability/aesthetics/user-friendliness, responsive ergonomics, web performance budgets, and complete UI state coverage based strictly on `DESIGN.md` and `PRD.md`.

## Mandatory Procedure

1. **Align With `DESIGN.md` & `PRD.md`**:
   - Verify color tokens, typography scale, tabular numeric alignment, spacing grid, and layout structure against `DESIGN.md`.
   - Keep UI components decoupled from business calculations and raw network logic according to `ARCHITECTURE.md`.
2. **Eliminate AI-Slop Patterns**:
   - Reject decorative neon gradients, glow shadows, excessive blur/glassmorphism, deeply nested cards, pure black/white glare, and decorative emojis/stickers inside controls.
   - Follow all styling conventions and static utility rules documented in `docs/specs/ARCHITECTURE.md` and `AGENTS.md`.
3. **Verify Usability, Dynamic Filtering & Friendly Error Pages**:
   - Confirm responsive layouts across narrow mobile and wide desktop viewports with zero unintended horizontal overflow, accessible touch targets, no hover-only critical controls, and safe-area padding.
   - Ensure dynamic filter bars/controls remain uncluttered and offer clear empty-filter recovery actions.
   - Confirm friendly error views (`404`, `500`/error boundaries) follow the design system and never leak raw stack traces.
4. **Enforce Web Performance Practices**:
   - Apply client-side media compression/format optimization, lazy loading for non-critical images, route prefetching, and code-splitting for heavy charts or sheets as specified in `DESIGN.md`.
5. **Verify All Required UI States**:
   - Confirm **Loading** (geometry-matched skeletons or cancellable progress), **Empty**, **Error** (preserving user input + retry/manual fallback), and **Success / Graceful Demo Fallback** states are all implemented.

## Anti-rationalization

| Rationalization | Counter-rule |
| :--- | :--- |
| "Adding flashy gradients and glow effects will make the UI look more modern." | Strictly follow `DESIGN.md` tokens and anti-AI-slop rules. Visual polish comes from hierarchy, contrast, spacing, and typography—not ornament. |
| "I will build the happy path now and add Loading, Empty, Error, Friendly 404/500, and Fallback states later." | Incomplete states violate `PRD.md` Definition of Done and production resilience. Implement all states alongside the view. |
| "It looks fine on desktop, so mobile viewports and touch ergonomics can wait." | Mobile-first responsiveness across all screen sizes is mandatory in `DESIGN.md` and `PRD.md`. Verify narrow mobile widths and touch targets immediately. |
| "Image compression, prefetching, and code-splitting can wait until the end." | Resource loading and media optimization are explicit performance requirements in `DESIGN.md` and `PRD.md`; build them into the component from the start. |
