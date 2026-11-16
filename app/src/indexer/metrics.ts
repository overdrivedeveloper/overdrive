// Indexer lag and event rate: pure helpers the ingest loop writes into service_status.meta and /v1/health reads back.

/** The API calls the indexer "degraded" when it is more than this many blocks behind the chain head. */
export const DEGRADED_LAG_BLOCKS = 30n;
const RATE_WINDOW_MS = 5 * 60_000;

/** Lag gauge: chain head minus the last indexed block, never negative. */
export function lagOf(head: bigint, indexed: bigint): bigint {
  return head > indexed ? head - indexed : 0n;
}

export type HealthState = "ok" | "degraded";
/** ok at or under 30 blocks behind; degraded over 30, or when no lag has been reported yet. */
export function healthOf(lag: bigint | null): HealthState {
  return lag !== null && lag <= DEGRADED_LAG_BLOCKS ? "ok" : "degraded";
}

/** Events ingested per minute over a sliding five minute window. */
export class EventRate {
  private readonly samples: { at: number; count: number }[] = [];
  record(count: number, nowMs: number): void {
    if (count > 0) this.samples.push({ at: nowMs, count });
    this.trim(nowMs);
  }
  perMinute(nowMs: number): number {
    this.trim(nowMs);
    const total = this.samples.reduce((sum, s) => sum + s.count, 0);
    return Math.round((total / (RATE_WINDOW_MS / 60_000)) * 100) / 100;
  }
  private trim(nowMs: number): void {
    while (this.samples.length > 0 && nowMs - this.samples[0]!.at > RATE_WINDOW_MS) this.samples.shift();
  }
}
