"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { OnboardingBodyStep } from "@/components/features/onboarding/OnboardingBodyStep";
import { OnboardingTargetsStep } from "@/components/features/onboarding/OnboardingTargetsStep";
import { OnboardingTrainingStep } from "@/components/features/onboarding/OnboardingTrainingStep";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Badge, InlineErrorBanner, ProgressBar } from "@/components/ui";
import { useOnboarding } from "@/hooks/useOnboarding";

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
    <main className="ambient-canvas min-h-dvh bg-bg-canvas px-4 py-8 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-6">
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

            <div className="flex items-center gap-2">
              <Badge tone="accent" mono>
                Step {step} / 3
              </Badge>
              <ThemeToggle iconOnly />
            </div>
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

        {submitError ? <InlineErrorBanner message={submitError} /> : null}

        {step === 1 ? (
          <OnboardingBodyStep
            form={form}
            errors={errors}
            onUpdateField={updateField}
            onContinue={nextFromStep1}
          />
        ) : null}

        {step === 2 ? (
          <OnboardingTrainingStep
            form={form}
            isCalculating={isCalculating}
            onUpdateField={updateField}
            onCalculate={() => void calculateAndAdvanceToStep3()}
          />
        ) : null}

        {step === 3 ? (
          <OnboardingTargetsStep
            form={form}
            errors={errors}
            isSaving={isSaving}
            onUpdateField={updateField}
            onSubmit={() => void submitOnboarding()}
          />
        ) : null}
      </div>
    </main>
  );
}
