export type PaginationMeta = {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
};

export type ApiMeta = {
  request_id: string;
  cache?: "HIT" | "MISS";
  pagination?: PaginationMeta;
};

export type ApiError = {
  code: string;
  message: string;
  fields?: Record<string, string>;
};

export type ApiEnvelope<T> =
  | {
      data: T;
      meta: ApiMeta;
      error: null;
    }
  | {
      data: null;
      meta: ApiMeta;
      error: ApiError;
    };

export type Sex = "male" | "female";
export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";
export type Goal = "cut" | "maintain" | "bulk";
export type ExperienceLevel = "beginner" | "intermediate" | "advanced";
export type Equipment = "full_gym" | "home_dumbbell" | "bodyweight";
export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type MealSource = "photo" | "note" | "hybrid" | "manual";
export type AiConfidence = "high" | "medium" | "low";
export type MuscleGroup =
  | "chest"
  | "back"
  | "legs"
  | "shoulders"
  | "arms"
  | "core";

export type AuthUser = {
  id: string;
  email: string;
  role: "user" | "admin";
  scopes: string[];
};

export type AuthSession = {
  user: AuthUser;
  access_token: string;
  refresh_token: string;
  csrf_token: string;
  onboarding_completed: boolean;
};

export type UserProfile = {
  user_id: string;
  display_name: string;
  sex: Sex;
  age: number;
  height_cm: number;
  current_weight_kg: number;
  activity_level: ActivityLevel;
  goal: Goal;
  experience_level: ExperienceLevel;
  equipment: Equipment;
  workout_days_per_week: number;
  bmr: number;
  tdee: number;
  target_calories: number;
  target_protein_g: number;
  target_carbs_g: number;
  target_fat_g: number;
  timezone: string;
  onboarding_completed: boolean;
  updated_at: string;
};

export type WeightLog = {
  id: string;
  user_id: string;
  weight_kg: number;
  logged_date: string;
  note: string;
  created_at: string;
};

export type FoodReference = {
  id: string;
  name: string;
  normalized_name: string;
  serving_unit: string;
  calories_per_serving: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  category: string;
};

export type MealItem = {
  id: string;
  food_ref_id: string | null;
  name: string;
  portion_text: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  sort_order: number;
};

export type MealLog = {
  id: string;
  user_id: string;
  logged_date: string;
  meal_type: MealType;
  title: string;
  source: MealSource;
  raw_note: string;
  image_url: string | null;
  image_key?: string | null;
  ai_confidence: AiConfidence;
  portion_multiplier: number;
  total_calories: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
  items: MealItem[];
  created_at: string;
  updated_at: string;
};

export type AnalyzeMealResult = {
  suggested_title: string;
  confidence: AiConfidence;
  is_fallback: boolean;
  fallback_reason: string | null;
  image_key?: string | null;
  items: Omit<MealItem, "id">[];
};

export type Exercise = {
  id: string;
  name: string;
  muscle_group: MuscleGroup;
  equipment: Equipment;
  difficulty: ExperienceLevel;
  default_sets: number;
  default_reps: string;
  rest_sec: number;
  cue: string;
};

export type WorkoutProgramExercise = {
  id: string;
  program_id: string;
  exercise_id: string;
  day_index: number;
  session_title: string;
  session_focus: string;
  sets: number;
  reps: string;
  rest_sec: number;
  sort_order: number;
  exercise: Exercise;
};

export type WorkoutProgram = {
  id: string;
  name: string;
  goal: Goal;
  experience_level: ExperienceLevel;
  equipment: Equipment;
  days_per_week: number;
  summary: string;
  match_score: number;
  sessions: WorkoutProgramExercise[];
};

export type WorkoutCompletion = {
  id: string;
  user_id: string;
  program_id: string;
  session_day_index: number;
  week_start_date: string;
  completed_at: string;
};

export type WorkoutRecommendation = {
  program: WorkoutProgram;
  completions: WorkoutCompletion[];
  completed_this_week: number;
  target_days_per_week: number;
};

export type DailyTrendPoint = {
  date: string;
  label: string;
  calories: number;
  target: number;
};

export type DashboardSummary = {
  date: string;
  consumed_calories: number;
  consumed_protein_g: number;
  consumed_carbs_g: number;
  consumed_fat_g: number;
  target_calories: number;
  target_protein_g: number;
  target_carbs_g: number;
  target_fat_g: number;
  remaining_calories: number;
  training_context: {
    is_training_day: boolean;
    session_title: string | null;
    completed_today: boolean;
    program_id: string;
  };
  daily_insight: {
    headline: string;
    detail: string;
    suggestions: FoodReference[];
  };
  seven_day_trend: DailyTrendPoint[];
};
