"use client";

import { Dumbbell, Search } from "lucide-react";
import { Badge, Button, Card, EmptyState, Input } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ExerciseFilterInput } from "@/lib/validators";
import type { Equipment, Exercise, ExperienceLevel, MuscleGroup } from "@/types/api";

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

type ExerciseLibraryTabProps = {
  exercises: Exercise[];
  filters: ExerciseFilterInput;
  hasActiveFilters: boolean;
  isRefreshing: boolean;
  onUpdateFilter: <K extends keyof ExerciseFilterInput>(
    key: K,
    value: ExerciseFilterInput[K],
  ) => void;
  onClearFilters: () => void;
};

export function ExerciseLibraryTab({
  exercises,
  filters,
  hasActiveFilters,
  isRefreshing,
  onUpdateFilter,
  onClearFilters,
}: ExerciseLibraryTabProps) {
  return (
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
            onChange={(e) => onUpdateFilter("q", e.target.value)}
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
                onClick={() => onUpdateFilter("muscle_group", opt.value)}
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
                onUpdateFilter("equipment", e.target.value as Equipment | "all")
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
                onUpdateFilter(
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
            <Button variant="ghost" onClick={onClearFilters} className="text-xs">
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
            <Button variant="secondary" onClick={onClearFilters}>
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
  );
}
