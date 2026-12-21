"use client";

import { useCallback, useState } from "react";
import { useAsyncResource, useFilterState } from "@/hooks/useAsyncResource";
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
  const { filters, updateFilter, clearFilters } =
    useFilterState<ExerciseFilterInput>(DEFAULT_EXERCISE_FILTERS);
  const [isToggling, setIsToggling] = useState(false);

  const {
    data,
    isInitialLoading,
    isRefreshing,
    error,
    setError,
    reload,
  } = useAsyncResource<{
    recommendation: WorkoutRecommendation | null;
    exercises: Exercise[];
  }>(
    async () => {
      const [recRes, exRes] = await Promise.all([
        kcalliftApi.workouts.getRecommendation(),
        kcalliftApi.workouts.listExercises(filters),
      ]);
      if (recRes.error) return { error: recRes.error.message };
      if (exRes.error) return { error: exRes.error.message };
      return { data: { recommendation: recRes.data, exercises: exRes.data } };
    },
    { recommendation: null, exercises: [] },
    [filters],
  );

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
    [reload, setError],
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
    recommendation: data.recommendation,
    exercises: data.exercises,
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
