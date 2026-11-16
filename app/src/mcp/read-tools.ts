import { z } from "zod";
import { ToolError } from "./api-client";
import type { ToolDefinition } from "./tools";

// Read-only tools for agents (TU A10). Every value that came from the API is returned inside `data`; the only fixed
// text is the static notes below. Nothing here signs, sends or builds a transaction.

const defineTool = <T extends z.ZodObject>(tool: ToolDefinition<T>): ToolDefinition<T> => tool;
const record = (value: unknown): Record<string, unknown> => (value && typeof value === "object" ? value as Record<string, unknown> : {});
const symbolText = z.string().min(1).max(40).regex(/^[A-Za-z0-9./_-]+$/);
const gearRef = z.string().min(1).max(80).regex(/^[A-Za-z0-9./_-]+$/).describe("Gear symbol such as TSLA-SPORT, or its bytes32 id.");

/** Said in every gear_info answer, in fixed words. */
export const GEAR_RISK_NOTES = [
  "A gear can fall toward zero. Its value follows the underlying price to a power, so a large enough move against it takes most of its value, and a convex gear falls faster than the price on the way down.",
  "Holders are never liquidated. The cost of holding is the daily toll, taken through the normalisation factor.",
] as const;

const listGears = defineTool({
  name: "od_list_gears",
  description: "A compact list of the gears: symbol, underlying, power, daily toll in basis points, and whether buys are open now. Use od_gear_info for one gear in full. Read only.",
  input: z.object({ underlying: symbolText.optional() }).strict(),
  execution: false,
  async run(context, args) {
    const body = record(await context.api.get("/v1/gears"));
    let rows = Array.isArray(body.gears) ? body.gears as Array<Record<string, unknown>> : [];
    if (args.underlying) rows = rows.filter((g) => String(g.underlying).toLowerCase() === args.underlying!.toLowerCase());
    const gears = rows.map((g) => ({ symbol: g.symbol, underlying: g.underlying, power: g.power, tollPerDayBps: g.tollPerDayBps, holdersReceive: g.holdersReceive, buyable: g.buyable, reason: g.reason ?? null, status: g.status }));
    return { data: { stale: body.stale, asOf: body.asOf, gears }, count: gears.length };
  },
});

const marketStatus = defineTool({
  name: "od_market_status",
  description: "Which underlying markets are open, closed or paused, with the next open and close in UTC. Pass symbol for one name. Same data as the markets status route. Read only.",
  input: z.object({ symbol: symbolText.optional() }).strict(),
  execution: false,
  async run(context, args) {
    const body = record(await context.api.get("/v1/markets/status"));
    let markets = Array.isArray(body.markets) ? body.markets as Array<Record<string, unknown>> : [];
    if (args.symbol) {
      markets = markets.filter((m) => String(m.symbol).toLowerCase() === args.symbol!.toLowerCase());
      if (markets.length === 0) throw new ToolError("UNKNOWN_MARKET", "This market is not listed.");
    }
    return { data: { ...body, markets }, count: markets.length };
  },
});

const gearInfo = defineTool({
  name: "od_gear_info",
  description: "One gear in full: power, price, value per token, daily toll, spread, cap and sell mode, with the published toll formula and a plain note that a gear can fall toward zero. Read only.",
  input: z.object({ gear: gearRef }).strict(),
  execution: false,
  async run(context, args) {
    const [one, formula] = await Promise.all([context.api.get(`/v1/gears/${encodeURIComponent(args.gear)}`), context.api.get("/v1/tolls/formula")]);
    const gear = record(record(one).gear);
    const f = record(formula);
    return {
      data: { gear, formula: f.formula, constants: f.constants, limits: { capUsd: gear.cap, openValueUsd: gear.openValue, spreadBps: gear.spreadBps, sellMode: gear.sellMode, buyable: gear.buyable, reason: gear.reason ?? null } },
      notes: GEAR_RISK_NOTES,
    };
  },
});

export const READ_INFO_TOOLS: readonly ToolDefinition<any>[] = [listGears, marketStatus, gearInfo];
