// Toll history for a gear page. Input is the API history points (/v1/gears/{id}/history); output is one daily toll value per UTC day.
export type HistoryPoint = {ts: string; tollPerSecWad: string};
export type TollDay = {day: string; tollPct: number};

const WAD = 1e18;
/** Last point of each UTC day, converted to percent of token value per day (toll per second x 86400). Sorted by time. */
export function tollSeries(points: HistoryPoint[]): TollDay[] {
  const byDay = new Map<string, {t: number; pct: number}>();
  for (const p of points) {
    const t = Date.parse(p.ts);
    if (!Number.isFinite(t)) continue;
    let sec: number;
    try { sec = Number(BigInt(p.tollPerSecWad)) / WAD; } catch { continue; }
    const day = new Date(t).toISOString().slice(0, 10);
    const prev = byDay.get(day);
    if (!prev || t >= prev.t) byDay.set(day, {t, pct: sec * 86400 * 100});
  }
  return [...byDay].sort(([a], [b]) => (a < b ? -1 : 1)).map(([day, v]) => ({day, tollPct: v.pct}));
}

/** SVG polyline points in a w x h box. A flat series is drawn mid-height. */
export function chartPoints(series: TollDay[], w = 320, h = 96): string {
  if (series.length === 0) return '';
  const vals = series.map((s) => s.tollPct);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const x = (i: number) => (series.length === 1 ? w / 2 : (i / (series.length - 1)) * w);
  const y = (v: number) => (hi === lo ? h / 2 : h - ((v - lo) / (hi - lo)) * h);
  return series.map((s, i) => `${x(i).toFixed(1)},${y(s.tollPct).toFixed(1)}`).join(' ');
}

/** The honest limits, shown on every gear page. Plain words, no promises. */
export const GEAR_LIMITS: readonly string[] = [
  'A gear can fall toward zero if its market falls far enough. It never goes below zero.',
  'Holders are never liquidated. The cost of holding is a daily toll, shown as a share of token value.',
  'Gains and losses are larger than the market for Sport, and Cruise follows it at 1.5 times. Race, Eco and Reverse: Coming soon. Figures are before toll and costs.',
  'Gears can close, pause or reach a market cap. Spreads are wider outside market hours.',
];
