import type { OpenAPIHono } from "@hono/zod-openapi";
import { latestReserve } from "../../db/queries/exit";
import { latestLedger } from "../../db/queries/governor";
import { readFreshness } from "../../db/queries/status";
import { CACHE } from "../http-cache";
import { defineRoute } from "../route-kit";
import { Iso, MetaFields, metaOf, z } from "../schemas";
import { nowOf, type ApiDependencies } from "../types";

/** Reserve over floor as a decimal text with 4 places (integer maths, rounded down); null when the floor is zero. */
export function ratioText(reserve: bigint, floor: bigint): string | null {
  if (floor <= 0n) return null;
  const scaled = (reserve * 10_000n) / floor;
  return `${scaled / 10_000n}.${(scaled % 10_000n).toString().padStart(4, "0")}`;
}

const ExitReserve = z.object({
  ...MetaFields,
  reserveUsdg: z.string(), floorUsdg: z.string(),
  ratio: z.string().nullable().openapi({ description: "Exit reserve divided by its floor, 4 decimal places. Under 1 means the reserve is below its floor and new buys wait." }),
  aboveFloor: z.boolean(), ringFenced: z.boolean(), readAt: Iso.nullable(), readAtBlock: z.string().nullable(),
}).openapi("ExitReserveLevel");
const Exposure = z.object({
  ...MetaFields,
  names: z.array(z.object({
    underlying: z.string(), delta: z.string(), gamma: z.string(), hedgeDelta: z.string(), residual: z.string(), ledgerAt: Iso, ledgerBlock: z.string(),
  })),
}).openapi("GovernorExposure");

/** The Governor's exit reserve level and exposure by name, from the indexed ledger. Postgres only, no chain read. */
export function registerGovernorReadRoutes(app: OpenAPIHono, deps: ApiDependencies): void {
  defineRoute(app, { method: "get", path: "/v1/governor/exit-reserve", summary: "Exit reserve level against its floor", description: "The latest indexed reserve and floor, and their ratio.", tag: "governor", response: ExitReserve, cache: CACHE.price, errors: [] }, async () => {
    const [fresh, log] = await Promise.all([readFreshness(deps.sql, nowOf(deps)), latestReserve(deps.sql)]);
    const reserve = log ? BigInt(log.balance) : 0n;
    const floor = log ? BigInt(log.floor) : 0n;
    return {
      ...metaOf(fresh), reserveUsdg: reserve.toString(), floorUsdg: floor.toString(), ratio: log ? ratioText(reserve, floor) : null,
      aboveFloor: log ? reserve > floor : false, ringFenced: log?.ringFenced ?? true, readAt: log?.ts.toISOString() ?? null, readAtBlock: log?.block ?? null,
    };
  });
  defineRoute(app, { method: "get", path: "/v1/governor/exposure", summary: "The Governor's exposure by name", description: "The latest ledger row for each underlying: delta, gamma, hedge delta and what is left unhedged (delta minus hedge delta), in raw USDG.", tag: "governor", response: Exposure, cache: CACHE.price, errors: [] }, async () => {
    const [fresh, ledger] = await Promise.all([readFreshness(deps.sql, nowOf(deps)), latestLedger(deps.sql)]);
    return {
      ...metaOf(fresh),
      names: ledger.map((r) => ({ underlying: r.underlying, delta: r.delta, gamma: r.gamma, hedgeDelta: r.hedgeDelta, residual: (BigInt(r.delta) - BigInt(r.hedgeDelta)).toString(), ledgerAt: r.ts.toISOString(), ledgerBlock: r.block })),
    };
  });
}
