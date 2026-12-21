"use client";

import { ArrowRight } from "lucide-react";
import { Button, Card, Input } from "@/components/ui";
import type { OnboardingFormState } from "@/hooks/useOnboarding";
import { cn } from "@/lib/cn";
import type { Sex } from "@/types/api";

type OnboardingBodyStepProps = {
  form: OnboardingFormState;
  errors: Record<string, string>;
  onUpdateField: <K extends keyof OnboardingFormState>(
    key: K,
    value: OnboardingFormState[K],
  ) => void;
  onContinue: () => void;
};

export function OnboardingBodyStep({
  form,
  errors,
  onUpdateField,
  onContinue,
}: OnboardingBodyStepProps) {
  return (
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
        onChange={(e) => onUpdateField("display_name", e.target.value)}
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
              onClick={() => onUpdateField("sex", option)}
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
          onChange={(e) => onUpdateField("age", Number(e.target.value))}
          error={errors.age}
        />
        <Input
          label="Height"
          type="number"
          numeric
          unit="cm"
          value={form.height_cm}
          onChange={(e) => onUpdateField("height_cm", Number(e.target.value))}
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
            onUpdateField("current_weight_kg", Number(e.target.value))
          }
          error={errors.current_weight_kg}
        />
      </div>

      <Button fullWidth onClick={onContinue}>
        Continue
        <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </Button>
    </Card>
  );
}
