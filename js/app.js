import * as THREE from 'three';
import { OrbitControls } from '../lib/OrbitControls.js';
import { T, tr, LOC } from './lang.js';
import { CATS, PLANETS, byId, helio, AU_KM } from './data.js';
import { makeBody, floorGlow, shared, screen } from './bodies.js';
import { dimmer, bakeCracks, shell, studioRoom, studioSky, sparks, flash, ripple, H } from './effects.js';
import { Tidal } from './tidal.js';
import { Galaxy, GAL_ADD } from './galaxy.js';
import { Gravity, mover } from './gravity.js';
import { SMALL, where, path, beltPoints, beltCloud, ICON } from './small.js';
import { fate, story } from './fate.js';
import { landing } from './landing.js';
import { trueSpin } from './spin.js';
import { SETS } from './systems.js';
import { learn } from './learn.js';
import { arPossible, isMobile, loadEngine, askMotion, startAR } from './ar.js';

const $ = s => document.querySelector(s), V3 = THREE.Vector3;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const S = Object.assign({ dim: .35, labels: true, orbits: true, small: true, forces: true, grid: false, sound: true, bg: 'room', speed: 4, planets: 1, au: 1, real: false }, load('ix-kosmos-set'));
function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }
function save() { try { localStorage.setItem('ix-kosmos-set', JSON.stringify(S)); localStorage.setItem('ix-kosmos-room', JSON.stringify({ rest: !!grav.rest, o: kept || snap() })); } catch {} }
let kept = null; // obiekty z pokoju odłożone na czas gotowego układu
const snap = () => objs.filter(o => !o.temp).map(o => ({ id: o.id, y: o.k === 'con' ? o.g.rotation.y : undefined, p: (o.home || o.g.position).toArray(), r: o.r0 || o.r }));

/* ---------- scena ---------- */
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .02, 3000);
const roomG = new THREE.Group(), sysG = new THREE.Group(), sysIn = new THREE.Group(); sysG.add(sysIn); const galG = new THREE.Group(); galG.visible = false; scene.add(roomG, sysG, galG);
const dim = dimmer(), cracks = shell(), bgRoom = studioRoom(), bgSky = studioSky(), burst = sparks(), boom = flash();
scene.add(dim, cracks, bgRoom, bgSky, burst, boom);
const wave = ripple(), bang = flash(); scene.add(wave, bang);
const tidalG = new THREE.Group(); scene.add(tidalG);
const tidal = new Tidal(tidalG); let gone = [], slowmo = 1;
const Z = { v: 1, b: 1 }; // skala modelu Układu: v = teraz, b = dopasowana do ekranu (nie zapisuje się)
let renderer, controls, ar = null, live = false, mode = 'intro', sel = null, carry = false, simT = Date.now(), clock = 0, last = 0, wantShot = false;

/* ---------- własna aranżacja ---------- */
const objs = [], sunRoom = { value: new V3(-3, 4, 4) };
function addObj(id, p, r) {
  const sunU = { value: new V3(-3, 4, 4) }, g = makeBody(id, sunU), o = { id, k: byId[id].k, g, r: r || byId[id].r, s: 0, sunU };
  g.position.copy(p); g.scale.setScalar(1e-3); roomG.add(g); objs.push(o);
  if (g.userData.moons) g.userData.moons.visible = true;
  if (o.k === 'con' || o.k === 'neb') { camera.getWorldPosition(cp); g.rotation.y = Math.atan2(cp.x - p.x, cp.z - p.z); }
  if (o.k === 'star') { const c = byId[id].c; o.glow = floorGlow(c && c[1]); roomG.add(o.glow); }
  return o;
}
const grav = new Gravity(roomG, objs, t => toast(t, 7000)); grav.changed = () => ui(); grav.boom = () => rumble();
function removeObj(o) { grav.forget(o); if (tHoles.includes(o)) endTidal(); gone = gone.filter(x => x !== o); roomG.remove(o.g); if (o.glow) roomG.remove(o.glow); objs.splice(objs.indexOf(o), 1); if (sel === o) select(null); }
// Usuwanie: kosz przy przeciąganiu, przycisk przy klikniętym obiekcie, karta albo klawisz Delete. Zawsze można cofnąć.
const canDrop = o => !!o && !o.sys && !o.main && !tidal.running && (o.gal ? mode === 'galaxy' : mode === 'room' && objs.includes(o));
function drop(o, p) {
  if (!canDrop(o)) return; const name = byId[o.id].name, said = T('Usunięto: ', 'Entfernt: ', 'Removed: ') + name; if (hover === o) hover = null; if (focus === o) focus = null;
  if (o.gal) { endTidal(); select(null); gal.remove(o); ui(); return toast(said, 7000, () => { if (mode === 'galaxy') addGal(o.id); }); }
  if (nova && (o === nova.o || o === nova.hole)) { o = nova.o; restore(true); }
  const d = o.temp ? null : { id: o.id, r: o.r0 || o.r, y: o.g.rotation.y, p: (p || !grav.free && o.home || o.g.position).toArray() };
  removeObj(o); save(); ui(); toast(said, 7000, d && (() => { if (mode !== 'room' || objs.length > 23) return; bring([d]); save(); ui(); }));
}
const bin = $('#bin'), overBin = e => { const r = bin.getBoundingClientRect(); return e.clientX > r.left - 16 && e.clientX < r.right + 16 && e.clientY > r.top - 16; };
function binUi(e) { const on = !!e && !!drag && canDrop(drag.o) && !(nova && !nova.fired); bin.hidden = !on; document.body.classList.toggle('drag', on); const hot = on && overBin(e); bin.classList.toggle('on', hot); return hot; }
function rmUi() { const on = !sel && !insp && canDrop(focus) && !focus.gal; $('#rm').hidden = !on; if (on) { const n = byId[focus.id].name; $('#rm span').textContent = n; $('#rm').setAttribute('aria-label', T('Usuń: ', 'Entfernen: ', 'Remove: ') + n); $('#rm').title = $('#rm').getAttribute('aria-label'); } }
const fwd = new V3(), cp = new V3();
function ahead(d, flat) { camera.getWorldPosition(cp); camera.getWorldDirection(fwd); if (flat) { fwd.y = 0; fwd.normalize(); } return cp.clone().addScaledVector(fwd, d); }

/* ---------- mieszczenie w kadrze ---------- */
// Ile promieni zajmuje obiekt razem z pierścieniem, księżycami albo dyskiem (z zapasem na siły pływowe).
const ext = o => o.k === 'neb' || o.k === 'con' ? 1.05 : o.k === 'hole' ? 2.6 : o.k === 'star' ? 1.35 : o.k === 'comet' ? 4 : o.k === 'belt' || o.k === 'craft' ? 1.15 : Math.max(1.95, byId[o.id].ring === 1 ? 2.3 : 0, ...(o.g.userData.list || []).map(m => m.d + m.r));
// Wolna część ekranu między przyciskami, jako nachylenia promieni kamery.
function view() {
  const e = camera.projectionMatrix.elements, W = innerWidth, Hh = innerHeight, top = $('.top').getBoundingClientRect(), dock = $('.dock').getBoundingClientRect(), side = $('.side').getBoundingClientRect();
  const x = c => (c / W * 2 - 1 + e[8]) / e[0], y = c => (1 - c / Hh * 2 + e[9]) / e[5], r = W - side.left + 4;
  return { x0: x(r * .35), x1: x(W - r), y0: y((dock.height ? dock.top : Hh) - 10), y1: y((top.height ? top.bottom : 0) + 38) };
}
const FAR = 2;
// Płaszczyzna przed kamerą; przy mocnym pochyleniu telefonu nie schodzi pod podłogę ani pod sufit.
function facing() {
  camera.getWorldPosition(cp); const f = camera.getWorldDirection(new V3()), pitch = clamp(Math.asin(clamp(f.y, -1, 1)), -.35, .35), up0 = new V3(0, 1, 0).applyQuaternion(camera.quaternion);
  if (Math.abs(f.y) > .97) f.copy(up0).multiplyScalar(f.y < 0 ? 1 : -1); f.y = 0; f.normalize(); const s = new V3(-f.z, 0, f.x); f.multiplyScalar(Math.cos(pitch)).setY(Math.sin(pitch));
  return { o: cp.clone(), f, s, u: new V3().crossVectors(s, f) };
}
const spot = (F, x, y, d) => F.o.clone().addScaledVector(F.f, d).addScaledVector(F.s, x * d).addScaledVector(F.u, y * d);
const flat3 = (F, p) => { const v = p.clone().sub(F.o), z = v.dot(F.f); return { z, x: v.dot(F.s) / z, y: v.dot(F.u) / z }; };
const seen = (F, V, o) => { const a = flat3(F, o.g.position); return a.z > .1 && a.x > V.x0 - .15 && a.x < V.x1 + .15 && a.y > V.y0 - .15 && a.y < V.y1 + .15; };
// Miejsce na nowy obiekt: najbliżej środka, bez zasłaniania innych. null, gdy kadr jest pełny.
function freeSpot(R, d) {
  const F = facing(), V = view(), r = R / d, cx = (V.x0 + V.x1) / 2, cy = (V.y0 + V.y1) / 2, near = objs.filter(o => !o.hidden).map(o => { const a = flat3(F, o.g.position); return a.z > .1 && { ...a, r: o.r * ext(o) / a.z }; }).filter(Boolean); let best = null, bs = 1e9;
  for (let i = 0; i <= 14; i++) for (let j = 0; j <= 20; j++) {
    const x = V.x0 + r + (V.x1 - V.x0 - 2 * r) * i / 14, y = V.y0 + r + (V.y1 - V.y0 - 2 * r) * j / 20; if (V.x1 - V.x0 < 2 * r || V.y1 - V.y0 < 2 * r) return near.length ? null : spot(F, cx, cy, d);
    const s = Math.hypot(x - cx, y - cy); if (s < bs && near.every(n => Math.hypot(n.x - x, n.y - y) > (n.r + r) * .95)) { const p = spot(F, x, y, d); if (p.y > .1) { bs = s; best = p; } }
  }
  return best;
}
const roomScale = () => { const q = objs.filter(o => !o.hidden).map(o => o.r / byId[o.id].r).sort((a, b) => a - b); return q.length ? Math.min(1, q[q.length >> 1]) : 1; };
let fitBack = null; const blocked = () => nova || tidal.running || tHoles.length || grav.free || grav.lost.length;
function fit(quiet, only) {
  if (nova || tHoles.length || grav.dirty) restore(true);
  const L = only || objs.filter(o => !o.hidden); if (!L.length) return;
  const F = facing(), V = view(), was = L.map(o => [o, o.g.position.clone(), o.r]), w = (V.x1 - V.x0) * FAR, h = (V.y1 - V.y0) * FAR, max = Math.max(1, Math.min(...L.map(o => byId[o.id].r / o.r)));
  // najpierw próba z zachowaniem ustawienia, potem rzędy; k = wspólna skala, więc proporcje zostają
  const c = L.reduce((v, o) => v.add(o.g.position), new V3()).divideScalar(L.length), mid = spot(F, (V.x0 + V.x1) / 2, (V.y0 + V.y1) / 2, FAR);
  const keep = k => { const P = L.map(o => o.g.position.clone().sub(c).multiplyScalar(k).add(mid)), low = Math.min(...P.map((p, i) => p.y - L[i].r * k)); if (low < .05) return null;
    return P.every((p, i) => { const a = flat3(F, p), r = L[i].r * k * Math.min(ext(L[i]), 2.3) / a.z; return a.z > .6 && a.x - r > V.x0 && a.x + r < V.x1 && a.y - r > V.y0 && a.y + r < V.y1 && P.every((q, j) => { if (j <= i) return true; const b = flat3(F, q); return Math.hypot(a.x - b.x, a.y - b.y) > (L[i].r / a.z + L[j].r / b.z) * k * 1.3 && p.distanceTo(q) > (L[i].r * ext(L[i]) + L[j].r * ext(L[j])) * k * .8; }); }) ? P : null; };
  const rows = k => { const R = []; let row = null, tot = 0; for (const o of L) { const r = o.r * ext(o) * k; if (2 * r > w) return null; if (!row || row.w + 2 * r > w) R.push(row = { w: 0, h: 0, l: [] }); row.l.push([o, row.w + r]); row.w += 2 * r; row.h = Math.max(row.h, 2 * r); }
    for (const r of R) tot += r.h; if (tot > h) return null; const P = new Map(), gy = (h - tot) / (R.length + 1); let y = V.y1 * FAR - gy; for (const r of R) { const g = (w - r.w) / (r.l.length + 1); r.l.forEach(([o, x], i) => P.set(o, spot(F, (V.x0 * FAR + x + g * (i + 1)) / FAR, (y - r.h / 2) / FAR, FAR))); y -= r.h + gy; } return L.map(o => P.get(o)); };
  let k = max, P = null; for (; k > max * .6 && !(P = keep(k)); k *= .95); const lined = !P; if (!P) for (k = max; k > .02 && !(P = rows(k)); k *= .97); if (!P) return;
  const lift = Math.max(0, ...P.map((p, i) => .05 + L[i].r * k - p.y)); // nic pod podłogą
  L.forEach((o, i) => { o.g.position.copy(P[i]); o.g.position.y += lift; o.r *= k; o.s *= k; if (o.k === 'con' || o.k === 'neb') o.g.rotation.y = Math.atan2(cp.x - P[i].x, cp.z - P[i].z); });
  fitBack = { was, till: performance.now() + 6000, rest: grav.rest }; if (lined) { grav.reset(); grav.rest = true; } save();
  if (!quiet) toast(T('Wszystko mieści się w kadrze. Kliknij ten przycisk jeszcze raz, żeby cofnąć.', 'Alles passt ins Bild. Tippen Sie noch einmal auf die Taste, um es rückgängig zu machen.', 'Everything fits in view. Tap the button again to undo.'));
}
function unfit() { if (!fitBack || performance.now() > fitBack.till) return false; for (const [o, p, r] of fitBack.was) if (objs.includes(o)) { o.g.position.copy(p); o.r = r; } grav.rest = fitBack.rest; fitBack = null; $('#toast').hidden = true; save(); return true; }
// Dwa palce na pustym miejscu: cały pokój większy lub mniejszy
function scaleRoom(k) {
  const L = objs.filter(o => !o.hidden); if (!L.length || blocked()) return; fitBack = null;
  k = clamp(k, .008 / Math.min(...L.map(o => o.r)), 1.5 / Math.max(...L.map(o => o.r))); const c = L.reduce((v, o) => v.add(o.g.position), new V3()).divideScalar(L.length);
  for (const o of L) { o.g.position.sub(c).multiplyScalar(k).add(c); o.r *= k; o.s *= k; } const low = Math.min(...L.map(o => o.g.position.y - o.r)); if (low < .02) for (const o of L) o.g.position.y += .02 - low;
}
// Największa skala, przy której krąg o promieniu R w odległości d mieści się na szerokość ekranu
const fitDisc = (R, d) => { const V = view(); return Math.min(1, d * Math.min(.75, Math.sin(Math.atan(Math.min(-V.x0, V.x1)))) / R); };

