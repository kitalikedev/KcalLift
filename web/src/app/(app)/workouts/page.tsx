"use client";

import { RefreshCw } from "lucide-react";
import { ExerciseLibraryTab } from "@/components/features/workouts/ExerciseLibraryTab";
import { RecommendedSplitTab } from "@/components/features/workouts/RecommendedSplitTab";
import { Button, Card, SkeletonCard } from "@/components/ui";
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Workouts
          </h1>
          <p className="text-sm text-text-secondary">
            Adaptive training split synced to Dashboard plus dynamic exercise search.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-border-subtle bg-bg-surface p-1">
          {(
            [
              { key: "split", label: "My Split" },
              { key: "library", label: "Exercise Library" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "min-h-10 cursor-pointer rounded-lg px-4 text-xs font-semibold transition-colors",
                activeTab === tab.key
                  ? "bg-accent text-accent-fg"
                  : "text-text-secondary hover:text-text-primary",
              )}
            >
              {tab.label}
            </button>
          ))}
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

      {isInitialLoading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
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
