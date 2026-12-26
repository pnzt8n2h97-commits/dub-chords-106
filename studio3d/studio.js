// THE ROOM: light, camera, the machines on the desk, the remote (navigation), menus and pop-ups. Start reading here.
//   host.js  = opens the real page in a hidden frame      scan.js = reads it      parts.js = builds 3D objects
//   gear.js  = one machine                                hands.js = mouse and touch      FIX-3D.md = how to repair things
import { T, U, look, mesh, slab } from './parts.js';
import { Gear } from './gear.js';
import { hands } from './hands.js';
import { openHost } from './host.js';
import { shown, FLOAT } from './scan.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion:reduce)').matches || q.has('still'), cv = $('c'), note = $('note');
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let R; try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: q.has('still') }) } catch { note.innerHTML = 'This browser cannot show 3D. <a href="./">Open the normal page</a>'; throw new Error('no webgl') }
let sharp = Math.min(devicePixelRatio, 2); R.setPixelRatio(sharp); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.shadowMap.type = T.PCFShadowMap; R.autoClear = false;

// ---- the room
const scene = new T.Scene, hud = new T.Scene, cam = new T.PerspectiveCamera(24, 1, .5, 260), hudCam = new T.PerspectiveCamera(24, 1, .1, 60); scene.background = new T.Color('#b3b8ba'); scene.fog = new T.Fog('#b3b8ba', 110, 240);
{ const s = new T.Scene, box = (w, h, x, y, z, i, c = '#fff') => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) };
  s.background = new T.Color('#25282a'); box(16, 4, 0, 7, -13, 5); box(3, 12, -13, 5, 1, 4, '#dfeaff'); box(3, 10, 13, 4, 2, 2.4, '#ffe6c8'); box(20, 3, 0, 5, 14, .7); box(40, 40, 0, -6, 0, .35, '#b3b8ba'); const g = new T.PMREMGenerator(R); scene.environment = hud.environment = g.fromScene(s, .025).texture; scene.environmentIntensity = hud.environmentIntensity = .68 }
const sun = new T.DirectionalLight('#fffaf0', 2.6); sun.position.set(-17, 34, 15); sun.castShadow = true; sun.shadow.mapSize.setScalar(Math.min(4096, R.capabilities.maxTextureSize)); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 22, bottom: -20, near: 5, far: 95 }); sun.shadow.radius = 3; sun.shadow.bias = -.0004; sun.shadow.normalBias = .015; scene.add(sun);
const lamp = new T.DirectionalLight('#fffaf0', 2.2); lamp.position.set(-3, 6, 8); hud.add(lamp);
const desk = new T.Mesh(new T.PlaneGeometry(220, 220), new T.MeshStandardMaterial({ color: '#a9aeb0', roughness: .82 })); desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true; scene.add(desk);

const host = await openHost($('app')), { win, doc } = host, D = s => doc.querySelector(s), drum = () => doc.body.classList.contains('drumtab');
const app = { cv, cam, hudCam, host, gears: [], gear: null, menu: null, pinching: null }; window.studio = app;

// ---- the machines. roots = which parts of the real page they show, in order from top to bottom. To move a panel to another machine, move its line.
const FLAT = -Math.PI / 2 + .045, spin = [];
const add = (id, name, o) => { const g = new Gear(id, app, { name, ...o }); app.gears.push(g); (o.temp ? hud : scene).add(g.g); return g };
const synth = add('synth', 'SYNTH', { roots: () => [D('#synth header'), D('#rowA'), D('#junoRow'), D('#seq'), D('.kbrow'), D('#synth .hint')].filter(Boolean), depth: 110, tilt: .5 });
const rack = add('rack', 'SOUND + EFFECTS', { roots: () => ['.tools', '#rowB', '#rowC'].map(D), depth: 170, tilt: .22 });
const drums = add('drums', 'DRUMS', { roots: () => drum() ? [D('#seq')] : [D('#s3drums')], depth: 130, tilt: .42, center: true, rail: look.cream, face: look.cream });
const mix = add('mix', 'MIXER', { roots: () => shown(D('#loopMix')) ? [D('#arrOpen'), D('#loopMix')] : [D('#s3mix')], depth: 95, tilt: .36 });
const arr = add('arr', 'ARRANGE', { roots: () => [D('#arr')], temp0: true, depth: 60, tilt: .2 });
const tape = add('tape', 'RECORDER', { roots: () => ['#recBarBox', '#lpStack', '#packRow'].map(D), depth: 120, tilt: .22, head: 430, center: true, extra: reels });
const remote = add('nav', 'REMOTE', { roots: () => [D('#s3nav')], temp: true, pad: 12, scale: () => 1 });

