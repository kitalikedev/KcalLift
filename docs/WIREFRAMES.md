# KcalLift Web UI — Preliminary Wireframes

> **Status**: Preliminary Design Blueprint (`phase-1-core`, ahead of Issues `#3`–`#8`)  
> **Design System**: Dark Athletic Minimalism (`DESIGN.md`) — `#09090B` Canvas, `#111114` Surface, `#18181B` Elevated, `#BEF264` Volt Lime Accent  
> **Typography**: `Plus Jakarta Sans` (UI) + `JetBrains Mono` with `tabular-nums` (all numeric values)  
> **Ergonomics**: `44×44px` minimum interactive touch targets, zero hover-only critical controls, safe-area padding (`env(safe-area-inset-bottom)`)

---

## 1. Sitemap & Navigation Flow

```mermaid
flowchart LR
    Home["/ (Landing)"] --> Login["/login"]
    Home --> Signup["/signup"]
    Home -->|"Demo Mode"| Dashboard["/dashboard"]

    Login -->|"New profile"| Onboarding["/onboarding (3 Steps)"]
    Login -->|"Completed profile"| Dashboard
    Signup --> Onboarding
    Onboarding --> Dashboard

    subgraph AppShell["Authenticated App Shell (Mobile Bottom Nav / Desktop Sidebar)"]
        Dashboard["/dashboard (Today)"]
        Log["/log (Log Meal)"]
        Workouts["/workouts (Workouts & Library)"]
        Profile["/profile (Profile & Weight)"]
    end

    Dashboard <--> Log
    Dashboard <--> Workouts
    Dashboard <--> Profile
    Log <--> Workouts
    Workouts <--> Profile

    AppShell -.->|"Missing route"| NotFound["404 (not-found.tsx)"]
    AppShell -.->|"Runtime error"| ErrorView["500 (error.tsx)"]
```

### Route Inventory

| Route | Issue | Layout Shell | Core Purpose |
| :--- | :--- | :--- | :--- |
| `/` | `#2` | Public Header + Footer | Entry landing, value summary, quick links to Dashboard / Onboarding / Sign in |
| `/login`, `/signup` | `#5` | Centered Auth Card | Email/password auth with inline Zod errors, CSRF guard, and 1-click Demo Login |
| `/onboarding` | `#5` | Focused Stepper (`max-w-xl`) | 3-step biometrics, activity/equipment setup, and TDEE/Macro target review |
| `/dashboard` | `#6` | Responsive App Shell | Macro ring, calorie progress, Closed-Loop Sync strip, 7-day trend, meal history filters |
| `/log` | `#7` | Responsive App Shell | Photo (`WebP < 500KB`) + text note logger, `0.25x–2.5x` portion slider, item editor, Demo Fallback |
| `/workouts` | `#8` | Responsive App Shell | Top-scored training split, session completion toggle, dynamic exercise library filter |
| `/profile` | `#8` | Responsive App Shell | Daily weight check-in, body metrics, equipment/goal editor, TDEE recalculation |
| `404` / `500` | `#2` | Minimal Centered Card | Friendly recovery actions (`Back to Dashboard`, `Try Again`), no raw stack traces |

---

## 2. Global Responsive App Shell (`#3`)

### 2.1. Mobile Layout (`< 768px` — `375px` Reference)

```text
+------------------------------------------+  <-- 375px viewport
| [Flame] KcalLift     [Demo: ON]   [v]    |  <-- 56px Top Header (#111114)
+------------------------------------------+
|                                          |
|   Centered Single-Column Scroll Area     |
|   (px-4 py-4, 16px vertical stack gap)   |
|                                          |
|   +----------------------------------+   |
|   | Card Layer (#111114, 1px #27272A)|   |
|   +----------------------------------+   |
|                                          |
+------------------------------------------+
| [Home]   [+ Log Meal]  [Dumbb]   [User]  |  <-- Fixed Bottom Nav (#111114)
|  Today    Primary CTA  Workouts  Profile |      + env(safe-area-inset-bottom)
+------------------------------------------+      min-h-11 (44px+) touch targets
```

### 2.2. Desktop Layout (`>= 768px` — `1280px` Reference)

