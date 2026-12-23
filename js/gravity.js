// Siły między planetami w trybie „Mój pokój”: księżyce, pływy, żar Słońca i swobodny ruch wielu ciał.
// Swobodny ruch („Działaj”) liczy orbit.js: prawdziwe stosunki mas, Newton i poprawki Einsteina.
// Księżyce i pływy działają w skali tego, co widać, więc tam masa rośnie z rozmiarem na ekranie.
import * as THREE from 'three';
import { byId } from './data.js';
import { T, LANG } from './lang.js';
import { Tidal } from './tidal.js';
import { NBody } from './orbit.js';
import { flash } from './effects.js';

const V3 = THREE.Vector3, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const a = new V3(), b = new V3(), c = new V3(), d = new V3(), q = new THREE.Quaternion();
const gm = o => o.r * o.r * (o.k === 'star' ? .4 : o.k === 'hole' ? 3 : 1);
const mass = o => o.m ?? byId[o.id].m ?? 0, compact = o => o.k === 'hole' || !!byId[o.id].dead, small = o => o.k === 'comet' || o.k === 'craft';
export const mover = o => solid(o) || o.k === 'hole' || small(o);
export const spread = (a, b) => b.k === 'hole' && a.k !== 'hole' ? b.r * 2.4 + a.r * 1.3 : 0; // odległość, w której czarna dziura b rozrywa a
const NAMES = T({ mercury: ['Merkury', 'Merkurego'], venus: ['Wenus', 'Wenus'], earth: ['Ziemia', 'Ziemię'], moon: ['Księżyc', 'Księżyc'], mars: ['Mars', 'Marsa'], jupiter: ['Jowisz', 'Jowisza'], saturn: ['Saturn', 'Saturna'], uranus: ['Uran', 'Urana'], neptune: ['Neptun', 'Neptuna'], sun: ['Słońce', 'Słońce'], hole: ['Czarna dziura', 'czarną dziurę'], wd: ['Biały karzeł', 'białego karła'], ns: ['Gwiazda neutronowa', 'gwiazdę neutronową'] },
  { mercury: ['Der Merkur', 'den Merkur'], venus: ['Die Venus', 'die Venus'], earth: ['Die Erde', 'die Erde'], moon: ['Der Mond', 'den Mond'], mars: ['Der Mars', 'den Mars'], jupiter: ['Der Jupiter', 'den Jupiter'], saturn: ['Der Saturn', 'den Saturn'], uranus: ['Der Uranus', 'den Uranus'], neptune: ['Der Neptun', 'den Neptun'], sun: ['Die Sonne', 'die Sonne'], hole: ['Das Schwarze Loch', 'das Schwarze Loch'], wd: ['Der Weiße Zwerg', 'den Weißen Zwerg'], ns: ['Der Neutronenstern', 'den Neutronenstern'] },
  { mercury: ['Mercury', 'Mercury'], venus: ['Venus', 'Venus'], earth: ['Earth', 'Earth'], moon: ['The Moon', 'the Moon'], mars: ['Mars', 'Mars'], jupiter: ['Jupiter', 'Jupiter'], saturn: ['Saturn', 'Saturn'], uranus: ['Uranus', 'Uranus'], neptune: ['Neptune', 'Neptune'], sun: ['The Sun', 'the Sun'], hole: ['The black hole', 'the black hole'], wd: ['The white dwarf', 'the white dwarf'], ns: ['The neutron star', 'the neutron star'] });
const FEM = new Set(['venus', 'earth', 'hole']); // [mianownik, biernik], a rodzaj: f, m lub n
const nm = id => NAMES[id] ??= T(b => b.loc ? [b.name, b.name] : b.k === 'star' ? ['Gwiazda ' + b.name.replace('Gwiazda ', ''), 'gwiazdę ' + b.name.replace('Gwiazda ', '')] : b.k === 'hole' ? ['Czarna dziura ' + b.name, 'czarną dziurę ' + b.name] : ['Planeta ' + b.name, 'planetę ' + b.name],
  b => b.loc ? [b.name, b.name] : b.k === 'star' ? (/stern$/.test(b.name) ? ['Der ' + b.name, 'den ' + b.name] : ['Der Stern ' + b.name, 'den Stern ' + b.name]) : b.k === 'hole' ? ['Das Schwarze Loch ' + b.name, 'das Schwarze Loch ' + b.name] : ['Der Planet ' + b.name, 'den Planeten ' + b.name],
  b => b.loc ? [b.name, b.name] : b.k === 'star' ? (/Star$/.test(b.name) ? ['The ' + b.name, 'the ' + b.name] : ['The star ' + b.name, 'the star ' + b.name]) : b.k === 'hole' ? ['The black hole ' + b.name, 'the black hole ' + b.name] : ['The planet ' + b.name, 'the planet ' + b.name])(byId[id]);
