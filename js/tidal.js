// Rozrywanie pływowe: ciała pękają na odłamki i pył, a każdy kawałek liczy własny tor
// w polu czarnej dziury (potencjał Paczyńskiego-Wiity, który naśladuje horyzont zdarzeń).
import * as THREE from 'three';
import { tex, shared, SPHERE } from './bodies.js';
import { FLOW, kindOf } from './planets.glsl.js';
import { NOISE } from './glsl.js';
import { byId } from './data.js';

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

/* Gazowy olbrzym nie pęka: rozciąga się w kroplę, wiruje i spływa strumieniem do dziury */
const GAS_VS = `uniform mat3 uQ,uSt;uniform vec3 uE,uV;uniform float uRad,uTip,uT;varying vec2 vUv;varying vec3 vL,vN,vW;varying float vTip;
void main(){vUv=uv;vL=position;vec3 d=uQ*position;float c=dot(d,uE),t=pow(max(c,0.),4.)*uTip;
 vec3 side=d-uE*c;vec3 p=uSt*d+uE*t*1.7-side*t*.35;p+=d*.03*uTip*sin(c*9.-uT*5.);vTip=t;
 float al=dot(p,uE);p-=(p-uE*al)*clamp(abs(al)-.75,0.,1.)*.45*min(uTip,1.);p+=uV*al*abs(al)*.42*uTip;
 vN=normalize(mix(d,normalize(side+uE*.25),clamp(t,0.,.8)));vec4 w=vec4(modelMatrix[3].xyz+p*uRad,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const GAS_FS = `varying vec2 vUv;varying vec3 vL,vN,vW;varying float vTip;uniform sampler2D uMap;uniform vec3 uSun,uCol;uniform float uT,uStress,uEat,uEmis;${NOISE}${FLOW}
