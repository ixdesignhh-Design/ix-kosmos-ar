# Kosmos w pokoju

Aplikacja webowa AR: Słońce, planety, Księżyc i czarna dziura w pokoju. Telefon i tablet (Safari na iOS/iPadOS 16.4+, Chrome na Androidzie), na komputerze podgląd 3D. Strona statyczna, bez budowania.

Uruchomienie lokalne: `python3 -m http.server` w tym folderze. Aparat działa tylko przez **https** (albo localhost), więc na telefon trzeba ją opublikować, np. przez GitHub Pages.

- `js/app.js` tryby, dotyk, interfejs, sekwencja zapadania się Słońca
- `js/bodies.js` planety, Słońce, czarna dziura (śledzenie promieni)
- `js/tidal.js` symulacja rozrywania planet i księżyców (przycisk Działaj)
- `js/gravity.js` siły między planetami: ucieczka księżyców, pływy, żar Słońca, zderzenia, siatka grawitacji
- `js/catalog.js` gwiazdy, egzoplanety, czarne dziury, mgławice i gwiazdozbiory (dane i opisy)
- `js/small.js` komety, Pas Kuipera, sondy Voyager, Tesla Roadster (orbity NASA JPL Horizons, stan na 23.12.2026)
- `js/fate.js` koniec gwiazdy zależny od masy: biały karzeł, gwiazda neutronowa albo czarna dziura
- `js/orbit.js` ruch wielu ciał: Newton, poprawki Einsteina (1PN), fale grawitacyjne
- `js/systems.js` masy i gotowe układy gwiazd oraz czarnych dziur
- `js/spin.js` prawdziwe osie i obrót planet (IAU)
- `js/learn.js` nauka: czytelnia, lekcje, quiz, gry „Ustaw planety” i „Lądowanie” (postępy w localStorage)
- `js/know/pl.js`, `de.js`, `en.js` baza wiedzy: opisy wszystkich obiektów, lekcje i pytania quizu w trzech językach
- `js/landing.js` makieta lądowania Apollo 11
- `js/deep.js` tekstury egzoplanet, mgławice 3D, gwiazdozbiory
- `js/galaxy.js` Droga Mleczna i zderzenia galaktyk
- `js/effects.js` pęknięcia, iskry, tło podglądu
- `js/pose.js` stabilizator AR: gdy silnik zgubi pokój, obraz trzyma żyroskop
- `js/planets.glsl.js` animacje powierzchni i pogody planet
- `js/ar.js` połączenie z silnikiem 8th Wall
- `js/lang.js`, `js/dict.js` języki PL/DE/EN: wybór języka i słownik (polski tekst → niemiecki, angielski); `?lang=de` wymusza język
- `js/data.js` dane i pozycje planet (elementy orbitalne JPL)

Licencje: tekstury Solar System Scope (CC BY 4.0; mniejsze księżyce to przebarwiona tekstura Księżyca), three.js (MIT), font Jost (OFL). `lib/xr` to 8th Wall Engine, © 2026 Niantic Spatial, Inc., na warunkach `lib/xr/LICENSE`: darmowy, ale nie wolno go używać w produkcie płatnym, którego wartość wynika głównie z tego silnika, ani usuwać informacji o autorze.
