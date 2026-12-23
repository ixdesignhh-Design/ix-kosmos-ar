// Ruch wielu ciał: każde przyciąga każde. Newton + pierwsza poprawka Einsteina (równania Einsteina–Infelda–Hoffmanna, 1PN)
// + utrata energii przez fale grawitacyjne (2.5PN). Całkowanie RK4 z krokiem dobranym do najciaśniejszej pary.
// Ciało: { m, r, x:[3], v:[3], fix }. G i c są dobrane do wielkości modelu w pokoju, stosunki mas są prawdziwe.
const TAU = Math.PI * 2;
export class NBody {
  constructor() { this.B = []; this.G = 1; this.c2 = 1e9; this.gr = this.pn1 = true; }
  acc(X, V, A) {
    const B = this.B, n = B.length, G = this.G, N = this.N, H = this.heavy, c2 = this.c2;
    for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0; for (const j of H) if (j !== i) { const a = X[j * 3] - X[i * 3], b = X[j * 3 + 1] - X[i * 3 + 1], c = X[j * 3 + 2] - X[i * 3 + 2], r = this.dist(i, j, a, b, c), f = G * B[j].m / (r * r * r); x += a * f; y += b * f; z += c * f; } N[i * 3] = x; N[i * 3 + 1] = y; N[i * 3 + 2] = z; }
    A.set(N); if (!this.gr) return;
    const pot = this.pot; for (const i of H) { let s = 0; for (const j of H) if (j !== i) s += G * B[j].m / this.dist(i, j, X[j * 3] - X[i * 3], X[j * 3 + 1] - X[i * 3 + 1], X[j * 3 + 2] - X[i * 3 + 2]); pot[i] = s; }
    for (let i = 0; i < n; i++) {
      const p = i * 3, vx = V[p], vy = V[p + 1], vz = V[p + 2], v2 = vx * vx + vy * vy + vz * vz; let Pi = 0, ex = 0, ey = 0, ez = 0;
      for (const j of H) if (j !== i) Pi += G * B[j].m / this.dist(i, j, X[j * 3] - X[p], X[j * 3 + 1] - X[p + 1], X[j * 3 + 2] - X[p + 2]);
      for (const j of H) if (j !== i) {
        const q = j * 3, dx = X[q] - X[p], dy = X[q + 1] - X[p + 1], dz = X[q + 2] - X[p + 2], r = this.dist(i, j, dx, dy, dz), gm = G * B[j].m, wx = V[q], wy = V[q + 1], wz = V[q + 2], nx = -dx / r, ny = -dy / r, nz = -dz / r;
        const w2 = wx * wx + wy * wy + wz * wz, vw = vx * wx + vy * wy + vz * wz, nw = nx * wx + ny * wy + nz * wz, k = v2 + 2 * w2 - 4 * vw - 1.5 * nw * nw - 4 * Pi - pot[j] + .5 * (dx * N[q] + dy * N[q + 1] + dz * N[q + 2]);
        const f = gm / (r * r * r) * k, g = gm / (r * r) * (nx * (4 * vx - 3 * wx) + ny * (4 * vy - 3 * wy) + nz * (4 * vz - 3 * wz)), h = 3.5 * gm / r;
        if (this.pn1) { ex += (dx * f + (vx - wx) * g + N[q] * h) / c2; ey += (dy * f + (vy - wy) * g + N[q + 1] * h) / c2; ez += (dz * f + (vz - wz) * g + N[q + 2] * h) / c2; }
        if (B[i].cp !== false && B[j].cp !== false && B[i].m > B[j].m * 1e-3) { // fale grawitacyjne: para traci energię i moment pędu, tor się zacieśnia
          const M = B[i].m + B[j].m, ux = vx - wx, uy = vy - wy, uz = vz - wz, u2 = ux * ux + uy * uy + uz * uz, rd = nx * ux + ny * uy + nz * uz, e = 1.6 * G * G * B[i].m * B[j].m / (c2 * c2 * Math.sqrt(c2) * r * r * r) * B[j].m / M, a = e * rd * (3 * u2 + 17 / 3 * G * M / r), b = -e * (u2 + 3 * G * M / r);
          ex += nx * a + ux * b; ey += ny * a + uy * b; ez += nz * a + uz * b; }
      }
      // rozwinięcie 1PN traci sens tuż przy horyzoncie, więc poprawka nie może przerosnąć samej grawitacji
      const e = Math.hypot(ex, ey, ez), lim = .6 * Math.hypot(N[p], N[p + 1], N[p + 2]), s = e > lim ? lim / e : 1; A[p] += ex * s; A[p + 1] += ey * s; A[p + 2] += ez * s;
    }
  }
  dist(i, j, a, b, c) { return Math.max(Math.sqrt(a * a + b * b + c * c), (this.B[i].r + this.B[j].r) * .5, 1e-4); }
  load(B) {
    const n = B.length; this.B = B; if (this.n !== n) { this.n = n; for (const k of ['N', 'x0', 'v0', 'x1', 'v1', 'a1', 'a2', 'a3', 'a4', 'v2', 'v3', 'v4']) this[k] = new Float64Array(n * 3); this.pot = new Float64Array(n); }
    const top = Math.max(...B.map(b => b.m)); this.heavy = B.map((b, i) => i).filter(i => B[i].m > 0 && B[i].m >= top * 1e-9); // lżejsze ciała też czują siły, ale same nie ciągną
  }
  limit() { let h = 1e9; const B = this.B; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const M = this.G * (B[i].m + B[j].m); if (!M) continue; const p = B[i].x, q = B[j].x, r = this.dist(i, j, p[0] - q[0], p[1] - q[1], p[2] - q[2]); h = Math.min(h, Math.sqrt(r * r * r / M)); } return h * .06; }
  step(h) {
    const { B, x0, v0, x1, v1, a1, a2, a3, a4, v2, v3, v4 } = this, n = B.length * 3;
    for (let i = 0; i < n; i++) { x0[i] = B[i / 3 | 0].x[i % 3]; v0[i] = B[i / 3 | 0].v[i % 3]; }
    this.acc(x0, v0, a1); for (let i = 0; i < n; i++) { x1[i] = x0[i] + v0[i] * h / 2; v2[i] = v0[i] + a1[i] * h / 2; }
    this.acc(x1, v2, a2); for (let i = 0; i < n; i++) { x1[i] = x0[i] + v2[i] * h / 2; v3[i] = v0[i] + a2[i] * h / 2; }
    this.acc(x1, v3, a3); for (let i = 0; i < n; i++) { x1[i] = x0[i] + v3[i] * h; v4[i] = v0[i] + a3[i] * h; }
    this.acc(x1, v4, a4); for (let i = 0; i < n; i++) { const b = B[i / 3 | 0]; if (b.fix) continue; b.x[i % 3] = x0[i] + h / 6 * (v0[i] + 2 * v2[i] + 2 * v3[i] + v4[i]); b.v[i % 3] = v0[i] + h / 6 * (a1[i] + 2 * a2[i] + 2 * a3[i] + a4[i]); }
  }
  /* Prędkości startowe: ciała łączą się w pary od najciaśniej związanej (najkrótszy obieg) i każda para krąży wokół wspólnego środka masy.
     up: normalna płaszczyzny orbit. ecc(ciało): mimośród, start w najdalszym punkcie. Zwraca obiegi [{T, d, M}] dla G = 1. */
  start(up, ecc = () => .12, G = 1) {
    let C = this.B.map((b, i) => ({ m: Math.max(b.m, 1e-30), x: [...b.x], l: [i], b })); for (const b of this.B) b.v = [0, 0, 0]; const out = [];
    while (C.length > 1) {
      let best = null; for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const d = Math.hypot(...C[i].x.map((x, k) => x - C[j].x[k])), T = Math.sqrt(d ** 3 / (C[i].m + C[j].m)); if (!best || T < best.T) best = { T, d, i, j }; }
      let P = C[best.i], S = C[best.j]; if (S.m > P.m) [P, S] = [S, P]; const M = P.m + S.m, D = S.x.map((x, k) => x - P.x[k]), d = Math.max(best.d, 1e-4), e = ecc(S.b), t = [up[1] * D[2] - up[2] * D[1], up[2] * D[0] - up[0] * D[2], up[0] * D[1] - up[1] * D[0]], L = Math.hypot(...t) || 1, v = Math.sqrt(G * M / d * (1 - e) * (G === 1 ? 1 : Math.max(.4, 1 - (3 - P.m * S.m / M ** 2) * G * M / (this.c2 * d)))); // prędkość kołowa z poprawką 1PN
      for (const i of S.l) t.forEach((x, k) => this.B[i].v[k] += x / L * v * P.m / M); for (const i of P.l) t.forEach((x, k) => this.B[i].v[k] -= x / L * v * S.m / M);
      out.push({ T: best.T * TAU / (1 + e) ** 1.5, d, M }); C = C.filter(c => c !== P && c !== S); C.push({ m: M, x: P.x.map((x, k) => (x * P.m + S.x[k] * S.m) / M), l: [...P.l, ...S.l], b: P.b });
    }
    return out;
  }
}
