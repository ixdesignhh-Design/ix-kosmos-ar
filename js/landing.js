// Lądowanie Apollo 11: skrócona makieta. Przebieg według opisu misji NASA, czas przyspieszony, wielkości umowne.
import * as THREE from 'three';
import { T } from './lang.js';
import { NOISE } from './glsl.js';
import { lit, mesh, rod } from './small.js';
const V3 = THREE.Vector3, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const rnd = s => { const v = Math.sin(s * 127.1) * 43758.5453; return v - Math.floor(v); };
const PITS = Array.from({ length: 46 }, (_, i) => { const a = rnd(i + 1) * 6.283, d = i < 3 ? .62 : Math.sqrt(rnd(i + 60)) * 1.02, r = i < 3 ? .17 - i * .03 : .02 + rnd(i + 120) ** 3 * .11; return [Math.cos(a) * d, Math.sin(a) * d, r]; }).filter(([x, z, r]) => Math.hypot(x, z) > .3 + r); // miejsce lądowania jest płaskie
const height = (x, z) => { let h = .012 * Math.sin(x * 5 + 1) * Math.sin(z * 4.3) + .005 * Math.sin(x * 17 + z * 13); for (const [a, b, r] of PITS) { const d = Math.hypot(x - a, z - b) / r; if (d < 1.7) h += r * (d < 1 ? -.32 + .47 * d * d : .15 * Math.exp(-(d - 1) * 5)); } return h * (.25 + .75 * ss(.15, .45, Math.hypot(x, z))); };

