// A tiny mock of the read API for docs checks. Serves the same JSON shapes as sdk/openapi.json for four routes.
// Usage: node .github/scripts/mock-api.mjs <port-file>   (listens on a free port, writes the port to <port-file>)
import {createServer} from 'node:http';
import {writeFileSync} from 'node:fs';

const base = {asOfBlock: '1000', asOf: '2026-11-17T12:00:00.000Z', stale: false, decimals: {usdg: 6, token: 18, value: 18}};
export const FIXTURES = {
  '/health': {ok: true},
  '/v1/status': {...base, indexer: {lagBlocks: '0', lastOk: base.asOf, lastError: null, snapshotStale: false}, services: [], oracle: null, pauses: []},
  '/v1/tolls/formula': {formula: '1/2 x p x (p-1) x sigma^2 per day plus a usage term', constants: {markup: '1.15'}, document: '# Vol engine formula'},
  '/v1/tolls': {...base, tolls: [
    {symbol: 'TSLA-SPORT', power: '2', tollPerDayBps: '9.86', tollPer30DaysBps: '295.8', holdersReceive: false, tollFormulaBps: '9.86', sigmaBps: '6000', sigmaAgeSec: 60, sigmaWarning: null},
  ]},
};

if (process.argv[2]) {
  const server = createServer((req, res) => {
    const body = FIXTURES[(req.url || '').split('?')[0]];
    res.writeHead(body ? 200 : 404, {'content-type': 'application/json'});
    res.end(JSON.stringify(body ?? {error: {code: 'NOT_FOUND'}}));
  });
  server.listen(0, '127.0.0.1', () => writeFileSync(process.argv[2], String(server.address().port)));
}
