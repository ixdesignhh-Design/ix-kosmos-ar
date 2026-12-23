// Obiekty spoza Układu Słonecznego: tekstury egzoplanet, mgławice (objętość 3D) i gwiazdozbiory.
import * as THREE from 'three';
import { T, LOC } from './lang.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// szybki szum na siatce 32³
const L = new Float32Array(32768); { let s = 7; for (let i = 0; i < 32768; i++) { s = (s * 16807) % 2147483647; L[i] = s / 2147483647; } }
function vn(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z);
  const a = X & 31, b = a + 1 & 31, c = (Y & 31) << 5, d = (Y + 1 & 31) << 5, e = (Z & 31) << 10, f = (Z + 1 & 31) << 10;
  const p = (L[a | c | e] * (1 - x) + L[b | c | e] * x) * (1 - y) + (L[a | d | e] * (1 - x) + L[b | d | e] * x) * y, q = (L[a | c | f] * (1 - x) + L[b | c | f] * x) * (1 - y) + (L[a | d | f] * (1 - x) + L[b | d | f] * x) * y;
  return p * (1 - z) + q * z;
}
const fbm = (x, y, z, n = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += vn(x, y, z) * a; t += a; a *= .5; x = x * 2.03 + 5; y = y * 2.03 + 9; z = z * 2.03 + 3; } return s / t; };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* Mapa powierzchni policzona ze szumu (nie mamy zdjęć żadnej z tych planet) */
export function planetCanvas(g) {
  const W = 640, H = 320, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), D = im.data, s = g.s * 3.7;
  for (let j = 0; j < H; j++) { const la = (.5 - (j + .5) / H) * Math.PI, Y = Math.sin(la), R = Math.cos(la);
    for (let i = 0; i < W; i++) { const lo = i / W * 6.28318, X = Math.cos(lo) * R, Z = Math.sin(lo) * R; let col;
      if (g.t === 'terra') { const h = fbm(X * 1.7 + s + 9, Y * 1.7 + s + 9, Z * 1.7 + 9, 6) + (fbm(X * 5 + 40, Y * 5 + s, Z * 5 + 40, 3) - .5) * .16, d = h - g.lvl;
        col = d < 0 ? mix3(g.sea.map(v => v * .55), g.sea.map(v => Math.min(255, v * 1.35)), ss(-.16, 0, d)) : mix3(g.land, g.hi, ss(.02, .14, d + (vn(X * 20 + 50, Y * 20 + 50, Z * 20 + 50) - .5) * .06));
        const ic = ss(g.ice - .04, g.ice + .05, Math.abs(Y) + (fbm(X * 4 + 30, Y * 4 + 30, Z * 4 + s, 4) - .5) * .35); col = mix3(col, [228, 238, 246], ic); }
      else if (g.t === 'gas') { const w = (fbm(X * 3 + s, Y * 7 + 20, Z * 3 + 20, 5) - .5) * g.turb, t = (Y * g.n * .5 + w * 1.7 + 40 + vn(Y * 13 + s, 3, 3)) % 4, k = Math.floor(t), f = ss(.25, .75, t - k);
        const e = .84 + .32 * fbm(X * 4 + 30, Y * 34 + 60 + w * 8, Z * 4 + 30, 4); col = mix3(g.c[k & 3], g.c[(k + 1) & 3], f).map(v => v * e); }
      else { const n = fbm(X * 3 + 20, Y * 3 + 20, Z * 3 + 20, 6), r = 1 - Math.abs(fbm(X * 4 + 50, Y * 4 + 50, Z * 4 + 50, 5) * 2 - 1) * 7, hot = Math.max(ss(.35, 1, r), ss(.54, .64, n)); col = mix3([28 + n * 40, 18 + n * 22, 18 + n * 18], mix3([255, 70, 8], [255, 205, 90], ss(.6, 1, hot)), hot); }
      const o = (j * W + i) * 4; D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255; } }
  x.putImageData(im, 0, 0); return c;
}

