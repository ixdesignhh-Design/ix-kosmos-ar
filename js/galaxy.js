// Droga Mleczna jako symulacja: tysiące gwiazd lecą w polu wszystkich czarnych dziur naraz (metoda Toomre'ów).
// Każda dziura ciągnie za sobą masę swojej galaktyki, dlatego zderzenie wyrywa ramiona i długie warkocze.
import * as THREE from 'three';
import { shared } from './bodies.js';
import { byId } from './data.js';
import { tr } from './lang.js';
const V3 = THREE.Vector3, R0 = .75, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const rnd = Math.random, gs = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2832 * rnd());
// GM = masa skupiona, v2 = kwadrat prędkości obrotu halo, a = miękkość, rt = zasięg halo, n = liczba gwiazd, R = promień dysku
const KIT = { sgra: { GM: .0035, v2: .062, a: .07, rt: 1.1 }, m31: { GM: .004, v2: .07, a: .07, rt: 1, n: 1, R: .5 }, lmc: { GM: .001, v2: .018, a: .06, rt: .4, n: .35, R: .2 }, ton618: { GM: .016, v2: .05, a: .05, rt: .7 }, m87: { GM: .011, v2: .035, a: .05, rt: .6 }, hole: { GM: .008, v2: .018, a: .05, rt: .5 } };
export const GAL_ADD = [['m31', 'Andromeda'], ['lmc', 'Obłok Magellana'], ['ton618', 'TON 618'], ['m87', 'M87*'], ['hole', 'Czarna dziura']].map(([id, n]) => [id, tr(n)]);

