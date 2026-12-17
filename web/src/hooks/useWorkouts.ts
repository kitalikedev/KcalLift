"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { showToast } from "@/hooks/useToast";
import type { ExerciseFilterInput } from "@/lib/validators";
import { kcalliftApi } from "@/services/api";
import type { Exercise, WorkoutRecommendation } from "@/types/api";

const DEFAULT_EXERCISE_FILTERS: ExerciseFilterInput = {
  q: "",
  muscle_group: "all",
  equipment: "all",
  difficulty: "all",
};

export function useWorkouts() {
  const [activeTab, setActiveTab] = useState<"split" | "library">("split");
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [recommendation, setRecommendation] =
    useState<WorkoutRecommendation | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [filters, setFilters] = useState<ExerciseFilterInput>(
    DEFAULT_EXERCISE_FILTERS,
  );
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const hasLoadedRef = useRef(false);

  const reload = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (hasLoadedRef.current) {
        setIsRefreshing(true);
      } else {
        setIsInitialLoading(true);
      }
      setError(null);
      const [recRes, exRes] = await Promise.all([
        kcalliftApi.workouts.getRecommendation(),
        kcalliftApi.workouts.listExercises(filters),
      ]);
      if (cancelled) return;
      if (recRes.error) {
        setError(recRes.error.message);
      } else if (exRes.error) {
        setError(exRes.error.message);
      } else {
        hasLoadedRef.current = true;
        setRecommendation(recRes.data);
        setExercises(exRes.data);
      }
      setIsInitialLoading(false);
      setIsRefreshing(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [filters, refreshTick]);

  const updateFilter = useCallback(
    <K extends keyof ExerciseFilterInput>(
      key: K,
      value: ExerciseFilterInput[K],
    ) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_EXERCISE_FILTERS);
  }, []);

  const toggleCompletion = useCallback(
    async (programId: string, dayIndex: number) => {
      setIsToggling(true);
      try {
        const res = await kcalliftApi.workouts.toggleCompletion(
          programId,
          dayIndex,
        );
        if (res.error) {
          setError(res.error.message);
          return;
        }
        const completed = !("removed" in res.data);
        showToast({
          title: completed ? "Session marked complete" : "Session completion undone",
          description: "Closed-Loop Training Day sync updated on Dashboard.",
          tone: completed ? "success" : "info",
        });
        reload();
      } finally {
        setIsToggling(false);
      }
    },
    [reload],
  );

  const hasActiveFilters =
    filters.q.trim() !== "" ||
    filters.muscle_group !== "all" ||
    filters.equipment !== "all" ||
    filters.difficulty !== "all";

  return {
    activeTab,
    setActiveTab,
    selectedDay,
    setSelectedDay,
    recommendation,
    exercises,
    filters,
    hasActiveFilters,
    isInitialLoading,
    isRefreshing,
    isToggling,
    error,
    reload,
    updateFilter,
    clearFilters,
    toggleCompletion,
  };
}