/* ---------- układ słoneczny ---------- */
const sysSun = { value: new V3() }, sys = {}, tmp = new V3();
for (const b of [byId.sun, ...PLANETS]) {
  const g = makeBody(b.id, sysSun), o = { id: b.id, k: b.k, g, sys: true };
  sysIn.add(g); sys[b.id] = o;
  if (b.el) {
    o.au = []; for (let i = 0; i <= 256; i++) o.au.push(helio(b, 0, new V3(), i / 256 * Math.PI * 2));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(257 * 3), 3));
    o.line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: b.color, transparent: true, opacity: .55, depthWrite: false })); o.line.frustumCulled = false; sysIn.add(o.line);
  }
}
const sysGlow = floorGlow(); sysGlow.visible = false; scene.add(sysGlow);
for (const b of SMALL) if (b.sys) { // komety i sondy
  const o = sys[b.id] = { id: b.id, k: b.k, g: makeBody(b.id, sysSun), sys: true, small: true, au: path(b) }; sysIn.add(o.g);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(257 * 3), 3)); o.line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: b.color, transparent: true, opacity: .28, depthWrite: false })); o.line.frustumCulled = false; sysIn.add(o.line);
}
const kuiper = beltCloud(beltPoints(isMobile() ? 1800 : 2600)); sysIn.add(kuiper);
const wdS = { id: 'wd', k: 'star', g: makeBody('wd', sysSun), sys: true, rem: true, hidden: true }; wdS.g.visible = false; sysIn.add(wdS.g); // pozostałość po Słońcu
function smallVis() { const on = S.small; kuiper.visible = on; for (const o of Object.values(sys)) if (o.small) { o.hidden = !on; o.g.visible = on; } }
const SIZE = { planetx: .05, sun: .115, mercury: .017, venus: .027, earth: .029, mars: .022, jupiter: .066, saturn: .054, uranus: .04, neptune: .039 };
const squash = v => { const r = v.length(); return v.multiplyScalar(.36 * Math.pow(r, .36) / r); }; // ściśnięte odległości modelu
const MAG = { .1: [1000, 20], 1: [1000, 20], 10: [100, 10] };
// Prawdziwe orbity planet są prawie w jednej płaszczyźnie (do 7°). W modelu nachylenia są 3 razy większe, żeby było je widać.
const lean = v => { if (mode !== 'system') return v; const r = v.length(), h = Math.hypot(v.x, v.z), a = Math.asin(v.y / r) * 3, k = r * Math.cos(a) / h; return v.set(v.x * k, r * Math.sin(a), v.z * k); };
function mapAU(v) { return mode === 'real' ? v.multiplyScalar(S.au) : squash(v); }
function sysRadius(id) {
  const k = byId[id].k; if (k === 'comet' || k === 'craft') return mode !== 'real' ? (k === 'comet' ? .011 : .05) * S.planets : S.real ? 1e-5 : S.au * (k === 'comet' ? .02 : .09);
  if (mode !== 'real') return SIZE[id] * (id === 'sun' ? Math.min(S.planets, 1.6) : S.planets);
  const m = S.real ? 1 : MAG[S.au][id === 'sun' ? 1 : 0]; return byId[id].R / AU_KM * S.au * m;
}
function layoutSystem() {
  kuiper.userData.set(mapAU); smallVis();
  for (const o of Object.values(sys)) if (o.small) { const a = o.line.geometry.attributes.position; o.au.forEach((p, i) => { mapAU(tmp.copy(p)); a.setXYZ(i, tmp.x, tmp.y, tmp.z); }); a.needsUpdate = true; }
  for (const b of PLANETS) {
    const a = sys[b.id].line.geometry.attributes.position;
    sys[b.id].au.forEach((p, i) => { mapAU(lean(tmp.copy(p))); a.setXYZ(i, tmp.x, tmp.y, tmp.z); }); a.needsUpdate = true;
  }
  for (const b of PLANETS) { const m = sys[b.id].g.userData.moons; m.visible = mode === 'system'; m.scale.setScalar(.8); }
  sysG.rotation.order = galG.rotation.order = 'YXZ'; sysIn.rotation.set(0, 0, 0); sysG.rotation.set(mode === 'real' || !ar ? 0 : .42, sysG.rotation.y, 0);
}

/* ---------- galaktyka ---------- */
const gal = new Galaxy(galG, id => makeBody(id, sysSun), isMobile());
function addGal(id) {
  if (gal.live) endTidal(); const n = gal.holes.length, a = n * 2.1 + .6, p = new V3(Math.cos(a) * .72, .05, Math.sin(a) * .5 + .15), o = gal.add(id, p);
  if (!o) return toast(T('Wystarczy pięć dodatkowych obiektów. Usuń któryś, żeby dodać następny.', 'Fünf zusätzliche Objekte reichen. Entfernen Sie eins, um ein neues hinzuzufügen.', 'Five extra objects are enough. Remove one to add another.')); toast(T(`${byId[id].name}: przeciągnij, gdzie chcesz, i naciśnij „Działaj”.`, `${byId[id].name}: an die gewünschte Stelle ziehen und auf „Los“ tippen.`, `${byId[id].name}: drag it where you want and tap “Go”.`)); ui();
}

/* ---------- tryby ---------- */
function setMode(m) {
  endInspect(); restore(true); select(null); $('#scl').hidden = $('#toast').hidden = true; fitBack = null; mode = m; document.body.dataset.mode = m;
  document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
  roomG.visible = m === 'room' || m === 'intro'; sysG.visible = m === 'system' || m === 'real'; galG.visible = m === 'galaxy'; if (galG.visible) { gal.build(); galG.scale.setScalar(1); centre(); } shared.uAmb.value = m === 'room' ? .13 : .16;
  simT = Date.now(); S.speed = m === 'real' ? 1 : 4; $('#info').open = m !== 'room';
  if (sysG.visible) {
    Z.v = Z.b = 1; layoutSystem(); sysG.scale.setScalar(1); centre();
    if (m === 'system' && !load('ix-kosmos-set').seenSys) { S.seenSys = 1; toast(T('Kliknij obiekt, żeby zobaczyć jego nazwę. Nachylenia orbit są tu 3 razy większe niż naprawdę.', 'Tippen Sie auf ein Objekt, um seinen Namen zu sehen. Die Bahnneigungen sind hier 3-mal größer als in Wirklichkeit.', 'Tap an object to see its name. Orbit tilts are 3 times larger here than in reality.')); }
    if (m === 'real' && !load('ix-kosmos-set').seenReal) { S.seenReal = 1; toast(T('Każda planeta stoi w prawdziwej proporcji odległości i tam, gdzie jest dzisiaj. Przejdź się do niej.', 'Jeder Planet steht im echten Abstandsverhältnis und dort, wo er heute ist. Gehen Sie zu ihm hin.', 'Every planet stands at its true relative distance and where it is today. Walk over to it.')); }
  }
  studioView(); ui(); save();
}
function centre() {
  if (mode === 'galaxy') { if (ar) { const p = ahead(1.35, true); p.y = clamp(cp.y - .4, .5, 1.6); galG.position.copy(p); galG.scale.setScalar(clamp(fitDisc(.8, 1.35), .3, 1)); } else galG.position.set(0, 1.1, -.2); galG.rotation.x = .1; return; }
  if (ar) { const p = ahead(mode === 'real' ? 1 : 1.7, true); p.y = clamp(cp.y - .25, .5, 2); sysG.position.copy(p); sysG.rotation.y = Math.atan2(cp.x - p.x, cp.z - p.z); if (mode === 'system') { Z.v = Z.b = clamp(fitDisc(1.48, 1.7), .2, 1); sysG.scale.setScalar(Z.v); } }
  else { sysG.position.set(0, 1.15, -.3); sysG.rotation.set(0, 0, 0); }
}
function studioView() {
  if (!controls) return;
  const real = mode === 'real', z = real ? S.au * 12 : 0;
  if (mode === 'intro') { camera.position.set(0, 1.75, 2.3); controls.target.set(0, 1.42, 0); }
  else if (real) { camera.position.set(z * .12, 1.15 + Math.max(z * .42, .3), Math.max(z * .62, .9)); controls.target.copy(sysG.position); }
  else if (mode === 'system') { // cały Układ aż po Neptuna, oglądany trochę z góry
    const ty = Math.tan(camera.fov * Math.PI / 360), d = 1.34 / Math.sin(Math.atan(Math.min(ty * camera.aspect, ty * 1.15))), e = .5; controls.target.copy(sysG.position); controls.target.y -= d * .07; camera.position.copy(controls.target); camera.position.y += Math.sin(e) * d; camera.position.z += Math.cos(e) * d; }
  else if (mode === 'galaxy') { camera.position.set(0, 1.95, innerWidth < innerHeight ? 2.1 : 1.35); controls.target.copy(galG.position); }
  else { camera.position.set(0, 1.55, 2.35); controls.target.set(0, 1.2, -.3); }
  controls.maxDistance = real ? S.au * 200 : mode === 'system' ? 12 : 2.6; controls.enablePan = mode !== 'room' && mode !== 'intro'; controls.minDistance = .15; controls.update(); studioBg();
}
function studioBg() { const room = S.bg === 'room' && mode !== 'intro' && mode !== 'galaxy' && mode !== 'system' && !(mode === 'real' && S.au >= 1); bgRoom.visible = !ar && room; bgSky.visible = !ar && !room; dim.visible = !!ar || room; }

