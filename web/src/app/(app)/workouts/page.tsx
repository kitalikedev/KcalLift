"use client";

import { ExerciseLibraryTab } from "@/components/features/workouts/ExerciseLibraryTab";
import { RecommendedSplitTab } from "@/components/features/workouts/RecommendedSplitTab";
import { InlineErrorBanner, WorkoutsSkeleton } from "@/components/ui";
import { useWorkouts } from "@/hooks/useWorkouts";
import { cn } from "@/lib/cn";

export default function WorkoutsPage() {
  const {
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
  } = useWorkouts();

  const splitDayCount = recommendation
    ? new Set(recommendation.program.sessions.map((s) => s.day_index)).size
    : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Workouts
          </h1>
          <p className="text-sm text-text-secondary">
            Adaptive training split synced to Dashboard plus dynamic exercise search.
          </p>
        </div>

        {/* Haulix-Style Underline Tabs */}
        <div
          role="tablist"
          aria-label="Workout views"
          className="flex items-center gap-6 border-b border-border-subtle"
        >
          {(
            [
              {
                key: "split",
                label: "My Split",
                count: splitDayCount > 0 ? `${splitDayCount}d` : null,
              },
              {
                key: "library",
                label: "Exercise Library",
                count: String(exercises.length),
              },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "relative -mb-px inline-flex min-h-11 cursor-pointer items-center gap-2 border-b-2 pb-1 text-sm font-semibold transition-colors",
                  selected
                    ? "border-accent text-text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary",
                )}
              >
                <span>{tab.label}</span>
                {tab.count ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                      selected
                        ? "bg-accent/15 text-accent-text"
                        : "bg-bg-elevated text-text-muted",
                    )}
                  >
                    {tab.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {error ? <InlineErrorBanner message={error} onRetry={reload} /> : null}

      {isInitialLoading ? (
        <WorkoutsSkeleton />
      ) : activeTab === "split" && recommendation ? (
        <RecommendedSplitTab
          recommendation={recommendation}
          selectedDay={selectedDay}
          isToggling={isToggling}
          onSelectDay={setSelectedDay}
          onToggleCompletion={toggleCompletion}
        />
      ) : (
        <ExerciseLibraryTab
          exercises={exercises}
          filters={filters}
          hasActiveFilters={hasActiveFilters}
          isRefreshing={isRefreshing}
          onUpdateFilter={updateFilter}
          onClearFilters={clearFilters}
        />
      )}
    </div>
  );
}
