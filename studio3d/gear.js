// STEP 3 of the converter: a GEAR = one machine on the desk (synth, rack, tape machine, mixer, drums, pop-up, remote).
// It is given a few elements of the real page (roots), stacks them, builds the case, and keeps everything in step with the real page.
import { FLOAT, scan, print, shown, idOf, kindOf, menuText, frac, turn, wheelAt } from './scan.js';
import { make, look, mesh, slab, sheet, U, T } from './parts.js';
const LEAF = 150000;                                  // a piece of page smaller than this (px²) is read as one block

export class Gear {
  constructor(id, app, o) { Object.assign(this, { id, app, gap: 14, pad: 28, depth: 90, W: 1670, w: 0, h: 0, blocks: new Map, places: [], hits: [], live: true, ...o }); this.g = new T.Group; this.body = new T.Group; this.g.add(this.body); this.g.visible = false }
  X(x) { return (x - this.w / 2) * U } Y(y) { return (this.h / 2 - y) * U }
  // cut a root into blocks small enough to redraw quickly. true = a background, printed under the rest (also a big empty box, like the drum machine's pattern window)
  split(el, out) { const r = el.getBoundingClientRect(); if (!shown(el)) { if (this.app.host.win.getComputedStyle(el).display === 'contents') for (const c of el.children) this.split(c, out); return out } if (kindOf(el) || r.width * r.height < LEAF || !el.children.length && el.textContent.trim()) out.push([el, false]); else { out.push([el, true]); for (const c of el.children) if (!c.matches(FLOAT)) this.split(c, out) } return out }
  // read the whole machine again: used at the start and whenever something appeared, vanished or changed size
  refresh() {
    const roots = this.roots().filter(shown); if (!roots.length) { if (this.temp) this.clear(); return false }
    const list = []; let y = this.pad + (this.head || 0), w = 0; const places = [];
    for (const el of roots) { const r = el.getBoundingClientRect(), s = this.scale ? this.scale(el, r) : this.W / this.app.host.doc.querySelector('#synth header').getBoundingClientRect().width; places.push({ el, s, y, h: r.height * s, w: r.width * s }); w = Math.max(w, r.width * s); y += r.height * s + this.gap }
    w += this.pad * 2; const h = y - this.gap + this.pad + (this.foot || 0); if (Math.abs(w - this.w) > 1 || Math.abs(h - this.h) > 1) { this.w = w; this.h = h; this.build() }
    this.places = places; const keep = new Set;
    for (const p of places) { p.x = p.w < w * .55 && this.center ? (w - p.w) / 2 : this.pad; for (const [el, only] of this.split(p.el, [])) { keep.add(el); const b = this.blocks.get(el) || new Block(this, el); this.blocks.set(el, b); b.only = only; b.place = p; b.update() } }
    for (const [el, b] of this.blocks) if (!keep.has(el)) { b.free(); this.blocks.delete(el) }
    this.collect(); this.g.visible = true; this.mark = this.sign(); this.app.touch(true); return true;
  }
  collect() { this.hits = [this.plate]; for (const b of this.blocks.values()) for (const p of b.parts) this.hits.push(...p.m.hits) }
  sign() { let s = ''; for (const el of this.roots()) { if (!shown(el)) continue; for (const [e] of this.split(el, [])) { const r = e.getBoundingClientRect(), b = el.getBoundingClientRect(); s += idOf(e) + ':' + (r.left - b.left | 0) + ',' + (r.top - b.top | 0) + ',' + (r.width | 0) + ',' + (r.height | 0) + ';' } } return s }
  // where a point of the real page sits on this machine, and back
  toPanel(p, r, x, y) { return [p.x + (x - r.left) * p.s, p.y + (y - r.top) * p.s] }
  toPage(px, py) { for (const p of this.places) if (py >= p.y - this.gap / 2 && py <= p.y + p.h + this.gap / 2) { const r = p.el.getBoundingClientRect(); return [r.left + (px - p.x) / p.s, r.top + (py - p.y) / p.s] } return null }
  placeOf(part) { return part.place }
  build() {                                            // the case
    for (const c of [...this.body.children]) this.body.remove(c); const { w, h, depth: d } = this, add = (g, m, x, y, z, s = 3) => { const o = mesh(g, m, z, s); o.position.x = this.X(x); o.position.y = this.Y(y); this.body.add(o); return o };
    this.plate = add(slab(w, h, 10, 4), this.face || look.panel, w / 2, h / 2, -5); this.plate.userData = { gear: this };
    if (this.temp) { const o = add(slab(w + 12, h + 12, 16, 8), look.metal, w / 2, h / 2, -12); return o }
    const rail = this.rail || look.metal; add(slab(w - 6, h - 6, d - 14, 6), look.dark, w / 2, h / 2, -10 - (d - 14) / 2); for (const x of [-9, w + 9]) add(slab(20, h + 22, d + 18, 7), rail, x, h / 2, -d / 2 + 6); for (const y of [-5, h + 5]) add(slab(w, 14, d + 6, 5), rail, w / 2, y, -d / 2 + 1);
    for (const x of [16, w - 16]) for (const y of [14, h - 14]) { const s = add(new T.CylinderGeometry(.06, .06, .03, 20).rotateX(Math.PI / 2), look.alu, x, y, 1.4); s.scale.setScalar(.85) } this.extra?.(this, add);
  }
  sync() { for (const b of this.blocks.values()) b.poll() }
  screens() { for (const b of this.blocks.values()) for (const p of b.parts) p.m.live?.() }
  clear() { for (const b of this.blocks.values()) b.free(); this.blocks.clear(); this.g.visible = false; this.w = this.h = 0; this.hits = []; this.mark = ''; this.places = []; this.app.touch(true) }
}

