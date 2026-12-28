Naprawia: G-1981, G-2016, G-2118

Część G-2053, G-2000 i G-2002. G-1872 jest nieaktualne: `baked-terrain` ma w zapisanych czasach 90 s, nie 32 ms.

Testy, które na wolnej maszynie GitHuba zbliżały się do 20 s, czyli domyślnego limitu, są podzielone na krótsze przypadki albo liczą wspólną scenę raz. W 27 plikach testów jednostkowych najdłuższy podzielony test trwa lokalnie 5,9 s, co daje szacunkowo 44% limitu w CI. Przed zmianą mediany w CI sięgały 93%. Procenty liczone są od domyślnych 20 s. Trzy najwolniejsze testy miały własne, wyższe limity (tłum 30 s, Hideo 60 s, mosty 120 s), więc swojego limitu sięgały najwyżej w 77, 43 i 20%. Teraz te limity znikają i obowiązuje je domyślne 20 s. Pozostałe limity testów jednostkowych, progi i kod gry bez zmian; cztery wyjątki od bramki czasu znikają. Wspólne sceny liczone w `beforeAll` dostały za to własne limity: 60 s (`baked-terrain`, `model-kurosawa`, `player-car-p1-ramp`, `vehicle-look-session`) i 20 s w skanie glitchy; bramka czasu ich nie widzi.

## Zmiana
- **Jedna gra na kilka testów.** Testy grają ją dalej od miejsca, w którym skończył poprzedni; uruchomiony sam zaczyna od początku. Tak działają ruch za wrakiem, bryły na sąsiednich pasach, tłum po strzale, targ Alchemii, droga Hideo i patrol hali. Tłum i targ zaczynają od nowa także wtedy, gdy kolejność testów jest inna niż w pliku.
- **Osobny test na przypadek** zamiast pętli w jednym (mosty, skarpy, rozglądanie się, pasy przy krawężnikach).
- **Skan glitchy**: gzymsy sprawdzają tylko bryły na swojej wysokości, a kable, nawierzchnie i skórki aut są liczone raz. Pełny wynik skanu jest identyczny z poprzednim.
- **Tłum po strzale**: spokój sprawdzany po 10 s, a powrót na trasę po 20 s i jeszcze raz po 40 s, zamiast obu tylko po 40 s. Odcinek do 40 s jest potrzebny: przechodnie idący o 4% za wolno odstają od trasy ponad próg dopiero po 20 s.
- **E2E**: `graphics-toggles` (cztery testy) i obsada w `models` (dwa) mają start gry w `beforeAll`, a New Game wciska skrypt w stronie. Zamiast 240 i 150 s na całość każdy krok ma domyślne 90 s, a start gry osobne 90 s.
- **Podział na części**: świeże `file-times.json` z pięciu przebiegów main. Workflow bez zmian.