```text
+--------------------+-----------------------------------------------------+
|  [Flame] KcalLift  |                                                     |
|                    |   Centered Content Column (max-w-3xl, mx-auto)      |
|  NAVIGATION        |                                                     |
|  > Today           |   +---------------------------------------------+   |
|    Log Meal        |   |                                             |   |
|    Workouts        |   |   Main Route Content                        |   |
|    Profile         |   |   (1px #27272A borders, flat zinc layers)   |   |
|                    |   |                                             |   |
|  ----------------  |   +---------------------------------------------+   |
|  DAILY TARGET      |                                                     |
|  2,400 kcal        |                                                     |
|  180g P | 240g C   |                                                     |
|  ----------------  |                                                     |
|  [Demo Mode: ON]   |                                                     |
|  [Sign out]        |                                                     |
+--------------------+-----------------------------------------------------+
  240px Fixed Sidebar
```

---

## 3. Screen-by-Screen Wireframes

### 3.1. Public Entry (`/`) — Implemented in `#2`

```text
+----------------------------------------------------------------------+
| [Flame] KcalLift                                          [ Sign in ]|
+----------------------------------------------------------------------+
| +------------------------------------------------------------------+ |
| | PRECISION NUTRITION & TRAINING                                   | |
| | Track calories fast. Fuel every session.                         | |
| |                                                                  | |
| | Daily Target        Protein Goal        Weekly Split             | |
| | 2,400 kcal          180 g               4 days                   | |
| |------------------------------------------------------------------| |
| | [ Open Dashboard -> ] (#BEF264)     [ Calculate My TDEE ]        | |
| +------------------------------------------------------------------+ |
| +--------------------+ +--------------------+ +--------------------+ |
| | [Cam] Dual-Mode    | | [Slider] Portion   | | [Dumbbell] Closed- | |
| | Meal Logging       | | Control 0.25x-2.5x | | Loop Training Sync | |
| +--------------------+ +--------------------+ +--------------------+ |
| AI nutrition estimates are informational approximations...             |
+----------------------------------------------------------------------+
```

---

### 3.2. Auth Screens (`/login` & `/signup` — Issue `#5`)

#### `/login`
```text
+------------------------------------------+
|            [Flame] KcalLift              |
|       Sign in to your training log       |
|                                          |
|  Email                                   |
|  [ alex@kcallift.app                  ]  |
|                                          |
|  Password                        [Eye]   |
|  [ ••••••••••••                       ]  |
|  (Inline field error if invalid)         |
|                                          |
|  [           Sign in ->           ]      |  <-- #BEF264 Volt Lime
|                                          |
|  ---------------- or ------------------  |
|                                          |
|  [  Continue as Demo Athlete (1-Click) ] |  <-- Pre-seeded Demo Mode
|                                          |
|  New to KcalLift? [Create an account]    |
+------------------------------------------+
```

#### `/signup`
```text
+------------------------------------------+
|            [Flame] KcalLift              |
|        Create your athlete profile       |
|                                          |
|  Display Name                            |
|  [ Alex                               ]  |
|                                          |
|  Email                                   |
|  [ alex@kcallift.app                  ]  |
|                                          |
|  Password (min 8 chars)          [Eye]   |
|  [ ••••••••••••                       ]  |
|                                          |
|  Confirm Password                [Eye]   |
|  [ ••••••••••••                       ]  |
|                                          |
|  [        Create Account ->       ]      |  <-- Routes to /onboarding
|  Already have an account? [Sign in]      |
+------------------------------------------+
```

---

### 3.3. 3-Step TDEE Onboarding (`/onboarding` — Issue `#5`)

#### Step 1/3 — Body Metrics
```text
+------------------------------------------+
| <-  Set Your Targets            Step 1/3 |
| [==============------------------------] |
|                                          |
|  Biological Sex                          |
|  [  Male (Active)  ]  [     Female     ] |
|                                          |
|  Age (years)      Height (cm)            |
|  [ 26          ]  [ 174              ]   |
|                                          |
|  Current Weight (kg)                     |
|  [ 74.5                              ]   |
|                                          |
|  [            Continue ->             ]  |
+------------------------------------------+
```

