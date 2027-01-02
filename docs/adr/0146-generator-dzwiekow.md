# ADR-0146: Generator dźwięków z budowy rzeczy

- Status: do wdrożenia (1.01.2027); pierwszy etap to próba bez zmian w grze
- Decyzja użytkownika: `docs/decyzje.md`, „Generator dźwięków”: własne dźwięki SFX liczone z budowy auta, broni i uderzenia, z modulacją siły i głośności; zakres to **wszystkie dźwięki gry**
- Zmienia: zapis z 22.11 (dźwięki auta tylko z nagrań) i z 18.11 (nagranie tam, gdzie pasuje), zob. „Decyzje, które się zmieniają”
- Wchłania: ADR-0060 etapy D1 (kroki na podłożach) i D2 (źródła na ulicy)

## Kontekst
- Gra ma 58 wskazówek dźwięku, 115 plików OGG (2,03 MB, 134 s), po rozpakowaniu ok. 33 MB pamięci, z czego sam deszcz 10,4 MB.
- `AudioPort.play(cue)` dostaje samą nazwę. Strzał wroga brzmi tak samo z 5 i z 80 m, tłumika nie słychać, karabin i DMR mają jeden dźwięk, a energia zderzenia trafia do jednego z czterech progów.
- Silnik auta to jedna pętla 2,8 s. Obroty rosną 8 razy, wysokość dźwięku 3,1 raza. Port nie zna biegu ani momentu.
- Cisza: potrącenie, kula w ścianę, drzwi budynków, drabina, unik, jazda metrem, trolejbus, silniki aut z ruchu, drony, kroki innych osób, upadek ciała.
- Wzorzec w kodzie już jest: kroki liczą się z masy, chodu i tempa postaci (`FootstepProfile`, 13.12), a grzmot z odległości i siły.

## Jak to robi branża
| Gra lub narzędzie | Co robi | Wniosek dla nas |
|---|---|---|
| Live for Speed | silnik w całości z syntezy; droga, zderzenia i wiatr z nagrań | silnik z budowy auta dało się wydać |
| Gran Turismo 7 | syntezator liczy spalanie w cylindrze, obok nagrania z hamowni; gra przełącza | obie drogi w jednej grze |
| GTA V | silnik z ziaren nagrania, dolot i skrzynia z syntezy, auta w tle z pętli wyeksportowanych z modelu | pętle z modelu dla ruchu ulicznego |
| Forza | auta tylko z nagrań, setki części nagranych osobno | tego nie powtórzymy |
| Crackdown 2 | uderzenie: tony własne wyjęte z nagrania i szum resztkowy | wzorzec uderzeń |
| No Man's Sky | proceduralne tylko głosy stworzeń; autor odradza syntezę wiatru i deszczu | tło deszczu zostaje nagraniem |
| Racer (Google, telefon) | efekty zrobione na syntezatorach i zapisane do plików, bo liczenie na żywo było za drogie | pieczenie przed grą |

**Czego nie wiadomo.** Żadne źródło nie dowodzi, że dźwięk policzony z samego opisu budowy, bez nagrania, brzmi przekonująco. Dobre wyniki odsłuchów dotyczą modeli dopasowanych do nagrań (uderzenia: 9 przedmiotów, 19 osób; drewno rozpoznawano w 68% prób). Nikt też nie zmierzył kosztu na telefonie. Obie rzeczy rozstrzyga próba, a nie ten dokument.

## Decyzja
**Jeden generator, trzy drogi do gry.** Stan gry i budowa rzeczy decydują, jak mocno, jak długo i jak wysoko. Barwę stroi się do nagrania. O wejściu do gry decyduje ucho użytkownika.

1. **Pieczenie przed grą (domyślne).** Zdarzenia jednorazowe generator liczy przy budowie gry do plików OGG w kilku wariantach. Na telefonie kosztują tyle co nagranie.
2. **Na żywo** tylko to, co trwa i stale się zmienia: toczenie, wiatr, napęd elektryczny i hovercary na zwykłych węzłach WebAudio, a silnik auta gracza w jedynym AudioWorklet.
3. **Nagranie jako warstwa**, gdy sama synteza przegrywa. Generator daje mu wtedy siłę, odległość, materiał i warianty.

Odrzucone: same nagrania (nie spełnia prośby), wszystko na żywo (koszt na telefonie nieznany, pula 40 głosów), obce narzędzia (SDT na GPLv3, Csound 4,9 MB, RNBO wymaga edytora Max). Faust zostaje planem zapasowym silnika. Liczenie plików na telefonie przy wczytaniu, w osobnym wątku, czeka na pomiar z etapu 9: zero MB w paczce, ale nieznany czas startu.

