// HANDS: turns your mouse / finger on a 3D object into the same event on the REAL control behind it.
// So the page's own code does all the work (sound, undo, saving...). If a control does nothing in 3D, look here first.
import { T, U } from './parts.js';
import { shown } from './scan.js';
const GRAB = '.spitch, .xypad, .wheel, #arr .agrid *, .arpgrid *, label, .key, [draggable=true]';     // flat areas you can drag on, besides everything with a hand cursor

export function hands(app) {
  const { cv, cam, host } = app, { win, doc } = host, ray = new T.Raycaster, M = new T.Vector2, plane = new T.Plane, tmp = new T.Vector3; let grab = null, holder = null, lastHover = null; const downs = new Map;
  // the page may ask to "hold" the pointer (setPointerCapture). It cannot hold a pointer that is really on the 3D picture, so we remember it for it.
  const E = win.Element.prototype; E.setPointerCapture = function () { holder = this }; E.releasePointerCapture = function () { if (holder === this) holder = null }; E.hasPointerCapture = function () { return holder === this };

  const cast = (x, y) => { M.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); const hot = [], pop = []; for (const g of app.gears) if (g.g.visible) (g.temp ? pop : hot).push(...g.hits); ray.setFromCamera(M, app.hudCam); const a = ray.intersectObjects(pop, false)[0]; if (a) return a; ray.setFromCamera(M, cam); return ray.intersectObjects(hot, false)[0] };
  const onPanel = (gear, z) => { const n = tmp.set(0, 0, 1).transformDirection(gear.g.matrixWorld).clone(); plane.setFromNormalAndCoplanarPoint(n, gear.g.localToWorld(new T.Vector3(0, 0, z))); const p = ray.ray.intersectPlane(plane, new T.Vector3); if (!p) return null; gear.g.worldToLocal(p); return [p.x / U + gear.w / 2, gear.h / 2 - p.y / U] };
  // what is under the pointer: the machine, the 3D part, the real element, and the spot on the real page
  function find(x, y) {
    const hit = cast(x, y); if (!hit) return null; const { gear, part } = hit.object.userData, z = gear.g.worldToLocal(hit.point.clone()).z, p = onPanel(gear, z), at = gear.toPage(...p); let el = null, X = 0, Y = 0;
    if (part) { el = part.p.el; const r = el.getBoundingClientRect(), k = part.m.g.getWorldPosition(new T.Vector3), c = gear.g.worldToLocal(k), s = r.width / Math.max(1, (part.p.r.r - part.p.r.l)); X = r.left + r.width / 2 + (p[0] - gear.w / 2 - c.x / U) / gear.placeOf(part).s * s; Y = r.top + r.height / 2 + (p[1] - gear.h / 2 + c.y / U) / gear.placeOf(part).s * s; X = Math.min(r.right - 1, Math.max(r.left + 1, X)); Y = Math.min(r.bottom - 1, Math.max(r.top + 1, Y)); const e = part.p.kind === 'fader' ? null : doc.elementFromPoint(X, Y); if (e && el.contains(e)) el = e }
    else if (at) { [X, Y] = at; el = doc.elementsFromPoint(X, Y).find(e => gear.places.some(p => p.el.contains(e))) }
    return { gear, part, el, X, Y, z };
  }
  const fire = (el, type, o, e, C = /^pointer/.test(type) ? win.PointerEvent : type === 'wheel' ? win.WheelEvent : win.MouseEvent) => { const ev = new C(type, { bubbles: true, cancelable: true, composed: true, view: win, clientX: o.X, clientY: o.Y, screenX: o.X, screenY: o.Y, pointerId: e?.pointerId ?? 1, pointerType: e?.pointerType || 'mouse', isPrimary: e?.isPrimary ?? true, pressure: e?.buttons ? .5 : 0, button: e?.button ?? 0, buttons: e?.buttons ?? 0, shiftKey: e?.shiftKey, altKey: e?.altKey, ctrlKey: e?.ctrlKey, metaKey: e?.metaKey, detail: o.detail ?? 1, deltaX: e?.deltaX || 0, deltaY: e?.deltaY || 0, deltaMode: e?.deltaMode || 0 }); el.dispatchEvent(ev); return ev };
  const say = (el, t) => el.dispatchEvent(new win.Event(t, { bubbles: true }));
  const slider = (el, n, end) => { const a = +el.min || 0, b = el.max === '' ? 100 : +el.max; el.value = a + Math.min(1, Math.max(0, n)) * (b - a); say(el, 'input'); if (end) say(el, 'change') };
  const live = o => o.el && (o.part || o.el.closest(GRAB) || /pointer|resize|grab|crosshair|cell|move|text/.test(win.getComputedStyle(o.el).cursor));
  app.focus = () => { if (doc.activeElement === null || document.activeElement !== host.frame) win.focus() };

  cv.addEventListener('mousedown', e => e.preventDefault()); cv.addEventListener('contextmenu', e => { e.preventDefault(); const o = find(e.clientX, e.clientY); if (o?.el && app.here(o.gear)) fire(o.el, 'contextmenu', o, e) });
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); cv.setPointerCapture(e.pointerId); app.focus(); const o = find(e.clientX, e.clientY), base = { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now() }; downs.set(e.pointerId, [e.clientX, e.clientY]);
    if (downs.size === 2 && (!grab || grab.turn)) { grab = null; app.pinch(downs, true); return } if (grab) return key2(o, e);
    if (app.menu && (!o || !o.gear.menu)) { app.closeMenu(); grab = { ...base, none: true }; return }
    if (o && !app.here(o.gear)) { grab = { ...base, go: o.gear, turn: true, a: app.aim() }; return }       // a machine you are not at: a click walks there
    if (!o || !live(o) || e.button === 1) { fire(o?.el || doc.body, 'pointerdown', o || { X: 1, Y: 1 }, e); fire(o?.el || doc.body, 'mousedown', o || { X: 1, Y: 1 }, e); grab = { ...base, o, turn: true, pan: e.button || e.shiftKey, a: app.aim() }; return }
    const { part, el, gear } = o; if (e.button) { grab = { ...base, none: true }; return } holder = null; grab = { ...base, o, el, part, p0: onPanel(gear, o.z), s: gear.toPage ? (part ? gear.placeOf(part).s : gear.places[0].s) : 1 };
    const kind = part?.p.kind; if (part) { part.press = part.m.press || 0; app.touch(true) }
    if (kind === 'fader') { grab.n = part.p.n; if (grab.t - (part.tap || 0) < 320) { fire(el, 'dblclick', o, e); grab.dead = true } part.tap = grab.t; fire(el, 'pointerdown', o, e); app.tell(el); return }
    if (kind === 'menu') { if (!el.disabled) app.openMenu(el); return }
    if (kind === 'field') { fire(el, 'pointerdown', o, e); return }
    if (el.disabled) return; fire(el, 'pointerdown', o, e); fire(el, 'mousedown', o, e);
  });
  // more fingers = more keys at once
  const extra = new Map; const key2 = (o, e) => { if (o?.part?.p.kind === 'key' || o?.part?.p.kind === 'button') { extra.set(e.pointerId, o); fire(o.el, 'pointerdown', o, e); fire(o.el, 'mousedown', o, e) } };
  let hover = 0; cv.addEventListener('pointermove', e => {
    if (downs.has(e.pointerId)) downs.set(e.pointerId, [e.clientX, e.clientY]); if (app.pinching) return app.pinch(downs);
    if (!grab) { app.look(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5); if (hover) return; hover = requestAnimationFrame(() => { hover = 0; if (grab) return; const o = find(e.clientX, e.clientY), away = o && !app.here(o.gear); cv.style.cursor = !o ? 'grab' : away ? 'pointer' : o.part?.p.kind === 'fader' ? (o.part.p.up ? 'ns-resize' : 'ew-resize') : o.part?.p.kind === 'knob' ? 'ns-resize' : live(o) ? 'pointer' : 'grab'; app.tell(away ? null : o?.el, away ? 'Go to: ' + o.gear.name : ''); if (o?.el !== lastHover && !away) { if (lastHover?.isConnected) fire(lastHover, 'pointerout', o || { X: 0, Y: 0 }, e); lastHover = o?.el; if (o?.el) fire(o.el, 'pointerover', o, e) } if (o?.el && !away && !o.part) { fire(o.el, 'pointermove', o, e); fire(o.el, 'mousemove', o, e) } }); return }
    if (e.pointerId !== grab.id || grab.none || grab.dead) return; if (grab.turn) return app.turn(grab, e.clientX - grab.x, e.clientY - grab.y);
    const { o, part, el } = grab, kind = part?.p.kind; if (kind === 'menu') return; M.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(M, app.camOf(o.gear)); const p = onPanel(o.gear, o.z); if (!p) return; const dx = p[0] - grab.p0[0], dy = p[1] - grab.p0[1];
    if (kind === 'fader') { if (Math.hypot(dx, dy) > 1) { grab.moved = true; slider(el, grab.n + (part.m.up ? -dy : dx) / part.m.run / (e.shiftKey ? 4 : 1)); app.tell(el) } return }
    const q = kind === 'knob' ? { X: o.X + (e.clientX - grab.x), Y: o.Y + (e.clientY - grab.y) } : { X: o.X + dx / grab.s, Y: o.Y + dy / grab.s }; { const hit = kind === 'knob' ? null : cast(e.clientX, e.clientY), g2 = hit?.object.userData.gear; if (g2 && g2 !== o.gear && app.here(g2) && !g2.temp) { const w = find(e.clientX, e.clientY); q.X = w.X; q.Y = w.Y } }     // carried over to another machine (a loop from the mixer into ARRANGE)
    grab.q = q; app.mouse = [e.clientX, e.clientY]; const to = holder?.isConnected ? holder : doc.elementFromPoint(q.X, q.Y) || el; if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 4) grab.moved = true;
    fire(to, 'pointermove', q, e); fire(to, 'mousemove', q, e); app.tell(el);
  });
  const up = e => {
    downs.delete(e.pointerId); if (app.pinching) { if (!downs.size) app.pinching = null; grab = null; return } const x = extra.get(e.pointerId); if (x) { extra.delete(e.pointerId); fire(x.el, 'pointerup', x, e); fire(x.el, 'mouseup', x, e); return } if (!grab || e.pointerId !== grab.id) return; const G = grab, { o, el, part } = G, still = Math.hypot(e.clientX - G.x, e.clientY - G.y) < 6, off = e.type === 'pointercancel'; grab = null;
    if (part) { part.press = 0; app.touch(true) } if (G.none || G.dead) return;
    if (G.turn) { if (G.go) { if (still && !off) app.go(G.go.id) } else { const t = o?.el || doc.body, q = o || { X: 1, Y: 1 }; fire(t, 'pointerup', q, e); fire(t, 'mouseup', q, e); if (still) { fire(t, 'click', q, e); if (G.t - (app.tap0 || 0) < 330) app.straight(); app.tap0 = G.t } } return }
    const q = G.q || o, kind = part?.p.kind; if (kind === 'fader') { if (G.moved) say(el, 'change'); fire(el, 'pointerup', o, e); return } if (kind === 'menu') return;
    const to = holder?.isConnected ? holder : (!G.moved ? el : doc.elementFromPoint(q.X, q.Y) || el); fire(to, off ? 'pointercancel' : 'pointerup', q, e); fire(to, 'mouseup', q, e); holder = null; if (off) return;
    if (kind === 'field') { if (!G.moved) { win.focus(); el.focus(); el.select?.() } return }
    if (!G.moved || (kind === 'button' && el.contains(to))) { const again = part && G.t - (part.tap || 0) < 330; if (el.tagName === 'VIDEO') el.paused ? el.play() : el.pause(); else if (!el.disabled) app.click(() => fire(el, 'click', { ...q, detail: again ? 2 : 1 }, e)); if (again) fire(el, 'dblclick', q, e); if (part) part.tap = G.t }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); const o = find(e.clientX, e.clientY); if (o?.el && app.here(o.gear) && !e.ctrlKey) { if (fire(o.el, 'wheel', o, e).defaultPrevented) return; for (let p = o.el; p && p !== doc.body; p = p.parentElement) { const c = win.getComputedStyle(p), v = /auto|scroll/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 2, h = /auto|scroll/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 2; if (v || h) { p.scrollBy(h ? e.deltaX || (v ? 0 : e.deltaY) : 0, v ? e.deltaY : 0); o.gear.refresh(); return } } if (o.gear.temp) return } app.zoom(Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0012)), e.clientX, e.clientY) }, { passive: false });
  // dropped files (songs, MIDI) go to the real page
  for (const t of ['dragover', 'drop']) cv.addEventListener(t, e => { e.preventDefault(); const o = find(e.clientX, e.clientY); (o?.el || doc.body).dispatchEvent(new win.DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: e.dataTransfer, clientX: o?.X || 1, clientY: o?.Y || 1 })) });
  return { find, fire, slider };
}
