# DESIGN.md — KcalLift Design System & UI Spec

> **Aesthetic Direction**: **Dark Athletic Minimalism** (inspired by Hevy, Whoop, Linear)  
> **Core Priorities**: High-contrast numeric clarity, effortless one-handed mobile ergonomics, resilient error/fallback states, and seamless translation to **Expo Mobile (`KcalLift-mobile`)** in Phase 2.

---

## 1. Anti-AI-Slop Rules (Strictly Enforced)

1. **No neon purple/pink/cyan gradients** (`from-purple-500 to-pink-500`, aurora blurs, or mesh backgrounds).
2. **No glowing neon box-shadows** around cards or action buttons.
3. **Purposeful Liquid Glass only (zero gratuitous blur clutter)**: Reserve translucent blurred surfaces strictly for floating chrome, navigation bars/docks, sheets, toasts, and focal overlay cards — never stack blurred cards over dense data tables or reduce text contrast below WCAG AA (`4.5:1`).
4. **No deeply nested cards**: Maximum 1 flat surface card layer separated by hairline `1px` borders and clean spacing.
5. **No decorative emojis/stickers** in headings, navigation tabs, or buttons; use crisp monochrome `lucide-react` icons (`strokeWidth={1.75}`).
6. **No pure `#000000` paired with pure `#FFFFFF`**: Avoid OLED halation by using deep Zinc surfaces and soft off-white ink.

---

## 2. Design Tokens (Tailwind CSS v4 `@theme` & Platform-Agnostic)

Declared in `web/src/app/globals.css` via `@theme` (no `tailwind.config.js`), using semantic token names directly mappable to NativeWind / StyleSheet in Repo 2 (Expo):

| Role | CSS Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| **Canvas** | `--color-bg-canvas` | `#09090B` | Primary app background (Zinc 950) |
| **Surface** | `--color-bg-surface` | `#111114` | Primary cards, nav bars |
| **Elevated** | `--color-bg-elevated` | `#18181B` | Inputs, bottom sheets, skeletons, hover (Zinc 900) |
| **Border Subtle** | `--color-border-subtle` | `#27272A` | Hairline card borders & dividers (Zinc 800) |
| **Border Strong** | `--color-border-strong` | `#3F3F46` | Focused inputs & active borders (Zinc 700) |
| **Text Primary** | `--color-text-primary` | `#F4F4F5` | Headings & primary metrics (Zinc 100) |
| **Text Secondary** | `--color-text-secondary` | `#A1A1AA` | Supporting labels & subtitles (Zinc 400) |
| **Text Muted** | `--color-text-muted` | `#71717A` | Units, placeholders, timestamps (Zinc 500) |
| **Brand Accent** | `--color-accent` | `#BEF264` | **Volt Lime** — Primary CTAs, active tabs |
| **Accent Hover** | `--color-accent-hover` | `#D9F99D` | Hover state for primary CTAs |
| **Accent FG** | `--color-accent-fg` | `#09090B` | Text/icons on `--color-accent` (> 14:1 contrast) |
| **Protein** | `--color-macro-protein` | `#38BDF8` | Protein ring & progress bar (Sky 400) |
| **Carbs** | `--color-macro-carbs` | `#FBBF24` | Carbs ring & progress bar (Amber 400) |
| **Fat** | `--color-macro-fat` | `#FB7185` | Fat ring & progress bar (Rose 400) |
| **Success** | `--color-status-success` | `#34D399` | Completed workouts, hit targets |
| **Warning** | `--color-status-warning` | `#F59E0B` | Low AI confidence, Demo Fallback badge |
| **Danger** | `--color-status-danger` | `#F43F5E` | Validation errors, destructive actions |

