"use client";

import { ArrowRight } from "lucide-react";
import { Button, Card, Input } from "@/components/ui";
import type { OnboardingFormState } from "@/hooks/useOnboarding";
import { formatNumber } from "@/lib/format";

type OnboardingTargetsStepProps = {
  form: OnboardingFormState;
  errors: Record<string, string>;
  isSaving: boolean;
  onUpdateField: <K extends keyof OnboardingFormState>(
    key: K,
    value: OnboardingFormState[K],
  ) => void;
  onSubmit: () => void;
};

export function OnboardingTargetsStep({
  form,
  errors,
  isSaving,
  onUpdateField,
  onSubmit,
}: OnboardingTargetsStepProps) {
  return (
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
          onChange={(e) => onUpdateField("target_calories", Number(e.target.value))}
          error={errors.target_calories}
        />
        <Input
          label="Protein"
          type="number"
          numeric
          unit="g"
          value={form.target_protein_g}
          onChange={(e) => onUpdateField("target_protein_g", Number(e.target.value))}
          error={errors.target_protein_g}
        />
        <Input
          label="Carbs"
          type="number"
          numeric
          unit="g"
          value={form.target_carbs_g}
          onChange={(e) => onUpdateField("target_carbs_g", Number(e.target.value))}
          error={errors.target_carbs_g}
        />
        <Input
          label="Fat"
          type="number"
          numeric
          unit="g"
          value={form.target_fat_g}
          onChange={(e) => onUpdateField("target_fat_g", Number(e.target.value))}
          error={errors.target_fat_g}
        />
      </div>

      <Button fullWidth isLoading={isSaving} onClick={onSubmit}>
        Confirm &amp; Enter Dashboard
        <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </Button>
    </Card>
  );
}
