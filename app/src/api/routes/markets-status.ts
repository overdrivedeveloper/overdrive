import type { OpenAPIHono } from "@hono/zod-openapi";
import { readActivePauses, readFreshness } from "../../db/queries/status";
import { marketClock } from "../market-hours";
import { CACHE } from "../http-cache";
import { defineRoute } from "../route-kit";
import { Iso, MetaFields, metaOf, z } from "../schemas";
import { nowOf, type ApiDependencies } from "../types";

const MarketsStatus = z.object({
  ...MetaFields,
  markets: z.array(z.object({
    symbol: z.string(),
    kind: z.enum(["stock", "crypto"]),
    /** paused wins over the calendar: a paused market is paused whether or not its exchange is open. */
    state: z.enum(["open", "closed", "paused"]),
    session: z.enum(["regular", "extended", "always_on", "closed"]),
    nextOpenUtc: Iso.nullable(),
    nextCloseUtc: Iso.nullable(),
    pauseReason: z.string().nullable(),
  })),
}).openapi("MarketsStatus");

export function registerMarketsStatusRoutes(app: OpenAPIHono, deps: ApiDependencies): void {
  defineRoute(app, { method: "get", path: "/v1/markets/status", summary: "Which markets are open, closed or paused", description: "US stocks follow the 24/5 session calendar; crypto markets are always open. A pause (global or on that market) shows as paused.", tag: "system", response: MarketsStatus, cache: CACHE.price, errors: [] }, async () => {
    const now = nowOf(deps);
    const [pauses, fresh] = await Promise.all([readActivePauses(deps.sql), readFreshness(deps.sql, now)]);
    return {
      ...metaOf(fresh),
      markets: deps.deployment.markets.map((m) => {
        const clock = marketClock(m, now);
        const pause = pauses.find((p) => p.scope === "global" || (p.scope === "underlying" && p.ref === m.symbol));
        return {
          symbol: m.symbol, kind: m.kind, state: pause ? ("paused" as const) : clock.open ? ("open" as const) : ("closed" as const),
          session: clock.session, nextOpenUtc: clock.nextOpenUtc, nextCloseUtc: clock.nextCloseUtc, pauseReason: pause?.reason ?? null,
        };
      }),
    };
  });
}
