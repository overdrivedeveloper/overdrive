import {expect, test} from 'bun:test';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {parseHealth} from '../src/lib/status';
import {StatusView} from '../src/pages/StatusPage';
import {createOverdriveService} from '../src/services/overdrive';

const render = (body: unknown) => renderToStaticMarkup(createElement(StatusView, {state: parseHealth(body)}));

test('TU B1: healthy fixture renders Healthy, with and without lag', () => {
  expect(render({ok: true})).toContain('data-state="healthy"');
  const html = render({ok: true, lagBlocks: 4});
  expect(html).toContain('Healthy');
  expect(html).toContain('4 blocks behind');
});

test('TU B1: degraded fixtures render Degraded (ok false, status degraded, lag over 30)', () => {
  for (const body of [{ok: false}, {status: 'degraded'}, {ok: true, lagBlocks: 31}]) {
    const html = render(body);
    expect(html).toContain('data-state="degraded"');
    expect(html).toContain('Degraded');
  }
  expect(parseHealth({ok: true, lagBlocks: 30}).kind).toBe('healthy');
  expect(render({ok: true, lagBlocks: 31})).toContain('31 blocks behind');
});

test('TU B1: an unreadable answer is unknown, never healthy', () => {
  expect(parseHealth(null).kind).toBe('unreachable');
  expect(render('nope')).toContain('Status unknown');
});

test('TU B1: service.health tries /v1/health then /health, and returns null when both fail', async () => {
  const seen: string[] = [];
  const svc = createOverdriveService({apiOrigin: 'https://api.example.com', chainId: 4663}, async (url) => {
    seen.push(String(url));
    return String(url).endsWith('/v1/health') ? new Response('{}', {status: 404}) : new Response(JSON.stringify({ok: true}), {status: 200});
  });
  expect(await svc.health()).toEqual({ok: true});
  expect(seen).toEqual(['https://api.example.com/v1/health', 'https://api.example.com/health']);
  const down = createOverdriveService({apiOrigin: '', chainId: 4663}, async () => { throw new Error('x'); });
  expect(await down.health()).toBeNull();
});