/* ---------- wybór i panel ---------- */
function select(o) {
  sel = o; carry = false; $('#info').open = !!o; if (o?.id) $('#more').open = false; ui();
}
function ui() {
  endUi(); rmUi(); $('#mine').hidden = !(kept && mode === 'room') || !!sel; const sysM = mode === 'system' || mode === 'real'; $('#mini').hidden = !sysM || !!sel; const shutP = sysM && document.body.classList.contains('slim'); $('#mini').textContent = shutP ? T('Ustaw', 'Regler', 'Controls') : T('Ukryj panel', 'Regler ausblenden', 'Hide controls');
  const b = sel && byId[sel.id], own = sel && !sel.sys && !sel.main;
  $('#card').hidden = !b; document.body.classList.toggle('has-sel', !!b);
  if (b) {
    $('#name').textContent = b.name; $('#note').textContent = b.note;
    $('#facts').replaceChildren(...b.facts.map(([k, v]) => { const d = document.createElement('div'), t = document.createElement('dt'), x = document.createElement('dd'); t.textContent = k; x.textContent = v; d.append(t, x); return d; }));
    $('#own').hidden = $('#del').hidden = !own; $('#sizerow span').firstChild.data = ['craft', 'comet', 'belt'].includes(b.k) ? T('Wielkość ', 'Größe ', 'Size ') : T('Średnica ', 'Durchmesser ', 'Diameter '); $('#distrow').hidden = $('#carry').hidden = $('#sizerow').hidden = !!sel.gal; $('#carry').setAttribute('aria-pressed', carry); $('#carry').textContent = carry ? T('Postaw tutaj', 'Hier abstellen', 'Put it here') : T('Weź do ręki', 'In die Hand', 'Pick up');
    if (own && !sel.gal) { $('#size').value = Math.log(sel.r); camera.getWorldPosition(cp); $('#dist').value = Math.log(clamp(cp.distanceTo(sel.g.position), .25, 8)); own && sizes(); }
    $('#scl').hidden = true; if (own && !sel.gal) showScale(sel); else $('#sclc').hidden = true;
  }
  $('#nova').hidden = !(sel?.k === 'star') || !!byId[sel.id].dead || !!nova; $('#nova').textContent = sel?.id === 'sun' ? T('Zapadnij Słońce', 'Sonne kollabieren lassen', 'Collapse the Sun') : T('Zapadnij gwiazdę', 'Stern kollabieren lassen', 'Collapse the star'); $('#undo').textContent = nova?.slow ? T('Przywróć gwiazdę', 'Stern zurückholen', 'Restore the star') : T('Napraw pokój', 'Zimmer reparieren', 'Repair the room'); $('#land').hidden = sel?.id !== 'moon'; $('#undo').hidden = !(nova || cr.want > 0);
  $('#rip').hidden = !!nova || cr.want > 0;
  if (mode === 'galaxy') { const r = gal.running; $('#act').hidden = !!sel || gal.live && !r; $('#act').textContent = r ? T('Zatrzymaj', 'Stopp', 'Stop') : T('Działaj', 'Los', 'Go'); $('#slow').hidden = !r || !!sel; $('#slow').textContent = slowmo < 1 ? T('Normalne tempo', 'Normales Tempo', 'Normal speed') : T('Zwolnij', 'Zeitlupe', 'Slow down'); $('#back').hidden = !gal.live || !!sel; $('#back').textContent = T('Od nowa', 'Von vorn', 'Start over'); return; }
  const run = tidal.running; $('#act').hidden = !!sel || run || !canFree(); $('#act').textContent = grav.free ? T('Zatrzymaj', 'Stopp', 'Stop') : T('Działaj', 'Los', 'Go'); $('#slow').hidden = !(run || grav.free) || !!sel; $('#slow').textContent = slowmo < 1 ? T('Normalne tempo', 'Normales Tempo', 'Normal speed') : T('Zwolnij', 'Zeitlupe', 'Slow down'); $('#back').hidden = !(tHoles.length || (mode === 'room' && grav.dirty)) || !!sel; $('#back').textContent = gone.length || grav.lost.length ? T('Przywróć obiekty', 'Objekte zurückholen', 'Restore objects') : T('Cofnij', 'Zurücksetzen', 'Undo');
  $('#speedv').textContent = SPEEDS[S.speed][1]; $('#speed').value = S.speed;
  $('#scale').value = Math.log(Z.v / Z.b); $('#scalev').textContent = nf(Z.v / Z.b * 100, 0) + '%'; $('#planets').value = Math.log(S.planets); $('#planetsv').textContent = nf(S.planets * 100, 0) + '%';
  document.querySelectorAll('#aus button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.au === S.au));
  $('#truesize').checked = S.real;
  const mg = MAG[S.au]; $('#aunote').textContent = T(`1 m = ${nf(149.6 / S.au, 0)} mln km. `, `1 m = ${nf(149.6 / S.au, 0)} Mio. km. `, `1 m = ${nf(149.6 / S.au, 0)} million km. `) + (S.real ? T(`Ziemia ma ${nf(12742 / AU_KM * S.au * 1000, 2)} mm, Słońce ${nf(1391400 / AU_KM * S.au * 100, 1)} cm.`, `Die Erde misst ${nf(12742 / AU_KM * S.au * 1000, 2)} mm, die Sonne ${nf(1391400 / AU_KM * S.au * 100, 1)} cm.`, `Earth is ${nf(12742 / AU_KM * S.au * 1000, 2)} mm across, the Sun ${nf(1391400 / AU_KM * S.au * 100, 1)} cm.`) : T(`Planety powiększone ${mg[0]}×, Słońce ${mg[1]}×.`, `Planeten ${mg[0]}× vergrößert, Sonne ${mg[1]}×.`, `Planets enlarged ${mg[0]}×, the Sun ${mg[1]}×.`)) + T(' Komety i sondy: symbole, nie w skali.', ' Kometen und Sonden: Symbole, nicht maßstäblich.', ' Comets and probes: symbols, not to scale.');
}
const nf = (x, d) => x.toLocaleString(LOC, { maximumFractionDigits: d, minimumFractionDigits: d && x < 10 ? 1 : 0 });
function sizes() { if (sel && !sel.sys) $('#sizev').textContent = nf(sel.r / byId[sel.id].r * 100, 0) + '%'; }
// Podpisy pokazują prawdziwe dane, nie wymiary modelu: rozmiar albo odległość od Słońca
const mkm = au => { const x = au * AU_KM / 1e6; return x >= 1000 ? nf(x / 1000, 1) + T(' mld km', ' Mrd. km', ' billion km') : nf(x, 0) + T(' mln km', ' Mio. km', ' million km'); };
const truth = o => { const b = byId[o.id]; return o.m > .01 && !o.sys ? T('ok. ', 'ca. ', 'approx. ') + nf(o.m, o.m < 10 ? 1 : 0) + ' × ' + byId.sun.name : o.name ? o.sub : o.id === 'hole' ? '' : o.gal ? '' : o.sys ? (o.far && (mode === 'real' || o === focus) ? T('od Słońca ', 'zur Sonne ', 'from the Sun ') + mkm(o.far) : '') : ['craft', 'belt', 'con'].includes(b.k) ? '' : b.facts[0][1]; };
// Porównanie wielkości: ze Słońcem, a gdy go nie ma w pokoju, z największym obiektem.
const short = x => x >= 1e6 ? x.toLocaleString(LOC, { notation: 'compact', maximumFractionDigits: 0 }) : nf(x, x < 9.95 ? 1 : 0);
const ratio = q => q >= 1 ? `${short(q)} : 1` : `1 : ${short(1 / q)}`;
function compare(o) {
  const others = objs.filter(x => x !== o && !x.hidden && byId[x.id].R), ref = others.find(x => x.id === 'sun') || others.sort((a, b) => b.r - a.r)[0];
  if (!o || !byId[o.id].R || !ref) return null;
  const [a, b] = byId[ref.id].R >= byId[o.id].R ? [ref, o] : [o, ref], big = Math.max(a.r, b.r), pic = document.createElement('div'), txt = document.createElement('div');
  pic.className = 'pic';
  for (const x of [a, b]) {
    const i = document.createElement('i'), hole = x.k === 'hole'; i.style.width = i.style.height = Math.max(2, 34 * x.r / big) + 'px';
    i.style.background = hole ? '#000' : byId[x.id].color; if (hole) i.style.boxShadow = '0 0 0 1.5px #ffb347'; pic.append(i);
  }
  const line = (tag, t) => { const e = document.createElement(tag); e.textContent = t; txt.append(e); };
  line('b', byId[a.id].name + ' : ' + byId[b.id].name);
  line('span', T('Tutaj', 'Hier', 'Here') + ' ' + ratio(a.r / b.r));
  line('span', T('Naprawdę', 'In echt', 'In reality') + ' ' + ratio(byId[a.id].R / byId[b.id].R));
  return [pic, txt];
}
let sclT; function showScale(o) {
  const c = compare(o);
  if (o === sel) { $('#sclc').hidden = !c; if (c) $('#sclc').replaceChildren(...c); return; }
  $('#scl').hidden = !c; if (!c) return;
  $('#scl').replaceChildren(...c); $('#toast').hidden = true; clearTimeout(sclT); sclT = setTimeout(() => $('#scl').hidden = true, 3000);
}
const SPEEDS = [[0, T('zatrzymany', 'angehalten', 'paused')], [1, T('na żywo', 'live', 'live')], [3600, T('1 godz. / s', '1 Std. / s', '1 hour / s')], [86400, T('1 dzień / s', '1 Tag / s', '1 day / s')], [604800, T('1 tydzień / s', '1 Woche / s', '1 week / s')], [2592000, T('1 miesiąc / s', '1 Monat / s', '1 month / s')], [31557600, T('1 rok / s', '1 Jahr / s', '1 year / s')]];
let toastT; function toast(t, ms = 6000, undo) { const e = $('#toast'); e.textContent = t; if (undo) { const b = document.createElement('button'); b.textContent = T('Cofnij', 'Rückgängig', 'Undo'); b.onclick = () => { e.hidden = true; undo(); }; e.append(b); } e.hidden = false; $('#scl').hidden = true; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, ms); }

