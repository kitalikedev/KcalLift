import type {
  ActivityLevel,
  Equipment,
  ExperienceLevel,
  Goal,
  MuscleGroup,
} from "@/types/api";

export const ACTIVITY_OPTIONS: ReadonlyArray<{
  value: ActivityLevel;
  label: string;
  detail: string;
}> = [
  { value: "sedentary", label: "Sedentary (1.2x)", detail: "Desk job, minimal daily movement" },
  { value: "light", label: "Light (1.375x)", detail: "Light activity 1–2 days/week" },
  { value: "moderate", label: "Moderate (1.55x)", detail: "Structured training 3–5 days/week" },
  { value: "active", label: "Active (1.725x)", detail: "Hard sessions 6–7 days/week" },
  { value: "very_active", label: "Very Active (1.9x)", detail: "Physical work + intense training" },
];

export const GOAL_OPTIONS: ReadonlyArray<{
  value: Goal;
  label: string;
  hint: string;
}> = [
  { value: "cut", label: "Fat Loss (-400 kcal)", hint: "Preserve lean mass" },
  { value: "maintain", label: "Maintain / Recomp", hint: "At maintenance TDEE" },
  { value: "bulk", label: "Lean Bulk (+250 kcal)", hint: "Controlled surplus" },
];

export const EQUIPMENT_OPTIONS: ReadonlyArray<{
  value: Equipment;
  label: string;
}> = [
  { value: "full_gym", label: "Full Gym" },
  { value: "home_dumbbell", label: "Home Dumbbell" },
  { value: "bodyweight", label: "Bodyweight" },
];

export const EXPERIENCE_OPTIONS: ReadonlyArray<{
  value: ExperienceLevel;
  label: string;
}> = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export const MUSCLE_GROUP_OPTIONS: ReadonlyArray<{
  value: MuscleGroup;
  label: string;
}> = [
  { value: "chest", label: "Chest" },
  { value: "back", label: "Back" },
  { value: "legs", label: "Legs" },
  { value: "shoulders", label: "Shoulders" },
  { value: "arms", label: "Arms" },
  { value: "core", label: "Core" },
];
