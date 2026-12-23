"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Pencil, Search, Trash2, Utensils, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Slider,
  getButtonClassName,
} from "@/components/ui";
import type {
  CalorieRangeFilter,
  DashboardFilters,
  DateScopeFilter,
} from "@/hooks/useDashboard";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import type { MealLog, MealType } from "@/types/api";

type MealHistorySectionProps = {
  meals: MealLog[];
  targetCalories?: number;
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
  { value: "all", label: "All" },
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

const MEAL_RIM_CLASSES: Record<MealType, string> = {
  breakfast: "rim-amber",
  lunch: "rim-violet",
  dinner: "rim-mint",
  snack: "rim-amber",
};

const PORTION_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

export function MealHistorySection({
  meals,
  targetCalories = 2250,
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
  const [expandedMealId, setExpandedMealId] = useState<string | null>(null);

  useEffect(() => {
    if (!editingMeal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setEditingMeal(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingMeal]);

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
          <Badge tone="neutral" mono>
            {meals.length}
          </Badge>
          {isRefreshing ? (
            <Badge tone="accent" mono>
              Updating...
            </Badge>
          ) : null}
        </div>
        <Link
          href="/log"
          prefetch
          className={getButtonClassName({
            variant: "primary",
            className: "md:hidden",
          })}
        >
          Log Meal
        </Link>
      </div>

      {/* Dynamic Filter Card */}
      <Card className="space-y-3" padded>
        <div className="grid gap-2.5 sm:grid-cols-12">
          <div className="relative sm:col-span-7">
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

          <div className="sm:col-span-5">
            <Select
              aria-label="Filter by calorie range"
              value={filters.calorieRange}
              onChange={(e) =>
                onUpdateFilter(
                  "calorieRange",
                  e.target.value as CalorieRangeFilter,
                )
              }
            >
              {CALORIE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Meal Type Pill Bar */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter by meal type"
        >
          {MEAL_TYPE_OPTIONS.map((opt) => {
            const active = filters.meal_type === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdateFilter("meal_type", opt.value)}
                className={cn(
                  "min-h-11 cursor-pointer rounded-full border px-3.5 text-xs font-medium transition-all duration-150",
                  active
                    ? "border-accent bg-accent text-accent-fg font-semibold"
                    : "border-border-subtle bg-bg-elevated text-text-secondary hover:border-border-strong hover:text-text-primary",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
          <div className="flex items-center gap-1.5">
            {(["selected_day", "all_dates"] as const satisfies readonly DateScopeFilter[]).map(
              (scope) => (
                <button
                  key={scope}
                  type="button"
                  aria-pressed={filters.dateScope === scope}
                  onClick={() => onUpdateFilter("dateScope", scope)}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-medium transition-colors",
                    filters.dateScope === scope
                      ? "border-accent/50 bg-accent/12 text-accent-text font-semibold"
                      : "border-border-subtle bg-bg-elevated text-text-secondary hover:text-text-primary",
                  )}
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

      {/* Inline Liquid Glass Edit Sheet (Escape to close) */}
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
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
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
            presets={PORTION_PRESETS}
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
          className={cn(
            "space-y-3 transition-opacity duration-200",
            isRefreshing ? "opacity-65" : "opacity-100",
          )}
        >
          {meals.map((meal) => {
            const pctOfGoal = Math.round(
              (meal.total_calories / Math.max(1, targetCalories)) * 100,
            );
            const isExpanded = expandedMealId === meal.id;

            return (
              <Card
                key={meal.id}
                padded={false}
                className={cn(
                  "card-hover overflow-hidden rounded-[20px] p-4",
                  MEAL_RIM_CLASSES[meal.meal_type],
                )}
              >
                {/* Top Row: Circular Thumb + Title/Type + Right kcal & % of goal */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {meal.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={meal.image_url}
                        alt={meal.title}
                        loading="lazy"
                        className="h-12 w-12 shrink-0 rounded-full border border-border-subtle object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-bg-elevated text-accent-text">
                        <Utensils className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="truncate text-sm font-semibold text-text-primary">
                          {meal.title}
                        </h3>
                        {meal.portion_multiplier !== 1 ? (
                          <Badge tone="accent" mono>
                            {meal.portion_multiplier.toFixed(2)}x
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] capitalize text-text-muted tabular-nums">
                        {meal.meal_type} &bull; {meal.logged_date}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <p className="text-base font-bold text-text-primary">
                      {formatNumber(meal.total_calories)}{" "}
                      <span className="text-xs font-normal text-text-muted">kcal</span>
                    </p>
                    <p className="text-[11px] font-medium text-accent-text">
                      {pctOfGoal}% of goal
                    </p>
                  </div>
                </div>

                {/* 3-Column Macro Footer + Inline Actions */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
                  <div className="grid grid-cols-3 gap-4 font-mono text-xs tabular-nums">
                    <div>
                      <span className="block text-[10px] text-text-muted">Protein</span>
                      <span className="font-semibold text-macro-protein">
                        {meal.total_protein_g}g
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-text-muted">Carbs</span>
                      <span className="font-semibold text-macro-carbs">
                        {meal.total_carbs_g}g
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-text-muted">Fat</span>
                      <span className="font-semibold text-macro-fat">
                        {meal.total_fat_g}g
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {meal.items.length > 0 ? (
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-label={`${isExpanded ? "Hide" : "Show"} items for ${meal.title}`}
                        onClick={() => setExpandedMealId(isExpanded ? null : meal.id)}
                        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
                        ) : (
                          <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
                        )}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      aria-label={`Edit ${meal.title}`}
                      onClick={() => openEdit(meal)}
                      disabled={isMutating}
                      className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary disabled:opacity-50"
                    >
                      <Pencil className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${meal.title}`}
                      onClick={() => void onDeleteMeal(meal.id)}
                      disabled={isMutating}
                      className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-elevated hover:text-status-danger disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                {/* Expandable Itemized Breakdown (Haulix Accordion Pattern) */}
                {isExpanded && meal.items.length > 0 ? (
                  <div className="animate-fade-slide-up mt-3 divide-y divide-border-subtle border-t border-border-subtle pt-2">
                    {meal.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-text-primary">
                            {item.name}
                          </p>
                          <p className="font-mono text-[11px] text-text-muted tabular-nums">
                            {item.portion_text} &bull; P {item.protein_g}g &bull; C{" "}
                            {item.carbs_g}g &bull; F {item.fat_g}g
                          </p>
                        </div>
                        <span className="shrink-0 font-mono font-semibold text-text-secondary tabular-nums">
                          {formatNumber(item.calories)} kcal
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
