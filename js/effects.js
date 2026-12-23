import * as THREE from 'three';
import { NOISE, COSMOS } from './glsl.js';
import { tex, shared, screen } from './bodies.js';

const OVER = { depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export const W = 2.7, H = 2.7; // połowa szerokości pokoju, wysokość [m]

/* Przyciemnienie obrazu z kamery */
export function dimmer() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...OVER, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform float uA;uniform vec3 uTint;void main(){gl_FragColor=vec4(uTint,uA);}', uniforms: { uA: { value: .3 }, uTint: { value: new THREE.Color(0, 0, 0) } } }));
  m.frustumCulled = false; m.renderOrder = -9; return m;
}

/* Mapa pęknięć: komórki Voronoi z poszarpanymi krawędziami, liczona raz na GPU */
export function bakeCracks(renderer) {
  const rt = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
  varying vec2 v;
  float h(vec2 p,float s){return fract(sin(dot(p,vec2(127.1,311.7))+s*74.7)*43758.5453);}
  float n(vec2 p,float per,float s){p*=per;vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   vec2 a=mod(i,per),b=mod(i+1.,per);return mix(mix(h(a,s),h(vec2(b.x,a.y),s),f.x),mix(h(vec2(a.x,b.y),s),h(b,s),f.x),f.y);}
  vec2 vor(vec2 u,float N,float s){vec2 x=u*N,i=floor(x),f=fract(x),mr,mg;float md=9.,id=0.;
   for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec2 g=vec2(z,y),c=mod(i+g,N);vec2 r=g+vec2(h(c,s),h(c,s+3.))*.86-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;id=h(c,s+7.);}}
   md=9.;for(int y=-2;y<=2;y++)for(int z=-2;z<=2;z++){vec2 g=mg+vec2(z,y),c=mod(i+g,N);vec2 r=g+vec2(h(c,s),h(c,s+3.))*.86-f;
    if(dot(mr-r,mr-r)>1e-5)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return vec2(md,id);}
  void main(){vec2 w=vec2(n(v,8.,1.)+.5*n(v,20.,2.)+.28*n(v,52.,3.),n(v,8.,4.)+.5*n(v,20.,5.)+.28*n(v,52.,6.))-.89;
   vec2 a=vor(v+w*.075,5.,1.),b=vor(v+w*.05,12.,9.);
   gl_FragColor=vec4(a.x*1.6,a.y,b.x*1.6,n(v,6.,8.)*.65+n(v,17.,9.)*.35);}` });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q);
  renderer.setRenderTarget(rt); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null);
  m.dispose(); return rt.texture;
}

const BOX_VS = `varying vec3 vW,vP,vF;void main(){vF=normal;vP=position*vec3(${2 * W},${H},${2 * W});vec4 w=modelMatrix*vec4(vP,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

/* Pokój pęka i odsłania kosmos */
export function shell() {
  const u = { uCr: { value: null }, uSky: { value: tex('stars_milky_way') }, uT: shared.uT, uGrow: { value: 0 }, uOpen: { value: 0 }, uEpi: { value: new THREE.Vector3() } };
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({ ...OVER, side: THREE.BackSide, uniforms: u, vertexShader: BOX_VS, fragmentShader: `
  varying vec3 vW,vP,vF;uniform sampler2D uCr;uniform float uT,uGrow,uOpen;uniform vec3 uEpi;${NOISE}${COSMOS}
  void main(){vec3 V=normalize(vW-cameraPosition),f=abs(vF);
   vec2 uv=(f.y>.5?vP.xz:f.x>.5?vP.zy:vP.xy+vec2(1.1,.4))/2.7+(vF.x+vF.z*2.)*.31;
   vec4 k=texture2D(uCr,uv);float d=k.r,d2=k.b,dist=distance(vW,uEpi);
   float g=clamp((uGrow*8.5-dist+(k.a-.5)*2.6)/1.6,0.,1.);
   float on=smoothstep(.62,.38,k.a-g*.12-uOpen*.8);
   float o=clamp(uOpen*2.5-k.g*.9-dist*.11,0.,1.)*g;
   float th=o*1.05-.004,wd=(.006+.03*k.a*k.a)*g*on;
   float fl=.8+.2*vn(vec3(uv*9.,uT*2.));
   float core=smoothstep(wd,wd*.35,d)*g*on;
   float halo=(exp(-max(d-max(th,wd),0.)*26.)*.75+exp(-max(d-max(th,wd),0.)*7.)*.2)*g*on*fl;
   float fine=smoothstep(.022,.004,d2)*g*smoothstep(.5,.75,k.a+g*.1)*.7*(1.-o);
   float in_=smoothstep(th+.006,th-.006,d)*step(.001,o);
   vec3 st=mix(vec3(.45,.16,.02),vec3(1.,.72,.28),pow(vn(vec3(V.xy*vec2(5.,60.),uT*.6)),2.)*1.4+.1);
   float ripe=smoothstep(.1,.55,o);
   vec3 sky=mix(st,cosmos(V),ripe);
   sky+=vec3(1.,.5,.1)*exp(-max(th-d,0.)*20.)*(1.-smoothstep(.85,1.,o));
   float ga=clamp(halo+fine*.6+core,0.,1.);
   vec3 gc=mix(vec3(1.,.42,.05),vec3(1.,.9,.6),clamp(core+halo*halo*.5,0.,1.))*ga;
   gl_FragColor=mix(vec4(gc,ga*.85),vec4(sky,1.),in_);}` }));
  m.frustumCulled = false; m.renderOrder = -8; m.visible = false; m.userData.u = u; return m;
}

/* Tło podglądu 3D: umowny pokój albo kosmos */
export function studioRoom() {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: BOX_VS, fragmentShader: `
  varying vec3 vW,vP,vF;${NOISE}
  float win(vec2 p,vec2 c,vec2 s){vec2 d=abs(p-c)-s;return max(d.x,d.y);}
  void main(){vec3 c;float ao=1.;
   if(vF.y<-.5){vec2 p=vP.xz*1.0;float row=floor(p.x/.14),y=p.y+mod(row,2.)*.45+h11(vec3(row,1.,2.))*.6;
     vec2 q=vec2(fract(p.x/.14),fract(y/.95));float id=h11(vec3(row,floor(y/.95),4.));
     float gr=vn(vec3(p.x*70.,p.y*5.,id*9.));c=mix(vec3(.36,.24,.15),vec3(.5,.35,.22),id*.7+gr*.3);
     c*=smoothstep(0.,.05,min(q.x,1.-q.x))*.35+.65;c*=smoothstep(0.,.008,min(q.y,1.-q.y))*.35+.65;
     c+=vec3(.32,.33,.35)*exp(-abs(vP.x*.9)*1.1)*exp(-(vP.z+2.7)*.8)*(.6+gr*.4);}
   else if(vF.y>.5)c=vec3(.62,.61,.6);
   else{c=vec3(.58,.565,.55)*(.97+.03*vn(vP*40.));c*=vP.y<-1.27?.75:1.;
    if(vF.z<-.5){float a=win(vP.xy,vec2(0.,.15),vec2(1.15,.75));
      if(a<0.){float mu=min(abs(vP.x),abs(vP.y-.45));c=a>-.05||mu<.022?vec3(.86):mix(vec3(.72,.77,.84),vec3(.92,.94,.97),smoothstep(-.6,.9,vP.y));}
      else if(a<.03)c*=.7;
      float cu=smoothstep(.02,.0,abs(abs(vP.x)-1.55)-.36);
      c=mix(c,vec3(.23,.19,.17)*(.65+.6*pow(.5+.5*sin(vP.x*58.+sin(vP.y)*.6),1.5)),cu);}}
   vec3 e=vec3(${W},${H / 2},${W})-abs(vP);float m1=min(max(e.x,e.y),min(max(e.y,e.z),max(e.x,e.z)));
   c*=.62+.38*smoothstep(0.,.9,m1);c*=.72+.28*smoothstep(2.7,-2.7,vP.z);
   gl_FragColor=vec4(c,1.);}` }));
  m.position.y = H / 2; m.frustumCulled = false; m.renderOrder = -10; return m;
}
export function studioSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { uSky: { value: tex('stars_milky_way') } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',
    fragmentShader: `varying vec3 d;${NOISE}${COSMOS}void main(){gl_FragColor=vec4(cosmos(normalize(d)),1.);}` }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

