# ADR-0106: Nawigacja GPS: własny znacznik gracza i trasa pieszo na minimapie i mapie

Status: Przyjęty, etapy 1 (#1097) i 2 (#1995) w main; zostają znacznik w zapisie, wnętrza z piętrami, cicha trasa i trasa autem (28.11, decyzja użytkownika z 28.11: praca nad grą według listy P1 z audytu luk, `docs/audyt-luk.md`, punkt 8 listy „10 najważniejszych luk”). Dotyczy ADR-0035 (minimapa, znaczniki celu jako obszar), ADR-0045 (mapa miasta z danych), ADR-0100 (minimapa z kondygnacjami) i G-035 (znacznik postaci z kroku zadania).

## Kontekst

Gra pokazuje cel kroku zadania (znacznik `quest`, G-035), cele kontraktów jako obszary (ADR-0035) i sprzedawców, ale nie prowadzi do nich i nie pozwala graczowi postawić własnego znacznika. Audyt luk z 31.10 ocenia to jako lukę P1: na telefonie nawigacja bez trasy męczy, a każda nowa treść poboczna potrzebuje prowadzenia do celu.

Plan z audytu zakładał trasę po grafie chodników. Pomiar z 28.11 pokazał, że dane na to nie wystarczają. Sieć linii z OSM w tablicach (`streets`, `serviceWays`, `footWays`, przejścia pod budynkami) ma 2,9 tys. węzłów w 381 rozłącznych kawałkach, a największy obejmuje 35% węzłów. Import przycina linie do chunków i upraszcza je, więc skrzyżowania nie mają wspólnych węzłów. Chodniki są w danych powierzchniami gruntu, nie liniami. Same ulice z nazwami dają 99 kawałków. Pełne powierzchnie gruntu (chodnik, jezdnia, plac, trawa, woda) i obrysy budynków są za to kompletne w każdym chunku.

## Decyzja

1. **Siatka chodzenia z danych mapy** (`app/src/gps/walk-grid.ts`). Komórka 2 m na całym Lublinie (1450 × 530 komórek 28.11, dziś 1600 × 530), koszt w bajcie: chodnik, ścieżka, plac, bruk, schody i przejście dla pieszych 2; jezdnia, trawa i grunt bez powierzchni 3; zablokowane 0. Blokują budynki (bez wyczyszczonych przez sceny gry, `clearedBuilding`), woda i baseny (pomost nad wodą zostaje), mury, murki oporowe, mury miejskie, płoty i żywopłoty z mapy oraz duże bryły gry (co najmniej 2 m boku i 1,5 m wysokości, spód najwyżej 2 m nad gruntem). Bramy, linie dróg i ścieżek z OSM oraz przejścia pod budynkami otwierają to, co ziarno 2 m zasłoniłoby przy cięciu muru. Siatka powstaje przy pierwszej trasie (133 ms na komputerze) i zostaje w pamięci. Od ADR-0115 B2 maluje się stronami 128 m przy pierwszej potrzebie wyszukiwania (`walk-pages.ts`), z tym samym wynikiem co malowanie całości.
2. **Trasa A\*** (`app/src/gps/route.ts`): ośmiu sąsiadów, heurystyka oktylna, bez ścinania rogu między dwiema zablokowanymi komórkami, koszt kroku ze średniej kosztów dwóch komórek. Ścieżkę z komórek wygładza wyciąganie po linii widzenia: linia może iść tylko przez komórki nie droższe niż najdroższa komórka pomijanego odcinka, więc trasa nie przecina jezdni na skos, gdy obchodziła ją chodnikiem. Linię widzenia sprawdza dokładne przejście przez komórki. Koniec w budynku (cel we wnętrzu) kończy się na najbliższej wolnej komórce na zewnątrz. Zapytanie trwa 3–43 ms.
3. **Prowadzenie** (`app/src/gps/gps-tracker.ts`, `controllers/gps-controller.ts`). Cel trasy to własny znacznik gracza, bez niego postać z kroku zadania (`quest`), bez niej najbliższy obszar celu kontraktu (środek obszaru, który i tak nie zdradza miejsca, ADR-0035). Z wyłączonymi znacznikami w opcjach trasa prowadzi tylko do własnego znacznika. Trasa jest liczona ponownie, gdy cel przesunie się poza siatkę 4 m albo gdy gracz odejdzie od niej o ponad 6 m i od ostatniego liczenia przeszedł 4 m. W każdej klatce trasa jest przycinana do odcinka przed graczem. Znacznik znika po dojściu na 8 m, w nowej grze i po wczytaniu. Na metrze trasy nie ma. Od ADR-0115 B3a wyszukiwanie idzie krokami w plasterku klatki (pauza po każdej pomalowanej stronie siatki), a do końca nowej trasy na ekranie zostaje poprzednia; bez zegara sesji (testy) trasa liczy się w klatce, w której ją zlecono.
4. **Interfejs.** Stan UI: `mapWaypoint` i `mapRoute` (punkty, metry do przejścia zaokrąglone do 10 m, rodzaj celu). Intencje `MapIntents`: `setWaypoint(x, z)` i `clearWaypoint()`. Na mapie miasta stuknięcie bez przeciągnięcia (poniżej 6 px) stawia znacznik, stuknięcie w znacznik albo przycisk „Usuń znacznik” go zdejmuje, a stuknięcie w odznakę przestępstwa zostaje przy niej. Minimapa rysuje trasę bursztynową linią, znacznik jako pinezkę (przy krawędzi, gdy jest poza zasięgiem) i odległość pod spodem.
5. **Bez zapisu w etapie 1.** Znacznik żyje w sesji. Zapis wymaga podbicia `SAVE_SCHEMA_VERSION` i migracji, więc idzie osobnym etapem.

Wzorce:
- A\* (Hart, Nilsson, Raphael, „A Formal Basis for the Heuristic Determination of Minimum Cost Paths”, 1968) na ważonej siatce z odległością oktylną (Amit Patel, „Amit's A\* Pages”, rozdział o heurystykach na siatce).
- Wygładzanie ścieżki z siatki po linii widzenia (Marco Pinter, „Toward More Realistic Pathfinding”, Gamasutra 2001) z dokładnym przejściem przez komórki (Amanatides i Woo, „A Fast Voxel Traversal Algorithm for Ray Tracing”, 1987).
- Ponowne wyznaczenie trasy po zjechaniu z niej, jak w nawigacji samochodowej.
- Linia GPS na minimapie i własny znacznik prowadzony przed celem śledzonego zadania, jak w grach z otwartym światem (GTA V, Cyberpunk 2077).

Różnice wobec wzorców: gry prowadzą GPS po grafie dróg, bo gracz jeździ. U nas gracz chodzi, a graf linii z mapy jest rozbity (pomiar wyżej), więc trasa idzie po siatce powierzchni z niższym kosztem chodników. Mniejsza zmiana to brak wygładzania po komórkach droższych niż omijany odcinek: zwykłe wyciąganie po linii widzenia patrzy tylko na przeszkody, a nasze zachowuje wybór chodnika zamiast jezdni.

## Dane do budowy (22.12)

### 1. Stan na main (352110a1)
- Etap 1 (#1097, poprawki #1273, #1294, #1387, #1391) i etap 2, trasa z przesiadką w metrze (#1995, `app/src/gps/metro-route.ts`).
- Dawny etap 4 (siatka na ekranie ładowania) odpada. Od ADR-0115 siatka maluje się stronami w plasterku klatki (`SLICE_MS` 4 ms albo 5% klatki, `gps-tracker.ts`), więc nie ma czego przenosić.
- Znacznik gracza żyje w sesji: `GpsController.reset()` czyści go przy wczytaniu.
- Wnętrz siatka nie zna. Ze stolika w Koi na podwórze prowadzi dziś 68 m wokół budynku, a drogą przez pokoje jest 12,9 m. Z gabinetu kliniki linia idzie przez ścianę.
- Otwarte glitche: G-1264, G-1323, G-1954, G-1108, wszystkie S4.

### 2. Etapy, które zostały

| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| E3 | Znacznik w zapisie: `Preferences.waypoint?: {x, z}` jak `trackedQuest?`, komenda, walidacja, migracja | S | nic: H1 K2 jest w main (#2021), `gps` ma wpis w `SESSION_PARTS` | `domain-state.ts`, `game-command.ts`, `story-commands.ts`, `migrations.ts`, `validate.ts`, `gps-controller.ts` |
| E5a | Wyjście z budynku na tej samej kondygnacji: odcinek grafem `worldNav` do węzła przy drzwiach, dalej siatka | M | nic | `sim/src/index.ts` (eksport trasy po grafie), `gps/route.ts`, nowy `gps/indoor-route.ts` |
| E5b | Piętra i podziemia: strzałka góra albo dół, odcinek innej kondygnacji przygaszony | M | E5a | `gps-tracker.ts`, `gps-layer.tsx`, minimapa, mapa |
| E5c | Węzły dla miejsc bez grafu: Trasa Podziemna, kapsuła, sklepy galerii | M | E5a | `sim/src/content` tych scen |
| E7 | Cicha trasa omijająca kamery i patrole (użytkownik, 23.12); projekt `docs/plany/pomysly-23-12/cicha-trasa.md`. Gdy po pierwszym PR-ze lepszą cichą drogę ma mniej niż 20% par, reszta nie powstaje | 3 PR-y: M, M, S | E5a i E5b; drugi PR po ADR-0107 E4e | nowy `gps/known-watch.ts`, `gps/route.ts`, `metro-route.ts`, mapa |
| E6a | Projekt i pomiar trasy autem: siatka jezdni, przejść i pasów z osobnym kosztem | S | nic: H5 jest w main (#2044) | sonda, potem ten ADR |
| E6b | Trasa autem według wyniku E6a, ostatni odcinek pieszo | M | E6a z wynikiem co najmniej 95% par; po E7 | `gps/`, `gps-controller.ts` |

### 3. Wartości

| Wartość | Liczba | Źródło |
|---|---|---|
| Dojście do znacznika pieszo | 8 m | kod, `ARRIVED` |
| Zejście z trasy pieszo, ponowne liczenie | 6 m i 4 m drogi od ostatniego | kod, `OFF_ROUTE`, `RESEARCH_AFTER` |
| Graf `worldNav` | 298 węzłów, 311 krawędzi, 10 rozłącznych kawałków | sonda 22.12 |
| Trasa autem po samym grafie pasów `laneRoute` | 72 z 300 par punktów (24%), z sąsiednim pasem 103 (34%) | sonda 22.12, ziarno stałe, 99 ze 129 tras |
| Trasa autem po siatce jezdni, przejść i pasów | 190 z 300 par (63%), 42 kawałki, największy 85,3% | ta sama sonda |
| Zejście z trasy autem | 12 m | propozycja bez pomiaru: szerokość dwóch pasów w każdą stronę |
| Dojście autem | 15 m | propozycja bez pomiaru: miejsce na zatrzymanie przy krawężniku |
| Przygaszenie odcinka innej kondygnacji | 40% krycia | propozycja bez pomiaru, sprawdza zrzut minimapy |

Kawałki `worldNav` nie łączą budynków ze sobą. Graf służy więc tylko do wyjścia z budynku i do zejścia do celu, a ulicą prowadzi siatka.

### 4. Test przyjęcia
- **E3:** `gps-save-session.test.ts`: postawić znacznik, zapisać, zacząć nową grę (brak znacznika), wczytać (znacznik i trasa wracają). Dziś pada. Zapis w wersji 70 przechodzi bez znacznika. Przypięcie zadania nie gubi znacznika.
- **E5a:** starty z kliniki, Koi, garażu P-2 i hali W-3, ziarna 77 i 1–5: 0 odcinków przez ścianę, z Koi na podwórze najwyżej 20 m. Dziś 68 m i linia przez ścianę w klinice.
- **E5b:** cel piętro niżej daje strzałkę w dół, po zejściu strzałka znika, a przygaszony odcinek staje się pełny (test komponentu i sesji).
- **E5c:** każde z trzech miejsc ma drogę do wyjścia; dziś 0 węzłów.
- **E6a:** 300 par punktów na jezdniach, ziarno zapisane w sondzie, z trasą co najmniej 95%. Dziś 63%. Czas liczenia p95 do 4 ms, w plasterkach.
- **E6b:** w aucie trasa nie idzie przez plac ani schody (0 komórek chodnika poza ostatnimi 30 m); po wysiadce wraca trasa piesza.

### 5. Przypadki brzegowe
- Wczytanie ze znacznikiem w miejscu, do którego nie ma drogi: znacznik zostaje, linii brak, bez błędu.
- Śmierć i nowa gra czyszczą znacznik. Pauza go nie rusza.
- Cel na innej wyspie w aucie: do czasu E6b trasa piesza z metrem, jak dziś.
- Słaby telefon: odcinek grafem liczy się w tym samym plasterku klatki co siatka.

### 6. Zapis i złoty hash
E3 podnosi `SAVE_SCHEMA_VERSION` z 70 na następny wolny numer; ADR-0135 (Golem) też bierze następny, kto wejdzie pierwszy. Pola nieobecnego nowa gra nie zapisuje, ale numer wersji wchodzi do `stateHash`, więc złoty hash się zmieni. Zgoda na E3 jest od 22.12 (`docs/decyzje.md`, „Pytania z danych do budowy ADR-ów”, pkt 1); autor dowodzi, że zmienia się tylko numer wersji. E5a, E5b, E6, E7: zapis i hash bez zmian. E5c dodaje węzły, po których chodzą też wrogowie, więc hash może drgnąć; zgoda jest od 23.12 (ręcznie, po PRZYJĘTE weryfikatora, z opisem w commicie).

### 7. Czego nie wiadomo
- Czy siatka auta dojdzie do 95% par: rozstrzyga E6a. Jeśli nie, auto dostaje linię prostą do celu i trasę pieszą po wysiadce.
- Czy trasa autem ma respektować kierunki jazdy z ADR-0133: użytkownik, po E6a. Rekomendacja: tak, łamanie przepisów wybiera gracz.

## Skutki

- Znane ograniczenia etapu 1: jeden poziom (pomosty, wnętrza i metro nie są w siatce), przejście węższe niż komórka może zniknąć między dwoma budynkami. Pierwsza trasa w sesji buduje siatkę w klatce gry.
- Drobne bryły gry (3.12, T3 nr 1 z `docs/plany/trasa-2h.md`): ławki, donice, skrzynie, słupki i części straganów wyższe od kroku (0,45 m) i stojące na gruncie podnoszą koszt komórek zamiast ich nie obchodzić. Wzorzec: przestrzeń konfiguracji (Lozano-Pérez 1983) i promień agenta z Recast. Obrys bryły poszerzony o promień ciała (0,38 m) trafia konserwatywnie do każdej dotkniętej komórki (koszt 6), a komórka ze środkiem w tym obrysie dostaje koszt 40 i nie przepuszcza skosu. Różnica od wzorca: drobna bryła nie blokuje, bo blokada środków komórek 2 m odcinała 336 komórek podwórek za latarnią albo donicą w przejściu na jedną komórkę. Wyciąganie linii przechodzi przez komórki przy drobnej bryle tylko tam, gdzie szła ścieżka. Koszt: przejście szczeliny węższej niż komórka (1,2 m między ławką a donicą przed Koi) siatka widzi jako ciasne, więc linia obchodzi cały rząd ławek (+5 m). Budowa siatki 96 → 115 ms (mediana), linia na deptaku ma więcej załamań.
- Pamięć: siatka 0,77 MB i bufory wyszukiwania ok. 12 MB, raz na sesję.
- Symulacja, zapis, złote hashe i rysowanie świata bez zmian. Trasa to dodatkowa linia SVG w HUD-zie.

## Wykonanie (etap 2, 21.12)

- `app/src/gps/metro-route.ts` (`gpsRouteSteps`): obszary końców z siatki; ten sam albo nieznany (0) daje `routeSteps` etapu 1 bez zmian, różne dają wejście stacji na wyspie gracza najbliższe graczowi, wejście innej stacji na wyspie celu najbliższe celowi i dwa wyszukiwania. Nieznana wyspa celu (siatka bez obszarów importu) nie zgaduje stacji.
- `gps-tracker.ts`: trasa z przejazdem jest przycinana i pilnowana tylko na odcinku do stacji, długość w HUD to suma obu odcinków, `MapRouteVm.metro` jest tym samym obiektem przez całą trasę.
- UI (`gps-layer.tsx`, minimapa, mapa): kółka M na obu stacjach, przerywany odcinek od stacji docelowej, „metro → Nabrzeże Bystrzycy” pod odległością na minimapie i pełny opis przesiadki w tytule (klucze `map.route.metro`, `map.route.metro.short`).
- Stacja wsiadania to najbliższa graczowi w linii prostej (cztery stacje, trzy na głównej wyspie), bez liczenia najkrótszej łącznej drogi.
- Z Rynku: na nabrzeże 229 m pieszo przez Bramę Krakowską (wejście B, Alchemia), do hali W-3 223 m; przed zmianą trasy nie było.
- Pomiar zapytania (mediana z 11 po pierwszym, komputer, strony już pomalowane): klinika → Rynek 2,9 → 3,2 ms, klinika → Dworzec 9,6 → 9,8 ms, Rynek → Plac Litewski 5,7 → 5,8 ms, nabrzeże → W-3 0,2 → 0,2 ms; Rynek → W-3 0 ms (brak trasy) → 0,8 ms, klinika → nabrzeże 0 → 0,5 ms. Pierwsze zapytanie maluje strony jak każde (Rynek → W-3 624 ms w testach bez zegara; w grze w plasterkach klatki). Bez nowej budowy siatki.
- Testy: `packages/app/test/gps-metro.test.ts`, `packages/ui/test/gps-map.test.tsx`; mutacje `docs/mutacje/0106-e2.json`.