## Pomiar
| test | CI przed: mediana (maks), s | % limitu 20 s | lokalnie po, s | szacunek CI po | sposób |
|---|---|---|---|---|---|
| crowd: a shot sends them running | 18,6 (23,0) | 93% (115%) | 4,8 | 36% | cztery testy jednej gry; spokój po 10 s, trasa po 20 i 40 s |
| w5-street-life: Hideo walks down Grodzka | 18,2 (25,5) | 91% (128%) | 5,9 | 44% | trzy testy jednej drogi |
| bridge-edges-ai: gets from the lower bridge | 17,6 (23,8) | 88% (119%) | 4,8 | 36% | osobny test na miejsce |
| flight-ramps: leaves every chunk's terrain | 13,1 (17,6) | 65% (88%) | 3,0 | 23% | schody wybrane raz na kawałek |
| determinism-cars: a whole PIT | 12,1 (16,2) | 61% (81%) | 4,1 | 31% | hash i powtórka osobno |
| places-ghosts: loads crowd over ghosts | 12,1 (14,8) | 61% (74%) | 4,7 | 35% | wczytanie i powrót osobno, miasto liczone raz |
| street-content-tiles: answers from the cells near | 11,9 (17,4) | 60% (87%) | 4,7 | 35% | trzy listy osobno |
| traffic-bodies-beside: by 3 Maja at Żołnierzy Niepodległej, seed 2 | 11,8 (16,8) | 59% (84%) | 3,9 | 29% | minuta ziarna w dwóch testach |
| traffic-bodies-bend: seed 12 | 10,7 (14,6) | 53% (73%) | 4,7 | 35% | minuta ziarna w dwóch testach |
| m4-contracts: a save during the raid | 11,5 (13,8) | 57% (69%) | 3,7 | 28% | dwa testy |
| vehicle-look-session: keeps a street car's look | 11,2 (16,2) | 56% (81%) | 5,3 | 40% | rozgrzewka w beforeAll, dwa testy |
| w3-sabotage: the hall's patrol walks its loop | 11,2 (14,3) | 56% (72%) | 4,0 | 30% | trzy testy jednej gry |
| traffic-wreck: on a narrow street of one lane (seed 2) | 11,1 (15,7) | 55% (79%) | 4,4 | 33% | dwa testy jednej gry na ziarno |
| traffic-player-car: stops behind her car | 11,0 (14,2) | 55% (71%) | 5,7 | 43% | wejście do auta i kolejka osobno |
| look-on-the-spot: sent in the middle of its sweep | 10,8 (13,8) | 54% (69%) | 1,4 | 11% | osobny test na przypadek |
| vehicle-carjack: hurts someone it strikes | 10,5 (16,6) | 52% (83%) | 4,0 | 30% | wolno i szybko osobno |
| scene-models-parts: stands every part | 10,5 (14,6) | 52% (73%) | 3,0 | 22% | co drugi model w osobnym teście |
| alchemia-p2: takes her from P-1's floor | 10,4 (13,6) | 52% (68%) | 3,4 | 25% | dwa testy jednej drogi |
| alchemia-market: each keeper answers | 10,3 (13,8) | 51% (69%) | 3,2 | 24% | wejście i pięć lad osobno, jedna gra |
| map-city: builds the rest of the generated | 10,2 (15,0) | 51% (75%) | 4,3 | 32% | Czechówka osobno |
| contract-variation: the mark's trait | 9,9 (14,5) | 50% (72%) | 3,9 | 29% | trzy cechy osobno, droga do baru w dwóch testach |
| bank-between: gives what the slope | 9,7 (15,1) | 48% (76%) | 2,7 | 20% | osobny test na zasięg |
| player-car-p1-ramp: drives up the ramp from P-1 | 9,2 (14,0) | 46% (70%) | 4,0 | 30% | wjazd i postój osobno |
| player-car-p1-ramp: drives down the ramp at half | 8,8 (15,2) | 44% (76%) | 5,7 | 43% | gra i rampa w beforeAll |
| baked-terrain: bakes from the content alone | 9,2 (12,9) | 46% (64%) | 3,9 | 29% | wypiek w beforeAll, połowy kawałków osobno |
| baked-terrain: is the table the content | 8,6 (12,0) | 43% (60%) | 0,0 | 0% | wypiek w beforeAll |
| model-kurosawa: is a VRoid M00 | 9,2 (12,4) | 46% (62%) | 0,0 | 0% | scena w beforeAll, bez głębokiego porównania scen |
| glitch-scan: sign-in-cornice | 10,7 (14,6) | 53% (73%) | 1,9 | 14% | tylko szyldy na wysokości gzymsu |
| glitch-scan: prop-in-cornice | 10,0 (14,9) | 50% (75%) | 2,3 | 18% | tylko bryły na wysokości gzymsu |
| glitch-scan: paving-overlap-step | 9,6 (13,6) | 48% (68%) | 0,2 | 1% | układ par w beforeAll |
| glitch-scan: cable-low | 9,6 (12,7) | 48% (63%) | 4,9 | 37% | kable ułożone w beforeAll |
| glitch-scan: vehicle-skin-remnant | 9,4 (13,1) | 47% (66%) | 1,9 | 15% | skórki odczytane raz |
| glitch-scan: vehicle-closeup-door | 8,9 (12,6) | 45% (63%) | 4,8 | 36% | skórki odczytane raz |

