// What the API says about a market's hours: the same 24/5 US equity calendar the crank pushes to the chain, read at a given time.
import { computeSessions, mergeWindows, MAX_UINT64, type SessionKind } from "../crank/sessions";
import type { Deployment } from "../lib/deployments";

export interface MarketClock {
  /** open = trading now (regular or extended hours, or a crypto market); closed = the calendar says shut. */
  open: boolean;
  session: SessionKind;
  /** Start of the next open window, UTC ISO; null when open now or when the calendar cannot say. */
  nextOpenUtc: string | null;
  /** End of the current window, UTC ISO; null when closed or always on. */
  nextCloseUtc: string | null;
}

const iso = (seconds: bigint) => new Date(Number(seconds) * 1000).toISOString();

export function marketClock(market: Deployment["markets"][number], now: Date): MarketClock {
  if (market.kind === "crypto" || market.alwaysOpen) return { open: true, session: "always_on", nextOpenUtc: null, nextCloseUtc: null };
  const nowSeconds = BigInt(Math.floor(now.getTime() / 1000));
  const sessions = computeSessions(now, "us_equity", 30);
  const here = sessions.find((s) => s.open <= nowSeconds && nowSeconds < s.close);
  const windows = mergeWindows(sessions);
  if (here) {
    const window = windows.find((w) => w.open <= nowSeconds && nowSeconds < w.close)!;
    return { open: true, session: here.kind, nextOpenUtc: null, nextCloseUtc: window.close < MAX_UINT64 ? iso(window.close) : null };
  }
  const next = windows.find((w) => w.open > nowSeconds);
  return { open: false, session: "closed", nextOpenUtc: next ? iso(next.open) : null, nextCloseUtc: null };
}
