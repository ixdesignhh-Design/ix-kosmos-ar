// Komety, Pas Kuipera i pojazdy: sondy Voyager i Tesla Roadster.
// Orbity: NASA JPL Horizons, stan na 23.12.2026 (elementy oskulacyjne względem Słońca, ekliptyka J2000).
import * as THREE from 'three';
import { T } from './lang.js';
import { NOISE } from './glsl.js';

const EPOCH = Date.UTC(2026, 11, 23), D = Math.PI / 180, V3 = THREE.Vector3;
// orb: a [AU], e, i, węzeł, argument peryhelium, anomalia średnia w epoce [°], ruch średni [°/dobę]
// way: położenie [AU] i prędkość [AU/dobę] w epoce; sondy lecą już prawie po prostej
const it = (id, k, r, color, name, facts, note, x) => ({ id, k, r, color, name, loc: 1, facts, note, tilt: 0, short: SHORT[id], spin: k === 'comet' ? .12 : .1, ...x });
const SHORT = { halley: 'Halley', halebopp: 'Hale-Bopp', c67p: '67P', encke: 'Encke', neowise: 'NEOWISE', roadster: 'Tesla', planetx: T('Planeta X', 'Planet X', 'Planet X') };
export const SMALL = [
  it('halley', 'comet', .045, '#bfe8e0', T('Kometa Halleya', 'Halleyscher Komet', 'Halley’s Comet'),
    [[T('Jądro', 'Kern', 'Nucleus'), T('ok. 15 × 8 km', 'ca. 15 × 8 km', 'approx. 15 × 8 km')], [T('Obieg', 'Umlauf', 'Orbit'), T('ok. 76 lat', 'ca. 76 Jahre', 'approx. 76 years')], [T('Ostatnio', 'Zuletzt', 'Last seen'), '1986'], [T('Wróci', 'Rückkehr', 'Returns'), '2061']],
    T('Najsłynniejsza kometa. Jej jądro jest ciemniejsze od węgla. Teraz jest daleko za Neptunem, więc w trybie Układ nie ma warkocza.', 'Der berühmteste Komet. Sein Kern ist dunkler als Kohle. Zurzeit ist er weit hinter Neptun und hat im Modus System deshalb keinen Schweif.', 'The most famous comet. Its nucleus is darker than coal. It is now far beyond Neptune, so it has no tail in System mode.'),
    { orb: [17.85982, .968043, 162.2001, 59.19643, 112.09777, 194.948176, .01305835], sys: 1 }),
  it('halebopp', 'comet', .06, '#e8e4c8', T('Kometa Hale’a-Boppa', 'Komet Hale-Bopp', 'Comet Hale–Bopp'),
    [[T('Jądro', 'Kern', 'Nucleus'), T('ok. 60 km', 'ca. 60 km', 'approx. 60 km')], [T('Obieg', 'Umlauf', 'Orbit'), T('ponad 2 000 lat', 'über 2.000 Jahre', 'over 2,000 years')], [T('Najbliżej Słońca', 'Sonnennähe', 'Closest to the Sun'), T('1 kwietnia 1997', '1. April 1997', '1 April 1997')], [T('Widoczna', 'Sichtbar', 'Visible'), T('ok. 18 miesięcy', 'ca. 18 Monate', 'approx. 18 months')]],
    T('Przez półtora roku było ją widać gołym okiem. Miała dwa wyraźne warkocze: biały z pyłu i niebieski z gazu.', 'Anderthalb Jahre lang mit bloßem Auge sichtbar. Er hatte zwei deutliche Schweife: einen weißen aus Staub und einen blauen aus Gas.', 'It was visible to the naked eye for a year and a half. It had two clear tails: a white one of dust and a blue one of gas.')),
  it('c67p', 'comet', .055, '#cfc6b4', '67P/Czuriumow-Gierasimienko', [[T('Jądro', 'Kern', 'Nucleus'), T('ok. 4 km', 'ca. 4 km', 'approx. 4 km')], [T('Obieg', 'Umlauf', 'Orbit'), T('6,4 roku', '6,4 Jahre', '6.4 years')], [T('Sonda', 'Sonde', 'Probe'), 'Rosetta'], [T('Lądowanie', 'Landung', 'Landing'), T('12 listopada 2014', '12. November 2014', '12 November 2014')]],
    T('Wygląda jak gumowa kaczka: to dwie sklejone bryły lodu i pyłu. Lądownik Philae jako pierwszy osiadł na komecie.', 'Sieht aus wie eine Gummiente: zwei zusammengeklebte Brocken aus Eis und Staub. Philae landete als erste Sonde auf einem Kometen.', 'It looks like a rubber duck: two lumps of ice and dust stuck together. Philae was the first lander to touch down on a comet.'),
    { name: T('67P/Czuriumow-Gierasimienko', '67P/Tschurjumow-Gerassimenko', '67P/Churyumov–Gerasimenko'), duck: 1, orb: [3.4589767, .6494348, 3.865863, 36.282796, 22.241489, 287.443128, .15320841], sys: 1 }),
  it('encke', 'comet', .04, '#a8e6cf', T('Kometa Enckego', 'Enckescher Komet', 'Comet Encke'),
    [[T('Jądro', 'Kern', 'Nucleus'), T('ok. 5 km', 'ca. 5 km', 'approx. 5 km')], [T('Obieg', 'Umlauf', 'Orbit'), T('3,3 roku', '3,3 Jahre', '3.3 years')], [T('Najbliżej Słońca', 'Sonnennähe', 'Closest to the Sun'), T('10 lutego 2027', '10. Februar 2027', '10 February 2027')], [T('Zostawia', 'Hinterlässt', 'Leaves behind'), T('meteory Taurydy', 'Meteorstrom Tauriden', 'Taurid meteors')]],
    T('Wraca do Słońca częściej niż inne jasne komety. Pył z jej warkocza spada na Ziemię co roku jesienią.', 'Kehrt öfter zur Sonne zurück als andere helle Kometen. Staub aus seinem Schweif fällt jedes Jahr im Herbst auf die Erde.', 'It returns to the Sun more often than other bright comets. Dust from its tail falls to Earth every autumn.'),
    { orb: [2.2177624, .8473318, 11.347823, 334.019496, 187.28893, 345.309541, .29842249], sys: 1 }),
  it('neowise', 'comet', .045, '#ffe0b0', 'NEOWISE (C/2020 F3)',
    [[T('Jądro', 'Kern', 'Nucleus'), T('ok. 5 km', 'ca. 5 km', 'approx. 5 km')], [T('Obieg', 'Umlauf', 'Orbit'), T('kilka tysięcy lat', 'mehrere Tausend Jahre', 'several thousand years')], [T('Najbliżej Słońca', 'Sonnennähe', 'Closest to the Sun'), T('3 lipca 2020', '3. Juli 2020', '3 July 2020')], [T('Odkrycie', 'Entdeckung', 'Discovered'), T('marzec 2020', 'März 2020', 'March 2020')]],
    T('W lipcu 2020 świeciła nad Europą i było ją widać bez lornetki.', 'Im Juli 2020 leuchtete er über Europa und war ohne Fernglas zu sehen.', 'In July 2020 it shone over Europe and could be seen without binoculars.')),
  it('kuiper', 'belt', .45, '#9fc0e8', T('Pas Kuipera', 'Kuipergürtel', 'Kuiper Belt'),
    [[T('Od Słońca', 'Von der Sonne', 'From the Sun'), T('30–50 × dalej niż Ziemia', '30–50 × weiter als die Erde', '30–50 × farther than Earth')], [T('Największy obiekt', 'Größtes Objekt', 'Largest object'), T('Pluton, 2 377 km', 'Pluto, 2.377 km', 'Pluto, 2,377 km')], [T('Skład', 'Woraus', 'Made of'), T('lód i skały', 'Eis und Gestein', 'ice and rock')], [T('Sonda', 'Sonde', 'Probe'), 'New Horizons']],
    T('Pierścień lodowych brył za Neptunem (niebieska linia). Sonda New Horizons minęła tu Plutona w 2015 roku i Arrokoth w 2019. Punkty są przykładowe.', 'Ein Ring aus Eisbrocken hinter Neptun (blaue Linie). New Horizons flog hier 2015 an Pluto und 2019 an Arrokoth vorbei. Die Punkte sind Beispiele.', 'A ring of icy bodies beyond Neptune (blue line). New Horizons flew past Pluto here in 2015 and Arrokoth in 2019. The dots are illustrative.'), { spin: .02 }),
  it('voyager1', 'craft', .2, '#e8e4da', 'Voyager 1',
    [[T('Start', 'Start', 'Launch'), T('5 września 1977', '5. September 1977', '5 September 1977')], [T('Od Słońca (koniec 2026)', 'Von der Sonne (Ende 2026)', 'From the Sun (end of 2026)'), T('25,8 mld km', '25,8 Mrd. km', '25.8 billion km')], [T('Prędkość', 'Tempo', 'Speed'), T('ok. 17 km/s', 'ca. 17 km/s', 'approx. 17 km/s')], [T('Światło leci', 'Lichtlaufzeit', 'Light takes'), T('prawie dobę', 'fast einen Tag', 'almost a day')]],
    T('Najdalszy przedmiot zbudowany przez człowieka. Od 2012 roku leci między gwiazdami i niesie złotą płytę z dźwiękami Ziemi.', 'Das fernste von Menschen gebaute Objekt. Seit 2012 fliegt sie zwischen den Sternen und trägt eine goldene Schallplatte mit Klängen der Erde.', 'The most distant object built by humans. It has been flying between the stars since 2012 and carries a golden record with sounds of Earth.'),
    { way: [-32.262226, -137.477079, 99.466523, -.0011949023, -.0078612648, .0056779572], sys: 1 }),
  it('voyager2', 'craft', .2, '#d8dce4', 'Voyager 2',
    [[T('Start', 'Start', 'Launch'), T('20 sierpnia 1977', '20. August 1977', '20 August 1977')], [T('Od Słońca (koniec 2026)', 'Von der Sonne (Ende 2026)', 'From the Sun (end of 2026)'), T('21,7 mld km', '21,7 Mrd. km', '21.7 billion km')], [T('Prędkość', 'Tempo', 'Speed'), T('ok. 15 km/s', 'ca. 15 km/s', 'approx. 15 km/s')], [T('Odwiedził', 'Besuchte', 'Visited'), T('4 wielkie planety', '4 Riesenplaneten', '4 giant planets')]],
    T('Jedyna sonda, która odwiedziła Urana i Neptuna. W 2018 roku wyleciała w przestrzeń międzygwiazdową.', 'Die einzige Sonde, die Uranus und Neptun besucht hat. 2018 erreichte sie den interstellaren Raum.', 'The only probe to have visited Uranus and Neptune. It entered interstellar space in 2018.'),
    { way: [40.09177, -105.912085, -90.24577, .002427748, -.0053943649, -.0065352715], sys: 1 }),
  it('roadster', 'craft', .2, '#e0342c', 'Tesla Roadster',
    [[T('Start', 'Start', 'Launch'), T('6 lutego 2018', '6. Februar 2018', '6 February 2018')], [T('Rakieta', 'Rakete', 'Rocket'), 'Falcon Heavy'], [T('Obieg', 'Umlauf', 'Orbit'), T('557 dni', '557 Tage', '557 days')], [T('Za kierownicą', 'Am Steuer', 'At the wheel'), T('manekin Starman', 'Puppe Starman', 'the dummy Starman')]],
    T('Samochód Elona Muska poleciał w kosmos jako ładunek próbny. Krąży wokół Słońca i co obieg przecina orbitę Marsa.', 'Elon Musks Auto flog als Testnutzlast ins All. Es umkreist die Sonne und kreuzt bei jedem Umlauf die Marsbahn.', 'Elon Musk’s car flew into space as a test payload. It orbits the Sun and crosses the orbit of Mars on every lap.'),
    { orb: [1.32524477, .2559654, 1.0747752, 316.871615, 177.793136, 295.929543, .64604077], sys: 1 }),
  it('oumuamua', 'craft', .16, '#c98a6a', 'ʻOumuamua (1I)',
    [[T('Długość', 'Länge', 'Length'), T('100–400 m, niepewna', '100–400 m, unsicher', '100–400 m, uncertain')], [T('Odkrycie', 'Entdeckung', 'Discovered'), T('19 października 2017', '19. Oktober 2017', '19 October 2017')], [T('Obrót', 'Rotation', 'Rotation'), T('ok. 8 godzin, koziołkuje', 'ca. 8 Stunden, taumelt', 'approx. 8 hours, tumbling')], [T('Pochodzenie', 'Herkunft', 'Origin'), T('inna gwiazda', 'ein anderer Stern', 'another star')]],
    T('Pierwszy znany gość spoza Układu Słonecznego. Przeleciał obok Słońca we wrześniu 2017 i już nie wróci. Kształtu nikt nie widział: może być jak cygaro albo jak naleśnik.', 'Der erste bekannte Besucher von außerhalb des Sonnensystems. Er flog im September 2017 an der Sonne vorbei und kommt nie zurück. Seine Form hat niemand gesehen: vielleicht wie eine Zigarre, vielleicht wie ein Pfannkuchen.', 'The first known visitor from outside the Solar System. It passed the Sun in September 2017 and will never return. Nobody has seen its shape: it may be like a cigar or like a pancake.'),
    { hyp: [1.273928393, 1.209673494, 123.231597, 24.932993, 242.603955, 2458003.98139, .68546699], sys: 1 }),
  it('planetx', 'planet', .16, '#7a6cf0', T('Planeta X (Nibiru)', 'Planet X (Nibiru)', 'Planet X (Nibiru)'),
    [[T('Status', 'Status', 'Status'), T('hipoteza, nieodkryta', 'Hypothese, nicht entdeckt', 'hypothesis, undiscovered')], [T('Masa', 'Masse', 'Mass'), T('ok. 6 × Ziemia?', 'ca. 6 × Erde?', 'approx. 6 × Earth?')], [T('Od Słońca', 'Von der Sonne', 'From the Sun'), T('300–460 × dalej niż Ziemia?', '300–460 × weiter als die Erde?', '300–460 × farther than Earth?')], [T('Rok', 'Jahr', 'Year'), T('ok. 7 400 lat?', 'ca. 7.400 Jahre?', 'approx. 7,400 years?')]],
    T('Astronomowie szukają jej, bo dalekie lodowe obiekty krążą podejrzanie podobnie. Nibiru, która miała uderzyć w Ziemię w 2012 roku, to mit. Wygląd jest wizją artystyczną.', 'Astronomen suchen ihn, weil ferne Eiskörper auffällig ähnlich kreisen. Nibiru, der 2012 die Erde treffen sollte, ist ein Mythos. Das Aussehen ist eine künstlerische Vision.', 'Astronomers are looking for it because distant icy objects move in suspiciously similar orbits. Nibiru, which was said to hit Earth in 2012, is a myth. Its appearance is an artist’s vision.'),
    { orb: [380, .21, 16, 97, 153, 180, .00013306], sys: 1, gas: 1, ring: 2, surf: 12, tilt: 38, spin: .3, atmo: [.5, .45, 1, .85], tex: '~planetx', gen: { t: 'gas', c: [[20, 22, 62], [52, 44, 122], [116, 84, 150], [28, 62, 112]], turb: 1.1, n: 8, s: 17 } }),
];

