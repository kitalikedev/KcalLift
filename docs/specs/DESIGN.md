# DESIGN.md — KcalLift Design System & UI Spec

> **Aesthetic Direction**: **UI v3 Liquid Glass** — Strict 2-color **Neutral Studio** + **Crisp Violet** dual **Dark & Light** system, refracting a recessed studio backdrop on Landing (`/`) and User Home (`/dashboard`) while keeping existing route layouts calm, sculptural, and readable.  
> **Core Priorities**: WCAG AA (`>= 4.5:1`) contrast verified independently in dark and light modes, `44×44px` minimum touch targets, single unified typeface (`Plus Jakarta Sans`), resilient states, and seamless parity with **Expo Mobile (`KcalLift-mobile`)** in Phase 2.

---

## 1. Anti-AI-Slop Rules (Strictly Enforced)

1. **Strict 2-color palette only**: Neutral Studio (Obsidian / Alabaster / Charcoal / Slate) + **Crisp Violet** (`#6D5EF8` Dark / `#5B4CE6` Light). Zero teal, rose, cyan, or rainbow multi-stop aurora washes.
2. **No glowing neon box-shadows** around cards or CTA buttons. Buttons use crisp satin fills with subtle top specular highlights (`inset 0 1px 0 rgba(255,255,255,0.32)`).
3. **No colored bottom rim borders** (`.rim-violet`, `.rim-amber`, `.rim-mint` are banned). Differentiate cards via frosted depth, spacing, and typography.
4. **Purposeful Liquid Glass**: Apply multi-layer frosted surfaces (`backdrop-filter: blur(26px) saturate(170%)` + double specular bevel) over subtle single-hue depth or the recessed studio backdrop. Never compromise body text contrast below WCAG AA (`4.5:1`).
5. **No decorative emojis/stickers** in navigation, headings, or controls; use crisp `lucide-react` icons (`strokeWidth={1.75–2}`).

---

## 2. Design Tokens (Tailwind CSS v4 `@theme` & Dual Dark/Light Mode)

Declared in `web/src/app/globals.css` via `@theme` with `html[data-theme="light"]` overrides (no `tailwind.config.js`), directly mappable to NativeWind / StyleSheet in Repo 2 (Expo):

| Role | CSS Token | Dark Mode | Light Mode | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Canvas** | `--color-bg-canvas` | `#09090E` | `#E4E6F0` | Primary backdrop behind frosted glass |
| **Surface** | `--color-bg-surface` | `#151621` | `rgba(255,255,255,0.72)` | Primary cards and panels |
| **Elevated** | `--color-bg-elevated` | `#1E2030` | `rgba(255,255,255,0.62)` | Inputs, nested pills, tracks |
| **Border Subtle** | `--color-border-subtle` | `rgba(255,255,255,0.10)` | `rgba(20,21,30,0.09)` | Hairline glass bevel dividers |
| **Border Strong** | `--color-border-strong` | `rgba(255,255,255,0.20)` | `rgba(20,21,30,0.18)` | Active/hover borders & track bases |
| **Text Primary** | `--color-text-primary` | `#F4F5FA` | `#14151E` | Headings & primary metrics |
| **Text Secondary** | `--color-text-secondary` | `#B4B8CE` | `#43475C` | Supporting labels & subtitles (`>= 8.6:1`) |
| **Text Muted** | `--color-text-muted` | `#9498B0` | `#5F637A` | Placeholders, units, timestamps (`>= 5.7:1`) |
| **Brand Accent** | `--color-accent` | `#6D5EF8` | `#5B4CE6` | Primary CTAs, active tabs, calorie/protein arcs |
| **Accent Hover** | `--color-accent-hover` | `#7C6EFF` | `#4C3DD6` | Hover state for primary CTAs |
| **Accent Text** | `--color-accent-text` | `#ABA2FF` | `#4C3DD6` | High-contrast violet text & icons (`>= 6.6:1`) |
| **Accent FG** | `--color-accent-fg` | `#FFFFFF` | `#FFFFFF` | Foreground on `--color-accent` |
| **Protein** | `--color-macro-protein` | `#6D5EF8` | `#5B4CE6` | Protein arc & bar fill |
| **Carbs** | `--color-macro-carbs` | `#E2E4F0` | `#23242E` | Carbs arc & bar fill |
| **Fat** | `--color-macro-fat` | `#7C819A` | `#8A8FA6` | Fat arc & bar fill |
| **Success** | `--color-status-success` | `#34D399` | `#047857` | Hit macro / completed states |
| **Warning** | `--color-status-warning` | `#F59E0B` | `#B45309` | Over-budget warning |
| **Danger** | `--color-status-danger` | `#F43F5E` | `#BE123C` | Validation errors, destructive actions |

