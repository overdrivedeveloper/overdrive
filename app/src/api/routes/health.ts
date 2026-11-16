import type { OpenAPIHono } from "@hono/zod-openapi";
import { readFreshness, readServices } from "../../db/queries/status";
import { DEGRADED_LAG_BLOCKS, healthOf } from "../../indexer/metrics";
import { defineRoute } from "../route-kit";
import { Iso, z } from "../schemas";
import { nowOf, type ApiDependencies } from "../types";

const Health = z.object({ ok: z.literal(true) }).openapi("Health");
const HealthV1 = z.object({
  /** True whenever the API itself answers; the deploy check reads this. Read `status` for the indexer. */
  ok: z.literal(true),
  status: z.enum(["ok", "degraded"]),
  /** Blocks the indexer is behind the chain head; null until the indexer has reported. */
  lagBlocks: z.number().int().nullable(),
  /** Degraded when lagBlocks is over this number. */
  degradedOverBlocks: z.number().int(),
  /** Events the indexer ingested per minute, over the last five minutes; null until it has reported. */
  eventsPerMinute: z.number().nullable(),
  lastIndexedBlock: z.string(),
  lastOk: Iso.nullable(),
}).openapi("HealthV1");

export function registerHealthRoutes(app: OpenAPIHono, deps: ApiDependencies): void {
  defineRoute(app, { method: "get", path: "/health", summary: "Liveness", tag: "system", response: Health, cache: "public, max-age=2", errors: [] }, async () => ({ ok: true as const }));
  defineRoute(app, { method: "get", path: "/v1/health", summary: "Health with indexer lag", description: "Status is ok when the indexer is at most 30 blocks behind the chain head, degraded when it is further behind or has not reported.", tag: "system", response: HealthV1, cache: "public, max-age=2", errors: [] }, async () => {
    const fresh = await readFreshness(deps.sql, nowOf(deps));
    const indexer = (await readServices(deps.sql)).find((s) => s.job === "indexer");
    const lag = fresh.lagBlocks === null ? null : BigInt(fresh.lagBlocks);
    const rate = indexer?.meta.eventsPerMinute;
    return {
      ok: true as const,
      status: fresh.stale ? ("degraded" as const) : healthOf(lag),
      lagBlocks: lag === null ? null : Number(lag),
      degradedOverBlocks: Number(DEGRADED_LAG_BLOCKS),
      eventsPerMinute: typeof rate === "number" ? rate : null,
      lastIndexedBlock: fresh.asOfBlock,
      lastOk: fresh.lastOk,
    };
  });
}