„Lokalnie po” to najdłuższy z testów po podziale, jeden przebieg z pokryciem. Szacunek CI to ten czas razy 1,5; prawdziwe liczby da dopiero CI. Czasu `beforeAll` raport CI nie zapisuje, więc tabela go nie zawiera.

`graphics-toggles`: przed 132 s (maks. 180 s) z 240 s w CI, po 26-36 s z 90 s na test lokalnie. Do tego dochodzi start gry w `beforeAll`, lokalnie ok. 51 s z własnych 90 s. Razem to ok. 180 s, więc całość nie trwa krócej; zysk polega na tym, że limit dzieli się na kroki.

Podział na sześć części, najdłuższa część w pięciu przebiegach main (suma czasów plików): 35,8, 46,4, 47,5, 45,3 i 46,4 min przed, 32,4, 33,3, 38,6, 37,8 i 35,2 min z nowymi czasami. To przeliczenie na tych samych przebiegach, z których pochodzą czasy.

## Testy
- Mutacje na maszynach GitHuba: na liście `docs/mutacje/szybsze-testy.json` jest 51 własnych i wszystkie padają (trzy dopisane później puszczone osobno, w tym „przechodnie o 4% za wolni”, lokalnie). Na main przed zmianą pada 50 z nich; „strach nie mija” łapie dopiero sprawdzenie po 10 s.
- Dziewięć innych własnych mutacji nie padło i nie ma ich na liście. Na main też nie padały, więc ta zmiana niczego tu nie traci, ale to luki w testach: dalsze auto z pierwszeństwem na sąsiednich pasach, powrót przechodniów na trasę wolniej, bar Fumiko z towarem Oyajiego, Hideo wychodzący dwie minuty później, wyjście do baru dopiero o 23:30, schody do P-2 na opak, odstęp za autem gracza 40 m za blisko oraz schody do P-2 kończące się metr nad podłogą i trzy razy bardziej strome.
- Kolejność: dziewięć plików, w których testy dzielą jedną grę, przechodzi w dwóch losowych kolejnościach, a tłum i targ także w odwrotnej.
- Ze 121 istniejących mutacji dla zmienionych plików 75 daje oczekiwany wynik (68 pada, 7 ma przechodzić). Pozostałych 46 te same testy nie łapały też na main; na swoich listach mają one jeszcze inne testy, których tu nie puszczałem.
- Skan: pod tymi samymi zmianami kodu sześć skróconych kontroli daje przed i po ten sam komunikat, znak w znak.
- `pnpm gates` zielone na 6886c0956. Pełne testy pakietów (`test:rerun`) zostają dla CI. Złote hashe bez zmian.
- `graphics-toggles` lokalnie 5 z 5.

## Czego nie ma
- `models.spec` nie był puszczony po zmianie. W pierwszym przebiegu CI trzeba obejrzeć jego start gry z modelami: ma teraz własne 90 s w `beforeAll`. Drugi test tego pliku (Rynek, 126 s z 300) jest bez zmian.
- G-2053: nadwyżka pierwszych przypadków lokalnie prawie znika (7,6 wobec 6,9 s), a na jednym rdzeniu wraca (8,1-8,3 wobec 6,4-7,4 s). To wskazuje na kompilację kodu na początku pliku, ale nie jest dowiedzione. Liczenie tempa części bez zmian.
- G-2002: czy zadania zeszły z 93% limitu, pokaże dopiero CI.
- Nadal ponad połową limitu: `traffic-junction-drive`, `props-build`, `route-act-one` (własne limity), testy `police-*` (zmieniane równolegle w #2139), a w E2E m.in. `fpp-hands`, `npr-perf`, `smoke` i `hud-layout`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
