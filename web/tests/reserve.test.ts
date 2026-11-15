import {expect, test} from 'bun:test';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {reserveGauge} from '../src/lib/reserve';
import {GovernorView} from '../src/pages/GovernorPage';

const html = (r: string | null, f: string | null) => renderToStaticMarkup(createElement(GovernorView, {reserveUsd: r, floorUsd: f}));

test('TU B5: gauge shows the fixture ratio', () => {
  const g = reserveGauge('1500000', '1000000');
  expect(g).toMatchObject({ratio: 1.5, pctOfFloor: 150, below: false});
  const out = html('1500000', '1000000');
  expect(out).toContain('150% of its floor (1.50x)');
  expect(out).toContain('data-gauge="ok"');
  expect(out).not.toContain('reserve-warning');
});

test('TU B5: below the floor gives the warning class and an alert', () => {
  const out = html('800000', '1000000');
  expect(out).toContain('reserve-warning');
  expect(out).toContain('data-gauge="below-floor"');
  expect(out).toContain('role="alert"');
  expect(reserveGauge('1000000', '1000000').below).toBe(false);
});

test('TU B5: missing or bad numbers say unavailable, never a made-up ratio', () => {
  for (const [r, f] of [[null, '1'], ['1', null], ['1', '0'], ['x', '1'], ['-1', '1']] as const) expect(html(r, f)).toContain('data-gauge="unavailable"');
  expect(reserveGauge('5000000', '1000000').fill).toBe(1);
});
