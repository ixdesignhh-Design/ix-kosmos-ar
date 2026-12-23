// Dane ciał niebieskich. R = promień [km], el = elementy orbitalne J2000 (JPL):
// a [AU], e, i, L, peryhelium, węzeł [°], przyrost L [°/stulecie].
import { STARS, EXO, HOLES, HIDDEN, NEBULAE, CONST } from './catalog.js';
import { SMALL } from './small.js';
import { REMNANTS } from './fate.js';
import { COMPANIONS, SETS, MASS } from './systems.js';
import { T, tr, trBody } from './lang.js';
export const AU_KM = 149597870.7;
export const BODIES = [
  { id:'sun', name:'Słońce', R:695700, r:.24, tilt:7.25, spin:.10, tex:'sun', color:'#ffb12e',
    facts:[['Średnica','1 391 400 km'],['Masa','333 000 × Ziemia'],['Powierzchnia','5 500 °C'],['Obrót','25–35 dni']],
    note:'Zawiera 99,86% masy całego Układu Słonecznego. Światło potrzebuje 8 min 20 s, żeby dotrzeć stąd na Ziemię.' },
  { id:'mercury', name:'Merkury', R:2439.7, r:.06, tilt:.03, spin:.08, tex:'mercury', bump:2.2, color:'#b5aaa0',
    el:[.38709927,.20563593,7.00497902,252.2503235,77.45779628,48.33076593,149472.67411175],
    facts:[['Średnica','4 879 km'],['Od Słońca','57,9 mln km'],['Rok','88 dni'],['Temperatura','−180 do 430 °C']],
    note:'Najmniejsza i najszybsza planeta: pędzi po orbicie z prędkością 47 km/s.' },
  { id:'venus', name:'Wenus', R:6051.8, r:.1, tilt:177.4, spin:.05, tex:'venus_atmosphere', atmo:[1,.82,.5,.55], color:'#e8c583',
    el:[.72333566,.00677672,3.39467605,181.9790995,131.60246718,76.67984255,58517.81538729],
    facts:[['Średnica','12 104 km'],['Od Słońca','108,2 mln km'],['Rok','225 dni'],['Temperatura','464 °C']],
    note:'Obraca się w przeciwną stronę niż większość planet, a jej doba trwa dłużej niż jej rok.' },
  { id:'earth', name:'Ziemia', R:6371, r:.11, tilt:23.44, spin:.35, tex:'earth_daymap', atmo:[.35,.62,1,1], color:'#5aa2e8',
    el:[1.00000261,.01671123,-.00001531,100.46457166,102.93768193,0,35999.37244981],
    facts:[['Średnica','12 742 km'],['Od Słońca','149,6 mln km'],['Rok','365,26 dnia'],['Księżyce','1']],
    note:'Na nocnej stronie widać światła miast. Księżyc krąży tu bliżej niż naprawdę: naprawdę dzieli nas 30 średnic Ziemi.' },
  { id:'moon', name:'Księżyc', R:1737.4, r:.07, tilt:6.7, spin:.06, tex:'moon', bump:2, color:'#c9c7c2',
    facts:[['Średnica','3 475 km'],['Od Ziemi','384 400 km'],['Obieg','27,3 dnia'],['Grawitacja','1/6 ziemskiej']],
    note:'Zawsze pokazuje Ziemi tę samą stronę i oddala się od nas o 3,8 cm rocznie.' },
  { id:'mars', name:'Mars', R:3389.5, r:.08, tilt:25.19, spin:.34, tex:'mars', bump:1.3, atmo:[1,.6,.4,.35], color:'#d9703f',
    el:[1.52371034,.0933941,1.84969142,-4.55343205,-23.94362959,49.55953891,19140.30268499],
    facts:[['Średnica','6 779 km'],['Od Słońca','227,9 mln km'],['Rok','687 dni'],['Księżyce','2']],
    note:'Ma najwyższy wulkan w Układzie Słonecznym: Olympus Mons, około 22 km wysokości.' },
  { id:'jupiter', name:'Jowisz', R:69911, r:.2, tilt:3.13, spin:.6, tex:'jupiter', gas:1, atmo:[1,.85,.65,.3], color:'#d8b08a',
    el:[5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909,3034.74612775],
    facts:[['Średnica','139 820 km'],['Od Słońca','778,5 mln km'],['Rok','11,9 roku'],['Doba','9 h 56 min']],
    note:'Wielka Czerwona Plama to burza większa od Ziemi, która szaleje od setek lat.' },
  { id:'saturn', name:'Saturn', R:58232, r:.16, tilt:26.73, spin:.56, tex:'saturn', gas:1, ring:1, atmo:[1,.9,.65,.25], color:'#e6cf9c',
    el:[9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448,1222.49362201],
    facts:[['Średnica','116 460 km'],['Od Słońca','1,43 mld km'],['Rok','29,5 roku'],['Gęstość','mniejsza niż wody']],
    note:'Pierścienie mają około 280 tys. km średnicy, a zwykle tylko kilkadziesiąt metrów grubości.' },
  { id:'uranus', name:'Uran', R:25362, r:.13, tilt:97.77, spin:.4, tex:'uranus', gas:1, ring:2, atmo:[.6,.95,1,.4], color:'#a8dfe4',
    el:[19.18916464,.04725744,.77263783,313.23810451,170.9542763,74.01692503,428.48202785],
    facts:[['Średnica','50 724 km'],['Od Słońca','2,87 mld km'],['Rok','84 lata'],['Nachylenie osi','98°']],
    note:'Leży na boku i toczy się po orbicie. Każdy biegun ma 42 lata dnia, a potem 42 lata nocy.' },
  { id:'neptune', name:'Neptun', R:24622, r:.13, tilt:28.32, spin:.42, tex:'neptune', gas:1, atmo:[.35,.55,1,.5], color:'#4f78e6',
    el:[30.06992276,.00859048,1.77004347,-55.12002969,44.96476227,131.78422574,218.45945325],
    facts:[['Średnica','49 244 km'],['Od Słońca','4,5 mld km'],['Rok','165 lat'],['Wiatry','do 2 100 km/h']],
    note:'Od odkrycia w 1846 roku okrążył Słońce dopiero raz.' },
  { id:'hole', name:'Czarna dziura', r:.17, color:'#ff9a2b',
    facts:[['Gdyby miała masę Słońca','6 km średnicy'],['Sagittarius A*','4,3 mln mas Słońca'],['Dysk','miliony °C'],['Ucieczka światła','niemożliwa']],
    note:'Łuk nad cieniem to tylna część dysku: grawitacja zagina jej światło nad czarną dziurą. Tak samo zagina obraz Twojego pokoju.' },
];
// Największe księżyce: [nazwa, promień i odległość w promieniach planety (umowne), tempo, barwa]
export const MOONS = {
  earth: [['Księżyc', .27, 2.9, .5, [1, 1, 1]]],
  mars: [['Fobos', .1, 1.75, .8, [.95, .8, .7]], ['Deimos', .075, 2.5, .5, [1, .88, .76]]],
  jupiter: [['Io', .085, 1.55, .8, [1.25, 1.1, .5]], ['Europa', .075, 1.95, .55, [1.25, 1.17, 1.05]], ['Ganimedes', .115, 2.45, .38, [.95, .86, .76]], ['Kallisto', .105, 3, .25, [.68, .62, .56]]],
  saturn: [['Tytan', .13, 3.1, .3, [1.3, .92, .42]], ['Rea', .06, 2.6, .5, [1.15, 1.15, 1.15]]],
  uranus: [['Tytania', .09, 2.4, .4, [1, .95, .92]], ['Oberon', .085, 2.9, .28, [.92, .82, .78]]],
  neptune: [['Tryton', .14, 2.2, -.4, [1.2, 1.08, 1.05]]],
};
for (const b of BODIES) b.k = b.id === 'sun' ? 'star' : b.id === 'hole' ? 'hole' : 'planet';
Object.assign(BODIES[0], { m: 1 });
export const CATS = [['Układ', BODIES.filter(b => b.id !== 'hole')], ['Gwiazdy', STARS], ['Egzoplanety', EXO], ['Czarne dziury', [...HOLES, BODIES.find(b => b.id === 'hole')]], ['Mgławice', NEBULAE], ['Gwiazdozbiory', CONST]].map(([n, l]) => [tr(n), l]);
CATS.splice(1, 0, [T('Komety i sondy', 'Kometen und Sonden', 'Comets and probes'), SMALL]);
CATS.splice(3, 0, [T('Układy gwiazd', 'Sternsysteme', 'Star systems'), SETS]);
export const byId = Object.fromEntries([...BODIES, ...STARS, ...EXO, ...HOLES, ...HIDDEN, ...SMALL, ...REMNANTS, ...COMPANIONS, ...NEBULAE, ...CONST].map(b => [b.id, b]));
// Prawdziwe promienie [km] do porównywania wielkości, zgodne z opisami w katalogu (czarne dziury: horyzont).
const SUN = 695700, EAR = 6371, JUP = 69911;
const REAL = { betelgeuse: 760 * SUN, antares: 680 * SUN, vycma: 1400 * SUN, aldebaran: 45 * SUN, polaris: 45 * SUN, sirius: 1.7 * SUN, vega: 2.6 * SUN, rigel: 75 * SUN, proxima: .15 * SUN, siriusb: 6000, crabpulsar: 10,
  proximab: 1.1 * EAR, trappist1e: .92 * EAR, kepler186f: 1.17 * EAR, kepler452b: 1.6 * EAR, kepler22b: 2.1 * EAR, k218b: 2.6 * EAR, cancri55e: 1.9 * EAR, hd189733b: 1.1 * JUP, peg51b: 1.2 * JUP, wasp12b: 1.9 * JUP, tres2b: 1.2 * JUP, kepler16b: .75 * JUP,
  planetx: 15000, kep16s: .65 * SUN, kep16t: .226 * SUN, acena: 1.22 * SUN, acenb: .86 * SUN, hde226868: 22 * SUN, hole: 3, sgra: 12.5e6, m87: 19e9, cygx1: 60, ton618: 155e9, v404: 26.5, gaiabh1: 28.5, gwa: 105, gwb: 85 };
for (const id in REAL) byId[id].R = REAL[id];
for (const id in MASS) byId[id].m ??= MASS[id];
for (const b of Object.values(byId)) trBody(b);
for (const l of Object.values(MOONS)) for (const m of l) m[0] = tr(m[0]);
export const PLANETS = BODIES.filter(b => b.el);

const D = Math.PI / 180;
// Pozycja heliocentryczna [AU] w układzie three.js (Y = północ ekliptyki).
export function helio(b, ms, out, M) {
  const [a, e, i, L0, w, O, dL] = b.el;
  if (M === undefined) M = ((L0 + dL * ((ms - 946728000000) / 3155760000000) - w) % 360) * D;
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const o = (w - O) * D, N = O * D, I = i * D;
  const co = Math.cos(o), so = Math.sin(o), cN = Math.cos(N), sN = Math.sin(N), cI = Math.cos(I), sI = Math.sin(I);
  const X = (co * cN - so * sN * cI) * x + (-so * cN - co * sN * cI) * y;
  const Y = (co * sN + so * cN * cI) * x + (-so * sN + co * cN * cI) * y;
  const Z = so * sI * x + co * sI * y;
  return out.set(X, Z, -Y);
}
