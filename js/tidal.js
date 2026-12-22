// Rozrywanie pływowe: ciała pękają na odłamki i pył, a każdy kawałek liczy własny tor
// w polu czarnej dziury (potencjał Paczyńskiego-Wiity, który naśladuje horyzont zdarzeń).
import * as THREE from 'three';
import { tex, shared } from './bodies.js';
import { NOISE } from './glsl.js';

const V3 = THREE.Vector3, NS = 64, MAXD = 9000;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const seeds = Array.from({ length: NS }, (_, i) => {
  const y = 1 - 2 * (i + .5) / NS, a = i * 2.39996 + Math.sin(i * 12.9) * .35, r = Math.sqrt(1 - y * y);
  return new V3(Math.cos(a) * r, y + Math.sin(i * 7.7) * .06, Math.sin(a) * r).normalize();
});

/* Kula pocięta na 64 grube kawałki skorupy */
let shardGeo;
function shards() {
  if (shardGeo) return shardGeo;
  const src = new THREE.IcosahedronGeometry(1, 8).attributes.position, P = [], C = [], K = [], I = [], IN = .5;
  const key = v => `${Math.round(v.x * 4e3)},${Math.round(v.y * 4e3)},${Math.round(v.z * 4e3)}`, edges = new Map(), tris = [];
  for (let i = 0; i < src.count; i += 3) {
    const v = [0, 1, 2].map(k => new V3().fromBufferAttribute(src, i + k)), m = v[0].clone().add(v[1]).add(v[2]).normalize();
    let id = 0, best = -2; seeds.forEach((s, j) => { const d = s.dot(m); if (d > best) { best = d; id = j; } });
    tris.push([v, id]); for (let k = 0; k < 3; k++) edges.set(key(v[k]) + '|' + key(v[(k + 1) % 3]), id);
  }
  const put = (v, s, id, kind) => { P.push(v.x * s, v.y * s, v.z * s); const c = seeds[id]; C.push(c.x * .78, c.y * .78, c.z * .78); K.push(kind); I.push(id); };
  for (const [v, id] of tris) {
    v.forEach(q => put(q, 1, id, 0)); [v[2], v[1], v[0]].forEach(q => put(q, IN, id, 1));
    for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3];
      if (edges.get(key(b) + '|' + key(a)) !== id) { put(a, 1, id, 1); put(a, IN, id, 1); put(b, 1, id, 1); put(b, 1, id, 1); put(a, IN, id, 1); put(b, IN, id, 1); } }
  }
  const g = shardGeo = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
  g.setAttribute('position', F(P, 3)); g.setAttribute('aC', F(C, 3)); g.setAttribute('aK', F(K, 1)); g.setAttribute('aI', F(I, 1)); return g;
}
const CEN = seeds.map(s => s.clone().multiplyScalar(.78));

const SH_VS = `attribute vec3 aC;attribute float aK,aI;uniform vec4 uP[${NS}];uniform float uF[${NS}];uniform mat3 uQ,uSt;uniform vec3 uHole;uniform float uRad,uHR;
varying vec3 vU,vW,vO;varying float vK,vHeat,vFr;
mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
void main(){int i=int(aI+.5);vec4 p=uP[i];float f=uF[i];vec3 l=uQ*(position-aC)*uRad*p.w;
 if(f>0.){l=rot(normalize(aC.zxy+.01),f*(1.2+2.*fract(aI*.618)))*l;vec3 e=uHole-p.xyz;float d=length(e);e/=d;
  float k=min(pow(uHR*1.7/d,2.),2.2);l=l*(1.-.22*min(k,1.5))+e*dot(e,l)*k;}
 else l=uSt*l;
 vU=normalize(position);vO=position;vK=aK;vFr=clamp(f*1.2,0.,1.);vec3 w=p.xyz+l;vW=w;
 vHeat=clamp(pow(uHR*2.1/max(distance(w,uHole),uHR*.5),2.),0.,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const SH_FS = `varying vec3 vU,vW,vO;varying float vK,vHeat,vFr;uniform sampler2D uMap;uniform vec3 uSun,uTint;uniform float uT,uStress,uEmis;${NOISE}
