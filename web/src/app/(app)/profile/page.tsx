"use client";

import { CheckCircle2, LogOut, RefreshCw, Scale } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  SkeletonCard,
} from "@/components/ui";
import { useProfile } from "@/hooks/useProfile";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import type {
  ActivityLevel,
  Equipment,
  ExperienceLevel,
  Goal,
  Sex,
} from "@/types/api";

export default function ProfilePage() {
  const {
    profile,
    weights,
    weightKg,
    setWeightKg,
    weightNote,
    setWeightNote,
    isLoading,
    isSavingProfile,
    isLoggingWeight,
    error,
    statusMessage,
    targetDelta,
    reload,
    updateField,
    saveProfile,
    logWeight,
    logout,
  } = useProfile();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Profile &amp; Targets
          </h1>
          <p className="text-sm text-text-secondary">
            Log daily weight check-ins and recalculate BMR, TDEE, and macro splits.
          </p>
        </div>

        <Button variant="secondary" onClick={() => void logout()}>
          <LogOut className="h-4 w-4" strokeWidth={1.75} />
          Sign out
        </Button>
      </div>

      {error ? (
        <Card variant="warning" className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-status-danger">{error}</p>
          <Button variant="secondary" onClick={reload}>
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
            Retry
          </Button>
        </Card>
      ) : null}

      {statusMessage ? (
        <div
          role="status"
          className="glass-surface animate-fade-slide-up flex flex-col gap-1.5 rounded-xl border-status-success/45 px-4 py-3 text-xs text-status-success"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span className="font-medium">{statusMessage}</span>
          </div>
          {targetDelta ? (
            <p className="pl-6 font-mono text-[11px] text-text-secondary tabular-nums">
              TDEE {targetDelta.prevTdee.toLocaleString()} &rarr;{" "}
              <span className="text-text-primary">{targetDelta.nextTdee.toLocaleString()} kcal</span>{" "}
              &bull; Target {targetDelta.prevCalories.toLocaleString()} &rarr;{" "}
              <span className="font-semibold text-accent">
                {targetDelta.nextCalories.toLocaleString()} kcal
              </span>
            </p>
          ) : null}
        </div>
      ) : null}

      {isLoading || !profile ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <>
          {/* Daily Weight Check-In */}
          <Card className="space-y-4">
            <CardHeader>
              <div>
                <CardTitle>Daily Weight Check-In</CardTitle>
                <CardDescription>
                  Updates weight history and keeps your TDEE calorie target aligned.
                </CardDescription>
              </div>
              <Badge tone="accent" mono>
                {profile.current_weight_kg} kg
              </Badge>
            </CardHeader>

            <div className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <Input
                  label="Weight"
                  type="number"
                  step="0.1"
                  numeric
                  unit="kg"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                />
              </div>
              <div className="sm:col-span-5">
                <Input
                  label="Check-in Note"
                  value={weightNote}
                  onChange={(e) => setWeightNote(e.target.value)}
                  placeholder="Morning fasted"
                />
              </div>
              <div className="flex items-end sm:col-span-3">
                <Button
                  fullWidth
                  isLoading={isLoggingWeight}
                  onClick={() => void logWeight()}
                >
                  Log Weight
                </Button>
              </div>
            </div>

            {weights.length === 0 ? (
              <EmptyState
                icon={Scale}
                title="No weight entries yet"
                description="Log your first morning check-in above to track trends over time."
              />
            ) : (
              <div className="divide-y divide-border-subtle border-t border-border-subtle pt-2">
                {weights.slice(0, 5).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div className="space-y-0.5">
                      <span className="font-mono text-text-primary tabular-nums">
                        {entry.logged_date}
                      </span>
                      {entry.note ? (
                        <p className="text-text-muted">{entry.note}</p>
                      ) : null}
                    </div>
                    <span className="font-mono text-sm font-semibold text-accent tabular-nums">
                      {entry.weight_kg} kg
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Body Metrics & Split Setup */}
          <Card className="space-y-5">
            <CardHeader>
              <div>
                <CardTitle>Body Metrics &amp; Training Setup</CardTitle>
                <CardDescription>
                  Adjusting equipment or training days dynamically updates your recommended
                  workout split.
                </CardDescription>
              </div>
            </CardHeader>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Display Name"
                value={profile.display_name}
                onChange={(e) => updateField("display_name", e.target.value)}
              />

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-text-secondary">
                  Biological Sex
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(["male", "female"] as const satisfies readonly Sex[]).map(
                    (opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => updateField("sex", opt)}
                        className={cn(
                          "min-h-11 cursor-pointer rounded-lg border text-sm font-medium capitalize transition-colors",
                          profile.sex === opt
                            ? "border-accent bg-bg-elevated text-accent"
                            : "border-border-subtle bg-bg-elevated text-text-secondary",
                        )}
                      >
                        {opt}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Age"
                type="number"
                numeric
                unit="yrs"
                value={profile.age}
                onChange={(e) => updateField("age", Number(e.target.value))}
              />
              <Input
                label="Height"
                type="number"
                numeric
                unit="cm"
                value={profile.height_cm}
                onChange={(e) => updateField("height_cm", Number(e.target.value))}
              />
              <Input
                label="Weekly Days"
                type="number"
                min={2}
                max={6}
                numeric
                unit="days"
                value={profile.workout_days_per_week}
                onChange={(e) =>
                  updateField("workout_days_per_week", Number(e.target.value))
                }
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-text-secondary">
                  Activity Level
                </span>
                <select
                  aria-label="Activity level"
                  value={profile.activity_level}
                  onChange={(e) =>
                    updateField("activity_level", e.target.value as ActivityLevel)
                  }
                  className="min-h-11 w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 text-sm text-text-primary focus:border-accent focus:outline-none"
                >
                  <option value="sedentary">Sedentary (1.2x)</option>
                  <option value="light">Light (1.375x)</option>
                  <option value="moderate">Moderate (1.55x)</option>
                  <option value="active">Active (1.725x)</option>
                  <option value="very_active">Very Active (1.9x)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-text-secondary">
                  Goal
                </span>
                <select
                  aria-label="Primary fitness goal"
                  value={profile.goal}
                  onChange={(e) => updateField("goal", e.target.value as Goal)}
                  className="min-h-11 w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 text-sm text-text-primary focus:border-accent focus:outline-none"
                >
                  <option value="cut">Fat Loss (-400 kcal)</option>
                  <option value="maintain">Maintain / Recomp</option>
                  <option value="bulk">Lean Bulk (+250 kcal)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-text-secondary">
                  Equipment
                </span>
                <select
                  aria-label="Available equipment"
                  value={profile.equipment}
                  onChange={(e) =>
                    updateField("equipment", e.target.value as Equipment)
                  }
                  className="min-h-11 w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 text-sm text-text-primary focus:border-accent focus:outline-none"
                >
                  <option value="full_gym">Full Gym</option>
                  <option value="home_dumbbell">Home Dumbbell</option>
                  <option value="bodyweight">Bodyweight</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-text-secondary">
                  Experience
                </span>
                <select
                  aria-label="Experience level"
                  value={profile.experience_level}
                  onChange={(e) =>
                    updateField(
                      "experience_level",
                      e.target.value as ExperienceLevel,
                    )
                  }
                  className="min-h-11 w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 text-sm text-text-primary focus:border-accent focus:outline-none"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-border-subtle bg-bg-elevated p-4 font-mono text-xs tabular-nums sm:grid-cols-4">
              <div>
                <p className="text-text-muted">BMR</p>
                <p className="mt-1 text-sm font-bold text-text-secondary">
                  {formatNumber(profile.bmr)} kcal
                </p>
              </div>
              <div>
                <p className="text-text-muted">TDEE</p>
                <p className="mt-1 text-sm font-bold text-text-primary">
                  {formatNumber(profile.tdee)} kcal
                </p>
              </div>
              <div>
                <p className="text-text-muted">Daily Target</p>
                <p className="mt-1 text-sm font-bold text-accent">
                  {formatNumber(profile.target_calories)} kcal
                </p>
              </div>
              <div>
                <p className="text-text-muted">P / C / F</p>
                <p className="mt-1 text-sm font-bold text-macro-protein">
                  {profile.target_protein_g} / {profile.target_carbs_g} /{" "}
                  {profile.target_fat_g}g
                </p>
              </div>
            </div>

            <Button
              fullWidth
              isLoading={isSavingProfile}
              onClick={() => void saveProfile()}
            >
              Recalculate &amp; Save Profile
            </Button>
          </Card>
        </>
      )}
    </div>
  );
}