/* ---------- supernowa i pękający pokój ---------- */
let nova = null; const cr = { grow: 0, open: 0, want: 0 };
// Rodzaj końca zależy od masy gwiazdy (fate.js). hole = to, co zostaje: czarna dziura, gwiazda neutronowa albo biały karzeł.
const REM = { fade: 'wd', giant: 'wd', neutron: 'ns', hole: 'hole' };
function startNova(star) {
  const o = star?.g ? star : sel; if (nova || !alive(o)) return; const orbiting = grav.free && o.vel?.clone(); grav.free = false;
  const b = byId[o.id], kind = fate(b), n = { t: 0, o, kind, slow: kind === 'fade' || kind === 'giant', fired: false, story: story(b), base: o.sys ? sysRadius('sun') : o.r };
  if (o.sys) { n.hole = wdS; n.r = n.base * (mode === 'real' ? .3 : .22); n.hole.g.position.set(0, 0, 0); n.big = mapAU(new V3(.85, 0, 0)).length(); }
  else { const h = orbiting && objs.find(x => x.k === 'hole' && !x.hidden); n.r = h ? clamp(kind === 'hole' ? h.r * b.m * .4 / (h.m ?? byId[h.id].m) : o.r * .2, .008, .3) : kind === 'hole' ? clamp(o.r * .8, .03, 1) : clamp(o.r * (kind === 'neutron' ? .14 : kind === 'fade' ? .4 : .24), .008, .3); n.hole = addObj(REM[kind], o.g.position, n.r); n.hole.temp = true; n.big = o.r * (o.id === 'aldebaran' ? 1.5 : 2.1); }
  n.hole.hidden = true; n.hole.g.visible = false; n.vel = orbiting; nova = n; carry = false; select(null);
  if (kind === 'giant' || kind === 'neutron') { n.neb = makeBody(kind === 'giant' ? (b.m < 3 ? 'helix' : 'ringneb') : 'crab', sysSun); n.neb.visible = n.neb.userData.pts.visible = false; (o.sys ? sysIn : roomG).add(n.neb); }
  burst.userData.u.uK.value = kind === 'hole' ? 1 : 0; n.slow ? rumble() : boomSound();
}
// Po wybuchu ruch trwa dalej. Gwiazda straciła masę, więc planety krążą szerzej albo odlatują.
function novaDone(n) {
  n.rdy = true; if (!n.o.sys) { n.hole.s = n.hole.r = n.r; const m = byId[n.o.id].m; n.hole.m = { fade: m, giant: .6, neutron: 1.4, hole: m * .4 }[n.kind]; if (n.vel) { n.hole.vel = n.vel; n.hole.home = n.hole.g.position.clone(); grav.free = true; grav.light(); } } ui();
}
function rip() { // samo pękanie, bez wybuchu
  const p = ahead(2.2); p.y = clamp(p.y, .4, 2.2); openRoom(p); cr.want = 1; ui();
}
function openRoom(p) {
  camera.getWorldPosition(cp); const u = cracks.userData.u; u.uEpi.value.copy(p);
  cracks.position.set(ar ? cp.x : 0, H / 2, ar ? cp.z : 0);
}
/* ---------- rozrywanie planet ---------- */
let tHoles = [];
const canFree = () => mode === 'room' && (!nova || nova.rdy) && !tidal.running && objs.filter(o => !o.hidden && mover(o)).length > 1;
// Płaszczyzna orbit lekko pochylona ku patrzącemu, żeby tory nie zlewały się w linię
const leanUp = () => { const f = facing().f.clone().setY(0).normalize(); return new V3(0, Math.cos(.6), 0).addScaledVector(f, -Math.sin(.6)); };
function startTidal() {
  if (mode === 'galaxy') { if (gal.running) gal.running = false; else { select(null); gal.start(); if (gal.holes.length > 1) rumble(); else toast(T('Gwiazdy krążą teraz naprawdę: bliższe środka szybciej. Dodaj drugą czarną dziurę albo galaktykę, żeby zobaczyć zderzenie.', 'Die Sterne kreisen jetzt wirklich: je näher am Zentrum, desto schneller. Fügen Sie ein zweites Schwarzes Loch oder eine Galaxie hinzu, um eine Kollision zu sehen.', 'The stars are really orbiting now: faster the closer they are to the centre. Add a second black hole or a galaxy to see a collision.')); } return ui(); }
  if (grav.free) { grav.free = false; return ui(); }
  grav.rest = false;
  if (canFree()) { select(null); S.forces = grav.on = $('#o-forces').checked = true; grav.release(leanUp()); toast(T('Każdy obiekt przyciąga teraz każdy inny, z prawdziwymi masami. Przesuń któryś, a zmienisz tory pozostałych.', 'Jedes Objekt zieht jetzt jedes andere an, mit echten Massen. Verschieben Sie eines, und die Bahnen der anderen ändern sich.', 'Every object now attracts every other, with real masses. Move one to change the paths of the others.')); return ui(); }
}
function endTidal() {
  if (gal.live) { gal.reset(); burst.visible = false; }
  grav.reset();
  tidal.reset(); slowmo = 1; wave.visible = bang.visible = false;
  for (const o of tHoles) { const u = o.g.userData; u.feed.value = byId[o.id].feed || 0; u.busy = false; u.boost = 0; u.out.value = 9.4; if (o.back) { if (!o.sys) { o.g.position.copy(o.back.p); o.r = o.back.r; } delete o.back; } o.grown = null; o.hidden = false; o.g.visible = !o.sys || !!nova; } tHoles = [];
  for (const o of gone) { o.hidden = false; o.g.visible = true; o.s = 0; } gone = []; wasRun = false; ui();
}
let wasRun = false, wasDirty = false;
function tickTidal(dt) {
  tidal.update(dt * slowmo * .8, screen.uRes.value.x / screen.uRes.value.y);
  for (const e of [...tidal.events.splice(0), ...grav.events.splice(0)]) { // zderzenie czarnych dziur
    e.dead.hidden = true; e.dead.g.visible = false; bang.position.copy(e.pos); bang.scale.setScalar(clamp(e.R / .3, .5, 1.6)); wave.userData.at.copy(e.pos); mergeT = 0; wave.visible = bang.visible = true; chirp();
    e.into.g.userData.boost = 1; toast((e.dead.id !== 'hole' && e.into.id !== 'hole' ? T(`${byId[e.into.id].name} i ${byId[e.dead.id].name} się połączyły.`, `${byId[e.into.id].name} und ${byId[e.dead.id].name} sind verschmolzen.`, `${byId[e.into.id].name} and ${byId[e.dead.id].name} have merged.`) : T('Czarne dziury się połączyły.', 'Die Schwarzen Löcher sind verschmolzen.', 'The black holes have merged.')) + T(' Około 5% masy uciekło jako fale grawitacyjne.', ' Etwa 5 % der Masse sind als Gravitationswellen entwichen.', ' About 5% of the mass escaped as gravitational waves.'));
  }
  mergeT += dt * (slowmo < 1 ? .5 : 1); if (wave.visible) { wave.userData.u.uP.value = Math.min(1, mergeT / 2.6); if (mergeT > 2.6) wave.visible = false; }
  if (bang.visible) { bang.material.uniforms.uI.value = 1.2 * Math.exp(-mergeT * 2.4); if (mergeT > 3) bang.visible = false; }
  for (const h of tidal.holes) if (h.alive) {
    const u = h.o.g.userData; u.busy = true; u.feed.value = Math.min(1.6, h.feed * 3 + (byId[h.o.id].feed || 0)); u.out.value += (tidal.diskOut(h) - u.out.value) * Math.min(1, dt * 4);
    if (tidal.running && !h.o.sys) { h.o.g.position.copy(h.pos); h.o.r = h.R * (1 + .12 * Math.min(1, tidal.eaten / (tidal.total || 1))); }
  }
  if (wasRun !== tidal.running) { wasRun = tidal.running; if (!wasRun && tHoles.length) toast(gone.length ? T('Po wszystkim. Po planetach zostało tylko światło dysku.', 'Alles vorbei. Von den Planeten ist nur das Licht der Scheibe geblieben.', 'It is all over. Only the light of the disk remains of the planets.') : T('Została jedna, większa czarna dziura.', 'Ein einziges, größeres Schwarzes Loch ist geblieben.', 'One larger black hole remains.')); ui(); }
}
let mergeT = 9, galT = 99;
function tickGal(dt) {
  gal.tick(Math.min(dt, .05) * (gal.live ? slowmo : 1), screen.uRes.value.y);
  for (const e of gal.events.splice(0)) { // zderzenie jąder galaktyk
    const p = e.a.g.getWorldPosition(new V3()), k = galG.scale.x; bang.position.copy(p); bang.scale.setScalar(.75 * k); burst.position.copy(p); burst.scale.setScalar(.22 * k); wave.userData.at.copy(p); mergeT = galT = 0; wave.visible = bang.visible = burst.visible = true; chirp();
    toast(T(`${byId[e.b.id].name} łączy się z ${e.a.main ? T('sercem Drogi Mlecznej', 'dem Herzen der Milchstraße', 'the heart of the Milky Way') : T('drugą czarną dziurą', 'dem zweiten Schwarzen Loch', 'the second black hole')}. Fala rozpala nowe gwiazdy, a z centrum strzelają dżety: tak rodzi się kwazar.`, `${byId[e.b.id].name} verschmilzt mit ${e.a.main ? T('sercem Drogi Mlecznej', 'dem Herzen der Milchstraße', 'the heart of the Milky Way') : T('drugą czarną dziurą', 'dem zweiten Schwarzen Loch', 'the second black hole')}. Die Druckwelle entzündet neue Sterne, und aus dem Zentrum schießen Jets: So entsteht ein Quasar.`, `${byId[e.b.id].name} merges with ${e.a.main ? T('sercem Drogi Mlecznej', 'dem Herzen der Milchstraße', 'the heart of the Milky Way') : T('drugą czarną dziurą', 'dem zweiten Schwarzen Loch', 'the second black hole')}. The shock wave ignites new stars and jets shoot from the centre: this is how a quasar is born.`), 9000);
  }
  galT += dt * slowmo; if (burst.visible && !nova) { burst.userData.u.uP.value = galT * 2.2; if (galT > 6) burst.visible = false; }
}
function chirp() { // „ćwierknięcie” fal grawitacyjnych, takie jak zarejestrował detektor LIGO
  if (!S.sound) return; try { const A = boomSound.c ??= new (window.AudioContext || window.webkitAudioContext)(), t = A.currentTime, o = A.createOscillator(), g = A.createGain(); A.resume(); o.frequency.setValueAtTime(45, t); o.frequency.exponentialRampToValueAtTime(320, t + .55); o.frequency.exponentialRampToValueAtTime(38, t + 1.1);
    g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.6, t + .5); g.gain.exponentialRampToValueAtTime(.001, t + 2.4); o.connect(g).connect(A.destination); o.start(t); o.stop(t + 2.5); } catch {}
}
function rumble() {
  if (!S.sound) return; try {
    const A = boomSound.c ??= new (window.AudioContext || window.webkitAudioContext)(), t = A.currentTime; A.resume();
    const b = A.createBuffer(1, A.sampleRate * 4, A.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) d[i] = (l += (Math.random() * 2 - 1 - l) * .02) * 6;
    const n = A.createBufferSource(), g = A.createGain(); n.buffer = b; n.loop = true; g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.5, t + 5); g.gain.exponentialRampToValueAtTime(.001, t + 22); n.connect(g).connect(A.destination); n.start(t); n.stop(t + 22);
  } catch {}
}
function restore(now) {
  if (tHoles.length || grav.dirty) endTidal();
  if (nova) {
    const { o, hole } = nova; o.hidden = false; o.g.visible = true;
    if (hole.sys) { hole.g.visible = false; hole.hidden = true; for (const id of ['mercury', 'venus']) { sys[id].hidden = false; sys[id].g.visible = true; } } else removeObj(hole);
    if (nova.neb) { nova.neb.parent.remove(nova.neb); nova.neb.traverse(m => m.material?.dispose()); } burst.userData.u.uK.value = 1;
    o.s = 0; o.g.userData.hot.value = o.g.userData.red.value = 0; nova = null; burst.visible = boom.visible = false;
  }
  cr.want = 0; if (now) { cr.grow = cr.open = 0; cracks.visible = false; } ui();
}
function tickNova(dt) {
  if (nova) {
    const n = nova, { o, hole } = n; n.t += dt; const t = n.t, hot = o.g.userData.hot, base = n.base;
    while (n.story.length && t >= n.story[0][0]) toast(n.story.shift()[1], 9000);
    if (n.slow) quietEnd(n, t); else if (t < 3.1) {
      const sw = 1 + .32 * smooth(0, 2.3, t) + .03 * Math.sin(t * t * 9) * smooth(.5, 2, t);
      o.g.scale.setScalar(base * sw * (1 - .985 * smooth(2.45, 3.08, t) ** 2)); hot.value = smooth(1, 2.9, t);
    } else {
      if (!n.fired) {
        n.fired = true; o.hidden = true; o.g.visible = false; hole.hidden = false; hole.g.visible = true;
        const p = o.g.getWorldPosition(new V3()), k = o.sys ? 1 : clamp(o.r / .24, .5, 2);
        burst.position.copy(p); burst.scale.setScalar(k); boom.position.copy(p); boom.scale.setScalar(k); burst.visible = boom.visible = true; openRoom(p); ui();
      }
      const a = t - 3.1; if (!tHoles.length && !n.rdy) hole.g.scale.setScalar(Math.max(n.r * smooth(.5, 4, a), 1e-3)); if (hole.g.userData.disk) hole.g.userData.disk.value = smooth(1, 5, a);
      burst.userData.u.uP.value = a; if (a > 15) burst.visible = false;
      boom.material.uniforms.uI.value = 1.5 * Math.exp(-a * 1.9); if (a > 4) boom.visible = false;
      if (n.neb) { const e = 1 - Math.exp(-a * .16); n.neb.visible = a > .8; n.neb.position.copy(hole.g.position); n.neb.scale.setScalar(base * (.5 + 3 * e)); n.neb.userData.fade.value = smooth(.8, 5, a); n.neb.rotation.y = a * .012; n.neb.updateMatrixWorld(true); }
      if (a > 3.2) cr.want = 1; if (!n.rdy && a > 5) novaDone(n);
    }
  }
  if (cr.want) { cracks.visible = true; cr.grow = Math.min(1, cr.grow + dt / 5.5); if (cr.grow > .55) cr.open = Math.min(1, cr.open + dt / 9); }
  else { cr.open = Math.max(0, cr.open - dt / 2.2); if (cr.open < .3) cr.grow = Math.max(0, cr.grow - dt / 1.6); if (cr.grow <= 0) cracks.visible = false; }
  const u = cracks.userData.u; u.uGrow.value = cr.grow; u.uOpen.value = cr.open;
}
// Lekka gwiazda nie wybucha: olbrzym, mgławica planetarna i biały karzeł albo powolne gaśnięcie czerwonego karła
function quietEnd(n, t) {
  const { o, hole, base } = n, u = o.g.userData, giant = n.kind === 'giant', T1 = giant ? 13 : 7, T2 = giant ? 19 : 14, k = smooth(T1, T2, t);
  if (giant) { const puls = 1 + .06 * Math.sin(t * 2.6) * smooth(7, 8.5, t); n.now = (base + (n.big - base) * smooth(.5, 7, t)) * puls * (1 - k) + n.r * k; u.red.value = smooth(1, 6, t) * (1 - smooth(T1, T1 + 3, t)); u.hot.value = smooth(T1 + 1, T2, t); }
  else { n.now = base * (1 - .15 * smooth(1, 7, t)) * (1 - k) + n.r * k; u.hot.value = .9 * smooth(2, 9, t); }
  if (!n.fired) {
    o.g.scale.setScalar(Math.max(n.now, 1e-3));
    if (o.sys) for (const id of ['mercury', 'venus']) if (!sys[id].hidden && t < T1 && sys[id].g.position.length() < n.now) { sys[id].hidden = true; sys[id].g.visible = false; }
    if (t >= T2) { n.fired = true; o.hidden = true; o.g.visible = false; hole.hidden = false; hole.g.visible = true; hole.s = n.r; }
  }
  hole.g.scale.setScalar(n.r); if (n.fired && !n.rdy && t > T2 + 1) novaDone(n);
  if (n.neb) { const a = t - T1; n.neb.visible = a > 0; n.neb.position.copy(n.fired ? hole.g.position : o.g.position); n.neb.scale.setScalar(n.big * (.9 + 1.1 * (1 - Math.exp(-Math.max(a, 0) * .14)))); n.neb.userData.fade.value = smooth(0, 4.5, a); n.neb.updateMatrixWorld(true); }
}
function boomSound() {
  if (!S.sound) return;
  try {
    const A = boomSound.c ??= new (window.AudioContext || window.webkitAudioContext)(), t = A.currentTime, out = A.createGain(); A.resume(); out.gain.value = .5; out.connect(A.destination);
    const o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(48, t); o.frequency.exponentialRampToValueAtTime(190, t + 3); o.frequency.exponentialRampToValueAtTime(30, t + 5);
    g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.35, t + 2.8); g.gain.setValueAtTime(.9, t + 3.1); g.gain.exponentialRampToValueAtTime(.001, t + 8); o.connect(g).connect(out); o.start(t); o.stop(t + 8);
    const b = A.createBuffer(1, A.sampleRate * 7, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = A.createBufferSource(), f = A.createBiquadFilter(), h = A.createGain(); n.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t + 3.1); f.frequency.exponentialRampToValueAtTime(60, t + 9);
    h.gain.setValueAtTime(.8, t + 3.1); h.gain.exponentialRampToValueAtTime(.001, t + 10); n.connect(f).connect(h).connect(out); n.start(t + 3.1);
  } catch {}
}

