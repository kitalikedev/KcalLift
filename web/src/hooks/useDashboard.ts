"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { showToast } from "@/hooks/useToast";
import { kcalliftApi } from "@/services/api";
import { formatIsoDate, getOffsetIsoDate } from "@/services/mock/seed";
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
  const [todayIso, setTodayIso] = useState<string>("");
  const [filters, setFilters] = useState<DashboardFilters>(DEFAULT_FILTERS);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const hasLoadedRef = useRef(false);

  const reload = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const currentToday = formatIsoDate();
      const resolvedDate = selectedDate ?? currentToday;
      if (hasLoadedRef.current) {
        setIsRefreshing(true);
      } else {
        setIsInitialLoading(true);
      }
      setError(null);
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

      if (cancelled) return;
      if (!todayIso) {
        setTodayIso(currentToday);
      }
      if (selectedDate === null) {
        setSelectedDate(resolvedDate);
      }
      if (sumRes.error) {
        setError(sumRes.error.message);
      } else if (mealsRes.error) {
        setError(mealsRes.error.message);
      } else {
        hasLoadedRef.current = true;
        setSummary(sumRes.data);
        setMeals(mealsRes.data);
      }
      setIsInitialLoading(false);
      setIsRefreshing(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [selectedDate, todayIso, filters, refreshTick]);

  const shiftDate = useCallback(
    (days: number) => {
      setSelectedDate((current) =>
        getOffsetIsoDate(days, new Date(`${current ?? formatIsoDate()}T00:00:00`)),
      );
    },
    [],
  );

  const goToToday = useCallback(() => {
    setSelectedDate(formatIsoDate());
  }, []);

  const updateFilter = useCallback(
    <K extends keyof DashboardFilters>(key: K, value: DashboardFilters[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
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
          description: `+${food.calories_per_serving} kcal • +${food.protein_g}g protein synced to today.`,
          tone: "success",
        });
        reload();
      } finally {
        setIsMutating(false);
      }
    },
    [reload, selectedDate],
  );

  const updateMealTitleOrPortion = useCallback(
    async (id: string, title: string, portionMultiplier: number) => {
      setIsMutating(true);
      try {
        const target = meals.find((m) => m.id === id);
        if (!target) return;
        const baseScale = target.portion_multiplier > 0 ? target.portion_multiplier : 1;
        const normalizedItems = target.items.map((item, idx) => ({
          food_ref_id: item.food_ref_id,
          name: item.name,
          portion_text: item.portion_text,
          calories: Math.round(item.calories / baseScale),
          protein_g: Math.round((item.protein_g / baseScale) * 10) / 10,
          carbs_g: Math.round((item.carbs_g / baseScale) * 10) / 10,
          fat_g: Math.round((item.fat_g / baseScale) * 10) / 10,
          sort_order: idx,
        }));
        const res = await kcalliftApi.meals.update(id, {
          title,
          portion_multiplier: portionMultiplier,
          items: normalizedItems,
        });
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
    [meals, reload],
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
    [reload],
  );

  const hasActiveFilters =
    filters.q.trim() !== "" ||
    filters.meal_type !== "all" ||
    filters.calorieRange !== "all" ||
    filters.dateScope !== "selected_day";

  return {
    selectedDate: selectedDate ?? "Today",
    isToday: selectedDate === null || (todayIso !== "" && selectedDate === todayIso),
    filters,
    hasActiveFilters,
    summary,
    meals,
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
