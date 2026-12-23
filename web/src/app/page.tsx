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

      <main>
        {/* Asymmetric Liquid Glass Editorial Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-10 pb-14 sm:px-6 md:pt-14 md:pb-20 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="animate-fade-slide-up space-y-6 lg:col-span-6">
            <h1 className="text-4xl font-bold tracking-tight text-text-primary sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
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
                className="pill-cta inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 text-sm font-semibold transition-all duration-150 hover:brightness-105 active:scale-[0.98]"
              >
                Start Free
                <ArrowRight className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard"
                prefetch
                className="glass-pill inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-5 text-sm font-medium text-text-primary transition-all duration-150 hover:border-accent/50 active:scale-[0.98]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-fg">
                  <Play className="h-3 w-3 fill-current" strokeWidth={2} aria-hidden="true" />
                </span>
                Try Demo Live
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border-subtle pt-5 text-xs text-text-muted tabular-nums">
              <span>Mifflin-St Jeor TDEE</span>
              <span>WebP &lt; 500KB + Gemini Vision</span>
              <span>Zero-Latency Demo Fallback</span>
            </div>
          </div>

          <div className="animate-fade-slide-up relative lg:col-span-6">
            <div className="glass-hero relative aspect-[4/3] w-full overflow-hidden rounded-[28px]">
              <Image
                src="/images/hero-athlete.webp"
                alt="Athlete driving mid-stride in matte black training apparel"
                width={1200}
                height={896}
                priority
                className="h-full w-full object-cover object-center transition-transform duration-500 ease-out hover:scale-[1.02]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/65 via-transparent to-black/10"
              />

              {/* Liquid Glass AI Callout Pins */}
              <div className="glass-pill absolute top-4 left-4 flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-text-primary tabular-nums">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-text" aria-hidden="true" />
                Beef Pho &middot; 480 kcal
              </div>
              <div className="glass-pill absolute top-14 right-4 hidden items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-text-primary tabular-nums sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-macro-fat" aria-hidden="true" />
                34g Protein
              </div>

              {/* Compact Liquid Glass Telemetry Pill */}
              <div className="glass-pill absolute right-3 bottom-3 left-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 sm:right-auto sm:left-4 sm:max-w-sm">
                <div>
                  <p className="text-[11px] text-text-muted">Live Daily Telemetry</p>
                  <p className="text-sm font-bold text-text-primary tabular-nums">
                    1,140 <span className="text-xs font-medium text-accent-text">kcal left</span>
                  </p>
                </div>
                <div className="border-l border-border-strong pl-3 text-xs text-text-secondary tabular-nums">
                  <p className="font-medium text-text-primary">P 120g &bull; C 125g &bull; F 35g</p>
                  <p className="text-[11px] text-accent-text">Training Day &bull; Upper Body</p>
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

              <div className="rim-mint relative min-h-[210px] flex-1 overflow-hidden rounded-[24px] border border-border-subtle bg-bg-surface">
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
