// STEP 1 of the converter: READ. Looks at one piece of the real page and lists what is on it.
//   ops   = flat things to print on the metal (text, lines, boxes, little icons)
//   parts = things that become real 3D objects (button, fader, knob, key, wheel, led, menu, field, screen, lcd)
// Nothing in here knows about three.js. All positions are the real page's own pixels.

const RULES = [                       // first match wins. To turn another element into a 3D object, add a line here.
  ['key', '#kbd .key'], ['wheel', '.wheel'], ['fader', 'input[type=range]'], ['knob', '.rk, .kdial, .dk canvas'],
  ['screen', 'canvas, video'], ['menu', 'select'], ['check', 'input[type=checkbox], input[type=radio]'], ['field', 'input, textarea'],
  ['button', 'button, a[href], summary, [role=button], #dgrid .c'], ['lcd', '#lcd3d, .spitch, .xypad, #s3hint'],
];
export const FLOAT = '.seqpop, .tbMenu';     // panels the page opens on top of itself (BUILD, the step editor): in 3D they float in front of you, so the machine under them skips them
const nums = s => (s.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number);
export const rgba = s => { s = s || ''; const f = /color\((?:srgb|display-p3) ([^)]*)\)/.exec(s), n = nums(f ? f[1] : s), k = f ? 255 : 1; return n.length < 3 ? [0, 0, 0, 0] : [n[0] * k, n[1] * k, n[2] * k, n[3] ?? 1] };
const css = c => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3]})`;
// background-image -> its layers, top one first: [{ kind, deg, stops: [[place, colour]], size }]. A place is 0..1, or { px } for "2px".
export function layers(img, size = 'auto') {
  if (!img || img === 'none') return []; const sizes = size.split(','); return img.split(/,\s*(?=(?:repeating-)?(?:linear|radial|conic)-gradient)/).map((one, i) => {
    const m = /^(repeating-)?(linear|radial)-gradient\((.*)/.exec(one); if (!m) return null; const body = m[3], stops = [...body.matchAll(/((?:rgba?|color)\([^)]*\))\s*(-?[\d.]+(?:%|px))?/g)].map(x => [x[2] ? (x[2].endsWith('px') ? { px: parseFloat(x[2]) } : parseFloat(x[2]) / 100) : null, x[1]]); if (!stops.length) return null;
    stops.forEach((s, j) => { if (s[0] == null) s[0] = stops.length < 2 ? 0 : j / (stops.length - 1) }); const d = /^(-?[\d.]+)deg/.exec(body); return { kind: m[1] ? 'repeat' : m[2], deg: d ? +d[1] : /^to right/.test(body) ? 90 : /^to left/.test(body) ? 270 : /^to top/.test(body) ? 0 : 180, stops, size: (sizes[i % sizes.length] || 'auto').trim() } }).filter(Boolean);
}
// one plain colour for a box, whatever its background is made of
export function colour(cs, under = [42, 45, 51]) {
  const c = rgba(cs.backgroundColor); let out = under.map((u, i) => u + (c[i] - u) * c[3]), alpha = c[3];
  for (const g of layers(cs.backgroundImage).reverse()) { const m = g.stops.map(s => rgba(s[1])).reduce((a, s) => a.map((v, i) => v + s[i] / g.stops.length), [0, 0, 0, 0]); out = out.map((u, i) => u + (m[i] - u) * m[3]); alpha = Math.max(alpha, m[3]) }
  return { rgb: out.map(v => Math.round(v)), alpha };
}
export const kindOf = el => { for (const [k, sel] of RULES) if (el.matches(sel)) return k; return null };
const hidden = cs => cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0;
export const shown = el => { if (!el?.isConnected) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) };
const cut = (a, b) => { const l = Math.max(a.l, b.l), t = Math.max(a.t, b.t), r = Math.min(a.r, b.r), m = Math.min(a.b, b.b); return r > l && m > t ? { l, t, r, b: m } : null };
const box = r => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });

let ids = new WeakMap, next = 1; export const idOf = el => { if (!ids.has(el)) ids.set(el, next++); return ids.get(el) };

// Reads one block. only = just the element's own box and its own words, not its children (used for big containers).
export function scan(root, win, only = false) {
  const out = { ops: [], parts: [] }, sc = root.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth || 1 : 1; let ink = out.ops;
  const everything = { l: -1e6, t: -1e6, r: 1e6, b: 1e6 };
  // a scrolling parent cuts off what is scrolled away
  let clip0 = everything; for (let p = root.parentElement; p; p = p.parentElement) { const o = win.getComputedStyle(p); if (/auto|scroll|hidden/.test(o.overflowX + o.overflowY) && p.tagName !== 'BODY' && p.tagName !== 'HTML') clip0 = cut(clip0, box(p.getBoundingClientRect())) || clip0 }

  const paintBox = (cs, r, al, clip) => {
    const c = rgba(cs.backgroundColor), g = layers(cs.backgroundImage, cs.backgroundSize), bw = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map(parseFloat), bs = [cs.borderTopStyle, cs.borderRightStyle, cs.borderBottomStyle, cs.borderLeftStyle], bc = [cs.borderTopColor, cs.borderRightColor, cs.borderBottomColor, cs.borderLeftColor];
    const edge = bw.map((w, i) => w && bs[i] !== 'none' && rgba(bc[i])[3] ? [w * sc, bc[i], bs[i]] : null); if (!c[3] && !g.length && !edge.some(Boolean)) return;
    ink.push({ op: 'box', ...r, al, clip, fill: c[3] ? css(c) : null, g, sc, edge, rad: Math.min((parseFloat(cs.borderTopLeftRadius) || 0) * (cs.borderTopLeftRadius.endsWith('%') ? (r.r - r.l) / 100 : sc), (r.r - r.l) / 2, (r.b - r.t) / 2) });
  };
  const word = (s, l, t, cs, al, clip) => { const f = parseFloat(cs.fontSize) * sc; if (f < 2 || !s.trim()) return; const tt = cs.textTransform; if (tt === 'uppercase') s = s.toUpperCase(); else if (tt === 'capitalize') s = s.replace(/\b\w/g, c => c.toUpperCase());
    const sh = cs.textShadow !== 'none' && rgba(cs.textShadow)[3] ? rgba(cs.textShadow) : null, glow = sh && Math.max(...sh.slice(0, 3)) > 90 ? css(sh) : null;
    const down = /^vertical/.test(cs.writingMode);
    ink.push({ op: 'text', s, l, tp: t, down, font: `${cs.fontStyle} ${cs.fontWeight} ${f.toFixed(2)}px ${cs.fontFamily}`, f, sp: (parseFloat(cs.letterSpacing) || 0) * sc, col: cs.webkitTextFillColor || cs.color, al, clip, glow }) };
  const words = (node, cs, al, clip) => {           // a text node, one entry per line it takes on the page
    const s = node.data; if (!s.trim()) return; const rg = win.document.createRange(); rg.selectNodeContents(node); const rs = [...rg.getClientRects()].filter(r => r.width > .5); if (!rs.length) return;
    if (rs.every(r => Math.abs(r.top - rs[0].top) < 3)) return word(s.replace(/\s+/g, ' ').trim(), rs[0].left, rs[0].top, cs, al, clip);
    let line = '', L = null; for (const m of s.matchAll(/\S+/g)) { rg.setStart(node, m.index); rg.setEnd(node, m.index + m[0].length); const r = rg.getClientRects()[0]; if (!r) continue; if (L && Math.abs(r.top - L.top) > 3) { word(line, L.left, L.top, cs, al, clip); L = null; line = '' } if (!L) L = r; line += (line ? ' ' : '') + m[0] } if (L) word(line, L.left, L.top, cs, al, clip);
  };
  const extras = (el, cs, r, al, clip) => {         // ::before / ::after : small lamps, lines and signs
    for (const w of ['::before', '::after']) { const p = win.getComputedStyle(el, w); if (!p.content || p.content === 'none' || p.content === 'normal' || hidden(p)) continue; const pw = parseFloat(p.width) * sc, ph = parseFloat(p.height) * sc, txt = /^"(.*)"$/.exec(p.content)?.[1]; let l, t;
      if (p.position === 'absolute' || p.position === 'fixed') { l = r.l + (parseFloat(cs.borderLeftWidth) + parseFloat(p.left)) * sc; t = r.t + (parseFloat(cs.borderTopWidth) + parseFloat(p.top)) * sc; if (isNaN(l) || isNaN(t)) continue }
      else { l = w === '::before' ? r.l + (parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth) + (parseFloat(p.marginLeft) || 0)) * sc : r.r - (parseFloat(cs.paddingRight) || 0) * sc - (pw || 0); t = (r.t + r.b) / 2 - (ph || 0) / 2;
        if (w === '::before' && (!txt || !isNaN(ph)) && el.firstChild) { const rg = win.document.createRange(); rg.selectNodeContents(el); const f = [...rg.getClientRects()].find(x => x.width > .5); const gap = /flex|grid/.test(cs.display) ? parseFloat(cs.columnGap) || 0 : 0; if (/column/.test(cs.flexDirection) && el.firstElementChild) { const f = el.firstElementChild.getBoundingClientRect(); l = f.left; t = f.top - ph - 3 * sc } else if (f) l = f.left - ((parseFloat(p.marginRight) || 0) + gap) * sc - pw } }
      if (txt) { const f = parseFloat(p.fontSize) * sc; if (isNaN(ph) && p.position !== 'absolute') { const rg = win.document.createRange(); rg.selectNodeContents(el); const q = [...rg.getClientRects()].filter(x => x.width > .5).pop(); t = q ? q.top : (r.t + r.b) / 2 - f * .58; const kids = !el.textContent.trim() && el.children.length; if (kids) { t = r.t + 3; l = r.l + 6 } else l = q ? (w === '::after' ? q.right + (parseFloat(p.marginLeft) || 0) * sc : l) : (r.l + r.r) / 2; const n = ink.length; word(txt, l, t, p, al * +p.opacity, clip); if (!q && ink[n]) ink[n].mid = true } else word(txt, l, t, p, al * +p.opacity, clip) } else if (pw > .4 && ph > .4) { const q = { l, t, r: l + pw, b: t + ph }; if (pw < 15 && Math.abs(pw - ph) < 1.5 && parseFloat(p.borderTopLeftRadius) > 3) ink.push({ op: 'lamp', ...q, al, clip, on: lit(p), col: css(glowOf(p)) }); else paintBox(p, q, al * +p.opacity, clip) } }
  };
  const svg = (el, al, clip) => { const v = nums(el.getAttribute('viewBox') || '0 0 24 24'), r = el.getBoundingClientRect(), k = Math.min(r.width / v[2], r.height / v[3]); if (!k) return;
    for (const p of el.querySelectorAll('path,circle,line,rect,polyline,polygon')) { const c = win.getComputedStyle(p); if (hidden(c)) continue; const a = n => +p.getAttribute(n) || 0, pts = nums(p.getAttribute('points') || ''); let d = p.getAttribute('d');
      if (p.tagName === 'circle') d = `M${a('cx') - a('r')} ${a('cy')}a${a('r')} ${a('r')} 0 1 0 ${2 * a('r')} 0a${a('r')} ${a('r')} 0 1 0 ${-2 * a('r')} 0`; else if (p.tagName === 'line') d = `M${a('x1')} ${a('y1')}L${a('x2')} ${a('y2')}`; else if (p.tagName === 'rect') d = `M${a('x')} ${a('y')}h${a('width')}v${a('height')}h${-a('width')}z`; else if (pts.length) d = 'M' + pts.join(' ') + (p.tagName === 'polygon' ? 'z' : '');
      if (d) ink.push({ op: 'path', d, l: r.left + (r.width - v[2] * k) / 2 - v[0] * k, tp: r.top + (r.height - v[3] * k) / 2 - v[1] * k, k, fill: c.fill !== 'none' && rgba(c.fill)[3] ? c.fill : null, line: c.stroke !== 'none' && rgba(c.stroke)[3] ? c.stroke : null, lw: parseFloat(c.strokeWidth) || 1, cap: c.strokeLinecap, al, clip }) } };

  function walk(el, al, clip, inside, top) {
    if (/^(SCRIPT|STYLE|OPTION|BR|TEMPLATE)$/.test(el.tagName) || el !== root && el.matches(FLOAT)) return; const cs = win.getComputedStyle(el); if (hidden(cs)) return; al *= +cs.opacity; const R = el.getBoundingClientRect(), r = box(R); let c = clip;
    if (el.tagName === 'svg') return svg(el, al, clip);
    const kind = only ? null : kindOf(el), big = R.width > 1 && R.height > 1;
    if (big && !cut(r, clip)) return;
    if (big && !inside && kind) { const v = cut(r, clip); if ((v.r - v.l) * (v.b - v.t) < (r.r - r.l) * (r.b - r.t) * .45) return; return part(kind, el, cs, r, al, clip) }
    if (big && !inside && !only && R.width < 17 && Math.abs(R.width - R.height) < 2 && parseFloat(cs.borderTopLeftRadius) >= 5 && !el.childNodes.length) return void out.parts.push({ kind: 'led', el, r, al, on: lit(cs), col: css(glowOf(cs)) });
    if (inside && kind && !top && big) { if (kind === 'screen' && (el.videoWidth || el.width)) ink.push({ op: 'pic', el, ...r, al, clip }) }
    if (big && !(inside === 'button' && top)) paintBox(cs, r, al, clip);
    if (/hidden|auto|scroll|clip/.test(cs.overflowX + cs.overflowY)) { c = cut(clip, r); if (!c) return }
    if (el.tagName === 'IMG' && el.complete && big) ink.push({ op: 'pic', el, ...r, al, clip });
    if (big) extras(el, cs, r, al, c);
    for (const n of el.childNodes) if (n.nodeType === 3) words(n, cs, al, c); else if (n.nodeType === 1 && !only) walk(n, al, c, inside, false);
  }
  function part(kind, el, cs, r, al, clip) {
    const p = { kind, el, r, al, ops: [], sc }, keep = ink; ink = p.ops; const all = everything;
    if (kind === 'button' || kind === 'lcd') { walk(el, 1, all, kind, true); if (kind === 'button') { const c = colour(cs); p.rgb = c.rgb; p.ghost = c.alpha < .25; p.off = el.disabled; p.on = el.classList.contains('on') } else if (!/\d/.test(cs.backgroundImage + cs.backgroundColor)) p.rgb = [8, 18, 20] }
    else if (kind === 'key') { for (const k of el.children) walk(k, 1, all, kind, false); p.black = el.classList.contains('black'); p.down = el.classList.contains('act') }
    else if (kind === 'menu' || kind === 'field') { p.text = kind === 'menu' ? menuText(el) : el.value || el.placeholder || ''; p.val = kind === 'menu' ? el.selectedIndex : el.value; const f = Math.min(parseFloat(cs.fontSize) * sc, (r.b - r.t) * .72); p.font = `${cs.fontWeight} ${f}px ${cs.fontFamily}`; p.sp = (parseFloat(cs.letterSpacing) || 0) * sc; p.col = cs.color; p.mid = cs.textAlign === 'center'; p.f = f; p.off = el.disabled; p.live = win.document.activeElement === el }
    else if (kind === 'fader') { p.up = (r.b - r.t) > (r.r - r.l); p.val = el.value; p.n = frac(el); p.col = faderColour(el) }
    else if (kind === 'knob') { p.val = turn(el); ink = keep; if (el.tagName === 'CANVAS') ink.push({ op: 'pic', el, ...r, al, clip }); else for (const s of el.querySelectorAll('svg')) svg(s, al, clip); ink = p.ops }
    else if (kind === 'wheel') p.at = wheelAt(el); else if (kind === 'check') { p.on = el.checked }
    ink = keep; out.parts.push(p);
  }
  walk(root, 1, clip0, null, true); return out;
}
const glowOf = cs => { const g = layers(cs.backgroundImage)[0]; return g ? rgba(g.stops[0][1]) : rgba(cs.backgroundColor) };
export const lit = cs => { const c = glowOf(cs); return Math.max(c[0], c[1], c[2]) * c[3] > 185 };
export const menuText = el => { const o = el.selectedOptions[0]; return o ? (o.label || o.textContent).trim() : '' };
export const frac = el => { const a = +el.min || 0, b = el.max === '' ? 100 : +el.max; return Math.min(1, Math.max(0, (el.value - a) / (b - a || 1))) };
export const turn = el => { const m = /rotate\((-?[\d.]+)deg/.exec(el.querySelector?.('i')?.style.transform || ''); return m ? +m[1] : null };
export const wheelAt = el => { const i = el.querySelector('i'), a = el.getBoundingClientRect(), b = i?.getBoundingClientRect(); return b ? (b.top + b.height / 2 - a.top) / a.height : .5 };
const faderColour = el => el.closest('#loopMix') ? '#dd6a32' : el.closest('.sec.f') ? '#6fa8dc' : el.closest('.sec.e, .sec.a') ? '#eda92e' : el.closest('#seq, #dgrid') ? '#e8692c' : '#e8e6dd';

// one gradient layer, repeated like tiles when the page gives it a size (the bar lines in ARRANGE)
function wash(g, o, q) {
  const W = o.r - o.l, H = o.b - o.t, [sw, sh = 'auto'] = q.size.split(' '), one = (v, all) => v.endsWith('%') ? parseFloat(v) / 100 * all : v.endsWith('px') ? parseFloat(v) * o.sc : all, w = Math.max(2, one(sw, W)), h = Math.max(2, one(sh, H)), a = q.deg * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), L = q.kind === 'radial' ? Math.hypot(w, h) / 2 : (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  for (let y = o.t; y < o.b - .5; y += h) for (let x = o.l; x < o.r - .5; x += w) { const mx = x + w / 2, my = y + h / 2, p = q.kind === 'radial' ? g.createRadialGradient(mx, my, 0, mx, my, L) : g.createLinearGradient(mx - dx * L, my - dy * L, mx + dx * L, my + dy * L); let last = 0; for (const [at, c] of q.stops) { last = Math.min(1, Math.max(last, at.px != null ? at.px * o.sc / (2 * L) : at)); p.addColorStop(last, c) } g.fillStyle = p; g.fillRect(x, y, w, h) }
}
// Prints a list of ops on a canvas.
export function print(g, ops) {
  const round = (o, i = 0) => { g.beginPath(); g.roundRect(o.l + i, o.t + i, Math.max(.1, o.r - o.l - 2 * i), Math.max(.1, o.b - o.t - 2 * i), Math.max(0, o.rad - i)) };
  for (const o of ops) { g.save(); g.globalAlpha = o.al; if (o.clip && o.clip.r < 1e5) { g.beginPath(); g.rect(o.clip.l, o.clip.t, o.clip.r - o.clip.l, o.clip.b - o.clip.t); g.clip() }
    if (o.op === 'box') { round(o); if (o.fill) { g.fillStyle = o.fill; g.fill() }
      if (o.g?.length) { g.clip(); for (const q of [...o.g].reverse()) if (q.kind !== 'repeat') wash(g, o, q) }
      const e = o.edge, same = e[0] && e.every(x => x && x[0] === e[0][0] && x[1] === e[0][1]); if (same) { round(o, e[0][0] / 2); g.strokeStyle = e[0][1]; g.lineWidth = e[0][0]; if (e[0][2] === 'dashed') g.setLineDash([4, 3]); g.stroke() } else e.forEach((x, i) => { if (!x) return; g.fillStyle = x[1]; i === 0 ? g.fillRect(o.l, o.t, o.r - o.l, x[0]) : i === 1 ? g.fillRect(o.r - x[0], o.t, x[0], o.b - o.t) : i === 2 ? g.fillRect(o.l, o.b - x[0], o.r - o.l, x[0]) : g.fillRect(o.l, o.t, x[0], o.b - o.t) }) }
    else if (o.op === 'text') { g.font = o.font; g.letterSpacing = o.sp + 'px'; g.fillStyle = o.col; g.textBaseline = 'alphabetic'; if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = 14 } if (o.mid) g.textAlign = 'center'; if (o.down) { g.translate(o.l + o.f * 1.15, o.tp); g.rotate(Math.PI / 2); g.fillText(o.s, 0, o.f * .95) } else g.fillText(o.s, o.l, o.tp + (g.measureText('x').fontBoundingBoxAscent || o.f * .8)) }
    else if (o.op === 'path') { const p = new Path2D(o.d); g.translate(o.l, o.tp); g.scale(o.k, o.k); if (o.fill) { g.fillStyle = o.fill; g.fill(p) } if (o.line) { g.strokeStyle = o.line; g.lineWidth = o.lw; g.lineCap = o.cap; g.stroke(p) } }
    else if (o.op === 'pic') { try { g.drawImage(o.el, o.l, o.t, o.r - o.l, o.b - o.t) } catch { } }
    else if (o.op === 'lamp') { const x = (o.l + o.r) / 2, y = (o.t + o.b) / 2, R = (o.r - o.l) / 2; if (o.on) { g.shadowColor = o.col; g.shadowBlur = 22 } g.fillStyle = o.on ? o.col : '#3a0f0c'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#0009'; g.lineWidth = 1; g.stroke() }
    else if (o.op === 'slot') { round(o); g.shadowColor = '#000'; g.shadowBlur = 12; g.fillStyle = '#050607'; g.fill() }
    g.restore() }
}
