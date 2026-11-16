import type { Overdrive } from "./client.js";
import type { Operations } from "./generated.js";

type Ok<K extends keyof Operations> = Operations[K]["responses"] extends { 200: infer R } ? R : never;

/** The exit reserve against its floor. */
export type ExitReserveLevel = Ok<"GET /v1/governor/exit-reserve">;
/** The Governor's delta, gamma and hedge for one underlying name. */
export type ExposureRow = Ok<"GET /v1/governor/exposure">["names"][number];

/** The exit reserve level. `ratio` is a decimal string (reserve over floor) or null before the first read. */
export async function readExitReserve(client: Overdrive): Promise<ExitReserveLevel> {
  return client.exitReserve();
}

/** True only when the API reports the reserve at or above its floor. Unknown counts as not above. */
export async function isReserveAboveFloor(client: Overdrive): Promise<boolean> {
  const level = await client.exitReserve();
  return level.aboveFloor === true && level.ratio !== null;
}

/** Every name's exposure row. */
export async function readExposure(client: Overdrive): Promise<ExposureRow[]> {
  return (await client.governorExposure()).names;
}

/** The exposure row for one underlying name (case does not matter), or null. */
export async function readExposureFor(client: Overdrive, underlying: string): Promise<ExposureRow | null> {
  const wanted = underlying.trim().toUpperCase();
  return (await readExposure(client)).find((row) => row.underlying.toUpperCase() === wanted) ?? null;
}
