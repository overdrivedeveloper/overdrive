import {expect, test} from 'bun:test';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {buyGate, marketChips} from '../src/lib/market';
import {BuyButton, MarketStrip} from '../src/components/MarketStrip';

const g = (underlying: string, availability: any, canBuy = availability === 'available') => ({underlying, availability, canBuy});
const fixture = [g('TSLA', 'closed'), g('TSLA', 'closed'), g('NVDA', 'available'), g('SPY', 'paused'), g('ETH', 'available'), g('COIN', 'stale')];

test('TU B3: fixture shows open, closed and paused chips for 5 names', () => {
  const chips = marketChips(fixture);
  expect(chips).toEqual([{name: 'TSLA', state: 'closed'}, {name: 'NVDA', state: 'open'}, {name: 'SPY', state: 'paused'}, {name: 'ETH', state: 'open'}, {name: 'COIN', state: 'closed'}]);
  const html = renderToStaticMarkup(createElement(MarketStrip, {chips}));
  for (const s of ['open', 'closed', 'paused']) expect(html).toContain(`data-chip="${s}"`);
  expect(html).toContain('TSLA Closed');
});

test('TU B3: with MARKET_CLOSED the buy button is off and the reopen time shows in UTC', () => {
  const now = Date.UTC(2026, 10, 14, 12, 0, 0);
  const gate = buyGate({code: 'MARKET_CLOSED', message: 'closed', retryAfterMs: 48 * 3600_000 + 30 * 60_000}, now);
  expect(gate.disabled).toBe(true);
  const html = renderToStaticMarkup(createElement(BuyButton, {gate}));
  expect(html).toContain('disabled');
  expect(html).toContain('reopens at 2026-11-16 12:30 UTC');
});

test('TU B3: no error leaves the button on; a closed error with no time still explains', () => {
  expect(buyGate(null)).toEqual({disabled: false, label: 'Buy', note: null});
  expect(renderToStaticMarkup(createElement(BuyButton, {gate: buyGate(null)}))).not.toContain('disabled');
  expect(buyGate({code: 'MARKET_CLOSED', message: 'x'}).note).toContain('closed');
  expect(buyGate({code: 'FEED_PAUSED', message: 'x'}).disabled).toBe(true);
  expect(buyGate({code: 'CAP_REACHED', message: 'x'}).disabled).toBe(false);
});
