"use client";

import { useCallback, useMemo, useReducer, useRef } from "react";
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
import type { AiConfidence, AnalyzeMealResult, MealType } from "@/types/api";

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

type MealLoggerState = {
  capture: MealCaptureState;
  review: MealReviewState;
};

type MealLoggerAction =
  | { type: "SET_MEAL_TYPE"; mealType: MealType }
  | { type: "SET_NOTE"; note: string }
  | { type: "COMPRESS_START" }
  | { type: "COMPRESS_SUCCESS"; photo: CompressedImageResult }
  | { type: "COMPRESS_ERROR"; error: string }
  | { type: "CLEAR_PHOTO" }
  | { type: "ANALYZE_START" }
  | { type: "ANALYZE_ERROR"; error: string }
  | { type: "ANALYZE_CANCEL" }
  | { type: "ANALYZE_SUCCESS"; estimate: AnalyzeMealResult; timestamp: number }
  | { type: "OPEN_MANUAL_REVIEW"; timestamp: number }
  | { type: "SET_TITLE"; title: string }
  | { type: "SET_PORTION_MULTIPLIER"; multiplier: number }
  | {
      type: "UPDATE_ITEM";
      tempId: string;
      patch: Partial<EditableMealItem>;
    }
  | { type: "ADD_ITEM"; timestamp: number }
  | { type: "REMOVE_ITEM"; tempId: string }
  | { type: "SAVE_START" }
  | { type: "SAVE_ERROR"; error: string }
  | { type: "SAVE_END" };

const INITIAL_STATE: MealLoggerState = {
  capture: {
    mealType: "lunch",
    note: "",
    compressedPhoto: null,
    photoError: null,
    isCompressing: false,
    isAnalyzing: false,
    analyzeError: null,
  },
  review: {
    open: false,
    title: "",
    confidence: "high",
    isFallback: false,
    fallbackReason: null,
    portionMultiplier: 1,
    items: [],
    isSaving: false,
    saveError: null,
  },
};

