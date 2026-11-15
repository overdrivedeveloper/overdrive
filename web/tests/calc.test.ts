import {expect, test} from 'bun:test';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {GEAR_POWERS, dailyTollPct, gearMovePct} from '../src/lib/calc';
import {CalcView} from '../src/pages/CalcPage';

const html = (gear: any, sigmaPct: number, movePct: number) => renderToStaticMarkup(createElement(CalcView, {gear, sigmaPct, movePct}));

test('TU B2: TSLA Sport at 60 percent shows 0.099 percent per day', () => {
  expect(dailyTollPct(GEAR_POWERS.Sport, 60)).toBeCloseTo(0.0986, 4);
  expect(html('Sport', 60, 10)).toContain('0.099% per day');
});

test('TU B2: Sport +10 shows +21 percent, Cruise +10 about +15.4, Sport -10 about -19; the maths holds for other powers', () => {
  expect(html('Sport', 60, 10)).toContain('Sport moves +21.0%');
  expect(html('Cruise', 60, 10)).toContain('Cruise moves +15.4%');
  expect(gearMovePct(2, -10)!).toBeCloseTo(-19, 6);
  expect(gearMovePct(0.5, 10)!).toBeCloseTo(4.88, 2);
  expect(gearMovePct(-1, 10)!).toBeCloseTo(-9.09, 2);
});

test('TU B2: only Cruise and Sport are selectable; the rest say Coming soon; a total loss is not defined for a fractional power', () => {
  const h = html('Sport', 60, 10);
  expect(Object.keys(GEAR_POWERS)).toEqual(['Cruise', 'Sport']);
  expect(h).toContain('Race, Eco and Reverse: Coming soon.');
  expect(h).not.toContain('<option value="Eco"');
  expect(gearMovePct(0.5, -100)).toBe(-100);
  expect(gearMovePct(0.5, -150)).toBeNull();
  expect(gearMovePct(-1, 0)).toBe(0);
});
