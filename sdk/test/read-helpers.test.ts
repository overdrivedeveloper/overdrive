import { describe, expect, test } from "bun:test";
import { Overdrive, isReserveAboveFloor, readExitReserve, readExposure, readExposureFor, readLatestToll, readMarket, readMarkets, readOpenMarkets, readTollHistory } from "../src";

const meta = { asOfBlock: "1", asOf: "2026-11-15T00:00:00Z", stale: false, decimals: { usdg: 6, token: 18, value: 18 } };
const bodies: Record<string, unknown> = {
  "/v1/gears/TSLA-SPORT/toll-history?limit=2": { ...meta, symbol: "TSLA-SPORT", limit: 2, days: [
    { date: "2026-11-13", at: "2026-11-13T00:00:00Z", tollPerDayBps: "9", holdersReceive: false, tollPerSecWad: "1", nf: "1" },
    { date: "2026-11-14", at: "2026-11-14T00:00:00Z", tollPerDayBps: "10", holdersReceive: false, tollPerSecWad: "1", nf: "1" },
  ] },
  "/v1/gears/TSLA-SPORT/toll-history?limit=1": { ...meta, symbol: "TSLA-SPORT", limit: 1, days: [{ date: "2026-11-14", at: "2026-11-14T00:00:00Z", tollPerDayBps: "10", holdersReceive: false, tollPerSecWad: "1", nf: "1" }] },
  "/v1/gears/NEW-SPORT/toll-history?limit=1": { ...meta, symbol: "NEW-SPORT", limit: 1, days: [] },
  "/v1/markets/status": { ...meta, markets: [
    { symbol: "TSLA", kind: "stock", state: "closed", session: "closed", nextOpenUtc: "2026-11-16T14:30:00Z", nextCloseUtc: null, pauseReason: null },
    { symbol: "ETH", kind: "crypto", state: "open", session: "always_on", nextOpenUtc: null, nextCloseUtc: null, pauseReason: null },
  ] },
  "/v1/governor/exit-reserve": { ...meta, reserveUsdg: "900", floorUsdg: "1000", ratio: "0.9000", aboveFloor: false, ringFenced: true, readAt: null, readAtBlock: null },
  "/v1/governor/exposure": { ...meta, names: [{ underlying: "TSLA", delta: "5", gamma: "2", hedgeDelta: "-5", residual: "0", ledgerAt: "2026-11-15T00:00:00Z", ledgerBlock: "1" }] },
};
const client = new Overdrive({ baseUrl: "https://api.test", checkIntents: false, fetch: (async (input: string | URL | Request) => {
  const path = String(input).replace("https://api.test", "");
  const body = bodies[path];
  return new Response(JSON.stringify(body ?? { error: "NOT_FOUND", message: path }), { status: body ? 200 : 404, headers: { "content-type": "application/json" } });
}) as typeof fetch });

describe("SDK read helpers", () => {
  test("toll history returns typed days, oldest first, and the latest day", async () => {
    const days = await readTollHistory(client, "TSLA-SPORT", 2);
    expect(days.map((d) => d.date)).toEqual(["2026-11-13", "2026-11-14"]);
    expect((await readLatestToll(client, "TSLA-SPORT"))?.tollPerDayBps).toBe("10");
    expect(await readLatestToll(client, "NEW-SPORT")).toBeNull();
  });
  test("market status finds a name in any case and lists open ones", async () => {
    expect((await readMarkets(client)).length).toBe(2);
    expect((await readMarket(client, "tsla"))?.state).toBe("closed");
    expect(await readMarket(client, "XYZ")).toBeNull();
    expect(await readOpenMarkets(client)).toEqual(["ETH"]);
  });
  test("exit reserve and exposure", async () => {
    expect((await readExitReserve(client)).ratio).toBe("0.9000");
    expect(await isReserveAboveFloor(client)).toBe(false);
    expect((await readExposure(client)).length).toBe(1);
    expect((await readExposureFor(client, "tsla"))?.hedgeDelta).toBe("-5");
    expect(await readExposureFor(client, "NVDA")).toBeNull();
  });
});
