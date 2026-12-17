"use client";

import dynamic from "next/dynamic";
import { Camera, Loader2, RotateCcw, Sparkles, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  SkeletonCard,
  Textarea,
} from "@/components/ui";
import { useMealLogger } from "@/hooks/useMealLogger";
import { cn } from "@/lib/cn";
import type { MealType } from "@/types/api";

const MealReviewSheet = dynamic(
  () =>
    import("@/components/features/log/MealReviewSheet").then(
      (mod) => mod.MealReviewSheet,
    ),
  {
    ssr: false,
    loading: () => <SkeletonCard />,
  },
);

const MEAL_TYPES: readonly MealType[] = ["breakfast", "lunch", "dinner", "snack"];

const SAMPLE_QUICK_NOTES: readonly string[] = [
  "1 bowl beef pho",
  "Grilled chicken breast 180g + jasmine rice",
  "Greek yogurt + whey scoop + banana",
];

export default function LogMealPage() {
  const {
    mealType,
    setMealType,
    note,
    setNote,
    compressedPhoto,
    photoError,
    isCompressing,
    handlePhotoSelect,
    clearPhoto,
    isAnalyzing,
    analyzeError,
    analyze,
    cancelAnalyze,
    enterManualMode,
    reviewOpen,
    title,
    setTitle,
    confidence,
    isFallback,
    fallbackReason,
    portionMultiplier,
    setPortionMultiplier,
    items,
    updateItem,
    addBlankItem,
    removeItem,
    isSaving,
    saveError,
    saveMeal,
  } = useMealLogger();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Log Meal
          </h1>
          <p className="text-sm text-text-secondary">
            Upload a compressed WebP photo or describe what you ate in plain language.
          </p>
        </div>

        <Button variant="secondary" onClick={enterManualMode}>
          Manual Entry
        </Button>
      </div>

      {/* Capture & Natural-Language Input */}
      <Card className="space-y-5">
        <CardHeader>
          <div>
            <CardTitle>Dual-Mode Meal Capture</CardTitle>
            <CardDescription>
              Images resize automatically to max 1280px WebP under 500KB in your browser.
            </CardDescription>
          </div>
        </CardHeader>

        <div className="space-y-2">
          <span className="text-xs font-medium text-text-secondary">Meal Type</span>
          <div className="grid grid-cols-4 gap-2">
            {MEAL_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setMealType(type)}
                className={cn(
                  "min-h-11 cursor-pointer rounded-lg border text-xs font-medium capitalize transition-colors",
                  mealType === type
                    ? "border-accent bg-bg-elevated text-accent"
                    : "border-border-subtle bg-bg-elevated text-text-secondary hover:border-border-strong",
                )}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Photo Upload / Preview */}
        <div className="space-y-2">
          <span className="text-xs font-medium text-text-secondary">
            Meal Photo (Optional)
          </span>
          {compressedPhoto ? (
            <div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-bg-elevated p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={compressedPhoto.previewUrl}
                  alt="Compressed meal preview"
                  className="h-16 w-16 rounded-lg border border-border-subtle object-cover"
                />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-text-primary">
                    {compressedPhoto.file.name}
                  </p>
                  <p className="font-mono text-xs text-status-success tabular-nums">
                    {(compressedPhoto.compressedBytes / 1024).toFixed(0)} KB WebP &bull;{" "}
                    {compressedPhoto.width}&times;{compressedPhoto.height}px
                  </p>
                </div>
              </div>
              <Button variant="ghost" onClick={clearPhoto}>
                <X className="h-4 w-4" strokeWidth={1.75} />
                Remove
              </Button>
            </div>
          ) : (
            <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-bg-elevated px-4 py-5 text-center transition-colors hover:border-accent">
              <Camera className="h-5 w-5 text-accent" strokeWidth={1.75} />
              <span className="text-sm font-medium text-text-primary">
                {isCompressing
                  ? "Compressing photo to WebP..."
                  : "Tap to capture or upload a meal photo"}
              </span>
              <span className="font-mono text-[11px] text-text-muted">
                JPEG, PNG, WebP &bull; auto-optimized &lt; 500KB
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                capture="environment"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  void handlePhotoSelect(file);
                }}
              />
            </label>
          )}
          {photoError ? (
            <p role="alert" className="text-xs text-status-danger">
              {photoError}
            </p>
          ) : null}
        </div>

        <div className="space-y-2.5">
          <Textarea
            label="Quick Note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder='e.g. "Grilled chicken breast 180g, 1 cup jasmine rice" or "1 bowl beef pho"'
            helperText="Supports English and Vietnamese dishes."
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] text-text-muted">Try sample:</span>
            {SAMPLE_QUICK_NOTES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setNote(sample)}
                className="min-h-8 cursor-pointer rounded-full border border-border-subtle bg-bg-elevated px-3 text-[11px] font-medium text-text-secondary transition-colors hover:border-accent/50 hover:text-text-primary active:scale-[0.98]"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {/* Loading State with Cancel / Enter Manually */}
        {isAnalyzing ? (
          <div className="animate-fade-slide-up flex flex-col gap-3 rounded-xl border border-accent/35 bg-bg-elevated p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5 text-sm text-text-primary">
              <Loader2 className="h-4 w-4 animate-spin text-accent" strokeWidth={2} />
              <span>Estimating foods &amp; macros...</span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={cancelAnalyze}>
                Cancel
              </Button>
              <Button variant="ghost" onClick={enterManualMode}>
                Enter Manually
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              onClick={() => void analyze()}
              disabled={isCompressing}
              className="flex-1 sm:flex-none"
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.75} />
              Analyze Meal
            </Button>
            <Button
              variant="secondary"
              onClick={() => void analyze({ forceFallback: true })}
              disabled={isCompressing}
            >
              Test &gt;3s Fallback
            </Button>
          </div>
        )}

        {/* Recoverable Error State Preserving Photo & Notes */}
        {analyzeError ? (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-status-danger/50 bg-bg-elevated p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1">
              <Badge tone="danger">Analysis Unavailable</Badge>
              <p className="text-xs text-text-secondary">{analyzeError}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => void analyze()}>
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                Retry
              </Button>
              <Button variant="primary" onClick={enterManualMode}>
                Manual Entry
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      {/* Lazy-Loaded Human-in-the-Loop Review Sheet */}
      {reviewOpen ? (
        <MealReviewSheet
          title={title}
          onChangeTitle={setTitle}
          confidence={confidence}
          isFallback={isFallback}
          fallbackReason={fallbackReason}
          portionMultiplier={portionMultiplier}
          onChangePortionMultiplier={setPortionMultiplier}
          items={items}
          onUpdateItem={updateItem}
          onAddItem={addBlankItem}
          onRemoveItem={removeItem}
          isSaving={isSaving}
          saveError={saveError}
          onSave={saveMeal}
        />
      ) : null}
    </div>
  );
}
