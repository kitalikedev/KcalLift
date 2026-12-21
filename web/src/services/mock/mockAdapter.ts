import type {
  ActivityLevel,
  AnalyzeMealResult,
  ApiEnvelope,
  ApiMeta,
  AuthSession,
  DashboardSummary,
  Exercise,
  Goal,
  MealLog,
  Sex,
  UserProfile,
  WeightLog,
  WorkoutCompletion,
  WorkoutProgram,
  WorkoutRecommendation,
} from "@/types/api";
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
import { formatIsoDate, getOffsetIsoDate, getWeekStartIso } from "@/lib/date";
import {
  DEMO_USER_ID,
  SEED_EXERCISES,
  SEED_FOOD_REFERENCES,
  SEED_PROFILE,
  SEED_WORKOUT_PROGRAMS,
  buildSeedCompletions,
  buildSeedMeals,
  buildSeedWeightLogs,
} from "./seed";

const STORE_KEY = "kcallift_mock_store_v3";

type MockUserRecord = {
  id: string;
  email: string;
  password: string;
  role: "user" | "admin";
  scopes: string[];
};

type MockStoreState = {
  users: MockUserRecord[];
  session: AuthSession | null;
  profile: UserProfile;
  meals: MealLog[];
  weights: WeightLog[];
  completions: WorkoutCompletion[];
};

let memoryStore: MockStoreState | null = null;
let requestCounter = 1;

function nextMeta(extra?: Partial<ApiMeta>): ApiMeta {
  const id = `req_mock_${String(requestCounter++).padStart(4, "0")}`;
  return {
    request_id: id,
    cache: "MISS",
    ...extra,
  };
}

function ok<T>(data: T, meta?: Partial<ApiMeta>): ApiEnvelope<T> {
  return {
    data,
    meta: nextMeta(meta),
    error: null,
  };
}

function fail<T>(
  code: string,
  message: string,
  fields?: Record<string, string>,
): ApiEnvelope<T> {
  return {
    data: null,
    meta: nextMeta(),
    error: { code, message, fields },
  };
}

function createInitialStore(): MockStoreState {
  return {
    users: [
      {
        id: DEMO_USER_ID,
        email: "alex@kcallift.app",
        password: "DemoPass123!",
        role: "user",
        scopes: [
          "read:profile",
          "write:profile",
          "read:meals",
          "write:meals",
          "ai:analyze",
          "read:workouts",
          "write:workouts",
        ],
      },
    ],
    session: {
      user: {
        id: DEMO_USER_ID,
        email: "alex@kcallift.app",
        role: "user",
        scopes: [
          "read:profile",
          "write:profile",
          "read:meals",
          "write:meals",
          "ai:analyze",
          "read:workouts",
          "write:workouts",
        ],
      },
      access_token: "mock.jwt.access.token",
      refresh_token: "mock.jwt.refresh.token",
      csrf_token: "mock_csrf_token_v1",
      onboarding_completed: true,
    },
    profile: { ...SEED_PROFILE },
    meals: buildSeedMeals(),
    weights: buildSeedWeightLogs(),
    completions: buildSeedCompletions(),
  };
}

function readStore(): MockStoreState {
  if (typeof window === "undefined") {
    if (!memoryStore) {
      memoryStore = createInitialStore();
    }
    return memoryStore;
  }

  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) {
      const initial = createInitialStore();
      window.localStorage.setItem(STORE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as MockStoreState;
    const today = formatIsoDate();
    const onlySeedMeals =
      parsed.meals.length > 0 &&
      parsed.meals.every((m) => m.id.startsWith("meal-seed-"));
    if (onlySeedMeals && parsed.meals[0]?.logged_date !== today) {
      const refreshed: MockStoreState = {
        ...parsed,
        meals: buildSeedMeals(today),
        weights: parsed.weights.every((w) => w.id.startsWith("wl-"))
          ? buildSeedWeightLogs()
          : parsed.weights,
        completions: parsed.completions.every((c) => c.id.startsWith("wc-"))
          ? buildSeedCompletions()
          : parsed.completions,
      };
      window.localStorage.setItem(STORE_KEY, JSON.stringify(refreshed));
      return refreshed;
    }
    return parsed;
  } catch {
    if (!memoryStore) {
      memoryStore = createInitialStore();
    }
    return memoryStore;
  }
}

