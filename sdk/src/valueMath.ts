import { GEAR_POWERS, type GearName } from "./tollMath.js";

/**
 * The move in a gear's value for a move in the underlying price, before any toll: (1 + move)^p - 1.
 * `priceMove` is a fraction (0.1 is +10 percent). Sport +10 percent gives +0.21; Reverse +10 percent gives about -0.0909.
 * Throws when the price would fall to zero or below (a drop of 100 percent or more).
 */
export function valueMove(power: number, priceMove: number): number {
  if (!Number.isFinite(power) || !Number.isFinite(priceMove)) throw new RangeError("power and priceMove must be finite numbers");
  if (priceMove <= -1) throw new RangeError("priceMove must be above -1 (a fall of 100 percent or more has no value move)");
  return Math.pow(1 + priceMove, power) - 1;
}

/** The value move of a named gear for a price move. */
export function valueMoveFor(gear: GearName, priceMove: number): number {
  return valueMove(GEAR_POWERS[gear], priceMove);
}

/** A fraction as a percent string with the given places, for example 0.2100 to "21.0". */
export function asPercent(fraction: number, places = 1): string {
  return (fraction * 100).toFixed(places);
}
