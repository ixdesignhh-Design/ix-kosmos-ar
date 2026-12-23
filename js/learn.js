// Nauka: czytelnia o obiektach, krótkie lekcje, quiz i dwie gry. Teksty: js/know/<język>.js, wczytywane przy pierwszym otwarciu.
import { T, LANG } from './lang.js';
import { CATS, PLANETS, byId } from './data.js';
const $ = s => document.querySelector(s), KEY = 'ix-kosmos-learn', dlg = $('#learn'), box = $('#lbody');
const D = { read: {}, quiz: [0, 0], order: [0, 0], land: [0, 0, 0] };
try { Object.assign(D, JSON.parse(localStorage.getItem(KEY))); } catch { }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { } };
const win = (k, i, n) => { if (n > D[k][i]) { D[k][i] = n; keep(); } };
const HEAD = { a: T('Jaki to świat', 'Was ist das', 'What it is like'), b: T('Historia i odkrycia', 'Geschichte und Entdeckung', 'History and discovery'), c: T('Porównaj', 'Zum Vergleich', 'Compare'), d: T('A to ciekawe', 'Wissenswert', 'Did you know?'), e: T('Zobacz na niebie', 'Am Himmel finden', 'See it in the sky'), f: T('Co będzie dalej', 'Wie es weitergeht', 'What comes next'), t: T('Spróbuj', 'Ausprobieren', 'Try it') };
const EXTRA = { sirius: ['wd', 'ns', 'kep16s', 'kep16t', 'acena', 'acenb', 'hde226868'], sgra: ['gwa', 'gwb', 'm31', 'lmc'] };
const GROUPS = CATS.filter(c => c[1][0].k !== 'set').map(([n, l]) => [n, [...l.filter(b => !b.pair), ...Object.entries(EXTRA).filter(([k]) => l.some(b => b.id === k)).flatMap(e => e[1].map(i => byId[i]))]]), ALL = GROUPS.flatMap(g => g[1]);
let know, hooks, stop = null, trail = [];
export const learn = { get open() { return dlg.open; }, init(h) { hooks = h; }, async show(view = 'home', arg) { trail = []; if (!dlg.open) dlg.showModal(); await go(view, arg); } };

/* ---------- budowanie strony ---------- */
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return e; };
const btn = (t, f, cls) => { const b = el('button', cls, ...[t].flat()); b.type = 'button'; b.onclick = f; return b; };
const stars = (n, of = 3) => { const s = el('span', 'stars', '★'.repeat(n), el('i', '', '★'.repeat(of - n))); s.setAttribute('role', 'img'); s.setAttribute('aria-label', T(`Gwiazdki: ${n} z ${of}`, `Sterne: ${n} von ${of}`, `Stars: ${n} of ${of}`)); return s; };
const pic = (b, big) => el('span', big ? 'th big' : 'th', hooks.thumb(b));
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
async function go(view, arg, back) {
  stop?.(); stop = null; if (!back) trail.push([view, arg]);
  if (!know) { box.replaceChildren(el('p', '', T('Wczytuję…', 'Wird geladen …', 'Loading…'))); try { know = await import(`./know/${LANG}.js`); } catch { box.replaceChildren(el('p', '', T('Nie udało się wczytać tekstów. Sprawdź połączenie z internetem.', 'Die Texte konnten nicht geladen werden. Bitte die Internetverbindung prüfen.', 'The texts could not be loaded. Check your internet connection.')), btn(T('Spróbuj ponownie', 'Erneut versuchen', 'Try again'), () => location.reload(), 'main')); return; } }
  $('#lback').hidden = trail.length < 2; box.className = 'lb v-' + view; box.replaceChildren(); VIEW[view](arg); box.scrollTop = 0;
}
const title = t => { $('#ltitle').textContent = t; };
$('#lback').onclick = () => { trail.pop(); const [v, a] = trail.at(-1); go(v, a, true); };
$('#lclose').onclick = () => dlg.close(); dlg.addEventListener('close', () => { stop?.(); stop = null; box.replaceChildren(); });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

