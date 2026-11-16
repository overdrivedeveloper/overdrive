/** The five gear powers. Offline: nothing here calls the network. */
export const GEAR_POWERS = { CRUISE: 1.5, SPORT: 2, RACE: 3, ECO: 0.5, REVERSE: -1 } as const;
export type GearName = keyof typeof GEAR_POWERS;

/** The published formula divides by 365 days for every gear. */
export const TOLL_DAYS_PER_YEAR = 365;

function check(power: number, sigma: number): void {
  if (!Number.isFinite(power)) throw new RangeError("power must be a finite number");
  if (!Number.isFinite(sigma) || sigma < 0) throw new RangeError("sigma must be a finite number of 0 or more (0.6 means 60 percent a year)");
}

/**
 * Daily toll as a fraction of value: 1/2 x p x (p - 1) x sigma^2 / 365 (the published formula, usage term not included).
 * TSLA Sport (p 2) at sigma 0.6 gives about 0.00099. Eco (p 0.5) is negative: holders receive.
 */
export function dailyToll(power: number, sigma: number): number {
  check(power, sigma);
  return (power * (power - 1) * sigma * sigma) / 2 / TOLL_DAYS_PER_YEAR;
}

/** Same as dailyToll, in basis points (1 bp = 0.0001). */
export function dailyTollBps(power: number, sigma: number): number {
  return dailyToll(power, sigma) * 10_000;
}

/** True when holders receive the toll (the power is between 0 and 1). */
export function holdersReceiveToll(power: number): boolean {
  return power * (power - 1) < 0;
}

/** The daily toll of a named gear at a sigma. */
export function dailyTollFor(gear: GearName, sigma: number): number {
  return dailyToll(GEAR_POWERS[gear], sigma);
}
