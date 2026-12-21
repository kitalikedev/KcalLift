import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { mockAdapter } from "../mock/mockAdapter";
import { createOpenApiClient } from "./client";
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
      mockAdapter,
    );
    const res = await adapter.dashboard.getSummary("2026-12-21");

    expect(res.error).toBeNull();
    expect(res.data?.seven_day_trend[0]?.target).toBe(2250);
    expect(res.data?.training_context.program_id).toBe("Upper / Lower 4-Day");
  });
});
