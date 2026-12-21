import { z } from "zod";
import { equipmentSchema, experienceLevelSchema } from "./onboarding";

export const exerciseFilterSchema = z.object({
  q: z.string().trim().max(80).default(""),
  muscle_group: z
    .enum(["all", "chest", "back", "legs", "shoulders", "arms", "core"])
    .default("all"),
  equipment: equipmentSchema.or(z.literal("all")).default("all"),
  difficulty: experienceLevelSchema.or(z.literal("all")).default("all"),
});

export type ExerciseFilterInput = z.infer<typeof exerciseFilterSchema>;
