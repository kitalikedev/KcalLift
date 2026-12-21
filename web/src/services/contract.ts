import type {
  CreateMealInput,
  CreateWeightLogInput,
  ExerciseFilterInput,
  LoginInput,
  MealFilterInput,
  OnboardingPayloadInput,
  SignupInput,
  UpdateProfileInput,
} from "@/lib/validators";
import type {
  ActivityLevel,
  AnalyzeMealResult,
  ApiEnvelope,
  AuthSession,
  DashboardSummary,
  Exercise,
  Goal,
  MealLog,
  Sex,
  UserProfile,
  WeightLog,
  WorkoutCompletion,
  WorkoutRecommendation,
} from "@/types/api";

export type TargetPreviewInput = {
  sex: Sex;
  age: number;
  height_cm: number;
  current_weight_kg: number;
  activity_level: ActivityLevel;
  goal: Goal;
};

export type TargetPreviewResult = {
  bmr: number;
  tdee: number;
  target_calories: number;
  target_protein_g: number;
  target_carbs_g: number;
  target_fat_g: number;
};

export type AnalyzeMealRequest = {
  note: string;
  hasImage: boolean;
  imageBlob?: Blob;
  forceDemoFallback?: boolean;
};

export interface KcalLiftApi {
  auth: {
    login(input: LoginInput): Promise<ApiEnvelope<AuthSession>>;
    loginDemo(): Promise<ApiEnvelope<AuthSession>>;
    signup(input: SignupInput): Promise<ApiEnvelope<AuthSession>>;
    logout(): Promise<ApiEnvelope<{ logged_out: boolean }>>;
  };
  profile: {
    get(): Promise<ApiEnvelope<UserProfile>>;
    previewTargets(input: TargetPreviewInput): Promise<ApiEnvelope<TargetPreviewResult>>;
    completeOnboarding(input: OnboardingPayloadInput): Promise<ApiEnvelope<UserProfile>>;
    update(input: UpdateProfileInput): Promise<ApiEnvelope<UserProfile>>;
    listWeights(): Promise<ApiEnvelope<WeightLog[]>>;
    logWeight(input: CreateWeightLogInput): Promise<ApiEnvelope<WeightLog>>;
  };
  dashboard: {
    getSummary(date?: string): Promise<ApiEnvelope<DashboardSummary>>;
  };
  meals: {
    list(filters?: Partial<MealFilterInput>): Promise<ApiEnvelope<MealLog[]>>;
    create(input: CreateMealInput): Promise<ApiEnvelope<MealLog>>;
    update(id: string, patch: Partial<CreateMealInput>): Promise<ApiEnvelope<MealLog>>;
    updateTitleOrPortion(
      meal: MealLog,
      title: string,
      portionMultiplier: number,
    ): Promise<ApiEnvelope<MealLog>>;
    remove(id: string): Promise<ApiEnvelope<{ deleted_id: string }>>;
    analyzeMeal(input: AnalyzeMealRequest): Promise<ApiEnvelope<AnalyzeMealResult>>;
  };
  workouts: {
    getRecommendation(): Promise<ApiEnvelope<WorkoutRecommendation>>;
    listExercises(filters?: Partial<ExerciseFilterInput>): Promise<ApiEnvelope<Exercise[]>>;
    toggleCompletion(
      programId: string,
      dayIndex: number,
    ): Promise<ApiEnvelope<WorkoutCompletion | { removed: true }>>;
  };
}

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
