import { formatUnits } from "viem";
import { z } from "zod";
import { dailyToll } from "../../../sdk/src/tollMath";
import { ToolError } from "./api-client";
import type { ToolDefinition } from "./tools";

// TU A11. toll_estimate uses the SDK's offline helper (sdk/src/tollMath.ts), so the two cannot drift. explain_quote builds
// its sentences from fixed words and numbers it has checked; it never pastes text that came from the API (R7).

const defineTool = <T extends z.ZodObject>(tool: ToolDefinition<T>): ToolDefinition<T> => tool;
const record = (value: unknown): Record<string, unknown> => (value && typeof value === "object" ? value as Record<string, unknown> : {});
const rawInt = z.string().regex(/^[1-9]\d{0,38}$|^0$/);
const gearRef = z.string().min(1).max(80).regex(/^[A-Za-z0-9./_-]+$/);
const BLOCK_WORDS: Record<string, string> = {
  CLOSED: "The underlying market is closed, so this cannot run now.", PAUSED: "This gear is paused, so this cannot run now.", CAP_REACHED: "The gear's cap is reached, so new buys wait.",
  STALE: "A price or volatility feed is too old, so this cannot run now.", BELOW_MIN: "The amount is under the minimum.", RESERVE_FLOOR: "The exit reserve is under its floor, so new buys wait.",
  UPSTREAM: "A data source did not answer, so this cannot run now.", QUEUED: "A sell of this size is queued, not instant.",
};
const num = (value: unknown): number | null => {
  const n = typeof value === "number" ? value : typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value) ? Number(value) : NaN;
  return Number.isFinite(n) ? n : null;
};
const places = (n: number, p: number) => n.toFixed(p).replace(/\.?0+$/, "") || "0";

export interface TollEstimate { power: number; sigma: number; tollPerDay: number; tollPerDayBps: number; tollPer30Days: number; holdersReceive: boolean }

const tollEstimate = defineTool({
  name: "od_toll_estimate",
  description: "Estimate the daily toll offline from a power and a yearly volatility (sigma, 0.6 means 60 percent), or from a gear name using the power and latest sigma the API serves. Same maths as the SDK helper. An estimate, not a quote. Read only.",
  input: z.object({ power: z.number().min(-1).max(3).optional(), sigma: z.number().min(0).max(5).optional(), gear: gearRef.optional() }).strict(),
  execution: false,
  async run(context, args) {
    let power = args.power;
    let sigma = args.sigma;
    let source: "arguments" | "api" = "arguments";
    if (args.gear) {
      const gear = record(record(await context.api.get(`/v1/gears/${encodeURIComponent(args.gear)}`)).gear);
      const servedPower = num(gear.power);
      const servedSigmaBps = num(gear.sigmaBps);
      if (power === undefined && servedPower !== null) power = servedPower;
      if (sigma === undefined && servedSigmaBps !== null) sigma = servedSigmaBps / 10_000;
      source = "api";
    }
    if (power === undefined) throw new ToolError("BAD_ARGUMENTS", "Give a power, or a gear the API knows.");
    if (sigma === undefined) throw new ToolError("BAD_ARGUMENTS", "Give a sigma (yearly volatility as a fraction), or a gear that has a posted sigma.");
    const tollPerDay = dailyToll(power, sigma);
    const estimate: TollEstimate = { power, sigma, tollPerDay, tollPerDayBps: tollPerDay * 10_000, tollPer30Days: tollPerDay * 30, holdersReceive: tollPerDay < 0 };
    return { data: estimate, source, note: "An estimate from the published formula, usage term not included. The quote shows the toll that applies." };
  },
});

export function explainQuoteText(gear: string, side: "buy" | "sell", quote: Record<string, unknown>): string {
  const inDecimals = side === "buy" ? 6 : 18;
  const outDecimals = side === "buy" ? 18 : 6;
  const inUnit = side === "buy" ? "USDG" : "tokens";
  const outUnit = side === "buy" ? "tokens" : "USDG";
  const parts: string[] = [];
  const amountIn = typeof quote.amountIn === "string" && /^\d+$/.test(quote.amountIn) ? formatUnits(BigInt(quote.amountIn), inDecimals) : null;
  const amountOut = typeof quote.amountOut === "string" && /^\d+$/.test(quote.amountOut) ? formatUnits(BigInt(quote.amountOut), outDecimals) : null;
  parts.push(`Quote to ${side} gear ${gear}${amountIn ? `: ${amountIn} ${inUnit} in` : ""}${amountOut ? `, about ${amountOut} ${outUnit} out` : ""}.`);
  const spread = num(quote.spreadBps);
  if (spread !== null) parts.push(`The spread is ${spread} basis points (${places(spread / 100, 2)} percent).`);
  const toll = num(quote.tollPerDayBps);
  if (toll !== null) parts.push(`The daily toll is ${places(toll, 4)} basis points of value (${places(toll / 100, 4)} percent a day)${toll < 0 ? ", which holders receive" : ""}.`);
  const breakeven = num(quote.breakevenDays);
  if (breakeven !== null && side === "buy") parts.push(`The spread is earned back in about ${places(breakeven, 1)} days of price movement at the current toll.`);
  const code = typeof quote.code === "string" ? quote.code : null;
  if (quote.stale === true) parts.push(BLOCK_WORDS.STALE!);
  else if (code && BLOCK_WORDS[code]) parts.push(BLOCK_WORDS[code]!);
  else if (quote.buyable === true) parts.push("This quote is executable now.");
  else parts.push("This quote is not executable now.");
  return parts.join(" ");
}

const explainQuote = defineTool({
  name: "od_explain_quote",
  description: "Get a quote for a buy (usdg, raw 6 dp) or a sell (tokens, raw 18 dp) and have it described in plain words: the gear, the spread, the daily toll and whether it can run now. Read only; nothing is sent.",
  input: z.object({ gear: gearRef, side: z.enum(["buy", "sell"]), usdg: rawInt.optional(), tokens: rawInt.optional() }).strict(),
  execution: false,
  async run(context, args) {
    if (args.side === "buy" && !args.usdg) throw new ToolError("BAD_ARGUMENTS", "A buy quote needs usdg.");
    if (args.side === "sell" && !args.tokens) throw new ToolError("BAD_ARGUMENTS", "A sell quote needs tokens.");
    const amount = args.side === "buy" ? `usdg=${args.usdg}` : `tokens=${args.tokens}`;
    const quote = record(await context.api.get(`/v1/quote?gear=${encodeURIComponent(args.gear)}&side=${args.side}&${amount}`));
    return { explanation: explainQuoteText(args.gear, args.side, quote), data: quote };
  },
});

export const ESTIMATE_TOOLS: readonly ToolDefinition<any>[] = [tollEstimate, explainQuote];
