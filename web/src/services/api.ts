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
import { createLiveOpenApiAdapter } from "./openapi/liveAdapter";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";

const openApiClient = API_BASE_URL
  ? createOpenApiClient({ baseUrl: API_BASE_URL })
  : null;

const liveAdapter = openApiClient
  ? createLiveOpenApiAdapter(openApiClient, mockAdapter)
  : null;

function isNetworkUnavailable<T>(env: ApiEnvelope<T>): boolean {
  return (
    env.error?.code === "NETWORK_ERROR" ||
    env.error?.code === "REQUEST_TIMEOUT"
  );
}

function canUseLiveApi(requireToken = true): boolean {
  if (!liveAdapter || isDemoModeEnabled()) {
    return false;
  }
  return requireToken ? Boolean(readAccessToken()) : true;
}

async function withLiveFallback<T>(
  liveCall: () => Promise<ApiEnvelope<T>>,
  mockCall: () => Promise<ApiEnvelope<T>>,
  requireToken = true,
): Promise<ApiEnvelope<T>> {
  if (canUseLiveApi(requireToken)) {
    const res = await liveCall();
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
        () => liveAdapter!.auth.login(input),
        () => mockAdapter.auth.login(input),
        false,
      ),
    loginDemo: () => mockAdapter.auth.loginDemo(),
    signup: (input) =>
      withLiveFallback(
        () => liveAdapter!.auth.signup(input),
        () => mockAdapter.auth.signup(input),
        false,
      ),
    async logout() {
      if (canUseLiveApi(true)) {
        const res = await liveAdapter!.auth.logout();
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
        () => liveAdapter!.profile.get(),
        () => mockAdapter.profile.get(),
      ),
    previewTargets: (input) => mockAdapter.profile.previewTargets(input),
    completeOnboarding: (input) =>
      withLiveFallback(
        () => liveAdapter!.profile.completeOnboarding(input),
        () => mockAdapter.profile.completeOnboarding(input),
      ),
    update: (input) =>
      withLiveFallback(
        () => liveAdapter!.profile.update(input),
        () => mockAdapter.profile.update(input),
      ),
    listWeights: () =>
      withLiveFallback(
        () => liveAdapter!.profile.listWeights(),
        () => mockAdapter.profile.listWeights(),
      ),
    logWeight: (input) =>
      withLiveFallback(
        () => liveAdapter!.profile.logWeight(input),
        () => mockAdapter.profile.logWeight(input),
      ),
  },
  dashboard: {
    getSummary: (date) =>
      withLiveFallback(
        () => liveAdapter!.dashboard.getSummary(date),
        () => mockAdapter.dashboard.getSummary(date),
      ),
  },
  meals: {
    list: (filters) =>
      withLiveFallback(
        () => liveAdapter!.meals.list(filters),
        () => mockAdapter.meals.list(filters),
      ),
    create: (input) =>
      withLiveFallback(
        () => liveAdapter!.meals.create(input),
        () => mockAdapter.meals.create(input),
      ),
    update: (id, patch) =>
      withLiveFallback(
        () => liveAdapter!.meals.update(id, patch),
        () => mockAdapter.meals.update(id, patch),
      ),
    updateTitleOrPortion: (meal, title, portionMultiplier) =>
      withLiveFallback(
        () => liveAdapter!.meals.updateTitleOrPortion(meal, title, portionMultiplier),
        () => mockAdapter.meals.updateTitleOrPortion(meal, title, portionMultiplier),
      ),
    remove: (id) =>
      withLiveFallback(
        () => liveAdapter!.meals.remove(id),
        () => mockAdapter.meals.remove(id),
      ),
    analyzeMeal: (input) =>
      withLiveFallback(
        () => liveAdapter!.meals.analyzeMeal(input),
        () => mockAdapter.meals.analyzeMeal(input),
      ),
  },
  workouts: {
    getRecommendation: () =>
      withLiveFallback(
        () => liveAdapter!.workouts.getRecommendation(),
        () => mockAdapter.workouts.getRecommendation(),
      ),
    listExercises: (filters) =>
      withLiveFallback(
        () => liveAdapter!.workouts.listExercises(filters),
        () => mockAdapter.workouts.listExercises(filters),
      ),
    toggleCompletion: (programId, dayIndex) =>
      withLiveFallback(
        () => liveAdapter!.workouts.toggleCompletion(programId, dayIndex),
        () => mockAdapter.workouts.toggleCompletion(programId, dayIndex),
      ),
  },
};
