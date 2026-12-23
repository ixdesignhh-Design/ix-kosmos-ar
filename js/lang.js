// Języki: polski (oryginał), niemiecki, angielski. T(pl, de, en) wybiera tekst w kodzie, tr(pl) tłumaczy dane i HTML ze słownika.
import { DICT } from './dict.js';
const ALL = ['pl', 'de', 'en'], KEY = 'ix-lang';
const pickLang = () => {
  const q = new URLSearchParams(location.search).get('lang'); if (ALL.includes(q)) return q;
  try { const s = localStorage.getItem(KEY); if (ALL.includes(s)) return s; } catch { }
  for (const l of navigator.languages || [navigator.language || '']) { const c = l.slice(0, 2).toLowerCase(); if (ALL.includes(c)) return c; }
  return 'en';
};
export const LANG = pickLang(), N = ALL.indexOf(LANG), LOC = ['pl-PL', 'de-DE', 'en-GB'][N];
export const T = (...a) => a[N];
export const missing = new Set();
// jednostki i liczby w faktach: [polski wzór, niemiecki, angielski]
const UNITS = [[/lat świetlnych/g, 'Lichtjahre', 'light-years'], [/lat św\./g, 'Lj.', 'ly'], [/ok\. /g, 'ca. ', 'approx. '], [/mld/g, 'Mrd.', 'billion'], [/mln/g, 'Mio.', 'million'], [/tys\./g, 'Tsd.', 'thousand'],
  [/× Słońce/g, '× Sonne', '× Sun'], [/× Ziemia/g, '× Erde', '× Earth'], [/× Jowisz/g, '× Jupiter', '× Jupiter'], [/Słońca?$/g, 'Sonnen', 'Suns'], [/(\d) (dni|dnia)$/g, '$1 Tage', '$1 days'], [/godzin$/g, 'Stunden', 'hours'], [/(\d) (lat|lata|roku)$/g, '$1 Jahre', '$1 years'], [/(\d) do (\d)/g, '$1 bis $2', '$1 to $2'], [/^do /g, 'bis ', 'up to '], [/^ponad /g, 'über ', 'over ']];
export function tr(s) {
  if (!N || !s) return s;
  const k = s.replace(/\s+/g, ' ').trim(); if (!k) return s;
  if (DICT[k]) return DICT[k][N - 1];
  // opis złożony z dwóch zdań ze słownika
  for (const e of DICT.$ends) if (k.endsWith(e[0]) && DICT[k.slice(0, -e[0].length).trim()]) return DICT[k.slice(0, -e[0].length).trim()][N - 1] + ' ' + e[N];
  let o = k; for (const u of UNITS) o = o.replace(u[0], u[N]);
  if (N === 2) o = o.replace(/(\d),(\d)/g, '$1.$2');
  o = o.replace(/(\d)[ \u00a0](?=\d{3}(\D|$))/g, N === 1 ? '$1.' : '$1,');
  if (o === k && /[a-ząęłńśźż]{3}/i.test(k)) missing.add(k);
  return o;
}
export function setLang(l) { try { localStorage.setItem(KEY, l); } catch { } const u = new URL(location.href); u.searchParams.delete('lang'); if (u.href === location.href) location.reload(); else location.replace(u); }
export function trBody(b) { if (b.loc) return; if (b.name) b.name = tr(b.name); if (b.note) b.note = tr(b.note); if (b.facts) b.facts = b.facts.map(([k, v]) => [tr(k), trFact(v)]); if (b.stars) b.stars.forEach(s => s[0] = tr(s[0])); }
// „Rigel, ok. 860 lat św.”: nazwa i liczba osobno
const trFact = v => { const m = /^(.+), (ok\. .+ lat św\.)$/.exec(v); return m ? tr(m[1]) + ', ' + tr(m[2]) : tr(v); };

document.documentElement.lang = LANG;
if (N) {
  const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT, { acceptNode: n => /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) ? 2 : 1 });
  while (w.nextNode()) { const n = w.currentNode, t = n.data.trim(); if (t) n.data = n.data.replace(t, () => tr(t)); }
  for (const e of document.querySelectorAll('[aria-label]')) e.setAttribute('aria-label', tr(e.getAttribute('aria-label')));
  const d = document.querySelector('meta[name=description]'); d.content = tr(d.content);
}
for (const b of document.querySelectorAll('[data-lang]')) { b.setAttribute('aria-pressed', b.dataset.lang === LANG); b.onclick = () => b.dataset.lang !== LANG && setLang(b.dataset.lang); }