export class Galaxy {
  constructor(root, make, small) {
    this.root = root; this.make = make; this.main = small ? 13000 : 19000; this.extra = small ? 4500 : 6500; this.max = this.main + this.extra * 2; this.ready = false; this.holes = []; this.events = []; this.running = false; this.t = 0; this.rot = 0; this.wt = 99;
    this.marks = [['Słońce i Ziemia', 'tu jesteśmy', .4, 2.55], ['Ramię Perseusza', '', .53, 1.5], ['Ramię Tarczy-Krzyża', '', .47, 5.25]].map(([name, sub, r, a]) => ({ name: tr(name), sub: tr(sub), r, a, g: new THREE.Object3D(), key: name }));
  }
  build() {
    if (this.ready) return; this.ready = true; const M = this.max; this.p = new Float32Array(M * 3); this.v = new Float32Array(M * 3); this.h = new Float32Array(M * 3); this.dead = new Uint8Array(M); this.col = new Float32Array(M * 4); this.n = 0;
    this.spin = new THREE.Group(); this.root.add(this.spin); this.marks.forEach(m => { m.g.position.set(Math.cos(m.a) * m.r, .012, Math.sin(m.a) * m.r); this.spin.add(m.g); });
    const g = this.geo = new THREE.BufferGeometry(), A = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); }; A('position', this.p, 3); A('aC', this.col, 4); this.kd = new Float32Array(M); A('aK', this.kd, 1);
    this.u = { uT: shared.uT, uH: { value: 800 }, uW: { value: new THREE.Vector4(0, 0, 0, 99) } };
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u,
      vertexShader: `attribute vec4 aC;attribute float aK;uniform float uT,uH;uniform vec4 uW;varying vec3 vC;varying float vK;
      void main(){float s=length(modelMatrix[0].xyz);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;vK=aK;vC=aC.rgb;
       float w=distance(position,uW.xyz)-uW.w*.42,k=exp(-w*w*220.)*exp(-uW.w*.4)*step(uW.w,9.);vC=mix(vC,vec3(.55,.75,1.),min(k*1.3,1.))*(1.+k*2.2);
       if(aK<.5)vC*=.85+.3*fract(sin(float(gl_VertexID)*12.9)*437.5+uT*.3);
       float z=aC.a*s*projectionMatrix[1][1]*uH/max(-p.z,.02);gl_PointSize=clamp(z*(1.+k*.8),aK<.5?1.3:2.,aK<.5?26.:190.);if(aC.a<=0.||-p.z<.03)gl_Position=vec4(2.,2.,2.,1.);
       vC*=clamp(z/1.3,.55,1.);}`,
      fragmentShader: `varying vec3 vC;varying float vK;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
       if(vK<.5){float a=exp(-r*r*4.)*1.25;gl_FragColor=vec4(vC*a,a*.35);}
       else if(vK<1.5){float a=pow(1.-r*r,2.)*.125;gl_FragColor=vec4(vC*a,a*.3);}
       else{float a=pow(1.-r*r,1.5)*.2;gl_FragColor=vec4(vec3(.05,.025,.015)*a,a);}}` }));
    this.pts.frustumCulled = false; this.pts.renderOrder = -1; this.spin.add(this.pts); this.disc(this.main, R0, 1); this.save();
    const o = this.core = this.put('sgra', new V3(), .017); o.main = true;
  }
  put(id, p, r) { const g = this.make(id), o = { id, k: 'hole', gal: true, g, r, s: 0, vel: new V3(), ...KIT[id], alive: true, feed: 0 }; g.position.copy(p); g.scale.setScalar(1e-3); this.root.add(g); this.holes.push(o); return o; }
  /* Gwiazdy dysku: logarytmiczne ramiona, poprzeczka, zgrubienie centralne, mgławice i pył */
  disc(N, R, main, c, tilt, own) {
    const a0 = this.n, P = this.p, C = this.col, q = new V3(), pitch = Math.tan(.235);
    for (let k = 0; k < N && this.n < this.max; k++) {
      const i = this.n++, u = k / N; let kind = u < .9 ? 0 : u < .965 ? 1 : 2, r, a, y, col, s; const bulge = kind < 2 && rnd() < .2;
      if (bulge) { r = Math.abs(gs()) * .085 * R / R0; a = rnd() * 6.283; y = gs() * .036 * R / R0; q.set(Math.cos(a) * r * (main ? 2.1 : 1.2), y * Math.exp(-r * 5), Math.sin(a) * r * .85); if (main) { const x = q.x * .87 - q.z * .5; q.z = q.x * .5 + q.z * .87; q.x = x; } col = [1, .78 + rnd() * .1, .5 + rnd() * .15]; s = .0032 + rnd() ** 4 * .004; }
      else {
        r = R * (.16 + .84 * Math.min(1.12, -Math.log(1 - rnd() * .93) / 2.6)); const arm = Math.floor(rnd() * 4), str = arm % 2 ? .75 : 1, inArm = rnd() < (kind ? .95 : .74) * str, base = Math.log(r / (R * .15)) / pitch + arm * 1.5708 + .55;
        a = inArm ? base + gs() * (kind === 2 ? .07 : .15) / (.45 + r / R) - (kind === 2 ? .13 : 0) : rnd() * 6.283; y = gs() * (kind === 2 ? .003 : .008) * (1 + (inArm ? 0 : .8)); q.set(Math.cos(a) * r, y, Math.sin(a) * r);
        const h = rnd(); col = inArm ? (h < .09 ? [1, .35, .55] : h < .6 ? [.6, .76, 1] : [.95, .95, 1]) : (h < .5 ? [1, .85, .65] : [.85, .87, .95]); const dim = 1.05 - .35 * r / R; col = col.map(v => v * dim); s = .0027 + rnd() ** 5 * .0075;
      }
      if (kind === 1) { s = (.05 + rnd() * .06) * (R / R0); col = bulge ? [1, .72, .42] : rnd() < .25 ? [1, .38, .55] : [.45, .58, 1]; } if (kind === 2) s = (.022 + rnd() * .035) * (R / R0);
      if (c) q.applyQuaternion(tilt).add(c); P.set([q.x, q.y, q.z], i * 3); C.set([...col, s], i * 4); this.kd[i] = kind; this.dead[i] = 0;
    }
    if (own) { own.from = a0; own.to = this.n; } this.geo.setDrawRange(0, this.n); this.dirty();
  }
  save() { this.h.set(this.p); this.c0 = this.col.slice(); }
  dirty() { for (const k of ['position', 'aC', 'aK']) this.geo.attributes[k].needsUpdate = true; }
  add(id, p) {
    if (this.holes.length > 5) return null; const k = KIT[id], o = this.put(id, p, byId[id].r > .1 ? clamp(byId[id].r * .13, .02, .032) : byId[id].r * .6); o.tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(.9 * (rnd() - .5) + .5, 0, .8 * (rnd() - .5)));
    if (k.n && this.n + this.extra * k.n <= this.max) { const a = this.n; this.disc(Math.floor(this.extra * k.n), k.R, 0, new V3(), o.tilt, o); this.h.set(this.p.subarray(a * 3, this.n * 3), a * 3); this.c0.set(this.col.subarray(a * 4, this.n * 4), a * 4); this.follow(o); }
    return o;
  }
  // dopóki symulacja nie ruszy, towarzysząca galaktyka jedzie za swoją dziurą (gwiazdy są w obróconym układzie)
  follow(o) { if (o.to === undefined) return; const c = Math.cos(-this.rot), s = Math.sin(-this.rot), P = this.p, H = this.h, x = o.g.position; for (let i = o.from * 3; i < o.to * 3; i += 3) { const X = H[i] + x.x, Z = H[i + 2] + x.z; P[i] = X * c + Z * s; P[i + 1] = H[i + 1] + x.y; P[i + 2] = -X * s + Z * c; } this.geo.attributes.position.needsUpdate = true; o.last = x.clone(); o.lr = this.rot; }
  remove(o) {
    this.root.remove(o.g); this.holes = this.holes.filter(h => h !== o);
    if (o.to !== undefined) { const L = o.to - o.from; for (const [A, k] of [[this.p, 3], [this.h, 3], [this.v, 3], [this.col, 4], [this.c0, 4], [this.kd, 1], [this.dead, 1]]) A.copyWithin(o.from * k, o.to * k, this.n * k); this.n -= L; for (const h of this.holes) if (h.from > o.from) { h.from -= L; h.to -= L; } this.geo.setDrawRange(0, this.n); this.dirty(); }
  }
  // przyciąganie dziury h w odległości r (już z halo)
  f(h, r2) { const r = Math.sqrt(r2) + 1e-6, d = r2 + .0005; let a = h.GM / (d * Math.sqrt(d)) + h.v2 / (r2 + h.a * h.a); if (r > h.rt) a *= h.rt / r; return a; }
  start() {
    const c = Math.cos(this.rot), s = Math.sin(this.rot), P = this.p, V = this.v, H = this.holes, q = new V3(), n = new V3(), m = this.core; // zapiecz obrót w położeniach
    for (let i = 0; i < this.n * 3; i += 3) { const x = P[i], z = P[i + 2]; P[i] = x * c + z * s; P[i + 2] = -x * s + z * c; } this.spin.rotation.y = 0; this.baked = this.rot; this.rot = 0;
    for (const h of H) { h.home = h.g.position.clone(); h.r0 = h.r; h.kit = { GM: h.GM, v2: h.v2, a: h.a, rt: h.rt }; h.vel.set(0, 0, 0); }
    let mv = new V3(), tot = 0; for (const h of H) { tot += h.v2; if (h === m) continue; q.copy(h.g.position).sub(m.g.position); const r = Math.max(q.length(), .05); n.set(q.z, 0, -q.x).normalize(); h.vel.copy(n).multiplyScalar(Math.sqrt((this.f(m, r * r) + this.f(h, r * r)) * r * r) * .62).addScaledVector(q, -.12 / r); mv.addScaledVector(h.vel, h.v2); } for (const h of H) h.vel.addScaledVector(mv, -1 / tot);
    for (let i = 0; i < this.n; i++) { const o = H.find(h => i >= h.from && i < h.to) || m, j = i * 3; q.set(P[j], P[j + 1], P[j + 2]).sub(o.g.position); const r2 = q.lengthSq(), v = Math.sqrt(this.f(o, r2) * r2); n.set(0, 1, 0); if (o !== m) n.applyQuaternion(o.tilt); n.cross(q).normalize().multiplyScalar(v * (.97 + rnd() * .06)).add(o.vel); V[j] = n.x; V[j + 1] = n.y; V[j + 2] = n.z; }
    this.running = true; this.live = true; this.t = 0; this.eaten = 0;
  }
  reset() {
    if (!this.live) return; this.running = this.live = false; this.u.uW.value.w = 99; this.p.set(this.h.subarray(0, this.n * 3)); this.col.set(this.c0.subarray(0, this.n * 4)); this.dead.fill(0); this.rot = this.baked || 0; this.dirty();
    for (const h of this.holes) { if (h.home) h.g.position.copy(h.home); Object.assign(h, h.kit); h.r = h.r0 || h.r; h.alive = true; h.g.visible = true; h.feed = 0; h.vel.set(0, 0, 0); h.g.userData.boost = 0; this.follow(h); }
  }
  step(dt) {
    const H = this.holes.filter(h => h.alive), P = this.p, V = this.v, d = new V3(); this.t += dt; const sh = this.core.g.position.clone().multiplyScalar(Math.min(1, dt * .9)); // kadr podąża za jądrem
    for (const h of H) for (const o of H) if (o !== h) { d.copy(o.g.position).sub(h.g.position); const r2 = d.lengthSq(), r = Math.sqrt(r2) + 1e-6; h.vel.addScaledVector(d, this.f(o, r2) * dt); const w = o.v2 / (h.v2 + o.v2); d.copy(h.vel).sub(o.vel); h.vel.addScaledVector(d, -w * dt * (.1 + 1.5 * Math.exp(-r / .16))); if (r < .16) { d.copy(o.g.position).sub(h.g.position); h.vel.addScaledVector(d, w * dt * 1.2 / r * .1); } } // tarcie dynamiczne: gwiazdy hamują czarne dziury
    for (const h of H) { h.g.position.addScaledVector(h.vel, dt).sub(sh); h.feed *= 1 - .8 * dt; }
    for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) { let a = H[i], b = H[j]; if (!a.alive || !b.alive || a.g.position.distanceTo(b.g.position) > (a.r + b.r) * .75) continue; if (b.main || (!a.main && b.v2 > a.v2)) [a, b] = [b, a];
      const w = b.v2 / (a.v2 + b.v2); a.g.position.lerp(b.g.position, w); a.vel.lerp(b.vel, w); a.GM += b.GM; a.v2 = Math.min(.14, Math.hypot(a.v2, b.v2)); a.a = Math.max(a.a, b.a) * 1.15; a.rt = Math.max(a.rt, b.rt); a.r = Math.min(.042, (a.r ** 3 + b.r ** 3) ** (1 / 3) * 1.1); b.alive = false; b.g.visible = false; a.feed = 1.6; a.g.userData.boost = 1.1; this.u.uW.value.set(...a.g.position.toArray(), 0); this.events.push({ a, b }); }
    const cv = this.core.vel.clone().multiplyScalar(Math.min(1, dt * .8)); for (const h of H) h.vel.sub(cv); const V0 = cv.toArray();
    const L = this.holes.filter(h => h.alive), n = L.length, X = L.map(h => h.g.position), GM = L.map(h => h.GM), v2 = L.map(h => h.v2), a2 = L.map(h => h.a * h.a), rt = L.map(h => h.rt), k2 = L.map(h => (h.r * .75) ** 2);
    for (let i = 0; i < this.n; i++) { if (this.dead[i]) continue; const j = i * 3, x = P[j], y = P[j + 1], z = P[j + 2]; let ax = 0, ay = 0, az = 0;
      for (let k = 0; k < n; k++) { const dx = X[k].x - x, dy = X[k].y - y, dz = X[k].z - z, r2 = dx * dx + dy * dy + dz * dz; if (r2 < k2[k] && this.kd[i] < .5) { this.dead[i] = 1; this.col[i * 4 + 3] = 0; this.eaten++; L[k].feed = Math.min(1.5, L[k].feed + .03); this.cd = true; break; }
        const q = r2 + .0005; let f = GM[k] / (q * Math.sqrt(q)) + v2[k] / (r2 + a2[k]); if (r2 > rt[k] * rt[k]) f *= rt[k] / Math.sqrt(r2); ax += dx * f; ay += dy * f; az += dz * f; }
      V[j] += ax * dt - V0[0]; V[j + 1] += ay * dt - V0[1]; V[j + 2] += az * dt - V0[2]; P[j] = x + V[j] * dt - sh.x; P[j + 1] = y + V[j + 1] * dt - sh.y; P[j + 2] = z + V[j + 2] * dt - sh.z; }
  }
  tick(dt, H, held) {
    this.u.uH.value = H / 2; const w = this.u.uW.value; if (w.w < 90) w.w += dt;
    if (this.running) { const n = clamp(Math.ceil(dt / .02), 1, 3); for (let i = 0; i < n; i++) this.step(dt / n); this.geo.attributes.position.needsUpdate = true; if (this.cd) { this.geo.attributes.aC.needsUpdate = true; this.cd = false; } }
    else if (!this.live) { this.rot += dt * .05; this.spin.rotation.y = this.rot; for (const h of this.holes) if (h.to !== undefined && (!h.last || !h.last.equals(h.g.position) || h.lr !== this.rot)) this.follow(h); }
    for (const h of this.holes) { h.s += (h.r - h.s) * (1 - Math.exp(-dt * 7)); h.g.scale.setScalar(Math.max(h.s, 1e-3)); const u = h.g.userData; u.busy = true; u.feed.value = Math.min(1.6, h.feed + (byId[h.id].feed || 0)); u.tick(dt, shared.uT.value); }
  }
}
