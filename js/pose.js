// Stabilizator AR. Silnik czasem gubi pokój (gładka ściana, szybki ruch) i wtedy cała scena odlatuje.
// Tu porównujemy jego pozycję z żyroskopem: przy niezgodności trzymamy obraz na żyroskopie,
// a gdy śledzenie wróci, scena wraca na swoje pierwotne miejsce w pokoju.
import * as THREE from 'three';
const Q = THREE.Quaternion, V = THREE.Vector3, Y = new V(0, 1, 0);
const yaw = q => { const r = new Q(0, q.y, 0, q.w); return r.lengthSq() < 1e-9 ? r.identity() : r.normalize(); };

export class Pose {
  constructor() { this.q = new Q(); this.p = new V(); this.Oq = new Q(); this.Ot = new V(); this.A = new Q(); this.fix = new Q(); this.off = new V(); this.H = []; this.lag = .06; this.reset(); }
  reset() { this.first = true; this.lost = false; this.good = this.bad = this.lostFor = this.t = 0; this.H.length = 0; this.Oq.identity(); this.Ot.set(0, 0, 0); this.fix.identity(); this.off.set(0, 0, 0); this.g = null; }
  cand(rq, rp, q, p) { q.copy(this.Oq).multiply(rq); p.copy(rp).applyQuaternion(this.Oq).add(this.Ot); }
  // Obraz z aparatu jest spóźniony względem żyroskopu, więc porównujemy z żyroskopem z ostatnich 0,25 s.
  past(ago) { let r = this.H[this.H.length - 1]; for (const h of this.H) if (this.t - h.t <= ago) { r = h; break; } return r.g; }
  update(rq, rp, g, dt, reloc) {
    this.t += dt; if (g) { this.H.push({ t: this.t, g: g.clone() }); while (this.t - this.H[0].t > .25) this.H.shift(); } else this.H.length = 0;
    if (this.first) { this.first = false; this.q.copy(rq); this.p.copy(rp); if (g) this.A.copy(rq).multiply(g.clone().invert()); this.keep(rq, rp, g); return this; }
    const turn = rq.angleTo(this.rq), move = rp.distanceTo(this.rp), cq = new Q(), cp = new V(), q0 = this.q.clone(), p0 = this.p.clone(), was = this.lost; this.cand(rq, rp, cq, cp);
    if (g && !this.g) this.A.copy(this.q).multiply(g.clone().invert());
    let err = 0, best = g, span = 0;
    if (g) { err = 9; for (const h of this.H) { const e = this.A.clone().multiply(h.g).angleTo(cq); if (e < err) { err = e; best = h.g; this.hit = this.t - h.t; } span = Math.max(span, h.g.angleTo(g)); } }
    // skok: silnik obrócił się więcej, niż telefon w ostatniej ćwierci sekundy, albo przesunął się szybciej niż człowiek
    const jump = move > Math.max(.14, 3.2 * dt) || turn > (g ? span + .22 : .5);
    if (!this.lost) { this.bad = g && err > .42 ? this.bad + dt : 0; if (jump || reloc || this.bad > .15) { this.lost = true; this.good = this.lostFor = 0; } }
    if (this.lost) {
      this.lostFor += dt; if (g) this.q.copy(this.A).multiply(this.past(this.lag));
      const calm = !reloc && !jump && move < Math.max(.05, 1.8 * dt) && turn < (g ? span + .05 : .5);
      // Silnik wrócił na tę samą mapę: stare zakotwiczenie jest prawdziwe, więc obiekty wracają na swoje miejsce.
      // Dopiero gdy zaczął nową mapę, doklejamy ją tam, gdzie śledzenie się urwało.
      const same = (!g || err < .25) && cp.distanceTo(this.p) < .4 + 1.2 * this.lostFor; if (same !== this.same) { this.same = same; this.good = 0; } this.good = calm ? this.good + dt : 0;
      if (this.good > (same ? .3 : 1.5)) { if (!same) { this.Oq.copy(yaw(this.q.clone().multiply(rq.clone().invert()))); this.Ot.copy(this.p).sub(rp.clone().applyQuaternion(this.Oq)); this.cand(rq, rp, cq, cp); if (g) this.A.copy(cq).multiply(this.past(this.lag).clone().invert()); } this.lost = false; this.bad = 0; }
    }
    if (!this.lost) { this.q.copy(cq); this.p.copy(cp);
      if (g && !was) { if (turn / dt > .6) this.lag += (this.hit - this.lag) * Math.min(1, dt * 2); this.A.slerp(cq.clone().multiply(best.clone().invert()), Math.min(1, dt)).normalize(); } }
    // bez szarpnięcia przy przełączeniu: różnica rozchodzi się łagodnie
    if (was !== this.lost) { const pq = was ? this.A.clone().multiply(g ? this.past(this.lag) : rq) : q0; if (!was || !g) pq.copy(q0); this.fix.multiply(pq).multiply(this.q.clone().invert()); this.off.add(p0).sub(this.p); }
    this.fix.slerp(new Q(), Math.min(1, dt * 4)); this.off.multiplyScalar(Math.exp(-dt * 3));
    this.keep(rq, rp, g); return this;
  }
  keep(rq, rp, g) { this.rq = rq.clone(); this.rp = rp.clone(); this.g = g ? g.clone() : null; }
  out(q, p) { q.copy(this.fix).multiply(this.q); p.copy(this.p).add(this.off); }
}

