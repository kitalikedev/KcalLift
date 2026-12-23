"use client";

import { Dumbbell, Search } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  SegmentedMeter,
  Select,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  EQUIPMENT_OPTIONS,
  EXPERIENCE_OPTIONS,
  MUSCLE_GROUP_OPTIONS,
} from "@/lib/constants/fitness-options";
import type { ExerciseFilterInput } from "@/lib/validators";
import type { Equipment, Exercise, ExperienceLevel, MuscleGroup } from "@/types/api";

const MUSCLE_FILTERS: ReadonlyArray<{ value: MuscleGroup | "all"; label: string }> = [
  { value: "all", label: "All Muscles" },
  ...MUSCLE_GROUP_OPTIONS,
];

const EQUIPMENT_FILTERS: ReadonlyArray<{ value: Equipment | "all"; label: string }> = [
  { value: "all", label: "All Equipment" },
  ...EQUIPMENT_OPTIONS,
];

const DIFFICULTY_FILTERS: ReadonlyArray<{
  value: ExperienceLevel | "all";
  label: string;
}> = [
  { value: "all", label: "All Levels" },
  ...EXPERIENCE_OPTIONS,
];

const DIFFICULTY_LEVELS: Record<ExperienceLevel, number> = {
  beginner: 2,
  intermediate: 3,
  advanced: 5,
};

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
          <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {MUSCLE_FILTERS.map((opt) => {
              const active = filters.muscle_group === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateFilter("muscle_group", opt.value)}
                  className={cn(
                    "min-h-11 shrink-0 cursor-pointer rounded-full border px-3.5 text-xs font-medium transition-all duration-150",
                    active
                      ? "border-accent bg-accent font-semibold text-accent-fg"
                      : "border-border-subtle bg-bg-elevated text-text-secondary hover:border-border-strong hover:text-text-primary",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Equipment"
            aria-label="Filter by equipment"
            value={filters.equipment}
            onChange={(e) =>
              onUpdateFilter("equipment", e.target.value as Equipment | "all")
            }
          >
            {EQUIPMENT_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <Select
            label="Difficulty"
            aria-label="Filter by difficulty"
            value={filters.difficulty}
            onChange={(e) =>
              onUpdateFilter(
                "difficulty",
                e.target.value as ExperienceLevel | "all",
              )
            }
          >
            {DIFFICULTY_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center justify-between text-xs text-text-muted">
          <div className="flex items-center gap-2">
            <span className="font-mono tabular-nums">
              Showing {exercises.length} exercises
            </span>
            {isRefreshing ? (
              <Badge tone="accent" mono>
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
        <Card
          padded={false}
          className={cn(
            "divide-y divide-border-subtle transition-opacity duration-200",
            isRefreshing ? "opacity-65" : "opacity-100",
          )}
        >
          {exercises.map((ex) => (
            <div key={ex.id} className="space-y-2 p-4 transition-colors duration-150 hover:bg-bg-elevated/45 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-text-primary">
                    {ex.name}
                  </h3>
                  <Badge tone="accent" className="capitalize">
                    {ex.muscle_group}
                  </Badge>
                  <Badge tone="neutral" className="capitalize">
                    {ex.equipment.replace("_", " ")}
                  </Badge>
                </div>
                <SegmentedMeter
                  level={DIFFICULTY_LEVELS[ex.difficulty] ?? 3}
                  label={ex.difficulty}
                  tone="accent"
                />
              </div>
              <p className="font-mono text-xs text-accent-text tabular-nums">
                {ex.default_sets} sets &times; {ex.default_reps} &bull; Rest{" "}
                {ex.rest_sec}s
              </p>
              <p className="text-xs leading-relaxed text-text-secondary">
                {ex.cue}
              </p>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
