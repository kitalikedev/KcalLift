"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Camera, Dumbbell, Flame, SlidersHorizontal } from "lucide-react";
import { Badge, Slider } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

type WorkflowStep = {
  id: "tdee" | "logger" | "sync";
  stepNumber: string;
  label: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  icon: typeof Flame;
  highlights: readonly string[];
};

const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    id: "tdee",
    stepNumber: "01",
    label: "TDEE Targets",
    title: "Compute BMR, TDEE, and daily Protein/Carbs/Fat targets",
    description:
      "Complete the 3-step Mifflin-St Jeor calibration using body metrics, activity multiplier, equipment access, and fat-loss or lean-bulk goals.",
    ctaLabel: "Start TDEE Onboarding",
    ctaHref: "/onboarding",
    icon: Flame,
    highlights: [
      "Mifflin-St Jeor BMR formula",
      "Goal calorie delta (-400 / 0 / +250 kcal)",
      "Automatic weight check-in recalculation",
    ],
  },
  {
    id: "logger",
    stepNumber: "02",
    label: "Photo & Slider",
    title: "Capture a dish or type a quick note, then scale portions live",
    description:
      "Photos resize in-browser to WebP under 500KB before analysis. Verify every item with the 60fps portion multiplier slider before saving.",
    ctaLabel: "Open Calorie Logger",
    ctaHref: "/log",
    icon: SlidersHorizontal,
    highlights: [
      "Client-side WebP < 500KB compression",
      "Natural-language English & Vietnamese notes",
      "Graceful Demo Fallback if AI exceeds 3s",
    ],
  },
  {
    id: "sync",
    stepNumber: "03",
    label: "Workout Sync",
    title: "Connect completed workouts straight to daily protein guidance",
    description:
      "Adaptive split scoring recommends full-gym, dumbbell, or bodyweight sessions. Marking a session complete updates today's Dashboard insight.",
    ctaLabel: "Explore Live Dashboard",
    ctaHref: "/dashboard",
    icon: Dumbbell,
    highlights: [
      "Match-scored training splits",
      "Dynamic exercise filter library",
      "Zero-latency Training vs. Rest protein cues",
    ],
  },
] as const;