// Wygładzanie drżenia. Pomiar silnika ma szum, który widać, gdy telefon jest prawie nieruchomo.
// Prędkość z żyroskopu mówi, czy ruch jest prawdziwy: w spoczynku filtr jest mocny, w ruchu się otwiera, żeby obraz nie płynął.
const low = (hz, dt) => 1 - Math.exp(-6.2832 * hz * dt), dq = new Q(), dv = new V();
const rate = (now, was, dt, out) => { dq.copy(was).invert().premultiply(now); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); return out.set(dq.x, dq.y, dq.z).multiplyScalar(2 / dt); };
export class Steady {
  constructor() { this.q = new Q(); this.p = new V(); this.w = new V(); this.v = new V(); this.reset(); }
  reset() { this.on = false; }
  step(q, p, g, dt) {
    if (!this.on) { this.on = true; this.q.copy(q); this.p.copy(p); this.w.set(0, 0, 0); this.v.set(0, 0, 0); this.turn = this.move = 0; }
    else {
      const useG = g && this.g; rate(useG ? g : q, useG ? this.g : this.rq, dt, dv); this.w.lerp(dv, low(useG ? 4 : 1.5, dt));
      dv.copy(p).sub(this.rp).divideScalar(dt); this.v.lerp(dv, low(1.5, dt));
      // obraz z aparatu jest spóźniony względem żyroskopu, więc filtr zamyka się z opóźnieniem
      const hold = Math.exp(-dt / .2); this.turn = Math.max(this.w.length(), this.turn * hold); this.move = Math.max(this.v.length(), this.move * hold);
      const eq = this.q.angleTo(q), ep = this.p.distanceTo(p);
      this.q.slerp(q, low(.6 + 40 * Math.max(0, this.turn - .03) + 500 * Math.max(0, eq - .012), dt)).normalize();
      this.p.lerp(p, low(.6 + 40 * Math.max(0, this.move - .025) + 300 * Math.max(0, ep - .015), dt));
    }
    this.rq = (this.rq || new Q()).copy(q); this.rp = (this.rp || new V()).copy(p); this.g = g ? (this.g || new Q()).copy(g) : null;
    q.copy(this.q); p.copy(this.p);
  }
}

// Orientacja urządzenia z czujników, w tym samym układzie co kamera three.js
const E = new THREE.Euler(), qx = new Q(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), qz = new Q(), Z = new V(0, 0, 1);
export function gyro() {
  let last = null, at = 0; const D = Math.PI / 180;
  addEventListener('deviceorientation', e => { if (e.beta == null) return; last ??= new Q(); at = performance.now();
    const o = (screen.orientation?.angle ?? window.orientation ?? 0) * D; E.set(e.beta * D, (e.alpha || 0) * D, -e.gamma * D, 'YXZ'); last.setFromEuler(E).multiply(qx).multiply(qz.setFromAxisAngle(Z, -o)); });
  return () => last && performance.now() - at < 400 ? last : null;
}
