"use client";

import dynamic from "next/dynamic";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { ClosedLoopSyncCard } from "@/components/features/dashboard/ClosedLoopSyncCard";
import { MacroRing } from "@/components/features/dashboard/MacroRing";
import { MealHistorySection } from "@/components/features/dashboard/MealHistorySection";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ProgressBar,
  SkeletonCard,
} from "@/components/ui";
import { useDashboard } from "@/hooks/useDashboard";
import { formatNumber } from "@/lib/format";

const SevenDayTrendChart = dynamic(
  () =>
    import("@/components/features/dashboard/SevenDayTrendChart").then(
      (mod) => mod.SevenDayTrendChart,
    ),
  {
    ssr: false,
    loading: () => <SkeletonCard />,
  },
);

export default function DashboardPage() {
  const {
    selectedDate,
    isToday,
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
  } = useDashboard();

  return (
    <div className="space-y-6">
      {/* Header & Date Navigator */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            {isToday ? "Today" : selectedDate}
          </h1>
          <p className="text-sm text-text-secondary">
            Daily calories, macro targets, and closed-loop training sync.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous day"
            onClick={() => shiftDate(-1)}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <Button
            variant={isToday ? "primary" : "secondary"}
            onClick={goToToday}
            className="font-mono text-xs"
          >
            Today
          </Button>
          <button
            type="button"
            aria-label="Next day"
            onClick={() => shiftDate(1)}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {error ? (
        <Card variant="warning" className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-status-danger">{error}</p>
          <Button variant="secondary" onClick={reload}>
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
            Retry
          </Button>
        </Card>
      ) : null}

      {isInitialLoading || !summary ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="animate-fade-slide-up space-y-6">
          {/* Hero Calorie Progress + SVG Macro Ring */}
          <Card className="space-y-5">
            <CardHeader className="flex-col sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="font-mono text-xs uppercase tracking-wider text-text-muted">
                  Remaining Today
                </p>
                <p className="font-mono text-3xl font-bold text-text-primary tabular-nums">
                  {formatNumber(summary.remaining_calories)}{" "}
                  <span className="text-sm font-normal text-text-muted">kcal</span>
                </p>
                <p className="font-mono text-xs text-text-secondary tabular-nums">
                  {formatNumber(summary.consumed_calories)} /{" "}
                  {formatNumber(summary.target_calories)} eaten
                </p>
              </div>

              <MacroRing
                proteinG={summary.consumed_protein_g}
                proteinTargetG={summary.target_protein_g}
                carbsG={summary.consumed_carbs_g}
                carbsTargetG={summary.target_carbs_g}
                fatG={summary.consumed_fat_g}
                fatTargetG={summary.target_fat_g}
              />
            </CardHeader>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-text-secondary">Daily Calorie Budget</span>
                <Badge
                  tone={summary.remaining_calories >= 0 ? "success" : "warning"}
                  mono
                >
                  {Math.round(
                    (summary.consumed_calories / Math.max(1, summary.target_calories)) *
                      100,
                  )}
                  %
                </Badge>
              </div>
              <ProgressBar
                value={summary.consumed_calories}
                max={summary.target_calories}
                tone={summary.remaining_calories >= 0 ? "accent" : "warning"}
              />
            </div>
          </Card>

          {/* Closed-Loop Nutrition <-> Training Sync */}
          <ClosedLoopSyncCard
            summary={summary}
            isMutating={isMutating}
            onQuickAdd={quickAddFood}
          />

          {/* Lazy-Loaded 7-Day Trend Chart */}
          <SevenDayTrendChart
            points={summary.seven_day_trend}
            targetCalories={summary.target_calories}
          />

          {/* Dynamic Meal History & Filters */}
          <MealHistorySection
            meals={meals}
            filters={filters}
            hasActiveFilters={hasActiveFilters}
            isRefreshing={isRefreshing}
            isMutating={isMutating}
            onUpdateFilter={updateFilter}
            onClearFilters={clearFilters}
            onEditMeal={updateMealTitleOrPortion}
            onDeleteMeal={deleteMeal}
          />
        </div>
      )}
    </div>
  );
}
