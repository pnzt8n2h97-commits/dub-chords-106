// Visitor counters: first key / PLAY and Ko-fi taps are counted once on the real address, never elsewhere. node tests/count-once.js
const { chromium, devices } = require('playwright'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch({ args: ['--mute-audio'] });
  const open = async (o = {}) => {
    const c = await b.newContext(o.opt || { viewport: { width: 1512, height: 900 } });
    await c.route('**/*', r => { const u = new URL(r.request().url()); const f = path.join(root, u.pathname === '/' ? 'index.html' : u.pathname);
      return !/script\.js$/.test(f) && u.hostname === (o.host || 'dubchords106.com') && fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort(); });
    await c.addInitScript(o => { if (!o.robot) Object.defineProperty(navigator, 'webdriver', { get: () => false }); if (o.plugin) window.__PLUGIN = true; }, { robot: o.robot, plugin: o.plugin });
    const p = await c.newPage(); await p.goto(`https://${o.host || 'dubchords106.com'}/${o.page || ''}`); await p.waitForTimeout(2500);
    p.got = () => p.evaluate(() => (window.vaq || []).map(a => a[1] && a[1].path).filter(Boolean)); return p; };
  const play = p => p.locator('#seqPlay').click(), key = p => p.keyboard.press('a');
  const cases = {
    async nothing() { const p = await open(); assert.deepEqual(await p.got(), []); },
    async playTwice() { const p = await open(); await play(p); await play(p); await play(p); await key(p); assert.deepEqual(await p.got(), ['/count/play']); },
    async key() { const p = await open(); await key(p); await key(p); assert.deepEqual(await p.got(), ['/count/play']); },
    async support() { const p = await open(); await p.locator('#tipBtn').click(); await p.locator('#tipBtn').click(); assert.deepEqual(await p.got(), ['/count/support']); },
    async heart() { const p = await open({ opt: devices['iPhone 13'] }); await p.locator('#tipTop').click(); assert.deepEqual(await p.got(), ['/count/support']); },
    async phoneKey() { const p = await open({ opt: devices['iPhone 13'] }); await play(p); assert.deepEqual(await p.got(), ['/count/play']); },
    async welcome() { const p = await open({ page: 'welcome.html' }); await p.locator('footer a[href*=ko-fi]').click(); assert.deepEqual(await p.got(), ['/count/support']); },
    async beta() { const p = await open({ page: 'beta.html' }); await p.locator('footer a[href*=ko-fi]').click(); assert.deepEqual(await p.got(), ['/count/support']); },
    async otherAddress() { const p = await open({ host: 'example.com' }); await play(p); assert.deepEqual(await p.got(), []); },
    async plugin() { const p = await open({ plugin: true }); await play(p); assert.deepEqual(await p.got(), []); },
    async robot() { const p = await open({ robot: true }); await play(p); assert.deepEqual(await p.got(), []); },
  };
  const bad = (await Promise.all(Object.entries(cases).map(([n, f]) => f().then(() => null, e => n + ': ' + e.message.split('\n').slice(0, 12).join(' '))))).filter(Boolean);
  await b.close(); console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'OK ' + Object.keys(cases).length); process.exit(bad.length ? 1 : 0);
})();