function reels(g, put) {                               // the two tape reels on the recorder, they turn while it plays
  spin.length = 0; const c = g.w / 2; if (!reels.geo) { const f = new T.Shape; f.absarc(0, 0, 1.66, 0, Math.PI * 2); const e = new T.Path; e.absarc(0, 0, .12, 0, Math.PI * 2); f.holes.push(e); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + .32, b = a + 1.45, h = new T.Path; h.absarc(0, 0, 1.46, a, b, false); h.absarc(0, 0, .62, b - .12, a + .12, true); f.holes.push(h) } reels.geo = new T.ExtrudeGeometry(f, { depth: .02, bevelThickness: .008, bevelSize: .008, bevelSegments: 2, curveSegments: 48 }); reels.tape = new T.MeshPhysicalMaterial({ color: '#3a2118', roughness: .35, clearcoat: .4 }) }
  const disc = (r, h) => new T.CylinderGeometry(r * U, r * U, h * U, 64).rotateX(Math.PI / 2); for (const [x, r] of [[c - 215, 136], [c + 215, 98]]) { put(disc(166, 2), look.alu, x, 205, 6); put(disc(r, 14), reels.tape, x, 205, 15); const o = put(reels.geo, look.alu, x, 205, 24); o.add(mesh(new T.CylinderGeometry(.26, .3, .16, 6).rotateX(Math.PI / 2), look.metal, 9)); spin.push([o, r]) } put(slab(210, 40, 40, 6), look.metal, c, 395, 4); for (const x of [-60, 0, 60]) put(slab(34, 12, 30, 3), look.alu, c + x, 405, 12);
}
const LIFT = 3.4, shelf = mesh(slab(4600, (LIFT - .2) / U, 460, 14), new T.MeshStandardMaterial({ color: '#6d7377', roughness: .6, metalness: .3 })); scene.add(shelf);     // the shelf at the back
// where each machine stands. Runs again when a machine changes size.
function stand() {
  const sw = synth.w * U, sh = synth.h * U, k = .62, set = (g, x, y, z, rx, ry, s = 1) => { g.g.position.set(x, y, z); g.g.rotation.set(rx, 0, 0); g.g.rotation.order = 'YXZ'; g.g.rotation.y = ry; g.g.scale.setScalar(s) };
  set(synth, 0, 1.2, 0, FLAT, 0); const back = -(sh / 2 + 3); set(rack, 0, rack.h * U * .92 / 2 + LIFT, back, -.2, 0, .92);
  set(drums, -(sw / 2 + drums.w * U * k / 2 + 1.5), 1, .6, FLAT, .14, k); set(mix, sw / 2 + mix.w * U * .78 / 2 + 1.5, 1, .6, FLAT, -.14, .78);
  set(tape, -(rack.w * U * .92 / 2 + tape.w * U * .85 / 2 + 1.3), tape.h * U * .85 / 2 + LIFT, back + 1, -.2, .3, .85); { const f = mix.h * U * .78 / 2 + arr.h * U * .78 / 2 * .8 + .5; set(arr, mix.g.position.x + Math.sin(.14) * f, arr.h * U * .78 / 2 * .7 + .9, .6 - Math.cos(.14) * f, -.85, -.14, .78) }     // right behind the mixer: loops are dragged from one to the other
  shelf.position.set(0, LIFT / 2 - .1, back - .6); for (const g of app.gears) g.g.updateMatrixWorld(true);
}

