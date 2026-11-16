import type { OpenAPIHono } from "@hono/zod-openapi";
import { getGear } from "../../db/queries/gears";
import { tollByDay, valueByHour } from "../../db/queries/series";
import { readFreshness } from "../../db/queries/status";
import { round6 } from "../gear-view";
import { resolveGear } from "../resolve";
import { defineRoute } from "../route-kit";
import { Iso, MetaFields, metaOf, notFound, z } from "../schemas";
import { SECONDS_PER_DAY } from "../../db/queries/tolls";
import { nowOf, type ApiDependencies } from "../types";

/** Most rows a history route returns; a bigger `limit` is cut to this, never refused. */
export const HISTORY_MAX_ROWS = 720;

const LimitQuery = (fallback: number) => z.object({ limit: z.coerce.number().int().positive().default(fallback).openapi({ description: `Newest rows to return, at most ${HISTORY_MAX_ROWS}; a larger number is cut to ${HISTORY_MAX_ROWS}.` }) });
const capped = (limit: number) => Math.min(limit, HISTORY_MAX_ROWS);
const IdParam = z.object({ id: z.string().min(1).max(80) });

const TollHistory = z.object({
  ...MetaFields, symbol: z.string(), limit: z.number().int(),
  days: z.array(z.object({ date: z.string(), at: Iso, tollPerDayBps: z.string(), holdersReceive: z.boolean(), tollPerSecWad: z.string(), nf: z.string() })),
}).openapi("TollHistory");
const ValueHistory = z.object({
  ...MetaFields, symbol: z.string(), limit: z.number().int(),
  hours: z.array(z.object({ hour: Iso, valuePerTokenWad: z.string(), trades: z.number().int() })),
}).openapi("ValueHistory");

/** Daily toll and hourly value series per gear, from the indexed accruals and trades. Postgres only. */
export function registerSeriesHistoryRoutes(app: OpenAPIHono, deps: ApiDependencies): void {
  defineRoute(app, { method: "get", path: "/v1/gears/{id}/toll-history", summary: "Daily toll history of a gear", description: "One row per UTC day, the last indexed accrual of that day, oldest first.", tag: "gears", params: IdParam, query: LimitQuery(30), response: TollHistory, cache: "public, max-age=30", errors: [400, 404] }, async (context, { params, query }) => {
    const ref = resolveGear(deps.deployment, params.id);
    if (!ref || !(await getGear(deps.sql, ref.id))) return notFound(context, ref ? "Gear not indexed yet." : "Unknown gear.");
    const limit = capped(query.limit);
    const [rows, fresh] = await Promise.all([tollByDay(deps.sql, ref.id, limit), readFreshness(deps.sql, nowOf(deps))]);
    return {
      ...metaOf(fresh), symbol: ref.symbol, limit,
      days: rows.map((r) => ({ date: r.day, at: r.at, tollPerDayBps: round6(BigInt(r.tollPerSecWad) * SECONDS_PER_DAY), holdersReceive: BigInt(r.tollPerSecWad) < 0n, tollPerSecWad: r.tollPerSecWad, nf: r.nf })),
    };
  });
  defineRoute(app, { method: "get", path: "/v1/gears/{id}/value-history", summary: "Hourly value per token of a gear", description: "One row per UTC hour that had a trade: the last traded value per token in that hour, oldest first.", tag: "gears", params: IdParam, query: LimitQuery(168), response: ValueHistory, cache: "public, max-age=30", errors: [400, 404] }, async (context, { params, query }) => {
    const ref = resolveGear(deps.deployment, params.id);
    if (!ref || !(await getGear(deps.sql, ref.id))) return notFound(context, ref ? "Gear not indexed yet." : "Unknown gear.");
    const limit = capped(query.limit);
    const [hours, fresh] = await Promise.all([valueByHour(deps.sql, ref.id, limit), readFreshness(deps.sql, nowOf(deps))]);
    return { ...metaOf(fresh), symbol: ref.symbol, limit, hours };
  });
}
