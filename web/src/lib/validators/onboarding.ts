import { z } from "zod";

export const sexSchema = z.enum(["male", "female"]);
export const activityLevelSchema = z.enum([
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
]);
export const goalSchema = z.enum(["cut", "maintain", "bulk"]);
export const experienceLevelSchema = z.enum([
  "beginner",
  "intermediate",
  "advanced",
]);
export const equipmentSchema = z.enum([
  "full_gym",
  "home_dumbbell",
  "bodyweight",
]);

export const onboardingStep1Schema = z.object({
  display_name: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(50, "Display name must be 50 characters or fewer."),
  sex: sexSchema,
  age: z
    .number({ error: "Enter a valid age." })
    .int("Age must be a whole number.")
    .min(14, "Minimum supported age is 14.")
    .max(90, "Maximum supported age is 90."),
  height_cm: z
    .number({ error: "Enter height in cm." })
    .min(120, "Height must be at least 120 cm.")
    .max(240, "Height must be 240 cm or less."),
  current_weight_kg: z
    .number({ error: "Enter weight in kg." })
    .min(35, "Weight must be at least 35 kg.")
    .max(250, "Weight must be 250 kg or less."),
});

export const onboardingStep2Schema = z.object({
  activity_level: activityLevelSchema,
  goal: goalSchema,
  experience_level: experienceLevelSchema,
  equipment: equipmentSchema,
  workout_days_per_week: z
    .number({ error: "Select weekly training days." })
    .int()
    .min(2, "Minimum 2 training days per week.")
    .max(6, "Maximum 6 training days per week."),
});

export const onboardingStep3Schema = z.object({
  target_calories: z
    .number({ error: "Enter target calories." })
    .int()
    .min(1100, "Target calories must be at least 1,100 kcal.")
    .max(6000, "Target calories must be 6,000 kcal or less."),
  target_protein_g: z.number().int().min(40).max(400),
  target_carbs_g: z.number().int().min(20).max(800),
  target_fat_g: z.number().int().min(20).max(250),
});

export const onboardingPayloadSchema = onboardingStep1Schema
  .merge(onboardingStep2Schema)
  .merge(onboardingStep3Schema);

export type OnboardingStep1Input = z.infer<typeof onboardingStep1Schema>;
export type OnboardingStep2Input = z.infer<typeof onboardingStep2Schema>;
export type OnboardingStep3Input = z.infer<typeof onboardingStep3Schema>;
export type OnboardingPayloadInput = z.infer<typeof onboardingPayloadSchema>;
