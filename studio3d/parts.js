// STEP 2 of the converter: BUILD. One small function per kind of 3D object. Each gets what scan.js read and gives back
//   { g: the 3D group, hits: meshes you can touch, show(p): move / recolour it when the real control changed }
// Sizes are "panel pixels" (the synth is about 1670 wide). 100 panel pixels = 1 unit in 3D (U).
import * as T from './three.module.min.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { print } from './scan.js';
export const U = .01, SHARP = 2.4;               // SHARP = how crisp the printing is (pixels per panel pixel)
const std = o => new T.MeshStandardMaterial(o), phy = o => new T.MeshPhysicalMaterial(o);

// ---- shared looks
const brush = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), d = g.createImageData(512, 512); for (let y = 0; y < 512; y++) { let v = 128 + (Math.random() - .5) * 46; for (let x = 0; x < 512; x++) { if (Math.random() < .02) v = 128 + (Math.random() - .5) * 60; const i = (y * 512 + x) * 4, n = v + (Math.random() - .5) * 16; d.data[i] = d.data[i + 1] = d.data[i + 2] = n; d.data[i + 3] = 255 } } g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.16, .5); t.anisotropy = 16; return t })();
export const look = { metal: std({ color: '#2b2e33', metalness: .55, roughness: .5, bumpMap: brush, bumpScale: .25 }), panel: std({ color: '#33373d', metalness: .42, roughness: .55, bumpMap: brush, bumpScale: .3 }), dark: std({ color: '#0b0c0e', roughness: .85 }),
  knob: phy({ color: '#1b1d21', roughness: .42, clearcoat: .3, clearcoatRoughness: .4 }), white: new T.MeshBasicMaterial({ color: '#f4f3ec' }), line: std({ color: '#17181a', roughness: .6 }),
  ivory: phy({ color: '#efece2', roughness: .3, clearcoat: .7, clearcoatRoughness: .18 }), ebony: phy({ color: '#0c0c0e', roughness: .5, clearcoat: .25, clearcoatRoughness: .35 }), alu: std({ color: '#c3c7ca', metalness: .92, roughness: .3, side: 2 }), cream: std({ color: '#d9d4c6', roughness: .6 }), rubber: std({ color: '#16171a', roughness: .95 }) };
const caps = new Map(), plastic = (rgb, bright) => { const k = rgb.map(v => v >> 3).join() + (bright || ''); if (!caps.has(k)) { const c = new T.Color(`rgb(${rgb.join()})`), hot = Math.max(...rgb) - Math.min(...rgb) > 70; caps.set(k, phy({ color: c, roughness: .55, clearcoat: .12, clearcoatRoughness: .5, emissive: c, emissiveIntensity: bright || (hot ? .22 : .02) })) } return caps.get(k) };
const geos = new Map(), geo = (k, f) => { if (!geos.has(k)) { const g = f(); g.shared = true; geos.set(k, g) } return geos.get(k) };
export const slab = (w, h, d, r = 4) => { w = Math.round(w); h = Math.round(h); return geo(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w * U, h * U, d * U, 3, Math.min(r, w / 2 - .1, h / 2 - .1, d / 2 - .1) * U)) };
const flat = (w, h) => geo(`p${w.toFixed(1)},${h.toFixed(1)}`, () => new T.PlaneGeometry(w * U, h * U)), cyl = (a, b, h, n = 40) => geo(`c${a.toFixed(1)},${b.toFixed(1)},${h.toFixed(1)}`, () => new T.CylinderGeometry(a * U, b * U, h * U, n).rotateX(Math.PI / 2));
export const mesh = (g, m, z = 0, shade = 3) => { const o = new T.Mesh(g, m); o.position.z = z * U; o.castShadow = !!(shade & 1); o.receiveShadow = !!(shade & 2); return o };
const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#ffffff66'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c) })();

