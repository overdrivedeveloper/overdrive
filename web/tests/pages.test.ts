import {expect, test} from 'bun:test';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {FAQ, GLOSSARY} from '../src/lib/glossary';
import {FaqView, GlossaryView} from '../src/pages/GlossaryPage';
import {PAGE_PATHS} from '../src/pages/paths';
import {ROUTES} from '../scripts/prerender.mjs';

const faq = renderToStaticMarkup(createElement(FaqView, {}));
const glossary = renderToStaticMarkup(createElement(GlossaryView, {}));

test('TU B6: every FAQ link resolves to a glossary entry that renders, and the pages link to each other', () => {
  const ids = new Set(GLOSSARY.map((g) => g.id));
  for (const q of FAQ) for (const s of q.see) { expect(ids.has(s)).toBe(true); expect(faq).toContain(`href="/glossary#${s}"`); expect(glossary).toContain(`id="${s}"`); }
  expect(glossary).toContain('href="/faq"');
});

test('TU B6: the key terms each have an entry and the FAQ answers the liquidation question', () => {
  for (const t of ['Gear', 'Daily toll', 'The Governor', 'Exit reserve', 'Backers']) expect(GLOSSARY.map((g) => g.term)).toContain(t);
  expect(faq).toContain('Why are holders never liquidated?');
  expect(faq).toContain('fully paid');
});

test('TU B6: no banned words in the page text, and each page is pre-rendered', () => {
  const text = `${faq} ${glossary}`.replace(/<[^>]+>/g, ' ');
  const banned = [/\bsquared\b/i, /\bcarry\b/i, /\bcrab\b/i, /\brent\b/i, /\bthe focus\b/i, /\bwriters?\b/i, /\byield\b/i, /\bAPY\b/i, new RegExp(['guarant', 'eed'].join(''), 'i'), new RegExp(['risk', 'free'].join('-'), 'i'), /\bpartner/i, /—/];
  for (const re of banned) expect({re: String(re), hit: re.test(text)}).toEqual({re: String(re), hit: false});
  const routes = ROUTES.map((r: {path: string}) => r.path);
  for (const p of PAGE_PATHS) expect(routes).toContain(p);
});
