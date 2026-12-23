import * as THREE from 'three';
import { byId, MOONS } from './data.js';
import { NOISE, COSMOS } from './glsl.js';
import { planetCanvas, nebula, constellation } from './deep.js';
import { kindOf, FLOW } from './planets.glsl.js';
import { roomSpin } from './spin.js';
import { makeSmall } from './small.js';

const loader = new THREE.TextureLoader();
const cache = {};
export function tex(name, ext = 'jpg') {
  return cache[name] ??= (() => {
    const t = name[0] === '~' ? new THREE.CanvasTexture(planetCanvas(byId[name.slice(1)].gen)) : loader.load(`textures/${name}.${ext}`);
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

// uPull: kierunek i siła pływów, które wyciągają planetę w stronę sąsiada
const VS = `varying vec2 vUv;varying vec3 vN,vW,vL,vA;uniform vec3 uPull;
void main(){vUv=uv;vL=position;vA=normalize(modelMatrix[1].xyz);vec4 w=modelMatrix*vec4(position,1.);float pk=length(uPull);if(pk>.001){vec3 e=uPull/pk,o=w.xyz-modelMatrix[3].xyz;float al=dot(o,e);w.xyz+=e*al*pk*(1.+.35*al/length(o))-(o-e*al)*pk*.3;}vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;

const PLANET_FS = `
varying vec2 vUv;varying vec3 vN,vW,vL,vA;
uniform sampler2D uMap,uNight,uClouds,uRing;uniform vec3 uSun,uC;uniform vec4 uAtmo;uniform float uT,uAmb,uBump,uGas;uniform mat3 uInv;uniform vec3 uTint;uniform float uHeat,uBurn,uIce,uTide;uniform vec4 uHit;
${NOISE}${FLOW}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
void main(){
 vec3 V=normalize(cameraPosition-vW),N=normalize(vN),L=normalize(uSun-vW);
 vec3 P=normalize(vL),glow,base=lin(surface(uMap,vUv,P,uT,glow)*uTint);
 float hot=max(uHeat,uBurn*.0);vec3 lava=vec3(0.);
 #if KIND>=5&&KIND!=12
  // rozgrzewanie: woda i zieleń znikają, potem skorupa ciemnieje i pęka lawą
  float lum=dot(base,vec3(.4)),dry=max(smoothstep(.15,.6,uHeat),uBurn),rn=fbm(P*5.+3.);
  base=mix(base,mix(vec3(.2,.11,.055),vec3(.45,.29,.15),rn+lum*.6),dry*(KIND==8?.92:.4));
  float ch=max(smoothstep(.55,.95,uHeat),uBurn);base=mix(base,vec3(.035,.026,.024)*(.6+rn*1.6),ch*.88);
  float rid=1.-abs(fbm(P*6.5+vec3(0.,uT*.015,0.))*2.-.94)*5.,rd=1.-abs(fbm(P.zxy*14.)*2.-.94)*4.;
  float face=.55+.45*smoothstep(-.3,.8,dot(normalize(vN),normalize(uSun-vW)));
  float melt=smoothstep(.45,1.,uHeat)*face,cr=max(melt,uTide*.95);
  lava=mix(vec3(1.,.2,.02),vec3(1.,.72,.28),smoothstep(.55,1.,rid))*(smoothstep(1.-cr*1.1,1.02,rid)+smoothstep(1.02-cr*.5,1.05,rd)*.5)*step(.02,cr)*1.5;
  lava+=vec3(1.,.3,.05)*melt*melt*.45*(.5+vn(P*8.+uT*.3));
  lava+=vec3(.9,.18,.02)*uBurn*(1.-uHeat)*.35*smoothstep(.8,1.,rid);
 #else
  base=mix(base,base*vec3(1.7,.85,.4)+vec3(.09,.025,.0),smoothstep(.1,.9,uHeat));base*=1.-uBurn*.35;
  lava=vec3(1.,.4,.12)*(uHeat*uHeat*.35*smoothstep(-.2,.9,dot(normalize(vN),normalize(uSun-vW)))+uTide*uTide*.25*smoothstep(.45,.7,fbm(P*6.+uT*.3)));
 #endif
 #if KIND==8
  float fr=smoothstep(1.02-uIce*1.1,.98-uIce*1.1+.12,abs(P.y)+(fbm(P*6.)-.47)*.35)*step(.01,uIce);
  base=mix(base,vec3(.72,.83,.92)*(.8+.3*fbm(P*12.)),fr*.93);
 #endif
 if(uHit.w>0.){float ht=uT-uHit.w;if(ht<14.){float hd=distance(P,uHit.xyz),e2=exp(-ht*.28);
  lava+=vec3(1.,.5,.13)*e2*(smoothstep(.34,.05,hd)*(.8+vn(P*22.+uT))+smoothstep(.07,.0,abs(hd-min(ht*.35,1.9)))*exp(-ht*.7)*1.2);base*=1.-.7*smoothstep(.36,.15,hd)*exp(-ht*.1);}}
 if(uBump>0.){ // relief z jasności tekstury
  // nachylenie z próbek mapy co 1,5 teksela (nie z pikseli ekranu, bo wtedy z bliska widać mozaikę)
  vec2 e=max(vec2(1.5)/vec2(textureSize(uMap,0)),fwidth(vG)*.75);float cs=max(sqrt(1.-P.y*P.y),.12);
  #define HT(o) dot(texture2D(uMap,vUv+o,.6).rgb,vec3(.333))
  float gx=(HT(vec2(e.x,0.))-HT(vec2(-e.x,0.)))/(2.*e.x*6.2832*cs),gy=(HT(vec2(0.,e.y))-HT(vec2(0.,-e.y)))/(2.*e.y*3.1416);
  vec3 E=normalize(cross(vA,N)),Q=cross(N,E);vec2 gg=vec2(gx,gy)*uBump*.028;gg/=1.+length(gg)*.6;N=normalize(N-E*gg.x-Q*gg.y);}
 float nl=dot(N,L),day=smoothstep(-.08,.9,nl)*1.05,geo=dot(normalize(vN),L);
 #ifdef EARTH
  float cl=texture2D(uClouds,vUv+vec2(uT*.0022+(vn(P*6.+uT*.03)-.5)*.012,(vn(P.zxy*6.-uT*.03)-.5)*.008)).r;
  float sh=texture2D(uClouds,vUv+vec2(uT*.0022+.0035,.002)).r;
  float vap=smoothstep(.1,.35,uHeat)*(1.-smoothstep(.4,.7,uHeat));cl=clamp(cl*(1.+vap*1.6)+vap*.25*fbm(P*5.+uT*.1),0.,1.)*(1.-max(smoothstep(.5,.8,uHeat),uBurn));sh*=1.-max(smoothstep(.5,.8,uHeat),uBurn);
  float sea=smoothstep(.0,.06,base.b-base.r)*(1.-smoothstep(.1,.5,uHeat))*(1.-uBurn)*(1.-fr*.8);
  float sp=pow(max(dot(reflect(-L,N),V),0.),38.)*sea*(1.-cl);
  base=base*1.25*(1.-.45*smoothstep(.16,.9,sh));
  base=mix(base,vec3(.95),smoothstep(.17,.85,cl));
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
  c+=lin(texture2D(uNight,vUv).rgb)*vec3(1.6,1.25,.8)*1.6*smoothstep(.12,-.12,geo)*(1.-.7*cl)*(1.-smoothstep(.1,.3,max(uHeat,uBurn)))*(1.-uIce*.9);
 #endif
 c+=lava;c+=glow*(1.-smoothstep(-.1,.35,geo)*.75);
 #if KIND==8
  c+=vec3(.75,.85,1.)*bolt(P,uT,1.7)*cl*2.*smoothstep(.15,-.1,geo);
  float la=abs(P.y),au=smoothstep(.05,.0,abs(la-.915-.02*vn(vec3(P.xz*3.,uT*.3))))*fbm(vec3(P.xz*9.+uT*.25,uT*.4))*2.;
  c+=mix(vec3(.05,1.,.45),vec3(.55,.2,1.),smoothstep(.9,.95,la))*au*smoothstep(.2,-.15,geo)*.9*(1.-max(smoothstep(.3,.7,uHeat),uBurn));
 #endif
 #if KIND==7
  c+=vec3(1.,.35,.08)*smoothstep(.75,1.,geo)*(.1+.08*vn(P*20.+uT));
 #endif
 c=mix(c,uAtmo.rgb*(smoothstep(-.25,.6,geo)+uAmb*.4),pow(1.-nv,3.)*.75*uAtmo.a);
 gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}`;

const ATMO_FS = `varying vec3 vN,vW;uniform vec3 uSun;uniform vec4 uAtmo;uniform float uAmb;
void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);
 float f=clamp(-dot(N,V)/.42,0.,1.);f=pow(f,2.2);
 float d=smoothstep(-.35,.5,dot(N,normalize(uSun-vW)))+uAmb*.3;
 float a=f*d*uAtmo.a*.8;gl_FragColor=vec4(uAtmo.rgb*a,a*.6);}`;

const RING_FS = `varying vec3 vL,vW,vN;uniform sampler2D uRing;uniform vec3 uSun,uC;uniform float uAmb,uRad,uT;${NOISE}
void main(){float r=length(vL.xy);vec4 c;
 #ifdef URANUS
  float a=smoothstep(.012,.0,abs(r-1.98))*.7+smoothstep(.006,.0,abs(r-1.75))*.25+smoothstep(.006,.0,abs(r-1.64))*.2+smoothstep(.006,.0,abs(r-1.86))*.25;
  c=vec4(vec3(.72,.78,.8),a);
 #else
  c=texture2D(uRing,vec2((r-1.24)/1.03,.5));
  float ph=atan(vL.y,vL.x)-mod(uT*.55/pow(r,1.5),6.2832);float gr=vn(vec3(r*90.,cos(ph)*60.,sin(ph)*60.));
  c.rgb*=.78+.5*gr;c.rgb+=smoothstep(.93,.99,gr)*.45;
 #endif
 vec3 L=normalize(uSun-vW),p=vW-uC;float t=dot(-p,L);
 float s=t>0.?smoothstep(uRad*.97,uRad*1.03,length(p+L*t)):1.;
 float lit=mix(.12+uAmb*.5,1.05,s);
 gl_FragColor=vec4(c.rgb*lit*c.a,c.a);}`;

const SUN_FS = `varying vec2 vUv;varying vec3 vN,vW,vL;uniform sampler2D uMap;uniform float uT,uHot,uRed;uniform vec3 uA,uB,uD;uniform float uCell;${NOISE}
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
 #ifdef STAR
  vec3 q=vL*4.*uCell;float g1=fbm(q*1.6+vec3(uT*.05,-uT*.04,uT*.03)),g2=fbm(q*4.2+g1*3.+vec3(-uT*.1,uT*.08,0.));
  l=g1*.75+g2*.62+smoothstep(.5,.72,g1)*.25-.2;
  c=mix(uA,uB,smoothstep(.12,.52,l));c=mix(c,uD,smoothstep(.45,.9,l));c+=uB*pow(1.-nv,2.6)*.7;c*=.86+.24*nv;
 #endif
 c=mix(c,mix(vec3(.5,.05,.01),vec3(1.,.5,.2),smoothstep(.3,.95,dot(c,vec3(.4,.4,.2)))),uRed);
 c=mix(c,vec3(1.,.95,.88),uHot*.85);
 gl_FragColor=vec4(c,1.);}`;
// nadolbrzymy nie są idealnymi kulami: powierzchnia faluje
const STAR_VS = `varying vec2 vUv;varying vec3 vN,vW,vL;uniform float uLump,uT;${NOISE}
void main(){vUv=uv;vL=position;float d=(fbm(position*1.5+vec3(uT*.05,uT*.03,-uT*.04))-.47)*2.*uLump;vec4 w=modelMatrix*vec4(position*(1.+d),1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;

const BILL_VS = `varying vec2 vP;uniform float uSize;void main(){vP=position.xy;
 vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);
 c.xy+=position.xy*uSize*s;gl_Position=projectionMatrix*c;}`;
const CORONA_FS = `varying vec2 vP;uniform float uT,uSize,uHot,uRed;uniform vec3 uA,uB,uD;${NOISE}
void main(){float r=length(vP)*uSize;if(r>uSize)discard;
 vec2 d=vP/max(length(vP),1e-4);
 float ray=fbm(vec3(d*2.6,uT*.13))*1.15+vn(vec3(d*9.,uT*.25-r*.8))*.3;
 float x=max(r-.97,0.);
 float g=exp(-x*mix(6.5,2.6,smoothstep(.35,.95,ray)))*(.55+ray*.7);
 g*=smoothstep(uSize,uSize*.45,r);
 float a=clamp(g,0.,1.);
 vec3 c=mix(vec3(.95,.24,.02),vec3(1.,.72,.25),smoothstep(.35,1.,g));
 #ifdef STAR
  c=mix(mix(uA,uB,.6),uD,smoothstep(.35,1.,g));
 #endif
 c=mix(c,vec3(1.,.28,.08),uRed*.85);c=mix(c,vec3(1.,.93,.82),uHot*.7);
 gl_FragColor=vec4(c*a,a*.72);}`;

const FLOOR_FS = `varying vec2 vUv;uniform float uI;uniform vec3 uC;void main(){float r=length(vUv-.5)*2.;float a=pow(max(1.-r,0.),2.2)*uI;gl_FragColor=vec4(uC*a,0.);}`;

function planet(b, sunU, tint) {
  const g = new THREE.Group(), axis = new THREE.Group();
  axis.rotation.z = b.tilt * Math.PI / 180; g.add(axis); const spin = roomSpin(tint ? '' : b.id) ?? b.spin;
  const at = new THREE.Vector4(...(b.atmo || [0, 0, 0, 0])), at0 = at.clone(), warm = new THREE.Vector4(1, .5, .18, 1),
    fx = { heat: { value: b.hot || 0 }, burn: { value: 0 }, ice: { value: 0 }, tide: { value: 0 }, pull: { value: new THREE.Vector3() }, hit: { value: new THREE.Vector4(0, 0, 0, -1) }, tail: { value: b.id === 'mercury' ? 1 : 0 }, atmo(h, bu) { const w = at0.w; at.copy(at0).lerp(warm, Math.min(1, h * 1.3)); at.w = b.gas ? w + h * .5 : w * (1 - .85 * Math.max(bu, 0)) + (b.atmo ? h * (1 - bu) * .4 : 0); this.tail.value = Math.max(b.id === 'mercury' ? 1 : 0, h > .12 ? Math.min(1.7, (h - .12) * 2.2) * (b.gas ? 1 : 1 - bu * .6) : 0); } }, C = { value: new THREE.Vector3() };
  const defines = { KIND: kindOf(b.id), SEED: (b.gen?.s || 0).toFixed(1), SPOT: 'vec2(.367,.388)' }; if (b.id === 'earth') defines.EARTH = 1; if (b.ring === 1) defines.RING = 1;
  const mat = new THREE.ShaderMaterial({ defines, vertexShader: VS, fragmentShader: PLANET_FS, uniforms: {
    uMap: { value: tex(b.tex) }, uHeat: fx.heat, uBurn: fx.burn, uIce: fx.ice, uTide: fx.tide, uPull: fx.pull, uHit: fx.hit, uTint: { value: new THREE.Color(...(tint || (b.id === 'mercury' ? [1.55, 1.45, 1.35] : [1, 1, 1]))) }, uSun: sunU, uAtmo: { value: at }, uT: shared.uT, uAmb: shared.uAmb, uC: C,
    uBump: { value: b.bump || 0 }, uGas: { value: b.gas ? 1 : 0 }, uInv: { value: new THREE.Matrix3() },
    uNight: { value: b.id === 'earth' ? tex('earth_nightmap') : null }, uClouds: { value: b.id === 'earth' ? tex('earth_clouds') : null },
    uRing: { value: b.ring === 1 ? tex('saturn_ring', 'png') : null } } });
  const ball = new THREE.Mesh(SPHERE, mat); axis.add(ball);
  const rad = { value: 1 };
  if (!tint && b.id !== 'moon') g.add(tail(sunU, fx.tail, { mercury: [1, .72, .3], earth: [.6, .82, 1], venus: [1, .85, .5], mars: [1, .55, .35], uranus: [.6, .95, 1], neptune: [.45, .65, 1] }[b.id] || [1, .8, .55]));
  if (b.atmo) {
    const m = new THREE.Mesh(LOW, new THREE.ShaderMaterial({ ...PREMUL, side: THREE.BackSide, vertexShader: VS, fragmentShader: ATMO_FS,
      uniforms: { uSun: sunU, uAtmo: { value: at }, uAmb: shared.uAmb, uPull: fx.pull } }));
    m.scale.setScalar(b.id === 'earth' ? 1.09 : 1.06); g.add(m);
  }
  if (b.ring) {
    const m = new THREE.Mesh(new THREE.RingGeometry(b.ring === 1 ? 1.24 : 1.6, b.ring === 1 ? 2.27 : 2.02, 160, 1),
      new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, defines: b.ring === 2 ? { URANUS: 1 } : {}, vertexShader: VS, fragmentShader: RING_FS,
        uniforms: { uRing: mat.uniforms.uRing, uSun: sunU, uC: C, uAmb: shared.uAmb, uRad: rad, uT: shared.uT } }));
    m.rotation.x = -Math.PI / 2; axis.add(m);
  }
  const moons = new THREE.Group(); moons.visible = false; moons.rotation.z = b.id === 'uranus' ? 1.3 : .1; g.add(moons);
  const list = (tint ? [] : MOONS[b.id] || []).map(([name, r, d, w, tn], i) => {
    const m = planet({ ...byId.moon, name }, sunU, tn); m.scale.setScalar(r); moons.add(m); return { name, r, d, w, tint: tn, g: m, a: i * 2.1 + 1 };
  });
  const q = new THREE.Matrix4();
  g.userData = { b, moons, list, ball, axis, fx, tick(dt, t) {
    ball.rotation.y += spin * dt;
    ball.getWorldPosition(C.value); rad.value = ball.getWorldScale(tmp).x;
    if (b.ring === 1) mat.uniforms.uInv.value.setFromMatrix4(q.extractRotation(ball.matrixWorld).transpose());
    if (moons.visible) for (const m of list) { const a = m.a - t * m.w; if (!m.dyn) m.g.position.set(Math.cos(a) * m.d, 0, Math.sin(a) * m.d); m.g.updateMatrixWorld(true); m.g.userData.tick(dt, t); }
  } };
  return g;
}
const tmp = new THREE.Vector3();
/* Protuberancje: łuki plazmy, które wyrastają ze Słońca i opadają */
function loops() {
  const g = new THREE.Group(), up = new THREE.Vector3(0, 1, 0), arcs = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, .15, 10, 48, Math.PI), new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: { uT: shared.uT, uS: { value: i * 3.7 }, uL: { value: 0 } },
      vertexShader: 'varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader: `varying vec2 vUv;varying vec3 vN,vV;uniform float uT,uS,uL;${NOISE}void main(){float n=fbm(vec3(vUv.x*9.-uT*.9,vUv.y*5.,uS+uT*.2));float a=smoothstep(.25,.55,n)*pow(abs(dot(normalize(vN),vV)),1.2)*uL;gl_FragColor=vec4(mix(vec3(1.,.28,.03),vec3(1.,.8,.4),smoothstep(.4,.7,n))*a,a*.7);}` }));
    arcs.push({ m, k: null, d: new THREE.Vector3() }); g.add(m);
  }
  return { g, tick(t) { arcs.forEach((o, i) => {
    const x = t / (7 + i * 1.3) + i * .37, k = Math.floor(x), f = x - k, l = Math.sin(f * Math.PI);
    if (o.k !== k) { o.k = k; const r = n => { const v = Math.sin(k * 91.7 + i * 37.3 + n * 12.9) * 43758.5; return v - Math.floor(v); }, z = r(1) * 1.4 - .7, a = r(2) * 6.283, s = Math.sqrt(1 - z * z);
      o.d.set(Math.cos(a) * s, z, Math.sin(a) * s); o.m.quaternion.setFromUnitVectors(up, o.d).multiply(new THREE.Quaternion().setFromAxisAngle(up, r(3) * 3)); o.w = .1 + r(4) * .14; o.h = 1 + r(5) * 1.4; }
    o.m.position.copy(o.d).multiplyScalar(.98); o.m.scale.set(o.w * (.8 + f * .4), o.w * o.h * (.1 + l), o.w); o.m.material.uniforms.uL.value = Math.min(1, l * 1.8); }); } };
}
/* Ogon: Merkury ma go zawsze, inne planety, gdy Słońce odparowuje ich atmosferę */
function tail(sunU, str, col) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: { uT: shared.uT, uSun: sunU, uA: str, uCol: { value: new THREE.Color(...col) } },
    vertexShader: `uniform vec3 uSun;varying vec2 vP;void main(){vec3 c=modelMatrix[3].xyz;float s=length(modelMatrix[0].xyz);vec3 a=normalize(c-uSun),b=normalize(cross(a,cameraPosition-c));vP=vec2(uv.x,uv.y*2.-1.);
     gl_Position=projectionMatrix*viewMatrix*vec4(c+a*uv.x*6.*s+b*vP.y*s*(1.05+uv.x*.9),1.);}`,
    fragmentShader: `varying vec2 vP;uniform float uT,uA;uniform vec3 uCol;${NOISE}void main(){if(uA<=0.)discard;float n=vn(vec3(vP.x*9.-uT*1.6,vP.y*3.5,uT*.3));float a=pow(1.-vP.x,1.8)*smoothstep(1.,.1,abs(vP.y))*(.35+.65*n)*.5*smoothstep(0.,.1,vP.x)*uA;gl_FragColor=vec4(uCol*a,a*.25);}` }));
  m.frustumCulled = false; return m;
}

