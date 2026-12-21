import { z } from "zod";

export const mealTypeSchema = z.enum(["breakfast", "lunch", "dinner", "snack"]);
export const mealSourceSchema = z.enum(["photo", "note", "hybrid", "manual"]);

export const mealItemSchema = z.object({
  food_ref_id: z.string().nullable().default(null),
  name: z
    .string()
    .trim()
    .min(1, "Item name is required.")
    .max(80, "Item name must be 80 characters or fewer."),
  portion_text: z
    .string()
    .trim()
    .min(1, "Portion description is required.")
    .max(50, "Portion text is too long."),
  calories: z.number().min(0, "Calories cannot be negative.").max(5000),
  protein_g: z.number().min(0, "Protein cannot be negative.").max(400),
  carbs_g: z.number().min(0, "Carbs cannot be negative.").max(600),
  fat_g: z.number().min(0, "Fat cannot be negative.").max(300),
  sort_order: z.number().int().nonnegative().default(0),
});

export const createMealSchema = z.object({
  logged_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format."),
  meal_type: mealTypeSchema,
  title: z
    .string()
    .trim()
    .min(1, "Meal title is required.")
    .max(100, "Meal title is too long."),
  source: mealSourceSchema,
  raw_note: z.string().trim().max(500, "Note must be 500 characters or fewer."),
  image_url: z.string().nullable().default(null),
  image_key: z.string().nullable().optional(),
  ai_confidence: z.enum(["high", "medium", "low"]).default("high"),
  portion_multiplier: z.number().min(0.25).max(2.5),
  items: z
    .array(mealItemSchema)
    .min(1, "Add at least one food item before saving."),
});

export const analyzeMealInputSchema = z
  .object({
    note: z.string().trim().max(500, "Note must be 500 characters or fewer."),
    hasImage: z.boolean(),
  })
  .refine((val) => val.hasImage || val.note.length >= 2, {
    message: "Upload a meal photo or enter at least 2 characters in Quick Note.",
    path: ["note"],
  });

export const mealFilterSchema = z.object({
  q: z.string().trim().max(80).optional(),
  meal_type: mealTypeSchema.or(z.literal("all")).default("all"),
  min_cal: z.number().int().nonnegative().optional(),
  max_cal: z.number().int().positive().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export type MealItemInput = z.infer<typeof mealItemSchema>;
export type CreateMealInput = z.infer<typeof createMealSchema>;
export type MealFilterInput = z.infer<typeof mealFilterSchema>;