### Budowa
- **Karty rzeczy** w `core/src/world`, tylko fizyka, bez ustawień brzmienia. Silnik: cylindry, kąty zapłonu, podział na rury wydechu, pojemność, długość wydechu. Broń: kaliber, lufa, masa i prędkość pocisku, mechanizm. Materiał: gęstość, sztywność, tłumienie, twardość, grubość.
- **Port**: `play(cue, event?)`. `event` niesie miejsce, energię albo masę i prędkość, materiały, broń i tłumik, podłoże, mokrość. Bez niego gra brzmi jak dziś.
- **Modele** w `engine/src/audio/gen`: czyste funkcje `(karta, parametry, ziarno, częstotliwość) → próbki`, bez WebAudio i Babylona. Sześć rodzin: uderzenie, ziarna (żwir, szkło, gruz), przepływ (świst, para, wiatr), obroty (silnik, wentylator, napęd), mechanizm (kliknięcia w czasie), sygnał. Proporcje warstw i korektor leżą tu, w presetach.
- **Piekarnia** `tools/dzwieki` (`pnpm dzwieki`): presety → pliki, zmierzone poziomy i nagranie „przed i po”.
- **Warsztat dźwięków**: osobna strona (jak arena, ADR-0144), na której użytkownik sam tworzy dźwięk. Wybiera rzecz, przesuwa suwaki jej budowy, słucha obok obecnego nagrania i zapisuje preset, który piekarnia czyta bez przepisywania.
- `sim` nie zna dźwięku, więc złoty hash się nie zmienia. Losowość ma własne ziarno zapisane w pliku presetu.

### Co liczy wzór, a co stroi ucho
| Cecha karty | Co zmienia w dźwięku | Skąd |
|---|---|---|
| obroty n, cylindry N | częstotliwość zapłonu N·n/120 | definicja czterosuwu |
| kąty zapłonu, podział wydechu | rytm: V8 z wałem krzyżowym dudni rzędami 0,5, 1,5, 2,5 dopiero przy osobnych rurach | obliczenie z researchu, praca PTR (2026) |
| kaliber, długość i prędkość pocisku | czas trzasku T = 1,82·(d/c)·(M·x/l)^(1/4), poniżej 0,2 ms | Maher |
| długość lufy | szczyt i energia podmuchu | skalowanie Fanslera; barwy i czasu trwania wzór nie daje, stroi ucho |
| prędkość i grubość końca broni białej | wysokość świstu | tony eolskie |
| wymiar, grubość, materiał | wysokość i zanik tonów własnych | synteza modalna |
| masa i twardość | czas styku, czyli jasność uderzenia | synteza modalna |
| wymiary i materiały pokoju | czas pogłosu | wzór Eyringa |
| korpus strzału, ciało, tkanina, beton | barwa szumu | nagranie i ucho |

**Test nowej rzeczy:** dla każdej rodziny wypełnia się kartę rzeczy, której nie użyto do strojenia, bez nowego nagrania. Dźwięk ma się zmienić w przewidzianą stronę. Rodzina bez tego testu ma w spisie „sterowane nagranie”, a nie „generator”.

