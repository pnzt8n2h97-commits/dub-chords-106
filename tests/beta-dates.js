// node tests/beta-dates.js : /api/dl?dates=1 shows each file's upload date (New York), falls back to the release tag date, never leaks URLs
const assert = require('assert');
const dl = require('../api/dl.js');
const run = (env, q) => new Promise(ok => { process.env.BETA_DOWNLOADS = env; const res = { setHeader() {}, status() { return this; }, json: ok, send: ok }; dl({ query: q }, res); });
(async () => {
  const realFetch = global.fetch;
  global.fetch = async u => { if (/\/A\.zip$/.test(u)) return { ok: true, headers: { get: () => 'Wed, 02 Dec 2026 18:51:56 GMT' } };
                             if (/\/W\.zip$/.test(u)) return { ok: true, headers: { get: () => 'Sun, 22 Nov 2026 04:25:52 GMT' } };      // 21 Nov in New York
                             throw new Error('offline'); };
  const up = await run(JSON.stringify({ a: 'https://github.com/x/y/releases/download/beta-2026-11-21/A.zip', w: 'https://github.com/x/y/releases/download/beta-2026-11-21/W.zip', b: 'https://github.com/x/y/releases/download/beta-2026-11-18b/B.zip' }), { dates: '1' });
  assert.deepStrictEqual(up, { a: '2 Dec 2026', w: '21 Nov 2026', b: '18 Nov 2026' });      // a: re-uploaded into the old release; b: lookup failed, tag date
  global.fetch = async () => { throw new Error('offline'); };
  const d = await run(JSON.stringify({ a: 'https://github.com/x/y/releases/download/beta-2026-11-21/A.zip', b: 'https://github.com/x/y/releases/download/beta-2026-11-18b/B.zip', c: 'https://blob.example/c.zip' }), { dates: '1' });
  assert.deepStrictEqual(d, { a: '21 Nov 2026', b: '18 Nov 2026' });
  assert.deepStrictEqual(await run('not json', { dates: '1' }), {});
  global.fetch = realFetch;
  console.log('beta-dates OK');
})();
