"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import dynamic from "next/dynamic";
import { Camera, Loader2, Sparkles, UploadCloud, X } from "lucide-react";
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  InlineErrorBanner,
  SkeletonCard,
  Textarea,
} from "@/components/ui";
import { useMealLogger } from "@/hooks/useMealLogger";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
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

const CALLOUT_PIN_POSITIONS = [
  "top-3 left-3",
  "top-3 right-3",
  "bottom-3 left-3",
] as const;

export default function LogMealPage() {
  const {
    capture,
    review,
    reviewActions,
    setMealType,
    setNote,
    handlePhotoSelect,
    clearPhoto,
    analyze,
    cancelAnalyze,
    enterManualMode,
  } = useMealLogger();
  const {
    mealType,
    note,
    compressedPhoto,
    photoError,
    isCompressing,
    isAnalyzing,
    analyzeError,
  } = capture;

  const [isDragging, setIsDragging] = useState(false);
  const reviewAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!review.open || typeof window === "undefined") return;
    if (window.innerWidth < 1024) {
      reviewAnchorRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [review.open]);

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0] ?? null;
    void handlePhotoSelect(file);
  };

  const pinnedItems = review.open ? review.items.slice(0, 3) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Log Meal
          </h1>
          <p className="text-sm text-text-secondary">
            Snap or drop a photo, or describe what you ate for instant macro estimates.
          </p>
        </div>

        <Button variant="secondary" onClick={enterManualMode}>
          Manual Entry
        </Button>
      </div>

      {/* Asymmetric Desktop 2-Column Capture + Review Workspace */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:sticky lg:top-24 lg:col-span-5">
          <Card className="space-y-5">
            <CardHeader>
              <div>
                <CardTitle>Dual-Mode Meal Capture</CardTitle>
                <CardDescription>
                  Photos auto-resize to WebP under 500KB right in your browser.
                </CardDescription>
              </div>
            </CardHeader>

            <div className="space-y-2">
              <span className="text-xs font-medium text-text-secondary">
                Meal Type
              </span>
              <div className="grid grid-cols-4 gap-2">
                {MEAL_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={mealType === type}
                    onClick={() => setMealType(type)}
                    className={cn(
                      "min-h-11 cursor-pointer rounded-xl border text-xs font-medium capitalize transition-all duration-150",
                      mealType === type
                        ? "border-accent bg-accent font-semibold text-accent-fg"
                        : "border-border-subtle bg-bg-elevated text-text-secondary hover:border-border-strong hover:text-text-primary",
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Drag-and-Drop Photo Upload / Preview with AI Calorie Callout Pins */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-text-secondary">
                Meal Photo (Optional)
              </span>
              {compressedPhoto ? (
                <div className="space-y-3">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border-subtle bg-bg-elevated">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={compressedPhoto.previewUrl}
                      alt="Compressed meal preview"
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-black/20"
                    />
                    {pinnedItems.map((item, idx) => (
                      <div
                        key={item.tempId}
                        className={cn(
                          "glass-pill absolute flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] font-semibold text-text-primary tabular-nums",
                          CALLOUT_PIN_POSITIONS[idx],
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-accent-text"
                        />
                        <span className="max-w-[110px] truncate">{item.name}</span>
                        <span className="text-accent-text">
                          {formatNumber(
                            Math.round(item.calories * review.portionMultiplier),
                          )}{" "}
                          kcal
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-text-primary">
                        {compressedPhoto.file.name}
                      </p>
                      <p className="font-mono text-[11px] text-status-success tabular-nums">
                        {(compressedPhoto.compressedBytes / 1024).toFixed(0)} KB WebP
                        &bull; {compressedPhoto.width}&times;{compressedPhoto.height}px
                      </p>
                    </div>
                    <Button variant="ghost" onClick={clearPhoto}>
                      <X className="h-4 w-4" strokeWidth={1.75} />
                      Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <label
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={cn(
                    "flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed px-4 py-6 text-center transition-all duration-150",
                    isDragging
                      ? "border-accent bg-accent/10 text-accent-text"
                      : "border-border-strong bg-bg-elevated hover:border-accent/60",
                  )}
                >
                  {isDragging ? (
                    <UploadCloud
                      className="h-6 w-6 text-accent-text"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <Camera className="h-6 w-6 text-accent-text" strokeWidth={1.75} />
                  )}
                  <span className="text-sm font-medium text-text-primary">
                    {isCompressing
                      ? "Compressing photo to WebP..."
                      : isDragging
                        ? "Drop meal photo to compress"
                        : "Tap, capture, or drag a meal photo"}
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
                <span className="font-mono text-[11px] text-text-muted">
                  Try sample:
                </span>
                {SAMPLE_QUICK_NOTES.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setNote(sample)}
                    className="min-h-11 cursor-pointer rounded-full border border-border-subtle bg-bg-elevated px-3.5 text-xs font-medium text-text-secondary transition-colors hover:border-accent/50 hover:text-text-primary active:scale-[0.98]"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>

            {/* Loading State with Cancel / Enter Manually */}
            {isAnalyzing ? (
              <div className="animate-fade-slide-up flex flex-col gap-3 rounded-xl border border-accent/35 bg-accent/8 p-4">
                <div className="flex items-center gap-2.5 text-sm font-medium text-text-primary">
                  <Loader2
                    className="h-4 w-4 animate-spin text-accent-text"
                    strokeWidth={2}
                  />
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
                  className="flex-1"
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
              <div className="space-y-2">
                <InlineErrorBanner
                  message={analyzeError}
                  onRetry={() => void analyze()}
                />
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={enterManualMode}
                >
                  Continue with Manual Entry
                </Button>
              </div>
            ) : null}
          </Card>
        </div>

        {/* Right Column: Lazy-Loaded Human-in-the-Loop Review Sheet */}
        <div ref={reviewAnchorRef} className="scroll-mt-20 lg:col-span-7">
          {review.open ? (
            <MealReviewSheet review={review} actions={reviewActions} />
          ) : (
            <EmptyState
              icon={Sparkles}
              title="Ready to decode your meal"
              description="Add a photo or type a quick note on the left, then click Analyze Meal to unlock itemized editing and live 0.25x–2.50x portion scaling."
              action={
                <Button variant="secondary" onClick={enterManualMode}>
                  Start Manual Entry
                </Button>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
