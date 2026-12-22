# ADR-0106: Nawigacja GPS: własny znacznik gracza i trasa pieszo na minimapie i mapie

Status: Przyjęty (28.11, decyzja użytkownika z 28.11: praca nad grą według listy P1 z audytu luk, `docs/audyt-luk.md`, punkt 8 listy „10 najważniejszych luk”). Dotyczy ADR-0035 (minimapa, znaczniki celu jako obszar), ADR-0045 (mapa miasta z danych), ADR-0100 (minimapa z kondygnacjami) i G-035 (znacznik postaci z kroku zadania).

## Kontekst

Gra pokazuje cel kroku zadania (znacznik `quest`, G-035), cele kontraktów jako obszary (ADR-0035) i sprzedawców, ale nie prowadzi do nich i nie pozwala graczowi postawić własnego znacznika. Audyt luk z 31.10 ocenia to jako lukę P1: na telefonie nawigacja bez trasy męczy, a każda nowa treść poboczna potrzebuje prowadzenia do celu.

Plan z audytu zakładał trasę po grafie chodników. Pomiar z 28.11 pokazał, że dane na to nie wystarczają. Sieć linii z OSM w tablicach (`streets`, `serviceWays`, `footWays`, przejścia pod budynkami) ma 2,9 tys. węzłów w 381 rozłącznych kawałkach, a największy obejmuje 35% węzłów. Import przycina linie do chunków i upraszcza je, więc skrzyżowania nie mają wspólnych węzłów. Chodniki są w danych powierzchniami gruntu, nie liniami. Same ulice z nazwami dają 99 kawałków. Pełne powierzchnie gruntu (chodnik, jezdnia, plac, trawa, woda) i obrysy budynków są za to kompletne w każdym chunku.

## Decyzja

1. **Siatka chodzenia z danych mapy** (`app/src/gps/walk-grid.ts`). Komórka 2 m na całym Lublinie (1450 × 530 komórek), koszt w bajcie: chodnik, ścieżka, plac, bruk, schody i przejście dla pieszych 2; jezdnia, trawa i grunt bez powierzchni 3; zablokowane 0. Blokują budynki (bez wyczyszczonych przez sceny gry, `clearedBuilding`), woda i baseny (pomost nad wodą zostaje), mury, murki oporowe, mury miejskie, płoty i żywopłoty z mapy oraz duże bryły gry (co najmniej 2 m boku i 1,5 m wysokości, spód najwyżej 2 m nad gruntem). Bramy, linie dróg i ścieżek z OSM oraz przejścia pod budynkami otwierają to, co ziarno 2 m zasłoniłoby przy cięciu muru. Siatka powstaje przy pierwszej trasie (133 ms na komputerze) i zostaje w pamięci. Od ADR-0115 B2 maluje się stronami 128 m przy pierwszej potrzebie wyszukiwania (`walk-pages.ts`), z tym samym wynikiem co malowanie całości.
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

## Etapy

1. Siatka, A\*, prowadzenie do własnego znacznika i celu zadania, rysowanie na minimapie i mapie (ten ADR, jeden PR).
2. Nabrzeże i W-3: obie są osobną wyspą danych bez pieszego połączenia, więc trasa nie istnieje. Trasa do najbliższej stacji metra z oznaczeniem przesiadki i dalej od stacji docelowej.
3. Znacznik w zapisie (pole w `SaveSnapshot`, podbicie schematu, migracja z testem).
4. Siatka budowana na ekranie ładowania (ADR-0057) zamiast przy pierwszej trasie, po pomiarze na telefonie.
5. Kondygnacje: trasa do wnętrza przez jego wejście i przez schody (graf przejść ADR-0021), gdy cel jest na piętrze albo pod ziemią.

## Skutki

- Znane ograniczenia etapu 1: jeden poziom (pomosty, wnętrza i metro nie są w siatce), przejście węższe niż komórka może zniknąć między dwoma budynkami. Pierwsza trasa w sesji buduje siatkę w klatce gry.
- Drobne bryły gry (3.12, T3 nr 1 z `docs/plany/trasa-2h.md`): ławki, donice, skrzynie, słupki i części straganów wyższe od kroku (0,45 m) i stojące na gruncie podnoszą koszt komórek zamiast ich nie obchodzić. Wzorzec: przestrzeń konfiguracji (Lozano-Pérez 1983) i promień agenta z Recast. Obrys bryły poszerzony o promień ciała (0,38 m) trafia konserwatywnie do każdej dotkniętej komórki (koszt 6), a komórka ze środkiem w tym obrysie dostaje koszt 40 i nie przepuszcza skosu. Różnica od wzorca: drobna bryła nie blokuje, bo blokada środków komórek 2 m odcinała 336 komórek podwórek za latarnią albo donicą w przejściu na jedną komórkę. Wyciąganie linii przechodzi przez komórki przy drobnej bryle tylko tam, gdzie szła ścieżka. Koszt: przejście szczeliny węższej niż komórka (1,2 m między ławką a donicą przed Koi) siatka widzi jako ciasne, więc linia obchodzi cały rząd ławek (+5 m). Budowa siatki 96 → 115 ms (mediana), linia na deptaku ma więcej załamań.
- Pamięć: siatka 0,77 MB i bufory wyszukiwania ok. 12 MB, raz na sesję.
- Symulacja, zapis, złote hashe i rysowanie świata bez zmian. Trasa to dodatkowa linia SVG w HUD-zie.

