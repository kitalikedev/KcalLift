import { isDemoModeEnabled } from "@/lib/demo-mode";
import type { ApiEnvelope } from "@/types/api";
import type { KcalLiftApi } from "./contract";
import { mockAdapter } from "./mock/mockAdapter";
import {
  createOpenApiClient,
  readAccessToken,
  writeAccessToken,
  writeRefreshToken,
} from "./openapi/client";
import {
  createLiveOpenApiAdapter,
  type LiveOpenApiAdapter,
} from "./openapi/liveAdapter";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";

const openApiClient = API_BASE_URL
  ? createOpenApiClient({ baseUrl: API_BASE_URL })
  : null;

const liveAdapter = openApiClient
  ? createLiveOpenApiAdapter(openApiClient)
  : null;

function isNetworkUnavailable<T>(env: ApiEnvelope<T>): boolean {
  return (
    env.error?.code === "NETWORK_ERROR" ||
    env.error?.code === "REQUEST_TIMEOUT"
  );
}

async function withLiveFallback<T>(
  liveCall: (live: LiveOpenApiAdapter) => Promise<ApiEnvelope<T>>,
  mockCall: () => Promise<ApiEnvelope<T>>,
  requireToken = true,
): Promise<ApiEnvelope<T>> {
  if (
    liveAdapter &&
    !isDemoModeEnabled() &&
    (!requireToken || Boolean(readAccessToken()))
  ) {
    const res = await liveCall(liveAdapter);
    if (!isNetworkUnavailable(res)) {
      return res;
    }
  }
  return mockCall();
}

// Thin-Client API facade synced with backend/docs/openapi.json.
// Automatically falls back to mockAdapter when Demo Mode is active,
// NEXT_PUBLIC_API_BASE_URL is unset, or the backend API is unreachable.
export const kcalliftApi: KcalLiftApi = {
  auth: {
    login: (input) =>
      withLiveFallback(
        (live) => live.auth.login(input),
        () => mockAdapter.auth.login(input),
        false,
      ),
    loginDemo: () => mockAdapter.auth.loginDemo(),
    signup: (input) =>
      withLiveFallback(
        (live) => live.auth.signup(input),
        () => mockAdapter.auth.signup(input),
        false,
      ),
    async logout() {
      if (liveAdapter && !isDemoModeEnabled() && readAccessToken()) {
        const res = await liveAdapter.auth.logout();
        if (!isNetworkUnavailable(res)) {
          return res;
        }
      }
      writeAccessToken(null);
      writeRefreshToken(null);
      return mockAdapter.auth.logout();
    },
  },
  profile: {
    get: () =>
      withLiveFallback(
        (live) => live.profile.get(),
        () => mockAdapter.profile.get(),
      ),
    previewTargets: (input) => mockAdapter.profile.previewTargets(input),
    completeOnboarding: (input) =>
      withLiveFallback(
        (live) => live.profile.completeOnboarding(input),
        () => mockAdapter.profile.completeOnboarding(input),
      ),
    update: (input) =>
      withLiveFallback(
        (live) => live.profile.update(input),
        () => mockAdapter.profile.update(input),
      ),
    listWeights: () =>
      withLiveFallback(
        (live) => live.profile.listWeights(),
        () => mockAdapter.profile.listWeights(),
      ),
    logWeight: (input) =>
      withLiveFallback(
        (live) => live.profile.logWeight(input),
        () => mockAdapter.profile.logWeight(input),
      ),
  },
  dashboard: {
    getSummary: (date) =>
      withLiveFallback(
        (live) => live.dashboard.getSummary(date),
        () => mockAdapter.dashboard.getSummary(date),
      ),
  },
  meals: {
    list: (filters) =>
      withLiveFallback(
        (live) => live.meals.list(filters),
        () => mockAdapter.meals.list(filters),
      ),
    create: (input) =>
      withLiveFallback(
        (live) => live.meals.create(input),
        () => mockAdapter.meals.create(input),
      ),
    updateTitleOrPortion: (meal, title, portionMultiplier) =>
      withLiveFallback(
        (live) => live.meals.updateTitleOrPortion(meal, title, portionMultiplier),
        () => mockAdapter.meals.updateTitleOrPortion(meal, title, portionMultiplier),
      ),
    remove: (id) =>
      withLiveFallback(
        (live) => live.meals.remove(id),
        () => mockAdapter.meals.remove(id),
      ),
    analyzeMeal: (input) => {
      if (liveAdapter && !isDemoModeEnabled()) {
        if (!readAccessToken()) {
          return Promise.resolve({
            data: null,
            meta: { request_id: "req_auth_required" },
            error: {
              code: "UNAUTHORIZED",
              message:
                "Sign in to run live AI meal analysis, or turn Demo Mode ON.",
            },
          });
        }
        return liveAdapter.meals.analyzeMeal(input);
      }
      return mockAdapter.meals.analyzeMeal(input);
    },
  },
  workouts: {
    getRecommendation: () =>
      withLiveFallback(
        (live) => live.workouts.getRecommendation(),
        () => mockAdapter.workouts.getRecommendation(),
      ),
    listExercises: (filters) =>
      withLiveFallback(
        (live) => live.workouts.listExercises(filters),
        () => mockAdapter.workouts.listExercises(filters),
      ),
    toggleCompletion: (programId, dayIndex) =>
      withLiveFallback(
        (live) => live.workouts.toggleCompletion(programId, dayIndex),
        () => mockAdapter.workouts.toggleCompletion(programId, dayIndex),
      ),
  },
};