// ---- camera. aimAt works out where to stand so a machine (or the whole desk) fills the window above the remote.
const cur = { x: 0, y: 1, z: 0, d: 40, az: 0, el: 1 }, goal = { ...cur }, you = { az: 0, el: 0, zoom: 1, px: 0, py: 0 }, now = { ...you }; let glide = null, mx = 0, my = 0;
// ARRANGE and the MIXER are used together, so you are "at" both
const pair = g => g === mix || g === arr ? [mix, arr].filter(x => x.g.visible) : [g]; app.here = g => g.temp || !!app.gear && pair(app.gear).includes(g);
const corners = g => { const o = []; for (const x of [-1, 1]) for (const y of [-1, 1]) o.push(g.g.localToWorld(new T.Vector3(x * g.w / 2 * U, y * g.h / 2 * U, .1))); return o };
function aimAt(g) {
  const pts = g ? pair(g).flatMap(corners) : app.gears.filter(x => !x.temp && x.g.visible).flatMap(corners); if (!pts.length) return goal; let dir = new T.Vector3(0, .8, .75); if (g) { const f = g === arr ? mix : g; dir = new T.Vector3(0, -Math.sin(f.tilt), Math.cos(f.tilt)).transformDirection(f.g.matrixWorld) }
  const a = { az: Math.atan2(dir.x, dir.z), el: Math.asin(clamp(dir.y, -1, 1)), x: 0, y: 0, z: 0, d: 30 }; for (const p of pts) { a.x += p.x / pts.length; a.y += p.y / pts.length; a.z += p.z / pts.length } const c = cam.clone(), up = new T.Vector3, right = new T.Vector3, bottom = -1 + 2 * (remoteH + 18) / innerHeight, topY = .96 - 2 * barH / innerHeight;
  for (let i = 0; i < 24; i++) { stick(c, a); let l = 9, r = -9, t = -9, b = 9; for (const p of pts) { const v = p.clone().project(c); l = Math.min(l, v.x); r = Math.max(r, v.x); t = Math.max(t, v.y); b = Math.min(b, v.y) } const half = Math.tan(cam.fov * Math.PI / 360) * a.d, dx = (l + r) / 2 * half * cam.aspect, dy = ((t + b) / 2 - (topY + bottom) / 2) * half; right.setFromMatrixColumn(c.matrix, 0); up.setFromMatrixColumn(c.matrix, 1); a.x += right.x * dx + up.x * dy; a.y += right.y * dx + up.y * dy; a.z += right.z * dx + up.z * dy; a.d *= lerp(1, Math.max((r - l) / 1.92, (t - b) / (topY - bottom)), .8) } return a;
}
function stick(c, a, o = { az: 0, el: 0, zoom: 1, px: 0, py: 0 }) { const az = a.az + o.az, el = clamp(a.el + o.el, .06, 1.53), d = a.d * o.zoom; c.position.set(a.x + Math.sin(az) * Math.cos(el) * d, a.y + Math.sin(el) * d, a.z + Math.cos(az) * Math.cos(el) * d); c.lookAt(a.x, a.y, a.z); if (o.px || o.py) { c.updateMatrix(); const r = new T.Vector3().setFromMatrixColumn(c.matrix, 0), u = new T.Vector3().setFromMatrixColumn(c.matrix, 1); c.position.addScaledVector(r, o.px).addScaledVector(u, o.py) } c.updateMatrixWorld() }
const settle = quick => { Object.assign(goal, aimAt(app.gear)); if (quick || calm) { Object.assign(cur, goal); glide = null } else glide = { from: { ...cur }, t: performance.now() }; app.touch() };
app.go = (id, quick) => {
  if (id === 'synth' && drum() || id === 'drums' && !drum()) { D('#seqDrums').click(); flush(true) } if (id === 'arr' && !shown(D('#arr'))) { D('#arrOpen').click(); flush(true); if (!shown(D('#arr'))) id = 'mix' }
  const g = app.gears.find(x => x.id === id); if (g && !g.g.visible) return; app.gear = g || null; Object.assign(you, { az: 0, el: 0, zoom: 1, px: 0, py: 0 }); for (const b of doc.querySelectorAll('#s3nav [data-go]')) b.classList.toggle('on', b.dataset.go === (g ? g.id : 'desk')); settle(quick) };
