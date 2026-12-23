import { formatIsoDate, getWeekStartIso } from "@/lib/date";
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
  AnalyzeMealResult,
  ApiEnvelope,
  AuthSession,
  DashboardSummary,
  Exercise,
  MealLog,
  UserProfile,
  WeightLog,
  WorkoutCompletion,
  WorkoutRecommendation,
} from "@/types/api";
import {
  type AnalyzeMealRequest,
  type KcalLiftApi,
} from "../contract";
import { buildMealTitleOrPortionPatch } from "../mealPatch";
import {
  readRefreshToken,
  writeAccessToken,
  writeRefreshToken,
  type OpenApiClient,
} from "./client";

type BackendDashboardSummary = Omit<
  DashboardSummary,
  "seven_day_trend" | "training_context"
> & {
  training_context: {
    is_training_day: boolean;
    session_title: string | null;
    completed_today: boolean;
    program_id?: string;
    program_name?: string;
  };
  seven_day_trend: Array<{
    date: string;
    label: string;
    calories: number;
    target?: number;
  }>;
};

type BackendWeightLogResult = {
  weight_log: WeightLog;
  profile: UserProfile;
};

function persistSessionTokens(
  res: ApiEnvelope<AuthSession>,
  defaultOnboardingCompleted = true,
): ApiEnvelope<AuthSession> {
  if (!res.error && res.data) {
    writeAccessToken(res.data.access_token);
    writeRefreshToken(res.data.refresh_token);
    return {
      ...res,
      data: {
        ...res.data,
        csrf_token: res.data.csrf_token ?? "",
        onboarding_completed:
          res.data.onboarding_completed ?? defaultOnboardingCompleted,
      },
    };
  }
  return res;
}

function toSaveMealPayload(input: CreateMealInput) {
  return {
    logged_date: input.logged_date,
    meal_type: input.meal_type,
    title: input.title,
    source: input.source,
    raw_note: input.raw_note,
    image_key: input.image_key ?? null,
    ai_confidence: input.ai_confidence,
    portion_multiplier: input.portion_multiplier,
    items: input.items,
  };
}

export type LiveOpenApiAdapter = {
  auth: Omit<KcalLiftApi["auth"], "loginDemo">;
  profile: Omit<KcalLiftApi["profile"], "previewTargets">;
  dashboard: KcalLiftApi["dashboard"];
  meals: KcalLiftApi["meals"];
  workouts: KcalLiftApi["workouts"];
};

const AI_ANALYZE_TIMEOUT_MS = 25000;

