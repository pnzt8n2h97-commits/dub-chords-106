// node tests/beta-dates.js : /api/dl?dates=1 turns release tags into page dates and never leaks URLs
const assert = require('assert');
const dl = require('../api/dl.js');
const run = (env, q) => new Promise(ok => { process.env.BETA_DOWNLOADS = env; const res = { setHeader() {}, status() { return this; }, json: ok, send: ok }; dl({ query: q }, res); });
(async () => {
  const d = await run(JSON.stringify({ a: 'https://github.com/x/y/releases/download/beta-2026-11-21/A.zip', b: 'https://github.com/x/y/releases/download/beta-2026-11-18b/B.zip', c: 'https://blob.example/c.zip' }), { dates: '1' });
  assert.deepStrictEqual(d, { a: '21 Nov 2026', b: '18 Nov 2026' });
  assert.deepStrictEqual(await run('not json', { dates: '1' }), {});
  console.log('beta-dates OK');
})();