app.straight = () => { Object.assign(you, { az: 0, el: 0, zoom: 1, px: 0, py: 0 }); app.touch() };
app.aim = () => ({ ...you }); app.turn = (g, dx, dy) => { const h = 2 * Math.tan(cam.fov * Math.PI / 360) * cur.d * you.zoom / innerHeight; if (g.pan) { you.px = g.a.px - dx * h; you.py = g.a.py + dy * h } else { you.az = clamp(g.a.az - dx * .004, -1.25, 1.25); you.el = clamp(g.a.el + dy * .003, -.8, .8) } app.touch() };
app.zoom = (k, x, y) => { const z = clamp(you.zoom * k, .16, 1.8), h = Math.tan(cam.fov * Math.PI / 360) * cur.d * (you.zoom - z); if (x != null) { you.px += (x / innerWidth * 2 - 1) * h * cam.aspect; you.py += (1 - y / innerHeight * 2) * h } if (z >= 1) you.px = you.py = 0; you.zoom = z; app.touch() };
app.pinch = (m, start) => { const [a, b] = [...m.values()]; if (!b) return; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!start && app.pinching) app.zoom(app.pinching / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); app.pinching = d };
app.look = (x, y) => { if (calm) return; mx = x; my = y; app.touch() }; app.camOf = g => g.temp ? hudCam : cam;

// ---- remote, menus, questions: made of page elements in the hidden frame, so the same converter turns them into 3D
const make = (tag, id, html = '') => { const e = doc.createElement(tag); e.id = id; e.innerHTML = html; doc.body.append(e); return e };
make('div', 's3nav', '<button data-go="desk" title="See the whole desk (Esc)">DESK</button><button data-go="synth" title="The synth, the steps and the keys">SYNTH</button><button data-go="drums" title="The drum machine">DRUMS</button><button data-go="rack" title="Sounds, scale, effects, arp and MIDI">SOUND + FX</button><button data-go="mix" title="A strip for every loop">MIXER</button><button data-go="arr" title="Put your loops on a song line">ARRANGE</button><button data-go="tape" title="Record loops, save WAV and MIDI">RECORDER</button><div id="s3hint"><span>3D STUDIO</span><b>Touch anything</b></div><button data-go="flat" title="Back to the normal page. Your sound and songs come with you">NORMAL PAGE</button>');
make('div', 's3drums', '<h1>DRUM MACHINE</h1><p>909, 808, house, techno and dub kits. 16 steps for every drum.</p><button data-go="drums">OPEN THE DRUMS</button>'); make('div', 's3mix', '<h1>MIXER</h1><p>Every loop you record or freeze gets its own strip here: EQ, filter, sends, fader.</p><button data-go="tape">RECORD A LOOP</button><button id="s3freeze">FREEZE THE PATTERN</button>');
doc.addEventListener('click', e => { const b = e.target.closest?.('[data-go]'); if (!b) return; if (b.dataset.go === 'flat') { win.dispatchEvent(new win.Event('pagehide')); location.href = './'; return } app.go(b.dataset.go) }); D('#s3freeze').onclick = () => D('#seqFreeze').click();
let hint = ''; app.tell = (el, text) => { let a = text || '', b = ''; if (el?.closest) { const s = el.closest('.sl, .lk, .rk, .dk'); if (el.closest('#s3hint')) return; b = el.closest('[title]')?.title || el.getAttribute('aria-label') || ''; const n = s?.querySelector('.lab, .l, span')?.textContent.trim(), v = s?.querySelector('.val, .v, em')?.textContent.trim(); a = n ? n + (v ? '  ' + v : '') : (el.closest('button, a')?.textContent || '').trim().slice(0, 24) || (el.closest('.key') ? 'KEY' : '') } if (!a && !b) return; const h = a + '|' + b; if (h === hint) return; hint = h; const [x, y] = D('#s3hint').children; x.textContent = a || '3D STUDIO'; y.textContent = b.replace(/\s+/g, ' ').slice(0, 118) };
app.closeMenu = () => { D('#s3menu')?.remove(); app.menu = null; popups() };
app.openMenu = sel => {
  app.closeMenu(); const m = make('div', 's3menu'), n = [...sel.options].filter(o => !o.hidden && !(o.disabled && !o.value)), groups = sel.querySelectorAll('optgroup').length, cols = Math.min(8, Math.ceil((n.length + groups * 1.6) / 15)); m.style.columnCount = cols; m.style.width = cols * 226 + 'px'; let last = null;
  for (const o of n) { const g = o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label : null; if (g && g !== last) { const h = doc.createElement('h5'); h.textContent = g; m.append(h) } last = g; const b = doc.createElement('button'); b.textContent = o.textContent.trim() || '(none)'; b.classList.toggle('on', o.selected); b.disabled = o.disabled; b.onclick = () => { app.closeMenu(); if (sel.selectedIndex !== o.index) { sel.selectedIndex = o.index; for (const t of ['input', 'change']) sel.dispatchEvent(new win.Event(t, { bubbles: true })) } else sel.dispatchEvent(new win.Event('reselect')) }; m.append(b) } app.menu = sel; popups();
};
// confirm / prompt / alert as 3D boxes. The page wants its answer at once, so we say "no", ask, and press the same button again with the real answer.
let pressing = null, ready = null; app.click = f => { pressing = f; try { f() } finally { pressing = null } };
const ask = (text, value, press) => { D('#s3ask')?.remove(); const b = make('div', 's3ask', '<p></p>' + (value != null ? '<input type="text">' : '') + '<div><button class="on">OK</button>' + (press ? '<button>CANCEL</button>' : '') + '</div>'), i = b.querySelector('input'), [ok, no] = b.querySelectorAll('button'); b.querySelector('p').textContent = text; if (i) { i.value = value; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ok.click() }; i.focus(); i.select() } ok.onclick = () => { const v = i ? i.value : true; b.remove(); if (press) { ready = { v }; try { app.click(press) } finally { ready = null } } }; if (no) no.onclick = () => b.remove(); popups() };
const native = { confirm: window.confirm.bind(window), prompt: window.prompt.bind(window) }; win.alert = t => ask(String(t)); win.confirm = t => { if (ready) return ready.v; if (!pressing) return native.confirm(t); ask(String(t), null, pressing); return false }; win.prompt = (t, d = '') => { if (ready) return ready.v; if (!pressing) return native.prompt(t, d); ask(String(t), d, pressing); return null };

