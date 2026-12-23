import { byId } from './data.js';
// Animacje powierzchni. KIND: 1 Jowisz, 2 Saturn, 3 Uran, 4 Neptun, 5 Wenus, 6 Mars, 7 Merkury, 8 Ziemia, 9 Księżyc
export const KINDS = { jupiter: 1, saturn: 2, uranus: 3, neptune: 4, venus: 5, mars: 6, mercury: 7, earth: 8, moon: 9 };
export const kindOf = id => byId[id]?.surf ?? KINDS[id] ?? 9;
export const FLOW = /* glsl */`
#ifndef SEED
#define SEED 0.
#endif
vec2 vG;
vec3 tx(sampler2D m,vec2 u){return textureGrad(m,vec2(fract(u.x),u.y),dFdx(vG),dFdy(vG)).rgb;}
// Pasy wieją z różną prędkością; dwie przenikające się fazy, żeby obraz się nie rozciągał
vec3 bands(sampler2D m,vec2 u,vec3 p,float t,float k,float freq,float turb){
 float w=sin(u.y*freq)*.6+sin(u.y*freq*2.3+1.)*.4;vec3 c=vec3(0.);
 for(int i=0;i<2;i++){float f=fract(t/14.+float(i)*.5);vec2 q=u;q.x+=w*k*(f-.5);
  q+=(vec2(vn(p*9.+vec3(0.,t*.1,f*2.)),vn(p.zxy*9.+vec3(f*2.,0.,t*.1)))-.5)*turb*(f+.3);
  c+=tx(m,q)*(1.-abs(2.*f-1.));}return c;}
float bolt(vec3 p,float t,float n){float s=floor(t*n),h=h11(vec3(s,1.7,3.1)),z=h11(vec3(s,8.,2.))*1.4-.7,a=h11(vec3(s,4.,9.))*6.283,r=sqrt(1.-z*z);
 float f=fract(t*n);return step(.45,h)*exp(-distance(p,vec3(cos(a)*r,z,sin(a)*r))*13.)*exp(-f*9.)*(.6+.4*sin(f*70.));}
vec3 surface(sampler2D m,vec2 u,vec3 P,float t,out vec3 glow){
 vec2 gb=vec2(fract(u.x+.5),u.y);vG=fwidth(u.x)<=fwidth(gb.x)?u:gb;glow=vec3(0.);vec3 raw;float lon=atan(P.z,P.x);
 #if KIND==1
  // pasy w przeciwnych kierunkach i wirująca Wielka Czerwona Plama
  vec2 s=vec2(u.x-SPOT.x,u.y-SPOT.y);s.x*=2.;float sr=length(s*vec2(1.,1.4)),an=mod(exp(-sr*sr*260.)*t*.6,6.2832);
  float ca=cos(an),sa=sin(an);vec2 su=mat2(ca,-sa,sa,ca)*s;su.x*=.5;
  raw=mix(bands(m,u,P,t,.075,46.,.012),tx(m,SPOT+su),smoothstep(.11,.05,sr));glow=vec3(.75,.85,1.)*bolt(P,t,1.3)*2.5;
 #elif KIND==2
  // powolne pasy i sześciokąt na biegunie
  raw=bands(m,u,P,t,.05,30.,.006);float pl=acos(clamp(P.y,-1.,1.))/3.14159,hx=.062+.005*cos(6.*(lon+t*.12));
  raw*=1.-.35*smoothstep(.01,.0,abs(pl-hx))*step(SEED,.5);raw*=.94+.12*vn(vec3(P.y*60.,t*.1,0.));
 #elif KIND==3
  // mgła metanowa, jasny biegun, rzadkie chmury
  raw=tx(m,u)*(.95+.1*vn(vec3(P.y*14.,P.x*2.+t*.08,P.z*2.)));raw=mix(raw,vec3(.92,1.,1.),smoothstep(.5,1.,P.y)*(.3+.1*sin(t*.5)));
  raw+=smoothstep(.66,.85,vn(vec3(P.y*24.,P.x*4.+t*.2,P.z*4.)))*.06;
 #elif KIND==4
  // najszybsze wiatry w Układzie: ciemna plama i białe smugi
  raw=bands(m,u,P,t,.16,17.,.02);vec2 s=vec2(fract(u.x+t*.012)-.5,u.y-.38);float ds=length(s*vec2(2.,3.4));
  raw*=1.-.55*smoothstep(.15,.04,ds);float a=t*.12*(1.+.6*sin(P.y*7.));vec3 r=vec3(P.x*cos(a)-P.z*sin(a),P.y,P.x*sin(a)+P.z*cos(a));
  float cw=fbm(vec3(r.x*2.2,r.y*17.,r.z*2.2));raw=mix(raw,vec3(.92,.97,1.),smoothstep(.52,.72,cw)*.7*smoothstep(.85,.4,abs(P.y)));
  raw+=vec3(.6,.7,.8)*smoothstep(.03,.0,abs(ds-.17))*step(s.y,-.01);
 #elif KIND==5
  // górne chmury okrążają planetę 60 razy szybciej niż ona sama
  vec2 q=u;q.x+=t*.012+abs(q.y-.5)*.25;float sw=fbm(P*3.+vec3(t*.05,abs(P.y)*4.,t*.03));
  raw=mix(tx(m,q),tx(m,q+vec2(sw*.05,sw*.03)),.6)*(.72+.56*fbm(vec3(P.x*2.5+t*.07,abs(P.y)*9.+sw*4.,P.z*2.5)));
  glow=vec3(1.,.85,.6)*bolt(P,t,.8)*1.6;
 #elif KIND==6
  // wędrująca burza pyłowa
  float a0=t*.07;vec3 sc=normalize(vec3(cos(a0),-.25+.2*sin(t*.05),sin(a0)));float du=fbm(P*5.+vec3(t*.25,0.,-t*.15)),st=smoothstep(.75,.15,distance(P,sc)+(.5-du)*.9);
  raw=mix(tx(m,u),vec3(.86,.6,.38)*(.75+du*.6),st*.85);raw=mix(raw,vec3(.88,.66,.5),smoothstep(.5,.75,fbm(P*3.+t*.04))*.22);
 #elif KIND==10
  // obce lądy pod warstwą dryfujących chmur
  float cd=fbm(P*(2.+fract(SEED*.37)*1.2)+SEED*3.1+vec3(t*.03,fbm(P*4.+t*.02)*1.6,-t*.02));raw=mix(tx(m,u),vec3(.93,.95,.97),smoothstep(.5,.68,cd)*.82);
 #elif KIND==11
  // ocean lawy świeci własnym światłem
  raw=tx(m,u);float lv=smoothstep(.35,.9,raw.r);glow=raw*lv*(.65+.7*vn(P*7.+vec3(0.,t*.35,t*.2)));
 #elif KIND==12
  // Planeta X: lodowy olbrzym w wiecznym zmierzchu. Zawiłe wiry, metanowe chmury i zorze przy biegunach
  vec3 q=P*vec3(2.2,6.5,2.2)+vec3(t*.05,0.,-t*.03);float w1=fbm(q),w2=fbm(q*1.7+w1*3.2+vec3(0.,t*.04,0.));raw=bands(m,u+vec2(w2*.03,(w1-.5)*.05),P,t,.09,26.,.03);
  raw=mix(raw,vec3(.12,.13,.36),smoothstep(.45,.75,w2)*.6);raw=mix(raw,vec3(.86,.62,.55),smoothstep(.56,.74,w1)*.4);raw+=vec3(.6,.66,1.)*smoothstep(.62,.8,fbm(vec3(P.x*3.+t*.1,P.y*22.,P.z*3.)+w1))*.35;
  float a2=length((vec2(fract(u.x+t*.006)-.5,u.y-.6))*vec2(2.,3.));raw=mix(raw,vec3(.93,.78,.95),smoothstep(.2,.1,a2)*(.35+.4*sin(a2*70.-t*.8+w2*5.)*.5));
  float ap=abs(P.y),ar=.86+.03*sin(lon*3.+t*.25)+.02*sin(lon*7.-t*.4),au=exp(-pow((ap-ar)*24.,2.))*(.35+.65*vn(vec3(lon*7.,t*.7,ap*8.)));
  glow=mix(vec3(.12,.95,.62),vec3(.75,.25,1.),smoothstep(-.03,.05,ap-ar))*au*.95+vec3(.1,.07,.22)*smoothstep(.6,.3,w2)*.25;
 #else
  raw=tx(m,u);
 #endif
 #if KIND==7||KIND==9
  glow=vec3(1.,.85,.6)*bolt(P,t,.55)*2.2; // uderzenia meteorytów
 #endif
 return raw;}
`;