const gen = id => id === 'sun' ? 'n' : FEM.has(id) || !['wd', 'mercury', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'].includes(id) ? 'f' : 'm';
// księżyce: „Mond” i „Moon” potrzebują rodzajnika, nazwy własne nie
const moon = (n, acc) => n === 'Mond' ? (acc ? 'den Mond' : 'Der Mond') : LANG === 'en' && n === 'Moon' ? (acc ? 'the Moon' : 'The Moon') : n;
export const solid = o => o.k === 'planet' || o.k === 'star';

/* Ślad lotu, który gaśnie ku końcowi */
class Trail {
  constructor(parent, color, n = 140) {
    this.n = n; this.p = new Float32Array(n * 3); this.k = 0; this.t = 0; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('i', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => 1 - i / n), 1)); g.setDrawRange(0, 0);
    this.m = new THREE.Line(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) } }, vertexShader: 'attribute float i;varying float v;void main(){v=i;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v;uniform vec3 c;void main(){gl_FragColor=vec4(c,v*v*.8);}' }));
    this.m.frustumCulled = false; parent.add(this.m); this.parent = parent;
  }
  add(v, dt) { this.t += dt; if (this.k && this.t < .05) { v.toArray(this.p, 0); } else { this.t = 0; this.p.copyWithin(3, 0, (this.n - 1) * 3); v.toArray(this.p, 0); this.k = Math.min(this.n, this.k + 1); } this.m.geometry.attributes.position.needsUpdate = true; this.m.geometry.setDrawRange(0, this.k); }
  end() { this.parent.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
}

/* Siatka czasoprzestrzeni: im większa masa, tym głębszy lej */
function grid() {
  const N = 40, S = 160, L = 2.6, P = []; for (let i = 0; i <= N; i++) for (let j = 0; j < S; j++) { const x = (i / N * 2 - 1) * L, y0 = (j / S * 2 - 1) * L, y1 = ((j + 1) / S * 2 - 1) * L; P.push(x, 0, y0, x, 0, y1, y0, 0, x, y1, 0, x); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uW: { value: new THREE.Vector4() }, uK: { value: 0 }, uM: { value: Array.from({ length: 24 }, () => new THREE.Vector4()) } },
    vertexShader: `uniform vec4 uM[24],uW;uniform float uK;varying float vD,vR;void main(){vec4 w=modelMatrix*vec4(position,1.);float h=0.;for(int i=0;i<24;i++){if(uM[i].w<=0.)break;h+=uM[i].w/(length(w.xz-uM[i].xz)+.09);}h=1.5*h/(1.+h*.9);if(uW.z>0.){vec2 q=w.xz-uW.xy;float R=length(q);h+=uW.z*cos(2.*atan(q.y,q.x)+uK*R-uW.w)*smoothstep(.1,.45,R)/(.5+R);}w.y-=h;vD=h;vR=length(position.xz)/2.6;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying float vD,vR;void main(){float a=smoothstep(1.,.55,vR)*(.22+min(vD,.9)*.8);gl_FragColor=vec4(mix(vec3(.45,.68,1.),vec3(1.,.55,.16),smoothstep(.12,.75,vD)),a);}` }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = -2; return m;
}

export class Gravity {
  constructor(root, objs, say) {
    Object.assign(this, { root, objs, say, on: true, free: false, lost: [], events: [], trails: new Map(), said: {}, nb: new NBody(), up: new V3(0, 1, 0) });
    this.crash = new Tidal(root); this.crash.fixed = true; this.grid = grid(); root.add(this.grid);
    this.sparks = Array.from({ length: 4 }, () => { const m = flash(); m.userData.t = 9; root.add(m); return m; }); this.gy = null;
  }
  get dirty() { return this.free || this.lost.length > 0 || this.objs.some(o => o.home || o.g.userData.list?.some(m => m.dyn && (m.dyn.out || m.dyn.gone)) || o.fx?.burn > .05); }
  tell(k, t) { if (this.said[k] && this.t - this.said[k] < 25) return; this.said[k] = this.t; this.say(t); }
  hit(p, r) { const m = this.sparks.reduce((x, y) => y.userData.t > x.userData.t ? y : x); m.position.copy(p); m.scale.setScalar(clamp(r * 4, .08, .8)); m.userData.t = 0; m.visible = true; }
  mark(o, p) { const u = o.g.userData; if (!u.fx) return; a.copy(p).sub(o.g.position).normalize().applyQuaternion(u.ball.getWorldQuaternion(q).invert()); u.fx.hit.value.set(a.x, a.y, a.z, this.now); }

