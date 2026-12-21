"use client";

import { ArrowRight, Check } from "lucide-react";
import { Button, Card } from "@/components/ui";
import type { OnboardingFormState } from "@/hooks/useOnboarding";
import { cn } from "@/lib/cn";
import type { ActivityLevel, Equipment, ExperienceLevel, Goal } from "@/types/api";

const ACTIVITY_OPTIONS: ReadonlyArray<{
  value: ActivityLevel;
  label: string;
  detail: string;
}> = [
  { value: "sedentary", label: "Sedentary (1.2x)", detail: "Desk job, minimal daily movement" },
  { value: "light", label: "Light (1.375x)", detail: "Light activity 1–2 days/week" },
  { value: "moderate", label: "Moderate (1.55x)", detail: "Structured training 3–5 days/week" },
  { value: "active", label: "Active (1.725x)", detail: "Hard sessions 6–7 days/week" },
  { value: "very_active", label: "Very Active (1.9x)", detail: "Physical work + intense training" },
];

const GOAL_OPTIONS: ReadonlyArray<{ value: Goal; label: string; hint: string }> = [
  { value: "cut", label: "Fat Loss (-400 kcal)", hint: "Preserve lean mass" },
  { value: "maintain", label: "Maintain / Recomp", hint: "At maintenance TDEE" },
  { value: "bulk", label: "Lean Bulk (+250 kcal)", hint: "Controlled surplus" },
];

const EQUIPMENT_OPTIONS: ReadonlyArray<{ value: Equipment; label: string }> = [
  { value: "full_gym", label: "Full Gym" },
  { value: "home_dumbbell", label: "Home Dumbbell" },
  { value: "bodyweight", label: "Bodyweight" },
];

const EXPERIENCE_OPTIONS: ReadonlyArray<{ value: ExperienceLevel; label: string }> = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

type OnboardingTrainingStepProps = {
  form: OnboardingFormState;
  isCalculating: boolean;
  onUpdateField: <K extends keyof OnboardingFormState>(
    key: K,
    value: OnboardingFormState[K],
  ) => void;
  onCalculate: () => void;
};

export function OnboardingTrainingStep({
  form,
  isCalculating,
  onUpdateField,
  onCalculate,
}: OnboardingTrainingStepProps) {
  return (
    <Card className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-text-primary">
          Activity level &amp; training setup
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Tailors your adaptive workout split and macro distribution.
        </p>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-text-secondary">
          Activity Level
        </span>
        <div className="space-y-2">
          {ACTIVITY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onUpdateField("activity_level", opt.value)}
              className={cn(
                "flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors",
                form.activity_level === opt.value
                  ? "border-accent bg-bg-elevated text-text-primary"
                  : "border-border-subtle bg-bg-elevated text-text-secondary hover:border-border-strong",
              )}
            >
              <div>
                <p className="text-sm font-medium text-text-primary">
                  {opt.label}
                </p>
                <p className="text-xs text-text-muted">{opt.detail}</p>
              </div>
              {form.activity_level === opt.value ? (
                <Check className="h-4 w-4 text-accent" strokeWidth={2} />
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-text-secondary">
          Primary Goal
        </span>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {GOAL_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onUpdateField("goal", opt.value)}
              className={cn(
                "min-h-11 cursor-pointer rounded-lg border px-3 py-2.5 text-left transition-colors",
                form.goal === opt.value
                  ? "border-accent bg-bg-elevated"
                  : "border-border-subtle bg-bg-elevated hover:border-border-strong",
              )}
            >
              <p
                className={cn(
                  "text-xs font-semibold",
                  form.goal === opt.value ? "text-accent" : "text-text-primary",
                )}
              >
                {opt.label}
              </p>
              <p className="mt-0.5 text-[11px] text-text-muted">{opt.hint}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <span className="text-xs font-medium text-text-secondary">
            Equipment
          </span>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateField("equipment", opt.value)}
                className={cn(
                  "min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-medium transition-colors",
                  form.equipment === opt.value
                    ? "border-accent bg-bg-elevated text-accent"
                    : "border-border-subtle bg-bg-elevated text-text-secondary",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-medium text-text-secondary">
            Experience
          </span>
          <div className="flex flex-wrap gap-2">
            {EXPERIENCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateField("experience_level", opt.value)}
                className={cn(
                  "min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-medium transition-colors",
                  form.experience_level === opt.value
                    ? "border-accent bg-bg-elevated text-accent"
                    : "border-border-subtle bg-bg-elevated text-text-secondary",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-text-secondary">
          Weekly Training Days
        </span>
        <div className="grid grid-cols-5 gap-2">
          {[2, 3, 4, 5, 6].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => onUpdateField("workout_days_per_week", days)}
              className={cn(
                "min-h-11 cursor-pointer rounded-lg border font-mono text-sm font-semibold tabular-nums transition-colors",
                form.workout_days_per_week === days
                  ? "border-accent bg-bg-elevated text-accent"
                  : "border-border-subtle bg-bg-elevated text-text-secondary",
              )}
            >
              {days}d
            </button>
          ))}
        </div>
      </div>

      <Button fullWidth isLoading={isCalculating} onClick={onCalculate}>
        Calculate My Targets
        <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </Button>
    </Card>
  );
}