#### Step 2/3 — Activity, Equipment & Goal
```text
+------------------------------------------+
| <-  Training & Goal             Step 2/3 |
| [===========================-----------] |
|                                          |
|  Activity Level                          |
|  ( ) Sedentary (1.2)                     |
|  (x) Moderate 3-5d/wk (1.55)             |
|  ( ) Very Active (1.725)                 |
|                                          |
|  Primary Goal                            |
|  [ Cut (-400) ] [ Maintain ] [ Bulk ]    |
|                                          |
|  Experience          Weekly Days         |
|  [ Intermediate v ]  [ 2 ][ 3 ][ 4*][ 5 ]|
|                                          |
|  Available Equipment                     |
|  [ Full Gym* ] [ Dumbbell ] [ Bodyweight]|
|                                          |
|  [         Calculate Targets ->       ]  |
+------------------------------------------+
```

#### Step 3/3 — Target Review & Optional Override
```text
+------------------------------------------+
| <-  Your Daily Targets          Step 3/3 |
| [======================================] |
|                                          |
|  +------------------------------------+  |
|  | BMR: 1,712 kcal   TDEE: 2,654 kcal |  |
|  | Daily Target:  2,250 kcal (-400)   |  |
|  +------------------------------------+  |
|                                          |
|  Daily Macro Split (Editable)            |
|  Protein (g)   Carbs (g)     Fat (g)     |
|  [ 175     ]   [ 230   ]     [ 70    ]   |
|  (31% Sky)     (41% Amber)   (28% Rose)  |
|                                          |
|  [    Confirm & Enter Dashboard ->    ]  |
+------------------------------------------+
```

---

### 3.4. Daily Dashboard, Closed-Loop Sync & Meal Filters (`/dashboard` — Issue `#6`)

#### Standard Desktop / Mobile View
```text
+----------------------------------------------------------------------+
| Today — Mon, Dec 15                      [< Prev] [Today] [Next >]   |
| [!] Demo Fallback active — sample data synced locally                |
+----------------------------------------------------------------------+
| +------------------------------------------------------------------+ |
| | REMAINING                       +---------------+                | |
| | 1,140 kcal                      |  Macro Ring   |  P 122 / 175g  | |
| | 1,110 / 2,250 eaten             |    SVG Donut  |  C 118 / 230g  | |
| | [==================-----------] +---------------+  F  34 /  70g  | |
| +------------------------------------------------------------------+ |
|                                                                      |
| +------------------------------------------------------------------+ |
| | [Training Day] Upper Body A • Scheduled today       [Go to Workout]| |
| | Smart Insight: 53g Protein remaining — Quick add: 150g Chicken     | |
| | Breast (46g P) or Greek Yogurt + Banana (22g P).     [+ Quick Log] | |
| +------------------------------------------------------------------+ |
|                                                                      |
| +------------------------------------------------------------------+ |
| | 7-Day Calorie Trend (next/dynamic)         Target line: 2,250 kcal | |
| |  |     o---o                                                       | |
| |  | o---/   \---o---o---o  (Mon..Sun)                               | |
| +------------------------------------------------------------------+ |
|                                                                      |
| Meal History                                      [+ Log Meal]       |
| [ Search meals...      ] [Meal Type v] [Calorie Range v] [Clear]     |
|                                                                      |
| +------------------------------------------------------------------+ |
| | [WebP 56x56] Grilled Chicken Rice Bowl                 640 kcal  | |
| | Lunch • 12:30 • P 52g  C 68g  F 14g              [Edit] [Delete] | |
| +------------------------------------------------------------------+ |
| +------------------------------------------------------------------+ |
| | [Note Icon]  Beef Pho & Iced Black Coffee              470 kcal  | |
| | Dinner • 19:10 • P 34g  C 58g  F 10g             [Edit] [Delete] | |
| +------------------------------------------------------------------+ |
+----------------------------------------------------------------------+
```

#### Dashboard Empty Filter & Loading Skeleton States
```text
Loading State:                           Empty Filter State:
+----------------------------------+     +- - - - - - - - - - - - - - - - +
| [##########]   [   Ring Skel   ] |     |         [SearchOff Icon]       |
| [######]       [====] [====]     |     |  No meals match these filters  |
| [==============================] |     |  Try adjusting meal type or    |
+----------------------------------+     |  clearing your search query.   |
| [######## Skel Insight ########] |     |       [ Clear Filters ]        |
+----------------------------------+     +- - - - - - - - - - - - - - - - +
```

---

### 3.5. Dual-Mode Calorie Logger & Portion Slider (`/log` — Issue `#7`)

