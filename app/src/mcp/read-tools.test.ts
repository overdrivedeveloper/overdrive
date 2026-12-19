import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import { ToolError } from "./api-client";
import { fakeApi, rig } from "./test-support";
import { GEAR_RISK_NOTES } from "./read-tools";
import { READ_TOOLS, TOOLS } from "./tools";

const tool = (name: string): any => TOOLS.find((t) => t.name === name)!;
const NAMES = ["TSLA", "NVDA", "SPY", "ETH", "BTC"];
const markets = NAMES.map((symbol, i) => ({ symbol, kind: i < 3 ? "stock" : "crypto", state: i === 0 ? "closed" : "open", session: i === 0 ? "closed" : "regular", nextOpenUtc: i === 0 ? "2027-01-18T14:30:00Z" : null, nextCloseUtc: null, pauseReason: null }));
const route = { asOfBlock: "1", asOf: "2027-01-15T08:00:00Z", stale: false, markets };
const gearsBody = { stale: false, asOf: "x", gears: [
  { symbol: "TSLA-SPORT", underlying: "TSLA", power: "2", tollPerDayBps: "9.86", holdersReceive: false, buyable: true, reason: null, status: "ok", cap: "1" },
  { symbol: "NVDA-CRUISE", underlying: "NVDA", power: "1.5", tollPerDayBps: "3", holdersReceive: false, buyable: false, reason: "CLOSED", status: "ok" },
] };
const api = { routes: { "/v1/markets/status": route, "/v1/gears": gearsBody, "/v1/gears/TSLA-SPORT": { stale: false, gear: { symbol: "TSLA-SPORT", power: "2", cap: "5000", openValue: "10", spreadBps: 40, sellMode: "instant", buyable: true, reason: null } }, "/v1/tolls/formula": { formula: "toll per day = 1/2 x p x (p - 1) x sigma^2 / 365 + usage.", constants: { markup: "1.15" }, document: "d" } } };

describe("TU A10 read tools", () => {
  test("registered as read tools", () => {
    for (const name of ["od_list_gears", "od_market_status", "od_gear_info"]) {
      expect(READ_TOOLS.some((t) => t.name === name)).toBe(true);
      expect(tool(name).execution).toBe(false);
    }
  });
  test("list_gears returns the compact rows and filters by underlying", async () => {
    const r = rig({ api });
    const all = await tool("od_list_gears").run(r.ctx, {}) as any;
    expect(all.count).toBe(2);
    expect(all.data.gears[0]).toEqual({ symbol: "TSLA-SPORT", underlying: "TSLA", power: "2", tollPerDayBps: "9.86", holdersReceive: false, buyable: true, reason: null, status: "ok" });
    expect(all.data.gears[0].cap).toBeUndefined();
    expect(((await tool("od_list_gears").run(r.ctx, { underlying: "nvda" })) as any).data.gears.map((g: any) => g.symbol)).toEqual(["NVDA-CRUISE"]);
    expect(tool("od_list_gears").input.safeParse({ underlying: "a b" }).success).toBe(false);
  });
  test("market_status matches the route for 5 names", async () => {
    const r = rig({ api });
    const whole = await tool("od_market_status").run(r.ctx, {}) as any;
    expect(whole.data.markets).toEqual(route.markets);
    for (const name of NAMES) {
      const one = await tool("od_market_status").run(r.ctx, { symbol: name.toLowerCase() }) as any;
      expect(one.data.markets).toEqual(route.markets.filter((m) => m.symbol === name));
    }
    const missing = await tool("od_market_status").run(r.ctx, { symbol: "XYZ" }).catch((e: any) => e);
    expect(missing).toBeInstanceOf(ToolError);
    expect(missing.code).toBe("UNKNOWN_MARKET");
  });
  test("gear_info has the formula, the limits and the can-fall-toward-zero line", async () => {
    const r = rig({ api });
    const out = await tool("od_gear_info").run(r.ctx, { gear: "TSLA-SPORT" }) as any;
    expect(out.data.formula).toContain("1/2 x p x (p - 1)");
    expect(out.data.limits).toMatchObject({ capUsd: "5000", spreadBps: 40, sellMode: "instant", buyable: true });
    expect(out.notes).toBe(GEAR_RISK_NOTES);
    expect(out.notes[0]).toContain("can fall toward zero");
    expect(r.calls.some((c) => c.startsWith("POST"))).toBe(false);
    void fakeApi;
  });
  test("fixed text passes the public denylist and has no em dash", () => {
    const text = GEAR_RISK_NOTES.join(" ");
    // The word denylist is private: the public sync leaves it out, so the public copy checks the em dash only.
    const path = join(import.meta.dir, "../../../.githooks/public-guard.denylist");
    if (existsSync(path)) {
      const denylist = readFileSync(path, "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("#"));
      expect(denylist.length).toBeGreaterThan(5);
      for (const pattern of denylist) expect(new RegExp(pattern, "i").test(text)).toBe(false);
    }
    expect(text.includes(String.fromCharCode(0x2014))).toBe(false);
  });
});