## Etap 2 (plan, 21.12)

Odczyt stanu (21.12, siatka miasta z obszarami z importu, `walk-areas.generated.ts`): Rynek, klinika, Plac Litewski, Brama Krakowska (A i B) i Plac Zamkowy (A i B) leżą w obszarze 1, a wejście A stacji Nabrzeże Bystrzycy, plac przed W-3 i hala W-3 w obszarze 173. Nabrzeże i W-3 są więc jedną wyspą z jedną stacją. Wyspę każdego końca trasy siatka zna już dziś: `routeSteps` maluje strony obu końców i porównuje ich obszary (`areaOf`), a przy różnych kończy bez trasy (G-1117). Stacje i ich wejścia daje plan symulacji (`METRO_ENTRANCE_SITES`), bez budowy wejść. Minimapa i mapa rysują trasę jako jedną linię (`RouteLine`).

Plan:
1. **Trasa z przesiadką** (`app/src/gps/metro-route.ts`). Końce w tym samym obszarze albo bez obszaru: ta sama `routeSteps` co w etapie 1, więc trasa w obrębie wyspy się nie zmienia. Końce w różnych obszarach: wejście stacji w obszarze gracza najbliższe graczowi w linii prostej, wejście innej stacji w obszarze celu najbliższe celowi, dwa wyszukiwania (gracz → wejście, wejście → cel) w tych samych krokach i plasterkach klatki. Obszar wejścia sprawdza się po kolei od najbliższego, więc zwykle maluje się jedna strona na końcu. Bez stacji na którejś wyspie trasy nie ma, jak dotąd.
2. **Prowadzenie.** Tracker przycina i pilnuje zejścia z trasy tylko na pierwszym odcinku (do stacji); odcinek od stacji docelowej jest stały. Zejście z trasy liczy trasę od nowa tymi samymi progami (6 m, 4 m), także z wyborem innej stacji. W metrze gracza nie ma, więc trasy nie ma; po wyjściu na wyspie celu trasa idzie już wprost.
3. **Interfejs.** `MapRouteVm.metro` (opcjonalne): nazwy stacji wsiadania i wysiadania (lubelskie, jak w kiosku) i punkty odcinka od stacji docelowej. Minimapa i mapa rysują drugi odcinek przerywaną linią, przesiadkę jako kółko z literą M na końcu pierwszego odcinka i na początku drugiego, a pod odległością linię „Metro: A → B”. Odległość to suma obu odcinków pieszo.
4. Bez zapisu (etap 3), schemat zapisu bez zmian. Wydajność: trasa w obrębie wyspy jak przed; trasa z przesiadką to dwa krótkie wyszukiwania zamiast jednego długiego.

Decyzje bez użytkownika (rekomendacja): stacja wsiadania najbliższa graczowi w linii prostej, nie najkrótsza łączna droga (cztery stacje, trzy na głównej wyspie; łączny koszt wymagałby wyszukiwania do każdej). Cel w metrze (peron) nie występuje: znacznik na mapie stawia się na powierzchni, a cel we wnętrzu stacji kończy się na najbliższej wolnej komórce przy pawilonie.

## Wykonanie (etap 2, 21.12)

- `app/src/gps/metro-route.ts` (`gpsRouteSteps`): obszary końców z siatki; ten sam albo nieznany (0) daje `routeSteps` etapu 1 bez zmian, różne dają wejście stacji na wyspie gracza najbliższe graczowi, wejście innej stacji na wyspie celu najbliższe celowi i dwa wyszukiwania. Nieznana wyspa celu (siatka bez obszarów importu) nie zgaduje stacji.
- `gps-tracker.ts`: trasa z przejazdem jest przycinana i pilnowana tylko na odcinku do stacji, długość w HUD to suma obu odcinków, `MapRouteVm.metro` jest tym samym obiektem przez całą trasę.
- UI (`gps-layer.tsx`, minimapa, mapa): kółka M na obu stacjach, przerywany odcinek od stacji docelowej, „metro → Nabrzeże Bystrzycy” pod odległością na minimapie i pełny opis przesiadki w tytule (klucze `map.route.metro`, `map.route.metro.short`).
- Z Rynku: na nabrzeże 229 m pieszo przez Bramę Krakowską (wejście B, Alchemia), do hali W-3 223 m; przed zmianą trasy nie było.
- Pomiar zapytania (mediana z 11 po pierwszym, komputer, strony już pomalowane): klinika → Rynek 2,9 → 3,2 ms, klinika → Dworzec 9,6 → 9,8 ms, Rynek → Plac Litewski 5,7 → 5,8 ms, nabrzeże → W-3 0,2 → 0,2 ms; Rynek → W-3 0 ms (brak trasy) → 0,8 ms, klinika → nabrzeże 0 → 0,5 ms. Pierwsze zapytanie maluje strony jak każde (Rynek → W-3 624 ms w testach bez zegara; w grze w plasterkach klatki). Bez nowej budowy siatki.
- Testy: `packages/app/test/gps-metro.test.ts`, `packages/ui/test/gps-map.test.tsx`; mutacje `docs/mutacje/0106-e2.json`.