#### Stage A — Input & Compression (`WebP < 500KB` + Natural-Language Note)
```text
+----------------------------------------------------------------------+
| Log Meal                                            [Manual Entry]   |
+----------------------------------------------------------------------+
| +------------------------------------------------------------------+ |
| | Meal Type:  [Breakfast]  [Lunch*]  [Dinner]  [Snack]             | |
| |                                                                  | |
| | Photo Upload (Auto-compressed client-side to WebP < 500KB)       | |
| | +- - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - + | |
| | | [Camera / Upload Photo]                                      | | |
| | | Preview: meal.webp • 184 KB (Compressed from 3.8 MB)    [x]  | | |
| | +- - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - + | |
| |                                                                  | |
| | Natural-Language Note                                            | |
| | [ Grilled chicken breast 180g, 1 cup jasmine rice, broccoli    ] | |
| |                                                                  | |
| | [               Analyze with AI -> (#BEF264)                   ] | |
| +------------------------------------------------------------------+ |
+----------------------------------------------------------------------+
```

#### Stage B — Analyzing Progress & Error / Fallback States
```text
Analyzing State (> 0ms):                 Timeout / Fallback (> 3s):
+----------------------------------+     +----------------------------------+
| [Spinner] Analyzing meal...      |     | [Amber] AI took >3s — Demo       |
| Compressing & estimating macros  |     | Fallback active. Scrub slider to |
| [  Cancel  ] [ Enter Manually ]  |     | verify items before saving.      |
+----------------------------------+     +----------------------------------+
                                         (Uploaded WebP photo & note kept)
```

#### Stage C — Human-in-the-Loop Portion Slider & Item Editor (Mandatory Before Save)
```text
+----------------------------------------------------------------------+
| Review & Adjust Portion                        Confidence: [ Medium ]|
+----------------------------------------------------------------------+
| Portion Multiplier:                                          1.25x   |
| 0.25x  [==================O==========================]         2.50x |
|                                                                      |
| Scaled Meal Total (tabular-nums)                                     |
| 675 kcal     |   P 58 g       C 72 g       F 16 g                    |
|                                                                      |
| Itemized Breakdown                                       [+ Add Item]|
| +------------------------------------------------------------------+ |
| | 1. Grilled Chicken Breast         180g (x1.25 = 225g)       [x]  | |
| |    Kcal [ 370 ]   P [ 52 ]   C [  0 ]   F [  8 ]                 | |
| +------------------------------------------------------------------+ |
| | 2. Steamed Jasmine Rice           150g (x1.25 = 188g)       [x]  | |
| |    Kcal [ 245 ]   P [  5 ]   C [ 55 ]   F [  1 ]                 | |
| +------------------------------------------------------------------+ |
|                                                                      |
| [                  Save Meal to Log (#BEF264)                    ]   |
| AI estimates are informational approximations, not clinical advice.  |
+----------------------------------------------------------------------+
```

---

### 3.6. Adaptive Workouts & Dynamic Exercise Library (`/workouts` — Issue `#8`)

#### Tab A — My Split (Adaptive Recommendation & Weekly Completion)
```text
+----------------------------------------------------------------------+
| Workouts                           [ My Split* ]  [ Exercise Library]|
+----------------------------------------------------------------------+
| +------------------------------------------------------------------+ |
| | RECOMMENDED SPLIT                               Match Score 96%  | |
| | Upper / Lower 4-Day • Intermediate • Full Gym                    | |
| | Weekly Consistency: 2 / 4 sessions completed                     | |
| | [========================================----------------------] | |
| +------------------------------------------------------------------+ |
|                                                                      |
| Day Selector:  [Day 1: Upper A ✓] [Day 2: Lower A ✓] [Day 3: Upper B*]
|                                                                      |
| +------------------------------------------------------------------+ |
| | Day 3 — Upper Body B (Push / Pull Hypertrophy)  [Mark Complete]  | |
| |------------------------------------------------------------------| |
| | 1. Incline Dumbbell Press          3 × 8-10    Rest 90s  [Cue v] | |
| |    Cue: Control 2s eccentric; tuck elbows ~45 deg.               | |
| | 2. Lat Pulldown                    3 × 10-12   Rest 90s  [Cue >] | |
| | 3. Cable Lateral Raise             4 × 12-15   Rest 60s  [Cue >] | |
| +------------------------------------------------------------------+ |
+----------------------------------------------------------------------+
```

