import { formatUnits } from "viem";
import { ToolError } from "./api-client";

// TU A12. An optional spend cap for one server session, set by the person running the server (MCP_SESSION_LIMIT_USDG, raw
// 6 dp). It sits on top of the owner's on-chain policy and can only make a refusal more likely, never less: the router
// still enforces budget, per-trade limit, expiry and markets whatever this says. Spend counts only after a send.

export interface SessionLimit {
  /** The cap in raw USDG (6 dp). */
  readonly limitUsdg: bigint;
  /** Raw USDG already sent in this session. */
  spent(): bigint;
  /** Throws LIMIT_EXCEEDED when `amountUsdg` would push the session total above the cap. */
  check(amountUsdg: bigint): void;
  /** Call once a transaction was sent. */
  record(amountUsdg: bigint): void;
}

export function createSessionLimit(limitUsdg: bigint): SessionLimit {
  if (limitUsdg < 0n) throw new RangeError("The session limit cannot be negative.");
  let spent = 0n;
  return {
    limitUsdg,
    spent: () => spent,
    check(amountUsdg) {
      if (spent + amountUsdg > limitUsdg) {
        throw new ToolError("LIMIT_EXCEEDED", "This amount is above the session limit, so nothing was prepared or sent.", {
          limit: limitUsdg.toString(), amount: amountUsdg.toString(), spent: spent.toString(), remaining: (limitUsdg > spent ? limitUsdg - spent : 0n).toString(),
          display: { limitUsdg: formatUnits(limitUsdg, 6), amountUsdg: formatUnits(amountUsdg, 6), spentUsdg: formatUnits(spent, 6) },
        });
      }
    },
    record(amountUsdg) { spent += amountUsdg; },
  };
}