/* ---------- oglądanie z każdej strony ---------- */
// Obiekt wisi przed ekranem, a jego orientacja zależy od obrotu urządzenia. Potrzebuje tylko żyroskopu,
// więc działa także wtedy, gdy AR zgubi pokój.
let insp = null; const inspG = new THREE.Group(), inspSun = { value: new V3() }, qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), right = new V3(), UP = new V3(0, 1, 0); scene.add(inspG);
function inspect(id) {
  if (insp) return; const g = makeBody(id, inspSun); if (g.userData.moons) g.userData.moons.visible = false; inspG.add(g); const kd = byId[id].k;
  insp = { id, g, r: id === 'saturn' ? .11 : kd === 'hole' ? .085 : kd === 'neb' ? .24 : kd === 'con' ? .2 : id === 'crabpulsar' || id === 'ns' ? .06 : kd === 'comet' ? .03 : kd === 'belt' ? .26 : kd === 'craft' ? .2 : .15, d: .85, s: 0, q: camera.quaternion.clone(), vx: 0, vy: 0, was: [roomG.visible, sysG.visible, galG.visible] }; roomG.visible = sysG.visible = galG.visible = false;
  g.position.copy(ahead(insp.d)); if (controls) { insp.cam = camera.position.clone(); insp.tgt = controls.target.clone(); controls.target.copy(g.position); controls.enabled = false; }
  document.body.classList.add('insp'); $('#iname').textContent = byId[id].name; $('#ihint').textContent = ar ? T('Obracaj telefon albo przeciągnij palcem. Rozsuń dwa palce, żeby powiększyć.', 'Gerät drehen oder mit dem Finger ziehen. Zwei Finger spreizen zum Vergrößern.', 'Turn your phone or drag with a finger. Spread two fingers to zoom in.') : T('Przeciągnij, żeby obrócić. Rozsuń dwa palce albo użyj kółka, żeby powiększyć.', 'Ziehen zum Drehen. Zwei Finger spreizen oder Mausrad zum Vergrößern.', 'Drag to rotate. Spread two fingers or use the wheel to zoom in.'); select(null);
}
// Lądowanie Apollo 11: makieta stoi w pokoju, można ją obejść
function land() {
  if (insp?.land) return insp.g.userData.restart(); endInspect(); const g = landing(shared.uT); inspG.add(g);
  insp = { land: true, g, r: ar ? .42 : .5, s: 0, vx: 0, vy: 0, was: [roomG.visible, sysG.visible, galG.visible] }; roomG.visible = sysG.visible = galG.visible = false;
  const p = ahead(ar ? 1.15 : 1.25, true); p.y = Math.max(.25, cp.y - (ar ? (innerHeight <= 520 ? .33 : .45) : .55)); g.position.copy(p); g.rotation.y = Math.atan2(cp.x - p.x, cp.z - p.z) - .5;
  if (controls) { insp.cam = camera.position.clone(); insp.tgt = controls.target.clone(); controls.target.copy(p).setY(p.y - (innerWidth < innerHeight ? 0 : .1)); const v = cp.clone().sub(p).setY(0).normalize(); camera.position.copy(p).addScaledVector(v, innerWidth < innerHeight ? 1.25 : .95).setY(p.y + .42); }
  document.body.classList.add('insp'); $('#iname').textContent = T('Lądowanie na Księżycu', 'Mondlandung', 'Moon landing'); $('#again').hidden = false; select(null);
}
function tickLand(dt) { const i = insp; i.s += (i.r - i.s) * (1 - Math.exp(-dt * 8)); i.g.scale.setScalar(Math.max(i.s, 1e-3)); if (!ptr.size) { i.vx *= Math.exp(-dt * 3.5); i.g.rotation.y += i.vx * dt; } i.g.userData.tick(dt); if ($('#ihint').textContent !== i.g.userData.text) $('#ihint').textContent = i.g.userData.text; }
function endInspect() {
  if (!insp) return; inspG.clear(); $('#again').hidden = true; if (insp.land) insp.g.traverse(m => { m.geometry?.dispose(); m.material?.dispose?.(); }); [roomG.visible, sysG.visible, galG.visible] = insp.was; if (controls) { controls.target.copy(insp.tgt); if (insp.cam) camera.position.copy(insp.cam); controls.enabled = true; } insp = null; document.body.classList.remove('insp'); ui();
}
function tickInspect(dt) {
  if (insp.land) return tickLand(dt);
  const i = insp; i.s += (i.r - i.s) * (1 - Math.exp(-dt * 10)); i.g.scale.setScalar(Math.max(i.s, 1e-3)); i.g.position.copy(ahead(i.d));
  // ruch urządzenia liczy się podwójnie: pół obrotu telefonem pokazuje całą planetę
  qa.copy(i.q).invert().premultiply(camera.quaternion); i.q.copy(camera.quaternion); if (ar) i.g.quaternion.premultiply(qb.copy(qa).invert());
  right.set(1, 0, 0).applyQuaternion(camera.quaternion); const k = Math.exp(-dt * 3.5);
  if (!ptr.size) { i.vx *= k; i.vy *= k; } spin(i.vx * dt, i.vy * dt); if (ptr.size) i.vx = i.vy = 0;
  camera.getWorldPosition(cp); inspSun.value.copy(i.g.position).addScaledVector(right, -2.2).addScaledVector(UP, 1.3).addScaledVector(tmp.copy(cp).sub(i.g.position).normalize(), 2.4);
  i.g.updateMatrixWorld(true); i.g.userData.tick(['star', 'hole', 'comet'].includes(byId[i.id].k) ? dt : 0, clock);
}
function spin(x, y) { if (!insp) return; const u = tmp.set(0, 1, 0).applyQuaternion(camera.quaternion); insp.g.quaternion.premultiply(qb.setFromAxisAngle(u, x)).premultiply(qb.setFromAxisAngle(right, y)); }