/* ---------- mgławice ---------- */
// Każda funkcja zwraca świecenie [r,g,b] i pył a w punkcie kuli o promieniu 1.
const SHAPES = {
  orionneb(x, y, z, r) {
    const n = fbm(x * 2.2 + 9, y * 2.2 + 9, z * 2.2 + 9, 5), f = fbm(x * 5 + 20, y * 5 + 20, z * 5 + 20, 4), d = Math.hypot(x - .05, y - .05, z + .1), wall = ss(.2, .75, n * 1.5 - r * .55 + .1) * ss(.98, .45, r), rim = Math.exp(-Math.pow((d - .38 - (f - .5) * .5) / .13, 2));
    const e = wall * (.35 + f) * (.5 + 1.6 * Math.exp(-d * 3)), t = ss(.15, .75, d + (n - .5) * .5), c = mix3([1.25, 1, 1.02], mix3([1.15, .32, .5], [.42, .3, .95], ss(.4, .8, d + f * .2)), t);
    return [c[0] * (e + rim * .5 * n), c[1] * (e + rim * .3 * n), c[2] * (e + rim * .4 * n), ss(.56, .74, fbm(x * 3 + 50, y * 3 + 3, z * 3 + 7, 4)) * ss(.95, .6, r) * .8 + e * .15];
  },
  crab(x, y, z, r) {
    const q = Math.hypot(x / .95, y / .68, z / .7), n = fbm(x * 3 + 9, y * 3 + 9, z * 3 + 9, 4), rid = 1 - Math.abs(fbm(x * 4.2 + 30 + n, y * 4.2 + 30, z * 4.2 + 30 + n, 4) * 2 - 1) * 6.5, sh = Math.exp(-Math.pow((q - .74 - (n - .5) * .35) / .2, 2)), fil = ss(.25, .95, rid) * (sh + .25 * ss(.95, .3, q)), core = ss(.85, .1, q) * (.35 + n * .7);
    const c = mix3([1.3, .42, .14], [.45, .95, .6], ss(.42, .6, fbm(x * 2 + 70, y * 2, z * 2 + 4, 3))); return [c[0] * fil * 1.5 + core * .28, c[1] * fil * 1.5 + core * .5, c[2] * fil * 1.5 + core * .95, fil * .35];
  },
  ringneb(x, y, z) {
    const h = Math.hypot(x, y * 1.18), n = fbm(x * 5 + 9, y * 5 + 9, z * 5 + 9, 4), R = Math.hypot(h - .52, z * .62), t = Math.exp(-Math.pow(R / (.15 + n * .06), 2)) * (.55 + n * .9), k = ss(.38, .7, h + (n - .5) * .1), c = mix3([.2, .75, .95], mix3([.75, 1, .55], [1.25, .3, .14], ss(.45, 1, k)), ss(0, .5, k)), i = ss(.5, .1, h) * ss(.5, 0, Math.abs(z)) * .16, o = Math.exp(-Math.pow((Math.hypot(h, z) - .82) / .07, 2)) * n * .22;
    return [c[0] * t * 1.3 + i * .25 + o, c[1] * t * 1.3 + i * .6 + o * .2, c[2] * t * 1.3 + i + o * .2, t * .2];
  },
  helix(x, y, z) {
    const a = Math.atan2(y, x), h = Math.hypot(x, y), n = fbm(x * 4 + 9, y * 4 + 9, z * 4 + 9, 4), rays = vn(Math.cos(a) * 14 + 20, Math.sin(a) * 14 + 20, h * 3), R1 = Math.hypot(h - .5, z * .8 - Math.sin(a) * .1), R2 = Math.hypot(h - .7, z * .8 + Math.sin(a + .6) * .13), t = Math.exp(-Math.pow(R1 / .14, 2)) + .75 * Math.exp(-Math.pow(R2 / .1, 2)), k = ss(.36, .66, h), e = t * (.35 + rays * .8 + n * .3), i = ss(.52, .15, h) * ss(.4, 0, Math.abs(z)) * .22;
    const c = mix3([.3, .95, .95], [1.3, .34, .16], k); return [c[0] * e + i * .15, c[1] * e + i * .65, c[2] * e + i, t * .2 * rays];
  },
  pillars(x, y, z, r) {
    const n = fbm(x * 3 + 9, y * 3 + 9, z * 3 + 9, 5), P = [[-.36, .72, .2, 0], [.04, .4, .16, .1], [.36, .16, .13, -.08]]; let d = 0, rim = 0;
    for (const [px, top, w, pz] of P) { const wy = (y + .9), cx = px + Math.sin(y * 3 + px * 9) * .05, rad = w * (.72 + .3 * ss(top, -.8, y)) + (n - .5) * .2, q = Math.hypot(x - cx, z - pz) - rad, cap = y - top + (n - .5) * .25, s = Math.max(q, cap); if (wy > 0) { d = Math.max(d, ss(.03, -.05, s)); rim = Math.max(rim, Math.exp(-Math.pow(s / .035, 2)) * (.4 + .8 * ss(-.7, .6, y))); } }
    const bg = ss(.95, .4, r) * (.25 + fbm(x * 1.6 + 40, y * 1.6 + 40, z * 1.6 + 40, 4) * .5), k = ss(-.7, .7, y); return [bg * (.22 + .4 * (1 - k)) + rim * 1.25 + d * .13, bg * (.42 + .14 * k) + rim * .72 + d * .07, bg * (.4 + .3 * k) + rim * .4 + d * .035, d * 2.6 + rim * .4];
  },
  butterfly(x, y, z) {
    const u = Math.abs(x), h = Math.hypot(y, z), n = fbm(x * 3.4 + 9, y * 3.4 + 9, z * 3.4 + 9, 5), w = .07 + .62 * Math.pow(u, .75) + (n - .5) * .24 * (u + .2), wall = Math.exp(-Math.pow((h - w) / (.05 + u * .1), 2)), ins = ss(w, w * .3, h), f = ss(.96, .55, Math.hypot(x, y, z)), rid = .5 + 1.3 * ss(.45, .7, fbm(x * 9 + 40, y * 9 + 4, z * 9 + 4, 3)), hot = Math.exp(-u * 5);
    const c = mix3([1.15, 1.05, 1.15], mix3([1.25, .62, .34], [1, .24, .2], ss(.35, .85, u)), ss(.05, .35, u)), e = (wall * rid + ins * .2 * n) * f * (.8 + hot * 1.3), dust = Math.exp(-Math.pow(u / .05, 2)) * ss(.42, .25, h) * 1.6; return [c[0] * e, c[1] * e, c[2] * e, dust + wall * .15 * f];
  },
};
const NST = { orionneb: [[.02, .05, -.05, 1.5, .8, .88, 1], [.07, .03, -.02, 1.1, .8, .88, 1], [.04, .1, 0, 1.1, .8, .88, 1], [.09, .09, -.06, .9, .8, .88, 1]], crab: [[0, 0, 0, 1.2, .8, .9, 1]], ringneb: [[0, 0, 0, 1, .85, .92, 1]], helix: [[0, 0, 0, 1, .85, .92, 1]], butterfly: [[0, .01, 0, .8, 1, .95, .9]], pillars: [[-.34, .6, .2, .9, 1, .6, .4], [.08, .3, .24, .8, 1, .65, .4]] };
const vols = {};
function volume(id) {
  if (vols[id]) return vols[id]; const N = 72, D = new Uint8Array(N * N * N * 4), f = SHAPES[id]; let o = 0;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) { const x = (i + .5) / N * 2 - 1, y = (j + .5) / N * 2 - 1, z = (k + .5) / N * 2 - 1, r = Math.hypot(x, y, z); if (r > 1) continue; const e = ss(1, .8, r), v = f(x, y, z, r); for (let c = 0; c < 4; c++) D[o + c] = clamp(v[c] * e * (c < 3 ? 150 : 90), 0, 255); }
  const t = new THREE.Data3DTexture(D, N, N, N); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return vols[id] = t;
}
const PRE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const BALL = new THREE.SphereGeometry(1, 32, 20);
export function starSprites(P, S, C, uT) { // iskrzące punkty z promieniami; rozmiar w jednostkach obiektu
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = S.length;
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P), 3)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(S), 1)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(C), 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PRE, uniforms: { uT }, vertexShader: 'attribute vec3 aP,aC;attribute float aS;uniform float uT;varying vec2 v;varying vec3 vC;void main(){v=position.xy;float k=length(modelMatrix[0].xyz);vC=aC*(.88+.12*sin(uT*(2.+fract(aP.x*7.)*3.)+aP.y*40.));vec4 c=modelViewMatrix*vec4(aP,1.);c.xy+=v*aS*k;gl_Position=projectionMatrix*c;}',
    fragmentShader: 'varying vec2 v;varying vec3 vC;void main(){float r=length(v),f=smoothstep(1.,.5,r);float a=exp(-r*r*90.)*1.4+exp(-r*7.)*.55+(exp(-abs(v.x)*60.)*exp(-abs(v.y)*5.)+exp(-abs(v.y)*60.)*exp(-abs(v.x)*5.))*.4;a=clamp(a*f,0.,1.);gl_FragColor=vec4(mix(vC,vec3(1.),smoothstep(.55,1.,a))*a,a*.7);}' }));
  m.frustumCulled = false; m.renderOrder = 4; return m;
}
export function nebula(b, uT) {
  const fade = { value: 1 }, g = new THREE.Group(), cam = new THREE.Vector3(), inv = new THREE.Matrix4();
  const m = new THREE.Mesh(BALL, new THREE.ShaderMaterial({ ...PRE, side: THREE.BackSide, uniforms: { uV: { value: volume(b.id) }, uCam: { value: cam }, uT, uA: fade },
    vertexShader: 'varying vec3 vL;varying vec4 vC;void main(){vL=position*1.02;vC=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position*1.02,1.);}',
    fragmentShader: `precision highp sampler3D;varying vec3 vL;varying vec4 vC;uniform sampler3D uV;uniform vec3 uCam;uniform float uT,uA;
    void main(){vec3 d=normalize(vL-uCam);float b=dot(uCam,d),D=b*b-dot(uCam,uCam)+1.;if(D<=0.)discard;D=sqrt(D);float t0=max(-b-D,0.),t1=-b+D;if(t1<=t0)discard;
     const int N=34;float st=2./float(N),t=t0+st*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec3 c=vec3(0.);float a=1.;
     for(int i=0;i<N+4;i++){if(t>t1||a<.03)break;vec3 p=uCam+d*t;p+=.012*sin(p.zxy*9.+uT*vec3(.31,.27,.23));vec4 s=texture(uV,p*.5+.5);vec3 e=s.rgb*s.rgb*1.5+s.rgb*.16;c+=a*e*st*5.2;a*=exp(-(s.a*5.5+dot(e,vec3(.5)))*st*2.4);t+=st;}
     c=1.-exp(-c*1.25);float al=clamp(max(1.-a,max(c.r,max(c.g,c.b))*.75),0.,1.)*uA;c*=uA;gl_FragColor=vec4(c,al);gl_FragDepth=vC.w>.02?clamp(vC.z/vC.w*.5+.5,0.,.99999):0.;}` }));
  m.frustumCulled = false; m.renderOrder = -2; m.onBeforeRender = (r, s, c) => { inv.copy(m.matrixWorld).invert(); cam.setFromMatrixPosition(c.matrixWorld).applyMatrix4(inv); };
  const st = NST[b.id], ex = []; for (let i = 0; i < 26; i++) { const h = n => L[(i * 37 + n * 911 + b.id.length * 131) % 32768], z = h(1) * 2 - 1, a = h(2) * 6.28, q = Math.sqrt(1 - z * z) * .85 * Math.cbrt(h(3)); ex.push([Math.cos(a) * q, z * .8, Math.sin(a) * q, .25 + h(4) * .3, .85, .9, 1]); }
  const all = [...st, ...ex], pts = starSprites(all.flatMap(s => s.slice(0, 3)), all.map(s => s[3] * .11), all.flatMap(s => s.slice(4)), uT); pts.renderOrder = -1;
  g.add(m, pts); if (b.id === 'ringneb') g.rotation.x = -.35; g.userData = { b, ball: m, fade, pts, tick() {} }; return g;
}
export function constellation(b, uT) {
  const g = new THREE.Group(), n = b.stars.length, D = Math.PI / 180, v = b.stars.map(s => { const a = s[1] * 15 * D, d = s[2] * D; return new THREE.Vector3(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)); });
  const c = v.reduce((s, q) => s.add(q), new THREE.Vector3()).normalize(), E = new THREE.Vector3(-c.y, c.x, 0).normalize(), Nn = c.clone().cross(E); // wschód jest po lewej, jak na niebie
  const lg = b.stars.map(s => Math.log(s[3])), lo = Math.min(...lg), hi = Math.max(...lg), P = v.map((q, i) => new THREE.Vector3(-q.dot(E) / q.dot(c), q.dot(Nn) / q.dot(c), 0)), box = new THREE.Box3().setFromPoints(P), mid = box.getCenter(new THREE.Vector3()), k = 1 / Math.max(box.max.x - mid.x, box.max.y - mid.y);
  P.forEach((p, i) => { p.sub(mid).multiplyScalar(k); p.z = .7 - 1.5 * (lg[i] - lo) / Math.max(hi - lo, .2); });
  const ln = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(b.lines.map(i => P[i])), new THREE.LineBasicMaterial({ color: '#8fb4ff', transparent: true, opacity: .55, depthWrite: false })); ln.renderOrder = -1; ln.frustumCulled = false;
  const sp = starSprites(P.flatMap(p => p.toArray()), b.stars.map(s => .36 - s[4] * .055), b.stars.flatMap(s => s[5]), uT);
  const stars = b.stars.map((s, i) => { const o = new THREE.Object3D(); o.position.copy(P[i]); g.add(o); return { name: s[0], sub: s[3].toLocaleString(LOC) + T(' lat św.', ' Lj.', ' ly'), g: o, key: THREE.MathUtils.generateUUID() }; });
  g.add(ln, sp); g.userData = { b, ball: sp, stars, tick() {} }; return g;
}
