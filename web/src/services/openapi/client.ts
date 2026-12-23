import { rawApiEnvelopeSchema } from "@/lib/validators/envelope";
import type { ApiEnvelope } from "@/types/api";

const TOKEN_STORAGE_KEY = "kcallift_access_token";
const REFRESH_TOKEN_STORAGE_KEY = "kcallift_refresh_token";

type OpenApiClientConfig = {
  baseUrl: string;
  timeoutMs?: number;
};

function readStorageItem(key: string): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorageItem(key: string, value: string | null): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    if (value) {
      window.localStorage.setItem(key, value);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export const readAccessToken = () => readStorageItem(TOKEN_STORAGE_KEY);
export const writeAccessToken = (token: string | null) =>
  writeStorageItem(TOKEN_STORAGE_KEY, token);
export const readRefreshToken = () => readStorageItem(REFRESH_TOKEN_STORAGE_KEY);
export const writeRefreshToken = (token: string | null) =>
  writeStorageItem(REFRESH_TOKEN_STORAGE_KEY, token);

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

type RequestOptions = {
  timeoutMs?: number;
};

export function createOpenApiClient(config: OpenApiClientConfig) {
  const baseUrl = config.baseUrl.replace(/\/+$/, "");
  const timeoutMs = config.timeoutMs ?? 15000;

  async function request<T>(
    path: string,
    init?: RequestInit,
    options?: RequestOptions,
  ): Promise<ApiEnvelope<T>> {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      options?.timeoutMs ?? timeoutMs,
    );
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
    get: <T>(path: string) => request<T>(path, { method: "GET" }),
    post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      request<T>(
        path,
        {
          method: "POST",
          body: body !== undefined ? JSON.stringify(body) : undefined,
        },
        options,
      ),
    postForm: <T>(path: string, body: FormData, options?: RequestOptions) =>
      request<T>(
        path,
        {
          method: "POST",
          body,
        },
        options,
      ),
    put: <T>(path: string, body?: unknown) =>
      request<T>(path, {
        method: "PUT",
        body: body !== undefined ? JSON.stringify(body) : undefined,
      }),
    del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  };
}

export type OpenApiClient = ReturnType<typeof createOpenApiClient>;
