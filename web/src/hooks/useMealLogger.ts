"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDemoMode } from "@/hooks/useDemoMode";
import { showToast } from "@/hooks/useToast";
import { formatIsoDate } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import {
  compressImageToWebP,
  type CompressedImageResult,
} from "@/lib/image-compressor";
import {
  analyzeMealInputSchema,
  createMealSchema,
  type MealItemInput,
} from "@/lib/validators";
import { kcalliftApi } from "@/services/api";
import type { AiConfidence, MealType } from "@/types/api";

export type EditableMealItem = Omit<MealItemInput, "sort_order"> & {
  tempId: string;
};

export type MealCaptureState = {
  mealType: MealType;
  note: string;
  compressedPhoto: CompressedImageResult | null;
  photoError: string | null;
  isCompressing: boolean;
  isAnalyzing: boolean;
  analyzeError: string | null;
};

export type MealReviewState = {
  open: boolean;
  title: string;
  confidence: AiConfidence;
  isFallback: boolean;
  fallbackReason: string | null;
  portionMultiplier: number;
  items: EditableMealItem[];
  isSaving: boolean;
  saveError: string | null;
};

export type MealReviewActions = {
  setTitle: (value: string) => void;
  setPortionMultiplier: (value: number) => void;
  updateItem: <K extends keyof EditableMealItem>(
    tempId: string,
    key: K,
    value: EditableMealItem[K],
  ) => void;
  addItem: () => void;
  removeItem: (tempId: string) => void;
  save: () => Promise<void>;
};

const INITIAL_CAPTURE: MealCaptureState = {
  mealType: "lunch",
  note: "",
  compressedPhoto: null,
  photoError: null,
  isCompressing: false,
  isAnalyzing: false,
  analyzeError: null,
};

const INITIAL_REVIEW: MealReviewState = {
  open: false,
  title: "",
  confidence: "high",
  isFallback: false,
  fallbackReason: null,
  portionMultiplier: 1,
  items: [],
  isSaving: false,
  saveError: null,
};