/* Dżety czarnych dziur i wiązki pulsara: smuga wzdłuż osi obiektu, zawsze zwrócona bokiem do patrzącego */
function jets(str, col, len, wid, from) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 1, 2), new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: { uT: shared.uT, uJ: str, uC: { value: new THREE.Color(...col) }, uL: { value: new THREE.Vector3(len, wid, from) } },
    vertexShader: `uniform vec3 uL;varying vec2 vP;void main(){vec3 c=modelMatrix[3].xyz,a=modelMatrix[1].xyz;float s=length(a);a/=s;vec3 b=normalize(cross(a,cameraPosition-c));vP=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(c+a*position.y*uL.x*s+b*position.x*uL.y*s,1.);}`,
    fragmentShader: `varying vec2 vP;uniform float uT,uJ;uniform vec3 uC,uL;${NOISE}void main(){if(uJ<=.01)discard;float y=abs(vP.y),d=y*uL.x;if(d<uL.z)discard;float w=.1+.5*y,x=abs(vP.x)/w,s=sign(vP.y);
     float n=fbm(vec3(vP.x*5.,d*1.3-uT*2.6,s*7.)),k=.6+.6*sin(d*3.2-uT*5.+n*4.);float a=(exp(-x*x*3.5)*.55*(.4+n)+exp(-x*x*40.)*(.6+.5*k))*pow(1.-y,1.4)*smoothstep(uL.z,uL.z+.5,d)*uJ;a=clamp(a,0.,1.);
     gl_FragColor=vec4(mix(uC,vec3(1.),exp(-x*x*50.)*.75*(1.-y))*a,a*.45);}` }));
  m.frustumCulled = false; m.renderOrder = 4; return m;
}
function star(b) {
  const g = new THREE.Group(), axis = new THREE.Group(), hot = { value: 0 }, red = { value: 0 }, col = Object.fromEntries(['uA', 'uB', 'uD'].map((k, i) => [k, { value: new THREE.Vector3(...b.c[i]) }])); axis.rotation.z = b.tilt * Math.PI / 180; g.add(axis);
  const ball = new THREE.Mesh(SPHERE, new THREE.ShaderMaterial({ defines: { STAR: 1 }, vertexShader: STAR_VS, fragmentShader: SUN_FS, uniforms: { uMap: { value: tex('sun') }, uT: shared.uT, uHot: hot, uRed: red, uCell: { value: b.cell || 1 }, uLump: { value: b.lump || 0 }, ...col } }));
  const cor = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ ...PREMUL, defines: { STAR: 1 }, vertexShader: BILL_VS, fragmentShader: CORONA_FS, uniforms: { uT: shared.uT, uSize: { value: b.cor || 3 }, uHot: hot, uRed: red, ...col } }));
  cor.frustumCulled = false; g.add(cor); axis.add(ball); const lp = b.loops ? loops() : null; if (lp) ball.add(lp.g);
  if (b.flat) axis.scale.y = b.flat;
  if (b.beam) { const h = new THREE.Group(); h.rotation.z = .6; h.add(jets({ value: 1 }, [.45, .7, 1], 9, 1.7, .8)); ball.add(h); }
  g.userData = { b, ball, hot, red, tick(dt, t) { ball.rotation.y += b.spin * dt; if (b.pul) axis.scale.setScalar(1 + b.pul * Math.sin(t * 1.4)); lp?.tick(t); } };
  return g;
}
function sun(b) {
  const g = new THREE.Group(), hot = { value: 0 }, red = { value: 0 };
  const ball = new THREE.Mesh(SPHERE, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: SUN_FS,
    uniforms: { uMap: { value: tex(b.tex) }, uT: shared.uT, uHot: hot, uRed: red } }));
  const cor = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ ...PREMUL, vertexShader: BILL_VS, fragmentShader: CORONA_FS,
    uniforms: { uT: shared.uT, uSize: { value: 3 }, uHot: hot, uRed: red } }));
  const lp = loops(); cor.frustumCulled = false; g.add(ball, cor); ball.add(lp.g);
  g.userData = { b, ball, hot, red, tick(dt, t) { ball.rotation.y += b.spin * dt; lp.tick(t); } };
  return g;
}