function writeStore(next: MockStoreState): void {
  memoryStore = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota exceptions cleanly.
    }
  }
}

export function resetMockStore(): void {
  const initial = createInitialStore();
  writeStore(initial);
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const GOAL_DELTA_KCAL: Record<Goal, number> = {
  cut: -400,
  maintain: 0,
  bulk: 250,
};

function computeAuthoritativeTargets(input: {
  sex: Sex;
  age: number;
  height_cm: number;
  current_weight_kg: number;
  activity_level: ActivityLevel;
  goal: Goal;
}) {
  const sexOffset = input.sex === "male" ? 5 : -161;
  const bmr = Math.round(
    10 * input.current_weight_kg + 6.25 * input.height_cm - 5 * input.age + sexOffset,
  );
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[input.activity_level]);
  const target_calories = Math.max(1200, tdee + GOAL_DELTA_KCAL[input.goal]);
  const proteinPerKg = input.goal === "cut" ? 2.2 : input.goal === "maintain" ? 2.0 : 1.9;
  const target_protein_g = Math.round(input.current_weight_kg * proteinPerKg);
  const target_fat_g = Math.round((target_calories * 0.27) / 9);
  const remainingCals = Math.max(
    80,
    target_calories - target_protein_g * 4 - target_fat_g * 9,
  );
  const target_carbs_g = Math.round(remainingCals / 4);

  return {
    bmr,
    tdee,
    target_calories,
    target_protein_g,
    target_carbs_g,
    target_fat_g,
  };
}

function scoreProgramForProfile(
  program: WorkoutProgram,
  profile: UserProfile,
): number {
  let score = 60;
  if (program.equipment === profile.equipment) score += 20;
  if (program.goal === profile.goal) score += 10;
  if (program.experience_level === profile.experience_level) score += 6;
  const dayDiff = Math.abs(program.days_per_week - profile.workout_days_per_week);
  score += Math.max(0, 4 - dayDiff * 2);
  return Math.min(99, score);
}

function selectRecommendedProgram(profile: UserProfile): WorkoutProgram {
  const scored = SEED_WORKOUT_PROGRAMS.map((prog) => ({
    ...prog,
    match_score: scoreProgramForProfile(prog, profile),
  })).sort((a, b) => b.match_score - a.match_score);
  return scored[0];
}