export function useMealLogger() {
  const router = useRouter();
  const { demoMode } = useDemoMode();
  const analyzeSeqRef = useRef(0);
  const itemSeqRef = useRef(0);
  const photoUrlRef = useRef<string | null>(null);
  const analyzedImageKeyRef = useRef<string | null>(null);

  const [capture, setCapture] = useState<MealCaptureState>(INITIAL_CAPTURE);
  const [review, setReview] = useState<MealReviewState>(INITIAL_REVIEW);

  const nextTempId = useCallback((prefix: string) => {
    itemSeqRef.current += 1;
    return `${prefix}-${itemSeqRef.current}`;
  }, []);

  const revokeCurrentPhotoUrl = useCallback(() => {
    if (photoUrlRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(photoUrlRef.current);
    }
    photoUrlRef.current = null;
  }, []);

  useEffect(() => revokeCurrentPhotoUrl, [revokeCurrentPhotoUrl]);

  const setMealType = useCallback((mealType: MealType) => {
    setCapture((prev) => ({ ...prev, mealType }));
  }, []);

  const setNote = useCallback((note: string) => {
    setCapture((prev) => ({ ...prev, note }));
  }, []);

  const clearPhoto = useCallback(() => {
    revokeCurrentPhotoUrl();
    analyzedImageKeyRef.current = null;
    setCapture((prev) => ({ ...prev, compressedPhoto: null, photoError: null }));
  }, [revokeCurrentPhotoUrl]);

  const handlePhotoSelect = useCallback(
    async (file: File | null) => {
      if (!file) {
        clearPhoto();
        return;
      }
      setCapture((prev) => ({ ...prev, isCompressing: true, photoError: null }));
      try {
        const result = await compressImageToWebP(file);
        revokeCurrentPhotoUrl();
        photoUrlRef.current = result.previewUrl;
        analyzedImageKeyRef.current = null;
        setCapture((prev) => ({
          ...prev,
          isCompressing: false,
          compressedPhoto: result,
          photoError: null,
        }));
      } catch (err) {
        setCapture((prev) => ({
          ...prev,
          isCompressing: false,
          photoError: err instanceof Error ? err.message : "Failed to process image.",
        }));
      }
    },
    [clearPhoto, revokeCurrentPhotoUrl],
  );

  const analyze = useCallback(
    async (options?: { forceFallback?: boolean }) => {
      const parsed = analyzeMealInputSchema.safeParse({
        note: capture.note,
        hasImage: Boolean(capture.compressedPhoto),
      });
      if (!parsed.success) {
        setCapture((prev) => ({
          ...prev,
          analyzeError:
            parsed.error.issues[0]?.message ?? "Provide a photo or meal note.",
        }));
        return;
      }

      const seq = ++analyzeSeqRef.current;
      setCapture((prev) => ({ ...prev, isAnalyzing: true, analyzeError: null }));
      setReview((prev) => ({ ...prev, saveError: null }));

      const res = await kcalliftApi.meals.analyzeMeal({
        note: parsed.data.note,
        hasImage: parsed.data.hasImage,
        imageBlob: capture.compressedPhoto?.file,
        forceDemoFallback: options?.forceFallback ?? demoMode,
      });

      if (analyzeSeqRef.current !== seq) return;
      if (res.error) {
        setCapture((prev) => ({
          ...prev,
          isAnalyzing: false,
          analyzeError: res.error.message,
        }));
        return;
      }

      analyzedImageKeyRef.current = res.data.image_key ?? null;
      setCapture((prev) => ({ ...prev, isAnalyzing: false, analyzeError: null }));
      setReview({
        open: true,
        title: res.data.suggested_title,
        confidence: res.data.confidence,
        isFallback: res.data.is_fallback,
        fallbackReason: res.data.fallback_reason,
        portionMultiplier: 1,
        items: res.data.items.map((it) => ({
          tempId: nextTempId("item"),
          food_ref_id: it.food_ref_id,
          name: it.name,
          portion_text: it.portion_text,
          calories: it.calories,
          protein_g: it.protein_g,
          carbs_g: it.carbs_g,
          fat_g: it.fat_g,
        })),
        isSaving: false,
        saveError: null,
      });
    },
    [capture.compressedPhoto, capture.note, demoMode, nextTempId],
  );

  const cancelAnalyze = useCallback(() => {
    analyzeSeqRef.current += 1;
    setCapture((prev) => ({ ...prev, isAnalyzing: false }));
  }, []);

  const enterManualMode = useCallback(() => {
    analyzeSeqRef.current += 1;
    analyzedImageKeyRef.current = null;
    const trimmedNote = capture.note.trim();
    setCapture((prev) => ({ ...prev, isAnalyzing: false, analyzeError: null }));
    setReview({
      open: true,
      title: trimmedNote || "Custom Meal",
      confidence: "high",
      isFallback: false,
      fallbackReason: null,
      portionMultiplier: 1,
      items: [
        {
          tempId: nextTempId("manual"),
          food_ref_id: null,
          name: trimmedNote || "Custom Food Item",
          portion_text: "1 serving",
          calories: 320,
          protein_g: 25,
          carbs_g: 30,
          fat_g: 10,
        },
      ],
      isSaving: false,
      saveError: null,
    });
  }, [capture.note, nextTempId]);

  const saveMeal = useCallback(async () => {
    const source =
      capture.compressedPhoto && capture.note.trim()
        ? "hybrid"
        : capture.compressedPhoto
          ? "photo"
          : review.isFallback || capture.note.trim()
            ? "note"
            : "manual";

    const parsed = createMealSchema.safeParse({
      logged_date: formatIsoDate(),
      meal_type: capture.mealType,
      title: review.title,
      source,
      raw_note: capture.note,
      image_url: capture.compressedPhoto?.previewUrl ?? null,
      image_key: analyzedImageKeyRef.current,
      ai_confidence: review.confidence,
      portion_multiplier: review.portionMultiplier,
      items: review.items.map((it, idx) => ({
        food_ref_id: it.food_ref_id,
        name: it.name,
        portion_text: it.portion_text,
        calories: Number(it.calories),
        protein_g: Number(it.protein_g),
        carbs_g: Number(it.carbs_g),
        fat_g: Number(it.fat_g),
        sort_order: idx,
      })),
    });

    if (!parsed.success) {
      setReview((prev) => ({
        ...prev,
        saveError:
          parsed.error.issues[0]?.message ?? "Check meal fields before saving.",
      }));
      return;
    }

    setReview((prev) => ({ ...prev, isSaving: true, saveError: null }));
    try {
      const res = await kcalliftApi.meals.create(parsed.data);
      if (res.error) {
        setReview((prev) => ({ ...prev, saveError: res.error.message }));
        return;
      }
      showToast({
        title: "Meal saved to log",
        description: `${res.data.title} (${formatNumber(res.data.total_calories)} kcal) added to Dashboard.`,
        tone: "success",
      });
      router.push("/dashboard");
    } finally {
      setReview((prev) => ({ ...prev, isSaving: false }));
    }
  }, [capture, review, router]);

  const reviewActions = useMemo<MealReviewActions>(
    () => ({
      setTitle: (title) => setReview((prev) => ({ ...prev, title })),
      setPortionMultiplier: (portionMultiplier) =>
        setReview((prev) => ({ ...prev, portionMultiplier })),
      updateItem: (tempId, key, value) =>
        setReview((prev) => ({
          ...prev,
          items: prev.items.map((it) =>
            it.tempId === tempId ? { ...it, [key]: value } : it,
          ),
        })),
      addItem: () =>
        setReview((prev) => ({
          ...prev,
          items: [
            ...prev.items,
            {
              tempId: nextTempId("added"),
              food_ref_id: null,
              name: "Additional Item",
              portion_text: "100g",
              calories: 150,
              protein_g: 12,
              carbs_g: 15,
              fat_g: 4,
            },
          ],
        })),
      removeItem: (tempId) =>
        setReview((prev) => ({
          ...prev,
          items: prev.items.filter((it) => it.tempId !== tempId),
        })),
      save: saveMeal,
    }),
    [nextTempId, saveMeal],
  );

  return {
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
  };
}
