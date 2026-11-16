import { describe, expect, test } from "bun:test";
import { Overdrive, OverdriveApiError, OverdriveBadRequestError, OverdriveBelowMinError, OverdriveCapReachedError, OverdriveClosedError, OverdriveNotFoundError, OverdrivePausedError, OverdriveRateLimitedError, OverdriveReserveFloorError, OverdriveStaleError, OverdriveUpstreamError } from "../src";

const reply = (status: number, body: unknown, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
function make(answer: (n: number) => Response, extra: Record<string, unknown> = {}) {
  let calls = 0;
  const client = new Overdrive({ baseUrl: "https://api.test", checkIntents: false, retryBaseMs: 0, fetch: (async () => answer(++calls)) as unknown as typeof fetch, ...extra });
  return { client, calls: () => calls };
}

describe("typed errors", () => {
  const cases: Array<[string, number, new (...a: any[]) => OverdriveApiError]> = [
    ["BAD_REQUEST", 400, OverdriveBadRequestError], ["NOT_FOUND", 404, OverdriveNotFoundError], ["STALE", 409, OverdriveStaleError], ["PAUSED", 409, OverdrivePausedError],
    ["CLOSED", 409, OverdriveClosedError], ["CAP_REACHED", 409, OverdriveCapReachedError], ["BELOW_MIN", 400, OverdriveBelowMinError],
    ["RESERVE_FLOOR", 409, OverdriveReserveFloorError], ["UPSTREAM", 400, OverdriveUpstreamError], ["RATE_LIMITED", 400, OverdriveRateLimitedError],
  ];
  for (const [code, status, Cls] of cases) {
    test(`${code} maps to its own class, still an OverdriveApiError`, async () => {
      const { client } = make(() => reply(status, { error: code, message: "m", reason: "r" }));
      const error = (await client.gears().catch((e) => e)) as OverdriveApiError;
      expect(error).toBeInstanceOf(Cls);
      expect(error).toBeInstanceOf(OverdriveApiError);
      expect(error.code).toBe(code);
      expect(error.reason).toBe("r");
    });
  }
  test("an unknown code maps to the base class", async () => {
    const { client } = make(() => reply(400, { error: "SOMETHING_NEW", message: "m" }));
    const error = (await client.gears().catch((e) => e)) as OverdriveApiError;
    expect(error.constructor).toBe(OverdriveApiError);
    expect(error.code).toBe("SOMETHING_NEW");
  });
});

describe("retry", () => {
  test("a server that fails twice (500, then 503) answers on the third call", async () => {
    const { client, calls } = make((n) => (n === 1 ? reply(500, { error: "UPSTREAM", message: "x" }) : n === 2 ? reply(503, { error: "UPSTREAM", message: "x" }) : reply(200, { ok: true })));
    expect(await client.health()).toEqual({ ok: true } as never);
    expect(calls()).toBe(3);
  });
  test("429 then success", async () => {
    const { client, calls } = make((n) => (n === 1 ? reply(429, { error: "RATE_LIMITED", message: "x" }, { "retry-after": "0" }) : reply(200, { ok: true })));
    await client.health();
    expect(calls()).toBe(2);
  });
  test("gives up after the retries and throws the typed error", async () => {
    const { client, calls } = make(() => reply(502, { error: "UPSTREAM", message: "x" }));
    expect(await client.health().catch((e) => e)).toBeInstanceOf(OverdriveUpstreamError);
    expect(calls()).toBe(3);
  });
  test("a 4xx other than 429 is never retried, and retries: 0 turns retry off", async () => {
    const a = make(() => reply(404, { error: "NOT_FOUND", message: "x" }));
    await a.client.gear("X").catch(() => 0);
    expect(a.calls()).toBe(1);
    const b = make(() => reply(500, { error: "UPSTREAM", message: "x" }), { retries: 0 });
    await b.client.health().catch(() => 0);
    expect(b.calls()).toBe(1);
  });
});