/* ---------- pętla ---------- */
const lbl = {}; const labelsEl = $('#labels');
function active() { return mode === 'room' ? objs : mode === 'intro' ? [] : mode === 'galaxy' ? gal.holes.filter(h => h.alive) : wdS.g.visible ? [...Object.values(sys), wdS] : Object.values(sys); }
let rotT = Date.now(); const SPIN_MAX = 3 * 3600;
function tick(now) {
  const dt = Math.min(.1, last ? (now - last) / 1000 : .016); last = now; clock += dt; shared.uT.value = clock;
  if (controls && (!insp || insp.land)) controls.update(); camera.updateMatrixWorld();
  if (roomG.visible) {
    if (carry && sel && !sel.sys) { const p = ahead(Math.exp(+$('#dist').value)); sel.g.position.lerp(p, 1 - Math.exp(-dt * 11)); }
    const suns = objs.filter(o => o.k === 'star' && !o.hidden);
    for (const o of objs) {
      if (nova && (o === nova.o || o === nova.hole)) { if (o.glow) o.glow.visible = !nova.fired && !o.hidden; if (o === nova.o || !nova.fired) { if (o === nova.o) { o.g.updateMatrixWorld(true); o.g.userData.tick(dt, clock); } continue; } if (!nova.rdy) { o.g.updateMatrixWorld(true); o.g.userData.tick(dt, clock); continue; } if (!tHoles.includes(o)) o.r = nova.r; }
      o.s += (o.r - o.s) * (1 - Math.exp(-dt * 9)); o.g.scale.setScalar(Math.max(o.s, 1e-3));
      let best = null, bd = 1e9; for (const s of suns) { const d = s.g.position.distanceTo(o.g.position); if (d < bd) { bd = d; best = s; } }
      tmp.copy(best ? best.g.position : cp.set(-3, 4.5, 4)); o.sunU.value.lerp(tmp, 1 - Math.exp(-dt * 5));
      if (o.glow) { o.glow.visible = !o.hidden; o.glow.position.set(o.g.position.x, .002, o.g.position.z); o.glow.scale.setScalar(o.r * 14 + 1); o.glow.material.uniforms.uI.value = .55 / (1 + o.g.position.y * .7); }
      o.g.updateMatrixWorld(true); o.g.userData.tick(dt, clock);
    }
  }
  if (sysG.visible) {
    const rate = SPEEDS[S.speed][0]; simT += dt * 1000 * rate; if (Math.abs(simT) > 6e12) simT = Date.now();
    rotT = rate <= SPIN_MAX ? simT : rotT + dt * 1000 * SPIN_MAX; // przy szybkim czasie obrót ma stałe tempo, bo inaczej planety tylko by migotały
    sysG.updateMatrixWorld(true); sysIn.getWorldPosition(sysSun.value);
    for (const o of Object.values(sys)) {
      if (o.hidden && o.small) { o.line.visible = false; continue; }
      if (o.small) { where(byId[o.id], simT, o.g.position); const u = o.g.userData, au = o.far = o.g.position.length(); if (u.act) u.act.value = 1 - smooth(1.2, 5, au); mapAU(o.g.position); o.line.visible = S.orbits; } // warkocz rośnie dopiero blisko Słońca
      else if (o.line) { helio(byId[o.id], simT, o.g.position); o.far = o.g.position.length(); mapAU(lean(o.g.position)); o.line.visible = S.orbits && !gone.length; }
      if (!(nova && o === nova.o)) o.g.scale.setScalar(sysRadius(o.id));
      o.g.updateMatrixWorld(true); o.g.userData.tick(dt * (S.speed ? 1 : 0), clock); if (!o.small && !nova) trueSpin(o.g, o.id, rotT);
    }
    kuiper.rotation.y = (simT / 3155760e4 / 290 * 6.2832) % 6.2832; if (wdS.g.visible) { wdS.g.updateMatrixWorld(true); wdS.g.userData.tick(dt, clock); }
    sysGlow.visible = mode === 'system' && !nova?.fired; sysGlow.position.set(sysG.position.x, .002, sysG.position.z); sysGlow.scale.setScalar(2.6 * Z.v);
    const d = new Date(simT); $('#date').textContent = d.toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' });
  } else sysGlow.visible = false;
  tidalVis(!insp);
  if (insp) tickInspect(dt); else { tickNova(dt); tickTidal(dt); if (mode === 'galaxy') tickGal(dt); if (mode === 'room') { grav.tick(Math.min(dt, .05) * slowmo, clock, drag && moved > 6 ? drag.o : carry ? sel : null, tidal.running || !!nova && !nova.rdy); grav.crash.update(Math.min(dt, .05) * slowmo * .8, screen.uRes.value.x / screen.uRes.value.y); const dy = grav.dirty; if (dy !== wasDirty) { wasDirty = dy; ui(); } } }
  dim.material.uniforms.uA.value = insp ? .62 : ar && mode === 'galaxy' ? Math.max(.66, S.dim) : ar ? S.dim + (nova ? .15 * smooth(0, 3, nova.t) : 0) : S.bg === 'room' ? S.dim : 0;
  if (sel && !sel.sys && !sel.gal && !busy) sizes();
  labels();
}
const box = new V3(); let tv0 = true;
function tidalVis(on) { if (on === tv0) return; tv0 = on; tidalG.visible = on; cracks.visible = on && cr.grow > 0; if (!on) burst.visible = boom.visible = false; }
let focus = null, hover = null; // focus: ostatnio kliknięty obiekt, hover: obiekt pod myszą
const RANK = { sun: 0, jupiter: 2, saturn: 2, earth: 1, neptune: 3, uranus: 3, mars: 3, venus: 3, mercury: 4 };
// Podpis stoi obok obiektu i nie zasłania innych. Gdy brakuje miejsca, znika; kliknięcie obiektu zawsze go pokazuje.
function labels() {
  const W = innerWidth, Hh = innerHeight, list = [], disc = [];
  const src = !S.labels || mode === 'intro' || insp?.land ? [] : insp ? insp.g.userData.stars || [] : mode === 'galaxy' ? [...gal.holes.filter(h => h.alive), ...(gal.live ? [] : gal.marks)] : mode === 'room' ? objs.flatMap(o => o.g.userData.stars && !o.hidden ? [o, ...(sel === o || objs.length < 4 ? o.g.userData.stars : [])] : [o]) : active();
  camera.getWorldPosition(cp);
  for (const o of src) {
    if (o.hidden || !o.g.visible || (nova && !nova.rdy && o === nova.hole)) continue;
    o.g.getWorldPosition(box); const d = cp.distanceTo(box), r = o.name ? .012 : o.g.getWorldScale(tmp).x, h = r * camera.projectionMatrix.elements[5] / d * Hh / 2 * (o.k === 'hole' ? 1.8 : o.k === 'craft' || o.k === 'belt' ? .55 : 1.05); box.project(camera);
    if (box.z > 1 || box.z < -1 || Math.abs(box.x) > 1.05 || Math.abs(box.y) > 1.05) continue;
    const l = { o, h, x: (box.x + 1) * W / 2, y: (1 - box.y) * Hh / 2, big: o === sel || o === focus || o === hover }; list.push(l); if (!o.name && o.k !== 'neb' && o.k !== 'con' && o.k !== 'belt') disc.push(l);
  }
  const rank = l => (l.big ? -100 : 0) + (l.o.name ? 20 : l.o.small ? 10 : l.o.sys ? RANK[l.o.id] ?? 0 : 5 - Math.min(l.h, 90) / 30) - (l.o.shown ? .6 : 0); list.sort((a, b) => rank(a) - rank(b));
  const put = [], seen = new Set(), dockY = $('.dock').getBoundingClientRect().top || Hh, topY = $('.top').getBoundingClientRect().bottom || 0;
  for (const l of list) {
    const { o } = l, nmT = o.name || byId[o.id].short || byId[o.id].name, sbT = truth(o), w = Math.max(nmT.length * 7, sbT.length * 6) + 6, ht = sbT ? 31 : 17, H1 = Math.min(l.h, Hh * .38);
    const spots = [[l.x, l.y - H1 - ht / 2 - 5], [l.x, l.y + H1 + ht / 2 + 5], [l.x + H1 + w / 2 + 5, l.y], [l.x - H1 - w / 2 - 5, l.y]], order = o.side ? [o.side, 0, 1, 2, 3] : [0, 1, 2, 3];
    let at = order.find(k => { const [x, y] = spots[k]; return x - w / 2 > 2 && x + w / 2 < W - 2 && y - ht / 2 > topY && y + ht / 2 < dockY && put.every(p => Math.abs(p.x - x) > (p.w + w) / 2 || Math.abs(p.y - y) > (p.ht + ht) / 2) && disc.every(q => { if (q === l) return true; const dx = Math.max(Math.abs(q.x - x) - w / 2, 0), dy = Math.max(Math.abs(q.y - y) - ht / 2, 0); return Math.hypot(dx, dy) > q.h * .9; }); });
    if (at === undefined) { if (!l.big) { o.shown = false; continue; } at = 0; } o.side = at; o.shown = true; const [x, y] = spots[at]; put.push({ x, y, w, ht });
    const key = o.key ??= THREE.MathUtils.generateUUID(); seen.add(key); let e = lbl[key]; if (!e) { e = lbl[key] = document.createElement('div'); e.append(document.createElement('b'), document.createElement('span')); labelsEl.append(e); }
    if (e.firstChild.textContent !== nmT) e.firstChild.textContent = nmT; if (e.lastChild.textContent !== sbT) e.lastChild.textContent = sbT; e.className = o.name ? 'st' : o.small ? 'sm' : ''; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
  }
  for (const k in lbl) if (!seen.has(k)) { lbl[k].remove(); delete lbl[k]; }
  if (clock - endT > .4) { endT = clock; endUi(); }
}
// Przycisk „Zapadnij …”: gwiazda ostatnio kliknięta albo najbliższa środka ekranu
let endT = 0; const alive = o => o && !o.hidden && o.k === 'star' && !byId[o.id].dead;
function endStar() {
  if (nova || insp || sel || tidal.running || tHoles.length) return null; if (mode === 'system' || mode === 'real') return sys.sun; if (mode !== 'room') return null;
  const L = objs.filter(alive); if (L.includes(focus)) return focus; camera.getWorldDirection(fwd); camera.getWorldPosition(cp); return L.map(o => [o, tmp.copy(o.g.position).sub(cp).angleTo(fwd)]).sort((a, b) => a[1] - b[1])[0]?.[0] || null;
}
function endUi() { const o = endStar(), e = $('#end'); if (e.hidden !== !o) e.hidden = !o; if (!o) return; const n = byId[o.id].name, t = o.id === 'sun' ? T('Zapadnij Słońce', 'Sonne kollabieren lassen', 'Collapse the Sun') : T(`Zapadnij: ${n}`, `Kollaps: ${n}`, `Collapse: ${n}`); if (e.textContent !== t) e.textContent = t; }
let slow = 0, frames = 0;
function draw() {
  renderer.render(scene, camera);
  if (wantShot) { wantShot = false; renderer.domElement.toBlob(sharePhoto, 'image/jpeg', .92); }
}
let lastN = 0;
function adapt(now) { // przy małej liczbie klatek uprość śledzenie promieni
  if (lastN) { const d = now - lastN; if (d < 200) { slow = slow * .95 + d * .05; frames++; } } lastN = now;
  if (frames > 50) { if (slow > 40 && screen.uSteps.value > 45) { screen.uSteps.value -= 15; frames = 0; } else if (ar?.quality && slow > 36 && arQ > .62) { arQ = Math.max(.6, arQ * .87); ar.quality(arQ); frames = -20; } else if (slow > 45 && controls && px > .75) { px = Math.max(.75, px * .8); resize(); frames = 0; } }
}
async function sharePhoto(blob) {
  if (!blob) return; const f = new File([blob], `kosmos-${Date.now()}.jpg`, { type: 'image/jpeg' });
  try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- renderer ---------- */
let arQ = 1;
let px = Math.min(devicePixelRatio, 1.75);
function setupRenderer(canvas, context) {
  renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.autoClear = false; cracks.userData.u.uCr.value = bakeCracks(renderer);
}
function sized(w, h) {
  screen.uBg.value?.dispose(); const t = screen.uBg.value = new THREE.FramebufferTexture(w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  screen.uRes.value.set(w, h); burst.userData.u.uAsp.value = w / h;
}
function resize() {
  if (ar) return; const w = innerWidth, h = innerHeight; renderer.setPixelRatio(px); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 68 : 52; camera.updateProjectionMatrix(); sized(renderer.domElement.width, renderer.domElement.height);
}
function studio() {
  setupRenderer($('#c3d')); controls = new OrbitControls(camera, $('#c3d')); controls.enableDamping = true; controls.enablePan = false; controls.maxPolarAngle = 1.75;
  resize(); addEventListener('resize', resize); live = true;
  let idle = 0; renderer.setAnimationLoop(t => { if (!live || learn.open && t - idle < 240) return; idle = t; adapt(t); tick(t); renderer.clear(); draw(); });
}

/* ---------- AR ---------- */
async function goAR() {
  const btn = $('#go'); btn.disabled = true; btn.textContent = T('Uruchamiam…', 'Wird gestartet …', 'Starting…'); $('#err').textContent = '';
  try {
    const m = askMotion(); loadEngine(); await m;
    const cv = $('#car'); let first = true, okCam = false;
    const guard = setTimeout(() => { if (first) fail(new Error(T('Aparat nie wystartował. Sprawdź, czy strona ma do niego dostęp, i odśwież ją.', 'Die Kamera ist nicht gestartet. Prüfen Sie, ob die Seite darauf zugreifen darf, und laden Sie sie neu.', 'The camera did not start. Check that the page may use it, then reload.'))); }, 30000);
    const fail = e => { clearTimeout(guard); console.error(e); $('#err').textContent = e?.message || T('AR nie działa na tym urządzeniu. Zostaje podgląd 3D.', 'AR funktioniert auf diesem Gerät nicht. Die 3D-Vorschau bleibt verfügbar.', 'AR does not work on this device. The 3D preview is still available.'); btn.disabled = false; btn.textContent = T('Spróbuj ponownie', 'Erneut versuchen', 'Try again'); };
    ar = null;
    const api = await startAR({ canvas: cv,
      onStart(gl, w, h) {
        clearTimeout(guard); live = false; renderer.setAnimationLoop(null); renderer.dispose(); controls.dispose(); controls = null; $('#c3d').remove(); cv.hidden = false;
        setupRenderer(cv, gl); renderer.setPixelRatio(1); renderer.setSize(w, h, false); sized(w, h);
        camera.matrixAutoUpdate = true; ar = api || {}; screen.uSteps.value = 60; px = 1; last = 0; studioBg();
      },
      onFrame(r) {
        if (!renderer || !ar) return;
        camera.position.copy(r.position); camera.quaternion.copy(r.rotation);
        const e = camera.projectionMatrix.elements; for (let i = 0; i < 16; i++) e[i] = r.intrinsics[i];
        const n = .02, f = 3000; e[10] = -(f + n) / (f - n); e[14] = -2 * f * n / (f - n); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        camera.updateMatrixWorld(true); trackHint(r);
        if (first) { first = false; enter(); if (!objs.length) starter(); fit(true); fitBack = null; toast(T('Poruszaj powoli urządzeniem, żeby AR rozpoznał pokój. Najlepiej skieruj je chwilę na podłogę.', 'Bewegen Sie das Gerät langsam, damit AR das Zimmer erkennt. Am besten kurz auf den Boden richten.', 'Move the device slowly so that AR can recognise the room. Pointing it at the floor for a moment works best.')); }
        const t = performance.now(); adapt(t); tick(t);
      },
      onRender() { if (!renderer || !ar || first) return; renderer.resetState(); renderer.clearDepth(); draw(); renderer.resetState(); },
      onSize(w, h) { if (!ar) return; renderer.setSize(w, h, false); sized(w, h); },
      onStatus(s) { if (s === 'failed') fail(new Error(T('Brak dostępu do aparatu. Zezwól na niego w ustawieniach przeglądarki i odśwież stronę.', 'Kein Zugriff auf die Kamera. Erlauben Sie ihn in den Browsereinstellungen und laden Sie die Seite neu.', 'No access to the camera. Allow it in the browser settings and reload the page.'))); },
      onError(e) { if (first) fail(e); else console.error(e); },
    });
    if (ar) ar = api;
  } catch (e) { $('#err').textContent = e.message; btn.disabled = false; btn.textContent = T('Spróbuj ponownie', 'Erneut versuchen', 'Try again'); }
}
let badT = 0;
function trackHint(r) {
  const bad = r.lost || (r.wasOk && r.status !== 'NORMAL'); badT = bad ? badT + 1 : 0; const on = badT > 25 && !insp; if ($('#track').hidden === on) $('#track').hidden = !on;
  if (on) $('#track').textContent = r.reason === 'TOO_MUCH_MOTION' ? T('Za szybko. Ruszaj wolniej.', 'Zu schnell. Bewegen Sie sich langsamer.', 'Too fast. Move more slowly.') : r.reason === 'NOT_ENOUGH_TEXTURE' ? T('Za mało szczegółów. Skieruj na podłogę lub meble.', 'Zu wenig Details. Auf Boden oder Möbel richten.', 'Not enough detail. Point at the floor or furniture.') : T('Szukam pokoju. Wróć do miejsca, które już widać było.', 'Ich suche das Zimmer. Zurück zu einer Stelle, die schon zu sehen war.', 'Looking for the room. Go back to a spot that was already in view.');
}
function enter() { objs.slice().forEach(o => o.intro && removeObj(o)); document.body.classList.add('in'); setMode('room'); const s = load('ix-kosmos-room'); grav.rest = !!s.rest; bring(s.o || []); }
function bring(l) { for (const o of l) if (byId[o.id] && !(o.k === 'hole' && !o.r)) { const n = addObj(o.id, new V3(...o.p), o.r); if (o.y !== undefined) n.g.rotation.y = o.y; } }
function scenario(b) { // gotowy układ gwiazd: obiekty użytkownika czekają schowane
  restore(true); select(null); if (!kept) kept = snap(); objs.slice().forEach(removeObj);
  const F = facing(), V = view(), d = 1.9, up = leanUp(), z = new V3().crossVectors(F.s, up), k = Math.min(fitDisc(b.L, d), (V.y1 - V.y0) * d / 2 / (b.L * .72)), mid = spot(F, (V.x0 + V.x1) / 2, (V.y0 + V.y1) / 2, d), at = (x, y) => new V3().addScaledVector(F.s, x).addScaledVector(z, y);
  if (controls) controls.target.copy(mid); const L = b.o.map(([id, x, y, r, e]) => { const o = addObj(id, mid.clone().add(at(x, y).multiplyScalar(k)), r * k); o.ecc = e; return o; });
  S.forces = grav.on = $('#o-forces').checked = true; grav.rest = false; if (b.grid) { S.grid = true; gridUi(); } focus = null; grav.release(up, b.unit && b.o.map(q => at(q[5], q[6])), b.unit * k); if (innerWidth < 700 || low.matches) fold(true); save(); ui(); toast(b.note, 9000); return L;
}
function mine() { $('#toast').hidden = true; restore(true); select(null); const l = kept || []; kept = null; objs.slice().forEach(removeObj); grav.rest = true; bring(l); if (controls) studioView(); save(); ui(); }

function starter() {
  const p = (x, y, z) => { const v = ahead(2.15, true); const side = new V3(-fwd.z, 0, fwd.x); return v.addScaledVector(side, x).addScaledVector(fwd, z).setY(y); };
  addObj('sun', p(-.3, 1.5, .75)); addObj('earth', p(.2, 1.12, -.35)); addObj('saturn', p(.5, 1.72, .7)); save();
}

/* ---------- dotyk ---------- */
const ray = new THREE.Raycaster(), plane = new THREE.Plane(), ptr = new Map(), nd = new THREE.Vector2(); let drag = null, busy = false, pinch = 0, moved = 0, mid = null;
function castFrom(e) { nd.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(nd, camera); }
function pick(e) {
  castFrom(e); camera.getWorldPosition(cp); let best = null, bs = 1e9;
  for (const o of active()) {
    if (o.hidden || !o.g.visible) continue; const c = o.g.getWorldPosition(new V3()), r = o.g.getWorldScale(tmp).x * (o.k === 'hole' ? 1.6 : 1), d = c.distanceTo(cp);
    if (c.clone().sub(cp).dot(ray.ray.direction) < 0) continue;
    const off = ray.ray.distanceToPoint(c) / d - r / d; if (off < .045) { const s = off < 0 ? d : d + 100 + off * 1000; if (s < bs) { bs = s; best = o; } }
  }
  return best;
}
function down(e) {
  if (mode === 'intro') return; if (insp) { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } return; }
  ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; mid = null; multi = ptr.size > 1;
  if (ptr.size === 1) {
    const o = pick(e); down.o = o;
    if (o && !tidal.running && (!o.sys || (ar && o.id === 'sun')) && !(o.main && controls) && !carry && !(o.gal && gal.live && !o.main)) {
      const tgt = o.sys ? sysG : o.main ? galG : o.g; plane.setFromNormalAndCoplanarPoint(o.gal && !o.main ? fwd.set(0, 1, 0).applyQuaternion(galG.quaternion) : camera.getWorldDirection(fwd), tgt.getWorldPosition(new V3()));
      castFrom(e); const h = ray.ray.intersectPlane(plane, new V3()); if (h) drag = { o, tgt, off: tgt.getWorldPosition(new V3()).sub(h), p0: tgt.position.clone() };
    }
    if (controls) controls.enabled = !drag;
  } else if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); drag = drag && controls ? drag : null; binUi(); }
}
function move(e) {
  if (insp && ptr.has(e.pointerId)) {
    const p = ptr.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (insp.land && controls) return; if (insp.land && ptr.size === 1) { insp.g.rotation.y += dx * .008; insp.fx = dx * .45; return; }
    if (ptr.size === 1) { spin(dx * .008, dy * .008); insp.fx = dx * .45; insp.fy = dy * .45; }
    else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); insp.r = clamp(insp.r * d / (pinch || d), .04, insp.land ? 1.6 : .42); pinch = d; } return;
  }
  if (!ptr.size && e.pointerType === 'mouse' && !insp && mode !== 'intro') { const on = e.target.tagName === 'CANVAS'; hover = on ? pick(e) : null; document.body.style.cursor = hover ? 'pointer' : ''; return; }
  if (!ptr.has(e.pointerId)) return; const p = ptr.get(e.pointerId); moved += Math.hypot(e.clientX - p[0], e.clientY - p[1]); ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) {
    const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), k = d / (pinch || d); pinch = d;
    if (controls && !drag) return;
    const q = sel || down.o; if (mode === 'room' && !q) scaleRoom(k); else if (mode === 'room' && !q.sys) { q.r = clamp(q.r * k, .02, 1.5); if (q === sel) $('#size').value = Math.log(q.r); showScale(q); }
    else if (mode === 'galaxy') galG.scale.setScalar(clamp(galG.scale.x * k, .3, 4));
    else if (mode === 'system') { Z.v = clamp(Z.v * k, Z.b * .3, Z.b * 6); sysG.scale.setScalar(Z.v); ui(); }
    if (ar && mode !== 'room') { const G = mode === 'galaxy' ? galG : sysG, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, u = 2 * G.position.distanceTo(camera.position) / camera.projectionMatrix.elements[5] / innerHeight; if (mid && ptr.size === 2) G.position.addScaledVector(tmp.set(1, 0, 0).applyQuaternion(camera.quaternion), (mx - mid[0]) * u).addScaledVector(tmp.set(0, 1, 0).applyQuaternion(camera.quaternion), -(my - mid[1]) * u); mid = [mx, my]; }
  } else if (ar && !drag && mode !== 'room' && moved > 6) { // jeden palec obraca i przechyla cały model
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (mode === 'galaxy') { galG.rotation.y += dx * .007; galG.rotation.x = clamp(galG.rotation.x + dy * .006, -.6, 1.5); } else { sysIn.rotation.y += dx * .007; if (mode === 'system') sysG.rotation.x = clamp(sysG.rotation.x + dy * .006, -.6, 1.5); }
  } else if (drag && moved > 6 && !(nova && drag.o === nova.o && !nova.fired)) {
    grav.rest = false; binUi(e);
    castFrom(e); const h = ray.ray.intersectPlane(plane, new V3()); if (h) { h.add(drag.off); if (drag.o.gal && !drag.o.main) { galG.worldToLocal(h); if (h.length() > 1.6) h.setLength(1.6); } drag.tgt.position.copy(h); if (cracks.visible && nova) burst.position.copy(drag.o.g.getWorldPosition(tmp)); }
  }
}
// Opis pokazuje dopiero podwójne kliknięcie; pojedyncze tylko zamyka otwartą kartę.
let tap = null, multi = false, tapT;
function tapped(e) {
  if (carry || tidal.running || gal.running) return;
  if (e.pointerType === 'mouse') return select(focus = down.o); // na komputerze wystarczy jedno kliknięcie
  focus = down.o; rmUi(); endT = -9; const o = down.o, twice = tap && e.timeStamp - tap.t < 380 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 36, hit = twice ? tap.o || o : o; clearTimeout(tapT);
  if (twice) { tap = null; if (hit) { S.tapHint = 9; $('#toast').hidden = true; select(hit); } return; }
  tap = { o, t: e.timeStamp, x: e.clientX, y: e.clientY };
  if (sel && sel !== o) select(null);
  else if (o && !sel && (S.tapHint || 0) < 3) tapT = setTimeout(() => { S.tapHint = (S.tapHint || 0) + 1; save(); toast(T('Kliknij dwa razy, żeby zobaczyć opis.', 'Doppelt tippen, um die Beschreibung zu sehen.', 'Double-tap to see the description.'), 3500); }, 420);
}
function up(e) {
  if (!ptr.delete(e.pointerId)) return; if (ptr.size) return;
  if (insp) { insp.vx = insp.fx || 0; insp.vy = insp.fy || 0; insp.fx = insp.fy = 0; return; }
  if (moved < 9 && e.type === 'pointerup' && !multi) tapped(e);
  const d = drag, out = d && moved > 6 && e.type === 'pointerup' && binUi(e); drag = null; binUi(); if (controls) controls.enabled = true; if (out) drop(d.o, d.o.gal ? null : d.p0); else save();
}
for (const c of [$('#c3d'), $('#car')]) { c.addEventListener('pointerdown', down, true); }
addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
for (const t of ['gesturestart', 'touchmove']) document.addEventListener(t, e => { if (!e.target.closest?.('.scroll,input')) e.preventDefault(); }, { passive: false });

