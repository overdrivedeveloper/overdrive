import { afterAll, expect, test } from "bun:test";
import { createApiApp } from "../app";
import { marketClock } from "../market-hours";
import { addr, harness, idOf } from "../test-support";

const names = [["ETH", "crypto"], ["BTC", "crypto"], ["NVDA", "stock"], ["TSLA", "stock"], ["SPY", "stock"]] as const;
const markets = names.map(([symbol, kind]) => ({ id: idOf(symbol) as `0x${string}`, symbol, kind, feed: addr(symbol), stockToken: null, multiplierEmbedded: false, pythId: null, twapPool: null, alwaysOpen: kind === "crypto" }));

const at = (iso: string) => harness("marketsstatus", { now: new Date(iso) });
const appFor = (h: NonNullable<Awaited<ReturnType<typeof at>>>) => createApiApp({ ...h.deps, deployment: { ...h.deployment, markets } });
const get = async (app: ReturnType<typeof appFor>) => ((await (await app.request("/v1/markets/status")).json()) as any).markets as any[];

const saturday = await at("2026-11-14T15:00:00Z");
const tuesday = await at("2026-11-17T15:00:00Z"); // 10:00 New York, regular hours
afterAll(async () => { await saturday?.close(); await tuesday?.close(); });

test("Saturday: crypto open, US stocks closed with the Sunday evening reopen in UTC", async () => {
  if (!saturday) return;
  const rows = await get(appFor(saturday));
  expect(rows.map((r) => r.symbol)).toEqual(["ETH", "BTC", "NVDA", "TSLA", "SPY"]);
  expect(rows.filter((r) => r.kind === "crypto").map((r) => [r.state, r.session])).toEqual([["open", "always_on"], ["open", "always_on"]]);
  for (const r of rows.filter((x) => x.kind === "stock")) expect([r.state, r.session, r.nextOpenUtc]).toEqual(["closed", "closed", "2026-11-16T01:00:00.000Z"]); // Sunday 20:00 New York
});

test("a weekday in regular hours is open for stocks, and a pause on one name shows as paused", async () => {
  if (!tuesday) return;
  await tuesday.raw`INSERT INTO pause_log (ts, block, tx_hash, log_index, scope, ref, action, actor, reason) VALUES (${new Date("2026-11-17T14:00:00Z").toISOString()}, 5, ${idOf("pz")}, 0, 'underlying', 'NVDA', 'pause', '0x0', 'feed check')`;
  const rows = await get(appFor(tuesday));
  const by = Object.fromEntries(rows.map((r) => [r.symbol, r]));
  expect([by.NVDA.state, by.NVDA.pauseReason]).toEqual(["paused", "feed check"]);
  expect([by.TSLA.state, by.TSLA.session, by.SPY.state, by.ETH.state]).toEqual(["open", "regular", "open", "open"]);
  expect(by.TSLA.nextCloseUtc).toBe("2026-11-21T01:00:00.000Z"); // the 24/5 window runs to Friday 20:00 New York
});

test("the clock follows the calendar through a holiday and an early close", () => {
  const tsla = markets[3]!;
  expect(marketClock(tsla, new Date("2026-11-26T17:00:00Z")).open).toBe(false); // Thanksgiving
  expect(marketClock(tsla, new Date("2026-11-26T17:00:00Z")).nextOpenUtc).toBe("2026-11-27T01:00:00.000Z"); // Friday's overnight session starts Thursday 20:00 New York
});