class Block {
  constructor(gear, el) { this.gear = gear; this.el = el; this.parts = []; this.key = ''; this.g = new T.Group; gear.g.add(this.g) }
  update() {
    const { gear, place } = this, r0 = place.el.getBoundingClientRect(), s = place.s, data = scan(this.el, gear.app.host.win, this.only), at = r => { const [x, y] = gear.toPanel(place, r0, (r.l + r.r) / 2, (r.t + r.b) / 2); return [gear.X(x), gear.Y(y)] };
    for (const p of data.parts) if (p.kind === 'fader') data.ops.push(...slotOps(p)); else if (p.kind === 'button' && !p.ghost) data.ops.push({ op: 'slot', l: p.r.l - 1.5, t: p.r.t - 1.5, r: p.r.r + 1.5, b: p.r.b + 2, rad: 4, al: .55 });
    // words that lie on top of a button (the step numbers) belong on its cap, not on the metal under it
    const btns = data.parts.filter(p => p.kind === 'button'); data.ops = data.ops.filter(o => { if (o.op !== 'text') return true; const x = o.l + o.f * .3, y = o.tp + o.f * .6, b = btns.find(p => x > p.r.l && x < p.r.r && y > p.r.t && y < p.r.b); if (b) b.ops.push(o); return !b });
    const key = data.parts.map(p => p.kind + idOf(p.el) + '|' + Math.round((p.r.r - p.r.l) * s) + 'x' + Math.round((p.r.b - p.r.t) * s) + (p.up ? 'u' : '') + (p.kind === 'button' ? (p.ops.length ? 1 : 0) + (p.ghost ? 'g' : '') : '')).join();
    if (key !== this.key || this.s !== s) { this.free(true); this.key = key; this.s = s; this.parts = data.parts.map(p => { const m = make[p.kind](p, s), o = { p, m, place }; m.g.userData.part = o; for (const h of m.hits) h.userData = { gear, part: o }; this.g.add(m.g); return o }); this.rebuilt = true }
    this.parts.forEach((o, i) => { o.p = data.parts[i]; o.place = place; o.m.show(o.p); const [x, y] = at(o.p.r); o.m.g.position.x = x; o.m.g.position.y = y });
    this.paint(data.ops, at); gear.app.touch(this.rebuilt); this.rebuilt = false;
  }
  paint(ops, at) {
    if (!ops.length) { this.sheet?.o.removeFromParent(); this.sheet?.free(); this.sheet = null; this.rkey = ''; return }
    const q = this.el.getBoundingClientRect(), r = { l: q.left - 14, t: q.top - 14, r: q.right + 14, b: q.bottom + 14 }, k = [r.r - r.l, r.b - r.t, this.place.s].map(v => v.toFixed(2)).join();
    if (k !== this.rkey) { this.sheet?.o.removeFromParent(); this.sheet?.free(); this.sheet = sheet(r, this.place.s); this.rkey = k; this.origin = r; this.sheet.o.renderOrder = this.only ? 0 : 1; this.g.add(this.sheet.o) }
    this.sheet.o.position.set(...at(r), (this.only ? .25 : .5) * U); const dx = this.origin.l - r.l, dy = this.origin.t - r.t; this.sheet.draw(g => { g.translate(dx, dy); print(g, ops) });
  }
  poll() {                                             // values that change without a trace in the page: sliders, menus, typed text, knobs, keys
    let dirty = false; for (const o of this.parts) { const { p, m } = o, e = p.el; if (p.kind === 'fader') { if (e.value !== p.val) { p.val = e.value; p.n = frac(e); m.show(p); this.gear.app.touch(true) } } else if (p.kind === 'menu') { if (e.selectedIndex !== p.val || menuText(e) !== p.text) dirty = true } else if (p.kind === 'field') { if (e.value !== p.val || p.live !== (e.ownerDocument.activeElement === e)) dirty = true } else if (p.kind === 'check') { if (e.checked !== p.on) dirty = true } } if (dirty) this.update(); return dirty;
  }
  free(partsOnly) { for (const o of this.parts) { o.m.g.removeFromParent(); o.m.free?.() } this.parts = []; if (!partsOnly) { this.sheet?.free(); this.g.removeFromParent() } }
}
// the dark slot and the little scale lines of a fader, printed on the panel
function slotOps(p) {
  const { l, t, r, b } = p.r, m = (l + r) / 2, c = (t + b) / 2, out = [], slot = (l, t, r, b, rad) => out.push({ op: 'slot', l, t, r, b, rad, al: 1 }); if (!p.up) { slot(l, c - 3, r, c + 3, 3); return out }
  slot(m - 4.5, t, m + 4.5, b, 4.5); for (let i = 0; i <= 10; i++) { const y = t + 13 + i * (b - t - 26) / 10; out.push({ op: 'box', l: m - 17, r: m - 9, t: y - .6, b: y + .6, rad: 0, al: i % 5 ? .22 : .55, fill: '#fff', edge: [] }) } return out;
}
