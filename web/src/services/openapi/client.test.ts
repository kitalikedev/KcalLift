import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createOpenApiClient } from "./client";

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
});
