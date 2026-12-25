import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera, Dumbbell, Flame, Play, SlidersHorizontal } from "lucide-react";
import { WorkflowShowcase } from "@/components/features/landing/WorkflowShowcase";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const CAPABILITIES = [
  {
    id: "tdee",
    href: "/onboarding",
    icon: Flame,
    title: "Mifflin-St Jeor TDEE",
    detail: "BMR, calorie deficit or surplus, and P/C/F targets calibrated to training frequency.",
  },
  {
    id: "logger",
    href: "/log",
    icon: SlidersHorizontal,
    title: "0.25x–2.50x Portion Control",
    detail: "Snap a WebP photo or write a meal note, then scrub portions live before saving.",
  },
  {
    id: "workouts",
    href: "/workouts",
    icon: Dumbbell,
    title: "Closed-Loop Workout Sync",
    detail: "Adaptive splits and dynamic exercise filtering paired with daily protein guidance.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="ambient-canvas flex min-h-dvh flex-col bg-bg-canvas text-text-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-fg"
      >
        Skip to main content
      </a>

      {/* Liquid Glass Sticky Header */}
      <header className="glass-nav sticky top-0 z-30 rounded-none border-x-0 border-t-0">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link
            href="/"
            prefetch
            className="flex min-h-11 items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-accent-text"
          >
            <span className="pill-cta flex h-9 w-9 items-center justify-center rounded-full">
              <Flame className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight text-text-primary">
              KcalLift
            </span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-7 md:flex"
          >
            <a
              href="#workflow"
              className="text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              How It Works
            </a>
            <a
              href="#overview"
              className="text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              Overview
            </a>
            <a
              href="#tdee"
              className="text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              TDEE Engine
            </a>
            <a
              href="#logger"
              className="text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              Meal Logger
            </a>
            <a
              href="#workouts"
              className="text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              Workouts
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle iconOnly className="rounded-full" />
            <Link
              href="/login"
              prefetch
              className="pill-cta inline-flex min-h-11 items-center justify-center rounded-full px-6 text-sm font-semibold transition-all duration-150 hover:brightness-105 active:scale-[0.98]"
            >
              Login
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content">
        {/* Full-Bleed Recessed Studio Backdrop + Asymmetric Liquid Glass Hero */}
        <section className="relative overflow-hidden border-b border-border-subtle">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
            <Image
              src="/images/studio-backdrop.jpg"
              alt=""
              fill
              priority
              sizes="100vw"
              className="landing-photo-layer object-cover object-[58%_20%]"
            />
            <div className="landing-scrim-layer absolute inset-0" />
          </div>

          <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-12 pb-16 sm:px-6 md:pt-16 md:pb-24 lg:grid-cols-12 lg:gap-12 lg:px-8">
            <div className="animate-fade-slide-up space-y-6 lg:col-span-6">
              <h1 className="text-4xl font-extrabold tracking-tight text-text-primary sm:text-5xl lg:text-[3.5rem] lg:leading-[1.05]">
                Fuel Your Training.
                <br />
                Own Every Macro.
              </h1>

              <p className="max-w-[54ch] text-sm leading-relaxed text-text-secondary sm:text-base">
                Snap a meal photo or type a quick note, verify portions at 60fps with the{" "}
                <span className="font-semibold text-text-primary tabular-nums">
                  0.25x&ndash;2.50x
                </span>{" "}
                slider, and align your daily intake with adaptive strength splits.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/onboarding"
                  prefetch
                  className="pill-cta inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 text-sm font-semibold active:scale-[0.98]"
                >
                  Start Free
                  <ArrowRight className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                </Link>
                <Link
                  href="/dashboard"
                  prefetch
                  className="glass-pill inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-5 text-sm font-semibold text-text-primary transition-colors hover:border-border-strong active:scale-[0.98]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-fg">
                    <Play className="h-3 w-3 fill-current" strokeWidth={2} aria-hidden="true" />
                  </span>
                  Try Demo Live
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border-subtle pt-5 text-xs font-medium text-text-secondary tabular-nums">
                <span>Mifflin-St Jeor TDEE</span>
                <span aria-hidden="true">&bull;</span>
                <span>WebP &lt; 500KB + Gemini Vision</span>
                <span aria-hidden="true">&bull;</span>
                <span>Zero-Latency Demo Fallback</span>
              </div>
            </div>

            {/* Layered Liquid Glass Telemetry Showcase refracting studio backdrop */}
            <div className="animate-fade-slide-up relative lg:col-span-6">
              <div className="glass-surface relative flex flex-col justify-between gap-6 overflow-hidden rounded-[28px] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="glass-pill rounded-full px-3.5 py-1.5 text-xs font-semibold text-text-primary tabular-nums">
                    Beef Pho &middot; 480 kcal
                  </span>
                  <span className="glass-pill rounded-full px-3.5 py-1.5 text-xs font-semibold text-accent-text tabular-nums">
                    +34g Protein
                  </span>
                </div>

                <div className="grid items-center gap-5 sm:grid-cols-[164px_1fr]">
                  <div className="relative mx-auto h-[142px] w-[164px]">
                    <svg
                      viewBox="0 0 164 142"
                      className="h-full w-full"
                      role="img"
                      aria-label="Sample macro progress: 850 kcal consumed today"
                    >
                      <circle
                        cx="82"
                        cy="84"
                        r="64"
                        fill="none"
                        stroke="var(--color-border-strong)"
                        strokeOpacity="0.45"
                        strokeWidth="11"
                        strokeLinecap="round"
                        strokeDasharray="260 402"
                        transform="rotate(153 82 84)"
                      />
                      <circle
                        cx="82"
                        cy="84"
                        r="64"
                        fill="none"
                        stroke="var(--color-accent)"
                        strokeWidth="11"
                        strokeLinecap="round"
                        strokeDasharray="152 402"
                        transform="rotate(153 82 84)"
                      />
                      <circle
                        cx="82"
                        cy="84"
                        r="48"
                        fill="none"
                        stroke="var(--color-border-strong)"
                        strokeOpacity="0.32"
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray="195 302"
                        transform="rotate(153 82 84)"
                      />
                      <circle
                        cx="82"
                        cy="84"
                        r="48"
                        fill="none"
                        stroke="var(--color-macro-carbs)"
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray="116 302"
                        transform="rotate(153 82 84)"
                      />
                    </svg>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-5 text-center tabular-nums">
                      <span className="text-xl font-extrabold text-text-primary">850</span>
                      <span className="text-[11px] font-medium text-text-secondary">
                        kcal today
                      </span>
                    </div>
                  </div>

                  <div className="glass-pill space-y-3 rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-text-primary">
                        Portion Slider
                      </span>
                      <span className="rounded-full bg-text-primary px-2.5 py-0.5 text-xs font-extrabold text-bg-canvas tabular-nums">
                        1.25x
                      </span>
                    </div>
                    <div className="relative h-2.5 rounded-full bg-bg-elevated/80 ring-1 ring-border-subtle">
                      <div className="absolute inset-y-0 left-0 w-[45%] rounded-full bg-accent" />
                      <div className="absolute top-1/2 left-[45%] h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-accent bg-white shadow-sm" />
                    </div>
                    <p className="text-[11px] font-medium text-text-secondary tabular-nums">
                      Live 60fps preview &bull; 575 kcal scaled
                    </p>
                  </div>
                </div>

                <div className="glass-pill flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-xs tabular-nums">
                  <span className="font-semibold text-text-primary">
                    <span className="text-accent-text">1,400 kcal left</span>{" "}
                    &middot; P 104g &bull; C 80g &bull; F 11g
                  </span>
                  <span className="font-medium text-text-secondary">Upper Body</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Product Walkthrough */}
        <WorkflowShowcase />

        {/* Asymmetric Habit Bento Section */}
        <section
          id="overview"
          className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:items-end lg:px-8"
        >
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-3">
              <h2 className="text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
                Build Daily Habits
                <br />
                That Stick
              </h2>
              <p className="max-w-[52ch] text-sm leading-relaxed text-text-secondary sm:text-base">
                Keep calorie logging under 15 seconds. Compress photos automatically in your browser,
                adjust real portions before saving, and sync every completed workout back to your
                daily protein target.
              </p>
            </div>

            <div className="divide-y divide-border-subtle border-y border-border-subtle">
              {CAPABILITIES.map(({ id, href, icon: Icon, title, detail }) => (
                <Link
                  key={id}
                  id={id}
                  href={href}
                  prefetch
                  className="group flex min-h-11 items-start gap-3.5 py-4 transition-colors hover:text-accent-text"
                >
                  <Icon
                    className="mt-0.5 h-5 w-5 shrink-0 text-accent-text"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-semibold text-text-primary group-hover:text-accent-text">
                      {title}
                    </p>
                    <p className="text-xs leading-relaxed text-text-secondary">{detail}</p>
                  </div>
                  <ArrowRight
                    className="mt-0.5 h-4 w-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent-text"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-12 lg:col-span-7">
            <div className="relative min-h-[340px] overflow-hidden rounded-[24px] border border-border-subtle bg-bg-surface sm:col-span-7">
              <Image
                src="/images/habit-nutrition.webp"
                alt="Runner outdoors at dusk staying consistent with daily training"
                width={896}
                height={1200}
                loading="lazy"
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/75 via-black/15 to-transparent"
              />
              <div className="glass-surface absolute right-3 bottom-3 left-3 rounded-2xl p-4">
                <p className="text-base font-semibold text-text-primary">
                  A Balanced Routine Fuels Every Goal
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  Closed-loop daily insight adjusts suggestions for Training and Rest days.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4 sm:col-span-5">
              <Link
                href="/log"
                prefetch
                className="pill-cta flex min-h-32 flex-col justify-between rounded-[24px] p-5 transition-all duration-150 hover:brightness-105 active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <Camera className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
                  <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </div>
                <p className="mt-4 text-xl font-bold leading-snug tracking-tight">
                  Stop Guessing.
                  <br />
                  Start Tracking.
                </p>
              </Link>

              <div className="glass-surface relative min-h-[210px] flex-1 overflow-hidden rounded-[24px]">
                <Image
                  src="/images/habit-training.webp"
                  alt="Athlete performing single-arm dumbbell row in a dark studio gym"
                  width={900}
                  height={675}
                  loading="lazy"
                  className="h-full w-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-transparent"
                />
                <p className="glass-pill absolute right-3 bottom-3 left-3 rounded-2xl px-3.5 py-2.5 text-xs font-medium text-text-primary">
                  Adaptive Splits &bull; Dynamic Exercise Library
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-auto border-t border-border-subtle bg-bg-surface/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-text-muted sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>
            AI nutrition estimates are informational approximations and not a substitute for
            clinical dietary advice.
          </p>
          <div className="flex flex-wrap items-center gap-5 text-text-secondary">
            <Link href="/dashboard" prefetch className="hover:text-text-primary">
              Dashboard
            </Link>
            <Link href="/log" prefetch className="hover:text-text-primary">
              Log Meal
            </Link>
            <Link href="/workouts" prefetch className="hover:text-text-primary">
              Workouts
            </Link>
            <Link href="/profile" prefetch className="hover:text-text-primary">
              Profile
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
