import { describe, expect, test } from "bun:test";
import { asPercent, dailyToll, dailyTollBps, dailyTollFor, holdersReceiveToll, valueMove, valueMoveFor } from "../src";

describe("offline toll math", () => {
  test("TSLA Sport at 0.6 is 0.00099 a day", () => {
    expect(Math.abs(dailyTollFor("SPORT", 0.6) - 0.00099)).toBeLessThan(1e-5);
    expect(dailyTollBps(2, 0.6)).toBeCloseTo(9.863, 2);
  });
  test("SPY Sport and NVDA Cruise examples from the published formula", () => {
    expect(dailyToll(2, 0.18)).toBeCloseTo(0.0324 / 365, 9);
    expect(dailyToll(1.5, 0.5)).toBeCloseTo(0.000257, 6);
  });
  test("Eco is negative and holders receive; power 1 costs nothing", () => {
    expect(dailyToll(0.5, 0.6)).toBeLessThan(0);
    expect(holdersReceiveToll(0.5)).toBe(true);
    expect(holdersReceiveToll(2)).toBe(false);
    expect(dailyToll(1, 0.6)).toBe(0);
  });
  test("bad input throws", () => {
    expect(() => dailyToll(2, -0.1)).toThrow(RangeError);
    expect(() => dailyToll(NaN, 0.5)).toThrow(RangeError);
  });
});

describe("offline value move", () => {
  test("a +10 percent price move", () => {
    expect(asPercent(valueMoveFor("SPORT", 0.1))).toBe("21.0");
    expect(asPercent(valueMoveFor("CRUISE", 0.1))).toBe("15.4");
    expect(asPercent(valueMoveFor("ECO", 0.1))).toBe("4.9");
    expect(asPercent(valueMoveFor("REVERSE", 0.1))).toBe("-9.1");
  });
  test("a fall is not symmetric and zero move is zero", () => {
    expect(valueMove(2, -0.1)).toBeCloseTo(-0.19, 10);
    expect(valueMove(3, 0)).toBe(0);
  });
  test("a fall of 100 percent or more throws", () => {
    expect(() => valueMove(2, -1)).toThrow(RangeError);
    expect(() => valueMove(2, Infinity)).toThrow(RangeError);
  });
});
