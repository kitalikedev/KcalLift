"use client";

import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  ACTIVITY_OPTIONS,
  EQUIPMENT_OPTIONS,
  EXPERIENCE_OPTIONS,
  GOAL_OPTIONS,
} from "@/lib/constants/fitness-options";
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
                  "min-h-11 cursor-pointer rounded-xl border text-sm font-medium capitalize transition-colors",
                  profile.sex === opt
                    ? "border-accent bg-accent font-semibold text-accent-fg"
                    : "border-border-subtle bg-bg-elevated text-text-secondary hover:text-text-primary",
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
        <Select
          label="Activity Level"
          aria-label="Activity level"
          value={profile.activity_level}
          onChange={(e) =>
            onUpdateField("activity_level", e.target.value as ActivityLevel)
          }
        >
          {ACTIVITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>

        <Select
          label="Goal"
          aria-label="Primary fitness goal"
          value={profile.goal}
          onChange={(e) => onUpdateField("goal", e.target.value as Goal)}
        >
          {GOAL_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>

        <Select
          label="Equipment"
          aria-label="Available equipment"
          value={profile.equipment}
          onChange={(e) =>
            onUpdateField("equipment", e.target.value as Equipment)
          }
        >
          {EQUIPMENT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>

        <Select
          label="Experience"
          aria-label="Experience level"
          value={profile.experience_level}
          onChange={(e) =>
            onUpdateField(
              "experience_level",
              e.target.value as ExperienceLevel,
            )
          }
        >
          {EXPERIENCE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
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
          <p className="mt-1 text-sm font-bold text-accent-text">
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
