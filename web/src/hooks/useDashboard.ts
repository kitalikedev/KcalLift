"use client";

import { useCallback, useState } from "react";
import { useAsyncResource, useFilterState } from "@/hooks/useAsyncResource";
import { showToast } from "@/hooks/useToast";
import { formatIsoDate, getOffsetIsoDate } from "@/lib/date";
import { kcalliftApi } from "@/services/api";
import type {
  DashboardSummary,
  FoodReference,
  MealLog,
  MealType,
} from "@/types/api";

export type CalorieRangeFilter = "all" | "under_400" | "400_800" | "over_800";
export type DateScopeFilter = "selected_day" | "all_dates";

export type DashboardFilters = {
  q: string;
  meal_type: MealType | "all";
  calorieRange: CalorieRangeFilter;
  dateScope: DateScopeFilter;
};

const DEFAULT_FILTERS: DashboardFilters = {
  q: "",
  meal_type: "all",
  calorieRange: "all",
  dateScope: "selected_day",
};

function rangeBounds(range: CalorieRangeFilter): {
  min_cal?: number;
  max_cal?: number;
} {
  switch (range) {
    case "under_400":
      return { max_cal: 399 };
    case "400_800":
      return { min_cal: 400, max_cal: 800 };
    case "over_800":
      return { min_cal: 801 };
    default:
      return {};
  }
}

export function useDashboard() {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const { filters, updateFilter, clearFilters } =
    useFilterState<DashboardFilters>(DEFAULT_FILTERS);
  const [isMutating, setIsMutating] = useState(false);

  const {
    data,
    isInitialLoading,
    isRefreshing,
    error,
    setError,
    reload,
  } = useAsyncResource<{ summary: DashboardSummary | null; meals: MealLog[] }>(
    async () => {
      const resolvedDate = selectedDate ?? formatIsoDate();
      const bounds = rangeBounds(filters.calorieRange);
      const [sumRes, mealsRes] = await Promise.all([
        kcalliftApi.dashboard.getSummary(resolvedDate),
        kcalliftApi.meals.list({
          q: filters.q,
          meal_type: filters.meal_type,
          ...bounds,
          from: filters.dateScope === "selected_day" ? resolvedDate : undefined,
          to: filters.dateScope === "selected_day" ? resolvedDate : undefined,
        }),
      ]);
      if (sumRes.error) return { error: sumRes.error.message };
      if (mealsRes.error) return { error: mealsRes.error.message };
      return { data: { summary: sumRes.data, meals: mealsRes.data } };
    },
    { summary: null, meals: [] },
    [selectedDate, filters],
  );

  const shiftDate = useCallback((days: number) => {
    setSelectedDate((current) => {
      const today = formatIsoDate();
      const next = getOffsetIsoDate(days, new Date(`${current ?? today}T00:00:00`));
      return next === today ? null : next;
    });
  }, []);

  const goToToday = useCallback(() => {
    setSelectedDate(null);
  }, []);

  const quickAddFood = useCallback(
    async (food: FoodReference) => {
      setIsMutating(true);
      try {
        const res = await kcalliftApi.meals.create({
          logged_date: selectedDate ?? formatIsoDate(),
          meal_type: "snack",
          title: food.name,
          source: "manual",
          raw_note: `Quick added from Closed-Loop Sync (${food.serving_unit})`,
          image_url: null,
          ai_confidence: "high",
          portion_multiplier: 1,
          items: [
            {
              food_ref_id: food.id,
              name: food.name,
              portion_text: food.serving_unit,
              calories: food.calories_per_serving,
              protein_g: food.protein_g,
              carbs_g: food.carbs_g,
              fat_g: food.fat_g,
              sort_order: 0,
            },
          ],
        });
        if (res.error) {
          setError(res.error.message);
          return;
        }
        showToast({
          title: `Added ${food.name}`,
          description: `+${food.calories_per_serving} kcal • +${food.protein_g}g protein synced to ${selectedDate ?? "today"}.`,
          tone: "success",
        });
        reload();
      } finally {
        setIsMutating(false);
      }
    },
    [reload, selectedDate, setError],
  );

  const updateMealTitleOrPortion = useCallback(
    async (id: string, title: string, portionMultiplier: number) => {
      setIsMutating(true);
      try {
        const target = data.meals.find((m) => m.id === id);
        if (!target) return;
        const res = await kcalliftApi.meals.updateTitleOrPortion(
          target,
          title,
          portionMultiplier,
        );
        if (res.error) {
          setError(res.error.message);
          return;
        }
        showToast({
          title: "Meal updated",
          description: `${title} (${portionMultiplier.toFixed(2)}x) saved.`,
          tone: "success",
        });
        reload();
      } finally {
        setIsMutating(false);
      }
    },
    [data.meals, reload, setError],
  );

  const deleteMeal = useCallback(
    async (id: string) => {
      setIsMutating(true);
      try {
        const res = await kcalliftApi.meals.remove(id);
        if (res.error) {
          setError(res.error.message);
          return;
        }
        showToast({
          title: "Meal removed",
          description: "Daily calories and macro ring updated.",
          tone: "info",
        });
        reload();
      } finally {
        setIsMutating(false);
      }
    },
    [reload, setError],
  );

  const hasActiveFilters =
    filters.q.trim() !== "" ||
    filters.meal_type !== "all" ||
    filters.calorieRange !== "all" ||
    filters.dateScope !== "selected_day";

  return {
    selectedDate: selectedDate ?? "Today",
    isToday: selectedDate === null,
    filters,
    hasActiveFilters,
    summary: data.summary,
    meals: data.meals,
    isInitialLoading,
    isRefreshing,
    isMutating,
    error,
    reload,
    shiftDate,
    goToToday,
    updateFilter,
    clearFilters,
    quickAddFood,
    updateMealTitleOrPortion,
    deleteMeal,
  };
}
