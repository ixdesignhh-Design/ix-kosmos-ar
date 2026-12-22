export const NOISE = /* glsl */`
float h11(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h11(i),h11(i+vec3(1,0,0)),f.x),mix(h11(i+vec3(0,1,0)),h11(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h11(i+vec3(0,0,1)),h11(i+vec3(1,0,1)),f.x),mix(h11(i+vec3(0,1,1)),h11(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03)*.25+vn(p*4.1)*.125+vn(p*8.3)*.0625;}
`;
// Niebo: zdjęcie Drogi Mlecznej + ostre gwiazdy liczone z kierunku patrzenia.
export const COSMOS = /* glsl */`
uniform sampler2D uSky;
float starLayer(vec3 d,float s,float th){vec3 q=d*s,i=floor(q),f=fract(q)-.5;float h=h11(i+7.);
 vec3 o=vec3(h11(i+1.3),h11(i+5.1),h11(i+9.7))*.6-.3;
 return h>th?smoothstep(.16,.0,length(f-o))*(.35+.65*h11(i+3.)):0.;}
vec3 cosmos(vec3 d){
 vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);
 vec3 c=pow(textureLod(uSky,uv,0.).rgb,vec3(1.35))*1.25;
 float a=starLayer(d,70.,.965),b=starLayer(d.zxy,34.,.975);
 return c+a*vec3(.9,.93,1.)+b*mix(vec3(1.,.8,.6),vec3(.7,.82,1.),h11(floor(d.zxy*34.)))*1.4;}
`;