## Wszystkie dźwięki gry
| Rodzina | Droga | Etap |
|---|---|---|
| strzały gracza i innych (`shot*`, `enemy-shot*`) | korpus z nagrania, mechanizm, trzask i ogon z generatora; bliska i daleka wersja | 11 |
| kula w ścianę, mijający i odbity pocisk, łuska, pusta broń (dziś cisza) | generator: metal, szkło, gruz | 5 |
| obsługa broni (`reload*`, `shotgun-pump`, `draw-*`, `holster`, `arms`, `optics`, `weapon-switch`) | nagranie pocięte na zdarzenia i ułożone do animacji | 16 |
| trafienia (`hit`, `critical`, `hurt`, `kill`) i walka wręcz (`swing`, `impact-melee`, `block`, `parry`, pięści) | świst i metal z generatora, ciało z nagrania z dodanym niskim tonem | 12 |
| chwyt, duszenie, upadek, odłożenie i ukrycie ciała, zachwianie (dziś cisza) | nagrania sterowane masą i podłożem | 12 |
| kroki, `jump`, `land*`; drabina, unik, podciągnięcie (dziś cisza) | żwir, metal, kałuża z generatora; beton, bruk i ziemia z warstwą nagrania | 10 |
| zderzenia auta (`car-tap`, `car-bump`, `car-crash*`, `car-glass`), wrak | trzy warstwy: blacha, przeszkoda, odłamki | 8 |
| potrącenie i przejechanie (dziś cisza) | ciało z nagrania, maska i szyba z generatora | 4 |
| silnik auta gracza, `car-shift`, `engine-stop` | generator na żywo; skrzynia i zgaszenie z nagrania | 13 |
| opony, mokra jezdnia, wiatr w aucie, otarcie, iskry | toczenie i wiatr z generatora; pisk i otarcie z nagrania | 14 |
| `horn`, `car-door-*`, `car-sensor` | nagranie z miejscem i wariantami | 16 |
| trolejbus, metro (dziś cisza) | generator: napęd elektryczny, toczenie, złącza szyn | 6 |
| hovercary, drony, robopsy | generator: gondole, wirniki, powietrze przy ziemi | 7 |
| auta z ruchu, syrena patrolu (`alarm-siren`) | pętle upieczone z modelu silnika; syrena z miejscem i odległością | 15 |
| wybuch, W-3 (`explosion`, `alarm`, `charge-plant`, `upload-done`) | nagrany trzask, fala i odłamki z generatora | 17 |
| interfejs, zadania, handel (`ui-select`, `quest-update`, `save`, `purchase`, `sell`, `repair`, `denied`, `loot-pickup`) | generator; każdy stary dźwięk może zostać | 18 |
| hakowanie i wszczepy (`memory`, `overdrive`, `heal`; start, postęp i porażka hacka dziś bez dźwięku), zwolnienie czasu | generator; zwolniony świat obniża cudze dźwięki | 18, zwolnienie 3c |
| deszcz, grzmot | tło z nagrania, krople z generatora; grzmot jak dziś z nagranym trzaskiem | 9 |
| neony, para, wentylacja, wiatr w ulicy, rzeka, fontanna, schody ruchome, budowa, hologramy | generator z mocy i rozmiaru rzeczy; woda z bliska z nagrania | 19 |
| pokoje i warstwy W-3 | już działa synteza; karty budowy przy okazji zmian tych rzeczy; drzwi budynków (dziś cisza) | 16 i 19 |
| kroki, ubrania i gwar innych osób | warianty z etapu 10, gwar z nagrań | 20 |
| pogłos miejsca | cztery odpowiedzi policzone z wymiarów | 21 |
| muzyka, radio, mowa, śmiech, oklaski | poza generatorem: mają własny sekwencer albo zostają nagraniami (mowa z syntezy: 1,2–1,4 na 7) | brak |

Spisu pilnuje test z etapu 3b: pada, gdy nowa wskazówka albo zdarzenie gry nie ma wpisu „generator”, „sterowane nagranie”, „nagranie”, „poza zakresem” albo „celowa cisza”.

## Przyjęcie rodziny
1. **Liczby w CI:** brak NaN i przesterowania, poziom klasy do 0,1 dB (strzał gracza −24, wroga −29, obsługa −32), większa siła głośniej i jaśniej, dość energii powyżej 200 Hz na głośnik telefonu. „Mierzalnie różne” znaczy: co najmniej 3 dB w co najmniej trzech oktawach od 250 Hz do 8 kHz po wyrównaniu głośności.
2. **`pnpm sluch`** u autora: nowy dźwięk nie może być rozpoznany gorzej niż stary. To alarm, a nie ocena.
3. **Ucho użytkownika** rozstrzyga. Sześć ślepych par na rodzinę, wyrównanych głośnością, z odpowiedzią „A”, „B” albo „bez różnicy”, do tego jedna para kontrolna. Nowy odpada, gdy stary wygra co najmniej 5 z 6; przy niejasnym wyniku decyduje nagranie ze sceny. Odsłuchy po 2–3 rodziny, do 15 minut. Rodzina, która dziś jest ciszą, ma samo nagranie ze sceny.
4. Przegrana rodzina zostaje na sterowanym nagraniu. Generator odpada w całości tylko wtedy, gdy w etapie 1 przegrają wszystkie trzy rodziny.

Charakter: filmowo wyraźny, bo prawdziwy cios jest cichy, a metalowy miecz liczony wiernie wypadł w badaniu gorzej niż nagrania.