void main(){vec3 P=normalize(vL),g;vec3 m=surface(uMap,vUv+vec2(0.,(vn(P*5.+uT*.4)-.5)*.05*uStress),P,uT*(1.+uStress*1.5),g);
 float nl=max(dot(normalize(vN),normalize(uSun-vW)),0.);vec3 c=pow(pow(m,vec3(2.2))*(nl*1.35+.16),vec3(.4545));
 if(uEmis>.5){c=uEmis>1.5?uCol*(.5+1.1*dot(m,vec3(.5,.35,.15))):m*vec3(1.3,1.1,.7)+vec3(.25,.08,0.);}
 float n=fbm(P*4.+vec3(uT*.5,-uT*.3,0.));
 c+=g;c=mix(c,uCol*(.75+n*.9),clamp(vTip*1.3+uEat*.55*smoothstep(.35,.7,n),0.,1.)*.8);
 c+=vec3(1.,.45,.1)*uStress*uStress*pow(1.-max(dot(normalize(vN),normalize(cameraPosition-vW)),0.),2.)*.5;
 if(n<uEat*uEat*.62)discard;
 gl_FragColor=vec4(c,1.);}`;

/* Pył: smugi wzdłuż prędkości. Dwa przebiegi: za dziurą (soczewkowany) i przed nią. */
function dustMesh() {
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = 0;
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXD * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  g.setAttribute('aP', A(3)); g.setAttribute('aV', A(3)); g.setAttribute('aCol', A(4)); g.setAttribute('aK', A(1));
  const u = { uHoles: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uAsp: { value: 1 }, uT: shared.uT };
  const mk = side => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...u, uSide: { value: side } }, vertexShader: `attribute vec3 aP,aV;attribute vec4 aCol;attribute float aK;uniform vec4 uHoles[6];uniform float uAsp,uSide,uT;varying vec2 vQ;varying vec3 vC;varying float vK;
    void main(){mat4 M=projectionMatrix*viewMatrix;vec4 p=M*vec4(aP,1.),q=M*vec4(aP-aV*.035,1.);float hz=1e6,bd=1e9;for(int i=0;i<6;i++){if(uHoles[i].w<=0.)continue;float d=distance(aP,uHoles[i].xyz)/uHoles[i].w;if(d<bd){bd=d;hz=(M*vec4(uHoles[i].xyz,1.)).w;}}vK=aK;
     if(aCol.a<=0.||p.w<.05||q.w<.05||(p.w-hz)*uSide<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
     vec2 a=p.xy/p.w,b=q.xy/q.w,d=(a-b)*vec2(uAsp,1.);float l=length(d);d=l>1e-5?d/l:vec2(1.,0.);
     float w=clamp(aCol.a*projectionMatrix[1][1]/p.w,.0011,aK>.5&&aK<1.5?.07:.02);vec2 n=vec2(-d.y,d.x)*w*position.y,e=d*w*(position.x*2.-1.);
     vQ=vec2(position.x*2.-1.,position.y);vC=aCol.rgb*(aK>1.5?.6+1.1*step(.7,fract(sin(dot(aP.xy,vec2(41.,17.))+floor(uT*14.))*437.5)):1.);gl_Position=vec4((mix(b,a,position.x)+(n+e)/vec2(uAsp,1.))*p.w,p.zw);}`,
    fragmentShader: `varying vec2 vQ;varying vec3 vC;varying float vK;void main(){if(vK>.5&&vK<1.5){float s=pow(max(1.-dot(vQ,vQ),0.),1.6)*.2;gl_FragColor=vec4(vC*s,s*.75);return;}float a=(1.-vQ.y*vQ.y)*(1.-vQ.x*vQ.x*vQ.x*vQ.x)*.9;gl_FragColor=vec4(vC*a,a*.8);}` }));
    m.frustumCulled = false; m.renderOrder = side > 0 ? -1 : 5; return m; };
  return { g, u, meshes: [mk(1), mk(-1)] };
}

const pix = {};
function colours(name) { // mała kopia tekstury: pył ma barwy planety, z której pochodzi
  if (pix[name]) return pix[name]; const im = tex(name).image; if (!im?.width) return null;
  const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 64, 32); return pix[name] = x.getImageData(0, 0, 64, 32).data;
}


// Jak rozpada się ciało: skała (odłamki i lawa) albo gaz (strumień). k = rodzaj pyłu: 0 smuga, 1 obłok, 2 kryształek lodu
const STYLE = {
  mercury: { mix: [[1, .55, .2]], hot: .45 }, venus: { mix: [[1, .85, .45], [1, .75, .3]], puff: .45 },
  earth: { mix: [[.55, .78, 1], [.95, .98, 1]], puff: .3 }, mars: { mix: [[.9, .38, .15], [.75, .28, .1]], puff: .35 }, moon: { mix: [[.75, .73, .7]], hot: .2 },
  jupiter: { gas: 1, col: [.95, .72, .5], puff: .5 }, saturn: { gas: 1, col: [.98, .86, .58], puff: .5 },
  uranus: { gas: 1, col: [.62, .95, 1], puff: .35, ice: .4, mix: [[.8, 1, 1]] }, neptune: { gas: 1, col: [.35, .55, 1], puff: .35, ice: .35, mix: [[.6, .8, 1]] },
  sun: { gas: 1, col: [1, .62, .16], puff: .6, mix: [[1, .75, .25], [1, .95, .7]] },
};

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
function styleOf(id) { // gwiazdy i egzoplanety dostają styl z katalogu
  return STYLE[id] ??= (b => b.k === 'star' ? { gas: 1, col: b.c[1], puff: .6, mix: [b.c[1], b.c[2]] } : b.gas ? { gas: 1, col: hex(b.color), puff: .5 } : { mix: [hex(b.color), [.9, .95, 1]], puff: .3 })(byId[id]);
}

export class Tidal {
  constructor(scene) {
    this.scene = scene; this.bodies = []; this.holes = []; this.events = []; this.dust = dustMesh(); scene.add(...this.dust.meshes); this.n = 0; this.reset();
    this.p = new Float32Array(MAXD * 3); this.v = new Float32Array(MAXD * 3); this.s = new Float32Array(MAXD); this.st = new Uint8Array(MAXD); this.own = []; this.home = new Float32Array(MAXD * 3); this.thr = new Float32Array(MAXD); this.c = new Float32Array(MAXD * 3);
  }
  reset() { for (const b of this.bodies) this.drop(b); this.bodies = []; this.holes = []; this.events = []; this.n = 0; this.t = 0; this.eaten = 0; this.total = 0; this.running = false; this.dust.g.instanceCount = 0; this.dust.meshes.forEach(m => m.visible = false); }
  drop(b) { for (const m of [b.mesh, b.core]) if (m) { this.scene.remove(m); m.material.dispose(); } }

  /* items: {node, r, id, tex, tint, ring, moon, parent, sunU}; holes: [{pos, R, n, o}] */
  start(items, holes) {
    for (const b of this.bodies) this.drop(b); this.bodies = []; this.n = 0; this.own = []; this.events = []; this.t = this.eaten = this.idle = 0; this.running = true;
    this.holes = holes.slice(0, 6).map(h => ({ ...h, vel: new V3(), feed: 0, alive: true, ...this.mass(h.R, h.planet) }));
    this.launch();
    const big = items.reduce((a, i) => a + (i.moon ? .25 : 1), 0), per = Math.min(2200, MAXD / Math.max(big, 1));
    for (const it of items) this.add(it, Math.floor(per * (it.moon ? .25 : styleOf(it.id).gas ? 1 : .8)));
    this.total = this.n + this.bodies.filter(b => !b.gas).length * NS; this.dust.g.instanceCount = this.n; this.dust.g.attributes.aK.needsUpdate = true; this.dust.meshes.forEach(m => m.visible = this.n > 0);
  }
  // dołącz kolejne ciało do trwającej symulacji (planeta rozrywana przez planetę)
  join(items, hole, vel) {
    if (!this.running) this.start(items, [hole]);
    else { if (!this.holes.some(h => h.o === hole.o && h.alive)) { if (this.holes.length > 5) this.holes = this.holes.filter(h => h.alive).slice(-5); this.holes.push({ ...hole, vel: new V3(), feed: 0, alive: true, ...this.mass(hole.R, hole.planet) }); }
      const n0 = this.n; for (const it of items) this.add(it, Math.floor((MAXD - n0) * .45 / (it.moon ? items.length * 2 : 1))); this.total += this.n - n0 + items.filter(i => !STYLE[i.id].gas).length * NS; this.dust.g.instanceCount = this.n; this.dust.g.attributes.aK.needsUpdate = true; }
    this.end = this.t + 26; for (const it of items) { it.b.stress = it.moon ? .1 : .7; it.b.host = hole.o; if (vel) it.b.vel.copy(vel); }
  }
  // promień cienia rośnie proporcjonalnie do masy, jak w prawdziwej czarnej dziurze
  mass(R, planet) { const k = R / .17; return { R, rs: planet ? 0 : R / 2.6, kill: R * (planet ? .97 : .62), sink: planet ? .055 : .17, far: .9 * k, GM: .5 * k * Math.max(k, .5) }; }
  pull(h, r) { return h.GM / Math.max(r - h.rs, h.R * .31) ** 2 * Math.max(1, (r / h.far) ** 2.2); }
  get ramp() { return Math.min(1, this.t / 1.2 + .05); }

  /* Czarne dziury: każda przyciąga każdą. Start prawie po orbicie wokół wspólnego środka masy. */
  launch() {
    if (this.fixed) return;
    const H = this.holes; if (H.length < 2) return; const M = H.reduce((a, h) => a + h.GM, 0), c = new V3(); H.forEach(h => c.addScaledVector(h.pos, h.GM / M));
    for (const h of H) { const d = h.pos.clone().sub(c), r = d.length(); if (r < 1e-3) continue; const a = this.holeAcc(h, new V3()).length(); const t = d.clone().cross(h.n); if (t.lengthSq() < 1e-8) t.set(1, 0, 0); h.vel.copy(t.normalize()).multiplyScalar(Math.sqrt(a * r) * .92); }
    const mv = new V3(); H.forEach(h => mv.addScaledVector(h.vel, h.GM / M)); H.forEach(h => h.vel.sub(mv)); // środek masy stoi w miejscu
  }
  holeAcc(h, out) {
    out.set(0, 0, 0); for (const o of this.holes) if (o !== h && o.alive) { tg.copy(o.pos).sub(h.pos); const d = Math.max(tg.length(), 1e-3), m = Math.max(d, (h.R + o.R) * .55); out.addScaledVector(tg, o.GM * .55 / (m * m) * Math.max(1, (m / 1.1) ** 1.6) / d); } return out;
  }
  moveHoles(dt) {
    if (this.fixed) return;
    const H = this.holes.filter(h => h.alive); if (H.length < 2) return;
    for (const h of H) h.vel.addScaledVector(this.holeAcc(h, th), dt);
    for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) { // fale grawitacyjne zabierają energię tym szybciej, im bliżej siebie są dziury
      const a = H[i], b = H[j], d = a.pos.distanceTo(b.pos), sum = a.R + b.R, M = a.GM + b.GM, k = Math.min(.9, .02 + .2 * (sum / d) ** 3) * dt; tg.copy(a.vel).sub(b.vel); a.vel.addScaledVector(tg, -k * b.GM / M); b.vel.addScaledVector(tg, k * a.GM / M);
    }
    for (const h of H) h.pos.addScaledVector(h.vel, dt);
    for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) { const a = H[i], b = H[j]; if (a.alive && b.alive && a.pos.distanceTo(b.pos) < (a.R + b.R) * .62) this.merge(a.R >= b.R ? a : b, a.R >= b.R ? b : a); }
  }
  merge(a, b) {
    const M = a.GM + b.GM, w = b.GM / M; a.pos.lerp(b.pos, w); a.vel.lerp(b.vel, w); Object.assign(a, this.mass((a.R + b.R) * .95)); // 5% masy ucieka jako fale
    b.alive = false; a.feed += .9; this.events.push({ pos: a.pos.clone(), R: a.R, dead: b.o, into: a.o });
  }
  // przyspieszenie od wszystkich dziur; zwraca też tę, która dominuje
  field(p, out) {
    out.set(0, 0, 0); let best = null, ba = -1; const k = this.ramp;
    for (const h of this.holes) if (h.alive) { const x = h.pos.x - p.x, y = h.pos.y - p.y, z = h.pos.z - p.z, r = Math.sqrt(x * x + y * y + z * z) + 1e-6, a = this.pull(h, r) * k; out.x += x / r * a; out.y += y / r * a; out.z += z / r * a; const s = h.R / r; if (s > ba) { ba = s; best = h; this.r = r; this.a = a; } }
    return best;
  }

  add(it, nd) {
    const pos = it.node.getWorldPosition(new V3()), q = it.node.getWorldQuaternion(new THREE.Quaternion()), sty = styleOf(it.id), gas = !!sty.gas;
    const b = { it, sty, gas, pos, q, vel: new V3(), r: it.r, stress: 0, eat: 0, rel: null, stage: 0, sp: [], sv: [], ss: new Float32Array(NS).fill(1), sf: new Float32Array(NS), sth: new Float32Array(NS), axis: new V3(0, 1, 0).applyQuaternion(q), left: 1, k: 0 };
    const sunU = it.sunU || { value: new V3(-3, 4, 4) }, tint = it.tint || [1, 1, 1];
    if (gas) {
      b.u = { uMap: { value: tex(it.tex) }, uSun: sunU, uCol: { value: new THREE.Color(...sty.col) }, uT: shared.uT, uStress: { value: 0 }, uEat: { value: 0 }, uTip: { value: 0 }, uEmis: { value: it.id === 'sun' ? 1 : byId[it.id].k === 'star' ? 2 : 0 }, uQ: { value: new THREE.Matrix3() }, uSt: { value: new THREE.Matrix3() }, uE: { value: new V3(0, 1, 0) }, uV: { value: new V3() }, uRad: { value: b.r } };
      b.mesh = new THREE.Mesh(SPHERE, new THREE.ShaderMaterial({ defines: { KIND: kindOf(it.id) > 9 ? 0 : kindOf(it.id), SPOT: 'vec2(.367,.388)' }, uniforms: b.u, vertexShader: GAS_VS, fragmentShader: GAS_FS }));
    } else {
      for (let i = 0; i < NS; i++) { b.sp.push(new V3()); b.sv.push(new V3()); b.sth[i] = Math.random(); }
      b.u = { uP: { value: Array.from({ length: NS }, () => new THREE.Vector4()) }, uF: { value: b.sf }, uQ: { value: new THREE.Matrix3() }, uSt: { value: new THREE.Matrix3() }, uHole: { value: new V3() }, uHR: { value: .17 }, uRad: { value: b.r },
        uMap: { value: tex(it.tex) }, uTint: { value: new THREE.Color(...tint) }, uSun: sunU, uT: shared.uT, uStress: { value: 0 }, uEmis: { value: 0 } };
      b.mesh = new THREE.Mesh(shards(), new THREE.ShaderMaterial({ uniforms: b.u, side: THREE.DoubleSide, vertexShader: SH_VS, fragmentShader: SH_FS }));
    }
    b.mesh.frustumCulled = false; b.mesh.position.copy(pos);
    b.core = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 6), new THREE.ShaderMaterial({ uniforms: { uT: shared.uT }, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform float uT;${NOISE}void main(){float n=fbm(v*9.+uT*.4);gl_FragColor=vec4(mix(vec3(1.,.4,.05),vec3(1.,.93,.7),smoothstep(.3,.7,n)),1.);}` })); b.core.visible = false;
    this.scene.add(b.mesh, b.core); this.bodies.push(b); it.b = b;
    const img = colours(it.tex), d = new V3(), ringN = it.ring === 1 ? nd * .35 : it.ring ? nd * .1 : 0, K = this.dust.g.attributes.aK.array, S = clamp(b.r / .12, .45, 1.8);
    for (let k = 0; k < nd && this.n < MAXD; k++) {
      const i = this.n++, ring = k < ringN; this.own.push(b); let kind = 0;
      if (ring) { const a = Math.random() * 6.283, r = it.ring === 1 ? 1.27 + Math.random() * .98 : 1.62 + Math.random() * .37; d.set(Math.cos(a) * r, 0, Math.sin(a) * r); this.thr[i] = -.25 - Math.random() * .2; this.c.set([.86, .77, .6], i * 3); kind = Math.random() < .5 ? 2 : 0; }
      else {
        d.randomDirection(); const y = clamp(Math.floor((.5 - Math.asin(d.y) / Math.PI) * 32), 0, 31), x = Math.floor(((Math.atan2(d.z, -d.x) / 6.2832 + 1) % 1) * 64) % 64, j = (y * 64 + x) * 4, u = Math.random(), e = 1.25 / 255;
        const m = sty.mix && Math.random() < .55 ? sty.mix[Math.floor(Math.random() * sty.mix.length)] : null, hot = !gas && Math.random() < (sty.hot ?? .25);
        this.c.set(hot ? [1, .5, .12] : m && !it.moon ? m : img ? [img[j] * e * tint[0], img[j + 1] * e * tint[1], img[j + 2] * e * tint[2]] : sty.col || [1, .6, .3], i * 3);
        kind = u < (it.moon ? .1 : sty.puff || 0) ? 1 : u > 1 - (sty.ice || 0) ? 2 : 0; d.multiplyScalar(.6 + .42 * Math.cbrt(Math.random())); this.thr[i] = Math.random();
      }
      K[i] = kind; this.home.set([d.x, d.y, d.z], i * 3); this.st[i] = 0; this.s[i] = (.0011 + .0028 * Math.random() ** 3) * S * (kind === 1 ? 14 : kind === 2 ? 1.25 : 1);
    }
  }

  step(dt) {
    if (!this.holes.some(h => h.alive)) { this.running = false; return; }
    this.t += dt; this.moveHoles(dt); for (const h of this.holes) h.feed *= 1 - .9 * dt;
    for (const b of this.bodies) {
      if (b.stage === 3) continue; const par = b.it.parent?.b, h = this.field(b.pos, tf), R = h.R, r0 = this.r, a0 = this.a; b.h = h;
      if (par && b.stage === 0) { // księżyc trzyma się planety, dopóki dziura jej nie napręży
        b.rel ??= b.pos.clone().sub(par.pos); const w = 1.1; b.rel.applyAxisAngle(par.axis, w * dt); b.pos.copy(par.pos).add(b.rel); b.vel.copy(par.axis).cross(b.rel).multiplyScalar(w).add(par.vel);
        if (par.stress > .3 || par.stage > 1) b.stage = 1;
      } else {
        const d = tc.copy(b.pos).sub(h.pos), vc = Math.sqrt(a0 * r0);
        if (b.stage === 0) { b.stage = 1; b.vel.copy(d).cross(h.n).normalize().multiplyScalar(vc * .58); }
        // spirala wokół dominującej dziury, w jej własnym, poruszającym się układzie; pozostałe dziury ściągają ciało z toru
        tb.copy(d).cross(h.n).normalize().multiplyScalar(vc * .8).addScaledVector(d, -vc * .36 * clamp((r0 - R * 1.9 - b.r * .5) / (R * 1.6), .08, 1) / r0).add(h.vel);
        b.vel.lerp(tb, Math.min(1, 2.2 * dt)); tf.addScaledVector(d, a0 / r0); b.vel.addScaledVector(tf, dt * .8); b.pos.addScaledVector(b.vel, dt);
      }
      const e = (b.e ??= new V3()).copy(h.pos).sub(b.pos), r = e.length(); e.divideScalar(r); b.dist = r;
      // naprężenie pływowe sumuje się od wszystkich czarnych dziur (~ masa / odległość³)
      let tide = 0; for (const o of this.holes) if (o.alive) tide += ((o.R * 2.4 + b.r * 1.3) / o.pos.distanceTo(b.pos)) ** 3;
      if (b.stage === 1) b.stress += Math.min(tide, 2.4) * (b.gas ? .55 : .8) * dt * Math.min(1, this.t / 1.5); if (r < R * 1.35) b.stress += 3 * dt;
      b.q.premultiply(tq.setFromAxisAngle(b.axis, .5 * dt)); b.k = (b.gas ? .5 : .55) * clamp(b.stress, 0, 1.3) ** 2; const near = b.stress - .75;
      if (b.gas) { b.eat = clamp((b.stress - .6) / 1.7, 0, 1); b.left = 1 - b.eat; if (b.eat >= 1) b.stage = 3; continue; }
      let left = 0;
      for (let i = 0; i < NS; i++) if (!b.sf[i]) {
        tv.copy(CEN[i]).applyQuaternion(b.q); const c = tv.dot(e) / .78;
        this.stretch(tv.multiplyScalar(b.r * (1 + .1 * clamp(b.stress, 0, 1))), e, b.k); b.sp[i].copy(b.pos).add(tv);
        if (near > .5 * (1 - c) * .75 + b.sth[i] * .16) { b.sf[i] = 1e-3; b.sv[i].copy(b.vel).addScaledVector(tv, (.5 + b.sth[i] * .8) / b.r * Math.min(b.r, .12)); } else left++;
      }
      b.left = left / NS; if (!left && b.stress > 1.8) b.stage = 3;
    }
    for (const b of this.bodies) if (!b.gas) for (let i = 0; i < NS; i++) if (b.sf[i] && b.ss[i] > 0) {
      b.sf[i] += dt; const h = this.fly(b.sp[i], b.sv[i], dt, .5 + b.sth[i] * .5), r = this.r;
      b.ss[i] -= dt * (.035 + .3 * clamp(h.R * 2 / r - .6, 0, 1)); if (r < h.kill || b.ss[i] < .03) { b.ss[i] = 0; this.eaten++; h.feed += r < h.R * 1.6 ? .02 : .004; }
    }
    const P = this.p, V = this.v;
    for (let i = 0; i < this.n; i++) {
      const j = i * 3, st = this.st[i]; if (st === 2) continue;
      if (st === 0) {
        const b = this.own[i]; if (!b.e) continue; const ring = this.thr[i] < 0, g = () => Math.random() - .5;
        if (b.gas && !ring) { // gaz wycieka przez punkt L1, z czubka kropli
          if (b.stress > .45 + this.thr[i] * 1.75 || b.stage === 3) { const rr = b.r * Math.cbrt(Math.max(b.left, .05)); tv.copy(b.e).multiplyScalar(rr * (1 + b.k + 1.2 * clamp(b.stress, 0, 1)) * (.55 + Math.random() * .5));
            const w = rr * .5; P[j] = b.pos.x + tv.x + g() * w; P[j + 1] = b.pos.y + tv.y + g() * w; P[j + 2] = b.pos.z + tv.z + g() * w; V[j] = b.vel.x + b.e.x * .25 + g() * .12; V[j + 1] = b.vel.y + b.e.y * .25 + g() * .12; V[j + 2] = b.vel.z + b.e.z * .25 + g() * .12; this.st[i] = 1; }
          continue; }
        tv.set(this.home[j], this.home[j + 1], this.home[j + 2]).applyQuaternion(b.q); const c = tv.dot(b.e) / tv.length();
        if (b.stress - .75 > .5 * (1 - c) * .75 + this.thr[i] * .3 || b.stage === 3) {
          this.stretch(tv.multiplyScalar(b.r), b.e, b.k); P[j] = b.pos.x + tv.x; P[j + 1] = b.pos.y + tv.y; P[j + 2] = b.pos.z + tv.z;
          const f = .35 * Math.min(1, .12 / b.r); V[j] = b.vel.x + tv.x * f + g() * .16; V[j + 1] = b.vel.y + tv.y * f + g() * .16; V[j + 2] = b.vel.z + tv.z * f + g() * .16; this.st[i] = 1; }
        continue; }
      ta.set(P[j], P[j + 1], P[j + 2]); tb.set(V[j], V[j + 1], V[j + 2]); const h = this.fly(ta, tb, dt, .45 + (i % 17) / 17 * .9);
      P[j] = ta.x; P[j + 1] = ta.y; P[j + 2] = ta.z; V[j] = tb.x; V[j + 1] = tb.y; V[j + 2] = tb.z;
      if (this.r < h.kill || (this.t > 50 && Math.random() < .02)) { this.st[i] = 2; this.eaten++; h.feed += .0012; }
    }
    if (this.fixed && this.t > this.end) { this.running = false; return; }
    const one = this.holes.filter(h => h.alive).length < 2; if (this.eaten >= this.total * .995 && one) { this.idle += dt; if (this.idle > 1.5) this.running = false; } if (this.t > 75) this.running = false;
  }
  stretch(v, e, k) { const d = v.dot(e), s = 1 / Math.sqrt(1 + k); return v.multiplyScalar(s).addScaledVector(e, d * (1 + k - s)); }
  // suma grawitacji wszystkich dziur + tarcie, które układa szczątki w dysk wokół dominującej
  fly(p, v, dt, drag) {
    const H = this.field(p, tf), r = this.r, a = this.a; v.addScaledVector(tf, dt); td.copy(p).sub(H.pos); v.sub(H.vel);
    const near = clamp((H.R * 5.5 - r) / (H.R * 3), 0, 1);
    if (near > 0) { const h = td.dot(H.n), k = near * drag * 1.5 * dt; tc.copy(td).cross(H.n).normalize().multiplyScalar(Math.sqrt(a * r)); tc.addScaledVector(td, -H.sink * tc.length() / r).addScaledVector(H.n, -h * 5); v.lerp(tc, Math.min(k, 1)); }
    else v.multiplyScalar(1 - .1 * dt);
    const cap = Math.sqrt(2 * a * r) * .88, sp = v.length(); if (sp > cap) v.multiplyScalar(cap / sp); // szczątki zostają związane z dziurą
    v.add(H.vel); p.addScaledVector(v, dt); return H;
  }
  // dysk nie sięga dalej niż do sąsiedniej dziury (obcięcie pływowe), w promieniach Schwarzschilda
  diskOut(h) { let o = 9.4; for (const x of this.holes) if (x !== h && x.alive) o = Math.min(o, Math.max(3.2, h.pos.distanceTo(x.pos) / h.rs * .55)); return o; }

  update(dt, asp) {
    if (!this.holes.length) return;
    if (this.running) { const k = clamp(Math.ceil(dt / .012), 1, 6); for (let i = 0; i < k; i++) this.step(dt / k); }
    const P = this.p, c = this.c, g = this.dust.g.attributes; this.dust.u.uAsp.value = asp; this.dust.u.uHoles.value.forEach((v, i) => { const h = this.holes[i]; h?.alive ? v.set(h.pos.x, h.pos.y, h.pos.z, h.R) : v.set(0, 0, 0, 0); });
    for (const b of this.bodies) {
      const u = b.u, h = b.h || this.holes.find(x => x.alive); u.uQ.value.setFromMatrix4(tm.makeRotationFromQuaternion(b.q)); u.uStress.value = clamp(b.stress * 1.2, 0, 1);
      const e = b.e || tv.set(0, 1, 0), k = b.k, s = 1 / Math.sqrt(1 + k), t = 1 + k - s; u.uSt.value.set(s + e.x * e.x * t, e.x * e.y * t, e.x * e.z * t, e.y * e.x * t, s + e.y * e.y * t, e.y * e.z * t, e.z * e.x * t, e.z * e.y * t, s + e.z * e.z * t);
      const q = b.r * Math.cbrt(Math.max(b.left, 0));
      if (b.gas) { b.mesh.visible = this.running && b.stage < 3; b.mesh.position.copy(b.pos); u.uE.value.copy(e); if (h) { tv.copy(b.vel).sub(h.vel); tv.addScaledVector(e, -tv.dot(e)); if (tv.lengthSq() > 1e-8) u.uV.value.copy(tv.normalize()); } u.uRad.value = q; u.uEat.value = b.eat; u.uTip.value = clamp(b.stress * 1.1 - .1, 0, 1.1); b.core.visible = b.mesh.visible && b.eat > .15; b.core.position.copy(b.pos); b.core.scale.setScalar(q * Math.max(.25, s - .4 * u.uTip.value)); continue; }
      let any = false; for (let i = 0; i < NS; i++) { const z = this.running ? b.ss[i] : 0; if (z > 0) any = true; u.uP.value[i].set(b.sp[i].x, b.sp[i].y, b.sp[i].z, b.sf[i] ? z * .96 : 1); } b.mesh.visible = any;
      u.uHole.value.copy(h.pos); u.uHR.value = h.planet && !h.hot ? h.R * .5 : h.R; b.core.visible = this.running && b.stage < 3 && b.left > 0; b.core.position.copy(b.pos); b.core.scale.setScalar(b.r * 1.9 * Math.min(1, .25 + b.left * .75));
    }
    if (!this.n) return;
    for (let i = 0; i < this.n; i++) {
      const j = i * 3, q = i * 4; if (!this.running || this.st[i] !== 1) { g.aCol.array[q + 3] = 0; continue; }
      let r = 9; const fade = this.fixed ? clamp((this.end - this.t) / 5, 0, 1) : 1, cold = this.fixed && !this.holes.some(h => h.hot); for (const h of this.holes) if (h.alive) r = Math.min(r, Math.hypot(P[j] - h.pos.x, P[j + 1] - h.pos.y, P[j + 2] - h.pos.z) / h.R);
      const h = cold ? clamp((1.35 - r) / .4, 0, .8) : clamp((4 - r) / 2.6, 0, 1), w = h * h;
      g.aCol.array[q] = c[j] + (1 - c[j]) * h; g.aCol.array[q + 1] = c[j + 1] + (.5 + .4 * w - c[j + 1]) * h; g.aCol.array[q + 2] = c[j + 2] + (.1 + .5 * w * w - c[j + 2]) * h; g.aCol.array[q + 3] = this.s[i] * fade * (this.fixed ? 1 : clamp((r - .62) * 4, 0, 1));
    }
    g.aP.array.set(P); g.aV.array.set(this.v); g.aP.needsUpdate = g.aV.needsUpdate = g.aCol.needsUpdate = true;
  }
}
const tv = new V3(), ta = new V3(), tb = new V3(), tc = new V3(), td = new V3(), tf = new V3(), tg = new V3(), th = new V3(), tq = new THREE.Quaternion(), tm = new THREE.Matrix4();