export function WorkflowShowcase() {
  const [activeId, setActiveId] = useState<WorkflowStep["id"]>("logger");
  const [demoMultiplier, setDemoMultiplier] = useState(1.25);

  const active =
    WORKFLOW_STEPS.find((item) => item.id === activeId) ?? WORKFLOW_STEPS[1];
  const ActiveIcon = active.icon;

  const previewCalories = Math.round(480 * demoMultiplier);
  const previewProtein = Math.round(34 * demoMultiplier);
  const previewCarbs = Math.round(58 * demoMultiplier);
  const previewFat = Math.round(12 * demoMultiplier);

  return (
    <section
      id="workflow"
      aria-label="How KcalLift works"
      className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 md:py-14 lg:px-8"
    >
      <div className="glass-surface rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              How KcalLift Works
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Three Connected Steps From Plate to Barbell
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Product workflow steps"
            className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-bg-canvas/70 p-1"
          >
            {WORKFLOW_STEPS.map((step) => {
              const selected = step.id === active.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveId(step.id)}
                  className={cn(
                    "min-h-10 min-w-0 cursor-pointer overflow-hidden rounded-lg px-3 py-1.5 text-left text-xs font-medium transition-all duration-150",
                    selected
                      ? "bg-accent font-semibold text-accent-fg"
                      : "text-text-secondary hover:bg-white/[0.04] hover:text-text-primary",
                  )}
                >
                  <span className="block font-mono text-[10px] opacity-80">
                    Step {step.stepNumber}
                  </span>
                  <span className="block truncate">{step.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          key={active.id}
          className="animate-fade-slide-up mt-6 grid items-center gap-6 lg:grid-cols-12"
        >
          <div className="space-y-4 lg:col-span-6">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-accent/35 bg-accent/10 text-accent">
              <ActiveIcon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>

            <h3 className="text-xl font-bold tracking-tight text-text-primary">
              {active.title}
            </h3>
            <p className="max-w-[54ch] text-sm leading-relaxed text-text-secondary">
              {active.description}
            </p>

            <ul className="space-y-2 pt-1 text-xs text-text-secondary">
              {active.highlights.map((point) => (
                <li key={point} className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <Link
                href={active.ctaHref}
                prefetch
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-accent-fg transition-all duration-150 hover:bg-accent-hover active:scale-[0.98]"
              >
                {active.ctaLabel}
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            {active.id === "tdee" ? (
              <div className="rounded-xl border border-white/10 bg-bg-canvas/75 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs uppercase tracking-wider text-text-muted">
                    Sample Profile Readout
                  </span>
                  <Badge tone="accent" mono>
                    Cut • -400 kcal
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-3 font-mono text-xs tabular-nums sm:grid-cols-4">
                  <div className="rounded-lg border border-border-subtle bg-bg-elevated p-3">
                    <p className="text-text-muted">BMR</p>
                    <p className="mt-1 text-base font-bold text-text-primary">1,708</p>
                  </div>
                  <div className="rounded-lg border border-border-subtle bg-bg-elevated p-3">
                    <p className="text-text-muted">TDEE</p>
                    <p className="mt-1 text-base font-bold text-text-primary">2,647</p>
                  </div>
                  <div className="rounded-lg border border-accent/40 bg-bg-elevated p-3">
                    <p className="text-text-muted">Daily Budget</p>
                    <p className="mt-1 text-base font-bold text-accent">2,250</p>
                  </div>
                  <div className="rounded-lg border border-border-subtle bg-bg-elevated p-3">
                    <p className="text-text-muted">Protein Target</p>
                    <p className="mt-1 text-base font-bold text-macro-protein">175g</p>
                  </div>
                </div>
                <p className="font-mono text-[11px] text-text-muted">
                  Daily split: 175g Protein • 230g Carbs • 70g Fat
                </p>
              </div>
            ) : active.id === "logger" ? (
              <div className="rounded-xl border border-white/10 bg-bg-canvas/75 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Camera className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                    <span className="text-sm font-semibold text-text-primary">
                      Beef Pho Bowl (Interactive Preview)
                    </span>
                  </div>
                  <Badge tone="success" mono>
                    WebP Ready
                  </Badge>
                </div>

                <Slider
                  label="Try Portion Slider Live"
                  value={demoMultiplier}
                  onChange={setDemoMultiplier}
                />

                <div className="grid grid-cols-4 gap-2 border-t border-border-subtle pt-3 font-mono text-xs tabular-nums">
                  <div>
                    <p className="text-text-muted">Calories</p>
                    <p className="mt-0.5 text-base font-bold text-accent">
                      {formatNumber(previewCalories)}
                    </p>
                  </div>
                  <div>
                    <p className="text-text-muted">Protein</p>
                    <p className="mt-0.5 text-base font-bold text-macro-protein">
                      {previewProtein}g
                    </p>
                  </div>
                  <div>
                    <p className="text-text-muted">Carbs</p>
                    <p className="mt-0.5 text-base font-bold text-macro-carbs">
                      {previewCarbs}g
                    </p>
                  </div>
                  <div>
                    <p className="text-text-muted">Fat</p>
                    <p className="mt-0.5 text-base font-bold text-macro-fat">
                      {previewFat}g
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-bg-canvas/75 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
                    Closed-Loop Sync Active
                  </span>
                  <Badge tone="success" mono>
                    Match 96/100
                  </Badge>
                </div>
                <p className="text-sm font-medium text-text-primary">
                  Upper / Lower 4-Day &bull; Day 1 Upper Strength Completed
                </p>
                <p className="rounded-lg border border-accent/30 bg-accent/10 px-3.5 py-2.5 text-xs leading-relaxed text-text-primary">
                  Training Day insight: 38g Protein remaining before dinner. Quick add{" "}
                  <span className="font-semibold text-accent">150g Chicken Breast</span>{" "}
                  or <span className="font-semibold text-accent">Greek Yogurt</span>.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
