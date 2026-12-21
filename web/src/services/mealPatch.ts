import type { CreateMealInput } from "@/lib/validators";
import type { MealLog } from "@/types/api";

export function buildMealTitleOrPortionPatch(
  meal: MealLog,
  title: string,
  portionMultiplier: number,
): CreateMealInput {
  const baseScale = meal.portion_multiplier > 0 ? meal.portion_multiplier : 1;
  return {
    logged_date: meal.logged_date,
    meal_type: meal.meal_type,
    title,
    source: meal.source,
    raw_note: meal.raw_note,
    image_url: meal.image_url,
    image_key: meal.image_key ?? null,
    ai_confidence: meal.ai_confidence,
    portion_multiplier: portionMultiplier,
    items: meal.items.map((item, idx) => ({
      food_ref_id: item.food_ref_id,
      name: item.name,
      portion_text: item.portion_text,
      calories: Math.round(item.calories / baseScale),
      protein_g: Math.round((item.protein_g / baseScale) * 10) / 10,
      carbs_g: Math.round((item.carbs_g / baseScale) * 10) / 10,
      fat_g: Math.round((item.fat_g / baseScale) * 10) / 10,
      sort_order: idx,
    })),
  };
}
