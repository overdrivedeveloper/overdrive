import {describe, expect, test} from 'bun:test';
import {existsSync, mkdirSync, mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

// TU B9: .github/scripts/check-links.sh and .github/scripts/page-weight.sh, on fixtures and on the real tree.
const ROOT = join(import.meta.dir, '../..');
const run = (script: string, ...args: string[]) => {
  const p = Bun.spawnSync(['bash', join(ROOT, '.github', 'scripts', script), ...args]);
  return {code: p.exitCode, out: p.stdout.toString() + p.stderr.toString()};
};
const site = (html: string) => {
  const d = mkdtempSync(join(tmpdir(), 'site-'));
  mkdirSync(join(d, 'src'));
  mkdirSync(join(d, 'public'));
  writeFileSync(join(d, 'vercel.json'), JSON.stringify({rewrites: [{source: '/faq', destination: '/index.html'}]}));
  writeFileSync(join(d, 'public', 'logo.png'), 'x');
  mkdirSync(join(d, 'scripts'));
  writeFileSync(join(d, 'scripts', 'prerender.mjs'), "export const ROUTES = [{path: '/calc', file: 'calc.html'}];");
  writeFileSync(join(d, 'src', 'App.tsx'), html);
  return d;
};

describe('check-links.sh', () => {
  test('the real site has zero broken internal links', () => {
    const r = run('check-links.sh');
    expect(r.out).toContain('internal links ok');
    expect(r.code).toBe(0);
  });
  test('good links pass: a rewrite, a pre-rendered route, a public file, the home page and a hash', () => {
    const r = run('check-links.sh', site('<a href="/faq#x">a</a><a href="/calc">c</a><img src="/logo.png"/><a href="/">h</a><a href="#top">t</a>'));
    expect(r.code).toBe(0);
  });
  test('a link to a missing page fails and is named', () => {
    const r = run('check-links.sh', site('<a href="/missing">a</a>'));
    expect(r.code).toBe(1);
    expect(r.out).toContain('BROKEN /missing');
  });
});

describe('page-weight.sh', () => {
  const dist = (jsBytes: number) => {
    const d = mkdtempSync(join(tmpdir(), 'dist-'));
    mkdirSync(join(d, 'assets'));
    writeFileSync(join(d, 'index.html'), '<script src="/assets/a.js"></script>');
    // random bytes do not compress, so the gzipped size is about the raw size
    writeFileSync(join(d, 'assets', 'a.js'), Buffer.from(crypto.getRandomValues(new Uint8Array(jsBytes))));
    return d;
  };
  test('a page under the limit passes', () => {
    const r = run('page-weight.sh', dist(50 * 1024), '300');
    expect(r.code).toBe(0);
    expect(r.out).toContain('ok   index.html');
  });
  test('a page over the limit fails and says by how much it weighs', () => {
    const r = run('page-weight.sh', dist(320 * 1024), '300');
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/FAIL index.html: 3\d\d KB is over 300 KB/);
  });
  test('the built site is under 300 KB a page (when a build exists)', () => {
    if (!existsSync(join(ROOT, 'web/dist/index.html'))) return;
    expect(run('page-weight.sh').code).toBe(0);
  });
});
