"use client";

import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import type {
  ActivityLevel,
  Equipment,
  ExperienceLevel,
  Goal,
  Sex,
  UserProfile,
} from "@/types/api";

type ProfileMetricsFormProps = {
  profile: UserProfile;
  isSavingProfile: boolean;
  onUpdateField: <K extends keyof UserProfile>(
    key: K,
    value: UserProfile[K],
  ) => void;
  onSaveProfile: () => void;
};

export function ProfileMetricsForm({
  profile,
  isSavingProfile,
  onUpdateField,
  onSaveProfile,
}: ProfileMetricsFormProps) {
  return (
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
          onChange={(e) => onUpdateField("display_name", e.target.value)}
        />

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-text-secondary">
            Biological Sex
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(["male", "female"] as const satisfies readonly Sex[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onUpdateField("sex", opt)}
                className={cn(
                  "min-h-11 cursor-pointer rounded-lg border text-sm font-medium capitalize transition-colors",
                  profile.sex === opt
                    ? "border-accent bg-bg-elevated text-accent"
                    : "border-border-subtle bg-bg-elevated text-text-secondary",
                )}
              >
                {opt}
              </button>
            ))}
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
          onChange={(e) => onUpdateField("age", Number(e.target.value))}
        />
        <Input
          label="Height"
          type="number"
          numeric
          unit="cm"
          value={profile.height_cm}
          onChange={(e) => onUpdateField("height_cm", Number(e.target.value))}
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
            onUpdateField("workout_days_per_week", Number(e.target.value))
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
              onUpdateField("activity_level", e.target.value as ActivityLevel)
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
          <span className="text-xs font-medium text-text-secondary">Goal</span>
          <select
            aria-label="Primary fitness goal"
            value={profile.goal}
            onChange={(e) => onUpdateField("goal", e.target.value as Goal)}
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
              onUpdateField("equipment", e.target.value as Equipment)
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
              onUpdateField(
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

      <Button fullWidth isLoading={isSavingProfile} onClick={onSaveProfile}>
        Recalculate &amp; Save Profile
      </Button>
    </Card>
  );
}