export const ellipse = (o, E, out) => turn(o, o[0] * (Math.cos(E) - o[1]), o[0] * Math.sqrt(1 - o[1] ** 2) * Math.sin(E), out); // położenie dla anomalii mimośrodowej E [rad]
const hyperbola = (o, F, out) => turn(o, o[0] * (o[1] - Math.cosh(F)), o[0] * Math.sqrt(o[1] ** 2 - 1) * Math.sinh(F), out); // tor otwarty: ciało przylatuje i odlatuje na zawsze
function turn(o, x, y, out) { // z płaszczyzny orbity do układu three.js
  const [, , i, O, w] = o, cw = Math.cos(w * D), sw = Math.sin(w * D), cO = Math.cos(O * D), sO = Math.sin(O * D), ci = Math.cos(i * D), si = Math.sin(i * D);
  const X = (cw * cO - sw * sO * ci) * x + (-sw * cO - cw * sO * ci) * y, Y = (cw * sO + sw * cO * ci) * x + (-sw * sO + cw * cO * ci) * y, Z = sw * si * x + cw * si * y; return out.set(X, Z, -Y);
}
export function where(b, ms, out) {
  const d = (ms - EPOCH) / 864e5; if (b.way) { const p = b.way; return out.set(p[0] + p[3] * d, p[2] + p[5] * d, -(p[1] + p[4] * d)); }
  if (b.hyp) { const [, e, , , , tp, n] = b.hyp, M = n * D * (ms / 864e5 + 2440587.5 - tp); let F = Math.asinh(M / e); for (let k = 0; k < 30; k++) F -= (e * Math.sinh(F) - F - M) / (e * Math.cosh(F) - 1); return hyperbola(b.hyp, F, out); }
  const e = b.orb[1]; let M = (b.orb[5] + b.orb[6] * d) % 360; if (M > 180) M -= 360; if (M < -180) M += 360; M *= D;
  let lo = -Math.PI, hi = Math.PI, E = M; for (let k = 0; k < 40; k++) { const f = E - e * Math.sin(E) - M; if (f > 0) hi = E; else lo = E; let n = E - f / (1 - e * Math.cos(E)); if (n <= lo || n >= hi) n = (lo + hi) / 2; if (Math.abs(n - E) < 1e-9) { E = n; break; } E = n; }
  return ellipse(b.orb, E, out);
}
// 257 punktów toru w AU: elipsa albo droga sondy od 1990 roku do dziś
export function path(b) { return Array.from({ length: 257 }, (_, i) => b.hyp ? hyperbola(b.hyp, (i / 128 - 1) * 4.6, new V3()) : b.orb ? ellipse(b.orb, i / 256 * Math.PI * 2, new V3()) : where(b, Date.UTC(1990, 0, 1) + i / 256 * (Date.now() - Date.UTC(1990, 0, 1)), new V3())); }

