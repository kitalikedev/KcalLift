import { isDemoModeEnabled } from "@/lib/demo-mode";
import { mockAdapter } from "./mock/mockAdapter";
import {
  createOpenApiClient,
  readAccessToken,
  writeAccessToken,
} from "./openapi/client";
import type { ApiEnvelope, AuthSession, MealLog } from "@/types/api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";

export const openApiClient = API_BASE_URL
  ? createOpenApiClient({ baseUrl: API_BASE_URL })
  : null;

function shouldUseLiveApi(): boolean {
  return Boolean(openApiClient && !isDemoModeEnabled() && readAccessToken());
}

function isNetworkUnavailable<T>(env: ApiEnvelope<T>): boolean {
  return (
    env.error?.code === "NETWORK_ERROR" ||
    env.error?.code === "REQUEST_TIMEOUT"
  );
}

// Thin-Client API facade synced with backend/docs/openapi.json.
// Automatically falls back to mockAdapter when Demo Mode is active,
// NEXT_PUBLIC_API_BASE_URL is unset, or the backend API is unreachable.
export const kcalliftApi: typeof mockAdapter = {
  ...mockAdapter,
  auth: {
    ...mockAdapter.auth,
    async login(input) {
      if (openApiClient && !isDemoModeEnabled()) {
        const res = await openApiClient.post<AuthSession>("/auth/login", input);
        if (!isNetworkUnavailable(res)) {
          if (res.data?.access_token) {
            writeAccessToken(res.data.access_token);
          }
          return res;
        }
      }
      return mockAdapter.auth.login(input);
    },
    async logout() {
      writeAccessToken(null);
      return mockAdapter.auth.logout();
    },
  },
  meals: {
    ...mockAdapter.meals,
    async list(filters) {
      if (shouldUseLiveApi() && openApiClient) {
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
        const res = await openApiClient.get<MealLog[]>(
          `/meals${qs ? `?${qs}` : ""}`,
        );
        if (!isNetworkUnavailable(res)) {
          return res;
        }
      }
      return mockAdapter.meals.list(filters);
    },
  },
};