### Typography, Spacing, Liquid Glass & Motion
- **UI Font**: `Plus Jakarta Sans` (or `Inter`, loaded via `next/font/google`, weights `400/500/600/700`).
- **Numeric Font**: `JetBrains Mono` + `tabular-nums` mandatory on **all** numbers (Calories, Macro grams, TDEE, weight, portion slider `0.25x`–`2.5x`) so digits never jitter during live scrubbing.
- **Grid & Radii**: `4px` base grid; Cards `12px` (`rounded-xl`), Floating Docks/Pills `16px–9999px`, Buttons/Inputs `8px` (`rounded-lg`); minimum interactive touch target **`44×44px`**.
- **Liquid Glass Surface System**: Translucent dark Zinc surface (`rgba(17, 17, 20, 0.72)`), `backdrop-blur-xl saturate-150`, crisp hairline specular border (`rgba(255, 255, 255, 0.12)`), and subtle top-edge inner reflection (`inset 0 1px 0 rgba(255, 255, 255, 0.08)`). Keep Repo 2 (`KcalLift-mobile`) parity by mapping `.glass-surface` / `.glass-nav` cleanly to native translucent blur views (`expo-blur` + `1px` specular border) post-v1.0.
- **Purposeful Motion System**: Hardware-composited CSS transitions & keyframes (`150–350ms`, `cubic-bezier(0.22, 1, 0.36, 1)`) for sheet/toast entrances, SVG ring/chart interpolation, filter state feedback, and tactile press feedback (`active:scale-[0.98]`), with strict `@media (prefers-reduced-motion: reduce)` fallbacks and zero heavy runtime animation libraries.

---

## 3. Responsive Layout, Web Performance & Cross-Platform Readiness

### 3.1. Responsive Breakpoints
- **Mobile (`< 768px`)**: `56px` compact top header + scrollable content + **4-tab Bottom Navigation Bar** (*Today*, *Log Meal* [Primary CTA], *Workouts*, *Profile*) with `pb-[env(safe-area-inset-bottom)]`.
- **Desktop (`>= 768px`)**: Fixed `240px` left sidebar (`KcalLift` brand, 4 nav items, **Demo Mode** toggle, daily target summary) + centered `max-w-3xl` content column.

### 3.2. Cross-Platform Mobile Readiness (Repo 2 Expo — iOS & Android)
- **Zero hover-only interactions**: Every edit, delete, and filter control must be directly tappable on touchscreens.
- **1:1 Mobile Navigation Mapping**: Bottom Nav ↔ Expo Bottom Tabs; Meal Review & Equipment Filters ↔ Bottom Sheet; `>= 44×44pt` touch targets; `safe-area-inset-top` & `safe-area-inset-bottom`.
- **Shared Tokens, Zero Runtime Sharing**: Keep semantic token names and `4pt` spacing synced between Tailwind v4 `@theme` (`web/`) and NativeWind/StyleSheet in Repo 2 without coupling Metro and Next.js bundlers.

### 3.3. Web Performance Standards
- **Client Image Compression**: Resize uploaded meal images (max `1280px` edge) and compress to **WebP `< 500KB`** in-browser before network transmission.
- **SSR + Prefetching + Code-Splitting**: Use Next.js `<Link prefetch>` for instant tab transitions, `next/dynamic` (with Skeleton fallback) for 7-day charts and the Review Sheet, and `loading="lazy"` on meal history thumbnails (`< 1.5s` target page load).

---

## 4. Mandatory UI States & Friendly Error Pages

1. **Loading State**: Flat `#18181B` Skeleton blocks matching final geometry; AI analysis displays step progress with **Cancel / Enter Manually** actions.
2. **Empty State**: Dashed `#27272A` container, minimal icon, concise guidance (e.g., *"No exercises match the selected filters"*), and **1 primary CTA** (`Clear Filters` or `Log First Meal`).
3. **Error State (Inline & Friendly Error Pages)**:
   - Inline form/AI errors **preserve user-entered photo and notes**, offering immediate **Retry** and **Manual Entry** buttons.
   - **Friendly Error Pages**: Custom `not-found.tsx` (`404`) and `error.tsx` (`500` Error Boundary) styled in Dark Athletic Minimalism with plain-English copy and a `Back to Dashboard` / `Try Again` CTA (never expose raw stack traces).
4. **Success & Graceful Demo Fallback**:
   - When **Demo Mode** is active or AI exceeds `3s`, show a subtle amber banner: *"Demo Fallback active — scrub the portion slider to verify your macros."*

---

## 5. Screen Wireframes

