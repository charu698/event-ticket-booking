import { describe, expect, it, vi } from "vitest";
import { ApiError, apiRequest, buildQuery } from "./client";
import { tokenStorage } from "../lib/tokenStorage";

function mockFetch(status: number, body?: unknown) {
  return vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("apiRequest", () => {
  it("sends JSON bodies with the stored bearer token", async () => {
    tokenStorage.set("abc123");
    const fetchSpy = mockFetch(200, { ok: true });

    const result = await apiRequest("/api/events", { method: "POST", body: { name: "x" } });

    expect(result).toEqual({ ok: true });
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("/api/events");
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe(JSON.stringify({ name: "x" }));
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer abc123");
  });

  it("omits the Authorization header when signed out", async () => {
    const fetchSpy = mockFetch(200, []);

    await apiRequest("/api/events");

    expect(new Headers(fetchSpy.mock.calls[0][1]?.headers).has("Authorization")).toBe(false);
  });

  it("returns undefined for empty 204 responses", async () => {
    mockFetch(204);

    await expect(apiRequest("/api/events/1", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("throws ApiError with the server's detail message", async () => {
    mockFetch(400, { detail: "Only 3 seats are available" });

    await expect(apiRequest("/api/events/1/book")).rejects.toEqual(
      new ApiError(400, "Only 3 seats are available"),
    );
  });

  it("turns validation error lists into a readable message", async () => {
    mockFetch(422, {
      detail: [{ loc: ["body", "tickets"], msg: "Value error, Tickets must be a whole number of at least 1" }],
    });

    await expect(apiRequest("/api/events/1/book")).rejects.toThrow(
      "Tickets must be a whole number of at least 1",
    );
  });
});

describe("buildQuery", () => {
  it("drops empty values and encodes the rest", () => {
    expect(buildQuery({ name: "rock night", venue: "", category: undefined, min_price: "10" })).toBe(
      "?name=rock+night&min_price=10",
    );
    expect(buildQuery({})).toBe("");
  });
});
