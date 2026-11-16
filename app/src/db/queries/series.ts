import type { Sql } from "postgres";

export interface TollDay { day: string; tollPerSecWad: string; nf: string; at: string }
/** The last accrual of each UTC day for a gear, newest `limit` days, oldest first. */
export async function tollByDay(sql: Sql, gearId: string, limit: number): Promise<TollDay[]> {
  const rows = await sql<{ day: string; toll: string; nf: string; ts: Date }[]>`
    SELECT * FROM (
      SELECT DISTINCT ON (date_trunc('day', ts AT TIME ZONE 'UTC')) to_char(ts AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, toll::text AS toll, nf::text AS nf, ts
      FROM nf_history WHERE gear = ${gearId}
      ORDER BY date_trunc('day', ts AT TIME ZONE 'UTC') DESC, ts DESC, block DESC, log_index DESC
    ) d ORDER BY day DESC LIMIT ${limit}`;
  return rows.reverse().map((r) => ({ day: r.day, tollPerSecWad: r.toll, nf: r.nf, at: r.ts.toISOString() }));
}

export interface ValueHour { hour: string; valuePerTokenWad: string; trades: number }
/** Value per token of a gear: the last trade of each UTC hour, newest `limit` hours, oldest first. */
export async function valueByHour(sql: Sql, gearId: string, limit: number): Promise<ValueHour[]> {
  const rows = await sql<{ hour: Date; value: string; trades: number }[]>`
    SELECT * FROM (
      SELECT DISTINCT ON (date_trunc('hour', ts)) date_trunc('hour', ts) AS hour, value_per_token::text AS value,
        (count(*) OVER (PARTITION BY date_trunc('hour', ts)))::int AS trades
      FROM trades WHERE gear = ${gearId} AND value_per_token IS NOT NULL
      ORDER BY date_trunc('hour', ts) DESC, ts DESC, block DESC, log_index DESC
    ) h ORDER BY hour DESC LIMIT ${limit}`;
  return rows.reverse().map((r) => ({ hour: r.hour.toISOString(), valuePerTokenWad: r.value, trades: r.trades }));
}
