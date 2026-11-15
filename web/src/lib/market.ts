import type {Availability, MarketGear, ServiceError} from '../services/contract';

export type ChipState = 'open' | 'closed' | 'paused';
export type MarketChip = {name: string; state: ChipState};

/** One chip per market name. A name is open if any of its gears can be bought; paused beats closed. */
export function marketChips(gears: Pick<MarketGear, 'underlying' | 'availability' | 'canBuy'>[]): MarketChip[] {
  const byName = new Map<string, Availability[]>();
  for (const g of gears) byName.set(g.underlying, [...(byName.get(g.underlying) ?? []), g.canBuy ? 'available' : g.availability]);
  return [...byName].map(([name, av]) => ({
    name,
    state: av.includes('available') ? 'open' : av.includes('paused') ? 'paused' : 'closed',
  }));
}

export type BuyGate = {disabled: boolean; label: string; note: string | null};

/** The buy button state for a quote error. MARKET_CLOSED switches the button off and says when the market reopens (UTC). */
export function buyGate(error: Pick<ServiceError, 'code' | 'message' | 'retryAfterMs'> | null, nowMs: number = Date.now()): BuyGate {
  if (!error) return {disabled: false, label: 'Buy', note: null};
  if (error.code === 'MARKET_CLOSED') {
    const reopen = typeof error.retryAfterMs === 'number' && error.retryAfterMs > 0
      ? new Date(nowMs + error.retryAfterMs).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : null;
    return {disabled: true, label: 'Market closed', note: reopen ? `This market is closed. It reopens at ${reopen}.` : 'This market is closed. Check back when it reopens.'};
  }
  if (error.code === 'FEED_PAUSED') return {disabled: true, label: 'Paused', note: 'Buying is paused for this market.'};
  return {disabled: false, label: 'Buy', note: null};
}
