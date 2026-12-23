// Prawdziwy obrót: bieguny [rektascensja, deklinacja °], południk zerowy w epoce J2000 [°] i obrót [°/dobę] według IAU.
import * as THREE from 'three';
const D = Math.PI / 180, Q = THREE.Quaternion, V3 = THREE.Vector3, X = new V3(1, 0, 0), Y = new V3(0, 1, 0);
const IAU = { sun: [286.13, 63.87, 84.176, 14.1844], mercury: [281.01, 61.45, 329.6, 6.1385108], venus: [272.76, 67.16, 160.2, -1.4813688], earth: [0, 90, 190.147, 360.9856235], mars: [317.681, 52.887, 176.63, 350.891982], jupiter: [268.057, 64.495, 284.95, 870.536], saturn: [40.589, 83.537, 38.9, 810.7939], uranus: [257.311, -15.175, 203.81, -501.16009], neptune: [299.36, 43.46, 253.18, 536.31285] };
// obiegi największych księżyców [doby]; ujemny = wstecz
const MOON = { earth: [27.321661], mars: [.31891, 1.26244], jupiter: [1.769138, 3.551181, 7.154553, 16.689017], saturn: [15.945, 4.518], uranus: [8.706, 13.463], neptune: [-5.876854] };
export const HOURS = Object.fromEntries(Object.entries(IAU).map(([k, v]) => [k, 360 / Math.abs(v[3]) * 24])); HOURS.moon = 655.72;
export const ROOM = 1.5; // w Pokoju sekunda to półtorej godziny obrotu, dla wszystkich tak samo
export const roomSpin = id => HOURS[id] && 2 * Math.PI / (HOURS[id] / ROOM);
const poles = {}, flip = new Q().setFromAxisAngle(X, Math.PI), t = new Q();
const pole = id => poles[id] ??= (([a, d]) => new Q().setFromAxisAngle(X, -23.4393 * D).multiply(new Q().setFromAxisAngle(Y, (a + 90) * D)).multiply(new Q().setFromAxisAngle(X, (90 - d) * D)))(IAU[id]);
export function trueSpin(g, id, ms) {
  const I = IAU[id]; if (!I) return; const u = g.userData, d = (ms - 946728e6) / 864e5, w = ((I[2] + I[3] * d) % 360) * D, q = pole(id);
  if (u.axis) { u.axis.quaternion.copy(q); u.ball.rotation.y = w; } else u.ball.quaternion.copy(q).multiply(t.setFromAxisAngle(Y, w));
  const P = MOON[id]; if (!P || !u.moons) return;
  if (id === 'earth') u.moons.quaternion.identity(); else { u.moons.quaternion.copy(q); if (I[3] < 0) u.moons.quaternion.multiply(flip); }
  u.list.forEach((m, i) => { // Księżyc stoi tam, gdzie naprawdę; reszta ma prawdziwe tempo, a miejsce startu jest umowne
    const a = id === 'earth' ? -((218.316 + 13.176396 * d) % 360) * D : m.a - (d / P[i] % 1) * 2 * Math.PI; m.g.position.set(Math.cos(a) * m.d, 0, Math.sin(a) * m.d); m.g.userData.ball.rotation.y = Math.PI - a; });
}