function mealLoggerReducer(
  state: MealLoggerState,
  action: MealLoggerAction,
): MealLoggerState {
  switch (action.type) {
    case "SET_MEAL_TYPE":
      return { ...state, capture: { ...state.capture, mealType: action.mealType } };
    case "SET_NOTE":
      return { ...state, capture: { ...state.capture, note: action.note } };
    case "COMPRESS_START":
      return {
        ...state,
        capture: { ...state.capture, isCompressing: true, photoError: null },
      };
    case "COMPRESS_SUCCESS":
      return {
        ...state,
        capture: {
          ...state.capture,
          isCompressing: false,
          compressedPhoto: action.photo,
          photoError: null,
        },
      };
    case "COMPRESS_ERROR":
      return {
        ...state,
        capture: {
          ...state.capture,
          isCompressing: false,
          photoError: action.error,
        },
      };
    case "CLEAR_PHOTO":
      return {
        ...state,
        capture: {
          ...state.capture,
          compressedPhoto: null,
          photoError: null,
        },
      };
    case "ANALYZE_START":
      return {
        ...state,
        capture: { ...state.capture, isAnalyzing: true, analyzeError: null },
        review: { ...state.review, saveError: null },
      };
    case "ANALYZE_ERROR":
      return {
        ...state,
        capture: {
          ...state.capture,
          isAnalyzing: false,
          analyzeError: action.error,
        },
      };
    case "ANALYZE_CANCEL":
      return {
        ...state,
        capture: { ...state.capture, isAnalyzing: false },
      };
    case "ANALYZE_SUCCESS":
      return {
        capture: { ...state.capture, isAnalyzing: false, analyzeError: null },
        review: {
          open: true,
          title: action.estimate.suggested_title,
          confidence: action.estimate.confidence,
          isFallback: action.estimate.is_fallback,
          fallbackReason: action.estimate.fallback_reason,
          portionMultiplier: 1,
          items: action.estimate.items.map((it, idx) => ({
            tempId: `item-${action.timestamp}-${idx}`,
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
        },
      };
    case "OPEN_MANUAL_REVIEW": {
      const trimmedNote = state.capture.note.trim();
      return {
        capture: { ...state.capture, isAnalyzing: false, analyzeError: null },
        review: {
          open: true,
          title: trimmedNote || "Custom Meal",
          confidence: "high",
          isFallback: false,
          fallbackReason: null,
          portionMultiplier: 1,
          items: [
            {
              tempId: `manual-${action.timestamp}`,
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
        },
      };
    }
    case "SET_TITLE":
      return { ...state, review: { ...state.review, title: action.title } };
    case "SET_PORTION_MULTIPLIER":
      return {
        ...state,
        review: { ...state.review, portionMultiplier: action.multiplier },
      };
    case "UPDATE_ITEM":
      return {
        ...state,
        review: {
          ...state.review,
          items: state.review.items.map((it) =>
            it.tempId === action.tempId ? { ...it, ...action.patch } : it,
          ),
        },
      };
    case "ADD_ITEM":
      return {
        ...state,
        review: {
          ...state.review,
          items: [
            ...state.review.items,
            {
              tempId: `added-${action.timestamp}`,
              food_ref_id: null,
              name: "Additional Item",
              portion_text: "100g",
              calories: 150,
              protein_g: 12,
              carbs_g: 15,
              fat_g: 4,
            },
          ],
        },
      };
    case "REMOVE_ITEM":
      return {
        ...state,
        review: {
          ...state.review,
          items: state.review.items.filter((it) => it.tempId !== action.tempId),
        },
      };
    case "SAVE_START":
      return {
        ...state,
        review: { ...state.review, isSaving: true, saveError: null },
      };
    case "SAVE_ERROR":
      return {
        ...state,
        review: { ...state.review, isSaving: false, saveError: action.error },
      };
    case "SAVE_END":
      return {
        ...state,
        review: { ...state.review, isSaving: false },
      };
  }
}

export function useMealLogger() {
  const router = useRouter();
  const { demoMode } = useDemoMode();
  const analyzeSeqRef = useRef(0);
  const photoUrlRef = useRef<string | null>(null);
  const [state, dispatch] = useReducer(mealLoggerReducer, INITIAL_STATE);
  const { capture, review } = state;

  const revokeCurrentPhotoUrl = useCallback(() => {
    if (photoUrlRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(photoUrlRef.current);
    }
    photoUrlRef.current = null;
  }, []);

  const setMealType = useCallback((mealType: MealType) => {
    dispatch({ type: "SET_MEAL_TYPE", mealType });
  }, []);

  const setNote = useCallback((note: string) => {
    dispatch({ type: "SET_NOTE", note });
  }, []);

  const clearPhoto = useCallback(() => {
    revokeCurrentPhotoUrl();
    dispatch({ type: "CLEAR_PHOTO" });
  }, [revokeCurrentPhotoUrl]);

  const handlePhotoSelect = useCallback(
    async (file: File | null) => {
      if (!file) {
        clearPhoto();
        return;
      }
      dispatch({ type: "COMPRESS_START" });
      try {
        const result = await compressImageToWebP(file);
        revokeCurrentPhotoUrl();
        photoUrlRef.current = result.previewUrl;
        dispatch({ type: "COMPRESS_SUCCESS", photo: result });
      } catch (err) {
        dispatch({
          type: "COMPRESS_ERROR",
          error: err instanceof Error ? err.message : "Failed to process image.",
        });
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
        dispatch({
          type: "ANALYZE_ERROR",
          error:
            parsed.error.issues[0]?.message ?? "Provide a photo or meal note.",
        });
        return;
      }

      const seq = ++analyzeSeqRef.current;
      dispatch({ type: "ANALYZE_START" });
      const res = await kcalliftApi.meals.analyzeMeal({
        note: parsed.data.note,
        hasImage: parsed.data.hasImage,
        imageBlob: capture.compressedPhoto?.file,
        forceDemoFallback: options?.forceFallback ?? demoMode,
      });

      if (analyzeSeqRef.current !== seq) {
        return;
      }
      if (res.error) {
        dispatch({ type: "ANALYZE_ERROR", error: res.error.message });
        return;
      }
      dispatch({
        type: "ANALYZE_SUCCESS",
        estimate: res.data,
        timestamp: Date.now(),
      });
    },
    [capture.compressedPhoto, capture.note, demoMode],
  );

  const cancelAnalyze = useCallback(() => {
    analyzeSeqRef.current += 1;
    dispatch({ type: "ANALYZE_CANCEL" });
  }, []);

  const enterManualMode = useCallback(() => {
    analyzeSeqRef.current += 1;
    dispatch({ type: "OPEN_MANUAL_REVIEW", timestamp: Date.now() });
  }, []);

  const setTitle = useCallback((title: string) => {
    dispatch({ type: "SET_TITLE", title });
  }, []);

  const setPortionMultiplier = useCallback((multiplier: number) => {
    dispatch({ type: "SET_PORTION_MULTIPLIER", multiplier });
  }, []);

  const updateItem = useCallback(
    <K extends keyof EditableMealItem>(
      tempId: string,
      key: K,
      value: EditableMealItem[K],
    ) => {
      dispatch({
        type: "UPDATE_ITEM",
        tempId,
        patch: { [key]: value } as Partial<EditableMealItem>,
      });
    },
    [],
  );

  const addItem = useCallback(() => {
    dispatch({ type: "ADD_ITEM", timestamp: Date.now() });
  }, []);

  const removeItem = useCallback((tempId: string) => {
    dispatch({ type: "REMOVE_ITEM", tempId });
  }, []);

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
      image_url: capture.compressedPhoto ? capture.compressedPhoto.previewUrl : null,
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
      dispatch({
        type: "SAVE_ERROR",
        error:
          parsed.error.issues[0]?.message ?? "Check meal fields before saving.",
      });
      return;
    }

    dispatch({ type: "SAVE_START" });
    try {
      const res = await kcalliftApi.meals.create(parsed.data);
      if (res.error) {
        dispatch({ type: "SAVE_ERROR", error: res.error.message });
        return;
      }
      showToast({
        title: "Meal saved to log",
        description: `${res.data.title} (${formatNumber(res.data.total_calories)} kcal) added to Dashboard.`,
        tone: "success",
      });
      router.push("/dashboard");
    } finally {
      dispatch({ type: "SAVE_END" });
    }
  }, [capture, review, router]);

  const reviewActions = useMemo<MealReviewActions>(
    () => ({
      setTitle,
      setPortionMultiplier,
      updateItem,
      addItem,
      removeItem,
      save: saveMeal,
    }),
    [addItem, removeItem, saveMeal, setPortionMultiplier, setTitle, updateItem],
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