/* ---------- materiał: światło Słońca, połysk, pognieciona folia ---------- */
const VS = 'varying vec3 vN,vW,vL;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}';
export function lit(color, sunU, { gloss = .3, foil = 0, rough = 0, amb = .2, side = THREE.DoubleSide } = {}) {
  return new THREE.ShaderMaterial({ side, uniforms: { uSun: sunU, uC: { value: new V3(...new THREE.Color(color).convertLinearToSRGB().toArray()) }, uG: { value: gloss }, uF: { value: foil }, uR: { value: rough }, uAm: { value: amb } }, vertexShader: VS,
    fragmentShader: `varying vec3 vN,vW,vL;uniform vec3 uSun,uC;uniform float uG,uF,uR,uAm;${NOISE}
    void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(uSun-vW);if(dot(N,V)<0.)N=-N;
     if(uF>0.){vec3 q=vL*34.;N=normalize(N+uF*(vec3(vn(q),vn(q.yzx+7.),vn(q.zxy+13.))-.5));}
     vec3 c=uC;if(uR>0.){float n=fbm(vL*3.),m=fbm(vL*11.);c*=1.-uR+uR*1.7*(n*.6+m*.6);N=normalize(N+uR*.8*(vec3(m,vn(vL*17.),n)-.45));}
     float d=max(dot(N,L),0.),s=pow(max(dot(reflect(-L,N),V),0.),mix(8.,60.,uG))*uG,f=pow(1.-max(dot(N,V),0.),3.)*uG*.35;
     gl_FragColor=vec4(c*(uAm+d*1.05)+(uF>0.?c:vec3(1.))*(s*1.1+f),1.);}` });
}
export const mesh = (geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.scale.set(...s); return m; };
export function rod(a, b, w, mat) { const A = new V3(...a), B = new V3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(w, w, A.distanceTo(B), 6), mat); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), B.sub(A).normalize()); return m; }