/* Iskry wybuchu: każda to smuga między dwoma położeniami w czasie */
export function sparks(N = 2600) {
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = N;
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(N * 4), b = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const z = Math.random() * 2 - 1, p = Math.random() * 6.283, s = Math.sqrt(1 - z * z);
    a.set([Math.cos(p) * s, z, Math.sin(p) * s, .25 + Math.pow(Math.random(), 1.6) * 4.4], i * 4);
    b.set([Math.random(), Math.random(), Math.random()], i * 3);
  }
  g.setAttribute('aD', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(b, 3));
  const u = { uP: { value: 0 }, uAsp: { value: 1 }, uK: { value: 1 } }; // uK: 1 = iskry wracają do czarnej dziury, 0 = odlatują
  const mk = side => new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...u, uSide: { value: side } }, vertexShader: `uniform float uSide;attribute vec4 aD;attribute vec3 aS;uniform float uP,uAsp,uK;varying vec2 vQ;varying vec3 vC;varying float vA;
    vec3 at(float t){float r=aD.w*(1.-exp(-1.5*t))/1.5;
     float pull=smoothstep(3.+aS.y*5.,9.+aS.y*5.,t)*uK;r=mix(r,.02,pull);
     float an=.35*t*(.3+aS.x)+pull*7.*(1.-aS.z*.5);vec3 d=aD.xyz;d.y*=1.-pull*.7;
     float c=cos(an),s=sin(an);d=vec3(c*d.x-s*d.z,d.y,s*d.x+c*d.z);
     return d*r+vec3(sin(t*1.3+aS.x*20.),sin(t+aS.y*20.)-.4,cos(t*1.1+aS.z*20.))*.05*min(t,2.);}
    void main(){float t=uP;vec4 p0=projectionMatrix*modelViewMatrix*vec4(at(t),1.),p1=projectionMatrix*modelViewMatrix*vec4(at(max(t-.05-.03*aS.x,0.)),1.);
     float life=smoothstep(0.,.04,t)*(1.-smoothstep(8.+aS.y*5.,9.5+aS.y*5.,t));
     vA=life*(1.-smoothstep(3.8+aS.y*5.,6.5+aS.y*5.,t))*(.55+.45*sin(uP*9.*aS.z+aS.x*40.));vQ=vec2(position.x,position.y);
     vC=mix(vec3(1.,.55,.16),vec3(1.,.92,.75),aS.z*exp(-t*.25)+.25*aS.x);
     float hz=(projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.)).w;if(p0.w<.05||p1.w<.05||life<=0.||(p0.w-hz)*uSide<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
     vec2 a=p0.xy/p0.w,b=p1.xy/p1.w,d=(a-b)*vec2(uAsp,1.);float l=length(d);d=l>1e-5?d/l:vec2(1.,0.);
     float w=(.0022+.0045*aS.y*aS.y)*projectionMatrix[1][1]/p0.w;w=clamp(w,.0012,.03);
     vec2 n=vec2(-d.y,d.x)*w*position.y,e=d*w*(position.x*2.-1.);
     vec2 q=mix(b,a,position.x)+(n+e)/vec2(uAsp,1.);gl_Position=vec4(q*p0.w,p0.zw);}`,
    fragmentShader: `varying vec2 vQ;varying vec3 vC;varying float vA;void main(){float a=(1.-vQ.y*vQ.y)*smoothstep(0.,.5,vQ.x)*smoothstep(1.,.85,vQ.x)*vA;gl_FragColor=vec4(vC*a*1.25,a*.8);}` }));
  // smugi za środkiem rysują się przed czarną dziurą, więc ona też je zagina
  const m = new THREE.Group(), a1 = mk(1), a2 = mk(-1); a1.renderOrder = -1; a2.renderOrder = 5; a1.frustumCulled = a2.frustumCulled = false; m.add(a1, a2); m.visible = false; m.userData.u = u; return m;
}

