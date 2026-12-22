import * as THREE from 'three';
import { byId, MOONS } from './data.js';
import { NOISE, COSMOS } from './glsl.js';

const loader = new THREE.TextureLoader();
const cache = {};
export function tex(name, ext = 'jpg') {
  return cache[name] ??= (() => {
    const t = loader.load(`textures/${name}.${ext}`);
    t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  })();
}
export const shared = { uT: { value: 0 }, uAmb: { value: .1 } };
const SPHERE = new THREE.SphereGeometry(1, 96, 64);
const LOW = new THREE.SphereGeometry(1, 48, 32);
const QUAD = new THREE.PlaneGeometry(2, 2);
// kolor już przemnożony przez alfę: poświata działa też na jasnym oknie
const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

const VS = `varying vec2 vUv;varying vec3 vN,vW,vL;
void main(){vUv=uv;vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;

const PLANET_FS = `
varying vec2 vUv;varying vec3 vN,vW,vL;
uniform sampler2D uMap,uNight,uClouds,uRing;uniform vec3 uSun,uC;uniform vec4 uAtmo;uniform float uT,uAmb,uBump,uGas;uniform mat3 uInv;uniform vec3 uTint;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
void main(){
 vec3 V=normalize(cameraPosition-vW),N=normalize(vN),L=normalize(uSun-vW);
 vec3 base=lin(texture2D(uMap,vUv).rgb*uTint);
 if(uBump>0.){ // relief z jasności tekstury
  float h=dot(texture2D(uMap,vUv).rgb,vec3(.333));
  vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);
  float k=uBump*.02*length(vW-uC);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*k;
  N=normalize(abs(det)*N-g);}
 float nl=dot(N,L),day=smoothstep(-.08,.9,nl)*1.05,geo=dot(normalize(vN),L);
 #ifdef EARTH
  float cl=texture2D(uClouds,vUv+vec2(uT*.0011,0.)).r;
  float sh=texture2D(uClouds,vUv+vec2(uT*.0011+.0035,.002)).r;
  float sea=smoothstep(.0,.06,base.b-base.r);
  float sp=pow(max(dot(reflect(-L,N),V),0.),38.)*sea*(1.-cl);
  base=base*1.25*(1.-.45*sh);
  base=mix(base,vec3(.95),smoothstep(.12,.85,cl));
 #endif
 #ifdef RING
  vec3 ld=normalize(uInv*L);float t=-vL.y/ld.y;vec3 q=vL+ld*t;float qr=length(q.xz);
  if(t>0.&&qr>1.24&&qr<2.27)day*=1.-.75*texture2D(uRing,vec2((qr-1.24)/1.03,.5)).a;
 #endif
 float nv=max(dot(normalize(vN),V),0.);
 vec3 c=base*(day*vec3(1.08,1.02,.95)*1.35+uAmb);
 c*=mix(1.,.55+.45*pow(nv,.55),uGas);
 #ifdef EARTH
  c+=sp*vec3(1.,.85,.6)*.7;
  c+=lin(texture2D(uNight,vUv).rgb)*vec3(1.6,1.25,.8)*1.6*smoothstep(.12,-.12,geo)*(1.-.7*cl);
 #endif
 c=mix(c,uAtmo.rgb*(smoothstep(-.25,.6,geo)+uAmb*.4),pow(1.-nv,3.)*.75*uAtmo.a);
 gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}`;

const ATMO_FS = `varying vec3 vN,vW;uniform vec3 uSun;uniform vec4 uAtmo;uniform float uAmb;
void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);
 float f=clamp(-dot(N,V)/.42,0.,1.);f=pow(f,2.2);
 float d=smoothstep(-.35,.5,dot(N,normalize(uSun-vW)))+uAmb*.3;
 float a=f*d*uAtmo.a*.8;gl_FragColor=vec4(uAtmo.rgb*a,a*.6);}`;

const RING_FS = `varying vec3 vL,vW,vN;uniform sampler2D uRing;uniform vec3 uSun,uC;uniform float uAmb,uRad;
void main(){float r=length(vL.xy);vec4 c;
 #ifdef URANUS
  float a=smoothstep(.012,.0,abs(r-1.98))*.7+smoothstep(.006,.0,abs(r-1.75))*.25+smoothstep(.006,.0,abs(r-1.64))*.2+smoothstep(.006,.0,abs(r-1.86))*.25;
  c=vec4(vec3(.72,.78,.8),a);
 #else
  c=texture2D(uRing,vec2((r-1.24)/1.03,.5));
 #endif
 vec3 L=normalize(uSun-vW),p=vW-uC;float t=dot(-p,L);
 float s=t>0.?smoothstep(uRad*.97,uRad*1.03,length(p+L*t)):1.;
 float lit=mix(.12+uAmb*.5,1.05,s);
 gl_FragColor=vec4(c.rgb*lit*c.a,c.a);}`;

const SUN_FS = `varying vec2 vUv;varying vec3 vN,vW,vL;uniform sampler2D uMap;uniform float uT,uHot;${NOISE}
void main(){
 vec3 p=vL*3.2;float w=fbm(p+vec3(0.,uT*.12,uT*.05));
 vec2 o=vec2(w-.5,vn(p*1.7-uT*.15)-.5)*.022;
 vec3 t=mix(texture2D(uMap,vUv+o).rgb,texture2D(uMap,vUv*1.0-o*1.6+vec2(.03,0.)).rgb,.45);
 float l=dot(t,vec3(.5,.35,.15));
 float g=fbm(vL*9.+vec3(uT*.25,-uT*.2,uT*.1));
 l=l*.72+g*.62+smoothstep(.55,.8,w)*.25;
 vec3 c=mix(vec3(.72,.16,.0),vec3(1.,.52,.03),smoothstep(.3,.62,l));
 c=mix(c,vec3(1.,.8,.25),smoothstep(.6,.86,l));c=mix(c,vec3(1.,.97,.8),smoothstep(.84,1.08,l));
 float nv=max(dot(normalize(vN),normalize(cameraPosition-vW)),0.);
 c+=vec3(1.,.5,.08)*pow(1.-nv,2.6)*.85;
 c=mix(c,vec3(1.,.95,.88),uHot*.85);
 gl_FragColor=vec4(c,1.);}`;

const BILL_VS = `varying vec2 vP;uniform float uSize;void main(){vP=position.xy;
 vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);
 c.xy+=position.xy*uSize*s;gl_Position=projectionMatrix*c;}`;
const CORONA_FS = `varying vec2 vP;uniform float uT,uSize,uHot;${NOISE}
void main(){float r=length(vP)*uSize;if(r>uSize)discard;
 vec2 d=vP/max(length(vP),1e-4);
 float ray=fbm(vec3(d*2.6,uT*.13))*1.15+vn(vec3(d*9.,uT*.25-r*.8))*.3;
 float x=max(r-.97,0.);
 float g=exp(-x*mix(6.5,2.6,smoothstep(.35,.95,ray)))*(.55+ray*.7);
 g*=smoothstep(uSize,uSize*.45,r);
 float a=clamp(g,0.,1.);
 vec3 c=mix(vec3(.95,.24,.02),vec3(1.,.72,.25),smoothstep(.35,1.,g));
 c=mix(c,vec3(1.,.93,.82),uHot*.7);
 gl_FragColor=vec4(c*a,a*.72);}`;

const FLOOR_FS = `varying vec2 vUv;uniform float uI;void main(){float r=length(vUv-.5)*2.;float a=pow(max(1.-r,0.),2.2)*uI;gl_FragColor=vec4(vec3(1.,.5,.13)*a,0.);}`;

function planet(b, sunU, tint) {
  const g = new THREE.Group(), axis = new THREE.Group();
  axis.rotation.z = b.tilt * Math.PI / 180; g.add(axis);
  const at = new THREE.Vector4(...(b.atmo || [0, 0, 0, 0])), C = { value: new THREE.Vector3() };
  const defines = {}; if (b.id === 'earth') defines.EARTH = 1; if (b.ring === 1) defines.RING = 1;
  const mat = new THREE.ShaderMaterial({ defines, vertexShader: VS, fragmentShader: PLANET_FS, uniforms: {
    uMap: { value: tex(b.tex) }, uTint: { value: new THREE.Color(...(tint || [1, 1, 1])) }, uSun: sunU, uAtmo: { value: at }, uT: shared.uT, uAmb: shared.uAmb, uC: C,
    uBump: { value: b.bump || 0 }, uGas: { value: b.gas ? 1 : 0 }, uInv: { value: new THREE.Matrix3() },
    uNight: { value: b.id === 'earth' ? tex('earth_nightmap') : null }, uClouds: { value: b.id === 'earth' ? tex('earth_clouds') : null },
    uRing: { value: b.ring === 1 ? tex('saturn_ring', 'png') : null } } });
  const ball = new THREE.Mesh(SPHERE, mat); axis.add(ball);
  const rad = { value: 1 };
  if (b.atmo) {
    const m = new THREE.Mesh(LOW, new THREE.ShaderMaterial({ ...PREMUL, side: THREE.BackSide, vertexShader: VS, fragmentShader: ATMO_FS,
      uniforms: { uSun: sunU, uAtmo: { value: at }, uAmb: shared.uAmb } }));
    m.scale.setScalar(b.id === 'earth' ? 1.09 : 1.06); g.add(m);
  }
  if (b.ring) {
    const m = new THREE.Mesh(new THREE.RingGeometry(b.ring === 1 ? 1.24 : 1.6, b.ring === 1 ? 2.27 : 2.02, 160, 1),
      new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, defines: b.ring === 2 ? { URANUS: 1 } : {}, vertexShader: VS, fragmentShader: RING_FS,
        uniforms: { uRing: mat.uniforms.uRing, uSun: sunU, uC: C, uAmb: shared.uAmb, uRad: rad } }));
    m.rotation.x = -Math.PI / 2; axis.add(m);
  }
  const moons = new THREE.Group(); moons.visible = false; moons.rotation.z = b.id === 'uranus' ? 1.3 : .1; g.add(moons);
  const list = (tint ? [] : MOONS[b.id] || []).map(([name, r, d, w, tn], i) => {
    const m = planet({ ...byId.moon, name }, sunU, tn); m.scale.setScalar(r); moons.add(m); return { name, r, d, w, tint: tn, g: m, a: i * 2.1 + 1 };
  });
  const q = new THREE.Matrix4();
  g.userData = { b, moons, list, ball, tick(dt, t) {
    ball.rotation.y += b.spin * dt;
    ball.getWorldPosition(C.value); rad.value = ball.getWorldScale(tmp).x;
    if (b.ring === 1) mat.uniforms.uInv.value.setFromMatrix4(q.extractRotation(ball.matrixWorld).transpose());
    if (moons.visible) for (const m of list) { const a = m.a - t * m.w; m.g.position.set(Math.cos(a) * m.d, 0, Math.sin(a) * m.d); m.g.updateMatrixWorld(true); m.g.userData.tick(dt, t); }
  } };
  return g;
}
const tmp = new THREE.Vector3();

function sun(b) {
  const g = new THREE.Group(), hot = { value: 0 };
  const ball = new THREE.Mesh(SPHERE, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: SUN_FS,
    uniforms: { uMap: { value: tex(b.tex) }, uT: shared.uT, uHot: hot } }));
  const cor = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ ...PREMUL, vertexShader: BILL_VS, fragmentShader: CORONA_FS,
    uniforms: { uT: shared.uT, uSize: { value: 3 }, uHot: hot } }));
  cor.frustumCulled = false; g.add(ball, cor);
  g.userData = { b, ball, hot, tick(dt) { ball.rotation.y += b.spin * dt; } };
  return g;
}

/* ---------- czarna dziura: śledzenie promieni w metryce Schwarzschilda ---------- */
export const screen = { uBg: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uSteps: { value: 90 } };
const HR = 12; // promień obszaru zakrzywienia w promieniach Schwarzschilda
const HOLE_FS = `
varying vec3 vL;uniform sampler2D uBg;uniform vec2 uRes;uniform vec3 uCam;uniform mat4 uM,uPV;uniform float uT,uSteps,uDisk,uFeed;
${NOISE}
vec4 disk(vec3 q,vec3 v){
 float r=length(q.xz);if(r<2.3||r>9.4)return vec4(0.);
 float ph=atan(q.z,q.x),om=2.6/pow(r,1.5),n=0.;
 for(int k=0;k<2;k++){ // dwie przenikające się fazy, żeby smugi nie zwijały się bez końca
  float f=fract(uT/16.+float(k)*.5),a=ph-om*(f*16.);
  vec3 s=vec3(cos(a),sin(a),0.)*(1.1+r*.12);
  float m=vn(vec3(s.xy*1.5,r*7.+float(k)*9.))*.5+vn(vec3(s.xy*2.2,r*19.))*.32+vn(vec3(s.xy*4.,r*3.))*.3;
  n+=m*(1.-abs(2.*f-1.));}
 float edge=smoothstep(2.3,2.9,r)*smoothstep(9.4,4.2,r);
 float d=edge*smoothstep(.22,.82,n+.3*smoothstep(5.,2.6,r));
 vec3 tv=normalize(vec3(-q.z,0.,q.x));
 float be=.5/sqrt(max(r-1.,.6)),dop=1./(1.+be*dot(tv,normalize(v)));
 float T=pow(2.7/r,1.15)*pow(dop,1.15)*(.45+.6*n)*(1.+uFeed*.7);
 vec3 c=mix(vec3(.55,.12,.01),vec3(1.,.46,.05),smoothstep(.12,.5,T));
 c=mix(c,vec3(1.,.76,.3),smoothstep(.45,.85,T));c=mix(c,vec3(1.,.97,.88),smoothstep(.85,1.5,T));
 return vec4(c*(.8+T*.3),clamp(d*(.45+T*.75),0.,1.));}