### 5.0. Editorial Athletic Landing (`/`)
- **Canvas & Width**: Full-bleed dark editorial surface (`max-w-6xl`) using matte olive-charcoal ambient depth (`#161A0F` → `#09090B`) behind the hero focal athlete image (zero purple/pink neon gradients or glowing drop-shadows).
- **Top Navigation Bar**: Sticky **Liquid Glass** header bar (`backdrop-blur-xl`, subtle specular rim) with brand mark (`KcalLift`), concise anchor links (`Overview`, `How It Works`, `TDEE`, `Logger`, `Workouts`), and high-contrast pill `Login` CTA (`#BEF264` on `#09090B`).
- **Asymmetric Two-Column Hero**: Left column carries crisp display typography (*"Fuel Your Training. Own Every Macro."*), 2-line value summary, pill primary CTA (`Start Free`), secondary demo action (`Try Demo Live`), and real feature capability summary (`Mifflin-St Jeor • Gemini Vision • 0.25x–2.5x Slider` — zero fabricated review counts or vanity stats). Right column displays the art-directed studio athlete asset (`hero-athlete.webp`) framed with a compact floating **Liquid Glass Telemetry Pill** illustrating live remaining calories, P/C/F targets, and Training Day sync.
- **Interactive Workflow Switcher ("How KcalLift Works") & Asymmetric Habit Bento**: Interactive 3-step product walkthrough (*1. TDEE Engine → 2. Photo/Note + 0.25x–2.50x Slider → 3. Closed-Loop Sync*) letting visitors inspect each core flow and jump directly into the live tool, paired with the asymmetric Habit Bento showcasing `habit-nutrition.webp`, Volt Lime `#BEF264` statement block (*"Stop Guessing. Start Tracking."*), and `habit-training.webp`.

### 5.1. 3-Step TDEE Onboarding (`/onboarding`)
```text
+--------------------------------------------------+
|  <-  Set Your Targets                   Step 1/3 |
|  [==============------------------------------]  |
+--------------------------------------------------+
|  Sex [Male] [Female]  Age [26] Height [172] Weight|
|  [ Continue -> ] (#BEF264)                       |
+--------------------------------------------------+
```

### 5.2. Daily Dashboard, Closed-Loop Insight & Meal Filters (`/dashboard`)
```text
+--------------------------------------------------+
|  KcalLift   [Demo Mode: ON/OFF]       < Today >  |
+--------------------------------------------------+
|  +--------------------------------------------+  |
|  |  REMAINING             [   Macro Ring    ] |  |
|  |  1,140 kcal              P 69% | C 54%     |  |
|  |  1,260 / 2,400 eaten     F 50%             |  |
|  |  [================----------------------]  |  |
|  +--------------------------------------------+  |
|  +--------------------------------------------+  |
|  | [Training Day • Upper Body] -38g Protein   |  |
|  | Quick add: 150g chicken breast or Greek yg |  |
|  +--------------------------------------------+  |
|  +--------------------------------------------+  |
|  |  7-Day Calorie Trend (Chart)               |  |
|  +--------------------------------------------+  |
|  Meal History   [Search...] [Meal v] [Calories]  |
|  +--------------------------------------------+  |
|  | [WebP] Grilled Chicken Rice Bowl   640 kcal|  |
|  |        Lunch • P 52g C 68g F 14g           |  |
|  +--------------------------------------------+  |
+--------------------------------------------------+
```

### 5.3. Dual-Mode Calorie Logger & Portion Slider (`/log`)
```text
+--------------------------------------------------+
|  Log Meal                        [Manual Entry]  |
+--------------------------------------------------+
|  [ Camera / Upload Photo (Auto WebP < 500KB) ]   |
|  Quick Note: [ 1 bowl beef pho, iced coffee... ] |
|  [   Analyze with AI   ] (#BEF264)               |
+--------------------------------------------------+
|  --- REVIEW & ADJUST PORTION (HUMAN-IN-LOOP) --- |
|  Portion Multiplier: [ 1.00x ]                   |
|  0.25x [=========O=================] 2.50x       |
|  Item 1: Beef Pho (350g)                   [x]   |
|  Kcal [480]   P [34]    C [58]    F [12]         |
|  [   Save Meal to Log   ] (#BEF264)              |
+--------------------------------------------------+
```

### 5.4. Adaptive Workouts & Dynamic Exercise Library (`/workouts`)
```text
+--------------------------------------------------+
|  Workouts               [My Split] [Library]     |
+--------------------------------------------------+
|  --- MY SPLIT (Match Score 96/100) ---           |
|  Upper / Lower 4-Day • This Week: 2/4 Done [✓]   |
|  --- EXERCISE LIBRARY (Dynamic Filter) ---       |
|  [ Search exercises... ]                         |
|  Muscle: [All][Chest][Back][Legs][Shoulders][Arm]|
|  Equip:  [All][Full Gym][Dumbbell][Bodyweight]   |
|  +--------------------------------------------+  |
|  | Lat Pulldown • Back • Full Gym • Interm.   |  |
|  | 3×10–12 • Rest 90s                         |  |
|  +--------------------------------------------+  |
+--------------------------------------------------+
```