### Single Unified Font (`Plus Jakarta Sans`)
- Load **`Plus Jakarta Sans`** exclusively (`next/font/google`, weights `400`, `500`, `600`, `700`, `800`, `display: "swap"`).
- Both `--font-sans` and `--font-mono` resolve to `var(--font-plus-jakarta-sans)`. Do not mix monospace font families or apply `font-mono` utility classes in components; enforce `tabular-nums` on every live number (calories, macros, TDEE, weights, portion multipliers).

### Liquid Glass & Surface Hierarchy
- **`.glass-surface` / `.glass-nav`**: Translucent multi-stop glass (`backdrop-filter: blur(26px) saturate(170%)`), crisp top & bottom specular bevels, depth shadow.
- **`.glass-rail`**: Detached dark translucent icon rail (`72px` desktop) and floating mobile pill dock (`rounded-full`) maintaining strong navigation contrast in both Dark and Light modes.
- **`.glass-obsidian`**: Inverted deep obsidian glass card reserved for high-focus anchor blocks (e.g., Closed-Loop Training Day card on `/dashboard`).
- **`.pill-cta`**: Clean satin Crisp Violet button with subtle top highlight and zero fuzzy neon glow.

### Recessed Studio Backdrop (`studio-backdrop.jpg`)
- Stored compressed in `web/public/images/studio-backdrop.jpg` (`216 KB`, `1600px` wide; served as WebP/AVIF via `next/image`).
- Rendered **strictly** behind `/` (Hero section) and `/dashboard` (User Home) using theme-calibrated `opacity`, desaturation/grayscale filter, and protective gradient scrims (`z-0` backdrop behind `z-10` UI).
- Focused task routes (`/log`, `/workouts`, `/profile`, `/onboarding`) keep a calm backdrop-free studio canvas.

### Brand Mark (`KcalLiftLogo`)
- **Geometry**: `232°` concentric 3-ring arc (`start = 154°`, Outer 42% Crisp Violet / Middle 64% Studio Ink / Inner 35% Muted Slate) framing a `-35°` Kinetic Lift dumbbell with violet shaft accent.
- **Single Source of Truth**: Reusable SSR-safe component `web/src/components/ui/KcalLiftLogo.tsx` (`tone="auto" | "dark"`), static SVG exports in `web/public/brand/` (`kcallift-logo-dark.svg`, `kcallift-logo-light.svg`, `kcallift-icon.svg`), and Next.js icons (`web/src/app/icon.svg`, `web/src/app/apple-icon.png`).
- **Usage Rule**: Reserve `KcalLiftLogo` for brand headers, authentication shells, README banners, and favicons; never place it on a solid `--color-accent` background where the outer violet arc loses contrast (use a neutral/obsidian surface or transparent glass header).

---

## 3. Sculpted Component Patterns

1. **Concentric Rounded Arcs (`SegmentedArcGauge`)**: Smooth `232°` rounded-cap outer Calorie arc paired with optional inner Protein and Carbs arcs, replacing discrete dot arrays.
2. **Capsule Progress Bars (`ProgressBar`)**: Thick rounded-full recessed tracks (`h-2.5`) with smooth inner fills.
3. **Micro-Ring Quick-Add Cards (`ClosedLoopSyncCard`)**: Compact translucent suggestion tiles featuring inline SVG protein progress rings inside the inverted obsidian anchor card.
4. **Minimalist Vertical Capsule Bars (`SevenDayTrendChart`)**: Clean full-height capsule tracks comparing 7-day calorie intake against a subtle dashed target line.
5. **Vertical Pill Day Selectors (`RecommendedSplitTab`)**: Sculpted rounded-2xl day selector pills (`D1–D4`) with circular completion discs.

---

## 4. Accessibility, Responsive Ergonomics & Performance Checklist

- **WCAG AA Contrast**: Primary, secondary, muted, and accent text verified `>= 4.5:1` independently in both Dark and Light modes.
- **Touch & Interaction**: Minimum `44×44px` (`min-h-11 min-w-11`) hit areas on all interactive controls, `touch-action: manipulation`, visible `2px` `:focus-visible` outline rings, keyboard skip-to-content links (`#main-content`), and `text-base sm:text-sm` (`16px` mobile) inputs to prevent iOS Safari auto-zoom.
- **Motion**: Honor `@media (prefers-reduced-motion: reduce)` across all CSS transitions and animations (`motion-reduce:transition-none`).
- **Responsive Layout**: Verified zero horizontal overflow from `375px` mobile through `1440px` desktop with safe-area padding (`env(safe-area-inset-bottom)`) around floating mobile docks.
- **Media & Bundle Performance**: Client-side meal image compression to **WebP `< 500KB`**, `<Link prefetch>`, `next/dynamic` for charts/review sheets, and `loading="lazy"` for meal history thumbnails.
- **Mandatory UI States**: Every screen covers Loading (skeletons), Empty (concise guidance + primary CTA), Error (preserving user input + retry/fallback), Friendly `404`/`500` boundaries, and Graceful Demo Fallback.