  /* „Działaj”: ruch wielu ciał. Każde przyciąga każde: planety, gwiazdy i czarne dziury. */
  release(up, given, unit) {
    const L = this.objs.filter(o => !o.hidden && mover(o)), S = this.nb; if (up) this.up.copy(up); this.free = true;
    for (const o of L) { o.home ??= o.g.position.clone(); o.vel = new V3(); } this.pack(L); const O = S.start(this.up.toArray(), b => b.o.ecc ?? .12); if (!O.length) return;
    // Tempo: najszerszy obieg trwa ok. 8 s, ale najciaśniejszy nie krócej niż 2 s. Zmienia to tylko zegar, nie kształt torów.
    const tot = S.B.reduce((s, b) => s + b.m, 0), slow = Math.max(...O.map(x => x.T)), fast = Math.min(...O.map(x => x.T)); S.G = given ? (unit ** 3) / S.B[0].m * 1.1 : (slow / clamp(8 * Math.max(1, 2 / (8 * fast / slow)), 8, 45)) ** 2;
        this.size = Math.max(...O.map(x => x.d)); this.tight = O.reduce((x, y) => y.T < x.T ? y : x); this.tot = tot; this.light();
    if (!given) S.start(this.up.toArray(), b => b.o.ecc ?? .12, S.G); S.B.forEach((b, i) => given ? b.o.vel.copy(given[i]).multiplyScalar(Math.sqrt(S.G * S.B[0].m / unit)) : b.o.vel.fromArray(b.v));
  }
  // Prędkość światła w modelu. Przy czarnych dziurach wynika z ich rozmiaru na ekranie (promień Schwarzschilda = 2GM/c²).
  // Bez nich jest dobrana tak, żeby najciaśniejsza orbita obracała się o ok. 6° na obieg, bo prawdziwy efekt byłby niewidoczny.
  light() {
    const S = this.nb, L = this.objs.filter(o => !o.hidden && compact(o) && o.k !== 'planet' && byId[o.id].m !== undefined && (o.k === 'hole' || byId[o.id].m > 1.3)), H = L.reduce((x, o) => !x || mass(o) > mass(x) ? o : x, null);
    S.c2 = H && mass(H) > this.tot * .05 ? 2 * S.G * mass(H) * 2.6 / H.r : 6 * Math.PI * S.G * this.tight.M / (.105 * this.tight.d);
  }
  pack(L) { this.nb.load(L.map(o => { const b = o.nb ??= { x: [0, 0, 0], v: [0, 0, 0] }; b.o = o; b.m = mass(o); b.r = small(o) ? 0 : o.r; b.cp = compact(o); o.g.position.toArray(b.x); o.vel.toArray(b.v); return b; })); }
  reset() {
    this.crash.reset(); this.free = false; this.events = []; for (const o of this.objs) { if (o.r0) { o.r = o.r0; delete o.r0; } delete o.m; if (o.k === 'hole') { const u = o.g.userData; u.feed.value = byId[o.id].feed || 0; u.out.value = 9.4; u.busy = false; u.boost = 0; } } for (const o of this.lost) { o.hidden = false; o.g.visible = true; o.s = 0; } this.lost = []; this.said = {};
    for (const o of this.objs) { if (o.home) { o.g.position.copy(o.home); delete o.home; } delete o.vel; o.stress = 0; o.fx = null; this.apply(o, 0, 0, 0); for (const m of o.g.userData.list || []) this.drop(m, o); }
    for (const t of this.trails.values()) t.end(); this.trails.clear();
  }
  drop(m) { if (m.dyn) { m.g.scale.setScalar(m.r); m.g.visible = true; m.dyn = null; } this.cut(m); }
  cut(k) { this.trails.get(k)?.end(); this.trails.delete(k); }
  forget(o) { this.lost = this.lost.filter(x => x !== o); this.cut(o); for (const m of o.g.userData.list || []) this.cut(m); for (const h of this.crash.holes) if (h.o === o) h.alive = false; }
  trail(k, col, p, dt) { let t = this.trails.get(k); if (!t) this.trails.set(k, t = new Trail(this.root, col)); t.add(p, dt); }

