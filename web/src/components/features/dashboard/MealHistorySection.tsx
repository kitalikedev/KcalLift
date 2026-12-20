"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Search, Trash2, Utensils, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Slider,
  getButtonClassName,
} from "@/components/ui";
import type {
  CalorieRangeFilter,
  DashboardFilters,
  DateScopeFilter,
} from "@/hooks/useDashboard";
import type { MealLog, MealType } from "@/types/api";
import { formatNumber } from "@/lib/format";

type MealHistorySectionProps = {
  meals: MealLog[];
  filters: DashboardFilters;
  hasActiveFilters: boolean;
  isRefreshing: boolean;
  isMutating: boolean;
  onUpdateFilter: <K extends keyof DashboardFilters>(
    key: K,
    value: DashboardFilters[K],
  ) => void;
  onClearFilters: () => void;
  onEditMeal: (id: string, title: string, multiplier: number) => Promise<void>;
  onDeleteMeal: (id: string) => Promise<void>;
};

const MEAL_TYPE_OPTIONS: ReadonlyArray<{ value: MealType | "all"; label: string }> = [
  { value: "all", label: "All Meals" },
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snack", label: "Snack" },
];

const CALORIE_RANGE_OPTIONS: ReadonlyArray<{
  value: CalorieRangeFilter;
  label: string;
}> = [
  { value: "all", label: "Any Calories" },
  { value: "under_400", label: "< 400 kcal" },
  { value: "400_800", label: "400–800 kcal" },
  { value: "over_800", label: "> 800 kcal" },
];

export function MealHistorySection({
  meals,
  filters,
  hasActiveFilters,
  isRefreshing,
  isMutating,
  onUpdateFilter,
  onClearFilters,
  onEditMeal,
  onDeleteMeal,
}: MealHistorySectionProps) {
  const [editingMeal, setEditingMeal] = useState<MealLog | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editMultiplier, setEditMultiplier] = useState(1);

  const openEdit = (meal: MealLog) => {
    setEditingMeal(meal);
    setEditTitle(meal.title);
    setEditMultiplier(meal.portion_multiplier);
  };

  const handleSaveEdit = async () => {
    if (!editingMeal || !editTitle.trim()) return;
    await onEditMeal(editingMeal.id, editTitle.trim(), editMultiplier);
    setEditingMeal(null);
  };

  return (
    <section aria-label="Meal history" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-semibold tracking-tight text-text-primary">
            Meal History
          </h2>
          {isRefreshing ? (
            <Badge tone="neutral" mono>
              Updating...
            </Badge>
          ) : null}
        </div>
        <Link
          href="/log"
          prefetch
          className={getButtonClassName({ variant: "primary" })}
        >
          Log Meal
        </Link>
      </div>

      {/* Dynamic Filter Bar */}
      <Card className="space-y-3" padded>
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Search
              className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-text-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <Input
              aria-label="Search meal history"
              value={filters.q}
              onChange={(e) => onUpdateFilter("q", e.target.value)}
              placeholder="Search chicken, pho, yogurt..."
              className="pl-10"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Filter by meal type"
              value={filters.meal_type}
              onChange={(e) =>
                onUpdateFilter("meal_type", e.target.value as MealType | "all")
              }
              className="min-h-11 w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 text-sm text-text-primary focus:border-accent focus:outline-none"
            >
              {MEAL_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <select
              aria-label="Filter by calorie range"
              value={filters.calorieRange}
              onChange={(e) =>
                onUpdateFilter(
                  "calorieRange",
                  e.target.value as CalorieRangeFilter,
                )
              }
              className="min-h-11 w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 text-sm text-text-primary focus:border-accent focus:outline-none"
            >
              {CALORIE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {(["selected_day", "all_dates"] as const satisfies readonly DateScopeFilter[]).map(
              (scope) => (
                <button
                  key={scope}
                  type="button"
                  onClick={() => onUpdateFilter("dateScope", scope)}
                  className={`min-h-9 cursor-pointer rounded-lg border px-3 text-xs font-medium transition-colors ${
                    filters.dateScope === scope
                      ? "border-accent bg-bg-elevated text-accent"
                      : "border-border-subtle bg-bg-elevated text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {scope === "selected_day" ? "Selected Date" : "All Logged Dates"}
                </button>
              ),
            )}
          </div>

          {hasActiveFilters ? (
            <Button variant="ghost" onClick={onClearFilters} className="text-xs">
              Clear Filters
            </Button>
          ) : null}
        </div>
      </Card>

      {/* Inline Liquid Glass Edit Sheet */}
      {editingMeal ? (
        <Card variant="glass" className="animate-sheet-enter space-y-4 border-accent/45">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-text-primary">
              Edit Meal Entry
            </h3>
            <button
              type="button"
              aria-label="Close editor"
              onClick={() => setEditingMeal(null)}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-text-secondary hover:bg-bg-elevated"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
          <Input
            label="Meal Title"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />
          <Slider
            label="Portion Multiplier"
            value={editMultiplier}
            onChange={setEditMultiplier}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditingMeal(null)}>
              Cancel
            </Button>
            <Button isLoading={isMutating} onClick={() => void handleSaveEdit()}>
              Save Changes
            </Button>
          </div>
        </Card>
      ) : null}

      {/* Meal Rows or Empty State */}
      {meals.length === 0 ? (
        <EmptyState
          icon={Utensils}
          title={
            hasActiveFilters
              ? "No meals match the selected filters"
              : "No meals logged for this day"
          }
          description={
            hasActiveFilters
              ? "Try switching to All Logged Dates or clearing your search and calorie filters."
              : "Snap a meal photo or type a quick note to start tracking your macros."
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={onClearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Link
                href="/log"
                prefetch
                className={getButtonClassName({ variant: "primary" })}
              >
                Log First Meal
              </Link>
            )
          }
        />
      ) : (
        <div
          className={`space-y-3 transition-opacity duration-200 ${
            isRefreshing ? "opacity-65" : "opacity-100"
          }`}
        >
          {meals.map((meal) => (
            <Card key={meal.id} padded={false} className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3.5">
                  {meal.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={meal.image_url}
                      alt={meal.title}
                      loading="lazy"
                      className="h-14 w-14 shrink-0 rounded-lg border border-border-subtle object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-muted">
                      <Utensils className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-text-primary">
                        {meal.title}
                      </h3>
                      <Badge tone="neutral" className="capitalize">
                        {meal.meal_type}
                      </Badge>
                      {meal.portion_multiplier !== 1 ? (
                        <Badge tone="accent" mono>
                          {meal.portion_multiplier.toFixed(2)}x
                        </Badge>
                      ) : null}
                    </div>
                    <p className="font-mono text-xs text-text-secondary tabular-nums">
                      P {meal.total_protein_g}g &bull; C {meal.total_carbs_g}g &bull; F{" "}
                      {meal.total_fat_g}g &bull; {meal.logged_date}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <span className="font-mono text-base font-bold text-accent tabular-nums">
                    {formatNumber(meal.total_calories)} kcal
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${meal.title}`}
                      onClick={() => openEdit(meal)}
                      disabled={isMutating}
                      className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
                    >
                      <Pencil className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${meal.title}`}
                      onClick={() => void onDeleteMeal(meal.id)}
                      disabled={isMutating}
                      className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-secondary transition-colors hover:border-status-danger hover:text-status-danger"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