// ---- a printed sheet: a see-through plane with its own small picture. draw(g) gets the real page's pixel positions.
export function sheet(r, s, { lit = false, sharp = SHARP } = {}) {
  const w = (r.r - r.l) * s, h = (r.b - r.t) * s, k = Math.min(sharp, 4096 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(w * k)); c.height = Math.max(2, Math.ceil(h * k));
  const g = c.getContext('2d', { willReadFrequently: true }), tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 16;
  const m = lit ? new T.MeshBasicMaterial({ map: tex, toneMapped: false }) : std({ map: tex, transparent: true, roughness: .5, metalness: .1, depthWrite: false, emissive: '#fff', emissiveMap: tex, emissiveIntensity: .28 }), o = mesh(flat(w, h), m, 0, lit ? 0 : 2);
  return { o, w, h, /* at = where the element is on the page NOW (it may have moved since this was built) */ draw(f, bg, at = r) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height) } g.setTransform(k * s, 0, 0, k * s, -at.l * k * s, -at.t * k * s); f(g); tex.needsUpdate = true }, free() { tex.dispose(); m.dispose() } };
}
const wh = (p, s) => [(p.r.r - p.r.l) * s, (p.r.b - p.r.t) * s];

export const make = {
  button(p, s) {
    const g = new T.Group(), [w, h] = wh(p, s), hi = p.ghost ? 4 : Math.max(4, Math.min(12, h * .36)), c = mesh(slab(Math.max(4, w - 1.5), Math.max(4, h - 1.5), hi * 2, 3.5), plastic(p.rgb)), f = p.ops.length ? sheet(p.r, s) : null; g.add(c); if (f) { f.o.position.z = (hi + .3) * U; g.add(f.o) }
    const show = q => { c.material = plastic(q.off ? q.rgb.map(v => Math.round(v * .75)) : q.rgb, q.on && q.el.matches('.c') ? .75 : 0); if (f) f.draw(x => { x.globalAlpha = q.off ? .4 : 1; print(x, q.ops) }, null, q.r) }; show(p); return { g, hits: [c], show, press: hi * .62, free: () => f?.free() };
  },
  lcd(p, s) { const g = new T.Group(), f = sheet(p.r, s, { lit: true }), show = q => f.draw(x => print(x, q.ops), '#071012', q.r); f.o.position.z = 1.2 * U; g.add(f.o); show(p); return { g, hits: [f.o], show, free: f.free } },
  menu(p, s) {
    const g = new T.Group(), [w, h] = wh(p, s), f = sheet(p.r, s, { lit: true }), rim = mesh(slab(w + 4, h + 4, 5, 3), look.dark, -.6); f.o.position.z = 2.2 * U; g.add(rim, f.o); const kind = p.kind;
    const show = q => f.draw(x => { const R = q.r, m = (R.t + R.b) / 2, z = R.b - R.t; x.globalAlpha = q.off ? .45 : 1; x.font = q.font; x.letterSpacing = q.sp + 'px'; x.fillStyle = kind === 'menu' ? '#6ff5e4' : q.col; x.textBaseline = 'middle'; x.save(); x.beginPath(); x.rect(R.l, R.t, R.r - R.l - (kind === 'menu' ? z * .55 : 2), z); x.clip(); x.textAlign = q.mid ? 'center' : 'left'; x.fillText(q.text, q.mid ? (R.l + R.r) / 2 : R.l + Math.min(12, z * .32), m + q.f * .06); x.restore();
      if (kind === 'menu') { const a = R.r - z * .36, d = z * .11; x.strokeStyle = '#6ff5e4'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(a - d, m - d / 2); x.lineTo(a, m + d / 2); x.lineTo(a + d, m - d / 2); x.stroke() } if (q.live) { x.strokeStyle = '#6ff5e4'; x.lineWidth = 2; x.strokeRect(R.l + 1, R.t + 1, R.r - R.l - 2, z - 2) } }, '#071214', q.r);
    show(p); return { g, hits: [f.o], show, free: f.free };
  },
  field(p, s) { return make.menu(p, s) },
  check(p, s) { const g = new T.Group(), [w, h] = wh(p, s), c = mesh(slab(w, h, 8, 2), plastic([74, 78, 88])), show = q => { c.material = plastic(q.on ? [232, 105, 44] : [74, 78, 88]) }; g.add(c); show(p); return { g, hits: [c], show } },
  screen(p, s) {           // a live picture (waveforms, scopes, meters, the finished clip): the real page keeps drawing it, we show it
    const film = p.el.tagName === 'VIDEO', src = film ? document.createElement('canvas') : p.el, g = new T.Group(), [w, h] = wh(p, s), tex = new T.CanvasTexture(src); tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter; const m = new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }), o = mesh(flat(w, h), m, 1.6, 0); g.add(mesh(slab(w + 3, h + 3, 2.4, 1.1), look.dark, -.2, 2), o); let size = '';
    return { g, hits: [o], show() { }, live() { if (film) { const v = p.el; if (!v.videoWidth) return; if (src.width !== v.videoWidth) { src.width = v.videoWidth; src.height = v.videoHeight } src.getContext('2d').drawImage(v, 0, 0) } const z = src.width + 'x' + src.height; if (!src.width || !src.height) return; if (z !== size) { tex.dispose(); size = z } tex.needsUpdate = true }, free: () => { tex.dispose(); m.dispose() } };
  },
  fader(p, s) {            // the slot is printed on the panel by gear.js; here is the cap that slides
    const g = new T.Group(), [w, h] = wh(p, s), long = p.up ? h : w, wide = Math.min(38, (p.up ? w : h * 1.7) + 0) * 1, small = !p.up || long < 90, c = small ? mesh(cyl(8, 9.5, 14), plastic(hex(p.col)), 7) : mesh(capShape(), plastic(hex(p.col)), 5), cap = new T.Group(); cap.add(c);
    if (!small) { const l = mesh(geo('capline', () => new T.BoxGeometry(33.6 * U, 2.6 * U, .8 * U)), look.line, 19.9, 0); cap.add(l); const z = Math.min(1.15, wide / 33); cap.scale.set(z, z, 1) } g.add(cap);
    const run = long - (small ? 18 : 28), show = q => { const v = (q.n - .5) * run * U; p.up ? cap.position.y = v : cap.position.x = v }; show(p); return { g, hits: [c], show, run, up: p.up };
  },
  knob(p, s) {
    const g = new T.Group(), [w] = wh(p, s), r = w * .36, pic = p.el.tagName === 'CANVAS', turnG = new T.Group(), body = mesh(cyl(r * .86, r, r * .95), look.knob, r * .47 + 1); g.add(mesh(cyl(r * 1.06, r * 1.1, 3), look.dark, 1.5), turnG); turnG.add(body); let tex, m;
    if (pic) { tex = new T.CanvasTexture(p.el); tex.colorSpace = T.SRGBColorSpace; m = std({ map: tex, roughness: .5 }); const q = geo('disc' + r.toFixed(1), () => { const d = new T.CircleGeometry(r * .82 * U, 40), a = d.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, .5 + (a.getX(i) - .5) * .66, .5 + (a.getY(i) - .5) * .66); return d }); turnG.add(mesh(q, m, r * .95 + 1.3, 0)) }
    else { turnG.add(mesh(cyl(r * .72, r * .78, 1.2), look.metal, r * .95 + 1.4)); const l = mesh(geo('mark' + r.toFixed(1), () => new T.BoxGeometry(r * .14 * U, r * .6 * U, 1.2 * U)), look.white, r * .95 + 2.4, 0); l.position.y = r * .44 * U; turnG.add(l) }
    const show = q => { if (pic) tex.needsUpdate = true; else turnG.rotation.z = -(q.val || 0) * Math.PI / 180 }; show(p); return { g, hits: [body], show, free: () => { tex?.dispose(); m?.dispose() } };
  },
  led(p, s) { const g = new T.Group(), [w] = wh(p, s), r = Math.max(3, w / 2), m = phy({ color: '#4a0d0a', roughness: .25, clearcoat: 1, emissive: '#ff2a1c', emissiveIntensity: 0 }), b = mesh(geo('led' + r.toFixed(1), () => new T.SphereGeometry(r * U, 16, 8, 0, 7, 0, Math.PI / 2).rotateX(Math.PI / 2)), m, 0, 0), sp = new T.Sprite(new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, transparent: true, depthWrite: false })); sp.scale.setScalar(r * 9 * U); sp.position.z = 7 * U; g.add(b, sp); const show = q => { if (q.on) { m.emissive.set(q.col); sp.material.color.set(q.col) } m.emissiveIntensity = q.on ? 2.6 : 0; sp.material.opacity = q.on ? .55 * q.al : 0 }; show(p); return { g, hits: [], show, free: () => { m.dispose(); sp.material.dispose() } } },
  wheel(p, s) { const g = new T.Group(), [w, h] = wh(p, s), R = h * .5, c = mesh(geo(`whl${w | 0},${h | 0}`, () => new T.CylinderGeometry(R * U, R * U, w * .8 * U, 48).rotateZ(Math.PI / 2).scale(1, 1, .42)), look.rubber, -R * .22), i = mesh(geo('whm' + (w | 0), () => new T.BoxGeometry(w * .8 * U, 7 * U, 3 * U)), plastic([232, 105, 44])); for (let k = -5; k <= 5; k++) { const a = k * .24, b = mesh(geo('whr' + (w | 0), () => new T.BoxGeometry(w * .8 * U, 2 * U, 2 * U)), look.dark, Math.cos(a) * R * .42 - R * .22, 0); b.position.y = Math.sin(a) * R * U; g.add(b) } g.add(mesh(slab(w + 4, h + 6, 6, 3), look.dark, -3), c, i);
    const show = q => { const y = (.5 - q.at) * 2, z = Math.sqrt(Math.max(0, 1 - y * y)); i.position.set(0, y * R * U, (z * R * .42 - R * .22) * U) }; show(p); return { g, hits: [c, i], show } },
  key(p, s) {              // hinged at the back, like a real key
    const hinge = new T.Group(), [w, h] = wh(p, s), H = h / 2 * U, c = p.black ? mesh(blackKey(w * .8, h), look.ebony, 6) : mesh(slab(w - 1.6, h, 30, 3), look.ivory, -14), f = sheet(p.r, s); hinge.position.y = H; c.position.y = f.o.position.y = -H; f.o.position.z = (p.black ? 27.4 : 1.4) * U; hinge.add(c, f.o); const g = new T.Group(); g.add(hinge); let was = '';
    const show = q => { const k = JSON.stringify(q.ops); if (k !== was) f.draw(x => print(x, q.ops), null, q.r); was = k; g.userData.to = q.down ? .05 : 0 }; show(p); return { g, hits: [c], show, hinge, free: f.free };
  },
};
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255] };
const capShape = () => geo('cap', () => { const s = new T.Shape(); [[-13, 0], [-11, 15], [-7, 18], [-2.4, 13.5], [2.4, 13.5], [7, 18], [11, 15], [13, 0]].forEach(([a, b], i) => s[i ? 'lineTo' : 'moveTo'](a * U, b * U)); const g = new T.ExtrudeGeometry(s, { depth: 31 * U, bevelEnabled: true, bevelThickness: 1.6 * U, bevelSize: 1.2 * U, bevelSegments: 3 }); g.translate(0, 0, -15.5 * U); g.rotateY(Math.PI / 2); g.rotateX(Math.PI / 2); return g });
const blackKey = (w, h) => geo(`k${w | 0},${h | 0}`, () => { const g = new RoundedBoxGeometry(w * U, h * U, 42 * U, 4, 4 * U), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) { p.setX(i, p.getX(i) * .84); if (p.getY(i) < 0) p.setY(i, p.getY(i) + .08) } g.computeVertexNormals(); return g });
export { T };