  tick(dt, now, held, busy) {
    this.t = (this.t || 0) + dt; this.now = now; const L = this.objs.filter(o => !o.hidden && o.s > o.r * .5 && (solid(o) || o.k === 'hole'));
    if (this.on && !this.rest && !busy) { // rest: obiekty tylko ułożone obok siebie, siły czekają na pierwszy ruch
      if (this.free) this.move(this.objs.filter(o => !o.hidden && o.s > o.r * .5 && mover(o)), dt, held);
      for (const o of L) { this.moons(o, L, dt); if (o.k !== 'hole' && o.k !== 'star') this.climate(o, L, dt); }
      this.tides(L, dt, held);
    }
    for (const o of L) if (o.k === 'hole') this.disk(o, L, dt);
    for (const h of this.crash.holes) if (h.o) { h.pos.copy(h.o.g.position); h.vel.copy(h.o.vel || a.set(0, 0, 0)); if (h.o.hidden) h.alive = false; }
    for (const m of this.sparks) if (m.visible) { m.userData.t += dt; m.material.uniforms.uI.value = 1.6 * Math.exp(-m.userData.t * 3); if (m.userData.t > 2) m.visible = false; }
    if (this.grid.visible) {
      const u = this.grid.material.uniforms.uM.value; let lo = 9; c.set(0, 0, 0); L.forEach((o, i) => { u[i]?.set(o.g.position.x, 0, o.g.position.z, gm(o) * (o.s / o.r) * 1.7); lo = Math.min(lo, o.g.position.y - o.r * 1.25); c.add(o.g.position); }); for (let i = L.length; i < 24; i++) u[i].w = 0;
      if (L.length) { c.divideScalar(L.length); lo = Math.max(lo, .5); this.gy = this.gy === null ? lo : this.gy + (lo - this.gy) * Math.min(1, dt * 3); this.grid.position.set(c.x, this.gy, c.z); }
    }
  }