/* Błysk */
export function flash() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...OVER, transparent: true, uniforms: { uI: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=v*2.6;gl_Position=projectionMatrix*c;}',
    fragmentShader: 'varying vec2 v;uniform float uI;void main(){float r=length(v);float a=clamp((exp(-r*7.)*1.4+exp(-r*2.6)*.6)*uI,0.,1.)*smoothstep(1.,.6,r);gl_FragColor=vec4(mix(vec3(1.,.62,.25),vec3(1.,.97,.9),a)*a,a);}' }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 6; return m;
}

/* Fala grawitacyjna po zderzeniu: pierścień, który marszczy cały obraz */
export function ripple() {
  const u = { ...{ uBg: screen.uBg, uRes: screen.uRes }, uP: { value: 0 }, uC: { value: new THREE.Vector3() } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D uBg;uniform vec2 uRes;uniform vec3 uC;uniform float uP;
    void main(){vec2 uv=gl_FragCoord.xy/uRes,a=vec2(uRes.x/uRes.y,1.),d=(uv-uC.xy)*a;float r=length(d),amp=(1.-uP)*(1.-uP);float R=uP*1.9;
     float w=0.;for(int i=0;i<3;i++){float x=(r-R+float(i)*.16)/.05;w+=exp(-x*x)*(1.-float(i)*.3);}w*=amp;if(w<.004)discard;
     vec2 o=normalize(d+1e-5)/a*w*.05;vec3 c;c.r=texture2D(uBg,uv-o*1.25).r;c.g=texture2D(uBg,uv-o).g;c.b=texture2D(uBg,uv-o*.75).b;gl_FragColor=vec4(c*(1.+w*.22),1.);}` }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 8; m.userData.u = u; const v = new THREE.Vector3();
  m.userData.at = new THREE.Vector3(); m.onBeforeRender = (r, s, c) => { v.copy(m.userData.at).project(c); u.uC.value.set(v.x * .5 + .5, v.y * .5 + .5, 0); if (screen.uBg.value) r.copyFramebufferToTexture(screen.uBg.value); };
  return m;
}
