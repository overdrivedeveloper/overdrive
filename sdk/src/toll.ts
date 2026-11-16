import type { Overdrive } from "./client.js";
import type { Operations } from "./generated.js";

type Ok<K extends keyof Operations> = Operations[K]["responses"] extends { 200: infer R } ? R : never;

/** One day of toll for a gear, as the API serves it. */
export type TollDay = Ok<"GET /v1/gears/{id}/toll-history">["days"][number];
/** One hourly value-per-token point for a gear. */
export type ValuePoint = Ok<"GET /v1/gears/{id}/value-history">["hours"][number];

/** The daily toll history of a gear, oldest first. `limit` is 1 to 720 (default 30). */
export async function readTollHistory(client: Overdrive, gear: string, limit?: number): Promise<TollDay[]> {
  const answer = await client.gearTollHistory(gear, limit === undefined ? {} : { limit });
  return answer.days;
}

/** The most recent toll day of a gear, or null when it has none yet. */
export async function readLatestToll(client: Overdrive, gear: string): Promise<TollDay | null> {
  const days = await readTollHistory(client, gear, 1);
  return days.length ? days[days.length - 1]! : null;
}