/* ---------- przyciski ---------- */
const rgb = (c, k = 1) => `rgb(${c.map(v => Math.round(Math.min(1, v * k) * 255))})`;
function thumb(b) { // miniatura na półce
  const i = document.createElement('i'), s = i.style; i.className = 'p-' + b.id;
  if (b.k === 'star' && b.c) { s.background = `radial-gradient(circle at 42% 38%,${rgb(b.c[2])} 0,${rgb(b.c[1])} 48%,${rgb(b.c[0])} 100%)`; s.boxShadow = `0 0 ${b.dead ? 18 : 14}px 1px ${b.color}`; if (b.r < .1) s.cssText += 'width:20px;height:20px;margin:13px'; }
  else if (b.gen) { const q = b.gen, C = q.t === 'gas' ? q.c : q.t === 'lava' ? [[50, 24, 20], [255, 110, 20], [60, 28, 22], [255, 170, 60]] : [q.sea, q.land, q.sea.map(v => v * 1.4), q.hi]; const c = k => `rgb(${C[k].map(Math.round)})`; s.background = `radial-gradient(circle at 34% 30%,#fff3 0,#0000 45%,#000b 100%),linear-gradient(${q.t === 'gas' ? 8 : 52}deg,${c(0)} 12%,${c(1)} 30%,${c(2)} 48%,${c(3)} 62%,${c(1)} 78%,${c(0)})`; }
  else if (b.k === 'hole') { i.className = 'p-hole'; if (b.tint) { const c = rgb(b.tint.slice(0, 3)); s.boxShadow = `0 0 0 3px ${c},0 0 14px 5px ${c}`; } if (b.disk === 0) { s.boxShadow = '0 0 0 1.5px #fff9'; i.classList.add('nod'); } if (b.pair) i.classList.add('duo'); }
  else if (b.k === 'set') { const n = b.dots.length; i.innerHTML = `<svg viewBox="0 0 46 46"><ellipse cx="23" cy="23" rx="19" ry="11" stroke-width="1" opacity=".6"/>${b.dots.map((c, q) => { const a = q / n * 6.283 + .5; return `<circle cx="${23 + Math.cos(a) * 14}" cy="${23 + Math.sin(a) * 9}" r="${7 - q * .9}" fill="${c}" stroke="${c === '#000' ? '#ff9a2b' : 'none'}" stroke-width="2"/>`; }).join('')}</svg>`; }
  else if (b.k === 'neb') { s.background = `radial-gradient(circle at 50% 50%,${b.th[2]} 0,#0000 34%),radial-gradient(circle at 34% 40%,${b.th[0]} 0,#0000 62%),radial-gradient(circle at 68% 62%,${b.th[1]} 0,#0000 66%)`; s.filter = 'blur(1.2px)'; }
  else if (b.k === 'con') { const X = b.stars.map(q => -q[1] * 15 * Math.cos(b.stars[0][2] * .01745)), Y = b.stars.map(q => -q[2]), x0 = Math.min(...X), y0 = Math.min(...Y), k = 40 / Math.max(Math.max(...X) - x0, Math.max(...Y) - y0), ox = 23 - (Math.max(...X) - x0) * k / 2, oy = 23 - (Math.max(...Y) - y0) * k / 2, P = X.map((x, n) => [(x - x0) * k + ox, (Y[n] - y0) * k + oy]);
    let l = ''; for (let n = 0; n < b.lines.length; n += 2) l += `M${P[b.lines[n]]}L${P[b.lines[n + 1]]}`; i.innerHTML = `<svg viewBox="0 0 46 46"><path d="${l}" stroke-width="1"/>${P.map((p, n) => `<circle cx="${p[0]}" cy="${p[1]}" r="${2.9 - b.stars[n][4] * .45}" fill="currentColor" stroke="none"/>`).join('')}</svg>`; }
  else if (ICON[b.id] || ICON[b.k] || b.k === 'craft') i.innerHTML = `<svg viewBox="0 0 46 46" stroke="${b.color}">${ICON[b.id] || ICON[b.k] || ICON.voyager}</svg>`;
  else s.backgroundImage = `radial-gradient(circle at 34% 30%,#fff3 0,#0000 45%,#000b 100%),url(textures/${b.tex}.jpg)`;
  return i;
}
function item(b, name, fn) { const x = document.createElement('button'), s = document.createElement('span'); s.textContent = b.short || name; x.append(thumb(b), s); x.onclick = fn; return x; }
function place(b) {
  if (b.k === 'set') return scenario(b);
  if (objs.length > (b.pair ? 22 : 23)) return toast(T('To już 24 obiekty. Usuń któryś, żeby dodać następny.', 'Das sind schon 24 Objekte. Entfernen Sie eins, um ein neues hinzuzufügen.', 'That is already 24 objects. Remove one to add another.'));
  const d = b.k === 'planet' ? 1.3 : 1.9, dist = controls ? camera.position.distanceTo(controls.target) * .8 : d;
  if (!b.pair) { // wolne miejsce w kadrze; gdy go brak, to, co widać, zmniejsza się i układa razem z nowym obiektem
    select(null); const r = b.r * roomScale(), o = addObj(b.id, ahead(dist), r); o.hidden = true; const p = freeSpot(r * ext(o), dist); o.hidden = false;
    if (p) o.g.position.copy(p); else if (blocked()) o.g.position.y = clamp(o.g.position.y, .2, 2.6); else { const F = facing(), V = view(); fit(false, objs.filter(x => x === o || !x.hidden && seen(F, V, x))); }
    if (o.k === 'con' || o.k === 'neb') { camera.getWorldPosition(cp); o.g.rotation.y = Math.atan2(cp.x - o.g.position.x, cp.z - o.g.position.z); }
    save(); ui(); if (b.k === 'hole' && objs.length > 1) toast(T('Naciśnij „Działaj”. Wszystko zacznie krążyć, a co podleci za blisko dziury, zostanie rozerwane.', 'Tippen Sie auf „Los“. Alles beginnt zu kreisen, und was dem Loch zu nahe kommt, wird zerrissen.', 'Tap “Go”. Everything starts to orbit, and whatever gets too close to the hole is torn apart.')); return;
  }
  const p = ahead(dist); p.x += (Math.random() - .5) * .3; p.y = clamp(p.y, .2, 2.6);
  select(null); const sd = new V3(1, 0, 0).applyQuaternion(camera.quaternion).setY(0).normalize(); b.pair.forEach((id, i) => addObj(id, p.clone().addScaledVector(sd, i ? .28 : -.28))); save(); ui(); toast(T('Naciśnij „Działaj”, a czarne dziury zderzą się tak jak te, które usłyszał detektor LIGO.', 'Tippen Sie auf „Los“, und die Schwarzen Löcher kollidieren wie die, die der Detektor LIGO gehört hat.', 'Tap “Go” and the black holes will collide like the ones heard by the LIGO detector.'));
}
// Ponowne kliknięcie kategorii zwija półkę; na niskim ekranie (telefon poziomo) półka startuje zwinięta.
const low = matchMedia('(max-height:520px)'); let cat = 0;
function fold(v) { document.body.classList.toggle('shut', v); [...$('#cats').children].forEach((c, i) => { c.setAttribute('aria-pressed', !v && i === cat); c.setAttribute('aria-expanded', !v && i === cat); }); }
low.addEventListener('change', () => fold(low.matches));
function shelf(n) { cat = n; $('#shelf').replaceChildren(...CATS[n][1].map(b => item(b, b.name, () => place(b)))); $('#shelf').scrollLeft = 0; fold(false); }
$('#cats').append(...CATS.map(([name], n) => { const x = document.createElement('button'); x.textContent = name; x.onclick = () => { if (n === cat && !document.body.classList.contains('shut')) return fold(true); shelf(n); x.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }; return x; })); shelf(0); fold(low.matches);
$('#galadd').append(...GAL_ADD.map(([id, name]) => item(byId[id], name, () => addGal(id))));
$('#modes').onclick = e => { const m = e.target.closest('button')?.dataset.m; if (m && m !== mode) setMode(m); };
$('#size').oninput = e => { if (sel) { grav.rest = false; sel.r = Math.exp(+e.target.value); sizes(); showScale(sel); } };
$('#dist').oninput = e => { if (!sel || carry) return; grav.rest = false; camera.getWorldPosition(cp); const d = sel.g.position.clone().sub(cp).normalize(); sel.g.position.copy(cp).addScaledVector(d, Math.exp(+e.target.value)); if (sel.g.position.y < .05) sel.g.position.y = .05; };
for (const i of document.querySelectorAll('input[type=range]')) { i.addEventListener('pointerdown', () => busy = true); i.addEventListener('change', () => { busy = false; save(); }); }
$('#carry').onclick = () => { carry = !carry; grav.rest = false; if (carry) $('#dist').value = Math.log(clamp(+Math.exp(+$('#dist').value), .4, 1.2)); const d = $('#dist').value; ui(); if (carry) $('#dist').value = d; else save(); };
$('#del').onclick = () => drop(sel); $('#rm').onclick = () => drop(focus); $('#read').onclick = () => sel && learn.show('read', sel.id);
learn.init({ thumb, place, canPlace: () => mode === 'room' && !insp });
for (const b of document.querySelectorAll('.edu')) b.onclick = () => { $('#more').open = false; learn.show(); };
$('#look').onclick = () => sel && inspect(sel.id); $('#done').onclick = endInspect; $('#land').onclick = $('#again').onclick = land;
addEventListener('wheel', e => { if (insp && !insp.land) insp.r = clamp(insp.r * Math.exp(-e.deltaY * .0015), .04, .42); });
$('#close').onclick = () => select(null);
$('#act').onclick = startTidal; $('#slow').onclick = () => { slowmo = slowmo < 1 ? 1 : .25; ui(); }; $('#back').onclick = endTidal;
$('#nova').onclick = () => startNova(); $('#end').onclick = () => startNova(endStar()); $('#mine').onclick = mine; $('#mini').onclick = () => { document.body.classList.toggle('slim'); ui(); };
$('#planets').oninput = e => { S.planets = Math.exp(+e.target.value); ui(); }; $('#rip').onclick = rip; $('#undo').onclick = () => restore();
$('#speed').oninput = e => { S.speed = +e.target.value; ui(); save(); };
$('#today').onclick = () => { simT = Date.now(); S.speed = 1; ui(); save(); };
$('#scale').oninput = e => { Z.v = Z.b * Math.exp(+e.target.value); sysG.scale.setScalar(Z.v); ui(); };
$('#aus').onclick = e => { const a = e.target.closest('button')?.dataset.au; if (a) { S.au = +a; layoutSystem(); studioView(); ui(); save(); } };
$('#truesize').onchange = e => { S.real = e.target.checked; ui(); save(); };
$('#centre').onclick = () => {
  if (mode !== 'room') { if (sysG.visible) { Z.v = Z.b = 1; sysG.scale.setScalar(1); layoutSystem(); } galG.rotation.y = 0; centre(); studioView(); return ui(); }
  if (unfit()) return; select(null);
  if (ar?.pose?.lost) { ar.recenter(); setTimeout(() => mode === 'room' && fit(), 500); } else { studioView(); fit(); } // zgubiony pokój: najpierw śledzenie od nowa
};
$('#shot').onclick = () => wantShot = true;
$('#exit').onclick = () => location.reload();
$('#clear').onclick = () => { restore(true); const l = mode === 'room' ? snap() : []; objs.slice().forEach(removeObj); focus = null; $('#more').open = false; save(); ui(); if (l.length) toast(T('Usunięto wszystkie obiekty.', 'Alle Objekte entfernt.', 'All objects removed.'), 9000, () => { if (mode === 'room' && !objs.length) { bring(l); save(); ui(); } }); };
$('#dim').value = S.dim; $('#dim').oninput = e => { S.dim = +e.target.value; save(); };
$('#o-forces').checked = grav.on = S.forces; $('#o-forces').onchange = e => { S.forces = grav.on = e.target.checked; if (!S.forces) grav.reset(); ui(); save(); };
const gridUi = () => { grav.grid.visible = S.grid; $('#grid').setAttribute('aria-pressed', S.grid); }; $('#grid').onclick = () => { S.grid = !S.grid; gridUi(); save(); }; gridUi();
for (const k of ['labels', 'orbits', 'sound', 'small']) { const c = $('#o-' + k); c.checked = S[k]; c.onchange = () => { S[k] = c.checked; if (k === 'small') smallVis(); save(); }; }
$('#o-bg').checked = S.bg === 'sky'; $('#o-bg').onchange = e => { S.bg = e.target.checked ? 'sky' : 'room'; studioBg(); save(); };
$('#go').onclick = goAR;
$('#try').onclick = () => { enter(); if (!objs.length) starter(); $('#bgrow').hidden = false; };