## Limity (propozycje do potwierdzenia w etapach 0 i 9)
| Co | Dziś | Limit |
|---|---|---|
| synteza na żywo, jeden rdzeń telefonu | nieznane | 3%: silnik 1,5, reszta auta 0,5, pojazdy obok 0,5, otoczenie 0,5 |
| wątek główny | nieznane | 0,2 ms na klatkę |
| głosy | 40 | 40; strzał gracza najwyżej 2, daleki wróg 1. SMG strzela co 0,1 s, a strzał trwa 1,1 s, więc cztery warstwy zajęłyby ok. 44 głosy |
| pliki | 2,03 MB | +0,7 MB (ok. 46 s dźwięku) |
| pamięć | ok. 33 MB | 40 MB; deszcz oddaje ok. 8 MB, więc idzie przed strzałami |

Serwer, nie telefon: silnik z osobnymi cylindrami 1,1% rdzenia (4 cylindry) do 3,1% (8). Wybrzmiały głos trzeba uśpić, bo po ok. 3 minutach ciszy bardzo małe liczby spowalniają go ok. 30 razy.

## Etapy
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Przyjęcie |
|---|---|---|---|---|
| 0 | koszt dzisiejszego dźwięku na telefonie: gra z dźwiękiem i bez, jazda i walka | S | telefon użytkownika | liczby w „Limity” |
| 1 | **w main (#2263, 01.01), odsłuch trwa:** próba, gra bez zmian. Zderzenie 5, 20, 60, 200 kJ: dziś, z samej budowy, z resztą z nagrania. Silnik, ta sama jazda 20 s: dzisiejsza pętla, pętla z pełnym zakresem, model z budowy; czwarta wersja z korektorem tylko, gdy znajdzie się nagranie CC0 przez cały zakres obrotów; R4, R6 i V8. Wentylator i dron z samej budowy | M | #2259 | zapłon zgodny z N·n/120 do 1%; energia podnosi głośność i jasność; użytkownik dostaje pliki „przed i po” i ślepe pary |
| 2 | warsztat dźwięków: strona z kartą rzeczy, suwakami, odsłuchem obok nagrania i zapisem presetu | M | 1 | użytkownik bez agenta zmienia R4 na V8 i zapisuje; `pnpm dzwieki` daje te same próbki |
| 3a | nagrywanie sceny gry do pliku (`pnpm dzwieki nagraj <scena>`) | S | nic | dwa nagrania tej samej sceny zgodne do 0,1 dB |
| 3b | `play(cue, event?)`, `WeaponId` i tłumik w zdarzeniu strzału, spis wszystkich dźwięków z testem | M | nic | bez `event` jak dziś; złoty hash bez zmian |
| 3c | odległość, strona, tłumik i zwolnienie czasu na obecnych nagraniach | M | 3a, 3b | strzał z 80 m ciszej niż z 5 m, ale najwyżej o 12 dB; tłumik co najmniej 8 dB ciszej |
| 4 | potrącenie i przejechanie | S | 1, 3b | 3, 8 i 15 m/s coraz głośniej; jeden dźwięk auta na potrącenie (ADR-0136) |
| 5 | kula w ścianę, łuska, pusta broń; `ShotFired` podaje punkty i materiał wszystkich śrucin | M | 1, 3b | cztery materiały i blacha auta mierzalnie różne; najniższy priorytet, do 6 głosów |
| 6 | trolejbus i metro | M | 1, 3b | ton napędu rośnie z prędkością, złącza szyn zgodne z nią do 5% |
| 7 | hovercary, drony, robopsy; zamyka część G-1365 | M | 6 | najwyżej 3 źródła naraz |
| 8 | zderzenia auta w grze | M | 1, 3c | 31 i 119 kJ mierzalnie różne; ok. 10 plików po 1 s |
| 9 | deszcz: krótsze tło i krople na blasze, szybie, asfalcie i w kałuży; G-1944. Strona pomiaru AudioWorklet na telefonie | M | 3b, telefon | pamięć −7 MB; silnik w limicie i bez trzasków przez 10 min |
| 10 | kroki, lądowanie, drabina, unik (zastępuje ADR-0060 D1) | M | 1, 3b | pięć punktów mapy z D1; podłoże, które przegra, dostaje nagrania CC0 |
| 11 | strzały | L | 3c, 9 | karta z lufą krótszą o połowę daje wyższy szczyt; seria SMG i sześciu wrogów do 30 głosów |
| 12 | walka wręcz, trafienia, ciche zabicie i ciało | M | 3c, #2258 | pałka, ostrze i pięść mierzalnie różne; obrażenia 10, 30, 60 rosną |
| 13 | silnik auta gracza: obroty, moment, bieg i uszkodzenie w porcie; karta silnika | L | 1, 9 | zmiana biegu przy 6600 obr./min schodzi do ok. 4270; bez AudioWorklet gra dzisiejsza pętla albo trzy upieczone |
| 14 | opony, mokra jezdnia, wiatr w aucie | M | 3b | mokro +8 do 12 dB powyżej 1 kHz; do 8 filtrów |
| 15 | auta z ruchu i syrena patrolu | M | 13 | 3 najbliższe; klatka gorsza najwyżej o 0,3 ms |
| 16 | obsługa broni, drzwi budynków i aut, klakson | M | 11 | koniec przeładowania zgodny z bronią do 50 ms |
| 17 | wybuch i zdarzenia W-3 | M | 8 | 5 i 60 m różnią się barwą |
| 18 | interfejs, zadania, handel, hakowanie, wszczepy | M | 3b | zgoda w górę, odmowa w dół; poziomy w 10 dB |
| 19 | źródła na ulicy i w pokojach (wchłania ADR-0060 D2) | M | 9 | stragan słychać przy nim, 30 m dalej nie |
| 20 | ludzie w tle | M | 10 | kroki do 12 m, cisza od 15 m; do 4 osób |
| 21 | pogłos miejsca | M | 10, 11 | czas zgodny ze wzorem do 20% |
| 22 | domknięcie: nieużywane pliki, README, twórcy, archiwum ADR | S | reszta | spis bez pustych pozycji |

Etapy 4–7 idą przed wymianą obecnych dźwięków, bo dziś jest tam cisza i zysk słychać od razu. Jeśli przegra sam silnik, odpadają 13 i 15, a reszta idzie dalej.

## Decyzje, które się zmieniają
- **22.11 (ADR-0097), auto „z nagrań, bez dźwięków zastępczych”:** prośba z 1.01 jest nowsza i samochód podaje jako pierwszy przykład. Dźwięk auta z generatora wchodzi po odsłuchu, w którym nie przegrał. Zostają: bez cewki, bez rozrusznika, klakson najciszej, silnik słyszalny na głośniku telefonu. W etapach 8 i 13 zmienia się test `synth-audio.test.ts` („a car's are recordings only”).
- **18.11, nagranie tam, gdzie pasuje:** od teraz generator tam, gdzie w odsłuchu nie przegrywa z nagraniem.
- **22.12, ADR-0060 D1 i D2:** nagrań kroków nie zbieramy na zapas, tylko dla podłoży, na których generator przegra.
- **ADR-0111, plac Centrum Kultury:** sześć klipów zostaje nagraniami, ładowanych przy placu, bo razem zajęłyby 23–46 MB.

## Licencje
- Silnik piszemy sami z równań pracy PTR; jej kod i wagi są na CC BY-NC 4.0 i nie wchodzą do repozytorium. Zbiór Procedural Engine Sounds tak samo.
- SDT (GPLv3), łatki Farnella (brak warunków) i thunder-synthesis (brak licencji): tylko do czytania.
- Pisk opon nie zależy od obciążenia koła, dopóki ktoś nie przeczyta zastrzeżeń patentu US8078300B2.
- Plik z generatora ma w README wersję modelu, preset i ziarno zamiast źródła CC0; warstwa z nagrania zachowuje swój wpis.

## Źródła
Research 1.01: sześć tematów, 50 sprawdzonych twierdzeń (26 potwierdzonych, 22 poprawione, 2 obalone) i osobna krytyka projektu. Nikt nie słuchał modeli i nie mierzył telefonu.
- silnik: arXiv 2603.09391 (PTR), 2603.07584; lfs.net/faq/10; av.watch.impress.co.jp/docs/news/1465935.html; gta.com.ua/img/news/sound-of-gta5-gdc2014.pdf
- uderzenia: zenodo.org/records/3249246; microsoft.com/en-us/research/?p=186041 (Crackdown 2); persianney.com/kvdoelcsubc
- broń: montana.edu/rmaher/publications/maher_ieeedsp_0906_257-261.pdf; Fansler, „Description of gun muzzle blast by modified ideal scaling”; mdpi.com/2076-3417/7/11/1177 (świst)
- kroki, woda, grzmot: arXiv 2110.09605, 2303.02396, 2204.08026; gamma.cs.unc.edu/SoundingLiquids
- odsłuchy i branża: arXiv 2605.31082; asoundeffect.com/no-mans-sky-sound-procedural-audio; web.dev/case-studies/racer-sound; ITU-R BS.1534-3
- mokra jezdnia: TRL LR601; przeglądarka: padenot.github.io/web-audio-perf
