// Koniec gwiazdy zależy od jej masy (m, w masach Słońca):
// poniżej 0,5: czerwony karzeł gaśnie powoli i zostaje biały karzeł; do 8: czerwony olbrzym, mgławica planetarna, biały karzeł;
// 8–20: supernowa i gwiazda neutronowa; od 20: supernowa i czarna dziura. Granice są przybliżone.
import { T } from './lang.js';
export const fate = b => b.m < .5 ? 'fade' : b.m < 8 ? 'giant' : b.m < 20 ? 'neutron' : 'hole';
const F = [T('Średnica', 'Durchmesser', 'Diameter'), T('Masa', 'Masse', 'Mass'), T('Łyżeczka waży', 'Ein Teelöffel wiegt', 'A teaspoon weighs'), T('Powstaje z', 'Entsteht aus', 'Forms from')];
const facts = v => v.map((x, i) => [F[i], x]);
export const REMNANTS = [
  { id: 'wd', k: 'star', r: .06, m: 1, dead: 1, loc: 1, tilt: 8, spin: .06, tex: 'sun', color: '#e6efff', cell: 2.5, cor: 4.5, c: [[.72, .84, 1], [.9, .95, 1], [1, 1, 1]], name: T('Biały karzeł', 'Weißer Zwerg', 'White dwarf'),
    facts: facts([T('mniej więcej jak Ziemia', 'etwa wie die Erde', 'about the size of Earth'), T('zwykle ok. 0,6 × Słońce', 'meist ca. 0,6 × Sonne', 'usually approx. 0.6 × Sun'), T('kilka ton', 'mehrere Tonnen', 'several tonnes'), T('lekkich gwiazd', 'leichten Sternen', 'light stars')]),
    note: T('Odsłonięte jądro gwiazdy. Nic się już w nim nie spala: stygnie przez miliardy lat.', 'Der freigelegte Kern eines Sterns. In ihm brennt nichts mehr: Er kühlt über Milliarden Jahre ab.', 'The exposed core of a star. Nothing burns in it any more: it cools for billions of years.') },
  { id: 'ns', k: 'star', r: .045, m: 1.4, dead: 1, loc: 1, tilt: 25, spin: 2.6, tex: 'sun', color: '#bfe0ff', cell: 3, cor: 5, beam: 1, c: [[.5, .7, 1], [.8, .92, 1], [1, 1, 1]], name: T('Gwiazda neutronowa', 'Neutronenstern', 'Neutron star'),
    facts: facts([T('ok. 20 km', 'ca. 20 km', 'approx. 20 km'), T('ok. 1,4 × Słońce', 'ca. 1,4 × Sonne', 'approx. 1.4 × Sun'), T('miliardy ton', 'Milliarden Tonnen', 'billions of tonnes'), T('ciężkich gwiazd', 'schweren Sternen', 'heavy stars')]),
    note: T('Zapadnięte jądro ciężkiej gwiazdy. Gdy jej wiązki omiatają Ziemię, nazywamy ją pulsarem.', 'Der kollabierte Kern eines schweren Sterns. Streifen seine Strahlen die Erde, nennt man ihn Pulsar.', 'The collapsed core of a heavy star. When its beams sweep across Earth, we call it a pulsar.') },
];
// Opowieść: [sekunda animacji, tekst]
export function story(b) {
  const n = b.name, sun = b.id === 'sun', old = b.id === 'aldebaran', k = fate(b);
  if (k === 'fade') return [
    [.5, T(`${n} to czerwony karzeł. Pali paliwo tak oszczędnie, że będzie świecić biliony lat, dłużej niż dzisiejszy wiek Wszechświata.`, `${n} ist ein Roter Zwerg. Er verbraucht seinen Brennstoff so sparsam, dass er Billionen Jahre leuchten wird, länger als das heutige Alter des Universums.`, `${n} is a red dwarf. It burns its fuel so slowly that it will shine for trillions of years, longer than the present age of the Universe.`)],
    [7, T('Nie zamieni się w olbrzyma i nie wybuchnie. Pod koniec zrobi się gorętszy i bardziej niebieski.', 'Er wird kein Riese und explodiert nicht. Gegen Ende wird er heißer und blauer.', 'It will not become a giant or explode. Near the end it will turn hotter and bluer.')],
    [14, T('Zostaje biały karzeł, który powoli stygnie.', 'Übrig bleibt ein Weißer Zwerg, der langsam abkühlt.', 'A white dwarf remains and slowly cools.')]];
  if (k === 'giant') return [
    [.5, sun ? T('Za około 5 miliardów lat w jądrze Słońca skończy się wodór. Słońce puchnie i staje się czerwonym olbrzymem.', 'In etwa 5 Milliarden Jahren geht im Kern der Sonne der Wasserstoff aus. Sie bläht sich zum Roten Riesen auf.', 'In about 5 billion years the Sun’s core will run out of hydrogen. The Sun swells into a red giant.')
      : old ? T(`${n} już jest olbrzymem: wodór w jądrze się skończył. Teraz puchnie jeszcze bardziej.`, `${n} ist schon ein Riese: Der Wasserstoff im Kern ist verbraucht. Jetzt bläht er sich noch weiter auf.`, `${n} is already a giant: the hydrogen in its core has run out. Now it swells even more.`)
        : T(`${n}: gdy w jądrze skończy się wodór, gwiazda puchnie i staje się czerwonym olbrzymem.`, `${n}: Wenn im Kern der Wasserstoff ausgeht, bläht sich der Stern zum Roten Riesen auf.`, `${n}: when the core runs out of hydrogen, the star swells into a red giant.`)],
    [7.5, sun ? T('Pochłania Merkurego i Wenus, a może też Ziemię. Potem pulsuje i traci gaz.', 'Sie verschlingt Merkur und Venus, vielleicht auch die Erde. Dann pulsiert sie und verliert Gas.', 'It swallows Mercury and Venus, and perhaps Earth too. Then it pulsates and loses gas.') : T('Olbrzym pulsuje i traci gaz.', 'Der Riese pulsiert und verliert Gas.', 'The giant pulsates and loses gas.')],
    [13, T('Zewnętrzne warstwy odlatują i świecą jako mgławica planetarna. Wybuchu nie ma: ta gwiazda jest za lekka na supernową.', 'Die äußeren Schichten fliegen davon und leuchten als Planetarischer Nebel. Es gibt keine Explosion: Für eine Supernova ist dieser Stern zu leicht.', 'The outer layers drift away and glow as a planetary nebula. There is no explosion: this star is too light for a supernova.')],
    [21, T('W środku zostaje biały karzeł: gorące jądro wielkości Ziemi, które stygnie miliardy lat.', 'In der Mitte bleibt ein Weißer Zwerg: ein heißer, erdgroßer Kern, der Milliarden Jahre lang abkühlt.', 'A white dwarf remains at the centre: a hot core the size of Earth that cools for billions of years.')]];
  return [
    [.5, T(`${n}: w jądrze powstaje żelazo, które nie daje już energii. Jądro zapada się w ułamku sekundy.`, `${n}: Im Kern entsteht Eisen, das keine Energie mehr liefert. Der Kern kollabiert in Sekundenbruchteilen.`, `${n}: iron forms in the core and yields no more energy. The core collapses in a fraction of a second.`)],
    [4.5, T('Supernowa! Przez kilka tygodni taka gwiazda może świecić jak cała galaktyka.', 'Supernova! Einige Wochen lang kann so ein Stern so hell leuchten wie eine ganze Galaxie.', 'Supernova! For a few weeks such a star can shine as brightly as a whole galaxy.')],
    [12, k === 'hole' ? T('Jądro jest tak ciężkie, że nic nie zatrzyma zapadania. Może tu zostać czarna dziura.', 'Der Kern ist so schwer, dass nichts den Kollaps aufhält. Hier kann ein Schwarzes Loch zurückbleiben.', 'The core is so heavy that nothing can stop the collapse. It may leave a black hole.')
      : T('Najpewniej zostanie gwiazda neutronowa: cięższa od Słońca, a wielka jak miasto. Wokół rozlatuje się gaz, jak w Mgławicy Krab.', 'Wahrscheinlich bleibt ein Neutronenstern: schwerer als die Sonne, aber nur so groß wie eine Stadt. Ringsum fliegt das Gas auseinander, wie im Krebsnebel.', 'A neutron star will most likely remain: heavier than the Sun but only the size of a city. Gas flies apart around it, as in the Crab Nebula.')]];
}
