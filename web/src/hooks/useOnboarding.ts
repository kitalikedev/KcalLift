"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { notifyProfileUpdated } from "@/hooks/useProfileTargets";
import { showToast } from "@/hooks/useToast";
import {
  onboardingPayloadSchema,
  onboardingStep1Schema,
  onboardingStep2Schema,
  type OnboardingPayloadInput,
} from "@/lib/validators";
import { kcalliftApi } from "@/services/api";
import type {
  ActivityLevel,
  Equipment,
  ExperienceLevel,
  Goal,
  Sex,
} from "@/types/api";

export type OnboardingFormState = {
  display_name: string;
  sex: Sex;
  age: number;
  height_cm: number;
  current_weight_kg: number;
  activity_level: ActivityLevel;
  goal: Goal;
  experience_level: ExperienceLevel;
  equipment: Equipment;
  workout_days_per_week: number;
  bmr: number;
  tdee: number;
  target_calories: number;
  target_protein_g: number;
  target_carbs_g: number;
  target_fat_g: number;
};

const INITIAL_FORM: OnboardingFormState = {
  display_name: "Alex Morgan",
  sex: "male",
  age: 26,
  height_cm: 174,
  current_weight_kg: 74.5,
  activity_level: "moderate",
  goal: "cut",
  experience_level: "intermediate",
  equipment: "full_gym",
  workout_days_per_week: 4,
  bmr: 1708,
  tdee: 2647,
  target_calories: 2250,
  target_protein_g: 175,
  target_carbs_g: 230,
  target_fat_g: 70,
};

export function useOnboarding() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<OnboardingFormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const updateField = useCallback(
    <K extends keyof OnboardingFormState>(key: K, value: OnboardingFormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      setErrors((prev) => {
        if (!prev[key]) return prev;
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    },
    [],
  );

  const nextFromStep1 = useCallback(() => {
    const parsed = onboardingStep1Schema.safeParse({
      display_name: form.display_name,
      sex: form.sex,
      age: Number(form.age),
      height_cm: Number(form.height_cm),
      current_weight_kg: Number(form.current_weight_kg),
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? "");
        if (k && !next[k]) next[k] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setStep(2);
  }, [form]);

  const calculateAndAdvanceToStep3 = useCallback(async () => {
    const parsed = onboardingStep2Schema.safeParse({
      activity_level: form.activity_level,
      goal: form.goal,
      experience_level: form.experience_level,
      equipment: form.equipment,
      workout_days_per_week: Number(form.workout_days_per_week),
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? "");
        if (k && !next[k]) next[k] = issue.message;
      }
      setErrors(next);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsCalculating(true);
    try {
      const preview = await kcalliftApi.profile.previewTargets({
        sex: form.sex,
        age: Number(form.age),
        height_cm: Number(form.height_cm),
        current_weight_kg: Number(form.current_weight_kg),
        activity_level: form.activity_level,
        goal: form.goal,
      });
      if (preview.error) {
        setSubmitError(preview.error.message);
        return;
      }
      setForm((prev) => ({
        ...prev,
        ...preview.data,
      }));
      setStep(3);
    } finally {
      setIsCalculating(false);
    }
  }, [form]);

  const submitOnboarding = useCallback(async () => {
    const payload: OnboardingPayloadInput = {
      display_name: form.display_name,
      sex: form.sex,
      age: Number(form.age),
      height_cm: Number(form.height_cm),
      current_weight_kg: Number(form.current_weight_kg),
      activity_level: form.activity_level,
      goal: form.goal,
      experience_level: form.experience_level,
      equipment: form.equipment,
      workout_days_per_week: Number(form.workout_days_per_week),
      target_calories: Number(form.target_calories),
      target_protein_g: Number(form.target_protein_g),
      target_carbs_g: Number(form.target_carbs_g),
      target_fat_g: Number(form.target_fat_g),
    };

    const parsed = onboardingPayloadSchema.safeParse(payload);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? "");
        if (k && !next[k]) next[k] = issue.message;
      }
      setErrors(next);
      return;
    }

    setIsSaving(true);
    setSubmitError(null);
    try {
      const res = await kcalliftApi.profile.completeOnboarding(parsed.data);
      if (res.error) {
        setSubmitError(res.error.message);
        return;
      }
      notifyProfileUpdated();
      showToast({
        title: "Targets saved",
        description: `${res.data.target_calories.toLocaleString()} kcal daily budget is active.`,
        tone: "success",
      });
      router.push("/dashboard");
    } finally {
      setIsSaving(false);
    }
  }, [form, router]);

  return {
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
  };
}
