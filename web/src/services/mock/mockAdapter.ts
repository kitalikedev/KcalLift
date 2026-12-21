import { formatIsoDate, getOffsetIsoDate, getWeekStartIso } from "@/lib/date";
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
  MealItem,
  MealLog,
  UserProfile,
  WeightLog,
  WorkoutCompletion,
  WorkoutRecommendation,
} from "@/types/api";
import {
  buildMealTitleOrPortionPatch,
  type AnalyzeMealRequest,
  type KcalLiftApi,
} from "../contract";
import {
  computeAuthoritativeTargets,
  estimateMealOffline,
  selectRecommendedProgram,
} from "./mockEngines";
import {
  STANDARD_DEMO_SCOPES,
  createInitialStore,
  fail,
  ok,
  readStore,
  resetMockStore,
  simulateDelay,
  writeStore,
  type MockUserRecord,
} from "./mockStorage";
import { SEED_EXERCISES, SEED_FOOD_REFERENCES } from "./seed";

export { resetMockStore };

function scaleMealItems(
  rawItems: CreateMealInput["items"],
  scale: number,
): MealItem[] {
  return rawItems.map((it, idx) => ({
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
}

function summarizeMealTotals(items: MealItem[]) {
  return {
    total_calories: items.reduce((s, i) => s + i.calories, 0),
    total_protein_g: Math.round(items.reduce((s, i) => s + i.protein_g, 0)),
    total_carbs_g: Math.round(items.reduce((s, i) => s + i.carbs_g, 0)),
    total_fat_g: Math.round(items.reduce((s, i) => s + i.fat_g, 0)),
  };
}

export const mockAdapter: KcalLiftApi = {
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
      const scopes = [...STANDARD_DEMO_SCOPES];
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
  },

  profile: {
    async get(): Promise<ApiEnvelope<UserProfile>> {
      await simulateDelay(40);
      return ok(readStore().profile, { cache: "HIT" });
    },

    async previewTargets(input) {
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
      const sorted = [...readStore().weights].sort((a, b) =>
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
        id:
          existingIndex >= 0
            ? store.weights[existingIndex].id
            : `wl-${Date.now()}`,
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

      const consumed_calories = dayMeals.reduce(
        (acc, m) => acc + m.total_calories,
        0,
      );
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
      const proteinSuggestions = SEED_FOOD_REFERENCES.filter(
        (f) => f.protein_g >= 20,
      ).slice(0, 2);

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
        if (
          filters?.meal_type &&
          filters.meal_type !== "all" &&
          meal.meal_type !== filters.meal_type
        ) {
          return false;
        }
        if (
          typeof filters?.min_cal === "number" &&
          meal.total_calories < filters.min_cal
        ) {
          return false;
        }
        if (
          typeof filters?.max_cal === "number" &&
          meal.total_calories > filters.max_cal
        ) {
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
          const inItems = meal.items.some((it) =>
            it.name.toLowerCase().includes(q),
          );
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
      const items = scaleMealItems(input.items, input.portion_multiplier);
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
        portion_multiplier: input.portion_multiplier,
        ...summarizeMealTotals(items),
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
        ? scaleMealItems(patch.items, nextMultiplier)
        : existing.items;

      const updated: MealLog = {
        ...existing,
        title: patch.title?.trim() ?? existing.title,
        meal_type: patch.meal_type ?? existing.meal_type,
        portion_multiplier: nextMultiplier,
        items: updatedItems,
        ...summarizeMealTotals(updatedItems),
        updated_at: new Date().toISOString(),
      };
      writeStore({
        ...store,
        meals: store.meals.map((m) => (m.id === id ? updated : m)),
      });
      return ok(updated);
    },

    async updateTitleOrPortion(
      meal: MealLog,
      title: string,
      portionMultiplier: number,
    ): Promise<ApiEnvelope<MealLog>> {
      return mockAdapter.meals.update(
        meal.id,
        buildMealTitleOrPortionPatch(meal, title, portionMultiplier),
      );
    },

    async remove(id: string): Promise<ApiEnvelope<{ deleted_id: string }>> {
      await simulateDelay();
      const store = readStore();
      if (!store.meals.some((m) => m.id === id)) {
        return fail("MEAL_NOT_FOUND", "Meal entry could not be found.");
      }
      writeStore({
        ...store,
        meals: store.meals.filter((m) => m.id !== id),
      });
      return ok({ deleted_id: id });
    },

    async analyzeMeal(
      input: AnalyzeMealRequest,
    ): Promise<ApiEnvelope<AnalyzeMealResult>> {
      await simulateDelay(180);
      return ok(estimateMealOffline(input));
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