void main(){
 vec3 rd=normalize(vL-uCam),ro=uCam;float R=${HR.toFixed(1)};
 float bb=dot(ro,rd),cc=dot(ro,ro)-R*R,D=bb*bb-cc;if(D<0.)discard;
 float t0=max(-bb-sqrt(D),0.);vec3 p=ro+rd*t0,v=rd;
 float b=length(cross(ro,rd)),h2=b*b;vec4 acc=vec4(0.);bool cap=false;
 for(int i=0;i<110;i++){if(float(i)>=uSteps)break;
  float r=length(p);if(r<1.02){cap=true;break;}
  if(r>R*1.01&&dot(p,v)>0.)break;
  float dt=clamp(.13*r*(90./uSteps),.05,1.4);
  if(r<2.4)dt*=.6;
  v+=-1.5*h2*p/(r*r*r*r*r)*dt;vec3 q=p+v*dt;
  if(p.y*q.y<0.){vec3 x=mix(p,q,p.y/(p.y-q.y));vec4 c=disk(x,v)*vec4(1.,1.,1.,uDisk);
   acc.rgb+=(1.-acc.a)*c.rgb*c.a;acc.a+=(1.-acc.a)*c.a;if(acc.a>.985)break;}
  p=q;}
 if(!cap&&length(p)<1.7)cap=true;
 float w=smoothstep(R*.98,R*.45,b);
 vec3 dir=normalize(mix(rd,normalize(v),w));
 vec4 c=uPV*vec4(mat3(uM)*dir,0.);
 vec2 uv=c.xy/max(abs(c.w),1e-4)*.5+.5;
 vec2 me=gl_FragCoord.xy/uRes;if(w<=0.)uv=me;
 vec2 ov=max(abs(uv-.5)-.5,0.);uv=1.-abs(1.-mod(uv,2.));
 vec3 bg=textureLod(uBg,uv,0.).rgb*exp(-min(length(ov),4.)*.6);
 if(cap)bg=vec3(0.);
 // miękka pomarańczowa poświata dysku w powietrzu
 float gl=exp(-abs(b-3.2)*.55)*.2*uDisk*(1.-acc.a)*(cap?0.:1.)*smoothstep(R*.98,R*.5,b);
 vec3 col=bg*(1.-acc.a)+acc.rgb+vec3(1.,.42,.08)*gl;
 gl_FragColor=vec4(col,1.);
 vec4 cd=uPV*vec4(uM[3].xyz,1.);float z=cd.w>.02?cd.z/cd.w*.5+.5:.0;
 gl_FragDepth=clamp(z,0.,.99999);}`;

function hole(b) {
  const g = new THREE.Group(), axis = new THREE.Group();
  axis.rotation.set(.2, 0, -.2); g.add(axis);
  const cam = new THREE.Vector3(), M = new THREE.Matrix4(), PV = new THREE.Matrix4(), inv = new THREE.Matrix4(), disk = { value: 1 }, feed = { value: 0 };
  const m = new THREE.Mesh(LOW, new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, depthWrite: false, defines: {},
    vertexShader: `varying vec3 vL;void main(){vL=position*${(HR * 1.02).toFixed(2)};gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: HOLE_FS, uniforms: { ...screen, uT: shared.uT, uCam: { value: cam }, uM: { value: M }, uPV: { value: PV }, uDisk: disk, uFeed: feed } }));
  m.scale.setScalar(HR * 1.02 / 2.6); m.frustumCulled = false; axis.add(m);
  // Tuż przed narysowaniem: kopia ekranu, którą soczewka grawitacyjna zagina.
  m.onBeforeRender = (r, s, c) => {
    M.copy(axis.matrixWorld); inv.copy(M).invert();
    cam.setFromMatrixPosition(c.matrixWorld).applyMatrix4(inv).multiplyScalar(2.6);
    PV.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    if (screen.uBg.value) r.copyFramebufferToTexture(screen.uBg.value);
  };
  g.userData = { b, ball: m, axis, disk, feed, tick() {} };
  return g;
}

export function makeBody(id, sunU) {
  const b = byId[id], g = id === 'sun' ? sun(b) : id === 'hole' ? hole(b) : planet(b, sunU);
  g.userData.id = id; return g;
}
export function floorGlow() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: FLOOR_FS, uniforms: { uI: { value: .5 } } }));
  m.rotation.x = -Math.PI / 2; m.position.y = .002; m.renderOrder = -5; return m;
}
export { COSMOS, NOISE };