/* ---------- kometa ---------- */
const PRE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
function cometTail(sunU, str, uT, col, len, wid, curve) { // wąski gazowy leci prosto od Słońca, pyłowy się zagina
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 1), new THREE.ShaderMaterial({ ...PRE, side: THREE.DoubleSide, uniforms: { uSun: sunU, uA: str, uT, uC: { value: new V3(...col) }, uS: { value: new V3(len, wid, curve) } },
    vertexShader: `uniform vec3 uSun,uS;uniform float uA;varying vec2 vP;void main(){vec3 c=modelMatrix[3].xyz;float s=length(modelMatrix[0].xyz),x=uv.x,L=uS.x*(.35+.65*uA);vec3 a=normalize(c-uSun),d=cross(a,vec3(0.,1.,0.));d=length(d)>.01?normalize(d):vec3(1.,0.,0.);
     vec3 p=c+(a*x*L+d*x*x*uS.z*L)*s,t=normalize(a+d*2.*x*uS.z),b=normalize(cross(t,cameraPosition-p));vP=vec2(x,uv.y*2.-1.);gl_Position=projectionMatrix*viewMatrix*vec4(p+b*vP.y*s*(1.1+x*uS.y),1.);}`,
    fragmentShader: `varying vec2 vP;uniform float uT,uA;uniform vec3 uC;${NOISE}void main(){if(uA<=.01)discard;float n=vn(vec3(vP.x*14.-uT*.9,vP.y*6.,uT*.2))*.6+vn(vec3(vP.x*4.-uT*.5,vP.y*15.,3.))*.5;float a=pow(1.-vP.x,1.5)*exp(-vP.y*vP.y*3.2)*smoothstep(1.,.75,abs(vP.y))*(.45+.7*n)*uA*.75;a=clamp(a,0.,1.);gl_FragColor=vec4(uC*a,a*.35);}` }));
  m.frustumCulled = false; return m;
}
function comet(b, sunU, uT) {
  const g = new THREE.Group(), ball = new THREE.Group(), act = { value: 1 }, geo = new THREE.SphereGeometry(1, 120, 80), P = geo.attributes.position, v = new V3(), sd = b.id.length * 1.7 + b.r * 90;
  // bryła lodu i pyłu: duże wklęśnięcia, drobna chropowatość i kratery
  const h = n => { const x = Math.sin(n * 91.7 + sd * 13.1) * 43758.5; return x - Math.floor(x); }, wave = (p, f, k) => Math.sin(p.x * f + k) * Math.sin(p.y * f * 1.13 + k * 2.1) * Math.sin(p.z * f * .91 + k * 1.7), pits = Array.from({ length: 16 }, (_, i) => { const z = h(i) * 2 - 1, a = h(i + 40) * 6.283, q = Math.sqrt(1 - z * z); return [new V3(Math.cos(a) * q, z, Math.sin(a) * q), .1 + h(i + 80) * .22]; });
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); let r = 1 + wave(v, 2.3, sd) * .3 + wave(v, 5.1, sd * 2) * .12 + wave(v, 11, sd * 3) * .05 + wave(v, 23, sd) * .022; for (const [c, w] of pits) { const d = v.distanceTo(c) / w; if (d < 1.4) r += w * (d < 1 ? -.3 + .38 * d * d : .08 * (1.4 - d) / .4); }
    if (b.duck) { const c = v.x, neck = 1 - .42 * Math.exp(-((c - .18) ** 2) / .045); P.setXYZ(i, c * 1.25 * r, v.y * neck * r * (c > .18 ? .72 : .92), v.z * neck * r * (c > .18 ? .7 : .86)); } else P.setXYZ(i, v.x * r * 1.22, v.y * r * .84, v.z * r * .8); }
  geo.computeVertexNormals(); ball.add(mesh(geo, lit('#77706a', sunU, { gloss: .05, rough: .55, amb: .14, side: THREE.FrontSide }))); g.add(ball);
  const coma = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...PRE, uniforms: { uA: act, uC: { value: new THREE.Color(b.color).convertLinearToSRGB() } }, vertexShader: 'varying vec2 v;void main(){v=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=v*length(modelMatrix[0].xyz)*4.;gl_Position=projectionMatrix*c;}',
    fragmentShader: 'varying vec2 v;uniform float uA;uniform vec3 uC;void main(){float r=length(v),a=(exp(-r*4.2)*.75+exp(-r*12.)*.4)*smoothstep(1.,.5,r)*uA;a=clamp(a,0.,1.);gl_FragColor=vec4(uC*a,a*.45);}' })); coma.frustumCulled = false;
  g.add(cometTail(sunU, act, uT, [1, .9, .72], 13, 3.6, .3), cometTail(sunU, act, uT, [.4, .66, 1], 17, 1.1, 0), coma);
  g.userData = { b, ball, act, tick(dt) { ball.rotation.y += b.spin * dt; ball.rotation.z += b.spin * .4 * dt; } }; return g;
}

