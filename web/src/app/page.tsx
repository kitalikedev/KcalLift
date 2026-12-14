import Link from "next/link";
import { ArrowRight, Camera, Dumbbell, Flame, SlidersHorizontal } from "lucide-react";

const HIGHLIGHTS = [
  {
    icon: Camera,
    title: "Dual-Mode Meal Logging",
    description:
      "Snap a compressed WebP meal photo or enter a quick note for instant macro breakdown.",
  },
  {
    icon: SlidersHorizontal,
    title: "Real-Time Portion Control",
    description:
      "Scrub the 0.25x to 2.5x portion multiplier to verify every item before saving.",
  },
  {
    icon: Dumbbell,
    title: "Closed-Loop Training Sync",
    description:
      "Match daily protein and calorie guidance directly to your active weekly workout split.",
  },
] as const;

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col justify-between px-4 py-8 sm:px-6 md:py-12 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto w-full max-w-3xl space-y-8">
        <header className="flex items-center justify-between border-b border-border-subtle pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-fg">
              <Flame className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-text-primary">
              KcalLift
            </span>
          </div>
          <Link
            href="/login"
            prefetch
            className="inline-flex min-h-11 items-center rounded-lg border border-border-subtle bg-bg-surface px-4 text-sm font-medium text-text-primary transition-colors hover:border-border-strong hover:bg-bg-elevated"
          >
            Sign in
          </Link>
        </header>

        <section className="rounded-xl border border-border-subtle bg-bg-surface p-6 sm:p-8">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-accent">
            Precision Nutrition &amp; Training
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
            Track calories fast. Fuel every session.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base">
            Calculate your TDEE, analyze meals from photos or notes, adjust portions with zero
            guesswork, and align your daily macros with an adaptive training split.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 border-y border-border-subtle py-4">
            <div>
              <p className="text-xs text-text-muted">Daily Target</p>
              <p className="mt-1 font-mono text-lg font-semibold text-text-primary tabular-nums sm:text-xl">
                2,400 <span className="text-xs font-normal text-text-muted">kcal</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Protein Goal</p>
              <p className="mt-1 font-mono text-lg font-semibold text-macro-protein tabular-nums sm:text-xl">
                180 <span className="text-xs font-normal text-text-muted">g</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Weekly Split</p>
              <p className="mt-1 font-mono text-lg font-semibold text-status-success tabular-nums sm:text-xl">
                4 <span className="text-xs font-normal text-text-muted">days</span>
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/dashboard"
              prefetch
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <Link
              href="/onboarding"
              prefetch
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated px-5 text-sm font-medium text-text-primary transition-colors hover:border-border-strong"
            >
              Calculate My TDEE
            </Link>
          </div>
        </section>

        <section
          aria-label="Core capabilities"
          className="grid gap-4 sm:grid-cols-3"
        >
          {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-xl border border-border-subtle bg-bg-surface p-5"
            >
              <Icon
                className="h-5 w-5 text-accent"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h2 className="mt-3 text-sm font-semibold text-text-primary">
                {title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
                {description}
              </p>
            </div>
          ))}
        </section>
      </div>

      <footer className="mx-auto mt-10 w-full max-w-3xl border-t border-border-subtle pt-4 text-xs text-text-muted">
        AI nutrition estimates are informational approximations and not a substitute for clinical
        dietary advice.
      </footer>
    </main>
  );
}
