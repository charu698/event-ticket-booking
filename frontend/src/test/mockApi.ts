import { vi } from "vitest";

type Handler = (body: unknown, url: URL) => { status?: number; body?: unknown };

/**
 * Routes fetch calls to handlers keyed by "METHOD /path" (query string ignored).
 * Returns the spy so tests can assert on requests that were made.
 */
export function mockApi(routes: Record<string, Handler>) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = new URL(String(input), "http://localhost");
    const key = `${init?.method ?? "GET"} ${url.pathname}`;
    const handler = routes[key];
    if (!handler) throw new Error(`Unexpected request: ${key}`);
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    const result = handler(body, url);
    const status = result.status ?? 200;
    return new Response(result.body === undefined ? null : JSON.stringify(result.body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  });
}

export function requestsTo(spy: ReturnType<typeof mockApi>, method: string, path: string) {
  return spy.mock.calls
    .map(([input, init]) => ({ url: new URL(String(input), "http://localhost"), init }))
    .filter(({ url, init }) => (init?.method ?? "GET") === method && url.pathname === path);
}