export function createLiveOpenApiAdapter(client: OpenApiClient): LiveOpenApiAdapter {
  return {
    auth: {
      async login(input: LoginInput) {
        const res = await client.post<AuthSession>("/auth/login", input);
        return persistSessionTokens(res, true);
      },
      async signup(input: SignupInput) {
        const res = await client.post<AuthSession>("/auth/register", {
          email: input.email,
          password: input.password,
        });
        return persistSessionTokens(res, false);
      },
      async logout() {
        const refreshToken = readRefreshToken();
        try {
          if (refreshToken) {
            return await client.post<{ logged_out: boolean }>("/auth/logout", {
              refresh_token: refreshToken,
            });
          }
          return {
            data: { logged_out: true },
            meta: { request_id: "req_logout_local" },
            error: null,
          };
        } finally {
          writeAccessToken(null);
          writeRefreshToken(null);
        }
      },
    },

    profile: {
      get: () => client.get<UserProfile>("/profile"),
      completeOnboarding: (input: OnboardingPayloadInput) =>
        client.put<UserProfile>("/profile", {
          ...input,
          onboarding_completed: true,
        }),
      update: (input: UpdateProfileInput) =>
        client.put<UserProfile>("/profile", {
          ...input,
          onboarding_completed: true,
        }),
      listWeights: () => client.get<WeightLog[]>("/weights"),
      async logWeight(input: CreateWeightLogInput): Promise<ApiEnvelope<WeightLog>> {
        const res = await client.post<BackendWeightLogResult>("/weights", input);
        if (res.error) {
          return res;
        }
        return {
          data: res.data.weight_log,
          meta: res.meta,
          error: null,
        };
      },
    },

    dashboard: {
      async getSummary(
        date: string = formatIsoDate(),
      ): Promise<ApiEnvelope<DashboardSummary>> {
        const res = await client.get<BackendDashboardSummary>(
          `/dashboard/summary?date=${encodeURIComponent(date)}`,
        );
        if (res.error) {
          return res;
        }
        const raw = res.data;
        return {
          data: {
            ...raw,
            training_context: {
              is_training_day: raw.training_context.is_training_day,
              session_title: raw.training_context.session_title,
              completed_today: raw.training_context.completed_today,
              program_id:
                raw.training_context.program_id ??
                raw.training_context.program_name ??
                "",
            },
            seven_day_trend: raw.seven_day_trend.map((point) => ({
              ...point,
              target: point.target ?? raw.target_calories,
            })),
          },
          meta: res.meta,
          error: null,
        };
      },
    },

    meals: {
      list(filters?: Partial<MealFilterInput>) {
        const params = new URLSearchParams();
        if (filters?.q) params.set("q", filters.q);
        if (filters?.meal_type && filters.meal_type !== "all") {
          params.set("meal_type", filters.meal_type);
        }
        if (filters?.from) params.set("from", filters.from);
        if (filters?.to) params.set("to", filters.to);
        if (filters?.min_cal !== undefined) {
          params.set("min_cal", String(filters.min_cal));
        }
        if (filters?.max_cal !== undefined) {
          params.set("max_cal", String(filters.max_cal));
        }
        const qs = params.toString();
        return client.get<MealLog[]>(`/meals${qs ? `?${qs}` : ""}`);
      },
      create: (input: CreateMealInput) =>
        client.post<MealLog>("/meals", toSaveMealPayload(input)),
      updateTitleOrPortion: (meal, title, portionMultiplier) =>
        client.put<MealLog>(
          `/meals/${encodeURIComponent(meal.id)}`,
          toSaveMealPayload(
            buildMealTitleOrPortionPatch(meal, title, portionMultiplier),
          ),
        ),
      async remove(id: string): Promise<ApiEnvelope<{ deleted_id: string }>> {
        const res = await client.del<{ deleted: boolean; id: string }>(
          `/meals/${encodeURIComponent(id)}`,
        );
        if (res.error) {
          return res;
        }
        return {
          data: { deleted_id: res.data.id },
          meta: res.meta,
          error: null,
        };
      },
      analyzeMeal(input: AnalyzeMealRequest) {
        if (input.imageBlob) {
          const form = new FormData();
          form.append("image", input.imageBlob, "meal.webp");
          if (input.note) form.append("note", input.note);
          if (input.forceDemoFallback) form.append("force_fallback", "true");
          return client.postForm<AnalyzeMealResult>("/ai/analyze-meal", form, {
            timeoutMs: AI_ANALYZE_TIMEOUT_MS,
          });
        }
        return client.post<AnalyzeMealResult>(
          "/ai/analyze-meal",
          {
            note: input.note,
            force_fallback: Boolean(input.forceDemoFallback),
          },
          { timeoutMs: AI_ANALYZE_TIMEOUT_MS },
        );
      },
    },

    workouts: {
      getRecommendation: () =>
        client.get<WorkoutRecommendation>("/workouts/recommendations"),
      listExercises(filters?: Partial<ExerciseFilterInput>) {
        const params = new URLSearchParams();
        if (filters?.q) params.set("q", filters.q);
        if (filters?.muscle_group && filters.muscle_group !== "all") {
          params.set("muscle_group", filters.muscle_group);
        }
        if (filters?.equipment && filters.equipment !== "all") {
          params.set("equipment", filters.equipment);
        }
        if (filters?.difficulty && filters.difficulty !== "all") {
          params.set("difficulty", filters.difficulty);
        }
        const qs = params.toString();
        return client.get<Exercise[]>(`/workouts/exercises${qs ? `?${qs}` : ""}`);
      },
      async toggleCompletion(
        programId: string,
        dayIndex: number,
      ): Promise<ApiEnvelope<WorkoutCompletion | { removed: true }>> {
        const weekStart = getWeekStartIso();
        const existingRes = await client.get<WorkoutCompletion[]>(
          `/workouts/completions?week_start=${encodeURIComponent(weekStart)}`,
        );
        if (existingRes.error) {
          return existingRes;
        }
        const existing = existingRes.data.find(
          (c) => c.program_id === programId && c.session_day_index === dayIndex,
        );
        if (existing) {
          const delRes = await client.del<{ deleted: boolean; id: string }>(
            `/workouts/completions/${encodeURIComponent(existing.id)}`,
          );
          if (delRes.error) {
            return delRes;
          }
          return { data: { removed: true }, meta: delRes.meta, error: null };
        }
        return client.post<WorkoutCompletion>("/workouts/completions", {
          program_id: programId,
          session_day_index: dayIndex,
          week_start_date: weekStart,
        });
      },
    },
  };
}
