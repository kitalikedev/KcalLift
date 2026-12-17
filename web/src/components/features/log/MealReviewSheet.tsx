"use client";

import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card, Input, Slider } from "@/components/ui";
import type { EditableMealItem } from "@/hooks/useMealLogger";
import type { AiConfidence } from "@/types/api";

type MealReviewSheetProps = {
  title: string;
  onChangeTitle: (value: string) => void;
  confidence: AiConfidence;
  isFallback: boolean;
  fallbackReason: string | null;
  portionMultiplier: number;
  onChangePortionMultiplier: (value: number) => void;
  items: EditableMealItem[];
  onUpdateItem: <K extends keyof EditableMealItem>(
    tempId: string,
    key: K,
    value: EditableMealItem[K],
  ) => void;
  onAddItem: () => void;
  onRemoveItem: (tempId: string) => void;
  isSaving: boolean;
  saveError: string | null;
  onSave: () => Promise<void>;
};

export function MealReviewSheet({
  title,
  onChangeTitle,
  confidence,
  isFallback,
  fallbackReason,
  portionMultiplier,
  onChangePortionMultiplier,
  items,
  onUpdateItem,
  onAddItem,
  onRemoveItem,
  isSaving,
  saveError,
  onSave,
}: MealReviewSheetProps) {
  const baseCalories = Math.round(
    items.reduce((acc, it) => acc + it.calories, 0),
  );
  const totalCalories = Math.round(
    items.reduce((acc, it) => acc + it.calories * portionMultiplier, 0),
  );
  const totalProtein = Math.round(
    items.reduce((acc, it) => acc + it.protein_g * portionMultiplier, 0),
  );
  const totalCarbs = Math.round(
    items.reduce((acc, it) => acc + it.carbs_g * portionMultiplier, 0),
  );
  const totalFat = Math.round(
    items.reduce((acc, it) => acc + it.fat_g * portionMultiplier, 0),
  );

  return (
    <Card variant="glass" className="animate-sheet-enter space-y-5 border-accent/45">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-text-primary">
            Review &amp; Adjust Portion
          </h2>
          <p className="text-xs text-text-secondary">
            Scrub the multiplier or edit any food item before saving.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            tone={
              confidence === "high"
                ? "success"
                : confidence === "medium"
                  ? "neutral"
                  : "warning"
            }
            mono
          >
            Confidence: {confidence.toUpperCase()}
          </Badge>
          {isFallback ? (
            <Badge tone="warning" mono>
              Demo Fallback
            </Badge>
          ) : null}
        </div>
      </div>

      {isFallback && fallbackReason ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-status-warning/50 bg-bg-elevated px-3.5 py-2.5 text-xs text-status-warning"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{fallbackReason}</span>
        </div>
      ) : null}

      <Input
        label="Meal Title"
        value={title}
        onChange={(e) => onChangeTitle(e.target.value)}
      />

      {/* Interactive 0.25x - 2.50x Portion Slider */}
      <div className="space-y-3 rounded-xl border border-accent/45 bg-bg-elevated/90 p-4">
        <Slider
          label="Portion Multiplier"
          value={portionMultiplier}
          onChange={onChangePortionMultiplier}
        />

        {portionMultiplier !== 1 ? (
          <p className="font-mono text-[11px] text-text-secondary tabular-nums">
            1.00x baseline: <span className="text-text-primary">{baseCalories} kcal</span>{" "}
            &rarr;{" "}
            <span className="font-semibold text-accent">
              {portionMultiplier.toFixed(2)}x: {totalCalories} kcal
            </span>
          </p>
        ) : null}

        <div className="grid grid-cols-4 gap-2 border-t border-border-subtle pt-3 font-mono text-xs tabular-nums">
          <div>
            <p className="text-text-muted">Calories</p>
            <p className="mt-0.5 text-base font-bold text-accent">
              {totalCalories}
            </p>
          </div>
          <div>
            <p className="text-text-muted">Protein</p>
            <p className="mt-0.5 text-base font-bold text-macro-protein">
              {totalProtein}g
            </p>
          </div>
          <div>
            <p className="text-text-muted">Carbs</p>
            <p className="mt-0.5 text-base font-bold text-macro-carbs">
              {totalCarbs}g
            </p>
          </div>
          <div>
            <p className="text-text-muted">Fat</p>
            <p className="mt-0.5 text-base font-bold text-macro-fat">
              {totalFat}g
            </p>
          </div>
        </div>
      </div>

      {/* Itemized Breakdown */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-text-primary">
            Itemized Foods ({items.length})
          </h3>
          <Button variant="secondary" onClick={onAddItem} className="text-xs">
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            Add Item
          </Button>
        </div>

        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.tempId}
              className="space-y-3 rounded-xl border border-border-subtle bg-bg-elevated p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="grid flex-1 gap-2.5 sm:grid-cols-2">
                  <Input
                    aria-label="Food item name"
                    value={item.name}
                    onChange={(e) =>
                      onUpdateItem(item.tempId, "name", e.target.value)
                    }
                  />
                  <Input
                    aria-label="Portion size"
                    value={item.portion_text}
                    onChange={(e) =>
                      onUpdateItem(item.tempId, "portion_text", e.target.value)
                    }
                  />
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => onRemoveItem(item.tempId)}
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-bg-surface text-text-secondary hover:border-status-danger hover:text-status-danger"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <Input
                  label="Kcal (1x)"
                  type="number"
                  numeric
                  value={item.calories}
                  onChange={(e) =>
                    onUpdateItem(
                      item.tempId,
                      "calories",
                      Math.max(0, Number(e.target.value)),
                    )
                  }
                />
                <Input
                  label="Protein (g)"
                  type="number"
                  numeric
                  value={item.protein_g}
                  onChange={(e) =>
                    onUpdateItem(
                      item.tempId,
                      "protein_g",
                      Math.max(0, Number(e.target.value)),
                    )
                  }
                />
                <Input
                  label="Carbs (g)"
                  type="number"
                  numeric
                  value={item.carbs_g}
                  onChange={(e) =>
                    onUpdateItem(
                      item.tempId,
                      "carbs_g",
                      Math.max(0, Number(e.target.value)),
                    )
                  }
                />
                <Input
                  label="Fat (g)"
                  type="number"
                  numeric
                  value={item.fat_g}
                  onChange={(e) =>
                    onUpdateItem(
                      item.tempId,
                      "fat_g",
                      Math.max(0, Number(e.target.value)),
                    )
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {saveError ? (
        <p role="alert" className="text-xs text-status-danger">
          {saveError}
        </p>
      ) : null}

      <div className="space-y-2.5">
        <Button
          fullWidth
          isLoading={isSaving}
          disabled={items.length === 0}
          onClick={() => void onSave()}
        >
          Save Meal to Log ({totalCalories} kcal)
        </Button>
        <p className="text-center text-[11px] text-text-muted">
          AI nutrition estimates are informational approximations and not a substitute for
          clinical dietary advice.
        </p>
      </div>
    </Card>
  );
}
