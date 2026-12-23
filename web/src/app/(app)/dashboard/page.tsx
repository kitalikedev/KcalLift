"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Flame, Plus } from "lucide-react";
import { ClosedLoopSyncCard } from "@/components/features/dashboard/ClosedLoopSyncCard";
import { MacroRing } from "@/components/features/dashboard/MacroRing";
import { MealHistorySection } from "@/components/features/dashboard/MealHistorySection";
import {
  Button,
  Card,
  DashboardSkeleton,
  InlineErrorBanner,
  SegmentedArcGauge,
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

  const isOverBudget = summary ? summary.remaining_calories < 0 : false;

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
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-bg-surface text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <Button
            variant={isToday ? "primary" : "secondary"}
            onClick={goToToday}
            className="text-xs"
          >
            Today
          </Button>
          <button
            type="button"
            aria-label="Next day"
            onClick={() => shiftDate(1)}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-bg-surface text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {error ? <InlineErrorBanner message={error} onRetry={reload} /> : null}

      {isInitialLoading || !summary ? (
        <DashboardSkeleton />
      ) : (
        <div className="animate-fade-slide-up grid items-start gap-6 lg:grid-cols-12">
          {/* Left Primary Telemetry Column (7/12) */}
          <div className="space-y-6 lg:col-span-7">
            {/* Hero Frosted Liquid Glass Calorie Arc Card */}
            <Card variant="accent" className="space-y-6 rounded-[24px]">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full border border-border-strong bg-bg-elevated/60 px-3 py-1 text-xs font-medium text-text-primary backdrop-blur-md">
                  Remaining Today
                </span>
                <span className="text-xs font-medium text-text-secondary tabular-nums">
                  {Math.round(
                    (summary.consumed_calories / Math.max(1, summary.target_calories)) *
                      100,
                  )}
                  % of daily budget
                </span>
              </div>

              <SegmentedArcGauge
                value={summary.consumed_calories}
                max={summary.target_calories}
                segments={10}
                tone={isOverBudget ? "warning" : "accent"}
                ariaLabel={`Consumed ${summary.consumed_calories} of ${summary.target_calories} kcal`}
                centerTop={
                  <div className="flex flex-col items-center gap-1">
                    <Flame
                      className={
                        isOverBudget
                          ? "h-4 w-4 text-status-warning"
                          : "h-4 w-4 text-accent-text"
                      }
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span className="text-xs text-text-muted">
                      {isToday ? "Consumed Today" : selectedDate}
                    </span>
                  </div>
                }
                centerValue={
                  <>
                    {formatNumber(summary.consumed_calories)}{" "}
                    <span className="text-sm font-normal text-text-muted">kcal</span>
                  </>
                }
                centerSubtitle={
                  isOverBudget ? (
                    <span className="font-semibold text-status-warning">
                      {formatNumber(Math.abs(summary.remaining_calories))} kcal over goal
                    </span>
                  ) : (
                    <span className="text-accent-text">
                      Goal {formatNumber(summary.target_calories)} kcal &bull;{" "}
                      {formatNumber(summary.remaining_calories)} left
                    </span>
                  )
                }
              />

              {/* Full-Width '+' Quick-Log Action Bar */}
              <Link
                href="/log"
                prefetch
                aria-label="Quick log a meal"
                className="glass-pill flex min-h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-text-primary transition-all duration-150 hover:border-accent/60 hover:text-accent-text active:scale-[0.99]"
              >
                <Plus className="h-4 w-4 text-accent-text" strokeWidth={2.25} aria-hidden="true" />
                <span>Quick Log Meal</span>
              </Link>

              <div className="border-t border-border-subtle pt-5">
                <MacroRing
                  proteinG={summary.consumed_protein_g}
                  proteinTargetG={summary.target_protein_g}
                  carbsG={summary.consumed_carbs_g}
                  carbsTargetG={summary.target_carbs_g}
                  fatG={summary.consumed_fat_g}
                  fatTargetG={summary.target_fat_g}
                />
              </div>
            </Card>

            {/* Closed-Loop Nutrition <-> Training Sync */}
            <ClosedLoopSyncCard
              summary={summary}
              isMutating={isMutating}
              onQuickAdd={quickAddFood}
            />

            {/* Lazy-Loaded Weekly Capsule Bar Chart */}
            <SevenDayTrendChart
              points={summary.seven_day_trend}
              targetCalories={summary.target_calories}
            />
          </div>

          {/* Right Companion Column: Dynamic Meal Feed (5/12) */}
          <div className="lg:col-span-5">
            <MealHistorySection
              meals={meals}
              targetCalories={summary.target_calories}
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
        </div>
      )}
    </div>
  );
}
