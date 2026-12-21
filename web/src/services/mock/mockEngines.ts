import type {
  ActivityLevel,
  AnalyzeMealResult,
  Goal,
  Sex,
  UserProfile,
  WorkoutProgram,
} from "@/types/api";
import type { TargetPreviewInput, TargetPreviewResult } from "../contract";
import { SEED_WORKOUT_PROGRAMS } from "./seed";

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const GOAL_DELTA_KCAL: Record<Goal, number> = {
  cut: -400,
  maintain: 0,
  bulk: 250,
};

export function computeAuthoritativeTargets(
  input: TargetPreviewInput & { sex: Sex },
): TargetPreviewResult {
  const sexOffset = input.sex === "male" ? 5 : -161;
  const bmr = Math.round(
    10 * input.current_weight_kg +
      6.25 * input.height_cm -
      5 * input.age +
      sexOffset,
  );
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[input.activity_level]);
  const target_calories = Math.max(1200, tdee + GOAL_DELTA_KCAL[input.goal]);
  const proteinPerKg =
    input.goal === "cut" ? 2.2 : input.goal === "maintain" ? 2.0 : 1.9;
  const target_protein_g = Math.round(input.current_weight_kg * proteinPerKg);
  const target_fat_g = Math.round((target_calories * 0.27) / 9);
  const remainingCals = Math.max(
    80,
    target_calories - target_protein_g * 4 - target_fat_g * 9,
  );
  const target_carbs_g = Math.round(remainingCals / 4);

  return {
    bmr,
    tdee,
    target_calories,
    target_protein_g,
    target_carbs_g,
    target_fat_g,
  };
}

function scoreProgramForProfile(
  program: WorkoutProgram,
  profile: UserProfile,
): number {
  let score = 60;
  if (program.equipment === profile.equipment) score += 20;
  if (program.goal === profile.goal) score += 10;
  if (program.experience_level === profile.experience_level) score += 6;
  const dayDiff = Math.abs(program.days_per_week - profile.workout_days_per_week);
  score += Math.max(0, 4 - dayDiff * 2);
  return Math.min(99, score);
}

export function selectRecommendedProgram(profile: UserProfile): WorkoutProgram {
  const scored = SEED_WORKOUT_PROGRAMS.map((prog) => ({
    ...prog,
    match_score: scoreProgramForProfile(prog, profile),
  })).sort((a, b) => b.match_score - a.match_score);
  return scored[0];
}

export function estimateMealOffline(input: {
  note: string;
  hasImage: boolean;
  forceDemoFallback?: boolean;
}): AnalyzeMealResult {
  const lower = input.note.toLowerCase();
  const isFallback = Boolean(
    input.forceDemoFallback || lower.includes("timeout"),
  );

  let baseTitle = input.hasImage
    ? "Photo-Analyzed Chicken & Rice Plate"
    : "Chicken Rice Plate";
  let baseConfidence: AnalyzeMealResult["confidence"] = input.hasImage
    ? "high"
    : "medium";
  let items: AnalyzeMealResult["items"] = [
    {
      food_ref_id: "food-chicken-150",
      name: "Grilled Chicken Breast",
      portion_text: "180g",
      calories: 295,
      protein_g: 51,
      carbs_g: 0,
      fat_g: 6,
      sort_order: 0,
    },
    {
      food_ref_id: "food-rice-150",
      name: "Steamed Jasmine Rice",
      portion_text: "1 cup (150g)",
      calories: 195,
      protein_g: 4,
      carbs_g: 43,
      fat_g: 1,
      sort_order: 1,
    },
  ];

  if (lower.includes("pho")) {
    baseTitle = "Beef Pho Bowl";
    baseConfidence = "high";
    items = [
      {
        food_ref_id: "food-beef-pho",
        name: "Beef Pho (Pho Bo)",
        portion_text: "1 medium bowl",
        calories: 460,
        protein_g: 34,
        carbs_g: 56,
        fat_g: 11,
        sort_order: 0,
      },
    ];
  } else if (lower.includes("banh mi")) {
    baseTitle = "Grilled Chicken Banh Mi";
    baseConfidence = "medium";
    items = [
      {
        food_ref_id: null,
        name: "Grilled Chicken Banh Mi",
        portion_text: "1 sandwich",
        calories: 430,
        protein_g: 28,
        carbs_g: 52,
        fat_g: 12,
        sort_order: 0,
      },
    ];
  } else if (
    lower.includes("yogurt") ||
    lower.includes("oat") ||
    lower.includes("shake")
  ) {
    baseTitle = "High-Protein Yogurt & Shake";
    baseConfidence = "high";
    items = [
      {
        food_ref_id: "food-yogurt-banana",
        name: "Greek Yogurt + Banana",
        portion_text: "1 bowl",
        calories: 215,
        protein_g: 22,
        carbs_g: 28,
        fat_g: 2,
        sort_order: 0,
      },
      {
        food_ref_id: "food-whey-shake",
        name: "Whey Isolate Shake",
        portion_text: "1 scoop",
        calories: 120,
        protein_g: 26,
        carbs_g: 2,
        fat_g: 1,
        sort_order: 1,
      },
    ];
  } else if (lower.includes("egg")) {
    baseTitle = "Boiled Eggs & Rice Bowl";
    baseConfidence = "high";
    items = [
      {
        food_ref_id: "food-eggs-2",
        name: "Boiled Eggs",
        portion_text: "2 large",
        calories: 155,
        protein_g: 13,
        carbs_g: 1,
        fat_g: 11,
        sort_order: 0,
      },
      {
        food_ref_id: "food-rice-150",
        name: "Steamed Jasmine Rice",
        portion_text: "1 cup (150g)",
        calories: 195,
        protein_g: 4,
        carbs_g: 43,
        fat_g: 1,
        sort_order: 1,
      },
    ];
  }

  if (isFallback) {
    return {
      suggested_title: `${baseTitle} (Demo Fallback)`,
      confidence: "low",
      is_fallback: true,
      fallback_reason:
        "Demo Fallback active — scrub the portion slider to verify your macros.",
      items,
    };
  }

  return {
    suggested_title: baseTitle,
    confidence: baseConfidence,
    is_fallback: false,
    fallback_reason: null,
    items,
  };
}
