import {expect, test} from 'bun:test';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {GEAR_LIMITS, chartPoints, tollSeries} from '../src/lib/tollChart';
import {GearsView} from '../src/pages/GearsPage';
import {createOverdriveService} from '../src/services/overdrive';

// 0.099 percent a day = 0.00099 / 86400 per second, as a wad
const perSec = (pctPerDay: number) => String(BigInt(Math.round((pctPerDay / 100 / 86400) * 1e18)));
const fixture = [
  {ts: '2026-11-10T01:00:00Z', tollPerSecWad: perSec(0.09)}, {ts: '2026-11-10T23:00:00Z', tollPerSecWad: perSec(0.1)},
  {ts: '2026-11-11T12:00:00Z', tollPerSecWad: perSec(0.12)}, {ts: '2026-11-12T12:00:00Z', tollPerSecWad: perSec(0.08)},
];

test('TU B4: chart renders from a fixture, one value per day in time order', () => {
  const s = tollSeries([...fixture].reverse());
  expect(s.map((d) => d.day)).toEqual(['2026-11-10', '2026-11-11', '2026-11-12']);
  expect(s[0]!.tollPct).toBeCloseTo(0.1, 4);
  expect(chartPoints(s).split(' ')).toHaveLength(3);
  const html = renderToStaticMarkup(createElement(GearsView, {gear: 'TSLA-SPORT', series: s}));
  expect(html).toContain('data-chart="ready"');
  expect(html).toContain('<polyline');
});

test('TU B4: empty data shows a plain message, and bad rows are skipped', () => {
  expect(renderToStaticMarkup(createElement(GearsView, {gear: 'TSLA-SPORT', series: []}))).toContain('No toll history yet');
  expect(tollSeries([{ts: 'nope', tollPerSecWad: '1'}, {ts: '2026-11-10T00:00:00Z', tollPerSecWad: 'x'}])).toEqual([]);
  expect(chartPoints([])).toBe('');
});

test('TU B4: the honest limits are on every gear page render', () => {
  for (const gear of ['TSLA-SPORT', 'NVDA-RACE', 'ETH-ECO', 'SPY-REV', 'BTC-CRUISE']) {
    const html = renderToStaticMarkup(createElement(GearsView, {gear, series: []}));
    for (const line of GEAR_LIMITS) expect(html).toContain(line);
    expect(html).toContain('never liquidated');
  }
});

test('TU B4: service.gearHistory calls the history route and returns null on failure', async () => {
  let url = '';
  const svc = createOverdriveService({apiOrigin: 'https://api.example.com', chainId: 4663}, async (u) => { url = String(u); return new Response(JSON.stringify({points: fixture}), {status: 200}); });
  expect((await svc.gearHistory('TSLA-SPORT', '30d'))!.points).toHaveLength(4);
  expect(url).toBe('https://api.example.com/v1/gears/TSLA-SPORT/history?range=30d');
  expect(await createOverdriveService({apiOrigin: '', chainId: 4663}, async () => new Response('{}', {status: 404})).gearHistory('x', '7d')).toBeNull();
});
