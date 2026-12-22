// Stabilizator AR. Silnik czasem gubi pokój (gładka ściana, szybki ruch) i wtedy cała scena odlatuje.
// Tu porównujemy jego pozycję z żyroskopem: przy niezgodności trzymamy obraz na żyroskopie,
// a gdy śledzenie wróci, doklejamy je dokładnie w miejscu, w którym zostało przerwane.
import * as THREE from 'three';
const Q = THREE.Quaternion, V = THREE.Vector3, Y = new V(0, 1, 0);
const yaw = q => { const r = new Q(0, q.y, 0, q.w); return r.lengthSq() < 1e-9 ? r.identity() : r.normalize(); };

export class Pose {
  constructor() { this.q = new Q(); this.p = new V(); this.Oq = new Q(); this.Ot = new V(); this.A = new Q(); this.fix = new Q(); this.first = true; this.lost = false; this.good = 0; this.bad = 0; this.lostFor = 0; }
  reanchor(rq, rp) { this.Oq.copy(yaw(this.q.clone().multiply(rq.clone().invert()))); this.Ot.copy(this.p).sub(rp.clone().applyQuaternion(this.Oq)); }
  update(rq, rp, g, dt, reloc) {
    if (this.first) { this.first = false; this.q.copy(rq); this.p.copy(rp); this.keep(rq, rp, g); if (g) this.A.copy(rq).multiply(g.clone().invert()); return this; }
    const turn = rq.angleTo(this.rq), move = rp.distanceTo(this.rp), gt = g && this.g ? g.angleTo(this.g) : null;
    const jump = move > Math.max(.14, 3.2 * dt) || (gt !== null ? Math.abs(turn - gt) > .22 : turn > .5);
    if (g && !this.g) this.A.copy(this.q).multiply(g.clone().invert());
    const before = this.q.clone();
    if (!g) { if (jump) this.reanchor(rq, rp); this.q.copy(this.Oq).multiply(rq); this.p.copy(rp).applyQuaternion(this.Oq).add(this.Ot); }
    else {
      const pred = this.A.clone().multiply(g), cand = this.Oq.clone().multiply(rq);
      if (!this.lost) {
        this.bad = cand.angleTo(pred) > .42 ? this.bad + dt : 0;
        if (jump || this.bad > .15 || reloc) { this.lost = true; this.good = 0; }
      }
      if (this.lost) {
        this.lostFor += dt; this.q.copy(pred);
        this.good = !reloc && !jump && Math.abs(turn - gt) < .05 && move < Math.max(.05, 1.8 * dt) ? this.good + dt : 0;
        if (this.good > .45) { this.reanchor(rq, rp); this.lost = false; this.bad = this.lostFor = 0; this.q.copy(this.Oq).multiply(rq); this.A.copy(this.q).multiply(g.clone().invert()); }
      } else { this.q.copy(cand); this.p.copy(rp).applyQuaternion(this.Oq).add(this.Ot); this.A.slerp(cand.clone().multiply(g.clone().invert()), Math.min(1, dt)); this.A.normalize(); }
      // bez szarpnięcia w chwili przełączenia
      const was = this.wasLost; this.wasLost = this.lost; if (was !== undefined && was !== this.lost) this.fix.copy(before).multiply(this.q.clone().invert());
      this.fix.slerp(new Q(), Math.min(1, dt * 6));
    }
    this.keep(rq, rp, g); return this;
  }
  keep(rq, rp, g) { this.rq = rq.clone(); this.rp = rp.clone(); this.g = g ? g.clone() : null; }
  out(q, p) { q.copy(this.fix).multiply(this.q); p.copy(this.p); }
}

// Orientacja urządzenia z czujników, w tym samym układzie co kamera three.js
const E = new THREE.Euler(), qx = new Q(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), qz = new Q(), Z = new V(0, 0, 1);
export function gyro() {
  let last = null, at = 0; const D = Math.PI / 180;
  addEventListener('deviceorientation', e => { if (e.beta == null) return; last ??= new Q(); at = performance.now();
    const o = (screen.orientation?.angle ?? window.orientation ?? 0) * D; E.set(e.beta * D, (e.alpha || 0) * D, -e.gamma * D, 'YXZ'); last.setFromEuler(E).multiply(qx).multiply(qz.setFromAxisAngle(Z, -o)); });
  return () => last && performance.now() - at < 400 ? last : null;
}