// pop-ups of the real page (XY pad, songs, share...) float in front of you
const pops = new Map; let remoteH = 92, barH = 0;     // barH = room kept free at the top for the songs bar
function popups() {
  for (const el of new Set([...pops.keys(), ...doc.body.children, ...doc.querySelectorAll(FLOAT)])) { if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(el.tagName) || /^(fitbox|s3nav|s3drums|s3mix|tfTag|app|sgFiles)$/.test(el.id)) continue; const has = pops.get(el); if (!el.isConnected || !shown(el)) { if (has) { has.clear(); app.gears.splice(app.gears.indexOf(has), 1); hud.remove(has.g); pops.delete(el); place() } continue }
    if (!has) { const g = add('pop' + el.id, '', { roots: () => el.getBoundingClientRect().height > 1500 ? [...el.children].filter(shown) : [el], temp: true, pad: 14, scale: el.closest('#synth') ? () => 1 / .845 : () => 1, center: true, menu: el.id === 's3menu', el }); pops.set(el, g); g.refresh(); place() } }
}
function place() {                                     // hud objects: sizes are in window pixels
  const Dz = 12, px = 2 * Math.tan(hudCam.fov * Math.PI / 360) * Dz / innerHeight, put = (g, x, y, k, rx = 0, ry = 0) => { g.g.position.set((x - innerWidth / 2) * px, (innerHeight / 2 - y) * px, -Dz); g.g.rotation.set(rx, ry, 0); g.g.scale.setScalar(k * px / U); g.g.updateMatrixWorld(true) };
  if (remote.w) { const k = Math.min(1, (innerWidth - 30) / remote.w); remoteH = remote.h * k + 14; put(remote, innerWidth / 2, innerHeight - remoteH / 2 - 4, k, -.22) } let top = 14;
  for (const [el, g] of pops) { if (!g.w) continue; const low = !/songBar|shToast/.test(el.id) && barH, room = innerHeight - remoteH - 40 - low, k = Math.min(el.id === 'countIn' ? 2 : 1.25, (innerWidth - 40) / g.w, room / g.h); if (el.id === 'arrFly') { const [x, y] = app.mouse || [0, 0]; put(g, x, y, 1) } else if (/songBar|shToast/.test(el.id)) { put(g, innerWidth / 2, top + g.h * k / 2, k, .1); top += g.h * k + 14 } else if (g.menu || el.id === 's3ask' || g.w * k > innerWidth * .5) put(g, innerWidth / 2, 20 + low + room / 2, k, -.03); else put(g, innerWidth - g.w * k / 2 - 26, 20 + low + room / 2, k, -.02, -.12) }
  const h = D('#songBar') && shown(D('#songBar')) ? top - 8 : 0; if (Math.abs(h - barH) > 4) { barH = h; settle() } app.touch();
}

