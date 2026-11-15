// Calculator maths, kept in step with the published formula: toll per day = 1/2 x p x (p - 1) x sigma^2 / 365 (before usage).
// A gear's value follows price^p, so a market move m gives (1 + m)^p - 1. Both are before daily toll and trading costs.
// Launch scope (D10): only Cruise and Sport are live, so only they are selectable.
export const GEAR_POWERS = {Cruise: 1.5, Sport: 2} as const;
export type GearName = keyof typeof GEAR_POWERS;

/** Daily toll as a percent of token value. sigmaPct is annual volatility in percent (60 means 60 percent). Negative means holders receive. */
export function dailyTollPct(power: number, sigmaPct: number): number {
  const sigma = sigmaPct / 100;
  return (0.5 * power * (power - 1) * sigma * sigma / 365) * 100;
}

/** Gear move in percent for a market move in percent, before toll and costs. Null when the result is not defined (a negative price, or a total loss on a gear with a negative power). */
export function gearMovePct(power: number, marketMovePct: number): number | null {
  const base = 1 + marketMovePct / 100;
  if (base === 0) return power > 0 ? -100 : null;
  if (base < 0) return Number.isInteger(power) && power > 0 ? (Math.pow(base, power) - 1) * 100 : null;
  return (Math.pow(base, power) - 1) * 100;
}

export const fmtPct = (v: number, digits: number): string => `${v > 0 ? '+' : v < 0 ? '-' : ''}${Math.abs(v).toFixed(digits)}%`;