void main(){vec3 u=normalize(vU);vec2 a=vec2(atan(u.z,-u.x)*.15915494,asin(clamp(u.y,-1.,1.))*.31830989+.5),b=vec2(fract(a.x),a.y);
 vec2 uv=fwidth(a.x)<fwidth(b.x)?a:b;vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));vec3 V=normalize(cameraPosition-vW);if(dot(N,V)<0.)N=-N;
 float nl=max(dot(N,normalize(uSun-vW)),0.);vec3 m=texture2D(uMap,uv).rgb*uTint;
 vec3 crust=mix(pow(pow(m,vec3(2.2))*(nl*1.4+.16),vec3(.4545)),m*vec3(1.25,1.1,.8)+vec3(.15,.05,0.),uEmis);
 float n=fbm(vO*7.+uT*.15);vec3 lava=mix(vec3(.5,.09,.01),vec3(1.,.55,.1),smoothstep(.25,.65,n));lava=mix(lava,vec3(1.,.9,.6),smoothstep(.62,.85,n));
 float cool=mix(1.,.42,vFr*(1.-vHeat)*(1.-uEmis));
 vec3 c=vK>.5?lava*cool:crust;
 float vein=smoothstep(.035,.0,abs(fbm(vU*4.3)-.47))*uStress*(vK<.5?1.:0.);c+=vec3(1.,.42,.06)*vein;
 c=mix(c,mix(vec3(1.,.42,.06),vec3(1.,.9,.65),vHeat)*(.6+n*.7),vHeat*.8);
 gl_FragColor=vec4(c,1.);}`;

/* Pył: smugi wzdłuż prędkości. Dwa przebiegi: za dziurą (soczewkowany) i przed nią. */
function dustMesh() {
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = 0;
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXD * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  g.setAttribute('aP', A(3)); g.setAttribute('aV', A(3)); g.setAttribute('aCol', A(4));
  const u = { uHole: { value: new V3() }, uAsp: { value: 1 } };
  const mk = side => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...u, uSide: { value: side } }, vertexShader: `attribute vec3 aP,aV;attribute vec4 aCol;uniform vec3 uHole;uniform float uAsp,uSide;varying vec2 vQ;varying vec3 vC;
    void main(){mat4 M=projectionMatrix*viewMatrix;vec4 p=M*vec4(aP,1.),q=M*vec4(aP-aV*.035,1.);float hz=(M*vec4(uHole,1.)).w;
     if(aCol.a<=0.||p.w<.05||q.w<.05||(p.w-hz)*uSide<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
     vec2 a=p.xy/p.w,b=q.xy/q.w,d=(a-b)*vec2(uAsp,1.);float l=length(d);d=l>1e-5?d/l:vec2(1.,0.);
     float w=clamp(aCol.a*projectionMatrix[1][1]/p.w,.0011,.02);vec2 n=vec2(-d.y,d.x)*w*position.y,e=d*w*(position.x*2.-1.);
     vQ=vec2(position.x*2.-1.,position.y);vC=aCol.rgb;gl_Position=vec4((mix(b,a,position.x)+(n+e)/vec2(uAsp,1.))*p.w,p.zw);}`,
    fragmentShader: `varying vec2 vQ;varying vec3 vC;void main(){float a=(1.-vQ.y*vQ.y)*(1.-vQ.x*vQ.x*vQ.x*vQ.x)*.9;gl_FragColor=vec4(vC*a,a*.8);}` }));
    m.frustumCulled = false; m.renderOrder = side > 0 ? -1 : 5; return m; };
  return { g, u, meshes: [mk(1), mk(-1)] };
}

const pix = {};
function colours(name) { // mała kopia tekstury: pył ma barwy planety, z której pochodzi
  if (pix[name]) return pix[name]; const im = tex(name).image; if (!im?.width) return null;
  const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 64, 32); return pix[name] = x.getImageData(0, 0, 64, 32).data;
}

export class Tidal {
  constructor(scene) { this.scene = scene; this.bodies = []; this.dust = dustMesh(); scene.add(...this.dust.meshes); this.n = 0; this.reset();
    this.p = new Float32Array(MAXD * 3); this.v = new Float32Array(MAXD * 3); this.s = new Float32Array(MAXD); this.st = new Uint8Array(MAXD); this.own = []; this.home = new Float32Array(MAXD * 3); this.thr = new Float32Array(MAXD); this.c = new Float32Array(MAXD * 3); }
  reset() { for (const b of this.bodies) this.drop(b); this.bodies = []; this.n = 0; this.t = 0; this.eaten = 0; this.running = false; this.feed = 0; this.dust.g.instanceCount = 0; this.dust.meshes.forEach(m => m.visible = false); }
  drop(b) { this.scene.remove(b.mesh, b.core); b.mesh.material.dispose(); b.core.material.dispose(); }

  /* items: {node (kula), r (promień [m]), tex, tint, emis, ring, parent, sunU}; hole: {pos, R, n} */
  start(items, hole) {
    this.hole = hole; this.rs = hole.R / 2.6; this.far = .9 * hole.R / .17; this.GM = .5 * hole.R / .17 * Math.max(hole.R / .17, .5); this.t = 0; this.running = true; this.eaten = 0;
    for (const b of this.bodies) this.drop(b); this.bodies = []; this.n = 0; this.own = [];
    const big = items.reduce((a, i) => a + (i.moon ? .3 : 1), 0), per = Math.min(1500, MAXD / big);
    for (const it of items) this.add(it, Math.floor(per * (it.moon ? .3 : 1)));
    this.total = this.n + this.bodies.length * NS; this.dust.g.instanceCount = this.n; this.dust.u.uHole.value.copy(hole.pos); this.dust.meshes.forEach(m => m.visible = true);
  }
  add(it, nd) {
    const pos = it.node.getWorldPosition(new V3()), q = it.node.getWorldQuaternion(new THREE.Quaternion());
    const b = { it, pos, q, vel: new V3(), r: it.r, stress: 0, rel: null, stage: 0, released: 0, sp: [], sv: [], ss: new Float32Array(NS).fill(1), sf: new Float32Array(NS), sth: new Float32Array(NS), i0: this.n, axis: new V3(0, 1, 0).applyQuaternion(q) };
    for (let i = 0; i < NS; i++) { b.sp.push(new V3()); b.sv.push(new V3()); b.sth[i] = Math.random(); }
    const u = { uP: { value: Array.from({ length: NS }, () => new THREE.Vector4()) }, uF: { value: b.sf }, uQ: { value: new THREE.Matrix3() }, uSt: { value: new THREE.Matrix3() }, uHole: { value: this.hole.pos }, uHR: { value: this.hole.R }, uRad: { value: b.r },
      uMap: { value: tex(it.tex) }, uTint: { value: new THREE.Color(...(it.tint || [1, 1, 1])) }, uSun: it.sunU || { value: new V3(-3, 4, 4) }, uT: shared.uT, uStress: { value: 0 }, uEmis: { value: it.emis ? 1 : 0 } };
    b.u = u; b.mesh = new THREE.Mesh(shards(), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: SH_VS, fragmentShader: SH_FS })); b.mesh.frustumCulled = false;
    b.core = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 6), new THREE.ShaderMaterial({ uniforms: { uT: shared.uT }, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform float uT;${NOISE}void main(){float n=fbm(v*9.+uT*.4);gl_FragColor=vec4(mix(vec3(1.,.4,.05),vec3(1.,.93,.7),smoothstep(.3,.7,n)),1.);}` }));
    this.scene.add(b.mesh, b.core); this.bodies.push(b); it.b = b;
    // pył: część z objętości, część z pierścieni
    const img = colours(it.tex), d = new V3(), t = it.tint || [1, 1, 1], ringN = it.ring === 1 ? nd * .4 : it.ring ? nd * .12 : 0;
    for (let k = 0; k < nd && this.n < MAXD; k++) {
      const i = this.n++, ring = k < ringN; this.own.push(b);
      if (ring) { const a = Math.random() * 6.283, r = it.ring === 1 ? 1.27 + Math.random() * .98 : 1.62 + Math.random() * .37; d.set(Math.cos(a) * r, 0, Math.sin(a) * r); this.thr[i] = -.25 - Math.random() * .2; this.c.set([.86, .77, .6], i * 3); }
      else { d.randomDirection(); const y = clamp(Math.floor((.5 - Math.asin(d.y) / Math.PI) * 32), 0, 31), x = Math.floor(((Math.atan2(d.z, -d.x) / 6.2832 + 1) % 1) * 64) % 64, j = (y * 64 + x) * 4;
        const hot = Math.random() < .3, k = 1.25 / 255; img && !hot ? this.c.set([img[j] * k * t[0], img[j + 1] * k * t[1], img[j + 2] * k * t[2]], i * 3) : this.c.set([1, .5, .12], i * 3);
        d.multiplyScalar(.6 + .42 * Math.cbrt(Math.random())); this.thr[i] = Math.random(); }
      this.home.set([d.x, d.y, d.z], i * 3); this.st[i] = 0; this.s[i] = (.0011 + .0028 * Math.random() ** 3) * clamp(b.r / .12, .45, 1.6);
    }
  }
  begin(b) { // prędkość początkowa: ponad połowa prędkości orbitalnej
    const d = b.pos.clone().sub(this.hole.pos), r = Math.max(d.length(), 1e-3), tan = d.clone().cross(this.hole.n); if (tan.lengthSq() < 1e-6) tan.set(1, 0, 0);
    b.vel.copy(tan.normalize()).multiplyScalar(.58 * Math.sqrt(this.acc(r) * r));
  }
  acc(r) { return this.GM / Math.max(r - this.rs, this.rs * .8) ** 2 * Math.max(1, (r / this.far) ** 2.2) * Math.min(1, this.t / 1.2 + .05); }

  step(dt) {
    const H = this.hole, hx = H.pos.x, hy = H.pos.y, hz = H.pos.z, n = H.n, R = H.R, kill = R * .62; this.t += dt;
    for (const b of this.bodies) {
      if (b.stage === 3) continue; const par = b.it.parent?.b;
      if (par && b.stage === 0) { // księżyc trzyma się planety, dopóki dziura jej nie napręży
        b.rel ??= b.pos.clone().sub(par.pos); const w = 1.1; b.rel.applyAxisAngle(par.axis, w * dt); b.pos.copy(par.pos).add(b.rel); b.vel.copy(par.axis).cross(b.rel).multiplyScalar(w).add(par.vel);
        if (par.stress > .3 || par.stage > 1) b.stage = 1;
      } else { if (b.stage === 0) { this.begin(b); b.stage = 1; }
        const d = b.pos.clone().sub(H.pos), r = d.length(); 
        // całe ciało schodzi po spirali: tarcie i fale zabierają mu energię orbitalną
        const vc = Math.sqrt(this.acc(r) * r); tc.copy(d).cross(n).normalize().multiplyScalar(vc * .8).addScaledVector(d, -vc * .36 * clamp((r - R * 1.9 - b.r * .5) / (R * 1.6), .08, 1) / r);
        b.vel.lerp(tc, Math.min(1, 2.2 * dt)); b.pos.addScaledVector(b.vel, dt); }
      const e = H.pos.clone().sub(b.pos), r = e.length(); e.divideScalar(r); b.e = e; b.dist = r;
      const roche = R * 2.4 + b.r * 1.3; if (b.stage === 1) b.stress += Math.min((roche / r) ** 3, 2.2) * .8 * dt * Math.min(1, this.t / 1.5); if (r < R * 1.35) b.stress += 3 * dt;
      b.q.premultiply(tq.setFromAxisAngle(b.axis, .5 * dt));
      // rozciąganie w stronę dziury
      b.k = .55 * clamp(b.stress, 0, 1.3) ** 2;
      let left = 0; const near = b.stress - .75;
      for (let i = 0; i < NS; i++) if (!b.sf[i]) {
        tv.copy(CEN[i]).applyQuaternion(b.q); const c = tv.dot(e) / .78;
        this.stretch(tv.multiplyScalar(b.r * (1 + .1 * clamp(b.stress, 0, 1))), e, b.k); b.sp[i].copy(b.pos).add(tv);
        if (near > .5 * (1 - c) * .75 + b.sth[i] * .16) { b.sf[i] = 1e-3; b.sv[i].copy(b.vel).addScaledVector(tv, (.5 + b.sth[i] * .8) / b.r * Math.min(b.r, .12)); b.released++; } else left++;
      }
      b.left = left / NS; if (!left && b.stress > 1.8) b.stage = 3;
    }
    for (const b of this.bodies) for (let i = 0; i < NS; i++) if (b.sf[i] && b.ss[i] > 0) {
      const p = b.sp[i], v = b.sv[i]; b.sf[i] += dt; const r = this.fly(p, v, dt, n, .5 + b.sth[i] * .5);
      b.ss[i] -= dt * (.035 + .3 * clamp(R * 2 / r - .6, 0, 1)); if (r < kill || b.ss[i] < .03) { b.ss[i] = 0; this.eaten++; this.feed += r < R * 1.6 ? .02 : .004; }
    }
    const P = this.p, V = this.v;
    for (let i = 0; i < this.n; i++) {
      const j = i * 3, st = this.st[i]; if (st === 2) continue;
      if (st === 0) { const b = this.own[i]; if (!b.e) continue;
        tv.set(this.home[j], this.home[j + 1], this.home[j + 2]).applyQuaternion(b.q); const l = tv.length(), c = tv.dot(b.e) / l;
        if (b.stress - .75 > .5 * (1 - c) * .75 + this.thr[i] * .3 || b.stage === 3) {
          this.stretch(tv.multiplyScalar(b.r), b.e, b.k || 0); P[j] = b.pos.x + tv.x; P[j + 1] = b.pos.y + tv.y; P[j + 2] = b.pos.z + tv.z;
          const f = .35 * Math.min(1, .12 / b.r), g = () => (Math.random() - .5) * .16; V[j] = b.vel.x + tv.x * f + g(); V[j + 1] = b.vel.y + tv.y * f + g(); V[j + 2] = b.vel.z + tv.z * f + g(); this.st[i] = 1; }
        continue; }
      ta.set(P[j], P[j + 1], P[j + 2]); tb.set(V[j], V[j + 1], V[j + 2]); const r = this.fly(ta, tb, dt, n, .45 + (i % 17) / 17 * .9);
      P[j] = ta.x; P[j + 1] = ta.y; P[j + 2] = ta.z; V[j] = tb.x; V[j + 1] = tb.y; V[j + 2] = tb.z;
      if (r < kill || (this.t > 50 && Math.random() < .02)) { this.st[i] = 2; this.eaten++; this.feed += .0012; }
    }
    this.feed *= 1 - .9 * dt; if (this.eaten >= this.total * .995 || this.t > 60) this.running = false;
  }
  stretch(v, e, k) { const d = v.dot(e); return v.multiplyScalar(1 / Math.sqrt(1 + k)).addScaledVector(e, d * (1 + k - 1 / Math.sqrt(1 + k))); }
  // grawitacja + tarcie, które układa szczątki w wirujący dysk i powoli spycha je do środka
  fly(p, v, dt, n, drag) {
    const H = this.hole; td.copy(p).sub(H.pos); const r = td.length(), a = this.acc(r); v.addScaledVector(td, -a / r * dt);
    const near = clamp((H.R * 5.5 - r) / (H.R * 3), 0, 1);
    if (near > 0) { const h = td.dot(n), k = near * drag * 1.5 * dt; tc.copy(td).cross(n).normalize().multiplyScalar(Math.sqrt(a * r)); tc.addScaledVector(td, -.17 * tc.length() / r).addScaledVector(n, -h * 5); v.lerp(tc, Math.min(k, 1)); }
    else v.multiplyScalar(1 - .1 * dt);
    const cap = Math.sqrt(2 * a * r) * .88, sp = v.length(); if (sp > cap) v.multiplyScalar(cap / sp); // szczątki zostają związane z dziurą
    p.addScaledVector(v, dt); return r;
  }
  update(dt, asp) {
    if (!this.bodies.length) return;
    if (this.running) { const k = clamp(Math.ceil(dt / .012), 1, 8); for (let i = 0; i < k; i++) this.step(dt / k); }
    const R = this.hole.R, P = this.p, c = this.c, g = this.dust.g.attributes; this.dust.u.uAsp.value = asp;
    for (const b of this.bodies) {
      const u = b.u; let any = false; for (let i = 0; i < NS; i++) { const s = this.running ? b.ss[i] : 0; if (s > 0) any = true; u.uP.value[i].set(b.sp[i].x, b.sp[i].y, b.sp[i].z, b.sf[i] ? s * .96 : 1); } b.mesh.visible = any;
      u.uQ.value.setFromMatrix4(tm.makeRotationFromQuaternion(b.q)); u.uStress.value = clamp(b.stress * 1.2, 0, 1);
      const e = b.e || tv.set(0, 1, 0), k = b.k || 0, s = 1 / Math.sqrt(1 + k), t = 1 + k - s; u.uSt.value.set(s + e.x * e.x * t, e.x * e.y * t, e.x * e.z * t, e.y * e.x * t, s + e.y * e.y * t, e.y * e.z * t, e.z * e.x * t, e.z * e.y * t, s + e.z * e.z * t);
      b.core.visible = this.running && b.stage < 3 && b.left > 0; b.core.position.copy(b.pos); b.core.scale.setScalar(b.r * 1.9 * Math.min(1, .25 + (b.left ?? 1) * .75) * (b.stress > .05 ? 1 : .9));
    }
    for (let i = 0; i < this.n; i++) {
      const j = i * 3, on = this.running && this.st[i] === 1, q = i * 4; if (!on) { g.aCol.array[q + 3] = 0; continue; }
      const r = Math.hypot(P[j] - this.hole.pos.x, P[j + 1] - this.hole.pos.y, P[j + 2] - this.hole.pos.z), h = clamp((R * 4 - r) / (R * 2.6), 0, 1), w = h * h;
      g.aCol.array[q] = c[j] + (1 - c[j]) * h; g.aCol.array[q + 1] = c[j + 1] + (.5 + .4 * w - c[j + 1]) * h; g.aCol.array[q + 2] = c[j + 2] + (.1 + .5 * w * w - c[j + 2]) * h; g.aCol.array[q + 3] = this.s[i] * clamp((r / R - .62) * 4, 0, 1);
    }
    g.aP.array.set(P); g.aV.array.set(this.v); g.aP.needsUpdate = g.aV.needsUpdate = g.aCol.needsUpdate = true;
  }
}
const tv = new V3(), ta = new V3(), tb = new V3(), tc = new V3(), td = new V3(), tq = new THREE.Quaternion(), tm = new THREE.Matrix4();