// ---- keep in step with the real page
let dirty = true, shade = true; app.touch = s => { dirty = true; if (s) shade = true };
const todo = new Set; let restack = false, wasDrum = drum();
new win.MutationObserver(list => { for (const m of list) { let t = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (t?.id === 's3hint') t = t.firstChild; for (const g of app.gears) { if (!g.live) continue; for (let e = t; e; e = e.parentElement) { const b = g.blocks.get(e); if (b) { todo.add(b); if (b.only && m.type === 'childList') g.stale = true; break } } } if (t === doc.body || t === doc.documentElement) restack = true } }).observe(doc.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'disabled', 'hidden', 'd', 'src', 'title', 'open'] });
let turnNo = 0; function flush(all) {
  const d = drum(); if (d !== wasDrum) { wasDrum = d; synth.live = !d; all = true; if (app.gear === synth && d || app.gear === drums && !d) setTimeout(() => app.go(d ? 'drums' : 'synth')) } synth.live = !d; if (drums.wasOpen) drums.live = d;     // the two share PLAY, the steps and the keys, so only the one in use follows the page
  for (const b of todo) if (b.gear.live && b.el.isConnected && b.gear.blocks.get(b.el) === b) b.update(); if (todo.size) for (const g of new Set([...todo].map(b => b.gear))) g.collect(); todo.clear();
  let moved = false; const list = all ? app.gears : [app.gears[turnNo++ % app.gears.length], app.gear].filter(Boolean); for (const g of new Set(list)) { if (!g.live) continue; if (g === drums && !d && g.wasOpen) continue; if (g === drums) g.wasOpen = d; if (all || g.stale || g.sign() !== g.mark) { g.stale = false; const w = g.w, h = g.h, v = g.g.visible; if (g.refresh() === false && g === arr && v) { g.clear(); moved = true; if (app.gear === arr) setTimeout(() => app.go('mix')) } if (g.w !== w || g.h !== h || g.g.visible !== v) moved = true } }
  if (moved) { stand(); place(); if (app.gear || !glide) settle() }
}
win.addEventListener('keydown', e => { if (e.key !== 'Escape' || e.defaultPrevented) return; if (app.menu) app.closeMenu(); else if (D('#s3ask')) D('#s3ask').remove(); else if (!pops.size && !/INPUT|TEXTAREA/.test(doc.activeElement?.tagName)) app.go(app.gear ? 'desk' : 'synth') }); addEventListener('keydown', () => app.focus());
// the page's own zoom and full screen buttons work on the 3D view
doc.addEventListener('click', e => { const b = e.target.closest?.('#szDn, #szUp, #fsBtn, #lab3d'); if (!b) return; e.stopImmediatePropagation(); e.preventDefault(); if (b.id === 'fsBtn') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); else app.zoom(b.id === 'szUp' ? .85 : 1.18) }, true);

