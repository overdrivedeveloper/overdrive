import type { Overdrive } from "./client.js";
import type { Operations } from "./generated.js";

type Ok<K extends keyof Operations> = Operations[K]["responses"] extends { 200: infer R } ? R : never;

/** One underlying name with its market state, session and next open or close in UTC. */
export type MarketRow = Ok<"GET /v1/markets/status">["markets"][number];

/** Every market the API lists. */
export async function readMarkets(client: Overdrive): Promise<MarketRow[]> {
  return (await client.marketsStatus()).markets;
}

/** The market row for one name (case does not matter), or null when the API does not list it. */
export async function readMarket(client: Overdrive, symbol: string): Promise<MarketRow | null> {
  const wanted = symbol.trim().toUpperCase();
  return (await readMarkets(client)).find((row) => row.symbol.toUpperCase() === wanted) ?? null;
}

/** The names whose market is open right now. */
export async function readOpenMarkets(client: Overdrive): Promise<string[]> {
  return (await readMarkets(client)).filter((row) => row.state === "open").map((row) => row.symbol);
}