/* ---------- Pas Kuipera ---------- */
export function beltPoints(n = 2600) { // przykładowe obiekty: większość 39–48 AU, reszta 30–50 AU
  const L = []; for (let i = 0; i < n; i++) { const r = Math.random() < .75 ? 39 + 9 * Math.random() : 30 + 20 * Math.random(), a = Math.random() * 6.2832, h = (Math.random() + Math.random() + Math.random() - 1.5) * .28; L.push(new V3(Math.cos(a) * r * Math.cos(h), Math.sin(h) * r, Math.sin(a) * r * Math.cos(h))); } return L;
}
export function beltCloud(pts) {
  const g = new THREE.BufferGeometry(), n = pts.length; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('s', new THREE.BufferAttribute(Float32Array.from({ length: n }, () => .4 + Math.random() ** 4 * 1.5), 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...PRE, vertexShader: 'attribute float s;varying float v;void main(){v=s;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(s*5./max(-p.z,.1),1.6,9.);}', fragmentShader: 'varying float v;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.2,r)*min(.35+v*.45,1.);gl_FragColor=vec4(mix(vec3(.55,.7,.9),vec3(1.,.9,.8),fract(v*37.))*a,a*.7);}' }));
  m.frustumCulled = false; m.userData.set = f => { const A = g.attributes.position, t = new V3(); pts.forEach((p, i) => { f(t.copy(p)); A.setXYZ(i, t.x, t.y, t.z); }); A.needsUpdate = true; }; return m;
}
function belt(b) {
  const g = new THREE.Group(), ball = new THREE.Group(), c = beltCloud(beltPoints(2200)); c.userData.set(p => p.multiplyScalar(1 / 50));
  const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, i) => new V3(Math.cos(i / 64 * Math.PI) * .601, 0, Math.sin(i / 64 * Math.PI) * .601))), new THREE.LineBasicMaterial({ color: '#4f78e6', transparent: true, opacity: .8 }));
  ball.add(c, ring, mesh(new THREE.SphereGeometry(.025, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffd27a' }))); g.rotation.x = .28; g.add(ball);
  g.userData = { b, ball, tick(dt) { ball.rotation.y += b.spin * dt; } }; return g;
}

/* ---------- Voyager: czasza 3,7 m, dziesięciokątny korpus, generatory i wysięgnik magnetometru ---------- */
function voyager(sunU) {
  const g = new THREE.Group(), white = lit('#d2cfc6', sunU, { gloss: .25 }), dark = lit('#33353a', sunU, { gloss: .5 }), foil = lit('#2a2622', sunU, { gloss: .8, foil: 1.2 }), gold = lit('#e8b23a', sunU, { gloss: .9, foil: .15 }), grey = lit('#9a9c9e', sunU, { gloss: .5 });
  const pts = Array.from({ length: 14 }, (_, i) => new THREE.Vector2(.42 * i / 13, .13 * (i / 13) ** 2)); g.add(mesh(new THREE.LatheGeometry(pts, 56), white, [0, .1, 0]));
  for (let i = 0; i < 3; i++) { const a = i * 2.094; g.add(rod([Math.cos(a) * .3, .17, Math.sin(a) * .3], [0, .34, 0], .005, white)); } g.add(mesh(new THREE.CylinderGeometry(.05, .06, .04, 20), white, [0, .34, 0]), mesh(new THREE.ConeGeometry(.045, .1, 20), white, [0, .16, 0]));
  g.add(mesh(new THREE.CylinderGeometry(.21, .21, .11, 10), foil, [0, .02, 0]), mesh(new THREE.CylinderGeometry(.1, .14, .07, 10), white, [0, .08, 0]));
  g.add(mesh(new THREE.CylinderGeometry(.062, .062, .012, 32), gold, [.0, .02, .206], [Math.PI / 2, 0, 0]), mesh(new THREE.CylinderGeometry(.012, .012, .016, 12), grey, [0, .02, .207], [Math.PI / 2, 0, 0]));
  g.add(rod([-.2, 0, 0], [-.42, -.1, 0], .009, grey)); for (let i = 0; i < 3; i++) { const x = -.46 - i * .125; g.add(mesh(new THREE.CylinderGeometry(.046, .046, .11, 14), dark, [x, -.115 - i * .03, 0], [0, 0, Math.PI / 2 + .24])); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.add(mesh(new THREE.BoxGeometry(.1, .11, .004), dark, [x, -.115 - i * .03, 0], [a, 0, .24])); } }
  g.add(rod([.2, 0, 0], [.52, .04, 0], .009, grey), rod([.2, -.05, 0], [.52, .04, 0], .006, grey), mesh(new THREE.BoxGeometry(.09, .08, .1), dark, [.55, .05, 0]), mesh(new THREE.CylinderGeometry(.032, .032, .15, 18), white, [.56, .06, .1], [Math.PI / 2, 0, 0]), mesh(new THREE.CylinderGeometry(.022, .022, .1, 18), white, [.62, .04, .07], [Math.PI / 2, 0, 0]), mesh(new THREE.CylinderGeometry(.045, .045, .03, 18), gold, [.5, .1, .05], [Math.PI / 2, 0, 0]), mesh(new THREE.BoxGeometry(.05, .06, .05), grey, [.4, .07, 0]));
  const A = [0, -.02, -.2], B = [.1, -.1, -1.15]; for (let k = 0; k < 3; k++) { const a = k * 2.094, d = [Math.cos(a) * .018, Math.sin(a) * .018, 0]; g.add(rod(A.map((v, i) => v + d[i]), B.map((v, i) => v + d[i] * .5), .0022, grey)); } g.add(mesh(new THREE.BoxGeometry(.035, .035, .035), white, B), mesh(new THREE.BoxGeometry(.03, .03, .03), white, [.055, -.063, -.7]));
  g.add(rod([-.06, -.03, -.18], [-.62, -.2, -.62], .0028, grey), rod([-.06, -.03, -.18], [-.5, -.42, -.42], .0028, grey)); return g;
}

/* ---------- Roadster ze Starmanem ---------- */
function roadster(sunU) {
  const g = new THREE.Group(), red = lit('#a80f14', sunU, { gloss: .85, amb: .26 }), black = lit('#15161a', sunU, { gloss: .5, amb: .3 }), rim = lit('#b9bdc4', sunU, { gloss: .8 }), suit = lit('#f2f2f0', sunU, { gloss: .2, amb: .3 }), lamp = lit('#fff6dc', sunU, { gloss: .9, amb: .6 }), tail = lit('#ff3a2a', sunU, { gloss: .7, amb: .5 });
  // przekrój boczny z wykrojonymi nadkolami, przód w stronę +x
  const s = new THREE.Shape(); s.moveTo(-.95, -.1); s.lineTo(-.8, -.16); s.lineTo(-.76, -.16); s.absarc(-.57, -.16, .19, Math.PI, 0, true); s.lineTo(.4, -.17); s.absarc(.59, -.16, .19, Math.PI, 0, true); s.lineTo(.9, -.15); s.quadraticCurveTo(1, -.1, .97, -.02); s.quadraticCurveTo(.86, .1, .6, .135); s.quadraticCurveTo(.42, .15, .28, .165); s.lineTo(.2, .1); s.lineTo(-.24, .1); s.lineTo(-.3, .2); s.quadraticCurveTo(-.6, .2, -.9, .155); s.quadraticCurveTo(-.99, .06, -.95, -.1);
  const wide = .56, body = new THREE.ExtrudeGeometry(s, { depth: wide, bevelEnabled: true, bevelThickness: .1, bevelSize: .045, bevelSegments: 5, curveSegments: 18 }); body.translate(0, 0, -wide / 2); g.add(new THREE.Mesh(body, red));
  g.add(mesh(new THREE.BoxGeometry(.46, .1, .52), black, [-.02, .1, 0]), mesh(new THREE.BoxGeometry(1.5, .1, .5), black, [0, -.1, 0]));
  for (const x of [-.57, .59]) for (const z of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(.155, .155, .12, 32), black, [x, -.165, z * .32], [Math.PI / 2, 0, 0]), mesh(new THREE.CylinderGeometry(.1, .1, .125, 24), rim, [x, -.165, z * .32], [Math.PI / 2, 0, 0])); for (let k = 0; k < 5; k++) g.add(mesh(new THREE.BoxGeometry(.035, .1, .128), black, [x + Math.sin(k * 1.257) * .062, -.165 + Math.cos(k * 1.257) * .062, z * .32], [0, 0, -k * 1.257], [.5, .5, 1.005])); }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(.2, .56), new THREE.MeshBasicMaterial({ color: '#9fc4e0', transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false })); glass.position.set(.2, .235, 0); glass.rotation.set(Math.PI / 2, -.68, 0); g.add(glass); for (const z of [-.28, .28]) g.add(rod([.28, .165, z], [.12, .31, z * .93], .009, black)); g.add(rod([.12, .31, -.26], [.12, .31, .26], .009, black));
  for (const z of [-.14, .14]) g.add(mesh(new THREE.BoxGeometry(.06, .24, .19), black, [-.2, .22, z], [0, 0, .22]), mesh(new THREE.BoxGeometry(.05, .07, .11), black, [-.235, .36, z], [0, 0, .22])); // zagłówki
  for (const z of [-.27, .27]) g.add(mesh(new THREE.SphereGeometry(1, 20, 12), lamp, [.83, .035, z], [0, z > 0 ? .5 : -.5, -.35], [.1, .025, .035]), mesh(new THREE.CylinderGeometry(.035, .035, .02, 18), tail, [-.975, .06, z * .8], [0, 0, Math.PI / 2]), mesh(new THREE.BoxGeometry(.05, .035, .06), red, [.16, .2, z * 1.35])); g.add(mesh(new THREE.BoxGeometry(.03, .06, .3), black, [.99, -.08, 0]));
  // Starman: biały skafander, lewa ręka na drzwiach, prawa na kierownicy
  const z = .14; g.add(mesh(new THREE.CapsuleGeometry(.07, .11, 6, 16), suit, [-.13, .22, z], [0, 0, .16]), mesh(new THREE.SphereGeometry(.068, 24, 18), suit, [-.13, .37, z]), mesh(new THREE.SphereGeometry(.058, 24, 18), black, [-.105, .374, z], [0, 0, 0], [1, .85, .95]));
  g.add(rod([-.12, .28, z + .07], [-.03, .2, z + .16], .026, suit), rod([-.03, .2, z + .16], [.08, .215, z + .17], .023, suit), rod([-.12, .28, z - .07], [-.02, .19, z - .09], .026, suit), rod([-.02, .19, z - .09], [.09, .24, z - .04], .023, suit), mesh(new THREE.TorusGeometry(.055, .008, 8, 28), black, [.1, .23, z], [0, Math.PI / 2 - .3, 0]));
  return g;
}
function craft(b, sunU) {
  const g = new THREE.Group(), ball = new THREE.Group(), m = b.id === 'roadster' ? roadster(sunU) : voyager(sunU); ball.add(m); ball.rotation.y = b.id === 'roadster' ? -.7 : .5; if (b.id === 'roadster') g.rotation.z = .12; else g.rotation.set(.55, 0, .25); g.add(ball);
  g.userData = { b, ball, tick(dt) { ball.rotation.y += b.spin * dt; } }; return g;
}
/* ---------- ʻOumuamua: czerwonawa, wydłużona skała, która koziołkuje ---------- */
function visitor(b, sunU) {
  const g = new THREE.Group(), ball = new THREE.Group(), geo = new THREE.SphereGeometry(1, 160, 90), P = geo.attributes.position, v = new V3(), w = (f, k) => Math.sin(v.x * f * 2.2 + k) * Math.sin(v.y * f + k * 2.3) + Math.sin(v.z * f * 1.3 + k * 1.7) * Math.sin(v.x * f * 1.4 - k);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); let r = 1 + w(2.1, 1) * .09 + w(5.3, 2) * .05 + w(11, 3) * .025 + w(23, 5) * .012; for (let c = 0; c < 9; c++) { const x = Math.sin(c * 2.4) * .8, a = c * 2.1, d = Math.hypot(v.x - x, (v.y - Math.cos(a) * Math.sqrt(1 - x * x)) * .5, (v.z - Math.sin(a) * Math.sqrt(1 - x * x)) * .5) / (.1 + c % 3 * .05); if (d < 1) r -= .13 * (1 - d * d); } P.setXYZ(i, v.x * (1 + (r - 1) * .3), v.y * r * .2, v.z * r * .16 + Math.sin(v.x * 2) * .02); }
  geo.computeVertexNormals(); ball.add(mesh(geo, lit('#96614a', sunU, { gloss: .12, rough: .5, amb: .13, side: THREE.FrontSide }))); g.add(ball); g.userData = { b, ball, tick(dt, t) { ball.rotation.y += .32 * dt; ball.rotation.x += .11 * dt; ball.rotation.z = .5 + .25 * Math.sin(t * .23); } }; return g;
}
export const makeSmall = (b, sunU, uT) => b.k === 'comet' ? comet(b, sunU, uT) : b.k === 'belt' ? belt(b) : b.id === 'oumuamua' ? visitor(b, sunU) : craft(b, sunU);
export const ICON = { oumuamua: '<path d="M5 33C10 22 30 8 41 11c3 5-16 24-31 26-4 0-6-1-5-4z" fill="currentColor" fill-opacity=".35"/>', comet: '<circle cx="14" cy="32" r="5" fill="currentColor" stroke="none"/><path d="M19 28L40 8M20 32L42 20M15 26L30 7"/>', belt: '<circle cx="23" cy="23" r="4" fill="#ffc25a" stroke="none"/><ellipse cx="23" cy="23" rx="19" ry="8" stroke-width="5" stroke-dasharray="1.5 2.6"/>', voyager: '<path d="M8 14q15 13 30 0M23 20v7M17 27h12v6H17zM17 31L5 37M29 31l12 6M14 17l9-9 9 9"/>', roadster: '<path d="M4 29c0-6 3-7 9-7l7-6h6l4 6c7 0 12 2 12 7h-4M10 29H8M29 29H18" /><circle cx="14" cy="30" r="4"/><circle cx="34" cy="30" r="4"/>' };