const size = () => { R.setSize(innerWidth, innerHeight); for (const c of [cam, hudCam]) { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix() } place(); settle(true) }; addEventListener('resize', size);
const busy = win.eval('(()=>{try{return !!(seq.on||lp.playing||Object.keys(active).length)}catch(e){return false}})');
let tScan = 0, tPop = 0, tPic = 0, tFrame = 0, slow = 0; const ease = (o, k, to, s) => { const d = to - o[k]; if (Math.abs(d) < .0004) o[k] = to; else { o[k] += d * s; dirty = true } };
function loop(t) {
  requestAnimationFrame(loop); if (document.hidden) return; const dt = Math.min(.1, (t - tFrame) / 1000); tFrame = t; const on = busy();
  if (t - tScan > 40) { tScan = t; for (const g of app.gears) if (g.live) g.sync(); flush(restack); restack = false } if (t - tPop > 140) { tPop = t; popups() }
  if (t - tPic > (on ? 45 : 250)) { tPic = t; for (const g of app.gears) if (g.g.visible && (!app.gear || app.here(g))) g.screens(); dirty = true }
  for (const el of pops.keys()) if (el.id === 'arrFly') place();
  if (on) for (const [o, r] of spin) { o.rotation.z += dt * 200 / r; dirty = true }
  if (!dirty) return; dirty = false; for (const k in you) ease(now, k, you[k], .16);
  if (glide) { const p = Math.min(1, (t - glide.t) / 950), e = p * p * (3 - 2 * p); for (const k in cur) cur[k] = lerp(glide.from[k], goal[k], e); cur.d *= 1 + .12 * Math.sin(Math.PI * p); if (p === 1) glide = null; dirty = true }
  for (const g of app.gears) if (g.g.visible) for (const b of g.blocks.values()) for (const o of b.parts) { const m = o.m; if (m.press) { const z = -(o.press || 0) * U; if (Math.abs(m.g.position.z - z) > 1e-4) { m.g.position.z = lerp(m.g.position.z, z, .5); dirty = shade = true } } else if (m.hinge) { const a = m.g.userData.to || 0; if (Math.abs(m.hinge.rotation.x - a) > 1e-4) { m.hinge.rotation.x = lerp(m.hinge.rotation.x, a, .5); dirty = shade = true } } }
  if (!calm) { stick(cam, cur, { ...now, az: now.az + mx * -.05, el: now.el + my * .03 }) } else stick(cam, cur, now);
  R.shadowMap.needsUpdate = shade; shade = false; R.clear(); R.render(scene, cam); R.clearDepth(); R.render(hud, hudCam);
  if (dt > .034 && t > 8000) { if (++slow > 90 && sharp > 1) { slow = 0; sharp = Math.max(1, sharp - .5); R.setPixelRatio(sharp); size() } } else slow = Math.max(0, slow - 1);
}
app.hands = hands(app);
// look at the drum page once, so the real drum machine stands on the desk from the start (switching there and back changes nothing in your work)
if (!drum() && !busy()) { const demo = D('#demoSel'), was = demo.value; D('#seqDrums').click(); flush(true); D('#seqDrums').click(); demo.value = was; app.gear = null } flush(true); stand(); size(); $('app').addEventListener('load', () => location.reload()); app.go(q.get('view') || 'desk', true); note.remove(); requestAnimationFrame(loop); app.ready = true;
// for tests and repairs: where on the window is this real element? -> [x, y] or null
app.where = el => { for (const g of [app.gear, ...app.gears]) if (g?.g.visible) for (const b of g.blocks.values()) for (const o of b.parts) if (o.p.el === el) { const v = (o.m.hits[0] || o.m.g).localToWorld(new T.Vector3(0, o.p.kind === 'key' ? -(o.p.r.b - o.p.r.t) * o.place.s * .3 * U : 0, 0)).project(app.camOf(g)); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] } return null };
 app.stats = () => ({ calls: R.info.render.calls, gears: app.gears.map(g => [g.id, g.g.visible, g.blocks.size, g.hits.length, g.w | 0, g.h | 0]) });
