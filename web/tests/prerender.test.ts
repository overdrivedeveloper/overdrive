import {describe, expect, test} from 'bun:test';
import {existsSync, readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';

// The built HTML (read without running any JavaScript, as a crawler does) must hold each
// public route's real text and its own head tags. CI builds before testing; a bare
// `bun test` builds once here so the check never passes on a missing dist/.
const WEB = join(import.meta.dir, '..');
const DIST = join(WEB, 'dist');
if (!existsSync(join(DIST, 'dashboard.html'))) {
  const r = spawnSync('npm', ['run', 'build'], {cwd: WEB, stdio: 'ignore'});
  if (r.status !== 0) throw new Error('npm run build failed');
}

// The same word count the launch-visible check uses: drop scripts and styles, then tags.
const text = (html: string) =>
  html
    .replace(/<script.*?<\/script>|<style.*?<\/style>/gs, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;| /g, ' ')
    .replace(/\s+/g, ' ');
const words = (html: string) => text(html).trim().split(' ').length;
const read = (file: string) => readFileSync(join(DIST, file), 'utf8');

const PAGES = [
  {file: 'index.html', url: 'https://get-overdrive.com/', min: 800, copy: ['Pick a gear, hold the token', 'What happens when you shift.', 'Holders are never liquidated']},
  {file: 'how-it-works.html', url: 'https://get-overdrive.com/how-it-works', min: 800, copy: ['What happens when you shift.', 'Know what you hold.']},
  {file: 'dashboard.html', url: 'https://get-overdrive.com/dashboard', min: 150, copy: ['Pick a gear. Make your move.']},
  {file: 'roadmap.html', url: 'https://get-overdrive.com/roadmap', min: 150, copy: ['Update 1', 'Health route with indexer lag', 'Update 24', 'Launch recap page', 'Update 25', 'Staking opens: launch + 2 days', 'Launch + 2 days', 'Nothing else is promised past update 25.', 'Scheduled']},
  {file: 'status.html', url: 'https://get-overdrive.com/status', min: 5, copy: ['Status', 'The same health state the API reports at /v1/health.']},
  {file: 'calc.html', url: 'https://get-overdrive.com/calc', min: 40, copy: ['Calculators', 'Daily toll', 'Gear move']},
  {file: 'gears.html', url: 'https://get-overdrive.com/gears', min: 40, copy: ['Toll history', 'Honest limits', 'Holders are never liquidated.']},
  {file: 'governor.html', url: 'https://get-overdrive.com/governor', min: 10, copy: ['The Governor', 'The Governor keeps the exit reserve that pays sellers.']},
  {file: 'glossary.html', url: 'https://get-overdrive.com/glossary', min: 100, copy: ['Glossary', 'Daily toll', 'Exit reserve']},
  {file: 'faq.html', url: 'https://get-overdrive.com/faq', min: 100, copy: ['FAQ', 'Why are holders never liquidated?']},
];

describe('pre-rendered public routes', () => {
  for (const p of PAGES) {
    test(`${p.file} ships its text and head tags without JavaScript`, () => {
      const html = read(p.file);
      expect(words(html)).toBeGreaterThan(p.min);
      const body = text(html);
      for (const c of p.copy) expect(body).toContain(c);
      expect(html).not.toContain('<div id="root"></div>');
      expect(html.match(/<title>/g)?.length).toBe(1);
      expect(html.match(/<meta name="description"/g)?.length).toBe(1);
      expect(html).toContain(`<meta property="og:url" content="${p.url}"/>`);
      for (const tag of ['og:title', 'og:description', 'og:image', 'twitter:card']) expect(html).toContain(tag);
      expect(html).toContain('<link rel="canonical"');
      expect(html).toMatch(/<script type="module"[^>]*src="\/assets\//);
    });
  }

  test('each route has its own title and description', () => {
    const heads = PAGES.map((p) => read(p.file).match(/<title>.*?<\/title>.*?<meta name="description" content="[^"]*"/s)?.[0]);
    expect(new Set(heads).size).toBe(PAGES.length);
  });

  test('no unlisted market or active-hedging claim is baked into the static HTML', () => {
    // Pre-rendered without an API answer, so no market may show as tradeable and the counter must not count the catalog.
    const dash = text(read('dashboard.html'));
    expect(dash).not.toContain('COIN');
    expect(dash).toContain('Listed markets');
    expect(dash).not.toMatch(/\b1[67]\b Listed markets|Listed markets \b1[67]\b/);
    for (const f of ['index.html', 'how-it-works.html', 'dashboard.html']) {
      const body = text(read(f));
      expect(body).not.toContain('COIN / MSTR');
      expect(body).not.toMatch(/hedges what remains|nets and hedges|remaining exposure is hedged|Hedge coverage/i);
    }
  });

  test('copy rules hold in the head tags (no em dashes)', () => {
    for (const p of PAGES) expect(read(p.file).match(/<head>.*<\/head>/s)?.[0]).not.toContain('\u2014');
  });

  test('Vercel serves the static files by clean URL', () => {
    const v = JSON.parse(readFileSync(join(WEB, 'vercel.json'), 'utf8'));
    expect(v.cleanUrls).toBe(true);
    expect(JSON.stringify(v.rewrites ?? [])).not.toContain('/index.html');
  });
});