async function simulateDelay(ms = 60): Promise<void> {
  if (process.env.NODE_ENV === "test") {
    return;
  }
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export const mockAdapter = {
  auth: {
    async login(input: LoginInput): Promise<ApiEnvelope<AuthSession>> {
      await simulateDelay();
      const store = readStore();
      const user = store.users.find(
        (u) => u.email.toLowerCase() === input.email.toLowerCase(),
      );
      if (!user || user.password !== input.password) {
        return fail("INVALID_CREDENTIALS", "Invalid email or password.", {
          email: "Check your email address.",
          password: "Incorrect password for this account.",
        });
      }
      const session: AuthSession = {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          scopes: user.scopes,
        },
        access_token: `mock.jwt.access.${user.id}`,
        refresh_token: `mock.jwt.refresh.${user.id}`,
        csrf_token: `csrf_${Date.now()}`,
        onboarding_completed: store.profile.onboarding_completed,
      };
      writeStore({ ...store, session });
      return ok(session);
    },

    async loginDemo(): Promise<ApiEnvelope<AuthSession>> {
      await simulateDelay();
      const initial = createInitialStore();
      writeStore(initial);
      return ok(initial.session!);
    },

    async signup(input: SignupInput): Promise<ApiEnvelope<AuthSession>> {
      await simulateDelay();
      const store = readStore();
      const exists = store.users.some(
        (u) => u.email.toLowerCase() === input.email.toLowerCase(),
      );
      if (exists) {
        return fail("EMAIL_TAKEN", "An account with this email already exists.", {
          email: "This email is already registered.",
        });
      }

      const newUserId = `user-${Date.now()}`;
      const scopes = [
        "read:profile",
        "write:profile",
        "read:meals",
        "write:meals",
        "ai:analyze",
        "read:workouts",
        "write:workouts",
      ];
      const newUser: MockUserRecord = {
        id: newUserId,
        email: input.email.trim(),
        password: input.password,
        role: "user",
        scopes,
      };
      const nextProfile: UserProfile = {
        ...store.profile,
        user_id: newUserId,
        display_name: input.display_name.trim(),
        onboarding_completed: false,
        updated_at: new Date().toISOString(),
      };
      const session: AuthSession = {
        user: {
          id: newUserId,
          email: newUser.email,
          role: "user",
          scopes,
        },
        access_token: `mock.jwt.access.${newUserId}`,
        refresh_token: `mock.jwt.refresh.${newUserId}`,
        csrf_token: `csrf_${Date.now()}`,
        onboarding_completed: false,
      };
      writeStore({
        ...store,
        users: [...store.users, newUser],
        session,
        profile: nextProfile,
      });
      return ok(session);
    },

    async logout(): Promise<ApiEnvelope<{ logged_out: boolean }>> {
      await simulateDelay(30);
      const store = readStore();
      writeStore({ ...store, session: null });
      return ok({ logged_out: true });
    },

    async getSession(): Promise<ApiEnvelope<AuthSession | null>> {
      const store = readStore();
      return ok(store.session, { cache: "HIT" });
    },
  },

  profile: {
    async get(): Promise<ApiEnvelope<UserProfile>> {
      await simulateDelay(40);
      const store = readStore();
      return ok(store.profile, { cache: "HIT" });
    },

    async previewTargets(input: {
      sex: Sex;
      age: number;
      height_cm: number;
      current_weight_kg: number;
      activity_level: ActivityLevel;
      goal: Goal;
    }): Promise<
      ApiEnvelope<{
        bmr: number;
        tdee: number;
        target_calories: number;
        target_protein_g: number;
        target_carbs_g: number;
        target_fat_g: number;
      }>
    > {
      await simulateDelay(30);
      return ok(computeAuthoritativeTargets(input));
    },

    async completeOnboarding(
      input: OnboardingPayloadInput,
    ): Promise<ApiEnvelope<UserProfile>> {
      await simulateDelay();
      const store = readStore();
      const computed = computeAuthoritativeTargets(input);
      const updated: UserProfile = {
        ...store.profile,
        display_name: input.display_name.trim(),
        sex: input.sex,
        age: input.age,
        height_cm: input.height_cm,
        current_weight_kg: input.current_weight_kg,
        activity_level: input.activity_level,
        goal: input.goal,
        experience_level: input.experience_level,
        equipment: input.equipment,
        workout_days_per_week: input.workout_days_per_week,
        bmr: computed.bmr,
        tdee: computed.tdee,
        target_calories: input.target_calories,
        target_protein_g: input.target_protein_g,
        target_carbs_g: input.target_carbs_g,
        target_fat_g: input.target_fat_g,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      };
      const nextSession = store.session
        ? { ...store.session, onboarding_completed: true }
        : null;
      writeStore({ ...store, profile: updated, session: nextSession });
      return ok(updated);
    },

    async update(input: UpdateProfileInput): Promise<ApiEnvelope<UserProfile>> {
      await simulateDelay();
      const store = readStore();
      const computed = computeAuthoritativeTargets(input);
      const updated: UserProfile = {
        ...store.profile,
        ...input,
        display_name: input.display_name.trim(),
        ...computed,
        updated_at: new Date().toISOString(),
      };
      writeStore({ ...store, profile: updated });
      return ok(updated);
    },

    async listWeights(): Promise<ApiEnvelope<WeightLog[]>> {
      await simulateDelay(40);
      const store = readStore();
      const sorted = [...store.weights].sort((a, b) =>
        b.logged_date.localeCompare(a.logged_date),
      );
      return ok(sorted);
    },

    async logWeight(input: CreateWeightLogInput): Promise<ApiEnvelope<WeightLog>> {
      await simulateDelay();
      const store = readStore();
      const existingIndex = store.weights.findIndex(
        (w) => w.logged_date === input.logged_date,
      );
      const entry: WeightLog = {
        id: existingIndex >= 0 ? store.weights[existingIndex].id : `wl-${Date.now()}`,
        user_id: store.profile.user_id,
        weight_kg: input.weight_kg,
        logged_date: input.logged_date,
        note: input.note.trim(),
        created_at: new Date().toISOString(),
      };
      const nextWeights =
        existingIndex >= 0
          ? store.weights.map((w, i) => (i === existingIndex ? entry : w))
          : [entry, ...store.weights];

      const computed = computeAuthoritativeTargets({
        ...store.profile,
        current_weight_kg: input.weight_kg,
      });
      const updatedProfile: UserProfile = {
        ...store.profile,
        current_weight_kg: input.weight_kg,
        ...computed,
        updated_at: new Date().toISOString(),
      };
      writeStore({
        ...store,
        weights: nextWeights,
        profile: updatedProfile,
      });
      return ok(entry);
    },
  },

  dashboard: {
    async getSummary(
      date: string = formatIsoDate(),
    ): Promise<ApiEnvelope<DashboardSummary>> {
      await simulateDelay(50);
      const store = readStore();
      const dayMeals = store.meals.filter((m) => m.logged_date === date);

      const consumed_calories = dayMeals.reduce((acc, m) => acc + m.total_calories, 0);
      const consumed_protein_g = Math.round(
        dayMeals.reduce((acc, m) => acc + m.total_protein_g, 0),
      );
      const consumed_carbs_g = Math.round(
        dayMeals.reduce((acc, m) => acc + m.total_carbs_g, 0),
      );
      const consumed_fat_g = Math.round(
        dayMeals.reduce((acc, m) => acc + m.total_fat_g, 0),
      );

      const remaining_calories = store.profile.target_calories - consumed_calories;
      const proteinRemaining = Math.max(
        0,
        store.profile.target_protein_g - consumed_protein_g,
      );

      const program = selectRecommendedProgram(store.profile);
      const weekStart = getWeekStartIso();
      const completedCount = store.completions.filter(
        (c) => c.program_id === program.id && c.week_start_date === weekStart,
      ).length;

      const daySessions = program.sessions.reduce<Map<number, string>>((map, s) => {
        if (!map.has(s.day_index)) {
          map.set(s.day_index, s.session_title);
        }
        return map;
      }, new Map());

      const nextDayIndex =
        Array.from(daySessions.keys()).find(
          (idx) =>
            !store.completions.some(
              (c) =>
                c.program_id === program.id &&
                c.week_start_date === weekStart &&
                c.session_day_index === idx,
            ),
        ) ?? 1;

      const completedToday = store.completions.some(
        (c) =>
          c.program_id === program.id &&
          c.week_start_date === weekStart &&
          c.completed_at.startsWith(date),
      );

      const isTrainingDay = completedCount < program.days_per_week;
      const sessionTitle = daySessions.get(nextDayIndex) ?? program.name;
      const proteinSuggestions = SEED_FOOD_REFERENCES.filter((f) => f.protein_g >= 20).slice(
        0,
        2,
      );

      const headline = isTrainingDay
        ? `Training Day \u2022 ${sessionTitle}`
        : "Rest & Recovery Day";
      const detail =
        proteinRemaining > 0
          ? `${proteinRemaining}g Protein remaining today. Quick add: ${proteinSuggestions.map((s) => s.name).join(" or ")}.`
          : `Daily protein target hit (${consumed_protein_g}g). Keep hydration steady and stay within ${Math.max(0, remaining_calories)} kcal.`;

      const seven_day_trend = Array.from({ length: 7 }, (_, idx) => {
        const offset = idx - 6;
        const pointDate = getOffsetIsoDate(offset);
        const mealsForDay = store.meals.filter((m) => m.logged_date === pointDate);
        const sumForDay = mealsForDay.reduce((acc, m) => acc + m.total_calories, 0);
        const d = new Date(`${pointDate}T00:00:00`);
        const label = d.toLocaleDateString("en-US", { weekday: "short" });
        const fallbackBaseline = Math.max(
          1450,
          store.profile.target_calories - ((Math.abs(offset) * 110) % 340),
        );
        return {
          date: pointDate,
          label,
          calories: mealsForDay.length > 0 ? sumForDay : fallbackBaseline,
          target: store.profile.target_calories,
        };
      });

      return ok({
        date,
        consumed_calories,
        consumed_protein_g,
        consumed_carbs_g,
        consumed_fat_g,
        target_calories: store.profile.target_calories,
        target_protein_g: store.profile.target_protein_g,
        target_carbs_g: store.profile.target_carbs_g,
        target_fat_g: store.profile.target_fat_g,
        remaining_calories,
        training_context: {
          is_training_day: isTrainingDay,
          session_title: sessionTitle,
          completed_today: completedToday,
          program_id: program.id,
        },
        daily_insight: {
          headline,
          detail,
          suggestions: proteinSuggestions,
        },
        seven_day_trend,
      });
    },
  },

  meals: {
    async list(filters?: Partial<MealFilterInput>): Promise<ApiEnvelope<MealLog[]>> {
      await simulateDelay(40);
      const store = readStore();
      const q = (filters?.q ?? "").trim().toLowerCase();
      const filtered = store.meals.filter((meal) => {
        if (filters?.meal_type && filters.meal_type !== "all" && meal.meal_type !== filters.meal_type) {
          return false;
        }
        if (typeof filters?.min_cal === "number" && meal.total_calories < filters.min_cal) {
          return false;
        }
        if (typeof filters?.max_cal === "number" && meal.total_calories > filters.max_cal) {
          return false;
        }
        if (filters?.from && meal.logged_date < filters.from) {
          return false;
        }
        if (filters?.to && meal.logged_date > filters.to) {
          return false;
        }
        if (q) {
          const inTitle = meal.title.toLowerCase().includes(q);
          const inNote = meal.raw_note.toLowerCase().includes(q);
          const inItems = meal.items.some((it) => it.name.toLowerCase().includes(q));
          return inTitle || inNote || inItems;
        }
        return true;
      });

      const sorted = [...filtered].sort((a, b) =>
        b.created_at.localeCompare(a.created_at),
      );
      return ok(sorted, {
        pagination: {
          page: 1,
          page_size: 20,
          total_items: sorted.length,
          total_pages: sorted.length === 0 ? 0 : 1,
        },
      });
    },

    async create(input: CreateMealInput): Promise<ApiEnvelope<MealLog>> {
      await simulateDelay();
      const store = readStore();
      const scale = input.portion_multiplier;
      const items = input.items.map((it, idx) => ({
        id: `mi-${Date.now()}-${idx}`,
        food_ref_id: it.food_ref_id,
        name: it.name.trim(),
        portion_text: it.portion_text.trim(),
        calories: Math.round(it.calories * scale),
        protein_g: Math.round(it.protein_g * scale * 10) / 10,
        carbs_g: Math.round(it.carbs_g * scale * 10) / 10,
        fat_g: Math.round(it.fat_g * scale * 10) / 10,
        sort_order: idx,
      }));
      const now = new Date().toISOString();
      const meal: MealLog = {
        id: `meal-${Date.now()}`,
        user_id: store.profile.user_id,
        logged_date: input.logged_date,
        meal_type: input.meal_type,
        title: input.title.trim(),
        source: input.source,
        raw_note: input.raw_note,
        image_url: input.image_url,
        ai_confidence: input.ai_confidence,
        portion_multiplier: scale,
        total_calories: items.reduce((s, i) => s + i.calories, 0),
        total_protein_g: Math.round(items.reduce((s, i) => s + i.protein_g, 0)),
        total_carbs_g: Math.round(items.reduce((s, i) => s + i.carbs_g, 0)),
        total_fat_g: Math.round(items.reduce((s, i) => s + i.fat_g, 0)),
        items,
        created_at: now,
        updated_at: now,
      };
      writeStore({ ...store, meals: [meal, ...store.meals] });
      return ok(meal);
    },

    async update(
      id: string,
      patch: Partial<CreateMealInput>,
    ): Promise<ApiEnvelope<MealLog>> {
      await simulateDelay();
      const store = readStore();
      const existing = store.meals.find((m) => m.id === id);
      if (!existing) {
        return fail("MEAL_NOT_FOUND", "Meal entry could not be found.");
      }
      const nextMultiplier = patch.portion_multiplier ?? existing.portion_multiplier;
      const updatedItems = patch.items
        ? patch.items.map((it, idx) => ({
            id: `mi-${Date.now()}-${idx}`,
            food_ref_id: it.food_ref_id,
            name: it.name,
            portion_text: it.portion_text,
            calories: Math.round(it.calories * nextMultiplier),
            protein_g: Math.round(it.protein_g * nextMultiplier * 10) / 10,
            carbs_g: Math.round(it.carbs_g * nextMultiplier * 10) / 10,
            fat_g: Math.round(it.fat_g * nextMultiplier * 10) / 10,
            sort_order: idx,
          }))
        : existing.items;

      const updated: MealLog = {
        ...existing,
        title: patch.title?.trim() ?? existing.title,
        meal_type: patch.meal_type ?? existing.meal_type,
        portion_multiplier: nextMultiplier,
        items: updatedItems,
        total_calories: updatedItems.reduce((s, i) => s + i.calories, 0),
        total_protein_g: Math.round(updatedItems.reduce((s, i) => s + i.protein_g, 0)),
        total_carbs_g: Math.round(updatedItems.reduce((s, i) => s + i.carbs_g, 0)),
        total_fat_g: Math.round(updatedItems.reduce((s, i) => s + i.fat_g, 0)),
        updated_at: new Date().toISOString(),
      };
      writeStore({
        ...store,
        meals: store.meals.map((m) => (m.id === id ? updated : m)),
      });
      return ok(updated);
    },

    async remove(id: string): Promise<ApiEnvelope<{ deleted_id: string }>> {
      await simulateDelay();
      const store = readStore();
      const exists = store.meals.some((m) => m.id === id);
      if (!exists) {
        return fail("MEAL_NOT_FOUND", "Meal entry could not be found.");
      }
      writeStore({
        ...store,
        meals: store.meals.filter((m) => m.id !== id),
      });
      return ok({ deleted_id: id });
    },

    async analyzeMeal(input: {
      note: string;
      hasImage: boolean;
      forceDemoFallback?: boolean;
      simulateError?: boolean;
    }): Promise<ApiEnvelope<AnalyzeMealResult>> {
      await simulateDelay(180);
      if (input.simulateError) {
        return fail(
          "UPSTREAM_UNAVAILABLE",
          "AI analysis could not reach the upstream model. Your input was preserved.",
        );
      }

      const lower = input.note.toLowerCase();
      const isFallback = Boolean(input.forceDemoFallback || lower.includes("timeout"));

      let baseTitle = input.hasImage
        ? "Photo-Analyzed Chicken & Rice Plate"
        : "Chicken Rice Plate";
      let baseConfidence: AnalyzeMealResult["confidence"] = input.hasImage
        ? "high"
        : "medium";
      let items: AnalyzeMealResult["items"] = [
        {
          food_ref_id: "food-chicken-150",
          name: "Grilled Chicken Breast",
          portion_text: "180g",
          calories: 295,
          protein_g: 51,
          carbs_g: 0,
          fat_g: 6,
          sort_order: 0,
        },
        {
          food_ref_id: "food-rice-150",
          name: "Steamed Jasmine Rice",
          portion_text: "1 cup (150g)",
          calories: 195,
          protein_g: 4,
          carbs_g: 43,
          fat_g: 1,
          sort_order: 1,
        },
      ];

      if (lower.includes("pho")) {
        baseTitle = "Beef Pho Bowl";
        baseConfidence = "high";
        items = [
          {
            food_ref_id: "food-beef-pho",
            name: "Beef Pho (Pho Bo)",
            portion_text: "1 medium bowl",
            calories: 460,
            protein_g: 34,
            carbs_g: 56,
            fat_g: 11,
            sort_order: 0,
          },
        ];
      } else if (lower.includes("banh mi")) {
        baseTitle = "Grilled Chicken Banh Mi";
        baseConfidence = "medium";
        items = [
          {
            food_ref_id: null,
            name: "Grilled Chicken Banh Mi",
            portion_text: "1 sandwich",
            calories: 430,
            protein_g: 28,
            carbs_g: 52,
            fat_g: 12,
            sort_order: 0,
          },
        ];
      } else if (
        lower.includes("yogurt") ||
        lower.includes("oat") ||
        lower.includes("shake")
      ) {
        baseTitle = "High-Protein Yogurt & Shake";
        baseConfidence = "high";
        items = [
          {
            food_ref_id: "food-yogurt-banana",
            name: "Greek Yogurt + Banana",
            portion_text: "1 bowl",
            calories: 215,
            protein_g: 22,
            carbs_g: 28,
            fat_g: 2,
            sort_order: 0,
          },
          {
            food_ref_id: "food-whey-shake",
            name: "Whey Isolate Shake",
            portion_text: "1 scoop",
            calories: 120,
            protein_g: 26,
            carbs_g: 2,
            fat_g: 1,
            sort_order: 1,
          },
        ];
      } else if (lower.includes("egg")) {
        baseTitle = "Boiled Eggs & Rice Bowl";
        baseConfidence = "high";
        items = [
          {
            food_ref_id: "food-eggs-2",
            name: "Boiled Eggs",
            portion_text: "2 large",
            calories: 155,
            protein_g: 13,
            carbs_g: 1,
            fat_g: 11,
            sort_order: 0,
          },
          {
            food_ref_id: "food-rice-150",
            name: "Steamed Jasmine Rice",
            portion_text: "1 cup (150g)",
            calories: 195,
            protein_g: 4,
            carbs_g: 43,
            fat_g: 1,
            sort_order: 1,
          },
        ];
      }

      if (isFallback) {
        return ok({
          suggested_title: `${baseTitle} (Demo Fallback)`,
          confidence: "low",
          is_fallback: true,
          fallback_reason:
            "Demo Fallback active — scrub the portion slider to verify your macros.",
          items,
        });
      }

      return ok({
        suggested_title: baseTitle,
        confidence: baseConfidence,
        is_fallback: false,
        fallback_reason: null,
        items,
      });
    },
  },

  workouts: {
    async getRecommendation(): Promise<ApiEnvelope<WorkoutRecommendation>> {
      await simulateDelay(40);
      const store = readStore();
      const program = selectRecommendedProgram(store.profile);
      const weekStart = getWeekStartIso();
      const completions = store.completions.filter(
        (c) => c.program_id === program.id && c.week_start_date === weekStart,
      );
      return ok({
        program,
        completions,
        completed_this_week: completions.length,
        target_days_per_week: program.days_per_week,
      });
    },

    async listExercises(
      filters?: Partial<ExerciseFilterInput>,
    ): Promise<ApiEnvelope<Exercise[]>> {
      await simulateDelay(30);
      const q = (filters?.q ?? "").trim().toLowerCase();
      const results = SEED_EXERCISES.filter((ex) => {
        if (
          filters?.muscle_group &&
          filters.muscle_group !== "all" &&
          ex.muscle_group !== filters.muscle_group
        ) {
          return false;
        }
        if (
          filters?.equipment &&
          filters.equipment !== "all" &&
          ex.equipment !== filters.equipment
        ) {
          return false;
        }
        if (
          filters?.difficulty &&
          filters.difficulty !== "all" &&
          ex.difficulty !== filters.difficulty
        ) {
          return false;
        }
        if (q) {
          return (
            ex.name.toLowerCase().includes(q) ||
            ex.muscle_group.toLowerCase().includes(q) ||
            ex.cue.toLowerCase().includes(q)
          );
        }
        return true;
      });
      return ok(results, { cache: "HIT" });
    },

    async toggleCompletion(
      programId: string,
      dayIndex: number,
    ): Promise<ApiEnvelope<WorkoutCompletion | { removed: true }>> {
      await simulateDelay();
      const store = readStore();
      const weekStart = getWeekStartIso();
      const existing = store.completions.find(
        (c) =>
          c.program_id === programId &&
          c.session_day_index === dayIndex &&
          c.week_start_date === weekStart,
      );

      if (existing) {
        writeStore({
          ...store,
          completions: store.completions.filter((c) => c.id !== existing.id),
        });
        return ok({ removed: true });
      }

      const created: WorkoutCompletion = {
        id: `wc-${Date.now()}`,
        user_id: store.profile.user_id,
        program_id: programId,
        session_day_index: dayIndex,
        week_start_date: weekStart,
        completed_at: new Date().toISOString(),
      };
      writeStore({
        ...store,
        completions: [...store.completions, created],
      });
      return ok(created);
    },
  },
};
