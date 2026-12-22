// Katalog obiektów spoza Układu Słonecznego. Wartości zaokrąglone, odległości w latach świetlnych (ly).
// k: star | planet | hole | neb | con. r = umowny promień startowy w pokoju [m], nie skala.
const ly = x => x + ' lat świetlnych';
const star = (id, name, r, c, facts, note, x = {}) => ({ id, name, k: 'star', r, c, tilt: 8, spin: .06, tex: 'sun', color: '#ffb060', facts: [['Średnica', facts[0]], ['Odległość', facts[1]], ['Powierzchnia', facts[2]], ['Masa', facts[3]]], note, ...x });
export const STARS = [
  star('betelgeuse', 'Betelgeza', .4, [[.42, .04, .01], [.95, .27, .05], [1, .68, .3]], ['ok. 760 × Słońce', 'ok. ' + ly(550), '3 300 °C', '14–19 × Słońce'],
    'Czerwony nadolbrzym w Orionie. Gdyby stał w miejscu Słońca, sięgałby prawie do orbity Jowisza. Wybuchnie jako supernowa, być może dopiero za 100 tysięcy lat.', { m: 17, cell: .3, lump: .07, pul: .025, loops: 1, color: '#ff6a2a' }),
  star('antares', 'Antares', .37, [[.4, .03, .01], [.9, .22, .05], [1, .6, .28]], ['ok. 680 × Słońce', 'ok. ' + ly(550), '3 400 °C', '11–14 × Słońce'],
    'Serce Skorpiona. Nazwa znaczy „rywal Marsa”, bo na niebie ma ten sam czerwony kolor.', { m: 12, cell: .36, lump: .045, pul: .015, color: '#ff5528' }),
  star('vycma', 'VY Wielkiego Psa', .46, [[.32, .02, .01], [.8, .16, .03], [1, .5, .2]], ['ok. 1 400 × Słońce', 'ok. ' + ly('3 900'), '3 200 °C', 'ok. 17 × Słońce'],
    'Jedna z największych znanych gwiazd. Światło potrzebuje kilku godzin, żeby ją okrążyć. Wyrzuca ogromne obłoki pyłu.', { m: 17, cell: .24, lump: .1, pul: .03, cor: 3.6, color: '#ff4a1c' }),
  star('aldebaran', 'Aldebaran', .3, [[.6, .12, .02], [1, .48, .12], [1, .83, .5]], ['ok. 45 × Słońce', ly(65), '3 600 °C', 'ok. 1,1 × Słońce'],
    'Pomarańczowe oko Byka. Tak za kilka miliardów lat może wyglądać nasze Słońce.', { m: 1.1, cell: .6, color: '#ff9a45' }),
  star('polaris', 'Gwiazda Polarna', .28, [[.85, .62, .3], [1, .9, .66], [1, .99, .92]], ['ok. 45 × Słońce', 'ok. ' + ly(440), '5 700 °C', 'ok. 5 × Słońce'],
    'Wskazuje północ. To cefeida: co 4 dni rytmicznie pulsuje, a takie gwiazdy służą astronomom do mierzenia odległości.', { m: 5, cell: .8, pul: .035, color: '#ffeab8' }),
  star('sirius', 'Syriusz A', .23, [[.4, .58, 1], [.72, .85, 1], [1, 1, 1]], ['1,7 × Słońce', ly('8,6'), '9 700 °C', '2,1 × Słońce'],
    'Najjaśniejsza gwiazda nocnego nieba. Krąży wokół niej maleńki biały karzeł, Syriusz B.', { m: 2.1, cell: 1.5, spin: .2, color: '#bcd6ff' }),
  star('vega', 'Wega', .24, [[.45, .6, 1], [.78, .88, 1], [1, 1, 1]], ['2,4–2,8 × Słońce', ly(25), 'do 9 700 °C', '2,1 × Słońce'],
    'Obraca się w około 16 godzin, tak szybko, że jest wyraźnie spłaszczona. Była pierwszą sfotografowaną gwiazdą po Słońcu.', { m: 2.1, cell: 1.4, spin: .9, flat: .84, color: '#cfe0ff' }),
  star('rigel', 'Rigel', .34, [[.25, .45, 1], [.55, .74, 1], [.95, .98, 1]], ['ok. 75 × Słońce', 'ok. ' + ly(860), '11 800 °C', 'ok. 21 × Słońce'],
    'Błękitny nadolbrzym, stopa Oriona. Świeci ponad 100 tysięcy razy mocniej niż Słońce.', { m: 21, cell: .9, cor: 3.4, color: '#9cc2ff' }),
  star('proxima', 'Proxima Centauri', .14, [[.35, .03, .01], [.85, .2, .05], [1, .6, .3]], ['0,15 × Słońce', ly('4,24'), '2 700 °C', '0,12 × Słońce'],
    'Najbliższa nam gwiazda po Słońcu. Czerwony karzeł z gwałtownymi rozbłyskami. Krąży wokół niej planeta Proxima b.', { m: .12, cell: 1.2, loops: 1, color: '#ff5a30' }),
  star('siriusb', 'Syriusz B', .07, [[.72, .84, 1], [.9, .95, 1], [1, 1, 1]], ['ok. 12 000 km', ly('8,6'), '25 000 °C', '1 × Słońce'],
    'Biały karzeł: masa Słońca ściśnięta do rozmiaru Ziemi. Łyżeczka tej materii ważyłaby kilka ton.', { m: 1, dead: 1, cell: 2.5, cor: 4.5, color: '#e6efff' }),
  star('crabpulsar', 'Pulsar Kraba', .055, [[.5, .7, 1], [.8, .92, 1], [1, 1, 1]], ['ok. 20 km', 'ok. ' + ly('6 500'), 'ok. 1 mln °C', 'ok. 1,4 × Słońce'],
    'Gwiazda neutronowa po supernowej z 1054 roku. Obraca się 30 razy na sekundę i omiata kosmos wiązkami jak latarnia morska. Tutaj kręci się dużo wolniej.', { m: 1.4, dead: 1, cell: 3, cor: 5, beam: 1, spin: 2.6, tilt: 25, color: '#bfe0ff' }),
];
const ART = ' Nikt jeszcze nie widział jej powierzchni, więc wygląd to wizja artystyczna.';
const exo = (id, name, r, gen, f, note, x = {}) => ({ id, name, k: 'planet', r, tilt: 12, spin: .22, tex: '~' + id, gen, facts: [['Rozmiar', f[0]], ['Odległość', f[1]], ['Rok', f[2]], ['Gwiazda', f[3]]], note, ...x });
export const EXO = [
  exo('proximab', 'Proxima b', .1, { t: 'terra', sea: [28, 52, 66], land: [120, 70, 46], hi: [176, 128, 96], lvl: .54, ice: .7, s: 3 }, ['ok. 1,1 × Ziemia', ly('4,24'), '11 dni', 'czerwony karzeł'],
    'Najbliższa znana planeta poza Układem Słonecznym. Krąży tam, gdzie mogłaby istnieć płynna woda.' + ART, { surf: 10, atmo: [1, .55, .4, .7], color: '#c9805a' }),
  exo('trappist1e', 'TRAPPIST-1e', .1, { t: 'terra', sea: [18, 62, 92], land: [92, 84, 78], hi: [205, 212, 220], lvl: .57, ice: .55, s: 8 }, ['0,92 × Ziemia', ly(41), '6 dni', 'czerwony karzeł'],
    'Jedna z siedmiu planet wielkości Ziemi przy jednej małej gwieździe. Uchodzi za jedną z najlepszych kandydatek na świat z wodą.' + ART, { surf: 10, atmo: [.5, .8, 1, .9], color: '#7fb2c9' }),
  exo('kepler186f', 'Kepler-186f', .11, { t: 'terra', sea: [24, 48, 82], land: [128, 62, 38], hi: [172, 112, 74], lvl: .5, ice: .8, s: 14 }, ['1,17 × Ziemia', 'ok. ' + ly(580), '130 dni', 'czerwony karzeł'],
    'Pierwsza odkryta planeta wielkości Ziemi w strefie, w której może istnieć woda (2014). Rośliny mogłyby tam być czerwone lub czarne.' + ART, { surf: 10, atmo: [.75, .6, .9, .8], color: '#b0674a' }),
  exo('kepler452b', 'Kepler-452b', .13, { t: 'terra', sea: [20, 70, 104], land: [78, 104, 52], hi: [160, 142, 98], lvl: .5, ice: .9, s: 21 }, ['ok. 1,6 × Ziemia', 'ok. ' + ly('1 800'), '385 dni', 'podobna do Słońca'],
    'Nazywana starszą kuzynką Ziemi: jej rok trwa prawie tyle co nasz, a gwiazda jest podobna do Słońca.' + ART, { surf: 10, atmo: [.5, .8, 1, .9], color: '#6f9a6a' }),
  exo('kepler22b', 'Kepler-22b', .15, { t: 'terra', sea: [8, 66, 122], land: [40, 124, 138], hi: [120, 190, 190], lvl: .72, ice: .93, s: 5 }, ['ok. 2,1 × Ziemia', 'ok. ' + ly(640), '290 dni', 'podobna do Słońca'],
    'Być może cały jej glob pokrywa ocean głęboki na setki kilometrów.' + ART, { surf: 10, atmo: [.4, .85, 1, 1], color: '#3f9ec0' }),
  exo('k218b', 'K2-18b', .15, { t: 'gas', c: [[74, 128, 156], [118, 176, 190], [168, 210, 208], [96, 150, 176]], turb: .5, n: 5, s: 9 }, ['2,6 × Ziemia', ly(124), '33 dni', 'czerwony karzeł'],
    'Teleskop Webba znalazł w jej atmosferze metan i dwutlenek węgla. Naukowcy spierają się, czy pod spodem jest ocean.' + ART, { surf: 3, gas: 1, atmo: [.55, .95, 1, .8], color: '#8fc4cc' }),
  exo('cancri55e', '55 Cancri e', .12, { t: 'lava', s: 4 }, ['1,9 × Ziemia', ly(41), '18 godzin', 'podobna do Słońca'],
    'Rok trwa tu 18 godzin, a dzienna strona ma ponad 2 000 °C. Powierzchnia to prawdopodobnie ocean lawy.' + ART, { surf: 11, atmo: [1, .4, .15, .8], color: '#ff6a2a' }),
  exo('hd189733b', 'HD 189733 b', .19, { t: 'gas', c: [[16, 44, 128], [32, 84, 190], [84, 140, 226], [20, 56, 150]], turb: .9, n: 9, s: 2 }, ['1,1 × Jowisz', ly(65), '2,2 dnia', 'pomarańczowy karzeł'],
    'Naprawdę jest niebieska, ale nie od wody. W wietrze pędzącym 8 700 km/h prawdopodobnie pada tam poziomo deszcz ze szkła.', { surf: 4, gas: 1, hot: .12, atmo: [.35, .6, 1, .8], color: '#3f78e0' }),
  exo('peg51b', '51 Pegasi b', .2, { t: 'gas', c: [[150, 88, 52], [206, 142, 88], [236, 190, 138], [120, 66, 42]], turb: 1, n: 11, s: 7 }, ['ok. 1,2 × Jowisz', ly(50), '4,2 dnia', 'podobna do Słońca'],
    'Pierwsza planeta znaleziona przy gwieździe podobnej do Słońca (1995). Za jej odkrycie przyznano Nagrodę Nobla w 2019 roku.' + ART, { surf: 2, gas: 1, hot: .3, atmo: [1, .7, .4, .6], color: '#d99a64' }),
  exo('wasp12b', 'WASP-12b', .21, { t: 'gas', c: [[56, 26, 30], [120, 48, 34], [196, 92, 44], [40, 20, 28]], turb: 1.3, n: 8, s: 12 }, ['ok. 1,9 × Jowisz', 'ok. ' + ly('1 400'), '26 godzin', 'żółty karzeł'],
    'Gwiazda pożera ją żywcem: siły pływowe rozciągnęły planetę w kształt jajka, a gaz spływa z niej strumieniem.' + ART, { surf: 2, gas: 1, hot: .5, atmo: [1, .45, .2, .8], color: '#d0683a' }),
  exo('tres2b', 'TrES-2b', .19, { t: 'gas', c: [[10, 9, 14], [22, 16, 20], [40, 22, 20], [8, 8, 12]], turb: .8, n: 10, s: 3 }, ['1,2 × Jowisz', 'ok. ' + ly(700), '2,5 dnia', 'podobna do Słońca'],
    'Najciemniejsza znana planeta: odbija mniej niż 1% światła, jest czarniejsza od węgla.' + ART, { surf: 2, gas: 1, atmo: [.7, .15, .1, .5], color: '#6a3a3a' }),
  exo('kepler16b', 'Kepler-16b', .17, { t: 'gas', c: [[176, 160, 128], [208, 192, 158], [226, 214, 186], [150, 132, 108]], turb: .5, n: 13, s: 6 }, ['0,75 × Jowisz', 'ok. ' + ly(245), '229 dni', 'dwie gwiazdy'],
    'Okrąża dwa słońca naraz, jak Tatooine z „Gwiezdnych wojen”. Każdy zachód jest tam podwójny.' + ART, { surf: 2, gas: 1, atmo: [1, .9, .7, .4], color: '#d8c8a0' }),
];
const hole = (id, name, r, f, note, x = {}) => ({ id, name, k: 'hole', r, color: '#ff9a2b', facts: [['Masa', f[0]], ['Odległość', f[1]], ['Horyzont', f[2]], ['Gdzie', f[3]]], note, ...x });
export const HOLES = [
  hole('sgra', 'Sagittarius A*', .17, ['4,3 mln Słońc', 'ok. ' + ly('26 700'), 'ok. 25 mln km', 'środek Drogi Mlecznej'], 'Nasza czarna dziura. Gwiazda S2 okrąża ją co 16 lat. Jej cień sfotografowano w 2022 roku.', { tint: [1, .72, .4, .25] }),
  hole('m87', 'M87*', .2, ['6,5 mld Słońc', 'ok. ' + ly('55 mln'), 'ok. 38 mld km', 'galaktyka M87 w Pannie'], 'Pierwsza sfotografowana czarna dziura (2019). Wyrzuca dżet materii długi na tysiące lat świetlnych.', { tint: [1, .5, .16, .55], jet: .9 }),
  hole('cygx1', 'Cygnus X-1', .13, ['ok. 21 Słońc', 'ok. ' + ly('7 200'), 'ok. 120 km', 'gwiazdozbiór Łabędzia'], 'Pierwszy obiekt powszechnie uznany za czarną dziurę. Wysysa gaz z błękitnego nadolbrzyma. Stephen Hawking założył się, że nią nie jest, i przegrał.', { tint: [.5, .74, 1, .85], jet: .5 }),
  hole('ton618', 'TON 618', .25, ['ok. 40–66 mld Słońc', 'światło leci ok. 10 mld lat', 'większy niż orbita Neptuna', 'gwiazdozbiór Psów Gończych'], 'Jedna z najcięższych znanych czarnych dziur. Jej dysk świeci mocniej niż sto bilionów Słońc.', { tint: [1, .93, .84, .7], jet: 1, feed: .7 }),
  hole('v404', 'V404 Cygni', .12, ['ok. 9 Słońc', 'ok. ' + ly('7 800'), 'ok. 53 km', 'gwiazdozbiór Łabędzia'], 'Budzi się co kilkadziesiąt lat i gwałtownie rozbłyska. Ostatnio w 2015 roku.', { tint: [.85, .6, 1, .6], flare: 1, jet: .35 }),
  hole('gaiabh1', 'Gaia BH1', .11, ['ok. 9,6 Słońca', 'ok. ' + ly('1 560'), 'ok. 57 km', 'gwiazdozbiór Wężownika'], 'Najbliższa znana czarna dziura. Śpi: nie ma świecącego dysku, więc widać tylko, jak zagina światło.', { disk: 0 }),
  { id: 'gw', name: 'Para GW150914', k: 'hole', pair: ['gwa', 'gwb'] },
];
const GWN = 'Dwie czarne dziury, których zderzenie detektor LIGO usłyszał 14 września 2015. To była pierwsza wykryta fala grawitacyjna. Naciśnij „Działaj”, żeby je połączyć.';
export const HIDDEN = [
  hole('gwa', 'GW150914 (większa)', .13, ['ok. 36 Słońc', 'ok. ' + ly('1,3 mld'), 'ok. 210 km', 'odległa galaktyka'], GWN, { tint: [.6, .8, 1, .6] }),
  hole('gwb', 'GW150914 (mniejsza)', .11, ['ok. 29 Słońc', 'ok. ' + ly('1,3 mld'), 'ok. 170 km', 'odległa galaktyka'], GWN, { tint: [1, .7, .45, .3] }),
  hole('m31', 'Andromeda (M31*)', .034, ['ok. 140 mln Słońc', ly('2,5 mln'), 'ok. 830 mln km', 'środek Andromedy'], 'Andromeda pędzi w naszą stronę 110 km/s. Szanse, że w ciągu 10 mld lat zderzy się z Drogą Mleczną, ocenia się na około 50%.', { tint: [1, .85, .7, .4] }),
  hole('lmc', 'Wielki Obłok Magellana', .022, ['ok. 600 tys. Słońc (wstępnie)', 'ok. ' + ly('160 000'), 'ok. 3,5 mln km', 'galaktyka satelitarna'], 'Mała galaktyka, która krąży wokół naszej. Według symulacji wpadnie w Drogę Mleczną za około 2,4 mld lat.', { tint: [.7, .85, 1, .5] }),
];
const neb = (id, name, r, th, f, note) => ({ id, name, k: 'neb', r, th, color: '#ff8fb0', facts: [['Rozpiętość', f[0]], ['Odległość', f[1]], ['Rodzaj', f[2]], ['Gdzie', f[3]]], note });
export const NEBULAE = [
  neb('orionneb', 'Mgławica Oriona', .45, ['#ff7f9e', '#5a6fd0', '#ffe0d8'], [ly(24), 'ok. ' + ly('1 340'), 'żłobek gwiazd', 'miecz Oriona'], 'Widać ją gołym okiem. Właśnie teraz rodzą się w niej setki gwiazd, a obłok rozświetlają cztery młode gwiazdy Trapezu.'),
  neb('crab', 'Mgławica Krab', .4, ['#ff9a4a', '#5a9ad8', '#c8f0e0'], ['ok. ' + ly(11), 'ok. ' + ly('6 500'), 'resztka supernowej', 'gwiazdozbiór Byka'], 'Pozostałość wybuchu, który chińscy astronomowie widzieli w 1054 roku nawet za dnia. W środku tkwi pulsar.'),
  neb('ringneb', 'Mgławica Pierścień', .33, ['#ff6a4a', '#3fb8c8', '#1a3050'], ['ok. ' + ly('1,3'), 'ok. ' + ly('2 500'), 'planetarna', 'gwiazdozbiór Lutni'], 'Gaz odrzucony przez umierającą gwiazdę podobną do Słońca. Z planetami nie ma nic wspólnego: tak wyglądała w dawnych teleskopach.'),
  neb('helix', 'Mgławica Ślimak', .42, ['#e0503a', '#58c0c0', '#20486a'], ['ok. ' + ly(6), 'ok. ' + ly(650), 'planetarna', 'gwiazdozbiór Wodnika'], 'Nazywana Okiem Boga. Za około 5 mld lat podobnie może skończyć Słońce.'),
  neb('pillars', 'Filary Stworzenia', .5, ['#8a5a34', '#3f9a9a', '#e8b070'], ['filary: ok. ' + ly(5), 'ok. ' + ly('6 500'), 'żłobek gwiazd', 'Mgławica Orzeł'], 'Kolumny gazu i pyłu, w których rodzą się gwiazdy. Rozsławiło je zdjęcie Hubble’a z 1995 roku.'),
  neb('butterfly', 'Mgławica Motyl', .42, ['#ff8a5a', '#d8e0ff', '#c04a3a'], ['ponad ' + ly(3), 'ok. ' + ly('3 400'), 'planetarna', 'gwiazdozbiór Skorpiona'], 'Skrzydła to gaz rozgrzany do 20 000 °C, który pędzi szybciej niż 950 000 km/h.'),
];
// Gwiazdozbiory: [nazwa, rektascensja h, deklinacja °, odległość ly, jasność, barwa], linie jako pary indeksów
const B = [.68, .82, 1], WH = [.95, .97, 1], Y = [1, .9, .68], O = [1, .72, .42], R = [1, .5, .28];
const con = (id, name, stars, lines, note, acc) => ({ id, name, k: 'con', r: .5, stars, lines, color: '#bcd2ff', note: note + ' Obejrzyj go z boku: gwiazdy, które na niebie tworzą jeden kształt, dzielą ogromne odległości.', facts: [['Najbliższa', [...stars].sort((a, b) => a[3] - b[3])[0]], ['Najdalsza', [...stars].sort((a, b) => b[3] - a[3])[0]]].map(([k, s]) => [k, `${s[0]}, ok. ${s[3].toLocaleString('pl-PL')} lat św.`]) });
export const CONST = [
  con('orion', 'Orion', [['Betelgeza', 5.919, 7.41, 550, .5, R], ['Rigel', 5.242, -8.2, 860, .13, B], ['Bellatrix', 5.419, 6.35, 250, 1.64, B], ['Mintaka', 5.533, -.3, 1200, 2.23, B], ['Alnilam', 5.604, -1.2, 1900, 1.69, B], ['Alnitak', 5.679, -1.94, 1250, 1.77, B], ['Saiph', 5.796, -9.67, 650, 2.09, B], ['Meissa', 5.585, 9.93, 1100, 3.4, B]],
    [0, 7, 7, 2, 0, 2, 2, 3, 3, 4, 4, 5, 5, 0, 5, 6, 3, 1, 1, 6], 'Zimowy myśliwy. Trzy gwiazdy w rzędzie to Pas Oriona.'),
  con('bigdipper', 'Wielki Wóz', [['Dubhe', 11.062, 61.75, 123, 1.79, O], ['Merak', 11.031, 56.38, 80, 2.37, WH], ['Phecda', 11.897, 53.69, 83, 2.44, WH], ['Megrez', 12.257, 57.03, 81, 3.31, WH], ['Alioth', 12.9, 55.96, 83, 1.77, WH], ['Mizar', 13.399, 54.93, 83, 2.27, WH], ['Alkaid', 13.792, 49.31, 104, 1.86, B]],
    [0, 1, 1, 2, 2, 3, 3, 0, 3, 4, 4, 5, 5, 6], 'Część Wielkiej Niedźwiedzicy. Linia od gwiazdy Merak do Dubhe wskazuje Gwiazdę Polarną.'),
  con('cassiopeia', 'Kasjopeja', [['Caph', .153, 59.15, 55, 2.27, WH], ['Schedar', .675, 56.54, 230, 2.23, O], ['Navi', .945, 60.72, 550, 2.47, B], ['Ruchbah', 1.43, 60.24, 99, 2.68, WH], ['Segin', 1.907, 63.67, 410, 3.37, B]], [0, 1, 1, 2, 2, 3, 3, 4], 'Królowa z mitów greckich. W Polsce nigdy nie zachodzi i wygląda jak litera W.'),
  con('cygnus', 'Łabędź', [['Deneb', 20.69, 45.28, 2600, 1.25, WH], ['Sadr', 20.37, 40.26, 1800, 2.23, Y], ['Albireo', 19.512, 27.96, 430, 3.1, O], ['Aljanah', 20.77, 33.97, 72, 2.48, O], ['Fawaris', 19.75, 45.13, 165, 2.87, B]], [0, 1, 1, 2, 3, 1, 1, 4], 'Letni ptak lecący wzdłuż Drogi Mlecznej. W jego kierunku leży Cygnus X-1.'),
  con('scorpius', 'Skorpion', [['Acrab', 16.091, -19.81, 400, 2.6, B], ['Dschubba', 16.006, -22.62, 490, 2.3, B], ['Fang', 15.981, -26.11, 590, 2.9, B], ['Antares', 16.49, -26.43, 550, 1, R], ['Paikauhale', 16.598, -28.22, 470, 2.8, B], ['Larawag', 16.836, -34.29, 64, 2.3, O], ['Xamidimura', 16.864, -38.05, 500, 3, B], ['Zeta', 16.91, -42.36, 135, 3.6, O], ['Eta', 17.203, -43.24, 74, 3.3, WH], ['Sargas', 17.622, -43, 300, 1.87, Y], ['Iota', 17.793, -40.13, 1900, 3, Y], ['Girtab', 17.708, -39.03, 480, 2.4, B], ['Shaula', 17.56, -37.1, 570, 1.6, B]],
    [0, 1, 1, 2, 1, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12], 'Z Polski latem widać tylko jego górną część, nisko na południu.'),
  con('leo', 'Lew', [['Regulus', 10.139, 11.97, 79, 1.4, B], ['Eta', 10.122, 16.76, 1270, 3.5, WH], ['Algieba', 10.333, 19.84, 130, 2, O], ['Adhafera', 10.278, 23.42, 270, 3.4, Y], ['Rasalas', 9.879, 26, 124, 3.9, O], ['Algenubi', 9.764, 23.77, 247, 3, Y], ['Zosma', 11.235, 20.52, 58, 2.6, WH], ['Denebola', 11.818, 14.57, 36, 2.1, WH], ['Chertan', 11.237, 15.43, 165, 3.3, WH]],
    [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 2, 6, 6, 7, 7, 8, 8, 0, 6, 8], 'Wiosenny gwiazdozbiór. Haczyk z przodu to grzywa, a Regulus to serce Lwa.'),
];
