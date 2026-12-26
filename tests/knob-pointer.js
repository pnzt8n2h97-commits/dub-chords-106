// Every loop-mixer knob's white line must stop before the middle of its cap, or the knob looks turned 180 degrees (owner, 25 Dec 2026).
// Run: NODE_PATH=<node_modules with playwright> node tests/knob-pointer.js [page.html]
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
(async () => {
  const b = await chromium.launch();
  for (const [name, viewport] of [['upright', { width: 393, height: 852 }], ['sideways', { width: 852, height: 393 }], ['small', { width: 320, height: 568 }]]) {
    const p = await b.newPage({ viewport, deviceScaleFactor: 4, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' });
    await p.goto(require('url').pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '../index.html'))).href); await p.waitForTimeout(1500);
    const k = await p.evaluate(() => {
      const m = document.createElement('div'); m.className = 'lmix'; m.id = 'probe'; m.style.cssText = 'position:fixed;left:0;top:0;z-index:999999';
      for (const c of ['lfx', 'leq', 'lflt']) { const r = document.createElement('div'); r.className = c; r.append(lpKnob(c, '#4fe3d6', () => 25, () => {}, { lo: 0, hi: 100, unit: '%' })); m.append(r); }
      const host = document.getElementById('loopMix') || document.body; host.append(m); if (!m.offsetWidth) document.body.append(m);
      return [...m.querySelectorAll('.rk i')].map(i => { const q = i.firstElementChild; return { row: i.closest('.lfx,.leq,.lflt').className, cap: i.clientHeight, end: q.offsetTop + q.offsetHeight }; });
    });
    console.log(name, JSON.stringify(k));
    if (process.env.SHOT) await p.locator('#probe').screenshot({ path: `${process.env.SHOT}-${name}.png` });
    assert(k.length === 3 && k.every(x => x.cap > 0 && x.end <= x.cap / 2), name + ': pointer crosses the middle of the cap');
    await p.close();
  }
  await b.close(); console.log('PASS');
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
