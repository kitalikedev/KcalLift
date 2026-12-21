---
name: impeccable
description: >-
  Enforces the project design system in docs/specs/DESIGN.md, UX quality
  (usability, aesthetics, user-friendliness), responsive layout, media/bundle
  performance, and strict anti-AI-slop design rules. Use this skill whenever
  creating, styling, refactoring, or reviewing any UI view or component.
---

# Impeccable — Design System, Anti-AI-Slop & Web Performance Gate

This skill enforces visual restraint, editorial composition, usability, responsive ergonomics, web performance budgets, and complete UI state coverage based strictly on `docs/specs/DESIGN.md`, `docs/specs/PRD.md`, `docs/specs/ARCHITECTURE.md`, and `AGENTS.md`.

## Mandatory Procedure

1. **Align With Specs, Reuse Primitives & Decouple UI Logic (SOLID / DRY / YAGNI)**:
   - Read `docs/specs/DESIGN.md`, `docs/specs/PRD.md`, `docs/specs/ARCHITECTURE.md`, and `AGENTS.md` before authoring or refactoring any view.
   - Extend documented semantic color, surface, spacing, and typography tokens rather than inventing ad-hoc palette values.
   - **DRY & KISS**: Reuse shared UI primitives (inputs, selects, error banners), shared option constants, and shared formatters instead of copy-pasting raw utility class strings or inline option arrays across pages; avoid bloated multi-tab/multi-step god components by splitting subviews by responsibility (SRP).
   - **YAGNI & DIP**: Do not ship unused component variants/props, never add a UI dependency for a few lines, and keep UI components/hooks decoupled from business math, mock fixtures, and raw network calls according to `docs/specs/ARCHITECTURE.md`.

2. **Enforce the Anti-AI-Slop Matrix (Banned Clichés)**:
   - **Visual & Color**: Reject neon purple/indigo/pink gradients, glowing box-shadows, gratuitous blur/glassmorphism on standard surfaces, gradient text fills on headings, pure `#000000`/`#FFFFFF` glare, and status-chip soup (excessive equal-weight pills or decorative indicator dots).
   - **Layout & Composition**: Reject default "everything-centered" layouts, generic equal-width 3-card feature grids topped with uniform icon boxes, deeply nested card-in-card layers, repetitive uppercase eyebrow labels above every heading, and incoherent mixed border-radius systems.
   - **Assets & Content**: Reject crude placeholder CSS shapes/blobs and decorative emojis in place of crisp single-weight vector icons, purposeful data visualizations, or art-directed optimized media. Never fabricate vanity stats (such as invented review counts or uptime badges).

3. **Typography, Rhythm & Optical Craft**:
   - Use only documented typeface families and enforce tabular numeric alignment (`tabular-nums`) across all live numbers, metrics, and counters.
   - Maintain clear typographic scale contrast, readable prose line lengths (`65–75ch`), consistent spacing rhythm, and optical alignment across containers.

4. **Verify Usability, Interactive States & Dynamic Filters**:
   - Ensure responsive layouts from narrow mobile (`375px`) to wide desktop (`1440px`) viewports with zero unintended horizontal overflow, accessible touch targets, safe-area padding, and zero hover-only critical controls.
   - Every interactive control must handle `default`, `hover`, `focus-visible`, `active`, `loading`, and `disabled` states; keep at most one primary CTA per visual zone.
   - Confirm **Loading** (geometry-matched skeletons or cancellable progress), **Empty**, **Error** (preserving user input with retry/manual fallback), and **Success / Graceful Fallback** states are all implemented alongside uncluttered dynamic filter controls and friendly `404`/`500` error boundaries (never exposing raw stack traces).

5. **Enforce Web Performance & Hard Finish Critique Gate**:
   - Apply client-side media compression/format optimization, lazy loading for non-critical images, route prefetching, and code-splitting for heavy charts or sheets as specified in `docs/specs/DESIGN.md`.
   - **Hard Finish Review**: Before concluding any UI change, inspect the rendered layout against the target design direction. If it resembles a generic SaaS template or placeholder wireframe, strip visual fluff, replace crude shapes with real assets or clean geometry, and sharpen the hierarchy before reporting done.

## Anti-rationalization

| Rationalization | Counter-rule |
| :--- | :--- |
| "Adding flashy gradients, glow effects, or gradient headings will make the UI look more modern." | Strictly follow `docs/specs/DESIGN.md` tokens and anti-slop rules. Visual authority comes from hierarchy, contrast, composition, and typography—not ornament. |
| "A centered hero plus three identical icon-box cards and fake stats fills the landing page quickly." | Cookie-cutter 3-card icon grids, placeholder shapes, and fabricated vanity metrics scream AI slop. Use purposeful asymmetric composition, real product scope, and art-directed assets. |
| "I will build the happy path now and add Loading, Empty, Error, Friendly 404/500, and Fallback states later." | Incomplete states violate `docs/specs/PRD.md` Definition of Done and production resilience. Implement all states alongside the view. |
| "It looks fine on desktop, so mobile viewports, touch targets, and focus states can wait." | Mobile-first responsiveness and complete interactive states (`focus-visible`, `active`, `disabled`, `loading`) are mandatory in `docs/specs/DESIGN.md`. Verify narrow widths immediately. |
| "Skipping visual review or media/code-splitting optimization saves time." | Hard Finish Critique, image compression, prefetching, and code-splitting are explicit release requirements in `docs/specs/DESIGN.md` and `docs/specs/PRD.md`. |