/* ---------- start ---------- */
if (window.top !== window) $('#shot').hidden = $('#arlic').hidden = true;
if (!arPossible()) { $('#go').hidden = true; $('#try').classList.add('main'); $('#err').textContent = window.top !== window ? T('To okno pozwala tylko na podgląd 3D. AR działa po otwarciu aplikacji pod jej własnym adresem.', 'In diesem Fenster läuft nur die 3D-Vorschau. AR funktioniert, wenn Sie die App unter ihrer eigenen Adresse öffnen.', 'This window only allows the 3D preview. AR works when you open the app at its own address.') : T('Ta przeglądarka nie daje dostępu do aparatu. Otwórz stronę przez https w Safari albo Chrome.', 'Dieser Browser gibt keinen Zugriff auf die Kamera. Öffnen Sie die Seite über https in Safari oder Chrome.', 'This browser gives no access to the camera. Open the page over https in Safari or Chrome.'); }
else if (isMobile()) loadEngine().catch(() => {});
else $('#err').textContent = T('AR otwórz na telefonie lub tablecie. Tutaj obejrzysz podgląd 3D.', 'AR öffnen Sie auf Smartphone oder Tablet. Hier sehen Sie die 3D-Vorschau.', 'Open AR on a phone or tablet. Here you can use the 3D preview.');
for (const b of document.querySelectorAll('.about')) b.onclick = () => { $('#more').open = false; $('#about').showModal(); };
$('#about').onclick = e => { if (e.target === $('#about')) $('#about').close(); };
if (window.top !== window) $('#arlic2').hidden = true;
{ // ekran startowy znika, gdy tekstury są wczytane; najpóźniej po 7 s
  const t0 = performance.now(), m = THREE.DefaultLoadingManager; let done = false;
  const end = () => { if (done) return; done = true; $('#bar').style.transform = 'none'; setTimeout(() => { const s = $('#splash'); s.classList.add('off'); setTimeout(() => s.remove(), 700); }, Math.max(150, 1700 - (performance.now() - t0))); };
  m.onProgress = (u, n, all) => { if (!done) $('#bar').style.transform = `scaleX(${n / all})`; }; m.onLoad = end; setTimeout(end, 7000);
}
studio(); setMode('intro');
{ const h = addObj('hole', new V3(0, 1.75, 0), .27); h.intro = true; }
// Komputer: Esc zamyka, Delete usuwa, 1–4 zmienia tryb, spacja zatrzymuje czas, F dopasowuje widok
let was = 4; addEventListener('keydown', e => {
  if (mode === 'intro' || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.target.type === 'range') return;
  if (e.key === 'Escape') { if (insp) endInspect(); else if (sel) select(null); else $('#more').open = false; }
  else if (/^[1-4]$/.test(e.key)) { const m = ['room', 'system', 'real', 'galaxy'][e.key - 1]; if (m !== mode) setMode(m); }
  else if (e.key === 'Delete' || e.key === 'Backspace') { const o = sel || focus; if (canDrop(o)) { e.preventDefault(); drop(o); } }
  else if (e.key.toLowerCase() === 'f') $('#centre').click();
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'SUMMARY' && sysG.visible) { e.preventDefault(); if (S.speed) { was = S.speed; S.speed = 0; } else S.speed = was; ui(); }
});
for (const e of document.querySelectorAll('button[aria-label],summary[aria-label]')) e.title = e.getAttribute('aria-label');
if (!isMobile() && arPossible()) { $('#go').hidden = true; $('#try').classList.add('main'); }
window.kosmos = { learn, drop, SETS, fit, grav, scenario, mine, startNova, get focus() { return focus; }, set focus(o) { focus = o; }, trueSpin, land, wdS, S, objs, sys, camera, get controls() { return controls; }, get nova() { return nova; }, get ar() { return ar; }, get renderer() { return renderer; }, setMode, select, startNova, startTidal, endTidal, tidal, grav, gal, galG, addGal, place, byId, removeObj, rip, restore, cr, screen, addObj, inspect, endInspect, get insp() { return insp; }, shared, skip: s => { for (let i = 0; i < s * 20; i++) { clock += .05; tickNova(.05); } } };