/* ---------- czarna dziura: śledzenie promieni w metryce Schwarzschilda ---------- */
export const screen = { uBg: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uSteps: { value: 90 } };
const HR = 12; // promień obszaru zakrzywienia w promieniach Schwarzschilda
const HOLE_FS = `
varying vec3 vL;uniform sampler2D uBg;uniform vec2 uRes;uniform vec3 uCam;uniform mat4 uM,uPV;uniform float uT,uSteps,uDisk,uFeed,uOut;uniform vec4 uTint;
${NOISE}
vec4 disk(vec3 q,vec3 v){
 float r=length(q.xz);if(r<2.3||r>uOut)return vec4(0.);
 float ph=atan(q.z,q.x),om=2.6/pow(r,1.5),n=0.;
 for(int k=0;k<2;k++){ // dwie przenikające się fazy, żeby smugi nie zwijały się bez końca
  float f=fract(uT/16.+float(k)*.5),a=ph-om*(f*16.);
  vec3 s=vec3(cos(a),sin(a),0.)*(1.1+r*.12);
  float m=vn(vec3(s.xy*1.5,r*7.+float(k)*9.))*.5+vn(vec3(s.xy*2.2,r*19.))*.32+vn(vec3(s.xy*4.,r*3.))*.3;
  n+=m*(1.-abs(2.*f-1.));}
 float edge=smoothstep(2.3,2.9,r)*smoothstep(uOut,uOut*.45,r);
 float d=edge*smoothstep(.22,.82,n+.3*smoothstep(5.,2.6,r));
 vec3 tv=normalize(vec3(-q.z,0.,q.x));
 float be=.5/sqrt(max(r-1.,.6)),dop=1./(1.+be*dot(tv,normalize(v)));
 float T=pow(2.7/r,1.15)*pow(dop,1.15)*(.45+.6*n)*(1.+uFeed*.7);
 vec3 c=mix(vec3(.55,.12,.01),vec3(1.,.46,.05),smoothstep(.12,.5,T));
 c=mix(c,vec3(1.,.76,.3),smoothstep(.45,.85,T));c=mix(c,vec3(1.,.97,.88),smoothstep(.85,1.5,T));
 c=mix(c,min(dot(c,vec3(.5,.42,.2))*1.25*mix(uTint.rgb,vec3(1.),smoothstep(.8,1.5,T)*.7),1.2),uTint.a);
 return vec4(c*(.8+T*.3),clamp(d*(.45+T*.75),0.,1.));}
void main(){
 vec3 rd=normalize(vL-uCam),ro=uCam;float R=${HR.toFixed(1)};
 float bb=dot(ro,rd),cc=dot(ro,ro)-R*R,D=bb*bb-cc;if(D<0.)discard;
 float t0=max(-bb-sqrt(D),0.);vec3 p=ro+rd*t0,v=rd;
 float b=length(cross(ro,rd)),h2=b*b;vec4 acc=vec4(0.);bool cap=false;
 for(int i=0;i<110;i++){if(float(i)>=uSteps)break;
  float r=length(p);if(r<1.02){cap=true;break;}
  if(r>R*1.01&&dot(p,v)>0.)break;
  float dt=clamp((b>6.?.24:.13)*r*(90./uSteps),.05,2.2);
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
 vec3 col=bg*(1.-acc.a)+acc.rgb+mix(vec3(1.,.42,.08),uTint.rgb,uTint.a)*gl;
 gl_FragColor=vec4(col,1.);
 vec4 cd=uPV*vec4(uM[3].xyz,1.);float z=cd.w>.02?cd.z/cd.w*.5+.5:.0;
 gl_FragDepth=clamp(z,0.,.99999);}`;

