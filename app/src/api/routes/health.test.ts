import { afterAll, expect, test } from "bun:test";
import { harness } from "../test-support";

const NOW = new Date("2026-11-15T12:00:00Z");
const h = await harness("health", { now: NOW });
afterAll(async () => { await h?.close(); });
const setIndexer = async (lag: string, rate?: number) => {
  await h!.seedIndexer();
  await h!.raw`UPDATE service_status SET meta = ${JSON.stringify({ lag, ...(rate === undefined ? {} : { eventsPerMinute: rate }), snapshotStale: false })}::jsonb WHERE job = 'indexer'`;
};

test("/v1/health is ok with the lag in blocks", async () => {
  if (!h) return;
  await setIndexer("12", 3.4);
  const res = await h.app.request("/v1/health");
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("public, max-age=2");
  expect(await res.json()).toEqual({ ok: true, status: "ok", lagBlocks: 12, degradedOverBlocks: 30, eventsPerMinute: 3.4, lastIndexedBlock: "1234", lastOk: NOW.toISOString() });
});

test("/v1/health is degraded over 30 blocks and ok at exactly 30", async () => {
  if (!h) return;
  await setIndexer("30");
  expect(((await (await h.app.request("/v1/health")).json()) as any).status).toBe("ok");
  await setIndexer("31");
  const body = (await (await h.app.request("/v1/health")).json()) as any;
  expect(body.status).toBe("degraded");
  expect(body.lagBlocks).toBe(31);
  expect(body.ok).toBe(true); // the API answers; the deploy check reads this
});

test("/v1/health is degraded before the indexer has reported, and /health stays plain liveness", async () => {
  if (!h) return;
  await h.raw`DELETE FROM service_status WHERE job = 'indexer'`;
  const body = (await (await h.app.request("/v1/health")).json()) as any;
  expect(body.status).toBe("degraded");
  expect(body.lagBlocks).toBeNull();
  expect(await (await h.app.request("/health")).json()).toEqual({ ok: true });
});
