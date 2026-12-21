import { formatIsoDate } from "@/lib/date";
import type {
  ApiEnvelope,
  ApiMeta,
  AuthSession,
  MealLog,
  UserProfile,
  WeightLog,
  WorkoutCompletion,
} from "@/types/api";
import {
  DEMO_USER_ID,
  SEED_PROFILE,
  buildSeedCompletions,
  buildSeedMeals,
  buildSeedWeightLogs,
} from "./seed";

const STORE_KEY = "kcallift_mock_store_v3";

export const STANDARD_DEMO_SCOPES = [
  "read:profile",
  "write:profile",
  "read:meals",
  "write:meals",
  "ai:analyze",
  "read:workouts",
  "write:workouts",
];

export type MockUserRecord = {
  id: string;
  email: string;
  password: string;
  role: "user" | "admin";
  scopes: string[];
};

export type MockStoreState = {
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

export function ok<T>(data: T, meta?: Partial<ApiMeta>): ApiEnvelope<T> {
  return {
    data,
    meta: nextMeta(meta),
    error: null,
  };
}

export function fail<T>(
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

export function createInitialStore(): MockStoreState {
  return {
    users: [
      {
        id: DEMO_USER_ID,
        email: "alex@kcallift.app",
        password: "DemoPass123!",
        role: "user",
        scopes: [...STANDARD_DEMO_SCOPES],
      },
    ],
    session: {
      user: {
        id: DEMO_USER_ID,
        email: "alex@kcallift.app",
        role: "user",
        scopes: [...STANDARD_DEMO_SCOPES],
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

export function readStore(): MockStoreState {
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

export function writeStore(next: MockStoreState): void {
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
  writeStore(createInitialStore());
}

export async function simulateDelay(ms = 60): Promise<void> {
  if (process.env.NODE_ENV === "test") {
    return;
  }
  await new Promise((resolve) => setTimeout(resolve, ms));
}
