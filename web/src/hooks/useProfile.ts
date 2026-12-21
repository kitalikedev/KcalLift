"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { notifyProfileUpdated } from "@/hooks/useProfileTargets";
import { showToast } from "@/hooks/useToast";
import { formatIsoDate } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import { createWeightLogSchema, updateProfileSchema } from "@/lib/validators";
import { kcalliftApi } from "@/services/api";
import type { UserProfile, WeightLog } from "@/types/api";

export function useProfile() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [weights, setWeights] = useState<WeightLog[]>([]);
  const [weightKg, setWeightKg] = useState<number>(74.5);
  const [weightNote, setWeightNote] = useState("");
  const pendingDeltaRef = useRef<{
    prevTdee: number;
    prevCalories: number;
  } | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isLoggingWeight, setIsLoggingWeight] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [targetDelta, setTargetDelta] = useState<{
    prevTdee: number;
    nextTdee: number;
    prevCalories: number;
    nextCalories: number;
  } | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const reload = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setError(null);
      const [profRes, weightRes] = await Promise.all([
        kcalliftApi.profile.get(),
        kcalliftApi.profile.listWeights(),
      ]);
      if (cancelled) return;
      if (profRes.error) {
        setError(profRes.error.message);
      } else if (weightRes.error) {
        setError(weightRes.error.message);
      } else {
        setProfile(profRes.data);
        setWeightKg(profRes.data.current_weight_kg);
        setWeights(weightRes.data);
        if (pendingDeltaRef.current) {
          setTargetDelta({
            prevTdee: pendingDeltaRef.current.prevTdee,
            nextTdee: profRes.data.tdee,
            prevCalories: pendingDeltaRef.current.prevCalories,
            nextCalories: profRes.data.target_calories,
          });
          pendingDeltaRef.current = null;
        }
      }
      setIsLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  const updateField = useCallback(
    <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
      setProfile((prev) => (prev ? { ...prev, [key]: value } : prev));
      setStatusMessage(null);
    },
    [],
  );

  const saveProfile = useCallback(async () => {
    if (!profile) return;
    setError(null);
    setStatusMessage(null);

    const parsed = updateProfileSchema.safeParse({
      display_name: profile.display_name,
      sex: profile.sex,
      age: Number(profile.age),
      height_cm: Number(profile.height_cm),
      current_weight_kg: Number(profile.current_weight_kg),
      activity_level: profile.activity_level,
      goal: profile.goal,
      experience_level: profile.experience_level,
      equipment: profile.equipment,
      workout_days_per_week: Number(profile.workout_days_per_week),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check profile fields.");
      return;
    }

    setIsSavingProfile(true);
    const prevTdee = profile.tdee;
    const prevCalories = profile.target_calories;
    try {
      const res = await kcalliftApi.profile.update(parsed.data);
      if (res.error) {
        setError(res.error.message);
        return;
      }
      setProfile(res.data);
      setTargetDelta({
        prevTdee,
        nextTdee: res.data.tdee,
        prevCalories,
        nextCalories: res.data.target_calories,
      });
      notifyProfileUpdated();
      showToast({
        title: "Profile & targets updated",
        description: `Daily target: ${formatNumber(res.data.target_calories)} kcal (TDEE ${formatNumber(res.data.tdee)} kcal).`,
        tone: "success",
      });
      setStatusMessage("Profile & TDEE targets recalculated and saved.");
    } finally {
      setIsSavingProfile(false);
    }
  }, [profile]);

  const logWeight = useCallback(async () => {
    setError(null);
    setStatusMessage(null);
    const parsed = createWeightLogSchema.safeParse({
      weight_kg: Number(weightKg),
      logged_date: formatIsoDate(),
      note: weightNote,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid weight.");
      return;
    }

    setIsLoggingWeight(true);
    const prevTdee = profile?.tdee ?? null;
    const prevCalories = profile?.target_calories ?? null;
    try {
      const res = await kcalliftApi.profile.logWeight(parsed.data);
      if (res.error) {
        setError(res.error.message);
        return;
      }
      setWeightNote("");
      if (prevTdee !== null && prevCalories !== null) {
        pendingDeltaRef.current = { prevTdee, prevCalories };
      }
      notifyProfileUpdated();
      showToast({
        title: `Logged ${res.data.weight_kg} kg`,
        description: "Body weight history and daily targets recalculated.",
        tone: "success",
      });
      setStatusMessage(
        `Logged ${res.data.weight_kg} kg and recalculated daily TDEE targets.`,
      );
      reload();
    } finally {
      setIsLoggingWeight(false);
    }
  }, [profile?.target_calories, profile?.tdee, reload, weightKg, weightNote]);

  const logout = useCallback(async () => {
    await kcalliftApi.auth.logout();
    router.push("/login");
  }, [router]);

  return {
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
  };
}
