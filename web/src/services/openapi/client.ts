import { rawApiEnvelopeSchema } from "@/lib/validators/envelope";
import type { ApiEnvelope } from "@/types/api";

const TOKEN_STORAGE_KEY = "kcallift_access_token";
const REFRESH_TOKEN_STORAGE_KEY = "kcallift_refresh_token";

export type OpenApiClientConfig = {
  baseUrl: string;
  timeoutMs?: number;
};

export function readAccessToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function writeAccessToken(token: string | null): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function readRefreshToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function writeRefreshToken(token: string | null): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    if (token) {
      window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function makeFallbackError<T>(code: string, message: string): ApiEnvelope<T> {
  return {
    data: null,
    meta: { request_id: "req_client_error" },
    error: { code, message },
  };
}

function isApiEnvelope<T>(value: unknown): value is ApiEnvelope<T> {
  return rawApiEnvelopeSchema.safeParse(value).success;
}

export function createOpenApiClient(config: OpenApiClientConfig) {
  const baseUrl = config.baseUrl.replace(/\/+$/, "");
  const timeoutMs = config.timeoutMs ?? 5000;

  async function request<T>(
    path: string,
    init?: RequestInit,
  ): Promise<ApiEnvelope<T>> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const headers = new Headers(init?.headers);

    if (!(init?.body instanceof FormData) && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    const token = readAccessToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    try {
      const response = await fetch(`${baseUrl}${path}`, {
        ...init,
        headers,
        signal: controller.signal,
      });

      if (response.status === 204) {
        return {
          data: null as T,
          meta: { request_id: response.headers.get("X-Request-ID") ?? "req_204" },
          error: null,
        };
      }

      const raw: unknown = await response.json();
      if (isApiEnvelope<T>(raw)) {
        return raw;
      }
      return makeFallbackError<T>(
        "INVALID_ENVELOPE",
        "API response did not match the expected { data, meta, error } contract.",
      );
    } catch (err) {
      const isTimeout = err instanceof DOMException && err.name === "AbortError";
      return makeFallbackError<T>(
        isTimeout ? "REQUEST_TIMEOUT" : "NETWORK_ERROR",
        isTimeout
          ? "Backend request timed out."
          : "Unable to reach the KcalLift API server.",
      );
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    baseUrl,
    request,
    get: <T>(path: string) => request<T>(path, { method: "GET" }),
    post: <T>(path: string, body?: unknown) =>
      request<T>(path, {
        method: "POST",
        body: body !== undefined ? JSON.stringify(body) : undefined,
      }),
    postForm: <T>(path: string, body: FormData) =>
      request<T>(path, {
        method: "POST",
        body,
      }),
    put: <T>(path: string, body?: unknown) =>
      request<T>(path, {
        method: "PUT",
        body: body !== undefined ? JSON.stringify(body) : undefined,
      }),
    del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  };
}

export type OpenApiClient = ReturnType<typeof createOpenApiClient>;
