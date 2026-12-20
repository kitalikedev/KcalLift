"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDemoMode } from "@/hooks/useDemoMode";
import { showToast } from "@/hooks/useToast";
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
import { formatIsoDate } from "@/services/mock/seed";
import type { AiConfidence, MealType } from "@/types/api";

export type EditableMealItem = Omit<MealItemInput, "sort_order"> & {
  tempId: string;
};

export function useMealLogger() {
  const router = useRouter();
  const { demoMode } = useDemoMode();
  const analyzeSeqRef = useRef(0);

  const [mealType, setMealType] = useState<MealType>("lunch");
  const [note, setNote] = useState("");
  const [compressedPhoto, setCompressedPhoto] =
    useState<CompressedImageResult | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [confidence, setConfidence] = useState<AiConfidence>("high");
  const [isFallback, setIsFallback] = useState(false);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [portionMultiplier, setPortionMultiplier] = useState(1);
  const [items, setItems] = useState<EditableMealItem[]>([]);

  const handlePhotoSelect = useCallback(async (file: File | null) => {
    setPhotoError(null);
    if (!file) {
      setCompressedPhoto(null);
      return;
    }
    setIsCompressing(true);
    try {
      const result = await compressImageToWebP(file);
      setCompressedPhoto((prev) => {
        if (prev?.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(prev.previewUrl);
        }
        return result;
      });
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : "Failed to process image.",
      );
    } finally {
      setIsCompressing(false);
    }
  }, []);

  const clearPhoto = useCallback(() => {
    setCompressedPhoto((prev) => {
      if (prev?.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return null;
    });
    setPhotoError(null);
  }, []);

  const analyze = useCallback(
    async (options?: { simulateError?: boolean; forceFallback?: boolean }) => {
      setAnalyzeError(null);
      setSaveError(null);

      const parsed = analyzeMealInputSchema.safeParse({
        note,
        hasImage: Boolean(compressedPhoto),
      });
      if (!parsed.success) {
        setAnalyzeError(
          parsed.error.issues[0]?.message ?? "Provide a photo or meal note.",
        );
        return;
      }

      const seq = ++analyzeSeqRef.current;
      setIsAnalyzing(true);
      try {
        const res = await kcalliftApi.meals.analyzeMeal({
          note: parsed.data.note,
          hasImage: parsed.data.hasImage,
          forceDemoFallback: options?.forceFallback ?? demoMode,
          simulateError: options?.simulateError ?? false,
        });

        if (analyzeSeqRef.current !== seq) {
          return;
        }
        if (res.error) {
          setAnalyzeError(res.error.message);
          return;
        }
        setTitle(res.data.suggested_title);
        setConfidence(res.data.confidence);
        setIsFallback(res.data.is_fallback);
        setFallbackReason(res.data.fallback_reason);
        setPortionMultiplier(1);
        setItems(
          res.data.items.map((it, idx) => ({
            tempId: `item-${Date.now()}-${idx}`,
            food_ref_id: it.food_ref_id,
            name: it.name,
            portion_text: it.portion_text,
            calories: it.calories,
            protein_g: it.protein_g,
            carbs_g: it.carbs_g,
            fat_g: it.fat_g,
          })),
        );
        setReviewOpen(true);
      } finally {
        if (analyzeSeqRef.current === seq) {
          setIsAnalyzing(false);
        }
      }
    },
    [compressedPhoto, demoMode, note],
  );

  const cancelAnalyze = useCallback(() => {
    analyzeSeqRef.current += 1;
    setIsAnalyzing(false);
  }, []);

  const enterManualMode = useCallback(() => {
    analyzeSeqRef.current += 1;
    setIsAnalyzing(false);
    setAnalyzeError(null);
    setSaveError(null);
    setTitle(note.trim() || "Custom Meal");
    setConfidence("high");
    setIsFallback(false);
    setFallbackReason(null);
    setPortionMultiplier(1);
    setItems([
      {
        tempId: `manual-${Date.now()}`,
        food_ref_id: null,
        name: note.trim() || "Custom Food Item",
        portion_text: "1 serving",
        calories: 320,
        protein_g: 25,
        carbs_g: 30,
        fat_g: 10,
      },
    ]);
    setReviewOpen(true);
  }, [note]);

  const updateItem = useCallback(
    <K extends keyof EditableMealItem>(
      tempId: string,
      key: K,
      value: EditableMealItem[K],
    ) => {
      setItems((prev) =>
        prev.map((it) => (it.tempId === tempId ? { ...it, [key]: value } : it)),
      );
    },
    [],
  );

  const addBlankItem = useCallback(() => {
    setItems((prev) => [
      ...prev,
      {
        tempId: `added-${Date.now()}`,
        food_ref_id: null,
        name: "Additional Item",
        portion_text: "100g",
        calories: 150,
        protein_g: 12,
        carbs_g: 15,
        fat_g: 4,
      },
    ]);
  }, []);

  const removeItem = useCallback((tempId: string) => {
    setItems((prev) => prev.filter((it) => it.tempId !== tempId));
  }, []);

  const saveMeal = useCallback(async () => {
    setSaveError(null);
    const source = compressedPhoto && note.trim()
      ? "hybrid"
      : compressedPhoto
        ? "photo"
        : isFallback || note.trim()
          ? "note"
          : "manual";

    const parsed = createMealSchema.safeParse({
      logged_date: formatIsoDate(),
      meal_type: mealType,
      title,
      source,
      raw_note: note,
      image_url: compressedPhoto ? compressedPhoto.previewUrl : null,
      ai_confidence: confidence,
      portion_multiplier: portionMultiplier,
      items: items.map((it, idx) => ({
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
      setSaveError(
        parsed.error.issues[0]?.message ?? "Check meal fields before saving.",
      );
      return;
    }

    setIsSaving(true);
    try {
      const res = await kcalliftApi.meals.create(parsed.data);
      if (res.error) {
        setSaveError(res.error.message);
        return;
      }
      showToast({
        title: "Meal saved to log",
        description: `${res.data.title} (${formatNumber(res.data.total_calories)} kcal) added to Dashboard.`,
        tone: "success",
      });
      router.push("/dashboard");
    } finally {
      setIsSaving(false);
    }
  }, [
    compressedPhoto,
    confidence,
    isFallback,
    items,
    mealType,
    note,
    portionMultiplier,
    router,
    title,
  ]);

  return {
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
    setReviewOpen,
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
  };
}
