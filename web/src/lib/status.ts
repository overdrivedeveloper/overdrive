// Status page logic: turns the API health answer into one plain state. Pure, no network.
export const LAG_DEGRADED_BLOCKS = 30;
export type StatusState = {kind: 'healthy' | 'degraded' | 'unreachable'; headline: string; detail: string; lagBlocks: number | null};

/** Accepts /health ({ok}) and /v1/health ({ok|status, lagBlocks}) so the page works before and after the API grows. */
export function parseHealth(body: unknown): StatusState {
  const b = (body ?? null) as {ok?: unknown; status?: unknown; lagBlocks?: unknown} | null;
  if (!b || typeof b !== 'object') return {kind: 'unreachable', headline: 'Status unknown', detail: 'The status check could not be read. Try again in a minute.', lagBlocks: null};
  const lag = typeof b.lagBlocks === 'number' && Number.isFinite(b.lagBlocks) ? b.lagBlocks : null;
  const bad = b.ok === false || b.status === 'degraded' || (lag !== null && lag > LAG_DEGRADED_BLOCKS);
  if (bad) {
    const why = lag !== null && lag > LAG_DEGRADED_BLOCKS ? ` The indexer is ${lag} blocks behind the chain.` : '';
    return {kind: 'degraded', headline: 'Degraded', detail: `The API reports a problem, so some numbers may be late.${why}`, lagBlocks: lag};
  }
  const detail = lag !== null ? `The API is healthy. The indexer is ${lag} blocks behind the chain.` : 'The API is healthy.';
  return {kind: 'healthy', headline: 'Healthy', detail, lagBlocks: lag};
}
