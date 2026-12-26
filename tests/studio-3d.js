// The 3D page (3d.html): uses a real mouse on the 3D objects and checks that the REAL control behind each one reacts.
// Run:  node tests/studio-3d.js            (starts its own little web server; add a folder, e.g. public, to test the built site)
const http = require('http'), fs = require('fs'), path = require('path'), root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
let pw; for (const m of ['playwright', path.join(process.env.HOME || '', 'Desktop/DubChords/website/tests/node_modules/playwright')]) try { pw = require(m); break } catch { }
if (!pw) { console.log('Playwright is missing: cd tests && npm i playwright'); process.exit(1) }
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', json: 'application/json', svg: 'image/svg+xml' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': types[path.extname(f).slice(1)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r) });
let bad = 0; const ok = (name, good, more = '') => { if (!good) bad++; console.log((good ? 'ok    ' : 'FAULT ') + name + (good ? '' : '   ' + more)) };

server.listen(0, async () => {
  const b = await pw.chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1728, height: 1000 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  try {
    await p.goto(`http://localhost:${server.address().port}/3d.html?still`); await p.waitForFunction(() => window.studio?.ready, null, { timeout: 40000 }); const f = p.frames()[1], M = p.mouse, wait = t => p.waitForTimeout(t);
    const go = async id => { await p.evaluate(i => studio.go(i, true), id); await wait(500) }, at = async sel => { const q = await p.evaluate(s => { const e = studio.host.doc.querySelector(s); return e && studio.where(e) }, sel); if (!q) throw new Error('not in 3D: ' + sel); return q };
    const click = async sel => { await M.click(...await at(sel), { delay: 30 }); await wait(250) }, drag = async (sel, dx, dy) => { const [x, y] = await at(sel); await M.move(x, y); await M.down(); await M.move(x + dx / 2, y + dy / 2, { steps: 4 }); await M.move(x + dx, y + dy, { steps: 4 }); await M.up(); await wait(250) }, js = s => f.evaluate(s);
    const nav = async id => { await click(`#s3nav [data-go="${id}"]`); await wait(500) };

    // 1. every object on every machine: does the mouse on it reach the right element?
    for (const id of ['synth', 'rack', 'drums', 'tape', 'mix']) { await go(id); const r = await p.evaluate(id => { const g = studio.gears.find(x => x.id === id), miss = []; let n = 0; for (const b of g.blocks.values()) for (const o of b.parts) { if (!o.m.hits.length) continue; n++; const [x, y] = studio.where(o.p.el), h = studio.hands.find(x, y); if (!h?.el || !(o.p.el.contains(h.el) || h.part === o)) miss.push((o.p.el.id || o.p.el.className || o.p.el.tagName) + ' -> ' + (h?.el?.id || h?.el?.className || h?.el?.tagName)) } return { n, miss } }, id); ok(`${id}: all ${r.n} objects answer the mouse`, r.n > 1 && !r.miss.length, r.miss.slice(0, 8).join(' | ')) }

    // 2. the remote, walking to a machine
    await nav('desk'); ok('remote: DESK', await p.evaluate(() => !studio.gear)); await nav('synth'); ok('remote: SYNTH', await p.evaluate(() => studio.gear?.id === 'synth'));

    // 3. the synth
    const fader = '#rowA .sec.f input[type=range]'; let v = await js(`+document.querySelector('${fader}').value`); await drag(fader, 0, -30); ok('fader moves the filter', await js(`+document.querySelector('${fader}').value`) > v);
    const up = await js(`+document.querySelector('${fader}').value`), y3 = await p.evaluate(s => { const g = studio.gears[0]; for (const b of g.blocks.values()) for (const o of b.parts) if (o.p.el.matches(s)) return o.p.n }, fader); ok('its 3D cap follows', y3 > 0 && up > v);
    let [x, y] = await at('#kbd .key'); await M.move(x, y); await M.down(); await wait(120); ok('key plays a note', await js('Object.keys(active).length') > 0); await M.up(); await wait(150); ok('letting go stops it', await js('Object.keys(active).length') === 0);
    await p.keyboard.down('a'); await wait(120); ok('computer keyboard plays', await js('Object.keys(active).length') > 0); await p.keyboard.up('a');
    const wave = '#rowA select'; await click(wave); ok('menu opens in 3D', await f.locator('#s3menu').count() === 1); v = await js(`document.querySelector('${wave}').selectedIndex`); await click('#s3menu button:not(.on)'); ok('menu choice arrives', await js(`document.querySelector('${wave}').selectedIndex`) !== v && await f.locator('#s3menu').count() === 0);
    v = await js('JSON.stringify(seq.steps)'); await click('#seqGrid button'); await wait(200); ok('a step reacts', await js('JSON.stringify(seq.steps)') !== v || await js('!!document.querySelector(".seqpop, #seqPop")')); await p.keyboard.press('Escape'); await go('synth');
    await click('#seqPlay'); ok('PLAY starts', await js('!!seq.on')); await click('#seqPlay'); ok('PLAY stops', await js('!seq.on'));

    // 4. sounds + effects
    await nav('rack'); v = await js('P.dMix'); const knob = '#rowB .rk'; const k0 = await js(`JSON.stringify(P)`); await drag(knob, 0, -40); ok('effect knob turns', await js('JSON.stringify(P)') !== k0);
    await click('#rowB .fxon button'); ok('effect ON / OFF', await js('JSON.stringify(P)') !== k0); await click('#xyBtn'); await wait(300); ok('XY PAD floats up in 3D', await p.evaluate(() => studio.gears.some(g => g.id === 'popxyPanel' && g.w)));
    const c0 = await js('P.fc'); await drag('.xypad', 60, -60); ok('XY PAD moves the filter', await js('P.fc') !== c0); await click('#xyBtn'); await wait(300); ok('XY PAD closes', await p.evaluate(() => !studio.gears.some(g => g.id === 'popxyPanel')));

    // 5. drums
    await nav('drums'); await wait(500); ok('drum machine is open', await js('document.body.classList.contains("drumtab")')); const cell = '#dgrid .row .c:not(.on)'; const n = await js('document.querySelectorAll("#dgrid .row .c.on").length'); await click(cell); ok('a drum step switches on', await js('document.querySelectorAll("#dgrid .row .c.on").length') === n + 1);
    const rowY = await at('#dgrid .row .c[data-r="4"]'); await M.move(...rowY); await M.down(); await M.move(rowY[0] + 330, rowY[1], { steps: 20 }); await M.up(); await wait(200); ok('sliding paints several steps', await js('document.querySelectorAll("#dgrid .row .c.on").length') > n + 3, await js('document.querySelectorAll("#dgrid .row .c.on").length+""'));
    ok('all 12 pads are there', await js('document.querySelectorAll("#dgrid .nm").length') === 12); await click('#dgrid .nm[data-p="2"]'); ok('tapping a pad picks its drum', await js('document.querySelector("#drumRow .who .big").textContent') === 'SNARE' && await js('document.querySelector(".dgkeys .c").dataset.r') === '2');
    v = await js('dgHas(6,2)'); await click('.dgkeys .c[data-i="6"]'); ok('a big step key writes the picked drum', await js('dgHas(6,2)') === !v); const lamps = () => p.evaluate(() => { const l = studio.host.doc.querySelector('.dgk .c[data-i="6"]+i'); for (const g of studio.gears) for (const b of g.blocks.values()) for (const o of b.parts) if (o.p.el === l) return o.p.on ? o.p.col.match(/\d+/g).slice(0, 3).join() : 'off' });
    const hit = await lamps(); await click('.dgkeys .c[data-i="6"]'); const acc = await lamps(); ok('step lamps: hit red, accent yellow', hit === '200,0,0' && acc === '255,154,0', hit + ' / ' + acc); await js('seq.on||document.querySelector("#seqPlay").click()'); ok('a pad lights up when its drum plays', await f.waitForFunction('!!document.querySelector("#dgrid .nm.hit")', null, { timeout: 6000, polling: 15 }).then(() => true, () => false)); await click('#seqPlay'); ok('the big PLAY stops it', await js('!seq.on'));
    v = await js('document.querySelector("#drumRow .slotEd .dk .v").textContent'); await drag('#drumRow .slotEd .dk canvas', 0, -40); ok('drum knob turns', await js('document.querySelector("#drumRow .slotEd .dk .v").textContent') !== v);
    await nav('synth'); await wait(400); ok('back to the synth', await js('!document.body.classList.contains("drumtab")'));

    // 6. freeze a pattern into a loop -> mixer -> song
    await click('#seqFreeze'); await f.waitForFunction('lp.layers.length > 0', null, { timeout: 30000 }).catch(() => { }); await wait(1500); ok('FREEZE makes a loop', await js('lp.layers.length') === 1); await nav('mix'); ok('mixer has a strip', await f.locator('#loopMix input[type=range]').count() > 2);
    v = await js('document.querySelector("#loopMix input[type=range]").value'); await drag('#loopMix input[type=range]', 0, 40); ok('mixer fader moves', await js('document.querySelector("#loopMix input[type=range]").value') !== v);
    await nav('arr'); await wait(600); ok('ARRANGE opens', await js('document.documentElement.classList.contains("arranging")')); [x, y] = await at('#loopMix canvas.wdrag'); const lane = await p.evaluate(() => { const g = studio.gears.find(x => x.id === 'arr'), e = studio.host.doc.querySelector('#arr .arow .alane:not(.aruler .alane)'), q = studio.host.doc.querySelectorAll('#arr .arow:not(.aruler) .alane')[0].getBoundingClientRect(), r = g.places[0].el.getBoundingClientRect(), [a, b] = g.toPanel(g.places[0], r, q.left + q.width * .3, q.top + q.height / 2), v = g.plate.position.clone().set(g.X(a), g.Y(b), 0); g.g.localToWorld(v); v.project(studio.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] });
    await M.move(x, y); await M.down(); await M.move((x + lane[0]) / 2, (y + lane[1]) / 2, { steps: 8 }); await M.move(...lane, { steps: 8 }); await M.up(); await wait(400); ok('a loop dragged from the mixer lands in the song', await f.locator('#arr .aclip').count() > 0);
    ok('no errors on the page', !errs.length, errs.slice(0, 3).join(' | '));
  } catch (e) { ok('the test ran to the end', false, e.message.slice(0, 500)); if (errs.length) console.log(errs) }
  await p.screenshot({ path: path.join(require('os').tmpdir(), 'studio-3d-last.png') }); await b.close(); server.close(); console.log(bad ? `\n${bad} FAULT(S). See studio3d/FIX-3D.md` : '\nALL GOOD'); process.exit(bad ? 1 : 0);
});
