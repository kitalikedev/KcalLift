import { z } from "zod";
import {
  activityLevelSchema,
  equipmentSchema,
  experienceLevelSchema,
  goalSchema,
  sexSchema,
} from "./onboarding";

export const updateProfileSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(50),
  sex: sexSchema,
  age: z.number().int().min(14).max(90),
  height_cm: z.number().min(120).max(240),
  current_weight_kg: z.number().min(35).max(250),
  activity_level: activityLevelSchema,
  goal: goalSchema,
  experience_level: experienceLevelSchema,
  equipment: equipmentSchema,
  workout_days_per_week: z.number().int().min(2).max(6),
});

export const createWeightLogSchema = z.object({
  weight_kg: z
    .number({ error: "Enter your weight in kg." })
    .min(35, "Weight must be at least 35 kg.")
    .max(250, "Weight must be 250 kg or less."),
  logged_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format."),
  note: z.string().trim().max(120, "Note must be 120 characters or fewer.").default(""),
});

export const exerciseFilterSchema = z.object({
  q: z.string().trim().max(80).default(""),
  muscle_group: z
    .enum(["all", "chest", "back", "legs", "shoulders", "arms", "core"])
    .default("all"),
  equipment: equipmentSchema.or(z.literal("all")).default("all"),
  difficulty: experienceLevelSchema.or(z.literal("all")).default("all"),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateWeightLogInput = z.infer<typeof createWeightLogSchema>;
export type ExerciseFilterInput = z.infer<typeof exerciseFilterSchema>;
