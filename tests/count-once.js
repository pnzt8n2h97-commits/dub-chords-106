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
    p.got = () => p.evaluate(() => (window.vaq || []).map(a => a[1] && a[1].path).filter(Boolean)).then(g => o.all ? g : g.filter(x => !/first-chord|sound/.test(x))); return p; };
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
    async firstSound() { const p = await open({ all: true }); await key(p); await key(p); const g = await p.got(); console.log(g.join(' ')); assert.equal(g.length, 3); assert.match(g[1], /^\/count\/first-chord\/(under-10s|10-30s|30-60s)$/); assert.match(g[2], /^\/count\/sound\/[a-z0-9-]+$/); assert.notEqual(g[2], '/count/sound/edited'); },
    async ownPatchName() { const p = await open({ all: true }); await p.evaluate(() => { userPatches['Secret Name'] = snapshot(); fillUser('Secret Name'); tabPick('user'); }); await key(p); const g = await p.got(); assert.equal(g[2], '/count/sound/user'); },
    async freezeLoopWavDub() { const p = await open(); p.on('dialog', d => d.accept());
      await p.evaluate(() => freezePattern()); await p.evaluate(() => freezePattern()); assert.deepEqual(await p.got(), ['/count/freeze']);
      await p.evaluate(() => { loopPlay.onclick(); loopPlay.onclick(); loopPlay.onclick(); }); assert.deepEqual(await p.got(), ['/count/freeze', '/count/loop']);
      await p.evaluate(() => lpWavSave(null)); await p.evaluate(() => loopStems.onclick()); await p.evaluate(() => document.getElementById('userExp').onclick());
      assert.deepEqual(await p.got(), ['/count/freeze', '/count/loop', '/count/wav', '/count/dub-save']);
      const sent = []; await p.exposeFunction('sentOut', x => sent.push(x)); await p.evaluate(() => { const v = window.va; window.va = (a, b) => { sentOut(b.path); v(a, b); }; projectOpen(projectBundle()); }); await p.waitForTimeout(2500); assert.deepEqual(sent, ['/count/dub-open']); },
    async drums() { const p = await open(); await p.locator('#seqDrums').click(); await p.waitForTimeout(100); await p.locator('#seqDrums').click(); await p.locator('#seqDrums').click(); await p.waitForTimeout(100); assert.deepEqual(await p.got(), ['/count/drums']); },
    async drumsPhone() { const p = await open({ opt: devices['iPhone 13'] }); await p.locator('[data-nav=mix]').click(); await p.waitForTimeout(100); assert.deepEqual(await p.got(), []); await p.locator('[data-nav=drums]').click(); await p.waitForTimeout(100); assert.deepEqual(await p.got(), ['/count/drums']); },
    async share() { const p = await open(); await p.locator('#shareBtn').click(); assert.deepEqual(await p.got(), ['/count/share']); },
    async pluginLink() { const p = await open(); await p.locator('a.siteLink[href$="/beta"]').click(); assert.deepEqual(await p.got(), ['/count/plugin']); },
    async pluginLinkWelcome() { const p = await open({ page: 'welcome.html' }); await p.evaluate(() => document.addEventListener('click', e => e.preventDefault())); await p.locator('.go a[href="/beta"]').click(); assert.deepEqual(await p.got(), ['/count/plugin']); },
    async pack() { const p = await open(); await p.evaluate(() => { packEl.btn.click(); packEl.range.add(new Option('one', '60-60')); packEl.range.value = '60-60'; packEl.fx.value = 'dry'; packEl.go.click(); }); await p.waitForFunction(() => (window.vaq || []).some(a => a[1] && a[1].path === '/count/pack'), null, { timeout: 25000 }); assert.equal((await p.got()).filter(x => x === '/count/pack').length, 1); },
    async otherAddress() { const p = await open({ host: 'example.com' }); await play(p); assert.deepEqual(await p.got(), []); },
    async plugin() { const p = await open({ plugin: true }); await play(p); assert.deepEqual(await p.got(), []); },
    async robot() { const p = await open({ robot: true }); await play(p); assert.deepEqual(await p.got(), []); },
  };
  const bad = (await Promise.all(Object.entries(cases).map(([n, f]) => f().then(() => null, e => n + ': ' + e.message.split('\n').slice(0, 12).join(' '))))).filter(Boolean);
  await b.close(); console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'OK ' + Object.keys(cases).length); process.exit(bad.length ? 1 : 0);
})();
