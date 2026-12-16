import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera, Dumbbell, Flame, Play, SlidersHorizontal } from "lucide-react";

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
    <div className="flex min-h-dvh flex-col bg-bg-canvas text-text-primary">
      {/* Editorial Hero Canvas */}
      <div className="relative overflow-hidden border-b border-border-subtle bg-linear-to-br from-[#161B0E] via-bg-canvas to-bg-canvas">
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
          <Link
            href="/"
            prefetch
            className="flex min-h-11 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-fg">
              <Flame className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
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

          <Link
            href="/login"
            prefetch
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-6 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover active:scale-[0.99]"
          >
            Login
          </Link>
        </header>

        <main>
          <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-6 pb-14 sm:px-6 md:pt-10 md:pb-20 lg:grid-cols-12 lg:gap-12 lg:px-8">
            <div className="space-y-6 lg:col-span-6">
              <h1 className="text-4xl font-bold tracking-tight text-text-primary sm:text-5xl lg:text-[3.35rem] lg:leading-[1.06]">
                Fuel Your Training.
                <br />
                Own Every Macro.
              </h1>

              <p className="max-w-[56ch] text-sm leading-relaxed text-text-secondary sm:text-base">
                Snap a meal photo or type a quick note, verify portions at 60fps with the{" "}
                <span className="font-mono text-text-primary tabular-nums">0.25x&ndash;2.50x</span>{" "}
                slider, and align your daily intake with adaptive strength splits.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/onboarding"
                  prefetch
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-accent px-7 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover active:scale-[0.99]"
                >
                  Start Free
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
                <Link
                  href="/dashboard"
                  prefetch
                  className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-full border border-border-subtle bg-bg-surface px-5 text-sm font-medium text-text-primary transition-colors hover:border-border-strong hover:bg-bg-elevated"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-status-danger text-bg-canvas">
                    <Play className="h-3 w-3 fill-current" strokeWidth={2} aria-hidden="true" />
                  </span>
                  Try Demo Live
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border-subtle/80 pt-5 font-mono text-xs text-text-muted tabular-nums">
                <span>Mifflin-St Jeor TDEE</span>
                <span>WebP &lt; 500KB + Gemini Vision</span>
                <span>Zero-Latency Demo Fallback</span>
              </div>
            </div>

            <div className="relative lg:col-span-6">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border-subtle/70 bg-[#12160D]">
                <Image
                  src="/images/hero-athlete.webp"
                  alt="Athlete driving mid-stride in matte black training apparel"
                  width={1200}
                  height={896}
                  priority
                  className="h-full w-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-linear-to-t from-bg-canvas/75 via-transparent to-transparent"
                />
              </div>
            </div>
          </section>
        </main>
      </div>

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
                className="group flex min-h-11 items-start gap-3.5 py-4 transition-colors hover:text-accent"
              >
                <Icon
                  className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-semibold text-text-primary group-hover:text-accent">
                    {title}
                  </p>
                  <p className="text-xs leading-relaxed text-text-secondary">{detail}</p>
                </div>
                <ArrowRight
                  className="mt-0.5 h-4 w-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-12 lg:col-span-7">
          {/* Tall Primary Portrait Card */}
          <div className="relative min-h-[340px] overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface sm:col-span-7">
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
              className="pointer-events-none absolute inset-0 bg-linear-to-t from-bg-canvas/90 via-bg-canvas/20 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="text-base font-semibold text-text-primary">
                A Balanced Routine Fuels Every Goal
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Closed-loop daily insight adjusts suggestions for Training and Rest days.
              </p>
            </div>
          </div>

          {/* Right Stacked Column: Volt Lime Statement + Studio Training Photo */}
          <div className="flex flex-col gap-4 sm:col-span-5">
            <Link
              href="/log"
              prefetch
              className="flex min-h-32 flex-col justify-between rounded-2xl bg-accent p-5 text-accent-fg transition-colors hover:bg-accent-hover"
            >
              <div className="flex items-center justify-between">
                <Camera className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </div>
              <p className="mt-4 text-xl font-bold leading-snug tracking-tight">
                Stop Guessing.
                <br />
                Start Tracking.
              </p>
            </Link>

            <div className="relative min-h-[210px] flex-1 overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface">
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
                className="pointer-events-none absolute inset-0 bg-linear-to-t from-bg-canvas/85 via-transparent to-transparent"
              />
              <p className="absolute inset-x-0 bottom-0 p-4 text-xs font-medium text-text-primary">
                Adaptive Splits &bull; Dynamic Exercise Library
              </p>
            </div>
          </div>
        </div>
      </section>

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