function ground(sunU, u) {
  const g = new THREE.RingGeometry(.001, 1, 150, 90); g.rotateX(-Math.PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, height(P.getX(i), P.getZ(i))); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uSun: sunU, ...u }, vertexShader: 'varying vec3 vL,vN,vW;void main(){vL=position;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vL,vN,vW;uniform vec3 uSun,uLm;uniform float uFire;uniform vec2 uSh;${NOISE}void main(){vec3 N=normalize(vN);if(N.y<0.)N=-N;vec3 L=normalize(uSun-vW);float n=fbm(vL*9.),m=vn(vL*70.),r=length(vL.xz);
     N=normalize(N+(vec3(vn(vL*46.),0.,vn(vL.zxy*46.))-vec3(.5,0.,.5))*.28);float d=max(dot(N,L),0.);
     vec2 q=vL.xz-uSh;float sh=smoothstep(.13,.05,length(q*vec2(1.,1.25)))*uLm.x;
     vec3 c=vec3(.6,.585,.56)*(.72+.35*n+.14*m)*(.07+d*1.35*(1.-sh*.85));c+=vec3(1.,.72,.4)*uFire*exp(-dot(vL.xz-uLm.yz,vL.xz-uLm.yz)*26.)*.5;
     float a=smoothstep(1.,.9,r+(n-.45)*.16);gl_FragColor=vec4(c,a);}` }));
}
function lander(sunU) { // 1 jednostka = 20 m
  const g = new THREE.Group(), gold = lit('#c98a2a', sunU, { gloss: .85, foil: 1.3, amb: .22 }), grey = lit('#b4b6b8', sunU, { gloss: .4, amb: .2 }), dark = lit('#3a3b3f', sunU, { gloss: .4 }), black = lit('#101114', sunU, { gloss: .7 }), up = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(.106, .106, .08, 8), gold, [0, .115, 0], [0, Math.PI / 8, 0]), mesh(new THREE.CylinderGeometry(.03, .055, .06, 24, 1, true), dark, [0, .06, 0]));
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), p = (r, y, o = 0) => [c * r - s * o, y, s * r + c * o]; g.add(rod(p(.1, .145), p(.215, .012), .0065, gold), rod(p(.1, .08, .045), p(.175, .06), .0045, gold), rod(p(.1, .08, -.045), p(.175, .06), .0045, gold), mesh(new THREE.CylinderGeometry(.024, .017, .009, 20), gold, p(.217, .006))); }
  for (const o of [-.013, .013]) g.add(rod([.118, .15, o], [.2, .035, o], .002, grey)); for (let i = 0; i < 7; i++) { const t = i / 6; g.add(rod([.118 + .082 * t, .15 - .115 * t, -.013], [.118 + .082 * t, .15 - .115 * t, .013], .0016, grey)); }
  up.add(mesh(new THREE.CylinderGeometry(.062, .07, .085, 10), grey, [.018, .205, 0], [0, .3, Math.PI / 2 - Math.PI / 2]), mesh(new THREE.BoxGeometry(.09, .075, .15), grey, [-.03, .2, 0]), mesh(new THREE.SphereGeometry(.035, 18, 12), gold, [-.01, .19, .095]), mesh(new THREE.SphereGeometry(.035, 18, 12), gold, [-.01, .19, -.095]), mesh(new THREE.BoxGeometry(.035, .035, .04), black, [.078, .175, 0]), mesh(new THREE.CylinderGeometry(.03, .03, .025, 18), dark, [-.01, .26, 0]));
  for (const z of [-1, 1]) up.add(mesh(new THREE.CircleGeometry(.019, 3), black, [.078, .222, z * .031], [0, Math.PI / 2 - z * .32, 0]), mesh(new THREE.BoxGeometry(.02, .02, .02), dark, [-.055, .215, z * .1]), mesh(new THREE.BoxGeometry(.02, .02, .02), dark, [.045, .215, z * .1]));
  up.add(rod([-.03, .23, .06], [-.03, .29, .085], .003, grey), mesh(new THREE.SphereGeometry(.03, 18, 8, 0, 6.283, 0, 1), grey, [-.03, .275, .09], [2.6, 0, 0]), rod([.02, .25, -.04], [.02, .32, -.05], .0015, grey)); g.add(up);
  const fire = { value: 0 }, f = new THREE.Mesh(new THREE.ConeGeometry(.075, .26, 28, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uF: fire }, vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;uniform float uF;void main(){float a=pow(y,2.2)*uF*.42;gl_FragColor=vec4(vec3(1.,.8,.55)*a,a);}' })); f.position.y = -.09; g.add(f);
  g.userData.fire = fire; return g;
}
function dust(u) {
  const N = 900, g = new THREE.BufferGeometry(), a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set([rnd(i) * 6.283, rnd(i + 5000), rnd(i + 9000)], i * 3); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'uniform float uT,uD;uniform vec3 uLm;varying float vA;void main(){float t=fract(position.y+uT*(1.1+position.z*.8)),r=.05+t*.75;vec3 p=vec3(uLm.y+cos(position.x)*r,.012+t*.05*position.z,uLm.z+sin(position.x)*r);vA=uD*(1.-t)*smoothstep(0.,.1,t);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(length(modelMatrix[0].xyz)*(9.+position.z*16.)/max(-q.z,.1),1.,22.);}', // w próżni pył leci płasko i po prostej
    fragmentShader: 'varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.8,.77,.72,smoothstep(1.,.1,r)*vA*.45);}' })); m.frustumCulled = false; return m;
}
function astronaut(sunU) { // ok. 1,9 m w skafandrze
  const g = new THREE.Group(), w = lit('#f0f0ec', sunU, { gloss: .15, amb: .3 }), v = lit('#c8902c', sunU, { gloss: 1, amb: .3 });
  g.add(mesh(new THREE.CapsuleGeometry(.014, .022, 5, 12), w, [0, .056, 0]), mesh(new THREE.BoxGeometry(.014, .036, .028), w, [-.018, .062, 0]), mesh(new THREE.SphereGeometry(.0125, 18, 14), w, [0, .089, 0]), mesh(new THREE.SphereGeometry(.0105, 18, 14), v, [.0045, .089, 0]));
  const L = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(0, .04, s * .008); l.add(rod([0, 0, 0], [0, -.034, 0], .0068, w), mesh(new THREE.BoxGeometry(.018, .008, .011), w, [.003, -.036, 0])); g.add(l); const r = new THREE.Group(); r.position.set(0, .07, s * .017); r.add(rod([0, 0, 0], [.012, -.026, s * .003], .0052, w)); g.add(r); return [l, r]; }); g.userData.L = L; return g;
}
function flag() {
  const g = new THREE.Group(), pole = new THREE.MeshBasicMaterial({ color: '#cfd2d6' }), c = document.createElement('canvas'); c.width = 190; c.height = 100; const x = c.getContext('2d');
  for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#f4f4f0' : '#b22234'; x.fillRect(0, i * 100 / 13, 190, 100 / 13 + 1); } x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, 76, 54); x.fillStyle = '#fff'; for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) { x.beginPath(); x.arc((r % 2 ? 12.7 : 6.3) + k * 12.7, 5.4 + r * 5.4, 1.7, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const p = new THREE.PlaneGeometry(.076, .045, 20, 1), P = p.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 130) * .0022); // na Księżycu nie faluje: zagniecenia są od złożenia, u góry trzyma ją pręt
  g.add(rod([0, 0, 0], [0, .115, 0], .0016, pole), rod([0, .115, 0], [.078, .115, 0], .0012, pole), mesh(p, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false }), [.039, .092, 0])); return g;
}
const END = 23, SAY = [
  [0, T('20 lipca 1969. Orzeł z Armstrongiem i Aldrinem schodzi nad Morze Spokoju.', '20. Juli 1969. Die „Eagle“ mit Armstrong und Aldrin sinkt über dem Meer der Ruhe.', '20 July 1969. Eagle, with Armstrong and Aldrin aboard, descends over the Sea of Tranquility.')],
  [7, T('Komputer prowadzi na pole głazów. Armstrong przejmuje stery i szuka równego miejsca.', 'Der Computer steuert auf ein Feld voller Felsbrocken zu. Armstrong übernimmt und sucht eine ebene Stelle.', 'The computer is heading for a boulder field. Armstrong takes over and looks for level ground.')],
  [15, T('Silnik wzbija pył. Paliwa zostało na mniej niż minutę.', 'Das Triebwerk wirbelt Staub auf. Der Treibstoff reicht für weniger als eine Minute.', 'The engine kicks up dust. There is less than a minute of fuel left.')],
  [END, T('„Orzeł wylądował”. Jest 20:17 czasu uniwersalnego.', '„Die Eagle ist gelandet.“ Es ist 20:17 Uhr Weltzeit.', '“The Eagle has landed.” It is 20:17 Universal Time.')],
  [28, T('Ponad sześć godzin później Neil Armstrong jako pierwszy człowiek staje na Księżycu.', 'Mehr als sechs Stunden später betritt Neil Armstrong als erster Mensch den Mond.', 'More than six hours later Neil Armstrong becomes the first human to stand on the Moon.')],
  [39, T('Astronauci spędzili na powierzchni około dwóch i pół godziny i zabrali 21,5 kg skał i pyłu.', 'Die Astronauten verbrachten rund zweieinhalb Stunden auf der Oberfläche und nahmen 21,5 kg Gestein und Staub mit.', 'The astronauts spent about two and a half hours on the surface and brought back 21.5 kg of rock and dust.')],
];
export function landing(uT) {
  const g = new THREE.Group(), sunU = { value: new V3() }, u = { uT, uLm: { value: new V3() }, uFire: { value: 0 }, uSh: { value: new THREE.Vector2() }, uD: { value: 0 } }, lm = lander(sunU), man = astronaut(sunU), fl = flag(), d = dust(u), off = new V3(-3, 1.5, 2.2);
  g.add(ground(sunU, u), lm, man, fl, d); const rock = lit('#8f8b84', sunU, { gloss: .05, rough: .6, amb: .1 }), ico = new THREE.IcosahedronGeometry(1, 2); for (let i = 0; i < 26; i++) { const a = rnd(i + 300) * 6.283, r = .4 + rnd(i + 340) * .48, s = .006 + rnd(i + 380) ** 2 * .022, x = Math.cos(a) * r, z = Math.sin(a) * r; g.add(mesh(ico, rock, [x, height(x, z) + s * .3, z], [i, i * 2, 0], [s, s * .7, s * .85])); }
  g.userData = { t: 0, text: '', restart() { this.t = 0; }, tick(dt) {
    const t = this.t += dt, p = Math.min(1, t / END), y = 1.15 * Math.pow(1 - p, 1.7) + .0; lm.position.set(-.75 * (1 - ss(0, .82, p)), y + height(0, 0), .32 * (1 - ss(.25, .85, p))); lm.rotation.z = -.32 * (1 - ss(.1, .75, p)) + Math.sin(t * 1.3) * .02 * (1 - ss(.8, 1, p)); lm.rotation.x = Math.sin(t * .9) * .025 * (1 - ss(.8, 1, p));
    const on = 1 - ss(END, END + .5, t); lm.userData.fire.value = on * (.8 + .2 * Math.sin(t * 40)); u.uLm.value.set(ss(1, .1, y) * .9, lm.position.x, lm.position.z); u.uSh.value.set(lm.position.x + 3 * y * .35 + .06, lm.position.z - 2.2 * y * .35 - .045); u.uFire.value = on * ss(.6, .02, y); u.uD.value = on * ss(.3, .04, y);
    // zejście po drabinie, kilka kroków, flaga
    const a = t - 28; man.visible = a > 0; if (a > 0) { const dn = ss(0, 4.5, a), wk = ss(5.5, 9.5, a), x = .118 + .095 * dn + .11 * wk, z = .13 * wk, gy = height(x, z); man.position.set(x, Math.max(gy, (.15 - .115 * dn) * (1 - ss(4, 4.8, a)) + gy * ss(4, 4.8, a)) + (wk > 0 && wk < 1 ? Math.abs(Math.sin(a * 5)) * .009 : 0), z); man.rotation.y = a < 5 ? Math.PI : Math.PI * (1 - ss(5, 5.8, a)) - .85 * ss(5, 5.8, a) * (1 - ss(9.5, 10.5, a)) - .3 * ss(9.5, 10.5, a);
      const st = a < 4.5 || (wk > 0 && wk < 1) ? Math.sin(a * 5) * .45 : 0; man.userData.L.forEach(([l, r], i) => { l.rotation.z = st * (i ? 1 : -1); r.rotation.z = -st * (i ? 1 : -1) + (a > 10.5 && i ? .7 : 0); }); }
    const f = ss(10.5, 11.5, a); fl.visible = f > 0; fl.position.set(.4, height(.4, .16) - .1 * (1 - f), .16); fl.rotation.y = -.5;
    g.updateMatrixWorld(true); sunU.value.copy(off).applyMatrix4(g.matrixWorld);
    let s = ''; for (const [k, v] of SAY) if (t >= k) s = v; const alt = Math.round(150 * y / 1.15); this.text = s + (t < END ? ' ' + T('Wysokość', 'Höhe', 'Altitude') + ': ' + alt + ' m' : ''); } };
  return g;
}
