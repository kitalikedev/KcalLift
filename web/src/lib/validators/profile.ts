import { z } from "zod";
import { onboardingStep1Schema, onboardingStep2Schema } from "./onboarding";

export const updateProfileSchema = onboardingStep1Schema.merge(
  onboardingStep2Schema,
);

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

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateWeightLogInput = z.infer<typeof createWeightLogSchema>;
