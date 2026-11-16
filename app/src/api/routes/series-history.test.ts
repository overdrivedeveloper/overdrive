import { afterAll, expect, test } from "bun:test";
import { addr, harness, idOf, WAD } from "../test-support";

const NOW = new Date("2026-11-15T12:30:00Z");
const h = await harness("serieshistory", { now: NOW });
afterAll(async () => { await h?.close(); });
const GEAR = "TSLA-SPORT";
const gearId = () => h!.deployment.gears.find((g) => g.symbol === GEAR)!.id;

const nf = async (iso: string, n: number, toll: bigint) => h!.raw`INSERT INTO nf_history (gear, ts, block, tx_hash, log_index, nf, toll) VALUES (${gearId()}, ${iso}, ${n}, ${idOf(`nf${n}`)}, 0, ${WAD.toString()}, ${toll.toString()})`;
const trade = async (iso: string, n: number, value: bigint) => h!.raw`INSERT INTO trades (tx_hash, log_index, block, ts, gear, account, side, tokens, usdg, value_per_token, via) VALUES (${idOf(`t${n}`)}, 0, ${n}, ${iso}, ${gearId()}, ${addr("a")}, 'buy', 1, 1, ${value.toString()}, 'hook')`;

test("toll history: one row per UTC day, last accrual of the day, in time order", async () => {
  if (!h) return;
  await h.seedGear(GEAR);
  await nf("2026-11-13T01:00:00Z", 1, 100n);
  await nf("2026-11-13T23:00:00Z", 2, 10n ** 12n); // last of the 13th: 1e12 a second, 864 bp a day
  await nf("2026-11-14T10:00:00Z", 3, 120n);
  await nf("2026-11-15T05:00:00Z", 4, -130n); // a gear whose holders receive
  const body = (await (await h.app.request(`/v1/gears/${GEAR}/toll-history`)).json()) as any;
  expect(body.days.map((d: any) => d.date)).toEqual(["2026-11-13", "2026-11-14", "2026-11-15"]);
  expect(body.days.map((d: any) => d.tollPerSecWad)).toEqual(["1000000000000", "120", "-130"]);
  expect(body.days[0].at).toBe("2026-11-13T23:00:00.000Z");
  expect(body.days.map((d: any) => d.holdersReceive)).toEqual([false, false, true]);
  expect(body.days[0].tollPerDayBps).toBe("864");
  const newest = (await (await h.app.request(`/v1/gears/${GEAR}/toll-history?limit=2`)).json()) as any;
  expect(newest.days.map((d: any) => d.date)).toEqual(["2026-11-14", "2026-11-15"]); // newest two, still oldest first
});

test("value history: hourly buckets hold the last trade of each hour", async () => {
  if (!h) return;
  await trade("2026-11-15T09:05:00Z", 11, 100n * WAD);
  await trade("2026-11-15T09:50:00Z", 12, 101n * WAD); // last of 09:00
  await trade("2026-11-15T11:10:00Z", 13, 103n * WAD);
  const body = (await (await h.app.request(`/v1/gears/${GEAR}/value-history`)).json()) as any;
  expect(body.hours).toEqual([
    { hour: "2026-11-15T09:00:00.000Z", valuePerTokenWad: (101n * WAD).toString(), trades: 2 },
    { hour: "2026-11-15T11:00:00.000Z", valuePerTokenWad: (103n * WAD).toString(), trades: 1 },
  ]);
});

test("unknown gear is 404 on both routes", async () => {
  if (!h) return;
  for (const route of ["toll-history", "value-history"]) {
    const res = await h.app.request(`/v1/gears/NOPE-SPORT/${route}`);
    expect(res.status).toBe(404);
    expect(((await res.json()) as any).error).toBe("NOT_FOUND");
  }
});

test("limit is capped at 720 and bad limits are refused", async () => {
  if (!h) return;
  const big = (await (await h.app.request(`/v1/gears/${GEAR}/value-history?limit=5000`)).json()) as any;
  expect(big.limit).toBe(720);
  const small = (await (await h.app.request(`/v1/gears/${GEAR}/toll-history?limit=3`)).json()) as any;
  expect(small.limit).toBe(3);
  expect((await h.app.request(`/v1/gears/${GEAR}/toll-history?limit=0`)).status).toBe(400);
  expect((await h.app.request(`/v1/gears/${GEAR}/toll-history?limit=abc`)).status).toBe(400);
});