function hole(b) {
  const g = new THREE.Group(), axis = new THREE.Group();
  axis.rotation.set(.2, 0, -.2); g.add(axis);
  const cam = new THREE.Vector3(), M = new THREE.Matrix4(), PV = new THREE.Matrix4(), inv = new THREE.Matrix4(), disk = { value: b.disk ?? 1 }, feed = { value: b.feed || 0 }, out = { value: 9.4 }, jet = { value: b.jet || 0 };
  const m = new THREE.Mesh(LOW, new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, depthWrite: false, defines: {},
    vertexShader: `varying vec3 vL;void main(){vL=position*${(HR * 1.02).toFixed(2)};gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: HOLE_FS, uniforms: { ...screen, uT: shared.uT, uCam: { value: cam }, uM: { value: M }, uPV: { value: PV }, uDisk: disk, uFeed: feed, uOut: out, uTint: { value: new THREE.Vector4(...(b.tint || [1, 1, 1, 0])) } } }));
  m.scale.setScalar(HR * 1.02 / 2.6); m.frustumCulled = false; axis.add(m);
  // Tuż przed narysowaniem: kopia ekranu, którą soczewka grawitacyjna zagina.
  m.onBeforeRender = (r, s, c) => {
    M.copy(axis.matrixWorld); inv.copy(M).invert();
    cam.setFromMatrixPosition(c.matrixWorld).applyMatrix4(inv).multiplyScalar(2.6);
    PV.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    if (screen.uBg.value) r.copyFramebufferToTexture(screen.uBg.value);
  };
  axis.add(jets(jet, b.tint && b.tint[2] > .8 ? [.5, .72, 1] : [.62, .72, 1], 7.5, 1.1, .9));
  g.userData = { b, ball: m, axis, disk, feed, out, jet, boost: 0, tick(dt, t) { this.boost *= Math.exp(-dt * .16); jet.value = Math.min(1.15, (b.jet || 0) + this.boost); if (b.flare) { const f = Math.pow(Math.max(0, Math.sin(t * .5)), 6); if (!this.busy) feed.value = f * 1.3; jet.value += f * .5; } } };
  return g;
}

export function makeBody(id, sunU) {
  const b = byId[id], g = id === 'sun' ? sun(b) : b.k === 'star' ? star(b) : b.k === 'hole' ? hole(b) : b.k === 'neb' ? nebula(b, shared.uT) : b.k === 'con' ? constellation(b, shared.uT) : ['comet', 'belt', 'craft'].includes(b.k) ? makeSmall(b, sunU, shared.uT) : planet(b, sunU);
  g.userData.id = id; return g;
}
export function floorGlow(col = [1, .5, .13]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: FLOOR_FS, uniforms: { uI: { value: .5 }, uC: { value: new THREE.Vector3(...col) } } }));
  m.rotation.x = -Math.PI / 2; m.position.y = .002; m.renderOrder = -5; return m;
}
export { COSMOS, NOISE, SPHERE };