const VIEW = {
  home() {
    title(T('Nauka i gry', 'Lernen und Spiele', 'Learn and play')); const got = [...D.quiz, ...D.order, ...D.land].reduce((a, b) => a + b, 0);
    const card = (name, text, foot, f, art) => btn([el('span', 'art', art), el('span', 'tx', el('b', '', name), el('small', '', text), foot)], f, 'card');
    const sum = a => stars(a.reduce((x, y) => x + y, 0), a.length * 3);
    box.append(el('p', 'sum', T('Zebrane gwiazdki: ', 'Gesammelte Sterne: ', 'Stars collected: '), el('b', '', `${got} / 21`)), el('div', 'cards',
      card(T('Czytelnia', 'Lesesaal', 'Reading room'), T('Planety, gwiazdy, komety, czarne dziury', 'Planeten, Sterne, Kometen, Schwarze Löcher', 'Planets, stars, comets, black holes'), el('em', '', T('Przeczytane: ', 'Gelesen: ', 'Read: ') + `${ALL.filter(b => D.read[b.id]).length} / ${ALL.length}`), () => go('atlas'), pic(byId.saturn)),
      card(T('Lekcje', 'Lektionen', 'Lessons'), T('Krótko o tym, jak działa kosmos', 'Kurz erklärt: So funktioniert das All', 'How space works, in short'), el('em', '', `${know.LESSONS.length} ` + T('tematów', 'Themen', 'topics')), () => go('lessons'), pic(byId.earth)),
      card('Quiz', T('8 pytań, za każdym razem innych', '8 Fragen, jedes Mal andere', '8 questions, different every time'), sum(D.quiz), () => go('quiz'), el('span', 'q', '?')),
      card(T('Ustaw planety', 'Planeten ordnen', 'Order the planets'), T('Od Słońca albo od najmniejszej', 'Nach Abstand oder nach Größe', 'By distance or by size'), sum(D.order), () => go('order', 0), pic(byId.jupiter)),
      card(T('Lądowanie', 'Landung', 'Landing'), T('Posadź statek na Księżycu i Marsie', 'Auf Mond und Mars landen', 'Land on the Moon and Mars'), sum(D.land), () => go('land', 0), pic(byId.moon))));
  },
  atlas() {
    title(T('Czytelnia', 'Lesesaal', 'Reading room'));
    for (const [n, l] of GROUPS) box.append(el('h3', '', n), el('div', 'items', ...l.map(b => { const x = btn([pic(b), el('span', '', b.name)], () => go('read', b.id), D.read[b.id] ? 'done' : ''); if (D.read[b.id]) x.setAttribute('aria-label', b.name + T(', przeczytane', ', gelesen', ', read')); return x; })));
  },
  read(id) {
    const b = byId[id], i = ALL.indexOf(b); title(b.name); D.read[id] = 1; keep();
    const dl = el('dl', '', ...b.facts.map(([k, v]) => el('div', '', el('dt', '', k), el('dd', '', v))));
    box.append(el('div', 'lead', pic(b, true), el('p', '', b.note)), dl);
    for (const s of (know.KNOW[id] || '').split('~').filter(Boolean)) box.append(el('h3', '', HEAD[s[0]]), el('p', '', s.slice(2)));
    const to = n => { trail.pop(); go('read', ALL[(i + n + ALL.length) % ALL.length].id); };
    box.append(el('div', 'row', btn('‹ ' + ALL[(i - 1 + ALL.length) % ALL.length].name, () => to(-1)), btn(ALL[(i + 1) % ALL.length].name + ' ›', () => to(1))));
    if (hooks.canPlace() && CATS.some(c => c[1].includes(b))) box.append(el('div', 'row', btn(T('Dodaj do pokoju', 'Ins Zimmer stellen', 'Add to the room'), () => { dlg.close(); hooks.place(b); }, 'main')));
  },
  lessons() { title(T('Lekcje', 'Lektionen', 'Lessons')); box.append(el('div', 'list', ...know.LESSONS.map((l, i) => btn([el('b', '', String(i + 1)), el('span', '', l[0])], () => go('lesson', i))))); },
  lesson(i) {
    const l = know.LESSONS[i]; title(l[0]); box.append(el('p', 'first', l[1]), el('p', '', l[2]), el('div', 'try', el('h3', '', HEAD[[3, 5, 6].includes(i) ? 'd' : 't']), el('p', '', l[3])));
    const n = i + 1; box.append(el('div', 'row', i === 8 && btn(T('Zagraj w „Lądowanie”', '„Landung“ spielen', 'Play “Landing”'), () => go('land', 0), 'main'), know.LESSONS[n] ? btn(T('Następna: ', 'Weiter: ', 'Next: ') + know.LESSONS[n][0], () => { trail.pop(); go('lesson', n); }, 'main') : btn('Quiz', () => go('quiz'))));
  },
  quiz(level) {
    title('Quiz');
    if (level === undefined) { box.append(el('p', 'first', T('Wybierz poziom. Po każdej odpowiedzi zobaczysz krótkie wyjaśnienie.', 'Stufe wählen. Nach jeder Antwort folgt eine kurze Erklärung.', 'Choose a level. A short explanation follows every answer.')), el('div', 'cards two', ...[T('Łatwy', 'Leicht', 'Easy'), T('Trudny', 'Schwer', 'Hard')].map((t, i) => btn([el('span', 'tx', el('b', '', t), stars(D.quiz[i]))], () => go('quiz', i), 'card')))); return; }
    const all = know.QUIZ.split('\n').map(l => { const [q, ok, x, y, why] = l.split('|'); return { q, ok, no: [x, y], why }; }), pool = mix(level ? all.slice(16) : all.slice(0, 16));
    const PL = mix(PLANETS), shot = (l, q) => { const [a, x, y] = l; return { q, ok: a.name, no: [x.name, y.name], why: a.k === 'con' ? know.KNOW[a.id].split('~')[0].slice(2) : a.note, b: a }; }, cons = CATS.at(-1)[1];
    const list = mix([...pool.slice(0, level ? 6 : 5), shot(PL, T('Co to za planeta?', 'Welcher Planet ist das?', 'Which planet is this?')), shot(mix(cons), T('Który to gwiazdozbiór?', 'Welches Sternbild ist das?', 'Which constellation is this?')), ...(level ? [] : [shot(PL.slice(3), T('Którą planetę widzisz?', 'Welcher Planet ist zu sehen?', 'Which planet do you see?'))])]);
    let n = 0, good = 0; const ask = () => {
      const c = list[n], info = el('div', 'why'); info.setAttribute('role', 'status');
      const bs = mix([c.ok, ...c.no]).map(t => btn(t, e => { if (info.firstChild) return; const right = t === c.ok; good += right; for (const x of bs) { x.disabled = true; if (x.textContent === c.ok) { x.classList.add('ok'); x.prepend('✓ '); } } if (!right) { e.currentTarget.classList.add('bad'); e.currentTarget.prepend('✗ '); }
        const nx = btn(n + 1 < list.length ? T('Dalej', 'Weiter', 'Next') : T('Wynik', 'Ergebnis', 'Result'), () => { n++; n < list.length ? ask() : end(); }, 'main'); info.append(el('p', '', el('b', '', right ? T('Dobrze! ', 'Richtig! ', 'Correct! ') : T('Jeszcze nie tym razem. ', 'Diesmal nicht. ', 'Not this time. ')), c.why), nx); nx.focus({ preventScroll: true }); info.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }));
      box.replaceChildren(el('p', 'sum', T('Pytanie ', 'Frage ', 'Question ') + `${n + 1} / ${list.length}`), el('div', c.b ? 'ask im' : 'ask', c.b && pic(c.b, true), el('h3', '', c.q)), el('div', 'ans', ...bs), info); box.scrollTop = 0; };
    const end = () => { const s = good === list.length ? 3 : good >= 6 ? 2 : good >= 4 ? 1 : 0; win('quiz', level, s); box.replaceChildren(el('div', 'end', stars(s), el('h3', '', T(`Dobre odpowiedzi: ${good} z ${list.length}`, `Richtige Antworten: ${good} von ${list.length}`, `Correct answers: ${good} of ${list.length}`)), el('p', '', s === 3 ? T('Komplet! Znasz kosmos na wylot.', 'Alles richtig! Das nennt man Weltraumwissen.', 'A perfect score! You really know your space.') : T('Zajrzyj do Czytelni i spróbuj jeszcze raz.', 'Im Lesesaal nachschlagen und noch einmal versuchen.', 'Have a look in the Reading room and try again.')), el('div', 'row', btn(T('Jeszcze raz', 'Noch einmal', 'Again'), () => go('quiz', level, true), 'main'), btn(level ? T('Czytelnia', 'Lesesaal', 'Reading room') : T('Trudny poziom', 'Schwere Stufe', 'Hard level'), () => level ? go('atlas') : go('quiz', 1))))); };
    ask();
  },
  order(kind) {
    title(T('Ustaw planety', 'Planeten ordnen', 'Order the planets'));
    const want = (kind ? ['mercury', 'mars', 'venus', 'earth', 'neptune', 'uranus', 'saturn', 'jupiter'] : ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']).map(i => byId[i]); let n = 0, miss = 0;
    const seg = el('div', 'seg two2', ...[T('Od Słońca', 'Ab der Sonne', 'From the Sun'), T('Od najmniejszej', 'Ab dem kleinsten', 'From the smallest')].map((t, i) => { const b = btn(t, () => { trail.pop(); go('order', i); }); b.setAttribute('aria-pressed', i === kind); return b; }));
    const say = el('p', 'say', kind ? T('Klikaj planety po kolei, od najmniejszej.', 'Planeten der Reihe nach antippen, vom kleinsten an.', 'Tap the planets in order, smallest first.') : T('Klikaj planety po kolei, od najbliższej Słońcu.', 'Planeten der Reihe nach antippen, vom sonnennächsten an.', 'Tap the planets in order, nearest to the Sun first.')); say.setAttribute('role', 'status');
    const slots = want.map((_, i) => el('span', 'slot', String(i + 1))), row = el('div', 'slots', ...slots);
    const pool = el('div', 'items', ...mix(want).map(b => btn([pic(b), el('span', '', b.name)], e => { const x = e.currentTarget;
      if (b === want[n]) { slots[n].replaceChildren(hooks.thumb(b), el('small', '', b.name)); slots[n].classList.add('in'); x.style.visibility = 'hidden'; n++; say.textContent = T('Dobrze! ', 'Richtig! ', 'Correct! ') + (n < 8 ? b.name + ': ' + b.facts.find(f => /Średnica|Durchmesser|Diameter/.test(f[0]))?.[1] : ''); if (n === 8) end(); }
      else { miss++; x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); say.textContent = T(`${b.name} jeszcze nie teraz. Spróbuj innej.`, `${b.name} ist noch nicht dran. Eine andere Wahl versuchen.`, `Not ${b.name} yet. Try another one.`); } })));
    const end = () => { const s = miss === 0 ? 3 : miss < 3 ? 2 : 1; win('order', kind, s); pool.replaceWith(el('div', 'end', stars(s), el('h3', '', miss ? T(`Gotowe! Pomyłki: ${miss}`, `Geschafft! Fehler: ${miss}`, `Done! Mistakes: ${miss}`) : T('Gotowe, i to bez pomyłki!', 'Geschafft, und das ohne Fehler!', 'Done, without a single mistake!')), el('p', '', kind ? T('Jowisz jest 29 razy szerszy od Merkurego.', 'Jupiter ist 29-mal so breit wie Merkur.', 'Jupiter is 29 times wider than Mercury.') : T('Neptun jest 78 razy dalej od Słońca niż Merkury.', 'Neptun ist 78-mal so weit von der Sonne entfernt wie Merkur.', 'Neptune is 78 times farther from the Sun than Mercury.')), el('div', 'row', btn(T('Jeszcze raz', 'Noch einmal', 'Again'), () => go('order', kind, true)), btn(kind ? T('Od Słońca', 'Ab der Sonne', 'From the Sun') : T('Teraz od najmniejszej', 'Jetzt nach Größe', 'Now by size'), () => { trail.pop(); go('order', 1 - kind); }, 'main')))); };
    box.append(seg, say, row, pool);
  },
  land(level) {
    title(T('Lądowanie', 'Landung', 'Landing'));
    // przyspieszenie grawitacyjne prawdziwe, ciąg i paliwo dobrane do gry
    const L = [{ n: T('Księżyc', 'Mond', 'Moon'), g: 1.62, a: 4.4, f: 18, k: .85, vs: 4, c: ['#8d8a85', '#5d5a56'], sky: '#000' }, { n: 'Mars', g: 3.72, a: 10, f: 11, k: .8, vs: 3, c: ['#b5623a', '#7a3a20'], sky: '#4a2a1c' }, { n: T('Mało paliwa', 'Wenig Treibstoff', 'Low fuel'), g: 1.62, a: 4.4, f: 8.2, k: 1.1, vs: 3, c: ['#8d8a85', '#5d5a56'], sky: '#000' }][level];
    const seg = el('div', 'seg', ...[T('Księżyc', 'Mond', 'Moon'), 'Mars', T('Mało paliwa', 'Wenig Treibstoff', 'Low fuel')].map((t, i) => { const b = btn([t, stars(D.land[i])], () => { trail.pop(); go('land', i); }); b.setAttribute('aria-pressed', i === level); return b; }));
    const cv = el('canvas'), hud = el('div', 'hud'), msg = el('div', 'msg'), brake = btn(T('Hamuj', 'Bremsen', 'Brake'), null, 'fire brake'), area = el('div', 'game', cv, hud, msg); msg.setAttribute('role', 'status'); box.append(seg, area, brake);
    const H0 = 120, x = cv.getContext('2d'); let h, v, fuel, on = false, st = 'wait', raf, last = 0, t = 0; const reset = () => { h = H0; v = 0; fuel = L.f; };
    const hold = s => e => { e?.preventDefault?.(); if (s && st === 'wait') { st = 'fly'; msg.replaceChildren(); } on = s; brake.classList.toggle('on', s); };
    for (const e of [brake, cv]) { e.onpointerdown = ev => { try { e.setPointerCapture(ev.pointerId); } catch { } hold(true)(ev); }; e.onpointerup = e.onpointercancel = hold(false); e.oncontextmenu = ev => ev.preventDefault(); }
    const key = s => e => { if (e.code === 'Space' && (st === 'wait' || st === 'fly')) { e.preventDefault(); if (!e.repeat) hold(s)(); } }, kd = key(true), ku = key(false); addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
    const intro = () => { reset(); st = 'wait'; msg.replaceChildren(el('p', '', T('Statek spada. Przytrzymaj „Hamuj”, żeby zwolnić, i puść, żeby oszczędzać paliwo. Dotknij gruntu wolniej niż ', 'Das Schiff fällt. „Bremsen“ halten, um langsamer zu werden, und loslassen, um Treibstoff zu sparen. Aufsetzen mit weniger als ', 'The ship is falling. Hold “Brake” to slow down and let go to save fuel. Touch down slower than ') + L.vs + ' m/s.' + (level ? '' : T(' Przycisk mignie, gdy pora hamować.', ' Der Knopf blinkt, wenn es Zeit zum Bremsen ist.', ' The button flashes when it is time to brake.')))); };
    const finish = () => { const sp = Math.abs(v), ok = sp < L.vs, s = !ok ? 0 : sp < 1.2 ? 3 : sp < 2.1 ? 2 : 1; st = ok ? 'ok' : 'boom'; t = 0; on = false; brake.classList.remove('on'); win('land', level, s); seg.children[level].querySelector('.stars').replaceWith(stars(D.land[level]));
      msg.replaceChildren(...ok ? [stars(s)] : [], el('p', '', el('b', '', ok ? T('Udane lądowanie! ', 'Gelandet! ', 'You have landed! ') : T('Za szybko! ', 'Zu schnell! ', 'Too fast! ')), T('Prędkość: ', 'Geschwindigkeit: ', 'Speed: ') + num(sp) + ' m/s.' + (ok ? '' : T(' Zacznij hamować wcześniej.', ' Früher mit dem Bremsen beginnen.', ' Start braking earlier.'))), btn(T('Jeszcze raz', 'Noch einmal', 'Again'), intro, 'main')); };
    const num = q => q.toLocaleString(LANG, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), dot = (i, k) => { const q = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return q - Math.floor(q); };
    const labels = [T('Wysokość', 'Höhe', 'Height'), T('Prędkość', 'Tempo', 'Speed'), T('Paliwo', 'Treibstoff', 'Fuel')].map(l => { const b = el('b'); hud.append(el('span', '', l + ' ', b)); return b; });
    const draw = now => {
      raf = requestAnimationFrame(draw); const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now; t += dt;
      if (st === 'fly') { const s = dt * L.k, burn = on && fuel > 0; v += (burn ? L.a : 0) * s - L.g * s; if (burn) fuel = Math.max(0, fuel - s); h += v * s; if (h > H0) { h = H0; v = Math.min(v, 0); } if (h <= 0) { h = 0; finish(); } }
      const W = cv.clientWidth, Hh = cv.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!W) return; if (cv.width !== Math.round(W * r) || cv.height !== Math.round(Hh * r)) { cv.width = Math.round(W * r); cv.height = Math.round(Hh * r); } x.setTransform(r, 0, 0, r, 0, 0);
      x.fillStyle = L.sky; x.fillRect(0, 0, W, Hh); x.fillStyle = '#fff'; if (level !== 1) for (let i = 0; i < 70; i++) { x.globalAlpha = .25 + dot(i, 3) * .6; x.fillRect(dot(i, 1) * W, dot(i, 2) * Hh * .8, 1.6, 1.6); } x.globalAlpha = 1;
      const gy = Hh * .86, u = Math.min(W, Hh) / 9, top = 54 + u * 1.65, y = gy - (h / H0) * (gy - top) - u * .02, cx = W / 2;
      x.fillStyle = L.c[0]; x.beginPath(); x.moveTo(0, Hh); for (let i = 0; i <= 40; i++) { const q = i / 40 * W, flat = Math.min(1, Math.max(0, (Math.abs(q - cx) - u) / u)); x.lineTo(q, gy - flat * (Math.sin(i * 1.3) * .5 + .5 + Math.sin(i * .37) * .4) * u * .28); } x.lineTo(W, Hh); x.fill();
      x.fillStyle = L.c[1]; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(dot(i, 7) * W, gy + (Hh - gy) * (.25 + dot(i, 8) * .65), u * (.15 + dot(i, 9) * .4), u * (.04 + dot(i, 9) * .09), 0, 0, 7); x.fill(); }
      if (st === 'boom') { for (let i = 0; i < 22; i++) { const a = dot(i, 4) * Math.PI, d = u * 2.6 * dot(i, 5) * Math.min(1, t * 1.6), k = Math.max(0, 1 - t * .8); x.globalAlpha = k; x.fillStyle = i % 2 ? '#ffae35' : '#ff6a1f'; x.beginPath(); x.arc(cx + Math.cos(a) * d, gy - Math.sin(a) * d, u * .3 * k + 1, 0, 7); x.fill(); } x.globalAlpha = 1; }
      else ship(cx, y, u, st === 'fly' && on && fuel > 0);
      if (st === 'ok') { const k = Math.min(1, t); x.strokeStyle = '#e8e8e8'; x.lineWidth = u * .05; x.beginPath(); x.moveTo(cx + u * 1.5, gy); x.lineTo(cx + u * 1.5, gy - u * 1.1 * k); x.stroke(); x.fillStyle = '#ffae35'; x.fillRect(cx + u * 1.5, gy - u * 1.1 * k, u * .62, u * .38); }
      labels[0].textContent = Math.round(h) + ' m'; brake.classList.toggle('now', !level && st === 'fly' && !on && (v < -1.5 && v * v / 2 / (L.a - L.g) > h * .5 - 3 || h < 9 && v < -2)); labels[1].textContent = (v > .05 ? '↑ ' : '') + num(Math.abs(v)) + ' m/s'; labels[1].className = Math.abs(v) > L.vs ? 'fast' : 'slow'; labels[2].textContent = Math.round(fuel / L.f * 100) + '%';
    };
    const ship = (cx, y, u, fire) => { const p = (c, ...q) => { x.fillStyle = c; x.beginPath(); q.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](cx + a * u, y - b * u)); x.closePath(); x.fill(); };
      if (fire) { const f = .75 + Math.random() * .45; p('#ff7a1f', [-.17, .28], [.17, .28], [0, .28 - f]); p('#ffe3a0', [-.09, .28], [.09, .28], [0, .28 - f * .55]); }
      x.strokeStyle = '#c98a2a'; x.lineWidth = u * .06; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * .38 * u, y - .55 * u); x.lineTo(cx + s * .72 * u, y); x.moveTo(cx + s * .58 * u, y); x.lineTo(cx + s * .86 * u, y); x.stroke(); }
      p('#55565a', [-.13, .4], [.13, .4], [.19, .26], [-.19, .26]); p('#c98a2a', [-.5, .4], [.5, .4], [.5, .74], [.4, .82], [-.4, .82], [-.5, .74]); p('#e0a94a', [-.5, .4], [-.18, .4], [-.18, .82], [-.4, .82], [-.5, .74]); p('#c4c7cb', [-.36, .82], [.36, .82], [.42, 1.08], [.2, 1.36], [-.2, 1.36], [-.42, 1.08]); p('#1a1d24', [-.26, 1.02], [-.06, .98], [-.14, 1.2]); p('#1a1d24', [.26, 1.02], [.06, .98], [.14, 1.2]); x.strokeStyle = '#c4c7cb'; x.lineWidth = u * .03; x.beginPath(); x.moveTo(cx, y - 1.36 * u); x.lineTo(cx, y - 1.62 * u); x.stroke(); };
    intro(); raf = requestAnimationFrame(draw); stop = () => { cancelAnimationFrame(raf); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); };
  },
};
