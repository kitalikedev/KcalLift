"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Dumbbell, RefreshCw, Search } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  ProgressBar,
  SkeletonCard,
} from "@/components/ui";
import { useWorkouts } from "@/hooks/useWorkouts";
import { cn } from "@/lib/cn";
import type { Equipment, ExperienceLevel, MuscleGroup } from "@/types/api";

const MUSCLE_FILTERS: ReadonlyArray<{ value: MuscleGroup | "all"; label: string }> = [
  { value: "all", label: "All Muscles" },
  { value: "chest", label: "Chest" },
  { value: "back", label: "Back" },
  { value: "legs", label: "Legs" },
  { value: "shoulders", label: "Shoulders" },
  { value: "arms", label: "Arms" },
  { value: "core", label: "Core" },
];

const EQUIPMENT_FILTERS: ReadonlyArray<{ value: Equipment | "all"; label: string }> = [
  { value: "all", label: "All Equipment" },
  { value: "full_gym", label: "Full Gym" },
  { value: "home_dumbbell", label: "Home Dumbbell" },
  { value: "bodyweight", label: "Bodyweight" },
];

const DIFFICULTY_FILTERS: ReadonlyArray<{
  value: ExperienceLevel | "all";
  label: string;
}> = [
  { value: "all", label: "All Levels" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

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

  const [expandedCueId, setExpandedCueId] = useState<string | null>(null);

  const program = recommendation?.program;
  const dayIndexes = program
    ? Array.from(new Set(program.sessions.map((s) => s.day_index))).sort(
        (a, b) => a - b,
      )
    : [];
  const activeDay = dayIndexes.includes(selectedDay)
    ? selectedDay
    : (dayIndexes[0] ?? 1);
  const dayExercises = program
    ? program.sessions
        .filter((s) => s.day_index === activeDay)
        .sort((a, b) => a.sort_order - b.sort_order)
    : [];
  const sessionTitle = dayExercises[0]?.session_title ?? `Day ${activeDay}`;
  const sessionFocus = dayExercises[0]?.session_focus ?? "";
  const isDayCompleted = Boolean(
    recommendation?.completions.some((c) => c.session_day_index === activeDay),
  );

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
      ) : activeTab === "split" && recommendation && program ? (
        <div className="animate-fade-slide-up space-y-5">
          <Card variant="accent" className="space-y-4">
            <CardHeader>
              <div>
                <CardTitle>{program.name}</CardTitle>
                <CardDescription className="mt-1">{program.summary}</CardDescription>
              </div>
              <Badge tone="accent" mono>
                Match {program.match_score}/100
              </Badge>
            </CardHeader>

            <div className="flex flex-wrap gap-2">
              <Badge tone="neutral" className="capitalize">
                {program.goal}
              </Badge>
              <Badge tone="neutral" className="capitalize">
                {program.equipment.replace("_", " ")}
              </Badge>
              <Badge tone="neutral" className="capitalize">
                {program.experience_level}
              </Badge>
            </div>

            <ProgressBar
              value={recommendation.completed_this_week}
              max={recommendation.target_days_per_week}
              tone="success"
              label="Weekly Consistency"
              valueLabel={`${recommendation.completed_this_week} / ${recommendation.target_days_per_week} sessions`}
            />
          </Card>

          {/* Day Selector */}
          <div className="flex flex-wrap gap-2">
            {dayIndexes.map((dayIdx) => {
              const first = program.sessions.find((s) => s.day_index === dayIdx);
              const done = recommendation.completions.some(
                (c) => c.session_day_index === dayIdx,
              );
              const active = dayIdx === activeDay;
              return (
                <button
                  key={dayIdx}
                  type="button"
                  onClick={() => setSelectedDay(dayIdx)}
                  className={cn(
                    "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-xs font-medium transition-colors",
                    active
                      ? "border-accent bg-bg-elevated text-accent"
                      : "border-border-subtle bg-bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary",
                  )}
                >
                  <span>
                    Day {dayIdx}: {first?.session_title ?? `Session ${dayIdx}`}
                  </span>
                  {done ? (
                    <Check
                      className="h-3.5 w-3.5 text-status-success"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Active Session Prescription */}
          <Card className="space-y-4">
            <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-text-primary">
                  Day {activeDay} &mdash; {sessionTitle}
                </h2>
                <p className="text-xs text-text-secondary">{sessionFocus}</p>
              </div>
              <Button
                variant={isDayCompleted ? "secondary" : "primary"}
                isLoading={isToggling}
                onClick={() => void toggleCompletion(program.id, activeDay)}
              >
                {isDayCompleted ? (
                  <>
                    <Check className="h-4 w-4 text-status-success" strokeWidth={2} />
                    Completed (Undo)
                  </>
                ) : (
                  "Mark Session Complete"
                )}
              </Button>
            </div>

            <div className="space-y-3">
              {dayExercises.map((item) => {
                const expanded = expandedCueId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border-subtle bg-bg-elevated p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-text-primary">
                          {item.exercise.name}
                        </h3>
                        <p className="mt-0.5 font-mono text-xs text-accent tabular-nums">
                          {item.sets} sets &times; {item.reps} &bull; Rest{" "}
                          {item.rest_sec}s
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCueId(expanded ? null : item.id)
                        }
                        className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-lg border border-border-subtle bg-bg-surface px-3 text-xs font-medium text-text-secondary hover:text-text-primary"
                      >
                        Technique Cue
                        {expanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    {expanded ? (
                      <p className="animate-fade-slide-up mt-3 border-t border-border-subtle pt-3 text-xs leading-relaxed text-text-secondary">
                        {item.exercise.cue}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      ) : (
        /* Exercise Library Tab with Dynamic Database Filters */
        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-text-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <Input
                aria-label="Search exercises"
                value={filters.q}
                onChange={(e) => updateFilter("q", e.target.value)}
                placeholder="Search exercises (e.g. bench, squat, pulldown)..."
                className="pl-10"
              />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-text-secondary">
                Muscle Group
              </span>
              <div className="flex flex-wrap gap-2">
                {MUSCLE_FILTERS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateFilter("muscle_group", opt.value)}
                    className={cn(
                      "min-h-10 cursor-pointer rounded-lg border px-3 text-xs font-medium transition-colors",
                      filters.muscle_group === opt.value
                        ? "border-accent bg-bg-elevated text-accent"
                        : "border-border-subtle bg-bg-elevated text-text-secondary hover:text-text-primary",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-text-secondary">
                  Equipment
                </span>
                <select
                  aria-label="Filter by equipment"
                  value={filters.equipment}
                  onChange={(e) =>
                    updateFilter(
                      "equipment",
                      e.target.value as Equipment | "all",
                    )
                  }
                  className="min-h-11 w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 text-sm text-text-primary focus:border-accent focus:outline-none"
                >
                  {EQUIPMENT_FILTERS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-text-secondary">
                  Difficulty
                </span>
                <select
                  aria-label="Filter by difficulty"
                  value={filters.difficulty}
                  onChange={(e) =>
                    updateFilter(
                      "difficulty",
                      e.target.value as ExperienceLevel | "all",
                    )
                  }
                  className="min-h-11 w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 text-sm text-text-primary focus:border-accent focus:outline-none"
                >
                  {DIFFICULTY_FILTERS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-text-muted">
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums">
                  Showing {exercises.length} exercises
                </span>
                {isRefreshing ? (
                  <Badge tone="neutral" mono>
                    Updating...
                  </Badge>
                ) : null}
              </div>
              {hasActiveFilters ? (
                <Button variant="ghost" onClick={clearFilters} className="text-xs">
                  Clear Filters
                </Button>
              ) : null}
            </div>
          </Card>

          {exercises.length === 0 ? (
            <EmptyState
              icon={Dumbbell}
              title="No exercises match the selected filters"
              description="Reset your muscle group, equipment, or difficulty filters to browse the full exercise library."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear Filters
                </Button>
              }
            />
          ) : (
            <div
              className={`space-y-3 transition-opacity duration-200 ${
                isRefreshing ? "opacity-65" : "opacity-100"
              }`}
            >
              {exercises.map((ex) => (
                <Card key={ex.id} className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-text-primary">
                      {ex.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="accent" className="capitalize">
                        {ex.muscle_group}
                      </Badge>
                      <Badge tone="neutral" className="capitalize">
                        {ex.equipment.replace("_", " ")}
                      </Badge>
                      <Badge tone="neutral" className="capitalize">
                        {ex.difficulty}
                      </Badge>
                    </div>
                  </div>
                  <p className="font-mono text-xs text-text-secondary tabular-nums">
                    {ex.default_sets} sets &times; {ex.default_reps} &bull; Rest{" "}
                    {ex.rest_sec}s
                  </p>
                  <p className="text-xs leading-relaxed text-text-muted">{ex.cue}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