  move(L, dt, held) {
    if (L.length < 1) return; const S = this.nb;
    for (const o of L) if (!o.vel) { // ktoś dołączył w trakcie
      o.home ??= o.g.position.clone(); if (mass(o) > this.tot * .01) { this.release(); break; }
      let w = null, best = 0; for (const x of L) if (x !== o && x.vel) { const f = mass(x) / x.g.position.distanceToSquared(o.g.position); if (f > best) { best = f; w = x; } } o.vel = new V3(); if (w) { a.copy(o.g.position).sub(w.g.position); o.vel.crossVectors(this.up, a).normalize().multiplyScalar(Math.sqrt(S.G * mass(w) / a.length())).add(w.vel); } }
    this.pack(L); for (const b of S.B) { b.fix = b.o === held; if (b.fix) b.v = [0, 0, 0]; }
    let t = dt, n = 0; while (t > 1e-6 && n++ < 60) { const h = Math.min(t, S.limit()); S.step(h); t -= h; }
    const M = S.B.reduce((s, b) => s + b.m, 0) || 1; c.set(0, 0, 0); d.set(0, 0, 0); for (const b of S.B) { b.o.g.position.fromArray(b.x); b.o.vel.fromArray(b.v); c.addScaledVector(b.o.g.position, b.m / M); d.addScaledVector(b.o.vel, b.m / M); }
    if (!held) for (const o of L) o.vel.sub(d); this.mid = (this.mid || new V3()).copy(c); // środek masy stoi w pokoju
    const gone = new Set();
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { let p = L[i], q2 = L[j]; if (gone.has(p) || gone.has(q2)) continue; if (mass(q2) > mass(p)) [p, q2] = [q2, p]; const D = p.g.position.distanceTo(q2.g.position);
      if (small(q2) && !small(p) && D < p.r) { gone.add(q2); this.lose(q2); if (p.k !== 'hole') this.hit(q2.g.position, .03); this.tell('z' + q2.id, p.k === 'hole' ? T(`${byId[q2.id].name}: koniec lotu w czarnej dziurze.`, `${byId[q2.id].name}: Ende im Schwarzen Loch.`, `${byId[q2.id].name}: the flight ends in the black hole.`) : T(`${byId[q2.id].name} uderza w: ${byId[p.id].name}.`, `${byId[q2.id].name} trifft: ${byId[p.id].name}.`, `${byId[q2.id].name} hits ${byId[p.id].name}.`)); }
      else if (p.k === q2.k && (p.k === 'star' || p.k === 'hole') && D < (p.r + q2.r) * (p.k === 'hole' ? .62 : .8) && q2 !== held && p !== held) { gone.add(q2); this.fuse(p, q2); } }
    for (const o of L) { if (gone.has(o)) continue; const R = o.g.position.distanceTo(c); if (o !== held && R > Math.max(4, this.size * 5)) { this.lose(o); this.tell('x' + o.id, T(`${byId[o.id].name}: wyrzucone z układu. Przyciąganie pozostałych ciał rozpędziło ten obiekt ponad prędkość ucieczki.`, `${byId[o.id].name}: aus dem System geschleudert. Die Anziehung der anderen hat dieses Objekt über die Fluchtgeschwindigkeit beschleunigt.`, `${byId[o.id].name}: thrown out of the system. The pull of the others sped this object up beyond escape velocity.`)); } else this.trail(o, byId[o.id].color, o.g.position, dt); }
    this.wave(L);
  }
  lose(o) { o.hidden = true; o.g.visible = false; this.lost.push(o); this.cut(o); for (const m of o.g.userData.list || []) this.cut(m); this.changed?.(); }
  // Zderzenie dwóch gwiazd albo dwóch czarnych dziur: pęd się zachowuje
  fuse(p, o) {
    const m1 = mass(p), m2 = mass(o), w = m2 / (m1 + m2), hole = p.k === 'hole'; p.r0 ??= p.r; p.g.position.lerp(o.g.position, w); p.vel.lerp(o.vel, w); p.m = (m1 + m2) * (hole ? .95 : .98);
    p.r = Math.min(p.r0 * 2.2, hole ? p.r * p.m / m1 : Math.cbrt(p.r ** 3 + o.r ** 3)); const pos = o.g.position.clone(); this.lose(o); this.light();
    if (hole) { p.g.userData.boost = 1; this.events.push({ pos: p.g.position.clone(), R: p.r, dead: o, into: p }); return; }
    this.hit(pos, .3); this.boom?.(); const ns = byId[p.id].dead && m1 > 1.3 && byId[o.id].dead;
    this.say(ns ? T('Kilonowa! Gwiazdy neutronowe się zderzyły. W takich wybuchach powstaje złoto i platyna.', 'Kilonova! Die Neutronensterne sind kollidiert. In solchen Explosionen entstehen Gold und Platin.', 'Kilonova! The neutron stars have collided. Explosions like this create gold and platinum.') : T(`${byId[o.id].name} i ${byId[p.id].name}: gwiazdy zlały się w jedną, cięższą.`, `${byId[o.id].name} und ${byId[p.id].name}: Die Sterne sind zu einem schwereren verschmolzen.`, `${byId[o.id].name} and ${byId[p.id].name}: the stars have merged into one heavier star.`));
  }
  // Fale grawitacyjne na siatce: dwa ramiona na obieg, opóźnione o czas lotu z prędkością światła
  wave(L) {
    const u = this.grid.material.uniforms, S = this.nb, H = L.filter(o => !o.hidden && compact(o)); let s = 0, p, r; for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) { const D = H[i].g.position.distanceTo(H[j].g.position), k = S.G * S.G * mass(H[i]) * mass(H[j]) / (S.c2 * S.c2 * D * D) * (S.G * (mass(H[i]) + mass(H[j])) / (S.c2 * D)) ** -1; if (k > s) { s = k; p = H[i]; r = H[j]; } }
    if (!s) { u.uW.value.z *= .97; return; } a.copy(r.g.position).sub(p.g.position); b.copy(r.vel).sub(p.vel); const w = (a.x * b.z - a.z * b.x) / (a.x * a.x + a.z * a.z + 1e-6), m = mass(r) / (mass(p) + mass(r)); u.uK.value = clamp(2 * w / Math.sqrt(S.c2), -30, 30);
    u.uW.value.set(p.g.position.x + a.x * m, p.g.position.z + a.z * m, Math.min(.12, s * 1.6), 2 * Math.atan2(a.z, a.x));
  }
  // Dysk karmi się szczątkami i nie sięga dalej niż do połowy drogi do sąsiada
  disk(o, L, dt) {
    const u = o.g.userData, h = this.crash.running && this.crash.holes.find(x => x.o === o && x.alive); if (h || o.fed) { o.fed = !!h; u.busy = !!h; u.feed.value = h ? Math.min(1.6, h.feed * 3 + (byId[o.id].feed || 0)) : byId[o.id].feed || 0; }
    if (!this.free) return; let lim = 9.4; for (const x of L) if (x !== o && (x.k === 'hole' || x.k === 'star')) lim = Math.min(lim, Math.max(3.2, o.g.position.distanceTo(x.g.position) / (o.r / 2.6) * .5)); u.out.value += (lim - u.out.value) * Math.min(1, dt * 4);
  }

  /* Księżyc czuje planetę i różnicę przyciągania wszystkich innych ciał */
  moons(o, L, dt) {
    const u = o.g.userData; if (!u.moons?.visible || !u.list.length) return; const P = o.g.position, g0 = gm(o), sc = o.g.scale.x;
    for (const m of u.list) {
      const D0 = m.d * sc * u.moons.scale.x; let y = m.dyn; if (y?.gone) continue;
      if (!y) {
        let pert = 0; for (const x of L) if (x !== o) pert += 2 * gm(x) / g0 * (D0 / Math.max(x.g.position.distanceTo(P), D0 * .3)) ** 3; if (pert < .06) continue;
        const ang = m.a - this.now * m.w; y = m.dyn = { p: m.g.getWorldPosition(new V3()), v: new V3(Math.sin(ang), 0, -Math.cos(ang)).multiplyScalar(m.w * D0).applyQuaternion(u.moons.getWorldQuaternion(q)), k: m.w * m.w * D0 ** 3 / g0, D0, out: false, last: P.clone(), age: 0 };
        y.p.sub(P); }
      const n = Math.max(1, Math.ceil(dt / .01)), h = dt / n; y.age += dt; if (y.out && y.last) { y.last = null; }
      for (let s = 0; s < n; s++) {
        a.set(0, 0, 0); d.copy(y.p); if (!y.out) d.add(P); // d: położenie w pokoju
        for (const x of L) { b.copy(x.g.position).sub(d); const r = Math.max(b.length(), .02), f = y.k * gm(x); a.addScaledVector(b, f / (r * r * r));
          if (!y.out && x !== o) { b.copy(x.g.position).sub(P); const R = Math.max(b.length(), .05); a.addScaledVector(b, -f / (R * R * R)); } // planeta też spada na x
          if (y.out && r < x.r * 3) y.v.multiplyScalar(1 - .22 * h); }
        y.v.addScaledVector(a, h); y.p.addScaledVector(y.v, h);
      }
      d.copy(y.p); if (!y.out) d.add(P); const far = d.distanceTo(P);
      if (!y.out && far > y.D0 * 2.3) { // Księżyc uciekł
        y.out = true; y.p.copy(d); if (o.vel) y.v.add(o.vel); let w = null, best = 0; for (const x of L) if (x !== o) { const f = gm(x) / x.g.position.distanceToSquared(P); if (f > best) { best = f; w = x; } }
        if (w) this.tell('m' + o.id, T(`${nm(w.id)[0]} ${{ m: 'wytrącił', f: 'wytrąciła', n: 'wytrąciło' }[gen(w.id)]} ${m.name} z orbity. Teraz leci swobodnie.`, `${nm(w.id)[0]} hat ${moon(m.name, 1)} aus der Bahn geworfen. Jetzt fliegt er frei.`, `${nm(w.id)[0]} has knocked ${moon(m.name, 1)} out of orbit. It is now flying free.`)); this.changed?.(); }
      for (const x of L) if (d.distanceTo(x.g.position) < x.r * 1.0 + m.r * sc * .5) {
        y.gone = true; m.g.visible = false; if (x.k !== 'hole') { this.hit(d, m.r * sc * 2.2); this.mark(x, d); } this.tell('h' + m.name, x.k === 'hole' ? T(`${m.name} wpada do czarnej dziury.`, `${moon(m.name)} fällt in das Schwarze Loch.`, `${moon(m.name)} falls into the black hole.`) : T(`${m.name} uderza w ${nm(x.id)[1]}.`, `${moon(m.name)} trifft ${nm(x.id)[1]}.`, `${moon(m.name)} hits ${nm(x.id)[1]}.`)); this.changed?.(); break; }
      if (y.out && !y.gone) { const f = 1 - ss(3, 4, far); m.g.scale.setScalar(Math.max(m.r * f, 1e-4)); if (f <= 0) { y.gone = true; m.g.visible = false; } }
      m.g.position.copy(u.moons.worldToLocal(c.copy(d))); if (!y.gone && (y.out || y.age > .3)) this.trail(m, '#cfe0ff', d, dt); else if (y.gone) this.cut(m);
    }
  }

  /* Żar i mróz. Odległość liczona od powierzchni Słońca w jego promieniach. */
  climate(o, L, dt) {
    const own = byId[o.id].hot || 0, f = o.fx ??= { heat: 0, burn: 0, ice: 0 }; let near = 99, sum = 0, sun = null; for (const x of L) if (x.k === 'star') { const k = (x.g.position.distanceTo(o.g.position) - x.r - o.r * .6) / x.r; sum += 1 / Math.max(k, .05) ** 2; if (k < near) { near = k; sun = x; } }
    if (sun) near = 1 / Math.sqrt(sum); // kilka słońc grzeje razem
    let t = Math.max(own, sun ? ss(2, .35, near) : 0); const S1 = sun && sun.id !== 'sun' ? T('gwiazdy', 'am Stern', 'the star') : T('Słońca', 'an der Sonne', 'the Sun'), S2 = S1 === 'am Stern' ? 'vom Stern' : 'von der Sonne'; for (const h of this.crash.holes) if (h.o === o) t = Math.max(t, Math.min(.75, h.feed * 4));
    f.heat += (t - f.heat) * (1 - Math.exp(-dt * (t > f.heat ? .55 : .3))); const rock = !byId[o.id].gas; if (f.heat > .55) f.burn = Math.min(1, f.burn + (f.heat - .5) * .28 * dt);
    f.ice += ((sun && o.id === 'earth' ? ss(5.5, 9, near) : 0) - f.ice) * (1 - Math.exp(-dt * .3));
    if (sun && t > .3 && t > own) {
      if (o.id === 'earth') { if (f.heat > .2) this.tell('e1', T(`Ziemia jest za blisko ${S1}. Oceany parują, a lasy wysychają.`, `Die Erde ist zu nah ${S1}. Die Ozeane verdampfen, die Wälder vertrocknen.`, `Earth is too close to ${S1}. The oceans are evaporating and the forests are drying out.`)); if (f.heat > .72) this.tell('e2', T('Oceany zniknęły, a skorupa Ziemi zaczyna się topić.', 'Die Ozeane sind verschwunden, und die Erdkruste beginnt zu schmelzen.', 'The oceans are gone and the crust of the Earth is starting to melt.')); if (f.burn > .9) this.tell('e3', T('Ziemia jest wypalona. Nawet gdy ją odsuniesz, zostanie martwą skałą.', 'Die Erde ist ausgebrannt. Auch wenn Sie sie wegschieben, bleibt sie ein toter Fels.', 'Earth is burnt out. Even if you move it away, it will stay a dead rock.')); }
      else if (f.heat > .4) this.tell('q' + o.id, rock ? T(`${nm(o.id)[0]}: skały topią się i zamieniają w lawę.`, `${nm(o.id)[0]}: Das Gestein schmilzt und wird zu Lava.`, `${nm(o.id)[0]}: the rock is melting and turning into lava.`) : T(`${nm(o.id)[0]} traci atmosferę. Gwiazda zdmuchuje ją w długi ogon, tak jak u „gorących jowiszów”.`, `${nm(o.id)[0]} verliert die Atmosphäre. Der Stern bläst sie zu einem langen Schweif, wie bei „heißen Jupitern“.`, `${nm(o.id)[0]} is losing its atmosphere. The star blows it into a long tail, as with “hot Jupiters”.`));
    }
    if (f.ice > .5) this.tell('ice', T(`Ziemia jest za daleko od ${S1}. Oceany zamarzają od biegunów po równik.`, `Die Erde ist zu weit weg ${S2}. Die Ozeane gefrieren von den Polen bis zum Äquator.`, `Earth is too far from ${S1}. The oceans are freezing from the poles to the equator.`));
    this.apply(o, f.heat, f.burn, f.ice);
  }
  apply(o, h, bu, ic) { const x = o.g.userData.fx; if (!x) return; h = Math.max(h, byId[o.id].hot || 0); x.heat.value = h; x.burn.value = bu; x.ice.value = ic; x.atmo(h, bu); if (!this.on || !o.stress) x.pull.value.set(0, 0, 0); }

  /* Pływy: mniejsze ciało wygina się ku większemu, a za granicą Roche'a pęka */
  tides(L, dt, held) {
    for (const o of L) {
      const fx = o.g.userData.fx; if (o.k === 'hole' || (o.k !== 'star' && !fx)) continue; let best = null, sev = 0, tide = 0;
      for (const x of L) if (x !== o && (o.k !== 'star' || x.k === 'hole')) { const D = x.g.position.distanceTo(o.g.position), big = x.r > o.r || (x.r === o.r && this.objs.indexOf(x) < this.objs.indexOf(o)) || x.k === 'star' || x.k === 'hole';
        const t = gm(x) / gm(o) * (o.r / D) ** 3; if (t > tide) { tide = t; b.copy(x.g.position).sub(o.g.position).normalize(); }
        if (!big) continue; const small = o.r < x.r * .85, lim = x.k === 'hole' ? spread(o, x) * (byId[o.id].dead ? .6 : 1) : x.k === 'star' ? x.r * 1.12 + o.r * .7 : small ? x.r * (byId[x.id].gas ? 1.95 : 1.8) + o.r * .35 : (x.r + o.r) * 1.02, s = lim / D; if (s > sev) { sev = s; best = x; } }
      const hard = best && best.g.position.distanceTo(o.g.position) < best.r + o.r * .55; o.stress = clamp((o.stress || 0) + (sev > 1 ? (hard ? 2.5 : .42 * sev) : -.35) * dt, 0, 1);
      if (fx) { fx.pull.value.copy(b).multiplyScalar(tide > .003 ? Math.min(.34, tide * 1.1 + o.stress * .22) : 0); fx.tide.value = Math.max(ss(.03, .16, tide) * .45, o.stress); }
      if (o.stress > .25 && sev > 1) this.tell('r' + o.id, T(`${nm(o.id)[0]} jest za blisko: siły pływowe rozrywają ${{ f: 'ją', m: 'go', n: 'je' }[gen(o.id)]} na kawałki.`, `Zu nah: Gezeitenkräfte reißen ${nm(o.id)[1]} in Stücke.`, `Too close: tidal forces are tearing ${nm(o.id)[1]} to pieces.`));
      if (o.stress >= 1 && o !== held && best && this.crash.bodies.length < 14) this.shred(o, best);
    }
  }
  shred(o, host) {
    this.root.updateMatrixWorld(true); const u = o.g.userData, bd = byId[o.id], it = { id: o.id, node: u.ball, r: u.ball.getWorldScale(new V3()).x, tex: bd.tex, ring: bd.ring, tint: o.id === 'mercury' ? [1.55, 1.45, 1.35] : undefined, sunU: { value: o.sunU.value.clone() } }, items = [it];
    if (u.moons?.visible) for (const m of u.list) if (!m.dyn?.gone && !m.dyn?.out) items.push({ id: 'moon', node: m.g.userData.ball, r: m.g.userData.ball.getWorldScale(new V3()).x, tex: 'moon', tint: m.tint, moon: true, parent: it, sunU: it.sunU });
    const ax = new V3(0, 1, 0).applyQuaternion(host.g.userData.ball.parent.getWorldQuaternion(q)); if (ax.y < 0) ax.negate();
    this.crash.join(items, { o: host, R: host.r, pos: host.g.position.clone(), n: ax, planet: host.k !== 'hole', hot: host.k !== 'planet' }, o.vel); if (host.k === 'hole') host.m = mass(host) + mass(o) / 2; // połowa gazu gwiazdy odlatuje
    o.hidden = true; o.g.visible = false; o.stress = 0; this.lost.push(o); this.cut(o); for (const m of u.list || []) this.cut(m); if (host.g.position.distanceTo(o.g.position) < host.r + o.r * 1.1) { this.hit(o.g.position, o.r * 1.6); this.mark(host, o.g.position); } this.boom?.(); this.changed?.();
  }
}
