import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  createOpenApiClient,
  readAccessToken,
  readRefreshToken,
  writeAccessToken,
  writeRefreshToken,
} from "./client";
import { createLiveOpenApiAdapter } from "./liveAdapter";

describe("OpenAPI HTTP client", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("parses valid { data, meta, error } envelopes cleanly", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: { status: "ok" },
          meta: { request_id: "req_123" },
          error: null,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const client = createOpenApiClient({ baseUrl: "http://localhost:8080/api/v1/" });
    const res = await client.get<{ status: string }>("/health");

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8080/api/v1/health",
      expect.objectContaining({ method: "GET" }),
    );
    expect(res.error).toBeNull();
    expect(res.data?.status).toBe("ok");
  });

  it("returns structured NETWORK_ERROR envelope when backend is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("ECONNREFUSED")));

    const client = createOpenApiClient({ baseUrl: "http://localhost:8080/api/v1" });
    const res = await client.get<{ status: string }>("/meals");

    expect(res.data).toBeNull();
    expect(res.error?.code).toBe("NETWORK_ERROR");
  });

  it("rejects payloads that violate the envelope contract", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ hello: "world" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const client = createOpenApiClient({ baseUrl: "http://localhost:8080/api/v1" });
    const res = await client.get("/profile");

    expect(res.error?.code).toBe("INVALID_ENVELOPE");
  });

  it("maps live dashboard summary and exercise filters via KcalLiftApi contract", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            date: "2026-12-21",
            consumed_calories: 640,
            consumed_protein_g: 52,
            consumed_carbs_g: 68,
            consumed_fat_g: 14,
            target_calories: 2250,
            target_protein_g: 175,
            target_carbs_g: 230,
            target_fat_g: 70,
            remaining_calories: 1610,
            training_context: {
              is_training_day: true,
              session_title: "Upper Body A",
              completed_today: false,
              program_name: "Upper / Lower 4-Day",
            },
            daily_insight: {
              headline: "Training Day",
              detail: "Keep protein high",
              suggestions: [],
            },
            seven_day_trend: [{ date: "2026-12-21", label: "Mon", calories: 640 }],
          },
          meta: { request_id: "req_dash", cache: "MISS" },
          error: null,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const adapter = createLiveOpenApiAdapter(
      createOpenApiClient({ baseUrl: "http://localhost:8080/api/v1" }),
    );
    const res = await adapter.dashboard.getSummary("2026-12-21");

    expect(res.error).toBeNull();
    expect(res.data?.seven_day_trend[0]?.target).toBe(2250);
    expect(res.data?.training_context.program_id).toBe("Upper / Lower 4-Day");
  });

  it("sends Authorization header on live logout before clearing stored tokens and maps image_key on meal create", async () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    });
    writeAccessToken("access-live-123");
    writeRefreshToken("refresh-live-456");

    const fetchMock = vi.fn().mockImplementation(async () =>
      new Response(
        JSON.stringify({
          data: { logged_out: true },
          meta: { request_id: "req_1" },
          error: null,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const adapter = createLiveOpenApiAdapter(
      createOpenApiClient({ baseUrl: "http://localhost:8080/api/v1" }),
    );

    await adapter.meals.create({
      logged_date: "2026-12-21",
      meal_type: "lunch",
      title: "Beef Pho",
      source: "photo",
      raw_note: "pho",
      image_url: "blob:http://localhost:3000/123",
      image_key: "meals/u1/abc.webp",
      ai_confidence: "high",
      portion_multiplier: 1,
      items: [
        {
          food_ref_id: null,
          name: "Beef Pho",
          portion_text: "1 bowl",
          calories: 480,
          protein_g: 34,
          carbs_g: 58,
          fat_g: 12,
          sort_order: 0,
        },
      ],
    });
    const mealBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(mealBody.image_key).toBe("meals/u1/abc.webp");
    expect(mealBody.image_url).toBeUndefined();

    await adapter.auth.logout();
    const logoutHeaders = fetchMock.mock.calls[1]?.[1]?.headers as Headers;
    expect(logoutHeaders.get("Authorization")).toBe("Bearer access-live-123");
    expect(readAccessToken()).toBeNull();
    expect(readRefreshToken()).toBeNull();
  });

  it("allows per-request timeout overrides for slow AI analyze calls", async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = vi.fn().mockImplementation(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "AbortError"));
            });
            setTimeout(
              () =>
                resolve(
                  new Response(
                    JSON.stringify({
                      data: { ok: true },
                      meta: { request_id: "req_slow" },
                      error: null,
                    }),
                    { status: 200, headers: { "Content-Type": "application/json" } },
                  ),
                ),
              80,
            );
          }),
      );
      vi.stubGlobal("fetch", fetchMock);

      const client = createOpenApiClient({
        baseUrl: "http://localhost:8080/api/v1",
        timeoutMs: 25,
      });
      const promise = client.postForm<{ ok: boolean }>(
        "/ai/analyze-meal",
        new FormData(),
        { timeoutMs: 200 },
      );
      await vi.advanceTimersByTimeAsync(100);
      const res = await promise;
      expect(res.error).toBeNull();
      expect(res.data?.ok).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