#### Tab B — Exercise Library (Dynamic Database Filtering)
```text
+----------------------------------------------------------------------+
| Workouts                           [ My Split ]  [ Exercise Library*]|
+----------------------------------------------------------------------+
| [ Search exercises (e.g. bench, squat, row)...              ] [Clear]|
| Muscle:     [All*] [Chest] [Back] [Legs] [Shoulders] [Arms] [Core]   |
| Equipment:  [All*] [Full Gym] [Home Dumbbell] [Bodyweight]           |
| Difficulty: [All*] [Beginner] [Intermediate] [Advanced]              |
|                                                                      |
| Showing 18 exercises                                                 |
| +------------------------------------------------------------------+ |
| | Barbell Romanian Deadlift       Legs • Full Gym • Intermediate   | |
| | 3 × 8-10 • Rest 120s • Keep bar close to shins; hinge hips back. | |
| +------------------------------------------------------------------+ |
| +------------------------------------------------------------------+ |
| | Bulgarian Split Squat           Legs • Dumbbell • Intermediate   | |
| | 3 × 10/side • Rest 90s • Drive through front mid-foot.           | |
| +------------------------------------------------------------------+ |
+----------------------------------------------------------------------+
```

---

### 3.7. Profile, Metrics & Weight Log (`/profile` — Issue `#8`)

```text
+----------------------------------------------------------------------+
| Profile & Targets                                         [Sign out] |
+----------------------------------------------------------------------+
| +------------------------------------------------------------------+ |
| | Daily Weight Check-In                      Current: 74.5 kg      | |
| | Weight (kg) [ 74.2 ]   Note [ Morning fasted ]   [ Log Weight ]  | |
| | Recent: Dec 15 (74.2 kg) • Dec 12 (74.5 kg) • Dec 09 (74.9 kg)   | |
| +------------------------------------------------------------------+ |
|                                                                      |
| +------------------------------------------------------------------+ |
| | Biometrics & Training Setup                                      | |
| | Sex [Male]  Age [26]  Height [174 cm]  Activity [1.55 Moderate v]| |
| | Goal [Cut v]  Equipment [Full Gym v]   Days/Week [4 v]           | |
| |                                                                  | |
| | Computed Preview: BMR 1,708 • TDEE 2,647 • Target 2,247 kcal     | |
| | Macros: 175g P • 229g C • 70g F                                  | |
| |                                                                  | |
| | [              Recalculate & Save Profile (#BEF264)            ] | |
| +------------------------------------------------------------------+ |
+----------------------------------------------------------------------+
```

---

### 3.8. Friendly Error Boundaries (`404` & `500`) — Implemented in `#2`

```text
404 (not-found.tsx):                     500 (error.tsx):
+----------------------------------+     +----------------------------------+
| [Compass]               HTTP 404 |     | [AlertTriangle]         HTTP 500 |
|                                  |     |                                  |
| Page not found                   |     | Something went wrong             |
| The page you are looking for     |     | We hit an unexpected issue while |
| does not exist or may have moved.|     | loading this view.               |
|                                  |     | Reference: <digest> (optional)   |
| [ <- Back to Dashboard ] [Home]  |     | [ Try Again ] [Back to Dashboard]|
+----------------------------------+     +----------------------------------+
```

---

## 4. State Coverage Matrix (`DESIGN.md` Compliance)

| View | Loading | Empty | Error (Recoverable) | Demo Fallback |
| :--- | :--- | :--- | :--- | :--- |
| `/login`, `/signup` | Submitting spinner button | N/A | Per-field Zod/API inline text | 1-click Demo Athlete sign-in |
| `/onboarding` | Target calculation button state | N/A | Field range error preserving step state | Pre-filled Demo profile values |
| `/dashboard` | Flat `#18181B` card/chart skeletons | Dashed box (`Log First Meal` / `Clear Filters`) | Inline retry banner keeping cached view | Amber Demo banner + `food_references` insight |
| `/log` | AI analyzing progress + `Cancel` / `Manual` | N/A (always shows capture form) | Inline error keeping WebP photo & note + `Retry` | `> 3s` auto-fallback to reference items + slider |
| `/workouts` | Split & exercise list skeletons | Dashed empty filter box (`Clear Filters`) | Inline error with `Retry` | Seeded splits & library fixtures |
| `/profile` | Form & weight history skeletons | `No weight entries yet` prompt | Validation/save error preserving form inputs | Demo athlete metrics & recent weights |
