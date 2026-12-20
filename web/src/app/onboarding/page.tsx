"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Badge, Button, Card, Input, ProgressBar } from "@/components/ui";
import { useOnboarding } from "@/hooks/useOnboarding";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import type {
  ActivityLevel,
  Equipment,
  ExperienceLevel,
  Goal,
  Sex,
} from "@/types/api";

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

export default function OnboardingPage() {
  const {
    step,
    setStep,
    form,
    errors,
    submitError,
    isCalculating,
    isSaving,
    updateField,
    nextFromStep1,
    calculateAndAdvanceToStep3,
    submitOnboarding,
  } = useOnboarding();

  return (
    <main className="min-h-dvh bg-bg-canvas px-4 py-8 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-6">
      <div className="mx-auto w-full max-w-xl space-y-6">
        <header className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            {step === 1 ? (
              <Link
                href="/"
                prefetch
                className="inline-flex min-h-11 items-center gap-2 text-sm text-text-secondary hover:text-text-primary"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Back
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setStep(step === 3 ? 2 : 1)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm text-text-secondary hover:text-text-primary"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Back
              </button>
            )}

            <Badge tone="accent" mono>
              Step {step} / 3
            </Badge>
          </div>

          <ProgressBar
            value={step}
            max={3}
            tone="accent"
            label={
              step === 1
                ? "Body Metrics"
                : step === 2
                  ? "Training & Goal"
                  : "Target Review"
            }
            valueLabel={`${Math.round((step / 3) * 100)}%`}
          />
        </header>

        {submitError ? (
          <div
            role="alert"
            className="rounded-xl border border-status-danger/50 bg-bg-surface px-4 py-3 text-sm text-status-danger"
          >
            {submitError}
          </div>
        ) : null}

        {step === 1 ? (
          <Card className="space-y-5">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-text-primary">
                Tell us your baseline metrics
              </h1>
              <p className="mt-1 text-sm text-text-secondary">
                Used to compute Mifflin-St Jeor BMR and personalize calorie targets.
              </p>
            </div>

            <Input
              label="Display Name"
              value={form.display_name}
              onChange={(e) => updateField("display_name", e.target.value)}
              error={errors.display_name}
            />

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-text-secondary">
                Biological Sex
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {(["male", "female"] as const satisfies readonly Sex[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => updateField("sex", option)}
                    className={cn(
                      "min-h-11 cursor-pointer rounded-lg border text-sm font-medium capitalize transition-colors",
                      form.sex === option
                        ? "border-accent bg-bg-elevated text-accent"
                        : "border-border-subtle bg-bg-elevated text-text-secondary hover:border-border-strong",
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Age"
                type="number"
                numeric
                unit="yrs"
                value={form.age}
                onChange={(e) => updateField("age", Number(e.target.value))}
                error={errors.age}
              />
              <Input
                label="Height"
                type="number"
                numeric
                unit="cm"
                value={form.height_cm}
                onChange={(e) => updateField("height_cm", Number(e.target.value))}
                error={errors.height_cm}
              />
              <Input
                label="Weight"
                type="number"
                step="0.1"
                numeric
                unit="kg"
                value={form.current_weight_kg}
                onChange={(e) =>
                  updateField("current_weight_kg", Number(e.target.value))
                }
                error={errors.current_weight_kg}
              />
            </div>

            <Button fullWidth onClick={nextFromStep1}>
              Continue
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </Card>
        ) : null}

        {step === 2 ? (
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
                    onClick={() => updateField("activity_level", opt.value)}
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
                    onClick={() => updateField("goal", opt.value)}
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
                      onClick={() => updateField("equipment", opt.value)}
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
                      onClick={() => updateField("experience_level", opt.value)}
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
                    onClick={() => updateField("workout_days_per_week", days)}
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

            <Button
              fullWidth
              isLoading={isCalculating}
              onClick={calculateAndAdvanceToStep3}
            >
              Calculate My Targets
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </Card>
        ) : null}

        {step === 3 ? (
          <Card variant="accent" className="space-y-5">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-text-primary">
                Your Daily Nutrition Targets
              </h1>
              <p className="mt-1 text-sm text-text-secondary">
                Computed from your baseline metrics. Customize any target below if needed.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-xl border border-border-subtle bg-bg-elevated p-4">
              <div>
                <p className="text-xs text-text-muted">BMR</p>
                <p className="mt-1 font-mono text-lg font-bold text-text-secondary tabular-nums">
                  {formatNumber(form.bmr)}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted">TDEE</p>
                <p className="mt-1 font-mono text-lg font-bold text-text-primary tabular-nums">
                  {formatNumber(form.tdee)}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted">Daily Goal</p>
                <p className="mt-1 font-mono text-lg font-bold text-accent tabular-nums">
                  {formatNumber(form.target_calories)}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Target Calories"
                type="number"
                numeric
                unit="kcal"
                value={form.target_calories}
                onChange={(e) =>
                  updateField("target_calories", Number(e.target.value))
                }
                error={errors.target_calories}
              />
              <Input
                label="Protein"
                type="number"
                numeric
                unit="g"
                value={form.target_protein_g}
                onChange={(e) =>
                  updateField("target_protein_g", Number(e.target.value))
                }
                error={errors.target_protein_g}
              />
              <Input
                label="Carbs"
                type="number"
                numeric
                unit="g"
                value={form.target_carbs_g}
                onChange={(e) =>
                  updateField("target_carbs_g", Number(e.target.value))
                }
                error={errors.target_carbs_g}
              />
              <Input
                label="Fat"
                type="number"
                numeric
                unit="g"
                value={form.target_fat_g}
                onChange={(e) =>
                  updateField("target_fat_g", Number(e.target.value))
                }
                error={errors.target_fat_g}
              />
            </div>

            <Button fullWidth isLoading={isSaving} onClick={submitOnboarding}>
              Confirm &amp; Enter Dashboard
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </Card>
        ) : null}
      </div>
    </main>
  );
}
