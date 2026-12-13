# ADR-0115: Sceneria, teren i identyfikatory per kafel (ADR-0114 E1c i E2)

Status: propozycja do przeglądu (4.12). Decyzja orkiestratora z 4.12: sceneria per chunk w ramach ADR-0114 (E1: ładowanie wokół gracza w promieniu większym niż histereza ADR-0014), razem ze stałymi slotami id per kafel (E2), w jednym etapie.

## Kontekst
Po ADR-0114 E1b i E1c część 1 cała treść miasta liczy się raz, przy starcie sesji: import `@seki/sim` 1,7–2,1 s, `setup` 1,7–2,1 s (node, 25 chunków, 0,95 km²). Koszt rośnie liniowo z miastem, na cały Lublin (ok. 150 razy więcej) to minuty. Wymusza go pięć miejsc, które czytają całe miasto naraz:
- `RenderSync` przy pierwszej synchronizacji podaje rendererowi całe `WORLD_SCENERY` (8916 widoków), a `GameSession` tworzy je przy starcie;
- engine zużywa je od razu: `map-city` (`MapFurniture.spawn(items)`, `touchNear(boundsOf(items))`), `cityPatrolWorld` i `cityDroneWorld` (memo z całego `WORLD_SCENERY`), `roomEmitters` w `room-sound-map` (cały `WORLD_SCENERY`), `planFarCity` (`chunk.props` chunków z `FAR_CHUNK_SLOTS`);
- `StreamCatalog` czyta bryły wszystkich chunków (`props`, `street`, `rooms`) przy budowie, bo id z alokatora zależą od ich liczby;
- teren (`SHAPED_TERRAIN`) i ulica (`WORLD_STREET_PROPS`) liczą się w całości przy imporcie; czyta je kilkadziesiąt modułów na najwyższym poziomie (22 733 odczytów terenu, E1b część 2);
- zaparkowane auta mają porządek globalny: kolejne auto sprawdza nakładanie z każdym położonym wcześniej (`ParkedClash` przyspieszył to, ale nie podzielił).

Identyfikatory dziś (stan 4.12):

| Co | Schemat | Zależy od |
|---|---|---|
| Bryły i postacie chunka, urządzenia, metro, cele kontraktu, byty z gry | `IdAllocator` po kolei | liczby wszystkiego wcześniej w tabeli |
| Bryły ulicy | `2_000_000 + order × 4000 + i` | miejsca chunka w tabeli |
| Pokoje | `4_000_000 + order × 1000 + i` | j.w. |
| Tłum, przechodnie | `1_000_000 + 1000 na chunk`, `3_980_000 + order × MAX` | j.w. |
| Widoki scenerii | `5_000_000 + i` | pozycji w całym `WORLD_SCENERY` |

Pomiar na dziś (chunk: bryły / postacie / ulica / pokoje / widoki): największy chunk `krakowskie-2-0` 156 / 11 / 904 / 21 / 612; `nabrzeze-w3` 565 brył (z alokatora); największy kafel `3_1` (4 chunki) 1819 bytów (58 / 15 / 1746 / 0) i 1722 widoki; kafel `1_-1` z samym `krakowskie-2-0` 1092 byty.

Renderer rysuje budynki do 1400 m (`MAP_LOD.high.far`), grunt i meble do 650 m (`MAP_LOD.ground`, `PROP_LOD.far`), szczegół do 170 m. Symulacja trzyma byty w promieniu 30/44 m (ADR-0014), kafle w 172/236 m (ADR-0114 E0).

Zapis (sprawdzone w `core/src/save/save-snapshot.ts` i `sim/src/simulation.ts`): nie zawiera żadnego `EntityId`.
- Postacie są zapisane po kluczu (`EntitySnapshot.key`), drzwi po kluczu (`<door>#<leaf>`), a zabrane auta flagą po miejscu (G-978).
- Wsparcie (`reinforcements`) i ciała (`strayBodies`) dostają przy wczytaniu nowe id z alokatora (`takeId`).
- `streaming.loadedChunks` to id chunków.

## Decyzja

### 1. Źródło strumieniowania i dwa pierścienie scenerii
- Źródłem jest pozycja gracza (jak w `WorldStreamer`), nie kamera. `RenderSync` jej nie zna, a tryb zdjęć i drony odlatują najwyżej kilkadziesiąt metrów.
- Odległość liczy się do granic chunka, jak w ADR-0014 i przy wyborze kafli (`mapTilesWithin`). Chunk nie leży w siatce, więc nie wybieramy komórek siatki.
- Dwa pierścienie (stałe w `core`, obok promieni kafli w `map-tile-port.ts`; to jedyna zmiana w `core/src/ports`, za zgodą z tego ADR-u):
  - `SCENERY_FAR_RADIUS = 1500`, zwalnianie od `1564` (ćwierć kafla dalej, jak `MAP_TILE_UNLOAD_RADIUS`): budynki, teren, grunt, oznakowanie, wiaty, budynki gry (`KANAL_SCENERY`, `W3_SCENERY`);
  - `SCENERY_NEAR_RADIUS = 700`, zwalnianie od `764`: meble i bariery (`street-props`), auta zaparkowane i w P-1/P-2, zielone i sklepowe listy Alchemii, detal pokoi.
  - Wartości to najdalszy LOD jakości `high` plus zapas (1400 + 100, 650 + 50). Niższe jakości rysują bliżej, więc pierścień ich nie ogranicza.
- Kafle: rysowanie wymaga warstwy `chunks` kafli w pierścieniu dalekim, więc dochodzi `MAP_TILE_DRAW_RADIUS = SCENERY_FAR_RADIUS + 64`. Dziś (E1a) gra i tak ładuje wszystkie kafle. Lekka warstwa „far” (obrysy i wysokości) jest poza tym ADR-em i przyjdzie, gdy pomiar pamięci jej zażąda.

### 2. Kontrakt `RenderSync` i `RenderPort`
- `RenderPort` się nie zmienia: `spawn`, `despawn(id, "unloaded")` przy wyjściu chunka z pierścienia, `clear` przy nowej grze i wczytaniu.
- Nowy w sim `SceneryCatalog`: `chunks` (id w kolejności tabeli), `itemsOf(chunk, tier)` liczone leniwie per chunk, `viewId(chunk, tier, i)`. `RenderSync` dostaje katalog zamiast tablicy. Konstruktor z tablicą zostaje dla testów jako jeden chunk zawsze w pierścieniu.
- Każda synchronizacja liczy chunki chciane w każdym pierścieniu z histerezą. Najpierw wyjścia: `despawn` w kolejności tabeli, widoki w odwrotnej kolejności. Potem wejścia: najbliższy chunk pierwszy, przy remisie kolejność tabeli, widoki w kolejności listy.
- Budżet: najwyżej 2 wejścia chunk×pierścień na synchronizację w grze. Bez budżetu przy pierwszej synchronizacji po `clear`, która odbywa się za ekranem ładowania: etap `city` w `prepare` czeka na pierścienie wokół startu.
- Zabrane auta (`takenParked`) działają per chunk jak dziś: widok zabranego auta nie wchodzi, a auto zabrane w trakcie wychodzi z `"removed"`.
- Sceneria jest prezentacją, nie stanem symulacji. Kolejność wejść nie wpływa na hash. Wymóg: stan renderera po tych samych wejściach w dowolnej kolejności jest ten sam (test w engine), a wejście, wyjście i ponowne wejście daje stan jak samo wejście.

#### Wykonanie (commit 4, 4.12)
`SceneryCatalog` (`presentation/scenery-catalog.ts`) i `ScenerySync` (`presentation/scenery-sync.ts`). `RenderSync` oddaje scenerię `ScenerySync`, a `GameSession` daje mu `WORLD_SCENERY_CATALOG`: `WORLD_SCENERY` nad `MAP_CHUNKS`, id widoków jak dziś (`5_000_000 + i`), więc katalog czyta całą listę przy pierwszym użyciu (podział przyjdzie ze slotami w commicie 6). Stałe pierścieni są w `map-tile-port.ts` (`SCENERY_FAR_RADIUS`, `SCENERY_NEAR_RADIUS` i promienie zwalniania); `MAP_TILE_DRAW_RADIUS` dojdzie w commicie 8. Różnice wobec planu:
- **Całe miasto nie mieści się w pierścieniach (błąd w założeniu ADR-u).** Mapa ma 2,9 km szerokości: Nabrzeże leży 1,18 km na wschód od Podzamcza. Gracz na starcie (319,6; −64,9) dostaje 7543 z 8916 widoków. Nie dostaje Nabrzeża (4 chunki, oba pierścienie, 1,8 km) ani mebli trzech chunków Podzamcza (`2-1`, `1-2`, `2-2`). Obraz się nie zmienia: kamera rysuje do 320 m (`camera-rig`, `maxZ`), komórki budynków do 1400 m, a meble do 650 m. Panoramę rysuje `MEGA_SITES`, a drony, patrole i dźwięk pokoi czytają `WORLD_SCENERY` wprost, nie port. Test porównuje start z dzisiejszą listą przefiltrowaną do pierścieni: te same id w tej samej kolejności.
- **Pierwsza synchronizacja po `clear`** bierze wszystkie sloty naraz i podaje widoki w kolejności id, czyli w kolejności dzisiejszej listy, nie chunkami od najbliższego. `map-city` przydziela barierę do bloku, który ma już meble (`barrierBlock`), więc kolejność wejść zmienia bloki. Do commitu 5 start zostaje więc co do wywołania taki jak dziś. Kolejne wejścia idą od najbliższego chunka, najwyżej 2 sloty na synchronizację.
- **Pierścień widoku** wynika z jego rodzaju: `street-props` i `vehicle` (meble, bariery, auta, detal pokoi, listy Alchemii, ogrodzenia W-3) w bliskim, reszta (budynki, teren, grunt, oznakowanie, wiaty, kładka) w dalekim.
- **Bez gracza** (świat bez postaci gracza) synchronizacja nie zmienia scenerii; dziś podawała całą listę przy pierwszej.
- **Wyjścia:** chunki w kolejności tabeli, w chunku bliski pierścień przed dalekim, widoki od końca. Wejścia: od najbliższego, przy remisie kolejność tabeli i daleki przed bliskim. Zabrane auta działają jak dotąd: zabrane nie wchodzą, a zabrane w trakcie wychodzą jako `"removed"`, także po wyjściu i powrocie chunka.
- **Testy:**
  - `scenery-rings.test.ts`: sztuczny katalog czterech chunków w rzędzie, pierwsza synchronizacja, budżet, kolejność wyjść i wejść, histereza, ten sam stan po czterech różnych drogach do jednego miejsca, zabrane auta, lista jako jeden chunk;
  - `scenery-world.test.ts`: katalog dzieli `WORLD_SCENERY` bez reszty, a start daje dzisiejszą listę przefiltrowaną do pierścieni;
  - `scenery-rings-session.test.ts`: sesja z fałszywym `RenderPort`; przeskok na Nabrzeże daje wyjścia przed wejściami, najwyżej 2 sloty na klatkę, najpierw chunk gracza, a na koniec stan jak przy starcie w tym miejscu.
- **Sondy mutacyjne:** 9, wszystkie czerwone (bez budżetu, wejścia przed wyjściami, bez histerezy, kolejność tabeli zamiast odległości, budżet przy pierwszej synchronizacji, kolejność widoków przy wyjściu, zabrane auta, pierwsza synchronizacja chunkami, kolejność pierścieni przy wyjściu).
- **Koszt:** pierwsza synchronizacja z budową katalogu 3,4–7,8 ms (dziś 2,4–3,9 ms), kolejne 0,1–0,3 ms na 23 chunkach. Przy całym Lublinie pętla po wszystkich chunkach co klatkę wymaga indeksu przestrzennego (commit 6 albo 8).

#### Poprawki po przeglądzie kuratora (#1349, 4.12)
Zasada: obraz w danym miejscu zależy od miejsca, nie od drogi dojazdu. Sondy kuratora znalazły dwa wyjątki i przestój po przyjeździe metrem.
- **Bariery w blokach mebli.** `barrierBlock` pytał, które bloki mają meble w porcie w tej chwili, więc 11 kawałków barier (5 murów i żywopłotów na Krakowskim, płot 1,6 m na Nabrzeżu) trafiało do innego bloku zależnie od drogi. Teraz pyta tablicę liczoną raz z `WORLD_SCENERY` (`fixed-furniture.ts`): blok ma meble dla widoku, gdy wcześniejszy widok tablicy stawia tam mebel inny niż bariera. To dokładnie dawny wynik całego miasta w kolejności. Widok spoza tablicy (inna scena, test) zostaje przy blokach w porcie. Kolejność pierwszej synchronizacji po `clear` przestaje mieć znaczenie dla barier; zostaje po id. Sonda: 11 → 0 przesunięć.
- **Tabliczki nazw.** Atlas miał 32 wiersze, 4 na napisy zabytków. Wiersze brała pierwsza komórka, która poprosiła, więc zbiór tabliczek zależał od kolejności wejść (na starcie po powrocie z Nabrzeża 4 nazwy znikały, a 9 dochodziło). `NameRows` daje 28 wierszy nazwom najbliższym środka komórki 128 m, w której stoi gracz (fokus z `MapCity.update`), w zasięgu 1000 m, czyli wewnątrz dalekiego pierścienia. Komórka, której tabliczki trzymają inne nazwy niż wybrane, buduje znowu tylko siatkę znaków z zapisanych ram (`CellBuilder.signs`), bez brył i gruntu: przejście do sąsiedniej komórki na Starym Mieście kosztuje 50–100 ms zamiast 1,1–1,9 s przy pełnej przebudowie (9–14 komórek, NullEngine, load ok. 5). `flush` oddaje wiersze wszystkich brudnych komórek przed budową, więc wybrane nazwy zawsze się mieszczą. Wzorzec: pula pamięci tekstur z priorytetem odległości (texture streaming), kwantowana do komórki, żeby nie przeliczać co klatkę. Skutek widoczny: na starcie 28 z 59 nazw w promieniu 320 m zamiast 22, na Nabrzeżu 3 z 3 zamiast 0.
- **Runda 2 przeglądu: napis portyku i atlas 64 wierszy.**
  - Nowy Ratusz pisze nazwę z danych („Urząd Miasta Lublin”) na tabliczce portyku zabytku. `NameRows` liczył chciane nazwy tylko z budynków, które nie są zabytkami, więc komórka zbudowana bez tej nazwy (na Rynku, w wagonie) nie wracała do przebudowy. Teraz komórka pamięta każdą nazwę, o którą prosił jej plan (`asked`), a wybór najbliższych nazw bierze też nazwę zabytku z tabliczką portyku.
  - Przy 28 wierszach tabliczki przeskakiwały na granicy komórki 128 m na Starym Mieście: w Rynku i przy Grodzkiej jest 27–31 nazw w promieniu 120 m. Sonda kuratora (51 przejść przez granice komórek Starego Miasta, nazwy w promieniu 120 m): zmiany w 31 przejściach, mediana 1, p90 9, maks. 17. Atlas ma teraz 64 wiersze (60 dla nazw), w teksturze 1024 × 2048 zamiast 1024 × 1024. Ta sama sonda: 0 zmian w 120 m; w 250 m mediana 18 → 0, p90 21 → 4, maks. 28 → 8; w 500 m mediana 18 → 13 (te tabliczki są na ekranie małe).
  - Koszt: tekstura RGBA z mipmapami 5,3 → 10,7 MiB pamięci GPU (+5,3 MiB, także na telefonie). Wywołania rysowania i aktywne siatki bez zmian (telefon na deptaku 210 i 141, telefon w hali W-3 69 i 44, scena referencyjna 202 i 90), trójkątów więcej o 4–8. Przebudowa znaków przy przejściu komórki 31–79 ms zamiast 35–86 ms (8–17 komórek, NullEngine, load poniżej 1). Migawka NPR bez zmian.
  - Wzorzec: atlas tekstur ze stałą liczbą slotów i przydziałem według odległości, jak pamięć podręczna stron przy wirtualnym teksturowaniu (Barrett, „Sparse Virtual Textures”, GDC 2008; Unreal Runtime Virtual Texturing). Różnica: priorytet nie wynika z zapotrzebowania zgłoszonego przez GPU (feedback buffer), tylko z odległości od komórki gracza, a sloty nie są zwalniane według LRU, tylko przeliczane w całości przy zmianie komórki, żeby obraz w danym miejscu nie zależał od drogi. To zamyka główną część G-142 (Stare Miasto mieści się w atlasie); całe miasto (125 nazw) dalej się nie mieści.
- **Przyjazd metrem.** Pasażer stoi już na peronie celu (ADR-0034), a `RenderSync` brał tylko gracza w świecie, więc pierścienie celu wchodziły dopiero po przyjeździe: 4 klatki, w pierwszej 7970 wywołań portu, łącznie ok. 1,9 s pod NullEngine. Teraz źródłem strumieniowania w czasie jazdy jest pasażer (wzorzec: strumieniowanie z wyprzedzeniem wokół przewidywanego źródła, jak streaming sources w Unreal World Partition). Te same 4 klatki przypadają na początek jazdy, gdy ekran pokazuje wagon 2,6 km od miasta, a przyjazd ma 0 wywołań portu i 0 ms przebudowy. Tabliczki w czasie jazdy biorą nazwy wokół peronu celu (`namesFocus` z `MetroRide`, z widoku jazdy, który renderer już dostaje), nie wokół kamery w wagonie: inaczej wybór był pusty, a przyjazd w gęste miejsce przebudowywał znaki 28 komórek (156 ms pod NullEngine, jazda doki → shinsekai; uwaga weryfikatora #1349). Teraz 0 komórek. Cienie i sloty świateł w czasie jazdy dalej idą za kamerą w wagonie. Teleport bez metra (debug, wczytanie zapisu poza jazdą) dalej płaci ten koszt w pierwszych klatkach.
- **Do commitu 5 (engine):** budżet przebudowy komórek na klatkę w `MapCity.flush` (najbliższe fokusowi najpierw, jak `StreetProps` piecze bloki w budżecie czasu) i indeks gruntów w `MapCells.touch`, który dziś przegląda wszystkie komórki przy każdym `despawn` (pierwsza klatka skoku: 7970 wywołań portu w 0,4–0,6 s). Wtedy także jazda metrem nie zacina wagonu.

### 3. Stałe sloty id per kafel (Hi/Lo z kafla)
- Slot kafla: `tileSlot(col, row) = (row + 64) × 128 + (col + 64)` dla `col, row ∈ [−64, 63]` (32 × 32 km wokół początku układu; granice Lublina leżą do ok. 10 km od centrum). Generator odmawia kafla poza siatką.
- Byty chunków z kafla: `TILE_ENTITY_BASE = 100_000_000 + slot × 20_000 + lokalny`.
  - Lokalny numer biegnie po chunkach kafla w kolejności indeksu. W każdym chunku kolejność jak dziś: bryły, postacie, ulica, pokoje; potem urządzenia i elementy metra tych chunków.
  - Zakres lokalny: `0–15 999` treść, `16 000–19 999` tłum i przechodnie (dziś do 1000 na chunk).
- Widoki scenerii chunków z kafla: `TILE_VIEW_BASE = 1_000_000_000 + slot × 10_000 + lokalny`, po chunkach kafla, potem pierścień daleki przed bliskim, w kolejności listy.
- Wszystkie id zostają poniżej 2³¹ (największe 1 163 839 999; byty kończą się na 427 679 999, więc zakresy się nie stykają).
- Chunki spoza kafli (podłoga testu determinizmu, chunki z ręki: `nabrzeze-w3`, `stare-miasto-trasa-podziemna`, chunki testów) zostają przy dzisiejszych schematach. Dlatego złoty hash podłogi się nie zmienia.
- Alokator obsługuje gracza, chunki spoza kafli, cele kontraktu i byty z gry. W Lublinie liczby z alokatora maleją, więc kolejność iteracji bytów w Lublinie zmienia się raz, w commicie 7. Lublin nie ma złotego hasha; test dwóch równych przebiegów zostaje.
- `order` w indeksie zostaje jako kolejność tabeli miasta (od niej zależy treść, np. `mapChunkOf` bierze pierwszy chunk z punktem), ale przestaje wyznaczać id. Nowy chunk dostaje następny `order` i niczego nie przesuwa.
- Przepełnienie:
  - test CI sprawdza każdy kafel indeksu i pada, gdy kafel zużywa ponad połowę zakresu (dziś najwięcej 1819 z 16 000 bez urządzeń i metra, i 1722 z 10 000);
  - w grze treść ponad zakres nie wchodzi, deterministycznie, jak dziś `slice(0, STREET_IDS_PER_CHUNK)`, z jednym błędem w konsoli; nigdy nie przesuwa sąsiadów.
- Do decyzji przy E2 (uwaga kuratora z #1345): postać, która po zaokrągleniu wypada poza każdy chunk, przerywa dziś cały import (`ownerOf`). Przy całym Lublinie lepiej odrzucić takie miejsce przez `turn(...)` z licznikiem w raporcie importu, jak inne odrzucone miejsca postaci, i zostawić błąd tylko dla słupków i drzwi.
- Wzorzec: Hi/Lo (blokowe przydzielanie identyfikatorów, Fowler PoEAA, NHibernate). Różnica: „hi” nie jest wydawane w biegu, tylko wynika ze współrzędnych kafla, więc jest takie samo na każdej maszynie i po dodaniu kafla. Luki w numeracji są dozwolone.

#### Wykonanie (commit 6, 4.12)
Widoki scenerii chunków z kafli mają id ze slotu kafla (`TILE_VIEW_BASE + slot × 10 000 + lokalny`). Kod: `core/src/world/tile-ids.ts` (`tileSlot`, `tileOfSlot`, `tileOfBounds`, `tileViewId`), `sceneryCatalog` z opcjonalnym `tile` chunka, `WORLD_SCENERY_CATALOG` i `worldSceneryId(i)`. Różnice wobec planu:
- **Kafel chunka** wynika z jego granic: kafel pod środkiem, ta sama reguła co w `pnpm osm:build` (`tileOfChunk`). Tablice miasta nie niosą indeksu, a reguła jest jedna. Test sprawdza, że każdy chunk trafia do kafla, w którym trzyma go `map/index.json`. Narzędzia nie biorą tej funkcji z core, bo `tile-files.ts` działa też w natywnym node, który nie rozwiązuje importów bez rozszerzeń.
- **Katalog nadal czyta całą listę** przy pierwszym użyciu. `WORLD_SCENERY` to jedna leniwa lista: budynki, meble, auta, bariery, sceny gry i detal pokoi w jednej kolejności. Id już od tej kolejności nie zależą, a listy per chunk przyjdą, gdy gra przestanie trzymać całe miasto (commit 8).
- **Chunki spoza kafli** (bez `tile`: listy testów, sceny z ręki) zostają przy `5_000_000 + i`. W grze każdy chunk `MAP_CHUNKS` ma kafel, więc każdy widok ma id kafla.
- **Przepełnienie.** Kafel mieści 10 000 widoków. Pierwszy widok ponad zakres i wszystkie po nim w kaflu nie wchodzą, zawsze te same, a id sąsiadów się nie zmieniają. Na kafel jest jeden błąd w konsoli; sim nie ma typów konsoli, więc idzie przez `globalThis.console`. Dziś najwięcej ma kafel `3_1` (1722 widoki), potem `2_1` (909).
- **Kolejność po id w rendererze.** `map-city` porządkuje część pracy po id widoków:
  - przęsło nad ulicą rysuje budynek o niższym id (`findSpans`);
  - budynki i grunty komórki idą po id;
  - remis w `drawnOver` rozstrzyga id.

  Id kafli biegną inaczej niż lista: kafle wierszami, w kaflu chunki w kolejności tabeli, a sceny gry przy swoim chunku. Sprawdzone, że obraz się nie zmienia:
  - sonda przęseł na całym mieście: 788 przęseł przed i po, 0 różnic (ta sama sonda z odwróconymi id: 788 różnic);
  - sondy kuratora z #1355 (`topo-1355-r4` w trybie `whole`, 6 miejsc × 5 dróg, powrót z Nabrzeża; `topo-1355-ratusz`): odciski siatek i nazwy tabliczek równe przebiegowi kuratora na głowie #1355. Siatki terenu mają id w nazwie (`map-terrain-<id>`), więc porównane po odcisku. Różnice między drogami (siatki `map-near` po skoku i spacerze) są te same co na głowie #1355, czyli sprzed tej zmiany;
  - migawka `npr-perf` bez zmian.
- **Kto kadruje miasto jak renderer, bierze id gry** (`worldSceneryId`): powietrze patroli (`patrol-world`), tablica mebli `fixed-furniture`, siatka patroli i plan ich tras w skanie glitchy. Powietrze patroli kadruje budynki w kolejności listy, jak przed zmianą, więc jego wynik jest ten sam co do kolejności. `fixed-furniture` liczy „wcześniej” w kolejności tabeli, nie po id, bo z id kafli pierwszy mebel bloku może mieć wyższe id niż bariera po nim. Test na sztucznej tabeli pada przy porównaniu po id; test całego miasta pada ze starą tablicą (5 przesuniętych barier).
- **`patrol-world` i `drone-world` per chunk: niezrobione, oddzielone od tego commitu.** Id budynków patroli musiały przyjść razem z id widoków, bo inaczej powietrze patroli rozjechałoby się z rysunkiem przęseł. Reszta to nowa praca. Trasy dronów i patroli planuje się raz dla całego miasta (`planDroneLanes`, `planPatrolLanes`, osie ulic łączone przez granice chunków), a świat złożony z widoków trzymanych przez renderer zmienia się z pierścieniami. Potrzebne jest więc przeplanowanie tras w budżecie klatki i przy dronach w locie, a dziś renderer i tak trzyma całe miasto. Zostaje na commit 8, razem z kaflami w `MAP_TILE_DRAW_RADIUS`.
- **Do commitu 7:** byty z kafli dostaną id od 100 000 000, czyli ponad `SCENERY_ID_BASE` (5 000 000). Sprawdzenia „id poniżej `SCENERY_ID_BASE` to byt” (`WORLD_FURNITURE`, filtr portu w `scenery-rings-session.test.ts`) trzeba wtedy przenieść na zakresy widoków.
- **Wzorce:** Hi/Lo (Fowler, PoEAA) z „hi” ze współrzędnych kafla, jak w punkcie 3, oraz Unreal World Partition, który nazywa komórki po współrzędnych siatki. Różnica wobec World Partition: tam aktor ma stały GUID niezależny od komórki. U nas id widoku wynika z kafla i miejsca w nim, bo port renderera przyjmuje liczbę, a nie klucz.
- **Testy:**
  - `scenery-tile-ids.test.ts`: numeracja, dodanie kafla w środku tabeli i listy nie zmienia id innych kafli, chunki spoza kafli, przepełnienie z jednym błędem, ten sam stan po czterech drogach, kafel każdego chunka zgodny z indeksem, pojemność poniżej połowy i jedno id na widok;
  - nowy przypadek w `barrier-blocks-fixed.test.ts`.

  Bez zmiany katalogu pada 7 z 7 nowych testów sim. Czas: plik sim 13 ms testów (4,3 s razem z importem miasta), test całego miasta w `barrier-blocks-fixed` 1,6 s.
- **Bramki:** testy sim, engine i app (771 plików, 5637 testów), skan glitchy bez zmian (4802 → 4802, nic nie przybyło ani nie ubyło), `hashes:check` zgodny, złoty hash podłogi i test dwóch przebiegów Lublina zielone.
- **Pomiar** (main 47325e8d i gałąź, przeplatane, node po 4 przebiegi, przeglądarka po 1 przebiegu przy obciążeniu 1,3–1,5):

  | | main | commit 6 |
  |---|---|---|
  | import sim (node), mediana i zakres | 1250 ms (1199–1539) | 1428 ms (1276–1591) |
  | `setup` (node), mediana i zakres | 1576 ms (1463–1704) | 1562 ms (1487–1672) |
  | heap po starcie (node) | 235,7–235,8 MB | 236,1 MB |
  | etap `city` „Streets round you” (przeglądarka) | 8475 ms | 8581 ms |
  | shadery, heap strony | 6508 ms, 2330 MB | 6502 ms, 2330 MB |

  Heap rośnie o 0,3 MB, czyli o tablice id katalogu. Czasy mieszczą się w rozrzucie przebiegów; import sim wyszedł średnio wolniejszy, ale zakresy na siebie zachodzą.

#### Wykonanie (commit 7, 4.12)
Byty chunków z kafli mają id ze slotu kafla: `TILE_ENTITY_BASE + slot × TILE_ENTITY_SPAN + lokalny` (100 000 000, 20 000). Kod: `core/src/world/tile-ids.ts` (`TILE_ENTITY_BASE`, `TILE_ENTITY_SPAN`, `TILE_CONTENT_SPAN`, `tileEntityId`), `sim/src/world/tile-entity-ids.ts` (`TileEntityIds`), `ChunkDef.tile` i `StreamCatalog`. Różnice wobec planu:
- **Kafel chunka** to pole `ChunkDef.tile` (slot), ustawiane w `WORLD_CHUNKS` z granic chunka tą samą regułą co w commicie 6 (`tileOfBounds`). Chunk bez pola to chunk spoza kafli: podłoga testu determinizmu, `nabrzeze-w3`, `stare-miasto-trasa-podziemna`, `bareChunk` i inne chunki testów. Test, który bierze chunki z `WORLD_CHUNKS`, dostaje ich kafle. Skrót `WORLD_CHUNKS` z E1b zmienia się przez nowe pole (bramki niżej).
- **Urządzenia i metro w chunku.** Plan kładł urządzenia i metro „tych chunków” po treści kafla. Kładziemy je w każdym chunku zaraz po jego pokojach, więc nowy chunk na końcu kafla nie przesuwa urządzeń wcześniejszych chunków. Chunki spoza kafli biorą urządzenia i metro z alokatora po treści wszystkich chunków, jak dotąd, więc ich id się nie zmieniają.
- **Tłum i przechodnie.** Zakres 16 000–19 999 dzieli się na bloki po 100 id na chunk kafla, w kolejności tabeli: 96 dla mieszkańców (najgęstszy tłum ma 32 na chunk), 4 dla przechodniów (najwyżej 3). Kafel mieści tłum 40 chunków; dziś najwięcej ma `3_1`, 4 chunki. `PASSERBY_ID_BASE` i `PASSERSBY_IN_RANGE` (G-1063) zostają dla chunków spoza kafli; w grze `krakowskie-0-0` bierze teraz przechodniów z kafla. System tłumu bierze id mieszkańca z katalogu (`streamer.entityIds.residentId`), bo id zależy od kafla chunka, nie od jego miejsca w tabeli.
- **Przepełnienie.** Treść ponad 16 000 w kaflu nie wchodzi: pierwszy byt ponad zakres i wszystkie po nim w kaflu, zawsze te same, z jednym błędem w konsoli na kafel (jak widoki w commicie 6). Chunk ponad 40. w kaflu nie ma tłumu, też z jednym błędem. Dawne cięcia `STREET_IDS_PER_CHUNK` i `ROOM_IDS_PER_CHUNK` zostają tylko dla chunków spoza kafli. Zużycie dziś: najwięcej kafel `3_1`, 1871 z 16 000 bytów treści i 4 z 40 bloków tłumu; potem `2_0` (1177) i `1_-1` (1131).
- **Zakresy jawne.** Byty kafli leżą powyżej widoków spoza kafli (`SCENERY_ID_BASE` = 5 000 000), więc „id poniżej `SCENERY_ID_BASE` to byt” przestało być prawdą. `isSceneryViewId(id)` w sim mówi, czy id to widok: od `SCENERY_ID_BASE` do `TILE_ENTITY_BASE` albo od `TILE_VIEW_BASE`. Biorą je `WORLD_FURNITURE` (`fixed-furniture`) oraz filtry portu w `scenery-rings-session` i `scenery-world`. Inne takie założenia były tylko w testach: wybór brył ulicy i pokoi po zakresach `STREET_ID_BASE` i `ROOM_ID_BASE` (`street-furniture`, `traffic`, `capsule-room`, `alchemia`, `alchemia-lift`) i mieszkańców po numerze `1 000 000 + order × 1 000 + i` (`flee-wall`, `flee-descent`, `crowd`). Trzy testy Alchemii (`alchemia-front`, `alchemia-shelter`, `alchemia-p2`) brały „id poniżej `ROOM_ID_BASE`” za bryły mapy; po zmianie ich filtr byłby pusty i przechodziłby bez sprawdzania. Testy biorą teraz części z katalogu (`test/fixtures/id-parts.ts`, `residentNamed`). Renderer nie wybiera niczego po zakresie id bytów. Skaner gracza (`scan-view.ts`) wyprowadza imię i profil przechodnia z jego id, więc ten sam mieszkaniec ma po zmianie inne imię w skanerze; to nie jest stan gry ani zapis.
- **`WorldStreamer.actorKeys`** stał się `entityIds` (z `residentId`), żeby klasa została przy 20 członach (zapadka ADR-0031).
- **Postać poza chunkami (#1345).** Mieści się w zakresie: `addFigures` w `osm-import` odrzuca miejsce figury, której zaokrąglony punkt nie leży w żadnym chunku (`turn("off every chunk")`, licznik w raporcie importu), zamiast przerywać import. Błąd `ownerOf` zostaje dla słupków i drzwi. Dziś takich figur nie ma (import by padł), więc treść miasta się nie zmienia.
- **Przebieg Lublina.** Alokator wydaje w Lublinie już tylko id gracza, chunków spoza kafli, celów kontraktu i bytów z gry, więc ich numery maleją, a byty kafli mają id od 100 000 000. Przebieg zależy od id tam, gdzie reguły idą po id: kolejność tworzenia (`inCreationOrder`), żetony gangerów, strona marszu gangera bez klucza z parzystości id (gangerzy z kluczem biorą stronę z klucza, `firstSide` w `ganger-walk.ts`) i kolejność brył w `solid-index`. Sześć sond (trzy ziarna nowej gry z tłumem i ruchem po 600 krokach, alarm W-3 po 120 i 600 krokach, Podzamcze nocą 900 kroków) daje przed i po ten sam `stateHash` i te same pozycje postaci. Rozejście jest możliwe i weryfikacja #1365 je znalazła: walka retrieve przy skrytce Hebi w Alchemii (ziarno 4, strzelanina) rozchodzi się w kroku 565 (`reinforcements[0].lost` i `lastKnown`). Posiłek i załoga kontraktu dostają id z alokatora (603, 598), teraz niższe niż id gangerów Alchemii (od 265 140 038), a na main były wyższe (1844, 1839 wobec 405–415), więc w `inCreationOrder` idą przed treścią kafla. To zapowiedziana jednorazowa zmiana przebiegu; w sześciu sondach wyżej jej nie widać. Test dwóch równych przebiegów Lublina zielony, złoty hash podłogi bez zmian.
- **Zapis (punkt 4).** Dwa zapisy zrobione kodem sprzed zmiany (alarm W-3 z gwardią w walce; nowa gra z tłumem i ruchem po spacerze na Podzamcze) leżą w `test/fixtures/saves-before-tile-ids`. Kod sprzed zmiany wczytywał je do tego samego `snapshot()`, a po zmianie wczytują się tak samo; postacie i urządzenia kafli budzą się z id kafla. `SAVE_SCHEMA_VERSION` bez zmian.
- **Wzorzec:** Hi/Lo (Fowler, PoEAA) z „hi” ze współrzędnych kafla, jak w commicie 6. Różnica wobec Hi/Lo: „lo” nie jest licznikiem sesji, tylko miejscem bytu w treści kafla, więc dodanie bytu w kaflu przesuwa id dalszych bytów tego kafla (ale żadnego innego kafla). Wewnątrz kafla tłum ma osobne bloki per chunk, jak rezerwacja zakresów w ADR-0014.
- **Testy:**
  - `tile-entity-ids.test.ts`: numeracja w kaflu (bryły, postacie, ulica, potem drugi chunk), dodanie dwóch kafli (na początku i w środku tabeli) nie zmienia id ani skrótów pozostałych kafli, jedno id na byt i żadne nie jest widokiem, chunki spoza kafli przy dawnych schematach, przepełnienie treści i tłumu z jednym błędem, pojemność poniżej połowy;
  - `tile-ids-save.test.ts`: dwa zapisy sprzed zmiany;
  - nowy przypadek w `props-figures.test.ts`.

  Bez zmiany pada 9 z 9 nowych testów (8 sim, 1 osm-import). Czas: najdłuższy nowy test 1,5 s (pierwszy w `tile-entity-ids`, liczy treść miasta), wczytanie zapisu W-3 1,2 s, reszta poniżej 0,6 s.
- **Bramki:** typecheck, lint, depcheck; testy sim, engine i app (774 pliki, 5646 testów); `tools/code-health`; skan glitchy bez zmian wobec bazy gałęzi (4802 → 4802, nic nie przybyło ani nie ubyło); `hashes:check` zgodny; złoty hash podłogi i test dwóch przebiegów Lublina zielone; build; `npr-perf` 14 z 14, migawka bez zmian. Skróty dwunastu struktur z E1b: dziesięć bez zmian, a `WORLD_CHUNKS` i jego wersja pole po polu zmieniają się tylko o pole `tile` (bez niego skrót jest równy).
- **Do commitów 8 i 9:**
  - `StreamCatalog` nadal buduje szablony wszystkich chunków przy starcie. Id kafla nie zależą już od innych kafli, więc katalog może liczyć chunk dopiero przy jego wejściu do strumienia (commit 8, razem z kaflami w `MAP_TILE_DRAW_RADIUS`). Zostają klucze postaci (`byKey`, `places`), które zapis i zagrożenie (G-901) czytają dla całego miasta; trzeba je wtedy trzymać w indeksie kluczy niezależnym od treści chunka;
  - `PASSERBY_ID_BASE` i `PASSERSBY_IN_RANGE` działają już tylko dla chunków spoza kafli, a żaden z nich nie ma przechodniów. Test G-1063 w `ck-stage.test.ts` nadal wymaga wpisu na listę dla każdego nowego chunka z przechodniami; to wymaganie i obie stałe można usunąć osobną zmianą;
  - auta per kafel (punkt 8) w commicie 9.
- **Sondy kuratora z #1355** (`topo-1355-r4` w trybie `whole`, 6 miejsc × 5 dróg, powrót z Nabrzeża; `topo-1355-ratusz`): 29 z 30 przebiegów, powrót i tabliczki Ratusza równe przebiegowi na głowie #1355. Różni się jeden: po spacerze na `nabrzeze-0-0` jest wyłączona siatka mebli `props-10:1`, której na głowie #1355 i na bazie gałęzi nie było. To czas, nie id: `StreetProps` piecze bloki w budżecie zegara ściennego (`frameSlice`), a sonda go nie zamraża. Z zamrożonym zegarem (`performance.now` stałe) baza i commit 7 dają w tym miejscu po wszystkich pięciu drogach te same siatki, tabliczki i teren, a `props-10:1` jest w obu. Sonda po bytach nie sięga (sama sceneria), więc commit 7 zmienia w niej tylko zakres w `WORLD_FURNITURE`.
- **Pomiar** (`pnpm bench:ab` baza gałęzi 0ca51b48 i commit 7, po 8 par przeplatanych, node, obciążenie 0,9–2,4):

  | | baza | commit 7 |
  |---|---|---|
  | import sim, mediana | 1589 ms | 1550 ms (mediana zmian w parach +0,3%) |
  | import sesji, `setup` i nowa gra, mediana | 4649 ms | 4643 ms (−0,3%) |
  | sam `setup`, mediana i zakres | 1557 ms (1425–1604) | 1555 ms (1441–1762) |
  | heap po nowej grze | 234,7–234,8 MB | 235,0 MB |

  Czasy bez zmian w granicach rozrzutu. Heap rośnie o ok. 0,25 MB (pole `tile` i liczniki kafli w katalogu).

#### Wykonanie (commit 8, część A, 4.12)
Punkt 8 planu dzieli się na trzy zmiany, każda osobną gałęzią: A (sim) katalog strumieniowania liczony przy wejściu chunka, B (app) etap `city` i kafle w `MAP_TILE_DRAW_RADIUS`, C (engine) `patrol-world` i `drone-world` per chunk. Ta część to A. Kod: `world/stream-catalog.ts` (`StreamCatalog`), `world/stream-keys.ts` (`KeyIndex`, `KeyedPlace`), `world/presence-sync.ts`, `contentSlotOf` w `world/tile-entity-ids.ts`.
- **Liczenie przy wejściu.** Katalog nie czyta już przy budowie brył, ulicy ani pokoi chunków z kafli. Chunk liczy się przy pierwszym pytaniu: wejście do strumienia (`propsOf`, `actorsOf`) albo szukanie id po kluczu lub klucza po id. Razem z nim liczą się chunki jego kafla, które stoją przed nim w tabeli, bo lokalne id kafla biegną po kolei przez jego chunki (commit 7): id chunka zależą od liczby bytów wcześniejszych chunków kafla. Kafel ma dziś 1–4 chunki. Chunki spoza kafli (`nabrzeze-w3`, `stare-miasto-trasa-podziemna`, podłoga testu) biorą id z alokatora w kolejności tabeli, więc liczą się od razu, jak dotąd; chunki z kafli alokatora nie dotykają, więc jego kolejne id się nie zmieniają.
- **Indeks kluczy.** `KeyIndex` powstaje od razu z postaci chunków (`actors` są w chunku od początku, ADR-0114 E1b) i urządzeń, bez treści chunka. Wpis to wirtualne proxy (`KeyedPlace`): klucz, chunk i warunek obecności od razu, szablon i id po policzeniu chunka. Zapis (`placeOf`), zagrożenie G-901 (`keyOf`, `idOf`) i obecność warunkowa dostają to samo co z katalogu liczonego w całości, także w kolejności rejestracji kluczy i przy przepełnieniu kafla (postać ucięta za zakresem kafla nie ma klucza). `keyOf(id)` liczy kafel z numeru id, gdy id należy do treści kafla.
- **Obecność warunkowa** (`syncPresence`) idzie po wszystkich chunkach przy każdej zmianie flag. Pyta teraz o szablon miejsca tylko wtedy, gdy coś z jego kluczem jest w świecie albo śpi, a do wejścia tylko w chunkach w strumieniu. Inaczej pierwsza zmiana flag liczyłaby całe miasto.
- **Pamięć podręczna, bez zwalniania.** Szablony policzonego chunka zostają. Pomiar (node, całe miasto, 23 chunki, 12 998 szablonów): same szablony 2,4–2,8 MB, a treść chunków, na którą wskazują (bryły, ulica, pokoje), ok. 18–30 MB i i tak zostaje w pamięci w leniwych wartościach `WORLD_CHUNKS`. Zwolnienie szablonów oddałoby ok. 10% pamięci chunka i kosztowałoby ponowne liczenie przy powrocie. Zwalniać ma sens dopiero treść chunka (leniwe wartości `world-map`), razem z kaflami w pamięci (część B).
- **Kolejność nie zmienia wyniku.** Kafel liczy się zawsze cały od pierwszego chunka, w kolejności tabeli, a jego id nie zależą od niczego poza nim, więc moment i kolejność liczenia nie zmieniają id. Przepełnienie kafla daje te same cięcia; zmienia się tylko chwila, w której pada błąd w konsoli.
- **Testy** (`stream-catalog-lazy.test.ts`, 8 przypadków, razem ok. 3 s, najdłuższy 1,1 s):
  - budowa nie czyta treści żadnego chunka z kafla, a pytanie o chunk czyta tylko jego kafel do niego; klucze są znane bez liczenia;
  - zmiana flag (każdy warunek w górę i w dół) nie liczy chunków spoza strumienia;
  - trzy kolejności liczenia (tabela, odwrotna, przeplatana) dają te same szablony i id co katalog liczony w całości; na świeżym katalogu `idOf`, `placeOf` (trzy zestawy flag), `keyOf` każdej postaci i `conditional` dają to samo;
  - jak przed zmianą: postać ucięta za zakresem kafla nie ma klucza ani szablonu, urządzenie chunka spoza kafli ma klucz i id z alokatora, a klucz z miejscem na każdy warunek bez żadnego spełnionego daje ostatnie miejsce;
  - gra Lublina: spacer teleportami Plac Łokietka, Plac Zamkowy, Alchemia, Nabrzeże i z powrotem na Plac Łokietka (wyjście z chunków i ponowne wejście) daje ten sam `stateHash`, `snapshot()` i te same id bytów, gdy kafle liczą się w trakcie spaceru i gdy przed nim policzono je w trzech kolejnościach; po powrocie byty chunków mają te same id co przy pierwszym wejściu.

  Bez zmiany padają 3 z 8 (budowa czyta wszystkie 23 chunki; `conditional` bez szablonu na żądanie). Pozostałe pilnują, że zachowanie się nie zmieniło.
- **Sondy mutacyjne:** 8, z czego 7 czerwonych (sam chunk bez początku kafla, `keyOf` bez liczenia kafla z id, wszystkie chunki przy budowie, `conditional` z każdym miejscem, obecność pytająca o każdy szablon, urządzenia spoza kafli bez klucza, `placeOf` z pierwszą rejestracją zamiast ostatniej). Zielona jest równoważna: postać ucięta zostaje nierozwiązana zamiast oznaczona jako ucięta, a `template()` i tak nic nie daje.
- **Przebieg Lublina** bez zmian: alokator wydaje te same id w tej samej kolejności, a byty kafli dostają te same id co przy liczeniu w całości (test wyżej). Test dwóch równych przebiegów Lublina i złoty hash podłogi zielone.
- **Pomiar** (`pnpm bench:ab` origin/main 1b7f8467 i gałąź, pary przeplatane, node, obciążenie 1,2–3,8):

  | | main | część A |
  |---|---|---|
  | `Simulation.create` Lublina bez aplikacji (8 par) | 1468–1630 ms | 876–1351 ms |
  | ten sam test razem z importem sim, mediana | 3523 ms | 2810 ms (−18,8%) |
  | heap po `Simulation.create` | 132,0 MB | 113,9 MB |
  | import sim, mediana (6 par) | 1733 ms | 1793 ms (+2,9%, w rozrzucie) |
  | sesja aplikacji: sam `setup()` (3 pary) | 1704–1973 ms | 1329–1518 ms |
  | sesja aplikacji: `setup` z nową grą, mediana (8 par) | 5037 ms | 5040 ms (−0,3% w parach) |
  | heap po nowej grze w sesji aplikacji | 235,6 MB | 230,4 MB |

  W sesji aplikacji policzenie po nowej grze wszystkich 16 kafli kosztuje 4 ms i 2,4 MB, bo treść chunków jest już policzona (niżej).
- **Gdzie zysk się kończy.** Sonda odczytów treści chunków w sesji aplikacji: `Simulation.create` liczy 1 chunk (start), ale `city-map.ts` (mapa miasta, przy `setup`) czyta bryły wszystkich chunków, a `gps/walk-grid.ts` (siatka marszu GPS, przy nowej grze) bryły i ulicę wszystkich chunków. Do tego pierwsza synchronizacja `RenderSync` czyta całe `WORLD_SCENERY` (commit 6), a engine (`far-city`, `signage-plan`, `dressing`, `radio-speakers`) `props` wszystkich chunków. W grze `setup` i nowa gra kosztują więc tyle samo co przed zmianą. Testy i narzędzia, które tworzą symulację Lublina bez aplikacji, zyskują od razu.
- **Wzorce:** Lazy Load i Virtual Proxy (Fowler, PoEAA; GoF Proxy), indeks pomocniczy niezależny od treści (Spatial Partition, Nystrom, „Game Programming Patterns”) i Unreal World Partition (komórki ładowane przy wejściu źródła strumieniowania). Różnice:
  - jednostką liczenia jest początek kafla do chunka, nie sama komórka, bo id w kaflu biegną po kolei przez jego chunki (Hi/Lo z commitu 7). World Partition ładuje komórkę niezależnie od sąsiadek;
  - policzony chunk zostaje w pamięci (powód i pomiar wyżej), a World Partition zwalnia komórkę po wyjściu źródła;
  - indeks kluczy nie dzieli przestrzeni, tylko trzyma klucze całego miasta osobno od treści. Proxy rozwiązuje się przy pierwszym pytaniu o szablon i liczy wtedy chunk; pytanie o klucz, chunk albo warunek niczego nie liczy.
- **Przy okazji:**
  - kontrola importu (propozycja kuratora z #1365): `pnpm osm:props` i `pnpm tables:check` kończą się błędem, gdy jakaś figura wypadła poza wszystkie chunki (`figuresOffChunks`, baza 0), a `props-build.test.ts` sprawdza to na mieście;
  - poprawiony nieaktualny komentarz o id pokoi w `alchemia-pavilion.test.ts`.
- **Do części B i C (propozycja kolejności).** Kafle tylko w `MAP_TILE_DRAW_RADIUS` wymagają, żeby nikt nie czytał treści całego miasta, bo treści kafli spoza promienia wtedy nie ma. Dziś czytają ją: `WORLD_SCENERY` (jedna lista, sim), `city-map.ts` i `gps/walk-grid.ts` (app), `far-city`, `signage-plan`, `dressing`, `radio-speakers`, `patrol-world` i `drone-world` (engine), a rejestr kafli w sim musi mieć wszystkie kafle przed importem (E1a). Kolejność, w której każdy krok daje zysk i nic nie psuje:
  - B1 (app): etap `city` w `prepare` czeka na pierścienie wokół startu; to nie zależy od reszty;
  - A2 (sim): `WORLD_SCENERY` per chunk, `SceneryCatalog.itemsOf` liczy listę chunka, a nie bierze jej z całej listy (id widoków już nie zależą od listy, commit 6);
  - C (engine): `patrol-world` i `drone-world` per chunk z przeplanowaniem w budżecie klatki, a `far-city`, `signage-plan`, `dressing` i `radio-speakers` tylko z chunków w pierścieniach;
  - B2 (app): `city-map` i `walk-grid` per chunk (mapa i trasa GPS z indeksu kafli albo z chunków policzonych);
  - B3 (app i sim): rejestr kafli z częścią miasta, kafle ładowane w `MAP_TILE_DRAW_RADIUS` z ekranem błędu i ponowieniem.

#### Wykonanie (B1, 5.12)
Etap `city` ekranu ładowania czeka tylko na komórki miasta wokół miejsca, które dostał `prepare`: startu nowej gry albo miejsca z zapisu. Resztę miasta gra buduje po ekranie ładowania w budżecie klatki. Kod: `renderer-loading.ts` (`cityBuild`, `START_REACH`), `MapCity.flush(slice, from, reach)` i `waitingInReach`, `CellQueue.within`. `prepare` jest w engine (`RendererLoading`, `StartPrep`), nie w app. Aplikacja podaje tylko `at`, położenie gracza po nowej grze albo po wczytaniu (`SessionFlow.startPlaying`), i to już robiła, więc app się nie zmienia.

**Co blokowało etap `city` (pomiar przed zmianą).** Przeglądarka, SwiftShader, `?models=off`, main dc30d353 z tymczasowymi pomiarami czasu, jeden przebieg, load 5,2:
- `MapCity.flush` bez budżetu w pierwszej klatce etapu: 7041 ms, 66 komórek, czyli 54% etapu (12 977 ms). Reszta etapu to szczegół bliskich komórek (`streamCells`, 2 na klatkę) i meble bliskich bloków (`StreetProps`);
- pierwsza synchronizacja `RenderSync` po nowej grze: 260 ms (w tym `clear` 54 ms), przed ekranem ładowania, poza etapem;
- `city-map` 25 ms (konstruktor `GameSession`) i `walk-grid` 176 ms (pierwsza trasa GPS, w klatce ekranu tytułowego): obie przy rozruchu, przed kliknięciem;
- engine przy budowie renderera: `far-city` 4 ms, `signage-plan` 70 ms, `dressing` 2 ms, `radio-speakers` poniżej 1 ms; też przy rozruchu.

Etap `city` blokowała więc tylko przebudowa komórek. `city-map`, `walk-grid`, `WORLD_SCENERY` i części engine dalej czytają całe miasto (kroki A2, B2, C), ale razem kosztują poniżej 0,6 s i nie leżą w etapie. W node (NullEngine, sama budowa komórek przy starcie) 66 komórek trwa 5069 ms. Komórki według odległości od startu:
- do 320 m: 26 komórek, 1863 ms;
- do 650 m: 47 komórek, 3747 ms;
- do 700 m: 49 komórek, 3971 ms.

**Zasięg.** `START_REACH = SCENERY_NEAR_RADIUS` (700 m), ten sam dla każdej jakości.
- Bliski pierścień scenerii to najdalszy LOD gruntu jakości `high` plus zapas (650 + 50, punkt 1). W nim leżą bliski poziom komórek (szczegół, 170 m) i środkowy (grunt, woda, znaki i meble, do 650 m). Dalej komórka pokazuje tylko bryły (`far`, do 1400 m).
- Kamera rysuje do 320 m (`camera-rig`, `maxZ`), w rogach płaszczyzny dalekiej do ok. 500 m, a sonda mokrego asfaltu bierze płaszczyzny kamery. Pierwsza klatka po ekranie ładowania pokazuje więc te same komórki co przed zmianą.
- Zasięg z kamery (320 m) dałby więcej: 26 zamiast 49 komórek. Wiązałby jednak miasto z kamerą (obszar Physics & Controller) i z jakością, a przy niskiej jakości bryły komórek w rogach kadru wypadłyby poza zasięg.

**Jak działa.**
- `RendererLoading.prepare(at)` zapamiętuje `at`. Póki przygotowanie trwa (`StartPrep.active`, wszystkie etapy), `cityBuild` daje `MapCity.flush(Infinity, at, START_REACH)`: komórki w zasięgu budują się naraz, jak dotąd całe miasto, a dalsze czekają. Gra krokowana ręcznie i klatka referencyjna dalej budują wszystko, a gra wycinek klatki od najbliższej komórki (commit 5).
- `CellQueue.within` buduje komórki w zasięgu jak `all`. Dalsze oddają wiersze atlasu nazw, których nie mogą już brać, jak w `nearest` (#1349), a `later` je liczy. Klatka, w której czekają tylko dalsze komórki, niczego nie zmienia, więc `flush` zwraca wtedy `false` i sonda mokrego asfaltu nie rysuje się od nowa.
- Etap `city` czeka na `MapCity.waitingInReach`, czyli `waiting` bez komórek zostawionych grze. `waiting` i `citySettled` (próbki e2e) dalej liczą wszystko, więc próbki e2e mierzą miasto zbudowane w całości. Getter `MapCity.settled` zniknął (`RendererStats` pyta `waiting`), żeby klasa została przy 20 członach (ADR-0031).
- Wczytanie zapisu: `SessionFlow.restore` podaje `prepare` położenie gracza z zapisu, więc pierścień leży wokół zapisu, nie wokół startu nowej gry. Na Nabrzeżu wszystkie 18 komórek pierścieni leży w zasięgu 700 m, więc tam wczytanie się nie zmienia. Test bierze miejsce w Podzamczu, 1 km od startu, gdzie komórki wokół startu leżą poza zasięgiem.
- Dalsze komórki budują się dopiero w grze, nie w klatkach etapu `shaders`. Komórka zbudowana w czasie rozgrzewki dokładałaby siatki, na które czekają `isReady` i `passesReady`. Tego nie mierzyłem.

**Pomiar.** Przeglądarka: SwiftShader, `?models=off`, buildy main dc30d353 i B1 na zmianę, 4 pary, load 1,0–2,7 (w jednym przebiegu main 13). Strona sama notuje zmiany etapu, zniknięcie ekranu ładowania i pierwszą narysowaną klatkę gry. Mediany, w nawiasie mediana zmiany w parach:

| | main | B1 |
|---|---|---|
| etap `city` | 9006 ms | 7515 ms (−16,4%; pary −13,6…−20,9%) |
| etap `shaders` | 3172 ms | 2708 ms (−17,6%) |
| ekran ładowania razem | 12 179 ms | 10 306 ms (−16,7%) |
| od zniknięcia ekranu do pierwszej klatki gry | 1480 ms | 1488 ms (−1,9%) |
| od kliknięcia do pierwszej klatki gry | 52 600 ms | 50 731 ms (−3,9%) |
| wczytanie stanu na Nabrzeżu, ekran ładowania | 4788 ms | 4742 ms (−2,2%, w rozrzucie) |
| `usedJSHeapSize` 6 s po ekranie ładowania | 1530–2330 MB | 1720–2330 MB |

- Od kliknięcia do ekranu ładowania mija ok. 39 s w obu buildach: to klatki ekranu tytułowego i ekranu ustawień pod SwiftShaderem, poza `prepare`.
- Sterta przeglądarki to próbka bez wymuszonego GC i skacze między przebiegami w obu buildach, więc nie rozstrzyga. Po zbudowaniu reszty miasto jest to samo.
- `pnpm bench:ab origin/main HEAD` w node (NullEngine, sama przebudowa komórek za ekranem ładowania przy starcie, 6 par, load 2,0–3,0): 5591 → 4404 ms (−21,9%).
- Dwie wcześniejsze rundy po 4 pary liczyły etap `shaders` do chwili, w której test zobaczył ekran gry, a nie do zniknięcia ekranu ładowania. Dały etap `city` −18 i −12% (mediany zmian w parach), ale etap `shaders` dłuższy o 0,6–0,8 s. Ten czas obejmował pierwsze klatki gry, w których budowała się reszta miasta. Pierwsza runda była też przed poprawką sondy mokrego asfaltu (`flush` zwracał `true` w każdej klatce przygotowania); wpływu samej poprawki osobno nie mierzyłem.

W pierwszych klatkach gry reszta komórek (17 przy starcie) buduje się w wycinkach. Pod SwiftShaderem to 5 klatek z przebudową 114–232 ms (wycinek to 10% długości klatki, do 200 ms, plus jedna komórka). Na szybkim urządzeniu to wycinek 8 ms plus jedna komórka na klatkę, czyli ok. 17 klatek z przestojem 10–190 ms (koszt komórki z commitu 5). Wszystkie te komórki leżą poza zasięgiem wzroku.

**Testy** (`start-city.test.ts`, prawdziwy `RendererLoading` nad NullEngine, miasto z budynków pierścieni):
- etap kończy się z każdą komórką w zasięgu startu zbudowaną i żadną dalszą; dalsze czekają do końca przygotowania, a ich klatki niczego nie zmieniają;
- komórki w zasięgu wyglądają jak po przebudowie całości (siatki i nazwy tabliczek);
- dalsze dochodzą w grze po jednej na klatkę, od najbliższej, aż nic nie czeka;
- wczytanie zapisu 1 km od startu czeka na komórki wokół zapisu, a komórki wokół startu zostawia grze;
- `cityBuild` w trzech trybach.

Z `map-city.ts` i `cell-queue.ts` z main padają 4 z 5 (nie mają `waitingInReach`). Sondy mutacyjne: 8, wszystkie czerwone:
- flush bez zasięgu, jak na main;
- etap czekający na całość;
- środek pierścienia z pierwszego `prepare`;
- pierścień także w grze;
- zasięg 0;
- komórki dalsze bez `later`;
- `within` budujące dalsze;
- `within` zwracające zawsze `true`.

Czas: najdłuższy test 2,4 s (z budową katalogu scenerii), reszta poniżej 1,7 s.

**Wzorce.**
- Unreal World Partition: przed startem gra czeka na komórki wokół źródła strumieniowania (blokujące wczytanie początkowe), a reszta dochodzi w tle. Różnice: źródło jest jedno (`at`), a zasięg blokujący to bliski pierścień scenerii, nie zasięg ładowania warstwy. Reszta dochodzi w budżecie klatki od najbliższej, nie w wątku w tle.
- Time Slicing i Update Method („Game Programming Patterns”, Nystrom): reszta to kolejka z commitu 5, opróżniana co klatkę w budżecie.
- Ekran ładowania z postępem (ADR-0057): pasek liczy tylko komórki w zasięgu.

**Dalej.**
- Po zmianie etap `city` to w ok. połowie przebudowa komórek w zasięgu, a w drugiej połowie szczegół bliskich komórek (2 na klatkę) i meble bliskich bloków. Następne kroki według listy z części A: A2, C, B2, B3.
- Nowa gra nadal czyści renderer (`RenderSync.reset`, `clear`) i buduje od zera komórki, które ekran tytułowy zbudował już przy rozruchu: 5,6–5,8 s całego miasta w pierwszej klatce tytułu, przed nazwami (`all`). To osobna sprawa, poza B1.

#### Wykonanie (A2, 5.12)
`WORLD_SCENERY_CATALOG.itemsOf(chunk)` liczy widoki chunka przy pierwszym pytaniu o niego i nie buduje całej listy. Kod: `content/world-map.ts` (`sceneryParts`, `worldSceneryOf`), `presentation/scenery-catalog.ts` (`chunkedSceneryCatalog`, `numberSlot`), `presentation/world-scenery.ts`.

**Kto czytał całe `WORLD_SCENERY` (main 2596cc25, node, jeden proces, load 1,6).**
- sim: `WORLD_SCENERY_CATALOG` przy pierwszym pytaniu, czyli w pierwszej synchronizacji `RenderSync` po nowej grze. Na zimno 1,28–1,32 s, bo buduje całą listę: teren, grunt, budynki, meble, bariery i auta wszystkich chunków. Sam przegląd gotowej listy to 8 ms.
- engine, z gotową listą:
  - `patrol-world` 306–311 ms;
  - `drone-world` 31–32 ms;
  - `fixed-furniture` (tablica `WORLD_FURNITURE`) 5 ms;
  - `room-sound-map` (`roomEmitters`) 3 ms.
- engine, `props` wszystkich chunków zamiast `WORLD_SCENERY`: `far-city` 51–56 ms, `signage-plan` 2 ms, `radio-speakers` i pętla `dressing` poniżej 1 ms (bryły są już policzone; w przeglądarce B1 zmierzył `signage-plan` 70 ms).
- `worldSceneryId` (id pozycji całej listy dla engine i skanu): 2–3 ms.
- narzędzia: `venue-boards`, `door-walls` i `decal-walls` (osm-import), `rooms/measures` i `rooms/inventory`, skan glitchy (14 plików testów); testy: 33 pliki sim i 7 engine.

**Jak działa.**
- `WORLD_SCENERY` składa się z części w kolejności dawnej listy (`sceneryParts`). Część per chunk (teren, grunt, znaki i budynki z wiatami; meble; bariery) liczy chunk przy pierwszym odczycie. Krótkie listy gry (kładka, W-3, auta P-1 i P-2, sceny Alchemii, detal pokoi) i auta zaparkowane liczą się w całości i są rozdane po chunkach, które ich widoki nazywają. Auta zostają globalne, bo ich kolejność jest globalna, do kroku z autami per kafel (punkt 8).
- `worldSceneryOf(chunk)` daje widoki chunka w kolejności listy. To te same obiekty co w `WORLD_SCENERY`, bo tablica mebli `fixed-furniture` porównuje widok po tożsamości `items`.
- `chunkedSceneryCatalog` liczy chunk razem z chunkami przed nim w jego kaflu, bo lokalne id kafla biegną po kolei przez jego chunki (commit 6). Numerowanie slotu (`numberSlot`) jest wspólne z katalogiem listy, z tym samym cięciem przepełnienia i jednym błędem na kafel. Chunk spoza kafli to błąd: jego widoki biorą id z miejsca w całej liście, więc zostaje dla nich katalog listy (`sceneryCatalog`, testy).
- `worldSceneryId(i)` bierze id z katalogu per chunk po tożsamości widoku. Liczy całe miasto i zostaje dla czytelników w engine i narzędzi (dług dla C niżej).
- Chunk liczy się w całości, oba pierścienie naraz, bo id pierścienia dalekiego następnego chunka w kaflu zależą od liczby widoków bliskiego. Start Lublina czyta więc 19 z 23 chunków: wszystkie poza czterema chunkami Nabrzeża, które leżą 1,8 km od startu, poza oboma pierścieniami.

**Dowód równości.** Skróty dwunastu struktur z E1b (sonda `skala-e2t-digest`), w tym `WORLD_SCENERY`, `WORLD_STREET_PROPS`, `WORLD_BARRIERS` i `PARKED_CARS`: main i gałąź identyczne.

**Testy** (`scenery-chunked.test.ts`, 8 przypadków, razem ok. 3,4 s, najdłuższy 1,6 s):
- katalog gry we własnym grafie modułów liczy oba pierścienie chunka bez całej listy (`lazyFilled(WORLD_SCENERY)` przed i po);
- sztuczny katalog czytający chunki: pytanie o chunk czyta tylko początek jego kafla, raz, i nic z innego kafla;
- równość z katalogiem całej listy w trzech kolejnościach pytań (tabela, odwrotna, przeplatana): sztuczny i całe miasto, id i tożsamość widoków; `worldSceneryId(i)` równe `idOf(i)` katalogu listy dla każdego widoku;
- przepełnienie kafla: te same cięcia i jeden błąd w każdej kolejności;
- odmowa chunka spoza kafli i widoku z cudzym chunkiem;
- części liczone od nowa, chunki od końca, dają te same widoki;
- start Lublina czyta tylko chunki w pierścieniach i początki ich kafli.

Z plikami z main pada 9 z 9 (8 w pliku, który nie ma nowych funkcji, i pierwszy przypadek osobno, tylko z API main, na asercji: katalog main buduje całą listę). `scenery-world` i `scenery-tile-ids` biorą `worldSceneryId` zamiast `idOf` katalogu.

**Sondy mutacyjne:** 10, wszystkie czerwone: chunk bez początku kafla, katalog gry nad całą listą (jak na main), oba pierścienie w każdym slocie, błąd przepełnienia w każdym slocie, bez odmowy chunka spoza kafli, bez odmowy cudzego widoku, części per chunk liczone przy każdym odczycie (nowe obiekty), listy gry nierozdane po chunkach, id całej listy tylko z pierścienia dalekiego, numerowanie od zera w każdym chunku. Zmiana kolejności części zmienia `WORLD_SCENERY` i widoki chunka tak samo, więc testy jej nie widzą; pilnuje jej skrót `WORLD_SCENERY` z sondy E1b.

**Przebieg Lublina bez zmian.** Symulacja nie czyta scenerii. Sonda przebiegów z commitu 7 z dopisanymi id bytów (trzy ziarna nowej gry z tłumem i ruchem po 600 krokach, alarm W-3 po 120 i 600 krokach, Podzamcze nocą po 900): pliki main i gałęzi identyczne (`stateHash` co 30 kroków, pozycje postaci, stan losowania i id wszystkich bytów świata). Złoty hash podłogi i test dwóch równych przebiegów Lublina zielone, `hashes:check` zgodny.

**Pomiar** (origin/main 2596cc25 i gałąź, node, pary przeplatane: sesja aplikacji i `Simulation.create` przez `pnpm bench:ab`, pierwsza synchronizacja przez podmianę plików sim, każdy przebieg w osobnym procesie):

| | main | A2 |
|---|---|---|
| pierwsza synchronizacja scenerii na starcie, na zimno (osobny proces, 4 pary, load 2,6–2,8) | 446–536 ms | 406–445 ms |
| pamięć zajęta przez tę synchronizację | 14,7 MB | 12,6 MB |
| wywołania `spawn` portu na starcie (sceneria i byty) | 7619 | 7619 |
| w tym widoki scenerii | 7543 | 7543 |
| sesja aplikacji: `setup`, nowa gra i pierwsza klatka (8 par, load 4,4–5,4) | mediana 5970 ms | 5823 ms (−3,7% w parach, połowa par −5,8…+3,7%) |
| heap po nowej grze w sesji aplikacji | 232,5–232,6 MB | 230,2 MB |
| `Simulation.create` Lublina bez aplikacji (6 par, load 4,1–4,8) | 884–1088 ms | 835–1045 ms (bez zmiany: tworzenie symulacji nie czyta scenerii) |
| całe miasto przez katalog, na zimno (sonda czytelników, po jednym przebiegu) | 1284–1320 ms (cała lista) | 1375 ms (23 chunki) |

**Gdzie zysk się kończy.** W sesji aplikacji zysk to tylko widoki Nabrzeża (teren, grunt, znaki) i sama lista, bo `walk-grid` przy nowej grze i `city-map` przy `setup` liczą bryły i ulicę wszystkich chunków (krok B2), a z nimi bariery i auta. W przeglądarce zysku nie ma, dopóki engine czyta całe `WORLD_SCENERY` (krok C). Całe miasto liczone przez katalog kosztuje tyle co cała lista (1,3–1,4 s), a potem lista złożona z tych samych części jest gotowa w 1 ms; `worldSceneryId` dla wszystkich widoków 7–9 ms zamiast 2–3 ms (mapa po tożsamości).

**Wzorce.**
- Lazy Load i Virtual Proxy (Fowler, PoEAA): `WORLD_SCENERY` zostaje proxy całej listy, a katalog bierze części per chunk. Różnica: proxy i części dzielą te same obiekty, bo renderer rozpoznaje widok po tożsamości. Proxy nie jest więc osobną kopią, tylko złożeniem części w kolejności listy.
- Spatial Partition (Nystrom, „Game Programming Patterns”): podział po chunkach ADR-0014, a id po kaflach. Różnica: nie ma zapytania przestrzennego w katalogu; wybór chunków w pierścieniach to dalej pętla po wszystkich chunkach w `ScenerySync` (przy całym Lublinie do indeksu, uwaga z commitu 4).
- Unreal World Partition: komórka liczy się, gdy źródło strumieniowania się zbliża, a auta zaparkowane i krótkie listy gry są jak aktorzy ładowani zawsze („non-spatially loaded”). Różnice: jednostką liczenia jest początek kafla do chunka (jak w 8A), a policzony chunk zostaje w pamięci (powód jak w 8A: treść i tak trzymają leniwe wartości `WORLD_CHUNKS`).

**Dług dla C (engine) i dalej.**
- Całe `WORLD_SCENERY` czytają: `patrol-world` (z `worldSceneryId`) i `drone-world`, `fixed-furniture` (tablica `WORLD_FURNITURE` z `worldSceneryId`), `room-sound-map` (`roomEmitters`). `worldSceneryId` liczy przy tym katalog wszystkich chunków.
- `props` wszystkich chunków czytają `far-city`, `signage-plan`, `dressing` i `radio-speakers`.
- Narzędzia (`venue-boards`, `door-walls`, `decal-walls`, `rooms`) i skan glitchy czytają całe miasto celowo; zostają przy `WORLD_SCENERY`.
- Auta zaparkowane liczą się dla całego miasta przy pierwszym chunku (punkt 8, krok z autami per kafel).
- W aplikacji `city-map` i `walk-grid` (B2) dalej czytają bryły i ulicę wszystkich chunków.

**Przy okazji (uwagi weryfikatora #1376, osobny commit):**
- komentarz `START_REACH` podaje zasięg rogów płaszczyzny dalekiej w poziomie: ok. 500 m pieszo przy FOV 100, 537 m w sprincie i 593 m w aucie z pełnym poszerzeniem. Zapas do 700 m to 107 m, a przy gruncie wystającym 96 m poza komórkę ok. 11 m;
- `cell-queue-within.test.ts`: `CellQueue.within` oddaje wiersze atlasu nazw komórek odłożonych dla gry (mutacja M11 z weryfikacji, dotąd zielona, teraz czerwona);
- test 2 w `start-city.test.ts` buduje też całą wodę i grunt przy starcie i przy krawędzi zasięgu (700 m ± 150 m) i sprawdza, że porównanie je obejmuje. Czas testu 3,2 s.

### 4. Zapis
`SAVE_SCHEMA_VERSION` (54) się nie zmienia i nie ma migracji: zapis nie trzyma id bytów ani widoków (patrz Kontekst). Zapis sprzed zmiany wczytuje te same postacie po kluczach, te same drzwi i te same zabrane auta po miejscach. Test: zapis z gałęzi sprzed commitu 7 wczytany po nim daje ten sam `snapshot()` bez pól id. ADR-0114 zakładał migrację; po sprawdzeniu nie jest potrzebna.

### 5. Odpowiedniki per chunk w engine
- `map-city`: budynki, grunt, teren i meble już przychodzą i odchodzą po id (`spawn`, `despawn`, komórki 128 m przebudowywane po `touch`). Do dopilnowania: `despawn` mebli przebudowuje fasady przy nich (`touchNear`), jak robi to `spawn`. Test: dwie kolejności wejść dają ten sam plan komórek; wejście, wyjście i wejście daje plan jak samo wejście.
- `patrol-world` i `drone-world`: zamiast memo z całego `WORLD_SCENERY`, części per chunk (drogi, place, powietrze nad budynkami i meblami) składane z widoków, które renderer trzyma. Plan tras tylko w zasięgu patroli. Id budynków z `viewId`, nie `SCENERY_ID_BASE + i`.
- `room-sound-map`: emitery per chunk z pierścienia bliskiego, `room-scape` dodaje je i zdejmuje przy wejściu i wyjściu.
- `far-city`: zastępniki tylko dla chunków w pierścieniu dalekim, a poza nim pierścienie wież jak dziś. `planFarCity` przestaje czytać `chunk.props` chunków spoza pierścienia. Do sprawdzenia przy commicie 5: `skyline.ts`.

#### Wykonanie (commit 5, część pierwsza, 4.12)
Zrobione: budżet przebudowy komórek z §2, indeks gruntów w `touch`, `despawn` mebli w `map-city` i test połączeń klatki. Reszta punktu 5 i fokus cieni na pasażerze: niżej, z planem.
- **Indeks gruntów.** `MapCells.touch` pyta `MapEntries.groundsWithin` (`BinIndex` nad `SpatialHash` z core, kosze 32 m, jak indeksy budynków i dróg) zamiast przeglądać grunty każdej komórki. Sonda przyjazdu #1349 (start → Nabrzeże, NullEngine): synchronizacja w pierwszej klatce skoku (7970 wywołań portu) 460 → 39 ms. Start (7543 widoków) bez zmian: synchronizacja 1,7–1,9 s przed, 1,6–2,2 s po, flush 7,0–7,8 s przed, 6,9–7,1 s po (2 pary przemiennie, load 3,3–3,7). Na starcie każda komórka jest brudna, a dawna pętla je pomijała; drogi był przegląd czystych komórek po `flush`. Wzorzec: Spatial Partition (Nystrom, „Game Programming Patterns”). Różnica: zapytanie o pudełko, nie o punkt, a pudełka są domknięte.
- **Budżet przebudowy.** `MapCity.flush(slice, from)`:
  - kolejka komórek brudnych od najbliższej `from`, w budżecie czasu `frameSlice` (8 ms albo 10% długości klatki, do 200 ms, stałe wspólne ze `StreetProps`), co najmniej jedna komórka na klatkę;
  - bez budżetu: `clear`, ekran ładowania (`RendererLoading.preparing`), klatka referencyjna i testy, więc start i `prepare` robią to samo co przed zmianą;
  - komórka czekająca zostaje ze starymi siatkami, więc w obrazie nie ma dziur. Wiersze atlasu nazw dla nazw już niewybranych oddaje od razu razem ze swoimi znakami, więc wybrane nazwy zawsze się mieszczą (#1349);
  - `streamCells` nie buduje szczegółu komórki czekającej ze starych ram, a `waiting` liczy komórki czekające (pasek ładowania, `settled`).
  - Pomiar (NullEngine, load 2–3): skok start → Nabrzeże, najdłuższy flush 484 → 116 ms (14 klatek zamiast 4); pierwsze klatki jazdy metrem do doków 563 → 182 ms (22 klatki jazdy zamiast 4); przyjazd 0 wywołań i 0 ms flushu, jak po #1349.
  - Budżetu 8 ms nie da się dotrzymać co do klatki, bo jedna komórka kosztuje 10–190 ms, a grunt to ok. 9/10 tego czasu. Następny krok: budowa komórki jako zadanie wznawiane po kawałkach gruntu, jak `continueNear` w `StreetProps`.
  - Wzorzec: Unreal World Partition, czyli komórki od źródła strumieniowania z limitem czasu na klatkę (`s.LevelStreamingActorsUpdateTimeLimit`). Do tego Update Method i kolejka zdarzeń z „Game Programming Patterns”: brudne komórki to kolejka scalająca powtórzone `touch`, opróżniana co klatkę. Różnice: kolejka ma priorytet odległości, nie FIFO; źródło jest jedno (gracz albo pasażer); gra nigdy nie czeka na kolejkę (Unreal przy `bBlockOnSlowStreaming` czeka), a całość buduje tylko ekran ładowania.
- **Meble.** `despawn` mebli robi `touchNear` na pudełku zapamiętanym przy `spawn`, więc markizy fasad nie zostają wycięte wokół mebli, których już nie ma. Test: dwie kolejności wejść i wyjście z ponownym wejściem dają te same siatki szczegółu, a samo wyjście daje siatki jak bez mebli.
- **Test połączeń klatki** (uwaga weryfikatora #1349). Czysta funkcja `frameFocus(target, ride, eye)` daje `BabylonRenderer.frame` dwa miejsca:
  - `light`: cień i sloty świateł;
  - `place`: nazwy i kolejność budowy komórek, na jeździe peron celu.
  Renderer bierze z niej oba, a test sprawdza je pieszo, za kierownicą, w metrze i bez gracza. Ścigane auto floty (#1347) ma własną funkcję z testem na main (`streetVehicles`, `vehicle-chase.test.ts`, #1352), więc `frameFocus` go nie powtarza. Pełny renderer pod NullEngine odpada, bo `Stage` wymaga `Engine` z płótnem i potoku efektów.
- **Cienie i sloty świateł na pasażerze: niezrobione.** Dwa powody:
  - shader oświetla księżycem wszystko poza kwadratem cienia (`moonShadow`: „Outside the square: lit”), a wagon stoi 2,6 km od miasta. Z kwadratem przy peronie celu dach wagonu przestaje go zasłaniać i wnętrze dostaje księżyc;
  - sloty świateł nic by nie zyskały. `SceneLamps` i inne części rejestrują światła w promieniu od kamery (`LIGHT_REGISTER_REACH`), więc przy peronie nie byłoby czego wybrać, a dwa światła sufitu wagonu (bez priorytetu) straciłyby sloty. Przeskok fokusu ponad 10 m (`SLOT_CUT`) i tak ustawia sloty od razu.
  - Koszt na przyjeździe to jedno przerysowanie statycznych rzucających cień (GPU), nie przebudowa. Gdyby było potrzebne, wagon dostanie tryb „wnętrza bez księżyca” (jak `IndoorFade` W-3), a rejestracja świateł przejdzie z oka na źródło. To zmiana wyglądu wagonu, do decyzji.
- **Wczytanie zapisu z wagonu.** `clear()` zeruje jazdę w rendererze, symulacja parkuje gracza w pierwszym kroku bez `MetroDeparted`, a `MetroController.reset` celowo pokazuje ulicę (G-1048). Do przyjazdu `place` to więc kamera, nie peron. Propozycja bez zmiany `RenderPort`: aplikacja po wczytaniu z `domain.metro.ride` woła `renderer.setMetroRide({ from, to, seconds: reszta })`, tą samą drogą co przy `MetroDeparted` (metoda jest poza `RenderPort`), i przywraca ekran jazdy. To zmiana w app i odwrócenie części G-1048, do decyzji orkiestratora.
- **Do następnych commitów punktu 5:**
  - `patrol-world` i `drone-world` razem z commitem 6, bo zmieniają id widoków;
  - `room-sound-map` jako emitery per chunk z pierścienia bliskiego;
  - `far-city` jako zastępniki tylko w pierścieniu dalekim;
  - `skyline.ts` nie czyta widoków, tylko `MEGA_SITES` i tablicę układu. `skyline-landmarks` szuka budynków zamku po id w `LUBLIN_CHUNKS` wszystkich chunków; przy całym Lublinie wystarczy chunk pod punktem.

#### Wykonanie (C1, 5.12)
Czterej czytelnicy całego `WORLD_SCENERY` w engine z punktu 5 czytają chunki w pierścieniach. Kod:
- `renderer/scenery-held.ts`: `sceneryIndex` (id widoku → chunk, pierścień i numer, z zakresów `viewId` kafla) i `HeldScenery` (chunki × pierścienie, które trzyma miasto mapy; `MapCitySlot.spawn` i `despawn`);
- `renderer/drones/lane-planner.ts` i `plan-steps.ts`: trasy dronów i patroli jako zadanie w krokach;
- `renderer/mapcity/fixed-furniture.ts`: `chunkedFurniture`;
- `audio/room-emitter-ring.ts`: `chunkEmitters`, a `room-sound-map.ts` ma czyste `roomEmittersOf(views)`.

**Kto czytał całe miasto (main 3151d853).**

| czytelnik | kiedy (przeglądarka, load 1,2) | przeglądarka | node, z gotową listą |
|---|---|---|---|
| `RoomScape` (`roomEmitters`) | przy rozruchu, 1,9 s po starcie strony; buduje całą listę | 833 ms lista + 4 ms emitery | lista na zimno 1422 ms, emitery 6 ms |
| `WORLD_FURNITURE` (tablica w kolejności, `worldSceneryId`) | pierwsza bariera, 2,3 s | 7 ms | 8 ms (`worldSceneryId` 2 ms) |
| `cityDroneWorld` + plan dronów | pierwsza klatka ekranu tytułowego z miastem mapy, ok. 8,0 s, w jednej klatce | 20 + 35 ms | 52 + 67 ms |
| `cityPatrolWorld` + plan patroli | ta sama klatka | 185 + 37 ms | 303 + 92 ms (z nawierzchnią 50 ms) |

Ekran ładowania i pierwsza klatka gry nie czytały nic z tej listy: wszystko działo się przy rozruchu i w jednej klatce tytułu (ok. 280 ms).

**Jak działa.**
- **Trasy.** `LanePlanner` planuje z chunków, które trzyma renderer: drony kanionu nad chunkami pierścienia dalekiego (budynki, nawierzchnie, osie ulic), patrole nad ulicami pieszymi pierścienia bliskiego, wśród budynków dalekiego i mebli bliskiego. Id budynków z `viewId` katalogu zamiast `worldSceneryId`. Gdy chunk × pierścień wchodzi albo wychodzi, plan liczy się od nowa jako generator z `yield` co 256 widoków, po każdym budynku z ramą i po każdej osi, w plasterku klatki `frameSlice` (`RendererLoading.cityBuild().slice`: nieskończony za ekranem ładowania, w klatce referencyjnej i w grze krokowanej). Do końca stary plan lata dalej, co najmniej jeden krok na klatkę. Kanion zostaje, gdy zmienia się tylko pierścień bliski. Ostatni plan jest pamiętany po zbiorze chunków: nowa gra czyści renderer i pierwsza synchronizacja trzyma te same chunki, więc planu nie liczy się drugi raz za ekranem ładowania.
- **Meble barier.** Blok ma meble, gdy którykolwiek widok miasta kładzie tam kawałek inny niż bariera; pytane są tylko chunki, których granice poszerzone o `PIECE_REACH` (256 m) dotykają bloku. Do C1 obowiązywało „widok przed nim w całej liście”. Dla wszystkich 3473 barier miasta obie reguły dają ten sam blok (sonda), a nowa nie potrzebuje kolejności całej listy. Najdalszy kawałek leży 196 m za swoim chunkiem (detal pokoju w `podzamcze-1-1`); test pilnuje, żeby był w `PIECE_REACH`.
- **Emitery pokoi.** Emitery chunków pierścienia bliskiego wokół słuchacza, z histerezą pierścienia, każdy chunk liczony raz, w kolejności tabeli. Pokój słychać najdalej 16 m, a dźwięki pokoi buduje się w 18 m od niego, daleko wewnątrz pierścienia (najdalszy emiter 4,3 m za chunkiem), więc mieszanka jest ta sama co z całego miasta.
- **Całe miasto celowo.** `cityPatrolWorld` zostaje dla skanu glitchy (`drone-pieces`, `pool-paving`, `scan-makers`), który sprawdza wszystkie trasy miasta naraz. `cityDroneWorld` i `roomEmitters` usunięte.

**Równość.** Na starcie pierścień daleki ma 19 chunków (bez czterech chunków Nabrzeża), a bliski 16. Plan z nich jest równy planowi z całego miasta: 33 trasy dronów i 11 patroli, bo chunki Nabrzeża nie mają osi patroli ani dronów w zasięgu. Kolejność widoków (po id, po chunku) nie zmienia tras. Skróty dwunastu struktur E1b (sonda `skala-e2t-digest`): main i gałąź identyczne.

**Testy** (każdy plik poniżej 5 s lokalnie):
- `lane-planner.test.ts` (5): start równy całemu miastu przyciętemu do pierścieni i całemu miastu; START → Nabrzeże → START z dwoma wejściami na synchronizację i plasterkiem 1 ms: plan równy przycięciu na Nabrzeżu i startowi po powrocie; plasterki z fałszywym zegarem (stary plan lata, ponad 10 klatek, drony zostają przy zmianie samego pierścienia bliskiego, wynik równy planowi naraz); pusty zbiór; pamięć planu po nowej grze;
- `scenery-per-chunk.test.ts` (2): we własnym grafie modułów synchronizacja na START, bariery, trasy i emitery nie budują `WORLD_SCENERY` (`lazyFilled` false); katalog liczący odczyty: engine czyta dokładnie te chunki co synchronizacja, bez Nabrzeża;
- `barrier-blocks-fixed.test.ts` (4) i `room-audio.test.ts` (nowy blok): meble i emitery z pierścieni równe całemu miastu na START, Nabrzeżu i po powrocie; histereza; widok spoza katalogu zostaje przy blokach trzymanych.

**Sondy mutacyjne:** 12, wszystkie czerwone: meble bez sprawdzenia tożsamości widoku, tylko z własnego chunka, z barierami jako meblami, ze wszystkich chunków; emitery bez histerezy i ze wszystkich chunków; plan bez przeplanowania, kanion mimo zmiany pierścienia dalekiego, osie patroli z pierścienia dalekiego, bez pamięci planu, bez widoków dalekich, całe zadanie w jednej klatce mimo plasterka.

**Przebieg i wygląd.** Symulacja się nie zmienia: złoty hash podłogi, test dwóch równych przebiegów Lublina i `hashes:check` zgodne, skan glitchy bez zmian (`scan:diff`: 4801 → 4801). Trasy na starcie są te same co na main, więc migawki `npr-perf` nie puszczałem (patrol i dron w kadrze leciałyby po tych samych trasach).

**Pomiar** (origin/main 3151d853 i gałąź; przeglądarka: SwiftShader, sonda startu jak w B1, 3 pary przeplatane, para 1 gałęzi przy load 20 przez cudzy proces, więc mediany z par 2 i 3 osobno; node: `pnpm bench:ab`, pary przeplatane, każdy przebieg w osobnym procesie):

| | main | C1 |
|---|---|---|
| lista całego miasta przy rozruchu strony | 833 ms (1,9 s po starcie) | nie powstaje (`lazyFilled` false po planie tras) |
| trasy dronów i patroli w przeglądarce | 277 ms w jednej klatce tytułu | 267 ms w 3 klatkach tytułu, najdłuższa 200 ms (plasterek 111 ms, jeden krok go przekracza) |
| emitery pokoi w przeglądarce | 4 ms przy rozruchu, z całej listy | 3 ms po nowej grze, przed ekranem ładowania: 16 chunków, 55 emiterów (całe miasto 66) |
| ekran ładowania, pary 2 i 3 (load 1,3–2,3) | 10 932 i 10 970 ms | 11 080 i 11 423 ms (+1,4% i +4,1%; rozrzut samego main 10 932–11 649 ms) |
| etap `city`, pary 2 i 3 | 8090 i 8188 ms | 8337 i 8577 ms |
| etap `shaders`, pary 2 i 3 | 2840 i 2780 ms | 2741 i 2841 ms |
| najdłuższa klatka w 6 s po ekranie ładowania (3 pary) | 1817–2017 ms | 1900–2267 ms |
| czytelnicy engine po pierwszej synchronizacji na START (node, 8 par, load 3,4–6,0) | mediana 842 ms (synchronizacja z meblami 1533 ms) | 748 ms (1404 ms); cały test −5,8% w parach, połowa par −9,5…−0,8% |
| heap po czytelnikach engine (node) | 211,2 MB | 205,5 MB |
| sesja aplikacji: `setup`, nowa gra, pierwsza klatka (6 par, load 2,1–3,3; fałszywy port, bez engine) | mediana 5128 ms | 5010 ms (−3,8% w parach, połowa par −8,3…+0,4%: kontrola, bez zmiany) |
| heap sesji aplikacji | 230,8–230,9 MB | 230,4 MB |

Kroki planu w node (597 kroków na starcie, razem 543 ms na zimno i 392 ms na ciepło): najdłuższy na ciepło 16 ms (początek świata patroli i na końcu liny słupów z `PatrolAir`; to plan startu: przy zmianie pierścienia bliskiego weryfikator zmierzył 17–36 ms, a pomiar C2 na main 18–39 ms, podział niżej w „Wykonanie (C2)”), na zimno 65 ms (jednorazowe leniwe liczenie przy pierwszym planie). Budżetu 8 ms nie dotrzymuje pojedynczy krok, jak komórka w `MapCity.flush`; następny krok to liny i `PatrolAir` w kawałkach. Ekran ładowania nie planuje tras drugi raz (pamięć planu), a różnica +1–4% mieści się w rozrzucie main; node nie pokazuje spowolnienia synchronizacji z meblami. Rozruch strony (`waitForGame`) bez mierzalnej zmiany mimo braku listy: mediany 28,1 s na main i 28,7 s na gałęzi przy rozrzucie 25–31 s.

**Wzorce.**
- Unreal World Partition: komórki wokół źródła strumieniowania z limitem czasu na klatkę. Różnica: trasy nie są dzielone na komórki, bo trasa biegnie ulicą przez kilka chunków; zadanie planuje więc od nowa trasy wszystkich trzymanych chunków, a części per chunk (budynki i nawierzchnie dronów) pamięta.
- Spatial Partition (Nystrom, „Game Programming Patterns”): chunki jako podział przestrzeni dla mebli i emiterów. Różnica: zapytanie o blok to pętla po 23 chunkach z porównaniem granic, nie indeks; przy całym Lublinie do indeksu (jak w `ScenerySync`).
- Update Method z podziałem czasu (Nystrom): zadanie w krokach, jak `MapCity.flush` i `StreetProps`. Różnica: kroki są generatorem, a nie kolejką komórek, i stary wynik zostaje do końca nowego (podwójne buforowanie wyniku).
- Lazy Load (Fowler, PoEAA): mapa ulic Lublina dla osi tras i części chunków liczone przy pierwszym użyciu. Różnica: policzone części zostają w pamięci, jak chunki katalogu (A2).

**Ryzyka.**
- Flota patroli bierze 10 najdłuższych tras z planu. Na starcie plan to całe miasto, więc flota jest ta sama; w innym miejscu najdłuższe trasy wśród trzymanych chunków mogą wybrać inną ulicę niż main (dziś poza startem patroli nie widać: na Nabrzeżu nie ma osi).
- Podgląd `lublin-preview` daje widokom własne id spoza kafli, więc `HeldScenery` ich nie trzyma i nad podglądem nie latają drony ani patrole (na main latały nad całym miastem).
- Przy przejściu pierścienia dalekiego plan dronów liczy się kilka klatek; drony na trasach, które zostają, lecą dalej, nowe trasy dostają drony po skończeniu planu.

**Dług dla C2 i B2.**
- C2: `far-city`, `signage-plan`, `dressing`, `radio-speakers` czytają `props` wszystkich chunków.
- B2: `city-map` przy `setup` i `walk-grid` przy nowej grze czytają bryły i ulicę wszystkich chunków.
- `worldSceneryId` zostaje dla narzędzi i skanu; engine w grze go nie czyta.
- Auta per kafel (punkt 8).

#### Wykonanie (C2, 5.12)
Czytelnicy `props` wszystkich chunków w engine (dług C1: zastępniki, znaki, wystrój, głośniki radia) i budynki zamku na panoramie czytają chunki w pierścieniach albo pod punktem, a kroki planu tras mieszczą się w budżecie 8 ms. Kod:
- `renderer/held-table.ts`: `heldTable(table, held, tier)` daje chunki tabeli gry (`WORLD_CHUNKS`) w pierścieniu, który trzyma miasto mapy (`HeldScenery`), gdy zmienia się `version`; chunk spoza kafli (hala W-3, Trasa Podziemna) idzie z chunkiem katalogu pod swoim środkiem;
- `renderer/signage-plan.ts` i `signage.ts`: `chunkSignage` (część chunka z kontekstem w `SIGN_REACH`) i `Signage.show(ids)`;
- `renderer/far-city.ts`: `standInsOf` i `FarCity.setRing(ids)`, piąta siatka `far-stand-ins`;
- `renderer/dressing.ts`: `chunkOf` wśród chunków wokół punktu (`PLACED_IN`);
- `audio/radio-speakers.ts`: `chunkSpeakers` z pierścienia bliskiego wokół słuchacza; `audio/near-ring.ts` wspólny z emiterami pokoi;
- `renderer/mapcity/skyline-landmarks.ts`: `mapBuilding(id, at)` w chunkach pod punktem;
- `renderer/drones/*`: kroki planu tras w kawałkach.

**Kto czytał całe miasto (main 225377d3).** Tabela gry ma 25 chunków i 1515 rekwizytów; `props` są leniwe (E1b), więc pierwszy czytelnik płaci za bryły Lublina.

| czytelnik | kiedy (przeglądarka) | przeglądarka | node |
|---|---|---|---|
| `Signage` (`planSignage`) | konstrukcja renderera, 1,3–1,6 s po starcie strony; pierwszy czytelnik | 59–81 ms (z tego 28–47 ms leniwe bryły 23 chunków) | konstrukcja renderera 121–142 ms, z tego `props` na zimno 35–56 ms, plan 1,5–2,6 ms |
| `WorldDressing` (mapa miejsce → chunk) | ta sama konstrukcja | 2–6 ms | 0,8–1 ms |
| `RadioPlayer` (`radioSpeakers`) | konstrukcja `SynthAudio`, ok. 1,4 s | 1 ms | 0,5 ms |
| `FarCity` (`planFarCity`, zastępniki 16 chunków z miejscem) | w grze nic: `farCity: false`, tabela pusta | 5 ms (pusta) | 52–57 ms na całej tabeli, prawie wszystko pierścienie wież z granic |
| `skyline-landmarks` (budynki zamku po id) | import modułu | poniżej 1 ms | 0,2 ms |
| `city-map` (B2) | `setup` sesji, ok. 2,2 s | 1–3 ms (`props` już policzone) | – |
| `walk-grid` (B2) | nowa gra przy rozruchu, ok. 3,2 s | 53–64 ms (ulica i pokoje wszystkich chunków) | – |

**Jak działa.**
- **Znaki ulic.** Część chunka liczona przy pierwszym pytaniu i pamiętana. Kontekst to chunki w `SIGN_REACH` = 2 · `BLOCK_REACH` + 10 = 100 m od granic chunka: front jest otwarty, gdy żaden blok nie stoi w 10 m, znak trzyma 1,5 m od neonu (najwyżej 4 m szerokości), a blok sięga najwyżej 45 m od środka (test na każdym bloku), który leży w granicach swojego chunka (test na każdym rekwizycie). Budynek wpisany na szwie w dwa chunki podpisuje pierwszy z nich w tabeli, jak w planie całości. `Signage.show(ids)` składa siatkę z części chunków pokazanych w kolejności tabeli, gdy się zmieniają; renderer podaje mu pierścień daleki w każdej klatce, w której zmienia się `HeldScenery.version`.
- **Zastępniki dalekiego miasta.** Plan świata (wypełniacze i pierścienie wież) liczy się z samych granic tabeli jak dotąd; zastępniki chunków z miejscem rysuje osobna siatka tylko dla chunków pierścienia dalekiego, część chunka pamiętana. Kosztuje to jedno wywołanie rysowania więcej, gdy pierścień ma zastępnik; w grze FarCity jest wyłączone.
- **Wystrój.** Chunk rekwizytu to pierwszy chunk tabeli, który kładzie rekwizyt w tym miejscu. Pytane są tylko chunki, których granice poszerzone o 5 cm obejmują punkt; zbiór miejsc chunka liczy się przy pierwszym pytaniu.
- **Radio.** Głośniki chunków pierścienia bliskiego wokół słuchacza (histereza 700/764 m) i głośniki scen. Głośnik słychać najdalej 24 m, daleko wewnątrz pierścienia, więc stacja jest ta sama co z całego miasta.
- **Zamek na panoramie.** Trzy budynki szukane w chunkach pod punktami ich planu.
- **Całe miasto celowo:** `planSignage`, `signageParts`, `radioSpeakers` i `planFarCity` na całej tabeli zostają dla testów i narzędzi (porównanie z całością); gra ich nie woła.

**Kroki planu tras (dług C1).** Weryfikator C1 zmierzył kroki `LanePlanner` 17–36 ms przy zmianie pierścienia bliskiego. Podzielone: zapytania tras i patroli (kubełki dróg, domów, pięter, punktów) co 512 wpisów, sklejanie osi co 2048 par (para odrzucana od razu, gdy żaden koniec nie leży bliżej niż `JOIN`), próbki co 8 punktów, `new PatrolAir` (8–14 ms) jako kroki kubełków pryzm i słupów, grunty i bruk patroli po 128 widoków, meble co 64 elementy, przerwa przed każdym przęsłem budynku. Plan ten sam (skrót tras w czterech miejscach równy main). Pomiar w node (pięć scen: B {1011, −17}, C {616, −44}, start, B i C po zapomnieniu planu; 3 pary przeplatane, load 2,5–5,4):

| | main | C2 |
|---|---|---|
| najdłuższy krok | 18–39 ms | 4,7–7,9 ms |
| kroków ponad 8 ms na scenę | 3–15 | 0 (przy niskim obciążeniu; weryfikator przy load 4–6: 0–5, prawie wszystkie to pauzy GC, kroków samej pracy ponad 8 ms 0–2, najdłuższy ok. 12 ms) |
| p99 | 3,4–16,7 ms | 1,5–2,6 ms |
| kroków na scenę | 520–584 | 1337–1825 |
| razem na scenę | 196–535 ms | 223–397 ms |

Najdłuższy pozostały krok to rama fasady jednego budynku (`facadeFrame`, 4–14 ms przy obciążonej maszynie), której nie da się podzielić bez przebudowy `mapcity`; w pomiarze przy niskim obciążeniu mieści się w 8 ms.

**Równość i testy** (każdy plik poniżej 5 s lokalnie):
- `signage-chunks.test.ts` (4): rynek z podłogi testowej pocięty na 3 × 3 chunki (dwie kopie 400 m od siebie, rekwizyty w 5 m od szwu w obu chunkach, `fixtures/split-market.ts`): części równe częściom planu całości w trzech kolejnościach pytań; siatka przy wejściu, wyjściu i ponownym wejściu równa przycięciu planu całości;
- `far-city.test.ts`: zastępniki pierścienia równe dawnym z całej tabeli przyciętym, trzy kolejności, sześć pierścieni; jedna siatka zastępników przy wejściu, wyjściu i ponownym wejściu;
- `dressing.test.ts`: `chunkOf` każdego rekwizytu miasta i pociętego rynku równe dawnej mapie; konstruktor nie czyta `props`;
- `radio-chunks.test.ts` (2): mieszanka z pierścienia równa mieszance z całego miasta w siatce co 60 m i 22 m od każdego głośnika, marszem i skokami; odczyty tylko w promieniu pierścienia; powrót z Nabrzeża daje te same głośniki;
- `scenery-reads.test.ts` (2): `heldTable` z chunkami spoza kafli; renderer z tabelą liczącą odczyty nie czyta `props` przy konstrukcji, po starcie i po skoku na Nabrzeże tylko chunki w `SIGN_REACH` od pierścienia dalekiego (z halą W-3);
- `skyline-landmarks.test.ts`, `plan-steps.test.ts` (kroki i sklejanie osi równe dawnemu na pięciu ziarnach).

**Sondy mutacyjne:** 18, wszystkie czerwone: znaki z kontekstem tylko własnego chunka, bez budynków wcześniejszych chunków, siatka bez zdejmowania chunków, które wyszły; zastępniki bez filtra pierścienia, `setRing` bez usunięcia starej siatki; wystrój bez sprawdzenia miejsca, odczyt całej tabeli w konstruktorze; głośniki ze wszystkich chunków, bez głośników scen, pierścień tylko z chunka pod słuchaczem; renderer bez podania pierścienia, `heldTable` bez chunków spoza kafli, odczyt całej tabeli przy konstrukcji; zamek ze wszystkich chunków; sklejanie osi z dwiema parami końców, `eachSteps` bez przerw; m11 i m12 weryfikatora C1 (`MapCitySlot.despawn` bez zwolnienia `HeldScenery`, `DroneViews` bez planera) w nowym teście okablowania przez cały renderer (`lane-wiring.test.ts`).

**Przebieg i wygląd.** Symulacja się nie zmienia: złoty hash podłogi, test dwóch równych przebiegów Lublina i `hashes:check` zgodne, skróty dwunastu struktur E1b (`skala-e2t-digest`) równe main, skan glitchy bez zmian (`scan:diff` 225377d3 → gałąź: 4801 → 4801). Migawka `npr-perf` bez zmiany, cały `npr-perf.spec.ts` zielony (14/14: budżety, P-2, telefon). Znaki w Lublinie mają 0 wierzchołków, a daleki plan miasta jest w grze wyłączony, więc obraz się nie zmienia. Zrzuty panoramy na starcie i na Nabrzeżu, z ziemi i z 45 m, w czterech kierunkach, różnią się od main tylko ruchem postaci: najwyżej 3911 z 921 600 pikseli różni się o ponad 40/255, w kadrze z przechodniem.

**Pomiar.** Main 225377d3 i gałąź, oba buildy z instrumentacją (linie `C2T`). Przeglądarka: SwiftShader, sonda startu jak w B1 i C1, 4 pary przeplatane, load 1,4–5,3. Node: osobny proces na przebieg, 3 pary przeplatane, load 0,4–1,2.

| | main | C2 |
|---|---|---|
| konstrukcja `Signage` w przeglądarce | 59–81 ms (pierwszy czytelnik brył) | 21–27 ms (atlas i materiał; żadnych `props`) |
| pierwszy odczyt brył Lublina w przeglądarce | konstrukcja renderera, 23 chunki, 28–47 ms | pierwsza aktualizacja słuchacza radia w konstruktorze `SoundscapeClock` (`new SynthAudio` na poziomie modułu `main.tsx`, przed pierwszą klatką): 16 chunków pierścienia bliskiego, 36–86 ms w długim zadaniu rozruchu; reszta (7 chunków) w `city-map` przy `setup` (po B2 w synchronizacji scenerii) |
| `Signage.show` | – | 20 chunków w 2–3 ms na ekranie tytułowym, 0 ms po nowej grze (części pamiętane), 3–7 chunków w 0–4 ms po skoku na Nabrzeże |
| konstrukcja renderera w node (NullEngine, zimne `props`) | 121–142 ms, czyta 25 chunków | 74–88 ms, czyta 0 chunków |
| ekran ładowania | 11 211, 12 315, 13 687, 13 901 ms | 11 840, 12 048, 12 804, 13 561 ms (zmiana w parach −12…+6%, mediana +0,8%: bez zmiany) |
| etap `city` | 8345–10 449 ms | 8779–9696 ms |
| rozruch strony (`waitForGame`) | 28,5–33,3 s | 28,2–40,3 s (40,3 s przy load 4,6; bez mierzalnej zmiany) |
| `pnpm bench:ab` (node, renderer i pierwsza synchronizacja na START) | 2122 ms (mediana z 8 par, load 1,9–2,9); konstrukcja 120–159 ms, czyta 25 chunków | 1923 ms, −10,6% w parach (połowa par −13,8…−1,6%); konstrukcja 73–80 ms, po synchronizacji czyta 7 chunków |

Na dzisiejszej mapie zysk w przeglądarce jest zerowy: pierścień bliski na starcie trzyma 16 z 23 chunków mapy, a `city-map` (B2) i tak czyta `props` wszystkich chunków przy `setup`, więc koszt leniwych brył przeszedł z konstrukcji renderera na radio i `city-map`. Engine nie czyta już jednak niczego spoza pierścieni, więc przy większym Lublinie jego koszt rośnie z pierścieniami, nie z miastem.

**Wzorce.**
- Unreal World Partition i HLOD: części per chunk wokół źródła strumieniowania. Różnice: zastępnik (HLOD) rysuje się tylko w pierścieniu dalekim, nie dla każdej komórki świata, a dalej stoją pierścienie wież z granic tabeli; znaki nie mają uproszczonej wersji, bo są tanie.
- LOD (Luebke i in., „Level of Detail for 3D Graphics”): dwa poziomy, chunk w mieście mapy albo zastępnik i pierścienie. Różnica: wybór poziomu dziedziczy pierścienie `ScenerySync`, nie liczy błędu ekranowego.
- Spatial Partition (Nystrom, „Game Programming Patterns”): sąsiedzi chunka dla znaków, chunki wokół punktu dla wystroju, pierścień wokół słuchacza dla radia. Różnica: pętla po 25 chunkach z porównaniem granic, nie indeks; przy całym Lublinie do indeksu jak w `ScenerySync`.
- Update Method z podziałem czasu (Nystrom): kroki planu tras. Różnica jak w C1: generator, stary wynik do końca nowego.
- Lazy Load (Fowler, PoEAA): części chunków liczone przy pierwszym użyciu i pamiętane, jak chunki katalogu (A2).

**Ryzyka i dług dla B2.**
- **Koszt radia przy rozruchu.** Pierwsza aktualizacja słuchacza (`radio.updateListener(DEFAULT_POSE)`) liczy głośniki pierścienia bliskiego w konstruktorze `SoundscapeClock`, czyli w `new SynthAudio(...)` na poziomie modułu `main.tsx`, synchronicznie przed pierwszą klatką (36–86 ms przy zimnych bryłach; na main ten koszt był w konstruktorze renderera, też przed pierwszą klatką). To część długiego zadania rozruchu, nie klatka ekranu tytułowego (poprawka po weryfikacji #1383). Po wejściu nowych chunków w grze głośniki nowych chunków liczą się w klatce aktualizacji słuchacza. Jeśli ta klatka okaże się widoczna: liczyć głośniki w budżecie klatki albo rozgrzać je za ekranem ładowania.
- **Siatka znaków składana od nowa** przy każdej zmianie pierścienia dalekiego (dziś 0–4 ms, bo Lublin nie ma znaków z bloków). Przy wielu chunkach z blokami gry: siatka per chunk albo budżet.
- **Sąsiedzi znaków** sięgają 100 m poza pierścień daleki (`SIGN_REACH`); test pilnuje, że nie dalej.
- **Znaki po B2** (uwaga weryfikatora #1383). Do B2 `city-map` liczył przy `setup` `props` wszystkich chunków, więc `Signage.show` w grze dostawał bryły gotowe. Po B2 bryły chunka liczą się przy pierwszym odczycie także w klatce `Signage.show`. Chunki pierścienia dalekiego liczy przed nim synchronizacja scenerii (te same leniwe bryły budynków `mapBuildings`, chunk w obu pierścieniach naraz, A2), więc `Signage.show` dolicza w klatce tylko sąsiadów w `SIGN_REACH` spoza pierścienia: 0 na starcie i przy Rynku, 1 albo 2 chunki Nabrzeża przy wschodniej krawędzi Podzamcza (node: zimne `props` chunka 0,1–3,4 ms, chunka Nabrzeża 0,1 ms). Budżetu klatki to nie wymaga: to mniej niż wejście samego chunka do scenerii w tej samej klatce. Przy całym Lublinie (B3) sąsiedzi spoza pierścienia mogą być gęsto zabudowani; wtedy liczyć ich bryły w budżecie klatki albo brać kontekst znaków tylko z chunków już trzymanych.
- **Daleki plan miasta**, gdy włączony (poza grą): jedno wywołanie rysowania więcej na zastępniki.
- **Dług B2:** `city-map` przy `setup` czyta `props` wszystkich chunków (1–13 ms przy gotowych bryłach, a 7 chunków spoza pierścienia bliskiego liczy na zimno), `walk-grid` przy nowej grze ulicę i pokoje wszystkich chunków (53–66 ms). Dopóki zostają, rozruch czyta całe miasto i zysk C2 widać tylko w engine. Do tego `worldSceneryId` dla narzędzi i auta per kafel (punkt 8), jak po C1. Zrobione w B2 (niżej).

#### Wykonanie (B2, 5.12)
Mapa miasta i siatka marszu GPS nie czytają już brył, ulicy ani pokoi wszystkich chunków. Kod: `gamePropsOf` w `content/world-map.ts` (sim), `city-map.ts`, `gps/walk-grid.ts` (stałe, rasteryzacja w oknie komórek), `gps/walk-paint.ts` (warstwy), `gps/walk-pages.ts` (strony, `cityWalkGrid`, `buildWalkGrid`).

**Kto czytał całe miasto (main 6df1172b).** Sonda w node: sesja aplikacji z fałszywym portem, odczyty `props`, `street` i `rooms` chunków tabeli.
- `buildCityMap` w konstruktorze `GameSession` (`setup`) czytał `props` wszystkich 23 chunków mapy, czyli liczył bryły budynków mapy całego miasta. W przeglądarce kosztowało to 1–13 ms przy gotowych bryłach (C2), a 7 chunków spoza pierścienia bliskiego liczyło się tu na zimno. Sam `buildCityMap` przy gotowych bryłach trwa 6 ms.
- `cityWalkGrid` przy pierwszej trasie GPS, czyli w `newGame` (cel pierwszego kroku zadania), czytał `props`, `street` i `rooms` wszystkich 25 chunków: meble, bariery i auta zaparkowane całego miasta. Malowanie całej siatki (1450 × 530 komórek po 2 m) trwa 130–210 ms przy gotowej treści, a z liczeniem treści na zimno ok. 1,75 s (node). W przeglądarce B1 zmierzył 176 ms, a C2 53–64 ms.
- Bez nich `setup` czyta treść tylko chunka startu (`Simulation.create`). Nowa gra też tylko jego, bo sceneria bierze bryły przez katalog per chunk (A2).

**Czego gracz potrzebuje z całego miasta.**
- Minimapa i karta mapy pokazują całe miasto od startu (`MapVm` wysłany raz). Warstwa gry mapy (`buildDistrictMap`: bloki, pomosty, schody, windy, woda) bierze tylko widoki `block` i `water`. Budynki mapy to widoki `building` (Arkady: `street-props` bez elementów), a mapa rysuje je z obrysów danych mapy (`cityBuildings`). Z brył mapa nie bierze więc nic.
- Trasa GPS prowadzi do celu w dowolnym miejscu miasta, także poza pierścieniami: znacznik gracza z karty mapy, postać kroku zadania, obszar zlecenia. Do doków nie ma drogi pieszo (luka T-022; metro, ADR-0106 etap 2). Wyszukiwanie zalewa wtedy całą stronę rzeki ze startem, do limitu `MAX_EXPANDED`.

**Jak działa.**
- **Mapa.** `gamePropsOf(chunk)` daje rekwizyty gry chunka: jedno przejście po `GAME_PROPS` (lista modułu, bez treści chunków), pogrupowane chunkiem mapy. W-3 i Trasa Podziemna dają swoje. `props` chunka to teraz budynki mapy i ta lista, te same obiekty w tej samej kolejności. `buildCityMap` bierze `gamePropsOf` zamiast `props`. Mapa nie potrzebuje leniwej funkcji „całe miasto”: dane mapy (obrysy, nawierzchnie, nazwy) to tablice importu, a rekwizyty gry są w module.
- **Siatka marszu stronami.** Rozmiar siatki wynika z samych granic chunków. Strona ma 64 × 64 komórek (128 m, jak komórka miasta mapy). `WalkGrid.need(c, r)` maluje stronę komórki, a gdy komórka leży na brzegu strony, także strony sąsiednie, czyli każdą komórkę o krok od niej. A* woła `need` raz na rozwiniętą komórkę, a `nearestOpen` i `clearLine` dla każdej czytanej.
- **Malowanie strony.** Warstwy idą w kolejności dawnego malowania całości: płyty chunków, nawierzchnie, bariery i bramy w nich, ulice i ścieżki, budynki, bryły gry, wykopy, na końcu przejścia pod budynkami. Strona bierze je z chunków, których granice poszerzone o `PAINT_REACH` (64 m) sięgają strony, i pisze tylko w swoich komórkach. Każda komórka dostaje więc te same zapisy w tej samej kolejności co przy malowaniu całości, w każdej kolejności stron. Części brył chunka (`propEntity`, grunt pod częścią) liczą się raz, przy pierwszej stronie, która ich potrzebuje, i zostają w pamięci. `buildWalkGrid` maluje całość tym samym kodem (testy).
- **Zasięg.** Nawierzchnie, ulice, ścieżki i bariery leżą w granicach swojego chunka (0 m). Przejście pod budynkiem sięga 22 m poza chunk, budynek na szwie 35,6 m, wejście metra 15 m. Test pilnuje, żeby zasięg z promieniem ciała i komórką mieścił się w 64 m.

**Wynik dla gracza bez zmian.** Sonda main 6df1172b i gałęzi, node:
- skrót całej siatki równy (wszystkie strony pomalowane na gałęzi);
- 155 tras identycznych co do punktu: od startu do wszystkich postaci z interakcją, miejsc zleceń, stacji metra, dziedzińca zamku, Podzamcza, rogów mapy, Nabrzeża i 16 losowych punktów, oraz trzy trasy spoza startu. 35 z nich nie ma drogi pieszo (Nabrzeże i wyspy) na main i na gałęzi;
- warstwa gry mapy w sesji równa warstwie z `props` całego miasta.

Nowa gra z pierwszą trasą maluje 2 strony i czyta bryły 6 chunków pierścienia bliskiego (main: 25 chunków). Trasy z testów: do Ume 2 strony i 6 chunków, do miejsca zlecenia 3 i 6, do dziedzińca zamku 28 i 17, do dalekiego rogu Podzamcza 42 i 20, do rogu południowo-zachodniego 14 i 8, do doków (bez drogi) 66 stron i 22 chunki. Wszystkich stron jest 207.

**Testy** (każdy przypadek poniżej 1 s; plik `walk-pages` z malowaniem całości na zimno ok. 2,5 s):
- `walk-pages.test.ts` (10): strony w trzech kolejnościach równe siatce malowanej w całości; dane mapy i bryły każdego chunka w `PAINT_REACH`; trasy do pięciu celów równe trasom po całości, z odczytami brył tylko chunków wokół malowanych stron i z limitem stron; żadna komórka nie jest czytana przed pomalowaniem swojej strony (pośrednik na tablicy kosztów); przejścia pod budynkami otwarte (malowane na końcu); brak drogi do doków jak po całości;
- `city-reads-session.test.ts` (3): `setup` czyta treść tylko chunka startu, nowa gra z pierwszą trasą tylko chunki pierścienia bliskiego; warstwa gry mapy równa warstwie z `props` całego miasta; trasy do znaczników w dalekim rogu Podzamcza, w rogu mapy i na dziedzińcu zamku równe trackerowi nad siatką malowaną w całości, a do doków brak trasy;
- `game-props-of.test.ts` (sim, 2): lista to koniec `props` każdego chunka, przed nią tylko budynki mapy, żaden nie jest blokiem ani wodą, każdy rekwizyt w jednym chunku; `gamePropsOf` nie czyta treści chunków;
- `gps-route.test.ts` czyta komórki siatki miasta przez `costOf` (maluje stronę).

Z `city-map.ts` z main pada test odczytów sesji (`setup` czyta 23 chunki zamiast 1); nowe moduły siatki nie istnieją na main.

**Sondy mutacyjne:** 15, z czego 14 czerwonych:
- mapa z `props` wszystkich chunków (jak main);
- siatka malująca wszystkie strony przy pierwszym pytaniu;
- `need` bez stron sąsiednich na brzegu strony;
- `PAINT_REACH` 0;
- bryły ze wszystkich chunków bez filtra strony;
- `fillPolygon` bez przycięcia wierszy do okna;
- `tracePolyline` bez przycięcia do okna (jak `cellAt` main);
- A* bez `need`, `nearestOpen` bez `need`;
- budynki filtrowane bez marginesu;
- przejścia przed budynkami zamiast na końcu;
- `gamePropsOf` z rekwizytami W-3 także w chunku mapy;
- `gamePropsOf` z `props` chunka;
- `WorldDressing.chunkOf` bez sprawdzenia granic (r3 weryfikatora #1383, nowy przypadek w `dressing.test.ts`).

Zielona: `clearLine` bez `need`. Linie między narożnikami trasy leżą na stronach, które wyszukiwanie już pomalowało, we wszystkich 155 trasach sondy. `need` zostaje jako zabezpieczenie, bo tego nie gwarantuje nic poza danymi.

**Pomiar.** Main 6df1172b i gałąź. Node: `pnpm bench:ab`, pary przeplatane, każdy przebieg w osobnym procesie, sesja aplikacji z fałszywym portem. Przeglądarka: SwiftShader, `?models=off`, sonda startu jak w B1, C1 i C2, oba buildy z instrumentacją (linie `B2T`: `buildCityMap` i każde wyszukiwanie GPS ponad 1 ms), 5 par przeplatanych.

| | main | B2 |
|---|---|---|
| `setup` (node, 6 par, load 2,8–3,1) | 1303 ms | 1339 ms (+3,0%, pary −3,0…+8,1%: bez zmiany) |
| heap po `setup` | 227–231 MB | 224–228 MB |
| nowa gra z pierwszą trasą (node, 6 par, load 2,4–3,4) | 807 ms | 643 ms (−23,3%, połowa par −28,7…−14,4%) |
| heap po nowej grze | 286–297 MB | 254–266 MB |
| dwie trasy do dalekich znaczników po nowej grze: róg Podzamcza i róg SW (node, 6 par, load 2,8–3,2) | 82 ms | 278 ms (+240%) |
| pierwsza trasa GPS w przeglądarce (ekran tytułowy, 2,7–3,6 s po starcie strony, w jednej klatce) | 154–188 ms (5 przebiegów) | 55–76 ms (5 przebiegów) |
| `buildCityMap` w przeglądarce (`setup`) | 12,6–18,8 ms | 10,6–14,9 ms |
| rozruch strony (`waitForGame`) | 25,6–32,3 s | 26,1–29,6 s (bez mierzalnej zmiany) |
| ekran ładowania, pary 2–4 (load 1,2–6,4) | 11 132, 13 580 i 12 313 ms | 11 859, 13 283 i 12 261 ms (+6,5%, −2,2% i −0,4%; rozrzut samego main 10 987–13 580 ms) |
| etap `city`, pary 2–4 | 8248, 10 092 i 9404 ms | 9017, 10 006 i 9160 ms |

- Pary 1 i 5 gałęzi szły przy load 15,8 i 13,9 (cudzy proces); ich ekran ładowania (14 272 i 13 371 ms) i etap `city` (10 496 i 10 029 ms) pomijam. Ekran ładowania nie czyta siatki ani mapy (pierwsza trasa i mapa są przed nim), więc różnica w parach to rozrzut, jak w C1 i C2.
- Koszt malowania przeszedł z nowej gry na pierwszą trasę w nowy rejon. Pierwsza trasa do rogu Podzamcza maluje 40 stron: 238 ms, ta sama trasa drugi raz 33 ms (node). Główny koszt to części brył chunków (`propEntity`, grunt pod częścią), liczone raz na chunk; na main ten sam koszt szedł w malowaniu całości przy nowej grze (130–210 ms). Razem nowa gra i obie dalekie trasy: 889 ms na main, 921 ms na gałęzi.
- Wyszukiwanie po stronach jest tak samo szybkie jak po całości: trasa do doków (zalew części mapy po stronie startu, doki za luką T-022) 60–64 ms, do zamku 18–26 ms na obu siatkach pomalowanych w całości.

**Wzorce.**
- Lazy Load (Fowler, PoEAA) i stronicowanie na żądanie (demand paging, pamięć wirtualna): strona siatki maluje się przy pierwszym odczycie komórki, jak strona pamięci przy pierwszym dostępie. Różnica: „brak strony” zgłasza czytelnik przed odczytem (`need`), bo tablica kosztów nie ma pułapki dostępu.
- Spatial Partition (Nystrom, „Game Programming Patterns”): strony stałej wielkości nad siatką i chunki jako źródło danych strony. Różnica: wybór chunków strony to pętla po 25 chunkach z porównaniem granic, nie indeks; przy całym Lublinie do indeksu, jak w `ScenerySync`.
- Unreal World Partition: komórki liczone, gdy źródło strumieniowania się zbliża. Różnica: źródłem jest wyszukiwanie trasy, nie gracz, a policzona strona zostaje w pamięci.
- Nawigacja hierarchiczna (HPA*, Botea, Müller i Schaeffer 2004) rozważona i odrzucona w B2. Graf abstrakcyjny klastrów (wejścia na brzegach, odległości wewnątrz klastra) wymaga przy budowie przeszukania każdego klastra, więc czytałby całe miasto przy pierwszej trasie, chyba że liczy się go z góry przy imporcie. Daje też trasy prawie najkrótsze, nie te same, więc linia na minimapie by się zmieniła. Graf ulic OSM jako warstwa zgrubna też odpada: trasa pieszo idzie chodnikami, placami i przejściami, których graf ulic nie ma. Strona równa chunkowi odpada, bo chunki mają różne rozmiary, a siatka ma komórki poza chunkami.

**Dług dla B3.**
- Mapa bierze dane mapy całego miasta (`MAP_CHUNKS`: nawierzchnie, obrysy, nazwy; 6 ms przy `setup`). Gdy kafli spoza `MAP_TILE_DRAW_RADIUS` nie będzie w pamięci, mapa potrzebuje osobnego lekkiego indeksu per kafel (warstwa mapy w tablicach generowanych). Minimapa może wtedy rysować kafle wokół gracza, a karta brać indeks.
- Strona siatki czyta dane mapy chunków, które jej sięgają. Przy B3 strona poza promieniem kafli musi wczytać kafel (strona jako źródło ładowania) albo trasa idzie zgrubnie do granicy wczytanych kafli.
- Tablica kosztów obejmuje cały prostokąt miasta (768 500 B), a bufory A* mają tę samą liczbę komórek (12 MB). Na cały Lublin (ok. 150 razy więcej) potrzebne strony rzadkie i bufory per strona albo HPA* nad stronami, policzone przy imporcie.
- Cel bez drogi pieszo (doki) zalewa całą część mapy po stronie startu (doki za luką T-022): 66 stron i bryły 22 chunków przy jednej trasie. Etykiety spójnych obszarów policzone przy imporcie odcięłyby to od razu.
- **Klatka pierwszej trasy w nowy rejon.** Trasa liczy się w jednej klatce, jak na main, ale pierwsza trasa w niepomalowany rejon maluje w niej strony: do rogu Podzamcza 40 stron, ok. 200 ms ponad samo wyszukiwanie (node). Na main ta praca szła raz przy pierwszej trasie (ekran tytułowy, 158–171 ms w przeglądarce), a wyszukiwanie dalekiej trasy też trwało w klatce 60–80 ms. Dziś zdarza się to przy znaczniku z karty mapy albo celu kroku zadania daleko od gracza. Następny krok: wyszukiwanie i malowanie stron w budżecie klatki (Time Slicing, jak `LanePlanner` w C1), z poprzednią trasą do końca nowej, albo strony pierścienia bliskiego malowane w tle po ekranie ładowania.
- `PAINT_REACH` (64 m) pilnuje test na całym mieście. Przy całym Lublinie większe budynki na szwach mogą go przekroczyć; test to pokaże.
- `gamePropsOf` grupuje `GAME_PROPS` całego miasta (lista gry w module), a przy B3 potrzebna jest lista per kafel. `gamePropsOf` leży w `content/world-map.ts`, czyli w obszarze Simulation: B2 dotknął sim (mała zmiana z testem w sim, `props` chunka bez zmian; uwaga 4 weryfikatora #1387).
- Liczby najgorszego przypadku z weryfikacji #1387 (node, load 12–16): cel bez drogi (doki) 66 stron 291–349 ms w jednej klatce wobec 190–235 ms na main (cała siatka i zalew 55–60 ms); całe miasto stronami 217–300 ms wobec 130–175 ms malowania całości na main (1,4–1,7 raza). Na main ten koszt szedł raz, przy nowej grze; po B2 raz na rejon w trakcie gry. Spłacone w B3a (niżej).


#### Wykonanie (B3a, 5.12)
B3 (punkt 8 planu, „Do części B i C”) nie mieści się w jednym PR-ze: zanim rejestr kafli w sim przestanie trzymać całe miasto, kilkanaście modułów sim musi przestać czytać treść wszystkich chunków przy imporcie, a to zmiana symulacji (osobny PR, obszar Simulation). Podział:
- **B3a (ten PR, app, kontrakt i tablica mapy w sim bez zmiany reguł):** pomiar, lekki indeks mapy (warstwa `map` kafli), wyszukiwanie trasy GPS w plasterkach klatki (dług B2), test `clearLine` i plan reszty;
- **B3b (sim):** czytelnicy treści całego miasta przy imporcie per kafel, leniwie (lista niżej), z kluczami postaci bez treści kafli;
- **B3c (app, sim i core):** rejestr z częścią miasta: przy starcie warstwa `map` wszystkich kafli i `chunks` z `props` w `MAP_TILE_DRAW_RADIUS` wokół `prepare(at)`, wejście i wyjście kafli z histerezą, ekran błędu z ponowieniem (ADR-0057), strona siatki GPS jako źródło ładowania.

Kod B3a: `content/lublin/map-layer.ts` (`mapChunkOf`), `map-table.ts` (`LUBLIN_MAP_CHUNKS`), `tiles.ts`, `tile-slot.ts` (sim); `MAP_TILE_LAYERS` (core); `city-map.ts`, `gps/route.ts` (`routeSteps`), `gps/gps-tracker.ts`, `GameSessionDeps.workClock` (app); `tile-files.ts` i `build.ts` (`emitMapLayer`, osm-import).

**Kto czyta kafle spoza promienia (main 65924e61).** Sonda w node: sesja aplikacji z fałszywym portem, gettery na polach treści każdego chunka w rejestrze kafli (`terrain`, `buildings`, `ground`, `streets` i reszta, poza `id`, `district` i `bounds`) i na wierszach tablicy mebli, ze stosem wywołań. Z miejsca startu (319,6; −64,9) w `MAP_TILE_DRAW_RADIUS` (1564 m) leży 12 z 16 kafli; poza nim cztery kafle Nabrzeża (`9_0`, `9_1`, `10_0`, `10_1`). Z Nabrzeża (2450; 180) w promieniu jest 6 kafli, poza nim 10 (Krakowskie, Stare Miasto, zachód Podzamcza).
- **Import `@seki/sim`: 16 modułów czyta surowe pola wszystkich 23 chunków**, także czterech spoza promienia:
  - teren: `terrain.ts` i `chunk-terrain.ts` (budowa `WORLD_CHUNKS` bierze `SHAPED_TERRAIN.get(id)` każdego chunka), `shape.ts` (ulice, teren), `abutments.ts` i `decks.ts` (nawierzchnie);
  - drogi i miejsca: `roads.ts` (nawierzchnie, ulice), `places.ts` (budynki: mury do stawiania treści gry), `district-targ.ts` (budynki), `remembrance.ts` (POI);
  - auta i tłum: `parked-cars.ts` (parkingi, przystanki, nawierzchnie, ulice wielopasmowe), `parked-room.ts` (drogi serwisowe, ścieżki), `traffic-parking.ts`, `crowd-kerb-parks.ts` (parkingi), `crowd-barriers.ts`, `fara-holo-plan.ts` (bariery);
  - meble: `props.ts` (`LUBLIN_STREET_PROPS` rozkodowuje tablicę mebli całego miasta).
- **`setup`:** `city-map.ts` (nawierzchnie, budynki, ulice, place wszystkich 23 chunków; po B3a z warstwy `map`) i `lublin/index.ts` (`landmarksNear`: budynki wszystkich chunków przy pierwszym widoku budynku). Reszta (`barrier-room`, `crowd`, `world-barriers`, `city.ts`) czyta tylko chunki w pierścieniach.
- **Nowa gra, teleport na Nabrzeże, zapis i wczytanie:** żadnego odczytu spoza promienia. Nowa gra czyta 19 chunków pierścieni (`city.ts`, `world-barriers.ts`) i 6 pod pierwszą trasą (`walk-paint.ts`); teleport tylko chunki Nabrzeża.
- **Klucze postaci (zapis, G-901):** `KeyIndex` nie czyta treści kafli (8A), ale bierze postacie z `GAME_ACTORS`, a ich miejsca liczy przy imporcie `places.ts` z murów budynków całego miasta. Lekki indeks kluczy to więc zadanie B3b: miejsca postaci per kafel, a chunk klucza z położenia przed odsunięciem od muru (do zmierzenia, ile postaci zmienia przy tym chunk).
- **`gamePropsOf` i `GAME_PROPS`:** listy gry w kodzie (W-3, Alchemia, M0, Kanał). Przy imporcie stawiają się na terenie (`ground`), który dziś i tak liczy się dla całego miasta. Lista per kafel przyjdzie w B3b razem z terenem per kafel; mapa bierze z niej tylko bloki i wodę (B2).
- **Strony siatki GPS:** malowane z chunków w `PAINT_REACH` od strony (B2), więc przy B3c strona poza promieniem potrzebuje kafla (decyzja niżej).
- **Auta zaparkowane:** porządek globalny (punkt 8), liczone przy imporcie z parkingów całego miasta; decyzja użytkownika (b), auta per kafel, w osobnym PR-ze treści.
- **Engine:** w grze czyta tylko chunki w pierścieniach (C1, C2); przy imporcie `skyline-landmarks` czyta dwa chunki pod zamkiem. `steps-osm`, `utility-poles`, `landmarks/match` i `skyline-layout-gen` czytają `MAP_CHUNKS` przy pierwszym użyciu: do sprawdzenia sondą w B3c.
- **Narzędzia i skan:** czytają całe miasto celowo i instalują wszystkie kafle z dysku (`tiles-install.ts`); tak zostaje.

**Ile kosztuje kafel (node, całe miasto, 16 kafli).**
- Warstwa `chunks`: 2,6 MB tekstu (79–545 KB na kafel, 656 KB po gzip-9), `JSON.parse` 31 ms (największy kafel 6,7 ms), 5,3 MB sterty. Warstwa `props`: 306 KB, 2 ms, 0,3 MB.
- Treść policzona z kafla jest wielokrotnie większa: sterta po `Simulation.create` Lublina ok. 114 MB, sesji po nowej grze 254–266 MB (B2). Zysk B3c to więc treść policzona (teren, ulica, sceneria, indeksy), a nie surowy JSON.
- Pobranie: E1a, 33 pliki w 0,13–0,14 s od startu strony (serwer podglądu z gzip).

**Jak kafle trafiają dziś do gry i co przy błędzie.** `boot.ts` czeka (`await` na najwyższym poziomie) na `installMapTilesAsync(fetchTilePort())`: indeks z `no-cache`, potem wszystkie warstwy wszystkich kafli równolegle, i dopiero wtedy importuje `main`. Odrzucone pobranie (HTTP 404, brak sieci) odrzuca moduł `boot`: `main` się nie ładuje, więc nie ma ani ekranu ładowania, ani `bindCrashWatch`. Gracz widzi pustą stronę, błąd jest tylko w konsoli. Ekran błędu z ponowieniem to B3c: przy starcie przed `main` (prosty ekran w `boot`), w grze przez etap ekranu ładowania (ADR-0057).

**Lekki indeks mapy: warstwa `map`.** Trzecia warstwa kafla, pisana przez `pnpm osm:build` obok `chunks`: chunk przycięty do tego, co mapa rysuje i nazywa (`mapChunkOf`): nawierzchnie (rodzaj i obrys), budynki (położenie, obrys, użycie, nazwa, zabytek, lokale), ulice z nazwą (nazwa i linia), place. Gra trzyma ją dla wszystkich kafli, więc karta pokazuje całe miasto bez treści kafli spoza promienia. `buildCityMap` bierze ją domyślnie; funkcje mapy przyjmują typ warstwy, którego chunk z treścią jest nadzbiorem, więc mapa z warstwy i z chunków to ten sam kod. Miasto ustawione przez narzędzie albo test bez warstwy dostaje cięcie z chunków. Wynik:
- mapa ta sama co na main: SHA-1 JSON całego `buildCityMap()` b2a554cd… (jak w weryfikacji #1387), test równości z mapą z chunków;
- `buildCityMap()` nie czyta żadnego pola treści chunka (test z getterami w rejestrze);
- koszt do B3c: 1,57 MB tekstu (60% warstwy `chunks`), 460 KB po gzip, 2,9 MB sterty, 10 ms `JSON.parse` całego miasta; dziś gra pobiera ją przy starcie obok pozostałych warstw.

Rozważone i odrzucone: zaokrąglenie obrysów warstwy do 0,1 m (−12% po gzip, ale mapa inna niż main) i mapa składana z kafli w pamięci (karta pokazuje całe miasto od startu). Na cały Lublin warstwa 1:1 ma ok. 230 MB tekstu, więc karta całego miasta potrzebuje LOD: piramidy kafli mapy w skalach (wzorzec: kafle wektorowe map, Mapbox Vector Tiles, i slippy map z ADR-0114), z uproszczonymi obrysami dla dalszych skal. To zmienia obraz mapy, więc wymaga decyzji użytkownika; do tego czasu warstwa 1:1.

**Trasa GPS w plasterkach klatki (dług B2).** Wyszukiwanie to kroki (`routeSteps`, generator): pauza po każdej pomalowanej stronie, co 2048 rozwiniętych komórek i co 64 liniach wygładzania. Tracker z zegarem (`GameSessionDeps.workClock`, w grze `browserClock`, w trybie referencyjnym bez niego) prowadzi je w plasterku klatki: 4 ms albo 5% wolnej klatki (najwyżej 12,5 ms; przerwa ponad 250 ms, np. karta w tle, to pauza, po której plasterek ma 4 ms), co najmniej jeden krok na klatkę. Do końca nowej trasy na ekranie zostaje poprzednia, z celem, do którego ją znaleziono, ale tylko gdy gracz trzyma się jej (najwyżej `OFF_ROUTE` od niej albo od miejsca, z którego ją znaleziono); przeniesiony gracz (teleport) do końca wyszukiwania nie widzi trasy. Nowa gra i wczytanie (`GpsController.reset`) czyszczą trasę i trwające wyszukiwanie (uwagi 1 i 2 weryfikacji #1391). Bez zegara (testy, narzędzia) trasa kończy się w klatce, w której ją zlecono, jak dotąd. Wyszukiwanie, któremu wyszukiwanie naraz na tej samej siatce zabrało bufory (`stamp`), zaczyna od nowa, a pomalowane strony zostają.
- Liczby najgorszego przypadku przed zmianą (weryfikacja #1387, node, load 12–16): cel bez drogi (doki) 66 stron 291–349 ms w jednej klatce wobec 190–235 ms na main; całe miasto stronami 217–300 ms wobec 130–175 ms malowania całości na main.
- Po zmianie (node, gotowa treść chunków, 3 przebiegi, load ok. 3): najdłuższy krok 9–36 ms (malowanie jednej gęstej strony: zamek 28 stron, 48 kroków, najdłuższy 13–33 ms; róg Podzamcza 45 stron, 57 kroków, 9–12 ms; doki 66 stron, 87 kroków, 9 ms). Pierwsza strona chunka z zimną treścią liczy jego bryły w jednym kroku (do 1,4 s przy pierwszym chunku w świeżym procesie, w grze treść pierścienia bliskiego jest już policzona przez scenerię).
- Test sesji (`pnpm bench:ab origin/main HEAD`, 6 par, load 1,6–2,9, mediany main → B3a): pierwsza trasa na daleki róg Podzamcza (1100, 770) z nowej gry: na main 1 klatka 251 ms (236–314), po B3a 28,5 klatki, najdłuższa 38,5 ms (28–51), razem 368 ms (299–445; dłużej o koszt pauz, ale bez zacięcia); teleport na Nabrzeże i 30 kroków 192 → 116 ms; tworzenie sesji 1567 → 1371 ms (mapa z warstwy `map` zamiast z treści chunków); nowa gra 730 → 724 ms; sterta po nowej grze 276 → 271 MB, na końcu 323 → 319 MB (bez wymuszonego GC, szum kilku MB). Cały test −7,4% (połowa par −10,8…−4,9%).
- Pobieranie: warstwa `map` to 16 plików, 1,57 MB tekstu i 460 KB gzip więcej przy rozruchu (`chunks` całego miasta 2,6 MB i 656 KB gzip, bez zmian), parsowanie ok. 10,5 ms i 2,9 MB sterty dla całego miasta.
- Przeglądarka (SwiftShader, `vite preview` z gzip, 3 pary, load 1,3–4,0, main → B3a): kafle 33 → 49 plików, 792 → 1260 KB przesłane, ostatni kafel 143–252 → 201–331 ms od startu strony; rozruch do menu 27,1–31,3 → 28,6–34,3 s, od „Nowa gra” do gry 55,5–60,0 → 56,1–57,7 s (różnice w szumie SwiftShadera). Sterta z `performance.memory` jest zbyt zgrubna, żeby ją porównać.

**Strona siatki GPS poza promieniem (decyzja na B3c).** Strona jako źródło ładowania: krok wyszukiwania, który potrzebuje strony z chunkiem spoza wczytanych kafli, czeka, aż kafel przyjdzie przez `MapTilePort`, a wyszukiwanie po B3a umie już czekać między krokami. Trasa zostaje ta sama co na main. Odrzucone: trasa zgrubna do granicy wczytanych kafli (inna niż na main, zmienia się przy każdym wczytaniu kafla i prowadzi na krawędź). Warunek: cel bez drogi pieszo nie może wczytać całej części mapy po stronie startu (cel za luką T-022) (doki: 66 stron, 22 chunki), więc razem z B3c przychodzą etykiety spójnych obszarów (connected component labeling) policzone przy imporcie jako indeks per strona: start i cel w różnych obszarach to brak trasy bez wyszukiwania. To też zamyka G-1117 (zalew co 4 m marszu).

**Testy** (każdy poniżej 1 s lokalnie):
- `gps-slices.test.ts` (6): pauza po każdej stronie (najwyżej 4 strony na krok, bo komórka w rogu strony maluje też trzy sąsiednie) i wynik równy trasie naraz; ponowienie po zabranych buforach; tracker z zegarem przez ponad 10 klatek pokazuje poprzednią trasę, a na koniec trasę równą liczonej naraz; krok na klatkę przy zegarze, którego plasterek kończy się przed pierwszym krokiem; bez zegara trasa w tej samej klatce; linia wygładzania przez stronę, której wyszukiwanie nie dotknęło (uwaga 2 weryfikatora #1387);
- `city-map-layer.test.ts` (2): mapa bez odczytu treści chunków; mapa z warstwy równa mapie z chunków, w kolejności miasta;
- `tile-files.test.ts` (osm-import): warstwa `map` każdego kafla na dysku równa cięciu jego chunków, `readCity` czyta ją w kolejności miasta, a bez pliku jej nie daje; `map-tiles.test.ts` (sim): `tablesFromTiles` daje warstwę w kolejności miasta.

**Sondy mutacyjne:** 12, z czego 11 czerwonych: `clearLine` bez `need` (dotąd zielona), A* bez pauzy po stronie, bez ponowienia po zabranych buforach, tracker bez plasterka, bez poprzedniej trasy, bez kroku na klatkę; mapa z treści chunków (jak main), warstwa bez placów, bez lokali, gra pomijająca warstwę, warstwa w kolejności kafli. Zielona: wygładzanie bez pauz (pauzy ograniczają tylko czas kroku; pomiar wyżej).

**Wynik dla gracza bez zmian.** Mapa i trasy jak na main (wyżej); symulacji B3a nie zmienia: złoty hash podłogi i test dwóch równych przebiegów Lublina zielone, `hashes:check` zgodny, `tables:check` 50 tabel zgodnych z generatorem (pliki `chunks` bez zmian), skan glitchy bez zmian (`scan:diff origin/main report`: 4801 → 4801, żadnego klucza nie przybyło ani nie ubyło).

**Wzorce.**
- Unreal World Partition: warstwy danych (osobny plik na warstwę kafla) i źródła strumieniowania. Różnica: warstwa `map` nie jest strumieniowana, tylko trzymana dla całego świata, jak w World Partition dane „always loaded”, bo karta pokazuje całe miasto.
- Spatial Partition (Nystrom, „Game Programming Patterns”) i indeks pomocniczy osobno od treści (8A): warstwa mapy to indeks całego miasta niezależny od treści kafla.
- Time Slicing (Update Method, Nystrom): wyszukiwanie trasy w krokach, jak `LanePlanner` (C1). Różnica: plasterek liczy tracker z zegarem aplikacji, nie `frameSlice` renderera (app nie zna engine), a wynik zastępuje poprzedni dopiero po końcu (podwójne buforowanie trasy).
- Lazy Load (Fowler, PoEAA): strony siatki jak w B2.
- Retry z ekranem błędu (Nygard, „Release It!”) i etykiety spójnych składowych: plan B3c, nie w tym PR-ze.

**Dług dalej.**
- B3b (sim): 16 modułów z listy wyżej per kafel i leniwie (wzór E1b i E1c: `lazyRecord` per chunk albo `SpatialHash` z kafli w pamięci), `landmarksNear` per kafel, `LUBLIN_STREET_PROPS` per chunk, miejsca postaci (`places.ts`) per kafel i klucze bez treści kafli, `GAME_PROPS` per kafel. Warunek poprawności: treść chunka liczy się tylko, gdy w pamięci są wszystkie kafle w zasięgu jej zależności (szwy terenu dwa pierścienie, meble ulicy dwa pierścienie, znaki 100 m, przejścia GPS 64 m); zasięg do testu.
- B3c (app, sim, core): rejestr z częścią miasta, `MAP_TILE_DRAW_RADIUS` w core, wejście i wyjście z histerezą, etap kafli w ekranie ładowania, ekran błędu z ponowieniem przy starcie i w grze, strona GPS jako źródło ładowania z etykietami spójnych obszarów, sonda engine (`steps-osm`, `utility-poles`, `landmarks/match`, `skyline-layout-gen`).
- Warstwa `map` 1:1 kosztuje przy starcie 460 KB po gzip; na cały Lublin LOD mapy: decyzja użytkownika 5.12 (`docs/decyzje.md`) to wariant A, selekcja według skali bez zmiany kształtów (z daleka woda, zieleń, główne ulice i nazwy dzielnic; budynki i drobne ulice po zbliżeniu, per kafel w widoku), z wariantem D (raster dalekich skal przy budowie i wektor 1:1 z bliska) jako alternatywą na później. Wzorzec: generalizacja kartograficzna przez selekcję (dobór obiektów do skali, jak style map OSM według poziomu zoomu), bez upraszczania geometrii.
- Najdłuższy krok trasy to malowanie jednej gęstej strony (do 36 ms w node) i pierwsza strona chunka z zimną treścią; jeśli będzie widoczne na telefonie: malowanie strony warstwami albo w ćwiartkach.
- G-1117 (zalew co 4 m) zostaje: plasterki rozkładają zalew na klatki (doki: najdłuższy krok 9–62 ms zamiast 46–71 ms w klatce, ale co 4 m od nowa); naprawa to etykiety spójnych obszarów (B3c) albo pamięć zalewu.
- Kilka plasterków na klatkę (weryfikacja #1391, uwaga 3): `HudSync.sync()` wołają też `WaitController`, `ProgressionController` i `CharacterMenuController`, a każde wywołanie trackera dokłada plasterek co najmniej 4 ms. Żaden test sesji nie idzie ścieżką z `workClock`, plasterki sprawdzają tylko testy trackera. Do B3c: plasterek raz na klatkę renderera (budżet klatki w trackerze albo wywołanie tylko z `frame()`) i test sesji z zegarem.
- Zielone mutacje (uwaga 4): „wygładzanie bez pauz” (tylko czas kroku, bez wspólnych buforów, wynik ten sam) i „tracker bez kroku na klatkę” przy zegarze, który nie stoi. Testu, który przypina pauzy wygładzania, nie ma; do przyjęcia, dopóki pauzy nie zmieniają wyniku.
- Koszt bez zysku do B3c (uwaga 5): +16 plików, 792 → 1260 KB kafli przy rozruchu (+460 KB po gzip, +59%) i +2,9 MB sterty, a pełne `chunks` nadal przychodzą wszystkie. Zysk przychodzi z B3c, gdy `chunks` spoza promienia przestaną się pobierać.
- Mapa przy części kafli (przegląd kuratora #1391, uwaga 1): warstwa gry na mapie (pokłady, łączniki i woda z `gamePropsOf`, wysokości z `ground()`) i `landmarksNear` nie pochodzą z warstwy `map`. Test sesji B3c: mapa przy wczytanych tylko kaflach wokół startu na Nabrzeżu równa mapie całego miasta (pokłady wiaduktu Zamkowej, mosty nad Bystrzycą, woda basenu doków), liczba bazowa 0 różnic.
- LOD mapy całego Lublina (kurator, uwaga 2): uproszczone obrysy w dalszych skalach zmieniają geometrię mapy, więc każde uproszczenie przechodzi przegląd kuratora i dostaje wiersz T (rodzaj geometria, mapa) z progiem przesunięcia obrysu względem OSM (np. Hausdorff najwyżej 1 m w skali karty).

#### Wykonanie (B3b1, 5.12)
B3b nie mieści się w jednym PR-ze. Każda grupa czytelników ma inny zasięg zależności i inny dowód równości z main. Podział:
- **B3b1 (ten PR, sim):** teren i nawierzchnie, czyli rampy, pomosty, schody, strome drogi, szwy i `surfacesAt`, per chunk i leniwie, z zasięgiem zależności pod testem;
- **B3b2 (sim, treść ulicy):** `ROAD_CHAINS` (`roads.ts`), auta zaparkowane per kafel (decyzja użytkownika (b), osobny PR treści), `parked-room`, `traffic-parking`, `crowd-kerb-parks`, `crowd-barriers`, `fara-holo-plan`, `remembrance`, `district-targ` i `LUBLIN_STREET_PROPS` (`props.ts`); podział na B3b2a i B3b2b w „Wykonanie (B3b2a)” niżej;
- **B3b3 (sim, miejsca i klucze):** miejsca postaci per kafel (`places.ts`) i klucze bez treści kafli, `landmarksNear` per kafel, `GAME_PROPS` per kafel oraz sceny, które przy imporcie stawiają się na terenie (`groundY`/`surfaceY` na najwyższym poziomie modułu): `alchemia/arkady`, `alchemia/plaza`, `car-wash-detail`, `tessen-w3/quay`, `metro`, `brama-detail`, `plac-zamkowy-detail`, `crowd-seats` i inne.

**Pomiar przed zmianą (main 2c92f4b0, node, sonda z getterami na polach treści chunków, ze stosem i profilem CPU i sterty przypisanym do modułu czytającego, 3 przebiegi bez getterów).** Import `@seki/sim` trwa 2684–2706 ms ściany, z czego ok. 1,58 s to transformacja i runner vitest, a sterta po GC rośnie o 82,4 MB. `Simulation.create` Lublina: 2200–2388 ms, +11,5 MB.

| Moduł | Co czyta przy imporcie | Zasięg zależności | CPU / sterta przy imporcie |
|---|---|---|---|
| `abutments.ts` | nawierzchnie z pomostami, schody (23 chunki) | pomosty w 64 m, schody na końcach | 145 ms / 1,4–1,6 MB |
| `shape.ts` | ulice, schody, teren (23) | rampy do 32 m od chunka | 125 ms / 1,17 MB |
| `terrain.ts`, `chunk-terrain.ts`, `seams.ts` | teren (23, budowa `WORLD_CHUNKS`) | szwy: sąsiad sąsiada | 85 + 8 + 8 ms / 1,05 MB (szwy) |
| `decks.ts` | nawierzchnie, schody (23) | schody przy mostach | 20 ms / mało |
| `steep-ways.ts`, `sites.ts` | strome drogi, przejścia (13) | w granicach chunka | 19 ms / mało |
| `roads.ts` | nawierzchnie, ulice (23) | nawierzchnie: punkt; `ROAD_CHAINS`: bez granicy (odcinki łączone po nazwie przez całe miasto) | 50 ms / 11 MB |
| `places.ts` | budynki (23) | mury w 3 m od stałych miejsc | 55 ms / 2,4 MB |
| `district-targ.ts` | budynki (23, trzy razy) | stałe miejsca | 8 ms / mało |
| `parked-cars.ts` | parkingi, przystanki, nawierzchnie, ulice wielopasmowe (23) | porządek globalny | 14 ms / mało |
| `parked-room.ts`, `traffic-parking.ts`, `crowd-kerb-parks.ts` | drogi serwisowe i piesze, parkingi (22–23) | chunk i sąsiedzi | 3–5 ms / 0,5 MB |
| `crowd-barriers.ts`, `fara-holo-plan.ts` | bariery (23) | chunk; fara stałe miejsce | 1 + 7 ms / 0,8 MB |
| `remembrance.ts` | POI (23) | 0 | mało |
| `props.ts` | tablica mebli (23, przez `lublin/index.ts`) | 0 | 1 ms / 1,8 MB |
| `lublin/index.ts` (`landmarksNear`) | budynki 23 chunków przy `Simulation.create` | 3 m od punktu | mało |

Do tego import wymusza teren wszystkich chunków, bo sceny wołają `groundY` na najwyższym poziomie modułu (lista w B3b3). Pliki pomiaru: sonda `zz-b3b-probe.test.ts` poza commitem, wyniki w raporcie agenta.

**Rozwiązanie B3b1.**
- `chunk-reach.ts`: `chunkReach` (`SpatialHash` z core na granicach chunków, `near(box, reach)` w kolejności tablicy), `perChunk` (pamięć wyniku per chunk) i `firstListing`. Rzecz, którą import wpisuje do kilku chunków (schody przez granicę), należy do pierwszego w tablicy, który ją wpisuje. Dzięki temu kolejność i usuwanie powtórzeń są takie jak w przebiegu po całej mapie.
- `terrain-items.ts`: rampy schodów, końców mostów (G-349), szczytów schodów (G-686), rampy biegów (G-236) i strome drogi (G-755) per chunk. `rampsNear`, `flightRampsNear`, `waysNear` i `decksNear` biorą je z chunków w zasięgu w porządku list całej mapy. `RAMPS`, `FLIGHT_RAMPS` i `STEEP_WAYS` całej mapy zostają jako leniwe tablice dla czytelników całości (narzędzia, testy).
- `terrain.ts`: siatka chunka kształtowana rampami z sąsiedztwa (`laidGrid`), `laidWith` to dawny przebieg po całej mapie do testów. `chunk-terrain.ts` bierze strome drogi i pomosty po prostokącie; grupa komórek pod pomostami szuka chunków przez indeks.
- `decks.ts`: pomosty mostów (`BRIDGE_DECKS`, `GROUND_DECKS`) jako leniwe mapy per chunk, schody podwieszone per chunk. `bridgeDeckAt`, `deckGroundAt`, `flightTopAt` i `flightDeckAt` czytają komórkę 32 m z pomostami, których prostokąt sięga komórki (z marginesem 2 m), w porządku list całej mapy.
- `surfaces.ts` (wydzielone z `roads.ts`): nawierzchnie per chunk i komórka 32 m z chunków, których granice jej dotykają. `roads.ts` przekazuje je dalej, a `ROAD_CHAINS` zostaje globalne (B3b2).
- `map-chunks.ts`: `MAP_CHUNKS`, indeks i `rawHeight` bez cyklu importów z `sites.ts`.

**Zasięg terenu (`TERRAIN_RANGE`).** Sonda: każdy chunk liczony sam w świeżym grafie modułów, z getterami na treści wszystkich chunków. Teren chunka Nabrzeża czyta tylko 4 chunki Nabrzeża. Chunk Starego Miasta czyta do 19 chunków, a najdalszy leży 693 m od jego granic (`stare-miasto-0-0` i `podzamcze-2-2`). Przyczyna: szwy (`stitchedChunk`) porównują oczka siatek sąsiadów sąsiada, oczko zależy od kształtowania (`flightGrid`, `siteGrid`, `breakGrid`, rampy stromych dróg), a ono od rzeczy w `ITEM_REACH` i pomostów w `CONTEXT`. `TERRAIN_RANGE` = 720 m. Import modułu terenu czyta 4 chunki pod miejscami gry (`krakowskie-2-0`, `krakowskie-2-1`, `stare-miasto-0-0`, `stare-miasto-0-1`: tarasy Alchemii, myjnia, pokoje, Trasa Podziemna). Węższy zasięg wymagałby oczka siatki liczonego bez kształtowania (dług niżej).

**Wynik równy main.** Skróty 24 struktur (`SHAPED_TERRAIN`, `RAMPS`, `FLIGHT_RAMPS`, `STEEP_WAYS`, `WAY_RAMPS`, `PASSAGES`, `PADS`, `BRIDGE_DECKS`, `GROUND_DECKS`, `ROAD_CHAINS`, kawałki mostów, `WORLD_CHUNKS`, `WORLD_SCENERY`, `WORLD_BARRIERS`, auta, tłum, fara i inne) i zapytań punktowych (`groundY`, `surfaceY`, `bridgeDeckAt`, `deckGroundAt`, `flightTopAt`, `flightDeckAt`, `surfacesAt`, `onRoad`, `waterSurfaceAt` na siatce 2,3 m przez każdy chunk z brzegami, 741 340 wartości) są bit w bit równe main. Sonda tych skrótów na gałęzi trwa 5,7 s, na main 111,8 s: zapytania o pomosty czytają komórkę zamiast list całej mapy.

**Klucze postaci (punkt 3 briefu).** 112 postaci z kluczem, z tego 29 stawianych przez `spotNear`/`againstWall` (odsunięcie od muru). Chunk klucza z położenia przed odsunięciem zmieniłby się dla 0 z nich (największe przesunięcie 6,93 m). Klucz z położenia przed odsunięciem jest więc bezpieczny dla B3b3 i nie wymaga `SAVE_SCHEMA_VERSION`. W B3b1 klucze bez zmian.

**Testy.**
- `terrain-tiles.test.ts` (6 testów, razem ok. 1,1 s), przypadki z terenem każdy w osobnym grafie modułów nad podanym rejestrem:
  - import czyta tylko chunki miejsc gry; teren chunków sięgających najdalej (`stare-miasto-0-0`, `podzamcze-2-2`) i chunka Nabrzeża czyta tylko chunki w `TERRAIN_RANGE`;
  - z kaflami Nabrzeża i miejsc gry w pamięci (reszta miasta jako chunki-duchy, które rzucają błąd z nazwą chunka przy odczycie treści) teren, `groundY` i `surfaceY` Nabrzeża są równe całemu miastu;
  - brak sąsiada daje błąd „chunk …: its tile is not loaded” zamiast innego wyniku;
  - `near` daje chunki w kolejności tablicy, a bieg schodów wpisany w dwa chunki należy raz do pierwszego (2 z 54 biegów);
  - niezmiennik danych, na którym stoją zasięgi: biegi schodów sięgają najwyżej `LISTED_OVERHANG` (6 m; dziś 4 m) poza chunk, który je wpisuje; strome drogi (3) i nawierzchnie leżą w granicach chunka, a siatka terenu to granice chunka. Nowa dzielnica, która to łamie, pada tu, a nie terenem innym niż main;
  - zapytania o pomosty z komórki 32 m (`bridgeDeckAt`, `deckGroundAt` nad terenem −50 i 50 m) są równe zapytaniom po listach całej mapy, po obu stronach każdej krawędzi komórki, którą przecina prostokąt pomostu poszerzony o 3 m.

  Trzy pierwsze padają na main: import czyta 19 chunków spoza miejsc, a teren czyta brakujące `passages`.
- `chunk-terrain.test.ts`: odniesienie to przebieg po całej mapie (`laidWith(c, RAMPS, FLIGHT_RAMPS)`), a teren per chunk dostaje strome drogi i pomosty z sąsiedztwa.

**Sondy mutacyjne:** 21, z czego 11 czerwonych. Każdą sprawdzał zestaw `chunk-terrain`, `terrain-tiles`, `deck-side`, `deck-step`, `abutments`, `bridges`, `ground-readers`, `traffic-surface` i `player-car-under-deck`, a zieloną dodatkowo skróty przeciw main.
- Czerwone:
  - rampy tylko z własnego chunka (`ITEM_REACH` −1);
  - pomosty tylko z własnego chunka (`CONTEXT` −7);
  - schody bez sprawdzenia wcześniejszego chunka (`firstListing` bez zasięgu);
  - rampy końców mostów nie według wysokości;
  - strome drogi tylko z pierwszego chunka;
  - grupa komórek pod pomostami bez luzu siatki;
  - komórka pomostów bez marginesu (`CELL_MARGIN` −1, przed testem pomostów zielona);
  - schody podwieszone bez sąsiedztwa (`FLIGHT_REACH` −1);
  - komórka nawierzchni z jednego chunka;
  - `near` w odwrotnej kolejności (przed testem kolejności zielona);
  - teren czytający wszystkie chunki.
- Zielone, wszystkie ze skrótami równymi main, więc na dzisiejszej mapie równoważne:
  - `ITEM_REACH` 0, `CONTEXT` 0 i `FLIGHT_REACH` 0: sąsiad stykający się granicą zostaje w zasięgu, a dalej żadna rzecz nie sięga;
  - `DECK_REACH` i `WAY_REACH` w `chunk-terrain.ts` (0 i −1): `decksNear` i `waysNear` dokładają własny zasięg;
  - strome drogi bez `firstListing`: żadna z 3 nie jest w dwóch chunkach;
  - nawierzchnie komórki w odwrotnej kolejności chunków i `SLACK` −1: obszary dwóch chunków stykają się tylko na linii granicy.

  Stałe zasięgów to górne granice. Pilnuje ich niezmiennik danych i test zasięgu, nie test równości.

**Pomiar (`pnpm bench:ab origin/main HEAD`).** Ustawienia: main f7068638, 6 par przeplatanych, load 3,5–4,7, każdy przebieg w osobnym procesie. Test sesji aplikacji z fałszywym portem: import `@seki/sim`, tworzenie sesji, nowa gra, teleport na Nabrzeże i 30 kroków. Mediany main → B3b1:
- import 2070 → 2008 ms, sterta po imporcie 101 → 101,5 MB;
- tworzenie sesji 1648 → 1720 ms;
- nowa gra 781 → 791 ms, sterta po nowej grze 239 → 234,5 MB;
- teleport 227 → 223 ms;
- sterta na końcu 256,5 → 249 MB (bez wymuszonego GC).

Cały test −1,4% (połowa par −7,7…+1,3%), czyli w szumie. B3b1 nie zmniejsza jeszcze tego, co liczy import, bo sceny z `groundY` przy imporcie wymuszają teren chunków pod sobą (B3b3), a reszta czytelników to B3b2. Zysk B3b1 to zasięg zależności terenu pod testem, potrzebny w B3c, oraz zapytania o pomosty z komórki: sonda skrótów zapytań punktowych trwa 5,7 s zamiast 111,8 s.

**Wzorce.**
- Lazy Load (Fowler, PoEAA) i Virtual Proxy (GoF): siatka, rampy i pomosty liczone przy pierwszym odczycie chunka (`lazyMap`, `perChunk`). Różnica: wynik jest bit w bit taki jak przy przebiegu po całości, bo każda lista ma ten sam porządek co lista całej mapy.
- Spatial Partition (Nystrom, „Game Programming Patterns”): `SpatialHash` granic chunków i komórki 32 m dla pomostów i nawierzchni.
- Memoizacja po grafie zależności (Make, Bazel): wynik chunka zależy od treści chunków w zasięgu, a zasięg każdego kroku jest stałą z komentarzem, którą test sprawdza na danych. Różnica: graf nie jest jawny, wynika z funkcji `…Near`. Zbiór faktycznych wejść mierzy test z getterami, bez deklaracji wejść jak w Bazelu.
- Unreal World Partition: kafel w pamięci i zasięg ładowania wokół źródła. Różnica: tu zasięg danych wynika z zależności obliczeń (720 m dla terenu), a nie z odległości rysowania.

**Dług dalej.**
- B3b2 i B3b3 (lista wyżej). Do tego czasu import `@seki/sim` nadal czyta budynki, ulice, parkingi, bariery, POI i meble wszystkich chunków, a sceny z `groundY` przy imporcie wymuszają teren chunków pod nimi.
- `TERRAIN_RANGE` 720 m to prawie trzy chunki. Przyczyną są szwy, które porównują oczka siatek sąsiadów sąsiada. Węższy zasięg: oczko siatki po kształtowaniu liczone z samych prostokątów rzeczy (bez ramp i pomostów), z testem równości z `SHAPED_TERRAIN.get(id).cell`. Do B3c, jeśli 720 m okaże się za dużo dla promienia ładowania.
- Stałe zasięgów (`ITEM_REACH`, `CONTEXT`) to górne granice. Sondy z zerowym marginesem przechodzą, bo na dzisiejszej mapie żadna rzecz nie sięga dalej niż do sąsiedniego chunka. Ich poprawność dla nowych dzielnic pilnuje test niezmiennika danych i test zasięgu (1), a nie test równości.
- B3c: rejestr z częścią miasta ładuje kafle w `TERRAIN_RANGE` wokół każdego chunka, którego teren jest potrzebny (pierścień sceny), a chunk-duch daje błąd z nazwą zamiast innego terenu.
- B3c (uwagi weryfikatora #1403): pamięci podręczne `CELLS` (`surfaces.ts`), `AROUND` (`decks.ts`) i `perChunk` rosną bez unieważniania, więc przy kaflach zwalnianych i ładowanych na nowo trzymałyby stare dane; rejestr B3c musi je czyścić razem z kaflem. Jawny błąd działa tylko dla chunka-ducha w tablicy (id, dzielnica, granice); chunk wycięty z tablicy daje cicho `groundY` = 0, więc rejestr nie usuwa chunków z tablicy, tylko zostawia duchy.
- Test zasięgu 720 m sprawdza 3 chunki (wszystkie 23 to ok. 8 s); nowe dzielnice wymagają sprawdzenia zasięgu dla swoich chunków przy imporcie.

#### Wykonanie (B3b2a, 5.12)
B3b2 nie mieści się w jednym PR-ze, więc jest podzielone na dwie części:
- **B3b2a (ten PR, sim):** łańcuchy ulic, nowa kontrola skanu, parkingi i pasy przy krawężniku, drogi serwisowe i chodniki, kamienie pamięci, auta zaparkowane leniwie bez zmiany treści;
- **B3b2b (sim):** `crowd-barriers`, `fara-holo-plan`, `district-targ` i `LUBLIN_STREET_PROPS` (`props.ts`), plan niżej;
- **auta per kafel:** zgodnie z decyzją użytkownika (b) z 4.12 (`docs/decyzje.md`) osobny PR treści na końcu etapu, plan niżej.

**Łańcuchy ulic: zasięg to cała ulica.** Łańcuch bierze liczbę pasów z większości swojej długości i łączy kawałki ulicy przez szwy chunków. Na mapie z 5.12 41 ze 143 łańcuchów przecina granicę kafla, w tym 28 dla aut. 40 łańcuchów aut leży na ulicy o różnej liczbie pasów, np. Tysiąclecia 3/4, Solidarności 3/5 i Lubartowska 1/2/3. Łańcuch policzony z części ulicy miałby więc inne pasy albo kończyłby się ślepo na szwie, a ruch zawracałby tam (`deadEndsOf`).

Rozwiązanie: `streetChainsOf(chunks, layer)` w `roads.ts` liczy łańcuchy ulica po ulicy. Łańcuchy ulicy o danej nazwie powstają z kawałków chunków, w których warstwa `map` kafli wymienia tę nazwę. Warstwę `map` gra trzyma dla całego miasta (B3a), więc indeks nazw nie czyta treści chunków. Wynik jest taki sam jak przebieg po całej mapie:
- grupy według tego samego klucza (nazwa, użycie, Stare Miasto, kierunek);
- `kind` i `district` z pierwszego kawałka grupy;
- miejsce łańcucha w `ROAD_CHAINS` liczone z pierwszego kawałka jego grupy (chunk, kawałek, numer łańcucha w grupie).

Funkcje:
- `ROAD_CHAINS` to leniwa tablica złożona z łańcuchów wszystkich ulic;
- `chainsOf(c)` i `chainsNear(box, reach)` dają łańcuchy w porządku `ROAD_CHAINS`;
- `wholeMapChains()` to dawny przebieg naraz, odniesienie dla testów;
- `foot-zones.ts` bierze segmenty komórki 20 m z łańcuchów w pobliżu (`SEGMENT_REACH` 10 m: najszersza jezdnia 7,75 m i brzeg 0,3 m) zamiast siatki całego miasta. Kolejność segmentów jest jak na main, bo pierwszy segment przy punkcie poza jezdnią rozstrzyga o jego użyciu.

Pomiar zasięgu (każdy chunk liczony sam, z getterami na treści): chunk czyta od 3 do 12 chunków, średnio 6,4. Najdalszy czytany chunk leży 654 m od granic chunka (Lubartowska w Krakowskim Przedmieściu i na Podzamczu). Chunk liczy się w 0,3–4,6 ms, a całe miasto ulica po ulicy w 2,9 ms.

Rozważone i odrzucone: dane pasów liczone przy imporcie do kafla. Pasy z importu nie wystarczą, bo łańcuch to także punkty, końce i kierunek z kawałków całej ulicy. Dałoby się to policzyć przy imporcie, gdyby warstwa `map` miała ulice z polami ruchu (`kind`, `oneway`, `lanes`, `half`, `noVehicles`, `carFree`). Ulice wszystkich chunków to dziś 48 KB tekstu (0,95 km²), czyli ok. 7,5 MB na cały Lublin. Wtedy łańcuchy liczyłyby się z warstwy trzymanej dla całego miasta i nie czytałyby treści żadnego chunka. To jednak zmiana importu i plików kafli, więc odkładam ją do B3c, jeśli zasięg całej ulicy (Kraśnicka i Witosa mają po kilka kilometrów) okaże się za drogi dla promienia ładowania.

**Kontrola skanu `chain-seam-end`** (`tools/glitch-scan/test/chain-seam-end.ts`). Szuka końca łańcucha aut najwyżej 1 m od krawędzi chunka, za którą leży chunk innego kafla (`tileOfChunk`), gdy łańcuch tej samej nazwy i użycia ciągnie się od tego końca w tamtym kaflu. Wynik:
- na main i na gałęzi 0 miejsc, bez pliku bazy;
- łańcuchy złożone z kawałków każdego kafla osobno dają 58 takich końców na 20 ulicach (test `chain-seam-end.test.ts`).

**Parkingi, pasy przy krawężniku, drogi serwisowe, kamienie pamięci.**
- `lublin/car-parks.ts`, `listedOnce` w `chunk-reach.ts`. Import wpisuje parking w całości do każdego chunka, który jego obrys przecina. Przebieg po całej mapie brał każdy parking raz, z pierwszego wpisu (`new Map(... [p.id, p])`). `own(c)` daje parkingi, dla których `c` jest pierwszym chunkiem w tabeli z ich wpisem: wcześniejszych wpisów szuka wśród chunków, które dotykają pudełka parkingu, bo chunk z wpisem zawsze go dotyka (test). `near(box, r)` zbiera `own` z chunków w `r` plus najdłuższy bok parkingu (`CAR_PARK_SIDE` 256 m, przy krawężniku `KERB_PARK_SIDE` 150 m; na mapie z 5.12 254,3 i 148,7 m, test), w porządku całej mapy. `place(t)` to miejsce w tym porządku.
- `crowd-kerb-parks.ts`: pasy przy krawężniku w komórkach 32 m. Odsuwanie punktu (`pushOff`) zmienia punkt po każdym pasie, więc kolejność się liczy. Pętla bierze kolejny pas w porządku całej mapy, który jest przy punkcie w miejscu, gdzie punkt jest w danym kroku. Pas spoza komórki punktu nie jest przy nim, więc wynik jest ten sam co przy pętli po wszystkich pasach.
- `traffic-parking.ts`: pasy przy osi ulicy z `KERB_PARKS_LISTED.near` (minimum, więc kolejność się nie liczy).
- `kept-ways.ts` (wydzielone z `parked-room.ts`): drogi serwisowe i chodniki w komórkach 32 m. Każda leży w granicach swojego chunka (test), a zasięg to `KEPT_WAY_REACH` 6 m i pół przekątnej najdłuższego pojazdu.
- `remembrance.ts`: `REMEMBRANCE_PLACES` jest leniwe, `remembrancePlacesNear(box, reach)` bierze kamienie z chunków w pobliżu. Engine (`map-building.ts`) nadal czyta całą listę (sonda engine w B3c).
- `parked-cars.ts`: stałe najwyższego poziomu (zebry, ulice aut, przystanki, parkingi, odcinki wielopasmowe, pierścień placu, `SURFACE_PARKS`) liczą się przy pierwszym aucie, a nie przy imporcie. Treść i kolejność aut są bez zmian.

**Wynik równy main.** Skróty `ROAD_CHAINS`, `TRAFFIC_ROUTES`, `PARKED_CARS` (i etapów `parkedStages`), `SURFACE_PARKS`, `CROWD_LANES`, `CROWD_CHUNKS`, `WORLD_BARRIERS`, `WORLD_STREET_PROPS`, `WORLD_SCENERY`, `WORLD_CHUNKS`, `REMEMBRANCE_PLACES`, sceny targu, `FARA_FOUNDATIONS` i `LUBLIN_STREET_PROPS` są bit w bit równe main. To samo dotyczy zapytań punktowych `footGroundAt`, `onKerbPark`, `clearOfKeptWays` i `clearOfFurniture` na siatce 2,3 m przez każdy chunk z brzegami (185 266 punktów), `parkingShift` każdego łańcucha oraz `offKerbParks` i `offBarriers` pętli każdego chunka.

**Co czyta import (sonda z getterami, main a752ddd7 → B3b2a).** `parked-cars`, `parked-room`, `traffic-parking`, `crowd-kerb-parks` i `remembrance` nie czytają już treści przy imporcie. Ulice wszystkich 23 chunków i parkingi 20 chunków czyta teraz przy imporcie `traffic.ts`, bo `TRAFFIC_LANES` i trasy ruchu (skrzyżowania, zawracanie, strony jezdni) to jedna sieć całego miasta, liczona na najwyższym poziomie modułu i przez `traffic-system` przy imporcie. Dalej czytają: `crowd-barriers`, `fara-holo-plan`, `district-targ`, `props` (B3b2b), `places` (B3b3) i teren pod scenami (B3b3).

**Testy** (każdy plik poniżej 2 s lokalnie):
- `road-tiles.test.ts` (6):
  - `ROAD_CHAINS` równe przebiegowi naraz;
  - łańcuchy każdego z 23 chunków przy rejestrze, w którym są tylko chunki jego ulic, a reszta to duchy, równe całemu miastu;
  - brak chunka ulicy daje błąd z nazwą;
  - `chainsNear` znajduje każdy łańcuch z punktem w zasięgu, w porządku całej mapy;
  - niezmiennik: kawałki ulic w granicach chunka, ulice z nazwą, najszersza jezdnia w `SEGMENT_REACH`;
  - `footGroundAt` równe odniesieniu z siatką całego miasta, także w punktach przy segmentach obu użyć (tam kolejność się liczy).
- `street-content-tiles.test.ts` (6):
  - parkingi raz, w porządku całej mapy, i `near` równe filtrowi całości;
  - wyrocznia list całej mapy: `onKerbPark`, `offKerbParks` i `clearOfKeptWays` z komórek równe tym samym funkcjom nad listą całej mapy w jej porządku (`…Among`), na siatce 4,1 m przez każdy chunk z brzegami i przy rogach pasów do ich zasięgu, oraz `parkingShift` każdego łańcucha;
  - niezmienniki zasięgów;
  - import tych modułów czyta tylko chunki pod miejscami gry;
  - w czterech chunkach (Peowiaków, Radziwiłłowska, Podzamcze, Nabrzeże), przy rejestrze z chunkami tylko w zasięgu, `onKerbPark`, `clearOfKeptWays`, `offKerbParks` obrysów pasów, `remembrancePlacesNear` i `parkingShift` są równe całemu miastu;
  - brak sąsiada daje błąd z nazwą.
- `chain-seam-end.test.ts` (2): przypadki ułożone ręcznie i łańcuchy cięte na kaflach.

**Sondy mutacyjne** (jedna zmiana w źródle, testy powyżej; zielona sonda porównana ze skrótami main):
- czerwone: zasięg ulicy tylko z pierwszego chunka nazwy, łańcuchy chunka w porządku nazw zamiast mapy, łańcuchy chunka cięte na jego granicach, `SEGMENT_REACH` 0, komórka segmentów w odwrotnej kolejności, `listedOnce` bez szukania wcześniejszego wpisu, bez nawisu i z `KERB_PARK_SIDE` 0, komórka pasów bez zasięgu i w odwrotnej kolejności, drogi bez zasięgu nadwozia i z zasięgiem −1, pasy osi ulicy bez zasięgu 8 m, chunk-duch czytany przez komórkę pasów;
- zielone, skróty równe main: `chainsNear` bez marginesu `JOIN`, `pushOff` tylko z pasami pierwszej komórki punktu, kamienie pamięci bez zasięgu. Na mapie z 5.12 te zapasy nie zmieniają wyniku; zostają, bo wynikają z geometrii (kawałek ulicy sięga `JOIN` poza chunk, punkt odsunięty o 1 m może przejść do sąsiedniej komórki, zasięg zapytania kamieni).
Pierwsza runda miała cztery sondy zielone przy skrótach innych niż main (komórka pasów bez zasięgu i w odwrotnej kolejności, drogi bez zasięgu nadwozia, pasy osi bez zasięgu). Wyrocznia list całej mapy (test drugi wyżej) zamyka tę lukę.

**Pomiar (`pnpm bench:ab origin/main HEAD`, mediany z 6 par).** Test sesji: import `@seki/sim`, `GameSession`, nowa gra, teleport na Nabrzeże i 30 kroków.

| | main a752ddd7 | B3b2a |
|---|---|---|
| import `@seki/sim` | 1660 ms | 1679 ms |
| sterta po imporcie | 100 MB | 99 MB |
| ustawienie sesji | 1296 ms | 1284 ms |
| nowa gra | 665 ms | 669 ms |
| sterta po nowej grze | 242 MB | 243 MB |
| teleport i 30 kroków | 167 ms | 162 ms |

Cały test −2,5% (połowa par −4,6…−1,5%), czyli w szumie. B3b2a nie zmniejsza jeszcze tego, co liczy import, bo sieć ruchu przy imporcie czyta ulice i parkingi całego miasta (dług niżej). Zysk B3b2a to zasięgi pod testem, potrzebne w B3c. 12 plików testów sim, które czytają zmienione moduły (tłum, auta, ruch, `foot-zones`, kamienie, zawis w Lublinie), 4 pary: −4,3% (połowa par −9,5…+0,1%), więc Proxy i komórki nie spowalniają gorących pętli.

**Wzorce.**
- Lazy Load (Fowler, PoEAA) i Virtual Proxy (GoF), jak w B3b1: łańcuchy ulicy, komórki i listy per chunk liczone przy pierwszym użyciu.
- Segmentacja grafu dróg na kafle ze szwami (kafle wektorowe Mapbox Vector Tiles i OSM: linia przycięta na krawędzi kafla z buforem i sklejana przy rysowaniu). Różnica: nie sklejamy kawałków z kafla i bufora. Ulicę składamy z kawałków wszystkich chunków, w których warstwa `map` ją wymienia. Wynik nie zależy więc od tego, gdzie leżą granice kafli, a ślepy koniec na szwie wyłapuje skan (`chain-seam-end`).
- Spatial Partition (Nystrom): komórki 20 m i 32 m nad `SpatialHash` granic chunków.
- Indeks pomocniczy z warstwy trzymanej dla całego miasta (World Partition, dane „always loaded”): nazwy ulic per chunk z warstwy `map`.
- Memoizacja po grafie zależności (B3b1). Zasięg każdego czytelnika to stała z testem niezmiennika: najdłuższy bok parkingu, najszersza jezdnia, droga serwisowa. Dla łańcuchów zasięg wynika z danych (chunki z nazwą ulicy), nie ze stałej.

**Plan B3b2b.**
- `crowd-barriers.ts`: siatka odcinków barier (`SegmentGrid`) per komórka z chunków w pobliżu. `shiftAt` bierze maksimum, więc kolejność się nie liczy. Potrzebny niezmiennik: bariery w granicach chunka albo zasięg nawisu.
- `fara-holo-plan.ts`: `FARA_FOUNDATIONS` z chunków przy farze (stałe miejsce), w porządku chunków.
- `district-targ.ts`: budynki i meble z chunków przy `BAZAR_AREA`, `RUSKA_AREA` i radiach targu (`streetPropsNear`, `MAP_REACH.near`).
- `LUBLIN_STREET_PROPS` (`lublin/index.ts`, `props.ts`): `lazyRecord` po chunku z `decodePropTable` jednego chunka i jego kawałkami miejsc.

**Plan aut per kafel (osobny PR treści, decyzja (b)).** Auta przy krawężniku są kładzione po łańcuchach całej ulicy z jednym `ParkedClash`. Per kafel:
- każdy kafel 256 m kładzie auta wzdłuż łańcuchów swoich ulic (`chainsOf`, kawałek łańcucha w kaflu), z własnym `ParkedClash`;
- na krawędzi kafla zostaje przerwa przy krawężniku jak przy wjeździe (`JUNCTION_CLEAR`), więc auta dwóch kafli się nie nakładają;
- parkingi z alejkami i pasy przy krawężniku per kafel według środka parkingu albo pasa (`own` z `listedOnce` w kaflu);
- zmiana treści, więc `scan:diff`, przegląd kuratora i ręczne sprawdzenie flag G-978 (miejsce auta, nie numer).

**Dług dalej.**
- Sieć ruchu (`TRAFFIC_LANES`, `JUNCTION_ROUTES`, `CITY_ROUTES`, `TRAFFIC_ROUTES`, `traffic-system`) liczy się przy imporcie dla całego miasta, więc import nadal czyta ulice i parkingi wszystkich chunków. Trasy mają w id numer łańcucha w `ROAD_CHAINS` (`#k:`), a skrzyżowania, zawracanie i strony jezdni łączą łańcuchy różnych ulic. Ruch per kafel to nowy krok (B3b4 albo część B3c): trasy z id z łańcucha (nazwa i miejsce pierwszego kawałka) zamiast numeru, skrzyżowania per komórka, a pojazdy tylko na trasach wczytanych kafli.
- Zasięg łańcucha to cała ulica: na mapie z 5.12 najwyżej 654 m. Na cały Lublin to kilka kilometrów (Kraśnicka, Witosa, Andersa). Jeśli B3c tego nie udźwignie, ulice z polami ruchu trafiają do warstwy `map` (wyżej, ok. 7,5 MB tekstu na miasto).
- Zasięg parkingów to najdłuższy bok parkingu (256 m), więc odczyt sięga dwa razy tyle od miejsca zapytania. Duże parkingi (Nabrzeże, 254 m) wydłużają zasięg całego miasta. Węższy zasięg wymagałby parkingu przyciętego do chunka przy imporcie, co zmienia dane.
- `REMEMBRANCE_PLACES` w engine (`map-building.ts`) czyta całą listę, do sondy engine w B3c (`remembrancePlacesNear` gotowe).
- Pamięci podręczne nowych komórek (`foot-zones`, `crowd-kerb-parks`, `kept-ways`, `STREETS` i `own` w `listedOnce`) rosną bez unieważniania, jak `CELLS` z B3b1. Rejestr B3c czyści je razem z kaflem.
- Uwagi weryfikatora i kuratora #1406 (przed B3c): `streetChainsOf` bierze chunki ulicy tylko z warstwy `map`, więc chunk z kawałkiem ulicy bez wpisu w warstwie (albo z nieaktualnym wpisem) cicho ucina łańcuch; bezpiecznik w `of(c)` (każda nazwa ulicy z chunka `c` ma `c` w swoim zasięgu, inaczej błąd z nazwą) i wpis z id spoza listy chunków z jasnym błędem. Proponowane kontrole skanu: `chain-seam-end` także na szwach chunków (baza 0 dla aut, 5 z dostawami), `chain-piece-uncovered` (każdy kawałek ulicy z ruchem leży na łańcuchu, baza 0), `district-seam-end` (ślepe końce reguły `kanal` poza murami, baza 6, T-394), `chain-lanes-flip` (metry, na których OSM ma 1 pas, a łańcuch co najmniej 2; baza 94 m, ADR-0105 pkt 3), ważna, gdy łańcuch obejmie kilkukilometrową ulicę. Bezpiecznik i `chain-piece-uncovered` zrobione w B3b2b.

#### Wykonanie (B3b2b, 5.12)
Zakres: `crowd-barriers`, `fara-holo-plan` (z czytelnikami w `fara-holo.ts`), `district-targ` i `LUBLIN_STREET_PROPS` (`lublin/index.ts`, `props.ts`, `construction.ts`). Do tego bezpiecznik łańcuchów ulic i kontrola skanu `chain-piece-uncovered` z uwag #1406. Auta per kafel (osobny PR treści) i B3b3 nie wchodzą.

**Zasięgi zależności i koszt przy imporcie (main 9360c0ac, sonda z getterami na treści chunków i tabeli mebli, profil CPU i sterty przypisany do modułu czytającego).**
- `crowd-barriers`: siatka odcinków barier (`SegmentGrid`) wszystkich 23 chunków, 1193 odcinki, 7,5 ms i 1,0 MB. Import przycina linię bariery do chunka, który ją wpisuje (0 m poza granicami; 89 barier leży w kilku chunkach jako kawałki). Punkt pętli czyta odcinki, których pudełko leży w `BARRIER_REACH` = `INSIDE_REACH` + `ALONG_ROOM` = 2,25 m, a przesunięcie to maksimum, więc kolejność się nie liczy.
- `fara-holo-plan`: bariery 23 chunków, 12,7 ms i 0,44 MB. 9 przebiegów fundamentów leży w jednym chunku (`stare-miasto-1-1`), w pudełku 657,6–695,7 × 23,7–60 m. `FARA_OPENINGS` i `FARA_HOLO_OUTLINES` w `fara-holo.ts` liczyły je przy imporcie, a kawałki ruin (`ruinPieces`) przeglądały bariery wszystkich chunków.
- `district-targ`: budynki 23 chunków trzy razy (radia), 29,4 ms i 1,7 MB. Lokal leży najwyżej 32,3 m poza granicami chunka, który wpisuje jego budynek, a budynek jest wpisany do jednego chunka. Stragany targów czytają meble przez `streetPropsNear` (Bazar: 4 chunki Podzamcza, Targ na Ruskiej: 4, z dwoma pierścieniami `chunkStreetProps`).
- `LUBLIN_STREET_PROPS`: dekodowanie tabeli mebli wszystkich 23 chunków, 7,6 ms i 1,9 MB. Wiersz chunka zależy tylko od siebie i od kawałków budów w jego granicach (127 kawałków w 3 chunkach Krakowskiego), czyli zasięg 0.

**Rozwiązanie.**
- `crowd-barriers.ts`: odcinki barier w komórkach 16 m (`BARRIER_CELL`), liczone przy pierwszym punkcie w komórce z chunków w `BARRIER_REACH` od komórki (`MAP_REACH.near`) i z odcinków, których pudełko leży tak blisko. Każdy punkt leży w swojej komórce, więc komórka ma każdy odcinek w zasięgu punktu. `offBarriers(loop, near)` przyjmuje źródło barier; `barriersAmong(chunks)` to dawna siatka całej mapy, odniesienie dla testów.
- `fara-holo-plan.ts`: `FARA_FOUNDATIONS` to `lazyArray` z chunków przy `FARA_RUINS_BOX` (655–698 × 21–62 m) w kolejności tabeli. `fara-holo.ts`: `FARA_OPENINGS` i `FARA_HOLO_OUTLINES` leniwe jak `FARA_HOLO_FACETS`, `ruinPieces` z chunków przy placu (`MAP_REACH.near`) zamiast przeglądu wszystkich.
- `district-targ.ts`: `venueNear(layer, kind, x, z)` szuka lokalu w warstwie `map` kafli, którą gra trzyma dla całego miasta (B3a) i która ma lokale budynków. Radia nie czytają więc treści żadnego chunka, a warstwę tylko w `VENUE_OVERHANG` (40 m) od punktu. Różnica wobec planu z B3b2a (`MAP_REACH.near` po treści): radio z treści wymagałoby kafla Podzamcza przy imporcie, a `SCENE_RADIOS` czyta engine przy starcie. Stragany już szły przez `streetPropsNear`.
- `lublin/index.ts`: `LUBLIN_STREET_PROPS` to `lazyRecord`. Wiersz chunka dekoduje `decodePropRow` przy pierwszym pytaniu, a kawałki budów przypisuje `sitePiecesByChunk` z samych granic chunków. Klucze to klucze tabeli, potem chunki tylko z kawałkami budów, jak przy dekodowaniu całości (`withSitePieces` zostaje dla testów).

**Bezpiecznik łańcuchów ulic (uwagi weryfikatora i kuratora #1406).** `streetChainsOf` sprawdza przy każdym zbiorze chunków (`of`, `near`, `all`), że każda nazwa ulicy z kawałków chunka ma ten chunk w swoim zasięgu z warstwy `map`. Inaczej rzuca błąd „street X: chunk Y has a piece of it, but the map layer does not name it there”. Wpis warstwy z id spoza tabeli daje „map layer: chunk … names streets, but the city's table has no such chunk” zamiast „reading 'streets'”. Test z usuniętym wpisem ulicy w warstwie (dwa chunki) pada bez bezpiecznika: sonda R1 i R2 niżej.

**Kontrola skanu `chain-piece-uncovered`** (`tools/glitch-scan/test/chain-piece-uncovered.ts`, propozycja K2 kuratora #1406). Każdy punkt kawałka ulicy z ruchem (`trafficPiecesOf`: końce i środki odcinków) leży najwyżej 5 cm od łańcucha tej samej nazwy i użycia. Na main i na gałęzi 0 miejsc, bez pliku bazy. Łańcuchy całej mapy bez jednego chunka dają znaleziska tylko w nim (test). To druga linia za bezpiecznikiem: łapie ubytek, który ominąłby `streetChainsOf`. Kontrole K1, K3 i K4 zostają w długu.

**Co czyta import (sonda z getterami, main 9360c0ac → B3b2b).** `crowd-barriers`, `fara-holo-plan` i `district-targ` nie czytają treści przy imporcie. Bariery czyta dopiero tłum przy `Simulation.create` (12 chunków pod pętlami placów i uliczek). Tabelę mebli czytają przy imporcie sceny przez `streetPropsNear` z dwoma pierścieniami: `plac-zamkowy-detail` 15 chunków, `crowd-seats` 4, `activity-spots` 2 i `katedralny-detail` 2. Razem to wciąż 23 chunki, ale już po miejscach scen (B3b3), nie przez dekodowanie całej tabeli. Import `@seki/sim` czyta dalej treść wszystkich chunków przez `places` (B3b3), sieć ruchu (`traffic.ts`, dług B3b2a) i teren pod scenami (B3b3).

**Wynik równy main.** Skróty są bit w bit równe main 9360c0ac w dwóch kolejnościach pierwszych zapytań (zwykłej i z Farą oraz meblami chunków od końca tabeli na początku):
- listy: `ROAD_CHAINS`, `TRAFFIC_ROUTES`, `PARKED_CARS`, `CROWD_LANES`, `CROWD_CHUNKS`, `WORLD_BARRIERS`, `WORLD_STREET_PROPS`, `WORLD_SCENERY`, `ROOM_DETAIL_SCENERY`, `GAME_PROPS`, `WORLD_CHUNKS`, `REMEMBRANCE_PLACES`;
- sceny: `TARG_MARKET_DETAIL`, `HEBI_BULBS`, `SCENE_LAMP_GROUPS`, `TARG_RADIOS`, `SCENE_RADIOS`, stragany i lampy targów, girlandy i neony (`MARKET_FESTOONS`, `MARKET_NEON_EDGES`), `FARA_FOUNDATIONS`, `FARA_OPENINGS`, `FARA_HOLO_FACETS`, `FARA_HOLO_INNER`, `FARA_HOLO_OUTLINES`;
- `LUBLIN_STREET_PROPS` (wpisy i kolejność kluczy) i `streetPropsView` każdego chunka;
- `offBarriers` 25 936 pętli: pierścienie w czterech odległościach od granic każdego chunka w obie strony i małe pętle co 6,3 m przez każdy chunk z brzegami.

Złoty hash bez zmian, `hashes:check` i `tables:check` zielone, `pnpm scan:diff origin/main report`: 4801 → 4801, żaden klucz nie przybył ani nie ubył.

**Testy** (`street-scenery-tiles.test.ts`, 10 testów, razem ok. 1,4 s, najdłuższy 0,7 s; `road-tiles.test.ts` +1; `chain-piece-uncovered.test.ts` 2):
- niezmienniki zasięgów: linie barier w granicach chunka, przebiegi fundamentów w `FARA_RUINS_BOX`, lokale w `VENUE_OVERHANG`;
- wyrocznia siatki całej mapy: `offBarriers` z komórek równe `offBarriers` nad `barriersAmong(MAP_CHUNKS)` dla pętli przez każdy chunk i pasów wzdłuż każdego odcinka bariery (ponad 1000 pętli przesuniętych), a kontrakt `barriersNear` (zbiór odcinków w zasięgu) przy końcach każdego odcinka;
- meble chunka równe dekodowaniu całej tabeli z kawałkami budów, w trzech kolejnościach pierwszych pytań, każda w osobnym grafie modułów;
- `venueNear` w warstwie `map` równe dawnemu przeglądowi treści wszystkich chunków przy każdym lokalu miasta i trzech punktach obok;
- import modułów nie czyta treści chunków ani tabeli mebli poza chunkami miejsc gry;
- w czterech chunkach (Fara, targi, Nabrzeże, Krakowskie) przy rejestrze z chunkami tylko w zasięgu barier (16 + 2,25 m) pętle i meble są równe całemu miastu, a fundamenty z samym `stare-miasto-1-1`;
- brak sąsiada daje błąd z nazwą chunka (bariery, meble, fundamenty);
- przypadki ułożone ręcznie: chunki 2 m od siebie z murem za szczeliną komórki, fundamenty w dwóch chunkach tabeli, dwa lokale w równej odległości.

**Sondy mutacyjne** (jedna zmiana w źródle, testy powyżej z `crowd-barriers`, `fara-holo`, `lublin-props`, `construction-sites`, `district-targ`; zielona sonda porównana ze skrótami main): 19, z czego 18 czerwonych.
- Czerwone: komórka barier bez zasięgu chunków (dopiero po teście ręcznym ze szczeliną), odcinki tylko przecinające komórkę, połowa zasięgu (dopiero po teście kontraktu), tylko chunk pod punktem, komórka czytająca chunki 300 m dalej; Fara w odwrotnej kolejności i ze zwężonym pudełkiem (dopiero po teście z dwoma chunkami), Fara z całego miasta; meble bez kawałków budów, z kawałkami przed własnymi, z kluczami budów na początku, z rodzajami w odwrotnej kolejności, z dekodowaniem całej tabeli przy pierwszym pytaniu; lokale bez nawisu, w odwrotnej kolejności warstwy i z ostatnim przy remisie (dwie ostatnie dopiero po teście ręcznym); łańcuchy bez bezpiecznika i bez sprawdzenia wpisu spoza tabeli.
- Zielona: komórka barier z chunkami w odwrotnej kolejności. Przesunięcie to maksimum po odcinkach, więc kolejność nie zmienia wyniku z założenia; skróty równe main.

W pierwszej rundzie 6 sond było zielonych przy skrótach równych main (na dzisiejszych danych żadna bariera nie stoi tuż za szczeliną komórki, fundamenty leżą w jednym chunku, a lokale nie mają remisów). Pilnują ich teraz przypadki ułożone ręcznie i kontrakt komórek.

**Pomiar (`pnpm bench:ab origin/main HEAD`, 6 par przeplatanych, load 1,4–1,9).** Test sesji: import `@seki/sim`, `GameSession`, nowa gra, teleport na Nabrzeże i 30 kroków. Mediany (main bez pierwszego, zimnego przebiegu):
- import `@seki/sim` 1497 → 1437 ms, sterta po imporcie 99 → 100 MB;
- ustawienie sesji 1157 → 1166 ms;
- nowa gra 579 → 607 ms, sterta po nowej grze 237 → 238 MB;
- teleport i 30 kroków 147 → 151 ms, sterta na końcu 252 → 251 MB.

Cały test +0,3% (połowa par −3,2…+2,5%), czyli w szumie. 12 plików testów sim, które czytają zmienione moduły (tłum, bariery, Fara, targ, girlandy, meble, budowy), 4 pary: pierwsza z zimną pamięcią main, w trzech pozostałych −4,5%, +4,9% i −4,3%, więc komórki barier i `lazyRecord` mebli nie spowalniają gorących pętli. Paczka `settings.js` 3357,06 → 3358,14 kB (gzip 1035,35 → 1035,58 kB). Import nie maleje wyraźnie, bo dekodowanie mebli przeszło do scen (`plac-zamkowy-detail` i inne), które i tak czytają wszystkie chunki przez dwa pierścienie, a reszta kosztu importu to `places`, sieć ruchu i teren pod scenami. Zysk B3b2b to zasięgi pod testem i moduły, które nie czytają treści przy imporcie, potrzebne w B3c.

**Wzorce.**
- Lazy Load (Fowler, PoEAA) i Virtual Proxy (GoF), jak w B3b1 i B3b2a: komórki barier, fundamenty, wiersze mebli liczone przy pierwszym użyciu.
- Spatial Partition (Nystrom): komórki 16 m nad `SpatialHash` granic chunków. Różnica wobec komórek pasów i dróg z B3b2a: wynik to maksimum, więc w komórce nie trzeba porządku całej mapy.
- Indeks pomocniczy z warstwy trzymanej dla całego miasta (World Partition, dane „always loaded”), jak nazwy ulic w B3b2a: lokale budynków z warstwy `map` dla radiów targu.
- Memoizacja po grafie zależności: zasięg każdego czytelnika to stała z testem niezmiennika (`BARRIER_REACH`, `FARA_RUINS_BOX`, `VENUE_OVERHANG`).
- Fail-fast (Shore, „Fail Fast”, IEEE Software 2004) w bezpieczniku łańcuchów: niespójna warstwa `map` kończy się błędem z nazwą ulicy i chunka zamiast cicho uciętego łańcucha.

**Dług dalej.**
- Auta per kafel (osobny PR treści, decyzja (b), plan w B3b2a).
- B3b3: `places` (budynki wszystkich chunków przy imporcie), sceny z `groundY` przy imporcie oraz sceny, które czytają meble przez dwa pierścienie (`plac-zamkowy-detail` 15 chunków, `crowd-seats`, `activity-spots`, `katedralny-detail`). `district-targ` czyta dalej `places` (`nearestWall`, `inBuilding`) dla żarówek Hebi i teren pod radiami i lampami. Moduł w całości nie zaimportuje się z częścią miasta, dopóki B3b3 nie przeniesie `places`.
- B3c: komórki barier (`cells` w `crowd-barriers.ts`), `perChunk` odcinków i wiersze `LUBLIN_STREET_PROPS` rosną bez unieważniania. Rejestr B3c czyści je razem z kaflem. `LUBLIN_STREET_PROPS` wylicza wszystkie wiersze przy wypisaniu kluczy (`Object.keys`, `Object.entries`), jak każdy `lazyRecord`.
- Kontrole skanu K1 (`chain-seam-end` na szwach chunków), K3 (`district-seam-end`, T-394) i K4 (`chain-lanes-flip`) z przeglądu #1406.
- Sieć ruchu przy imporcie (dług B3b2a).

#### Wykonanie (B3b3a, 5.12)
B3b3 nie mieści się w jednym PR-ze, więc jest podzielone na dwie części:
- **B3b3a (ten PR, sim):** mury budynków do stawiania treści (`places.ts`) per chunk i leniwie, `landmarksNear` per chunk, chunk klucza postaci z punktu przed odsunięciem od muru, teren pod klockami scen W-3 i myjni tylko dla budynków, które ich dotykają, oraz kontrole skanu K1 i K2b;
- **B3b3b (sim):** sceny i treść, które przy imporcie stawiają się na terenie albo czytają meble, liczone przy pierwszej potrzebie, z leniwymi miejscami postaci (plan niżej).

Powód podziału: sceny to ok. 20 modułów treści, których wartości z najwyższego poziomu czytają inne moduły (np. `KANAL_PROPS` liczy skrzynię Tetsu z `KANAL_SPOTS.tetsu`) i engine przy starcie (`SCENE_*`, `ROOM_DETAIL_SCENERY`). Każda leniwa scena zmienia więc swoich czytelników i potrzebuje własnego dowodu równości (skróty scen, `orto:diff` w ramkach Bramy Krakowskiej, Placu Zamkowego i nabrzeża Bystrzycy). Leniwe miejsca postaci potrzebują przy tym murów per chunk, bo inaczej pierwsze miejsce czytałoby budynki całego miasta. Dlatego B3b3a idzie pierwsze.

**Pomiar przed zmianą (main b1b5727a, node, sonda z getterami na treści chunków i tabeli mebli, profil CPU i sterty przypisany do modułu czytającego, 2 przebiegi bez getterów).** Import `@seki/sim` trwa 2270–2379 ms ściany, z czego 1,37–1,38 s to transformacja i runner vitest, a sterta po GC rośnie o 81 MB. `Simulation.create` Lublina trwa 1966–2155 ms (+11,6 MB).
- `places.ts`: przy imporcie budynki 23 chunków (obrysy, mury i dwie siatki całego miasta na najwyższym poziomie), 46–53 ms CPU, 2,4 MB sterty. Wymuszają to wszystkie moduły, które przy imporcie stawiają postacie i rzeczy przez `spotNear` i `againstWall`. `encounter-rewards` pyta o 28 punktów we wszystkich czterech dzielnicach, a `district-kanal`, `territory-groups`, `grodzka-detail`, `rynek-detail`, `kanal-underground` i inne o kolejne. Zasięg wyniku to najbliższy mur od punktu (przeszukiwanie pierścieniami komórek 16 m), czyli zależy od danych, a nie od stałej.
- `landmarksNear` (`lublin/index.ts`): przy `Simulation.create` budynki 23 chunków (25–29 ms), bo przy pierwszym widoku budynku liczy zabytki całego miasta. Zasięg: `LANDMARK_CLEAR` (5 m) od obrysu budynku.
- `cleared-buildings.ts`: przy imporcie teren pod wszystkimi klockami W-3 i myjni (`SET_PIECE_BLOCKS`), także dla budynku na drugim końcu miasta.
- Sceny z terenem przy imporcie (CPU modułu wymuszającego, bez getterów): `car-wash-detail` 113–152 ms, `tessen-w3/quay` 110–113, `crowd-seats` 84–101, `plac-zamkowy-detail` 56, `metro` 39–60, `activity-spots` 31–40, `brama-detail` 22–41, `katedralny-detail` 15–21, `district-targ` 12–16, `alchemia/arkady` z `plaza` 12–14. Czytelnicy terenu (`shape`, `abutments`, `terrain`, `decks`, `steep-ways`) to razem ok. 350 ms. Meble przez dwa pierścienie czytają `plac-zamkowy-detail` (15 chunków), `crowd-seats` (4), `activity-spots` (2) i `katedralny-detail` (2). Do tego `traffic.ts` 157–207 ms (dług sieci ruchu z B3b2a).

Pliki pomiaru: sonda `zz-b3b3-probe.test.ts` poza commitem, wyniki w raporcie agenta.

**Rozwiązanie.**
- `places.ts`: `buildingWalls(chunks, reach)` trzyma mury i obrysy w siatce 16 m jak dotąd, ale wypełnia ją chunk po chunku. Komórka jest gotowa, gdy wczytano wszystkie chunki, których granice poszerzone o `BUILDING_OVERHANG` (40 m; na danych 35,6 m, test) jej dotykają. Wtedy komórka ma te same mury co siatka całej mapy. `nearestWall` szuka pierścieniami jak na main i przed odczytem pierścienia wczytuje jego komórki. `inBuilding` wczytuje komórkę punktu. Remis odległości rozstrzyga ranga muru w porządku całej mapy (miejsce chunka w tabeli, potem miejsce muru w chunku), a najbliższy według (odległość, ranga) nie zależy od kolejności, w jakiej mury przyszły. Szukanie poza `MAX_RING` wczytuje wszystkie chunki, jak przegląd wszystkich murów na main.
- `lublin/index.ts`: `landmarksNear(b)` bierze zabytki (`landmarkRing`, per chunk) z chunków w `LANDMARK_CLEAR` + `BUILDING_OVERHANG` od pudełka obrysu, w porządku tabeli, i filtruje je jak `nearLandmarks` (`landmarksWithin` w `vertical.ts`). `nearLandmarks` całego miasta zostaje jako odniesienie.
- `cleared-buildings.ts`: klocek sceny ma pudełko bez terenu, a to, czy stoi na ziemi, liczy się leniwie i tylko dla budynku, którego pudełko dotyka klocka. Budynek z dala od W-3 i myjni nie czyta terenu Nabrzeża.
- `world-map.ts`: `actorChunkOf(a)` to chunk punktu, o który treść pytała `spotNear` albo `againstWall` (`spotAnchor`, tablica `WeakMap` wyniku do punktu), a dla innych postaci chunk ich miejsca. `WORLD_CHUNKS[i].actors`, a więc klucze w `KeyIndex` i kolejność id postaci w chunku, biorą chunk z tego punktu.

**Klucze postaci i zapis.** Postacie z kotwicą: 29 ze 112 (Hideo, Tetsu, Mei i Hebi grup terytoriów: te, których miejsce dał `spotNear` albo `againstWall` i które trzymają ten sam obiekt; mur przesuwa je najwyżej o 6,93 m). Chunk z kotwicy jest równy chunkowi miejsca dla wszystkich 112 (test), więc klucze, kolejność postaci w chunkach, id bytów i zapis są jak na main. `SAVE_SCHEMA_VERSION` bez zmian, migracja niepotrzebna, wpis w ADR-0116 też. Zapis i wczytanie postaci sprawdzają istniejące testy sesji (app: `lublin-save`, `save-*`) i persistence, zielone. Kotwica sama nie zmniejsza jeszcze kosztu importu: miejsca postaci liczą się przy imporcie, bo treść czyta je w wyrażeniach najwyższego poziomu (B3b3b). Daje za to klucz, który nie zależy od murów, więc leniwe miejsce w B3b3b nie zmieni ani klucza, ani chunka.

**Co czyta import (sonda z getterami, main b1b5727a → B3b3a).** `places` nie czyta już budynków całego miasta na najwyższym poziomie, tylko chunki w zasięgu punktów, o które pyta treść: np. `crowd-seats` 4 chunki, `kanal-underground` 4, `plac-zamkowy-detail` 5, `territory-groups` 4, `district-kanal`, `grodzka-detail` i `katedralny-detail` po 2. Na mapie z 5.12 suma to wciąż 23 chunki, bo punkty treści leżą we wszystkich dzielnicach (same nagrody spotkań: 28 punktów). `landmarksNear` przy `Simulation.create` czyta 6 chunków zamiast 23 (budynki w pierścieniach startu). Teren pod scenami, meble scen i sieć ruchu czytają dalej jak na main.

**Wynik równy main.** Skróty sondy `zz-b3b3-digest` są równe main b1b5727a w dwóch kolejnościach zapytań (od pierwszego i od ostatniego chunka): `nearestWall` z `facing` i bez niego oraz `inBuilding` w 80 858 punktach siatki 3,7 m przez każdy chunk z brzegiem 7,3 m (18 144 punkty w budynkach) i w trzech punktach daleko poza mapą; miejsca i kąty wszystkich 112 postaci, `KANAL_SPOTS`, postacie grup terytoriów, klucze postaci w każdym chunku, widoki wszystkich 821 budynków (z warstwą pionową i zabytkami), `WORLD_SCENERY`, `ROOM_DETAIL_SCENERY`, `WORLD_STREET_PROPS`, `CROWD_LANES`, `CROWD_CHUNKS`, `PARKED_CARS` i `TRAFFIC_ROUTES`. Złoty hash bez zmian, `hashes:check` i `tables:check` zielone, `pnpm scan:diff origin/main report`: suma 4803 → 4803, żaden klucz nie przybył ani nie ubył (po scaleniu main 178ecaed z G-1122), a nowe rodzaje K1 i K2b mają 0 miejsc.

**Testy** (`places-tiles.test.ts`, 8 testów, razem ok. 3,7 s, najdłuższy 1,6 s):
- niezmiennik: obrys budynku najwyżej `BUILDING_OVERHANG` poza chunkiem, który go wpisuje, a każdy budynek w jednym chunku;
- mury wczytywane chunk po chunku równe siatce wypełnionej od razu (`nearestWall` w obie strony i `inBuilding` na siatce 6,1 m przez każdy chunk z brzegiem) i przeglądowi wszystkich murów (siatka 41,3 m i punkty daleko poza mapą);
- pierwsze pytanie do świeżych murów (nic jeszcze nie wczytano) równe całemu miastu: w narożnikach budynków wystających ponad 10 m poza swój chunk, na siatce 37,3 m, w miejscach z przeglądu kuratora i poza mapą;
- zasięg: zapytanie czyta tylko chunki w odległości najbliższego muru + 2 komórki + `BUILDING_OVERHANG` od punktu, a `inBuilding` w komórce + `BUILDING_OVERHANG`; dla `againstWall` (`nearestWall` z `facing`) odległość to `max(d, d_facing)`, bo mur zwrócony do punktu bywa dalej niż najbliższy (dopisek k1415, test od B3b3b1);
- przy rejestrze z chunkami tylko w tym zasięgu (reszta to duchy) wynik w miejscach z przeglądu kuratora (Brama Krakowska, Plac Zamkowy, nabrzeże Bystrzycy) i w rogach oraz środkach chunków jest równy całemu miastu; nabrzeże z samymi chunkami Nabrzeża też, a brak chunka pod punktem daje błąd z jego nazwą;
- przypadki ułożone ręcznie: budynek wystający 35 m do komórek sąsiedniego chunka, budynek wystający 38 m do komórki na wschód od komórki pytanej wcześniej i zabytek wystający 30 m, przy którym stoi budynek sąsiedniego chunka (`landmarksNearIn` nad własnymi chunkami);
- `landmarksNear` każdego budynku równe `nearLandmarks` całego miasta, a budynki przy zabytkach z listy kuratora (Brama Krakowska, Wieża Trynitarska, Archikatedra, Brama Grodzka, Dominikanie) znajdują je w osobnym grafie modułów z rejestrem, w którym są tylko chunki w 45 m od budynku. Trybunał, Zamek, Donżon i Kaplica nie mają budynku w `LANDMARK_CLEAR`;
- chunk z kotwicy równy chunkowi miejsca dla każdej postaci, klucze `WORLD_CHUNKS` w kolejności jak przy przydziale z miejsca, a punkt w `krakowskie-0-0`, który `spotNear` przenosi do `krakowskie-1-0`, zostaje w `krakowskie-0-0` (kopia miejsca traci kotwicę).

**Kontrole skanu K1 i K2b** (uwagi kuratora #1406 i #1409):
- `chain-piece-uncovered-chunk`: kawałki ulic z ruchem każdego chunka wobec łańcuchów, o które pyta ten chunk (`chainsOf`). To ścieżka części miasta, której `all()` nie sprawdza. Wynik: 0 miejsc, bez pliku bazy. Chunk, który dostaje łańcuchy poprzedniego chunka, daje ponad 20 znalezisk (test).
- `chain-seam-end-chunk`: koniec łańcucha aut najwyżej 1 m od szwu chunków, także wewnątrz kafla, gdy ulica tej nazwy idzie dalej. Wynik: 0 miejsc. Łańcuchy składane chunk po chunku dają więcej znalezisk niż na szwach kafli (test).

**Sondy mutacyjne** (jedna zmiana w źródle; testy `places-tiles`, `lublin-vertical`, `flee-wall`, `contract-site-cleared`, `chain-seam-end`, `chain-piece-uncovered`; zielona sonda porównana ze skrótami main): 14, z czego 13 czerwonych.
- Czerwone: komórka bez nawisu i z połową nawisu, ranga muru bez miejsca chunka, remis dla późniejszego chunka, pierścień bez wczytania komórek, `inBuilding` bez wczytania komórki, przegląd poza `MAX_RING` bez wczytania reszty, komórka na wschód od pytanej uznana za gotową; zabytki bez nawisu, w odwrotnej kolejności chunków i z całego miasta; chunk postaci z miejsca po odsunięciu i bez kotwic.
- W pierwszej rundzie 6 z nich było zielonych przy skrótach równych main (połowa nawisu, `inBuilding` bez wczytania, przegląd bez wczytania, komórka na wschód, zabytki bez nawisu, chunk z miejsca po odsunięciu): test siatki pytał jednych murów o całe miasto, więc chunki wczytane wcześniej zakrywały brakujące, a na danych żaden zabytek nie wystaje tak, by sąsiad go zgubił. Zamykają je teraz pytania do świeżych murów, przypadki ułożone ręcznie i punkt przeniesiony przez granicę chunka.
- Zielona: klocek sceny nad ziemią liczony jak stojący. Reguła jest ta sama co na main (zmienia się tylko kolejność warunków), a na mapie z 5.12 każdy ze 139 takich klocków W-3 i myjni leży w prostokącie `CLEARED_BUILDINGS`, więc budynek pod nim i tak ustępuje; skróty równe main.

**Pomiar (`pnpm bench:ab origin/main HEAD`).** Test sesji: import `@seki/sim`, `GameSession`, nowa gra, teleport na Nabrzeże i 30 kroków; 6 par przeplatanych, load 1,6–2,0, mediany (main bez pierwszego, zimnego przebiegu):
- import `@seki/sim` 1526 → 1511 ms, sterta po imporcie 98 → 99 MB;
- ustawienie sesji 1182 → 1124 ms;
- nowa gra 657 → 589 ms, sterta po nowej grze 239 → 240 MB;
- teleport i 30 kroków 154 → 158 ms, sterta na końcu 253 → 254 MB.

Cały test −3,5% (połowa par −4,5…−3,0%), czyli w szumie. 11 plików istniejących testów sim i app, które pytają o mury i zabytki (tłum, grupy terytoriów, ucieczka pod mur, patrole, targ, skrzyżowania, girlandy, warstwa pionowa, zapis Lublina, start W-3 z zapisem), 4 pary: pierwsza z zimną pamięcią main, w trzech pozostałych +1,7%, +7,8% i −8,9%, więc wczytywanie komórek nie spowalnia gorących pętli (`nearestWall` i `inBuilding` tłumu, aut i skrzyżowań). Sonda bez getterów (2 przebiegi): `places` przy imporcie 46–47 → 55–67 ms CPU i 2,2–2,4 → 2,7–2,8 MB sterty (rangi murów i komórki gotowe, a na dzisiejszej mapie i tak wchodzą wszystkie chunki), przy `Simulation.create` 285–289 → 282–298 ms; `landmarksNear` przy `Simulation.create` 25–29 → 10–11 ms. Mapa 0,95 km², bez zmian.

**Wzorce.**
- Lazy Load (Fowler, PoEAA) nad Spatial Partition (Nystrom, „Game Programming Patterns”): siatka murów 16 m wypełniana chunk po chunku. Różnica wobec Unreal World Partition (komórka wczytywana, gdy zbliży się źródło): komórka liczy się jako gotowa dopiero, gdy są w niej wszystkie chunki, które mogą coś do niej wpisać (domknięcie po zależnościach, jak w memoizacji z grafem zależności z B3b1). Wynik nie zależy więc od tego, co wczytano wcześniej.
- Wyszukiwanie najbliższego sąsiada pierścieniami komórek (ring search po siatce, jak w k-NN na gridzie): bez zmian, tylko z wczytywaniem komórek po drodze. Zasięg wynika z danych (odległość najbliższego muru), a nie ze stałej.
- Extension Object / tablica poboczna (`WeakMap` wyniku do kotwicy): kotwica miejsca bez zmiany typu `Vec3`, który czyta cała treść. Różnica: kotwica ginie przy kopii (`{ ...p }`), a wtedy chunk liczy się z miejsca. Na mapie z 5.12 daje to ten sam chunk (test), a B3b3b zastępuje tablicę leniwym punktem z kotwicą.

**Plan B3b3b.**
- Leniwe miejsce (Virtual Proxy, GoF): `spotNear`, `againstWall` i miejsca na terenie (`ground(x, z)`, `{ x, y: groundY(x, z), z }`) dają punkt z kotwicą, którego `x`, `y` i `z` liczą się przy pierwszym odczycie. `ActorDef.spawn.position` jest takim punktem, więc `KeyIndex` (klucz, warunek, chunk z kotwicy) nie czyta ani murów, ani terenu. Do sprawdzenia: kształty obiektów w gorących pętlach (pozycje kopiowane przy spawnie) i zapis (pola jako gettery są wyliczalne, JSON i `structuredClone` je czytają).
- Sceny z terenem przy imporcie jako `lazyArray` albo `lazy`, a ich czytelnicy na pierwsze użycie: `alchemia/arkady` (`LANDING_TOP` z `mapHeight`), `alchemia/plaza`, `car-wash-detail`, `tessen-w3/quay`, `metro`, `brama-detail`, `plac-zamkowy-detail`, `crowd-seats` (czyta też miejsca wszystkich postaci przy imporcie), `activity-spots`, `katedralny-detail`, `kanal-underground`, `district-kanal`, `grodzka-detail`, `rynek-detail`, `deptak-detail`, `lubartowska-detail`, `territory-groups`, `encounter-rewards`, `contract-plans`, `schedules`, `devices`.
- Sceny czytające meble przez dwa pierścienie (`plac-zamkowy-detail`, `crowd-seats`, `activity-spots`, `katedralny-detail`) przy pierwszej potrzebie.
- `GAME_PROPS` i `GAME_ACTORS` per chunk: kolejność id zostaje (ADR-0014), więc listy zostają globalne, ale ich elementy są leniwe, a przydział do chunka idzie z kotwic.
- Engine czyta część scen przy starcie (`SCENE_RADIOS`, `ROOM_DETAIL_SCENERY`, `SCENE_LAMP_GROUPS`): dla nich B3c wczytuje kafle w `TERRAIN_RANGE` pod sceną, a sonda engine (B3c) mierzy, które to są.
- Dowód: skróty scen i miejsc równe main, `orto:diff --box` w ramkach Bramy Krakowskiej, Placu Zamkowego i nabrzeża Bystrzycy z 0 zmian, test chunków-duchów dla każdej sceny w zasięgu jej terenu, sonda z getterami (import nie czyta treści żadnego chunka poza miejscami gry z B3b1).

**Dług dalej.**
- B3b3b (wyżej). Do tego czasu import czyta budynki w zasięgu punktów treści (na dzisiejszej mapie wszystkie 23 chunki), teren pod scenami i meble scen.
- B3c: siatka murów (`walls`, `wallGrid`, `outlineGrid`, `ready`) i `perChunk` zabytków rosną bez unieważniania. Rejestr B3c czyści je razem z kaflem, a komórkę, której chunk wyjeżdża, oznacza jako niegotową.
- Zasięg `nearestWall` zależy od danych: punkt bez muru w 640 m (`MAX_RING`) wczytuje całe miasto, jak przegląd wszystkich murów na main. Na mapie z 5.12 nie pyta tak żaden punkt treści (najdalszy mur w sondzie: punkty daleko poza mapą w teście). Przy całym Lublinie do decyzji: górna granica zasięgu z błędem zamiast wczytywania całego miasta.
- Sieć ruchu przy imporcie (dług B3b2a) i auta per kafel (osobny PR treści).
- Kontrole K3 (`district-seam-end`, T-394) i K4 (`chain-lanes-flip`).

#### Wykonanie (B3b3b1, 5.12)
B3b3b też nie mieści się w jednym PR-ze. Powód jest w grafie importów: każdy moduł treści, który stawia postacie, importuje `lublin/places.ts`, a ten przez `cleared-buildings.ts` importuje `district-car-wash.ts` i `car-wash-detail.ts`, który przy imporcie stawia scenę na terenie. Tak samo `kanal-patrols.ts` importuje `brama-detail.ts`, a `devices.ts` scenę W-3 (`tessen-w3/quay.ts`). Dopóki sceny liczą się przy imporcie, żaden moduł miejsc nie wczyta się nad chunkami-duchami, nawet gdy sam niczego nie czyta. Podział:
- **B3b3b1 (ten PR, sim):** leniwe miejsca (`spotNear`, `againstWall`, `ground`) i treść, która tylko stawia postacie i rzeczy: grupy terytoriów, patrole Rynku, plany dnia, nagrody spotkań, plany i haki zleceń, urządzenia, Stare Miasto, tłum; do tego uwagi z przeglądów #1412;
- **B3b3b2 (sim):** sceny z terenem i meblami przy imporcie (plan niżej).

**Pomiar przed zmianą (main 01d2fb05, node, sonda wywołań).** Tymczasowy hak w `nearestWall`, `inBuilding` i `groundY` zapisuje przy każdym wywołaniu chunk punktu i moduł, którego najwyższy poziom je wymusza (ostatnia ramka treści na stosie przed ramką runnera), osobno dla importu `@seki/sim` i `Simulation.create`.
- Mury przy imporcie: 17 983 wywołań z 22 modułów, 23 chunki. Najwięcej: `plac-zamkowy-detail` 5688, `traffic` 4471 (sieć ruchu, dług B3b2a), `crowd-seats` 3404, `activity-spots` 1586, `katedralny-detail` 1516, `kanal-underground` 688, girlandy Placu Zamkowego i targu 384. Treść, która tylko stawia postacie: `encounter-rewards` 50, `territory-groups` 48, `district-kanal` 36, `crowd` 30, `contract-plans` 14, `devices` 8, `kanal-patrols` 4, `schedules` 4, `contract-hooks` 2.
- Teren przy imporcie: 22 687 wywołań `groundY` z 58 modułów, 23 chunki; najwięcej sceny Alchemii (`front-plaza` 6459, `alchemia/index` 1925), `activity-spots` 3254, `plac-zamkowy-detail` 3175, `metro` 2022, `crowd-seats` 1669, `katedralny-detail` 1536, `district-targ` 750.

**Rozwiązanie.**
- `lazy.ts`: `lazyPoint(anchor, compute)` i `lazyHeight(x, z, height)`. Punkt leniwy to zwykły obiekt z własnymi, wyliczalnymi getterami `x`, `y` i `z`, wspólnymi dla wszystkich punktów (jedna klasa ukryta w V8), a stan trzyma pod symbolem, którego nie widzi żadne wyliczenie. Wartość liczy się raz, przy pierwszym odczycie którejkolwiek współrzędnej. `lazyHeight` ma `x` i `z` jako zwykłe pola, więc odczyt położenia na ziemi nie czyta terenu. `pointAnchor` daje punkt, o który treść pytała, a `pointRead` mówi, czy punkt już policzono.
- `lublin/places.ts`: `placesOn(walls, ground)` daje `spotNear` i `againstWall` nad dowolnymi murami i gruntem, a miejsca gry to `placesOn(WALLS, groundY)`. `spotNear` to punkt leniwy z kotwicą w punkcie pytanym. `againstWall` daje leniwy punkt i getter `yaw` nad jednym wspólnym obliczeniem, a teren czyta dopiero wysokość punktu. `spotAnchor` to `pointAnchor`, więc tablica `WeakMap` z B3b3a odpada.
- `lublin/terrain.ts`: `ground(x, z, up)` to `lazyHeight`.
- Treść, która stawia postacie: kąty postaci jako gettery (`territory-groups`, `district-kanal`, `kanal-patrols`); `KANAL_PROPS`, `GAME_PROPS`, `CROWD_SPOTS`, `CROWD_BLOCKS` i `SEAT_SPOTS` jako `lazyArray`; `named` w `crowd-seats` jako `lazy`; `SCHEDULES` i `KANAL_PATROL_SCHEDULES` jako `lazyRecord` z kluczami znanymi od razu (`KANAL_PATROL_KEYS`).

**Co czyta import po zmianie (ta sama sonda).** Treść, która tylko stawia postacie, nie wywołuje już ani murów, ani `groundY`. Mury przy imporcie: 15 761 wywołań z 12 modułów (scen B3b3b2 i sieci ruchu), bez sieci ruchu 19 chunków. Teren: 44 moduły. Punkty leniwe policzone przy imporcie: 64, wszystkie przez sceny B3b3b2: `plac-zamkowy-detail` 35 (przez meble ulicy i `gameClearance`, które czyta miejsca wszystkich postaci), `activity-spots` 14, `deptak-detail` 5, `rynek-detail` 5, `grodzka-detail` 3, `lubartowska-detail` 2. Nieczytane przy imporcie zostają m.in. wszystkie 28 miejsc nagród spotkań, 4 miejsca zlecenia pod kładką, przystanek Hideo (test) i 21 z 25 wejść ochrony (sonda). Praca `crowd-seats` przy imporcie nie znika: wymusza ją teraz sieć ruchu (`stopsAlong` czyta meble ulicy), czyli dług B3b2a.

**Klucze postaci i zapis.** `KeyIndex` i `StreamCatalog` bez zmian: klucz, warunek i chunk z kotwicy (`actorChunkOf`), bez odczytu miejsca. Byt postaci dostaje miejsce jak na main, ten sam obiekt (`position`, `prevPosition`, `ai.home`, `civilian.home`), więc tożsamość pozycji, którą sprawdza np. `standingNear` (`e.position === from`), się nie zmienia. Miejsce liczy się przy pierwszym odczycie przez system albo zapis. Zapis czyta pozycje przez `JSON.stringify` i odczyt pól, a gettery są własne i wyliczalne, więc zapis jest bajt w bajt taki jak na main (test: `JSON.stringify`, `structuredClone`, rozwinięcie i `toEqual` punktu leniwego równe zwykłemu). `SAVE_SCHEMA_VERSION` bez zmian, migracja i wpis w ADR-0116 niepotrzebne.

**Wynik równy main.** Sonda skrótów (`zz-b3b3b-digest`, poza commitem): skróty JSON wszystkich 775 eksportów treści `@seki/sim` (bez funkcji i `WORLD_CHUNKS`; na gałęzi 776), postaci z kluczem, miejscem, kątem i chunkiem, `GAME_PROPS`, `SEAT_SPOTS`, kluczy postaci w chunkach i brył wszystkich chunków (`props`, `street`, `rooms`) są równe main 01d2fb05 w dwóch kolejnościach pierwszych odczytów (od tabeli oraz od miejsc postaci, planów patroli i siedzisk tłumu od końca). Różni się tylko nowy eksport `KANAL_PATROL_KEYS`.

**Testy** (`places-lazy.test.ts`, 5 testów, ok. 1 s, i `places-tiles.test.ts`):
- punkt leniwy liczy się raz, przy pierwszym odczycie, a rozwinięty, w JSON, w `structuredClone`, w `Object.keys` i w `toEqual` jest zwykłym punktem; kopia nie ma kotwicy; `lazyHeight` nie liczy niczego przy odczycie `x` i `z`;
- `placesOn` nad murami z samych chunków-duchów stawia miejsce bez odczytu (żaden chunk nie wczytany), a odczyt kończy się błędem z nazwą chunka; z murami miasta kąt muru nie czyta terenu, a wysokość tak;
- katalog zna postać z miejscem, którego odczyt rzuca błąd, po kluczu i chunku, a byt powstaje z miejscem nadal nieodczytanym;
- import `@seki/sim` we własnym grafie nie czyta miejsc nagród spotkań, zlecenia pod kładką i przystanku Hideo (33 punkty), a przystanek przy pierwszym odczycie jest taki jak `spotNear` od nowa. Pada na main (zwykłe punkty są policzone);
- uwagi z przeglądów #1412: `load` w `places.ts` rzuca błąd z id budynku i chunka, gdy obrys wychodzi poza granice chunka dalej niż `BUILDING_OVERHANG` (przypadek ręczny 45 m, także dla obrysów z danych); zasięg odczytu murów `max(d, d_facing) + 2 komórki + nawis` w teście zasięgu i w teście chunków-duchów, z pięcioma punktami k1412, w których sam `d` był za mały, oraz Farą (676; 42,3) i drugim wylotem Bramy Krakowskiej (487; −87,2); zabytki z `LANDMARK_BUILDINGS` (import) zamiast 9 wpisanych: 13 z nich ma budynek w `LANDMARK_CLEAR`, każdy go znajduje z chunkami w 45 m; `clearedBy` z klockami podanymi ręcznie: klocek nad ziemią nie usuwa budynku, ten sam na ziemi tak (mutacja C1 z B3b3a).

**Sondy mutacyjne** (jedna zmiana w źródle; testy `places-lazy` i `places-tiles`): 16, z czego 11 czerwonych.
- Czerwone: miejsce liczone od razu; kotwica zapomniana (chunk postaci z miejsca); kąt muru czytający teren; wartość liczona przy każdym odczycie; `x` punktu na ziemi przez getter; brak kontroli nawisu i kontrola z połową nawisu (budynek `w232362886` 23,7 m poza `stare-miasto-0-0`); klocek nad ziemią usuwa budynek (C1); jedna nagroda spotkania i jedno miejsce zlecenia pod kładką liczone od razu; kotwica miejsca przy murze przesunięta. Do tego zmiana w teście: zasięg odczytu murów z samego `d` daje 2 czerwone testy (punkt (757; 40) czyta chunk 80 m dalej niż `d + 2 komórki + nawis`, a przy duchach odczyt `stare-miasto-1-0`).
- Zielone: funkcja liczenia trzymana po policzeniu (tylko pamięć); `SCHEDULES`, plany patroli, kąty grup terytoriów i `CROWD_SPOTS` liczone od razu. Na dzisiejszym grafie importów miejsca, które one czytają, i tak czytają przy imporcie sceny B3b3b2 (`plac-zamkowy-detail` przez meble ulicy i `gameClearance` czyta miejsca wszystkich postaci, a sieć ruchu przez `stopsAlong` meble i siedziska tłumu), więc ich lenistwo nie jest dziś widoczne. Złapie je test chunków-duchów z B3b3b2. Wartości są te same (czysta funkcja kafli). Poprawka (v1415): `CROWD_SPOTS` nie pasuje do tego zdania. Liczone od razu czytają przy imporcie 98 punktów leniwych zamiast 64, więc ich lenistwo było widoczne, tylko test go nie sprawdzał. Od B3b3b2a sprawdza je `places-lazy`: tablica nie jest policzona po imporcie, a po odczycie jest.

**Czas i pamięć (`pnpm bench:ab origin/main HEAD`, pary przeplatane, mediany bez zimnego przebiegu).**
- Test sesji (import, start, nowa gra, teleport; 6 par, obciążenie 1,2–2,0): całość −1,3%; import 1571 → 1528 ms, sterta po imporcie 101 → 94 MB, start 1181 → 1236 ms, nowa gra 678 → 656 ms, sterta po nowej grze 240 → 242 MB, teleport 163 → 152 ms, sterta na końcu 248 → 257 MB. Zysk importu jest mały, bo czas importu biorą sceny B3b3b2 (sceny Alchemii, `car-wash-detail`, `tessen-w3/quay`, `brama-detail`, `plac-zamkowy-detail`) i sieć ruchu.
- Determinizm Lublina (`determinism.test.ts`, gorące pętle po pozycjach z punktów leniwych; 8 par, obciążenie 2,5–4,3): −0,5%, połowa par −2,6…+2,9%.
- Testy postaci i zapisu (determinizm, tłum, grupy terytoriów, patrole, ucieczka pod mur, plany dnia, treść i zapis Lublina, start W-3 z zapisem; 4 pary, obciążenie do 3,4): +0,9%, w szumie maszyny dzielonej z drugim agentem.

**Wzorce.**
- Virtual Proxy (GoF) dla Lazy Load (Fowler, PoEAA): punkt stoi w miejscu wartości, a liczy ją przy pierwszym odczycie. Różnica wobec `Proxy` z ES (`lazyArray`): zwykły obiekt z własnymi getterami, wspólnymi dla wszystkich punktów, bo punkt bywa pozycją bytu w gorących pętlach (jedna klasa ukryta zamiast pułapek `Proxy`), a zapis i kopie czytają go jak zwykły punkt.
- Unreal World Partition, deskryptory aktorów (`FWorldPartitionActorDesc`): klasa, granice i id aktora znane bez wczytywania aktora. U nas kotwica miejsca jest takim deskryptorem dla klucza postaci: chunk i klucz bez murów i terenu. Różnica: aktor Unreala wczytuje się z pakietu, a miejsce liczy się z kafli w pamięci, synchronicznie.
- Memoizacja z grafem zależności (B3b1): wartość punktu zależy od murów i terenu w zasięgu z B3b3a i B3b1, liczona raz.

**Plan B3b3b2.**
- B3b3b2a, sceny w grafie importów miejsc: `car-wash-detail` (przez `cleared-buildings` i `district-car-wash`), `brama-detail` (`BRAMOWA_POST`, `HIDEO_DOORWAY`, `GATE_STASH`), `tessen-w3/quay` i reszta W-3 pod `devices`, `alchemia/parking` i `foodhall` pod `activity-spots`. Dowód: test chunków-duchów, w którym każdy moduł miejsc (lista z B3b3b1) wczytuje się nad samymi chunkami miejsc gry z B3b1, a odczyt jego miejsc daje wynik całego miasta.
- B3b3b2b, sceny z meblami i murami: `plac-zamkowy-detail` (meble 15 chunków przez `streetPropsNear`, a przez `gameClearance` miejsca wszystkich postaci), `activity-spots`, `katedralny-detail`, `kanal-underground`, girlandy Placu Zamkowego i targu, `district-targ`, `rynek-detail`, `grodzka-detail`, `deptak-detail`, `lubartowska-detail`, a z terenem `metro`, `tessen-w3/quay` (zrobione w B3b3b2a), `alchemia/arkady`, `alchemia/plaza`, `crowd-seats` (już leniwe) i sceny Alchemii (`front-plaza`, `alchemia/index`). Każda jako `lazyArray` albo `lazy`, czytelnicy na pierwsze użycie; engine (`SCENE_RADIOS`, `ROOM_DETAIL_SCENERY`, `SCENE_LAMP_GROUPS`) czyta je przy starcie jak dziś, dług B3c.
- Na koniec B3b3b2 sonda z getterami: import `@seki/sim` nie czyta treści chunków poza miejscami gry z B3b1 i siecią ruchu (B3b2a), a test chunków-duchów obejmuje każdą scenę w zasięgu jej terenu.

**Dług B3c (uwagi przeglądów #1403 i #1412).**
- Kontrola skanu „obrys zabytku w chunku sąsiada” z bazą 0: zabytek z `LANDMARK_BUILDINGS`, którego obrys wchodzi do chunka X, gdy chunk właściciela nie wczytuje się razem z X. Dziś 6 wierszy listy z obrysem przez granicę: Archikatedra z częściami T-349 (stare-miasto-1-0 → 0-0, do 8,2 m), kościół św. Stanisława (stare-miasto-1-0 → 1-1, 15,7 m), Zamek (podzamcze-1-0 → 2-0, 27,5 m); klasztor Dominikanów leży 23,1 m poza wszystkimi prostokątami chunków (T-014, T-049). Gdy w pamięci jest tylko sąsiad, zabytku nie ma w jego widoku.
- Punkty testowe rejestru B3c z y miejsc `spotNear` i `againstWall` (nie tylko murów): końce pomostów i punkty szwu z = 270 / z = 160 (k1403): Mełgiewska, końce (2456,5; 296,6), (2408,5; 280), (2446,2; 246), (2420,1; 319,7) i punkty szwu z = 270 (2430,4; 272,9) i (2402,9; 265,4), które nie leżą na pomoście (k1419); wiadukt Zamkowej, końce (727,7; 157,5), (732,2; 151,7), (763,6; 182,7) i punkty szwu z = 160 (732,9; 160,4), (737,9; 157,9), gdzie cichy brak sąsiada zmienia wysokość do 3,1 m i 1,47 m (k1403); kładka (1073,8; 161,6), Fara (676; 42,3), wylot Bramy Krakowskiej (487; −87,2). Baza: 0 różnic, przy duchu błąd.
- `nearestWall` daleko od budynków ok. 1,5 raza wolniejsze niż na main (v1412): `ensure` na każdej komórce pierścienia. Do B3c: pamięć pustych komórek albo `ensure` raz na pierścień.
- Punkt leniwy pamięta wartość bez unieważniania: przy kaflu zwolnionym i wczytanym na nowo wartość zostaje (czysta funkcja kafli, więc ta sama), ale trzyma pamięć. Rejestr B3c może zostawić punkty, bo treść i tak zostaje w pamięci (jak szablony katalogu, commit 8).

#### Wykonanie (B3b3b2a, 5.12)
B3b3b2 dzieli się na dwa PR-y według grafu importów:
- **B3b3b2a (ten PR, sim):** sceny, które moduły miejsc z B3b3b1 wciągają importami. Po nim osiem z dziesięciu modułów miejsc wczytuje się nad samymi chunkami miejsc gry z B3b1.
- **B3b3b2b (sim):** reszta sceny z terenem, meblami i murami przy imporcie (plan niżej). Dwa pozostałe moduły miejsc, `schedules` i `crowd`, czekają na nią, bo wciągają metro.

**Pomiar przed zmianą (main ccacac90, node).** Pomiar był dwojaki:
- sonda chunków-duchów: każdy moduł miejsc wczytany we własnym grafie z rejestrem, w którym treść ma tylko cztery chunki miejsc gry z B3b1 (`krakowskie-2-0`, `krakowskie-2-1`, `stare-miasto-0-0`, `stare-miasto-0-1`), a reszta to duchy;
- sonda wywołań: hak w `groundY`, `rawHeight`, `surfaceY`, `onPaving` i murach, przypisany do modułu, którego najwyższy poziom wywołanie wymusza.

Wszystkie dziesięć modułów pada nad duchami. Ścieżki:
- `lublin/places`, `territory-groups`, `encounter-rewards` i `contract-hooks` padają przez `cleared-buildings` → `district-car-wash` → `car-wash-detail`;
- `kanal-patrols` i `district-kanal` przez `brama-detail`;
- `devices` przez scenę W-3 (`tessen-w3/quay`, `parts`, `tower-pipes`, `public`, `outside-dress`) oraz przez `alchemia/market` → `lift` → `foodhall` → `parking` (rampa P-1 na terenie), `p2` i `pavilion`;
- `contract-plans` przez `district-m0` → `koi-back` i Alchemię;
- `schedules` i `crowd` przez metro (`metro.ts` → `metro-platform` → `metro-pavilion`), dalej przez sceny mapy świata i sieć ruchu.

Odczyty terenu przy imporcie samego modułu miejsc, dawniej i teraz:

| moduł | wywołania terenu na main | import na main | wywołania po zmianie | import po zmianie |
|---|---|---|---|---|
| `lublin/places` | 446 | 681 ms | 5 | 396 ms |
| `territory-groups` | 446 | 749 ms | 5 | 343 ms |
| `kanal-patrols` | 505 | 783 ms | 5 | 366 ms |
| `encounter-rewards` | 446 | 729 ms | 5 | 303 ms |
| `contract-hooks` | 446 | 717 ms | 5 | 302 ms |
| `district-kanal` | 505 | 776 ms | 5 | 371 ms |
| `devices` | 814 | 621 ms | 5 | 288 ms |
| `contract-plans` | 967 | 830 ms | 5 | 408 ms |

Po zmianie zostaje tylko 5 odczytów `rawHeight` z własnej listy terenu przy jego imporcie, w chunkach miejsc gry. Czasy to import samego modułu w świeżym grafie z całym miastem (sonda wywołań, jeden przebieg na moduł, każdy w osobnym procesie). Obejmują transformację, więc to raport, a nie bramka.

Teren musi być leniwy cały, nie tylko poza chunkami miejsc. Każde `groundY` przy imporcie, także w chunku miejsc gry, kształtuje teren chunka. Kształtowanie czyta sąsiadów w `TERRAIN_RANGE` (720 m), więc jedno wywołanie wciąga do 15 chunków (`brama-detail`).

**Rozwiązanie.**
- Sceny jako `lazyArray` (pierwsze użycie: indeks, `length`, iteracja, metoda):
  - myjnia: `CAR_WASH_DETAIL`, `CAR_WASH_PROPS`, `CAR_WASH_SOLIDS`;
  - Brama Krakowska: `BRAMA_SOLIDS`, `BRAMA_DETAIL`, a `BOOTH_STEAM` przez `ground`;
  - W-3: `W3_EDGE_BARRIERS`, `W3_EDGE_PROPS`, `W3_TOWER_PROPS`, `W3_PUBLIC_PROPS`, `W3_OUTSIDE_DETAIL` i składające je `W3_PROPS`, `W3_BARRIERS`, `W3_SCENERY`;
  - Alchemia: `P2_CUTTING_PIECES`, `PAVILION_PROPS`, `ALCHEMIA_MARKET_PROPS`;
  - `DISTRICT_M0_PROPS`, `KOI_BACK_DETAIL`, `KOI_BACK_PROPS`.
- Punkty z wysokością jako `lazyHeight` (`x` i `z` od razu, `y` przy pierwszym odczycie):
  - w M0 grupy (`group`), punkty przy grupach (`on`), środek wraku (`WRECK_BODY.center`) i `WRECK_FOOT`;
  - na podwórku Koi `KOI_KITCHEN_VENT`, a `KEG` bez terenu (`across`).
- Stopa drabiny pawilonu: `lazy` z getterem `bottom` w `PAVILION_LADDER`.
- Dwa cięcia grafu przez moduł-liść z samymi liczbami (Extract Module: wspólne stałe wyjęte do modułu bez importów treści, czyli Interface Segregation na poziomie modułów):
  - `alchemia/shelter-room.ts`: prostokąt schronu, `HEBI_STASH_ZONE`, `inShelter`. Urządzenia i targ biorą je stąd, a `shelter.ts` eksportuje je dalej;
  - `alchemia/parking-plan.ts`: obrys P-1 i jego otwory (`P1`, `P1_HALL_DOOR`, `P1_CAR_LIFT`, `P1_STAIR_DOWN`). Biorą je stąd `foodhall`, `p2` i `parking`, więc hala gastronomiczna i P-2 nie importują rampy P-1, która stoi na terenie.
  - Eksporty starych modułów zostają (reeksport), więc engine i app czytają je jak dawniej.

**Błędy na ścieżce błędu (znalezione testem chunków-duchów, poprawione w osobnym commicie).** Pierwszy odczyt przed wczytaniem kafla kończy się błędem z nazwą chunka. Dwa stany częściowe sprawiały jednak, że następny odczyt po wczytaniu dawał inny wynik:
- `lazyArray` oznaczała tablicę jako policzoną przed liczeniem. Po błędzie zostawała pusta albo z połową elementów. Teraz błąd cofa stan, a następne użycie liczy od nowa.
- `buildingWalls.load` dodawał chunk do wczytanych przed odczytem jego budynków. Po błędzie chunk był „wczytany” bez murów, a mur przy sake Hideo wychodził 44 m dalej zamiast 1,99 m. Teraz obrysy czyta się przed oznaczeniem.

To ta sama klasa błędu, którą rejestr B3c musi wykluczyć we wszystkich pamięciach podręcznych: wpis „gotowe” dopiero po udanym liczeniu (dług niżej).

**Wynik równy main.** Sonda skrótów (`zz-b3b3b2a-digest`, poza commitem) sprawdza:
- JSON wszystkich eksportów treści `@seki/sim`;
- postacie z kluczem, miejscem, kątem i chunkiem;
- `GAME_PROPS`, `SEAT_SPOTS` i bryły wszystkich chunków;
- skróty symulacji: nowa gra, 200 kroków i zapis.

Skróty są równe main ccacac90 w trzech kolejnościach pierwszych odczytów: (a) z tabeli, (b) od leniwych scen tego PR-u w odwrotnej kolejności, (c) od modułów miejsc. Plik skrótów gałęzi i main jest bajt w bajt ten sam, z nową grą `35503130`, 200 krokami `27118b66` i zapisem `befe1c4fa2e9a2a3`. Pozostałe kontrole:
- złoty hash bez zmian, a `hashes:check` i `tables:check` zielone;
- `pnpm scan:diff origin/main report`: suma 4803 → 4803, żaden klucz nie przybył ani nie ubył;
- `SAVE_SCHEMA_VERSION` bez zmian (zapis jest bajt w bajt ten sam), migracja niepotrzebna.

**Testy** (`places-ghosts.test.ts`, 10 testów, razem ok. 5,7 s, każdy poniżej 0,7 s; do tego `places-lazy.test.ts` +2 i `places-tiles.test.ts`):
- Każdy z ośmiu modułów miejsc (`lublin/places`, `territory-groups`, `kanal-patrols`, `encounter-rewards`, `contract-hooks`, `district-kanal`, `devices`, `contract-plans`) wczytuje się we własnym grafie nad rejestrem, w którym są tylko chunki miejsc gry z B3b1. Duchy chunków i ich meble rzucają błąd z nazwą chunka przy każdym polu poza id, dzielnicą i granicami.
- Po wczytaniu kafli wartości modułu (wszystkie eksporty poza funkcjami, w JSON) są równe wartościom z grafu całego miasta.
- W drugim świeżym grafie odczyt przed wczytaniem kafli rzuca błąd `chunk <id>: its tile is not loaded`. Po wczytaniu ten sam graf daje wynik miasta. Ta część złapała oba błędy na ścieżce błędu.
- Wszystkie 8 testów modułów pada na źródłach main (sonda chunków-duchów wyżej).
- Mury pytane przed wczytaniem kafli rzucają błąd z nazwą chunka. Po wczytaniu `nearestWall` z `facing` i bez niego jest równe miastu w czterech miejscach: sake Hideo, skrzynki Tetsu, kontener Genzō i przystanek Hideo.
- `schedules` i `crowd` dalej padają nad duchami z błędem z nazwą chunka (zapadka: test pada, gdy B3b3b2b je odblokuje, a lista tego nie odnotuje).
- `places-lazy`: tablica leniwa liczy się od nowa po nieudanym liczeniu. Po imporcie `@seki/sim` `lazyFilled(CROWD_SPOTS)` jest fałszem (v1415).
- `places-tiles`: komentarz nad `PLACES` przywrócony. Doszły końce pomostów Mełgiewskiej (6 punktów), wiaduktu Zamkowej (5) i kładki (1073,8; 161,6) (k1415).

**Sondy mutacyjne** (jedna zmiana w źródle; testy `places-ghosts`, `places-lazy`, `places-tiles`; zielona sonda porównana ze skrótami main): 27, z czego 26 czerwonych.
- Czerwone, każda scena liczona od razu: `CAR_WASH_DETAIL`, `CAR_WASH_PROPS`, `CAR_WASH_SOLIDS`, W-3 (bariery i bryły nabrzeża, wieża, pas publiczny, detal z zewnątrz, `W3_PROPS`, `W3_SCENERY`). Każda z nich daje po 8 czerwonych testów modułów. `BRAMA_SOLIDS` i `BRAMA_DETAIL` dają po 3 (`kanal-patrols`, `district-kanal`, `contract-plans`). Przekop P-2, stopa drabiny, bryły pawilonu, rzeczy targu, grupa M0, punkt przy grupie, `DISTRICT_M0_PROPS`, wylot kuchni Koi, detal i bryły podwórka Koi dają po 1 (`contract-plans`).
- Czerwone też: hala gastronomiczna znowu przez `parking` (cięcie grafu P-1), `lazyArray` bez cofnięcia stanu po błędzie i mury z chunkiem oznaczonym przed odczytem budynków (poprawki na ścieżce błędu).
- `CROWD_SPOTS` liczone od razu w pierwszej rundzie było zielone. `lazyFilled` zwykłej tablicy też daje fałsz, więc sprawdzenie z v1415 nie odróżniało tablicy leniwej od zwykłej. Test czyta teraz tablicę na końcu i sprawdza, że dopiero wtedy jest policzona. Po tej poprawce mutacja jest czerwona.
- Zielona: urządzenia biorą schron znowu przez `alchemia/market`. Skróty są równe main. Rzeczy targu są już leniwe, a `lift` i `foodhall` nie liczą niczego na terenie przy imporcie, więc ten import nie czyta duchów. Cięcie przez `shelter-room.ts` tylko zmniejsza graf `devices` (bez targu, windy, hali i P-1), a zabezpiecza przed następną sceną dodaną do tej ścieżki. Testu grafu modułów nie dodaję.

**Czas i pamięć (`pnpm bench:ab origin/main HEAD`, pary przeplatane, mediany bez zimnego przebiegu).**
- Test sesji (import `@seki/sim`, `GameSession`, nowa gra, teleport na Nabrzeże i 30 kroków; 6 par, obciążenie 2,4–7,4 na maszynie dzielonej z drugim agentem): całość −2,8% (połowa par −3,7…−2,0%). Import 1802 → 1793 ms, sterta po imporcie 92 → 92 MB. Ustawienie sesji 1525 → 1439 ms, nowa gra 759 → 707 ms, sterta po nowej grze 241 → 244 MB. Teleport i 30 kroków 187 → 180 ms, sterta na końcu 252 → 257 MB. Import `@seki/sim` się nie skraca, bo całe miasto czytają dalej sceny B3b3b2b i sieć ruchu. Zysk tego kroku widać na imporcie samego modułu miejsc (tabela wyżej).
- 15 plików testów scen tego PR-u (sim: Brama, myjnia, Koi, P-2, pawilon, targ, schron, W-3, `game-props-ground`, grupy terytoriów, `places-lazy`, `places-tiles`; app: P-2 i targ), 4 pary, obciążenie 3,6–5,9. Pierwsza para to zimna pamięć main. W trzech pozostałych −14,3%, +6,9% i −0,5%, więc wynik jest w szumie.
- Rozmiar paczki po zmianie: `settings` 3365,33 kB (gzip 1039,00 kB), `main` 957,20 kB, `assets` razem 8,39 MB. Main nie budowałem do porównania, bo zmiana dodaje tylko opakowania `lazyArray` i dwa małe moduły z liczbami.

**Wzorce.**
- Lazy Load (Fowler, PoEAA) jako Virtual Proxy (GoF): `lazyArray` stoi w miejscu tablicy sceny, `lazyHeight` w miejscu punktu. Różnica wobec B3b3b1: tu leniwe są całe sceny, a nie tylko miejsca postaci. Czytają je dopiero ich użytkownicy: `Simulation.create` (bryły i bariery), engine przy starcie i sceny B3b3b2b, które dziś jeszcze liczą się przy imporcie.
- Spatial Partition (Nystrom, „Game Programming Patterns”) i Unreal World Partition: chunk jest komórką, a test chunków-duchów odpowiada wczytywaniu komórek w World Partition. Duch zna tylko swój deskryptor (id, dzielnica, granice), jak `FWorldPartitionActorDesc`. Różnica: Unreal wczytuje komórki asynchronicznie z pakietu, a u nas treść czyta kafle synchronicznie przy pierwszym użyciu. Brak kafla to błąd z jego nazwą, nie puste miejsce.
- Memoizacja z grafem zależności (B3b1): wartość sceny liczy się raz, z terenu w zasięgu jej punktów. Błąd w trakcie liczenia nie zostawia wpisu (poprawka wyżej), tak jak memo bez cache'owania wyjątków.
- Cięcie grafu: Extract Module (wspólne stałe do modułu-liścia), czyli Interface Segregation na poziomie modułów. Moduł miejsc zależy od liczb schronu i obrysu P-1, a nie od scen, które z nich budują bryły. Commit `feat(sim)` nazywa to błędnie odwróceniem zależności (Dependency Inversion). Abstrakcji tu nie ma, są tylko liczby wyjęte do liścia.

**Plan B3b3b2b.**
- `schedules` i `crowd`: metro (`metro.ts`, `metro-platform`, `metro-pavilion`: wysokości peronów i pawilonów przy imporcie), potem sceny mapy świata, które wciągają (`alchemia/index`, `front-plaza`, `terrace-steps`, `street-props`) i sieć ruchu (`traffic`, `traffic-junctions`, dług B3b2a). Metrem zajmuje się dziś tor drugiego agenta (generator scen w wagonie, `metro-scene.ts` w core), więc zmianę `metro.ts` w sim trzeba z nim zgrać.
- Sceny z meblami i murami: `plac-zamkowy-detail`, `activity-spots`, `katedralny-detail`, `kanal-underground`, girlandy Placu Zamkowego i targu, `district-targ`, `rynek-detail`, `grodzka-detail`, `deptak-detail`, `lubartowska-detail`; z terenem `alchemia/arkady`, `alchemia/plaza`, `front-plaza`, `alchemia/index`.
- Dowód jak tu: `schedules` i `crowd` przechodzą do listy modułów w `places-ghosts` (zapadka wymusza przeniesienie), skróty równe main, a sonda wywołań przy imporcie `@seki/sim` pokazuje tylko sieć ruchu.

**Dług B3c (dopisany w B3b3b2a).**
- Stany częściowe na ścieżce błędu: przegląd pozostałych pamięci (`lazy`, `lazyRecord`, `lazyMap`, `terrainOf`, `wallGrid` i `ready`, `perChunk` zabytków, `streetChainsOf`), czy każda oznacza wpis jako gotowy dopiero po udanym liczeniu. Dwa przypadki poprawione tutaj. Reszta nie miała jeszcze testu z błędem w trakcie, a rejestr B3c będzie go wywoływał przy każdym kaflu, który nie przyszedł.
- Zapas nawisu: budynek `w67499325` w `krakowskie-1-0` wystaje 35,6 m poza swój chunk przy `BUILDING_OVERHANG` 40 m, czyli 4,4 m zapasu (k1415). Kontrola w `load` rzuca błąd, gdy obrys przekroczy nawis. Przy imporcie nowych dzielnic patrzeć na ten zapas: przekroczenie wymaga podniesienia nawisu (więcej chunków w zasięgu każdego zapytania) albo podziału obrysu, nie wyjątku.

#### Wykonanie (B3b3b2b, 6.12)
Plan B3b3b2b z poprzedniej sekcji dzieli się na dwa PR-y, tak jak przewidywał brief przy zakresie ponad ok. 25 plików treści:
- **B3b3b2b (ten PR, sim):** to, co odblokowuje `schedules` i `crowd`. Po nim wszystkie dziesięć modułów miejsc wczytuje się nad samymi chunkami miejsc gry z B3b1.
- **B3b3b2c (sim):** reszta scen liczonych przy imporcie `@seki/sim`: sceny mapy świata, indeks Alchemii z jej grafem nawigacji, girlandy, detal metra (plan niżej).

**Pomiar przed zmianą (main 48f379f2, node).** Sonda wywołań z hakami w `groundY`, `surfaceY`, `onPaving`, `restingY`, `rawHeight`, `nearestWall`, `inBuilding` i `streetPropsNear` oraz z getterami na polach chunków spoza chunków miejsc gry. Każde wywołanie jest przypisane do instrukcji najwyższego poziomu modułu, która je wymusza: ramka tuż wewnątrz najgłębszej instrukcji importu na stosie. Każdy moduł we własnym procesie, w świeżym grafie z całym miastem.
- `schedules`: 38 069 wywołań z 34 instrukcji najwyższego poziomu, import 7358 ms. Ścieżka: `schedules` → `world-map` (całe `WORLD_CHUNKS` i każda scena mapy świata) oraz → indeks Alchemii (`P2`, `atUnit`) → `metro-door` → `metro`.
- `crowd`: 37 111 wywołań z 19 instrukcji, import 6861 ms. Ścieżki: `crowd` → `traffic` (sieć ruchu), → `metro` (`METRO_FOOTPRINTS`), → `crowd-seats` → `activity-spots`, → `furniture-index` → `street-props` → `alchemia/front` → `front-plaza`, `front-plaza-cafe` i `parking`, oraz → indeks Alchemii (`FRONT_CROWD`) z jego grafem nawigacji i scenami T1, T2 i deptaku.
- Import całego `@seki/sim`: 38 470 wywołań z 37 instrukcji.

`schedules` importował mapę świata tylko po to, żeby w `spawnOf` znaleźć miejsce postaci po kluczu w `WORLD_CHUNKS`. Uleniwienie całej mapy świata to ok. 30 plików ponad to, czego potrzebuje `crowd`, dlatego cięcie zamiast tego (niżej), a sceny mapy świata idą do B3b3b2c.

**Rozwiązanie.**
- Sieć ruchu: liczenie przeszło do `traffic-net.ts` jako leniwe funkcje `trafficLanes`, `junctionRoutes`, `cityRoutes` i `trafficRoutes` (`lazy`, każda czyta poprzednią), bloki na jezdni (`roadBlocks`) i przejazdy pod budynkami (`VAULTS`) też jako `lazy`. `traffic.ts` jest fasadą: eksportuje wszystko z `traffic-net.ts` i trzyma `TRAFFIC_LANES`, `JUNCTION_ROUTES`, `CITY_ROUTES` i `TRAFFIC_ROUTES` policzone przy imporcie jako zwykłe tablice. Systemy i świat czytają fasadę jak dotąd (systemów nie ruszam, tor potrąceń drugiego agenta), a import `@seki/sim` liczył sieć już wcześniej (dług B3b2a). Tłum bierze `trafficRoutes()` z `traffic-net.ts`, a w nim siatka odcinków pasów (`carSegments`) jest `lazy`.
  - Pierwsza wersja trzymała sieć jako `lazyArray` w `traffic.ts`. Pomiar kroków miasta w parach z main (900 kroków, ziarno 3, tłum „high”, 6 par) dał +4,7% (połowa par +3,2…+5,2%): system ruchu czyta `TRAFFIC_ROUTES[route]` w gorących pętlach co krok i każdy odczyt przechodzi przez pułapkę `Proxy`. Fasada z gotowymi tablicami usuwa pułapki z kroku.
- Metro (`metro.ts`): stacje i wejścia w `lazy`, a `METRO_STATIONS`, `METRO_ENTRANCES`, `METRO_FOOTPRINTS`, `METRO_CUTS`, `METRO_PLATFORMS` jako `lazyArray`. `metroStation` i `metroHallAt` czytają zwykłe tablice z `lazy`. Pliki `metro-pavilion.ts` i `metro-platform.ts` bez zmian.
- Miejsca aktywności (`activity-spots.ts`): listy dzielnic jako funkcje, `ACTIVITY_SPOTS` jako `lazyArray`.
- Alchemia, tylko to, co jest w grafie `crowd` i `schedules`: schody placu (`PLAZA_STEPS`), kawałki P-1 (`P1_PIECES`), rzeczy i tłum placu (`FRONT_PLAZA_PROPS`, `PLAZA_CROWD`, a modele na posadzce w `lazy`), tłum kramów deptaku (`DEPTAK_CROWD`) oraz kabel, kucharz i tłum wózka nocą (`DEPTAK_NIGHT_CABLES`, `DEPTAK_NIGHT_PROPS`, `DEPTAK_NIGHT_CROWD`) jako `lazyArray`.
- Trzy poziomy Alchemii brane z terenu: szczyt rampy P-1 (`P1_RAMP.yTop`, −0,94), posadzka domku klatki P-1 (`P1_STAIR.top`, −1,19) i podium placu (`PLAZA_TOP`, −0,64). To liczby czytane przy imporcie kilkunastu modułów (front, jego zieleń, nawigacja, `P1_RAMP_GRADE` czytane przez engine przy starcie), a jedna liczba nie może być leniwa bez zmiany wszystkich czytelników. Zostają liczbami planu, a funkcje `p1RampTopOfGround`, `p1StairTopOfGround` i `plazaTopOfGround` liczą je z terenu tak jak dotąd. Test `alchemia-levels.test.ts` trzyma je równe gruntowi co do bitu, więc zmiana terenu pod nimi pada w teście, a liczbę zmienia się razem z nią (jak `tables:check` trzyma tablice mapy przy danych).
- Dwa cięcia grafu (Extract Module, jak w B3b3b2a):
  - `alchemia/front-crowd.ts`: `FRONT_CROWD` w module-liściu. Tłum bierze go stąd, a indeks Alchemii eksportuje go dalej. Dzięki temu `crowd` nie importuje indeksu Alchemii z jego kawałkami na terenie, nawigacją, T1, T2 i `metro-door`.
  - `schedules`: `P2` z `alchemia/p2`, `atUnit` z `alchemia/units`, a postać po kluczu z `GAME_ACTORS` (`street-props`) zamiast z `WORLD_CHUNKS`. Klucze postaci są jednoznaczne, a `WORLD_CHUNKS` tylko rozdziela `GAME_ACTORS` po chunkach (`actorChunkOf`), więc to ten sam obiekt miejsca. `schedules` nie importuje już mapy świata ani indeksu Alchemii.
- `lazyArray` czytana w trakcie własnego liczenia rzuca błąd zamiast po cichu oddać pustą albo częściową tablicę (v1419). Stan to trzy wartości (nie policzona, w trakcie, policzona) zamiast flagi ustawianej przed liczeniem. Błąd w trakcie liczenia dalej cofa stan.

**Co czyta import po zmianie (ta sama sonda).**
- `schedules`: 5 wywołań (`rawHeight` własnej listy terenu w chunkach miejsc gry, jak w B3b3b2a), import 470 ms.
- `crowd`: 5 wywołań, import 668 ms.
- Import całego `@seki/sim`: 33 619 wywołań z 32 instrukcji. Z tego sieć ruchu 7522 (fasada `traffic.ts`, którą wczytuje najpierw `parked-cars` przez `barrier-room`, `world-barriers` i mapę świata, a potem systemy), a reszta to lista B3b3b2c niżej.

**Wynik równy main.** Sonda skrótów (`zz-b3b3b2b-digest`, poza commitem) obejmuje:
- JSON wszystkich eksportów treści `@seki/sim` (791–800 kluczy według kolejności);
- sieć ruchu, metro, miejsca aktywności, plac, P-1 z `P1_RAMP_GRADE` i `P1_STAIR_RISE`, deptak i `FRONT_CROWD`;
- plany dnia i tłum (`SCHEDULES`, `CROWD_SPOTS`, `CROWD_LANES`, `CROWD_BLOCKS`, `CROWD_CHUNKS`), postacie z kluczem, miejscem, kątem i chunkiem, `GAME_PROPS` i bryły chunków;
- skróty symulacji: nowa gra, 200 kroków i zapis.

Skróty są równe main 48f379f2 w czterech kolejnościach pierwszych odczytów: (a) z tabeli, (b) od leniwych tablic tego PR-u w odwrotnej kolejności, (c) od `schedules` i `crowd` czytanych od końca przed indeksem treści, (d) najpierw symulacja z ziarnem 7 i 120 kroków, potem treść. Nowa gra `35503130`, 200 kroków `27118b66`, zapis `befe1c4fa2e9a2a3`, w (d) `1f670c4a` i `a2614cb101ac49c6`.

Pozostałe kontrole:
- złoty hash bez zmian, `hashes:check` i `tables:check` (50 tabel) zielone;
- skan zielony (344 testy), `pnpm scan:diff origin/main report`: suma 4803 → 4803, żaden klucz nie przybył ani nie ubył;
- `SAVE_SCHEMA_VERSION` bez zmian (zapis jest bajt w bajt ten sam), migracja niepotrzebna;
- testy sim, core i persistence (487 plików, 3746 testów) oraz engine i app (439 plików, 3010 testów) zielone.

**Testy.**
- `places-ghosts.test.ts`: `schedules` i `crowd` przeszły z zapadki do listy modułów nad duchami, a zapadka zniknęła. Każdy z dziesięciu modułów wczytuje się nad samymi chunkami miejsc gry, po wczytaniu kafli daje wartości miasta, a czytany wcześniej rzuca błąd z nazwą chunka. Test `crowd` trwa lokalnie ok. 3 s, pozostałe poniżej 1 s (plik razem ok. 11 s, 11 testów).
- `places-lazy.test.ts`: `lazyArray` czytana z własnego liczenia rzuca błąd, a po usunięciu cyklu liczy się cała.
- `alchemia-levels.test.ts`: trzy poziomy Alchemii równe gruntowi co do bitu.

**Sondy mutacyjne** (jedna zmiana w źródle; testy `places-ghosts`, `places-lazy`, `alchemia-levels`): 33, wszystkie czerwone.
- Każda tablica i `lazy` tego PR-u liczona od razu: sieć ruchu w `traffic-net.ts` (pasy, skrzyżowania, trasy miasta, trasy, bloki na jezdni, przejazdy), stacje i wejścia metra, obrysy, wykopy i perony metra, siatka pasów w tłumie, miejsca aktywności, schody placu, kawałki P-1, rzeczy, modele na posadzce i tłum placu, tłum kramów, kabel, kucharz i tłum wózka. Czerwony jest test `crowd`, a przy metrze, placu i P-1 też `schedules`.
- Cięcia grafu cofnięte: tłum bierze trasy z fasady `traffic.ts` albo `FRONT_CROWD` z indeksu Alchemii, `schedules` bierze `atUnit` z indeksu Alchemii albo postacie z `WORLD_CHUNKS`.
- Poziomy Alchemii liczone z terenu przy imporcie (trzy sondy, czerwone testy modułów) albo o 1 cm inne (trzy sondy, czerwony `alchemia-levels`).
- `lazyArray` bez błędu przy odczycie w trakcie liczenia: czerwony `places-lazy`.

**Czas i pamięć** (`pnpm bench:ab`, pary przemiennie, wersja z fasadą sieci ruchu). `origin/main` przesuwał się w trakcie pomiarów, więc przy każdym wierszu stoi strona A; `packages/sim` jest w niej taki sam jak w bazie gałęzi 48f379f2, chyba że napisano inaczej:
- kroki miasta (900 kroków, ziarno 3, tłum „high”, po rozgrzewce), A = main de5ca337: +0,0% (8 par, load 1,2–1,4, połowa par −4,7…+10,6%); wersja z siecią w `lazyArray` przy tej samej treści sim po stronie A (43e9be19) dawała +4,7%;
- plik `determinism.test.ts` (dwa przebiegi Lublina), A = de5ca337: −2,3% (6 par, load 1,1–1,8);
- sesja bez renderera (import `@seki/sim`, `GameSession`, nowa gra, teleport), A = baza 48f379f2: −5,8% (4 pary, load 1,0–1,6). Mediany przed i po: import 1506 i 1441 ms, `setup` 1100 i 1159 ms, nowa gra 613 i 580 ms, teleport 149 i 135 ms; sterta po imporcie 93,5 i 93,5 MB, po nowej grze 241 i 239 MB, na końcu 259 i 257 MB;
- testy scen tego PR-u (sim i app, 14 plików, wersja przed fasadą, A = be151bc5): +2,3% (4 pary, load 2,8–6,7, rozrzut duży).

Start i pamięć się nie zmieniają, bo import `@seki/sim` dalej liczy całe miasto (B3b3b2c, potem B3c). Zysk tego kroku to `schedules` i `crowd` wczytywane same: 470 i 668 ms zamiast 7358 i 6861 ms.

**Wzorce.**
- Lazy Load (Fowler, PoEAA) jako Virtual Proxy (GoF): `lazyArray` stoi w miejscu stacji metra i scen Alchemii, a liczy je przy pierwszym użyciu. Sieć ruchu jest leniwa bez `Proxy` (funkcje `lazy` w `traffic-net.ts`), bo czytają ją gorące pętle systemu ruchu.
- Facade (GoF): `traffic.ts` wystawia tę samą powierzchnię co dotąd, z siecią gotową przy imporcie dla systemów. Różnica wobec zwykłej fasady: dwa wejścia do tej samej treści, leniwe (`traffic-net.ts`) dla modułów wczytywanych nad duchami i gotowe (`traffic.ts`) dla gorących pętli.
- Spatial Partition (Nystrom) i Unreal World Partition: test chunków-duchów odpowiada wczytywaniu komórek, a `schedules` i `crowd` są teraz deskryptorami bez treści komórek (klucze i kotwice), jak `FWorldPartitionActorDesc`.
- Memoizacja z grafem zależności (B3b1): wartość liczy się raz. Cykl w grafie (tablica czytana w trakcie własnego liczenia) jest teraz błędem, jak w memoizacji z wykrywaniem cykli (np. komórki arkusza z błędem odwołania cyklicznego), a nie cichą wartością częściową.
- Extract Module (Interface Segregation na poziomie modułów): `front-crowd.ts` i importy `schedules` z liści Alchemii. Mapa świata zostaje dla `schedules` źródłem rozdziału postaci po chunkach, a nie źródłem postaci.
- Stała wypieczona z testem zgodności (baked data, jak tablice `*.generated.ts` z `tables:check`): trzy poziomy Alchemii. Różnica wobec leniwości: wartość nie zależy od kafli w chwili odczytu, a zgodność z terenem pilnuje test zamiast liczenia.

**Plan B3b3b2c (sim).** Instrukcje, które przy imporcie `@seki/sim` dalej czytają treść chunków (sonda wyżej, poza siecią ruchu):
- przez mapę świata (`world-map.ts`: `WORLD_CHUNKS` z `roomsOf` i `KOI_BACK_OWN`, `ROOM_DETAIL_SCENERY`, `WORLD_NAV`): `plac-zamkowy-detail` (8960 wywołań, meble przez `streetPropsNear` i `gameClearance`), `katedralny-detail` (3058), `metro-detail` (2321, wymusza metro), `kanal-underground` przez `trasa-detail` (1394), `district-targ` z `katedralny-lights` (763), `room-dressing-rooms` (162, wymusza `P1_PIECES`), `capsule-room` przez `capsule-detail` (90), `metro-nav` (24), `plac-litewski-detail` (20), `grodzka-detail`, `deptak-detail`, `rynek-detail`, `lubartowska-detail`, `po-farze-detail`, `dworzec-detail`;
- indeks Alchemii (8611: kawałki budynków z terenem, `terrace-steps`, `square`, `entrance`, `p2`, `front-shell`), `alchemia/metro-door` (143), `t1-dress`, `t2-dress` oraz graf nawigacji (`alchemia/nav`, `parking-nav`, `mall-nav`, `p2-nav`, `shelter-nav`, `front-nav`);
- przez indeks treści: girlandy Placu Zamkowego i targu (`plac-zamkowy-festoons`, `market-festoons`), a przez `world/passersby` scena `ck-stage`;
- fasada sieci ruchu `traffic.ts` w grafie mapy świata (`parked-cars` przez `barrier-room` i `world-barriers`): te dwa moduły przechodzą na `traffic-net.ts`, a fasadę czytają wtedy już tylko systemy i świat.

Dowód jak tu: sonda wywołań przy imporcie `@seki/sim` pokazuje tylko sieć ruchu (z systemów przez fasadę), a test chunków-duchów dostaje mapę świata (`world-map`) i indeks treści. Engine (`SCENE_RADIOS`, `ROOM_DETAIL_SCENERY`, `SCENE_LAMP_GROUPS`, `P1_RAMP_GRADE`, `METRO_*`) czyta je przy starcie jak dziś (dług B3c).

**Dług B3c (dopisany w B3b3b2b).**
- Uwaga v1419 o odczycie `lazyArray` w trakcie własnego liczenia: zrobiona tutaj (wyżej).
- Sieć ruchu dla systemów: fasada `traffic.ts` liczy całą sieć przy imporcie systemów. Gdy rejestr B3c będzie podawał sieć per kafel, systemy dostaną zwykłe tablice z rejestru zamiast eksportu fasady; dziś systemów nie ruszam (tor potrąceń). Nowy czytelnik sieci w gorącej pętli bierze fasadę albo zwykłą tablicę z `lazy`, nie `lazyArray`: pułapka `Proxy` na każdy odczyt kosztowała kilka procent kroku.
- Trzy poziomy Alchemii są liczbami planu. Przy imporcie nowego NMT pod Alchemią pada `alchemia-levels.test.ts` i liczby trzeba poprawić razem z nim.

#### Wykonanie (B3b3b2c, 6.12)
**Pomiar przed zmianą (main 629cde8f, ta sama sonda wywołań co w B3b3b2b).** Import całego `@seki/sim`: 33 619 wywołań z 32 instrukcji najwyższego poziomu (import z hakami 10,5 s). Poza siecią ruchu (7522) i grafem Alchemii (indeks 8611, `metro-door` 143, `t1-dress`, `t2-dress`, nawigacja) wymuszały je sceny mapy świata: `plac-zamkowy-detail` 8960 (meble przez `streetPropsNear` i `gameClearance`), `katedralny-detail` 3058, `metro-detail` 2321, `kanal-underground` 1394, `district-targ` 763, `room-dressing-rooms` 162, `capsule-room` 90, `world-map` 56, `metro-nav` 24 i reszta detali placów (po kilka do kilkunastu), a poza mapą świata girlandy (`plac-zamkowy-festoons` 266, `market-festoons` 120) i `ck-stage` 15.

**Podział.** Mapa świata ze swoimi scenami to 26 plików treści, więc według briefu krok dzieli się na dwa PR-y:
- **B3b3b2c (ten PR, sim):** mapa świata i sceny, które wczytuje: detale placów, światła i radia scen, wnętrza, nawigacja metra i świata, pola chunków `terrain`, `decks` i `rooms`, pomieszczenia urządzone generatorem.
- **B3b3b2d (sim):** indeks Alchemii z grafem nawigacji, `metro-door`, `t1-dress` i `t2-dress`, girlandy, `ck-stage` i indeks treści (plan niżej).

**Rozwiązanie.**
- Sceny przy pierwszej potrzebie (Lazy Load jako Virtual Proxy): detale Placu Zamkowego, Placu Katedralnego, Rynku, Grodzkiej, deptaku, Lubartowskiej, Placu po Farze, Placu Litewskiego, Dworca, targu i hali metra, kramy i żarówki Hebi, radia scen, `ROOM_DETAIL_SCENERY`, pokoje Trasy Podziemnej i pięć pomieszczeń urządzonych generatorem jako `lazyArray` (39 list). Pojedyncze miejsca przy ścianie (stół Tetsu, ławka Nobu, kiosk Lubartowskiej, lampa metra na Placu Zamkowym) jako `lazyFields`: zwykły obiekt z enumerowalnymi getterami nad jednym `lazy`, jak `lazyPoint`. Pomnik i Głaz Katowski Placu Katedralnego oraz pawilon B Dworca jako funkcje `katedralnyMonument()`, `glazKatowski()` i `dworzecMetro()`.
- Grupy świateł scen (`lampGroup`): `id`, `centre` i `near` od razu, `lamps` jako getter nad `lazy`, więc `SCENE_LAMP_GROUPS` daje rendererowi zwykłe obiekty ze zwykłą tablicą świateł. Graf nawigacji metra i świata (`lazyNav`): enumerowalne gettery `nodes` i `edges` nad jednym grafem; streamer i wyszukiwanie poziomów biorą zwykły graf `worldNav()`.
- Pola chunków mapy świata: `terrain`, `decks` i `rooms` jako gettery nad `lazy` (undefined, gdy chunk ich nie ma), obok `props` i `street` z B3b. `GroundField` kopiuje granice, teren i pomosty każdego chunka raz, do rekordów jednego kształtu, więc zapytanie o wysokość nie czyta gettera.
- Wnętrza: `interiors()` daje zwykłą tablicę zwykłych pokoi (kopia pokoi Trasy Podziemnej), a `INTERIORS` to ta sama lista jako `lazyArray` dla czytelników jednorazowych. `interiors()` ma własną pamięć modułu zamiast `lazy`: wywołanie przez domknięcie `lazy`, wspólne dla całej treści, kosztowało `interiorAt` jedną trzecią więcej (niżej).
- Podłoga pokoju kapsułowego (`CAPSULE_SITE.floor`, 1,22) jako liczba planu, jak poziomy Alchemii w B3b3b2b: czytają ją przy imporcie engine i kilka modułów sim. `capsuleFloorOfGround()` liczy ją z terenu, a `capsule-floor.test.ts` trzyma obie równe co do bitu.
- `parked-cars` i `barrier-room` biorą trasy z `traffic-net.ts` (`trafficRoutes()`), nie z fasady. Fasadę czytają w grafie mapy świata już tylko systemy i indeks treści (B3b3b2d).

**Czytelnicy (lekcja B3b3b2b).** Każdy przerobiony eksport sprawdzony u wszystkich czytelników w sim, engine, app i skanie:
- gorący: `interiorAt` (sim co krok, engine co klatkę w dźwięku i widokach wnętrz) i `interiorFloorAt` (minimapa) czytają `interiors()`; `SceneLamps.update` czyta `lamps` grup przy każdym ruchu oka; `GroundField` czyta kopię chunków; wyszukiwanie poziomów i trasy przez piętra czytają `streamer.nav` (zwykły `worldNav()`);
- jednorazowy (przy starcie albo budowie chunka): engine filtruje `INTERIORS` na poziomie modułu (W-3, Alchemia, podziemia, światła pokoi, dźwięk pokoi), `ROOM_DETAIL_SCENERY` (meble stałe), `SCENE_LAMP_GROUPS` (konstruktor `SceneLamps`, plan poświat), `SCENE_RADIOS` (głośniki), app `INTERIORS` (autozapis na zdarzenie, plan miasta), skan (`SCENE_LAMP_GROUPS`, `CAPSULE_SITE`), testy.

**Co czyta import po zmianie (ta sama sonda).**
- Sama mapa świata (`world-map`): 11 708 wywołań z 11 instrukcji zamiast 33 218 z 29 na main, import z hakami 2,0 s zamiast 5,3 s. Wszystkie z grafu Alchemii (indeks 8611, `metro-door` 3059, który wymusza wszystkie perony metra, nawigacja, `t1-dress`, `t2-dress`) i 5 wywołań `rawHeight` listy terenu chunków miejsc gry, jak w B3b3b2a.
- Import całego `@seki/sim`: 29 611 wywołań z 15 instrukcji zamiast 33 619 z 32 (z hakami 4,0 s zamiast 5,6 s w tej samej serii): girlandy Placu Zamkowego 9504 (budują teraz jako pierwsze indeks rzeczy ulicy, który wcześniej budował `plac-zamkowy-detail`), graf Alchemii 11 708, fasada sieci ruchu 7523 (przez indeks treści i systemy), girlandy targu 860, `ck-stage` 16. To lista B3b3b2d.
- Graf Alchemii czyta 20 z 23 chunków, w których stoją jej części i perony, więc mapa świata nad samymi duchami czeka na B3b3b2d (zapadka niżej).

**Wynik równy main.** Sonda skrótów (`zz-b3b3b2c-digest`, poza commitem) jak w B3b3b2b, a do tego każdy eksport poza funkcjami z 18 modułów scen tego PR-u, pomnik, głaz i pawilon B, `interiors()`, `WORLD_NAV` i `worldNav()`, `ROOM_DETAIL_SCENERY`, skrytki oraz pola chunków (`tile`, `district`, `bounds`, `rooms`, `decks`, suma wysokości terenu, `cuts`, `vaults`, klucze postaci). Skróty są równe main 629cde8f w czterech kolejnościach pierwszych odczytów (886–985 kluczy): (a) z tabeli, (b) od leniwych scen tego PR-u w odwrotnej kolejności, (c) od pól chunków, wnętrz i nawigacji czytanych od końca, (d) najpierw symulacja z ziarnem 7 i 120 kroków, potem treść. Różnią się tylko nazwy trzech eksportów zamienionych na funkcje. Nowa gra `35503130`, 200 kroków `27118b66`, zapis `befe1c4fa2e9a2a3`, w (d) `1f670c4a` i `a2614cb101ac49c6`, jak w B3b3b2b.

Pozostałe kontrole:
- złoty hash bez zmian, `hashes:check` i `tables:check` (50 tabel) zielone;
- skan zielony (344 testy), `pnpm scan:diff origin/main report`: suma 4803 → 4803, żaden klucz nie przybył ani nie ubył;
- `SAVE_SCHEMA_VERSION` bez zmian (zapis bajt w bajt ten sam), migracja niepotrzebna;
- testy sim, core i persistence (493 pliki, 3773 testy) oraz engine i app (448 plików, 3064 testy) zielone, `tools/code-health` i `tools/i18n-scan` zielone. Treść nie przeszła między plikami, więc wyjątki `i18n-scan` i baza skanu bez zmian.

**Testy.**
- `places-ghosts.test.ts`: mapa świata i 18 modułów jej scen wczytują się nad chunkami-duchami, gdy graf Alchemii jest już w pamięci, po wczytaniu kafli dają wartości miasta, a czytane wcześniej rzucają błąd z nazwą chunka. Zapadka: `world-map` i indeks treści bez grafu Alchemii dalej czytają duchy; gdy B3b3b2d je odblokuje, test pada i trzeba je przenieść do listy modułów nad duchami.
- `world-map-lazy.test.ts`: import mapy świata i jej scen nie pyta mapy (wysokość, nawierzchnia, ściany, budynki, rzeczy ulicy, `rawHeight`, teren chunka) i nie liczy żadnej z 39 list; pierwszy odczyt pyta. Graf Alchemii i tabela miejsc wczytane przed pomiarem.
- `lazy-hot-readers.test.ts`: `interiorAt`, `interiorFloorAt` i pętla świateł scen nie przechodzą przez pułapkę `lazyArray`, streamer ma zwykły graf, `GroundField` czyta teren i pomosty chunka raz, nie przy każdej wysokości.
- `capsule-floor.test.ts`: podłoga pokoju kapsułowego równa gruntowi co do bitu.
- Liczniki w dwóch ostatnich testach stoją za resetem rejestru i `vi.doMock` (wzorzec G-881): we wspólnym workerze treść z wcześniejszego pliku omijała podniesiony `vi.mock` i licznik pułapek był pusty. Pierwsza runda sond mutacyjnych to pokazała.

**Sondy mutacyjne** (jedna zmiana w źródle; testy `places-ghosts`, `world-map-lazy`, `lazy-hot-readers`, `capsule-floor` w jednym workerze): 77, z nich 73 czerwone.
- Każda leniwa wartość tego PR-u liczona od razu (64 miejsca, w tym starsze `props`, `street` i sceneria chunków w mapie świata): czerwone 60. Zielone cztery, wszystkie stoją na tym, co graf Alchemii liczy przy swoim imporcie (wejścia metra, kawałki P-1), więc w teście z grafem Alchemii wczytanym przed pomiarem nie pytają mapy: pawilon i lampa metra na Placu Zamkowym, pawilon B Dworca i zajęte miejsca P-1. Złapie je ten sam test po B3b3b2d.
- `lampGroup` i `lazyFields` liczone od razu, pamięć `interiors()` wypełniona przy imporcie: czerwone.
- Gorący czytelnik z powrotem na `Proxy`: `interiorAt` i `interiorFloorAt` na `INTERIORS`, pokoje Trasy Podziemnej bez kopii, światła hali metra jako `lazyArray`, streamer na `WORLD_NAV`, `GroundField` bez kopii chunków: czerwone (`lazy-hot-readers`).
- Podłoga pokoju kapsułowego z terenu przy imporcie (czerwony `world-map-lazy`) albo o 1 cm inna (czerwony `capsule-floor`).
- `parked-cars` albo `barrier-room` na fasadzie `traffic.ts`: czerwone (`places-ghosts`).

**Czas i pamięć** (`pnpm bench:ab origin/main HEAD`, A = main 629cde8f, pary przemiennie):
- sonda gorących czytelników, ciepło, µs na wywołanie (mediany 6 par po poprawce wnętrz): `interiorAt` 0,40 i 0,43 (dwa przebiegi gałęzi z 6 po 0,57–0,68, przebiegi main 0,397–0,404; ten sam rozrzut ma wariant ze stałą tablicą), `interiorFloorAt` 0,88 i 0,92, `GroundField.heightAt` 0,164 i 0,160, wyszukiwanie poziomów 22,0 i 22,4. Przed poprawką `interiorAt` przez `lazy` miał 0,62–0,73 wobec 0,39–0,51 na main (4 pary);
- `SceneLamps.update` przy każdym ruchu oka (engine, 40 000 ruchów): +0,2% (6 par, load 1,1–1,2, połowa par −3,1…+1,8%), 7,87 i 7,95 µs; kopia świateł i środka grupy w `SceneLamps` nic nie zmieniała, więc engine zostaje bez zmian;
- kroki miasta (900 kroków, ziarno 3, tłum „high”, po rozgrzewce): +1,6% (8 par, load 1,4–7,5, połowa par −2,1…+6,2%);
- plik `determinism.test.ts` (dwa przebiegi Lublina): −1,3% (6 par, load 3,6–4,5, połowa par −2,9…+0,2%);
- sesja bez renderera (import `@seki/sim`, `GameSession`, nowa gra, teleport na Nabrzeże i 30 kroków): +3,2% (6 par, load 3,4–4,4, połowa par −5,3…+4,4%). Mediany main i gałęzi: import 1644 i 1583 ms, `setup` 1322 i 1375 ms, nowa gra 683 i 689 ms, teleport i 30 kroków 167 i 175 ms; sterta po imporcie 93 i 92 MB, po nowej grze 247 i 245 MB, na końcu 256 i 259 MB;
- testy scen, wnętrz, metra, gruntu i nawigacji (sim, app, engine, 15 plików): +1,9% (4 pary, load 3,2–3,6, połowa par −19,3…+2,2%).

Start i pamięć prawie się nie zmieniają: import `@seki/sim` dalej liczy graf Alchemii, girlandy z indeksem rzeczy ulicy i sieć ruchu (B3b3b2d), a sesja czyta potem i tak całe miasto przy `Simulation.create`. Zysk tego kroku widać na imporcie samej mapy świata (wyżej).

**Wzorce.**
- Lazy Load (Fowler, PoEAA) jako Virtual Proxy (GoF): jak w B3b3b2b, a do tego `lazyFields` (rekord znanych pól nad jednym liczeniem) i `lazyNav`. Różnica: tablica, którą czyta gorąca pętla, nie jest `Proxy`, tylko zwykłą tablicą z funkcji z pamięcią (`interiors()`, `worldNav()`, `lamps` grupy, kopia chunków w `GroundField`). `INTERIORS` i `WORLD_NAV` to ta sama treść dla czytelników jednorazowych.
- Spatial Partition (Nystrom) i Unreal World Partition: chunk mapy świata jest deskryptorem (id, granice, postacie z kotwicami) z treścią na pierwsze pytanie, jak `FWorldPartitionActorDesc`; test duchów odpowiada wczytywaniu komórek.
- Memoizacja z grafem zależności: każda wartość liczy się raz, a kolejność pierwszych odczytów nie zmienia wyniku (cztery kolejności w sondzie skrótów). Różnica wobec zwykłej memoizacji: `interiors()` ma własną zmienną modułu zamiast wspólnego `lazy`, bo wywołanie wspólnego domknięcia w pętli co klatkę kosztowało (pomiar wyżej).
- Stała wypieczona z testem zgodności (baked data): podłoga pokoju kapsułowego, jak poziomy Alchemii.

**Plan B3b3b2d (sim).** Po nim import `@seki/sim` liczy tylko sieć ruchu przez fasadę dla systemów:
- indeks Alchemii (`alchemia/index`: kawałki budynków z terenem, `front-plaza`, `terrace-steps`, `square`, `entrance`, `p2`, `front-shell`, `deptak-night`, `pavilion`), `alchemia/metro-door` (wymusza wszystkie perony metra przez `metro-platform` i `metro-pavilion`), `t1-dress`, `t2-dress` oraz graf nawigacji (`alchemia/nav`, `parking-nav`, `mall-nav`, `p2-nav`, `shelter-nav`, `front-nav`). Czytelnicy w mapie świata: `ALCHEMIA_PROPS` i `ALCHEMIA_CUTS`/`ALCHEMIA_VAULTS` (pola chunka), `ALCHEMIA_NAV` i `METRO_DOOR_LINK` (`worldNav`), `P1_CARS`, `T1_DETAIL`, `T2_DETAIL`, rzeczy frontu i parkingu w scenerii; w engine `P1_RAMP_GRADE` i rzeczy Alchemii przy starcie;
- girlandy Placu Zamkowego i targu (`plac-zamkowy-festoons`, `market-festoons`), które budują indeks rzeczy ulicy (`streetPropsNear`);
- `ck-stage` przez `world/passersby`;
- indeks treści (`content/index.ts`): reeksport fasady sieci ruchu (`TRAFFIC_ROUTES` z `./traffic`) liczy sieć przy imporcie indeksu; czytelnicy indeksu poza systemami przechodzą na `traffic-net.ts` albo fasada zostaje tylko dla systemów;
- po nim `world-map` i indeks treści przechodzą z zapadki do listy modułów nad duchami, a z testu `world-map-lazy` znika wczytywanie grafu Alchemii przed pomiarem. Cztery leniwe wartości, których sondy mutacyjne dziś nie łapią (pawilon i lampa metra na Placu Zamkowym, pawilon B Dworca, zajęte miejsca P-1), zaczną wtedy padać w tym teście.

**Dług B3c (dopisany w B3b3b2c).**
- Engine czyta sceny przy starcie (`ROOM_DETAIL_SCENERY`, `SCENE_LAMP_GROUPS`, `SCENE_RADIOS`, `INTERIORS` na poziomie modułu), więc w grze liczą się dalej przed pierwszą klatką. Rejestr B3c poda je per kafel.
- Wspólne domknięcie `lazy` kosztuje w gorącej pętli (`interiorAt`: 0,60 wobec 0,40 µs na wywołanie). Gorący czytelnik dostaje funkcję z własną pamięcią albo kopię, jak `interiors()` i `GroundField`. `metroEntrances()` i `metroPlatforms()` z B3b3b2b to dalej `lazy`: do sprawdzenia tą samą sondą.
- Podłoga pokoju kapsułowego jest liczbą planu. Przy imporcie nowego NMT pod Jezuicką 14 pada `capsule-floor.test.ts` i liczbę trzeba poprawić razem z nim.


#### Wykonanie (B3b3b2d, 6.12)
**Pomiar przed zmianą (main 13fcc623, ta sama sonda wywołań co w B3b3b2b i B3b3b2c).**
- Import całego `@seki/sim`: 29 611 wywołań z 15 instrukcji najwyższego poziomu, dokładnie lista planu: graf Alchemii 11 703 (indeks 8611, `metro-door` 3059, `t1-dress` 9, `nav` 9, grafy poziomów 11, `t2-dress` 4), girlandy Placu Zamkowego 9504, fasada sieci ruchu 7523, girlandy targu 860, `ck-stage` 16 i 5 bazowych `rawHeight` listy terenu chunków miejsc gry.
- Sama mapa świata: 11 708 wywołań z 11 instrukcji (graf Alchemii i 5 bazowych), indeks treści: 29 611 z 15.

**Zakres.** 16 plików treści (dziesięć Alchemii: indeks, `metro-door`, `nav` z pięcioma grafami poziomów, `t1-dress`, `t2-dress`; girlandy Placu Zamkowego i targu, `ck-stage`, `interior-areas`, `world-map`, indeks treści), więc jeden PR.

**Rozwiązanie.**
- Indeks Alchemii: grupy kawałków (skorupa hali, lokale, front, plac przed frontem, deptak, jego noc, dach i reszta) w `lazy`, a 27 eksportowanych list (kawałki, bryły, modele, szyldy, `ALCHEMIA_VAULTS`) jako `lazyArray`. Każda grupa liczy się raz, więc listy, które dzielą kawałek, dzielą ten sam obiekt (zbiory kawałków w engine). Wykopy `ALCHEMIA_CUTS` zostają stałe, bo nie czytają terenu (poziomy P-1 to liczby planu z B3b3b2b).
- Przejście z hali metra B do P-1 (`metro-door`): wejście B, wymiary przejścia (`metroDoor()`) i strop (`metroDoorTop()`) w `lazy`. Liczby `METRO_DOOR_FOOT` i `METRO_DOOR_TOP` oraz rekordy `METRO_DOOR_VAULT` i `METRO_DOOR_ROOM` stały się funkcjami `metroDoorFoot()`, `metroDoorTop()`, `metroDoorVault()` i `metroDoorRoom()`, bo liczby nie da się uleniwić bez zmiany czytelników (czytały je tylko ten moduł, wnętrza i testy). `METRO_DOOR` to `lazyFields` dla czytelników jednorazowych (testy). Kawałki przejścia i `P1_ALL_PIECES` jako `lazyArray`, grafy `METRO_DOOR_NAV` i `METRO_DOOR_LINK` jako `lazyNav`.
- Graf nawigacji Alchemii: grafy poziomów (P-1, galeria, P-2, schron, front) jako `lazyNav` z węzłami w funkcji, `alchemiaNav()` jako zwykły graf (`lazy`), z którego `worldNav()` składa graf miasta; `ALCHEMIA_NAV` to `lazyNav(alchemiaNav)` dla testów.
- `t1-dress` i `t2-dress` (`T1_FURNITURE`, `T1_DETAIL`, `T2_DETAIL`), girlandy Placu Zamkowego (z dachami pawilonów metra w `lazy`), girlandy targu i krawędzie neonów jako `lazyArray`. Indeks rzeczy ulicy (`streetPropsNear`) budują teraz pierwsze zapytania, nie import.
- Scena przed CK: role i miejsca w funkcji `makeRoles()` z własną pamięcią modułu (`roles()`, jak `interiors()`), bo `stageStop` woła tłum na placu co krok. `CINEMA_SEAT` to `lazyFields` (czyta go zdarzenie siadania), `STAGE_SPOTS` to `lazyArray` (testy).
- Indeks treści: fasada zostaje tylko dla systemów. Indeks eksportuje `trafficRoutes` z `traffic-net.ts` zamiast `TRAFFIC_ROUTES` z fasady; jedyni czytelnicy tras przez `@seki/sim` spoza systemów to dwa testy app, które biorą je teraz przez `trafficRoutes()`. Systemy, `world/traffic.ts` i testy sim czytają `traffic.ts` jak dotąd. Druga możliwość (przenieść czytelników indeksu na `traffic-net.ts`, a fasadę zostawić w indeksie) zostawiłaby liczenie sieci w każdym imporcie indeksu treści.
- Mapa świata: `worldNav()` bierze `alchemiaNav()`, a chunk Alchemii trzyma `ALCHEMIA_VAULTS` (`lazyArray`) bez odczytu przy imporcie; streamer kopiuje sklepienia do zwykłej tablicy, jak dotąd.
- Wnętrza: pokój P-1 nad schodami przejścia to zwykły rekord z `metroDoorRoom()` w `makeInteriors`, więc `interiorAt` nie czyta gettera.

**Czytelnicy (lekcja B3b3b2b).** Każdy przerobiony eksport sprawdzony u wszystkich czytelników w sim, engine, app i narzędziach:
- gorący: `interiorAt` co krok i klatkę (pokój P-1 z `metroDoorRoom()`, zwykły rekord), grunt symulacji (`VaultIndex` nad kopią sklepień ze streamera, w niej `metroDoorVault()`), wyszukiwanie poziomów na `streamer.nav` (zwykły `worldNav()` z `alchemiaNav()`), tłum na placu przed CK (`stageStop` przez `roles()`). Test `lazy-hot-readers` pilnuje, że pokoje wnętrz, sklepienia Alchemii i miejsca sceny nie mają getterów;
- jednorazowy: engine czyta listy Alchemii przy budowie i w zbiorach na poziomie modułu (`ALCHEMIA_PIECES`, `ALCHEMIA_TIER_PIECES`, `ALCHEMIA_ROOF_PIECES`, `DEPTAK_NIGHT_PIECES`, `FRONT_VENUE_SIGNS`, `P1_ALL_PIECES` jako domyślne argumenty budowy), `ALCHEMIA_CUTS` przy imporcie `cell-builder` (stała), girlandy i neony przy planie komórki (`festoon-signs`); sim: mapa świata (bryły i sklepienia chunka, sceneria, `worldNav`), `CINEMA_SEAT` przy siadaniu; narzędzia: skan glitchy, `tools/rooms`, `tools/osm-import` w testach.

**Co czyta import po zmianie (ta sama sonda).**
- Mapa świata: 5 wywołań z 1 instrukcji (bazowe `rawHeight` przez `car-wash-detail`), import z hakami 0,6 s zamiast 2,0 s.
- Indeks treści: 5 wywołań z 1 instrukcji (bazowe, przez `brama-detail`), z hakami 0,7 s zamiast 3,8 s.
- Cały `@seki/sim`: 20 257 wywołań z 2 instrukcji zamiast 29 611 z 15: fasada sieci ruchu 20 252 (przez `traffic-system`, indeks systemów, `simulation` i `replay`) i 5 bazowych. Fasada liczy teraz sama to, co wcześniej liczyły przed nią girlandy i Alchemia (indeks rzeczy ulicy 12 221 wywołań, perony metra 1976), dlatego przy niej jest więcej wywołań niż 7523 w B3b3b2c.

**Wynik równy main.** Sonda skrótów (`zz-b3b3b2d-digest`, poza commitem) jak w B3b3b2c, a do tego każdy eksport poza funkcjami z indeksu Alchemii, `nav`, `metro-door`, `t1-dress`, `t2-dress`, girland i `ck-stage`, cztery wartości przejścia z funkcji, `alchemiaNav()` i trasy fasady. Skróty są równe main 13fcc623 w czterech kolejnościach pierwszych odczytów (1291–1812 kluczy). Różnią się tylko nazwy czterech eksportów przejścia zamienionych na funkcje (ich wartości są równe) i `TRAFFIC_ROUTES`, którego indeks treści już nie eksportuje (trasy fasady równe). Nowa gra `b7d0e2c1`, 200 kroków `94deb58d`, zapis `984e56d9bdfb5327`, w (d) `28e12955` i `6aa3b179960b42a9`.

Pozostałe kontrole:
- złoty hash podłogi testowej bez zmian, `pnpm hashes:check` (trzy pliki skrótów) i `pnpm tables:check` (50 tablic) zielone;
- skan glitchy zielony (344 testy), `pnpm scan:diff origin/main report`: suma 4803 i 4803, żaden klucz nie przybył ani nie ubył;
- `typecheck`, `lint` (kod 0), `depcheck`, `vitest run tools/code-health tools/i18n-scan`, testy sim, core i persistence (496 plików, 3786 testów) oraz engine i app (449 plików, 3068 testów) w pierwszym przebiegu bez powtórek, testy narzędzi czytające Alchemię (`tools/glitch-scan`, `tools/osm-import`, `tools/rooms`, 12 plików), `pnpm build` i `pnpm e2e e2e/smoke.spec.ts` bez M0 (3 testy, load 2,6 na starcie i 20 na końcu przy SwiftShaderze).

**Testy.**
- `places-ghosts.test.ts`: sceny mapy świata razem z grafem Alchemii, `t1-dress`, `t2-dress`, girlandami i `ck-stage` wczytują się nad duchami bez wcześniejszego wczytania Alchemii, po wczytaniu kafli dają wartości miasta, a czytane wcześniej rzucają błąd z nazwą chunka (ok. 1 s). Zapadkę `world-map` i `index` zastąpił test indeksu treści nad duchami: to, co ten krok uleniwił, po wczytaniu kafli daje wartości miasta, a wcześniej błąd z nazwą chunka (ok. 0,7 s).
- `world-map-lazy.test.ts`: przed pomiarem wczytuje się już tylko tabela miejsc; import Alchemii, jej grafu, T1, T2, girland i sceny nie pyta mapy, a 38 nowych list `lazyArray` nie liczy się przy imporcie.
- `lazy-hot-readers.test.ts`: pokoje wnętrz, sklepienia Alchemii i miejsca sceny przed CK to zwykłe rekordy bez getterów.

**Sondy mutacyjne** (jedna zmiana w źródle; testy `places-ghosts`, `world-map-lazy`, `lazy-hot-readers` w jednym workerze): 107, z nich 92 czerwone.
- Każda leniwa wartość tego PR-u liczona od razu: czerwone wszystkie eksporty i wszystkie grupy czytające teren. Zielonych 15: grupy kawałków indeksu Alchemii, które nie pytają mapy (siedzenia, kuchnie, okno Fumiko, landmark, dach, skorupa hali, lokale, dwie windy, plac T2, bryła, świetlik i wnętrze galerii, lokale frontu, kramy deptaku). Liczone przy imporcie nie czytają duchów, tylko kosztują czas importu; dlatego są leniwe, a test duchów ich nie widzi.
- Cztery wartości zielone w B3b3b2c (pawilon i lampa metra na Placu Zamkowym, pawilon B Dworca, zajęte miejsca P-1) są teraz czerwone.
- Pamięć ról sceny wypełniona przy imporcie, dachy pawilonów w girlandach liczone od razu, odczyt `METRO_DOOR` przy imporcie wnętrz, fasada sieci ruchu z powrotem w indeksie treści: czerwone.
- Gorący czytelnik na getterach: pokój P-1 jako `lazyFields`, sklepienie przejścia jako `lazyFields`, miejsca sceny z `lazyHeight`: czerwone (`lazy-hot-readers`).

**Dług B3c: `metroEntrances()` i `metroPlatforms()`.** Sonda kosztu (deszcz: `pavilionRoofOver` i `platformRoofOver` na kroplę, dźwięk: `metroHallAt` na klatkę; 2 mln wywołań po rozgrzewce, 6 par przemiennie, ten sam worktree z `metro.ts` przez `lazy` i z własną pamięcią, load 2,4–2,5): dachy 0,125 i 0,127 µs, hala 0,056 i 0,055 µs (mediany). Koszt nie jest taki jak w `interiorAt`, więc obie zostają `lazy`.

**Czas i pamięć** (`pnpm bench:ab origin/main HEAD`, A = main f109af21, w `packages` taki sam jak baza gałęzi 13fcc623, pary przemiennie):
- sonda gorących czytelników, ciepło, µs na wywołanie (mediany 6 par, main i gałąź): `interiorAt` 0,464 i 0,446, `interiorFloorAt` 0,966 i 0,931, `GroundField.heightAt` 0,174 i 0,176, wyszukiwanie poziomów 27,8 i 24,5 (rozrzut 21–47), `stageStop` tłumu na placu przed CK 0,345 i 0,358 (gałąź wyżej w 5 parach z 6 o 0,005–0,03 µs: `roles()` zamiast stałych modułu; przy kilkunastu przechodniach na placu to setne części µs na krok). Czas całego testu sondy rośnie o 48% (522 i 767 ms), bo kawałki Alchemii, wnętrza, graf miasta i role sceny liczą się teraz w ciele testu przy pierwszym odczycie, a nie przy imporcie pliku, którego `bench:ab` nie mierzy;
- kroki miasta (900 kroków, ziarno 3, tłum „high”, po rozgrzewce): −5,6% (8 par, load 3,5–4,2, połowa par −9,4…−1,6%);
- plik `determinism.test.ts` (dwa przebiegi Lublina): −0,8% (6 par, load 2,5–4,6, połowa par −9,3…+2,4%; pierwsza para z zimnym main 101,9 s);
- sesja bez renderera (import `@seki/sim`, `GameSession`, nowa gra, teleport na Nabrzeże i 30 kroków): +1,6% (6 par, load 1,7–2,5, połowa par −0,8…+4,2%). Mediany main i gałęzi: import 1450 i 1387 ms, `setup` 1258 i 1269 ms, nowa gra 669 i 699 ms, teleport i 30 kroków 173 i 156 ms; sterta po imporcie 91 i 94 MB, po nowej grze 298 i 246 MB, na końcu 248 i 262 MB (sterta z GC w trakcie, rozrzut między parami większy niż różnica);
- testy Alchemii, sceny CK, kina, girland, wnętrz i streamera (sim, app, engine, 15 plików): −4,5% (4 pary, load 2,1–4,0, połowa par −24,4…−2,4%; pierwsza para z zimnym main).

Start i pamięć sesji się nie zmieniają: import `@seki/sim` liczy dalej sieć ruchu przez fasadę dla systemów (a w niej indeks rzeczy ulicy i perony metra), a sesja i tak czyta całe miasto przy `Simulation.create`. Zysk tego kroku to import samej mapy świata i indeksu treści (wyżej: 0,6 i 0,7 s zamiast 2,0 i 3,8 s z hakami sondy).

**Wzorce.**
- Lazy Load (Fowler, PoEAA) jako Virtual Proxy (GoF): jak w B3b3b2c. Różnica: tam, gdzie liczbę czytał ktoś poza modułem (`METRO_DOOR_FOOT`, `METRO_DOOR_TOP`), eksport jest funkcją, a nie liczbą planu jak poziomy Alchemii, bo czytelników jest kilku i żaden nie czyta jej przy imporcie.
- Memoizacja z grafem zależności: grupy kawałków Alchemii jako węzły `lazy`, listy jako ich złożenia; kolejność pierwszych odczytów nie zmienia wyniku (cztery kolejności w sondzie skrótów). Pamięć ról sceny jest własną zmienną modułu, jak `interiors()`.
- Facade (GoF) z B3b3b2b: po tym kroku fasadę `traffic.ts` importują tylko systemy, `world/traffic.ts` i testy sim, a indeks treści daje leniwe wejście (`trafficRoutes`).
- Spatial Partition (Nystrom) i Unreal World Partition: mapa świata i indeks treści wczytują się nad samymi chunkami miejsc gry, jak deskryptory komórek (`FWorldPartitionActorDesc`).

**Plan dalszy (B3c).** Import `@seki/sim` liczy po tym kroku tylko sieć ruchu przez fasadę dla systemów (20 252 wywołań, razem z indeksem rzeczy ulicy i peronami metra, które czyta). Dalej:
- rejestr B3c poda sieć ruchu per kafel, a systemy dostaną zwykłe tablice z rejestru zamiast eksportu fasady (tor potrąceń drugiego agenta, dlatego systemów nie ruszam);
- engine czyta sceny i listy Alchemii przy starcie (moduły z `new Set(...)` na poziomie modułu, domyślne argumenty budowy), więc w grze liczą się dalej przed pierwszą klatką: rejestr poda je per kafel;
- `Simulation.create` czyta całe miasto (streamer, grunt, sklepienia), więc start sesji się nie zmienia, dopóki pierścienie nie obejmą części miasta.

**Dług B3c (dopisany w B3b3b2d).**
- 15 grup kawałków Alchemii, które nie pytają mapy, jest leniwych tylko dla czasu importu; test duchów ich nie pilnuje (sondy mutacyjne wyżej).
- `metroEntrances()` i `metroPlatforms()` zostają `lazy` (sonda wyżej); gdyby deszcz zaczął pytać o dachy w innej pętli, sondę trzeba powtórzyć.

#### Plan B3c (6.12)
B3c (rejestr z częścią miasta) nie mieści się w jednym PR-ze. Przed podziałem zmierzyłem, co przy starcie czyta treść kafli spoza `MAP_TILE_DRAW_RADIUS` wokół startu.

**Pomiar (main 1a600a9c).** Start (319,6; −64,9): w promieniu 1564 m leży 12 z 16 kafli, poza nim cztery kafle Nabrzeża (`9_0`, `10_0`, `9_1`, `10_1`). Dwie sondy, obie poza commitem.
- **Sonda getterów** (jak w B3a): gettery na polach treści chunków kafli spoza promienia i na wierszach tablicy mebli, ze stosem wywołań. Przebieg: import `@seki/sim`, `setup` sesji z fałszywym portem, nowa gra, teleport na Nabrzeże, zapis, powrót, wczytanie; osobno renderer na `NullEngine` z scenerią zsynchronizowaną wokół startu i 5 klatkami.
  - Import `@seki/sim`: tylko fasada sieci ruchu (`traffic-system` → `traffic.ts` → `traffic-net`). Czyta ulice, parkingi (`traffic-parking`), nawierzchnie (`traffic-junctions`), a przez indeks rzeczy ulicy (`street-props`) budynki, nawierzchnie i wiersze mebli. Indeks rzeczy ulicy woła `district-kanal` → `cleared-buildings` → `tessen-w3` (`tower-pipes`, `quay`), które czytają teren, nawierzchnie i ulice Nabrzeża.
  - `setup` (`Simulation.create`): `streaming` → `actor-spawner` → `stream-catalog` → `world-map`. Stamtąd `parked-cars` (przystanki, parkingi, nawierzchnie, ulice wielopasmowe; przez `kept-ways` ścieżki i drogi serwisowe: porządek aut jest globalny, punkt 8) i `lamps-on-walls` → `lamp-hosts` (bariery wszystkich chunków).
  - Nowa gra, teleport, zapis i wczytanie: nic więcej spoza kafli wokół punktu.
  - Engine przy starcie: `landmarks/match` (budynki i wiaty wszystkich chunków, z `map-city` i `map-building`), `remembrance` przez `map-building` (`REMEMBRANCE_PLACES`, POI), `utility-poles` (ulice z `MAP_CHUNKS`). Strona sim synchronizacji scenerii czyta te same `parked-cars` i `lamp-hosts`.
  - Czego getter nie widzi: odczytu pola, którego chunk nie ma (getter jest tylko na istniejących polach), i wyliczenia kluczy. `steps-osm` czyta `stepRuns` wszystkich chunków przy pierwszym pasie schodów; chunki Nabrzeża tego pola nie mają, więc sonda go nie pokazuje, ale nad duchami padnie. `skyline-layout-gen` to generator poza grą (wynik jest w `skyline-layout-data.ts`).
- **Sonda duchów** (rejestr z tego kroku wokół startu, cztery kafle jako duchy; każdy moduł we własnym grafie):
  - pierwszy błąd każdego importu od `content/lublin` w górę to klucze `LUBLIN_STREET_PROPS`: `Object.keys(LUBLIN_PROP_TABLE)` w `lublin/index.ts` wylicza meble całego miasta przy imporcie;
  - z kluczami podanymi z zewnątrz wczytują się `content/lublin`, mapa świata, indeks treści i `world/streaming`; `simulation` i `@seki/sim` padają na sieci ruchu (`traffic-net`, ulice);
  - zapytanie o mur (`nearestWall`) w dowolnym miejscu, także na Starym Mieście, czyta Nabrzeże: `cleared-buildings` liczy wieżę W-3 na terenie nabrzeża.

**Podkroki.** Każdy do ok. 25 plików, w kolejności zależności. „Równy main” znaczy: złoty hash, `hashes:check`, `tables:check`, skan bez nowych miejsc i zapis bez zmian.

| Krok | Obszar | Zakres | Wynik dla gracza | Zależy od |
|---|---|---|---|---|
| B3c1 | core, sim | `MAP_TILE_DRAW_RADIUS` i promień zwalniania w core, `mapTilesHeld` (histereza), rejestr kafli z duchami (`MapTileRegistry`), `openMapTiles` i `enterMapTiles` (wejście kafli, ponowienie po błędzie), rozruch przez rejestr z całym miastem | równy main | — |
| B3c2 | sim | czytelnicy całego miasta poza ruchem: klucze `LUBLIN_STREET_PROPS` bez tablicy mebli, `cleared-buildings` per kafel (W-3 dopiero z kaflem nabrzeża), `lamp-hosts` per chunk; test: import mapy świata, indeksu treści, streamera i zapytanie o mur nad rejestrem wokół startu bez odczytu duchów | równy main | B3c1 |
| B3c2b | sim | czytelnicy całego miasta na polach `props` i `street` chunka (sonda szpiega z B3c2): `PASSAGES` per chunk, rzeczy gry per scena po jej terenie (`MAP_GAME_PROPS`, `gameClearance`), siatka schodów `barrier-room` per chunk; test: `props` chunka startu nad rejestrem wokół startu | równy main | B3c2 |
| B3c3 | engine | `landmarks/match`, `remembrance` (`remembrancePlacesNear` gotowe), `utility-poles`, `steps-osm` per chunk z pierścieni; sceny czytane przy starcie (`ROOM_DETAIL_SCENERY`, `SCENE_LAMP_GROUPS`, `SCENE_RADIOS`, listy Alchemii) przez kafle pod nimi; test renderera nad rejestrem wokół startu | równy main, migawka NPR bez zmian | B3c1 |
| B3c4 | sim (treść) | auta per kafel (punkt 8, decyzja użytkownika 4.12 (b)) | `PARKED_CARS` zmienia się raz, `scan:diff`, przegląd kuratora | B3c1 |
| B3c5 | sim (systemy) | sieć ruchu per kafel: trasy z id z łańcucha zamiast numeru, skrzyżowania per komórka, pojazdy tylko na trasach wczytanych kafli; systemy dostają zwykłe tablice z rejestru. Albo ulice z polami ruchu w warstwie `map` (ok. 7,5 MB tekstu na Lublin, wyżej): do decyzji przy tym kroku. Jeśli przekroczy 25 plików, dzieli się na sieć i systemy | równy main przy całym mieście; Lublin bez złotej liczby, test dwóch równych przebiegów | B3c1, scalenie #1444 i etapu 5 hovercarów (tor agenta ogólnego) |
| B3c6 | app, core, ui | start z częścią miasta: rozruch pobiera warstwę `map` wszystkich kafli i treść kafli wokół startu; etap `tiles` w `prepare(at)` (ADR-0057) przed `city`; wejście kafli w grze z `toEnter` co klatkę; ekran błędu z ponowieniem przy starcie (w `boot`, przed `main`) i w etapie `tiles`; test mapy przy części kafli (uwaga kuratora #1391) | zmiana: ekran błędu zamiast pustej strony, etap kafli na ekranie ładowania; reszta równa main | B3c2–B3c5, B3c2b |
| B3c6a | sim, engine | czytelnicy całego miasta przy imporcie i pierwszym użyciu: sylwetka zamku (W7) i teren pod wejściami metra pieczone, fasada Trasy Podziemnej jako liczba pod testem, miks dźwięku bez odczytu dalekich wysokości; test pierwszego użycia nad pierścieniami (wykonanie niżej) | równy main | B3c5c4, v58 |
| B3c6b1 | sim (systemy) | graf policji z kafli (`LaneGraph`: odczyt cały albo błąd z nazwą), A*, wyszukiwanie wstecz i wybór radiowozu bez odczytu dalekich tras (wykonanie niżej) | równy main przy całym mieście | B3c6a |
| B3c6b2 | sim (systemy) | `traffic-system` nad częścią kafli: `boxes` przy imporcie, patrole na rewirach-duchach co spojrzenie, pola rozkładu ze zwykłych wierszy, `then` w ducha, ciała pojazdów, `stops` (lista w wykonaniu B3c6b1; wykonanie niżej) | równy main przy całym mieście | B3c6b1 |
| B3c6c | sim (treść) | auta przy krawężniku: warunki #1503 (działka kładzie auta przy wczytanych chunkach `reach(name)` swoich ulic, klucz niezależny od `s0` i mediany łańcucha) | `scan:diff`, przegląd kuratora | B3c6a |
| B3c6d | sim, app, core, ui, engine | rozruch z częścią miasta: świat symulacji przy `setup` per kafel (`GroundField`, pasy tłumu, szwy, `lamp-hosts`), listy scen dzielnic per scena, etap `tiles` w `prepare(at)`, `toEnter` co klatkę, ekran błędu z ponowieniem, wspólna miara kafla i scenerii (k1453, G-1150), `groundY` po siatce zamiast przejścia po chunkach, klatka wczytania przy nowej kamerze; jeśli przekroczy 25 plików, dzieli się na świat symulacji i rozruch | zmiana: ekran błędu, etap kafli na ekranie ładowania | B3c6a–c |
| B3c7 | app (gps), narzędzia | strona siatki GPS jako źródło ładowania (krok wyszukiwania czeka na kafel); etykiety spójnych obszarów stron liczone przy imporcie (connected component labeling), zamykają G-1117; plasterek trackera raz na klatkę (uwaga 3 weryfikacji #1391) i test sesji z zegarem | trasy jak na main, bez zalewu co 4 m | B3c6 (źródło ładowania); etykiety mogą wejść wcześniej osobno |
| B3c7b | app (gps), `map:bake` | etykiety spójnych obszarów siatki marszu liczone przy imporcie (indeks per strona, `walk-areas.generated.ts`) jako wartości startowe `AREAS`; warunki kuratora k1657 (wykonanie niżej) | trasy jak na main, pierwsze wyszukiwanie bez drogi bez zalewu | B3c7 |
| B3c8 | sim, engine, app | zwalnianie kafli za `MAP_TILE_DRAW_UNLOAD_RADIUS` (`toLeave`): pamięci podręczne czyszczone z kaflem (`CELLS`, `AROUND`, `perChunk`, komórki barier, siatka murów, `foot-zones`, `crowd-kerb-parks`, `kept-ways`, `STREETS`, `LUBLIN_STREET_PROPS`), przegląd „gotowe dopiero po udanym liczeniu”, duchy zostają w tablicy; pomiar pamięci | równy main, mniej pamięci z dala od części miasta | B3c6 |
| B3c8a | sim | mechanizm wyjścia kafla: `MapTileRegistry.leave` (chunki kafla wracają do duchów, wiersze mebli wychodzą, licznik `left` w tablicach), `MapTileStream` z opcją `release` (`toLeave` zwalniane w `pump`) i dzierżawami z licznikiem odwołań (`hold`), `perChunk` czyszczone z kaflem; test sesji: wyjście i powrót kafli dają stan równy grze bez zwalniania | brak: gra nie włącza `release` | B3c7 |
| B3c8b | sim | pamięci nazwane w treści, każda z kaflem i z kaflami, które go czytały (wiersze `CONTENT_REACH` odwrotnie): teren per chunk (`SHAPED_TERRAIN`), rekordy leniwe po id chunka, `CELLS`, `AROUND`, komórki barier, siatka murów, `foot-zones`, `crowd-kerb-parks`, `kept-ways`, `STREETS`, `LUBLIN_STREET_PROPS`, `LOT_*`, `CHUNK_CARS`, `DOGS`, leniwe punkty; warstwy ruchu (`TrafficLayers.leave`, pamięci trasy); śpiący bez liczenia chunka. Przy ponad 25 plikach dzieli się dalej (b1, b2). Pamięci leżą w ponad 40 plikach sim, więc podział na trzy podkroki b1–b3 niżej (12.12); `DOGS` to czytelnik renderera (`robodogs.ts`), więc idzie do B3c8c | brak | B3c8a |
| B3c8b1 | sim (treść) | wspólne sprawdzenie wyjścia kafli (`tilesLeftCheck`: licznik `left` i tablice czytane przy każdym użyciu, warunek v1663 dla `perChunk`), pamięć z zależnościami po chunkach (`TileMemo`), rekordy leniwe po id chunka (`lazyListedRecord`, `lazyMap`); teren (`chunkTerrain`, `SHAPED_TERRAIN`), pomosty (`BRIDGE_DECKS`, `GROUND_DECKS`, pamięci `DeckGround` z `AROUND`), `LUBLIN_STREET_PROPS`, komórki (`CELLS` nawierzchni, `crowd-kerb-parks`, `kept-ways`, `ROADS`), auta (`LOT_STAGES`, `LOT_CARS`, `CHUNK_CARS`), pola chunka, budynki i widoki w `world-map.ts`, minimapa bez odczytu gruntu nad kaflem spoza pamięci (app); test modułów po `vi.resetModules` z sondą `carParks: []`; warunki v1663 (`ghostChunk.empty`, komentarz `left`); wykonanie niżej | brak | B3c8a |
| B3c8b2 | sim (treść) | reszta pamięci treści: bariery (`LAID`, `WORLD_BARRIERS`, komórki `barrier-room` i `crowd-barriers`, warunki v1635: `BARRIER_CUTS`, linie przez granicę chunka raz po powrocie, T-251), tłum (`LAID` pasów, `CROWD_CHUNKS`, `BY_CHUNK` miejsc, siedzeń i zajęć), `furniture-index`, `WORLD_STREET_PROPS` z `chunkStreetProps`, `STREET_PROPS_ON_WALLS`, `MAP_GAME_PROPS`, `SCENE_PROPS`, `terrain-items`, `foot-zones`; leniwe punkty (decyzja: trzymają tylko liczby, kafel wraca ten sam po sha) | brak | B3c8b1 |
| B3c8b3 | sim (świat, systemy) | katalog strumienia zapomina szablony chunka, którego treść wyszła, i liczy go znowu z tymi samymi id; śpiący bez liczenia chunka; `GroundField` per chunk; warstwy ruchu (`TrafficLayers.leave`, pamięci trasy: plany, `bendsOf`, `samplesOf`, `stretchesOf`, `pointsBoxes`); test sesji `tiles-leave-session` łapie sondę `carParks: []` (warunek B3c8a) | brak | B3c8b2 |
| B3c8b3a | sim (świat) | katalog strumienia zapomina szablony kafla, którego chunk stracił treść (`keptSince`), i liczy go znowu z tymi samymi id; śpiący bez liczenia chunka (miejsca z kluczem zostają rozwiązane); `GroundField` per chunk (`GroundChunks`, mosty, `GentleBlocks`); test sesji `tiles-leave-session` łapie sondę `carParks: []` (warunek B3c8a); warunki v1669 (sceny z okrojonymi wierszami `CONTENT_REACH` dla `madeOf` pomostów i ulic, `chainsNearReads` z ulicami bez łańcuchów, `lazyPlace` bez trzeciego kształtu). Podział 12.12: cały B3c8b3 to ok. 26 plików, a warstwy ruchu dotykają systemów (`traffic-system.ts` ponad limitem linii z zapadką) | brak | B3c8b2 |
| B3c8b3b | sim (treść ruchu, systemy) | warstwy ruchu: `TrafficLayers.leave` i `TrafficTiles.leave` (trasa wraca do ducha), strumień zwalnia warstwy `traffic` poza pierścieniem, pamięci trasy w systemach (plany, `bendsOf`, `samplesOf`, `stretchesOf`, `pointsBoxes`) | brak | B3c8b3a |
| B3c8c | engine | pamięci renderera: `perMapChunk`, `places` w `steps-osm`, widoki trzymane (`scenery-held`), czytelnicy per chunk z licznikiem `left` (jak `entered`), `planSiteSigns` przy rozruchu poza startem | brak, migawka NPR bez zmian | B3c8a |
| B3c8d | app | `release` włączone w grze: dzierżawy stron GPS do pomalowania (warunek k1657, pętla v1657), śpiących przy wczytaniu i kafli stacji metra, `crimeInReach` (#1650), postój w pasie histerezy (v1657), wiszące żądanie kafla bez limitu czasu, pomiar pamięci | równy main, mniej pamięci z dala od części miasta | B3c8b, B3c8c |
| B3c8d2 | app | port kafli bierze każdą warstwę tylko taką, jaką podaje indeks (rozmiar i sha256, jak tabela tras; G-188), więc kafel wraca ten sam; test sesji na rendererze (`HeldScenery` z `RenderSync` przy zwalnianiu, uwaga B3c8c). Podział 13.12: część przeglądarkowa w B3c8d3 | brak; równy main | B3c8d |
| B3c8d3 | app, engine, e2e | pomiar pamięci renderera w przeglądarce jako stały spec e2e albo miara `pnpm lublin:pomiary`, postój w pasie histerezy sprawdzony w przeglądarce (v1657), strona GPS porzucona z dzierżawą (zwolnienie przy `reset` trackera), test sesji zwolnienia dzierżawy metra przy przyjeździe, `keptSince` dla chunka bez kafla (W-3, Trasa Podziemna, uwaga v1677). Podział 13.12: `keptSince` w B3c8d3b | mniej pamięci w przeglądarce z dala od części miasta, równy main | B3c8d2 |
| B3c8d3b | sim (treść), `map:bake` | `keptSince` dla chunka bez kafla (W-3, Trasa Podziemna, uwaga v1677): wiersz zależności chunka spoza kafli (kafle, które czyta jego treść, jak wiersz `CONTENT_REACH`) z wypieku, a bez niego zachowanie dzisiejsze (pamięć liczona znowu po każdym wyjściu kafla); pomiar kosztu ponownego liczenia przy wyjściu; zrobione 13.12 (`OFF_TILE_REACH`, koszt dziś 0, wykonanie niżej) | brak; równy main | B3c8d3 |
| B3c8d4 | app, ui | nowa mapa wdrożona w czasie sesji: port odróżnia warstwę innego wypieku od błędu serwera (świeży indeks), okno „mapa zaktualizowana, zapisz grę i przeładuj stronę” zamiast nazw kafli `stuck` (decyzja 13.12) | brak; równy main | B3c8d2 |

Na dzisiejszej mapie (0,95 km²) start i Nabrzeże mają w promieniu 12 i 6 z 16 kafli, więc zysk B3c6 i B3c8 przy dzisiejszym mieście jest mały; przychodzi z kolejnymi dzielnicami (ADR-0114 E5).

#### Wykonanie (B3c1, 6.12)
**Wybór.** Z trzech kandydatów briefu: (a) ekran błędu z ponowieniem przy starcie i etap kafli w ekranie ładowania, (b) etykiety spójnych obszarów stron GPS, (c) `MAP_TILE_DRAW_RADIUS` i rejestr z histerezą bez zwalniania. Wybrałem (c), bo na nim stoją pozostałe kroki:
- B3c2 i B3c3 sprawdzają moduły nad częścią miasta. Dziś robią to duchy z testu (`places-ghosts`), od tego kroku rejestr gry (przykład: test murów niżej);
- B3c6 i B3c8 to rejestr wpięty w grę: `toEnter` co klatkę, `enterMapTiles` w etapie `tiles`, `toLeave` przy zwalnianiu;
- ekran błędu (a) przy starcie ma sens dopiero, gdy rozruch pobiera część miasta (B3c6). Ponawia wtedy `enterMapTiles`, które już zostawia kafel bez treści po błędzie i podaje go znowu w `toEnter`. Zrobiony dziś obsłużyłby tylko pobranie całego miasta, które B3c6 zastępuje;
- etykiety (b) są potrzebne dopiero, gdy strona GPS jest źródłem ładowania (B3c7), a liczone przy imporcie zmieniają pliki kafli (przegląd kuratora). G-1117 zostaje do B3c7.

Żaden z kandydatów nie dotyka systemów ruchu.

**Rozwiązanie.**
- Core (`map-tile-port.ts`): `MAP_TILE_DRAW_RADIUS = SCENERY_FAR_UNLOAD_RADIUS` (1564 m: każdy chunk, który daleki pierścień scenerii jeszcze trzyma, ma treść kafla w pamięci) i `MAP_TILE_DRAW_UNLOAD_RADIUS` (+64 m, ćwierć kafla, jak pierścienie). `mapTileReach` (odległość do najbliższego chunka kafla) i `mapTilesHeld(index, x, z, held)`: kafel wchodzi, gdy któryś jego chunk jest w promieniu, a trzymany zostaje, dopóki któryś jest w promieniu zwalniania.
- Sim, `content/lublin/tile-registry.ts` (`MapTileRegistry`):
  - trzyma warstwę `map` wszystkich kafli i treść (`chunks`, `props`) kafli wczytanych;
  - jego tablice (`tables`) mają każdy chunk indeksu w kolejności miasta. Chunk kafla bez treści to duch: id, dzielnica i granice z warstwy `map`, a każdy inny odczyt (pole, `in`, klucze) to błąd z nazwą chunka, ten sam tekst co w testach duchów B3b. Wiersz mebli chunka bez kafla i klucze tablicy mebli, dopóki jakiś kafel jest poza pamięcią, też dają błąd z nazwą;
  - wejście kafla (`enter`) najpierw sprawdza treść (format, liczba i id chunków jak w indeksie), potem wypełnia duchy. Moduł, który wziął ducha wcześniej, czyta odtąd chunk miasta, a tożsamość obiektu się nie zmienia;
  - `toEnter(x, z)`: kafle chciane, ani wczytane, ani w drodze, od najbliższego, przy remisie w kolejności indeksu. `toLeave(x, z)`: wczytane poza promieniem zwalniania, tylko nazwane, bo zwalnianie to B3c8. `ask` i `failed` pilnują, żeby kafel w drodze nie szedł drugi raz, a kafel po błędzie wrócił do `toEnter`;
  - gdy przy budowie są wszystkie kafle, tablice to zwykłe obiekty (bez `Proxy`), te same co dotąd.
- `tiles.ts`: `openMapTiles(port, at?)` pobiera indeks, warstwę `map` wszystkich kafli i treść kafli w promieniu od `at` (bez `at` wszystkich), wszystko naraz, i instaluje tablice rejestru. `enterMapTiles(registry, port, ids)` pobiera obie warstwy kafla i wkłada go, gdy przyjdą, w dowolnej kolejności odpowiedzi; po wszystkich rzuca błąd z nazwami kafli, które się nie udały (te zostają poza pamięcią). `tablesFromTiles` i `installMapTilesAsync` (rozruch) idą przez rejestr z całym miastem; `boot.ts` się nie zmienia.

**Czytelnicy.**

| eksport | czytelnicy | rodzaj odczytu | zmiana |
|---|---|---|---|
| `installMapTilesAsync` | `boot.ts`, test `map-tiles` | raz przy rozruchu | przez rejestr z całym miastem, zwraca rejestr (rozruch go nie bierze) |
| `tablesFromTiles` | testy `map-tiles` | raz | przez rejestr, wynik ten sam (test równości tekstu) |
| `lublinTables()` w grze | `tables.ts`, `prop-table.ts`, `map-table.ts` przy imporcie | raz | te same zwykłe obiekty, bez `Proxy` (test) |
| `MapTileRegistry`, `openMapTiles`, `enterMapTiles` | testy (w grze od B3c6) | — | nowe |
| `MAP_TILE_DRAW_RADIUS`, `MAP_TILE_DRAW_UNLOAD_RADIUS`, `mapTileReach`, `mapTilesHeld` | rejestr, testy | raz na zapytanie | nowe |

Gorących czytelników nie ma: w grze rejestr ma wszystkie kafle, więc tablice nie mają duchów. Duch to `Proxy` z pułapką na każdy odczyt. Gdy w B3c6 gra zacznie z częścią miasta, czytelnik w gorącej pętli nie może czytać pól ducha co klatkę (lekcja B3b3b2b): dług niżej.

**Wynik równy main.** Rozruch daje te same tablice (test tekstu i brak `Proxy`), więc symulacja, sceneria i zapis się nie zmieniają:
- złoty hash podłogi bez zmian, `pnpm hashes:check` (trzy pliki skrótów) i `pnpm tables:check` (50 tablic) zgodne;
- skan glitchy zielony (344 testy, 60 s), `pnpm scan:diff origin/main report`: 4803 i 4803, żaden klucz nie przybył ani nie ubył;
- testy core, sim i persistence (3795 testów; jedyny czerwony plik to kopia robocza `determinism.hashes-check`, którą `hashes:check` uruchomiony równolegle zdążył usunąć) oraz engine i app (449 plików, 3068 testów) w pierwszym przebiegu;
- koszt: tablice 16 kafli z JSON w pamięci 0,014 ms na main i 0,017 ms przez rejestr (mediany 400 przemiennych przebiegów); fragment rozruchu (`index`) 4,40 → 7,04 kB (gzip 2,14 → 3,15 kB), `settings` bez zmian (3403,64 kB);
- `smoke.spec.ts` bez M0: rozruch przez rejestr działa (gra startuje, kamera FPP/TPP zielona), a test kliniki przekracza 90 s tak samo na buildzie z plikami main (load 6–16; pierwszy przebieg to G-1121).

**Testy** (`tile-registry.test.ts`, 7 testów, każdy poniżej 0,5 s; `map-tile-port.test.ts` w core, 2 nowe):
- rejestr wokół startu: 12 kafli z treścią miasta, 4 kafle nabrzeża jako duchy z indeksem; odczyt pola, `in`, kluczy, wiersza mebli i kluczy tablicy mebli rzuca błąd z nazwą chunka;
- wejście kafli w dwóch kolejnościach: tablice równe miastu co do tekstu, te same obiekty chunków, klucze mebli w kolejności miasta;
- marsz start → Nabrzeże → start co ok. 50 m: `toEnter` i `toLeave` w każdym kroku dokładnie według dwóch promieni, kolejność od najbliższego, a w marszu są kafle trzymane między promieniami;
- serwer odpowiadający w odwrotnej kolejności: otwarcie wokół startu, `toEnter` na wschód od nabrzeża w kolejności innej niż indeks, dwa wywołania naraz pobierają każdą warstwę raz, kafel z błędem HTTP zostaje poza pamięcią i wraca w `toEnter`, a ponowienie go wczytuje;
- treść niezgodna z indeksem (inny id, mniej chunków, inny format mebli) zostawia kafel poza pamięcią;
- mury nad duchami rejestru: `places` wczytuje się wokół startu, zapytanie o mur (także na Starym Mieście) daje błąd z nazwą chunka nabrzeża, a po wejściu kafli nabrzeża wynik miasta (dowód czytelnika całego miasta, B3c2);
- otwarcie bez punktu: zwykłe tablice równe zainstalowanym.

**Wzorce i różnice.**
- Unreal World Partition: źródło strumieniowania i warstwa danych „always loaded” (warstwa `map`). Różnica: komórką jest kafel z chunkami wybieranymi po granicach, nie komórka siatki, a źródło jest jedno.
- Level streaming z histerezą (Nystrom, „Game Programming Patterns”, Spatial Partition; ADR-0014): dwa promienie. Różnica: B3c1 wkłada kafle, nie zwalnia ich.
- Ghost (Fowler, PoEAA, Lazy Load) jako Virtual Proxy (GoF). Różnica: duch sam się nie ładuje, bo odczyt jest synchroniczny, a pobranie nie; rzuca błąd z nazwą, a ładowanie zleca właściciel źródła (`toEnter`, `enterMapTiles`).
- Retry (Nygard, „Release It!”): kafel po błędzie zostaje poza pamięcią i jest podawany znowu, a nieudane pobranie nie blokuje pozostałych. Bez wycofywania z czasem (backoff) i bez ekranu: to B3c6.

**Dług B3c (dopisany w B3c1).**
- Duchy to `Proxy`: koszt pułapki na każdy odczyt pola. Przed B3c6 trzeba sprawdzić gorących czytelników pól chunków (np. sondą jak w B3b3b2d) albo wypełniać tablicę zwykłymi obiektami tam, gdzie moduł nie zachował ducha.
- Rejestr pyta o promień tylko po granicach chunków z indeksu. Treść liczona z sąsiadów (`TERRAIN_RANGE` 720 m, szwy, meble w dwóch pierścieniach) potrzebuje kafli dalej niż chunk, który ją pokazuje; zasięg ładowania pod zależności to B3c6.
- Getter sondy nie widzi odczytu pola nieobecnego w chunku ani wyliczenia kluczy. Lista czytelników w planie łączy go więc z sondą duchów; przy każdym kroku B3c obie sondy trzeba powtórzyć.

#### Wykonanie (B3c2, 6.12)
**Pomiar przed zmianą (main f3a51824, sonda duchów z B3c1, rejestr wokół startu, cztery kafle nabrzeża poza pamięcią).** Każdy import od `content/lublin` w górę (mapa świata, indeks treści, streamer, `simulation`, `@seki/sim`) padał na kluczach tablicy mebli (`Object.keys(LUBLIN_PROP_TABLE)` w `lublin/index.ts`), a zapytanie o mur w dowolnym miejscu czytało teren nabrzeża przez W-3 (test murów z B3c1).

**Rozwiązanie.**
- Klucze mebli: `lazyListedRecord` w `lazy.ts`, czyli `lazyRecord`, którego klucze liczą się dopiero przy wyliczeniu rekordu (`Object.keys`, rozwinięcie, `JSON.stringify`). Odczyt jednego klucza pyta tylko, czy klucz jest własny (`owns`). `LUBLIN_STREET_PROPS` odpowiada: wiersz własny tablicy (`Object.hasOwn`, więc nie klucz prototypu) albo chunk z kawałkami budowy. Odczyt mebli chunka czyta więc tylko wiersz tego chunka, a lista kluczy przy kaflu poza pamięcią daje błąd z nazwą chunka, jak tablica rejestru. Kolejność kluczy jest ta sama co dotąd: tablica w kolejności miasta, potem chunki z samymi kawałkami budowy. `lazyRecord` jest teraz przypadkiem szczególnym z kluczami znanymi od razu.
- Budynki usuwane pod sceny (`cleared-buildings.ts`): każda scena (W-3, myjnia) ma teren (`site`), czyli prostokąt obejmujący kwadraty, które czyści, wzięty z planu bez treści chunków (`W3_CLEARED` z `sites.ts` i `CAR_WASH_AREA`). Bloki sceny powstają dopiero dla budynku, którego obrys sięga jej terenu. Każdy blok leży w terenie swojej sceny (test), więc budynek poza terenem nie trafi w żaden blok, a wynik `clearedBuilding` jest ten sam. W-3 na terenie nabrzeża liczy się dopiero dla budynku z kafli nabrzeża (dziś dwóch), myjni dziś nie pyta żaden budynek.
- Gospodarze latarń (`lamp-hosts.ts`): siatka odcinków niskich murów per chunk (`perChunk`), a latarnia pyta tylko chunki, których granice sięga jej zapytanie. Import przycina linie barier do granic chunka (do 0,01 m, test w `street-scenery-tiles.test.ts`), więc żaden mur bliżej latarni nie leży w innym chunku. `lampHostIn(reach)` liczy to samo nad chunkami podanymi z zewnątrz (przypadek z ręki w teście), a `lampHost` to `lampHostIn(MAP_REACH)`.

**Czytelnicy.**

| eksport | czytelnicy | rodzaj odczytu | zmiana |
|---|---|---|---|
| `LUBLIN_STREET_PROPS` | `street-props` (`chunkStreetProps`, po kluczu), `deptak-stalls` (po kluczu), testy, skan i engine w testach (wyliczenie) | po kluczu przy liczeniu chunka; wyliczenie tylko w testach | klucze dopiero przy wyliczeniu |
| `clearedBuilding` | `places` (mury), `city.ts` (budynki chunka), indeks treści | raz na budynek, wynik w pamięci modułów | sceny tylko dla budynków przy ich terenie |
| `SET_PIECES`, `W3_CLEARED` | `cleared-buildings`, testy | raz | nowe |
| `lampHost` | `barrier-room` (bariery wokół mebli), `lamps-on-walls` (latarnie na murach) | raz na latarnię (`WeakMap`) | siatka per chunk |
| `lampHostIn` | `lamp-hosts`, test | raz | nowe |
| `lazyListedRecord` | `lublin/index.ts`, `lazyRecord` | jak `lazyRecord` | nowe |

Gorących czytelników nie ma: wszystkie trzy liczą się przy wczytaniu treści chunka, nie w kroku symulacji. Odczyt `lazyRecord` po kluczu robi tyle samo pracy co dotąd (sprawdzenie typu, pamięć podręczna, przy pierwszym odczycie `owns`).

**Co czyta import i streamer po zmianie.**
- Sonda duchów (rejestr wokół startu, każdy moduł we własnym grafie): `content/lublin` 41 ms, mapa świata 445 ms, indeks treści 143 ms, streamer 165 ms wczytują się bez odczytu duchów. `simulation` i `@seki/sim` padają tylko na sieci ruchu (`traffic-net` przez `traffic.ts`, B3c5).
- Nowa sonda szpiega (`zz-b3c2-spy`, poza commitem): chunki nabrzeża to chunki miasta w `Proxy`, które zapisuje stos każdego odczytu pola, `in` i kluczy zamiast rzucać, a tablica mebli zapisuje odczyty wierszy nabrzeża i kluczy. Widzi więc także pola nieobecne w chunku i wyliczenia, których nie widziała sonda getterów, i daje całą listę w jednym przebiegu. Importy mapy świata, indeksu treści i streamera: zero odczytów. Pola chunków startu mapy świata (`krakowskie-2-0`, `krakowskie-1-1`, `stare-miasto-0-0`):
  - `props`: `PASSAGES` (`sites.ts`, przejścia wszystkich chunków) przez budynki chunka w `city.ts`, oraz `GAME_PROPS` z W-3 przez `MAP_GAME_PROPS` w `world-map.ts` (rozdział rzeczy gry po chunkach liczy wszystkie sceny);
  - `street`: poza autami (`parked-cars`, `kept-ways`, B3c4) i siecią ruchu (`traffic-net`, `traffic-parking`, `traffic-junctions`, B3c5) także `gameClearance` w `street-props` (bloki wszystkich rzeczy gry z W-3, `PASSAGES`) i siatka schodów w `barrier-room` (`grids`: `flights` wszystkich chunków, obok tłumu i aut);
  - `rooms` i `terrain`: nic.

**Wynik równy main.** Sonda skrótów (`zz-b3c2-digest`, poza commitem): JSON wszystkich eksportów treści, `LUBLIN_STREET_PROPS` (klucze i wartości), `clearedBuilding` każdego budynku mapy, gospodarz każdej z 758 latarń, `inBuilding` i `nearestWall` na siatce co 25 m całego miasta, `WORLD_STREET_PROPS`, `STREET_PROPS_ON_WALLS`, `WORLD_BARRIERS`, pola chunków mapy świata oraz skróty symulacji (nowa gra, 200 kroków, zapis). Trzy kolejności pierwszych odczytów: (a) z tabeli, (b) najpierw gospodarze latarń i budynki od końca, (c) najpierw symulacja z ziarnem 7 i 120 kroków. Wszystkie skróty równe main f3a51824 (784 klucze na main, 785 na gałęzi: nowy eksport `W3_CLEARED`). Nowa gra `b7d0e2c1`, 200 kroków `94deb58d`, zapis `984e56d9bdfb5327`, w (c) `28e12955` i `6aa3b179960b42a9`.

Pozostałe kontrole:
- złoty hash bez zmian, `hashes:check` (trzy pliki skrótów) i `tables:check` (50 tablic) zgodne;
- skan zielony (`tools/glitch-scan`: 116 plików, 816 testów), `pnpm scan:diff origin/main report`: 4803 i 4803, żaden klucz nie przybył ani nie ubył;
- `SAVE_SCHEMA_VERSION` bez zmian (zapis ten sam), migracja niepotrzebna;
- testy sim, core i persistence (500 plików, 3816 testów) oraz engine i app (449 plików, 3055 testów) zielone w pierwszym przebiegu;
- paczka: `settings` 3406,90 → 3407,38 kB (gzip 1054,06 → 1054,33 kB), `index` i `main` bez zmian (build z `packages/sim/src` main w tym samym drzewie).

**Czas i pamięć** (`pnpm bench:ab`, pary przemiennie, A = main f3a51824):
- sesja bez renderera (import `@seki/sim`, `GameSession`, nowa gra, teleport na nabrzeże): −4,3% (6 par, load 3,7–6,8, pięć par ponad progiem obciążenia, połowa par −10,5…+2,8%). Mediany przed i po: import 2087 i 1875 ms, `setup` 2049 i 1816 ms, nowa gra 961 i 1053 ms, teleport 252 i 405 ms; sterta po imporcie 90,5 i 91,5 MB, po nowej grze 298,5 i 298 MB, na końcu 253,5 i 240 MB;
- plik `determinism.test.ts` (dwa przebiegi Lublina): −3,3% (6 par, load 3,7–5,1, połowa par −12,1…+1,8%).

Zmienieni czytelnicy liczą się przy wczytaniu treści, nie w kroku symulacji, więc kroku miasta w parach nie mierzyłem. Różnice w sesji mieszczą się w rozrzucie par.

**Testy.**
- `tile-registry-readers.test.ts` (6 testów, najdłuższy 0,74 s, plik ok. 3,3 s):
  - mapa świata, indeks treści i streamer wczytują się nad rejestrem wokół startu; meble chunka startu jak w mieście, chunka nabrzeża i lista kluczy dają błąd z nazwą chunka nabrzeża, a po wejściu jego kafli klucze są kluczami miasta; klucz prototypu nie jest kluczem;
  - mur na Starym Mieście i przy klinice bez kafli nabrzeża jak w mieście, mur na nabrzeżu błąd, a po wejściu kafli wynik miasta (ten test w B3c1 utrwalał odczyt nabrzeża jako błąd czytelnika całego miasta);
  - gospodarze latarń wszystkich chunków poza nabrzeżem jak w mieście, latarnia nabrzeża błąd, a po wejściu kafli wynik miasta; gospodarz każdej latarni miasta równy skanowi wszystkich barier mapy (dawna siatka całego miasta);
  - mur w chunku obok latarni, tuż za krawędzią jej chunka, i mur dalej niż zasięg (chunki z ręki, `lampHostIn`);
  - chunk z samymi kawałkami budowy (rejestr z całym miastem, z tablicy mebli usunięty wiersz `krakowskie-1-1`): jego meble to kawałki budowy, a klucz jest na końcu listy, jak przy dekodowaniu całej tablicy;
  - bloki każdej sceny w jej terenie, teren W-3 tylko w chunkach nabrzeża, a myjni na Krakowskim; `clearedBuilding` każdego budynku równe sprawdzeniu wszystkich bloków.
- `tile-registry.test.ts`: test murów przeszedł do pliku wyżej; nowy test wypełniania kafla z kilkoma chunkami (uwaga v1453): rejestr wokół nabrzeża, a każdy chunk kafli Starego Miasta i Podzamcza po wejściu równy miastu. Wspólne dane testów rejestru w `test/fixtures/tile-registry.ts`.
- `lazy-content.test.ts`: `lazyListedRecord` nie wylicza kluczy przy odczycie jednego, pyta `owns`, a listę bierze raz.

**Sondy mutacyjne** (jedna zmiana w źródle; testy `tile-registry-readers`, `tile-registry`, `lazy-content`): 14, czerwonych 13.
- Klucze mebli wyliczane przy imporcie, `owns` bez `Object.hasOwn` (klucz prototypu), `owns` bez kawałków budowy, rekord wyliczający klucze przy odczycie jednego, rekord bez `owns`, lista kluczy liczona przy każdym wyliczeniu: czerwone.
- Wszystkie sceny dla każdego budynku, teren W-3 bez budynku pasa, teren myjni ucięty, sceny zamienione: czerwone.
- Gospodarze latarń przez wszystkie chunki, tylko pierwszy chunk zapytania: czerwone. Zapytanie zwężone o 0,6 m z każdej strony: zielone. Zapas zapytania (0,5 m ponad zasięg latarni) jest z main i na dzisiejszych danych żadna latarnia go nie potrzebuje; zmiana B3c2 go nie dotyka.
- Kafel wypełnia tylko pierwszy chunk (uwaga v1453): czerwony nowy test wypełniania kafla z kilkoma chunkami.
- W pierwszej rundzie zielone były też „tylko pierwszy chunk zapytania” i „`owns` bez kawałków budowy”: na dzisiejszych danych nie ma latarni z murem w sąsiednim chunku ani chunka bez wiersza mebli z kawałkami budowy. Dopisane przypadki z ręki (wyżej) zmieniły je na czerwone.

**Wzorce i różnice.**
- Lazy Load (Fowler, PoEAA) jako Virtual Proxy (GoF): `lazyListedRecord` stoi w miejscu rekordu mebli. Różnica wobec `lazyRecord`: w Proxy jest odroczona także lista kluczy, a przynależność klucza sprawdza funkcja (`owns`), jak `has` w indeksie bez wyliczania (w Unreal World Partition zapytanie o aktora po identyfikatorze nie wylicza komórek).
- Spatial Partition (Nystrom, „Game Programming Patterns”) z fazą szeroką (broad phase) po prostokątach: teren sceny jest prostokątem otaczającym jej bloki (bounding volume), który zna się z planu, zanim powstaną bloki. Różnica: prostokąt nie jest liczony z bloków (to wymagałoby ich zbudowania), tylko wzięty z planu sceny i pilnowany testem, jak stała wypieczona z B3b3b2b.
- Spatial Partition per chunk (`perChunk` nad `MAP_REACH`) dla gospodarzy latarń, jak siatki barier i nawierzchni z B3b. Różnica wobec jednej siatki całego miasta: zapytanie zbiera chunki po granicach, a w każdym pyta jego własną siatkę; wynik równy skanowi całej mapy (test).
- Streaming świata kafelkami (Unreal World Partition): moduły wczytują się nad częścią miasta, a treść kafla czytają dopiero zapytania z jego okolicy. Różnica: kafel nie wchodzi sam przy odczycie (odczyt jest synchroniczny), tylko błąd z nazwą chunka mówi, czego brakuje (Ghost z B3c1).

**Plan dalej (dopisany w B3c2).** Sonda szpiega pokazała czytelników całego miasta na polach chunka startu, których nie było w planie B3c (sonda getterów nie widzi pól nieobecnych w chunku). Krok **B3c2b** (sim, przed B3c6):
- `PASSAGES` per chunk (przejście leży pod budynkiem chunka, zasięg jak `BUILDING_OVERHANG`): budynki chunka w `city.ts`, `inPassage` i `keepClear` w `street-props`;
- rzeczy gry per scena: `MAP_GAME_PROPS` w mapie świata i `gameClearance` w `street-props` biorą sceny po ich terenie jak `cleared-buildings` (W-3, M0, kanał, targ Alchemii), zamiast liczyć `GAME_PROPS` całego miasta;
- `flights` w `barrier-room` per chunk (siatka schodów).

Po B3c2b pole `props` chunka startu wczyta się nad rejestrem; `street` czeka jeszcze na B3c4 (auta) i B3c5 (sieć ruchu, także tłum i auta w `barrier-room`).

**Dług B3c (dopisany w B3c2).**
- Teren sceny jest z planu, a nie z bloków. Scena dopisana do `SET_PIECES` musi mieć teren obejmujący jej bloki; pilnuje tego test, który pada z nazwą bloku poza terenem.
- `LUBLIN_STREET_PROPS` liczy klucze raz, przy pierwszym wyliczeniu. Gdy kafle będą zwalniane (B3c8), lista kluczy i pamięć wierszy muszą się czyścić z kaflem (lista B3c8 już ją wymienia).

#### Wykonanie (B3c2b, 6.12)
**Pomiar przed zmianą (main fb09f615, sonda szpiega z B3c2).** Pole `props` chunków startu czytało nabrzeże dwiema drogami: `PASSAGES` (przejścia wszystkich chunków) w budynkach chunka i `GAME_PROPS` w podziale rzeczy gry po chunkach (`MAP_GAME_PROPS`), które liczyło W-3 na terenie, nawierzchniach, schodach i ulicach nabrzeża. Pole `street` czytało je dodatkowo przez `gameClearance` (bloki W-3, przejścia) i siatkę schodów w `barrier-room`, a przy zmianie wyszedł jeszcze jeden czytelnik: `METRO_FOOTPRINTS` budował wszystkie pawilony metra, także stację na nabrzeżu, na terenie pod nimi, choć odstęp mebli potrzebuje tylko obrysów.

**Rozwiązanie.**
- Przejścia per chunk (`lublin/sites.ts`): ręczne (`HAND_PASSAGES`: dwie bramy i przedsionek Trasy Podziemnej) osobno, mapowe per chunk (`mapPassagesOf`), bo import zapisuje przejście w chunku jego budynku (test). Budynki chunka w mapie świata biorą ręczne i swoje (`chunkPassages`). `inPassage` i drogi wolne w `nearGame` (`street-props`) biorą ręczne zawsze, a mapowe z chunków w zasięgu `PASSAGE_OVERHANG` (równy `BUILDING_OVERHANG`, 40 m; korytarz przejścia, czyli linia z połową szerokości i 0,3 m, sięga dziś najwyżej 23,9 m poza granice swojego chunka, test). `PASSAGES` całego miasta zostaje, w tej samej kolejności, dla sieci ruchu (B3c5) i testów.
- Rzeczy gry per scena (`game-scenes.ts`): `GAME_SCENES` to M0, kanał, targ Alchemii i W-3, każda z terenem, czyli prostokątem, w którym leży środek każdej jej rzeczy i obrys każdego bloku (test pada z nazwą sceny i rzeczy). `GAME_PROPS` to sceny po kolei, jak dotąd. Mapa świata dzieli rzeczy sceny po chunkach przy pierwszym chunku, którego granice spotykają jej teren (środek rzeczy leży w granicach jej chunka, test), a W-3 i tył Neon Koi zostają poza podziałem jak dotąd. `nearGame` trzyma bloki każdej sceny we własnej siatce i pyta ją tylko, gdy teren sceny jest bliżej niż zasięg: blok bliżej leży w terenie, więc teren też jest bliżej.
- Pawilony metra (`metro.ts`, `metro-pavilion.ts`): miejsca wejść są stałą (`SPOTS`), a `METRO_FOOTPRINTS` to obrysy z samych miejsc (`pavilionOutline`), zwykła tablica bez terenu. `pavilion` buduje obrys tą samą funkcją (test równości z `METRO_ENTRANCES` już był).
- Schody (`barrier-room.ts`): siatka odcinków per chunk (`flightsOf`: rampy schodów, które chunk wymienia pierwszy, i linie wszystkich jego schodów), a `nearFlight` pyta chunki w zasięgu `LISTED_OVERHANG` (6 m; linie sięgają dziś 4 m poza granice, rampy 0 m, test).
- Lista chunków na komórkę (`chunksNearPoint` w `chunk-reach.ts`): przejścia i schody pytają o chunki przy każdej próbce bariery (co 0,25 m) i każdym meblu, więc lista chunków komórki 16 m jest liczona raz, z zapasem `pad` (przejścia 4 m, schody 8 m, czyli komórka `SegmentGrid`). Lista komórki ma więcej chunków niż punkt, nigdy mniej, a każdy odcinek i tak przechodzi własny test odległości; zasięg ponad `pad` pyta `MAP_REACH` wprost.
- Uwagi z przeglądów B3c2: `W3_CLEARED` jest teraz własną listą W-3, a `CLEARED_BUILDINGS` to ona i myjnia (k1463: prostokąt innej sceny nie wpadnie do terenu W-3), `W3_SET_PIECE` z niej. Zapas zapytania gospodarza latarni (v1463) ma test graniczny: dla każdego rodzaju latarni, rodzaju niskiego muru i ośmiu obrotów mur 5 mm przed najdalszym miejscem, gdzie test gospodarza jeszcze trzyma, jest znaleziony, a 5 mm za nim nie. Najdalej sięga kandelabr na murze oporowym (0,90 m), a zapytanie 1,25 m, więc zapas to 0,35 m: zwężenie o 0,36 m daje czerwony test, o 0,32 m nie.

**Czytelnicy.**

| eksport | czytelnicy | rodzaj odczytu | zmiana |
|---|---|---|---|
| `PASSAGES` | sieć ruchu (`traffic-net`), testy, skan | raz | ręczne, potem mapowe per chunk; ta sama kolejność |
| `HAND_PASSAGES`, `mapPassagesOf`, `chunkPassages`, `PASSAGE_OVERHANG` | mapa świata (budynki chunka), `street-props` (`inPassage`, drogi wolne), testy | raz na chunk | nowe |
| `GAME_PROPS` | sieć ruchu, testy | raz | ze scen, ta sama kolejność |
| `GAME_SCENES`, `rectsMeet` | mapa świata (rzeczy gry chunka), `street-props` (`nearGame`) | raz na scenę i chunk; w `nearGame` cztery prostokąty na punkt | nowe |
| `nearGame`, `clearOfGame` | meble ulicy, bariery, auta, testy | na punkt, przy liczeniu treści chunka | bloki per scena, przejścia per chunk |
| `gameClearance` | testy (pełny skan) | raz | tylko pełne listy dla testów; `nearGame` ma własne siatki |
| `METRO_FOOTPRINTS` | `street-props`, tłum, skan | raz | z miejsc wejść, zwykła tablica |
| `pavilionOutline` | `metro`, `pavilion` | raz na wejście | nowe |
| `nearFlight` | `barrierBlocked`, testy | na próbkę bariery | nowe, siatka per chunk |
| `chunkFlightRamps` | `terrain-items`, `barrier-room` | raz na chunk | eksport (była wewnętrzna) |
| `chunksNearPoint` | `street-props`, `barrier-room` | na punkt, lista komórki raz | nowe |
| `gameScenesGroupedSoFar` | testy | raz | nowe, jak `clearSoFar` mebli |
| `W3_CLEARED`, `W3_SET_PIECE` | `cleared-buildings`, `game-scenes`, testy | raz | własna lista W-3 |

Gorący czytelnik to `nearGame` i `barrierBlocked` przy liczeniu treści chunka (meble, bariery, auta), nie krok symulacji. Nowy kod nie dodaje `Proxy` ani `lazyArray` na ścieżce punktu: listy komórek, siatki per chunk i per scena to zwykłe `Map` i `SpatialHash`, a `METRO_FOOTPRINTS` przestało być `Proxy`.

**Co czyta pole po zmianie** (sonda szpiega, chunki startu `krakowskie-2-0`, `krakowskie-1-1`, `stare-miasto-0-0`, potem `@seki/sim`, `Simulation.create` i 30 kroków):
- importy mapy świata, indeksu treści i streamera: zero odczytów chunków nabrzeża (jak po B3c2);
- pole `props`: zero odczytów (przed zmianą przejścia i W-3);
- pole `street`: 106 różnych odczytów, wszystkie od aut (`parked-cars` w `streetOf`): 74 przez sieć ruchu (`traffic-net`, `traffic-parking`, `traffic-junctions`, B3c5), 32 auta same (`parked-cars`, `kept-ways`, B3c4). Bariery, meble i odstępy od gry poza tym nie czytają nabrzeża;
- `rooms` i `terrain`: nic.

**Wynik równy main.** Sonda skrótów (`zz-b3c2b-digest`, poza commitem, jak w B3c2): JSON wszystkich eksportów treści, pola `props`, `street` i `rooms` każdego chunka mapy świata, `gamePropsOf` każdego chunka, `GAME_PROPS`, `gameClearance`, `clearOfGame` i `nearGame` na siatce co 4 m całego miasta (trzy zasięgi), `barrierBlocked` na siatce co 3 m (bez kierunku, z kierunkiem, z murem gospodarza), `WORLD_STREET_PROPS`, `WORLD_BARRIERS` oraz skróty symulacji (nowa gra, 200 kroków, zapis). Trzy kolejności pierwszych odczytów: (a) z tabeli, (b) najpierw pola `props` od ostatniego chunka i odstępy od wschodu, (c) najpierw symulacja z ziarnem 7 i 120 kroków. Wszystkie skróty równe main fb09f615 (782 klucze na main, 784 na gałęzi: nowe eksporty `HAND_PASSAGES` i `PASSAGE_OVERHANG`). Nowa gra `b7d0e2c1`, 200 kroków `94deb58d`, zapis `984e56d9bdfb5327`.

Pozostałe kontrole:
- złoty hash bez zmian, `hashes:check` (trzy pliki skrótów) i `tables:check` (50 tablic) zgodne;
- skan zielony (`tools/glitch-scan`: 116 plików, 816 testów), `pnpm scan:diff origin/main report`: 4803 i 4803, żaden klucz nie przybył ani nie ubył;
- `SAVE_SCHEMA_VERSION` bez zmian (zapis ten sam), migracja niepotrzebna;
- testy sim, core i persistence (501 plików, 3826 testów) zielone w pierwszym przebiegu; engine i app (449 plików, 3072 testy) zielone poza dwoma testami `barrier-models`, które padają w tym samym wątku po `metro-roof-plain` (jego `vi.mock("@seki/sim")` zostaje w `pavilion-bake` wczytanym pod mockiem); to samo na plikach sim z main przy wymuszonej kolejności, osobno oba zielone, a poprzedni pełny przebieg tej gałęzi był zielony (450 plików);
- paczka: `settings` 3407,38 → 3408,83 kB (gzip 1054,33 → 1054,75 kB; odniesienie z buildu B3c2, main bez zmian w kodzie od niego), `index` 7,04 kB i `main` 967,59 kB bez zmian.

**Czas i pamięć** (`pnpm bench:ab`, pary przemiennie, A = main fb09f615):
- treść całego miasta (pola `props` i `street` wszystkich chunków mapy świata: meble, bariery, auta i odstępy od gry, czyli gorące ścieżki `nearGame`, `inPassage` i schodów): −5,1% (6 par, load 5,3–53,1, wszystkie pary ponad progiem obciążenia; połowa par −18,7…+2,8%), mediany 4992 i 4620 ms;
- sesja bez renderera (import `@seki/sim`, `GameSession`, nowa gra, teleport na nabrzeże): −20,9% (6 par, load 7,5–21,8, wszystkie ponad progiem; połowa par −26,8…−8,4%). Mediany przed i po: import 3400 i 2190 ms, `setup` 2688 i 2712 ms, nowa gra 2312 i 1928 ms, teleport 479 i 352 ms; sterta po imporcie 89,5 i 92 MB, po nowej grze 231 i 229 MB, na końcu 249 i 252 MB. Zmiana nie dotyka importu, a A biegnie w świeżym checkoucie `bench:ab`, więc różnicy w imporcie nie przypisuję zmianie: przy tym obciążeniu to rozrzut par.

Kroku miasta w parach nie mierzyłem: zmienieni czytelnicy liczą się przy liczeniu treści chunka, nie w kroku symulacji (złoty hash i skróty kroków bez zmian).

**Testy.**
- `tile-registry-scenes.test.ts` (7 testów, najdłuższy ok. 1,5 s, plik ok. 4,5 s):
  - pola `props` chunków startu, obu bram z Trasą Podziemną i Alchemii nad rejestrem wokół startu równe miastu co do tekstu; chunk nabrzeża błąd z nazwą, a po wejściu jego kafli tekst miasta;
  - `clearOfGame` (dwa zasięgi) i `nearFlight` przy każdym meblu tych chunków i przy każdym przejściu chunków poza nabrzeżem (tuż w korytarzu i tuż za nim) nad rejestrem równe miastu; punkt przy wieży W-3 błąd z nazwą, a po wejściu kafli wynik miasta;
  - niezmienniki: rzeczy każdej sceny w jej terenie (środki i obrysy bloków), środek każdej rzeczy w granicach chunka, przejście w chunku swojego budynku, korytarze przejść w `PASSAGE_OVERHANG`, linie i rampy schodów w `LISTED_OVERHANG`, budynek każdego ręcznego przejścia w jednym chunku;
  - chunk Podzamcza z dala od scen nie grupuje rzeczy żadnej sceny, chunk startu tylko M0 (`gameScenesGroupedSoFar`, jak `clearSoFar` mebli);
  - `clearOfGame` przy każdym przejściu miasta (tuż w korytarzu i tuż za nim, dwa zasięgi) równy skanowi wszystkich przejść;
  - `chunksNearPoint` na chunkach z ręki: lista komórki zawiera każdy chunk zapytania punktu, a ponad zapasem jest jego zapytaniem;
  - `nearFlight` przy każdym odcinku schodów (tuż w zasięgu i tuż za nim, z obu stron, na końcach i w środku) równy skanowi wszystkich odcinków (dawna jedna siatka).
- `tile-registry-readers.test.ts`: test graniczny zapasu latarni (wyżej, 14 ms); pomocnicze `overRegistry` i `enterQuay` przeszły do `test/fixtures/tile-registry.ts`.
- `content-culling-near.test.ts` (bez zmian): `nearGame` równy pełnemu skanowi list `gameClearance`, które teraz powstają ze scen i przejść osobno od siatek.

**Sondy mutacyjne** (jedna zmiana w źródle; testy `tile-registry-scenes`, `tile-registry-readers`, `content-culling-near`, `game-props-of`, `metro-entrances`, `map-passages`):
21 mutacji, 19 czerwonych (`b3c2b/tools/mutate.py`, w scratchpadzie).
- Przejścia: budynki chunka nad wszystkimi przejściami (jak main), przejścia mapy bez filtra bram, przejścia chunka bez ręcznych, `nearGame` bez przejść mapy, `inPassage` tylko z ręcznymi, zasięg przejść 0: czerwone.
- Sceny: rzeczy każdej sceny grupowane dla każdego chunka, W-3 grupowane po chunkach mapy, teren M0 ucięty od zachodu, teren kanału ucięty od północy, `nearGame` ze wszystkimi scenami, `nearGame` bez bloków scen: czerwone.
- Lista chunków komórki bez zapasu `pad`: czerwona (test z chunkami z ręki).
- Schody: siatka bez ramp, bez linii: czerwone. Zasięg schodów 0: zielony, bo dzisiejsze linie sięgają 4 m poza chunk, a lista komórki ma zapas 8 m (komórka `SegmentGrid`), więc przy zasięgu zapytania do 2,3 m chunk i tak jest na liście; stałą `LISTED_OVERHANG` pilnuje test niezmienników (linie i rampy w jej zasięgu).
- Metro: obrysy bez pawilonu nabrzeża, obrysy z budowanych stacji (jak main, czyta teren nabrzeża): czerwone.
- Zapas zapytania gospodarza latarni zwężony o 0,6 m i o 0,36 m: czerwone; o 0,32 m: zielony, zgodnie z zapasem 0,35 m.
- W pierwszej rundzie zielone były też `inPassage` tylko z ręcznymi przejściami, lista komórki bez zapasu i grupowanie wszystkich scen: testy równości przy meblach porównywały kod z tym samym kodem. Dopisałem skan wszystkich przejść, test listy komórki z chunkami z ręki i `gameScenesGroupedSoFar` (commit 2f93e0b7); wszystkie trzy są teraz czerwone.

**Wzorce i różnice.**
- Spatial Partition (Nystrom, „Game Programming Patterns”) z fazą szeroką po prostokątach otaczających: teren sceny jak w B3c2. Różnica: tereny M0, kanału i targu nie wynikają z planu, bo te sceny go nie mają; są stałą wypieczoną z ich rzeczy, a test pilnuje, że rzecz nie wyjdzie poza teren (jak stałe z B3b3b2b).
- Spatial Partition per chunk z zasięgiem wystawania (overhang, jak `BUILDING_OVERHANG` w murach i `LISTED_OVERHANG` w terenie): rzecz zapisana w jednym chunku, a leżąca do zasięgu poza jego granicami, jest szukana w chunkach w promieniu zapytania powiększonym o ten zasięg. W Unreal World Partition aktor większy niż komórka trafia do komórki wyższego poziomu siatki; u nas komórka jest jedna, a zasięg zapytania rośnie o stałą pilnowaną testem.
- Tablica sąsiedztwa komórek (cell-to-neighbours lookup, jak listy sąsiadów w siatkach kolizji): lista chunków komórki 16 m liczona raz zamiast zapytania przy każdym punkcie. Różnica: lista jest nadzbiorem z zapasem `pad`, nie dokładnym sąsiedztwem, a dokładność daje test odległości każdego odcinka.
- Lazy Load (Fowler, PoEAA): siatki per scena i per chunk powstają przy pierwszym zapytaniu w ich zasięgu. Proxy (GoF) zostaje tylko w duchach rejestru (B3c1); nowy kod nie dodaje `Proxy` na ścieżce punktu (lekcja z sieci ruchu: +4,7% na krok).
- Streaming świata kafelkami: po B3c2b pole `props` chunka startu wczytuje się bez kafli nabrzeża, a `street` czeka na B3c4 i B3c5.

**Dług B3c (dopisany w B3c2b).**
- Tereny scen M0, kanału i targu są wypieczone. Scena przesunięta poza teren łapie test z nazwą rzeczy, nie gra; nowa scena gry musi trafić do `GAME_SCENES` z terenem.
- Pamięci podręczne per komórka (`chunksNearPoint`), per chunk (`mapPassagesOf`, `passageWays`, `flightsOf`) i per scena trzeba czyścić z kaflem (B3c8).
- `PASSAGES` i `GAME_PROPS` całego miasta czyta nadal sieć ruchu (`traffic-net`, B3c5). `METRO_ENTRANCES` i `METRO_CUTS` budują wszystkie pawilony na terenie przy pierwszym użyciu (tłum, ruch, grunt symulacji); odstęp mebli już ich nie potrzebuje, ale reszta czytelników zostaje do sprawdzenia sondą przy B3c3 i B3c6.

#### Wykonanie (B3c3, 6.12)
**Pomiar przed zmianą (main ffc4e2fe, sonda szpiega z B3c2 z rendererem).** Gettery na polach chunków nabrzeża, potem import `@seki/sim`, renderer na `NullEngine`, sceneria zsynchronizowana wokół startu (319,6; −64,9) i 4 klatki. Wynik: 146 różnych odczytów, z czego 40 z engine:
- `landmarks/match`, 28 odczytów. Indeks przepisów, dzwonnic, wież, murów i wiat budował się z budynków i wiat wszystkich chunków: przy synchronizacji (`landmarkAt` w `map-city`) i w klatkach (`map-building`).
- `utility-poles`, 4 odczyty: ulice wszystkich chunków dzielnic słupów przy pierwszej latarni.
- `steps-osm`, 4 odczyty: `stepRuns` wszystkich chunków przy pierwszym pasie schodów.
- `remembrance`, 4 odczyty: `REMEMBRANCE_PLACES` (POI wszystkich chunków) przez `map-building`.

Pozostałe 106 to sim: auta (`parked-cars`, `kept-ways`, B3c4) i sieć ruchu przy imporcie z terenem nabrzeża, który liczy dla niej W-3 (B3c5). Przy punkcie na nabrzeżu ci sami czytelnicy engine czytali chunki startu (sonda: 120 odczytów z engine).

**Sceny czytane przy starcie** (każda lista we własnym grafie modułów, gettery jak wyżej):
- `SCENE_RADIOS`, `KANAL_SCENERY`, auta P1 i P2 oraz listy Alchemii (`FRONT_GREEN_PROPS`, `ALCHEMIA_HALL_PROPS`, `ALCHEMIA_ROOF_PROPS`, `FRONT_PLAZA_PROPS`, `C7_PROPS`, `FRONT_ROOM_MODELS`) nie czytają nic spoza kafli startu.
- `SCENE_LAMP_GROUPS` (16 grup, 236 świateł) i `ROOM_DETAIL_SCENERY` czytają teren nabrzeża przez `METRO_STATIONS`, które buduje wszystkie stacje na terenie, także stację na nabrzeżu (`metro.ts`, `district-targ.ts`, `metro-detail`). Zachodzi to już przy tworzeniu listy.
- `W3_SCENERY` czyta katalog scenerii sim w całości (`listedScenery` w `world-map.ts`).

To są poprawki w sim (niżej propozycja B3c3b). Ten krok robi stronę engine: renderer nie czyta świateł grupy sceny, której nie widzi.

**Rozwiązanie (engine).**
- `mapcity/map-reach.ts` daje engine chunki w pobliżu miejsca, z granic samych chunków (`MAP_REACH` z `@seki/sim/lublin`, wyeksportowany razem z `BUILDING_OVERHANG`; poza eksportem sim się nie zmienia):
  - `chunksNear` i `chunksNearBox`: chunki w pobliżu punktu albo prostokąta;
  - `perMapChunk`: wynik liczony raz na chunk;
  - `keyedAt`: wpis pod kluczem z chunków w `AT_SLACK` (1 m) od punktu, ostatni wygrywa, jak w mapie całego miasta.
- `landmarks/match`:
  - indeks per chunk z budynków z przepisem tego chunka;
  - kontekst (budynki nad, kotwice i sąsiedzi przepisu) z chunków w `LANDMARK_CONTEXT` = `BUILDING_OVERHANG` + 30 m;
  - chunk bez budynku z przepisem ma pusty indeks i nie czyta sąsiadów.
- `map-building`: `remembranceNear` bierze miejsca pamięci z `remembrancePlacesNear` (gotowe z B3c2).
- `utility-poles`:
  - odcinki ulic per chunk, tylko w dzielnicach słupów;
  - `streetKindAt` pyta chunki w `STREET_REACH` + `AT_SLACK`, w kolejności tabeli z ostrym `<`, więc wygrywa pierwszy najbliższy jak w jednej liście.
- `steps-osm`:
  - biegi schodów per chunk;
  - pas pyta chunki w `RUN_REACH` (pierwiastek z 8² + 0,5²) + `AT_SLACK`;
  - biegi bez powtórzeń, ułożone według miejsca w porządku całej mapy (`placeOf`: pierwszy chunk, który je wymienia, i pozycja w nim), więc przy dwóch równie bliskich biegach pas bierze ten co na main.
- `SceneLamps`: światła grupy czytane dopiero, gdy oko jest bliżej niż `SCENE_LAMP_SPREAD` (80 m; test pilnuje, że żadne światło nie leży dalej od środka swojej grupy, a mutacja do 10 m jest czerwona) + `SCENE_LAMP_REACH` od jej środka; promień grupy liczony leniwie.
- `planSceneHalos(sink, held)`: grupa bez wczytanego bloku mebli (`PROP_BLOCK`) w prostokącie rozrzutu wokół środka jest pomijana bez czytania świateł; w pozostałych światło dostaje poświatę jak dotąd, gdy blok pod nim jest wczytany. Jeden predykat bloku zamiast punktu, żeby test odczytów łapał oba warunki.

**Czytelnicy.**

| eksport | czytelnicy | rodzaj odczytu | zmiana |
|---|---|---|---|
| `landmarkAt`, `bellTowersAt`, `towerAt`, `wallAt`, `canopyAt` | `map-city`, `map-building`, drony (`drone-world`, `patrol-world`) | na budynek przy budowie komórki albo widoku | indeks per chunk, kontekst w `LANDMARK_CONTEXT`, klucz z chunków w `AT_SLACK` |
| `landmarkIndex` | `match`, testy | raz na chunk z przepisem | nowe (jest też indeksem całego miasta w testach) |
| `remembranceNear` | `map-building` | na budynek i plac | `remembrancePlacesNear` |
| `streetKindAt`, `isPoleLamp` | meble ulicy (`street-props`), drony (`patrol-world`) | na latarnię drogową | odcinki per chunk |
| `osmStepCount` | `cell-ground` | na pas schodów | biegi per chunk, porządek całej mapy |
| `SceneLamps.update` | `map-city` | na klatkę (ponowny wybór co 5 cm) | grupy daleko bez czytania świateł |
| `planSceneHalos` | `lamp-halos` | przy przebudowie poświat | grupy bez wczytanego bloku pominięte |
| `chunksNear`, `chunksNearBox`, `perMapChunk`, `keyedAt`, `AT_SLACK` | czytelnicy wyżej | na zapytanie | nowe |
| `MAP_REACH`, `BUILDING_OVERHANG`, `Box`, `ChunkReach` | `map-reach`, `match` | raz | eksport z `@seki/sim/lublin` |

Pamięci per chunk to zwykłe `Map` po obiekcie chunka; nowy kod nie dodaje `Proxy`.

**Co czyta start po zmianie** (ta sama sonda, gałąź cb925623):
- start: 106 różnych odczytów zamiast 146, z engine 0 zamiast 40, w klatkach 0. Zostały import `@seki/sim` (sieć ruchu z terenem W-3, B3c5) i synchronizacja (auta, `parked-cars` i `kept-ways`, B3c4);
- punkt na nabrzeżu (kafle startu jako duchy): 432 zamiast 552, z engine 0 zamiast 120.

**Wynik równy main.** Sonda skrótów (`zz-b3c3-digest`, poza commitem) liczy skróty wyników zmienionych czytelników:
- `landmarkAt`, `bellTowersAt`, `towerAt` i `wallAt` każdego budynku i `canopyAt` każdej wiaty;
- `remembranceNear` każdego budynku;
- `isPoleLamp` każdej latarni drogowej;
- `streetKindAt` na siatce co 5 m w chunkach dzielnic słupów z marginesem 20 m;
- `osmStepCount` każdego pasa schodów;
- `SceneLamps` z oczami co 7 m przez każdą grupę (zapalone światła i grupy);
- poświaty scen przy blokach mebli całego miasta;
- siatki renderera po synchronizacji startu i 4 klatkach (nazwa, wierzchołki, włączenie).

Trzy kolejności pierwszych odczytów, każda we własnym grafie modułów: (a) z tabeli, (b) od ostatniego chunka i ostatniego budynku, (c) najpierw renderer, potem czytelnicy od końca. Wszystkie 9 skrótów w każdej kolejności równe main ffc4e2fe (czytelnicy main w tym samym drzewie, poświaty przez dawny predykat punktu). Skrót renderera liczony po klatkach aż do 5 klatek bez zmiany siatek: po 4 klatkach liczba wierzchołków szyldów (`map-signs`) zależała od budżetu czasu kolejki komórek, także na main.

Migawka NPR i budżety lokalnie (`pnpm e2e e2e/npr-perf.spec.ts`, bez aktualizacji migawki): migawka klatki odniesienia zgodna, budżety wywołań rysowania i aktywnych siatek sceny odniesienia i scen telefonu (hala W-3, deptak) w normie. Grupa „the city in TPP” pada lokalnie w `beforeAll` (nowa gra ponad 90 s, G-1121) tak samo na drzewie z czytelnikami main (przy load 1,4), więc budżety scen miasta sprawdza CI.

**Testy.**
- `renderer-tiles.test.ts` (ok. 8,5 s przy obciążeniu 11: import `@seki/sim` i renderera w świeżym grafie modułów 4,3 s, synchronizacja 2,4 s, klatka 1,6 s; pełny katalog startu dawał 26 s): rejestr wokół startu z czterema kaflami nabrzeża jako duchami. Renderer, sceneria dwóch chunków pierścieni startu (Stare Miasto 0-0 i Podzamcze 1-0, które mają każdy rodzaj czytanych danych: przepisy, wieże, schody, kamienie pamięci, słupy, wiaty) i pierwsza klatka nie czytają ducha. Ci sami czytelnicy zapytani o miejsce na nabrzeżu padają z błędem rejestru.
  - Duchy są przełączane (`test/fixtures/tile-ghosts.ts`): otwarte czytają miasto, zamknięte oddają ducha rejestru i zapisują odczyt. Zamknięte są tylko na czas wywołań renderera, bo import `@seki/sim` i synchronizacja czytają całe miasto przez auta i sieć ruchu (B3c4, B3c5).
  - Pełny start z całym katalogiem sprawdza sonda wyżej. Test trzyma dwa chunki, żeby klatka była krótka.
- `map-reach-readers.test.ts` (9 testów):
  - niezmienniki danych, na których stoją zasięgi:
    - pozycje budynków i wiat w granicach chunka; klucze (pozycja do 0,1 m i liczba narożników) bez powtórzeń, asercja z bazą 0 od B3c3b (wcześniej tylko w sondzie kuratora);
    - punkty ulic przycięte do chunka;
    - bieg schodów taki sam w każdym chunku, który go wymienia, jego punkty w granicach takiego chunka, a chunk spotyka prostokąt biegu;
    - POI w granicach chunka sprawdza nie ten plik, tylko test sim `street-content-tiles.test.ts` (najwyżej 0,01 m; poprawka zdania w B3c3b);
  - czytelnicy per chunk równi czytelnikom całego miasta (`landmarkIndex(LUBLIN_CHUNKS)` i dawne algorytmy w `test/fixtures/whole-city-readers.ts`):
    - przepisy, dzwonnice, wieże, mury i wiaty każdego budynku; kontekst ma znaczenie (chunk sam daje inny wynik), a wszystko, co przepis może wziąć, leży w `LANDMARK_CONTEXT` od granic jego chunka;
    - rodzaj ulicy na siatce 9 m i w punktach 24,9 i 25,1 m od ulic;
    - liczba stopni każdego pasa miasta i pasów syntetycznych, a biegi przy pasie (`runsNear`) w porządku całej mapy;
    - miejsca pamięci przy budynkach i placach na granicy zasięgu ±0,1 m;
  - `SCENE_LAMP_SPREAD` obejmuje najdalsze światło każdej grupy;
  - leniwe `SceneLamps` równe czytającym wszystko (`Infinity`), z odczytami tylko grup w pobliżu;
  - poświaty: odczyty tylko grup, których prostokąt spotyka wczytany blok, i ten sam plan; bez bloków nic.

**Sondy mutacyjne** (`b3c3/tools/mutate.py`, w scratchpadzie; testy `map-reach-readers`, `renderer-tiles`, `scene-lamps`, `scene-lamp-halos`, `landmarks`, `remembrance-signs`): 17 mutacji, 16 czerwonych.
- Każdy z pięciu zmienionych czytelników w wersji z main (`match`, `map-building`, `utility-poles`, `steps-osm`, `scene-lamps`): czerwone, test renderera nad kaflami pada z nazwą pola chunka nabrzeża (`buildings`, `pois`, `streets`, `stepRuns`) albo test świateł scen.
- Poświaty bez sprawdzenia bloków grupy, `AT_SLACK` 0, przepisy chunka bez chunków wokół, ulice i biegi tylko w `AT_SLACK`, `SCENE_LAMP_SPREAD` 10, miejsca pamięci 5 m za blisko, ulice wszystkich dzielnic, światła wszystkich grup czytane: czerwone.
- `LANDMARK_CONTEXT` 0 i biegi bez porządku całej mapy były w pierwszej rundzie zielone: każdy kontekst przepisu leży dziś w chunku stykającym się z chunkiem przepisu, a żaden pas nie ma dwóch równie bliskich biegów. Dopisałem niezmiennik (wszystko, co przepis może wziąć, leży w `LANDMARK_CONTEXT` od granic jego chunka, a część poza nimi) i test porządku `runsNear` (commit cb925623); obie są teraz czerwone.
- Zielona: `keyedAt` bierze wpis pierwszego chunka zamiast ostatniego. Klucze budynków i wiat są w mieście jedyne (asercja w teście niezmienników dopisana w B3c3b), więc na dzisiejszych danych to mutacja równoważna; reguła „ostatni wygrywa” zostaje dla zgodności z mapą całego miasta.

**Czas i pamięć.**
- Start renderera (`pnpm bench:ab`, A = main ffc4e2fe, import `@seki/sim` i renderera, sceneria startu zsynchronizowana, 4 klatki, `farCity`): dwa przebiegi, 4 i 8 par, load 0,9–13,3. Bez pierwszej, zimnej pary A (106–108 s, pamięć podręczna transformacji) i pary ze skokiem obciążenia zmiany par to −10,8…+8,8%, mediana ok. −1%: różnica w szumie. Mediany faz A i B: import 2402 i 2234 ms, renderer 140 i 133 ms, synchronizacja 1631 i 1627 ms, 4 klatki 6387 i 6611 ms (kolejka komórek ma budżet czasu na klatkę, więc czas klatek mierzy budżet, nie szybkość). Sterta na końcu bez wymuszonego GC: 937 i 1036 MB, przy rozrzucie A 914–1082 MB.
- Sami czytelnicy (sonda skrótów, dwa przebiegi): `streetKindAt` na siatce 5 m dzielnic słupów 1154–1196 → 171–176 ms, bo zapytanie przegląda odcinki chunków w zasięgu, a nie wszystkie; `isPoleLamp` każdej latarni 20–22 → 7 ms; pozostali bez zmian (do 12 ms).
- Paczka (`pnpm build`, drzewo z czytelnikami main jako odniesienie): `settings` 3424,37 → 3425,36 kB (gzip 1061,62 → 1061,92 kB), `index` 7,04 kB i `main` 967,59 kB bez zmian.

**Wzorce i różnice.**
- Spatial Partition (Nystrom, „Game Programming Patterns”) z zasięgiem wystawania, jak `BUILDING_OVERHANG` w murach i `PASSAGE_OVERHANG` w B3c2b. Rzecz zapisana w jednym chunku jest szukana w chunkach w promieniu zapytania powiększonym o zasięg. Różnica: dane engine (pozycje budynków, punkty ulic, biegi, POI) leżą dziś w granicach swojego chunka (test), więc zasięg to tylko zapas `AT_SLACK` 1 m na zaokrąglenie granic. Kontekst przepisu (sąsiedzi do 30 m, budynki nad wystające do 40 m) idzie przez `LANDMARK_CONTEXT`.
- Lazy Load (Fowler, PoEAA): indeks przepisów, odcinki ulic i biegi powstają per chunk przy pierwszym zapytaniu w jego pobliżu, a światła sceny przy pierwszym podejściu oka.
- Pierścienie strumieniowania (Unreal World Partition, streaming po komórkach): renderer czyta dane chunków, o których widoki pyta go pierścień, i ich sąsiadów w zasięgu. Różnica: nie ma tu osobnego źródła strumieniowania. Zakres wyznacza miejsce zapytania, a nie pierścień, więc kafel spoza pierścienia, ale w zasięgu zapytania, też jest czytany. Rejestr wokół startu go ma, bo `MAP_TILE_DRAW_RADIUS` (1564 m) jest dużo większy od zasięgów (do 70 m).
- Zachowanie wyniku całego miasta: porządek po tabeli chunków (`MAP_REACH.order`), ostatni klucz wygrywa w `keyedAt`, pierwszy najbliższy w `streetKindAt`, `placeOf` w schodach. Bez tego wynik zależałby od kolejności pierwszych odczytów (sonda trzech kolejności).

**Dług B3c (dopisany w B3c3).**
- Pamięci per chunk w engine (`perMapChunk`: przepisy, odcinki ulic, biegi; `places` w `steps-osm`) trzeba czyścić z kaflem (B3c8).
- **B3c3b (propozycja, sim):** `METRO_STATIONS` per stacja z miejsc `SPOTS` (jak `METRO_FOOTPRINTS` w B3c2b), żeby lista grup świateł i `ROOM_DETAIL_SCENERY` nie budowały stacji nabrzeża przy imporcie. `ROOM_DETAIL_SCENERY` i `W3_SCENERY` per scena ze znanym chunkiem albo terenem (jak `GAME_SCENES`), a katalog bez `listed()` całej listy.
- Uwaga kuratora z B3c2b (test obrysu każdej rzeczy sceny albo komentarz w `GameScene.site`): sceny sim nie są tu ruszane, zostaje na B3c3b.

#### Wykonanie (B3c3b, 9.12)
**Pomiar przed zmianą (main 64c40065, sonda startu w sim: każda lista w świeżym grafie modułów, zaparkowane auta podmienione, gettery na polach chunków nabrzeża).** Lista grup świateł scen (`SCENE_LAMP_GROUPS`, sama lista bez świateł) czytała nabrzeże 25 razy, tak samo światła w 300 m od startu: grupy hal metra i Dworca brały środki i wysokość ulicy z `METRO_STATIONS`, a ta lista budowała wszystkie wejścia na terenie pod nimi, także stację na nabrzeżu. Katalog scenerii kafli startu bez aut i barier czytał nabrzeże 22 razy (`W3_SCENERY` czytana w całości przez `listed()`, za nią `ROOM_DETAIL_SCENERY` z pokojami W-3 i peronami metra), a z barierami 47 razy (bariery przez `clearRuns` i siatkę sieci ruchu). Sonda szpiega z rendererem z B3c3: start 106 odczytów, wejście na nabrzeże 432.

**Rozwiązanie.**
- Wejścia metra pojedynczo (`metro.ts`). Plan stacji (`PLAN`: etykieta, nazwa, miejsce, rozpiętość peronu, drzwi) jest stałą bez terenu. Z planu powstają miejsca wejść (`METRO_ENTRANCE_SITES`: obrys pawilonu, dach z okapem, prostokąt peronu), liczone z samego miejsca (`pavilionOutline`, nowe `pavilionRoof` i `platformArea`), bez wysokości ulicy. Każde wejście i każdy peron ma własny leniwy budowniczy (`metroEntrance(station, label)`, `metroEntranceAt(i)`, `metroPlatformAt(k)`), a `METRO_STATIONS`, `METRO_ENTRANCES` i `metroPlatforms()` składają się z tych samych obiektów w tej samej kolejności (test tożsamości).
- Czytelnicy przy imporcie biorą miejsce zamiast stacji: grupy świateł hal (`metro-hall-lamps.ts`) i Dworca (`district-targ.ts`) mają środek z obrysu i światła liczone dopiero przy czytaniu (`lampGroup`), obrys Dworca do targu, pawilon Placu Zamkowego (`plac-zamkowy-detail.ts`) i dachy pod festonami (`plac-zamkowy-festoons.ts`) z miejsc, drzwi Alchemii z jednego wejścia (`metroEntrance("kanal", "B")`), detal peronu per peron (`metroDetailAt(i)`).
- Sceneria per teren (`scenery-sites.ts`, `room-detail-scenery.ts`). Część katalogu ma teren (prostokąt, w którym leży każda jej rzecz) i powstaje dopiero, gdy pyta chunk, którego granice ten teren spotykają (`sitedScenery`); widoki dostaje tylko chunk, do którego należą. Pokoje (`ROOM_DETAILS`, ta sama kolejność co dawna lista) mają teren każdy: obrys pokoju z ręki z zapasem 1 m na ścianę, teren W-3, teren Trasy Podziemnej, prostokąt peronu, teren Alchemii, Placu Zamkowego i targów, a kilka małych scen stały prostokąt wypieczony z ich rzeczy. `W3_SCENERY` ma teren W-3 (`W3_SCENERY_PARTS`), listy Alchemii i aut P-1/P-2 są części chunka Alchemii (`chunkOwnScenery`). `joinedScenery` łączy części w kolejności katalogu, a `all()` liczy się leniwie, więc `ROOM_DETAIL_SCENERY` i `WORLD_SCENERY` są tymi samymi listami co dotąd.
- Uwaga kuratora z B3c2b (`GameScene.site`): wybrałem komentarz z testem. Czytelnicy terenu sceny (`gameClearance`, podział rzeczy po chunkach) potrzebują tylko środków rzeczy i obrysów bloków, a jedyna rzecz tylko do widoku z wymiarem, która wychodzi poza teren (woda basenu W-3, 1,5 m), leży w granicach chunka, z którym idzie do strumieniowania. Pełny obrys w terenie wymusiłby poszerzenie terenu W-3 i zmianę grupowania bez zysku dla gry. Test (`tile-registry-scenes`) sprawdza każdą rzecz z wymiarem poza blokami: leży w terenie W-3 albo w granicach chunka swojego środka.
- Dług testów z B3c3: asercja jedynych kluczy budynków i wiat (pozycja do 0,1 m i liczba narożników, baza 0) w `map-reach-readers.test.ts`; zdanie o POI poprawione wyżej (sprawdza je test sim `street-content-tiles`).

**Czytelnicy po zmianie.**
| Czytelnik | Przed | Po |
|---|---|---|
| lista grup świateł scen (hale, Dworzec) | `METRO_STATIONS`, wszystkie wejścia na terenie | miejsca z planu, światło grupy przy czytaniu |
| `ROOM_DETAIL_SCENERY` w katalogu | cała lista przy pierwszym chunku | pokój przy pierwszym chunku w jego terenie |
| detal peronów | `METRO_DETAIL` wszystkich peronów | peron przy chunku w jego prostokącie |
| `W3_SCENERY` w katalogu | cała przez `listed()` | przy chunku spotykającym teren W-3 |
| pawilon Placu Zamkowego, festony, obrys Dworca | `METRO_STATIONS` | `METRO_ENTRANCE_SITES` |
| drzwi Alchemii do P-1 | `METRO_ENTRANCES` | jedno wejście |

**Co czyta start po zmianie.** Sonda startu w sim: lista grup świateł 25 → 0 odczytów nabrzeża, światła w 300 m 25 → 0, katalog kafli startu bez aut i barier 22 → 0, z barierami 47 → 47 (wszystkie przez `clearRuns`, siatkę sieci ruchu i W-3 widziane przez nią: B3c5). Sonda szpiega z rendererem: start 106 → 106, nabrzeże 432 → 432. Te 106 to dziś wyłącznie sieć ruchu, zaparkowane auta i teren liczony przez nie jako pierwsze (B3c4, B3c5); zmienieni czytelnicy czytali teren, który ruch i auta wczytują wcześniej do pamięci podręcznej, więc w tej sondzie ich nie widać. Dlatego dowodem tej zmiany jest sonda w sim i test nad rejestrem, nie liczba 106.

**Równość z main.** Skróty eksportów `@seki/sim` w trzech kolejnościach importu (main i gałąź w tym samym drzewie): wszystkie równe, przybyły trzy eksporty (`METRO_ENTRANCE_SITES`, `METRO_PLATFORM_COUNT`, `W3_SCENERY_PARTS`). Nowa gra, 200 kroków i zapis (9f4d86da, de383678, db5e8bb39579b2c3) równe main w każdej kolejności, tak samo `sceneryOf` każdego chunka, `WORLD_SCENERY` i `SCENE_LAMP_GROUPS`. Złoty hash bez zmian, `hashes:check` zielony, `scan:diff` bez przybyłych i ubyłych.

**Testy.**
- `tile-registry-scenery.test.ts` (3 testy):
  - nad rejestrem wokół startu części pokoi i W-3 chunków startu równe miastu, lista grup świateł równa miastu, światła grup równe miastu poza halą nabrzeża (błąd z nazwą), `metroEntrance("targ", "B")` równe miastu, a wejście nabrzeża błąd; drzwi P-1 i festony Placu Zamkowego równe miastu; części chunka nabrzeża błąd, po wejściu jego kafli równe miastu;
  - leniwość: po pytaniu chunka startu zbudowane są tylko pokoje, których teren spotyka ten chunk, a z peronów tylko ten pod nim;
  - niezmienniki: rzeczy każdego pokoju w jego terenie, widok każdego pokoju w chunku jego pierwszej rzeczy, punkty W-3 w terenie W-3, wejścia i perony budowane pojedynczo to te same obiekty co na listach, obrys i dach z miejsca równe zbudowanym.
- `tile-registry-scenes.test.ts`: rzecz tylko do widoku z wymiarem w terenie W-3 albo w chunku swojego środka.
- `map-reach-readers.test.ts`: klucze budynków i wiat jedyne.

**Sondy mutacyjne** (jedna zmiana w źródle; `b3c3b/tools/mutate.py` w scratchpadzie): 18 mutacji, 18 czerwonych. Światła hal liczone od razu, obrys Dworca i pawilon Placu Zamkowego ze stacji, festony z dachów wejść, detal wszystkich peronów naraz, wejście budowane ze wszystkimi stacjami, drzwi Alchemii ze wszystkich wejść, pokoje bez terenu, teren Alchemii ucięty, teren pokoju W-3 krótszy o 30 m, część z terenem dla każdego chunka, W-3 bez terenu, widoki części bez filtra chunka, części Alchemii dla każdego chunka, przesunięty obrys miejsca wejścia, części łączone od końca, test kluczy z zaokrągleniem do 10 m, rzecz z wymiarem sprawdzana terenem zamiast chunka.

**Wzorce i różnice.**
- Spatial Partition (Nystrom, „Game Programming Patterns”) z fazą szeroką po prostokątach otaczających, jak tereny scen w B3c2b: część katalogu jest pytana tylko przez chunk, którego granice spotykają jej teren. Różnica: teren nie służy tu do zapytań o punkt, tylko do decyzji, czy w ogóle budować część; część raz zbudowana trzyma całą listę, a widoki dzieli filtr chunka.
- Lazy Load (Fowler, PoEAA) per wejście, per peron i per pokój: obiekt powstaje przy pierwszym czytelniku, który go potrzebuje. Różnica: listy całego miasta zostają i składają się z tych samych leniwych obiektów, żeby czytelnicy spoza tego kroku (nawigacja metra, tłum, renderer pawilonów) dostali to samo.
- Pierścienie strumieniowania jak w Unreal World Partition: o tym, co powstaje, decyduje zbiór chunków w pierścieniach startu. Różnica: u nas część o terenie większym niż chunk (W-3, targi) budowana jest w całości przy pierwszym chunku, który jej dotyka, zamiast trafić do komórki wyższego poziomu siatki; rozbicie jej na chunki nie zmieniłoby odczytów nabrzeża przy starcie.

**Dług B3c (dopisany w B3c3b).**
- Grupy świateł Hebi w `SCENE_LAMP_GROUPS` biorą środek ze ścian Podzamcza, czyli z treści; środek z planu (jak w halach) do decyzji, bo dziś zależy od kształtu wnętrza.
- Wszystkie wejścia metra budują nadal: `kioskAt`, grunt symulacji przy strumieniowaniu, `METRO_NAV`, `METRO_CUTS`, `INTERIORS`, `metroHallAt`, renderer pawilonów (`pavilionsIn`, `planPavilionSigns`, `platformRoofOver`) i app (`METRO_STATION_NAMES`, mapa metra). Do sprawdzenia sondą przy B3c6.
- Tereny kilku małych scen pokoi są wypieczone (jak w B3c2b); pokój przesunięty poza teren łapie test z nazwą.
- Leniwe wejścia, perony, pokoje i część W-3 trzeba czyścić z kaflem (B3c8).
- `KANAL` i zaparkowane auta idą nadal przez `listedScenery` (auta: B3c4).

#### Wykonanie (B3c4, 9.12)
**Pomiar przed zmianą (main c00aa351).** Sonda szpiega z B3c2b na polu `street` chunka startu: 106 różnych odczytów nabrzeża, z tego 32 od samych aut (`parked-cars`, `kept-ways`) i 74 przez sieć ruchu (B3c5). Auta kładło się raz dla całego miasta: `kerbCars` szło po łańcuchach wszystkich ulic, `bayCars`, `aisleCars` i `squareCars` po wszystkich parkingach, a przepisy drogowe (zebry, przystanki, jezdnie wielopasmowe, inne jezdnie) miały siatki całego miasta. Identyfikatorem auta był indeks w `PARKED_CARS`, więc każdy czytelnik (scenery-sync, flaga zajętego auta, katalog strumieniowania) potrzebował całej listy.

**Rozwiązanie (decyzja użytkownika 4.12 (b), punkt 8).**
- Auto znane po miejscu (`parkedPlace`: `x.toFixed(1),z.toFixed(1)`), tak jak flaga G-978 od dawna. Flaga zajętego auta to `parked-taken:<miejsce>`; stare flagi z indeksem (`parked-taken:<n>`) czyta `takenParked` przez całą listę `PARKED_CARS`, więc format zapisu się nie zmienia i `SAVE_SCHEMA_VERSION` zostaje. Znaczenie starej flagi się zmienia: kolejność całej listy jest inna (żaden z 302 indeksów nie wskazuje tego samego auta co na main), więc `parked-taken:<n>` z dawnego zapisu wskazuje inne auto. Szkoda mała, bo indeksy były nieaktualne już od 26.11; migracja flag na miejsca (zamrożona tabela indeks → miejsce sprzed #1058, nieznany indeks odrzucany jak w G-978) idzie osobnym PR z podbiciem wersji zapisu przed B3c6 (przegląd kuratora #1503).
- Przepisy drogowe per chunk (`parked-street-rules.ts`): zebry, przystanki z ich ulicą, krawężniki wielopasmowe i jezdnie innych ulic dla punktu z chunków w zasięgu (`chunksNearPoint`, `perChunk`), zasięgi z danych z zapasem i testem (`CARRIAGEWAY_REACH` 10 m przy największej połowie jezdni 7,75 m, `STOP_OVERHANG` 30 m przy 24,8 m). Wynik równy main dla każdego auta (krok osobnym commitem, test równości z odniesieniem całego miasta w sondach co 11 m).
- Działka per kafel (`parked-lots.ts`): kafel mapy (`tileOfBounds`, `tileSlot` z core) jest działką aut. Każda działka kładzie swoje auta sama: krawężniki ulic przez jej chunki (`chainsAmong`), zatoki parkingów przy krawężniku i alejki parkingów jej chunków, ring Placu Zamkowego tylko w działce, która go spotyka. Nakładanie sprawdzane jest w działce, a ciało auta (obrys z zapasem `EDGE_ROOM` 0,2 m) musi leżeć w działce, więc dwa auta po obu stronach krawędzi się nie stykają i nie zależą od siebie (przerwa na krawędzi jak przy wjeździe).
- Leniwe działki: `parkedCarsOf(chunk)` liczy działkę chunka przy pierwszym pytaniu; `world-map` (`streetOf` i sceneria) pyta per chunk zamiast przez `listed`. `PARKED_CARS` to złożenie działek w kolejności kafli (dla zapisu starych flag, skanu i testów).
- Bariery tłumu przy autach (`barrier-room`): siatka aut per działka i zapytanie tylko działek w 7 m od punktu (`lotsNear`).

**Czytelnicy po zmianie.**
| Czytelnik | Przed | Po |
|---|---|---|
| auta chunka w `streetOf` i scenerii | `PARKED_CARS` całego miasta | działka kafla chunka |
| zebry, przystanki, wielopasmowe, inne jezdnie | siatki całego miasta | chunki w zasięgu punktu |
| krawężniki | łańcuchy wszystkich ulic | łańcuchy ulic chunków działki |
| zatoki i alejki parkingów | wszystkie parkingi | parkingi chunków działki |
| bariery tłumu przy autach | siatka wszystkich aut | siatki działek w 7 m |
| flaga zajętego auta, widok auta, katalog | indeks w `PARKED_CARS` | miejsce auta |

**Zmiana `PARKED_CARS` (jednorazowa, decyzja 4.12 (b)).** 302 auta przed i po, żadne nie zniknęło ani nie przybyło. Przesunęło się jedno: taksówka w chunku nabrzeze-0-1 z (2302,64; 415,05) na (2303,66; 415,04), 1,02 m na wschód, bo jej obrys z zapasem wychodził 2 cm za zachodnią krawędź chunka x = 2300, czyli zewnętrzną krawędź mapy. Kolejność aut w każdym chunku i widoki aut poza nabrzeze-0-1 bez zmian; kolejność całej listy idzie teraz kaflami.

**Równość z main.** Złoty hash bez zmian (jego podłoga testowa nie ma aut, G-1177), `hashes:check` zielony, `scan:diff` bez przybyłych i ubyłych kluczy (suma 4809 → 4809), `SAVE_SCHEMA_VERSION` bez zmian (56). Położenie aut całego miasta naraz: ok. 0,9 s na main, ok. 1,1 s działkami (pojedyncze pomiary w sondzie, obciążona maszyna); start kładzie tylko działki swoich kafli.

**Co czyta start po zmianie.** Sonda szpiega z B3c2b (`b3c4/tools/spy.sh`, odczyty duchów nabrzeża przy starcie, main c00aa351 i gałąź w tym samym drzewie): pole `street` chunka startu 106 → 78 różnych odczytów, z tego auta same 32 → 0, a zostały wyłącznie odczyty przez sieć ruchu (B3c5). Start z rendererem: 106 → 78, synchronizacja 28 → 0, import `@seki/sim` 78 → 78 (sieć ruchu z terenem W-3). Test nad rejestrem (`tile-registry-parked`) pada na main, bo auta chunka startu czytają tam chunki nabrzeża.

**Testy.**
- `tile-registry-parked.test.ts` (4 testy): nad rejestrem wokół startu auta każdego chunka kafli startu równe miastu, chunk nabrzeża błąd ducha, po wejściu jego kafli równe miastu; bariery tłumu przy autach nad rejestrem równe miastu, a w całym mieście równe przejściu po wszystkich autach; każdy chunk w działce swojego kafla, ciało każdego auta w działce, auta chunka stoją w nim, działki w zasięgu zapytania barier; dwa auta nosem do nosa po obu stronach krawędzi kafla się nie nakładają.
- `parked-street-rules.test.ts` (4 testy): zasięgi z zapasem nad danymi, przepisy per chunk równe odniesieniu całego miasta wzdłuż i w poprzek ulic, wokół każdego słupka przystanku i na skraju każdej jezdni, `chunkOf` równe przeszukaniu `MAP_CHUNKS`.
- `parked-taken`, `scenery-rings`, `vehicle-break-in`: miejsce zamiast indeksu, stara flaga z indeksem i miejsce, którego już nie ma.

**Sondy mutacyjne** (`b3c4/tools/mutate.py` w scratchpadzie): 17 mutacji, 12 czerwonych: jedna działka na całe miasto, krawężniki po wszystkich ulicach, bez zapasu od krawędzi, auta chunka jako wszystkie auta działki, bariery bez zasięgu działek i tylko z pierwszej działki, zebry i wielopasmowe tylko z chunka punktu, ulica przystanku najdalsza, stara flaga z indeksem bez auta, widok auta bez miejsca, parkingi działki tylko z jej pierwszego chunka. Pięć zielonych jest równoważnych na dzisiejszej mapie: ciało auta krawężnika w działce (żadne nie wychodzi; łapie je niezmiennik „ciało każdego auta w działce”), zatoka krawężnika tylko z działki (ciało i tak musi leżeć w działce), przystanki bez zapasu `STOP_OVERHANG` (każdy słupek wystający poza chunk jest wpisany też w chunku, w którym stoi, poza dwoma za krawędzią mapy), inne jezdnie szukane w 2 m (ulica jest wpisana w każdym chunku, który przecina), ulice parkingów przy krawężniku w 1 m (parking leży przy swojej ulicy). Trzy pierwsze przeżycia (auta chunka, bariery bez zasięgu, przepisy przy przystankach) dały testy wprost: auto chunka stoi w nim, działka chunka jest wśród działek punktów w `LOT_QUERY_REACH` od jego granic, sondy wokół każdego słupka i na skraju każdej jezdni.

**Wzorce i różnice.**
- Spatial Partition (Nystrom, „Game Programming Patterns”) z kaflem 256 m jako komórką: auta i ich przepisy pytane są tylko w komórce i jej sąsiedztwie. Różnica: komórka nie jest tylko indeksem, zmienia też wynik (auto w działce sprawdza nakładanie tylko z autami działki), stąd jednorazowa zmiana treści.
- World Partition (Unreal) z aktorem przypisanym do jednej komórki siatki: auto należy do działki, w której leży całe. Różnica: aktor wystający poza komórkę trafia w Unrealu do siatki wyższego poziomu, a u nas auta po prostu tam nie ma (przerwa przy krawężniku jak przy wjeździe), bo auto nie jest ważniejsze niż spójność krawędzi.
- Lazy Load (Fowler, PoEAA) per działka: działka powstaje przy pierwszym chunku, który pyta. Różnica: `PARKED_CARS` zostaje jako złożenie działek dla starych flag zapisu, skanu i testów.

**Dług B3c (dopisany w B3c4).**
- Stare flagi z indeksem czytają całą listę `PARKED_CARS`; migracja zapisu na miejsca przed B3c6 (wtedy podbicie `SAVE_SCHEMA_VERSION`).
- Łańcuch ulicy (`STREET_CHAINS`) jest całą ulicą po nazwie, więc krawężnik działki czyta chunki tej ulicy w innych kaflach (nie tylko sąsiednie kafle: przez Lubartowską działka 1_-1 zależy od 8 innych kafli i sięga 810 m poza swoje pole, kilka innych 630–675 m; zatoki stawia się od początku całego łańcucha, więc krótszy łańcuch przesuwa każde auto). Warunki B3c6 z przeglądu kuratora #1503: działka kładzie auta dopiero przy wczytanych chunkach `reach(name)` swoich ulic, bez nich błąd ducha (test na 1_-1); w B3c5 wybór między osiami ulic w warstwie `map` a liniowym odniesieniem (ISO 19148: `s0`, id łańcucha i jego długość przy każdym odcinku); zasięg wczytania działki obejmuje `nearestWall`, `inBuilding` i `byLane` sąsiada przy krawędzi kafla. Parking leżący w dwóch kaflach kładzie auta w każdej działce osobno, każda w swojej części.
- Działki, auta chunka, siatki barier i komórki przepisów trzeba czyścić z kaflem (B3c8).
- Sieć ruchu (`trafficRoutes`, `byLane`) i pasy tłumu w `barrier-room` zostają globalne (B3c5).
- Bariery tłumu przy krawędzi kafla budują działkę sąsiedniego kafla (w 7 m).

#### Pomiar i propozycja (B3c5, 10.12): decyzja architekta do przeglądu
Status: **propozycja**. Wybór zmienia kontrakt (nowa warstwa kafla w `MapTileLayer`) i import, więc systemy czekają na przegląd. Kod się nie zmienia.

**Pomiar (main 4f52578a, sondy poza commitem; liczby z jednego przebiegu na mapie 0,95 km²).**
- Odczyty nabrzeża przy starcie: 78, wszystkie przez sieć ruchu (sonda szpiega z B3c4, podział według pierwszej ramki `traffic-*`):
  - bloki gry na jezdni (`roadBlocks`: `GAME_PROPS` i teren pod W-3): 46;
  - przystanki trolejbusów (`stopsAlong`, meble chunków przy pasie): 16;
  - przejścia pod budynkami (`PASSAGES`, `inBuilding`): 4;
  - łańcuchy ulic (`ROAD_CHAINS`): 4;
  - pasy parkingowe (`parkingShift`): 4;
  - łuki skrzyżowań na jezdni (`onCarriageway`): 4.
- Sieć: 143 łańcuchy, 165 pasów, 106 tras po skrzyżowaniach, 109 tras ruchu.
  - 67 ze 109 tras przecina linię siatki kafli (256 m): mediana 2 kafle, najwięcej 6.
  - Długość: mediana 180 m, p90 609 m, najwięcej 1515 m. Ta najdłuższa to 8 łańcuchów złączonych na wprost: Biernackiego, Ruska, Lwowska, Rondo Dmowskiego, Tysiąclecia, Solidarności.
  - Rozkład jazdy (`vehiclePlan`, `timetable`) jest jeden na trasę: miejsce pojazdu w kaflu zależy od długości, prędkości i liczby pojazdów całej trasy.
- Czas (świeży graf modułów): łańcuchy 3 ms, pasy 534 ms (z terenem pod blokami i odczytami treści), skrzyżowania 87 ms (pary pasów), trasy 9 ms, graf pasów policji 1126 ms (pary pudełek tras i łuki).
- Domknięcie, czyli kafle treści (trasa ±16 m) tras przy punkcie:
  - start: 31 tras w zasięgu ruchu (260 m) leży na 8 kaflach, a 87 tras, które dotykają 12 kafli w promieniu, czyta tylko te same 12 kafli;
  - nabrzeże: 55 tras na 9 kaflach, z tego 3 poza jego 6 kaflami (`2_0`, `2_1`, `2_2`);
  - rewiry: dwa z sześciu (doki) leżą na kaflach nabrzeża, a `patrolAt` liczy patrol wszędzie.
- Rozmiar (tekst i gzip; na Lublin, 147 km², ok. ×155):
  - (i) ulice z polami ruchu w warstwie `map`: ulice treści to 48 KB, ulice warstwy `map` 27 KB, więc ok. +20 KB stale w pamięci (Lublin ok. +3 MB, ulice razem ok. 7,3 MB). Łańcuchy z niej: 43 KB, 9,6 KB gzip;
  - (ii) liniowe odniesienie łańcucha przy kawałku (id łańcucha, `s0`, długość): 317 kawałków po 40–80 B, czyli 13–26 KB w treści kafli (Lublin 2–4 MB, wczytywane z kaflem);
  - sieć pieczona per kafel: trasy 70 KB (22,6 KB gzip), tabela tras bez punktów 13,7 KB (2,6 KB gzip), graf pasów policji 125 KB (41 KB gzip; 563 węzły, 773 krawędzie, 285 łuków).

**Co dają obie opcje.** Obie dotyczą łańcucha, czyli ulicy, a jednostką ruchu jest trasa złączona na skrzyżowaniach.
- (i) i (ii) usuwają te same 4 odczyty łańcuchów z 78. Pozostałe 74 to wejścia pasów z treści wzdłuż całej trasy.
- Pas potrzebuje też wielkości z całego łańcucha. Nie daje ich ani `s0`, ani oś w `map` bez treści:
  - długość (liczba pojazdów, `MIN_ROUTE`, trolejbus od 150 m, dostawy od 80 m);
  - kwantyle i mediana połowy jezdni (pasy jednokierunkowe, `laneOffset`);
  - przesunięcie pasa przy pasach parkingowych (mediana po całym łańcuchu);
  - udział bliźniaczej jezdni (`isCarriageway`, inne łańcuchy w 4–32 m);
  - ślepe końce (`deadEnd`, wszystkie łańcuchy w 8 m).
- Żadna z opcji sama nie daje sieci per kafel równej main.

**Drogi do wyboru.**
- **A. Sieć pieczona (rekomendacja).** Generator importu liczy całą sieć tym samym kodem co dziś (`@seki/sim/lublin`, jak `osm:props`) i zapisuje dwie rzeczy:
  - w nowej warstwie kafla `traffic`: kawałki tras z liniowym odniesieniem na trasie (ISO 19148: id trasy, miary od i do, punkty, przystanki, zakręty i łuki w kawałku) oraz węzły i krawędzie grafu policji w kaflu;
  - tabelę tras (id, użycie, ulica, długość, prędkość, pojazdy, `then`, `ring`, dzielnica, pudełko) w kolejności miasta, w warstwie trzymanej stale (Lublin ok. 0,4 MB gzip).

  Systemy biorą `TRAFFIC_ROUTES` z tabeli, więc indeksy, id pojazdów (`vehicleId`) i rewiry są takie jak na main, a geometria przychodzi per kafel (duch z nazwą kafla poza pamięcią). Wynik jest równy main z założenia. Test: sieć pieczona równa sieci liczonej z całego miasta (`tables:check`). Koszt: kontrakt (`MapTileLayer`), zmiana importu (kurator), a każda zmiana reguł ruchu wymaga przeliczenia kafli, jak meble.
- **B. Domknięcie w grze.** Sieć liczona przy starcie z treści kafli tras, które dotykają kafli w promieniu: dziś przy starcie te same 12 kafli, na nabrzeżu 3 więcej.
  - Równość z main wymaga, żeby każde przejście całego miasta działało lokalnie w domknięciu z tą samą kolejnością: `isCarriageway`, `deadEnd`, zawracanie, strony jezdni, zachłanne łączenie skrzyżowań z remisem po indeksie, `untangle`, `stopsShort`, `compose`, deptak, zjazdy, rampy i pierścienie.
  - Zalety: bez zmiany importu i kontraktu.
  - Wady:
    - start płaci dzisiejszą sieć (ok. 1,7 s z grafem policji);
    - domknięcie rośnie wzdłuż arterii złączonych na wprost (na Lublin kilometry);
    - rewiry wybiera się z tras całej dzielnicy.
- **C. Trasy lokalne (zmiana treści).** Trasa kończy się na krawędzi kafla, rozkład jazdy jest per kawałek, a pojazd jedzie dalej jako gość (`then`, G-1008). Per kafel to proste, ale zmienia ruch, jak auta per kafel (4.12 (b)), więc wymaga decyzji użytkownika.

Niezależnie od wyboru:
- Auta przy krawężniku (B3c6) potrzebują (ii), nie (i): przy każdym kawałku ulicy w treści chunka id łańcucha, `s0`, długość łańcucha i mediana połowy jezdni z obu stron (`kerbCars` stawia zatoki od początku łańcucha i bierze `roadHalfWidth` całego łańcucha). Oś w warstwie `map` odrzucam: warstwa trzymana stale ma dziś 1,6 MB (460 KB gzip) na 0,95 km², czyli na Lublin ok. 250 MB tekstu, więc nie powinna rosnąć (dług niżej).
- Trasy dostają stałe id łańcucha zamiast numeru `#k` w `ROAD_CHAINS`: nazwa, chunk i kawałek pierwszego kawałka grupy oraz numer łańcucha w grupie (`at` z `streetChainsOf`). Numer przesuwa się z każdą nową dzielnicą przed łańcuchem, a z nim losowania pojazdów (`traffic-lane:<id>`). Zmiana id przesuwa raz losowania ruchu Lublina (modele i fazy). Złoty hash podłogi się nie zmienia, bo podłoga nie ma aut (G-1177).

**Proponowany podział.**
- B3c5a: id łańcucha w trasach i liniowe odniesienie łańcuchów w imporcie (dla B3c6), z przeglądem kuratora.
- B3c5b: generator i warstwa `traffic` (A) z testem równości.
- B3c5c: systemy nad tabelą tras i geometrią per kafel. Obejmuje policję: test wezwania radiowozu równego main i kolejność niezależną od kolejności wczytania.

**Wzorce.**
- Linear Referencing (ISO 19148, OGC; M-wartości jak `ST_LineLocatePoint` w PostGIS): miejsce na trasie to id i miara, a nie współrzędne.
- Pieczenie sieci pasów jak ZoneGraph w Unreal Engine 5 (MassTraffic w City Sample): pasy liczone w edytorze i trzymane w danych poziomu, a w grze tylko czytane. Kafle nawigacji Recast/Detour: kafel pieczony osobno, łączony przy wczytaniu.
  - Różnica wobec A: pieczemy całą sieć naraz, więc trasy przechodzą przez krawędzie kafli bez łączenia przy wczytaniu, a tabela tras jest stała.
  - Wariant C odpowiada Detourowi.
- Stałe identyfikatory zamiast indeksów, jak `parkedPlace` w B3c4.

**Dług (dopisany w B3c5).** Warstwa `map` trzymana dla całego miasta (B3a) rośnie z mapą: ok. 1,7 MB tekstu na km², na Lublin ok. 250 MB (71 MB gzip). Przy kolejnych dzielnicach potrzebny jest jej poziom szczegółu (LOD) albo pierścień.

#### Decyzja (B3c5, 10.12)
Orkiestrator przyjął drogę **A**: sieć pieczona przy imporcie. Drogi B i C odrzucone z powodów wyżej; C wymagałaby decyzji użytkownika, więc do niej nie wracamy.

**Uzasadnienie.**
- Jednostką ruchu jest trasa złączona na skrzyżowaniach z jednym rozkładem jazdy (dziś do 8 łańcuchów, 1515 m, 6 kafli). Wynik równy main per kafel daje więc tylko sieć policzona z całego miasta. Gra jej przy starcie nie policzy (dziś ok. 1,7 s na 0,95 km², przejścia parami), a import może: liczy całe miasto i tak.
- Tym samym kodem co gra, więc równość z main jest z założenia, a `tables:check` pilnuje, że kafle są w zgodzie z kodem.
- Tabela tras w kolejności miasta zostaje stała, więc indeksy tras, id pojazdów (`vehicleId`) i rewiry policji się nie zmieniają.

**Wzorce.**
- Linear Referencing (ISO 19148, OGC): kawałek trasy i kawałek ulicy znane po id i mierze.
- Pieczenie sieci pasów (ZoneGraph w Unreal Engine 5, MassTraffic) i dane trzymane stale (World Partition, „always loaded”) dla tabeli tras.
- Stałe identyfikatory zamiast indeksów (jak `parkedPlace` w B3c4).

**Plan.**
- **B3c5a (ten krok):** stałe id łańcucha ulicy zamiast numeru `#k` w trasach; liniowe odniesienie łańcuchów w treści chunka (id łańcucha, `s0`, długość, mediana połowy jezdni z obu stron), które czyta B3c6 (auta przy krawężniku) i B3c5b. Wykonanie niżej.
- **B3c5b:** generator sieci w imporcie i warstwa kafla `traffic`. Zmienia kontrakt `MapTileLayer` w core (decyzja architekta) i pliki kafli, więc przechodzi przegląd kuratora. Kafel dostaje kawałki tras (id trasy, miary od i do, punkty, przystanki, zakręty i łuki w kawałku) oraz węzły i krawędzie grafu policji; tabela tras (id, użycie, ulica, długość, prędkość, pojazdy, `then`, `ring`, dzielnica, pudełko) idzie do danych trzymanych stale. Test: sieć z kafli równa sieci liczonej z całego miasta, w `tables:check`. Przejścia parami (skrzyżowania, graf policji) dostają siatkę przestrzenną, bo na całym Lublinie byłyby za wolne nawet w imporcie.
- **B3c5c:** systemy (`traffic-system`, ciała pojazdów, policja: rewiry, `patrolAt`, wezwanie i A* po grafie) nad tabelą tras i geometrią per kafel, z duchem z nazwą kafla poza pamięcią. Testy: wezwanie radiowozu jak na main, kolejność tras i pojazdów niezależna od kolejności wczytania kafli (trzy procesy, ten sam skrót), zasięg wczytania obejmuje `byLane` sąsiada przy krawędzi kafla.
- **Osobny punkt planu (nie w B3c5):** warstwa `map` trzymana stale (ok. 250 MB tekstu na Lublin, dług wyżej) potrzebuje poziomu szczegółu albo pierścienia przed kolejnymi dzielnicami.

#### Wykonanie (B3c5a, 10.12)
**Rozwiązanie.**
- Łańcuchy w czystym module `lublin/road-chains.ts` (tylko importy typów, więc generator ładuje go natywnie, jak `map-layer.ts`): kawałki ulic, łączenie, grupy, łańcuchy z miejscem i z kawałkami wzdłuż siebie (`placedChains`), a także `reachAt`, `roadHalfWidth` i `turnedRound` (przeniesione z `traffic-reach.ts`, który je dalej wystawia). `roads.ts` łączy z nich łańcuchy ulica po ulicy jak dotąd; wynik bez zmian poza nowym polem `id`.
- **Id łańcucha** (`RoadChain.id`): chunk i indeks wśród jego ulic tego kawałka łańcucha, który tabela wymienia pierwszy (`krakowskie-0-1.7`). Kawałek należy do jednego łańcucha, więc id jest jedyne (test). Nie zależy od numeru łańcucha w mieście ani od innych łańcuchów tej samej ulicy: łańcuchy reszty miasta bez chunków Krakowskiego mają te same id i linie, choć numer przesunął się przy ponad 40 z nich (test). Zależy od kolejności ulic w swoim chunku i od kolejności chunków w mieście (pierwszy kawałek w tabeli; k1513: odwrócone dzielnice zmieniają 168 z 308 id kawałków). Kierunek łańcucha dwukierunkowego, a z nim s0, reversed i strony half, też zależy od kolejności, a dopisanie chunka na tej samej ulicy zmienia length, s0 i często id łańcuchów sąsiednich chunków. Pole `kind` i `district` łańcucha pochodzą jak dotąd z pierwszego kawałka całego klucza ulicy, nie łańcucha (zostawione bez zmian, test to opisuje).
- **Id pasów i tras**: `Nazwa#<id łańcucha>:<pas>` zamiast `Nazwa#<numer>:<pas>`; `chainIdsOf(id)` czyta id łańcuchów z id trasy (rewiry policji po dzielnicy pierwszego łańcucha, skan `car-road-hole`, testy). Kolejność tras, ich geometria i indeksy w `TRAFFIC_ROUTES` są takie jak na main.
- **Liniowe odniesienie łańcuchów w treści chunka** (ISO 19148): `pnpm osm:build` liczy łańcuchy całego miasta tym samym kodem (`chainRefs`) i przy każdym kawałku ulicy z ruchem zapisuje `chain`: id łańcucha, `s0` (miara pierwszego punktu kawałka na łańcuchu; punkt doklejonego kawałka to punkt łańcucha, który go zastępuje, najwyżej `JOIN` dalej), długość łańcucha, `reversed` dla kawałka biegnącego wbrew łańcuchowi i medianę połowy jezdni w prawo idąc łańcuchem i idąc nim z powrotem (`half`, to, co czyta `kerbCars`). Wszystko do centymetra. Kafel wie więc, gdzie na całej ulicy leżą jego kawałki, bez treści reszty ulicy: tego potrzebuje B3c6 (zatoki od początku łańcucha) i B3c5b.

**Zmiana raz dla Lublina.** Losowania ruchu są kluczowane id trasy (`traffic-lane`, `traffic-vehicle`, `traffic-count`, `traffic-delivery` w `world/traffic.ts`), więc zmieniają się raz: faza i prędkość pasa, model i kolor każdego pojazdu, liczba aut w godzinie przy ułamku i pasy dostaw; tak samo start patroli (`midGap` z faz pojazdów pasa). Trasy i rewiry są te same. Złoty hash podłogi bez zmian (podłoga nie ma aut, G-1177); test dwóch równych przebiegów Lublina zielony. Jeden test zmienił wynik: „after a load every vehicle drives on its timetable” brał rozkład pasa dla każdego pojazdu, a z nowymi fazami w zasięg jego przebiegu wjeżdża patrol rewiru Placu Zamkowego, który ma własny rozkład; test bierze teraz `planOf` (rozkład patrolu albo pasa). Testy z wpisanymi id tras (Ruska, Lubartowska, Podzamcze, Cicha, Rondo Mohyły) mają nowe id.

Siedem testów scen ruchu straciło scenę (albo czas) przez nowe losowanie, nie przez regułę; każdy sprawdza to samo co dotąd:
- `traffic-player-car` (sim): przez chwilę ziarno 2, bo z ziarnem 3 furgonetka pasa wracała na rozkład skokiem RESYNC wprost w stojące auto gracza (G-1187, odtworzenie z tego kroku). Po scaleniu poprawki G-1187 (#1514) test wrócił do ziarna 3.
- `traffic-panic` (sim): ziarno 30 zamiast 1234; o 8:00 przy deptaku nie było żadnego auta. Ziarno 30 daje dwa auta w panice i przestraszonych mieszkańców przy obu gęstościach.
- `bridges` (sim, G-349): ziarno 4 zamiast 3 w przejściu z Andersa na most; z ziarnem 3 patrol staje przed pieszym na jezdni (słusznie) i zatrzymuje go 2,2 m przed płytą. Test sprawdza poziomy mostu, nie ruch.
- `datsun-bodies` (sim): mediana z ziaren 7, 11 i 42 zamiast jednego ziarna 7, progi bez zmian; ziarno 7 dawało teraz dokładnie 30 datsunów przy progu „więcej niż 30”.
- `alchemia-ramp-traffic` (app): ziarno 7 zamiast 77; z 77 auto z P-1 czekało na Lubartowskiej tak długo, że wróciło na rozkład skokiem poza wzrokiem za punkt kontrolny na południu (reguła ruchu opisana w nagłówku testu). Ziarna 3, 7, 42, 78 i 101 przechodzą.
- `vehicle-look-session` (app): pomocnik `getOut` hamuje auto do zatrzymania przed wyjściem; wzięte z ruchu auto ziarna 3 cofało po 4 s z prędkością 6 m/s, powyżej progu wyjścia 3 m/s.
- `police-call` (sim), „the same game answers the same, step by step”: czas, nie wynik (bramka czasu testów w CI, #1513: 17,1 s, 85% limitu 20 s; main 4,1 s). Radiowóz ziarna 5 czekał 171 kroków na ciało i jechał do wezwania 23 s za 57 autami. Test sprawdza determinizm, więc obie gry jadą 6 s na wezwanie (dojechane albo nie) i mają równy wynik `answer`, a ziarno 3 (jak reszta pliku) daje ciało od razu. Mediana 3 przebiegów lokalnie: 9,8 s przed, 4,0 s po (main 5,0 s); bez zmiany limitu i bez wyjątku.

**Zapis.** Id ani numer trasy nie trafiają do zapisu: pojazdy ruchu są bez klucza (zapis bierze tylko byty z kluczem), stan pojazdu jest ulotny (`VehicleState`), auta gracza (`CarSnapshot`) nie mają trasy, a wezwania policji żyją tylko w sesji. `SAVE_SCHEMA_VERSION` zostaje 57, migracja niepotrzebna.

**Liczby.** Treść chunków (16 plików `*.chunks.json`): 2 661 445 → 2 684 844 B tekstu (+0,9%), 656 074 → 660 868 B gzip; warstwy `map` i `props` bez zmian. 308 kawałków ulic z ruchem dostało odniesienie (test: ponad 300). Bramki: typecheck, lint, depcheck, code-health, `test:related`, `test:rerun` sim/core/persistence/app (677 plików, 4723 testy, 0 czerwonych), `hashes:check` (skróty zgodne, złoty hash podłogi bez zmian), `tables:check` (50 tablic zgodnych z generatorami), skan glitchy (346 testów) i `scan:diff origin/main` (suma 4809 → 4809, żaden klucz nie przybył ani nie ubył), `build`. Sondy mutacyjne: 11 z 11 czerwonych (id łańcucha z innego kawałka albo z miejsca w kluczu, id pasa z numeru, id łańcuchów trasy czytane jako liczby, rewir bez dzielnicy; w generatorze `s0` z końca kawałka, bez `reversed`, zamienione strony `half`, odwrócony kawałek bez odwrócenia miary, `s0` zero, długość do kawałka).

**Dług (dopisany w B3c5a).** Id łańcucha zależy od kolejności ulic w chunku pierwszego kawałka: ponowny import tego chunka z inną kolejnością zmienia id (i losowania) jego łańcuchów. Stabilniejsze byłoby id drogi OSM pierwszego kawałka, którego kawałki ulic dziś nie niosą.

#### Wykonanie (B3c5b, 10.12)
**Rozwiązanie.** `pnpm osm:props` po meblach piecze sieć ruchu całego miasta kodem gry i zapisuje ją w dwóch częściach. Gra jeszcze ich nie czyta (B3c5c), więc wynik gry jest równy main.
- **Pieczenie** (`tools/osm-import/src/traffic-bake.ts`): moduł ładowany przez module runner Vite nad meblami tego samego przebiegu (`trafficOver` w `props-build.ts`, jak `crowd-clear.ts`; G-745), więc sieć czyta przystanki z mebli tego przebiegu, nie z zapisanych kafli. Bierze `TRAFFIC_ROUTES`, `TRAFFIC_LANES`, dzielnicę każdej trasy (`routeDistrict` z `police-patrol.ts`, dotąd prywatne `districtOf`: dzielnica pierwszego łańcucha, jak rewiry) i graf pasów policji (`laneGraph`) z punktem każdego węzła.
- **Warstwa kafla `traffic`** (`<kafel>.traffic.json`, `traffic-layer.ts`), linia na element:
  - kawałki tras: id trasy, miary `from` i `to` na trasie (ISO 19148), indeks pierwszego punktu `at`, punkty, przystanki w kawałku, zakręty i łuki, które go dotykają;
  - węzły grafu `[id, trasa, s, x, z]` (id i trasa to indeksy w mieście, `x`, `z` do centymetra) w kaflu kawałka, na którym leży węzeł; krawędzie `[od, do, koszt, długość, łuk]` w kaflu węzła, z którego wychodzą.
- **Tabela tras** (`traffic-routes.json` obok indeksu, `MAP_TRAFFIC_ROUTES_FILE`): trasa bez geometrii (id, użycie, ulica, długość, prędkość, pojazdy, dzielnica, pudełko do centymetra na zewnątrz, kafle jej kawałków po kolei, a gdy są: `ring`, `then`, `ownWay`, `models`) w kolejności miasta, oraz odciski geometrii tras i pasów. `ownWay` i `models` są w tabeli, bo decydują o wyborze trasy (graf, rewiry), a nie o miejscu na niej.
- **Cięcie** tylko w punktach trasy, bez punktów dodanych: odcinek należy do kafla swojego środka, a ciąg odcinków jednego kafla to kawałek. Kawałek kończy się punktem, od którego zaczyna się następny, więc miary są sumami długości odcinków jak w `polylineLength`, a złożenie kawałków daje trasę co do bitu. Kafel punktu to kafel pierwszego chunka w kolejności miasta, którego granice go zawierają; remis na krawędzi i w zakładce chunków rozstrzyga ta kolejność, niezależnie od kolejności kafli. Poza chunkami (rampa P-1) decyduje najbliższy chunk, a przy remisie wcześniejszy. Przystanek należy do kawałka, w którym leży (na cięciu do późniejszego), a zakręt i łuk dotykający cięcia są w obu kawałkach. Węzeł grafu leżący na cięciu należy do późniejszego kawałka.
- **Kontrakt** (`map-tile-port.ts`, core): `MAP_TILE_LAYERS` ma czwartą warstwę `traffic`, a `MapTileIndex` ma pole `routes` (skrót i rozmiar tabeli tras, żeby gra pobierała ją z adresem ze skrótem jak warstwy). `MAP_TILE_FORMAT` zostaje 1: czytelnik formatu 1 pomija nieznane pola, a gra i pliki mapy wychodzą razem. `osm:build` dopisuje pustą warstwę nowemu kaflowi i pustą tabelę, gdy jej nie ma, i usuwa warstwy kafli, których już nie ma.

**Warunki kuratora k1513.**
1. Równość: `pnpm osm:props` przed zapisem składa sieć z kafli i porównuje ją z siecią z całego miasta (trasy co do bitu, odcisk, dzielnice, węzły i krawędzie; `bakedDiffers`); przy różnicy nic nie zapisuje i kończy się błędem. `tables:check` porównuje pliki bajt w bajt (67 tablic zamiast 50). Test `traffic-layer.test.ts` sprawdza, że zapisane kafle są tym pieczeniem i że sieć z nich jest siecią liczoną w teście. Mutacja reguły ruchu (`LANE_REACH` 1,1 → 1,2 m) daje czerwony `props.ts --check` (16 kafli i tabela) i czerwony test równości. T-394 i T-016 są więc zamrożone w kaflach, a ich poprawka wymaga `osm:props`.
2. Pokrycie: kawałki każdej trasy pokrywają [0, długość] (pierwszy od 0, styk dokładny, koniec w 0,01 m), punkty kawałka to punkty trasy, środek każdego odcinka leży w chunkach jego kafla. Punkty wystają poza chunki swojego kafla najwyżej 2,03 m (Lubartowska w kaflu `2_2`; 59 ze 189 kawałków wystaje, 18 o ponad 1 m), w korytarzu ±16 m. Remisy: test na sztucznych chunkach w obu kolejnościach kafli.
3. Odniesienia łańcuchów z treści: test liczy `chainRefs` z odwróconej kolejności chunków (ponad 50 różnic) i z chunków pierwszego kafla (różnice). Trasy w tabeli nazywają tylko łańcuchy, które ma treść. Żaden moduł gry (`packages/*/src` poza `road-chains.ts`) nie woła `chainRefs`; mutacja „gra przelicza odniesienia” jest czerwona.
4. Węzły na pasach: punkt każdego węzła leży w 0,01 m od pasu złożonego z kafli i od `pointAt(s)`. Rewiry: dzielnica w tabeli równa dzielnicy każdego rewiru `patrolBeats`.
5. Dopisanie chunka albo dzielnicy przepisuje odniesienia łańcuchów sąsiednich chunków (B3c5a). Przepisuje też indeksy tras, a z nimi węzły i krawędzie grafu we wszystkich kaflach, które mają ruch. Przegląd kolejnej dzielnicy (skill `nowa-siatka`) ma się więc spodziewać zmian w warstwie `traffic` i w tabeli tras wszystkich kafli i nie traktować ich jako szwu.

**Sondy mutacyjne** (`b3c5b/mutate.py` w scratchpadzie): 10 z 10 czerwonych. Wypróbowane mutacje: kawałek bez punktu końcowego, węzeł na cięciu we wcześniejszym kawałku, remis na dwóch chunkach i poza chunkami do późniejszego, kafel z siatki 256 m zamiast z chunków, przystanek na cięciu w obu kawałkach, zakręt dotykający cięcia tylko w jednym, krawędzie w kaflu węzła końcowego, tabela bez dzielnic, gra wołająca `chainRefs`. Do tego mutacja reguły ruchu wyżej.

**Liczby (mapa 0,95 km², 23 chunki, 16 kafli).**
- Sieć: 109 tras w 189 kawałkach, 51 tras przechodzi przez krawędź kafla (mediana 1 kafel, najwięcej 4); graf: 563 węzły, 773 krawędzie.
- Warstwa `traffic`: 415 KB tekstu, 172 KB gzip (kawałki 117 KB / 40 KB, graf 296 KB / 129 KB, z czego większość to punkty łuków). Wczytywana z kaflem, więc na Lublin (×155) ok. 64 MB tekstu na serwerze, a w pamięci tylko kafle wokół gracza.
- Tabela tras: 26,6 KB tekstu, 5,7 KB gzip, czyli na Lublin ok. 4 MB tekstu i 0,9 MB gzip trzymane stale. To dwa razy więcej niż szacunek 0,4 MB z pomiaru wyżej, bo tabela ma pełną precyzję długości, pudełko i listę kafli.
- Liczby zapisane są z pełną precyzją (najkrótszy zapis liczby, który wraca do tego samego `double`). Tylko tak B3c5c może dać wynik równy main co do bitu. Zaokrąglenie łuków do milimetra zmniejszyłoby graf mniej więcej o połowę, ale łuk jest torem radiowozu.
- Warstwa `map` się nie zmienia (dług ok. 250 MB nie rośnie). Indeks rośnie o jedną warstwę na kafel i pole `routes`.
- `osm:props`: ok. 31 s, z czego pieczenie ok. 4,6 s: moduły gry z siecią tras w module runnerze 3,1 s, graf policji 1,5 s, cięcie na kafle 14 ms. `tables:check`: 2 min 58 s pod obciążeniem.

**Wzorce i różnice.**
- Linear Referencing (ISO 19148, OGC): kawałek to id trasy i miary od–do. Różnica: tniemy w punktach trasy, nie w punktach na niej, więc miary są sumami jej odcinków. Dzięki temu nie ma błędu zaokrąglenia na styku.
- Pieczenie pasów jak ZoneGraph w Unreal Engine 5 (MassTraffic, City Sample): pasy liczone narzędziem, a gra je tylko czyta. Różnica: pieczemy całą sieć naraz, więc trasa przechodzi przez krawędzie kafli bez łączenia przy wczytaniu, a tabela tras jest stała. Kafle Recast/Detour piekłyby i łączyły każdy kafel osobno (droga C).
- Dane trzymane stale (World Partition, „always loaded”): tabela tras obok indeksu, ze skrótem w indeksie, jak warstwy.

**Nie zrobione w B3c5b.** Siatka przestrzenna dla przejść parami w sieci (`junctionJoins`, `untangle`, `stopsShort`, `isCarriageway`, `deadEnd`, pary pudełek w `laneGraph`) zmienia kod symulacji. Idzie więc osobnym krokiem przed kolejną dzielnicą. Dziś sieć liczy się w 1,4 s, ale część przejść jest kwadratowa (`isCarriageway` i `deadEnd` po wszystkich łańcuchach, `stopsShort` po wszystkich trasach), więc na Lublin import liczyłby ją godzinami. Test równości z odciskiem jest gotowy do sprawdzenia tego kroku (bajty kafli bez zmian).

**Uwagi do B3c5c.**
- Krawędź leży w kaflu węzła, z którego wychodzi. Wyszukiwanie wstecz (`startsToward`) potrzebuje krawędzi wchodzących z kafli sąsiadów, więc zasięg wczytania musi to objąć.
- Kawałek ma miary trasy. `pointAt` po samym kawałku (od `from`) różni się od `pointAt` po całej trasie w ostatnich bitach. Równość z main wymaga więc liczenia od punktu `at` z sumą odcinków jak w trasie albo złożenia trasy z kawałków.

#### Plan B3c5c (10.12)
B3c5c zmienia systemy symulacji (ruch, ciała, policja), więc dzieli się na kroki, każdy osobnym PR-em z wynikiem równym main: złoty hash podłogi, `hashes:check`, test dwóch równych przebiegów Lublina, `tables:check`, skan bez nowych miejsc, zapis bez zmian.

| Krok | Obszar | Zakres | Testy (z briefu i k1528) |
|---|---|---|---|
| c1 | sim, narzędzia | czytnik `TrafficTiles`: tabela tras trzymana stale, warstwa `traffic` kafla przy wejściu, trasa złożona z kawałków, gdy są wszystkie jej kafle, inaczej duch; jedno złożenie trasy dla importu i gry (`routeOfPieces`). Gra go jeszcze nie woła | równość całego miasta (trasy co do bitu, `pointAt` i `pointOn` na cięciach, graf); kolejność wejścia kafli (w procesie); id, indeks i dzielnica z tabeli nad częścią kafli; trasa jezdna tylko ze wszystkimi kaflami (trzy kawałki < 5 m) |
| c2 | core (port), sim, app | wczytanie: tabela tras przez port przy otwarciu rejestru, warstwa `traffic` jako trzecia warstwa wejścia kafla; slot ruchu jak `tile-slot`; `TRAFFIC_ROUTES` z czytnika (import gry przestaje liczyć sieć); czytelnicy odcinków przy punkcie (`parked-cars` `byLane`, `crowd` `carSegments`, `barrier-room`) nad kawałkami kafli; zasięg wczytania warstwy `traffic` | zasięg obejmuje `byLane` sąsiada przy krawędzi kafla; kolejność w trzech procesach; pomiar startu |
| c3 | sim (systemy) | `traffic-system`, `world/traffic.ts`, `traffic-bodies`, `traffic-body-stretches`: pojazdy tylko na trasach jezdnych, poza nimi duch (trasa i miara z `timetable`), `then` w trasę-ducha kończy gościa | przebieg Lublina równy main przy całym mieście; pojazdy nad częścią kafli w trzech kolejnościach z tym samym skrótem |
| c4 | sim (policja) | rewiry z tabeli, `patrolAt` jako trasa i miara, wezwanie i A* po grafie z kafli, `startsToward` z krawędziami wchodzącymi z kafli sąsiadów | wezwanie jak `police-call.test.ts`; zasięg obejmuje krawędzie wchodzące do węzłów |

**Uwagi do kolejnych kroków.**
- c2: port. `MapTilePort` nie ma dziś metody na tabelę tras (`index.routes` ma skrót i rozmiar). Dojdzie `routes()` albo ogólne `file(name)`, w core, z decyzją architekta. Warstwa `traffic` ma też wejść do `enterMapTiles` z ponowieniem po błędzie jak treść.
- c2: zasięg. Trasa jest jezdna dopiero ze wszystkimi kaflami z `row.tiles`. Ruch wokół gracza potrzebuje więc domknięcia: warstw `traffic` wszystkich kafli tras, których pudełko (`box` w tabeli) leży w `TRAFFIC_RANGE.high.radius` od gracza. Warstwa jest mała (dziś 26 KB na kafel, gzip 11 KB), więc pierścień warstwy `traffic` może być szerszy niż pierścień treści. Pomiar B3c5: 31 tras w zasięgu ruchu przy starcie leży na 8 kaflach.
- c3: pudełko trasy w tabeli jest zaokrąglone na zewnątrz do centymetra, a `traffic-system` odrzuca trasy po pudełku z punktów (`boxes`). Wynik jest ten sam tylko wtedy, gdy odrzucenie po większym pudełku nie zmienia losowań ani kolejności. Dlatego c3 bierze pudełko z punktów trasy jezdnej, a pudełka z tabeli używa tylko do wyboru kafli do wczytania.
- c4: A* (`laneRoute`) z patrolu na drugim końcu miasta do wezwania przechodzi przez kafle poza pamięcią. Ograniczenie przeszukiwania do `NEAR_UNIT` od celu może dać inną ścieżkę niż na main, gdy najtańsza ścieżka wychodzi poza ten zasięg. Do wyboru w c4: topologia grafu (węzły `[trasa, s]`, krawędzie bez łuków) w danych trzymanych stale, a łuki z kaflem (zmiana pieczenia, przegląd kuratora). Druga możliwość to dowód, że ograniczone przeszukiwanie daje tę samą odpowiedź. `comingIn` mierzy odległość patrolu do wezwania z punktu jego trasy (`lanePoint`), a rewiry wybierają pętle po końcach trasy (`loops`). Oba potrzebują geometrii tras rewirów albo pola w tabeli.
- `routeDistrict` czyta `ROAD_CHAINS` całego miasta. W c4 rewiry biorą dzielnicę z tabeli (`districts` czytnika), a `routeDistrict` zostaje tylko pieczeniu.

#### Wykonanie (B3c5c1, 10.12)
**Rozwiązanie.**
- `content/lublin/traffic-pieces.ts` (tylko importy typów, więc import ładuje go natywnie): kształt warstwy `traffic` i tabeli tras (przeniesiony z `traffic-layer.ts`, który go teraz eksportuje dalej) oraz `routeOfPieces`, złożenie trasy z kawałków w dowolnej kolejności. Punkty trafiają na swoje indeksy (`at`), więc punkt cięcia, wspólny dla dwóch kawałków, zostaje jednym punktem. Przystanki idą w kolejności kawałków, a zakręt i łuk dotykający cięcia trafiają do trasy raz. `netFromTiles` w imporcie woła tę samą funkcję, więc kontrola pieczenia (`bakedDiffers` w `osm:props` i w teście równości) sprawdza złożenie, którego używa gra.
- `content/lublin/traffic-tiles.ts`, klasa `TrafficTiles`:
  - tabela tras trzymana stale: id, indeks (`indexOf`), dzielnica (`districts`), kafle trasy (`tilesOf`);
  - warstwa kafla wchodzi przez `enter(id, json)` w dowolnej kolejności. Format jest sprawdzany najpierw, tak samo jak kafel z indeksu i trasa z tabeli, która wymienia ten kafel, więc zła warstwa zostawia kafel poza pamięcią;
  - trasa jest jezdna (`whole`), gdy w pamięci są wszystkie kafle z jej `row.tiles` (warunek 2 k1528). Wtedy jest złożona i sprawdzona (`piecesMeet`: pierwszy kawałek od punktu 0, każdy następny od końca poprzedniego);
  - trasa bez wszystkich kafli to duch (PoEAA, jak chunki `MapTileRegistry`). Daje od razu to, co ma tabela (id, ulica, użycie, długość, prędkość, pojazdy, `ring`, `then`, `ownWay`, `models`). Odczyt geometrii rzuca błąd z nazwą trasy i brakujących kafli i nigdy nie zwraca kawałka. Gdy kafle wejdą, duch zostaje wypełniony, więc system, który go wziął wcześniej, czyta odtąd trasę;
  - węzły i krawędzie grafu policji z kafli w pamięci, z dziurami dla reszty. Kolejność krawędzi węzła jest jak w grafie, bo wszystkie leżą w kaflu węzła.
- Nic w grze go jeszcze nie woła, więc wynik gry jest równy main z założenia. Złoty hash, skróty i tablice się nie zmieniają.

**Kawałek a cała trasa (uwaga z B3c5b).** Wybrałem złożenie trasy z kawałków, nie `pointAt` po kawałku. `pointAt` odejmuje długości odcinków po kolei od `s`, więc reszty po `at` odcinkach nie da się odtworzyć bez odcinków sprzed kawałka. Wynik `pointOn` (bisekcja po sumach) da się odtworzyć od `from`, ale na cięciu `s == from` należy do odcinka poprzedniego kawałka (`a + (b − a)·1` nie zawsze daje `b` co do bitu). Trasa jest jezdna tylko z wszystkimi kaflami, więc złożenie wystarcza i daje tę samą tablicę punktów. `pointAt`, `pointOn`, `projectOn` i `pointsAlong` liczą więc to samo co na main.

**Testy** (`packages/sim/test/traffic-tiles.test.ts`, 6 testów, ok. 1,4 s, najdłuższy, graf, 0,9 s):
- całe miasto: trasy złożone z kafli równe `TRAFFIC_ROUTES` przez `toEqual`, które porównuje liczby przez `Object.is`, więc co do bitu i z −0. To nowe tablice punktów, nie przekazane. `pointAt` i `pointOn` są równe main w ponad 10 000 punktów: na każdym cięciu, co 0,73 m i za końcami (test 6 briefu);
- graf: węzły `{route, s}` i krawędzie wychodzące każdego węzła (koszt, długość, łuk) w kolejności równe `laneGraph()`, a punkt węzła leży na trasie w 0,01 m;
- kolejność (test 2 w procesie): trzy kolejności wejścia kafli (indeks, odwrotna, przeplot), stan po połowie kafli i po wszystkich, dają ten sam kanoniczny zapis tras, dzielnic i grafu, równy czytnikowi otwartemu od razu z tymi kaflami;
- jezdność (warunek 2 k1528, test 5): trzy kawałki krótsze niż 5 m (Plac Zamkowy > Kowalska 2,57 m w `2_0`; Lubartowska > Królewska 2,32 m w `2_-1` i 3,86 m w `1_-1`). Bez ich kafla trasa jest duchem: dane z tabeli są dostępne, a `points` i `stops` rzucają błąd z nazwą kafla. Każda trasa poza tym kaflem jest jezdna. Po wejściu kafla ten sam obiekt jest trasą równą main;
- id z tabeli (warunek 3 k1528, test 4, semantycznie): rejestr wokół startu bez czterech kafli nabrzeża w slocie tablic i czytnik załadowany na nowo nad nim. Nad `2_2`, nad `9_0` z `10_1` i nad pięcioma pierwszymi kaflami id tras, id łańcuchów (`chainIdsOf`), dzielnice (`routeDistrict` całego miasta) i indeksy są równe main, a trasy jezdne są równe trasom main;
- odmowa: tabela i warstwa innego formatu, trasa spoza tabeli, kafel spoza indeksu.

**Sondy mutacyjne** (`b3c5c/mutate.py` w scratchpadzie, testy `traffic-tiles` i `traffic-layer`): 9 z 9 czerwonych. Wypróbowane mutacje: dzielnica z `ROAD_CHAINS` (łańcuchy wczytanych chunków), indeks trasy liczony przy odczycie `ROAD_CHAINS`, trasa jezdna przy jednym kaflu, duch oddający geometrię, duch podmieniony zamiast wypełniony, krawędzie węzła odwrotnie, kawałki w kolejności przyjścia, punkt cięcia dwa razy, zakręt na cięciu dwa razy.

**Pomiary** (mapa 0,95 km², 16 kafli, 109 tras; ekstrapolacja ×155 na Lublin): pomiar jednorazowy w teście poza commitem, mediana 7 przebiegów.
- Wejście kafla (parsowanie JSON i `enter`): od 0,02 ms (`2_-1`, 2 KB) do 0,51 ms (`3_1`, 91 KB). Całe miasto, czyli tabela i 16 warstw z tekstu ze złożeniem 109 tras, zajmuje 2,8 ms. Sieć liczona kodem gry w świeżym grafie modułów to dla porównania ok. 0,7 s, a graf policji (`laneGraph`) ok. 0,8–0,9 s.
- Pamięć (sterta po `gc`, z szumem wątku testów): tabela sama, czyli 109 duchów, zajmuje 79 KB, a cały czytnik 0,35–1,3 MB (dwa przebiegi). Na Lublin tabela trzymana stale to ok. 12 MB sterty (przy 4 MB tekstu z B3c5b), a warstwy tylko kafli w pamięci.
- Na Lublin wejście kafla zostaje poniżej 1 ms, bo warstwa kafla nie rośnie z mapą. Rośnie tylko tabela. Tego osobno nie mierzyłem, to szacunek: tabela to ok. 6% tekstu dzisiejszej sieci, więc jej otwarcie zajmuje dziś ok. 0,2 ms, a na Lublin ok. 30 ms.

**Czego c1 nie robi.** Testu w trzech procesach nie ma: czytnik nie ma stanu modułu, a moduły z własnym stanem (systemy) wchodzą w c2 i c3. Zasięg wczytania (test 3) i wezwanie radiowozu (test 1) należą do c2 i c4. Test strażnika z B3c5b (wywołanie `chainRefs` poza `road-chains.ts`) zostaje: test 4 sprawdza teraz to samo semantycznie, nad częścią miasta.

**Wzorce i różnice.**
- Linear Referencing (ISO 19148): kawałek to id trasy i miary. Różnica: gra nie liczy punktu po mierze na samym kawałku, tylko składa trasę (uzasadnienie wyżej).
- Pieczona sieć pasów czytana przez grę (ZoneGraph i MassTraffic w Unreal Engine 5) i dane trzymane stale (World Partition, „always loaded”) dla tabeli. Różnica wobec ZoneGraph: ZoneGraph łączy dane kafli przy wczytaniu (`ZoneGraphSubsystem` rejestruje dane każdego poziomu osobno), a u nas trasa jest jednym obiektem z jednym rozkładem jazdy. Jest jezdna dopiero ze wszystkimi kaflami, bo rozkład jazdy jest jeden na trasę.
- Symulacja poza zasięgiem uproszczona do rozkładu (LOD symulacji, „off-screen simulation” w Mass i City Sample): pojazd na duchu to trasa i miara z rozkładu, bez punktu. W c1 jest tylko kształt ducha, a systemy dochodzą w c3.
- Ghost (PoEAA, Lazy Load) jak chunki `MapTileRegistry`: błąd z nazwą zamiast innej wartości.

#### Wykonanie (B3c5c2, 10.12)
**Decyzja o porcie (architekt).** `MapTilePort` i `MapTileSyncPort` dostają wąską metodę `routes()`, a nie ogólne `file(name)` (Interface Segregation, jak `load` dla warstw). Tabela tras to jedyny plik obok indeksu, który gra trzyma cały, i żaden czytelnik kafli nie pyta o inny plik po nazwie. Ogólne `file(name)` otwierałoby port na dowolne pliki katalogu mapy, bez typu i bez kontroli, który plik jest którym. Mocnego powodu przeciw nie znalazłem.
- Port gry (`map-tiles-fetch.ts`) pobiera tabelę pod adresem ze skrótem (`?v=`, jak warstwy) i przyjmuje ją tylko wtedy, gdy rozmiar i SHA-256 tekstu są równe `index.routes`. Inna tabela dałaby węzłom grafu w kaflach indeksy tras innego miasta. Skrót liczy własny SHA-256 w czystym JS (`sha256.ts`, FIPS 180-4) na każdej stronie, bo strona otwarta po zwykłym HTTP z innego hosta niż localhost (telefon w sieci lokalnej) nie ma `crypto.subtle`, a jedna droga to jedna droga w testach. Tabela ma 26,6 kB i liczy się 0,5 ms (2,6 MB: 43 ms). Pytanie o tabelę przed indeksem to błąd.
- Port dysku (`diskTilePort`, `readRoutes`) czyta tabelę i sprawdza format.

**Rozwiązanie.**
- **Slot ruchu** (`content/lublin/traffic-slot.ts`, jak `tile-slot.ts`: `globalThis`, bez importów w czasie działania). Trzyma źródło sieci:
  - `net`: czytnik, który gra otworzyła (`boot.ts` przez `openMapTiles`);
  - `tiles`: pliki wszystkich kafli z dysku (`tiles-install.ts`: testy i narzędzia), z których symulacja przy pierwszym użyciu robi czytnik;
  - `own`: sieć narzędzia liczona przez nie samo w jego grafie modułów (`osm:props`, który piecze kafle, więc nie może ich czytać).
- **`TrafficLayers`** (`content/lublin/traffic-layers.ts`) to czytnik `TrafficTiles` z c1, kawałki kafli w pamięci dla czytelników odcinków przy punkcie i pierścień. `TrafficTiles` ma 20 członów (granica zapadki ADR-0031), więc nic do niego nie doszło.
- **Pierścień warstwy `traffic`** (`TrafficRing`, tylko indeks i tabela) jest szerszy niż pierścień treści:
  - kafle z trasami, których kawałki dochodzą na `LANE_READ_REACH` (3 m) do chunka kafla treści;
  - każdy kafel trasy, której pudełko z tabeli leży w `TRAFFIC_RANGE.high.radius` (260 m) od gracza (domknięcie). Trasa jezdna zostaje do ćwierci kafla dalej (histereza).

  `TRAFFIC_RANGE` przeszło do lekkiego `traffic-lane.ts`, żeby pierścień nie ładował sieci.
- **Pudełko kawałków kafla** to pudełko jego chunków powiększone o `PIECE_OVERHANG` (2,5 m; zmierzone najwięcej 2,03 m, test pilnuje każdego kawałka). Pudełko jest wypukłe, więc leżą w nim też odcinki kawałków.
- **`openMapTiles`** pobiera razem z indeksem tabelę tras. Bez punktu bierze warstwy `traffic` wszystkich kafli. Z punktem bierze warstwy pierścienia wokół kafli treści, gdy przyjdzie tabela.
- **`enterMapTiles(held, port, ids, traffic)`**: warstwa `traffic` to trzecia warstwa wejścia kafla treści, gdy jeszcze jej nie ma. Kafle samej warstwy ruchu (`TrafficLayers.toEnter`) wchodzą osobno. Każda warstwa jest pobierana raz. Kafel, którego warstwa nie przyszła, zostaje poza pamięcią z treścią i jest nazwany ponownie (Retry), jak treść. `openMapTiles` zwraca `HeldTiles` (`registry`, `traffic`).
- **`TRAFFIC_ROUTES = trafficNet().routes`**: import gry nie liczy sieci. `TRAFFIC_LANES`, `JUNCTION_ROUTES` i `CITY_ROUTES` nie są już liczone przy imporcie; testy i pieczenie biorą je z funkcji `traffic-net.ts`. `@seki/sim` wystawia `TRAFFIC_ROUTES` zamiast `trafficRoutes`.
- **Czytelnicy odcinków przy punkcie** (`byLane` aut zaparkowanych, `onCarLane` tłumu, `nearCarLane` barier) biorą kawałki kafli, których pudełko leży w ich zasięgu od punktu (`tilesNear`, odległość euklidesowa). Każdy kafel ma własną siatkę odcinków, liczoną przy pierwszym pytaniu w jego pobliżu (`perTilePieces`). Kafel, który jest potrzebny, a nie ma go w pamięci, daje błąd z nazwą, nigdy odpowiedzi „brak pasa”. Pytanie dalej niż `LANE_READ_REACH` też jest błędem, bo pierścień takiego zasięgu nie trzyma.
- **Równość z main bez wyjątku.** Odległość trasy w `projectOn` to minimum po jej odcinkach liczonych tym samym wzorem, więc pytanie po odcinkach kawałków daje ten sam wynik logiczny. Odcinki z `streetSegments` (rampa P-1) dzielą się odcinek po odcinku, a `ownWay` jest w tabeli.
- **Narzędzia.**
  - `traffic-bake.ts` liczy trasy i pasy z całego miasta (`trafficRoutes`, `trafficLanes`). Graf liczy nad `TRAFFIC_ROUTES`: w `osm:props` to sieć własna przebiegu, w teście sieć z kafli, którą test pieczenia trzyma równą sieci liczonej.
  - `props-build.ts` ustawia źródło `own`, jeśli nic go nie ustawiło. Tłum (`crowd-clear`) omija więc pasy sieci tego przebiegu, jak dotąd.
  - `tables:check` jest zgodny (67 tablic), więc `osm:props` daje te same bajty.

**Warunki kuratora i weryfikatora.**
- W1 (k1528, kb3c5c1): test „gives the game the table's routes over the tiles round the start…” (`traffic-layers.test.ts`). Rejestr wokół startu ma kafle nabrzeża poza pamięcią, a czytnik ma pierścień startu. Moduł gry `content/traffic` jest ładowany na nowo nad nimi. `TRAFFIC_ROUTES` ma id i kolejność main, dzielnice z tabeli są równe `routeDistrict` main, a trasy jezdne są równe main. Każda trasa w zasięgu ruchu od startu jest jezdna, a reszta to duchy. Test aut zaparkowanych nad rejestrem wokół startu (`tile-registry-parked.test.ts`) nie podmienia już sieci (`vi.mock` usunięty): `byLane` czyta kafle. Dzielnice na ścieżce gry wejdą z rewirami w c4.
- W2 (kb3c5c1): test „answers near any point of every tile as main…”. Dla każdego z 16 kafli czytnik ma tylko pierścień tego kafla. W ponad 50 000 punktów nad jego chunkami (siatka 4,1 m i punkty wokół kawałków sąsiadów w zasięgu czytelników) `byLane` (2,3 i 2,425 m), `onCarLane` i `nearCarLane` (1,3 i 1,5 m) są równe kodowi main nad całymi trasami. W ponad 50 punktach odpowiedź „pas” pochodzi tylko z kafla sąsiada, a czytnik bez pierścienia rzuca błąd z nazwą brakującego kafla.
- `piecesMeet` sprawdza też, że ostatni kawałek kończy się na długości trasy z tabeli (`to === length`; dziś równe co do bitu dla 109 tras).
- Wejście kafla do `TrafficTiles` jest całe albo żadne (poprawka po weryfikacji vb3c5c2): trasy, które kafel domyka, są sprawdzane (`piecesMeet`) przed dopisaniem czegokolwiek z warstwy. Warstwa z uciętym kawałkiem rzuca i zostawia kafel poza pamięcią, a ponowienie z poprawną warstwą daje trasę równą main. Wcześniej kafel zostawał oznaczony jako wczytany i trasa zostawała duchem na zawsze.
- `TrafficTiles` bez nowych członów; nowe pola są w `TrafficLayers` i `TrafficRing`.
- Duch: systemy go nie logują; czytelnicy przy punkcie czytają z ducha tylko pola tabeli (`use`, `ownWay`).
- Kolejność w trzech procesach: `traffic-order.test.ts` uruchamia trzy procesy node (`fixtures/traffic-order-make.mjs`, moduły gry przez module runner Vite). Każdy ma połowę kafli przy ładowaniu modułów gry (trasy-duchy), pyta czytelników, a resztę wpuszcza we własnej kolejności (indeks, odwrotna, co drugi). Skrót tras, dzielnic, grafu i odpowiedzi czytelników jest jeden i równy skrótowi sieci liczonej w teście z całego miasta.

**Sondy mutacyjne** (`b3c5c2/mutate.py` w scratchpadzie): 16 sond, każda sama, jej testy uruchomione, plik przywrócony. Czerwone: `TRAFFIC_ROUTES` z sieci liczonej z chunków w pamięci (W1), trasy w kolejności przyjścia kafli, kafel potrzebny i nieobecny pominięty zamiast błędu, pierścień bez nawisu kawałków, kafle przy punkcie tylko z własnego kafla, `PIECE_OVERHANG` 1 m, `byLane` z pasami dostaw, `onCarLane` bez `ownWay`, `nearCarLane` bez ostatniego odcinka kawałka, pierścień bez domknięcia tras, bez histerezy, warstwa, która nie przyszła, nienazwana ponownie, treść wpuszczona mimo braku warstwy `traffic`, port sprawdzający sam rozmiar, `piecesMeet` bez końca trasy. Jedna sonda (czytnik liczący sieć z chunków przez `require`) nie dała się zbudować w ESM i jest wyłączona; tę samą drogę łapie pierwsza. Sonda „bez domknięcia” była najpierw zielona: przy starcie domknięcie nie dodaje kafli ponad sąsiadów treści. Doszedł test domknięcia z środka każdego kafla bez kafli treści i sonda jest czerwona.

**Pomiary** (mapa 0,95 km², 16 kafli, 109 tras):
- Import `@seki/sim` w teście (node, mediana 7 przebiegów na zmianę): z siecią liczoną przy imporcie (droga main, źródło `own`) 770 ms, z siecią z kafli 143 ms. `openMapTiles` z dysku (indeks, tabela tras, wszystkie warstwy) 63 ms.
- Pierścień warstwy `traffic` (`ring-stats.py`): start 12 kafli treści i 12 kafli ruchu, 87 ze 109 tras jezdnych, 32 trasy w zasięgu ruchu; samo domknięcie bez sąsiadów treści to 8 kafli. Nabrzeże: 6 kafli treści, 9 kafli ruchu (+2_0, 2_1, 2_2).
- W4 zmierzone już teraz: w trzech punktach (start, nabrzeże, koniec nabrzeża) i trzech zasięgach treści żadna trasa jezdna w zasięgu nie ma `then` do ducha.
- Pamięci sterty nie zmierzyłem wiarygodnie (bez `gc` w wątku testu wyniki skaczą o ±20 MB).

**Wzorce i różnice.**
- Ports and Adapters (Cockburn): `routes()` w porcie core, dwa adaptery (fetch, dysk). Różnica: kontrola skrótu i rozmiaru jest w adapterze gry, a nie w porcie, bo tylko sieć może dać inny plik.
- Repository (Fowler, PoEAA) dla tabeli tras: `TrafficTiles` daje trasy po id i indeksie, a skąd przyszły, wie tylko port.
- Streaming z pierścieniami (World Partition w Unreal Engine 5, warstwy danych w czasie działania): warstwa `traffic` ma własny, szerszy pierścień niż treść. Różnica: pierścień to nie promień, tylko domknięcie tras w zasięgu ruchu (jednostką ruchu jest cała trasa z jednym rozkładem) i sąsiedzi kafli treści w zasięgu czytelników.
- Virtual Proxy i duch (PoEAA, Lazy Load): trasa bez wszystkich kafli to duch jak w c1. Odczyt przy punkcie bez kafla to błąd z nazwą, jak chunk-duch `MapTileRegistry`.
- Spatial Partition (Nystrom, „Game Programming Patterns”) w dwóch poziomach: pudełka kafli i siatka odcinków w kaflu, jak `chunksNearPoint` i `perChunk` (B3c2b).

**Czego c2 nie robi.**
- Gra przy starcie dalej wczytuje całe miasto (`installMapTilesAsync`), bo systemy (`traffic-system` z `boxes` przy imporcie, ciała pojazdów, policja) czytają punkty wszystkich tras. To krok c3 i c4.
- Strumieniowania w czasie gry (`toEnter` z pętli sesji) jeszcze nie ma. To krok B3c6.
- Rewiry i `routeDistrict` czytają `ROAD_CHAINS` (krok c4).
- Mapa miasta (`buildCityMap`) czyta jeszcze `ground` czterech chunków: pomosty pod grupami sceny Krakowskiego (`krakowskie-1-0`, wysokość `DISTRICT_M0_PROPS` przez `groundY`), nawierzchnie pod autami myjni (`krakowskie-2-0` i `krakowskie-2-1`, `onPaving` i `surfaceLiftAt`) i pomosty, które czyta sama mapa przez `groundAt`, odróżniając pomost od bloku (`stare-miasto-1-0`, `city-map.ts`). Na main zasłaniała to sieć liczona przy imporcie, która wcześniej wypełniła leniwe wysokości. `city-map-layer.test.ts` dopuszcza dokładnie te cztery odczyty i je nazywa. Sam przenos pomostów do warstwy `map` nie wystarczy: przed c3 warstwa gry mapy jest pieczona albo chunki scen są w pierścieniu treści (warunek kuratora W5a).

#### Wykonanie (B3c5c3a, 10.12)
Krok przed c3, warunek kuratora W5a (kb3c5c2 §5 i §6): warstwa gry mapy miasta nie czyta treści chunków. Symulacja, zapis, kafle i tablice mapy się nie zmieniają.

**Wybór: wariant A, tablica pieczona.** Wariant B (chunki scen przypięte do pierścienia treści) odrzuciłem z trzech powodów:
- Warstwa gry mapy to tylko propsy scen (`GAME_SCENES`, W-3, Trasa Podziemna): 338 bloków, 56 pomostów, 12 linków i 1 woda z 8 chunków, 22 KB tekstu. Rośnie ze scenami, a nie z mapą. Jedna tablica wystarcza na cały Lublin i nie trzeba jej dzielić na kafle.
- B trzymałby stale treść kafli pod scenami (dziś Krakowskie i Stare Miasto), a każda nowa scena dokładałaby kafel na zawsze. Pierścień treści przestałby wtedy zależeć tylko od położenia gracza.
- Pieczenie nie wymaga przenoszenia logiki do importu. Klasyfikacja (`buildDistrictMap`) jest w app, a sceny w sim, więc tablicę piecze test app nad całym miastem w trybie zapisu (jak `rooms:write`), a nie `osm:props`, który app nie zna. Dlatego tablica nie jest pod `tables:check`, tylko pod testem równości pieczenia.

**Rozwiązanie.**
- `packages/app/src/city-map-game.generated.ts`: wynik `buildDistrictMap` nad propsami scen i chodnikami (`bounds`, `blocks`, `streets`, `decks`, `links`, `water`), w kolejności propsów. Prostokąt zapisany jest jako `[x, z, w, d]`, a link jako `[rodzaj, x, z]`. Liczby mają najkrótszy zapis, który odczytuje się co do bitu, z `-0` zachowanym. Kształt tablicy opisuje `city-map-game-table.ts`.
- `city-map-game.ts`, `cityMapGame()`: odczyt tablicy (Repository), przy każdym wywołaniu nowe obiekty. Pole, którego tablica nie ma, zostaje nieobecne, jak w `buildDistrictMap`.
- `buildCityMap` bierze warstwę gry z tablicy. Nie importuje już `gamePropsOf`, `ground`, `WORLD_CHUNKS`, `buildDistrictMap` ani `sidewalkProps`.
- `pnpm map:bake` (`CITY_MAP_BAKE=write vitest run packages/app/test/city-map-game.test.ts`) pisze tablicę od nowa. Robi to też `merge:main` po `osm:build` i `osm:props`, bo pieczenie czyta tablice mapy.
- Obliczenie, które pieczenie zapisuje (kod `buildCityMap` z main), i zapis tablicy są w `packages/app/test/fixtures/city-map-game.ts`.
- ESLint traktuje `packages/app/src/*.generated.ts` jak inne tablice danych, czyli bez limitu linii.

**Testy (W5a).**
- `city-map-game.test.ts` „is the table the game's scenes give…”: tekst tablicy na dysku jest równy tekstowi z wyniku liczonego z treści całego miasta, a `cityMapGame()` daje ten wynik przez `toEqual` (liczby przez `Object.is`). Zmiana scen bez tablicy albo tablicy bez scen daje czerwony test z poleceniem `pnpm map:bake`.
- „makes the whole city's map over the tiles round the quay…”: rejestr wokół nabrzeża (`NABRZEZE` z `sim/test/fixtures/tile-registry.ts`, czyli `QUAY` z `tile-ghosts.ts` w engine). Kafle czterech chunków pod scenami (`krakowskie-1-0`, `krakowskie-2-0`, `krakowskie-2-1`, `stare-miasto-1-0`) są poza pamięcią. Moduły `city-map` i sim są ładowane od nowa, a `buildCityMap` przy zamkniętych duchach daje mapę głęboko równą mapie z treści całego miasta. Lista odczytów zamkniętych duchów (treść i meble) ma być pusta.
  - Duchy są otwarte w czasie ładowania modułów, jak w `tile-ghosts.ts`, bo import sim czyta jeszcze teren Krakowskiego (uwagi niżej).
  - Lista odczytów łapie też czytelnika, który złapie błąd ducha, i ducha, który odpowiada.
- `city-map-layer.test.ts`: lista dozwolonych odczytów treści jest pusta. Komentarz wymienia cztery dawne odczyty (pomosty i nawierzchnie).
- Czas: oba pliki razem 2–3,3 s z importem. Najdłuższy test (rejestr wokół nabrzeża z ponownym ładowaniem modułów) trwa 0,4 s, a w pełnym przebiegu app cały plik 0,7 s.

**Sondy mutacyjne** (`b3c5c3a/mutate.py` w scratchpadzie, każda sama, pliki przywrócone): czerwone są
- mapa liczona z treści (kod main): duch rzuca „not loaded”, a lista odczytów ma 4 klucze;
- kod main z duchem zwracającym `[]` zamiast błędu (W5a): czerwona lista odczytów;
- jedna liczba tablicy zmieniona bez kodu;
- grupa `WRECK` M0 przesunięta o 0,5 m bez tablicy;
- próg pomostu `RAISED` 2 → 3 m;
- odczyt tablicy gubiący wodę;
- odczyt tablicy z linkami bez rodzaju.

Znalezisko: przy kodzie main i duchu `[]` samo `toEqual` mapy jest **zielone**, a czerwona jest tylko lista odczytów. Prostokąty mapy nie mają wysokości, a klasyfikacja pomost/blok jest względna: wysokość rekwizytu i `groundAt` czytają ten sam brakujący grunt i przesuwają się razem. Na dzisiejszych danych ciche zastępstwo nie przestawia więc klasyfikacji, choć mogłoby przy rekwizycie stojącym na innym gruncie niż ten pod jego środkiem. Dlatego test pilnuje odczytów, a nie tylko wyniku. Duch `[]` przy mapie pieczonej daje zielony test, zgodnie z oczekiwaniem, bo mapa nic nie czyta.

**Pomiary** (mapa 0,95 km², node, świeży graf modułów, mediana 5 przebiegów; sonda `b3c5c3a/probe/p-time.test.ts` poza commitem):
- `buildCityMap` trwa 30 ms na main i 17 ms z tablicą;
- tablica ma 22,2 KB tekstu i 4,5 KB po gzip, a paczka rośnie o mniej więcej tyle;
- pamięci nie mierzyłem: tablica to 407 krotek, a warstwa gry była dotąd liczona przy starcie sesji.

**Wzorce i różnice.**
- Dane pieczone offline i czytane w grze: NavMesh bake w Unity, minimapa i HLOD World Partition w Unreal Engine 5, budowane w edytorze z poziomów. Różnica: piecze test w trybie zapisu, a nie edytor ani import. Zgodność sprawdza test równości tekstu (jak tablice mapy po 16.11 bez odcisku wejść), a nie odcisk wejść.
- Repository (Fowler, PoEAA): mapa czyta warstwę gry przez `cityMapGame()` i nie wie, skąd ona pochodzi.
- Ghost (PoEAA) w teście: duchy rejestru zamknięte w czasie budowy mapy, odczyty zapisywane, jak w `tile-ghosts.ts`.

**Czego B3c5c3a nie robi i uwagi do c3.**
- Import sim nad rejestrem wokół nabrzeża czyta teren chunków Krakowskiego i Starego Miasta: `LANDING_TOP` w `alchemia/arkady.ts` woła `mapHeight` przy ładowaniu modułu. Gra startująca bez tych kafli w pamięci padnie przy imporcie. Dziś to bez skutku, bo gra wczytuje całe miasto (`installMapTilesAsync`). Do B3c6 (start i strumieniowanie z dala od Krakowskiego) albo do osobnego kroku: wysokość leniwa albo pieczona.
- Scena zmieniona bez `pnpm map:bake` daje czerwony test w PR (`vitest related` obejmuje test, bo importuje sim), a nie złą mapę.
- W5b i W4 należą do c3, bez zmian. Uwaga weryfikatora vb3c5c2 o kształcie `nodes` i `edges` w `TrafficTiles.take` (sprawdzany przed zapisem razem z resztą) też zostaje na c3.

#### Wykonanie (B3c5c3b, 10.12)
Krok przed c3, warunek kuratora W6 (kb3c5c3a §4): moduły gry ładują się nad samym pierścieniem gracza i nie czytają treści żadnego chunka spoza niego. Na main import `@seki/sim` czytał 5 kluczy (teren `krakowskie-2-0/2-1` i `stare-miasto-0-0/0-1`, meble `krakowskie-2-1`), a import `city-map` 115 kluczy z 23 chunków. Nad pierścieniem startu import `city-map` rzucał na `nabrzeze-0-0`, a nad pierścieniem nabrzeża import sim rzucał na `krakowskie-2-1`. Symulacja, zapis, kafle i tablice mapy się nie zmieniają.

**Odczyty przy imporcie: sonda zamiast listy.** Sonda zapisująca każde miejsce wywołania (nie tylko pierwszy odczyt klucza) znalazła na main 14 miejsc. Dalsze wyszły dopiero przy duchach zamkniętych od początku, bo kryły się za wspólnymi pamięciami podręcznymi (pierwszy czytelnik budował `INTERIORS` albo stacje metra dla wszystkich następnych). Pełna lista:
- sim: `arkady.ts` (`LANDING_TOP`, `ARKADY_PAVEMENT`), `plaza.ts` (`T2_PADS`, siatka chunka), `terraces.ts` (`T0_LINE`, siatka chunka), `sites.ts` (`CAR_WASH_PLACE`, `CLINIC_SITE`, `KOI_SITE`, `TRASA_PODZIEMNA`), `deptak-stalls.ts` (`DEPTAK_STALLS/KIOSKS`, potem `DEPTAK_PROPS`);
- app: `presenters/metro-map.ts` (`NEAR_POINTS`, `METRO_ENTRANCES`), `metro.ts` (`METRO_STATION_NAMES`), `city-map.ts` (`PLATFORMS` z `METRO_PLATFORMS`), `gps/walk-pages.ts` (wejścia metra w `CITY`);
- engine (z `game-session` przez `controls.ts`): `room-lights.ts`, `alchemia-lights.ts`, `alchemia-geometry.ts`, `deptak-signs.ts`, `deptak-night-geometry.ts`, `w3-interior-cull.ts`, `w3-view.ts`, `w3-inside-geometry.ts`, `underground-cull.ts`, `cell-builder.ts`, `skyline-landmarks.ts`.

Po zmianie sonda nad całym miastem (sim, app, engine, persistence, narrative) widzi 0 odczytów. Nad pierścieniami startu i nabrzeża wszystkie moduły się ładują, a odczytów duchów jest 0.

**Wybór per stała.** Leniwie (przy pierwszym czytelniku, z kaflem pod spodem albo z głośnym błędem ducha) albo pieczone pod testem równości:
- `LANDING_TOP`, `ARKADY_PAVEMENT`, `ARKADY_PIECES`, `ARKADY_PAVEMENT_PROP`: **leniwie** (`lazyArray`, `lazyFields`). Ich czytelnicy (`ALCHEMIA_PROPS`, budowa Arkad w silniku, narzędzia) są już leniwi. Płyty chodnika biorą wysokość z kilkudziesięciu punktów NMT, więc tablica byłaby duża i rosłaby z każdą zmianą sceny.
- `DEPTAK_STALLS`, `DEPTAK_KIOSKS`, `DEPTAK_PROPS`: **leniwie**. To meble jednego chunka, a czytelnicy (`DEPTAK`, `DEPTAK_CROWD`, `C7_PROPS`) są leniwi.
- `CAR_WASH_PLACE.y`, podłogi `CLINIC_SITE` i `KOI_SITE`, `TRASA_PODZIEMNA.door/floor`: **pieczone** jako `SITE_HEIGHTS` w `lublin/sites.ts`, cztery liczby NMT co do centymetra z punktem, w którym je zmierzono. Leniwe wysokości rozlałyby się na dziesiątki stałych liczonych przy imporcie z tych liczb (skorupy pokoi, drzwi i miejsca budzenia w `interiors.ts`, scena myjni, pady w `PADS`, `HAND_PASSAGES`, `BUILDING_CUTS`). Pieczona liczba nie zależy od kafla. Test `baked-terrain.test.ts` czyta każdą z kafli (`rawHeight`) i przy zmianie importu pada z nazwą miejsca.
- Siatka pod padami `T0_LINE` i `T2_PADS` (punkty siatki pod arkadą): **pieczona** jako `ALCHEMIA_GRIDS` w `alchemia/grids.ts` (początek i oczko siatki `krakowskie-2-1` i `stare-miasto-0-1`). Prostokąty padów muszą być znane bez kafla, bo teren każdego chunka wybiera pady po prostokątach (`shapeGrid` filtruje wszystkie `PADS`). Leniwe `PADS` czytałyby więc teren Arkad przy kształtowaniu dowolnego chunka, także na nabrzeżu. Oczko zależy od chunka (2,5 albo 5 m), więc to dane, a nie stała formatu. Ten sam test czyta siatki z kafli.
- `NEAR_POINTS` (kiosk metra): **pieczone** w `packages/app/src/metro-near.generated.ts` (9 punktów sklepów i zleceniodawców). Kiosk pokazuje, co jest blisko dowolnej stacji, a pozycje aktorów leżą przy ścianach mapy w całym mieście. Leniwość tylko przesunęłaby odczyt całego miasta na otwarcie kiosku. Pisze je `pnpm map:bake`, a `metro-near.test.ts` sprawdza równość tekstu i kartę każdej stacji z kartą liczoną z treści.
- `METRO_ENTRANCES` (app), stacje w `metroLayerVm`, `metroNear`, `metroMapVm` i `METRO_STATION_NAMES`: **bez odczytu**, z planu (`metroStationSite`, `METRO_STATION_SITES`, `METRO_ENTRANCE_SITES` w sim). Nazwa, dzielnica, węzeł i miejsca wejść są znane bez terenu, a stacja budowana dla samej nazwy czytała teren pod wszystkimi pawilonami.
- Mapa miasta, nazwy wnętrz i budynki usuwane przez sceny: **pieczone** w tej samej tablicy co warstwa gry (`city-map-game.generated.ts`, pola `interiors` i `cleared`). Bez okna otwarcia `buildCityMap` czytał `INTERIORS` (perony metra pod terenem, wnętrza kanału przy budynkach) i `clearedBuilding` (bloki W-3 na terenie nabrzeża). Nad pierścieniem startu mapa rzucała więc na nabrzeżu. To ten sam wzorzec co B3c5c3a, a `pnpm map:bake` pisze obie tablice.
- Silnik (`ROOM_LAMPS`, `ALCHEMIA_LAMPS`, `DEPTAK_SIGNS`, `SKYLINE_LANDMARKS`; zbiory `TIER_SET`, `NIGHT_SET`, pokoje W-3 i P-2, `SHAFTS` komórek, wejścia `walk-pages`): **leniwie**. To dane rysowania i ścieżek czytane przy budowie, więc odkładamy je do pierwszego użycia. `LIT_ROOMS` liczymy z miejsc peronów, bez terenu. Sim eksportuje do tego `lazy` i `lazyArray`.

Zasada z k1498 jest zachowana. `lazy`, `lazyArray`, `lazyFields` i pamięć `roomLamps` zapisują wartość dopiero po udanym obliczeniu, a błąd ducha zostawia je nieobliczone. Żaden czytelnik nie łapie tego błędu.

**Wzorce i różnice.**
- Lazy Load jako Virtual Proxy (Fowler, PoEAA; GoF Proxy). Eksport zachowuje nazwę i typ, a praca rusza przy pierwszym czytelniku. Różnica: błąd ducha nie zostaje w pamięci. Wzorzec zakłada pewne źródło, a nasze bywa nieobecne, więc następny odczyt po wejściu kafla liczy od nowa.
- Dane pieczone offline i czytane w grze (Unity NavMesh bake, minimapa i HLOD w World Partition UE5), w dwóch postaciach:
  - tablice pisane przez test w trybie zapisu (`metro-near`, pola mapy), jak w B3c5c3a;
  - kilka liczb pieczonych ręcznie (`SITE_HEIGHTS`, `ALCHEMIA_GRIDS`) pod testem, który czyta je z kafli. Tu różnica jest taka, że nie piszemy ich automatycznie. Zmieniają się tylko przy nowym NMT albo siatce, a wtedy test pada z nazwą miejsca.
- Ghost (PoEAA) w testach: rejestr z duchami zamkniętymi od początku (`fixtures/ring-ghosts.ts`), każdy odczyt zapisany przed błędem.

**Testy (W6).**
- `packages/app/test/import-over-ring.test.ts`: `@seki/sim`, `city-map`, `presenters/metro-map` i `game-session` (z nim silnik) ładowane od nowa nad `round(START)` i `round(NABRZEZE)`, duchy zamknięte od początku. Wynik: zero błędów i pusta lista odczytów. Moduły są przetransformowane raz w `beforeAll`, więc test mierzy samo ładowanie (0,27 s na pierścień).
- `city-map-game.test.ts` (W5a): moduły ładowane bez okna, `buildCityMap` nad pierścieniem nabrzeża i startu równy mapie z treści, lista odczytów pusta.
- `baked-terrain.test.ts`: `SITE_HEIGHTS` i `ALCHEMIA_GRIDS` równe kaflom.
- `metro-near.test.ts`: tablica równa tekstowi z treści, `metroNear` każdej stacji równe liczonemu z treści.
- Równość z main nad całym miastem: zrzut JSON 26 wartości z kopii main i z gałęzi jest identyczny co do bajtu. Wartości: wszystkie stałe wyżej, `PADS`, `buildCityMap()`, `metroLayerVm`, `metroNear` i `metroMapVm` każdej stacji, lampy i znaki silnika. Sonda `b3c5c3b/probe/p-dump.test.ts` w scratchpadzie, poza commitem.

**Sondy mutacyjne** (`b3c5c3b/mutate.py`, każda osobno, pliki przywrócone): czerwonych jest 12 z 12:
- kod main przy imporcie (W6): `NEAR_POINTS`, `METRO_ENTRANCES` ze stacji, `CAR_WASH_PLACE.y` z `rawHeight`, `LANDING_TOP`, `DEPTAK_STALLS`, siatka T2 z `chunk.terrain`, `ROOM_LAMPS`;
- `buildCityMap` (W5a): `INTERIORS` i `clearedBuilding`;
- pieczenie: wysokość kliniki +1 cm, oczko `stare-miasto-0-1` 5 m i jedna liczba tablicy kiosku.

`pnpm map:bake` przy zmienionych obu tablicach kończy się kodem 0 i przywraca je co do bajtu (U1 z kb3c5c3a).

**Czego B3c5c3b nie robi, uwagi do c3 i B3c6.**
- W6 dotyczy importu i startu mapy. Czytelnicy w czasie gry dalej biorą całość naraz:
  - `INTERIORS` i `interiors()` (`interiorAt` w każdym kroku) budują perony wszystkich stacji;
  - `METRO_STATIONS` i `kioskAt` budują wszystkie wejścia;
  - lampy pokoi i Alchemii czytają `INTERIORS`;
  - `SHAFTS` biorą cięcia całego miasta;
  - sylwetka zamku (`SKYLINE_LANDMARKS`) jest dla oka daleko od zamku, czyli właśnie wtedy, gdy jego kafla nie ma.
  
  Przy grze trzymającej sam pierścień (B3c6) to głośne błędy ducha. Do zrobienia wtedy: wnętrza i stacje leniwe per wpis (rooms z planu) albo pieczone, sylwetka zamku pieczona.
- Test silnika `tile-ghosts.ts` dalej otwiera duchy w czasie ładowania modułów. Po W6 może je zamknąć od początku, ale to obszar Rendering, więc zostawiamy go do decyzji właściciela.
- W5b, W4 i kształt `nodes`/`edges` w `TrafficTiles.take` (vb3c5c2) zostają na c3 bez zmian.

#### Wykonanie (B3c5c3, 10.12)
Krok c3 w zakresie z polecenia użytkownika 10.12: warunki kuratora W5b i W4, kształt warstwy w `TrafficTiles.take` (vb3c5c2) i W6a. Systemy ruchu (pojazdy na duchach, `then` w ducha kończy gościa) zostają poza tym krokiem, bo gra dalej wczytuje całe miasto (`installMapTilesAsync`). Wynik gry jest równy main: złoty hash, `hashes:check`, `tables:check`, orto i skan bez zmian, zapis nietknięty.

**W5b: punkty, o które gra pyta pasy.** Test `packages/sim/test/traffic-asked.test.ts` w świeżym grafie modułów (oprawa pliku `beforeAll`) układa treść całego miasta nad czytnikiem wszystkich kafli, który zapisuje każde pytanie `tilesNear` razem z właścicielem:
- tłum chunka (`chunkCrowdLanes`, `onCarLane` w `clearRun`): kafel chunka;
- auta zaparkowane działki (`parkedCarsInLot`, `byLane` w `fits` i `endsOffLanes`): kafel działki (działka to kafel, B3c4);
- bariery chunka (`chunkBarriers`, `nearCarLane` w `clearRuns`): kafel chunka. Pasy tłumu całego miasta (`crowdGrid`) są ułożone przed barierami bez zapisu, a działki sąsiadów (`lotsNear`) już wcześniej, więc pytanie zagnieżdżonego obliczenia liczy się u jego właściciela.

Dla każdego kafla czytnik ma potem tylko pierścień tego kafla (`wanted` bez punktu, z samym kaflem treści), a każde zapisane pytanie dostaje tę samą odpowiedź co kod main nad całymi trasami. Wynik: 59 348 pytań (tłum 12 706, auta 2 361, bariery 44 281), 0 błędów „not loaded”, 0 różnic. 2 380 odpowiedzi to „pas blisko”, w tym 26 tylko z kafla sąsiada.

Zapytań poza pierścieniem nie było ani przed zmianą, ani po niej. Pierścień trzymał je jednak dzięki geometrii, a nie z konstrukcji. Dowód pierścienia z c2 zakładał punkt w chunkach kafla: pudełko chunków + `LANE_READ_REACH` 3 m. Tymczasem 14 punktów tłumu leży do 1,34 m poza chunkami swojego kafla (pętla wokół ulicy przechodzi przez krawędź chunka). Z zasięgiem 2,6 m daje to 3,94 m:
- `krakowskie-0-0`: 4 punkty;
- `krakowskie-1-1`: 2;
- `krakowskie-2-0`: 2;
- `krakowskie-2-1`: 5 (najdalej 1,34 m, (271,83; −21,34), kafel 1_0, punkt na 1_-1);
- `stare-miasto-0-1`: 1.

Odpowiedź była dobra tylko dlatego, że pudełko kawałków sąsiada (z `PIECE_OVERHANG`) zachodzi na chunki kafla. Poprawka u przyczyny, czyli w zakresie pierścienia: `ASK_OVERHANG` (2 m) dochodzi do zasięgu, w którym pierścień bierze kafle sąsiadów (`LANE_READ_REACH + ASK_OVERHANG` od chunków kafla treści). Test pilnuje, że:
- żadne pytanie tłumu nie leży dalej niż `ASK_OVERHANG` od chunków kafla;
- pytania barier (linie przycięte do chunka przez import) i aut (ciało w działce, `bodyInLot`) leżą w chunkach kafla (0 m).

Pierścień każdego z 16 kafli i pierścień przy każdym punkcie siatki co 32 m z pierścieniem treści są bez zmian (sonda z kopią `TrafficRing` z main). Zmian poza sim i app nie trzeba.

`chunkCrowdLanes(chunk)` (`content/crowd.ts`) to tłum jednego chunka z niego samego. `crowdLanes` składa z niego to samo co dotąd, w tej samej kolejności: najpierw ulice wszystkich chunków, potem place, na końcu sceny. To też kształt potrzebny w B3c6, gdzie tłum będzie liczony per chunk.

**W4: `then` w zasięgu.** Domknięcie w `TrafficRing.wanted` bierze teraz także trasy, w które trasa w zasięgu przechodzi (`then`), i dalej, aż do trasy bez `then` albo już wziętej. To domknięcie grafu w zasięgu, czyli osiągalność po krawędziach `then`. Test „drives on from every route within the traffic's range along a whole one…” (`traffic-layers.test.ts`) sprawdza środki 16 kafli i siatkę co ćwierć kafla (862 punkty). W każdym punkcie liczy samo domknięcie i domknięcie z pierścieniem treści (`MAP_TILE_DRAW_RADIUS`). Każda trasa, której pudełko leży w `TRAFFIC_RANGE.high`, jest jezdna, a każda trasa po niej przez `then` też.

Dziś `then` mają 3 trasy (Bajkowskiego ×2 i `alchemia-p1:out`), wszystkie do trasy 106 (Lubartowska > Królewska, kafle 1_-1 i 2_-1). Na kodzie main test pada: przy samym domknięciu trasa 106 jest duchem w 26 parach (punkt, trasa), bo kafel 2_-1 nie wchodzi. Z pierścieniem treści różnic nie ma ani przed, ani po. W grze zawsze jest pierścień treści, więc wynik gry się nie zmienia. Sonda porównująca `wanted` z main w 34 320 wywołaniach (siatka co 32 m wokół mapy, dwa rodzaje treści, trzy warianty histerezy):
- z pierścieniem treści: 0 różnic;
- samo domknięcie: 153 różnice, każda to dodany kafel 2_-1.

Druga część testu zmienia tabelę tak, że trasa z `then` przechodzi w trasę na nabrzeżu. Wtedy kafle tamtej trasy wchodzą razem z nią, choć bez zmiany tabeli żaden z nich nie wchodzi.

**`TrafficTiles.take`: kształt przed zapisem.** Funkcja modułu `shapeOf` sprawdza całą warstwę, zanim cokolwiek z niej trafi do czytnika: listę kawałków (trasa, miary, `at`, punkty, przystanki, zakręty i łuki), węzłów (5 liczb) i krawędzi (4 liczby i łuk albo `null`). Klasa `TrafficTiles` zostaje przy 20 członach. Wcześniej warstwa bez `nodes` rzucała `TypeError` po zapisie kawałków, a ponowienie z poprawną warstwą padało na zdublowanych kawałkach. Test „checks a layer's shape whole before keeping any of it…” (`traffic-tiles.test.ts`) podaje trzy uszkodzone warstwy: bez `nodes`, z ostatnią krawędzią z łukiem-napisem i z kawałkiem bez miar. Każda rzuca błąd z nazwą pliku i listy, a stan czytnika zostaje równy stanowi sprzed wejścia. Poprawna warstwa daje potem stan równy czytnikowi otwartemu od razu ze wszystkimi kaflami.

**W6a.** `import-over-ring.test.ts` ładuje moduły gry także nad `round(QUAY)`: 4 kafle i 19 chunków-duchów, wśród nich zamek `podzamcze-1-0`. Test sprawdza też liczbę duchów każdego pierścienia (start 4, nabrzeże 13, QUAY 19). Sylwetka zamku liczona przy imporcie (kod sprzed #1551) jest czerwona tylko w punkcie QUAY. To zamyka lukę z weryfikacji v1551: zamek leży w pierścieniu rysowania startu i nabrzeża.

**Sondy mutacyjne** (`b3c5c3/mutate.py` w scratchpadzie, każda osobno, pliki przywrócone). Czerwonych jest 11:
- `ASK_OVERHANG` 1 m;
- pierścień tylko z kaflem treści;
- ten sam pierścień z kaflem pominiętym zamiast błędu (26 złych odpowiedzi);
- pusty tłum chunka;
- domknięcie bez `then` (kod main);
- domknięcie o 100 m węższe;
- `take` bez sprawdzenia kształtu;
- kształt bez węzłów;
- krawędź dowolnego kształtu;
- kawałek dowolnego kształtu;
- sylwetka zamku przy imporcie.

Zielone i wyjaśnione:
- pierścień o 2 m węższy: pudełka kawałków sąsiadów zachodzą na chunki kafla o `PIECE_OVERHANG`, więc pierścień się nie zmienia;
- końce auta na 0,6 długości i `EDGE_ROOM` −2 m: pytania aut leżą w punktach, które `inLot` i obrys parkingu już kładą w kaflu.

**Czas testów** (lokalnie, reporter CI, przy obciążeniu innym przebiegiem):
- `traffic-asked`: plik 6,2 s, z czego oprawa ok. 4,6 s (świeży graf modułów i ułożenie treści całego miasta); testy 29 ms i 0,37 s;
- test W4: 48 ms;
- test kształtu: 35–58 ms;
- punkt QUAY: 0,23 s.

Bramka pojedynczych testów nie zgłasza żadnego.

**Wzorce i różnice.**
- Virtual Proxy i duch (Fowler, PoEAA, Lazy Load): trasa bez kafli i chunk poza pierścieniem odpowiadają błędem z nazwą. Test W5b zamiast uruchamiać grę nad samym pierścieniem zapisuje pytania nad całym miastem i odtwarza je nad pierścieniem właściciela (record and replay). Dzięki temu treść miasta układa się raz, a nie 16 razy w świeżych grafach.
- Streaming z pierścieniami (World Partition w UE5): zasięg pierścienia warstwy to zasięg czytelnika i zapas pytań poza komórką (`ASK_OVERHANG`, jak `PIECE_OVERHANG` dla danych). Różnica: zapas jest zmierzony i przypięty testem na punktach, o które gra pyta, a nie przyjęty z góry.
- Domknięcie grafu w zasięgu (osiągalność po krawędziach `then`): różnica wobec pełnego domknięcia przechodniego jest taka, że zaczynamy tylko od tras w zasięgu, a nie od każdej trasy w pamięci.
- Walidacja przed mutacją (fail fast, J. Shore, IEEE Software 2004) i zapis „wszystko albo nic” jak atomowa transakcja: kształt i spójność warstwy są sprawdzane w całości, zanim zapiszemy jej pierwszy element. Różnica wobec transakcji: nie ma wycofania, bo przed sprawdzeniem nic nie jest zapisane.

**Czego B3c5c3 nie robi.**
- Systemy ruchu nad częścią kafli (pojazd na duchu jako trasa i miara, `then` w ducha) zostają na kolejny krok. W4 zapewnia, że w pierścieniu taki przypadek nie występuje.
- W3 i W1 na rewirach należą do c4.
- Sylwetka zamku (W7) należy do B3c6.
- Migracja zapisu v58.

#### Wykonanie (B3c5c4, 10.12)
Krok c4 w zakresie z polecenia użytkownika 10.12: warunki kuratora W3 i W1 dla ruchu policji i rewirów nad częścią kafli, uwagi U1 i U2 z kb3c5c3 oraz kształt węzłów i krawędzi z v1556. Wezwanie i A* po grafie z kafli zostają na krok systemów ruchu (niżej). Wynik gry jest równy main: złoty hash, `hashes:check`, test dwóch równych przebiegów Lublina, `tables:check` (67 tablic), orto 0 i skan 4809 → 4809 bez zmian. Zapis jest nietknięty.

**W3: domknięcie po krawędziach grafu policji.** Graf policji łączy trasy na dwa sposoby: przez `then` (koniec trasy w jej następczynię) i przez łuki skrzyżowań (`police-lanes.ts`, `linksBetween`). Domknięcie W4 brało tylko `then`, a pierścień zna tylko indeks i tabelę, bez warstw. Dlatego do wiersza tabeli tras doszło pole `links`: trasy, w które prowadzi krawędź z węzła tej trasy (łuk albo `then`), rosnąco, bez pola przy braku. Piecze je `osm:props` z grafu gry (`linksOf` w `traffic-layer.ts`), a `bakedDiffers` sprawdza je z grafem, więc `tables:check` łapie rozjazd. `TrafficRing.wanted` bierze kafle każdej trasy jezdnej w zasięgu i jej łańcucha `then` (W4), a do tego kafle tras z ich `links`, o jedną krawędź dalej.

Odrzuciłem dwa warianty:
- Domknięcie z samej tabeli po pudełkach tras (każda trasa, której pudełko leży w `END_REACH` od pudełka trasy jezdnej, bo tylko takie pary `laneGraph` łączy). Działa bez zmiany pieczenia, ale na siatce W4 przy samym domknięciu dokłada 539 wejść kafli zamiast 167 i rośnie z długością tras (trasa 1,5 km ma pudełko na pół dzielnicy).
- Domknięcie przechodnie po łukach. Graf jest spójny, więc wciągnęłoby całe miasto.

Test „turns off every route within the traffic's range only into whole ones…” (`traffic-layers.test.ts`) sprawdza tę samą siatkę co W4 (środki kafli i co ćwierć kafla, samo domknięcie i z pierścieniem treści). Dla każdego węzła trasy w zasięgu i jej łańcucha `then`, każda krawędź z niego kończy się w trzymanym kaflu, na trasie jezdnej (ponad 10 000 krawędzi między trasami). Warunek z briefu „kończy się w trzymanym kaflu” był spełniony już na main (0 naruszeń), bo węzeł docelowy leży przy skrzyżowaniu, blisko trasy w zasięgu. Test sprawdza więc mocniejszy warunek, czyli całą trasę docelową, bo wóz na wezwaniu jedzie potem po jej punktach. Na kodzie main samo domknięcie zostawia 409 krawędzi do tras-duchów (846 punktów), a z pierścieniem treści 0. Gra nie woła `wanted` (wczytuje całe miasto), więc wynik gry się nie zmienia. Druga część testu zmienia tabelę tak, że trasa po `then` skręca w trasę na kaflu spoza pierścienia, i jej kafle wchodzą.

**W1: rewiry z tabeli.** `patrolBeats` bierze dzielnicę i pętlę trasy z tabeli: `TRAFFIC_DISTRICTS` i `TRAFFIC_LOOPS` z `content/traffic.ts`, czyli `districts` i `loops` sieci w slocie. Czytnik bierze je z wiersza (`district`, nowe pole `loop`), a sieć własna narzędzia liczy je z miasta. Wcześniej dzielnica szła z `ROAD_CHAINS`, a pętla z punktów trasy. Nad pierścieniem QUAY pierwsza rzucała błąd ducha chunka `krakowskie-0-0`, a druga błąd ducha trasy. `routeDistrict` i `routeLoops` przeszły do `content/traffic-rows.ts` i służą tylko pieczeniu (`traffic-bake.ts`) i sieci `own`. Pętla jest pieczona jako flaga, a nie jako końce trasy, bo `routeLoops` liczy `pointAt` końca trasy (nie zawsze ostatni punkt co do bitu), a flaga z tego samego kodu jest równa z konstrukcji. Tabela ma 9 tras z `loop`.

**`patrolAt`.** Patrol z dala od gracza to teraz `patrolOn`: trasa i miara z rozkładu (`timetable`), czyli tylko pola tabeli (długość, prędkość, użycie; trasy rewirów to auta, więc bez przystanków). `police-call-system` (`patrolPoint`) woła `patrolOn`. `patrolAt` dokłada do tego pozę z punktów trasy, więc działa tylko na trasie jezdnej, a na duchu rzuca błąd z nazwą trasy. W grze zostaje dla testów i pozy przy graczu.

Test „keeps the city's beats over the tiles round the quay…” (`police-over-tiles.test.ts`) ładuje moduły gry od nowa nad rejestrem i pierścieniem ruchu QUAY. Sprawdza, że:
- `TRAFFIC_DISTRICTS` i `TRAFFIC_LOOPS` są równe dzielnicom i pętlom liczonym z całego miasta;
- rewiry są równe main (6 rewirów, większość na trasach-duchach);
- `patrolOn` dla 3 ziaren i 3 godzin daje trasę i miarę równą `patrolAt` main;
- `patrolAt` na duchu rzuca błąd.

**U1.** Syntetyczny indeks z kaflami, których pudełko kawałków leży 4,9 m i 5,1 m od chunka kafla treści. Pierwszy wchodzi do pierścienia, drugi nie. Mutacje `reach = 0`, `reach = LANE_READ_REACH` i `reach` szerszy o 0,2 m są czerwone.

**U2.** W części testu W4 ze zmienioną tabelą trasa `far` ma własne `then` do trzeciej trasy, z kaflem spoza pierścienia po jednym skoku. Test sam sprawdza ten warunek wstępny. Mutacja „domknięcie o jeden skok” jest czerwona.

**Kształt węzłów i krawędzi (v1556).** Id węzła, jego trasa i oba końce krawędzi to liczby całkowite ≥ 0 (`isId` w `shapeOf`). Warstwa z węzłem −1, 0,5, trasą 2,5 albo −3 albo z krawędzią z −1 lub do 1,5 rzuca błąd z nazwą pliku i nie zostawia nic.

**`crowd.ts`** (499 z 500 linii) nie był zmieniany, więc go nie dzieliłem.

**Sondy mutacyjne** (`b3c5c4/mutate.py` w scratchpadzie, każda osobno, plik przywrócony z HEAD). Czerwonych jest 19 z 19:
- W3: pierścień z main, `wanted` bez `links`, `links` pominięte dla tras po `then`;
- U1: trzy zmiany `reach` (0, bez `ASK_OVERHANG`, +0,2 m);
- U2: jeden skok `then`;
- W1: dzielnica z `ROAD_CHAINS`, pętla z punktów, `patrolOn` czytający pozę, `police-patrol.ts` z main, pętle czytnika wszystkie `false`;
- kształt: `isNode` i `isEdge` dowolne liczby, `isId` bez warunku ≥ 0;
- pieczenie: bez `links`, bez `loop`, `bakedDiffers` bez kontroli `links` i bez kontroli pętli.

Dwie sondy były najpierw zielone: `links` pominięte dla tras po `then` (dzisiejsza trasa 106 skręca tylko w kafle już trzymane) i pętle wszystkie `false` (dzisiejsze rewiry wybierają te same trasy po samej długości). Testy dostały wtedy zmienioną tabelę i porównanie pętli z miastem.

**Pomiary** (mapa 0,95 km², 16 kafli, 109 tras):
- tabela tras ma 26 617 → 28 159 B tekstu (gzip 6017 → 6439 B): 69 tras z `links` (248 wpisów, najwięcej 13) i 9 z `loop`. Na Lublin (×155) to ok. +240 KB tekstu tabeli trzymanej stale;
- pierścień na siatce W4 (846 punktów, sonda `probe-w3`): z pierścieniem treści 0 zmian, przy samym domknięciu +167 kafli łącznie we wszystkich punktach;
- czas testów (lokalnie, przy drugim przebiegu testów na maszynie): W3 51–101 ms, U1 1 ms, W1 0,12 s (plik ok. 1,5 s z importem i siecią miasta), kształt 63–110 ms.

**Wzorce i różnice.**
- World Partition (UE5), dane zawsze wczytane i pierścień warstwy: topologia przejść między trasami (`links`) jest w tabeli trzymanej stale, a łuki i węzły zostają w kaflach. Różnica: nie trzymamy stale całego grafu (węzłów i kosztów), tylko listę sąsiednich tras, bo do wyboru kafli to wystarcza. Pełna topologia z warunku W3 k1528 przyjdzie z A* po grafie z kafli.
- Domknięcie grafu w zasięgu (osiągalność): po `then` przechodnie, po łukach o jedną krawędź. Różnica wobec pełnego domknięcia przechodniego: łuki tworzą spójny graf całego miasta, więc zatrzymujemy się na krawędzi, którą wóz może wziąć z trasy w zasięgu.
- Virtual Proxy i duch (PoEAA, Lazy Load): rewiry i `patrolOn` czytają z ducha tylko pola tabeli, a poza nimi duch rzuca błąd.
- Liniowe odniesienie (ISO 19148): patrol z dala od gracza to trasa i miara, bez punktu, jak pojazd poza pierścieniem w planie c3.

**Czego B3c5c4 nie robi (krok systemów ruchu nad częścią kafli).**
- `laneGraph` liczy graf z punktów `TRAFFIC_ROUTES`, a `laneRoute`, `nearestLanePoint`, `lanePointsNear`, `startsToward`, `comingIn` (`lanePoint`), `wayBack` i `beatOn` czytają punkty tras. Nad częścią kafli to głośne błędy ducha. Do zrobienia: graf z kafli (`reader.nodes`, `reader.out`) albo pełna topologia w tabeli, a A* z celem poza pamięcią z dowodem równości (uwaga c4 z planu).
- `traffic-system` (pojazdy na duchach, `then` w ducha, `boxes` przy imporcie) i ciała pojazdów.
- Migracja zapisu v58 i sylwetka zamku (W7, B3c6).

#### Wykonanie (v58, 10.12)
Dług z B3c4 (przegląd kuratora #1503): flagi `parked-taken:<n>` z indeksem czytał `takenParked` przez całą listę `PARKED_CARS`. To był ostatni czytelnik całej listy w grze. Do tego na main każda taka flaga wskazywała inne auto niż w dniu zapisu. `SAVE_SCHEMA_VERSION` 57 → 58.

**Źródło tabeli.** Flagę z indeksem pisał kod od #882 (21.11 23:41) do #1058 (26.11 07:54). Przez cały ten czas wersja zapisu to v53 (v53 od #876, v54 dopiero 29.11), więc wersja nie rozstrzyga, z której listy jest indeks. Zapis nie ma też czasu zegarowego. `PARKED_CARS` zmierzona na każdej zmianie treści na main w tym okresie (sonda w kopii drzewa z `git archive`, lista miejsc `x.toFixed(1),z.toFixed(1)`) miała siedem wersji:
- L1, #882 (21.11 23:41) → #976 (23.11 19:03), ok. 43 h: 76 aut;
- L2, #976 → #1037 (25.11 23:40), ok. 53 h: 86 aut;
- L3, #1037 → #1044 (26.11 04:08): 171 aut;
- L4, #1044 → #1048 (05:41): 184 auta;
- L5, #1048 → #1051 (07:08): 183 auta;
- L6, #1051 → #1054 (07:37): 191 aut;
- L7, #1054 → #1058 (07:54): 303 auta (#1058 listy nie zmienia).

Pośrednie commity między pomiarami dają tę samą listę co ich końce (dodatkowe pomiary: #889, #934, #978, #992, #1006, #1017, #1032, #1038, #1043, #1046, #1042, #1049, #1050).

Indeksy 0–25 wskazują w każdej z siedmiu list to samo auto: 26 aut parkingu na Placu Zamkowym (`squareCars`, ADR-0050), które szły na początku listy. Indeks 26 różni się już między L2 a L3. Dalsze indeksy w różnych listach znaczą różne auta. Na main przed v58 żaden indeks żadnej z siedmiu list nie wskazywał auta z dnia zapisu (0 z 76 … 0 z 303).

**Wybór: jedna tabela, indeksy zgodne we wszystkich listach.** Tabela `V57_PARKED_PLACES` (`packages/persistence/src/parked-taken-places.ts`) to 26 miejsc dla indeksów 0–25. Odrzuciłem dwie inne możliwości:
- jedna z list (L2 ma najdłuższy okres, L7 to dosłownie „lista sprzed #1058”, choć ważna tylko 17 minut): dla zapisów z innego okresu znowu opróżniałaby cudze stanowisko, czyli powtórzyłaby G-978 w mniejszej skali;
- zgadywanie po modelu i kolorze auta gracza (v52 trzyma `model` i `tint`): zapis z kilkoma autami nie mówi, które z nich jest z którego stanowiska.

Indeks spoza tabeli (26 i dalej, ujemny) znaczył różne auta zależnie od dnia, więc flaga znika, jak nieznany identyfikator w G-978. Skutek: auto wraca na swoje stanowisko, a gracz zachowuje auto, którym odjechał. Z 26 miejsc tabeli 23 mają dziś auto. Pozostałe 3 (733.0,238.6; 739.0,246.7; 751.0,225.1) to flagi bez auta, jak każda flaga miejsca, którego już nie ma.

**Migracja (`placeParkedFlags`, krok 57 łańcucha).**
- Flaga `parked-taken:<klucz>` z kluczem `^-?\d+$`, czyli tak, jak pisał stary kod, a także z minusem: miejsce z tabeli albo usunięcie.
- Flaga z miejscem, inna flaga i zapis bez flag z indeksem: bez zmian, poza wersją.
- Flagi po zamianie są posortowane i bez powtórzeń, jak w `setFlag`, bo indeks może wskazać miejsce już oflagowane.

`takenParked` w sim czyta już tylko miejsca: wszystko po prefiksie to miejsce, a indeks nie wskazuje żadnego auta. Sim nie importuje ani tabeli, ani `PARKED_CARS` (`parked-taken.ts` bierze z `parked-cars` tylko `parkedPlace`).

**Testy.**
- `persistence/test/parked-taken-save.test.ts`: v57 z flagami 0, 13, 25 (miejsca wpisane w teście, nie wzięte z tabeli), 26, 302, −1 i miejscem przez `decodeSave`; powtórzone miejsce; zapis bez indeksu zmienia tylko wersję; łańcuch od v1 z flagami 2 i 40; drugie przejście nic nie zmienia; tabela ma 26 różnych miejsc na siatce `parkedPlace`.
- `app/test/parked-taken-load-session.test.ts`: sesja przy parkingu Placu Zamkowego. Przed zapisem auta 0 i 1 stoją jako bryła i widok. Zapis v57 z `parked-taken:0` i `parked-taken:40` po `loadAsync` daje jedną flagę z miejscem, a stanowisko 0 jest puste w bryłach i w scenerii, przy czym stanowisko 1 ma swoje auto. Drugi test: gra wczytana z v57, po 30 krokach zapis v58 i wczytanie, a hash stanu równy grze ciągłej zaraz po wczytaniu i po 60 dalszych krokach.
- `sim/test/parked-taken.test.ts`: indeks (0, 5, ostatni, −1) nie wskazuje żadnego auta.
- `tile-ids-save` (fikstury bez flag aut): wersja fikstur 57 → 58, bo migracja nic w nich nie zmienia.

Reguły symulacji się nie zmieniają, ale hash stanu obejmuje numer wersji zapisu:
- `reinforcement-sidestep` dostaje kolumnę `v57`, czyli dawne złote hashe 71940d29 i a9a1a6d7, a nowe to c45eca12 i 77ec4eec;
- `item-level-session` przechodzi łańcuch do kroku 57;
- złoty hash `determinism.test.ts` z wersją 57 daje dawny 0f237496, a z 58 daje 8bf0ead5. Autor go nie aktualizował (brief); orkiestrator sprawdził, że przy wersji 57 przechodzi dawny hash, i przyjął 8bf0ead5 osobnym commitem w PR #1569.

**Sondy mutacyjne** (`v58/mut.py` w scratchpadzie): wszystkie 6 czerwonych:
- źródła main (test pada bez zmiany);
- migracja bez zamiany (flaga zostaje);
- tabela przesunięta o 1;
- nieznany indeks zachowany;
- krok 57 tylko z wersją;
- sim czytający indeks przez `PARKED_CARS`.

**Wzorce i różnice.**
- Schema Migration / Upcasting (event sourcing: stare zdarzenie przepisane na nowy kształt przy odczycie, kod domeny zna tylko nowy). U nas łańcuch `MIGRATIONS` w persistence przepisuje cały zapis raz przy wczytaniu, a zapis po wczytaniu ma już nowy kształt. W event sourcingu upcaster działa przy każdym odczycie niezmiennego strumienia.
- Tabela upcastera to zamrożone dane historii schematu w persistence, nie w sim (jak `V46_PRESSURES` przy v47). Upcaster zwykle przelicza pole regułą. Tu reguły nie ma, bo znaczenie indeksu zależało od dnia zapisu, a nie od jego wersji, więc tabela zawiera tylko przecięcie znaczeń. Resztę odrzucamy, nie zgadujemy (jak G-978 i nieznany identyfikator w walidacji).

**Uwagi do B3c6.** Źródła gry nie czytają już `PARKED_CARS` (także przy wczytaniu zapisu). Zostaje eksport z `content/index.ts` dla skanu (`glitch-scan`) i 17 plików testów sim i app. Do warunku z k1503 („lista całego miasta nie będzie w pamięci”) brakuje tylko tego, żeby te czytelniki przeszły na działki (`parkedCarsOf`) albo budowały listę same, poza grą.

#### Wykonanie (B3c6a, 10.12)
Brief: czytelnicy całego miasta w modułach gry, przy imporcie i przy pierwszym użyciu, mają działać nad rejestrem z częścią kafli. Wynik gry równy main, gra dalej wczytuje całe miasto.

**Pomiar przed zmianą.** Trzy sondy w scratchpadzie (poza commitem), nad pierścieniami z `shutRing` (duchy zamknięte od początku) wokół startu (4 chunki poza kaflami), Nabrzeża (13) i wschodu nabrzeża `QUAY` (19):
- **sonda modułów:** każdy moduł `.ts` sim, engine i app (1068) wczytany nad pierścieniem, potem każdy eksport będący wartością odczytany w głąb (tablice, obiekty, zbiory i mapy do głębokości 4). Import: 0 odczytów duchów i 0 błędów we wszystkich trzech punktach (W6 trzyma). Pierwsze użycie: 166, 616 i 618 eksportów z błędem ducha. Większość to listy całego miasta z definicji (sceny dzielnic, meble, tłum, W-3), czytane dziś przy `setup` świata;
- **sonda gry nad duchami:** sesja z fałszywym portem renderowania nad pierścieniem startu. `setup` pada na metrze (`new WorldStreamer` → `WORLD_METRO` → wszystkie wejścia budowane na terenie), a z metrem rozgrzanym na `new GroundField` (`ground.ts:118`, pokłady i teren każdego chunka). Z `setup` otwartym bieg wokół startu (nowa gra, 60 klatek, zapis i wczytanie, chód, synchronizacja renderera i klatki) nie czyta żadnego ducha;
- **sonda szpiega z wczytaniem w punkcie** (zwykłe tablice, odczyty pól chunków spoza pierścienia ze stosem): start 14 miejsc (13 w `setup`), Nabrzeże 62 (35 w `setup`, 25 przy wczytaniu, 1 w klatkach symulacji, 1 w klatkach renderera).

**Czytelnicy z briefu.**

| eksport | czytelnicy | rodzaj odczytu | przed (start / Nabrzeże / `QUAY`) | zmiana |
|---|---|---|---|---|
| `SKYLINE_LANDMARKS` (W7) | `skyline.ts` przy synchronizacji renderera | pierwsze użycie | – / – / błąd `podzamcze-1-0` | **pieczona**: `skyline-landmarks.generated.ts`, test równości tekstu z budynkami mapy (`skylineLandmarksOf`) |
| `METRO_STATIONS`, `metroStation`, `kioskAt`, `METRO_ENTRANCES`, `METRO_CUTS`, `METRO_PLATFORMS`, `metroHallAt`, `WORLD_METRO`, `SHAFTS` komórek | streamer (`setup`), metro, kiosk, pogoda w hali, komórki mapy | pierwsze użycie, potem pamięć | błąd / błąd / błąd | **teren pieczony** pod wejściami: `metro-ground.generated.ts` (6 wejść, po 7–8 liczb), budowa wejść bez terenu |
| `METRO_NAV` | graf poziomów | pierwsze użycie | błąd / błąd / błąd | narożniki wokół pawilonu z tej samej tablicy (`round`) |
| `METRO_DETAIL`, `METRO_HALL_LAMPS`, `METRO_DOOR*` | detal i lampy peronów, drzwi z Alchemii | pierwsze użycie | błąd / błąd / błąd | bez zmiany kodu: czytały wejścia metra |
| `INTERIORS`, `interiors()`, `interiorAt` | sesja co krok, dźwięk, lampy | pierwsze użycie, potem pamięć | błąd (perony) / błąd (Trasa Podziemna) / błąd | perony z tablicy metra; fasada Trybunału przy Trasie Podziemnej to liczba `TRASA_FACADE` pod testem z obrysem mapy (`baked-terrain.test.ts`, jak `SITE_HEIGHTS`) |
| `ROOM_LAMPS`, `LIT_ROOMS`, `ALCHEMIA_LAMPS` | renderer pokoi i Alchemii | pierwsze użycie | błąd / błąd / błąd | bez zmiany kodu: czytały `INTERIORS` |
| `LANDING_TOP` (`arkady.ts`) | — | — | — | już leniwe (`landingTop()`, B3c5c3b); pozycja briefu nieaktualna |
| `DISTRICT_M0_VENTS` w `emitterMix` | otoczenie dźwiękowe | **co klatkę** | – / błąd `krakowskie-1-0` / błąd | źródło dalej niż `max` w poziomie pominięte przed odczytem wysokości (`falloff` daje tam 0, wynik ten sam) |
| `PARKED_CARS` | skan (`glitch-scan`), 17 plików testów | poza grą | — | bez zmiany: skan sprawdza z definicji całe miasto i zawsze ma je w pamięci; źródła gry tej listy nie czytają (v58) |

**Wybór: pieczenie zamiast leniwości per wpis.** Wnętrza i stacje leniwe per wpis tylko przesuwają błąd: `kioskAt` i `interiorAt` przeszukują wszystkie wpisy w każdym kroku, a streamer bierze wszystkie wejścia przy `setup`. Wejście metra potrzebuje z terenu 7–8 liczb, sylwetka zamku 6 brył, Trasa Podziemna 2 liczb. Pieczenie daje wynik niezależny od kolejności „najpierw czytelnik, potem kafle” (warunek kuratora z backlogu: wysokość wejścia przy niewczytanym chunku nigdy inna). Koszt: tablica do przepisania przy zmianie terenu, którą `pnpm map:bake` robi w `merge-main.sh` razem z dwiema tablicami B3c5c3b.

**Gorący czytelnicy** (sonda szpiega, klatki 11–60 symulacji i 2–6 renderera nad Nabrzeżem i startem):
- `groundY` (`terrain.ts:74–75`): liniowe przejście po wszystkich chunkach (`bounds`, `id`) przy każdym wywołaniu; ok. 1000 odczytów na 50 klatek. Woła go wysokość leniwa (`lazyHeight`) z minimapy (`playerVm` przez `hud-sync`), drony (`groundAt` w `drone-lanes`) i znaki miejsc. Odczyty legalne na duchu, ale każdy idzie przez pułapkę `Proxy`, także po wejściu kafla (duch wpisany zostaje `Proxy`). Do B3c6d: indeks chunków po siatce (jak `chunkAt`) zamiast przejścia;
- `lane-planner.ts:49` (`lublinChunk`, `id`) i `drone-world.ts:24` (`streetAxes`, pole `streets`): planer dronów czyta osie ulic chunków dalekiego pierścienia. Przy starcie sonda widzi 19 odczytów `streets` chunków nabrzeża, czyli daleki pierścień trzyma chunki spoza promienia kafli: nad duchem to błąd w klatce. Wspólna miara odległości kafla i scenerii to k1453 i G-1150 (B3c6d);
- `emitterMix`: poprawione wyżej;
- przy wczytaniu w punkcie: `SessionFlow.replaceSimulation` rysuje klatkę (`render(0)`) przy starej kamerze, więc synchronizacja scenerii czyta teren, budynki i auta chunków wokół poprzedniego miejsca; GPS (`routeSteps` → `walk-pages` → `walk-paint`) maluje strony do celu (B3c7).

**Czego B3c6a nie robi (lista dla B3c6b–d).**
- Świat symulacji przy `setup` czyta całe miasto: `GroundField` (pokłady i teren wszystkich chunków), pasy tłumu (`crowd.ts`, przez `barrier-room`), parkingi i działki aut, szwy terenu, `lamp-hosts`. To 13 miejsc wokół startu i 35 wokół Nabrzeża w sondzie szpiega. Po tej zmianie pierwszym błędem `setup` nad duchami jest `GroundField`, nie metro.
- Listy scen dzielnic (Alchemia, targ przy Dworcu, deptak, Rynek, Brama, W-3, `ROOM_DETAIL_SCENERY`, `SCENE_LAMP_GROUPS` z grupami Hebi z budynków Podzamcza, `DEPTAK_SIGNS`): 136 eksportów z błędem nad startem, 571 nad Nabrzeżem i `QUAY` (sonda modułów po zmianie). Każda leży na swojej dzielnicy, więc w grze z częścią miasta potrzebują kafla pod sceną albo podziału per scena.
- Ścieżka wczytania rysuje przy starej kamerze (wyżej).

**Wynik równy main.** Zrzut list (stacje, wejścia, cięcia, perony, graf metra, wnętrza, pokoje Trasy Podziemnej, lampy hal, detal peronów, lampy pokoi i Alchemii, sylwetka, 3388 miksów pary i neonów w siatce wokół każdego źródła, 1560 z nich niecichych, wyloty pary) na main (ffa36d45) i na gałęzi: 391 581 bajtów, identyczne co do bajtu. Złoty hash, `hashes:check`, `tables:check`, skan i zapis: w raporcie bramek.

**Test** (`packages/app/test/import-over-ring.test.ts`, opis „the city's lists at their first use”, 3 przypadki, razem ok. 1,7 s): nad pierścieniami startu, Nabrzeża i `QUAY` pierwsze użycie stacji, wejść, cięć, peronów, grafu metra, `kioskAt` i `metroHallAt` przy każdym automacie, `INTERIORS` i `interiorAt`, lamp pokoi i Alchemii oraz sylwetki daje ten sam tekst co nad całym miastem i nie czyta żadnego ducha; miks pary nad Nabrzeżem to cisza. Sondy mutacyjne, wszystkie czerwone: sylwetka na `lazyArray` nad `mapBuilding`, wejścia metra z terenu (`entranceGroundOf`), narożniki grafu z `groundY`, fasada Trasy z obrysu, miks czytający wysokość przed odległością (test pierwszego użycia); przesunięta liczba w każdej z trzech tablic (testy pieczenia).

**Wzorce i różnice.**
- World Partition (Unreal): warstwa „always loaded” i dane dalekie pieczone osobno jak HLOD. Sylwetka zamku jest właśnie takim HLOD-em: rysowana z daleka, gdy kafla zamku nie ma. Różnica: pieczemy liczby (bryły), nie siatkę, i trzymamy je w paczce JS, nie w warstwie `map`.
- Ghost i Virtual Proxy (Fowler, PoEAA, Lazy Load; GoF): rejestr z B3c1. Różnica jak tam: duch nie ładuje się sam, rzuca błąd z nazwą chunka.
- Lazy Initialization: wejścia metra, wnętrza i lampy zostają leniwe (`lazy`, `lazyArray`), ale ich obliczenie nie czyta już kafli. Leniwość per wpis odrzucona (wyżej).
- Pieczenie z testem równości (jak `metro-near.generated.ts` i `SITE_HEIGHTS`): różnica tylko w miejscu, tablica metra jest w sim (`content/metro-ground.generated.ts`), bo budowa wejść jest w sim.

#### Wykonanie (B3c6b1, 10.12)
Brief B3c6b: systemy ruchu nad częścią kafli, wynik gry równy main przy całym mieście. Zakres (graf policji z wyszukiwaniami i `traffic-system` z ciałami pojazdów) przekracza 25 plików i obejmuje dwa duże systemy, więc krok dzieli się na **B3c6b1** (graf i A*, ten krok) i **B3c6b2** (`traffic-system`, opis niżej).

**Pomiar przed zmianą.** Sonda w scratchpadzie (poza commitem), na czystej kopii gałęzi B3c6a: nad pierścieniem ruchu (`TrafficRing.wanted` wokół punktu, treść w `MAP_TILE_DRAW_RADIUS`) sesja symulacji z `setup`, gracz teleportowany do punktu, wezwanie policji przy najbliższym pasie i kroki aż do końca wezwania (radiowozy na rozkładzie, ruch cywilny). Każdy odczyt ducha trasy (pole tabeli przez pułapkę `Proxy` albo geometria, która rzuca błąd) zapisany ze stosem i rodzajem: import, pierwsze użycie, każde spojrzenie lub krok. Pierścienie: start 12 kafli (87 ze 109 tras jezdnych), Nabrzeże 9 (67 ze 109), `QUAY` 4 (22 ze 109). Sonda „po” (ten sam bieg na HEAD z grafem z kafli, gracz przeniesiony przed pierwszym krokiem, więc bez czytelników `setup` przy klinice) daje liczby w ostatniej kolumnie tabeli.

| czytelnik | rodzaj | co czyta | przed: start / Nabrzeże / `QUAY` | B3c6b1 | po |
|---|---|---|---|---|---|
| `laneGraph` (`samplesOf`, `meetings`, `linkArc`, `linksBetween`) | pierwsze użycie (pierwsze wezwanie) | punkty 26 tras-duchów (błąd w grze) i ok. 3,2 mln / 2,1 mln odczytów `length` przez pułapkę | błąd / błąd / błąd (22,8 mln odczytów) | **graf z kafli** (`LANE_GRAPH`, niżej) | 0 / 0 / 0 |
| `nearestLanePoint`, `lanePointsNear` (`boxOf`) | wezwanie | punkty wszystkich tras jezdnych | 16 / 26 / 62 tras | **pudełka z tabeli**, trasy dalsze pominięte | 0 / 0 / 0 |
| `laneRoute` (`h`) | wezwanie | punkt węzła na trasie-duchu | 223 / 36 / 0 | bez zmiany kodu: czytały go A* z dalekich rewirów, które pomija teraz filtr pudełka; węzeł na trasie-duchu to błąd z nazwą | 0 / 0 / 0 |
| `nearestPatrol`, `comingIn` (`lanePoint` rewirów) | wezwanie | punkt każdego wolnego radiowozu | 2 / 0 / 0 | **pudełko rewiru** przed A* i przed odległością | 0 / 0 / 0 |
| `comeAndGo` → `timetable`, `admit` → `lanePose` | **co spojrzenie** (co 10 kroków) | `use`, `length` (pułapka), punkty 2 rewirów-duchów (błąd w grze) | 558 / 532 / 36 | B3c6b2 | 558 / 532 / 32 |
| `traffic-system` przy imporcie (`boxes`, linie 65–66) | import | punkty 22 / 42 tras-duchów (błąd importu) | 22 / 42 / 87 | B3c6b2 | 22 / 42 / 87 |
| `vehicleCount`, `vehiclePlan`, `deliveryLane`, `midGap`, `beatable` | `setup` i kroki ruchu | pola tabeli przez pułapkę | 0–480 | B3c6b2 (zwykłe wiersze) | bez zmian |
| `drive`, `crowded`, `turning`, `wayAhead`, ciała (`traffic-bodies`, `traffic-body-stretches`) | `setup` | geometria tras-duchów (Nabrzeże) | 0 / 23–1650 / 3–1650 | B3c6b2; nad Nabrzeżem to artefakt sondy (`setup` przy klinice, gracz teleportowany potem) | 0 / 0 / 0 (gracz w punkcie od `setup`) |
| `byLane`, `onCarLane`, `nearCarLane` (`tilesNear`) | `setup` | kafle pasów | 0 / 242–10 877 / 242–12 708 | B3c6d (świat symulacji przy `setup`) | 0 / 242–10 877 / 242–12 708 |

**Rozwiązanie: graf z kafli, odczyt cały albo błąd z nazwą.**
- `content/lane-graph.ts` (tylko importy typów), klasa `LaneGraph` nad danymi sieci: węzły i krawędzie z kafli (`TrafficTiles.nodes`, `out`, pieczone od B3c5c1), pola tras z tabeli trzymanej stale (`use`, `ownWay`, `speed`, `box`, `links`). Każdy odczyt daje to, co daje graf całego miasta, albo rzuca błąd z nazwą: `node(n)` i `out(n)` (węzeł spoza kafli), `along(route)` (węzły trasy bez wszystkich kafli), `into(n)` (krawędzie do węzła, gdy trasa, z której jakaś wchodzi, czyli trasa węzła i każda, której `links` ją wymienia, nie ma wszystkich kafli). Indeks `along` i `into` jest liczony na nowo po wejściu kafla, w kolejności id węzłów, czyli w kolejności grafu całego miasta.
- `content/lane-graph-make.ts`: budowa grafu z punktów tras przeniesiona z `police-lanes.ts` bez zmian. Woła ją sieć całego miasta (`wholeGraph` w `traffic-source.ts`, leniwie) i pieczenie (`traffic-bake.ts`), a gra nad kaflami nie woła jej nigdy.
- `police-lanes.ts`: wyszukiwania czytają tylko przez `LaneGraph` i punkty tras jezdnych. A* (Hart, Nilsson, Raphael 1968) i wyszukiwanie wstecz (Dijkstra po `into`) trzymają koszty w mapach po id zamiast tablic na cały graf, a start i cel mają id za wszystkimi węzłami (`Number.MAX_SAFE_INTEGER − 1` i `MAX_SAFE_INTEGER`), więc remis rozstrzyga się jak na main (niższe id: węzeł przed startem i celem). Szacunek startu nie jest liczony (start jest sam na liście otwartej), więc trasa startu musi mieć węzły, nie musi mieć punktów. `nearestLanePoint` idzie po trasach od najbliższego pudełka i kończy, gdy pudełko leży dalej niż najlepszy punkt (`BOX_SLACK` 1e-6 m na ostatnie bity rzutu), `lanePointsNear` pomija trasy o pudełku dalej niż promień.
- `police-call-system.ts`: wybór radiowozu w jednej funkcji `answerCall` (bez zmiany zachowania). `nearestPatrol` pomija patrol, którego pudełko trasy leży dalej od celu niż `NEAR_UNIT` + zapas (w B3c6b1 `NEAR_JUMPS`, 1 m, od B3c6b2 `NEAR_SLACK`, 1 mm i bity liczby), bo z nierówności trójkąta droga nie jest krótsza niż odcinek między jej końcami. Poprawka v1581 (wykonanie B3c6b2): pierwotne uzasadnienie zapasu skokami krawędzi zerowej długości (koniec trasy do `then`, pierścień) było błędne, bo skok jest odcinkiem łamanej drogi i wlicza się do jej długości; zapas pokrywa tylko milimetr `join` przy punkcie celu. `nearestUnit` (jednostka z daleka) idzie po patrolach od najbliższego pudełka i kończy jak `nearestLanePoint`.

**Dowód równości.** Wyszukiwania są deterministyczne i nie mają odcięcia: czytają węzły, krawędzie i punkty tylko przez akcesory, które dają wynik całego miasta albo błąd. Wyszukiwanie, które skończyło się bez błędu, przeczytało więc to samo w tej samej kolejności co nad całym miastem i dało ten sam wynik. Filtry po pudełkach pomijają tylko trasy, które nad całym miastem nie mogą zmienić wyniku (wyżej). Nie ma tu A* ograniczonego do wczytanych kafli: przy celu poza pamięcią wynik nie jest „najlepszy z tego, co jest”, tylko błąd z nazwą kafla, węzła albo trasy.

**Odpowiedź na W3 z kb3c5c1** (pełna topologia grafu w tabeli trzymanej stale zamiast ograniczonego A*). Ryzyko z W3 (ograniczony A* gubi objazd jednokierunkowy przez niewczytany kafel i daje inną drogę) tu nie zachodzi, bo nie ma ograniczonego A*: objazd przez niewczytany kafel to błąd z nazwą, nigdy inna droga. Topologii w tabeli nie dodałem z dwóch powodów. Po pierwsze rozmiar: węzły `[trasa, s]` i krawędzie `[from, to, cost, length]` bez łuków to dziś 43,6 KB tekstu (563 węzły, 16,3 KB; 773 krawędzie, 27,3 KB), czyli na Lublin (×155) ok. 7 MB trzymanych stale obok tabeli tras (dla porównania `links`, które już są w tabeli, to ok. 240 KB na Lublin). Po drugie topologia nie wystarcza: droga radiowozu to geometria (punkty tras i łuki łączników), a `wayBack` i `beatOn` czytają punkty, więc kafel pod drogą i tak musi być w pamięci. Pełna topologia dałaby tylko wybór jednostki bez kafla, a ten sam wybór daje dziś pudełko z tabeli (wyżej). Decyzja do przeglądu kuratora.

**Testy.** `packages/sim/test/police-over-tiles.test.ts`, dopisane do testu rewirów nad kaflami (B3c5c4), żeby nie dokładać pliku do podziału CI na shardy (7 nowych testów, każdy 0,001–0,4 s po wspólnym `beforeAll`, razem ok. 1,3 s), punkt odniesienia `test/fixtures/police-lanes-main.ts` (kod main: graf z punktów tras i wyszukiwania po tablicach, wybór jednostki):
- całe miasto: między 12 węzłami najbliższymi startu i Nabrzeża A* (144 pary), wyszukiwanie wstecz (12), z każdego rewiru do 4 węzłów (24), 24 wezwania (6 punktów, 2 ziarna, 2 godziny) przez `answerCall`, `nearestLanePoint` i `lanePointsNear` (6 i 80 m): wszystko równe main, żadnego błędu;
- pierścienie startu, Nabrzeża i `QUAY`: każdy węzeł, jego krawędzie wychodzące i wchodzące oraz węzły każdej trasy dają wynik main albo błąd z nazwą (każdy inny błąd albo wynik to czerwień); między 16 węzłami najbliższymi punktu i przy wezwaniach obok niego wszystko równe main bez błędu; z dalekich rewirów część dróg to błąd z nazwą (8, 8 i 16 z 24); po wejściu reszty kafli ten sam obiekt grafu daje cały graf miasta;
- patrol, którego pudełko rewiru leży najdalej od celu osiąganego w 400 m (szukany w teście od początku każdego rewiru; dziś 287 m), odpowiada na wezwanie jak na main; test trzyma ten odstęp powyżej 250 m, więc filtr zawężony o więcej niż ok. 37 m jest czerwony;
- graf nad co drugim kaflem indeksu (podzbiór bez domknięcia pierścienia): każdy odczyt jak main albo błąd z nazwą, a krawędzie do węzła są błędem częściej niż sam węzeł (węzeł w pamięci, krawędź do niego z kafla spoza); po wejściu reszty kafli cały graf;
- mały graf ręczny: trasa skręcająca (`links`) w trasę jezdną bez kafla swojej krawędzi daje błąd z nazwą przy krawędziach do węzła, nigdy mniej krawędzi.
- `police-lanes.test.ts`, `traffic-tiles.test.ts` i pieczenie porównują dane z `makeLaneGraph`, nie z `laneGraph()`, które dziś zwraca graf z kafli (inaczej porównanie byłoby tautologią).

**Sondy mutacyjne** (`b3c6b/mut.py` w scratchpadzie): 17 z 20 czerwonych: `police-lanes.ts` z main; bez filtra pudełka w `nearestPatrol`; filtr zawężony o 120 i o 115 m; `nearestUnit` bez przerwania i przerywający za wcześnie; `along` bez kontroli trasy; `into` bez kontroli tras wchodzących; `into` bez tras z `links`; `node` bez błędu ducha; indeks nieliczony po wejściu kafla; `nearestLanePoint` bez przerwania i przerywający za wcześnie; `lanePointsNear` z filtrem za ciasnym; `startsToward` bez porządku id; A* bez krawędzi do celu z ostatniego węzła; `MEET` 10 → 5 (`traffic-tiles`, `traffic-layer`). Trzy pierwsze rundy `into` i filtra przechodziły, stąd trzy przypadki testu dopisane po sondzie. Zielone, z wyjaśnieniem:
  - filtr zawężony o 100 m: na dzisiejszej mapie największy odstęp pudełka rewiru od celu osiąganego w 400 m to 287 m, więc filtr na 300 m daje ten sam wynik na całej mapie (sonda: 103 takie pary rewir–węzeł powyżej 200 m);
  - start i cel A* z id −2 i −1 zamiast za wszystkimi węzłami: mutant równoważny. Remis f między celem a węzłem X nie zmienia drogi, bo heurystyka jest dopuszczalna: droga przez X kosztuje co najmniej f(X) = f(celu), czyli nie mniej niż znaleziona, a start jest sam na liście otwartej. Id za węzłami zostają, bo tak jest na main;
  - `MEET` 10 → 11: żaden pas nie spotyka innego między 10 a 11 m, graf ten sam.

**Wynik równy main.** Złoty hash bez zmian, `hashes:check`, test dwóch przebiegów Lublina, `tables:check` (pieczenie daje te same kafle), skan i zapis: w raporcie bramek. Wezwania, patrole i ruch cywilny czytają ten sam graf (test wyżej nad całym miastem).

**Wzorce i różnice.**
- World Partition (Unreal): tabela tras (z pudełkami i `links`) jako warstwa „always loaded”, graf per kafel. Różnica: Unreal nie przenosi grafów nawigacji przez granice komórek w taki sposób; u nas krawędź leży w kaflu węzła źródłowego, a domknięcie wczytania (`TrafficRing.wanted`, kb3c5c3 W3) trzyma kafle tras, w które skręca trasa w zasięgu.
- Liniowe odniesienie (ISO 19148): węzeł to trasa i miara (`{route, s}`), a jego punkt liczy się z trasy, nie z zapisanych x, z (te są w kaflu do centymetra i dawałyby inny szacunek A*).
- Virtual Proxy i duch (GoF; Fowler, PoEAA): `LaneGraph` jak duch trasy, odczyt poza pamięcią to błąd z nazwą, nigdy mniej grafu.
- A* z dopuszczalną heurystyką (Hart, Nilsson, Raphael 1968): bez zmian względem main, ta sama heurystyka i remisy. Różnica w strukturach: koszty w mapach po id (graf ma dziury), start i cel za wszystkimi id.
- Dowód równości przez kompletność odczytu (zamiast testu na wszystkich parach): każdy odczyt jest pełny albo przerywa wyszukiwanie, więc równość z main wynika z determinizmu; test sprawdza ją na parach nad trzema pierścieniami i nad całym miastem.

**Czego B3c6b1 nie robi (B3c6b2 i dalej).**
- `traffic-system` przy imporcie: `boxes` (linie 65–66) z punktów wszystkich tras. Do B3c6b2: pudełko z tabeli (`box`) albo liczone przy wypełnieniu ducha.
- Patrole na rewirach-duchach co spojrzenie: `comeAndGo` → `admit` → `lanePose` (2 rewiry nad startem i Nabrzeżem, błąd w grze) i `timetable` przez pułapkę (558 i 532 odczytów w biegu). Do B3c6b2: prefiltr po pudełku z `PATROL_RADIUS` przed punktem, a pola rozkładu (`timetable`, `vehicleCount`, `vehiclePlan`) ze zwykłych wierszy tabeli, nie przez ducha.
- Pojazd cywilny wjeżdżający w ducha (`then`): do B3c6b2, pojazd kończy przejazd (jak gość znikający za krawędzią) albo pierścień trzyma `then` (dziś domknięcie po `then` w `wanted` to zapewnia; test w b2).
- Ciała pojazdów (`traffic-bodies`, `traffic-body-stretches`, `crowded`, `turning`, `drive`) przy `setup`: do B3c6b2 razem z punktem startu gracza (dziś artefakt sondy).
- `stops` trolejbusu: tylko trasa jezdna, do sprawdzenia w B3c6b2.
- `wayBack` i `beatOn` radiowozu wracającego na rewir-ducha: błąd z nazwą. Pierścień musi trzymać rewir jednostki na wezwaniu albo powrót czeka na kafel: B3c6d (rozruch i `toEnter`).
- Daleki rewir na wezwaniu: dziś pierwsze wezwanie nad pierścieniem bierze jednostkę z daleka (`comingIn`), więc z rewirów czyta tylko pudełka i jeden punkt najbliższego. Drogi z dalekich rewirów, które sprawdza `nearestPatrol`, są w promieniu 401 m od celu, więc w pierścieniu (260 m plus domknięcie) mogą wyjść poza kafle: wtedy błąd z nazwą w grze. Zasięg pierścienia pod wezwanie (cel plus `NEAR_UNIT`) do B3c6d.

#### Wykonanie (B3c6b2, 11.12)
Brief B3c6b2: `traffic-system` nad częścią kafli, wynik gry równy main przy całym mieście. Zakres z listy „Czego B3c6b1 nie robi” poza `wayBack`, `beatOn` i zasięgiem pierścienia pod wezwanie (B3c6d, warunki D1–D5 z k1581).

**Pomiar przed i po.** Sonda B3c6b1 (`b3c6b2/probe` w scratchpadzie, poza commitem) nad pierścieniem ruchu wokół startu (12 kafli, 87 ze 109 tras jezdnych), Nabrzeża (9, 67) i `QUAY` (4, 22): `setup`, gracz w punkcie przed pierwszym krokiem, 600 kroków ruchu, wezwanie i kroki do końca wezwania. Trasy-duchy to trasy miasta za pułapką, która zapisuje każdy odczyt (pole tabeli albo geometria) ze stosem.

| czytelnik | rodzaj | przed: start / Nabrzeże / `QUAY` | po |
|---|---|---|---|
| `traffic-system` `boxes` (punkty tras przy imporcie) | import | 22 / 42 / 87 tras-duchów (błąd importu w grze) | 0 / 0 / 0 |
| `comeAndGo` → `admit` → `lanePose` (patrole na rewirach-duchach) | co spojrzenie | 558 / 532 / 32 (błąd w grze) | 0 / 0 / 0 |
| `timetable` (`use`, `length` przez pułapkę) | co spojrzenie | 2232 / 2128 / 128 | 0 / 0 / 0 |
| `vehiclePlan`, `midGap`, `beatable`, `patrolBeats` (pola tabeli przez pułapkę) | pierwszy krok | 0–1092 na czytelnika | 0 / 0 / 0 |
| `lanePose` patroli przy pierwszym kroku | pierwszy krok | 2 / 2 / 4 | 0 / 0 / 0 |
| `crowd`, `parked-cars`, `barrier-room` (`use`, `ownWay`, `tilesNear`) | `setup` | 0–12 708 | bez zmian (B3c6d) |

Czas sondy (3 punkty, z wezwaniem): 21,2 s przed, 17,2 s po (start 8,5 → 5,9 s; Nabrzeże 8,3 → 7,6 s; `QUAY` 3,4 → 3,1 s).

**Zmiany.**
- `TRAFFIC_ROWS` (`content/traffic.ts`): wiersze tabeli tras w kolejności miasta, zwykłe dane (`TrafficRow`: wszystkie pola trasy poza geometrią i pudełko punktów). Sieć z kafli daje wiersze tabeli (`TrafficLayers.rows`), sieć narzędzi z całego miasta liczy je z tras (`rowsOf`, pudełko z punktów). `routeWhole(i)` mówi, czy trasa ma wszystkie kafle. Pola trasy pełnej są polami wiersza (`routeOfPieces` je kopiuje), więc odczyt z wiersza daje to samo co z trasy, bez pułapki ducha.
- Rozkład (`world/traffic.ts`): `vehiclePlan`, `vehicleCount`, `deliveryLane`, `timetable` czytają wiersze. Przystanki trolejbusu (`stops`) są geometrią kafla, więc czyta je tylko rozkład trolejbusu (`stopsOf`), a ten liczy się tylko dla trasy w zasięgu gracza albo dla pojazdu na ulicy, czyli dla trasy pełnej; na duchu to błąd z nazwą trasy.
- Rewiry (`police-patrol.ts`): `beatable`, `patrolBeats`, `midGap` z wierszy. `patrolOn` (patrol z dala od gracza, wybór jednostki do wezwania) nie czyta już nic przez pułapkę.
- `traffic-system`: tablica `boxes` z punktów wszystkich tras przy imporcie zastąpiona filtrem `beyond` w dwóch krokach: najpierw pudełko z tabeli (`offBox(row.box) > radius + BOX_SLACK`), potem, tylko dla tras, które ono przepuści, pudełko punktów liczone przy pierwszym użyciu (`> radius`, to samo działanie co na main). Patrol, którego pudełko rewiru z tabeli leży dalej niż `PATROL_RADIUS + BOX_SLACK`, jest pomijany przed rozkładem i punktem pasa.
- Wjazd w `then`: pojazd, który na końcu pasa w widoku gracza miałby jechać dalej jako gość, a trasa `then` nie jest pełna, znika jak gość opuszczający pierścień (`remove`), bez odczytu ducha. Nad całym miastem gałąź nie zachodzi. W grze nad pierścieniem też nie powinna: domknięcie `wanted` trzyma pełną każdą trasę `then` trasy w zasięgu (test W4 z B3c5c3), a pojazd jest na ulicy tylko na trasie w zasięgu.
- Ciała pojazdów (`traffic-bodies`, `traffic-body-stretches`, `crowded`, `wayAhead`, `tooLateFor`, `drive`): czytają tylko trasy pojazdów na ulicy, a te są pełne (wjazd przez `beyond` z pudełkiem punktów albo przez `then` z kontrolą). Modele trasy (`modelsOf`) i długość w `tooLateFor` z wierszy.
- Pierścień ruchu (`TrafficRing.wanted`) trzyma trasy do `radius + BOX_SLACK` od punktu (dotąd do `radius`), żeby każda trasa, którą przepuści filtr `beyond`, była pełna także na brzegu promienia (pas 1 µm).

**Dowód równości filtrów (dla każdego rozkładu mapy, nie tylko dzisiejszego).** Pudełko z tabeli powstaje przy pieczeniu przez zaokrąglenie na zewnątrz do centymetra (`floor`, `ceil`), więc zawiera punkty trasy z dokładnością do ostatnich bitów liczby (test: odstęp punktów od pudełka ≤ `BOX_SLACK`). Punkt pasa (`lanePose`, `pointOn`) to interpolacja między dwoma punktami trasy, więc leży w pudełku punktów z tą samą dokładnością. Stąd odległość gracza od punktu pasa ≥ `offBox(pudełko z tabeli) − ε`, gdzie ε jest o rzędy mniejsze od `BOX_SLACK` (1e-6 m).
- Pas cywilny: filtr z tabeli odrzuca tylko trasy, dla których `offBox(tabela) > r + BOX_SLACK`, czyli pudełko punktów leży dalej niż r: te same trasy odrzucał main. Trasy, które przepuści, przechodzą dokładnie test main (`offBox(pudełko punktów) > r`). Zbiór tras i kolejność są więc te same co na main.
- Patrol: pominięty tylko przy `offBox(tabela) > R + BOX_SLACK`, a wtedy każdy jego punkt leży dalej niż R i `admit` main odrzucał go na pierwszym teście (`flat(pose, focus) > radius`) bez skutków ubocznych (rozkład i plan są czyste, plan zapamiętywany deterministycznie). Patrole niepominięte idą kodem main.
- `nearestPatrol` (B3c6b1, poprawka v1581 niżej): długość drogi to długość jej łamanej (`lanePath`), która zaczyna się w punkcie patrolu, a kończy w punkcie celu albo do `JOIN_GAP` (1 mm) przed nim; skok krawędzi zerowej długości jest odcinkiem tej łamanej i wchodzi do długości, więc z nierówności trójkąta droga nie jest krótsza od odcinka między końcami pomniejszonego o `NEAR_SLACK` = `JOIN_GAP` + `BOX_SLACK`.

**Poprawki z v1581.**
- `NEAR_JUMPS` (1 m) opisywało zapas na skoki krawędzi zerowej długości, które rzekomo skracają drogę. To błąd: skok jest prostym odcinkiem łamanej i wlicza się do `length`. Potrzebny zapas to tylko milimetr `join` (punkt drogi w 1 mm od poprzedniego jest pomijany, także punkt celu) i bity liczby, więc stała to teraz `NEAR_SLACK = JOIN_GAP + BOX_SLACK`, a `JOIN_GAP` jest stałą `police-lanes.ts`. Test sumy skoków (< 0,5 m) pilnował założenia, którego filtr nie potrzebuje; zastąpił go test tego, czego filtr potrzebuje: droga zaczyna się w punkcie patrolu, kończy w `JOIN_GAP` od punktu celu, jej długość to długość łamanej i nie jest mniejsza od odległości pudełka rewiru od celu minus `NEAR_SLACK` (ok. 80 dróg nad całym miastem z 500 par węzłów, część bez drogi).
- Remis w `Open.less` (`police-lanes.ts`): mały graf ręczny, w którym dwa węzły o równym f prowadzą dwoma łukami o równym koszcie do tego samego węzła; A* (z heurystyką i bez) wybiera drogę przez niższy węzeł, jak main. Mutacja odwróconego remisu jest teraz czerwona.

**Testy** (dopisane do istniejących plików, bez nowego pliku testów):
- `traffic-layers.test.ts`: wiersze tabeli dają pola tras miasta (także sieć narzędzi `own`), pudełka trzymają punkty z dokładnością `BOX_SLACK`; gra nad pierścieniem ruchu Nabrzeża (42 z 109 tras to duchy) przez 200 kroków od 10:00 z pełnym ruchem: każdy pojazd i patrol (id, trasa, miara, miejsce) jak w tej samej grze nad całym miastem, a po `setup` żaden odczyt trasy niepełnej, także `patrolOn` każdego rewiru (świat symulacji przy `setup` czyta pasy całego miasta do B3c6d). 3,0–3,4 s lokalnie.
- `traffic-deptak.test.ts`: pojazd Bajkowskiego na końcu pasa w widoku, gdy pierścień za deptakiem nie jest pełny, znika zamiast jechać dalej jako gość (1,8 s); scenariusz G-1008 wydzielony do funkcji wspólnej z testem main.
- `police-over-tiles.test.ts`: końce i długość dróg (`NEAR_SLACK`), remis `Open.less`.

**Sondy mutacyjne** (`b3c6b2/mut` w scratchpadzie): czerwone: bez filtra tabeli dla pasa (42 odczyty duchów), bez filtra pudełka rewiru (40), bez kontroli `then`, `patrolBeats`, `timetable` i `midGap` z tras zamiast wierszy, wiersze sieci `own` bez `models`, remis odwrócony, `join` gubiący punkty w 1 m, długość drogi ×0,99 i zapas `NEAR_SLACK` −10 m (test końców drogi), remis bez rozstrzygania. Zielone z wyjaśnieniem: `vehicleCount` z tras (czyta tylko trasy w zasięgu i pojazdów na ulicy, czyli pełne: ta sama wartość bez pułapki), pierścień bez `BOX_SLACK` (pas 1 µm, na dzisiejszej mapie żadna trasa w nim nie leży), filtr rewiru zawężony o 100 m (w biegu testu żaden patrol nie wjeżdża z pasa 160–260 m od gracza; równość wynika z dowodu wyżej, nie z testu).

**Wzorce i różnice.**
- World Partition (Unreal): tabela tras jako dane „always loaded”, teraz także dla rozkładu i filtrów pojazdów; geometria per kafel. Różnica: Unreal trzyma dane komórki w komórce, u nas pudełko i pola trasy są w tabeli, żeby decyzja „czy ten pojazd może przyjść” nie wymagała kafla.
- Liniowe odniesienie (ISO 19148): pojazd i patrol poza widokiem to trasa i miara z rozkładu (`timetable`, `patrolOn`), czytane z wiersza; punkt (`lanePose`) tylko dla trasy pełnej.
- Virtual Proxy i duch (GoF; Fowler, PoEAA): duch trasy zostaje dla geometrii, ale czytelnicy pól tabeli dostają zwykły wiersz zamiast pośrednika (różnica względem B3c5c: pułapka tylko tam, gdzie brak danych jest błędem).
- Szeroka faza z pudełkami (Ericson, „Real-Time Collision Detection”, rozdz. 7): pudełko z tabeli jako konserwatywny test odrzucenia przed dokładnym. Różnica: dokładny test main zostaje dla tras, które konserwatywny przepuści, więc wynik jest bitowo ten sam, nie tylko „w granicy tolerancji”.

**Czego B3c6b2 nie robi (B3c6c–d).**
- Świat symulacji przy `setup` (`crowd`, `parked-cars`, `barrier-room`: `tilesNear` i pola `use`, `ownWay` przez pułapkę) i rozruch: B3c6d.
- `wayBack` i `beatOn` do rewiru-ducha oraz zasięg pierścienia pod wezwanie (D1–D5 z k1581): B3c6d.
- Licznik zmian zamiast `held.size` w `traffic-layers.ts` (indeks `LaneGraph` i kafel wychodzący): B3c6d i B3c8. Tablica pudełek punktów `traffic-system` (`pointsBoxes`) i pamięci `traffic-body-stretches` są po indeksie trasy; przy zwalnianiu kafli (B3c8) do wyczyszczenia razem z trasą.

#### Wykonanie (B3c6c, 11.12)
Brief B3c6c: auta przy krawężniku kładzione per działka (kafel) z liniowego odniesienia w treści chunka, bez czytania całego łańcucha ulicy z innych kafli. Wynik gry równy main: `PARKED_CARS` i każde auto (miejsce, kurs, model), klucz auta (`parked-taken:<miejsce>`, G-978) i zapis bez zmian.

**Pomiar przed i po.** Sonda (`b3c6c/probe` w scratchpadzie, poza commitem): każda działka liczona w świeżych modułach nad tabelami miasta, w których każdy chunk to pułapka zapisująca odczyt pola ze stosem; przed pomiarem rozgrzewka tablic pierwszego użycia (`clearOfGame(0, 0, 1)`: teren, miejsca gry, pomosty). Czytelnik to najbardziej zewnętrzna znana funkcja na stosie. Odległość: najdalszy przeczytany chunk spoza działki od jej pudełka.

| czytelnik | przed (main) | po |
|---|---|---|
| `clearOfStops` (przystanek i cała jego najbliższa ulica, `chainsNear`) | 768 m | 0 m (sąsiedzi) |
| `chainsAmong` w `kerbCars` (całe ulice działki, `STREET_CHAINS`, `roadHalfWidth`) | 603 m | 0 m (`localChainsNear`) |
| `chainsNear` placu (`RING`) | 316 m | 0 m |
| `chainsNear` w `bayCars` | 264 m | 0 m |
| `offMultiLaneKerbs` (`inCarPark`, `listedOnce`, nawis 256 m) | 200 m | 0 m |
| `inKerbPark` (`listedOnce`, nawis 150 m) | 110 m | 0 m |
| `nearestWall` w `fits` (pierścienie bez granicy) | w działce | `wallWithin`: komórki w odległości d i dwie |
| `byLane` | kafle ruchu w zasięgu 2,5 m | bez zmian |
| `clearOfFurniture`, `clearOfGame` (meble i ich przejścia, przechodnio) | 470 m / 513 m | bez zmian (do B3c6d) |

Pierścienie z sondy: start 0 działek z odczytem spoza pierścienia, `QUAY` 0; Nabrzeże: działki 3_1 i 3_2 czytają sąsiadów spoza pierścienia (2_0, 2_1, 2_2, 3_2), czyli w zasięgu działki, oraz meble dalej. Zbiór kafli czytanych przez działki 0_-1, 1_-1, 0_0 i 1_0 stracił 2_2 i 3_2, działka 2_2 stracił 1_-1, 1_0 i 2_0, działka 3_2 stracił 1_-1, 1_0 i 2_-1. Czas `PARKED_CARS` całego miasta: 0,97 s na main, 0,79–1,06 s po (szum jednego przebiegu).

**Zmiany.**
- Odniesienie kawałka (`chainRefs`, `pnpm osm:build`): poza B3c5a (id, `s0`, długość, `half`) miejsce łańcucha w kolejności miasta (`rank`), mediana lewej strony (`left`), rodzaj łańcucha, gdy inny niż kawałka (`kind`), punkty łańcucha tuż za kawałkiem (`prev`, `next`), punkt zastępujący dolny koniec po złączeniu (`head`) i miary obu linii krawężnika na dolnym końcu (`kerb`). `at` i `s0` wskazują dolny koniec kawałka także dla kawałka pod prąd. Treść chunków rośnie z 2 684 844 do 2 709 929 B (+0,9%).
- `lublin/chain-pieces.ts`: `localChainsNear(box, reach)` składa łańcuchy z kawałków chunków w zasięgu (`MAP_REACH.near`, z `JOIN`), w kolejności miasta. Miary kawałka dodawane od `s0` tak jak `arcOf` całego łańcucha, więc są bitowo te same. `at(s)` i `kerbAt(back, off, s)` dają punkt i kierunek `pointAt` na osi i na linii krawężnika (`kerbLine` z punktami `prev`/`next`, więc normalne na końcach kawałka są te z całej linii), `nearest` odcinek po odcinku jak `projectOn`. Brak kawałka w zasięgu to `undefined`, chunk kafla nieobecnego to błąd ducha z nazwą.
- `parked-cars.ts` podzielony na `parked-fit.ts` (`fits`, losowania, `byLane`) i `parked-kerb.ts` (`kerbStreets`, `kerbCars`, `bayStreets`, `bayCars`). `kerbCars` czyta łańcuchy ulic nazwanych w chunkach działki w zasięgu `KERB_LINE_REACH` (10,01 m: przesunięcie linii krawężnika i centymetr zaokrąglenia), `bayCars` w zasięgu `BAY_REACH`, plac swoje odcinki do 4,5 m.
- `parked-street-rules.ts`: `offOtherRoads` porównuje id łańcucha, osie z komórek 16 m (`carRoadsNear`); przystanek szuka swojej ulicy leniwie i tylko w `STOP_SIDE_REACH` od słupka; `inCarPark` i `inKerbPark` czytają parkingi chunków w 0,1 m od punktu (`parksAt`) zamiast list z nawisem.
- `places.ts`: `wallWithin(x, z, d)` (ściana bliżej niż d) z pierścieni do `floor(d / CELL) + 1`, ta sama arytmetyka co `nearestWall`.

**Równość z main.** `PARKED_CARS` (302 auta, etapy 23/258/21/34) porównane z main na tych samych danych: równe co do bitu w JSON. Osobno, dla każdego łańcucha i widoku każdej działki: ten sam odcinek (kierunek co do bitu) i punkt z różnicą ostatnich bitów, bo miara kawałka jest dodawana od `s0`, a `pointAt` odejmuje długości po kolei (16% próbek różni się o 1–2 ulp, najwyżej 1e-14 m). Auto ma miejsce zaokrąglone do centymetra, więc taka różnica zmienia auto tylko przy trafieniu na granicę zaokrąglenia; to ryzyko jest opisane, nie wykluczone. `nearest` daje `d` i `side` co do bitu, `s` z różnicą ulp (`hypot` zamiast `sqrt`).

**Testy** (dopisane do istniejących plików):
- `road-chain-refs.test.ts`: odniesienie daje czytelnikowi to, czego potrzebuje (punkty, `prev`/`next`, `rank`, `kind`, miary krawężników); widok działki i całego łańcucha jak cały łańcuch, punkt w zasięgu działki zawsze czytany; zasięg `KERB_LINE_REACH` obejmuje największe przesunięcie krawężnika (0,3 s).
- `kerb-bay-cars.test.ts`: ulice działki jak `chainsAmong` w zasięgu, auta przy krawężniku każdej działki równe implementacji main wypisanej w teście, ulice parkingu przy krawężniku i pierścień placu jak z całych łańcuchów (0,4 s).
- `tile-registry-parked.test.ts`: działki 0_-1, 1_-1, 0_0, 1_0 z ulicami kafli 2_2 i 3_2 jako duchy kładą auta miasta (main pada na `podzamcze-0-2`); bez kafla 1_0 działka 1_-1 i `localChainsNear` padają z nazwą `krakowskie-2-1` (0,8 s).
- `places-tiles.test.ts`: `wallWithin` równe `nearestWall(x, z).d < d` i czyta chunki tylko w d i dwóch komórkach (0,5 s).
- `parked-street-rules.test.ts`: dotychczasowe implementacje całej mapy dla `offOtherRoads` (po id) i przystanków.

**Sondy mutacyjne** (`b3c6c/mut` w scratchpadzie), wszystkie czerwone: `kerbCars` z zasięgiem 2000 m, `localChainsNear` pomijający ducha, miary kawałka od 0, miara krawężnika z drugiego kierunku, zasięg krawężnika 5 m, `left` zastąpione `half[1]`, `wallWithin` o pierścień za krótki, `pointOn` bez przedłużenia ostatniego odcinka, `nearest` bez miary początku odcinka, zasięg ulic przystanku 1 m, ulice parkingu przy krawężniku w 1 m, pierścień placu ujemny, `kerbStreets` bez filtra nazw, krawężnik pod prąd z medianą kierunku, kurs nieodwrócony na jednokierunkowej, `fits` bez własnej ulicy.

**Wzorce i różnice.**
- World Partition (Unreal): działka to komórka, którą stawia się z jej treści i treści sąsiadów. Różnica: Unreal trzyma aktora w jednej komórce, a ulica przechodzi przez wiele kafli; jej kawałek wie, gdzie leży na całości, więc działka kładzie auta „z całej ulicy” bez reszty ulicy.
- Linear Referencing (ISO 19148; M-wartości jak `ST_LineLocatePoint` w PostGIS): miara kawałka i miary krawężników pozwalają postawić zatoki w tych samych krokach od końców ulicy w każdym kaflu. Różnica: odniesienie niesie więcej niż miarę (kolejność łańcuchów, mediany, sąsiednie punkty, miary linii krawężnika), tyle, ile potrzeba, żeby wynik był bitowo jak z całego łańcucha tam, gdzie to możliwe.
- Virtual Proxy i duch (GoF; Fowler, PoEAA, Lazy Load): chunk kafla nieobecnego to pośrednik, który przy odczycie pada z nazwą. Różnica: działka nie łapie tego błędu i nie kładzie mniej aut; brak kafla w zasięgu to błąd, nie pusty wynik.

**Czego B3c6c nie robi (B3c6d i dalej).**
- Meble i ich przejścia (`clearOfFurniture` → `furnitureNear` → `propsOf` sąsiednich chunków, `clearOfGame`, `inPassage`) czytają przechodnio do ok. 470–513 m od działki.
- Tablice pierwszego użycia (teren ze szwami `stitchedChunk`, rampy i pomosty, miejsca gry `GAME_ACTORS`, `district-m0`) czytają daleko przy zimnym starcie; test działki nad duchami uzbraja pułapkę dopiero po rozgrzewce. To warunek rozruchu (B3c6d).
- Świat symulacji przy `setup` i rozruch nad pierścieniem: B3c6d. Zwalnianie kafli i pamięci per kafel (`carRoadsNear`, `parksAt`, `listedIn`, `RING`): B3c8.

#### Wykonanie (B3c6d1, 11.12)
Brief B3c6d1: świat symulacji przy `setup` i tablice pierwszego użycia bez odczytu duchów, wynik gry równy main. Zakres przekroczył ok. 25 plików, więc krok oddaje teren symulacji, `groundY` i warstwę pasów (tłum, auta, bariery), a resztę opisuje niżej jako B3c6d1b.

**Pomiar przed i po.** Sonda (`b3c6d1/probe` w scratchpadzie, poza commitem): `Simulation.create` z pełnym tłumem i ruchem, gracz postawiony w punkcie przed załadowaniem modułów (start, Nabrzeże, `QUAY`), bez rozgrzewki. Tabele miasta, w których każdy chunk spoza kafli treści wokół punktu to pułapka zapisująca odczyt pola (poza `id`, `district`, `bounds`) ze stosem i odpowiadająca jak miasto; `props` tak samo; sieć ruchu pierścienia, trasa niepełna to pułapka, `tilesNear` zapisuje kafel spoza pierścienia. Fazy: `setup`, pierwszy krok, kroki 2–30. Liczba to odczyty duchów, w nawiasie najdalszy chunk od pierścienia.

| czytelnik | start przed / po | Nabrzeże przed / po | `QUAY` przed / po |
|---|---|---|---|
| `GroundField` (teren i pomosty w konstruktorze) | 129 / 0 | 389 / 0 | 547 / 0 |
| `tilesNear` (pasy tłumu przez `barrier-room` i `crowd-system`) | 0 / 0 | 10 877 / 0 | 12 708 / 0 |
| trasy-duchy (`use`, `ownWay` w `carSegments`, `laneGrid`) | 0 / 0 | 116 (42 trasy) / 0 | 224 (82 trasy) / 0 |
| pola tłumu chunków (`crowd`) | 0 / 0 | 62 / 1 | 65 / 0 |
| teren przez innych czytelników (W-3 w `StreamCatalog`, nawigacja Alchemii `worldNav`, miejsca aktorów, meble ulic, bariery) | 0 / 129 | 3 / 392 | 3 / 305 |
| meble i `clearOfGame` (`propsOf`, `inPassage`, miejsca gry, bloki `district-m0`) | 12 / 12 | 39 / 38 | 57 / 0 |
| razem (najdalszy chunk od pierścienia) | 141 / 141 (1380 m) | 11 486 / 431 (723 m) | 13 604 / 305 (2281 m) |
| w tym pierwszy krok i kroki 2–30 | 0 / 0 | 0 / 0 | 13 604 / 0 |

Na starcie liczba się nie zmienia, zmienia się czytelnik: odczyty terenu czterech chunków nabrzeża przez `GroundField` przeszły na W-3 w katalogu (124; W-3 leży poza kaflami startu, a katalog liczy go od razu) i miejsca aktorów (5), które na main trafiały na tablice terenu wypełnione już przez `GroundField`. Tak samo nawigacja Alchemii (`worldNav()` w konstruktorze streamera) nad Nabrzeżem i `QUAY`. Nad `QUAY` zostaje tylko ona. Czas sondy: `setup` startu 1,57 → 1,15 s, Nabrzeża 1,77 → 0,76 s, pierwszy krok nad `QUAY` 1,40 s → 29 ms (jeden przebieg, szum ok. 10%).

**Zmiany.**
- `world/ground-plan.ts` (nowy): `GroundPlan` (czy jest teren, najwyższy punkt, najdrobniejsza komórka, każdy pomost raz z chunkiem i pudełkiem) i `GroundChunks`: granice od razu, teren i pomosty chunka przy pierwszym pytaniu o niego, jako zwykły rekord (wysokość nie woła gettera). Rekord zapisany dopiero po udanym odczycie (k1498), więc odczyt ducha pada z nazwą za każdym razem, aż kafel wejdzie. `decksOf(i)` daje pomosty chunka i te z innych chunków, których pudełko z planu sięga jego granic, w kolejności miasta (to, co dawało `decksReaching` po wszystkich chunkach); `planned(flight)` mosty i biegi schodów z chunków-właścicieli w kolejności planu.
- `world/ground.ts`: `GroundField(world, cuts, vaults, plan?)`; pomosty i biegi schodów chunka pyta `GroundChunks` (`decksOf`, `flightsOf`), więc klasa ma dalej 20 członków (zapadka ADR-0031). Bez planu (małe światy, narzędzia) czyta chunki od razu i liczy plan z nich (`planOf`), jak dotąd; z planem leniwie. Szyby metra i wykopy (`cuts`) liczone zawsze od razu, bo są w sim. `bridges` leniwe. `gentle-ground.ts` dostaje granice i funkcję terenu zamiast chunków.
- `content/lublin/ground-plan.ts` i `ground-plan.generated.ts`: plan miasta pieczony przez `pnpm map:bake` (19 pomostów z 5 chunków, 1,8 kB) pod testem równości w `baked-terrain.test.ts`; `streaming.ts` podaje go `GroundField` tylko dla `WORLD_CHUNKS`.
- `content/lublin/terrain.ts`: `groundY` szuka chunków po siatce 16 m (`chunksNearPoint(MAP_REACH, 0, 0)`, jak `chunkAt`), poza ±30 km cała lista jak dotąd.
- `content/crowd.ts`: `crowdLanesOf(chunk)` (pasy chunka i pasy scen tego chunka, pamięć po udanym policzeniu); `crowdLanes()` bez zmian dla narzędzi. `CROWD_CHUNKS` pyta o pasy swojego chunka. `carSegments` i `laneGrid` (`parked-fit.ts`) biorą `use` i `ownWay` z wierszy tabeli (`trafficNet().rows`), nie z tras. `CROWD_SPOTS` przeniesione do `crowd-spots.ts` (limit 500 linii).
- `content/barrier-room.ts`: siatka odcinków pasów tłumu per chunk (`perChunk`). Bariera bierze listę chunków komórki 16 m (`chunksNearPoint`, z zapasem 8 m) i układa pasy tylko tych chunków, których granice leżą w jej zasięgu powiększonym o przewieszkę pasów, po osiach (`CROWD_LANE_OVERHANG`, 1,34 m, pieczona przez `pnpm map:bake` w `crowd-reach.generated.ts` z najdalszego punktu pasa poza granicami jego chunka). Odcinek pasa leży w przewieszce granic swojego chunka, bo leżą tam jego końce, więc wynik jest ten sam, a bariera przy krawędzi kafla nie czyta chunka-ducha za krawędzią.
- `world/crowd.ts`: pasy chunka z `crowdLanesOf`, `crowdLane(id)` najpierw z pasów już wydanych.
- `systems/crowd-system.ts`: chunk spoza strumienia bez żywych mieszkańców tylko wypada z `resident` (żeby po ponownym wczytaniu był świeży i przyszedł z tłumem) i jest pomijany przed `CROWD_CHUNKS`. Na main ta pętla dla takiego chunka robiła tylko to, ale pytanie o `CROWD_CHUNKS` liczyło jego pasy (stąd 12 708 odczytów `tilesNear` w pierwszym kroku nad `QUAY`). Pierwsza wersja pomijała też `resident.delete` (v1594): chunk wczytany w godzinie bez tłumu (doki o 21:00) po powrocie w dzień nie był świeży, mieszkańcy przychodzili tylko w krokach `look` poza wzrokiem (main 17 od razu, gałąź 0 przez 9 kroków); poprawione z testem w `crowd.test.ts`.
- `tools/merge-main.sh`: `crowd-reach.generated.ts` w liście tablic z `map:bake` (plan terenu jest w `content/lublin`, już na liście).

**Równość z main.** Złoty hash podłogi bez zmian, test dwóch przebiegów Lublina zielony, `hashes:check` zielony, `tables:check` 67/67, orto 0, skan 4809 → 4809. Sonda równości (`b3c6d1/probe/p-equal.test.ts`, ta sama na kopii main be30b4ce i na gałęzi): skróty SHA-256 pasów tłumu (53), barier wszystkich chunków (3315), `PARKED_CARS` (302), `CROWD_CHUNKS` i świata po `setup` i 60 krokach z pełnym tłumem i ruchem nad startem, Nabrzeżem i `QUAY` (1184 / 560 / 7 encji: id, komponenty, miejsce) identyczne. Plan pieczony równy `planOf(WORLD_CHUNKS)` (test), `crowdLanesOf` wszystkich chunków razem równe `crowdLanes()` (test), pomosty każdego chunka i szybu równe `decksReaching` z main (test, wyrocznia wypisana w teście). Nad Nabrzeżem świat po `setup` i 20 krokach (każda encja: id, komponenty, miejsce) równy temu samemu światu nad całym miastem.

**Testy** (dopisane do istniejących plików):
- `tile-registry-readers.test.ts`: `GroundField` z planem nad rejestrem wokół startu powstaje bez odczytu, odpowiada jak miasto w punktach startu, na nabrzeżu pada z nazwą chunka dwa razy (k1498) i dla `bridges`, po wejściu kafli równy miastu; `decksOf` każdego chunka i szybu równe wyroczni main; `groundY` po rozgrzaniu czyta granice tylko chunków z komórki 16 m; bariera we wczytanych chunkach 2,2–6 m od chunka-ducha wokół Nabrzeża bez błędu i jak w mieście (0,1 s).
- `tile-registry-readers.test.ts` (po v1594): k1498 dla pomostów sąsiada (chunk W-3 nad pierścieniem startu, sięga go pomost chunka nabrzeża spoza kafli) i dla pasów tłumu chunków chodzonych spoza kafli wokół Nabrzeża: błąd ducha dwa razy, po wejściu kafli wynik miasta.
- `crowd.test.ts` (po v1594): doki puste o 21:00, odejście, powrót o 10:00: tłum od pierwszego kroku.
- `baked-terrain.test.ts`: plan terenu i przewieszka pasów tłumu to tablice, które dają chunki (zapis przez `pnpm map:bake`); bariera znajduje każdy punkt pasa w swoim zasięgu, także pasa wystającego poza chunk.
- `traffic-asked.test.ts` (W5b): przed barierami rozgrzewa pasy tłumu per chunk (`crowdLanesOf`) zamiast całego miasta (`crowdLanes`), jak dotąd, żeby pytania barier o pasy ruchu nie mieszały się z pytaniami tłumu. Bez tej zmiany test padał, bo bariera chunka kafla 2_-1 układała pasy sąsiedniego chunka kafla 2_1 i pytania tłumu (2,6 m) liczyły się jako pytania barier.
- `traffic-layers.test.ts`: świat ustawiony nad Nabrzeżem z pełnym tłumem i ruchem, pułapki od początku (przed załadowaniem modułów): zero odczytów tras niepełnych, zero kafli ruchu spoza pierścienia, zero odczytów terenu i pomostów chunków spoza kafli przez teren symulacji; encje równe światu nad całym miastem (ok. 2,5 s).

**Sondy mutacyjne** (`b3c6d1/mut` w scratchpadzie), czerwone: `crowdLanesOf` i `decksOf` zapamiętujące przed odczytem (k1498, testy dodane po v1594), streamer bez planu (`GroundField` czyta chunki od razu), plan czytany od razu mimo podania, rekord chunka zapisany przed odczytem (pamięta nieudany odczyt), `decksOf` bez pomostów sąsiadów, `groundY` po wszystkich chunkach, `laneGrid` i `carSegments` z tras zamiast wierszy, `crowd-system` pytający o tłum chunka spoza strumienia, siatka pasów barier z całego miasta, pasy chunka w `world/crowd` liczone z całego miasta, inna wysokość w planie, inna przewieszka w tablicy, pasy chunka bez pasów scen, przewieszka 0 w filtrze barier, bariera bez filtra granic chunka (76 błędów ducha `stare-miasto-1-1`). Zielona jedna, równoważna: przewieszka 0 w liście komórki (`chunksNearPoint`), bo zapas listy 8 m mieści dziś zasięg barier (do ok. 1,6 m) z przewieszką, a granice i tak sprawdza filtr.

**Wzorce i różnice.**
- World Partition (Unreal): komórka ładowana z siatki wokół gracza. Różnica: teren symulacji zna z góry każdą komórkę (granice i plan), ale czyta jej treść dopiero przy pierwszym pytaniu; nie ma osobnego „streaming source”, kafle wchodzą rejestrem.
- Virtual Proxy i Lazy Load (GoF; Fowler, PoEAA): chunk w `GroundChunks` i pasy w `crowdLanesOf` to pośrednicy liczeni przy pierwszym odczycie. Różnica: nieudany odczyt niczego nie zapamiętuje (k1498), więc pośrednik nigdy nie odpowiada mniej niż miasto; błąd ducha z nazwą chunka przechodzi do wołającego.
- Spatial Partition (Nystrom, „Game Programming Patterns”): `groundY` i bariery pytają siatkę 16 m (`MAP_REACH`) zamiast przechodzić po chunkach. Różnica: zasięg pytania barier powiększony o przewieszkę pasów, pieczoną z danych, nie zgadywaną.
- Pieczenie z testem równości (jak `metro-ground.generated.ts`, `SITE_HEIGHTS`): plan terenu i przewieszka to liczby z danych pod testem, przeliczane przez `map:bake` i `merge:main`, bez ręcznej listy.

**Czego B3c6d1 nie robi (B3c6d1b).** Odczyty duchów, które zostają w `setup` (sonda „po”):
- W-3 w `StreamCatalog`: katalog liczy chunki spoza kafli od razu (W-3, Trasa), a W-3 czyta teren nabrzeża (124 odczyty na starcie). Potrzebny pieczony licznik rzeczy i id W-3 albo katalog leniwy per chunk.
- Nawigacja Alchemii (`worldNav()` w konstruktorze streamera, `groundY` przez szwy i rampy): 305 odczytów nad Nabrzeżem i `QUAY`. Siatka nawigacji pieczona albo liczona przy pierwszym czytelniku.
- Miejsca tłumu (`CROWD_SPOTS`, `SEAT_SPOTS`, `ACTIVITY_SPOTS`) jako całe listy: `residentSpots` i `bySpot` w `barrier-room`, `CROWD_CHUNKS`; per chunk jak pasy.
- `clearOfGame` (miejsca gry `GAME_ACTORS` przy `spotNow`, bloki `district-m0`, myjnia), `CROWD_BLOCKS`, meble przechodnio (`propsOf` → `clearOfGame`/`inPassage`/`passages`, `inBuilding` przy wczytaniu miejsc): do 723 m od pierścienia nad Nabrzeżem.
- Zasięg wczytania szwów terenu (`stitchedChunk`, rampy, pomosty sąsiadów) liczony z danych: dziś `groundY` przy pierwszym pytaniu w chunku czyta sąsiadów przez szwy.
- `bridges` przy strzale i `deckLanding`: pierwsze pytanie czyta wszystkie mosty (5 chunków), nad duchem błąd z nazwą; do rozwiązania razem z rozruchem (mosty w pierścieniu albo plan mostów z wysokościami).
- Test integracyjny zera odczytów duchów w `setup` z rejestrem zamkniętym od początku (dziś test łapie tylko trasy, kafle ruchu i teren symulacji, bo reszta jeszcze czyta).
- Policja D1–D6 (B3c6d2), rozruch, `prepare`, ekran błędu i planer dronów (B3c6d3), zwalnianie kafli (B3c8) bez zmian.

#### Wykonanie (B3c6d1b, 11.12)
Brief B3c6d1b: reszta świata symulacji przy `setup` (lista „Czego B3c6d1 nie robi”) czyta tylko chunki wczytanych kafli albo pieczone tablice, wynik gry równy main. Zakres całej listy przekracza jeden krok (ok. 25 plików), więc krok oddaje katalog strumienia (W-3), graf poziomów miasta i postaci w `clearOfGame`, a resztę opisuje niżej jako B3c6d1c.

**Pomiar przed i po.** Dwie sondy w scratchpadzie (`b3c6d1b/probe`, poza commitem), nad tabelami miasta, w których każdy chunk spoza kafli treści wokół punktu (`mapTilesWithin(MAP_TILE_DRAW_RADIUS)`) to szpieg zapisujący odczyt pola poza `id`, `district`, `bounds` i odpowiadający jak miasto:
- `p-setup` (sonda B3c6d1): `Simulation.create` z pełnym tłumem i ruchem, gracz w punkcie, pułapki przed załadowaniem modułów; razem start / Nabrzeże / `QUAY`: 141 / 431 / 305 → 141 / 431 / 0. Sonda liczy tylko pierwsze dotknięcie chunka (potem teren jest w pamięci), więc liczby startu i Nabrzeża zostają, a zmienia się czytelnik: po kroku wszystkie ich odczyty idą przez `bySpot` w `barrier-room` (miejsca tłumu jako całe listy).
- `p-readers`: każdy czytelnik z listy sam, w świeżym grafie modułów. Liczba to odczyty duchów (start / Nabrzeże / `QUAY`):

| czytelnik | main | B3c6d1b |
|---|---|---|
| W-3 w `StreamCatalog` (konstruktor katalogu) | 121 / 0 / 0 | 0 / 0 / 0 |
| graf poziomów `worldNav()` z wysokościami węzłów (Alchemia, W-3) | 121 / 293 / 305 | 0 / 0 / 0 |
| `clearOfGame` przy meblach wczytanych chunków (postaci gry, bloki scen) | 0 / 398 / 551 | 0 / 292 / 0 |
| meble wczytanych chunków (`WORLD_STREET_PROPS`, przechodnio) | 0 / 412 / 551 | 0 / 400 / 0 |
| `CROWD_SPOTS`, `SEAT_SPOTS` (całe listy) | 141 / 431 / 607 | bez zmian |
| `ACTIVITY_SPOTS` (cała lista) | 0 / 426 / 591 | 0 / 422 / 572 |
| `bySpot` przy meblach wczytanych chunków | 141 / 431 / 607 | bez zmian |
| `CROWD_BLOCKS` | 0 / 388 / 529 | bez zmian |
| `groundY` na siatce 12 m wczytanych chunków (szwy) | 0 / 290 / 0 | bez zmian |
| `bridges` terenu symulacji | 127 / 348 / 498 | bez zmian |

Na prawdziwym rejestrze z zamkniętymi duchami (`shutRound`): streamer miasta powstaje nad startem, Nabrzeżem i `QUAY` bez odczytu ducha; cały `setup` i 20 kroków nad `QUAY` bez odczytu ducha; `setup` nad startem pada na `nabrzeze-0-0` (teren przez `SEAT_SPOTS`), nad Nabrzeżem na `krakowskie-2-0` (budynki sąsiada przez `inBuilding` w leniwych meblach, czyli meble przechodnio). Czas `setup` z sondy (jeden przebieg): start 1,88 → 1,02 s, Nabrzeże 1,26 → 0,68 s, `QUAY` 0,45 s → 2 ms.

**Zmiany.**
- `world/stream-catalog.ts`: chunk spoza kafli z pieczoną liczbą rzeczy (`ChunkDef.propCount`) bierze id od razu w tej samej kolejności (rzeczy, potem postaci z alokatora; urządzenia i metro po wszystkich chunkach), a szablony robi przy pierwszym pytaniu (`built`), sprawdzając liczbę z tablicą (inna liczba to błąd z nazwą chunka i `pnpm map:bake`). Liczenie chunka (także kafla) czyta jego listy w całości przed wzięciem id i zapisuje szablony na końcu, a licznik kafla rośnie dopiero po udanym liczeniu: nieudany odczyt nie bierze id i niczego nie zapamiętuje (k1498; na main licznik rósł przed liczeniem, a lista była zapisana przed odczytem, więc chunk-duch zostawał pusty na zawsze).
- `content/off-tile-counts.generated.ts` (nowy, `pnpm map:bake`): W-3 565 rzeczy, Trasa Podziemna 31; `world-map.ts` podaje je w `propCount`.
- `content/nav-ground.ts` i `nav-ground.generated.ts` (nowe, `pnpm map:bake`): teren pod 27 węzłami grafu poziomów stojącymi na ulicy (Alchemia: `nav`, `parking-nav`, `p2-nav`, `shelter-nav`, `mall-nav`, `front-nav`; W-3: `tessen-w3/nav.ts`). Punkt spoza tablicy to błąd z nazwą punktu. Węzły W-3 zostają leniwe (`lazyHeight` z tablicy), bo graf W-3 powstaje przy imporcie.
- `content/street-props.ts`: `nearGame` układa postaci gry w siatce po punkcie, o który pytano (`spotAnchor`, bez odczytu mapy), a zapytanie rośnie o `ACTOR_SPOT_SHIFT` (5,39 m, `actor-reach.generated.ts`, `pnpm map:bake`: najdalsze przesunięcie miejsca postaci od punktu po osi). Dokładny test liczy tylko miejsca kandydatów, więc wynik ten sam.
- `tools/merge-main.sh`: trzy nowe tablice w liście przeliczanych przez `map:bake`.

**Równość z main.** Złoty hash bez zmian, test dwóch przebiegów Lublina zielony, `hashes:check` zielony. Sonda `b3c6d1b/probe/p-equal.test.ts` na gałęzi i na `packages/sim/src` z main (wynik w `equal-eq-head.txt` i `equal-eq-main.txt`, identyczne): graf poziomów (298 węzłów, 311 krawędzi, z wysokościami), szablony katalogu każdego chunka (13 003 id), 565 bytów W-3, `nearGame` i `clearOfGame` na siatce 2,3 m całego miasta (877 656 pytań), bariery wszystkich chunków (3315), świat po `setup` i po 60 krokach z pełnym tłumem i ruchem oraz skrót stanu nad startem, Nabrzeżem, `QUAY` i W-3.

**Testy** (dopisane do istniejących plików):
- `stream-catalog-lazy.test.ts`: katalog nie czyta przy starcie żadnego chunka, W-3 czyta przy pierwszym pytaniu; chunk kafla (pierwszy i drugi w kaflu) i W-3 z listami padającymi jak duch: błąd dwa razy, po wejściu kafla szablony i id jak liczone od razu (k1498); liczba różna od rzeczy to błąd.
- `tile-registry-readers.test.ts`: streamer miasta nad rejestrem z zamkniętymi duchami wokół startu, Nabrzeża i `QUAY` bez odczytu ducha, id przechodniów i graf poziomów (z wysokościami) równe miastu; `nearGame` przy meblach nabrzeża i wokół postaci nad rejestrem wokół Nabrzeża bez odczytu ducha i jak w mieście.
- `traffic-layers.test.ts`: świat ustawiony nad `QUAY` nad rejestrem z zamkniętymi duchami i pierścieniem ruchu: `setup` i 20 kroków bez odczytu ducha, trasy niepełnej i kafla ruchu spoza pierścienia, encje równe miastu.
- `baked-terrain.test.ts`: trzy nowe tablice to to, co dają dane (pieczenie grafu podmienia `navGroundY` na teren przez `vi.doMock` i porównuje graf z tablicy z grafem z terenu).

**Sondy mutacyjne** (`b3c6d1b/mut`, wyniki `wyniki.txt`), wszystkie czerwone: `propCount` pominięty (W-3 liczony od razu), licznik kafla przed udanym liczeniem, pusta lista zapisana przed odczytem, odłożony chunk zapomniany przed odczytem, bez sprawdzenia pieczonej liczby, węzły Alchemii z `groundY`, węzły W-3 z `ground`, katalog czytający całe miasto (integracyjny nad `QUAY` też czerwony), inna liczba W-3 w tablicy, inna wysokość w tablicy grafu, postaci w siatce po swoim miejscu, zapytanie bez przesunięcia (czerwony `content-culling-near`), inne przesunięcie w tablicy.

**Wzorce i różnice.**
- World Partition (Unreal): komórki ładowane wokół gracza. Różnica: streamer przy `setup` nie czyta treści żadnej komórki poza wczytanymi; to, czego potrzebuje z całego miasta (liczba rzeczy W-3, wysokości węzłów grafu), jest w pieczonej tablicy, jak warstwa „always loaded”.
- Virtual Proxy i Lazy Load z „gotowe dopiero po udanym liczeniu” (GoF; Fowler, PoEAA): szablony W-3 i chunków kafli powstają przy pierwszym pytaniu i są zapisywane dopiero po udanym odczycie. Różnica: id biorą od razu (Hi/Lo z liczby pieczonej), bo id W-3 zależą od kolejności alokatora; pośrednik nie odpowiada mniej niż miasto, tylko błędem ducha z nazwą.
- Spatial Partition („Game Programming Patterns”): postaci w siatce 16 m po punkcie zapytania, zasięg powiększony o przesunięcie pieczone z danych (jak przewieszka pasów tłumu w B3c6d1).
- Pieczenie z testem równości (jak `metro-ground.generated.ts`): trzy tablice przez `map:bake` i `merge:main`, bez ręcznej listy; tablica grafu powstaje z punktów, o które graf naprawdę pyta.

**Czego B3c6d1b nie robi (B3c6d1c).** Odczyty duchów, które zostają w `setup` (start i Nabrzeże; nad `QUAY` zero):
- Miejsca tłumu (`CROWD_SPOTS`, `SEAT_SPOTS`, `ACTIVITY_SPOTS`) jako całe listy: `bySpot` w `barrier-room` przy pierwszej barierze, `world/crowd.ts` i `passersby.ts` (filtr po chunku). Propozycja: miejsca per chunk (`crowdSpotsOf(chunk)`) z kotwicą (`spotAnchor`, pozycja mebla) i pieczonym zasięgiem przesunięcia, `chunkSpots` z `ACTIVITY_SPOTS` i postaciami z otoczenia chunka (jak `nearGame`). Nie pieczemy listy punktów całego miasta (rosłaby z mapą w paczce).
- `CROWD_BLOCKS` (bloki `district-m0` i Kanału na terenie Krakowskiego), bloki scen w `nearGame` przy miejscu sceny.
- Meble przechodnio i szwy na krawędzi pierścienia: chunk kafla przy krawędzi pierścienia czyta teren sąsiada-ducha przez szwy, rampy i pomosty (`groundY` 290 odczytów nad Nabrzeżem), a jego meble `inBuilding`/`inPassage` sąsiada. Propozycja: zasięg treści chunka (sąsiedzi przez szwy, rampy i pomosty) pieczony z danych i pierścień treści, który czyta tylko chunki z całym zasięgiem w kaflach (albo kafle zasięgu dociągane razem), bez ręcznej listy.
- `bridges` przy strzale i `deckLanding`: pierwsze pytanie czyta wszystkie mosty (5 chunków i przez szwy ich sąsiadów). Propozycja: pośrednik per most z pudełkiem z planu (`GroundPlan.decks`) i resztą z chunka przy pierwszym odczycie, bez nowego członka `GroundField` (limit 20).
- Test integracyjny zera odczytów w `setup` nad startem i Nabrzeżem (dziś zero tylko nad `QUAY` i dla samego streamera nad trzema punktami).
- Policja D1–D6 (B3c6d2), rozruch, `prepare`, ekran błędu i planer dronów (B3c6d3), zwalnianie kafli (B3c8) bez zmian.

#### Wykonanie (B3c6d1c, 11.12)
Brief B3c6d1c: `setup` nad startem, Nabrzeżem i `QUAY` bez odczytu duchów na prawdziwym rejestrze z duchami zamkniętymi od początku, wynik gry równy main. Krok oddaje miejsca tłumu i przechodniów per chunk, bloki tłumu i sceny ulic przy miejscu sceny oraz `bridges` per most. Zasięg treści chunka przy krawędzi pierścienia nie jest potrzebny do `setup` i przechodzi do B3c6d1d (niżej, z pomiarem).

**Pomiar przed i po.** Sondy w scratchpadzie (`b3c6d1c/probe`, poza commitem):
- `p-real` (rejestr `round(at)` z duchami zamkniętymi od początku, streamer, `setup` i 20 kroków): przed: start pada na `nabrzeze-0-0` (teren przez `SEAT_SPOTS`), Nabrzeże na `krakowskie-2-0` (budynki przez `inBuilding` w miejscach przy ścianie z `CROWD_SPOTS`), `QUAY` bez odczytu; po: wszystkie trzy punkty bez odczytu ducha.
- `p-setup` (szpiedzy, liczą pierwsze dotknięcie chunka; start / Nabrzeże / `QUAY`): 141 / 431 / 0 → 0 / 0 / 0. Po zmianie miejsc tłumu nad Nabrzeżem zostały kolejno myjnia (`CAR_WASH_SOLIDS` w ulicy każdego chunka, 287) i zaplecze Koi (`KOI_BACK_OWN` w pokojach, 286): obie listy były liczone dla każdego chunka, który pytał o ulicę albo pokoje.
- `p-readers` (każdy czytelnik osobno w świeżym grafie modułów; „chunki strumienia” to chunki w `loadRadius` 30 m od punktu, liczba to odczyty duchów, start / Nabrzeże / `QUAY`:

| czytelnik | main | B3c6d1c |
|---|---|---|
| miejsca tłumu chunków strumienia (`crowdSpotsOf`; na main filtr `CROWD_SPOTS`) | 141 / 431 / 0 | 0 / 0 / 0 |
| miejsca przechodniów chunków strumienia (`activitySpotsOf`; na main filtr `ACTIVITY_SPOTS`) | 0 / 422 / 0 | 0 / 0 / 0 |
| `CROWD_CHUNKS` chunków strumienia | 0 / 431 / 0 | 0 / 0 / 0 |
| `bySpot` przy meblach chunków strumienia | 141 / 431 / 0 | 0 / 0 / 0 |
| `nearCrowdBlock` przy meblach chunków strumienia | 0 / 388 / 0 | 0 / 0 / 0 |
| ulica i pokoje chunków strumienia (sceny kart) | 141 / 431 / 0 | 0 / 0 / 0 |
| `bridges`: liczba i pudełka | 127 / 348 / 498 | 0 / 0 / 0 |
| `bridges`: obrysy i osie wszystkich mostów | 127 / 348 / 498 | bez zmian (czyta każdy most) |
| `bySpot` przy meblach wszystkich wczytanych chunków (krawędź pierścienia) | 141 / 431 / 607 | 0 / 427 / 0 |
| `clearOfGame`, meble i `groundY` przy meblach wczytanych chunków (krawędź) | 0 / 292 / 0, 0 / 400 / 0, 0 / 290 / 0 | bez zmian |
| całe listy `CROWD_SPOTS`, `SEAT_SPOTS`, `ACTIVITY_SPOTS`, `CROWD_BLOCKS` | 141 / 431 / 607 itd. | bez zmian (zostają dla testów i `residentSpots`; gra ich nie czyta) |

Strzał i `deckLanding` sprawdzają pudełko mostu przed obrysem, więc pytanie przy moście czyta tylko chunk tego mostu.

Czas `setup` z sondy (jeden przebieg, orientacyjnie): start 1,75 → 1,10 s, Nabrzeże 1,13 → 0,37 s, `QUAY` 3 → 2 ms.

**Zmiany.**
- `content/crowd-spot.ts`: `SpotSource` (źródło miejsc przypisane chunkowi albo z kotwicą, czyli punktem, o który pytano) i `spotsIn` (miejsca chunka ze źródeł przypisanych mu albo z kotwicą w pieczonym przesunięciu od jego granic, w kolejności źródeł).
- `content/crowd-spots.ts`: `CROWD_SPOTS` jako lista źródeł (`CROWD_SPOT_SOURCES`, jej zrobienie nic nie czyta); `crowdSpotsOf(chunk)` to `CROWD_SPOTS` przefiltrowane do chunka, w tej samej kolejności i tymi samymi obiektami, ze źródeł przypisanych chunkowi (Koi, rynek Alchemii, doki), z kotwicą w `RESIDENT_SPOT_SHIFT` (miejsca przy ścianie) i z jego siedzeń. Zapamiętane dopiero po udanym liczeniu (k1498).
- `content/crowd-seats.ts`: `seatSpotsOf(chunk)`; siedzenie sprawdza miejsca przechodniów (`activitySpotsNear`) i postaci gry (`gameActorsNear`) tylko w pobliżu, nie całe listy.
- `content/activity-spots.ts`: źródła z kotwicą (`ACTIVITY_SPOT_SOURCES`), `activitySpotsOf(chunk)`, `activitySpotsNear` i `residentChunksNear` (chunki, których miejsca mogą leżeć w `r` od punktu, `RESIDENT_SPOT_OVERHANG`).
- `content/crowd-reach.generated.ts` (`pnpm map:bake`): dwie nowe liczby obok przewieszki pasów: `RESIDENT_SPOT_SHIFT` 9,38 m (najdalsze miejsce od swojej kotwicy po osi) i `RESIDENT_SPOT_OVERHANG` 0 (każde miejsce leży w granicach swojego chunka).
- `content/barrier-room.ts`: `bySpot` pyta siatki miejsc chunków w zasięgu punktu (`perChunk`), nie siatkę całego miasta. `residentSpots` zostaje jako lista miasta dla testów.
- `content/crowd.ts`: `CROWD_CHUNKS` z `crowdSpotsOf`; `nearCrowdBlock` bierze bloki M0 i Kanału dopiero, gdy punkt jest przy miejscu sceny (`GAME_SCENES[].site`), jak `nearGame`; bloki metra z planu.
- `world/crowd.ts`, `world/passersby.ts`: miejsca swojego chunka (`crowdSpotsOf`, `activitySpotsOf`).
- `content/street-props.ts`: `gameActorsNear` (postaci z siatki po kotwicy z `ACTOR_SPOT_SHIFT`).
- `content/world-map.ts`: sceny kart w ulicy i pokojach chunka (myjnia, Rynek, Grodzka, deptak, Po Farze, Lubartowska, Plac Zamkowy, zaplecze Koi) tylko dla chunka, którego granice stykają się z miejscem sceny z karty (`ROOM_DETAILS`; zaplecze Koi: karty baru i podwórka razem), w kolejności i z id jak dotąd.
- `world/ground-plan.ts`, `world/ground.ts`: `GroundChunks.bridges()` daje pośrednika per most: pudełko z planu, obrys, oś i wysokości z chunka mostu przy pierwszym odczycie, zapamiętane po udanym. `GroundField` ma dalej 20 członków.

**Równość z main.** Złoty hash bez zmian, test dwóch przebiegów Lublina zielony, `hashes:check`, `tables:check`, orto 0, skan bez nowych miejsc. Sonda `b3c6d1c/probe/p-equal.test.ts` na gałęzi i na `packages/sim/src` z main (`equal-head.txt` i `equal-main.txt`, identyczne): całe listy miejsc tłumu (444) i przechodniów (30), `CROWD_CHUNKS`, `nearCrowdBlock` i `bySpot` (dwa promienie) na siatce 2,3 m całego miasta (1 316 484 pytań), ulica i pokoje wszystkich chunków (11 179 rzeczy), szablony katalogu (13 003 id), bariery (3315), 16 mostów (pudełko, obrys, oś, wysokości), świat po `setup` i po 60 krokach z pełnym tłumem i ruchem oraz skrót stanu nad startem, Nabrzeżem, `QUAY` i Rynkiem.

**Testy** (dopisane do istniejących plików):
- `baked-terrain.test.ts`: tablica przesunięcia i przewieszki miejsc to to, co dają dane; `crowdSpotsOf` i `activitySpotsOf` każdego chunka równe listom miasta przefiltrowanym do chunka (te same obiekty, ta sama kolejność), suma równa długości list (każde miejsce w chunku mapy); żadne siedzenie w 1,3 m od miejsca przechodnia albo postaci gry na ziemi z list całego miasta.
- `tile-registry-readers.test.ts`: miejsca chunków Podzamcza nad rejestrem wokół Nabrzeża padają z nazwą ducha dwa razy, po wejściu kafli równe miastu (k1498); awaria jednego źródła (piąte miejsce przy ścianie deptaka) nie zostawia mniej miejsc chunka; punkty scen ulic w miejscu sceny i w chunku, który się z nim styka; świat po `setup` i 3 krokach nad startem oraz nad Nabrzeżem i `QUAY` z duchami zamkniętymi od początku bez odczytu ducha i równy miastu; pudełka mostów z planu, most nabrzeża pada z nazwą dwa razy, wczytany równy miastu; `bridges()` równe przejściu po pomostach wszystkich chunków.

**Sondy mutacyjne** (`b3c6d1c/mut/wyniki.txt`), czerwone: `crowdSpotsOf` z całego miasta (integracyjny nad startem), `crowdSpotsOf`, `activitySpotsOf` i `seatSpotsOf` zapamiętane przed odczytem, źródło przechodnia zapamiętujące pustą listę przed odczytem, przesunięcie 0 w wyborze źródeł (obie osie), inne przesunięcie w tablicy, `bySpot` bez miejsc przechodniów (`content-culling-e1c`), `bySpot` z całego miasta (oba integracyjne), siedzenia bez sprawdzenia przechodniów w pobliżu, bloki scen z dala od miejsca sceny (`content-culling-e1c`), sceny ulic z całego miasta, zaplecze Koi tylko w witrynie karty zaplecza, most zapamiętany przed odczytem, most czytający chunk od razu. Zielone, z powodem: przesunięcie 0 tylko po osi x (żadne miejsce nie wychodzi dziś z chunka kotwicy po x; po obu osiach czerwona), siedzenia bez sprawdzenia postaci gry i `gameActorsNear` bez przesunięcia kotwicy (żadne siedzenie nie wypada dziś w 1,3 m od postaci gry, test wyroczni z list całego miasta to trzyma, a strażnik jest uśpiony jak na main), bloki tłumu bez bramki miejsca sceny (siatki scen M0 i Kanału nie czytają duchów nad trzema punktami, bramkę trzyma mutacja „scena z dala od miejsca”), drugi most o tym samym pudełku (dziś żadne dwa mosty nie mają tego samego pudełka).

**Wzorce i różnice.**
- World Partition (Unreal, komórki wokół gracza, warstwa „always loaded”): miejsca chunka powstają z danych jego otoczenia, a z całego miasta tylko dwie pieczone liczby (przesunięcie i przewieszka miejsc) i lista źródeł z kotwicami, która nic nie czyta. Różnica: nie ma komórek „zawsze wczytanych” z treścią, a kotwice są w kodzie, nie w pieczonej liście punktów (lista rosłaby z mapą).
- Virtual Proxy i Lazy Load z „gotowe dopiero po udanym liczeniu” (GoF; Fowler, PoEAA): źródło miejsc, lista miejsc chunka i most to pośrednicy liczeni przy pierwszym odczycie i zapamiętani dopiero po udanym. Różnica: pośrednik nie odpowiada mniej niż miasto; błąd ducha z nazwą chunka przechodzi do wołającego.
- Spatial Partition z fazą szeroką po pudełkach (Nystrom, „Game Programming Patterns”): chunk wybiera źródła po kotwicy w granicach powiększonych o pieczone przesunięcie, bariera chunki po punkcie z przewieszką miejsc, bloki tłumu i sceny ulic po miejscu sceny. Różnica: zasięgi są pieczone z danych pod testem równości, nie zgadywane; miejsca scen to witryny kart (`ROOM_DETAILS`), jak `GAME_SCENES`.
- Pieczenie z testem równości (jak `crowd-reach.generated.ts` w B3c6d1): dwie liczby dopisane do tej samej tablicy, przeliczane przez `map:bake` i `merge:main` (plik już jest na liście).

**Czego B3c6d1c nie robi (B3c6d1d).** `setup` nad trzema punktami nie czyta duchów, bo strumień (30 m) leży daleko od krawędzi pierścienia treści. Zostaje krawędź pierścienia: chunk kafla przy duchu czyta treść ducha, gdy ktoś pyta o treść tego chunka (renderer pierścienia scenerii, przyszłe `prepare(at)`):
- pomiar `p-reach` (każdy chunk sam w świeżym grafie modułów, szpiedzy na pozostałych): treść każdego chunka Starego Miasta, Krakowskiego i Podzamcza (pola `props` i `street`) czyta pola pozostałych 18 chunków tej grupy (19 chunków w 12 kaflach), do 1,08 km od siebie; chunk nabrzeża czyta trzy pozostałe chunki nabrzeża. Najwięcej odczytów: bariery (`chunkBarriers`), auta na działkach (`parkedCarsOf`, do 2504 odczytów pól dla `podzamcze-2-0`), lampy na ścianach (`streetPropsNear`), grupowanie rzeczy scen (`mapGameProps`), wszystko przez teren sąsiadów (szwy, rampy, pomosty, biegi schodów);
- nad rejestrem wokół Nabrzeża `crowdSpotsOf` sześciu chunków Podzamcza pada z nazwą ducha (meble i przejścia Starego Miasta i Podzamcza), `bySpot`, `clearOfGame`, meble i `groundY` przy meblach wszystkich wczytanych chunków czytają 11–13 duchów (tabela wyżej);
- propozycja bez zmian: zasięg treści chunka pieczony z danych i pierścień treści, który czyta tylko chunki z całym zasięgiem w kaflach (albo kafle zasięgu dociągane razem). Przy dzisiejszym zasięgu (cała grupa 19 chunków) pierwszym krokiem jest zawężenie zasięgu terenu (domknięcie szwów, ramp i pomostów per chunk) i aut na działkach; dopiero wtedy pieczony zasięg ma sens;
- policja D1–D6 (B3c6d2), rozruch, `prepare`, ekran błędu i planer dronów (B3c6d3), zwalnianie kafli (B3c8) bez zmian.

#### Wykonanie (B3c6d2, 11.12)
Brief B3c6d2: wezwanie policji, powrót i patrole oraz pierścień ruchu z wyprzedzeniem wczytania działają nad częścią kafli bez odczytu duchów i bez cichej zmiany zachowania (warunki D1–D5 z k1581 i D6 z k1583), wynik gry nad całym miastem równy main. Krok oddaje wszystkie sześć warunków w jednej zmianie (13 plików).

**Pomiar przed i po.** Sonda `b3c6d2/probe/p-drive` (poza commitem): przejazd pieszo (5 m/s) i autem (50 m/s) przez Krakowskie, Stare Miasto i Podzamcze (`west`) oraz przez nabrzeże (`quay`). Pierścień ruchu bez treści (`content` pusty, najgorszy przypadek), każdy kafel prosi `toEnter` i dostaje 150 kroków (2,5 s) później, wezwanie Tessen co 300 kroków. Szpiedzy notują odczyty tras niecałych i błędy grafu (odpowiedź z miasta, żeby przebieg szedł dalej), a pojazdy w 0,6 promienia porównują z przebiegiem nad całym miastem co 30 kroków.

| czytelnik (odczyty duchów) | main (`b0`) | B3c6d2 (`a0`) |
|---|---|---|
| A* w `nearestPatrol` (`h`, punkty tras), `west` pieszo | 408 odczytów, 26 tras, błędy grafu `node`, `out`, `along` | 0 |
| `admit` i `lanePose` ruchu, `west` pieszo / autem | 289, 3 trasy / 342, 7 tras | 0 / 0 |
| `drive` (długość, zakręty, punkty, `ownWay`, `ring`), `west` autem | po 153 na pole | 0 |
| `crowded`, `stopsOf`, `beyond` (`pointsBox`), `west` autem | 61, 20, 7 | 0 |
| `tilesNear` (`onCarLane`), `west` autem | 51 | 0 |
| `wayBack` (punkty rewiru), `laneRoute` powrotu i `nearestUnit`, `quay` pieszo | 2, 4, 2 | 0 |
| `quay` autem | 0 | 0 |
| pojazdy w 0,6 promienia różne od miasta | 0 z 482 / 84 / 235 / 59 próbek | 0 / 0 / 0 / 0 |

Pierścień (sonda `p-rc`, kafle z 16; treść w promieniu rysowania / wczytania):

| punkt | main (`traffic`, bez wyprzedzenia) | ruch z wyprzedzeniem | cały pierścień (`wanted`) | kafle pod wezwanie: wyszukiwania / jednostki |
|---|---|---|---|---|
| start | 12 / 10 | 12 / 12 | 16 / 16 | 12 / 13 |
| Nabrzeże | 9 / 4 | 9 / 4 | 14 / 14 | 4 / 11 |
| `QUAY` | 4 / 4 | 4 / 4 | 13 / 13 | 4 / 8 |

Na dzisiejszej mapie pierścień pod wezwanie bierze prawie całą mapę przez człon jednostek: rewirów jest sześć, dwa w każdej z trzech dzielnic, więc jednostka nad nabrzeżem może przyjechać z rewiru na zachodzie (najdalszy narożnik trzeciego rewiru od nabrzeża leży ok. 2,2 km dalej). Gra dziś i tak wczytuje wszystkie kafle naraz (`installMapTilesAsync` bez `at`), więc rozmiar paczki, pamięć, czas startu i powierzchnia mapy są bez zmian.

**Zmiany.**
- `content/police-reach.ts` (nowy): stałe wezwania (`NEAR_UNIT`, `COME_IN`, `CALL_REACH`, `SEEN_SHARE`, `MAX_UNITS`, `CUT_SLACK`, `EDGE_SLACK`), `speedsOf`, `nearCost`, wybór rewirów `beatsOf` (przeniesiony z `police-patrol.ts`, ta sama kolejność) oraz dwa zbiory tras z samej tabeli: `searchRoutes` (to, co czytają wyszukiwania wezwania w `CALL_REACH` od punktu, plus `ahead`) i `unitRoutes` (rewiry, z których może przyjechać jednostka, z ich `links`).
- `world/police-lanes.ts`: `laneRoute(from, to, heuristic, most)` kończy bez drogi, gdy węzeł zdjęty z listy otwartej ma f > `most` (D2). Bez `most` działa jak dotąd.
- `systems/police-call-system.ts`: `nearestPatrol` tnie A* po koszcie `nearCost(LANE_GRAPH.least)` i przepuszcza patrol dopiero, gdy pudełko jego trasy **i** jego punkt leżą w `NEAR_UNIT` od celu. `wayBack` i `beatOn` są eksportowane z wąskim typem (do testu). Żadnego `catch` (D3).
- `content/lane-graph.ts`: `least` (najwolniejsza prędkość drogi: tras jezdnych i `LINK_SPEED`).
- `content/lublin/traffic-layers.ts`: `FETCH` i `LOAD_AHEAD` (125 m: auto 50 m/s przez 2,5 s pobrania, ten sam zapas co `MAP_TILE_LOAD_RADIUS`); pierścień rozbity na części `wanted` = `traffic` (sąsiedzi treści `nextTo` i trasy jeżdżone `driven` z domknięciem `then` i `links`, promień ruchu + `ahead`) ∪ `calls` (`searchRoutes` ∪ `unitRoutes` z `LOAD_AHEAD`). Wersja indeksu grafu to licznik zmian (`changes`), nie `held.size` (v1581).
- `systems/traffic-system.ts`: bez usuwania pojazdu na końcu pasa, gdy trasa `then` nie jest cała. Poza widokiem pojazd znika na końcu pasa jak dotąd (warunek wyżej w tej samej gałęzi), więc to usunięcie działało tylko w widoku. Teraz w widoku jedzie dalej jak nad miastem, a trasa niecała to błąd ducha z nazwą (D6). `routeWhole` w `content/traffic.ts` usunięte (nieużywane).

**Dowód (D1–D6).**
- D2: heurystyka (odległość / `top`) jest spójna: test sprawdza każdą krawędź grafu miasta (odległość węzłów ≤ długość + `EDGE_SLACK`, koszt · `top` ≥ odległość − `EDGE_SLACK`). Węzły schodzą więc z listy po f, a f celu to koszt drogi. Droga o długości ≤ `NEAR_UNIT` kosztuje ≤ długość / `least` (test: koszt · `least` ≤ długość dla każdej krawędzi), czyli ≤ `nearCost`. A* odcięty znajduje ją jak nieodcięty i przeczytał przedtem to samo. Odcięcie po długości wybrałoby wolną krótką drogę tam, gdzie najszybsza jest za długa.
- D1 i D5: węzeł rozwinięty przez A* odcięty ma f ≤ `nearCost`, więc odległość od startu + odległość do celu ≤ `nearCost` · `top`. Start leży w `NEAR_UNIT` + `NEAR_SLACK` od celu (filtr punktu), więc węzeł leży w (`nearCost` · `top` + `NEAR_UNIT` + `CUT_SLACK`) / 2 od celu (elipsa). Cel leży najdalej 2 · `CALL_REACH` + najmniejszy najdalszy narożnik trasy jezdnej od gracza. Krawędź o jeden dalej idzie w `links`. Droga jednostki przyjeżdżającej kosztuje ≤ `COME_IN.most` / `least` < `nearCost`, więc leży w tej samej elipsie. Szukanie wstecz czyta krawędzie do węzłów w `COME_IN.most` jazdy od celu, czyli trasy, których `links` wskazują trasę w tym zasięgu.
- D4: `nearestUnit` czyta rewiry w kolejności pudełek do najdalszego narożnika najbliższego wolnego rewiru. Wolnych brakuje najwyżej `MAX_UNITS` − 1 (jednostki na wezwaniach) plus rewiry, które gracz może widzieć (`SEEN_SHARE` promienia patroli). `unitRoutes` bierze rewiry do tego narożnika + 2 · zasięg z ich `links`. Droga powrotu (`wayBack`, A* bez odcięcia) i jazda po rewirze (`beatOn`) są ograniczone empirycznie przez test D5, nie wzorem (niżej).
- D3: każdy odczyt trasy albo węzła jest cały albo rzuca błąd ducha z nazwą, a ścieżka wezwania nie ma `catch`.
- D6: pojazd żyje tylko w promieniu ruchu. Trasa w promieniu + `LOAD_AHEAD` jest w pierścieniu z domknięciem `then` i `links`, a kafel przychodzi po `FETCH.seconds`, zanim gracz jadący `FETCH.carSpeed` zbliży trasę na promień.

**Testy** (dopisane do istniejących plików):
- `police-over-tiles.test.ts`:
  - odcięcie po koszcie na grafie syntetycznym: szybka droga 541 m i wolna 315 m; odcięty A* daje szybką jak nieodcięty, a droga droższa od odcięcia to brak drogi;
  - spójność heurystyki i trafność odcięcia na każdej krawędzi miasta;
  - siatka W4 (co 64 m po chunkach mapy, punkty z pasem w `CALL_REACH`, 209 wezwań). Pod szpiegami miasta (trasa przeczytana: punkty, przystanki, zakręty, łuki, węzły, krawędzie do węzła) sprawdza A* każdego patrolu po filtrach, odpowiedź przy wszystkich wolnych, szukanie wstecz bez wolnych, wybór dalszej jednostki (bez dwóch najbliższych i bez rewirów w zasięgu wzroku) oraz `wayBack` i `beatOn` każdej jednostki od krawężnika (`pullOver`). Każda przeczytana trasa ma należeć do `searchRoutes` (wyszukiwania) albo do `searchRoutes` ∪ `unitRoutes` (wybór, powrót). Do tego równość z main co czwarty punkt (`LANES_MAIN.answer`) i odcięty A* równy nieodciętemu, gdy ten ma ≤ `NEAR_UNIT`;
  - D3: wezwanie przy starcie nad miastem bez każdego kafla, który czyta nad całym miastem, rzuca błąd z nazwą.
- `traffic-layers.test.ts`: przejazd 50 m/s z (512, 700) na (512, 100), kafle `traffic` po 150 krokach, treść w `MAP_TILE_LOAD_RADIUS`, prawdziwe duchy (każdy odczyt rzuca). Kafle przychodzą po drodze, żaden odczyt nie pada, pojazdy w `SEEN_SHARE` promienia równe miastu co 30 kroków. Pierścień w tym teście to sama część ruchu: część pod wezwanie bierze dziś prawie całą mapę, więc nic by nie przychodziło.
- `traffic-deptak.test.ts`: test B3c6b2 („usuwa pojazd na końcu pasa, gdy `then` nie jest cała”) zastąpiony testem odwrotnym: pojazd w widoku jedzie dalej jako gość.
- Zmienione cudze testy: `traffic-layers.test.ts`, `traffic-asked.test.ts`, `police-over-tiles.test.ts` wołały `ring.wanted` jako pierścień ruchu. Teraz wołają `ring.traffic(…, 0)` (pierścień main) albo `ring.nextTo` (sąsiedzi treści), bo `wanted` z częścią pod wezwanie bierze prawie całą mapę i pierścienie bez nabrzeża przestałyby istnieć. Dwa testy ładowania liczą `toEnter` przy starcie z rejestrem nabrzeża i psują kafel `0_-1` zamiast `9_0`. Mutacje main nadal są czerwone: bez domknięcia `then` (W4), bez `links` (W3), bez sąsiadów treści (trzy testy) i wersja grafu bez licznika (cztery testy).

**Sondy mutacyjne** (`b3c6d2/mut/`). Czerwone:
- odcięcie po długości (test syntetyczny);
- bez odcięcia (test syntetyczny: droga droższa od odcięcia);
- `catch` w `nearestPatrol` (D3);
- człon jednostek z indeksem 0 albo 1 zamiast `MAX_UNITS` − 1 + widziane (siatka);
- człon wyszukiwań 0 (siatka, przez powrót);
- `LOAD_AHEAD` 0 (przejazd: `Świętoduska#krakowskie-2-0.8:0: its tiles 1_0, 1_-1 are not loaded, points read`);
- przywrócone usunięcie przez `then` (test deptaka);
- wersja grafu bez licznika;
- bez domknięcia `then`, bez `links`, bez sąsiadów treści.

Zielone, z powodem (zapas granic):
- człon wyszukiwań / 4 albo / 8;
- szukanie wstecz bez `COME_IN.most`;
- `goal` bez 2 · `CALL_REACH`;
- zasięg bez `CALL_REACH`;
- człon jednostek bez widzianych;
- bez `links` w obu członach;
- `nearestPatrol` bez filtra punktu.

Granice są dowiedzione, nie ciasne. Najdalsza przeczytana trasa leży od celu wezwania: A* 674 m, szukanie wstecz 668 m, wybór i powrót 1772 m. Granica wyszukiwań to sam człon elipsy 851 m plus odległość celu od gracza (najmniejszy najdalszy narożnik pasa, dziś kilkaset metrów). Filtr punktu trzyma założenie elipsy (start w `NEAR_UNIT` od celu); bez niego granica nadal trzyma, bo suma odległości ≤ `nearCost` · `top`.

**Równość z main.** Nad całym miastem: A* odcięty równy nieodciętemu dla dróg ≤ `NEAR_UNIT` (dowód wyżej, test na siatce), wybór patrolu i jednostki bez zmian, `wayBack` i `beatOn` bez zmian. Usunięcie przez `then` działało tylko nad częścią kafli (nad miastem każda trasa jest cała). Złoty hash bez zmian, wyniki bramek w raporcie kroku.

**Wzorce i różnice.**
- A* z dopuszczalną i spójną heurystyką oraz odcięciem po koszcie (Hart, Nilsson, Raphael 1968; „bounded-cost search”): węzeł z f ponad kosztem nigdy nie zostanie rozwinięty przed celem tańszym. Różnica: granica nie jest kosztem znanej drogi, tylko kosztem najdłuższej drogi, na którą patrol odpowiada (`NEAR_UNIT` przy najwolniejszej prędkości), a spójność jest sprawdzana testem na danych, z zapasem `EDGE_SLACK` na skoki krawędzi bez długości.
- World Partition z zasięgiem wczytania przed źródłem strumienia (Unreal Engine 5, „loading range”): pierścień ruchu sięga `LOAD_AHEAD` dalej niż zasięg ruchu. Różnica: zapas liczony z prędkości auta i czasu pobrania (ten sam co dla treści), nie z ręcznie ustawionego promienia komórki; pierścień pod wezwanie to zasięg wyszukiwania, nie komórki.
- Virtual Proxy i duch (GoF; Fowler, PoEAA): trasa niecała to duch z polami z tabeli, a odczyt geometrii rzuca z nazwą kafla. Różnica: duch nie odpowiada mniej niż miasto i nikt go nie łapie (D3); pierścień ma zapewnić, że nikt go nie czyta.
- Lazy Load: graf i trasy z kafli wchodzą przy wejściu kafla, wersja indeksu grafu liczy zmiany. Różnica: nic nie jest dociągane przy odczycie; brak kafla to błąd, nie wczytanie na żądanie.

**Czego B3c6d2 nie robi.**
- Ciasnej granicy członu jednostek: na dzisiejszej mapie pierścień pod wezwanie bierze 13–16 z 16 kafli. Przy większej mapie trzeba granicy z kosztu przyjazdu, a nie z kolejności pudełek rewirów, albo rewirów ograniczonych do dzielnicy gracza.
- Dowodu dla `wayBack` (A* bez odcięcia od krawężnika do rewiru): trzyma go tylko test siatki. Odcięcie po koszcie z granicą od odległości do rewiru to krok na później.
- Sprawdzenia okna widzenia (`watched` z graczem i żywymi patrolami): test zastępuje je usunięciem z wolnych rewirów w zasięgu wzroku.
- Rozruchu, `prepare(at)`, ekranu błędu, planera dronów (B3c6d3), zwalniania kafli (B3c8), krawędzi pierścienia treści (B3c6d1d).

#### Wykonanie (B3c6d1d, 11.12)
Brief B3c6d1d: warunki kuratora z k1608 (W1a–W1d, W2) i krawędź pierścienia treści, czyli odczyty treści kafla z kafli spoza pierścienia. Wynik gry nad całym miastem równy main. Krok oddaje całe A i spójną część B: zasięg treści na poziomie kafli, pieczony z danych. Zawężenie zasięgu treści chunka (teren, auta zaparkowane, bariery, latarnie, `mapGameProps`) to B3c6d1e, opisane niżej z pomiarem.

**A: warunki k1608.**
- W1a, przejazdy D6. `traffic-layers.test.ts` sprawdza cztery przejazdy, każdy w osobnym `it`: autem 50 m/s przez Krakowskie ((−180, 70) → (450, 70) → (450, −250)), ze Starego Miasta na Krakowskie ((740, −150) → (−180, −150)), z Podzamcza na Stare Miasto ((1100, 700) → (540, 300) → (600, −20)) i pieszo 5 m/s wzdłuż Podzamcza. Kafel ruchu przychodzi `FETCH.seconds` po prośbie `toEnter`, a duchy rzucają przy każdym odczycie. Każda trasa w promieniu ruchu + `BOX_SLACK` ma być cała razem ze swoim domknięciem `then` i `links`. Czasy 2,6–4,4 s, istniejący D6 5,3 s. Mutacja `LOAD_AHEAD` = 0 daje czerwień we wszystkich pięciu: w czterech błąd ducha z nazwą (np. `route Świętoduska#krakowskie-2-0.8:0: its tiles 1_0, 1_-1 are not loaded, points read`), w pieszym trasę niecałą w promieniu.
- W1b: komentarz `DRIVE` poprawiony na „Podzamcze na południe, do zachodniej krawędzi Starego Miasta”.
- W1c: siatka D5 w `police-over-tiles.test.ts` stawia gracza 80 m (`CALL_REACH`) od wezwania, z kierunkiem obracanym w każdym punkcie. Pierścień (`searchRoutes`, `unitRoutes`, `wanted`) liczy się wokół gracza, a widziane rewiry też od gracza. Test sprawdza wzór: każda trasa jezdna z pudełkiem w `goal` + `SPAN` od gracza (z `links`) jest w wyszukiwaniach, a każdy rewir w `(MAX_UNITS − 1 + widziane)`-tym najdalszym narożniku od wezwania jest w obu zbiorach. Mutacje: człon `goal` bez 2 · `CALL_REACH` i człon jednostek bez 2 · `CALL_REACH` są na siatce zielone, bo na dzisiejszej mapie najmniejszy najdalszy narożnik trasy jezdnej ma ponad 160 m i przykrywa 2 · `CALL_REACH`. Dlatego doszedł test syntetyczny z trasami 1 m: gracz 80 m od wezwania i wezwanie przy rewirze. Obie mutacje są w nim czerwone (`b3c6d1d/mut/w1c-goal.txt`, `w1c-unit.txt`).
- W1d: rozruch gry to dziś `installMapTilesAsync`, czyli `openMapTiles` bez punktu (wszystkie kafle). `openMapTiles(at)` i `TrafficLayers.toEnter` biorą już cały pierścień `wanted` (od B3c6d2), nie samo `traffic`. Nowy test otwiera przy `QUAY` i sprawdza, że kafle ruchu to `ring.wanted`, więcej niż `ring.traffic` (13 wobec 4), a `toEnter` nad samą częścią ruchu daje resztę pierścienia najbliższą najpierw. Mutacje `.wanted` → `.traffic` w `openMapTiles` i w `toEnter` są czerwone tylko w tym teście. Rozruch z punktem (`prepare(at)`) zostaje w B3c6d3 i wywoła tę samą funkcję.
- W2, droga powrotu. `wayBack` tnie A* po koszcie `backCost(least)` = (`WAY_BACK` + `CUT_SLACK`) / `least`, `WAY_BACK` = 1200 m (`content/police-reach.ts`). `WAY_BACK` nie jest wyliczone: dobrano je z pomiaru najdroższej drogi powrotu (994 m) z zapasem ok. 20% (poprawka k1613 Z4). Z tabeli i wzoru idzie tylko `backCost`, a nie z siatki: test liczy Dijkstrę wstecz od każdego punktu każdego rewiru po całym grafie miasta. Najdroższa droga do rewiru z dowolnego węzła kosztuje 248,5 s (994 m przy `least`), mniej niż `backCost` (300,25 s). Test pilnuje też zapasu: najdroższa · `least` > `WAY_BACK` / 2, żeby za duża granica nie przeszła po cichu. Siatka porównuje każdy powrót z kopią main bez odcięcia (równe) i sprawdza koszt ≤ `backCost`. Test syntetyczny: rewir za drogą droższą od odcięcia daje brak drogi i czyta tylko trasy w elipsie. Mutacje: bez odcięcia czerwony test syntetyczny, `WAY_BACK` = 600 czerwone siatka i test najdroższej drogi (`b3c6d1d/mut/w2-*.txt`). Elipsa odcięcia ma dziś oś ok. `backCost` · `top` ≈ 3,9 km, czyli całą mapę. Pierścień pod wezwanie nie dostał więc osobnego członu powrotu, bo trasy powrotu leżą w rewirach `unitRoutes` i ich `links`, a siatka to sprawdza. Ciaśniejsza granica członu jednostek (W3) zostaje na później.

**B: krawędź pierścienia treści, pomiar przed.** Sonda `b3c6d1d/probe/p-reach` (każdy chunk sam, w świeżym grafie modułów, szpiedzy na pozostałych chunkach):

| czytelnik | czytane chunki grupy Śródmieścia (pozostałe z 19) | najdalszy odczyt |
|---|---|---|
| teren (`terrain`), `groundY` | 18 | 693 m (Stare Miasto 0-0 → Podzamcze 2-2) |
| pokłady (`decks`) | 14 | 449 m |
| rzeczy, pomieszczenia | 18 | 700 m / 693 m |
| latarnie, auta zaparkowane | 18 | 981 m |
| bariery, ulica, tłum | 18 | 1082 m |
| przechodnie | 18 | 907 m |
| nabrzeże (każdy czytelnik) | 3 pozostałe chunki nabrzeża | 0 m (sąsiedzi) |

Łańcuch terenu (`reach-trace-sm00.txt`): grupa pod pokładami (`decked`, punkt stały `underDecks`) → `laid` → `rampsNear` (`ITEM_REACH` 32 m) → przyczółki i `decksNear` (`CONTEXT` 64 m + `LISTED_OVERHANG` 6 m) → `ownDecks` i `firstListing` → `makeDeck` z `rawHeight` wzdłuż długich mostów, do tego szwy `stitchedChunk` z komórkami sąsiadów (`shaped`) i strome drogi (`under`). Próba bez pokładów i bez komórek sąsiadów nadal daje 400–630 m przez `firstListing` i `rawHeight`. Treść każdego chunka Śródmieścia czyta więc całą grupę: 19 chunków w 12 kaflach, każdy czyta 18 pozostałych (poprawka k1613 Z4). Treść nabrzeża czyta swoje 4 kafle.

Krawędź pierścienia (`p-edge`, czytelnicy treści chunków w promieniu rysowania nad rejestrem, duchy odpowiadają jak miasto i liczą odczyty):

| punkt (kafle w pierścieniu) | `crowdSpotsOf` | rzeczy | ulica | `bySpot` | `clearOfGame` | `groundY` |
|---|---|---|---|---|---|---|
| start (12) | 0 | 0 | 0 | 0 | 0 | 0 |
| Nabrzeże (6) przed | 13 duchów / 400 odczytów | 11 / 292 | 13 / 1073 | 13 / 427 | 11 / 292 | 11 / 290 |
| Nabrzeże po (16 kafli) | 0 | 0 | 0 | 0 | 0 | 0 |
| `QUAY` (4) | 0 | 0 | 0 | 0 | 0 | 0 |

**B: zmiany.**
- `content/lublin/content-reach.generated.ts` (nowy, `pnpm map:bake`): `CONTENT_REACH`, czyli dla każdego kafla inne kafle czytane przez treść jego chunków. Wiersz liczy `test/fixtures/content-reach.ts`: w świeżym grafie modułów chunki i wiersze mebli innych kafli notują każdy odczyt poza id, dzielnicą i pudełkiem (to warstwa `map`, trzymana dla całego miasta) i odpowiadają jak miasto. Potem cała treść każdego chunka kafla: rzeczy, ulica, pomieszczenia, teren, pokłady, miejsca, pasy i udział tłumu, miejsca przechodniów, `groundY` co 6 m nad chunkiem oraz `bySpot`, `clearOfGame` i `groundY` przy każdej rzeczy. Test równości `baked-terrain.test.ts` („is the table's row of tile …”, 16 wierszy po 0,35–0,9 s) i wiersz na każdy kafel indeksu. Bez ręcznej listy. Dziś każdy kafel Śródmieścia czyta pozostałe 11, a każdy kafel nabrzeża pozostałe 3.
- `MapTileRegistry` dostaje `reach` (domyślnie pusty, więc rejestr testów bez niego działa jak dotąd). `toEnter` i `toLeave` liczą `withContentReach(mapTilesHeld(…))`: kafel przychodzi z kaflami czytanymi przez swoją treść i jest puszczany dopiero wtedy, gdy nie czyta go żaden kafel trzymany. Jeden poziom wystarcza, bo wiersz to wszystko, co treść przeczytała, przez dowolny łańcuch.
- `openMapTiles(at)`: treść pierwszych kafli to promień rysowania z `CONTENT_REACH`, rejestr trzyma `CONTENT_REACH`, a pierścień ruchu liczy się nad tymi kaflami.
- Każdy odczyt jest cały albo kończy się błędem ducha z nazwą. Nieudane obliczenie niczego nie zapamiętuje (`lazy`, `lazyListedRecord`, `perChunk` nie zapisują przy wyjątku, k1498). Test częściowej porażki: nabrzeże bez kafla `10_1`, ulica i teren `nabrzeze-0-0` dwa razy rzucają `chunk nabrzeze-1-1: its tile is not loaded`, a po wejściu kafla dają treść miasta.

Pierścień treści po zmianie (kafle z 16): start 12 → 12, Nabrzeże 6 → 16, `QUAY` 4 → 4. Gra dziś i tak wczytuje wszystkie kafle naraz, więc rozmiar paczki, pamięć, czas startu i powierzchnia mapy są bez zmian.

**Testy i mutacje B** (`b3c6d1d/mut/b-*.txt`, wszystkie czerwone):
- `openMapTiles` bez `CONTENT_REACH` w pierwszych kaflach: test otwarcia przy Nabrzeżu;
- rejestr bez `reach` w `toEnter` i `toLeave`: test przychodzenia i puszczania (przy Nabrzeżu przychodzą 2 kafle z promienia i 10 z zasięgu, daleko na zachodzie Śródmieście zostaje całe, a nabrzeże idzie do puszczenia);
- `lazyListedRecord` zapamiętujący wynik po wyjątku: test k1498;
- wiersz `9_0` bez `10_1`: test równości tablicy i test k1498.

**Wzorce i różnice.**
- Unreal World Partition: źródła strumienia, warstwy danych, zależności komórek. Komórka z aktorami odwołującymi się do aktorów innych komórek wczytuje je razem (referencje twarde). Różnica: zależności nie są deklarowane przez autora poziomu, tylko zapisane z tego, co treść faktycznie przeczytała, i trzymane na poziomie kafli. Źródłem strumienia jest gracz, a pierścień pod wezwanie i ruch to osobne warstwy (`TrafficLayers`).
- Spatial Partition (Nystrom, „Game Programming Patterns”): siatka kafli z pudełkami w indeksie. Różnica: zapytanie „co trzymać” to promień plus domknięcie po zależnościach, nie sam promień.
- Virtual Proxy i duch (GoF; Fowler, PoEAA): chunk kafla spoza pamięci zna id, dzielnicę i pudełko, a każdy inny odczyt rzuca z nazwą. Różnica: duch nie jest dociągany przy odczycie (bez Lazy Load w miejscu), bo pierścień ma zapewnić, że go nikt nie czyta, a test i tablica to pilnują.
- Lazy Load (PoEAA): treść chunka liczona przy pierwszym odczycie, bez zapamiętania porażki.
- Pieczenie z testem równości (jak `crowd-reach.generated.ts`) oraz pliki zależności Make i Ninja (depfile, czyli zapis tego, co krok przeczytał w trakcie). Różnica: zapis robi test pod szpiegami w świeżym grafie modułów, nie kompilator. Treść czytana tylko przy innym punkcie albo w innym stanie gry (np. przy innej porze) jest poza zapisem, więc wiersz pokrywa czytelników wymienionych w `fixtures/content-reach.ts`.

**Plan B3c6d1e: zawężenie zasięgu treści chunka.** Dopóki teren Śródmieścia czyta całą grupę (693 m), zasięg na poziomie chunków nic nie daje. Kolejność:
1. (zrobione w B3c6d1e, niżej) teren: upiec geometrię i wysokości pokładów z właścicielem (`firstListing`, `makeDeck` z `rawHeight`), komórki szwów (`shaped(id).cell` sąsiadów), spadki pokładów i rampy stromych dróg, żeby teren chunka czytał tylko sąsiadów stykających się (cel: zasięg ≤ `ITEM_REACH` + `CONTEXT`);
2. (zmierzone w B3c6d1e krok 2, niżej) auta zaparkowane (`parkedCarsOf`, łańcuchy dróg przez `chain-pieces`): same auta czytają tylko chunki stykające się z działką, zasięg łańcuchów wzorem `chainReach`; dalej sięgają tylko przez meble i sceny, czyli krok 3;
3. (zrobione w B3c6d1e krok 3, niżej) meble element po elemencie, bloki scen upieczone, bariery per linia, latarnie przy stopie; `mapGameProps` bez zmian.
4. (zrobione w B3c6d1e krok 4, niżej) cięcia barier upieczone (`barrier-cuts.generated.ts`), bariery i latarnie czytają swoje linie i teren pod nimi (wzory `barrierReads`, `lampReads`); dalej `mapGameProps` razem z miejscami i pasami tłumu.
5. (zrobione w B3c6d1e krok 5, niżej) położenie miejsc tłumu, miejsc aktywności i mebli bez terenu (wysokość leniwie, `lazyPlace`), scena grupuje tyły Neon Koi tylko, gdy ich dotyka; wzory `crowdReads` i `sceneReads` w testach chunka samego. Dalej: sceny M0 i kanału z wysokościami przy budowie (228 m), paski krawężników (150 m), auta łańcuchami dróg (290 m).
6. (zrobione w B3c6d1e krok 6, niżej) rekwizyty scen M0, kanału i tyłów Neon Koi z wysokością przy pierwszym odczycie (`placedLater`, `lazyHeight`), paski krawężników z chunków w zasięgu z danych (`KERB_STRIP_REACH` 66 m, kolejność `stripPlace` z pudełka i granic chunków); auta bez zmian, bo działką jest kafel (decyzja 4.12). `CONTENT_REACH` 78 → 71 par, zmiana pierścienia tylko poza mapą. Dalej: bariery (220 m, teren drugim skokiem) i miejsca tłumu (150 m, wysokości aktorów).
Po każdym kroku przelicza się `CONTENT_REACH` (`pnpm map:bake`). Na mniejszym zasięgu można też zamiast dociągania pokazywać tylko chunki z całym zasięgiem w kaflach.

**Uwagi dla B3c6d3 i B3c8.**
- B3c6d3 (rozruch z punktem, `prepare(at)`): wołać `openMapTiles(port, at)`. Pierwsze kafle to promień z `CONTENT_REACH` (przy Nabrzeżu 16 z 16, po kroku 3 12 z 16, po kroku 4 9 z 16; po kroku 5 na północ od zachodniej krawędzi nabrzeża 2 mniej), a ruch to `wanted`. Ekran błędu ma nazywać kafel z błędu ducha.
- B3c8 (zwalnianie kafli): `toLeave` uwzględnia już zasięg treści, więc nie zwolni kafla czytanego przez kafel trzymany. Przy zwalnianiu trzeba unieważnić pamięć leniwą zbudowaną nad kaflem (`lazy`, `perChunk`), też w kaflach, które go czytały (wiersze `CONTENT_REACH` odwrotnie).

#### Wykonanie (B3c6d1e, 11.12)
Brief B3c6d1e: zawężenie zasięgu treści chunka, krok 1, czyli teren, oraz warunki kuratora k1613 Z1–Z4. Wynik gry nad całym miastem jest równy main co do bitu. Teren chunka czyta teraz tylko chunki, które się z nim stykają. Auta zaparkowane, bariery, latarnie i `mapGameProps` zostają na kolejne kroki.

**Pomiar przed i po.** Sonda `p-reach` z B3c6d1d (`b3c6d1e/probe/reach-before2.txt` na kopii main, `reach-after4.txt` na gałęzi): każdy chunk liczony sam w świeżym grafie modułów, ze szpiegami na pozostałych. Najdalszy odczyt to odległość między pudełkami chunków.

| czytelnik | przed: najdalej, mediana, chunków | po: najdalej, mediana, chunków |
|---|---|---|
| teren (`terrain`) | 693 m, 500 m, 18 | 20 m, 0 m, 8 |
| `groundY` co 6 m | 693 m, 500 m, 18 | 20 m, 0 m, 8 |
| pokłady (`decks`) | 449 m, 228 m, 14 | 0 m, 0 m, 8 |
| auta zaparkowane | 981 m, 640 m, 18 | 981 m, 513 m, 18 |
| bariery | 1082 m, 723 m, 18 | 1082 m, 700 m, 18 |
| latarnie | 981 m, 693 m, 18 | 723 m, 469 m, 18 |
| `mapGameProps` | 693 m, 0 m, 18 | 371 m, 0 m, 9 |
| rzeczy (`props`) | 700 m, 480 m, 18 | 371 m, 0 m, 9 |
| ulica (`street`) | 1082 m, 723 m, 18 | 1082 m, 700 m, 18 |
| tłum | 1082 m, 693 m, 18 | 756 m, 522 m, 18 |

„Chunków” to największa liczba innych chunków czytanych przez jeden chunk. Grupa Śródmieścia ma 19 chunków w 12 kaflach. Najdalszy odczyt terenu po zmianie: `krakowskie-2-1` → `stare-miasto-0-0`, 20 m, czyli sąsiad przez szczelinę między pudełkami. Cel z planu (≤ `ITEM_REACH` + `CONTEXT` = 96 m) jest spełniony.

`CONTENT_REACH` po `pnpm map:bake`: kafle `-1_-1` i `-1_0` nie czytają już `2_2` i `3_2` (Podzamcze). Pozostałe wiersze się nie zmieniły, bo trzymają je auta zaparkowane, bariery i ulica. Pierścień treści (kafle z 16, `b3c6d1e/probe/ring.txt`) zostaje taki sam: start 12 → 12, Nabrzeże 16 → 16, `QUAY` 4 → 4. Zysk na poziomie kafli przyjdzie dopiero z krokami 2 i 3. Gra i tak wczytuje wszystkie kafle naraz, więc rozmiar paczki, pamięć, czas startu, czas skanu i powierzchnia mapy (bez zmian, te same 23 chunki) się nie zmieniają. Wyjątek to nowa tablica `terrain-bake.generated.ts`, 17 KB źródła.

**Projekt: łaty upieczone z właścicielem.** Kroki terenu, które sięgały daleko, to:
- pokłady mostów: geometria i `rawHeight` na końcach osi, właściciel z `firstListing` po całej mapie;
- spadki pod pokładami (`underDecks`, punkt stały po spójnej składowej komórek);
- szwy (`stitchSeams`, zależne łańcuchem od wcześniejszych szwów);
- rampy stromych dróg (wysokość gruntu `laid` na końcach).

Każdy z nich to funkcja danych mapy, więc `pnpm map:bake` piecze je raz, a chunk czyta tylko swój wiersz. Tablica `TERRAIN_BAKE` w `terrain-bake.generated.ts` ma cztery części:
- `decks`: pokłady według chunka, który je wymienia pierwszy (obrys, oś, wysokości końców); 13 pokładów;
- `abutments`: rampy przyczółków tych pokładów (kwadratowe, poza padami);
- `ways`: wysokości gruntu u stóp i na szczycie każdej stromej drogi; 2 drogi;
- `patches`: punkty siatki chunka przesuwane przez spadki i szwy, jako pary indeks i wysokość; 655 punktów w 13 chunkach (50 punktów spadków, 605 punktów szwów).

`terrainOf(id)` (`chunk-terrain.ts`) to łata na własnej siatce chunka: `laid` → `flightGrid` → `shapeWays` z rampami dróg w promieniu `WAY_REACH` → `patched`. Nie ma w tym żadnej siatki sąsiada. Rampy i biegi schodów (`rampsNear`, `flightRampsNear`, `waysNear`) biorą element z pudełkiem w `ITEM_REACH` od pudełka pytającego, nie wszystkie elementy chunków w zasięgu. Właściciela elementu ustala się przy elemencie (`firstToList` wokół jego pudełka), nie po całej mapie. Pamięci per element (`perItem`, `PARTS`, `PIECES`) i per chunk zapisują wynik dopiero po udanym liczeniu (k1498).

Równość pilnuje test tablicy `baked-terrain.test.ts` („what a chunk's terrain takes of its neighbourhood, baked”). Wzorzec to przebieg przez całą mapę z samych danych (`test/fixtures/terrain-bake.ts`, dawny potok: `stepRamps`, przyczółki, `underDecks`, `stitchSeams`). Tablica ma być tekstem, który on daje. Każdy pokład z tablicy ma być równy `makeDeck` z `rawHeight`, przyczółki równe `abutmentRamps`, a `SHAPED_TERRAIN` każdego chunka równy wzorcowi co do bitu.

**Z1: granica wzorem z danych.** `terrainReach(chunks)` = `ITEM_REACH` + `LISTED_OVERHANG` + najdłuższy bok pudełka elementu, który może przeciąć granicę chunka (biegi schodów, strome drogi, ulice ze schodami). Dziś daje 87,3 m: 32 + 6 + 49,3 m. Test `terrain-tiles.test.ts` liczy z niego zasięg każdego chunka, a jego siatka i `groundY` mają czytać tylko chunki w tym zasięgu. Test wzoru: 38 m < zasięg < 150 m, a bieg schodów 150 m dodany do danych daje dokładnie 32 + 6 + 150. Mutacja wzoru bez członu boku jest czerwona (`mut/m4-formula.txt`).

**Z2: teren równy dzisiejszemu.**
- `terrain-tiles.test.ts`: każdy z 23 chunków sam, we własnym grafie modułów, ze szpiegami na pozostałych. Siatka ma być równa wzorcowi całej mapy, a `groundY` co 1 m (w punktach x,5) równe `deckGroundAt` nad terenem wzorca co do bitu. Do tego trzy kolejności, każda we własnym grafie.
- `chunk-terrain.test.ts`: każdy chunk sam w osobnej instancji `chunkTerrain`, z `laidSoFar` równym tylko jemu, w trzech kolejnościach, oraz rampy dróg.
- Sonda równości na kopii main (`b3c6d1e/equal`): treść chunków, siatki, `groundY` i `surfaceY` co 1 m nad 25 chunkami, a do tego świat po `setup` i po 1200 krokach w 6 punktach (start, Nabrzeże, `QUAY`, Stare Miasto, Krakowskie, noga nabrzeża). Wynik równy main w czterech przebiegach.
- Złoty hash bez zmian, orto, pomosty i skan: patrz bramki w raporcie kroku.

**Z3: chunk pominięty na krawędzi pierścienia.** W tym kroku żaden chunk nie jest pomijany, bo pierścień treści się nie zmienił (kafle przychodzą z całym `CONTENT_REACH`), a gra wczytuje wszystkie kafle. Sylwetki zamku (`SKYLINE_LANDMARKS`) i listy miasta są takie jak dla całego miasta przy starcie, Nabrzeżu i `QUAY` (`import-over-ring.test.ts`), a daleka bryła ma zastępnik każdego chunka (`far-city.test.ts`). Test listy zabytków kuratora (Brama Krakowska, Wieża Trynitarska, Archikatedra, Zamek z Donżonem, Brama Grodzka) z punktu w każdej dzielnicy przechodzi do kroku, który pierwszy pominie chunk, czyli pokaże tylko chunki z całym zasięgiem w kaflach.

**Z4: opis.** Poprawiony wyżej: grupa ma 19 chunków w 12 kaflach (każdy czyta 18 pozostałych), a `WAY_BACK` 1200 m dobrano z pomiaru 994 m z zapasem ok. 20%.

**Mutacje** (`b3c6d1e/mut/*.txt`):

| mutacja | wynik |
|---|---|
| m1: rampy z wszystkich elementów chunków w zasięgu | czerwony, 8 testów chunków |
| m2: właściciel liczony wokół chunka zamiast elementu | czerwony |
| m3: łaty pominięte | czerwony, 14 |
| m4: wzór bez boku elementu | czerwony |
| m5: wspólne `seen` w trzech kolejnościach | czerwony |
| m6: przyczółki nie kwadratowe | czerwony test tablicy |
| m7: `groundY` bez pokładów | czerwony |
| m8: nieudany chunk zapamiętany | czerwony test „fails out loud” |
| m9: `perItem` zapisuje przed liczeniem | zielony |

W m9 element liczony w ramach chunka nie rzuca, gdy chunk sam się udaje. Ścieżka porażki przy elemencie zaczyna się dopiero przy pominiętym chunku (B3c8).

**Wzorce i różnice.**
- Unreal World Partition (zależności komórek, HLOD pieczony offline): to, co komórka bierze od sąsiadów, piecze się raz przy budowie. Różnica: pieczemy wynik kroku (łatę wysokości), nie geometrię zastępczą, a test równości z całą mapą pilnuje, że łata to dokładnie dzisiejszy wynik.
- Spatial Partition (Nystrom, „Game Programming Patterns”): pytania o rampy, schody i pokłady idą po pudełku elementu w indeksie chunków. Różnica: filtr jest dwustopniowy, najpierw chunki w zasięgu, potem elementy, których pudełko leży w `ITEM_REACH`.
- Lazy Load (PoEAA) i Virtual Proxy (GoF): teren chunka i elementy liczone przy pierwszym odczycie, duch rzuca z nazwą, porażka niczego nie zapamiętuje.
- Pieczenie z testem równości i depfile (Make, Ninja): tablica pisana przez `pnpm map:bake`, test równości w `baked-terrain.test.ts` (zwykłe testy `sim`). Różnica: zależność od danych jest pełna (cała mapa przelicza tablicę), bez przyrostowości per chunk.
- Szycie łat LOD (Ulrich „Chunked LOD”, de Boer „Fast Terrain Rendering Using Geometrical MipMapping”): szwy między łatami różnej gęstości zamyka się na krawędzi łaty o drobniejszej siatce. Różnica: u nich szycie dzieje się w czasie gry, z sąsiadami w pamięci. U nas wynik szycia (i spadków pod pokładami) jest upieczony jako łata punktów chunka, więc chunk nie potrzebuje siatek sąsiadów.

**Różnice wobec §6.** §6 planował szwy parami w czasie gry, z domknięciem po właścicielach, i spadki z sąsiadami w zasięgu pomostu. Wykonanie piecze oba kroki jako łaty punktów, bo łańcuch szwów biegnie przez narożniki do początku tabeli (commit 2), a `underDecks` przez spójną składową komórek. Domknięcie w czasie gry nadal sięgałoby daleko. Kod `stitchedChunk` i jego test losowych układów zostały usunięte, a `stitchSeams` i `underDecks` żyją tylko we wzorcu tablicy i we własnych testach (`lublin-seams`, `flight-ramps`).

**Uwagi dla kolejnych kroków.**
- Krok 2 (auta zaparkowane, `parkedCarsOf`, łańcuchy dróg przez `chain-pieces`) i krok 3 (bariery, latarnie, `mapGameProps`) według planu wyżej. Dopiero one zmniejszą pierścień treści na poziomie kafli.
- Zmiana OSM: kolejność pieczenia opisana niżej, w „Poprawkach po weryfikacji v1617”.
- B3c6d3 (`prepare(at)`): bez zmian wobec uwag B3c6d1d. Pierścień przy Nabrzeżu to nadal 16 z 16.
- B3c8 (zwalnianie kafli): pamięci per element (`perItem`, `PARTS`, `PIECES`) i per chunk wymagają unieważnienia razem z kaflem. Łaty są stałe, więc ich nie trzeba.

**Poprawki po weryfikacji v1617 (11.12).**
- Wzorzec pieczenia czytał własny wynik. `wholeTerrain` liczył strome drogi przez `deckGroundAt` gry, a ten przez `piecesOf` brał wysokości pomostów z `TERRAIN_BAKE` (`deckHeights`).
  - Po przesunięciu obrysu pomostu Zamkowej (`podzamcze-1-0`) albo pomostu w `podzamcze-2-0` `pnpm map:bake` rzucał wyjątek. Tablicę trzeba było wtedy poprawić ręcznie.
  - Schody przy pomostach (`decksNear`) brały po cichu starą tablicę.
- Poprawka: grunt nad pomostami liczy klasa `DeckGround` (`decks.ts`) ze źródłem pomostów jako parametrem (wzorzec Strategy, GoF).
  - Gra ma jedną instancję nad tablicą (`decksNear`, `deckHeights`). Eksporty `bridgeDeckAt`, `deckGroundAt`, `flightTopAt`, `flightDeckAt`, `BRIDGE_DECKS`, `GROUND_DECKS` i `bridgePieces` są bez zmian.
  - Wzorzec bierze własną instancję nad danymi mapy (`makeDeck` z `rawHeight`, wszystkie pomosty). Moduły wzorca importują tablicę, ale wzorzec nie woła niczego, co ją czyta; pilnuje tego test z przesuniętymi pomostami.
- Test `baked-terrain.test.ts` („the terrain's table after a bridge's outline moves”): każdy z 13 pomostów z pierwszym narożnikiem przesuniętym o 5 cm, w świeżym grafie modułów, ok. 0,6 s na pomost.
  - Pieczenie przechodzi, a tablica różni się od zatwierdzonej.
  - Gra nad nową tablicą (`vi.doMock` tablicy) piecze ten sam tekst, czyli jeden przebieg to punkt stały.
  - `SHAPED_TERRAIN` każdego chunka jest wtedy równy przebiegowi przez całą mapę.
  - Mutacje: wzorzec z `deckGroundAt` gry daje czerwień pomostów 1 i 3 z wyjątkiem „is not in the baked terrain”; gra nad zatwierdzoną tablicą daje czerwień 8 pomostów.
- Kolejność pieczenia:
  - `pnpm map:bake` to teraz dwa przebiegi. Najpierw `map:bake:terrain` (sama tablica terenu), potem reszta tablic w nowym procesie, bo `CONTENT_REACH`, tłum i plan terenu czytają teren z tablicy wczytanej na starcie procesu.
  - `tools/merge-main.sh` puszcza `osm:build`, `map:bake:terrain`, `osm:props`, `map:bake`. `osm:props` stawia rekwizyty na `groundY` (`decal-walls`), a `groundY` czyta `TERRAIN_BAKE`. Drugi `map:bake` jest potrzebny, bo `osm:props` pisze place budów (`construction.generated.ts`), które teren wyrównuje.
  - Ta pętla (place budów, teren, rekwizyty) była już na main, zanim teren został upieczony. Zmiana placu budowy przy rekwizytach wymaga więc drugiego `osm:props`. `tables:check` i zadanie CI „Map tables” sprawdzają `osm:build` i `osm:props` nad zatwierdzoną tablicą, a jej zgodność z danymi sprawdza test tablicy w testach `sim`.
  - Umiejętność `nowa-siatka` ma tę kolejność.
- Zastrzeżenie v1617: `terrain-tiles.test.ts` sprawdza też odczyty `groundY` co 1 m nad chunkiem. Mają być w zasięgu `terrainReach` + `POINT_CELL` (16 m), bo punkt czyta chunki swojej komórki 16 m i ich teren. Mutacja, w której wyszukiwanie pomostów w komórce czyta chunki do 300 m, daje czerwień.

#### Wykonanie (B3c6d1e krok 2, 11.12)
Brief B3c6d1e krok 2: auta zaparkowane chunka czytają tylko elementy w zasięgu liczonym wzorem z danych (warunek Z10 kuratora k1617) oraz punkt stały pieczenia tablic (Z8). Wynik gry nad całym miastem równy main co do bitu.

**Pomiar przed.** Sonda `p-parked` (`b3c6d1e2/probe/`): każdy chunk sam w świeżym grafie modułów, szpiedzy na pozostałych chunkach, źródło odczytu ze stosu wywołań. Odległość liczona między pudełkami chunków albo od pudełka działki (kafla, `parked-lots.ts`).

| co rozgrzane przed pomiarem | od chunka: najdalej, mediana, chunków | od działki: najdalej |
|---|---|---|
| nic (jak `p-reach` w B3c6d1e) | 981 m, 513 m, 18 | 981 m |
| miejsca gry (`clearOfGame`, `GAME_ACTORS`, jak test B3c6c) | 784 m, 440 m, 16 | 513 m |
| miejsca gry i bloki scen | 603 m, 316 m, 14 | 469 m |
| miejsca gry i meble wszystkich chunków (`WORLD_STREET_PROPS`) | 290 m, 0 m, 9 | 0 m |

Według źródła, przy rozgrzanych miejscach gry:
- działka (`parkedCarsOf` przez `lotCars`): cały kafel, do 290 m od chunka;
- łańcuchy (`chain-pieces`): do 290 m od chunka, 0 m od działki, czyli tylko chunki stykające się z działką (zrobione w B3c6c);
- pozostałe reguły (krawężnik, zebry, przystanki, wielopasmowe, drogi serwisowe, teren pod autem): 0 m od działki;
- meble (`clearOfFurniture` → `furnitureNear` → `WORLD_STREET_PROPS` chunków przy aucie → `clearOfGame` każdego mebla tych chunków i ich sąsiadów → bloki scen, przejścia): do 784 m od chunka i 513 m od działki. Najdalej przez bloki sceny M0, której rekwizyty liczą się w całości (`district-m0.ts` → `groundY` w Krakowskim) przy meblu Starego Miasta.

Bez rozgrzania dochodzą pierwsze odczyty miejsc gry (`clearGrids`), 981 m.

**Decyzja: zasięg aut bez zmiany kodu gry.** Odczyty samych aut (działka, łańcuchy, reguły drogi) sięgają już tylko chunków stykających się z działką. Zostało to, co przychodzi przez meble i sceny. To jest zasięg mebli (`WORLD_STREET_PROPS`, `streetPropsNear`) i rekwizytów scen, czyli krok 3 („latarnie”, `mapGameProps`), oraz pierwsze użycie miejsc gry (B3c6d). Leniwe liczenie aut per chunk zostaje takie, jak było. Działką jest kafel, bo auta w kaflu zależą od siebie po kolei: wnęka przy krawężniku zależy od poprzedniej wnęki, a ostatni przebieg odrzuca auta, które nachodzą na wcześniejsze. Dokładny podział na chunki nie istnieje (punkt 8, decyzja użytkownika 4.12). Wysokość auta pochodzi z `restingY`, czyli z `surfaceY` i `groundY`, a te od kroku 1 czytają teren z własnej siatki i z `TERRAIN_BAKE`. Żadne z 302 aut nie stoi nad pomostem (ani jeden z 9 punktów pod nadwoziem nie leży nad `bridgeDeckAt`), także na moście Mełgiewskiej.

**Z10: zasięg łańcuchów wzorem z danych.** `chainReach(chunks)` (`parked-reach.ts`, dla testów, nie dla gry) mówi, jak daleko poza pudełkiem działki leżą chunki, których kawałki łańcuchów czytają auta działki. Składowe:
- najdalszy czytelnik:
  - krawężniki: `KERB_LINE_REACH` wokół działki, 10,01 m;
  - drogi przy aucie: `CAR_SLACK` (4,7 m, najdalsze przesunięcie próbowanego auta poza działkę) + `ROAD_REACH` (komórka 16 m + `CARRIAGEWAY_REACH` + pół najszerszego auta), razem 32,0 m;
  - ulica przystanku: `CAR_SLACK` + `STOP_STREET_REACH` (przystanek do `STOP_REACH` od auta, ulica do `STOP_SIDE_REACH` od przystanku), razem 108,7 m;
  - pierścień Placu Zamkowego: `RING_REACH` + bok placu, 116,5 m (plac przecina granicę działek 2_1 i 3_1 przy x = 720);
  - zatoki: `BAY_REACH` + najdłuższy bok parkingu przy krawężniku, który przecina krawędź działki, z danych: 16 + 83,4 m;
- do tego `JOIN` (0,6 m), o który `localChainsNear` powiększa każde pytanie.

Na mapie 11.12 daje to 117,1 m. Kawałek łańcucha nie przecina granicy chunka: import tnie ulice na granicach, najdalszy punkt kawałka poza chunkiem to 0 m. Punkty `prev` i `next` leżą do 68,3 m poza chunkiem, ale służą tylko do normalnych krawężnika na końcach. Najdłuższy kawałek ma 228,7 m (Mełgiewska, `nabrzeze-1-0`). Elementem czytanym w całości jest więc parking przy krawężniku, nie kawałek ulicy. Wzór bierze go tak, jak Z1 bierze bieg schodów.

Testy (`tile-registry-parked.test.ts`, „the parked cars of a chunk alone”):
- każdy z 23 chunków sam, we własnym grafie modułów: jego auta są równe przebiegowi przez całe miasto co do bitu (x, y, z, yaw, model, kolor), a każde wywołanie `localChainsNear` przy kładzeniu działki mieści się we wzorze; `localChainsNear` jest podmienione przez `vi.doMock`, które notuje pytania;
- działka po działce w jednym grafie: najdalsze pytanie sięga 93,2 m poza działkę (`nabrzeze-0-1`, przystanek 16,6 m za krawędzią i jego ulica 76 m wokół). To dalej niż zatoki wokół parkingów przy krawężniku (80 m) i mieści się we wzorze;
- trzy kolejności (tabela, wstecz, przeplot), każda we własnym grafie, równe całemu miastu;
- wzór: parking przy krawężniku o długości 150 m przez krawędź działki daje dokładnie `JOIN` + `BAY_REACH` + 150.

Mutacje (`b3c6d1e2/mut/final.txt`):
- czerwone:
  - krawężnik pyta 300 m: 24 testy;
  - wzór bez członu parkingu;
  - klucz pamięci chunka bez ostatniego indeksu: 15 testów;
  - nazwy ulic z pierwszej liczonej działki: 5 testów;
  - ulica przystanku pytana na 20 m;
- zielona: zatoki pytane na 0 m, bo najdalej sięga ulica przystanku, a nie zatoki.

Mutacja treści, która nie zależy od kolejności (np. nazwy ulic tylko z pierwszego chunka działki), zmienia oba przebiegi naraz, więc te testy jej nie widzą. Łapią ją sonda równości z main i skan.

Równość z main (sonda `b3c6d1e2/equal`, źródła main 6d6aebb5 obok HEAD):
- `PARKED_CARS` (302 auta) i auta każdego chunka liczone same są równe co do bitu;
- tak samo treść chunków, siatki, `groundY` i `surfaceY` co 1 m;
- świat po `setup` i po 1200 krokach w 6 punktach (start, Nabrzeże, `QUAY`, Stare Miasto, Podzamcze, noga nabrzeża) jest równy.

Miejsca T-102 są wśród tych aut.

**`CONTENT_REACH` i pierścień.** Kod gry bez zmian, więc po `pnpm map:bake` tablica jest identyczna i pierścień też: start 12, Nabrzeże 16, `QUAY` 4 kafle z 16. Z3' nie zachodzi. Pierścień trzymają bariery i ulica (1082 m) oraz meble (do 784 m od chunka), czyli krok 3.

**Z8: tablice do punktu stałego.** `tools/bake-fixpoint.sh` puszcza rundy: `osm:props`, potem `map:bake`, dopóki runda zmienia `construction.generated.ts` albo `terrain-bake.generated.ts`. Po drugiej rundzie ze zmianą kończy się błędem z nazwą pliku. `tools/merge-main.sh` woła go po `osm:build` i `map:bake:terrain`.

Wybór pętli zamiast placów budów jako osobnego kroku przed `map:bake:terrain`: `planSites` w `osm:props` planuje place razem z meblami (ogrodzenie omija latarnie i ławki, 24.11), a `decal-walls` i `game-doors` czytają place tej samej rundy. Wyjęcie placów wymagałoby podziału generatora, a pętla daje ten sam wynik i głośny błąd, gdy tablice się nie ustalają.

Test w `table-inputs.test.ts` uruchamia skrypt nad repozytorium z dwoma plikami i zastępczymi generatorami. Przypadki:
- bez zmiany: jedna runda;
- nowy plac: dwie rundy i teren z nim;
- plac w każdej rundzie: błąd z nazwami obu plików;
- teren, który zmienia się co rundę: błąd z nazwą tylko tego pliku.

Drugi test pilnuje kolejności w `merge-main.sh` (`osm:build`, `map:bake:terrain`, skrypt). Mutacje czerwone: stary `merge-main.sh`, porównanie, które nie widzi zmian, trzy rundy. Na prawdziwym repozytorium skrypt kończy się po pierwszej rundzie (44 s).

Podpowiedzi kolejności (`osm:build`, `map:bake:terrain`, `osm:props`, `map:bake` i test tablicy terenu w sim) są w trzech miejscach:
- komunikat `tables:check` (`table-write.ts`);
- `.claude/agents/glitch-fixer.md`;
- punkt „tablice” w `grid-verify`, który puszcza teraz też `baked-terrain.test.ts`.

**Wzorce i różnice.**
- Spatial Partition (Nystrom, „Game Programming Patterns”): działka czyta chunki wokół swojego pudełka i wokół aut, które próbuje. Różnica: zasięg nie jest stałą w kodzie testu, tylko wzorem z danych, jak w Z1.
- Unreal World Partition (komórki i zależności między nimi): auto należy do kafla. Zależności kafla to chunki stykające się z nim (pomiar 0 m). Dalsze zależności przychodzą przez meble i sceny, a nie przez same auta.
- Lazy Load i Virtual Proxy (PoEAA, GoF): auta chunka liczone przy pierwszym pytaniu o chunk, całą działką. Porażka niczego nie zapamiętuje (ścieżka ducha z B3c6c bez zmian).
- Iteracja do punktu stałego z limitem rund (latexmk powtarza przebieg, dopóki pliki `.aux` się zmieniają, najwyżej `max_repeat` razy; GNU Make zaczyna od nowa po przebudowie dołączonego makefile). Różnica: dwie rundy i błąd z nazwą pliku zamiast cichego końca po limicie.

**Uwagi dla kolejnych kroków.**
- Krok 3: meble (`WORLD_STREET_PROPS`, `keptOf` i `clearOf` sąsiadów, `clearOfGame` każdego mebla) i bloki scen (`sceneBlocks` liczy wszystkie rekwizyty sceny przez `groundY`) niosą dziś zasięg aut z 0 m do 513 m od działki. Gdy krok 3 zrobi meble leniwie per mebel albo z zasięgiem wzorem, auta spadną same do chunków stykających się z działką. Test „chunk alone” wtedy dostanie sprawdzenie odczytów chunków, a nie tylko pytań o łańcuchy.
- B3c6d3: auta chunka startu liczą całą działkę (kafel) i jej sąsiadów. `prepare(at)` musi mieć sąsiadów działki w pamięci, co `CONTENT_REACH` już zapewnia.
- B3c8: `LOT_STAGES`, `LOT_CARS`, `CHUNK_CARS` oraz pamięci reguł (`ROADS`, `stopsOf`, `RING`) do unieważnienia razem z kaflem i z kaflami, które go czytały.

#### Wykonanie (B3c6d1e krok 3, 11.12)
Brief B3c6d1e krok 3: bariery, latarnie, meble (`WORLD_STREET_PROPS`, `clearOfGame`) i `mapGameProps` chunka czytają tylko elementy w zasięgu liczonym wzorem z danych; warunki kuratora Z11a–c i Z3'. Wynik gry nad całym miastem równy main co do bitu. Krok oddaje meble, bloki scen, bariery i latarnie. `mapGameProps` zostaje bez zmian (niżej, uwagi).

**Pomiar przed i po.** Sonda `p-reach` (`b3c6d1e3/probe/`, jak w B3c6d1e): każdy chunk sam w świeżym grafie modułów, szpiedzy na pozostałych chunkach, przed pomiarem rozgrzane miejsca gry (`clearOfGame`, `GAME_ACTORS`). Odległość od pudełka chunka (najdalej, mediana) i od pudełka działki (kafla).

| czytelnik | przed: od chunka | przed: od działki | po: od chunka | po: od działki |
|---|---|---|---|---|
| bariery (`WORLD_BARRIERS`) | 907 m, 623 m, 18 chunków | 907 m | 449 m, 237 m, 14 chunków | 449 m |
| latarnie (`STREET_PROPS_ON_WALLS`) | 590 m, 434 m | 513 m | 316 m, 0 m | 316 m |
| meble (`WORLD_STREET_PROPS`) | 522 m, 420 m, 16 chunków | 469 m | 220 m, 0 m | 220 m |
| `clearOfGame` | 20 m | | 20 m | |
| `gamePropsOf` | 150 m | 0 m | 150 m | 0 m |
| ulica chunka | 907 m | | 449 m | |
| auta zaparkowane | 784 m | 513 m | 290 m | 220 m |
| tłum | 756 m | | 264 m | |
| miejsca aktywności | 514 m | | 0 m | |

Bez rozgrzania (pierwsze odczyty miejsc gry) przed: bariery 1082 m, meble 603 m, `gamePropsOf` 371 m. Przy rozgrzanym terenie wszystkich chunków auta czytają 0 m od działki w każdym z 23 chunków.

Co niesie zasięg po zmianie:
- meble, 220 m: `groundY` mebla przy krawędzi liczy teren chunka pod punktem w całości (krok 1), a ten czyta chunki stykające się z nim. To drugi skok przez teren, nie przez meble;
- bariery, 449 m: działka sąsiada liczona w całości (`byParkedCar`, `lotsNear`) z łańcuchami i terenem tej działki;
- latarnie, 316 m: pasy tłumu sąsiedniego chunka (`crowd-kerb-parks`).

**Meble element po elemencie.** `chunkStreetProps` robi mebel przy pierwszym pytaniu o niego, z elementów wokół niego, a nie cały chunk z sąsiadami:
- surowe elementy chunka w `SpatialHash` (komórka 16 m), budowanym przy pierwszym pytaniu w pobliżu chunka;
- test z grą (`clearOfGame`, `underFront`) per element, w pamięci;
- stragan z towarem w `STOCK_REACH`, figura z gospodarzem w `FIGURE_REACH`, trzymacz łańcucha w `HOLD_REACH` od końca łańcucha; wysokość z `groundY` jak przedtem;
- czytelnik komórki (indeks mebli `furniture-index.ts`, ślady i drzwi barier `barrier-room.ts`, ławki `activity-spots.ts`, `propsNear`) bierze `piecesIn(chunk, pudełko)` i żaden inny mebel chunka nie powstaje.

Wynik per element jest ten sam, co z przebiegu przez cały chunk, bo każdy test między elementami ma ograniczony zasięg i patrzy na surowe elementy, a każdy element leży w prostokącie swojego chunka (test niżej).

**Bloki scen upieczone.** `sceneBlocks` w meblach i w tłumie liczyły wszystkie rekwizyty sceny przez `groundY` przy pierwszym pytaniu, więc mebel Starego Miasta czytał teren Krakowskiego (scena M0). Teraz bloki są tablicą `scene-blocks.generated.ts` (płaskie czwórki minX, maxX, minZ, maxZ; wierzchnie dla mebli, stałe tylko dla scen tłumu M0 i kanał, 20 KB źródła). `pnpm map:bake` ją pisze, a test „the game's scenes' blocks, baked” w `baked-terrain.test.ts` porównuje ją z rekwizytami scen. `bakedSceneBlocks` dla sceny spoza tablicy rzuca błąd z poleceniem `pnpm map:bake`.

**Bariery per linia, latarnie przy stopie.** `world-barriers.ts` kładzie barierę per linia przy pierwszym pytaniu (`LAID`). `barriersNear(chunki, x, z, zasięg)` daje kawałki linii, których pudełko odcinka mieści się w zasięgu punktu, w kolejności tabeli. Latarnia na murku czyta tylko linie w `LINE_REACH` od stopy: połowa najgrubszej bariery + połowa najszerszego słupka (`lampPierHalf` po `LAMP_HOSTS`) + `END` + 1 cm. Przedtem czytała wszystkie bariery chunków wokół stopy, czyli kładła całe chunki.

**Wzory zasięgu (Z11b).**
- meble: `piecesReach(raw)` = najdłuższy łańcuch na mapie (per oś, z `chainSegments`) + `HOLD_REACH` + `PIECE_REACH` (`max(STOCK_REACH, FIGURE_REACH)`, 3 m). Tylko dla testów; gra czyta po elementach;
- latarnie: `LINE_REACH`, wyżej;
- bariery chunka czytają przez działkę sąsiada i pasy tłumu; ich wzór to wzór aut (`chainReach`, krok 2) plus teren stykającego się chunka. Osobnego wzoru w kodzie nie ma, pomiar wyżej.

**Testy.**
- `street-props-chunks.test.ts`: chunk sam ma meble równe całej mapie, a wiersze surowe i chunki testowane z grą (`clearSoFar`) mieszczą się w `piecesReach` od chunka i w jednym pierścieniu chunków (Proxy na wierszach notuje odczyty); komórka 16 m sama (co trzecia) ma te same elementy co cały chunk w niej i czyta tylko w zasięgu; wzór równy najdłuższemu łańcuchowi danych + członom.
- `road-chain-refs.test.ts` (Z11a): każdy punkt kawałka łańcucha (linia i początek, ponad 1000 punktów) leży w granicach chunka + `JOIN`; kawałek przesunięty o 1 m za granicę daje nazwany błąd.
- `tile-registry-parked.test.ts` (Z11c): auta działki każdego z 16 kafli w świeżym grafie, po rozgrzaniu miejsc gry i terenu stykających się chunków, są równe `CITY_CARS` i czytają tylko chunki stykające się z działką (Proxy na chunkach i meblach).
- `lamps-on-walls.test.ts`: każdy kawałek muru pod próbką słupka latarni (wzdłuż i w poprzek, najszerszy słupek) jest wśród linii w `LINE_REACH` od stopy.
- `baked-terrain.test.ts`: tablica bloków scen równa rekwizytom.
- `tile-registry-scenes.test.ts` (B3c2b, zmieniony): miejsce przy wieży W-3 bez kafli nabrzeża daje odpowiedź miasta; przedtem test oczekiwał błędu ducha, bo bloki W-3 stały na terenie nabrzeża. Bloki liczone z rekwizytów jak na main czerwienią go („chunk nabrzeze-0-0: its tile is not loaded”).
- `tile-registry.test.ts` (Z3'): lista zabytków z sześciu punktów (niżej). Zmieniony też test B3c6d1d „lets them go only with the last tile reading them”: z zachodu odchodzą teraz też 3_1, 2_2, 3_2, bo Krakowskie ich już nie czyta.

Mutacje (`b3c6d1e3/mut/`):
- czerwone:
  - meble czytają całe miasto (`piecesIn` liczy najpierw każdy chunk): 17 testów, w tym 13 z 16 kafli Z11c i test komórki;
  - wzór bez członu łańcucha: test wzoru;
  - `LINE_REACH` = −1: 2 testy latarni;
  - bloki scen z błędną liczbą w tablicy: test tablicy;
  - rejestr bez `CONTENT_REACH` w `wanted` (mutacja z main dla B3c6d1d): 2 testy, w tym zmieniony;
  - pierścień bez kafla 2_-1: 4 z 6 punktów Z3';
- zielone, z powodem:
  - wzór bez członu łańcucha nie czerwieni testu odczytów: najdłuższy łańcuch nie leży przy granicy chunka, odczyty mieszczą się w samym `HOLD_REACH` + `PIECE_REACH`;
  - `LINE_REACH` = 1 cm: stopa każdej latarni leży na linii każdego kawałka pod jej słupkiem (żadna latarnia nie stoi na styku dwóch linii). Wzór jest warunkiem wystarczającym, dane go nie wyczerpują.

**Równość z main.** Sonda `b3c6d1e3/equal` (źródła main obok HEAD): per chunk `WORLD_STREET_PROPS`, `WORLD_BARRIERS`, `STREET_PROPS_ON_WALLS`, `gamePropsOf`, `parkedCarsOf`, ulice, rekwizyty, pasy, miejsca i aktywności tłumu, `PARKED_CARS` (302), `GAME_PROPS` i `gameClearance` równe; każdy chunk sam (23 z 23) i trzy kolejności (tabela, wstecz, przeplot) równe; świat po `setup` i po 1200 krokach z wezwaniem policji w 6 punktach równy (`stateHash`).

**Paczka.** `settings` 3469,67 kB → 3488,61 kB (gzip 1080,09 → 1085,60 kB): tablica bloków scen. `main` bez zmian (987,18 kB). Skan miasta 79 s, bez nowych miejsc (4809 → 4809).

**`CONTENT_REACH` i pierścień (Z3').** Po `pnpm map:bake` tablica zmalała ze 140 do 101 par (kafel, kafel czytany):

| kafel | przed | po |
|---|---|---|
| -1_-1, 0_-1, 1_-1 | 9, 11, 11 | 7, 8, 9 |
| -1_0, 0_0, 1_0 | 9, 11, 11 | 5, 8, 9 |
| 2_-1, 2_0 | 11, 11 | 9, 11 |
| 2_1, 3_1, 2_2, 3_2 | 11 każdy | 7, 7, 5, 4 |
| nabrzeże (4 kafle) | 3 każdy | 3 każdy |

Pierścień (kafle trzymane po otwarciu w punkcie): start 12 → 12, Nabrzeże 16 → 12 (wypadają -1_-1, 0_-1, -1_0, 0_0, wszystkie poza promieniem rysowania), `QUAY` 4 → 4, Krakowskie (−100, 70) 12 → 12, Stare Miasto (600, −100) 12 → 12, Podzamcze (950, 650) 16 → 16.

Pierścień przy Nabrzeżu zmalał, więc w tym samym PR jest test listy (`tile-registry.test.ts`, „the landmarks round each district over the tiles held”). Z sześciu punktów (start, Krakowskie, Stare Miasto, Podzamcze, Nabrzeże, `QUAY`) `openMapTiles` otwiera kafle. Dla Bramy Krakowskiej, Wieży Trynitarskiej, Archikatedry, Zamku, Donżonu, Kaplicy i Bramy Grodzkiej sprawdza:
- budynek, którego chunk leży w dalekim pierścieniu sceny (do `SCENERY_FAR_UNLOAD_RADIUS`), ma kafel w pamięci, a jego budynek jest równy miastu co do obrysu (szczegół albo daleka bryła);
- dalej: zamek, Donżon i Kaplica idą do sylwetki `SKYLINE_LANDMARKS` (upieczona, nie czyta chunków, `import-over-ring.test.ts`), a reszta jest poza zasięgiem wzroku także w mieście.

Wynik: z czterech punktów dzielnic wszystkie siedem jest rysowanych, z Nabrzeża zamek z Donżonem i Kaplicą, z `QUAY` zamek w sylwetce. Mutacja pierścienia bez kafla 2_-1 czerwieni cztery punkty (Brama Krakowska, Wieża Trynitarska i Archikatedra „its tile 2_-1 not held”).

**Wzorce i różnice.**
- Spatial Partition (Nystrom, „Game Programming Patterns”): chunki po prostokątach, a elementy chunka po punktach w `SpatialHash` z core (`query` w kolejności wstawiania, więc wynik jest w kolejności tabeli). Różnica: dwa poziomy siatki, chunki w komórkach 256 m i elementy w komórkach 16 m, a zasięg pytań to stałe reguł (`STOCK_REACH`, `FIGURE_REACH`, `HOLD_REACH`), nie stała dobrana pod test.
- Unreal World Partition: komórka (kafel) z zależnościami, wczytywana z nimi. Różnica: zależności nie są deklarowane ręcznie, tylko pieczone z odczytów (`CONTENT_REACH`) i zmalały razem z zasięgiem czytelników.
- Lazy Load i Virtual Proxy (PoEAA, GoF): mebel, linia bariery i blok liczone przy pierwszym pytaniu. Różnica: pamięć per element, a nie per chunk, więc czytelnik komórki nie płaci za cały chunk.
- Pieczenie z testem równości (Make, Ninja: wynik budowania jako plik, przebudowa, gdy wejście się zmienia): bloki scen jak teren i `CONTENT_REACH`. Różnica: przestarzałą tablicę wykrywa test równości w CI, a nie znacznik czasu.

**Uwagi dla kolejnych kroków.**
- `mapGameProps` bez zmian: scena liczy swoje rekwizyty w całości (150 m od chunka, 0 m od działki). Zawężenie wymaga podziału rekwizytów sceny na chunki, a scen jest kilka; poza tym krokiem.
- Pozostały zasięg chunka niesie teren liczony w całości (`groundY` stykającego się chunka) i działka sąsiada w całości (bariery przez `byParkedCar`). Kolejne zawężenie to teren per komórka albo upieczone wysokości mebli, nie meble.
- B3c6d3 (`prepare(at)`): pierwsze kafle przy Nabrzeżu to dziś 12 z 16.
- B3c8 (zwalnianie kafli): do unieważnienia razem z kaflem i z kaflami, które go czytały, dochodzą nowe pamięci: w `chunkStreetProps` siatki elementów `cells`, `chunkOf` i pamięci per element (`clear`, `kept`, `piece`, `whole`); w `furniture-index.ts` komórki per chunk; w `world-barriers.ts` `LAID` per linia; w `barrier-room.ts` komórki śladów i drzwi. Pamięć per element trzyma obiekty surowych wierszy jako klucze, więc kafel wczytany ponownie da nowe klucze, a stare trzeba zwolnić, żeby nie rosła pamięć.

#### Wykonanie (B3c6d1e krok 4, 11.12)
Brief B3c6d1e krok 4: bariery i latarnie chunka czytają tylko to, co leży w zasięgu liczonym wzorem z danych; warunki kuratora Z11b', Z12 i Z3' z k1632, bez regresji Z11, Z11a i Z11c. Wynik gry nad całym miastem równy main co do bitu. `mapGameProps` zostaje na następny krok (niżej, uwagi).

**Co trzymało zasięg.** Sonda kafli (`b3c6d1e4/probe/p-tiles`, odczyt przypisany do kafla i do ścieżki modułu, który go zrobił) na stanie main: bariera tnie się wokół rzeczy na ulicy, a `barrierBlocked` dla każdej próbki linii (co 0,25 m) pytał o pasy tłumu i miejsca tłumu (`bySpot`) całego sąsiedniego chunka oraz o auta całej sąsiedniej działki (`byParkedCar`). Latarnia na murku czytała tę samą drogę: `barriersNear` kładzie linię w całości, a linia liczyła swoje cięcia. Stąd 449 m barier i 316 m latarni po kroku 3.

**Cięcia barier upieczone.** Maska każdej linii (która próbka jest wolna) jest tablicą `lublin/barrier-cuts.generated.ts`: na linię `[liczba próbek, indeksy zmian…]`, start wolny (503 linie, 93 otwarcia, 45 009 próbek, 448 zmian, 6,1 kB źródła). `pnpm map:bake` ją pisze z treści (`barrierCuts(b)`, ta sama droga co w grze przedtem), a gra (`clearOf`) czyta wiersz, gdy liczba próbek się zgadza; inaczej liczy jak przedtem (przestarzała tablica nie psuje gry, tylko przywraca dawny zasięg, a test równości jest czerwony). Otwarcia (`!clearOfGame(p, 0.2)`) idą tą samą tablicą. Po zmianie bariera czyta tylko punkty swojej linii i teren pod nimi (`groundY`), a latarnia linie w `LINE_REACH` od stopy i ich teren.

**Pomiar przed i po.** Sonda `p-reach` jak w kroku 3 (każdy chunk sam w świeżym grafie modułów, szpiedzy na pozostałych chunkach, rozgrzane miejsca gry i teren), main e5f324e5 i HEAD eb22f986. Odległość od pudełka chunka (najdalej, mediana, chunki czytane) i od pudełka działki.

| czytelnik | przed: od chunka | przed: od działki | po: od chunka | po: od działki |
|---|---|---|---|---|
| bariery (`WORLD_BARRIERS`) | 449 m, mediana 237 m, do 14 chunków | 449 m | 210 m, mediana 0 m, do 6 chunków | 210 m |
| latarnie (`STREET_PROPS_ON_WALLS`) | 316 m, do 14 chunków | 316 m | 220 m, do 8 chunków | 220 m |
| meble (`WORLD_STREET_PROPS`) | 220 m, do 8 chunków | 220 m | 220 m, do 8 chunków | 220 m |
| `gamePropsOf` | 150 m | 0 m | 150 m | 0 m |
| ulica chunka | 449 m, mediana 237 m | 449 m | 290 m, mediana 110 m | 220 m |
| auta zaparkowane | 290 m | 220 m | 290 m | 220 m |
| tłum | 264 m | 264 m | 264 m | 264 m |
| wszystko chunka (`things`) | 449 m, do 15 chunków | 449 m | 440 m, do 14 chunków | 440 m |

Bez rozgrzania (pierwsze odczyty miejsc gry) przed: bariery 620 m (do 16 chunków), latarnie 316 m, `gamePropsOf` 370 m od chunka i 221 m od działki; po: bariery 220 m (do 8 chunków), latarnie 220 m, `gamePropsOf` bez zmian. Logi: `b3c6d1e4/probe/reach-{before,after}-p{0,1}.txt`.

Co niesie zasięg po zmianie:
- bariery, 210 m, i latarnie, 220 m: teren chunka pod punktem liczony w całości (`groundY`, krok 1), czyli drugi skok przez teren; latarnie dodatkowo meble przy stopie (20 m);
- wszystko chunka, 440 m: miejsca tłumu (`crowd-spots.ts` przez `barrier-room.ts`) i miejsca aktywności, nie bariery ani latarnie.

**Wzory zasięgu (Z11b').** W `world-barriers.ts` i `lamps-on-walls.ts`, tylko dla testów (gra czyta po liniach):
- `groundReads(chunki, id, d)`: chunki w `d` od chunka, a od każdego z nich chunki w `terrainReach` + `POINT_CELL` (teren chunka pod punktem liczony w całości czyta stykające się chunki, krok 1; pomosty w komórce 16 m). Zbiór, nie skalar: pierwsza wersja skalarna (`overhang` + `RETAINED_SIDE` + `POINT_CELL` + `terrainReach`, 104 m) przegrała z danymi, bo teren chunka przy linii czyta drugi skok (150–220 m);
- bariery: `barrierReads` = `groundReads(…, barrierFooting)`, gdzie `barrierFooting` = najdalej wystający punkt linii poza swój chunk (`lineOverhang`, z danych: 0,01 m) + `RETAINED_SIDE` (grubość muru oporowego, z tabeli barier);
- latarnie: `lampReads` = `groundReads(…, LAMP_WALLS + najdłuższa linia + barrierFooting)`, gdzie `LAMP_WALLS` = `LAMP_HOST_BOX` (pudełko gospodarza w `lampHostIn`: `FURNITURE_ROOM` + `LAMP_REACH` + 0,5) + max(`FOOT_CHUNKS`, `LINE_REACH`). Najdłuższa linia wchodzi, bo `barriersNear` kładzie linię w całości.

Człony to stałe reguł albo maksima z danych, żaden nie jest dobrany pod test.

**Testy.**
- `barriers.test.ts` (Z11b'): wzór (`lineOverhang` < 2 cm; linia wysunięta o 30 m poszerza stopę o 30 m; `barrierReads` równy zbiorowi policzonemu wprost) i per chunk z barierami: `WORLD_BARRIERS[id]` liczone samo w świeżym grafie jest równe miastu, a Proxy na pozostałych chunkach i wierszach rekwizytów (jak Z11c) notuje tylko chunki z `barrierReads`.
- `lamps-on-walls.test.ts`: per chunk z gospodarzem latarni (stare-miasto-1-1 i podzamcze-1-0; test pilnuje, że schody `STEPS_CHUNK` są wśród nich) latarnie same równe miastu, odczyty w `lampReads`, odczyty barier w `LAMP_WALLS`.
- `baked-terrain.test.ts`: tablica cięć równa treści (w trybie zapisu pisze ją), oraz pieczenie z treści, nie z tablicy (`vi.doMock` tablicy z każdą zmianą przesuniętą o 1: świeże `barrierCuts` równe prawdziwym, a świeże `WORLD_BARRIERS` różne, czyli gra czyta tablicę).
- `map-reach-readers.test.ts` w engine (Z12): kontekst renderera `RENDER_CONTEXT` = max(`LANDMARK_CONTEXT`, `SPAN_MAX`, `AT_SLACK`), dziś równy `LANDMARK_CONTEXT` (70 m). Każdy chunk w tym zasięgu od chunka kafla ma swój kafel w wierszu `CONTENT_REACH` (0 braków), a wiersz krakowskie-0-0 bez kafla krakowskie-1-0 daje dokładnie jeden brak. `tiles.ts` eksportuje `CONTENT_REACH` przez `@seki/sim/map-tiles`.
- `tile-registry.test.ts` (Z3'): dwa nowe punkty listy zabytków, na których pierścień zmalał: zachodnia krawędź nabrzeża (2300, 100), Brama Krakowska i Wieża Trynitarska poza zasięgiem wzroku, reszta rysowana; południe nabrzeża (2650, 100), Kaplica rysowana, zamek i Donżon w sylwetce, reszta poza zasięgiem. Zmieniony test B3c6d1d „lets them go only with the last tile reading them” (cudzy, z B3c6d1d): 0_0 nie czyta już 2_1, więc „trzy więcej” zamiast „sześciu”, z zachodu odchodzą 2_1, 3_1, 2_2, 3_2 i kafle nabrzeża, a 2_0 zostaje (czyta je 0_0). Mutacja z main dla tego testu (rejestr bez `CONTENT_REACH` w `wanted`) dalej czerwieni 2 testy, w tym zmieniony.
- `traffic-asked.test.ts` (W5b, cudzy, B3c5c3, zmieniony): zbierał punkty, w których bariery pytają o pasy ruchu, przy kładzeniu barier; teraz gra przy kładzeniu nie pyta (15 067 punktów zamiast ponad 40 000), więc test bierze punkty z `barrierCuts` (pieczenie i gra przy braku w tablicy). Mutacja z main (pierścień ruchu bez sąsiadów, `TrafficRing.nextTo`) dalej czerwona.
- `table-inputs.test.ts`: `bake-fixpoint.sh` pilnuje tablicy cięć (pieczenie do punktu stałego obejmuje ją, bo cięcia zależą od bloków scen i mebli).
- Fixture `content-reach.ts` nie czyta już `bySpot` przy każdej rzeczy: czytały go tylko cięcia barier, teraz upieczone (grep: `bySpot` w grze tylko w `barrierBlocked`).

Mutacje (`b3c6d1e4/mut/`):
- czerwone:
  - gra pomija tablicę cięć (liczy jak przedtem): 14 testów barier, latarnie podzamcze-1-0, 7 wierszy `CONTENT_REACH`;
  - latarnia z `FOOT_CHUNKS` = 300: 2 testy latarni;
  - pieczenie czyta własną tablicę: test „bakes from the content alone”;
  - jedna zmiana w tablicy przesunięta o próbkę: test tablicy i test pieczenia;
  - rejestr bez `CONTENT_REACH` (mutacja z main): 2 testy;
  - wiersz -1_-1 bez 0_-1: oba testy Z12;
  - pierścień bez kafla 2_-1: 5 testów, w tym zachodnia krawędź nabrzeża;
- zielone, z powodem:
  - `groundReads` bez członu terenu: czerwony tylko test wzoru. Testy chunka samego zostają zielone, bo chunki z barierami stykają się albo leżą co najmniej 20 m od siebie, a drugi skok terenu to sąsiad sąsiada; wzór jest warunkiem wystarczającym, dane go nie wyczerpują;
  - zmiana tablicy o próbkę nie czerwieni „leaves no piece where the game needs the way clear”: przesunięcie jest zachowawcze, test pilnuje drogi, nie równości (równości pilnuje test tablicy).

**Równość z main.** Sonda `b3c6d1e4/equal` (źródła main a30c8a13, w `src` równe e5f324e5, obok HEAD; po ostatniej zmianie kodu powtórzona na eb22f986): per chunk meble, bariery, latarnie, `gamePropsOf` i auta równe; każdy chunk sam (23 z 23) i trzy kolejności równe; ulice, rekwizyty, tłum, `PARKED_CARS`, `GAME_PROPS` równe; świat po `setup` i po 1200 krokach w 7 punktach (start, Nabrzeże, Stare Miasto, Podzamcze, odcinek nabrzeża, Krakowskie, schody Starego Miasta) równy (`stateHash`).

**`CONTENT_REACH` i pierścień (Z3').** Po `pnpm map:bake` tablica zmalała ze 101 do 83 par:

| kafel | po kroku 3 | po kroku 4 |
|---|---|---|
| -1_-1, 0_-1, 1_-1 | 7, 8, 9 | 5, 7, 8 |
| -1_0, 0_0, 1_0 | 5, 8, 9 | 5, 7, 8 |
| 2_-1, 2_0 | 9, 11 | 7, 7 |
| 2_1, 3_1, 2_2, 3_2 | 7, 7, 5, 4 | 7, 4, 3, 3 |
| nabrzeże (4 kafle) | 3 każdy | 3 każdy |

Odpadły pary dalekie (kafle: Krakowskie -1_-1 do 1_0, Stare Miasto 2_-1 i 2_0, Podzamcze 2_1 do 3_2, nabrzeże 9_0 do 10_1):
- zachodnie Krakowskie (-1_-1, -1_0) i Stare Miasto nie czytają się nawzajem;
- Krakowskie nie czyta Podzamcza poza 2_1 (0_-1 i 0_0 bez 2_1, 1_-1 i 1_0 bez 3_1);
- Podzamcze 3_1, 2_2, 3_2 nie czyta Krakowskiego ani Starego Miasta poza 2_0 i 2_1, a 2_0 nie czyta 2_2 i 3_2.

Pierścień w sześciu punktach kroku 3: start 12, `QUAY` 4, Krakowskie 12, Stare Miasto 12, Podzamcze 16 bez zmian, Nabrzeże 12 → 9 (odchodzą 1_-1, 1_0, 2_-1). Przegląd mapy co 50 m: pierścień maleje tylko przy nabrzeżu ((2300, 100) i (2300, 250) 16 → 14, 53 punkty jak (2300, 450) 12 → 9, (2650, 100) 12 → 9) i te punkty pokrywa Z3'. Sonda krawędzi kuratora (`topo-k1632-edge.py`, siatka 10 m, chunki rysowane do 1564 m, słupy 26 m i zabytki 70 m) na nowej tablicy: 0 odczytów renderera z kafla spoza pierścienia; sonda wierszy (`topo-k1632-nbr.py`): 0 braków w 26, 70 i 150 m.

**Paczka i skan.** `settings` 3488,61 kB → 3494,62 kB (gzip 1085,60 → 1088,40 kB): tablica cięć. `main` bez zmian (987,18 kB). Skan miasta 78 s (79 s w kroku 3), bez nowych miejsc (4809 → 4809, lamp-beside-deck 1 jak na main, G-507); orto 0, teren 0, pomosty 19 bez zmian; `tables:check` 67 tablic zgodnych.

**Wzorce i różnice.**
- Pieczenie z testem równości (Make, Ninja: wynik budowania jako plik): cięcia jak teren, bloki scen i `CONTENT_REACH`. Różnica: przestarzałą tablicę wykrywa test w CI, a gra przy niezgodnej liczbie próbek liczy sama, jak Derived Data Cache w Unrealu (brak w pamięci podręcznej to obliczenie, nie błąd). Różnica wobec DDC: klucz to liczba próbek linii, nie skrót wejść, więc zmiana treści przy tej samej długości linii daje starą maskę aż do `pnpm map:bake`; pilnuje tego test tablicy i `tables:check`.
- Unreal World Partition (HLOD pieczone offline, zależności komórki ładowane z nią): odczyt drogi kosztownej w czasie gry przeniesiony do pieczenia, więc komórka trzyma mniej sąsiadów. Różnica: zależności nadal pieczone z odczytów (`CONTENT_REACH`), nie deklarowane.
- Spatial Partition (Nystrom): bez zmian z kroku 3, latarnia pyta `barriersNear` w swoim pudełku.
- Lazy Load i Virtual Proxy (PoEAA, GoF): linia kładziona przy pierwszym pytaniu, teraz z maską z tablicy zamiast z testu z grą.

**Uwagi dla kolejnych kroków.**
- `mapGameProps` nie trzyma samodzielnie żadnego kafla: te same kafle trzymają miejsca i pasy tłumu (`crowd-spots.ts`, `crowd-seats.ts`) i teren drugim skokiem. Zawężenie samego `mapGameProps` nie zmniejsza pierścienia, więc następny krok to `mapGameProps` (rekwizyty sceny per chunk albo upieczone jak bloki) razem z tłumem.
- B3c6d3 (`prepare(at)`): pierwsze kafle przy Nabrzeżu to dziś 9, na zachodniej krawędzi nabrzeża 14 z 16.
- B3c8 (zwalnianie kafli): `LAID` w `world-barriers.ts` dalej per obiekt linii; tablica `BARRIER_CUTS` jest statyczna (część paczki, nie kafla), więc nie ma czego zwalniać, ale wiersz kafla wczytany ponownie musi trafić na ten sam indeks linii w chunku (klucz to id chunka i indeks). Pozostałe pamięci z kroku 3 bez zmian.

#### Wykonanie (B3c6d1e krok 5, 12.12)
Brief B3c6d1e krok 5: `mapGameProps` razem z miejscami i pasami tłumu; warunki kuratora Z13, Z12' i Z3'' z k1635, bez regresji Z11, Z11a–c, Z11b', Z12 i Z3'. Wynik gry nad całym miastem równy main co do bitu.

**Co trzymało zasięg.** Sonda trzymania (`b3c6d1e5/probe/p-hold`, który czytelnik fixture `content-reach.ts` trzyma każdą parę kafli) na main: z 81 par (bez czytelnika „wszystko chunka”) tylko pary trzymane wyłącznie przez tłum i `mapGameProps` dało się zdjąć, a pierścień na mapie zmieniała jedna para 2_0 → 0_-1, 0_0. Źródła:
- meble (`kept` w `street-props.ts`) liczyły wysokość każdego elementu przy budowie indeksu, więc miejsce tłumu, które pyta o meble w pudełku, czytało teren chunków pod wszystkimi meblami komórki (drugi skok terenu, 220 m);
- miejsca przy ścianach i obok punktów (`spotNear`, `againstWall` w `lublin/places.ts`) liczyły `x`, `z` i wysokość jednym `lazyPoint`, więc pytanie o samo położenie (czy miejsce jest w chunku) czytało teren;
- miejsca aktywności (`activity-spots.ts`, ławki i T1) liczyły wysokość od razu;
- `SCENE_PROPS` w `world-map.ts` grupował do każdej sceny cały zestaw tyłów Neon Koi (`KOI_BACK_SET`), czyli teren Krakowskiego dla scen Starego Miasta (stąd 2_0 → 0_-1, 0_0).

**Zmiana.** Wzorzec Lazy Load (PoEAA) przeniesiony z punktu na współrzędną:
- `lazyPlace(anchor, place, height)` w `content/lazy.ts`: `x` i `z` z samych ścian (`place`), `y` z terenu dopiero przy odczycie wysokości; `spotNear` i `againstWall.at` przechodzą na niego;
- element mebla ma `y` jako getter z pamięcią (`onItsGround`), więc indeks mebli i pudełka nie czytają terenu;
- ławki i T1 przez `lazyHeight`;
- `SCENE_PROPS` dokłada `KOI_BACK_SET` tylko scenie, której działka styka się z `streetSceneSite("koi-back")`.
Żadna pamięć nie zmienia kolejności losowania ani wartości: wysokość liczona później jest tą samą liczbą (zaokrąglenie i ten sam `groundY`).

**Pomiar przed i po.** Sonda `p-reach` jak w kroku 4 (chunk sam w świeżym grafie, szpiedzy na pozostałych chunkach), main 6b4e0174 i HEAD; od pudełka chunka (najdalej, do ilu chunków) i od działki. Bez rozgrzania (p0) / z rozgrzanymi miejscami gry (p1):

| czytelnik | przed p0 | po p0 | przed p1 | po p1 |
|---|---|---|---|---|
| miejsca tłumu (`crowdSpotsOf`) | 221 m, do 10 | 220 m, do 9 | 220 m | 150 m, do 8 |
| siedziska (`seatSpotsOf`) | 221 m, do 10 | 220 m, do 9 | 220 m | 150 m, do 8 |
| pasy tłumu (`crowdLanesOf`, `CROWD_CHUNKS`) | 264 m, do 11 | 160 m, do 8 | 264 m | 160 m, do 8 |
| miejsca aktywności | 200 m, do 6 | 0 m, do 3 | 0 m | 0 m |
| `gamePropsOf` | 370 m (działka 221 m), do 9 | 228 m (działka 221 m), do 7 | 150 m (działka 0 m) | 228 m (działka 221 m) |
| meble (`WORLD_STREET_PROPS`) | 220 m | 20 m | 220 m | 20 m |
| latarnie | 220 m | 20 m | 220 m | 20 m |
| bariery | 220 m | 220 m | 210 m | 220 m |
| auta zaparkowane | 410 m (działka 220 m) | 290 m (działka 20 m) | 290 m | 290 m (działka 20 m) |

`gamePropsOf` p1 po zmianie jest większy niż przed, bo rozgrzanie (pierwsze pytanie `clearOfGame`) liczy teraz mniej: miejsca przechodniów nie czytają już terenu przy położeniu, więc teren czytany przez sceny M0 i kanału zostaje dla pierwszego odczytu chunka. Bez rozgrzania zasięg spadł z 370 do 228 m. `gameClearance` to lista całego miasta (rekwizyty gry i aktorzy), czytana przez rozgrzanie; jest równa main (sonda równości), a zasięgu per chunk nie ma. Logi: `b3c6d1e5/probe/reach-{before2,after2}-p{0,1}.txt`.

Co trzyma zasięg po zmianie:
- pasy tłumu, 160 m: paski krawężników (`crowd-kerb-parks.ts`, komórka 32 m i `KERB_PARK_SIDE` 150 m), dane;
- `gamePropsOf`, 228 m: sceny M0 i kanału liczą wysokości przy budowie (`placeAt`, `onPaving`, `standing`), więc scena styka się z chunkiem i czyta teren pod całą swoją działką;
- miejsca tłumu i siedziska, 150–220 m: wysokości nazwanych aktorów i aktywności przy pierwszym odczycie listy;
- auta, 290 m od chunka: łańcuchy dróg (`chainReach`, krok 2).

**Wzory zasięgu (Z13).** Dla testów, w plikach testów (gra czyta per chunk):
- tłum: `crowdReads(id)` = chunki w `OFF` + max(`KERB_LOOKUP`, 2·16 + `PIECE_REACH`, `BUILDING_OVERHANG`) od chunka, suma z `groundReads(…, id, OFF + ACTOR_SPOT_SHIFT)`, gdzie `OFF` = max(`CROWD_LANE_OVERHANG`, `RESIDENT_SPOT_SHIFT`), a `KERB_LOOKUP` = `CELL` + `KERB_PARK_REACH` + 1 + `KERB_PARK_SIDE` (nowa stała w `crowd-kerb-parks.ts`, z jej członów);
- rekwizyty gry: `sceneReads(id)` = chunki w `terrainReach` + `POINT_CELL` od chunków w `BUILDING_OVERHANG` od działki każdej sceny, która styka się z chunkiem (scena grupowana w całości, teren drugim skokiem).
Człony to stałe reguł albo maksima z danych, żaden nie jest dobrany pod test.

**Testy.**
- `crowd-barriers.test.ts` (Z13): każdy z 15 chunków z tłumem sam w świeżym grafie, Proxy na pozostałych chunkach (jak Z11c), po rozgrzaniu `clearOfGame` i aktorów: `crowdSpotsOf`, `seatSpotsOf`, `activitySpotsOf`, `crowdLanesOf` i `CROWD_CHUNKS` równe miastu, odczyty w `crowdReads`. Pas przez granicę chunków liczony raz: identyfikatory pasów różne i równe `crowdLanes()`, a trzy pasy przez granicę (krakowskie-1-0-0, krakowskie-2-0-0, stare-miasto-0-1-0) w dokładnie jednym chunku.
- `tile-registry-scenes.test.ts` (Z13): `gamePropsOf` każdego chunka mapy sam, bez rozgrzania, równy miastu, odczyty w `sceneReads`.
- `street-props-chunks.test.ts`: indeks mebli przy (459, 60) i (612, −40) nie czyta terenu żadnego chunka, a miejsca aktywności każdego chunka dają `x` i `z` bez terenu, `y` z terenem.
- `places-lazy.test.ts`: miejsce `lazyPlace` czyta ściany dla `x`, `z`, a teren dopiero przy `y`.
- `map-reach-readers.test.ts` w engine (Z12'): `RENDER_CONTEXT` to maksimum zasięgów wszystkich czytelników renderera: zabytki 70 m, przęsła 34 m, widok 1 m, słupy `STREET_REACH` + `AT_SLACK` (26 m), schody `RUN_REACH` + `AT_SLACK` (9 m) i miejsca pamięci `BUILDING_OVERHANG` + `MEMORIAL_CLEAR` + `SPAN_MAX` (94 m; budynek wystaje 40 m poza swój chunk). Dziś najdalej sięgają miejsca pamięci, 0 braków w `CONTENT_REACH`. `STREET_REACH` i `RUN_REACH` eksportowane dla testu; `ring:edge` czyta je z tekstu źródła, więc jego wzorzec dopuszcza teraz `export`.
- `tile-registry.test.ts` (Z3''): punkty listy zabytków dla każdej klasy zmiany pierścienia: (2300, 240) na mapie, Brama Grodzka i zamek rysowane, reszta poza zasięgiem wzroku; dwa punkty poza mapą na zachód od Krakowskiego, (−1760, −380) i (−1320, −380), bez zabytku w dalekim pierścieniu.

Mutacje (`b3c6d1e5/mut/`), wszystkie czerwone:
- wysokość mebla liczona od razu: 2 testy indeksu mebli;
- `lazyPlace` liczy `x`, `z` razem z wysokością: test `places-lazy` i test miejsc aktywności;
- wysokość miejsca aktywności od razu: test miejsc aktywności;
- `KOI_BACK_SET` dla każdej sceny: 4 testy `gamePropsOf` chunków Starego Miasta;
- paski krawężników szukane 300 m dalej: testy tłumu samego;
- identyfikatory pasów bez chunka (`lane-${n}`): test pasa liczonego raz (53 zamiast 36);
- `STREET_REACH` 25 → 200: oba testy Z12 (201 m zamiast 94 m) i test latarni B3c3;
- siedziska całego miasta dla chunka: testy tłumu samego;
- każda scena dla każdego chunka: test grupowania i testy `gamePropsOf`;
- pierścień bez 2_0: 9 testów, w tym (2300, 240).
Pierścień zmniejszony o 100 m nie czerwieni punktu (2300, 240), bo 2_0 trzyma tam wiersz 3_1; stąd mutacja bez 2_0. Punkty poza mapą nie czerwienieją na mutacjach pierścienia (żaden zabytek nie jest tam rysowany); krawędź poza mapą sprawdza `pnpm ring:edge`.

**Równość z main.** `pnpm reach:equal origin/main` w 8 punktach (domyślne sześć oraz (2300, 240) i (1100, −200)): równe (18 chunków × 5 czytelników, 5382 komórek × 8 zapytań, świat po setup i 900 krokach, kolejność wstecz i chunk sam; 52 s). Przed scaleniem #1637 własna sonda `b3c6d1e5/probe/p-equal` (main 6b4e0174): per chunk meble, bariery, latarnie, `gamePropsOf`, auta, miejsca i pasy tłumu, `CROWD_CHUNKS`, siedziska, miejsca aktywności; listy ulic, rekwizytów, pasów, miejsc, aktywności, bloków, siedzisk, `PARKED_CARS`, `GAME_PROPS`, `gameClearance`, `GAME_ACTORS`; chunk sam 23 z 23, trzy kolejności; świat po setup i 1200 krokach w 8 punktach równy (`stateHash`).

**`CONTENT_REACH` i pierścień (Z3'').** Po `pnpm map:bake` tablica zmalała z 83 do 78 par; bloki scen, cięcia barier i zasięg tłumu bez zmian (bez punktu stałego):

| kafel | po kroku 4 | po kroku 5 | odpadają |
|---|---|---|---|
| -1_-1 | 5 | 3 | 1_-1, 1_0 |
| 1_-1 | 8 | 7 | 2_1 |
| 2_0 | 7 | 5 | 0_-1, 0_0 |

`pnpm ring:edge origin/main`: 0 braków w każdym punkcie i na siatce 10 m (także przy `--reach 94`, zasięgu miejsc pamięci z Z12'), zapas: pierwszy brak przy 180 m (na main 200 m). Pierścień zmienia się w 7795 punktach siatki (z otoczeniem mapy w promieniu rysowania), w trzech klasach: odchodzą [2_1] (2864 punkty, np. (−1320, −380)), [0_-1 0_0] (2500, np. (580, 1720); na mapie 60 punktów, np. (2300, 240)) i [1_-1 1_0] (2431, np. (−1760, −380)). Żaden kafel nie przychodzi. Każda klasa ma punkt w teście listy zabytków.

**Paczka i skan.** `settings` 3494,62 kB → 3494,96 kB (gzip 1088,40 → 1088,33 kB), `main` bez zmian (987,18 kB). Skan miasta 77 s (78 s w kroku 4), bez nowych miejsc (4809 → 4809); orto 0, teren 0, pomosty 19 bez zmian; `tables:check` 67 tablic zgodnych; złote skróty bez zmian (`hashes:check`).

**Wzorce i różnice.**
- Lazy Load i Virtual Proxy (PoEAA, GoF): pełnomocnik współrzędnej zamiast całego punktu. Różnica wobec `lazyPoint`: położenie i wysokość mają osobne źródła i osobne pamięci, bo pytanie „gdzie” jest tanie (ściany chunka), a „jak wysoko” drogie (teren sąsiadów).
- Spatial Partition (Nystrom): bez zmian, indeks mebli w komórkach; teraz budowa indeksu nie dotyka terenu.
- Unreal World Partition: scena to aktor wielu komórek, wczytywany w całości z komórką, która go dotyka. Różnica: grupa sceny jest wyliczana z działek (`rectsMeet`), a zależność od tyłów Neon Koi tylko dla sceny, która je dotyka.
- Pieczenie z testem równości: tym razem bez nowej tablicy; wzory zasięgu z danych pilnowane testami chunka samego.

**Uwagi dla kolejnych kroków.**
- Dalsze zawężanie: sceny M0 i kanału liczą wysokości przy budowie (`placeAt`, `onPaving`, `standing`), więc `gamePropsOf` czyta teren pod całą sceną (228 m); paski krawężników sięgają `KERB_PARK_SIDE` (150 m); auta łańcuchami dróg (290 m). To są dziś największe zasięgi treści chunka poza barierami (220 m, drugi skok terenu).
- B3c6d3 (`prepare(at)`): pierwsze kafle na północ od zachodniej krawędzi nabrzeża, (2300, 240), to 2 mniej (bez 0_-1 i 0_0).
- B3c8 (zwalnianie kafli): nowe pamięci do unieważnienia z kaflem: getter `y` elementu mebla (pamięć w obiekcie elementu, per surowy element), `lazyPlace` (pamięć położenia i wysokości w stanie punktu), `BY_CHUNK` w `crowd-spots.ts`, `crowd-seats.ts`, `activity-spots.ts`, `LAID` pasów tłumu, `MAP_GAME_PROPS`, `SCENE_PROPS` i `KOI_BACK_SET`. Wysokość elementu zależy od terenu chunków sąsiednich (drugi skok), więc unieważnienie musi iść po wierszach `CONTENT_REACH` odwrotnie, nie tylko po kaflu elementu.

#### Wykonanie (B3c6d1e krok 6, 12.12)
Brief B3c6d1e krok 6: zawęzić trzech czytelników, którzy po kroku 5 trzymali pierścień: sceny M0 i kanału z wysokościami przy budowie (228 m), paski krawężników (150 m) i auta łańcuchami dróg (290 m). Do tego dwie uwagi z przeglądu #1639: komentarz testu rejestru (U1) i jedno źródło zasięgów renderera dla `ring:edge` (U2). Wynik gry nad całym miastem równy main co do bitu.

**Pomiar przed.** Sonda `p-reach` jak w krokach 4 i 5 (każdy chunk sam w świeżym grafie, szpiedzy na pozostałych chunkach), main 915bcfb6 (#1639). Od pudełka chunka, od działki i najwięcej chunków; p0 bez rozgrzania, p1 z rozgrzanymi miejscami gry. Sonda trzymania (`p-hold`): który czytelnik fixture `content-reach.ts` trzyma każdą parę `CONTENT_REACH`. Logi `b3c6d1e6/probe/`.

| czytelnik | przed | po | co trzymał |
|---|---|---|---|
| `gamePropsOf` (p0) | 228,3 m (działka 220,9 m), do 7 chunków | 20 m (działka 20 m), do 5; z wysokościami 20 m, do 6 | sceny M0 i kanału: `placeAt`, `onPaving`, `standing` liczyły wysokość przy budowie, więc pytanie o położenie czytało teren pod całą sceną |
| pasy tłumu (`crowdLanesOf`, p1) | 160 m, do 8 | 60 m, do 6 | paski krawężników: `KERB_LOOKUP` (komórka + `KERB_PARK_SIDE` 150 m) i pierwsze wpisanie paska (`KERB_PARKS_LISTED.first`) |
| `CROWD_CHUNKS` (p1) | 160 m, do 8 | 60 m, do 8 | jak wyżej |
| miejsca tłumu i siedziska (p1) | 150 m, do 8 | 150 m, do 8 | wysokości nazwanych aktorów i aktywności przy pierwszym odczycie listy (bez zmian, poza zakresem) |
| auta zaparkowane | 290 m (działka 20 m) | 290 m (działka 20 m) | działka to kafel (krok 2), łańcuchy dróg już 0 m od działki |
| bariery, latarnie, meble | 220 m, 20 m, 20 m | bez zmian | teren pod linią (drugi skok) |

Sonda trzymania: 78 par przed, 71 po. Odpadły pary trzymane tylko przez sceny (`gamePropsOf` z terenem) i paski krawężników: 0_-1 → 2_-1, 2_0; 0_0 → 2_-1, 2_0; 1_0 → -1_-1, -1_0; 2_-1 → 3_1.

**Zmiana 1: sceny (Lazy Load per współrzędna, jak `lazyPlace` w kroku 5).**
- `placedLater(d, props, height)` w `builders.ts`: `x` i `z` rekwizytu z samego punktu sceny (`placeProp` na wysokości 0), `y` przez `lazyHeight` dopiero przy pierwszym odczycie, liczone tą samą funkcją co przedtem (`placeProp(d, p)`, potem `onPaving` albo `groundY`). Rekwizyt z ruchomą częścią (`mechanism`) rzuca błąd: mechanizm czyta położenie z wysokością przy budowie, więc idzie dalej przez `placeProps`.
- M0 (`district-m0.ts`): `standing` i nowe `parked` (furgon na wschodnim parkingu) przez `placedLater`; myjnia (`district-car-wash.ts`) tak samo.
- Tyły Neon Koi (`koi-back.ts`): `standing`, `drawnRound` i `local()` przez `lazyHeight`; lampa nad drzwiami (`overDoor`) liczy wysokość od drzwi, bez terenu, z tą samą kolejnością kluczy `x, y, z`.
- Kanał (`district-kanal.ts`): neony fasad przez `lazyPlace` (położenie od ściany, wysokość przy odczycie), stół Tetsu i dwie skrzynie przez `onGround` (`lazyHeight`).
- Bazar alchemii leży cały w krakowskie-2-1 i nie trzymał żadnej pary; bez zmian.
Sonda sceny (`p-scene`): przed zmianą pytanie o `x`, `z` rekwizytów M0 czytało 8 chunków, kanału 8; po zmianie M0 0, kanału 4 chunki Starego Miasta (ściany, na których wiszą neony). Wysokości liczone później to te same liczby: ta sama funkcja nad tym samym punktem, a kolejność losowania się nie zmienia (sceny nie losują przy wysokości).

**Zmiana 2: paski krawężników (Spatial Partition z zasięgiem z danych).** Przed zmianą komórka 32 m szukała pasków w chunkach do `KERB_LOOKUP` (32 + 2 + 1 + 150 m), a kolejność pasków w przebiegu brała z pierwszego wpisania paska w chunku (`KERB_PARKS_LISTED.first`), co czytało wszystkie chunki w `KERB_PARK_SIDE`. Teraz:
- `stripPlace(p)`: kolejność paska z jego pudełka i granic chunków. Import (`chunkCarParks`, `rectsOverlap(ringBounds(a.ring), rect)`) wpisuje parking w całości do każdego chunka, którego granice przecinają jego pudełko (krawędź styczna się nie liczy), a lista chunka idzie w kolejności OSM. Pierwsze wpisanie to więc pierwszy chunk (w kolejności mapy) przecinający pudełko, a w nim kolejność identyfikatorów OSM (`n` < `w` < `r`, liczbowo). Obie własności importu sprawdza test na danych; nowy import, który je złamie, zaczerwieni go.
- `stripsAt(cell)`: paski z chunków w `KERB_STRIP_REACH` od komórki, po identyfikatorze raz, pudełko powiększone o `KERB_PARK_REACH` + 1 dotyka komórki, sortowane `stripPlace`. `KERB_LOOKUP` usunięty.
- `KERB_STRIP_REACH` = 66 m: `kerbStripReach(MAP_CHUNKS)` (najdalszy punkt powiększonego pudełka paska od chunków, które go wpisują, próbkowany co 0,25 m, plus pół przekątnej próbki) zaokrąglony w górę do metra. Na mapie 12.12: 65,4 m (pasek na nabrzeżu za swoimi chunkami). `KERB_PARKS_LISTED` czyta dalej `traffic-parking.ts` (auta, poza zakresem).

**Auta: bez zmiany, z pomiarem.** Auta czytają już tylko łańcuchy stykające się z działką (0 m od działki, krok 2), a 290 m od chunka wynika z działki: działką jest kafel, bo auta w kaflu zależą od siebie po kolei (wnęka zależy od poprzedniej, ostatni przebieg odrzuca auta nachodzące na wcześniejsze; punkt 8, decyzja użytkownika 4.12). Zawężenie do chunka zmieniłoby wynik gry. Po zmianach 1 i 2 auta nie trzymają żadnej pary `CONTENT_REACH`, której nie trzyma też teren albo działka.

**U1 i U2.**
- U1: komentarz testu rejestru (`tile-registry.test.ts`) nazywał 1_-1 kaflem Starego Miasta; to krakowskie-2-0. Poprawiony razem z testem, który zmienił się przez krok 6 (niżej).
- U2: zasięgi czytelników renderera w jednym miejscu, `RENDER_READERS` i `RENDER_CONTEXT` w `packages/engine/src/renderer/mapcity/render-readers.ts`. Czyta je test Z12' (`map-reach-readers.test.ts`) i `ring:edge` (`renderReaders` w `tools/review-probes`), który przedtem liczył je z tekstu źródeł po swojemu (pamięć 54 m bez `BUILDING_OVERHANG`). Wartości to większa z dawnych definicji (miejsce pytania do `AT_SLACK` od chunka, wyszukiwanie jeszcze `AT_SLACK`): pamięć 94 m, zabytki 70 m, kaniony 35 m, słupy 27 m, schody 10 m, widoki 2 m. Test w `review-probes`: narzędzie ma każdego czytelnika engine z zasięgiem nie mniejszym niż w engine.

**Wzory zasięgu (Z13).**
- `sceneReads(id)` = chunki w `BUILDING_OVERHANG` od działek scen, które stykają się z chunkiem (ściany pod neony i szyldy), suma z `groundReads(…, id, PROP_FOOT)`, gdzie `PROP_FOOT` to największa połowa boku bryły rekwizytu scen bez własnego chunka (`onPaving` czyta teren pod narożnikami). Przedtem: teren drugim skokiem od całej działki sceny (`terrainReach` + `POINT_CELL`).
- `crowdReads(id)`: człon pasków krawężników `KERB_CELL` + `kerbStripReach(MAP_CHUNKS)` zamiast `KERB_LOOKUP`.
Człony to stałe reguł albo maksima z danych.

**Testy.**
- `tile-registry-scenes.test.ts`: rekwizyty M0 i kanału dają `x`, `z` z samych ścian (klucze odczytu `["buildings"]`), a pełny tekst z wysokościami równy miastu i czyta teren dopiero wtedy; `placedLater` rzuca przy mechanizmie i liczy wysokość raz (licznik odczytów `y`: dwa odczyty, jedno liczenie). Test `gamePropsOf` każdego chunka samego (Z13) z nowym `sceneReads`.
- `street-content-tiles.test.ts`: kolejność pasków ze `stripPlace` równa pierwszemu wpisaniu w danych, dane trzymają obie własności importu, przypadki syntetyczne (krawędź styczna, w9 < w10, r po w); `KERB_STRIP_REACH` to dane zaokrąglone w górę (pada przy poszerzeniu i przy zawężeniu), syntetyczny pasek 20 m za chunkiem daje 22 m plus pół przekątnej próbki.
- `crowd-barriers.test.ts` (Z13): tłum każdego chunka samego w nowym `crowdReads`.
- `tile-registry.test.ts`: test B3c6d1d „puszcza kafel dopiero z ostatnim czytającym” opierał się na parze 0_0 → 2_0, która odpadła; teraz trzyma 1_-1 (czytany przez 0_0 z deptaka), a 2_0 odchodzi z resztą. Mutacja z main (rejestr bez `CONTENT_REACH` w `wanted`) dalej go czerwieni. Z3'': punkty listy zabytków dla trzech nowych klas zmiany pierścienia (niżej).
- `map-reach-readers.test.ts` i `review-probes.test.ts`: U2.

Mutacje (`b3c6d1e6/mut/`), wszystkie czerwone:
- `KERB_STRIP_REACH` 66 → 300 (poszerzenie): test stałej i 5 testów tłumu chunka samego (Z13);
- `KERB_STRIP_REACH` 66 → 60 (zawężenie): test stałej;
- strażnik zasięgu zdjęty (paski ze wszystkich chunków mapy, `near(cell, 1e5)`): 10 testów tłumu chunka samego;
- przecięcie pudełek z krawędzią styczną (`<=` zamiast `<`): test kolejności pasków;
- identyfikator OSM jako pierwsza cyfra (kolejność jak tekst): test kolejności pasków i test komórek wobec list całej mapy;
- `kerbStripReach` bez pół przekątnej próbki: test stałej (przypadek syntetyczny);
- `placedLater` liczy wysokość od razu: oba testy rekwizytów scen;
- `placedLater` bez strażnika mechanizmu: test mechanizmu;
- tyły Neon Koi (`standing`) z wysokością od razu: test rekwizytów scen;
- kanał (`onGround`) z wysokością od razu: test rekwizytów scen;
- `ring:edge` z zasięgiem o 1 m mniejszym niż engine: test `review-probes`;
- mutacja z main dla zmienionego testu B3c6d1d (rejestr bez `CONTENT_REACH` w `wanted`): ten test i test krawędzi nabrzeża;
- pierścień `openMapTiles` bez 2_-1 i 3_1: 15 testów, w tym punkty (−1100, −350), (360, 1720) i (1330, 1290).
Punkt (−1540, −380) nie czerwienieje na mutacji pierścienia (żaden zabytek nie jest tam rysowany, zamek na sylwetce), jak punkty poza mapą z kroku 5; krawędź poza mapą sprawdza `pnpm ring:edge`. `CONTENT_REACH` z main (pierścień większy) czerwieni tylko test B3c6d1d, który opisuje zdjętą parę 0_0 → 2_0: odchodzące kafle leżą poza dalekim pierścieniem, więc rysowane jest to samo.

**Równość z main.** `pnpm reach:equal origin/main` po zmianie 1 i po zmianie 2: równe (6 punktów, 18 chunków × 5 czytelników, 4794 komórek × 8 zapytań, świat po setup i 900 krokach, trzy kolejności, chunk sam). Logi `b3c6d1e6/reach{1,2}.txt`.

**`CONTENT_REACH` i pierścień (Z3'').** Po `pnpm map:bake` tablica zmalała z 78 do 71 par; bloki scen, cięcia barier i zasięg tłumu bez zmian (bez punktu stałego):

| kafel | po kroku 5 | po kroku 6 | odpadają |
|---|---|---|---|
| 0_-1 | 7 | 5 | 2_-1, 2_0 |
| 0_0 | 7 | 5 | 2_-1, 2_0 |
| 1_0 | 8 | 6 | -1_-1, -1_0 |
| 2_-1 | 7 | 6 | 3_1 |

`pnpm ring:edge origin/main --points START,QUAY,2300:240 --reach 94`: 0 braków w każdym punkcie i na siatce 10 m, zapas: pierwszy brak przy 180 m (jak na main). Pierścień zmienia się w 15193 punktach siatki, wszystkie poza mapą, w trzech klasach: odchodzą [2_-1 2_0] (7131 punktów, np. (−1540, −380)), [3_1] (6043, np. (−1100, −350)) i [-1_-1 -1_0] (2019, np. (360, 1720)). Żaden kafel nie przychodzi. Każda klasa ma punkt w teście listy zabytków, a do tego (1330, 1290), gdzie daleki pierścień rysuje wszystkie zabytki. Sondy kuratora `topo-k1639-ring2.py` i `ring3.py`: 0 punktów, w których zmiana obejmuje chunki rysowane, i 0 punktów z odchodzącym kaflem bliżej niż 1564 m.

**Paczka i skan.** `settings` 3495,72 kB → 3496,43 kB (gzip 1088,77 → 1089,08 kB; main 915bcfb6 zbudowany obok), `main` bez zmian (987,18 kB). Skan miasta 65 s (77 s w kroku 5, pod innym obciążeniem), bez nowych miejsc (4809 → 4809); orto 0, teren 0, pomosty 19 bez zmian; `tables:check` 67 tablic zgodnych; złote skróty bez zmian (`hashes:check`), test dwóch przebiegów Lublina zielony; `test:rerun sim core app persistence` 702 pliki, 5126 testów, 0 błędów.

**Wzorce i różnice.**
- Lazy Load i Virtual Proxy (PoEAA, GoF): jak w kroku 5, pełnomocnik współrzędnej. Różnica: tu pełnomocnik siedzi w rekwizycie sceny, a wysokość liczy ta sama funkcja co przy budowie (`placeProp`, `onPaving`), więc nie ma drugiej definicji położenia do pilnowania.
- Spatial Partition (Nystrom): komórki pasków 32 m bez zmian; zmienia się zasięg szukania chunków wokół komórki, który jest teraz maksimum z danych, a nie stałą reguły (`KERB_PARK_SIDE`).
- Unreal World Partition: element wielu komórek (parking) należy do każdej, którą przecina, jak w imporcie. Różnica: kolejność elementu w przebiegu liczona z geometrii i identyfikatora (`stripPlace`), a nie z pierwszej komórki, która go wpisała, więc nie trzeba wczytywać tamtej komórki.
- Pieczenie z testem równości: nie trzeba było; wysokości scen liczone leniwie są tymi samymi liczbami (sonda równości i `reach:equal`), więc nowej tablicy nie ma.

**Uwagi dla B3c6d3 i B3c8.**
- B3c6d3 (`prepare(at)`): na mapie pierwsze kafle bez zmian (żaden punkt mapy nie zmienia pierścienia); poza mapą, na zachód od Krakowskiego i na północ od mapy, 1 do 2 kafli mniej.
- B3c8 (zwalnianie kafli): nowe pamięci do unieważnienia: wysokość leniwa każdego rekwizytu sceny (`lazyHeight` i `lazyPlace` w `placedLater`, `koi-back.ts`, `district-kanal.ts`; pamięć w obiekcie rekwizytu), komórki pasków (`CELLS` w `crowd-kerb-parks.ts`), `stripsListed` (`perChunk`) i pudełka pasków (`STRIPS`, `WeakMap` po surowym parkingu); dalej `MAP_GAME_PROPS` i `SCENE_PROPS`. Wysokość rekwizytu zależy od terenu chunków pod nim (`groundReads`), więc unieważnienie idzie po wierszach `CONTENT_REACH` odwrotnie.
- Największe zasięgi treści chunka po kroku 6: auta 290 m od chunka (działka kafla, decyzja 4.12), bariery 220 m (teren drugim skokiem), miejsca tłumu i siedziska 150 m (wysokości aktorów i aktywności przy pierwszym odczycie listy).

#### Wykonanie (B3c6d3, 12.12)

Sesja gry działa nad częścią miasta: dostaje `MapTileStream` nad kaflami otwartymi wokół punktu (`openMapTiles(port, at)`), a nowa gra, wczytanie, pętla i metro czekają na kafle wokół siebie. Testy sesji startują tak w ośmiu punktach (niżej). W przeglądarce `boot.ts` otwiera jednak dalej wszystkie kafle (`openMapTiles(port)`) i podaje je strumieniowi, który wtedy nie ma czego ściągać. Przyczyna: smoke e2e nad kaflami wokół startu (`openMapTiles(port, MAP_BOOT_AT)`) stanął na etapie „Ulice wokół ciebie” z błędem strony „chunk nabrzeze-0-0: its tile is not loaded, passages read (map tile 9_0)”. Czytał go renderer: psy przy przejściach (`robodogs.ts`, `gateDogs`) przechodzą po wszystkich przejściach miasta (`PASSAGES`). Przełączenie rozruchu na `MAP_BOOT_AT` czeka na B3c6d3b. Podgląd mapy i galeria (`?lublin-preview`, `?props-gallery`) biorą całe miasto. Bez kafli (testy, narzędzia) sesja działa jak dotąd, nad całym miastem.

**Strumień kafli (`MapTileStream` w `tiles.ts`).** Nie ma własnego pierścienia. Brakujące kafle to `MapTileRegistry.wanted` i `TrafficRing.wanted` z treścią, czyli te same pierścienie, od których startuje `openMapTiles`. Dla wczytania dochodzą kafle rozdziałów śpiących z zapisu (`savedChunks`, niżej).
- `pump(at)`: raz na klatkę prosi o brakujące kafle wokół gracza (albo pasażera metra), najbliższe najpierw, każdy raz, bez czekania.
- `ready(at)`: pętla sesji robi krok tylko wtedy, gdy wszystko wokół punktu jest w pamięci. Inaczej trzyma krok i synchronizację rysowania (jak „block on slow streaming” w World Partition).
- `bring(at)`: nowa gra i wczytanie czekają za ekranem ładowania na etapie „Mapa” (`LoadingController.bringTiles`). Kafel, który nie przyszedł, ekran nazywa, z przyciskiem ponowienia i powrotu do menu.
- Bilet metra jedzie dopiero, gdy kafle wokół stacji docelowej są w pamięci, bo przejazd stawia gracza na peronie w tym samym kroku.
- Debug API ma `tilesAt(x, z)`. `teleport` z e2e czeka na nie, a `jump` nie musi, bo kafli nikt jeszcze nie zwalnia (B3c8).

**Rejestr i ruch.**
- `MapTileRegistry.wanted`: histereza trzyma kafel, który jest w pamięci w promieniu zdjęcia, ale nigdy nie dociąga nowego. Przedtem wiersze `CONTENT_REACH` kafli z promienia zdjęcia dociągały kafle: przy (2300; 240) po rozruchu `toEnter` chciał 0_0 i 0_-1, czyli strumień miałby własny, większy pierścień.
- `TrafficLayers.toEnter`: bez `whole`. Histereza całej trasy trzyma warstwy, które są w pamięci, ale nie wciąga nowych. Przy QUAY po rozruchu `toEnter` chciał 2_2.
- `holds(x, z)`: kafel chunka pod punktem i cały jego wiersz w pamięci. Czytają to HUD przestępstw (znacznik spoza kafli stoi na punkcie, o który pytano, `pointAnchor`, bez wysokości) i strony siatki GPS (strona nad chunkiem spoza kafli czeka). Wejścia metra maluje się do siatki tylko z chunków, których dotyka okno.
- `missingAt(x, z)` jako `LublinTables.missing` (k1639, k1640): pierwszy odczyt punktu leniwego (`lazyHeight`, `lazyPlace`, a przez nie `placedLater`, `onGround`, `facadeNeon`, `ground`) nad kaflem w pamięci rzuca błąd z nazwą kafla, gdy brakuje kafla z wiersza `CONTENT_REACH`. Nic się przy tym nie zapamiętuje. Nad kaflem spoza pamięci każdy odczyt treści i tak zatrzymuje duch. Punkty W-3 leżą nad chunkiem nabrzeża, ale ich wysokość idzie z pieczonego terenu W-3, więc ich ten strażnik nie zatrzymuje. Strażnik siedzi w pełnomocniku punktu, a nie w `groundY`, bo treść kafla legalnie czyta teren kafla z wiersza, którego własny wiersz nie jest w pamięci.
- `tilesOfChunks` i `toEnter(x, z, also)`: kafle chunków z wierszami.

**Wczytanie zapisu (`savedChunks`).** Śpiący z zapisu wraca przez szablon klucza (`placeOf`), który liczy swój chunk. Wczytanie przynosi więc najpierw kafle wszystkich chunków z miejscami kluczy zapisu, razem z ich wierszami. Zapis z długiej gry przyniesie więc prawie całe miasto (tyle co dziś). Śpiący zapisani bez liczenia chunka to B3c8.

**Zmierzone (sesja bez renderera, dysk).** Przed zmianą: rozruch otwierał 16 z 16 kafli w 68–95 ms (treść 3 023 473 B, warstwy ruchu 420 618 B, warstwa `map` 1 607 264 B zawsze). Po zmianie, `openMapTiles(at)`:

| punkt | treść | ruch | bajty treści | czas |
|---|---|---|---|---|
| START (rozruch po B3c6d3b) | 12 | 16 | 2 573 567 | 65 ms |
| Stare Miasto (560; −20) | 12 | 16 | 2 573 567 | 80 ms |
| Zamkowa (745,6; 170), Podzamcze (1076,65; 160,6) | 16 | 16 | 3 023 473 | 54–65 ms |
| (2300; 240) | 12 | 15 | 2 434 650 | 50 ms |
| NABRZEZE | 9 | 14 | 1 874 753 | 48 ms |
| QUAY | 4 | 13 | 449 906 | 29 ms |

`ready` trwa 0,08–0,19 ms. Kafle nabrzeża po rozruchu przy START (`bring`) przychodzą w 7–11 ms.

**Testy.**
- `import-over-ring.test.ts` (Z5): osiem punktów: START, Stare Miasto, kładka podzamcze-2-0, wiadukt Zamkowej, (2300; 240), NABRZEZE, most Mełgiewskiej nad Bystrzycą, QUAY. W każdym `openMapTiles(at)` daje `firstMapTiles`, a ruch `ring.wanted`, i strumień nie ma czego dodać. Nowa gra albo wczytanie zapisu przez sesję z kaflami, potem 60 kroków z klatkami: zero odczytów duchów, kafle to pierwsze plus kafle śpiących, świat (każda encja, jej części i położenie) równy grze nad całym miastem. Zapisy na trzech pomostach mają wysokość pomostu (`bridgeDeckAt`). Do tego trzy testy sesji nad kaflami wokół startu. Gracz przeniesiony na QUAY: krok stoi, dopóki kafle nie przyjdą, a potem gra idzie dalej bez odczytu ducha. Bilet metra z Placu Zamkowego do doków: przejazd zaczyna się dopiero po kaflach wokół stacji. Wczytanie z kaflem, który nie przychodzi: etap „Mapa”, nazwany kafel 9_0, ponowienie, świat równy miastu.
- `tile-registry.test.ts`: rozruch w punkcie nowej gry; w sześciu punktach strumień nie chce nic więcej i nie prosi o nic; `holds` wymaga całego wiersza (1_-1 w pamięci, ale bez 0_-1, przy (2300; 240)); `bring` z chunkiem śpiącego przynosi jego kafel z wierszem, nazywa kafel, który nie przyszedł, i bierze go przy ponowieniu.
- `tile-registry-scenes.test.ts` (k1639, k1640): neon KARAOKE w 2_0 bez 3_1 i pierwszy rekwizyt myjni w 1_-1 bez 2_0: odczyt `y` rzuca z nazwą kafla, dwa razy (nic nie zapamiętane), a po wejściu kafla punkt jest równy miastu.
- `loading-screen.test.tsx`: etap „Mapa”, nazwane kafle, ponowienie i menu.
- `gps-slices.test.ts`: wejścia metra malowane z chunka.

**Wzorce i różnice.**
- Unreal World Partition, źródło strumieniowania z zasięgiem wczytywania i „block on slow streaming”. Różnica: nic nie jest jeszcze zwalniane (B3c8), a kafel przychodzi w całości z kaflami, które czyta jego treść, a nie warstwami danych.
- Teleport w World Partition czeka na strumieniowanie u celu. Tak robi bilet metra i `tilesAt` w debug API.
- Spatial Partition (Nystrom): kafel chunka po indeksie, `holds` po granicach chunków.
- Lazy Load i Virtual Proxy (PoEAA, GoF): wysokość punktu przy pierwszym odczycie, nigdy z brakującego kafla.
- Fail Fast (Shore): odczyt bez kafla rzuca z nazwą kafla, a ekran ładowania ją pokazuje.

**Zostaje na B3c6d3b.**
- Czytelnicy renderera spoza kafli wokół gracza, potem rozruch `openMapTiles(port, MAP_BOOT_AT)` w `boot.ts` i smoke e2e nad nim. Znaleziony: `gateDogs` (`robodogs.ts`, wszystkie `PASSAGES`, a w bloku 256 m filtr po miejscu psa). Do sprawdzenia, bo czytają listy całego miasta: `pavilionsIn` i `planPavilionSigns` (`METRO_ENTRANCES`, wejścia stacji na nabrzeżu liczą teren), `site-signs` i `site-drones` (`LUBLIN_CONSTRUCTION_SITES`), `patrol-world` (`WORLD_SCENERY`, gdy nie ma świata z pierścieni) i `shop-geometry` (`ALL_SHOP_BUILDS`). Potrzebny jest test renderera nad kaflami wokół startu (moduły mapcity nad rejestrem z duchami, jak `import-over-ring.test.ts` w app).
- Test planera dronów (engine) przez 60 klatek nad kaflami wokół gracza bez odczytu ducha.
- Błąd samego rozruchu: gdy `openMapTiles` w `boot.ts` nie dostanie kafla, strona jest pusta jak na main. Ekran z nazwą kafla jest dopiero od etapu „Mapa”.
- Wczytanie zapisu bez kafli śpiących (B3c8).

#### Wykonanie (B3c6d3b, 12.12)

Rozruch w przeglądarce otwiera kafle wokół startu: `boot.ts` woła `openMapTiles(port, MAP_BOOT_AT)` (12 z 16 kafli treści), a resztę dociąga `MapTileStream`. Wczytanie zapisu w innym miejscu przynosi kafle wokół zapisu za etapem „Mapa” ekranu ładowania (B3c6d3). Nic się nie zwalnia (B3c8), więc kafle wokół startu zostają w pamięci także po wczytaniu zapisu na nabrzeżu. Podgląd mapy i galeria dalej biorą całe miasto.

**Czytelnicy renderera.** Sonda: sesja gry z `BabylonRenderer` na `NullEngine` z modelami z dysku nad kaflami wokół startu. Odtworzyła błąd ze smoke'a („chunk nabrzeze-0-0: its tile is not loaded, passages read (map tile 9_0)”) w 20 s. Po poprawce przechodzi 120 klatek bez odczytu ducha, z planerem dronów i patroli (jakość medium). Ta sonda z modelami trwa ok. 40 s, więc nie trafiła do testów; w repo są testy czytelników niżej. Z listy B3c6d3 czytał duchy tylko jeden czytelnik:
- `gateDogs` (`robodogs.ts`) czytał wszystkie przejścia miasta. Teraz blok mebli bierze `gateDogsIn(bounds)`: przejścia chunków w zasięgu `DOG_REACH` od bloku, których treść jest w pamięci (`mapChunkHeld`: kafel chunka i cały jego wiersz `CONTENT_REACH`, `LublinTables.holdsChunk`). Ręczne bramy idą po chunku pod wylotem `from`, w kolejności `PASSAGES`. Pies każdego przejścia liczy się raz, przy pierwszym pytaniu bloku.
- `DOG_REACH` = 31 m, przypięty do mapy testem (najdalszy pies leży 30,56 m od chunka swojego przejścia). Krótszy zasięg gubi psa bloku, dłuższy czyta chunki, których żaden pies nie potrzebuje.
- `StreetProps.flush` przebudowuje blok, gdy wszedł kafel, który zmienia zbiór chunków jego psów (licznik `mapTilesEntered`, `LublinTables.entered`). Dzięki temu nad kaflami w pamięci blok ma psy, które daje mu całe miasto.
- `siteDroneLanes` bierze tylko budowy, których brama i środek wykopu leżą nad chunkami w pamięci (pas czyta grunt na obu końcach). Drony planują się od nowa ze zmianą pierścieni, więc pas budowy przychodzi razem z jej kaflami. Przy starcie nic to nie zmienia. Pomaga dopiero, gdy kafle Krakowskiego nie są w pamięci (sonda przy nabrzeżu czytała `krakowskie-1-0.streets`).
- Sprawdzone sondą nad kaflami wokół startu i wokół nabrzeża, bez zmian w kodzie: `pavilionsIn` i `planPavilionSigns` (wejścia metra z terenem pieczonym), `siteBoardSpots`, `shop-geometry` (moduł się ładuje i nie czyta duchów) oraz `planSiteSigns` (komórka czyta grunt tylko swoich elementów). `patrol-world` (`cityPatrolWorld`) czyta tylko skan, a gra planuje patrole z pierścieni (`LanePlanner`).

**U1 (v1643): kafel, który w grze nie przychodzi.** `pump` prosi o niego ponownie dopiero po odstępie, który rośnie: `TILE_RETRY_FRAMES` (30 klatek) i dwa razy dłużej po każdej porażce z rzędu, czyli 30, 60 i 120 klatek. Po `TILE_RETRY_LIMIT` (4) porażkach przestaje prosić sam i podaje kafel w `stuck(at)`. Pętla przechodzi wtedy na ekran ładowania z nazwą kafla, ponowieniem i wyjściem do menu (`LoadingController.stall`). Ponowienie (`bring`) prosi od razu, bez odstępu, bo prosi gracz. Odstęp liczą klatki `pump`, nie zegar: sim nie czyta czasu, tak samo liczy etapy ekran ładowania (`start-prep.ts`). Przedtem: 30 żądań w 30 klatkach i gra stojąca bez słowa. Teraz: 4 żądania w ok. 3,5 s, potem komunikat. Nie obsłużone: żądanie, które wisi bez odpowiedzi. Kafel jest wtedy „w drodze” i gra trzyma się bez komunikatu, dopóki `fetch` przeglądarki nie zgłosi błędu sieci.

**U2 (v1643).** Gdy wszystkie kafle i warstwy ruchu są w pamięci, `ready`, `missing` i `pump` kończą od razu, bez liczenia pierścieni. Zostaje 16 sprawdzeń zbioru zamiast `wanted` i `toEnter` w każdej klatce.

**U3 (v1643).** W `loading-screen.tsx` wraca twarda spacja przy pustym etapie.

**Zmierzone w przeglądarce** (Playwright i SwiftShader na tej samej maszynie, obciążenie 3–39; ten sam build, z rozruchem z `origin/main` jako „przed”; sonda `zz-b3c6d3b-metrics.spec.ts`, nie w repo):
- Kafle treści w pamięci po rozruchu przy START: 16 → 12. Po przeniesieniu na NABRZEZE i na QUAY (tyle samo kafli co przy wczytaniu zapisu tam): 16 → 16, bo kafle startu zostają.
- Od wejścia na stronę do ekranu tytułowego: 48,5 s → 32,4 i 39,1 s.
- Od kliknięcia „New Game” do gry: 66,0 s → 63,3 i 68,6 s, w tym od „Start” do gry 10,1 s → 9,9 i 11,2 s. Różnica mieści się w szumie obciążenia: start czeka na te same chunki wokół gracza na etapie „Ulice wokół ciebie”.
- Przeniesienie na NABRZEZE: 4,9 s → 8,6 i 9,4 s, bo przychodzą 4 kafle nabrzeża (przedtem były w pamięci). Na QUAY: 3,1 s → 2,5 i 3,1 s.
- W punkcie startu bez zmian: wywołania rysowania 204, aktywne siatki 90, trójkąty 6 875 890, siatki 415.
- Sterta JS (`performance.memory`, w Chromium zaokrąglana): 2,06 GB → 1,53 i 1,62 GB.
- `npr-perf.spec.ts`: 14 z 14 zielonych, migawka równa. Paczka: `index` (rozruch) 13,66 → 13,69 kB, `main` i `settings` bez zmian.

**Testy.**
- `ccby-street.test.ts`: `DOG_REACH` przypięty do mapy, `gateDogsIn` każdego bloku z psem równy psom całego miasta w nim. Blok Podzamcza bez psów chunków spoza pamięci, a po wejściu kafla wypieczony ponownie z liczbą wierzchołków równą całemu miastu.
- `renderer-tiles.test.ts`: przy kaflach nabrzeża blok Bramy Krakowskiej i budowy Krakowskiego nie czytają duchów, a po wejściu kafli dają to co całe miasto.
- `import-over-ring.test.ts` (U1): port, który nie oddaje 9_0, gracz na QUAY, 470 klatek. Wynik: 4 żądania w odstępach 30, 60 i 120 klatek, ekran ładowania z 9_0, zero odczytów duchów, wyjście do tytułu.
- `tile-registry.test.ts` (U2): przy całym mieście `ready`, `missing`, `stuck` i `pump` nie czytają pierścieni i o nic nie proszą. `holdsChunk` wymaga całego wiersza, a `entered` rośnie z każdym kaflem.

**Wzorce i różnice.**
- Unreal World Partition: źródło strumieniowania, „block on slow streaming”, komunikat i ponowienie przy komórce, która nie przychodzi. Różnica: komunikat przychodzi po limicie ponowień, nie po czasie, i stawia ekran ładowania zamiast nakładki w grze.
- Observer (GoF): czytelnicy renderera dowiadują się o wejściu kafla z licznika w tablicach (`mapTilesEntered`), który odpytują przy `flush`, jak wersja napisów budów i hologramu fary w `MapCity`. Nie ma subskrypcji, bo `RenderPort` się nie zmienia.
- Spatial Partition (Nystrom): psy bloku z chunków w zasięgu jego granic (`MAP_REACH.near`).
- Retry with Exponential Backoff (AWS Architecture Blog, Google SRE „Handling Overload”) z limitem prób. Różnica: odstęp liczony w klatkach, bez losowego rozrzutu (jitter), bo prosi jeden klient o jeden plik.
- Fail Fast (Shore): kafel nazwany na ekranie zamiast gry stojącej bez słowa.

**Zostaje.**
- B3c7: strona GPS jako źródło ładowania (bez zmian wobec uwag B3c6d3); zrobione niżej, „Wykonanie (B3c7)”.
- B3c8:
  - wiszące żądanie kafla bez limitu czasu;
  - czytelnicy renderera przy rozruchu poza startem: przy kaflach samego nabrzeża `planSiteSigns` z pudełkiem całego miasta czyta Krakowskie, ale gra pyta tylko o komórki;
  - `DOGS` i `held` bloku do unieważnienia przy zwalnianiu kafla.
- Błąd samego rozruchu: gdy `openMapTiles` w `boot.ts` nie dostanie kafla startu, strona dalej jest pusta (jak na main).

#### Wykonanie (B3c7, 12.12)

Strona siatki marszu GPS jest źródłem ładowania kafli. Do B3c6d3b strona, której chunk nie był w pamięci, zostawała zablokowana i niepomalowana, więc trasa nad częścią miasta mogła być inna niż nad całym. Teraz krok wyszukiwania czeka na kafel. Kod: `gps/walk-paint.ts` (`lacks`, `windowSolids`), `gps/walk-pages.ts` (`pagedWalkGrid` z `WalkTiles`, `heldWalkGrid`), `gps/route.ts` (`WAIT`, `AREAS`), `gps/gps-tracker.ts`, `controllers/gps-controller.ts` (`walkTiles`), `controllers/hud-sync.ts` (app). Sim i core bez zmian, a sesja prosi o kafle istniejącym `SessionTiles.bring` z listą chunków (`tilesOfChunks`).

**Jak działa.**
- **Strona czeka.** Przed malowaniem `lacks` podaje chunki, których kafle malowanie przeczyta, a które nie są w pamięci. Najpierw idą chunki mapy w `PAINT_REACH` od strony (`holds` środka chunka: kafel z całym wierszem `CONTENT_REACH`). Gdy one są, sprawdza grunt pod środkiem każdej części bryły sięgającej strony, punkt po punkcie (G-1262). Podaje wtedy chunki pod tym punktem albo nic, gdy pod punktem nie ma chunka (tak jak strażnik `LublinTables.missing`). Strona z brakami woła `bring` z tymi chunkami i z punktem gracza i zostaje niepomalowana. `need` zwraca `wait`, a po przyjściu kafli maluje ją kolejne `need`. Gdy kafel nie przyjdzie, `need` zwraca raz `failed`, wyszukiwanie kończy się bez trasy, a następne szukanie (po 4 m marszu albo po zmianie celu) prosi znowu.
- **Grunt części tylko przy stronie.** Części brył (`Prism`) liczą się per chunk bez gruntu, a grunt pod środkiem części (`standing`) czyta się dopiero wtedy, gdy część sięga malowanej strony. Wcześniej `solidParts` czytało grunt wszystkich części chunka przy pierwszej stronie. Tak powstał G-1262: część chunka z pierścienia miała środek (459,2; −15,1) nad kaflem 2_1. Zapisy w komórkach są te same, bo malowanie i tak brało tylko części sięgające strony (`TOUCH`).
- **Kroki czekają.** `RouteSteps` ma pauzę `WAIT`: krok, którego strona czeka, kończy plasterek klatki. `nearestOpen`, A* i linia wygładzania pytają o tę samą komórkę w następnej klatce, a A* sprawdza przed tym, czy inne wyszukiwanie nie zabrało mu buforów. `finish` (narzędzia i testy nad całym miastem) rzuca błąd przy `WAIT`.
- **Obszary z zalewów (G-1117).** Wyszukiwanie, które nie znalazło drogi i opróżniło kolejkę, zamknęło wszystkie komórki osiągalne ze startu. Dostają one wspólną etykietę (`AREAS`, siatka stronami). Sąsiedztwo A* jest symetryczne, także warunek przekątnej, więc etykieta to cała spójna składowa. Pomalowane komórki się nie zmieniają, więc etykieta zostaje prawdziwa. Wyszukiwanie z jednym końcem w obszarze z etykietą, a drugim poza nim, kończy się bez trasy, tak jak skończyłby się zalew. Zalew ucięty limitem `MAX_EXPANDED` i siatka malowana w całości (testy zmieniają ją między wyszukiwaniami) etykiet nie dostają.
- **Plasterek raz na klatkę (uwaga 3 #1391).** Wyszukiwanie z zegarem rusza tylko wywołanie z `HudSync.frame` (`work`). `HudSync.sync` z oczekiwania, postępów i menu postaci pokazuje to, co już znaleziono. Bez zegara wyszukiwanie kończy się w wywołaniu, jak dotąd.

**Zmierzone** (node, sonda `zz-b3c7-probe` poza repo, kafle z dysku przez `diskPort`; przed = kod GPS z `origin/main` 349c259a):
- Marsz 40 m ze startu w stronę doków, krok co 1 m, bez zegara, 3 przebiegi: przed 9 zalewów (co ok. 4,6 m), klatki po pierwszej najdłużej 73–109 ms, razem 495–543 ms; po 1 zalewie, klatki po pierwszej najdłużej 0,1 ms, razem 0 ms. Pierwsza klatka (zalew strony startu, ok. 66 stron) 484–556 → 494–802 ms, w grze rozłożona plasterkami.
- Pierwsza trasa nad kaflami wokół startu (12 z 16 kafli), po trasie nowej gry. Do doków: przed 14 ms i 0 kafli (strona celu była zablokowana, a cała mapa też nie daje trasy), po 538 ms i 4 kafle (9_0, 10_0, 9_1, 10_1: strona celu do przyciągnięcia komórki i jej wiersze). Na daleki róg Podzamcza, dziedziniec zamku i róg południowo-zachodni: 0 kafli przed i po, trasy równe trasom gry nad całym miastem. Hipoteza briefu potwierdzona tylko na dzisiejszej mapie: zalew strony startu mieści się w kaflach wokół startu, więc dochodzą tylko kafle celu. Przy większej mapie zalew strony bez drogi dociągnąłby całą stronę. Na to przychodzą etykiety liczone przy imporcie (niżej).
- Wczytanie nad QUAY ze zleceniem przy każdym z 13 miejsc: przed `koi_back` zostaje na ekranie ładowania z `failed ["2_1"]`. Po zmianie każde przechodzi do gry bez odczytu ducha. QUAY (2800; 400) leży 100 m za wschodnią krawędzią siatki GPS (x ≤ 2700, k1657), więc 13 tras jest null przed wyszukiwaniem i ten przypadek dowodzi tylko braku błędu. Na main błąd szedł z przyciągania celu, które na gałęzi kończy się wcześniej, bo start nie ma otwartej komórki. Trasy niepuste (runda 2): wczytanie na Nabrzeżu (2450; 180) z każdym z 13 zleceń, z czego 4 po tej stronie luki T-022 mają trasę równą trasie gry nad całym miastem. Kafle tego obszaru są w pierścieniu Nabrzeża, więc ten przypadek przechodzi też na main. Dociąganie kafli trasy niepustej pokazuje trasa ze startu na róg Podzamcza (1100; 770) w `GpsController` nad kaflami otwartymi przy QUAY: strony dociągają kafle startu i trasy, a trasa jest równa trasie nad całym miastem. Ten przypadek pada z kodem GPS z main i z `bring`, które nic nie dociąga. W `import-over-ring` wczytanie nad QUAY dociąga dla trasy kafle 2_1 i 3_1.
- `pnpm tiles:measure --ref origin/main`: rozruch i 60 kroków w 6 punktach bez zmian (kafle treści, ruchu i dociągnięte), czasy w szumie. `pnpm reach:equal origin/main`: równe. `pnpm ring:edge origin/main`: 0 braków, pierścień ten sam.

**Testy.**
- `gps-tiles-session.test.ts`: wczytanie nad QUAY i na Nabrzeżu przy każdym z 13 zleceń (koi_back nad QUAY pada bez zmiany, 4 trasy z Nabrzeża niepuste); trasa ze startu na róg Podzamcza nad kaflami QUAY, której strony dociągają kafle (pada bez zmiany i bez dociągania); `lacks` dla chunka bez treści i dla środka części (G-1262); strona, której kafle nie przyszły (najpierw `WAIT`, potem trasa null, przy następnym szukaniu nowe żądanie i trasa równa całości); plasterek tylko w klatce sesji z zegarem (pada bez zmiany).
- `gps-areas.test.ts`: marsz 40 m do doków z jednym zalewem (bez zmiany 9); trasy po zalewie równe całości po obu stronach luki T-022; zalew ucięty limitem bez etykiety (siatka 1000 × 1000); siatka malowana w całości bez etykiety.
- `import-over-ring.test.ts`: kafle w pamięci po rozruchu to te wokół punktu, kafle śpiących i kafle, o które prosiły strony GPS (`noteBrings`).

**Sondy mutacyjne:** 8, wszystkie czerwone: `lacks` bez strażnika punktu, `lacks` bez strażnika chunków, etykieta po zalewie uciętym limitem, etykiety siatki malowanej w całości, plasterek w każdej synchronizacji HUD, bez sprawdzenia obszaru przed A*, kafel, który nie przyszedł, wzięty za przybyły, porażka bez ponownego pytania (`failed` nie gaśnie). Do tego kod GPS z `origin/main`: padają marsz (9 zalewów), koi_back i plasterek w klatce. Strażnik punktu nie ma dziś przypadku w mapie, bo część sięgająca strony ma środek w chunku w `PAINT_REACH`, a ten jest już w pamięci. Pilnuje go test `lacks`. G-1262 zamyka w praktyce czytanie gruntu tylko przy stronie.

**Wzorce i różnice.**
- Lazy Load (Fowler) z obsługą braku strony jak stronicowanie na żądanie w pamięci wirtualnej (demand paging): strona to brak, który obsługuje port kafli asynchronicznie, a czytelnik (wyszukiwanie) czeka. Różnica: zamiast wątku zatrzymanego przy braku generator oddaje `WAIT` i wraca w następnej klatce.
- Spatial Partition (Nystrom) i źródło strumieniowania Unreal World Partition: strona prosi o kafle swoich chunków, jak źródło strumieniowania o komórki. Różnica: źródło ma kształt trasy, nie koła, i nie trzyma kafli (histereza `wanted` zostaje bez zmian, a zwalnianie to B3c8).
- Connected component labeling (Rosenfeld i Pfaltz, 1966), liczone leniwie z zalewów zamiast przebiegu po całej siatce przy imporcie: obszar dostaje etykietę dopiero wtedy, gdy wyszukiwanie bez drogi go zaleje. Daje to tę samą odpowiedź „nie ma drogi” od drugiego razu, bez zmiany plików kafli. Pierwszy zalew zostaje i może dociągnąć kafle całej strony.
- Time Slicing (Update Method, Nystrom): plasterek raz na klatkę renderera, jak w `LanePlanner`.

**Zostaje.**
- B3c7b: etykiety spójnych obszarów liczone przy imporcie (indeks per strona: etykiety komórek strony i ich obszary w całym mieście), żeby pierwszy zalew do celu bez drogi nie dociągał całej części mapy po stronie startu (cel w części mapy za luką T-022) przy większej mapie. Zmienia pliki mapy, więc potrzebny jest wypiek (`pnpm map:bake`, `tables:check`), port albo nowa warstwa i przegląd kuratora. To podwaja zakres, dlatego idzie osobnym krokiem (warunek briefu). Etykiety z importu wejdą do `AREAS` jako wartości startowe.
- Przy wczytaniu nad QUAY dociągnięty kafel w pasie histerezy (między `MAP_TILE_DRAW_RADIUS` a `MAP_TILE_DRAW_UNLOAD_RADIUS`) staje się „wanted”, razem z warstwą ruchu. Dopóki warstwa nie przyjdzie, `ready` jest fałszywe i gra może stanąć na klatkę lub dwie. W sondzie i testach nie było to widoczne. Do sprawdzenia w przeglądarce przy B3c8.
- Warunki kuratora (k1657) na B3c8: zwolnienie kafla, który czyta strona GPS (pomalowana albo czekająca), wymaga ponownego `lacks` dla tej strony. Bez tego wraca G-1262: strona czyta grunt nad kaflem spoza pamięci.
- Warunki kuratora (k1657) na B3c7b:
  - etykieta z importu równa etykiecie z zalewu (test na wszystkich obszarach);
  - `tables:check` przy każdej zmianie chodników, budynków, wody, płotów i PADS;
  - przegląd kuratora z liczbą i obrysem obszarów. Dziś siatka ma dwa główne obszary: zachód x −200..1122 oraz Nabrzeże x 2300..2700, z 60..482, jeden obszar na obu brzegach Bystrzycy przez mosty Mełgiewskiej i Lutosławskiego (T-022).
- B3c8 bez zmian wobec planu poza warunkiem wyżej (podział na B3c8a–d w tabeli planu, B3c8a niżej).

#### Wykonanie (B3c8a, 12.12)

Kafel może wyjść z pamięci. Rejestr ma `leave`, strumień zwalnia `toLeave` w `pump`, gdy dostanie opcję `release`, a `perChunk` puszcza pamięć chunków, których treści rejestr już nie trzyma. Gra jeszcze nie włącza zwalniania (`boot.ts` bez zmian). Najpierw czytelnicy spoza pierścienia muszą trzymać swoje kafle, a pamięci nazwane i renderer muszą je puszczać (B3c8b–d). Pakiet na start to sim: tam są rejestr, strumień i ogólna pamięć per chunk, a zmiana nie rusza reguł, zapisu, renderera ani UI. Kod: `lublin/tile-registry.ts`, `lublin/tiles.ts`, `lublin/tile-slot.ts`, `lublin/chunk-reach.ts` (sim).

**Jak działa.**
- **Wyjście kafla (`leave`).** Chunk kafla spoza startu jest duchem (proxy jak dotąd): `leave` usuwa z jego celu klucze treści, więc każdy odczyt poza id, dzielnicą i granicami znowu rzuca błąd z nazwą kafla. Chunk kafla obecnego od startu zostaje zwykłym obiektem, tak samo szybkim jak na main. `leave` zamienia każdy klucz treści znany w mieście (`contentKeys`, także klucz, którego ten chunk nie ma, np. `canopies`) na getter, który rzuca ten sam błąd. Odczyt, rozwinięcie i `JSON.stringify` padają jak u ducha. `in` i `Object.keys` odpowiadają, inaczej niż u ducha. Powrót kafla wstawia nową treść jako zwykłe dane. Wiersze mebli kafla wychodzą z tablicy, licznik `LublinTables.left` rośnie. Całe miasto od startu nie zwalnia nic (`letsGo`; `leave` rzuca).
- **Strumień (`release`, `hold`).** `pump` z opcją `release` najpierw zwalnia `toLeave` wokół punktu. Pomija przy tym kafle z dzierżawą (`hold(ids)` zwraca funkcję zwolnienia, licznik odwołań per kafel, drugie wywołanie nic nie robi) i kafle chunków punktu (`at.chunks`, jak w `bring`). Dzierżawy wezmą w B3c8d strony GPS do pomalowania (warunek k1657 i pętla v1657: kafle dociągnięte dla strony daleko od gracza wyszłyby przy następnym `pump` przed malowaniem), śpiący przy wczytaniu i kafle stacji metra. Warstwy ruchu zostają w pamięci (B3c8b).
- **Pamięć per chunk (`perChunk`).** Przy każdym wywołaniu porównuje licznik `left` z ostatnio widzianym. Gdy urósł, usuwa wpisy chunków, których treść nie jest już trzymana (`holdsChunk`: kafel z całym wierszem `CONTENT_REACH`). Wpis chunka kafla trzymanego, który czytał kafel wychodzący, też wychodzi, bo jego wiersz jest wtedy niepełny. Chunk po powrocie liczy się od nowa, z tą samą wartością (nowy obiekt). Licznik bierze się z tablic przy pierwszym wywołaniu, więc trafienie nie czyta slotu na `globalThis`. Liczenie, które rzuci, niczego nie zapamiętuje (przegląd „gotowe dopiero po udanym liczeniu”: tak było już na main).

**Zmierzone** (node, kafle z dysku):
- Pamięć: gra w drodze start, wschód nabrzeża po 30 krokach. Bez zwalniania 16 kafli treści i sterta 254,8–255,0 MB, ze zwalnianiem 4 kafle i 249,4 MB, czyli 5,5 MB mniej, po 3 przebiegi w osobnych procesach. Sterta zawiera całe miasto z setupu testów. W przeglądarce nie ma tej kopii, więc udział zysku będzie większy. Zysk jest mały, bo pamięci nazwane (teren per chunk, `LOT_*`, `CHUNK_CARS` i inne, B3c8b) dalej trzymają obiekty treści.
- Czas (A/B w jednym drzewie, `pnpm tiles:measure --points START,PODZAMCZE,STARE_MIASTO`, 3 przebiegi na wersję naprzemiennie, mediany main → B3c8a): sesja START 2044 → 2122 ms, PODZAMCZE 2520 → 2713, STARE_MIASTO 2338 → 2346; kroki 723 → 777, 299 → 287, 719 → 625. Wszystko w szumie: `tiles:measure --ref HEAD` (to samo drzewo dwa razy) różni się do 30%. Pierwsza wersja z proxy dla każdego chunka części miasta dawała w `tiles:measure --ref origin/main` sesję wolniejszą o 7–31% i stąd zwykłe obiekty dla chunków od startu.
- `pnpm reach:equal origin/main`: równe. `pnpm ring:edge origin/main`: 0 braków, pierścień ten sam. `pnpm tiles:measure --ref origin/main`: kafle treści, ruchu i dociągnięte jak na main, 0 odczytów duchów.

**Testy.**
- `tile-leave.test.ts` (sim): kafel spoza startu wychodzi i wraca (duchy, wiersze mebli, licznik, te same obiekty, tablice równe miastu); chunk od startu po wyjściu rzuca przy odczycie, rozwinięciu i `JSON.stringify` (także klucz, którego nie ma), a po powrocie jest równy miastu; całe miasto nie zwalnia nic; `perChunk` puszcza chunk kafla, który wyszedł, zostawia chunk trzymany i liczy go znowu po powrocie; strumień zwalnia tylko z `release` i przynosi kafle z powrotem; dzierżawy z licznikiem i kafle chunków punktu.
- `tiles-leave-session.test.ts` (app): nowa gra nad kaflami wokół startu ze zwalnianiem, po 30 kroków na starcie, na wschodzie nabrzeża i znowu na starcie. Ziarna 41, 7 i 2026. Po każdym odcinku stan zapisu (`stateHash`) i świat (byty, części, położenia, czyli także tłum i ruch) są równe grze nad całym miastem, bez odczytu ducha. Na nabrzeżu w pamięci są tylko kafle nabrzeża, a na starcie znowu kafle startu. Równe stany znaczą też, że po `ready` żaden krok nie stał (postój z v1657 nie wystąpił w tej drodze). Test ma progi równości, nie liczbowe, więc trzy ziarna to trzy przypadki, nie mediana.
- `tile-registry.test.ts`, `map-tiles-fetch.test.ts`: tablice z licznikiem `left`.

**Sondy mutacyjne.** `toLeave` trzymające tylko kafel pod graczem: test sesji czerwony (wysokość punktu nad kaflem, który wyszedł). `perChunk`, który po wyjściu kafla oddaje puste listy: test sesji czerwony (świat inny), a sam `stateHash` zielony, dlatego test porównuje też świat. Treść wracającego kafla bez parkingów (`carParks: []`) i `perChunk` bez czyszczenia: zielone. Pamięci nad `perChunk` (`CHUNK_CARS`, `LOT_*`, teren) nie liczą się dziś od nowa po powrocie, a wartości bez czyszczenia są te same. Te przypadki obejmie B3c8b, gdy te pamięci zaczną się czyścić.

**Wzorce i różnice.**
- Strumieniowanie poziomów z licznikiem odwołań (menedżer zasobów z uchwytami, jak w Unreal World Partition, gdzie referencja trzyma komórkę w pamięci, i Unity Addressables z `Release`): kafel wychodzi, gdy żadne źródło go nie chce i nikt nie trzyma dzierżawy. Różnice: źródło jest jedno (gracz) z histerezą zamiast zestawu źródeł, kafel wychodzi w całości, a nie warstwami, a dzierżawa jest jawna (`hold`), nie liczona z referencji obiektów.
- Lazy Load i ghost (Fowler, PoEAA): chunk po wyjściu wraca do stanu ducha. Różnica: chunk od startu nie jest proxy, tylko zwykłym obiektem z getterami rzucającymi błąd (szybkość odczytu jak na main).
- Unieważnianie pamięci podręcznej przez licznik wersji (Observer przez odpytywanie, jak `entered` u czytelników renderera): `perChunk` porównuje licznik `left`, nie subskrybuje zdarzeń.

**Zostaje** (podział w tabeli planu: B3c8b–d):
- B3c8b: pamięci nazwane z listy B3c8 i z uwag kroków B3c6 (teren per chunk, rekordy leniwe po id chunka, leniwe punkty, `CHUNK_CARS`, `LOT_*`, `DOGS`), warstwy ruchu, śpiący bez liczenia chunka, warunki v1635 (`BARRIER_CUTS`, linie barier przez granicę chunka dokładnie raz po powrocie kafla, T-251 bez zmian). Po nich test sesji obejmie też sondę `carParks: []`.
- B3c8c: pamięci renderera.
- B3c8d: `release` w grze z dzierżawami (k1657, v1657), `crimeInReach` (#1650), postój w pasie histerezy sprawdzony w przeglądarce, wiszące żądanie bez limitu czasu, pomiar pamięci w przeglądarce.

#### Wykonanie (B3c8b1, 12.12)

Pamięci treści z listy b1 puszczają to, co zrobiły z kafla, gdy kafel wychodzi, a po powrocie liczą to od nowa z treści, która przyszła. Gra dalej nie włącza zwalniania (B3c8d). Kod: `lublin/tile-slot.ts`, `lublin/tile-registry.ts`, `lublin/tile-memo.ts` (nowy), `lublin/chunk-reach.ts`, `lazy.ts`, teren (`lublin/terrain.ts`, `lublin/chunk-terrain.ts`), pomosty (`lublin/decks.ts`), meble (`lublin/index.ts`), komórki (`lublin/surfaces.ts`, `crowd-kerb-parks.ts`, `kept-ways.ts`, `parked-street-rules.ts`), auta (`parked-cars.ts`), `world-map.ts` (sim) oraz `controllers/hud-sync.ts` (app).

**Jak działa.**
- **Jedno sprawdzenie (`tilesLeftCheck`).** Każda pamięć woła je przed użyciem. Czyta tablice ze slotu i ich licznik `left` przy każdym wywołaniu, więc pamięć zrobiona pod jednymi tablicami widzi wyjście kafla pod innymi (warunek v1663: `perChunk` wiązał licznik z tablicami pierwszego wywołania). Gdy licznik urósł, pamięć dostaje funkcję „to, co zrobiłaś z treści chunka, jest dalej jego treścią” i puszcza resztę. Pod innymi tablicami puszcza wszystko.
- **Treść bez przerwy (`keptSince`).** Sam `holdsChunk` nie wystarcza: kafel, który wyszedł i wrócił między dwoma użyciami pamięci, jest znowu trzymany, a pamięć ma treść sprzed wyjścia. Rejestr pamięta przy każdym kaflu licznik `left` z chwili jego ostatniego wyjścia. `keptSince(id, n)` daje prawdę, gdy chunk jest trzymany, a ani jego kafel, ani kafel z jego wiersza `CONTENT_REACH` nie wyszedł po `n`.
- **Pamięć z zależnościami (`TileMemo`).** Wartość komórki, działki albo chunka po id leży razem z chunkami, z których powstała (te, których treść czytała; resztę pokrywają ich wiersze `CONTENT_REACH`). Wychodzi, gdy któryś z nich nie przechodzi `keptSince`. Wzorzec: pamięć z plikiem zależności (depfile Make/Ninja), jak `CONTENT_REACH`.
- **Rekordy po id chunka.** `lazyMap`, `lazyListedRecord` i `lazyRecord` z `byChunk` puszczają wartość chunka (i całe wyliczenie mapy), `lazyHeld` to `lazy` jednego chunka. Pamięci po obiektach kafla (`DeckGround`: biegi i kawałki pomostów) są w `WeakMap`, bo kafel po powrocie daje nowe obiekty.
- **Objęte:** `perChunk`, teren (`chunkTerrain`, `SHAPED_TERRAIN`), pomosty (`BRIDGE_DECKS`, `GROUND_DECKS`, komórki `AROUND` w `DeckGround`), `LUBLIN_STREET_PROPS`, komórki nawierzchni, pasków przy krawężniku, dróg zostawionych i dróg aut (`ROADS`), auta (`LOT_STAGES`, `LOT_CARS`, `CHUNK_CARS`), pola `props`, `street`, `terrain` i `decks` w `WORLD_CHUNKS`, budynki mapy i widoki per chunk w `world-map.ts`. Pamięć komórek chunków (`chunksNearPoint`) i działki (`LOTS_NEAR`) trzymają tylko granice z indeksu, nie treść, więc zostają.
- **Minimapa (app).** HUD liczy wysokość gracza nad gruntem co klatkę, także gdy obraz stoi, bo kafle wokół gracza jeszcze nie przyszły (skok przed kaflami). Na B3c8a ten odczyt trafiał w teren zapamiętany sprzed wyjścia kafla; po zmianie rzucał w teście sesji (noga powrotu na start). Nad punktem bez treści w pamięci (`SessionTiles.holds`) wysokość jest nieznana i minimapa nie pokazuje poziomu.

**Zmierzone** (node, kafle z dysku):
- Pamięć: gra nad kaflami wokół startu, 30 kroków na starcie i 30 na wschodzie nabrzeża, sterta po gc, osobny proces na przebieg, 2 przebiegi na wariant (te same wyniki co do 0,1 MB). Bez zwalniania 16 kafli treści i 243,5–243,7 MB na main i w b1. Ze zwalnianiem 4 kafle: main (B3c8a) 234,5–234,6 MB, b1 231,3 MB. Zwalnianie oddaje więc 12,3 MB zamiast 9,0 MB. Sterta zawiera całe miasto z setupu testów; reszta treści kafla zostaje w pamięciach b2 i b3 (bariery, tłum, meble świata, katalog strumienia, `GroundField`, ruch) i w rendererze (B3c8c).
- Czas (`pnpm tiles:measure --ref origin/main`, jeden przebieg na drzewo): sesja START 1634 → 1732 ms, QUAY 1264 → 1245, KRAKOWSKIE 1768 → 2009, STARE_MIASTO 1784 → 1813, PODZAMCZE 2188 → 2253, NABRZEZE 1707 → 1742; kroki 530 → 518, 158 → 187, 227 → 273, 470 → 532, 244 → 207, 308 → 275. Mieści się w szumie narzędzia (do 30% przy tym samym drzewie, B3c8a). Kafle treści, ruchu i dociągnięte jak na main, 0 odczytów duchów.
- `pnpm reach:equal origin/main`: równe. `pnpm ring:edge origin/main`: 0 braków, pierścień ten sam. Skan: 4809 → 4809 kluczy, żaden nie przybył. `hashes:check` bez zmian, złoty hash bez zmian.

**Testy.**
- `tile-memories.test.ts` (sim): moduły pamięci b1 w osobnym grafie (`vi.resetModules`) nad kaflami startu i nabrzeża. Każdy czytelnik (teren, pomosty, komórki pomostów, nawierzchni, pasków, dróg zostawionych i dróg aut, auta, cztery pola `WORLD_CHUNKS`) daje miasto, po wyjściu kafla rzuca z nazwą kafla, kafle startu trzymają te same obiekty, a po powrocie znowu jest miasto. Kafel, który wyszedł i od razu wrócił bez parkingów (`carParks`), daje inne auta i inne bryły ulicy, a ten sam teren. `LUBLIN_STREET_PROPS` puszcza wiersz kafla. `perChunk` użyty najpierw pod tablicami miasta widzi wyjście kafla pod tablicami rejestru (v1663). Duch po powrocie kafla bez klucza nie ma starego klucza (`ghostChunk.empty`, v1663).
- `tiles-leave-session.test.ts` (app) bez zmian i zielony. Łapie odczyt gruntu minimapy nad kaflem, który wyszedł.

**Sondy mutacyjne** (`tile-memories.test.ts`): sprawdzenie z tablicami pierwszego wywołania (v1663) czerwone; `ghostChunk.empty` bez usuwania kluczy czerwone (2 testy); `keptSince` jako samo `holdsChunk` czerwone (kafel wraca bez parkingów); `TileMemo` bez puszczania czerwone (2 testy); `SHAPED_TERRAIN` bez `byChunk` czerwone; `lazyHeld` bez puszczania czerwone (2 testy). Minimapa bez strażnika: test sesji czerwony (3 ziarna).

**Wzorce i różnice.** Unieważnianie pamięci przez licznik wersji odpytywany przed użyciem (jak `entered` u czytelników renderera), z zależnościami wpisu jak w depfile. Różnica: wersja jest jedna na tablice (licznik wyjść), a nie na kafel, więc wyjście jednego kafla przegląda wpisy każdej pamięci raz, przy jej najbliższym użyciu.

**Zostaje.**
- B3c8b2: reszta pamięci treści z planu i warunki v1635. Do tego `MAP_GAME_PROPS` i `SCENE_PROPS`: trzymają rzeczy gry, nie treść kafla, tylko z leniwymi wysokościami, więc idą z decyzją o leniwych punktach.
- B3c8b3: katalog strumienia, śpiący, `GroundField`, warstwy ruchu i sonda `carParks: []` w teście sesji. Katalog trzyma szablony chunków policzonych raz, więc kafel wracający z inną treścią w grze daje stare bryły (dziś bez skutku, bo kafel wraca ten sam).
- B3c8c: pamięci renderera i `DOGS` (`robodogs.ts`).

#### Wykonanie (B3c8b2, 12.12)

Reszta pamięci treści z planu puszcza to, co zrobiła z kafla, gdy kafel wychodzi albo wychodzi kafel z jego wiersza `CONTENT_REACH`, a po powrocie liczy to od nowa. Mechanizm z b1 (`TileMemo`, rekordy `byChunk`, `keptSince`) bez zmian. Gra dalej nie włącza zwalniania (B3c8d). Kod (sim): bariery (`world-barriers.ts`, `barrier-room.ts`, `crowd-barriers.ts`), tłum (`crowd.ts`, `crowd-spots.ts`, `crowd-seats.ts`, `systems/crowd-system.ts`), meble (`furniture-index.ts`, `street-props.ts`, `lamps-on-walls.ts`), ulice (`lublin/roads.ts`), `lublin/terrain-items.ts`, `lublin/decks.ts`, `world/vehicle/foot-zones.ts`, `lazy.ts`, `lublin/tile-memo.ts` (`chunksOfIds`).

**Jak działa.**
- **Bariery.** `LAID` to `TileMemo` po chunku i indeksie linii, czyli po kluczu tablicy `BARRIER_CUTS` (wcześniej po obiekcie linii). Wartość powstaje z chunka, a jego wiersz trzyma grunt pod kawałkami. Linia przez granicę chunka to w danych dwie linie, po jednej w każdym chunku, więc po powrocie kafla każda jest kładziona raz, przez swój chunk, z tym samym wierszem tablicy (v1635). `WORLD_BARRIERS` jest rekordem po chunku. Komórki drzwi i śladów mebli (`barrier-room.ts`) są zrobione z chunków mebli komórki, siatki aut z chunków działki (jak `LOT_CARS`), a komórki barier tłumu (`crowd-barriers.ts`) z chunków wokół komórki.
- **Tłum.** Pasy chunka (`LAID` w `crowd.ts`), miejsca (`crowd-spots.ts`) i siedzenia (`crowd-seats.ts`) to `TileMemo` z chunka, a `CROWD_CHUNKS` to rekord po chunku. Zajęcia (`activity-spots.ts`) zostają: trzymają tylko miejsca ze źródeł gry, czyli leniwe punkty, więc chunk policzony od nowa daje te same obiekty. System tłumu pytał `CROWD_CHUNKS` także o chunk spoza strumienia z mieszkańcami w `live`. Taki chunk miał tłum, więc teraz nie pyta, bo jego kafel mógł wyjść (test sesji z `release` padał na kaflu 1_-1).
- **Meble.** W `chunkStreetProps` komórki i cała lista chunka są `TileMemo` z chunka, a pamięci po kawałku (`clear`, `kept`, `piece`) i `chunkOf` są w `WeakMap`. Surowe kawałki chunka są nowe, gdy `LUBLIN_STREET_PROPS` liczy go od nowa (b1), więc pamięć kawałka odchodzi razem z nim. `WORLD_STREET_PROPS` i `STREET_PROPS_ON_WALLS` są rekordami po chunku. Komórki `furniture-index` (chunka i scalone) są zrobione z chunków komórki.
- **Ulice i strefy dla pieszych.** Ulica (`streetChainsOf`) jest zrobiona z chunków, które ją wymieniają, a łańcuchy chunka z chunków jego ulic. Komórka `foot-zones` jest zrobiona z chunków, które czyta `chainsNear` (`chainsNearReads`: chunki wokół pudełka i chunki każdej ulicy). Ulic (`STREETS`) nie było w podziale b1–b3. Idą tu, bo bez nich komórka stref brałaby starą ulicę.
- **`terrain-items`.** Pamięć po elemencie (`perItem`) to `TileMemo` z chunka. Element tego samego chunka zostaje tym samym obiektem, gdy wychodzi tylko kafel sąsiada, a `firstToList` czyta biegi sąsiadów.
- **Pomosty (v1667).** `DeckGround.pieces` to `TileMemo` po kawałku gruntu. Kawałek jest zrobiony ze swojego chunka i chunków, których biegi wycinają w nim nisze (`MAP_REACH.near` pudełka z `FLIGHT_REACH`, jak `flightsNear`), także chunków innych kafli. Komentarz klasy jest poprawiony: obiekty kafla zostają tylko dla biegów (`parts` czyta tylko zapieczone pomosty i surowy teren).
- **Leniwe punkty, `MAP_GAME_PROPS`, `SCENE_PROPS` (decyzja planu).** Zostają przy wyjściu kafla. Punkt przeczytany trzyma tylko liczby (`lazyPlace` puszcza też `place`). Kafel wraca ten sam, czyli ten, którego sha podaje indeks: port prosi o warstwę z `?v=` sha, a indeks czyta raz na sesję. Punkt nieprzeczytany przy wyjściu kafla czyta się nad kaflem, który wrócił (strażnik `tilesIn`). Rekwizyty sceny są rzeczami gry pogrupowanymi po granicach chunków z indeksu, a z treści kafla mają tylko te wysokości.

**Zmierzone** (node, kafle z dysku):
- Pamięć: sonda b1 (gra nad kaflami wokół startu, 30 kroków na starcie i 30 na wschodzie nabrzeża, sterta po gc, osobny proces na przebieg), 2 przebiegi na wariant. Bez zwalniania 16 kafli: main (b1) 244,0 MB, b2 244,3 MB. Ze zwalnianiem 4 kafle: main 231,6–231,8 MB, b2 227,7–227,8 MB. Zwalnianie oddaje więc 16,6 MB zamiast 12,3 MB (b1: 12,3 zamiast 9,0). Sterta zawiera całe miasto z setupu testów. Reszta treści kafla zostaje w b3 (katalog strumienia, śpiący, `GroundField`, warstwy ruchu) i w rendererze (B3c8c). Bez zwalniania b2 trzyma 0,3 MB więcej (listy `madeOf` wpisów).
- Czas (`pnpm tiles:measure --ref origin/main`, jeden przebieg na drzewo): sesja START 1607 → 1543 ms, QUAY 1467 → 1162, KRAKOWSKIE 1683 → 1651, STARE_MIASTO 2190 → 1545, PODZAMCZE 1873 → 1806, NABRZEZE 1776 → 1489; kroki 502 → 593, 199 → 176, 248 → 236, 563 → 481, 267 → 239, 557 → 260. Mieści się w szumie narzędzia. Kafle treści, ruchu i dociągnięte jak na main, 0 odczytów duchów.
- `pnpm reach:equal origin/main`: równe. `pnpm ring:edge origin/main`: 0 braków, pierścień ten sam. Skan: 4809 → 4809 kluczy, żaden nie przybył, 76 s (b1: 78 s). `hashes:check` bez zmian, złoty hash bez zmian.

**Testy** (`tile-memories.test.ts`, moduły po `vi.resetModules`, rejestr z wierszami `CONTENT_REACH` jak w grze, `ringOf`):
- Kafle doków, zachodu nabrzeża i chunka z pasami tłumu wychodzą. Każdy czytelnik b2 (bariery, komórki barier tłumu, drzwi, ślady mebli, siatki aut, pasy, `CROWD_CHUNKS`, miejsca, siedzenia, komórki mebli, `WORLD_STREET_PROPS`, kawałki w pudełku, `STREET_PROPS_ON_WALLS`) rzuca z nazwą kafla, a po powrocie daje miasto. Gdy wychodzi kafel wschodu nabrzeża, czytelnicy zachodu, który go czyta (bariery, płot w154191322 przez granicę kafli, ulice wokół punktu, łańcuchy chunka, strefa dla pieszych), rzucają. Po powrocie każdy kawałek płotu jest raz, jak w mieście.
- Kafle wracają bez parkingów, barier i mebli: każdy czytelnik daje to, co świeży graf nad tą treścią, a 12 z 13 czytelników daje coś innego niż miasto.
- Przy Zamkowej (pierścień startu): pomost Starego Miasta rzuca po wyjściu kafla Podzamcza (3_1) i po powrocie ma nowe obiekty kawałków o tych samych wartościach (v1667). Biegi Podzamcza rzucają po wyjściu kafla Starego Miasta (2_0). Mur pod Archikatedrą (w67626198, chunki kafli 2_-1 i 2_0) po powrocie 2_0 jest taki jak w mieście (v1635, T-251).
- Rekwizyty gry chunka są tymi samymi obiektami z tymi samymi liczbami, gdy kafel jest poza pamięcią i po jego powrocie, i są równe świeżemu grafowi nad miastem.
- `tiles-leave-session.test.ts` (app) bez zmian i zielony. Bez poprawki systemu tłumu pada (3 ziarna).

**Sondy mutacyjne** (`tile-memories.test.ts`, skrypt podmienia `madeOf` na `[]` albo `byChunk` na `false`, 21 sond): czerwone wszystkie, czyli `LAID` barier, `WORLD_BARRIERS`, komórki drzwi, `PARKED_GRIDS`, komórki śladów, komórki barier tłumu, `LAID` pasów, `CROWD_CHUNKS`, miejsca, siedzenia, `chunkCells`, `merged`, komórki i cała lista `chunkStreetProps`, `WORLD_STREET_PROPS`, `STREET_PROPS_ON_WALLS`, `perItem`, ulice, łańcuchy chunka, komórki `foot-zones` i `DeckGround.pieces` (`[]` działa jak dawna `WeakMap`). `lazyPlace` bez puszczania `place` zostaje bez sondy, bo zmienia tylko pamięć.

**Wzorce i różnice.** Jak w b1: unieważnianie przez licznik wersji odpytywany przed użyciem, z zależnościami wpisu jak w depfile. Pamięci po obiektach kafla, które odnawiają się razem z treścią chunka (kawałki mebli, biegi), są w `WeakMap`, czyli w tablicy efemeronów (Hayes, 1997): wpis żyje tyle co jego klucz i nie potrzebuje sprawdzenia. Pamięci, których wynik zależy od cudzych chunków, mają `madeOf`.

**Zostaje.**
- B3c8b3: katalog strumienia, śpiący, `GroundField`, warstwy ruchu i sonda `carParks: []` w teście sesji.
- Pamięci całego miasta tylko dla testów i narzędzi (`crowdLanes`, `CROWD_SPOTS`, `RAMPS`, `FLIGHT_RAMPS`, `STEEP_WAYS`, `residentSpots`) zostają. Gra ich nie czyta nad kaflami.
- Port kafli prosi o warstwę po sha (`?v=`), ale sprawdza sha tylko trasy ruchu, nie warstw `chunks` i `props`. Decyzja o leniwych punktach zakłada, że wraca ten sam kafel, więc sprawdzenie sha warstwy przy powrocie kafla to kandydat do B3c8d.

#### Wykonanie (B3c8b3a, 12.12)

Katalog strumienia, śpiący i grunt puszczają to, co zrobiły z kafla, gdy chunk traci treść (wychodzi jego kafel albo kafel z jego wiersza `CONTENT_REACH`), a po powrocie liczą to od nowa. Mechanizm z b1 (`tilesLeftCheck`, `keptSince`) bez zmian. Gra dalej nie włącza zwalniania (B3c8d). B3c8b3 jest podzielony na b3a i b3b (pierwszy commit `docs:` tej gałęzi): cały krok to ok. 26 plików, a warstwy ruchu dotykają systemów. Kod (sim): `world/stream-catalog.ts`, `world/stream-keys.ts`, `world/tile-entity-ids.ts`, `world/ground-plan.ts`, `world/ground.ts`, `world/gentle-ground.ts`, `content/lublin/roads.ts`, `content/lublin/decks.ts`, `world/vehicle/foot-zones.ts`, `content/lazy.ts`.

**Jak działa.**
- **Katalog (`StreamCatalog`).** Id chunka kafla idą po kolei przez chunki kafla w kolejności tablicy (Hi/Lo, p. 3), więc chunk liczony od nowa zmienia id chunków po nim. Dlatego katalog zapomina cały kafel (`forgetTiles`), gdy któryś jego policzony chunk nie przechodzi `keptSince`: szablony jego chunków, licznik policzonych i licznik id kafla (`TileEntityIds.restart`). Przy następnym pytaniu liczy go od pierwszego chunka, czyli nad tą samą treścią daje te same id, a nad inną treścią to, co świeży katalog. Sprawdzenie biegnie przed każdym liczeniem i odczytem szablonów (`countTo`, `contentOf`).
- **Śpiący bez liczenia chunka.** Miejsca z kluczem (`KeyedPlace`) zostają rozwiązane, gdy kafel jest zapomniany: szablon postaci i urządzenia trzyma id, klucz, warunek i definicję z indeksu, nic z treści kafla. Zapis, limit ciał (`idOf`) i ostatnie zagrożenie (`keyOf`, które najpierw pyta znane id) znajdują śpiącego bez liczenia jego chunka, także gdy jego kafla nie ma. Przy ponownym liczeniu postać dostaje szablon policzony teraz (`resolveActor` zdejmuje stare id, gdy się zmieniło), a urządzenia chunka biorą swoje miejsca od nowa.
- **Grunt (`GroundChunks`).** W mieście (z planem gruntu) chunk przeczytany wychodzi z treścią, a z nim pokłady sięgające chunków (`reach`, `flights`, liczone znowu z chunków przeczytanych), mosty przeczytane z tego chunka (`kept`) i bloki łagodnego terenu (`GentleBlocks.forget` przez `onDrop`). Świat własny (testy, podłoga determinizmu) nie sprawdza nic. Sprawdzenie stoi w `at`, `decksOf` i odczycie mostu; `flightsOf` idzie zawsze zaraz po `decksOf` i go nie powtarza.
- **Warunek v1669 (1).** Wiersze `CONTENT_REACH` z `pnpm map:bake` obejmują każdy kafel, który treść chunka czyta, więc `madeOf` szersze od własnego chunka jest w grze nadmiarowe, a scena z wierszami z mapy go nie odróżnia. Test używa rejestru z okrojonymi wierszami (Stare Miasto bez Podzamcza, zachód nabrzeża bez wschodu): kawałki pomostu Starego Miasta (`bridgeDecksOf`, nowe wyjście `DeckGround.bridgeDecksOf` gry), łańcuchy ulic zachodu (`chainsOf`) i komórka stref dla pieszych przy ulicy w stronę wschodu wychodzą z kaflem spoza wiersza. Rekord `BRIDGE_DECKS` zostaje przy okrojonych wierszach, bo trzyma kawałki po chunku: to rekord, którego zależnością jest wiersz.
- **Warunek v1669 (2).** `chainsNearReads` i `madeOf` łańcuchów chunka biorą chunki każdej ulicy, którą wymieniają chunki wokół (`StreetChains.reads`), także ulicy bez łańcucha. Dziś żadna ulica w pobliżu sondy nie ma zera łańcuchów, więc sonda tego nie odróżnia.
- **Drobne (v1669).** `lazyPlace` czyści `place` tylko na stanie, który je ma (dwa kształty stanu zamiast trzech).

**Zmierzone** (node, kafle z dysku, obciążenie maszyny 10–29):
- Pamięć: sonda b1 (gra nad kaflami wokół startu, 30 kroków na starcie i 30 na wschodzie nabrzeża, sterta po gc, osobny proces na przebieg), 2 przebiegi na wariant. Bez zwalniania 16 kafli: main (b2) 244,6 MB, b3a 244,3–244,4 MB. Ze zwalnianiem 4 kafle: main 228,0 MB, b3a 227,8 MB. Szablony i rekordy gruntu to mało (0,2 MB); reszta treści kafla zostaje w warstwach ruchu (b3b), w rendererze (B3c8c) i w pamięci rastrów AI (`nav-raster.ts`, po `GroundField`).
- `heightAt` nad całym miastem, mediana 7 × 1 mln: main 209–240 ns, b3a 225–228 ns (z trzema sprawdzeniami na odczyt było 237–238 wobec 225–227).
- Czas (`pnpm tiles:measure --ref origin/main`, dwa przebiegi na drzewo, obciążenie 10–29): sesja START 2491 → 2988 i 2039 → 2685 ms, QUAY 2023 → 2398 i 1251 → 1946, KRAKOWSKIE 2683 → 2804 i 2182 → 2239, STARE_MIASTO 2517 → 4290 i 2285 → 2559, PODZAMCZE 2884 → 3992 i 2834 → 2704, NABRZEZE 2696 → 2387 i 2603 → 2602; kroki w obie strony (np. 445 → 309, 694 → 1315, 752 → 770). Kafle treści, ruchu i dociągnięte jak na main, 0 odczytów duchów.
- `pnpm reach:equal origin/main`: równe. `pnpm ring:edge origin/main`: 0 braków, pierścień ten sam. Skan: 4809 → 4809 kluczy, żaden nie przybył, 105 s. `hashes:check` bez zmian, złoty hash bez zmian.

**Testy.**
- `tile-world-memories.test.ts` (sim, moduły po `vi.resetModules`, rejestr z wierszami jak w grze): katalog rzuca odczyt szablonów chunka nabrzeża po wyjściu jego kafla, daje id i klucz jego postaci bez liczenia chunka, a po powrocie te same szablony; kafel wracający bez parkingów daje szablony świeżego katalogu nad tą treścią. Grunt rzuca wysokość i most nad kaflami nabrzeża, które wyszły, a po powrocie daje to samo.
- `tile-memories.test.ts`: scena z okrojonymi wierszami (warunek v1669).
- `tiles-leave-session.test.ts` (app): sonda B3c8a. Gra zwalnia kafle startu na wschodzie nabrzeża i dostaje je z powrotem bez parkingów; bryły tych kafli przy Podzamczu są wtedy takie jak w grze nad nimi bez parkingów od startu. Trzy dotychczasowe przebiegi bez zmian i zielone.

**Sondy mutacyjne.** Katalog z main: oba testy katalogu i sonda sesji czerwone (609 brył zamiast 518). `keyOf`, które liczy kafel przed pytaniem o znane id: czerwone (śpiący). Grunt z main: czerwone. Mosty bez puszczania `kept`: czerwone. M2 (`decks.ts` `madeOf` `[c]`), M3 (`chainsNearReads` bez ulic) i M4 (łańcuchy chunka z `[c]`): czerwone w scenie z okrojonymi wierszami. `GentleBlocks.forget` zostaje bez sondy, bo kafel wraca z tym samym terenem.

**Wzorce i różnice.** Jak w b1: unieważnianie przez licznik wersji odpytywany przed użyciem. Katalog to Lazy Load per kafel (Fowler, PoEAA) z wyładowaniem jak komórka World Partition w Unreal Engine, ale miejsca z kluczem to indeks wtórny trzymany osobno od treści (jak w ADR-0115, commit 8), więc zostają, gdy treść odchodzi.

**Zostaje.**
- B3c8b3b: warstwy ruchu (`TrafficLayers.leave`, `TrafficTiles.leave`, trasa wraca do ducha, strumień zwalnia warstwy `traffic`) i pamięci trasy w systemach (plany, `bendsOf`, `samplesOf`, `stretchesOf`, `pointsBoxes`).
- Kafel wracający z inną treścią zmienia id chunków kafla po zmianie. Postać przypięta poza chunkiem (G-188) z takiego kafla miałaby wtedy stare id, a jej chunk dałby szablon z nowym. Dziś kafel wraca ten sam (sha z indeksu), a sprawdzenie sha warstwy przy powrocie to kandydat do B3c8d (jak w b2).
- Rastry AI po `GroundField` (`systems/ai/nav-raster.ts`, obszar AI) trzymają wyliczenia terenu chunka po jego wyjściu; ten sam kafel daje te same liczby.

#### Wykonanie (B3c8b3b, 12.12)

Warstwy ruchu wychodzą z kaflem, a pamięci trasy w systemach puszczają trasy, które wróciły do ducha. Strumień z `release` zwalnia warstwy `traffic`, których pierścień ruchu już nie chce. Gra dalej nie włącza zwalniania (B3c8d). Kod (sim): `content/lublin/traffic-tiles.ts`, `traffic-layers.ts`, `traffic-slot.ts`, `tiles.ts`, `content/traffic.ts` (`routesLeftCheck`), `systems/traffic-bodies.ts`, `systems/traffic-body-stretches.ts` (`pointsBox` przeniesione z `traffic-system.ts`, który maleje o 10 linii), `world/traffic.ts`; narzędzie: dwa przypadki `bench:memo`.

**Jak działa.**
- **Czytnik (`TrafficTiles.leave`).** Kafel zapamiętuje przy wejściu swoje kawałki (te same obiekty), id węzłów i id węzłów, z których wychodzą jego krawędzie. Przy wyjściu kawałki znikają z tras, węzły i krawędzie z list (krawędź leży w kaflu swojego pierwszego węzła, B3c5c; test to sprawdza dla każdego kafla), a końcowe dziury list są przycinane, więc stan jest równy czytnikowi nad tymi samymi kaflami. Każda trasa, którą kafel domykał, wraca do ducha: duch wypełniony wcześniej jest opróżniany do części z tabeli (ten sam obiekt rzuca przy odczycie geometrii z nazwą kafla), a trasa cała od startu dostaje nowego ducha w swoim slocie tablicy `routes`. Powrót kafla wypełnia ducha jak pierwsze wejście.
- **Licznik dla pamięci.** `left` liczy wyjścia, które posłały trasy do ducha, a `keptSince(route, since)` mówi, czy trasa jest cała i nie była duchem po `since`. `routesLeftCheck` (`content/traffic.ts`) to odpowiednik `tilesLeftCheck` dla tras: przed każdym użyciem pamięć porównuje licznik i puszcza trasy, których nie trzyma `keptSince`. Nad całym miastem licznik stoi na 0 i sprawdzenie kosztuje jedno wywołanie.
- **Pamięci trasy.** `bendsOf` (`traffic-bodies.ts`), `samplesOf`, `stretchesOf` (klucz pary wychodzi, gdy którakolwiek trasa pary wyszła) i `pointsBoxes` (`traffic-body-stretches.ts`) puszczają trasy spoza `keptSince`. Plany (`world/traffic.ts`) puszczają tylko trolejbusy, bo tylko ich rozkład czyta geometrię (przystanki); plany patroli (`police-patrol.ts`) biorą trasy `cars` (`beatable`), więc nie czytają geometrii i zostają.
- **Pierścień i strumień.** `TrafficLayers.toLeave(x, z, content)` to warstwy w pamięci spoza `ring.wanted` z histerezą tras całych (trasa cała zostaje do ćwierć kafla dalej, jak treść). `MapTileStream.release` po zwolnieniu treści zwalnia warstwy z `toLeave` dla treści w pamięci i chcianej, poza dzierżawami (`hold`). `toLeave` nigdy nie oddaje warstwy, o którą prosi `toEnter`, bo histereza tylko poszerza pierścień. `TrafficLayers.leave` podbija wersję grafu policji, więc jego indeks liczy się od nowa.

**Zmierzone** (`pnpm lublin:pomiary --ref origin/main`, HEAD 3a9bd847 wobec 0ed33ab8, load 5,9–6,9):
- `reach:equal`: równe co do bitu. `ring:edge`: 0 braków, pierścień ten sam. Kafle treści i ruchu, dociągnięte i po krokach w 6 punktach jak na main, 0 odczytów duchów. Skan: 4809 → 4809 kluczy, 0 nowych.
- Sterta (gra nad kaflami startu, 30 kroków na starcie i 30 na wschodzie nabrzeża, mediana z 2): bez `release` 235,9 → 235,4 MB, z `release` 219,4 → 218,8 MB. Różnica jest poniżej szumu dwóch drzew (0,7–0,8 MB): warstwy ruchu 16 kafli to ok. 0,4 MB JSON-u, więc zysk z ich zwolnienia jest mały; reszta pamięci kafla zostaje w rendererze (B3c8c) i w rastrach AI.
- `pnpm bench:memo --ref origin/main`: 0 z 13 przypadków ponad szumem, w tym dwa nowe: `mayMeet` 60,9 → 58,4 ns, `vehiclePlan` 71,0 → 60,7 ns (sprawdzenie licznika przed użyciem nic nie kosztuje w pomiarze).
- Czasy sesji z `tiles:measure` (jeden przebieg przy load ok. 6) w obie strony, np. START 1622 → 1839 ms, STARE_MIASTO 1688 → 1625 ms; to szum. Złoty hash i `hashes:check` bez zmian.

**Testy.**
- `traffic-leave.test.ts`: krawędź w kaflu swojego pierwszego węzła; kafel wychodzi (trasy duchy z nazwą kafla, węzły i krawędzie poza, stan równy czytnikowi bez kafla, `left`, `keptSince`) i wraca (stan równy czytnikowi nad wszystkimi kaflami); duch wypełniony wraca do ducha jako ten sam obiekt; wszystkie kafle wychodzą w jednej kolejności i wracają w innej; `toLeave` trzyma kafle tras całych ćwierć kafla za pierścieniem, a czytelnik pasów i graf policji nazywają kafel, który wyszedł; strumień start, wschód nabrzeża, start zwalnia warstwy startu i przynosi je z powrotem z trasami miasta.
- `traffic-route-memories.test.ts`: kafel wraca z innymi kawałkami (pas auta o kilometr dalej z przesuniętym punktem wewnętrznym, trolejbus bez jednego przystanku) między dwoma użyciami i `bends`, `pointsBox`, `mayMeet` (obie kolejności pary na osobnych grafach modułów) i plan trolejbusu są równe świeżemu grafowi nad tymi kawałkami; poza kaflem każda pamięć rzuca z nazwą kafla; powrót tych samych kawałków daje pierwsze wartości.
- `tiles-leave-session.test.ts` (app): gra z `release` zwalnia teraz także warstwy ruchu (`left` > 0), a stan i świat po każdym odcinku są dalej równe grze nad całym miastem (3 ziarna).
- Warunki v1677 (`tile-world-memories.test.ts`): kafel bez budynków przesuwa id postaci i urządzeń; po ponownym liczeniu katalog daje id świeżego katalogu, a stare id postaci nie wskazuje już jej klucza. Kafel ze stromym terenem: bloki łagodne jak w świeżym gruncie. Most sprawdzany przed wysokością.

**Sondy mutacyjne** (`docs/mutacje/b3c8b3b.json`, `pnpm mutate`, HEAD 3a9bd847): 20/20 padają. Każda pamięć trasy bez puszczania (`bendsOf`, `samplesOf`, `stretchesOf`, `pointsBoxes`, plany), `stretchesOf` sprawdzające tylko pierwszą albo tylko drugą trasę klucza, `keptSince` bez `leftAt`, `left` bez liczenia, trasa cała od startu bez ducha w slocie, duch nieopróżniony, krawędzie kafla zostają, listy bez przycięcia, `toLeave` bez histerezy, `TrafficLayers.leave` bez `held.delete`, strumień bez zwalniania warstw. Warunki v1677: M1 (`GentleBlocks.forget` bez działania), M2 (`tileTail` bez zerowania miejsc urządzeń), M4 (`resolveActor` bez zdjęcia starego id) i M7 (most bez sprawdzenia) padają. `pnpm dowod` (testy `traffic-leave` i `traffic-route-memories`, 9 plików z bazy): pada bez zmiany, przechodzi z nią.

**Zostaje.**
- `keptSince` treści zwraca false dla chunka bez kafla (W-3, Trasa Podziemna), więc `GroundChunks` i inne pamięci treści puszczają je przy każdym wyjściu kafla i czytają od nowa (uwaga v1677). Poprawka zmienia kontrakt `LublinTables.keptSince` dla wszystkich pamięci b1–b3a, a szwy terenu chunka spoza kafli mogą zależeć od sąsiadów z kafli, więc idzie osobno z własnym testem (B3c8c albo B3c8d).
- Miejsce z kluczem kafla wracającego z inną treścią ma stare id, dopóki jego chunk nie zostanie policzony znowu (test liczy chunki przed porównaniem). Sprawdzenie sha warstwy przy powrocie zostaje kandydatem do B3c8d.
- `sweeps` (`traffic-bodies.ts`, po pojeździe) trzyma ciała policzone z geometrii trasy pojazdu, ale pojazd istnieje tylko w zasięgu ruchu, gdzie trasy są całe i trzymane z histerezą.
- B3c8c (pamięci renderera), B3c8d (zwalnianie włączone w grze z dzierżawami GPS, śpiących i metra).

#### Wykonanie (B3c8c, 12.12)

Pamięci renderera puszczają to, co zrobiły z kafla, gdy kafel wychodzi, a po powrocie liczą to od nowa z treści, która przyszła. Części, które trzymają coś zrobionego nad chunkami trzymanymi (indeks scenerii, bloki mebli, planer dronów), patrzą znowu, gdy kafel wyszedł, także gdy już wrócił. Gra dalej nie włącza zwalniania (B3c8d). Zakres zmieścił się w jednym kroku (13 plików), bez podziału na c1 i c2. Kod (engine): `mapcity/map-reach.ts`, `mapcity/steps-osm.ts`, `mapcity/robodogs.ts`, `mapcity/street-props.ts`, `mapcity/construction/site-signs.ts`, `mapcity/construction/site-drones.ts`, `scenery-held.ts`, `drones/lane-planner.ts`; sim: eksporty z `@seki/sim/lublin` (`tilesLeftCheck`, `TileMemo`, `perChunk`, `ownChunk`, `chunksOfIds`, `mapTilesLeft`).

**Jak działa.**
- **`perMapChunk` to `perChunk` z sim.** Pamięć po obiekcie chunka trzymała wartość także po wyjściu kafla, bo duch zostaje tym samym obiektem. Teraz przed użyciem idzie `tilesLeftCheck` z `keptSince`, więc przepisy, odcinki ulic słupów, biegi schodów i wszystko z `keyedAt` (zabytki, dzwonnice, wieże, mury, wiaty) liczą się od nowa po powrocie kafla, a odczyt nad kaflem, który wyszedł, rzuca błąd z jego nazwą.
- **`places` w `steps-osm` i `DOGS` w `robodogs.ts` to `TileMemo`.** Miejsce biegu leży z chunkami, które czytało (`chunksNearBox` pudełka biegu). Pies bramy leży z chunkiem swojego przejścia (jego wiersz `CONTENT_REACH` pokrywa resztę) i z chunkami, których mury czytają wyloty (`WALL_READ`: pół szerokości i 3 m, dwie komórki po 16 m i `BUILDING_OVERHANG`). Zapas tylko poszerza zbiór, więc pies co najwyżej liczy się drugi raz. Przejścia kafla po powrocie to nowe obiekty, więc stare klucze nie zostają w pamięci.
- **Licznik `left` jak `entered`.** `StreetProps.flush` wołało `dogChunksOf` tylko przy wzroście `mapTilesEntered`. Teraz `tilesLeftCheck` oznacza do ponownego pieczenia każdy blok, którego psy czytały chunk spoza `keptSince` (kafel, który wyszedł, nawet jeśli wrócił przed `flush`). `sceneryIndex` puszcza zakresy id kafla, którego przeliczony chunk wyszedł: kafel wracający z innymi widokami ma inne zakresy przy tych samych slotach. `LanePlanner` puszcza części chunka, kanion i plan trzymany nad chunkiem, który wyszedł. Bez tego powrót tych samych chunków brał plan sprzed wyjścia.
- **`planSiteSigns` przy rozruchu poza startem.** Element nad treścią spoza pamięci (`pointHeld`, wspólne z `siteDroneLanes`) jest pomijany bez czytania gruntu, więc pudełko całego miasta nad kaflami samego nabrzeża nie czyta Krakowskiego. Komórka, którą gra rysuje, leży nad swoimi kaflami (`ring:edge`), więc tam nic się nie zmienia.

**Zmierzone** (`pnpm lublin:pomiary --ref origin/main`, HEAD 11f0ce81 wobec 915dd237, load 29 → 8):
- `reach:equal`: równe co do bitu. `ring:edge`: 0 braków, pierścień ten sam. Kafle treści i ruchu, dociągnięte i po krokach w 6 punktach jak na main, 0 odczytów duchów. Skan: 4809 → 4809 kluczy, 0 nowych.
- Sterta w node (gra nad kaflami startu, mediana z 2): bez `release` 236,2 → 235,4 MB, z `release` 219,6 → 218,8 MB. To w szumie dwóch drzew (0,8 MB jak w B3c8b3b). Sterta nie ma renderera, więc zysk B3c8c zobaczy dopiero pomiar pamięci w przeglądarce (B3c8d).
- `pnpm bench:memo --ref origin/main`: 1 z 13 przypadków ponad szumem, `CROWD_CHUNKS[id]` 28,2 → 40,5 ns (+43%, szum 26%). Kod tłumu i `tilesLeftCheck` w sim są bez zmian (sim dostał tylko eksporty), a pierwsza runda refu szła przy load do 19, więc to szum maszyny. `perChunk` 7,3 → 7,3 ns. Pamięci renderera nie mają przypadku w `bench:memo`.
- Złoty hash i `hashes:check` bez zmian. Migawka NPR (`e2e/npr-perf.spec.ts`, lokalnie): 14 z 14 przechodzi bez aktualizacji migawki.

**Testy.** `renderer-tile-memories.test.ts` (engine):
- rejestr wokół startu z kaflem Krakowskiego: bieg schodów rzuca z nazwą kafla po jego wyjściu, a miejsca biegów (`placesKept`) maleją. Po powrocie wynik jest równy miastu. Kafel wracający bez biegów schodów między dwoma odczytami daje wynik świeżego grafu modułów;
- psy bram Podzamcza: po wyjściu kafla `dogsKept` maleje, a po powrocie blok ma psy miasta;
- pudełko całego miasta nad kaflami samego nabrzeża: znaki placów budowy bez odczytu Krakowskiego;
- tablice z licznikiem `left`: indeks scenerii po wyjściu chunka i powrocie z innymi widokami daje nowe zakresy, blok mebli z psami czytającymi chunk, który wyszedł, piecze się znowu (blok obok nie), a planer dronów liczy chunk od nowa razem z częściami.

**Sondy mutacyjne** (`docs/mutacje/b3c8c.json`, `pnpm mutate`, HEAD 11f0ce81): padają wszystkie 10 z 10. Sprawdzone przypadki: `perMapChunk` jako zwykła `Map` (jak na main), `places` i `DOGS` bez chunków, `sceneryIndex` bez puszczania i bez sprawdzenia, `flush` bez sprawdzenia wyjścia, `LanePlanner` zostawiający części, plan albo kanion, `planSiteSigns` bez `pointHeld`.

**Zostaje.**
- B3c8d (z weryfikacji v1682): test, że dzierżawa zatrzymuje warstwę ruchu kafla, którego treści nie ma w pamięci (mutacja „release bez pominięcia dzierżaw” przeżywa); test strumienia, że `release` nie zwalnia warstwy ruchu obok treści chcianej, a jeszcze niepobranej (zbędne pobranie); `sweeps` w `traffic-bodies.ts` bez `routesLeftCheck`, do zamknięcia przed sprawdzaniem sha warstwy przy powrocie kafla; komentarz `TrafficLayers.leave` („which makes its index again”) opisuje równoważne `changes++`.
- `keptSince` dla chunka bez kafla (uwaga v1677) bez zmian. Pamięci renderera czytają tylko chunki z `MAP_REACH` (wszystkie w kaflach), więc ich nie dotyczy.
- `HeldScenery` trzyma liczniki po id widoków, które `RenderSync` zdejmuje z pierścieniem przed wyjściem kafla (promień zwalniania leży za dalekim pierścieniem). Gdy B3c8d włączy zwalnianie, test sesji powinien to sprawdzić na rendererze.
- Pomiar pamięci renderera w przeglądarce: B3c8d.

#### Wykonanie (B3c7b, 13.12)

Spójne obszary siatki marszu GPS są liczone przy imporcie. Do B3c7 obszar dostawał etykietę dopiero po pierwszym zalewie bez drogi, a ten zalew malował całą stronę startu (66 stron) i przy większej mapie dociągałby jej kafle. Teraz `pnpm map:bake` maluje siatkę całego miasta, etykietuje jej obszary i zapisuje indeks per strona: dla każdej strony 64 × 64 komórek obszary w całym mieście jej własnych obszarów, w kolejności ich pierwszej komórki (`packages/app/src/walk-areas.generated.ts`, `WALK_AREAS`, 3,3 KB). Kod: `gps/walk-areas.ts` (`windowAreas`, `importedAreas`), `gps/walk-pages.ts` (`pagedWalkGrid` z tablicą), `gps/route.ts` (`AREAS` z wartościami startowymi), `gps/walk-grid.ts` (`WalkGrid.areas`, sąsiedztwo kroku `STEP_DX`, `STEP_DZ`, `shut` wspólne z A*). Bez portu i bez nowej warstwy kafla: indeks jest mały i potrzebny tylko w app, a wypiek idzie testem „is the table” jak `metro-near`. Sim, core, zapis i warstwy kafli bez zmian.

**Jak działa.**
- **Strona etykietuje się przy malowaniu.** Po malowaniu strona liczy swoje obszary (te same kroki co A*: osiem sąsiadów, przekątna tylko obok dwóch boków, które nie są `shut`, tylko kroki między komórkami strony). Nie potrzebuje do tego innych stron. Własny obszar numer k dostaje obszar miasta z k-tego miejsca wpisu strony. Etykiety trafiają do `WalkGrid.areas`, a `AREAS` bierze je jako wartości startowe.
- **Pierwsze wyszukiwanie bez drogi kończy się bez zalewu.** Oba końce wyszukiwania są przyciągnięte do komórek otwartych na pomalowanych stronach, więc mają etykiety. Różne etykiety znaczą brak drogi, tak jak dotąd po zalewie. Etykieta z importu to cały obszar miasta, więc zalew, który i tak by się zdarzył, daje tę samą odpowiedź. Zalewy dalej etykietują siatki bez tablicy (inne źródło, testy).
- **Tablica starsza od mapy.** Strona, której liczba własnych obszarów różni się od wpisu, wyłącza tablicę na dobre i czyści wszystkie etykiety, także te z zalewów. Wyszukiwanie wraca wtedy do etykiet z zalewów, jak w B3c7. Tablica dla siatki innego kształtu nie wchodzi. Właściwą tablicę pilnuje test „is the table” (`pnpm map:bake`, `map:przelicz`, `merge-main.sh` przez glob `packages/app/src/*.generated.ts`).

**Obszary dla kuratora (warunek k1657)** (siatka 1450 × 530 komórek po 2 m, x −200..2700, z −270..790, 207 stron, 56 z więcej niż jednym obszarem, najwyżej 23 na stronie): 247 obszarów, 26 o powierzchni co najmniej 400 m², tak jak w G-1264. Największe: zachód x −200..1122, z −270..790 (510 868 m²); Nabrzeże x 2300..2700, z 60..482 (145 140 m², jeden obszar na obu brzegach Bystrzycy); pas zachodniego Nabrzeża x 2300..2384, z 60..262 (10 300 m²); podwórza (728; −7) 2896 m², (292; −232) 2004 m², (745; 77) 1328 m², (−179; −116) 1136 m², (202; −143) 1020 m². Lista wszystkich poza repo (scratchpad `b3c7b-obszary.json`). Brak trasy pieszo z Nabrzeża na zachód to luka T-022; naprawa odciętych obszarów to G-1264, poza tym krokiem.

**Zmierzone.**
- Pierwsze wyszukiwanie ze startu, node, 3 przebiegi, bez tablicy → z tablicą: do doków (2600; 60) 66 → 3 strony, 127 799 → 82 pytań o komórki, 380–1762 → 50–71 ms; do pasa zachodniego Nabrzeża (2340; 160) tak samo (66 → 3 strony, 338–560 → 39–45 ms); na róg Podzamcza (1100; 770), z drogą: 42 strony i trasa 1340 m w obu wariantach.
- `pnpm lublin:pomiary --ref origin/main` (HEAD 5fa6ca5c wobec 9675c23e): `reach:equal` równe co do bitu, `ring:edge` 0 braków i pierścień ten sam, kafle i duchy w 6 punktach równe, sterta bez `release` 236,4 → 235,9 MB i z `release` 219,8 → 219,1 MB (szum dwóch drzew), skan 4809 → 4809 kluczy, 0 nowych.
- `pnpm map:przelicz`: 6 z 6 kroków z kodem 0, drzewo czyste po przebiegu. `tables:check`: 67 tablic zgodnych. Złoty hash i `hashes:check` bez zmian (zmiana tylko w app).

**Testy.** `walk-areas.test.ts` (app):
- „is the table”: tablica to siatka całego miasta malowana w całości (wypiek);
- etykieta z importu równa etykiecie z zalewu na wszystkich 247 obszarach: siatka malowana stronami ma koszty siatki całej, a zalew z pierwszej komórki każdego obszaru importu daje jeden obszar zalewu na jeden obszar importu i odwrotnie, a komórka zamknięta nie ma żadnego;
- pierwsze wyszukiwanie do doków maluje najwyżej 8 stron (bez tablicy ponad 50);
- strona celu ze złą liczbą obszarów: tablica wyłączona, wyszukiwanie zalewa, trasy równe siatce całej, strona Nabrzeża malowana później bez etykiety; tablica innego kształtu nie wchodzi.
- `gps-areas.test.ts`: marsz 40 m do doków bez tablicy z jednym zalewem (B3c7), z tablicą bez zalewu.

**Sondy mutacyjne** (`docs/mutacje/b3c7b.json`, `pnpm mutate`): 8 z 8 zgodnych. Padają: `AREAS` bez etykiet importu, strona bez etykiet przy malowaniu, strażnik liczby obszarów zluzowany, strażnik bez czyszczenia etykiet, strażnik bez wyłączenia na dobre, obszary bez warunku przekątnej, tablica innego kształtu przyjęta. Przechodzi (równoważna, oczekiwane) przekątna zamknięta tylko przy dwóch bokach zamkniętych: przy jednym boku przechodnim obszar i tak łączy droga prosta przez ten bok. `pnpm dowod`: testy padają z plikami z bazy (marsz z tablicą: 1 zalew zamiast 0; `walk-areas.test.ts` bez modułu tablicy).

**Wzorce i różnice.**
- Connected component labeling (Rosenfeld i Pfaltz, 1966) przy imporcie, jak w B3c7 zapowiedziano. Różnica: siatka miasta nie trzyma etykiet każdej komórki, tylko wpis strony z obszarami miasta, a komórki strony etykietuje się przy malowaniu.
- Tablica stron (page table) pamięci wirtualnej: brak strony czyta wpis tej strony, nie całe miasto. Wpis ma kontrolę zgodności (liczbę obszarów strony) i przy niezgodności indeks się wyłącza (Fail Safe). Strażnik łapie tylko zmianę liczby obszarów strony; zmianę połączeń między stronami (np. otwarcie przejścia na granicy stron, k1708: 246 zamiast 247 obszarów przy tej samej liczbie na stronach) łapie test «is the table» w CI, a nie strażnik w grze. Opcja na później: odcisk strony (32-bitowy skrót bitów BLOCKED i shut, ok. 2 KB).
- Wypiek jak tablice `map:bake` (`metro-near`, `city-map-game`): test „is the table” porównuje plik z wynikiem liczenia.

**Zostaje.**
- Indeks jest w paczce app (3,3 KB przy 0,95 km²). Rośnie z liczbą stron i obszarów, przy mapie ADR-0114 ok. 10 razy większej to dziesiątki KB. Gdyby przeszkadzał przy starcie, może przejść do warstwy `map` kafli (wpisy stron kafla).
- G-1264 (odcięte obszary) bez zmian; tablica przeliczy się przy jego naprawie.
- B3c8d bez zmian (dzierżawy stron GPS, k1657).

#### Wykonanie (B3c8d, 13.12)

Gra zwalnia kafle, które zostawiła (`release` w `boot.ts`). Czytelnik spoza pierścienia gracza trzyma to, co przyniósł, dzierżawą `SessionTiles.holdAt` (w przeglądarce `MapTileStream.holdAt`), aż to przeczyta. Krok to część d1 limitu 25 plików: warunki weryfikacji v1682 i v1694, `release` z dzierżawami, `crimeInReach`, limit czasu żądania. Reszta jest w wierszu B3c8d2 tabeli planu. Kod: sim `content/lublin/tiles.ts` (`holdAt`, `HoldAt`), `systems/traffic-bodies.ts` (`sweeps`); engine `drones/lane-planner.ts`, `map-city-slot.ts`, `scenery-held.ts`, `babylon-renderer.ts` (`clear`); app `boot.ts`, `session-deps.ts`, `session-loop.ts`, `gps/walk-pages.ts`, `controllers/gps-controller.ts`, `controllers/loading-controller.ts`, `controllers/metro-controller.ts`, `map-tiles-fetch.ts`.

**Jak działa.**
- **Zwalnianie po ruchu pierścieni.** Pętla najpierw synchronizuje renderer, potem pompuje (`pump(at, letGo)`), a gdy obraz stoi, bo kafle wokół gracza jeszcze nie przyszły, niczego nie zwalnia. Pierścienie renderera zostają wtedy wokół starego miejsca, a renderer czyta ich kafle (planer dronów, sceneria), dopóki się nie przesuną.
- **Widok bez rysunku wychodzi z chunkiem.** Pomiar w przeglądarce znalazł błąd sprzed kroku: grunt o obrysie poniżej trzech punktów (stare-miasto-0-1, podzamcze-0-1) liczył się w `HeldScenery` przy `spawn`, ale `MapCitySlot.despawn` puszczał widok tylko wtedy, gdy miasto go narysowało. Oba chunki zostawały „trzymane” po skoku na nabrzeże, a planer dronów liczył je dalej. Bez `release` czytał tylko treść w pamięci, z `release` czytał kafel 1_0, który już wyszedł („chunk krakowskie-2-1: its tile is not loaded”), i strona stała na błędzie. Teraz `despawn` i `clear` puszczają też takie widoki (`MapCitySlot.ids`).
- **Dzierżawa obejmuje to, co przynosi `bring`.** `holdAt(at)` trzyma kafle treści chciane wokół punktu, kafle chunków z ich wierszami `CONTENT_REACH` i warstwy ruchu, których pierścień chce wokół punktu. Bez punktu (`{ chunks }`) trzyma same kafle chunków. Licznik jest po id kafla, więc jedna dzierżawa trzyma treść i warstwę tego samego kafla. Czytelnik bierze dzierżawę przed `bring` i puszcza ją po odczycie.
- **Strona GPS** trzyma kafle, o które prosi (`lacks`), do pomalowania albo do porażki. Dzierżawy kolejnych próśb tej samej strony (najpierw chunki, potem grunt pod częściami brył) zostają razem. Bez dzierżawy kafle strony daleko od gracza wychodziły przy następnym `pump` przed malowaniem, a strona prosiła o nie bez końca (warunek k1657, pętla v1657). Pomalowana strona nie czyta już kafli, więc po zwolnieniu nie potrzebuje nowego `lacks`.
- **Wczytanie** trzyma kafle wokół punktu zapisu i kafle śpiących od pierwszego pytania etapu „Mapa” do `start` albo do anulowania. Klatki za ekranem ładowania pompują wokół miejsca gracza poprzedniej gry. Przy porcie, który oddaje kafle po kolei, zwalniały kafle wczytania, które przyszły wcześniej, i wczytanie się nie kończyło.
- **Metro** trzyma od zakupu biletu do przyjazdu kafle wokół stacji docelowej i stacji odjazdu. W czasie jazdy gracza nie ma w świecie, a pojazdy przy stacji odjazdu jeżdżą, aż system ruchu je zdejmie (`comeAndGo` co `LOOK_STEPS`). Gdy dzierżawa trwała tylko do odjazdu, `roadY` czytał grunt kafla, który już wyszedł (stare-miasto-0-0, kafel 2_-1, test sesji). Na dzisiejszej mapie pierścień ruchu stacji docelowej obejmuje stację odjazdu, więc test sprawdza samą dzierżawę obu stacji w czasie jazdy.
- **`crimeInReach` (#1650).** Przestępstwo w zasięgu (`CRIME_REACH`, 60 m) leży w promieniu rysowania gracza, więc jego chunk z wierszem jest w pamięci także z `release`, a gra czyta je jak nad całym miastem. Przestępstwo spoza pamięci jest pomijane jak dotąd.
- **Limit bezczynności portu.** Port przerywa wszystkie żądania w drodze, gdy przez `TILE_IDLE_MS` (30 s) do żadnego z nich nie przyszedł żaden bajt (nagłówek albo kawałek ciała), i kończy je błędem jak odpowiedź 503. Strumień prosi wtedy znowu po odstępie (`TILE_RETRY_FRAMES`). Pierwsza wersja liczyła cały czas żądania (30 s, warstwa 0,5 MB przy 17 KB/s). Rozruch pyta jednak naraz o ok. 40 warstw (4,2 MB), które dzielą łącze, więc poniżej ok. 140 KB/s ostatnie przekraczały 30 s, a `openMapTiles` w `boot.ts` odrzucał start bez ponowienia (pusta strona, v1706). Druga wersja liczyła ciszę każdego żądania od wywołania `fetch`. Przez HTTP/1.1 (`vite preview`, `dev`) przeglądarka wysyła jednak najwyżej 6 żądań do hosta naraz, a reszta czeka w kolejce bez bajtu, więc start odpadał poniżej ok. 120 KB/s (v1706b). Zegar portu odnawia każdy bajt dowolnego żądania. Wolne łącze, które wciąż coś przynosi, nie jest więc odcinane, a zastój jednego żądania przy innych w ruchu wychodzi dopiero, gdy cały port stanie. Wzorzec: Timeout (Nygard, „Release It!”), w wariancie idle timeout liczonego dla całego połączenia, jak `keepalive` gniazda.
- **`bring` trzyma, co przynosi, do końca.** Klatki wokół gracza zwalniały kafle dalekiego punktu, które przyszły pierwsze. Przy kaflach przychodzących po kolei `bring` prosił o nie bez końca (`tilesAt` w e2e: scena Podzamcza w `npr-perf` stała 90 s na teleporcie). Teraz `bring` bierze `holdAt(at)` i puszcza ją po rozstrzygnięciu.
- **Planer dronów nie czyta gruntu poza treścią w pamięci.** Ulica chunka dalekiego pierścienia biegnie dalej, w grunt chunka, którego kafel jest w pamięci tylko jako kafel czytany przez treść pierścienia, bez kafli, które czyta jego własny grunt. Z mostu W-3 ulica Podzamcza wchodzi w kafel `2_0`, którego grunt czyta `2_-1` Grodzkiej, a ten wyszedł z kaflami startu (scena W-3 w `npr-perf` stała na błędzie planera). `LanePlanner` bierze tam grunt pusty jak poza mapą (`pointHeld`), jak drony budów (`siteDroneLanes`). Na tej scenie próbki tam i tak nie dają pasa, więc plan jest równy planowi nad całym miastem (test sesji). Ten sam odczyt groził na main po wczytaniu zapisu przy W-3, bo `bring` przynosi tam ten sam zestaw kafli.
- **Warunki v1682 i v1694.** `sweeps` liczy ciała przed pojazdem znowu, gdy trasy wróciły do ducha (era z `routesLeftCheck`). `WeakMap` nie wylicza pojazdów, więc wychodzą wszystkie, a ta sama trasa daje te same ciała. `LanePlanner` zapomina klucz pierścienia, gdy wyszedł kafel czytany przez plan, i planuje od nowa przy tych samych pierścieniach. `WALL_READ` zostaje i ma test: pies przejścia wychodzi z chunkiem, którego mury czytają wyloty, choć to nie jest jego chunk.

**Zmierzone.**
- `pnpm lublin:pomiary --ref origin/main` (HEAD 9aebeb16 wobec d880c641, load 5,6 → 3,5): `reach:equal` równe co do bitu, `ring:edge` 0 braków i pierścień ten sam, kafle i duchy w 6 punktach równe, skan 4809 → 4809 kluczy (0 nowych). Sterta w node bez `release` 236,4 → 235,6 MB, z `release` 219,7 → 218,9 MB, czyli szum dwóch drzew. Narzędzie samo włącza `release` w obu drzewach, więc nie widzi zmiany w `boot.ts`.
- Przeglądarka (jednorazowy spec poza repozytorium, sterta JS po GC przez CDP, seed 7; HEAD 12077e94 wobec d880c641): start 734,8 → 734,8 MB, wschód nabrzeża 386,4 → 371,1 MB (−15 MB), powrót na start 749,2 → 747,4 MB, drugi raz na nabrzeżu 390,2 → 378,2 MB (−12 MB). Czas skoku na nabrzeże do osiadłego miasta 15,3 → 18,6 s, powrotu 54,3 → 57,6 s: kafle wracają z portu. Przed poprawką widoku bez rysunku ten sam spec stał na błędzie planera dronów. Pamięć GPU nie jest mierzona. Podziału sterty na renderer, katalogi i treść kafli nie mierzono (B3c8d2).
- Złoty hash i `hashes:check` bez zmian. Bramki `pnpm gates --pkgs sim,engine,app` przy 12077e94: 7 z 7 zielonych (269 s).

**Testy.**
- `tiles-hold-session.test.ts` (app): sesja nad kaflami startu z `release` i portem, który oddaje warstwy w kolejnych zadaniach. Po teleporcie kafle startu zostają, dopóki obraz stoi, a wychodzą w klatce, w której pierścienie się przesuwają. Wczytanie zapisu ze wschodu nabrzeża kończy się ze stanem gry nad całym miastem, bez odczytu ducha, i puszcza dzierżawę. Jazda metrem z Podzamcza na nabrzeże nie czyta ducha, w czasie jazdy trzyma obie stacje, a punkty w zasięgu przestępstwa od peronu leżą nad treścią w pamięci.
- `gps-tiles-session.test.ts`: trasa ze startu na róg Podzamcza, gdy strumień pompuje na wschodzie nabrzeża (bez dzierżaw trasy nie ma), i liczba dzierżaw strony (jedna przy czekaniu, zero po pomalowaniu i po porażce).
- `traffic-leave.test.ts` (sim, warunki v1682): dzierżawa zatrzymuje warstwę ruchu kafla bez treści; `release` nie zwalnia warstw obok treści chcianej, a niepobranej (punkt 800; 730); `holdAt` trzyma treść i warstwy, a kafle chunków z punktem albo same.
- `traffic-route-memories.test.ts`: ciała przed pojazdem po powrocie trasy z innymi kawałkami równe świeżemu grafowi.
- `renderer-tile-memories.test.ts` (engine, warunki v1694): słupy i `keyedAt` osobno po powrocie kafla z inną treścią, indeks scenerii po wyjściu chunka innego niż pierwszy, pies i `WALL_READ`, planer przy tym samym pierścieniu.
- `lane-wiring.test.ts` (engine): po skoku ze startu na nabrzeże chunki z gruntem bez rysunku nie są trzymane, a `clear` puszcza wszystkie widoki.
- `map-tiles-fetch.test.ts`: żądanie, które wisi, pada po limicie i jest przerwane. 41 żądań w kolejce 6 połączeń, sączonych bajt co 200 ms (ostatnie ok. 30 s w kolejce), przy limicie 1 s przychodzi, a żądanie zatrzymane w połowie ciała, gdy nic innego nie jest w drodze, pada (v1706b).
- `tile-leave.test.ts`: `bring` dalekiego punktu kończy się, gdy klatki wokół gracza zwalniają, a port oddaje warstwy po kolei (v1706).
- `tiles-hold-session.test.ts`: planer dronów nad dalekim pierścieniem z mostu W-3 po skoku ze startu bez odczytu ducha, plan równy planowi nad całym miastem (v1706).
- `pnpm dowod` (6 plików, 64 testy, 10 plików zmiany): pada bez zmiany, przechodzi z nią.

**Sondy mutacyjne** (`docs/mutacje/b3c8d.json`, `pnpm mutate`, 18 przy HEAD 9aebeb16, 2 przy aba30a34, 2 przy 12077e94, 3 przy d72cd5a6, 2 ponownie przy d91091d5): padają wszystkie 25 z 25. Sprawdzone przypadki: `release` bez pominięcia dzierżaw warstw i z warstwami tylko obok treści w pamięci, `holdAt` bez warstw i bez kafli chunków, `sweeps` bez ery, `LanePlanner` bez zapomnienia klucza, słupy i `keyedAt` ze zwykłą `Map`, indeks scenerii tylko z pierwszym chunkiem, `WALL_READ = 0`, pies tylko z własnym chunkiem, strona GPS bez dzierżawy, bez jej zwolnienia i z samą ostatnią prośbą, wczytanie bez dzierżawy, metro bez dzierżawy stacji odjazdu i bez żadnej, żądanie bez przerwania, `release` także wtedy, gdy obraz stoi, `despawn` widoku bez rysunku i `clear` tylko po widokach miasta, `bring` bez dzierżawy, planer czytający grunt poza treścią, limit bez odnowienia przy bajcie ciała (kolejka 6 połączeń). W pierwszej rundzie przeżyły 4 przypadki strumienia i 2 sesji, bo mała mapa (16 kafli, pierścień ruchu startu obejmuje wszystkie) maskowała różnicę, a port oddawał wszystkie kafle w jednym zadaniu. Testy dostały punkty i port, przy których różnica jest widoczna.

**Wzorce i różnice.**
- Pinning stron w pamięci wirtualnej i uchwyty z licznikiem odwołań w menedżerze zasobów (referencje poziomu strumieniowanego w Unreal): czytelnik przypina kafle, zanim o nie poprosi, i odpina po odczycie. Różnica: przypięcie obejmuje cały pierścień punktu, nie jedną stronę.
- Timeout (Nygard, „Release It!”) przed ponowieniem z odstępem z B3c6d3b. Różnica: limit liczony zegarem przeglądarki w porcie (app), a odstęp w klatkach w strumieniu (sim nie czyta czasu).

**Zostaje (B3c8d2).**
- Pomiar pamięci renderera w przeglądarce jako stały spec albo miara narzędzia (tu jednorazowy spec poza repozytorium).
- Postój w pasie histerezy (v1657) sprawdzony w przeglądarce.
- Test sesji na rendererze (`HeldScenery` z `RenderSync` przy zwalnianiu, uwaga B3c8c); tu jest test silnika (`lane-wiring.test.ts`) i jednorazowy spec przeglądarki.
- Sprawdzenie sha warstw `chunks` i `props` przy powrocie kafla (G-188, `keptSince` W-3). `sweeps` jest już zamknięte, więc nic go nie blokuje.
- Strona GPS, której wyszukiwanie porzucono (zmiana celu), trzyma swoje kafle do pomalowania przy następnej trasie przez nią. To pamięć, nie błąd. Zwolnienie przy `reset` trackera wymaga zwalniania w siatce.
- Zwolnienie dzierżawy metra przy przyjeździe nie ma testu sesji: jazda trwa co najmniej 5 s gry (300 kroków).

#### Wykonanie (B3c8d2, 13.12)

Port kafli bierze warstwę tylko taką, jaką podaje indeks, a test sesji na rendererze sprawdza, że renderer przy zwalnianiu trzyma tylko chunki z treścią w pamięci. Część przeglądarkowa planu (pomiar pamięci, postój w pasie histerezy) i reszta listy „Zostaje (B3c8d2)” przechodzą do B3c8d3 (podział 13.12): stały spec przeglądarki to osobny PR z własnym czasem e2e. Kod: app `map-tiles-fetch.ts` (`checked`), `sha256.ts`; komentarz kontraktu `MapTilePort.load` (core).

**Jak działa.**
- **Warstwa jak w indeksie.** `load` liczy rozmiar i sha256 tekstu warstwy i porównuje je z wpisem indeksu, jak dotąd tabelę tras (B3c5c2, wspólne `checked`). Warstwa mapy upieczonej po wczytaniu indeksu (nowe wdrożenie w czasie sesji) pada jak błąd serwera: strumień ponawia z odstępem, a po `TILE_RETRY_LIMIT` próbach gra nazywa kafel (`stuck`). Kafel, który wyszedł i wraca, jest więc tym samym kaflem, jak zakładają leniwe punkty (trzymają same liczby, B3c8b2) i id postaci przypiętej poza chunkiem (G-188). Warstwa przed indeksem i kafel spoza indeksu padają bez żądania.
- **Wszystkie warstwy, nie tylko `chunks` i `props` (odstępstwo od planu).** Sprawdzenie jest jedną regułą portu. Warstwa `map` przychodzi raz, ale z innego wypieku niż indeks dałaby granice chunków inne niż w indeksie. Warstwa `traffic` wraca z kaflem, a jej pamięci dają po powrocie z inną treścią to samo co świeży graf (B3c8b3b), więc dla niej to tylko spójność z tabelą tras.
- **Koszt.** Sha w czystym JS (strona bez `crypto.subtle` przez HTTP z sieci lokalnej). Pętla bez tablicy na rundę jest ok. 4 razy szybsza: 5,1 MB wszystkich warstw w node 183 → 45 ms. Rozruch przy starcie pobiera 4,6 MB (`pnpm tiles:measure`: treść 2574 kB, ruch 421 kB, `map` 1607 kB), czyli ok. 41 ms sha w node. Na telefonie nie mierzono.
- **Renderer przy zwalnianiu.** `RenderSync` zdejmuje widoki z pierścieniem, zanim strumień puści kafel (promień zwalniania kafli leży za dalekim pierścieniem, a gdy obraz stoi, nic nie jest zwalniane, B3c8d). `HeldScenery` puszcza chunk z ostatnim widokiem, także widokiem, którego miasto nie narysowało (B3c8d). Test sesji sprawdza to w każdej klatce drogi.

**Zmierzone.**
- Złoty hash bez zmian (kod symulacji bez zmian). Pełne bramki w raporcie autora.
- Czas nowego testu sesji 2,7–2,8 s (rozruch sesji i pierwsza klatka renderera na `NullEngine` w `beforeAll`, ok. 5 s); test portu poniżej 0,1 s.

**Testy.**
- `map-tiles-fetch.test.ts`: każda warstwa kafla z innego wypieku (ten sam rozmiar i inny) pada z rozmiarami i skrótami obu, a ta sama znowu przychodzi; warstwa przed indeksem i kafel spoza indeksu padają bez żądania. Testy portu podają prawdziwe skróty warstw w indeksie.
- `tiles-render-session.test.ts` (app): sesja nad kaflami startu z `release` i `BabylonRenderer` na `NullEngine` (widoki chunków Grodzkiej, gruntu bez rysunku obok i wschodu nabrzeża; całe miasto renderera to ok. 37 s testu). Droga start, wschód nabrzeża, start: w każdej klatce każdy chunk `HeldScenery` z kafli ma treść w pamięci (`holdsChunk`), kafle startu wychodzą z jego chunkami, a po powrocie chunki i plan dronów są te same co na starcie, bez odczytu ducha.

**Sondy mutacyjne** (`docs/mutacje/b3c8d2.json`, `pnpm mutate`): padają 4 z 4. Port bez sprawdzenia i port sprawdzający sam rozmiar (`map-tiles-fetch.test.ts`); zwalnianie także wtedy, gdy obraz stoi („chunk stare-miasto-0-1: its tile is not loaded”), i `despawn` widoku bez rysunku bez puszczenia chunka („chunk krakowskie-2-1: its tile is not loaded”, planer dronów) w teście sesji.

**Wzorce i różnice.** Adresowanie treścią (content-addressed storage, jak obiekty Gita) ze sprawdzeniem przy odczycie: adres warstwy niesie skrót (`?v=`), a port sprawdza, że bajty mu odpowiadają. Różnica: adres to ścieżka z prefiksem skrótu tylko dla pamięci podręcznej, więc serwer po nowym wdrożeniu oddaje pod nim nowe bajty; sprawdzenie zamienia je w błąd zamiast w inną treść.

**Zostaje (B3c8d3).**
- Pomiar pamięci renderera w przeglądarce jako stały spec albo miara narzędzia (dziś jednorazowy spec poza repozytorium z B3c8d).
- Postój w pasie histerezy (v1657) sprawdzony w przeglądarce.
- Strona GPS porzucona z dzierżawą (zwolnienie przy `reset` trackera) i test sesji zwolnienia dzierżawy metra przy przyjeździe.
- `keptSince` dla chunka bez kafla (W-3, Trasa Podziemna, uwaga v1677): pamięci treści czytają go od nowa po każdym wyjściu kafla.
- ~~Gra po nowym wdrożeniu mapy w czasie sesji stoi na kaflu, który nie przychodzi (`stuck`), zamiast proponować przeładowanie strony.~~ Decyzja 13.12: okno z przeładowaniem, B3c8d4.

#### Wykonanie (B3c8d4, 13.12): nowa mapa w czasie sesji

Decyzja użytkownika 13.12: gracz ze starym indeksem po wdrożeniu nowej mapy dostaje okno „Mapa miasta została zaktualizowana. Zapisz grę i przeładuj stronę.” z przyciskiem „Przeładuj”, zamiast ekranu wczytywania z nazwami kafli, które nie przyjdą. Kontrakt `MapTilePort` (core) bez zmian.

**Jak działa.**
- **Powód w porcie (app).** Warstwa albo tabela tras o innym rozmiarze lub sha256 niż w indeksie każe portowi zapytać serwer o indeks jeszcze raz (`no-cache`, jedno żądanie na warstwy, które padły naraz). Świeży indeks z innym plikiem w tym miejscu (inny wpis, brak kafla albo inny format) to nowe wdrożenie: `FetchTilePort.mapUpdated()` (rozszerzenie portu w app, nie pole kontraktu) zwraca `true`, a błąd mówi „the map was deployed anew”. Indeks, który nie przychodzi, albo ten sam wpis (bajty zepsute po drodze) to zwykły błąd, jak błąd sieci i HTTP. Strumień (sim) bez zmian: ponawia i po `TILE_RETRY_LIMIT` nazywa kafel (`stuck`). Ponowny `index()` zeruje flagę.
- **Droga do UI.** `boot.ts` podaje flagę portu przez `boot-tiles` do `GameSessionDeps.mapUpdated`. `SessionLoop` w każdej klatce (także na ekranie wczytywania) i `LoadingController` przy nieudanym wczytaniu wołają `noticeMapUpdate`, które raz ustawia pole stanu UI `mapUpdated`. Okno wchodzi, gdy gra jeszcze działa (warstwy dalekiego pierścienia padają długo przed kaflami wokół gracza), więc gracz może zapisać grę z menu pauzy.
- **Okno (ui).** `MapUpdatedNotice` nad każdym ekranem, nie blokuje gry. Na ekranie wczytywania zastępuje listę kafli i „Spróbuj ponownie”, bo ponowienie nic nie da. Przycisk woła istniejącą intencję `reload` (`location.reload` w `main.tsx`, jak przy zmianie jakości grafiki). Teksty `mapUpdated.note`, `mapUpdated.reload` w en i pl.

**Testy.** `packages/app/test/map-updated.test.ts`: port (zepsute bajty, HTTP 404 i brak indeksu bez flagi; nowe wdrożenie z flagą, jedno żądanie indeksu na dwie warstwy; `index()` zeruje), wczytanie przez `LoadingController` nad `MapTileStream` (nowa mapa: `mapUpdated`; błąd sieci: tylko nazwy kafli), strumień (oba przypadki dochodzą do `stuck` po `TILE_RETRY_LIMIT` próbach, flaga tylko przy nowej mapie), sesja (`GameSession` z flagą: okno w grze, potem nad `stuck`). `packages/ui/test/loading-screen.test.tsx`: okno nad grą i w miejscu kafli, en i pl, przycisk woła `reload`.

**Zostaje.** Kafel usunięty z nowej mapy daje HTTP 404, nie niezgodność sumy, więc bez okna, dopóki inna warstwa nie padnie na sumie. Zapis zrobiony przed przeładowaniem może wskazywać chunki starej mapy; to sprawa migracji zapisu przy zmianie mapy, nie tego okna.

#### Wykonanie (B3c8d3, 13.12)

Część przeglądarkowa B3c8d jako stały spec e2e, a do tego dwie dzierżawy, które zostawały: strona GPS porzucona i metro przy przyjeździe. `keptSince` dla chunka bez kafla przechodzi do B3c8d3b (podział 13.12: wymaga wiersza zależności z wypieku, czyli zmiany `map:bake` z przeglądem kuratora). Kod: sim `content/lublin/tiles.ts` (`MapTileStream.inMemory`); app `session-loop.ts` (`heldFrames`), `game-session.ts`, `session-deps.ts` (`SessionTiles.inMemory`, opcjonalne), `debug-api.ts` (`tiles()`), `gps/walk-grid.ts`, `gps/walk-pages.ts` (`release`), `gps/gps-tracker.ts`; e2e `tiles-memory.spec.ts`; `playwright.config.ts` (grupa 4).

**Jak działa.**
- **Pomiar pamięci jako stały spec (`e2e/tiles-memory.spec.ts`).** Nowa gra (seed 7), potem teleport na start, na wschód nabrzeża (QUAY) i znowu na start. Przed teleportem `tilesAt` przynosi kafle punktu, w tym samym zadaniu przeglądarki, więc żadna klatka nie pompuje między nimi wokół starego miejsca. W każdym punkcie spec czeka na osiadłe miasto i mierzy stertę JS po dwóch pełnych GC przez CDP oraz kafle w pamięci (`window.__seki.tiles()`: treść i warstwy ruchu z `MapTileStream.inMemory`). Sprawdza: kafle startu, których nabrzeże nie chce, są na nabrzeżu poza pamięcią; sterta na nabrzeżu niższa niż na starcie; po powrocie te same kafle co na starcie i sterta najwyżej 10% nad pierwszą (bez wycieku przez drogę); brak błędów strony. Liczby idą do załącznika `heap.json`, a `HEAP_OUT` zapisuje je też do pliku, więc kolejny krok porównuje je z main tym samym specem, bez pisania sondy od nowa.
- **Postój w pasie histerezy w przeglądarce (v1657).** `SessionLoop.heldFrames` liczy klatki, w których obraz stoi, bo kafle wokół gracza nie przyszły. Spec sprawdza, że po teleporcie z kaflami przyniesionymi wcześniej przez 30 klatek obraz nie stoi ani razu w żadnym z trzech punktów. Kafel trzymany w pasie histerezy nie chce więc warstwy ruchu, której nie ma. Wczytanie zapisu nad QUAY (miejsce z v1657) idzie przez ten sam `bring`, ale spec go nie rozgrywa: zapis z przeglądarki to osobny przepływ UI.
- **Grupa e2e.** Spec trwa ok. 2,9 min lokalnie (osiadanie miasta po powrocie na start to ok. 1 min), więc idzie do grupy 4, najkrótszej (plik w `GROUP_ONE`, tytuł z `B3c8d3` w `GROUP_FOUR`). Gra bez modeli postaci (`models=off`): nie należą do żadnego kafla, a ich ładowanie brało ok. 45 s i 160 MB sterty.
- **Okno postoju to osiadanie miasta, nie liczba klatek (poprawka po CI #1740).** Pierwsza wersja czekała po teleporcie na 30 klatek narysowanych (`frames()`). Bez GPU klatki przepuszcza tempo GPU (`pacer`): lokalnie na starcie 13 klatek w 16 s osiadania, a runner CI nie narysował 30 w 2 min i spec padł dwa razy tak samo. Teraz `heldFrames` liczy klatki od teleportu do osiadłego miasta (z krokami), a spec sprawdza też, że w każdym oknie narysowano co najmniej jedną. Każdy punkt idzie do logu (`HEAP <punkt>`: czasy kafli i osiadania, klatki postoju i narysowane) i do załącznika od razu, więc przebieg, który stanie po drodze, mówi, dokąd doszedł.
- **Strona GPS porzucona.** `reset` trackera (nowa gra, wczytanie, brak celu) puszcza dzierżawy stron siatki, które czekają na kafle (`WalkGrid.release`). Strona dalej czeka na odpowiedź, o którą prosiła, więc spóźniona odpowiedź nie puszcza dzierżawy wziętej po niej, a następna potrzeba strony pyta o to, czego wtedy brakuje. Tracker woła `release` tylko po pierwszym wyszukiwaniu, więc gra bez celu nie buduje siatki. Zmiana celu i ponowne wyszukiwanie po drodze dzierżaw nie puszczają: nowe wyszukiwanie zwykle od razu potrzebuje tych samych stron, a puszczenie dałoby zwolnienie i ponowne pobranie tych samych kafli.
- **Metro przy przyjeździe.** Bez zmiany kodu: `arrive` puszczał już obie dzierżawy (B3c8d). Test sesji jedzie teraz do przyjazdu.

**Zmierzone.**
- Przeglądarka (`tiles-memory.spec.ts`, HEAD 56d324bd, load 15,8 → 2,3, 256 s): sterta start 733,6 MB, wschód nabrzeża 372,3 MB, powrót na start 749,2 MB (+2,1%). Kafle treści w pamięci: 12, 4 i 12, warstwy ruchu: 16, 14 i 16. Czasy punktu do osiadłego miasta: 65,7 s, 20,9 s i 87,2 s. Klatki postoju po teleporcie: 0, 0, 0. Jednorazowy spec z B3c8d dawał 734,8, 371,1 i 747,4 MB, czyli to samo w granicach szumu. Pamięć GPU i podział sterty na renderer i treść nie są mierzone.
- Po poprawce (`models=off`, okno do osiadania, HEAD po scaleniu main 59d9c22c, 175 s): sterta 570,9 / 208,5 / 582,8 MB (+2,1%), kafle treści 12 / 4 / 12, kafle w 4,9 / 5,3 / 3,8 s, osiadanie 15,8 / 6,3 / 58,2 s, klatki narysowane w oknie 13 / 18 / 34, postoju 0 / 0 / 0. Ten sam spec z modelami: 734,7 / 371,3 / 748,0 MB, 219 s.
- Złoty hash bez zmian (kod symulacji: jedna metoda strumienia tylko do odczytu).

**Testy.**
- `e2e/tiles-memory.spec.ts`: jak wyżej.
- `tiles-hold-session.test.ts`: jazda metrem z Podzamcza na nabrzeże do przyjazdu. Obie dzierżawy puszczone, a kafle startu, które dzierżawa stacji odjazdu trzymała przez jazdę, wychodzą w klatkach wokół peronu, bez odczytu ducha (plik 13 s).
- `gps-tiles-session.test.ts`: dzierżawa strony puszczona przy `reset` (drugi `reset` niczego więcej nie puszcza). Kafle przychodzą mimo to, a następne wyszukiwanie daje trasę jak tracker nad całym miastem.

**Sondy mutacyjne** (`docs/mutacje/b3c8d3.json`, `pnpm mutate`): `reset` bez puszczenia stron, `release` siatki bez działania, przyjazd metra bez puszczenia dzierżawy: padają 3 z 3 (HEAD 8853d280). Spec przeglądarki nie ma sondy, bo jedna runda to ok. 4 min.

**Wzorce i różnice.** Test wycieku pamięci przez powtórzenie drogi (pętla „zrób i cofnij”, jak w narzędziu Chrome DevTools „three snapshot technique”): stan po powrocie porównany ze stanem przed drogą. Różnica: porównanie sumy sterty po GC z progiem, bez porównania obiektów migawek, bo próg ma przetrwać szum przebiegów CI.

**Zostaje (B3c8d3b).**
- `keptSince` dla chunka bez kafla (W-3, Trasa Podziemna, uwaga v1677). Pamięć takiego chunka jest sprawdzana tylko wtedy, gdy licznik `left` urósł, więc reguła „żaden kafel nie wyszedł od `since`” dałaby to samo co dzisiejsze `false`. Zysk daje dopiero wiersz zależności chunka spoza kafli (które kafle czyta jego treść, np. szwy terenu z sąsiadami) z wypieku `map:bake`. Dziś zachowanie jest poprawne, a kosztuje ponowne liczenie po każdym wyjściu kafla. Kosztu nie mierzono.
- Gra po nowym wdrożeniu mapy w czasie sesji (B3c8d4, #1738).

#### Wykonanie (B3c8d3, 13.12)

Część przeglądarkowa B3c8d jako stały spec e2e, a do tego dwie dzierżawy, które zostawały: strona GPS porzucona i metro przy przyjeździe. `keptSince` dla chunka bez kafla przechodzi do B3c8d3b (podział 13.12: wymaga wiersza zależności z wypieku, czyli zmiany `map:bake` z przeglądem kuratora). Kod: sim `content/lublin/tiles.ts` (`MapTileStream.inMemory`); app `session-loop.ts` (`heldFrames`), `game-session.ts`, `session-deps.ts` (`SessionTiles.inMemory`, opcjonalne), `debug-api.ts` (`tiles()`), `gps/walk-grid.ts`, `gps/walk-pages.ts` (`release`), `gps/gps-tracker.ts`; e2e `tiles-memory.spec.ts`; `playwright.config.ts` (grupa 4).

**Jak działa.**
- **Pomiar pamięci jako stały spec (`e2e/tiles-memory.spec.ts`).** Nowa gra (seed 7), potem teleport na start, na wschód nabrzeża (QUAY) i znowu na start. Przed teleportem `tilesAt` przynosi kafle punktu, w tym samym zadaniu przeglądarki, więc żadna klatka nie pompuje między nimi wokół starego miejsca. W każdym punkcie spec czeka na osiadłe miasto i mierzy stertę JS po dwóch pełnych GC przez CDP oraz kafle w pamięci (`window.__seki.tiles()`: treść i warstwy ruchu z `MapTileStream.inMemory`). Sprawdza: kafle startu, których nabrzeże nie chce, są na nabrzeżu poza pamięcią; sterta na nabrzeżu niższa niż na starcie; po powrocie te same kafle co na starcie i sterta najwyżej 10% nad pierwszą (bez wycieku przez drogę); brak błędów strony. Liczby idą do załącznika `heap.json`, a `HEAP_OUT` zapisuje je też do pliku, więc kolejny krok porównuje je z main tym samym specem, bez pisania sondy od nowa.
- **Postój w pasie histerezy w przeglądarce (v1657).** `SessionLoop.heldFrames` liczy klatki, w których obraz stoi, bo kafle wokół gracza nie przyszły. Spec sprawdza, że po teleporcie z kaflami przyniesionymi wcześniej przez 30 klatek obraz nie stoi ani razu w żadnym z trzech punktów. Kafel trzymany w pasie histerezy nie chce więc warstwy ruchu, której nie ma. Wczytanie zapisu nad QUAY (miejsce z v1657) idzie przez ten sam `bring`, ale spec go nie rozgrywa: zapis z przeglądarki to osobny przepływ UI.
- **Grupa e2e.** Spec trwa ok. 4,3 min lokalnie przy load 15 (osiadanie miasta po powrocie na start to ok. 1,5 min), więc idzie do grupy 4, najkrótszej (plik w `GROUP_ONE`, tytuł z `B3c8d3` w `GROUP_FOUR`).
- **Strona GPS porzucona.** `reset` trackera (nowa gra, wczytanie, brak celu) puszcza dzierżawy stron siatki, które czekają na kafle (`WalkGrid.release`). Strona dalej czeka na odpowiedź, o którą prosiła, więc spóźniona odpowiedź nie puszcza dzierżawy wziętej po niej, a następna potrzeba strony pyta o to, czego wtedy brakuje. Tracker woła `release` tylko po pierwszym wyszukiwaniu, więc gra bez celu nie buduje siatki. Zmiana celu i ponowne wyszukiwanie po drodze dzierżaw nie puszczają: nowe wyszukiwanie zwykle od razu potrzebuje tych samych stron, a puszczenie dałoby zwolnienie i ponowne pobranie tych samych kafli.
- **Metro przy przyjeździe.** Bez zmiany kodu: `arrive` puszczał już obie dzierżawy (B3c8d). Test sesji jedzie teraz do przyjazdu.

**Zmierzone.**
- Przeglądarka (`tiles-memory.spec.ts`, HEAD 56d324bd, load 15,8 → 2,3, 256 s): sterta start 733,6 MB, wschód nabrzeża 372,3 MB, powrót na start 749,2 MB (+2,1%). Kafle treści w pamięci: 12, 4 i 12, warstwy ruchu: 16, 14 i 16. Czasy punktu do osiadłego miasta: 65,7 s, 20,9 s i 87,2 s. Klatki postoju po teleporcie: 0, 0, 0. Jednorazowy spec z B3c8d dawał 734,8, 371,1 i 747,4 MB, czyli to samo w granicach szumu. Pamięć GPU i podział sterty na renderer i treść nie są mierzone.
- Złoty hash bez zmian (kod symulacji: jedna metoda strumienia tylko do odczytu).

**Testy.**
- `e2e/tiles-memory.spec.ts`: jak wyżej.
- `tiles-hold-session.test.ts`: jazda metrem z Podzamcza na nabrzeże do przyjazdu. Obie dzierżawy puszczone, a kafle startu, które dzierżawa stacji odjazdu trzymała przez jazdę, wychodzą w klatkach wokół peronu, bez odczytu ducha (plik 13 s).
- `gps-tiles-session.test.ts`: dzierżawa strony puszczona przy `reset` (drugi `reset` niczego więcej nie puszcza). Kafle przychodzą mimo to, a następne wyszukiwanie daje trasę jak tracker nad całym miastem.

**Sondy mutacyjne** (`docs/mutacje/b3c8d3.json`, `pnpm mutate`): `reset` bez puszczenia stron, `release` siatki bez działania, przyjazd metra bez puszczenia dzierżawy: padają 3 z 3 (HEAD 8853d280). Spec przeglądarki nie ma sondy, bo jedna runda to ok. 4 min.

**Wzorce i różnice.** Test wycieku pamięci przez powtórzenie drogi (pętla „zrób i cofnij”, jak w narzędziu Chrome DevTools „three snapshot technique”): stan po powrocie porównany ze stanem przed drogą. Różnica: porównanie sumy sterty po GC z progiem, bez porównania obiektów migawek, bo próg ma przetrwać szum przebiegów CI.

**Zostaje (B3c8d3b).**
- `keptSince` dla chunka bez kafla (W-3, Trasa Podziemna, uwaga v1677). Pamięć takiego chunka jest sprawdzana tylko wtedy, gdy licznik `left` urósł, więc reguła „żaden kafel nie wyszedł od `since`” dałaby to samo co dzisiejsze `false`. Zysk daje dopiero wiersz zależności chunka spoza kafli (które kafle czyta jego treść, np. szwy terenu z sąsiadami) z wypieku `map:bake`. Dziś zachowanie jest poprawne, a kosztuje ponowne liczenie po każdym wyjściu kafla. Kosztu nie mierzono.
- Gra po nowym wdrożeniu mapy w czasie sesji (B3c8d4, #1738).

#### Wykonanie (B3c8d3b, 13.12)

`keptSince` dla chunka spoza kafli (uwaga v1677) z wierszem zależności z wypieku, a przy okazji uwaga weryfikatora v1740 o dzierżawie strony GPS przy zmianie celu. Kod: sim `content/lublin/tile-registry.ts` (`keptSince`, parametr `offTile`, typ `OffTileReach`), `tiles.ts` (`openMapTiles` podaje `OFF_TILE_REACH`), `tile-slot.ts` (opis kontraktu), tablica `content/lublin/off-tile-reach.generated.ts`; app `gps/gps-tracker.ts`. Gałąź zawiera scaloną gałąź #1740 (B3c8d3).

**Jak działa.**
- **Wiersz zależności chunka spoza kafli.** `pnpm map:bake` piecze `OFF_TILE_REACH`: kafle, które czyta treść każdego chunka bez kafla (`WORLD_CHUNKS` bez `tile`). Sonda jest ta sama co dla wierszy `CONTENT_REACH` (`fixtures/content-reach.ts`, `chunkReads` bez własnego kafla: każdy chunk każdego kafla notuje odczyt). Wiersze dziś: `nabrzeze-w3` to 9_0, 10_0, 9_1, 10_1 (teren nabrzeża pod rekwizytami hali), `stare-miasto-trasa-podziemna` to 1_-1, 1_0, 2_-1, 2_0.
- **`keptSince` w rejestrze.** Chunk z kafla: jego kafel z wierszem `CONTENT_REACH` (bez zmian; `holdsChunk` to ten sam warunek „cały wiersz w pamięci”). Chunk spoza kafli: jego wiersz `OFF_TILE_REACH`, wszystkie kafle w pamięci i żaden nie wyszedł od `since`, także gdy wrócił. Bez wiersza (rejestr testu albo narzędzia bez tablicy) `false`, czyli zachowanie sprzed zmiany. `holdsChunk` chunka spoza kafli zostaje `false`, bo czytają go strumień i tłum.
- **Dzierżawa strony GPS przy zmianie celu (v1740).** Potwierdzone sondą: cel daleko (1100, 770) czeka na stronę z kaflami spoza pamięci, potem cel obok startu kończy się trasą bez tej strony, a dzierżawa zostaje (1) także po dojściu kafli, bo strona puszcza ją dopiero przy malowaniu albo porażce. Tracker po końcu wyszukiwania woła `release` siatki. Wszystkie strony skończonego wyszukiwania są wtedy pomalowane albo padły, więc to, co trzymają strony czekające, należy do wyszukiwań porzuconych. Koszt: najwyżej jedno ponowne pobranie, gdy późniejsze wyszukiwanie wróci do tej strony.

**Pomiar kosztu ponownego liczenia (sonda sesji z `release`, seed 41).** Droga start, Trasa Podziemna, hala W-3, wschód nabrzeża, W-3, start, Trasa, W-3, start, Trasa (30 kroków na odcinek, 27 wyjść kafli): 10 498 zapytań `keptSince`, z tego 0 o chunk spoza kafli, przed zmianą i po. Na tej drodze żadna pamięć treści nie zapytała o chunk spoza kafli (rekwizyty hali i Trasy to listy modułu, których leniwe punkty zostają z liczbami; przyczyny braku odczytu chunka W-3 w `GroundChunks` nie sprawdzano), więc ponowne liczenie kosztowało 0. Zmiana domyka kontrakt dla pamięci, które kiedyś będą trzymać chunk spoza kafli. Gra bez zmian: `reach:equal` równe wobec origin/main (6 punktów, 900 kroków), złoty hash bez zmian.

**Testy.**
- `tile-world-memories.test.ts`: `GroundChunks` trzyma W-3 i Trasę przy wyjściu kafla spoza ich wierszy i puszcza każdy z kaflem swojego wiersza, a bez wierszy puszcza oba jak dotąd; rejestr nie trzyma W-3 wokół startu bez kafli nabrzeża, a trzyma Trasę; wyjście i powrót kafla wiersza po `since` daje `false`; `openMapTiles` daje rejestr z wierszami.
- `baked-terrain.test.ts`: „is the table” dla `OFF_TILE_REACH` (w `pnpm map:bake`).
- `gps-tiles-session.test.ts`: dzierżawa 0 po końcu nowego wyszukiwania i po dojściu kafli.

**Sondy mutacyjne** (`docs/mutacje/b3c8d3b.json`, `pnpm mutate`): 5/5 padają (chunk spoza kafli bez wiersza, wiersz bez warunku „w pamięci”, wiersz bez warunku „nie wyszedł od `since`”, gra bez wierszy spoza kafli, koniec wyszukiwania GPS bez `release`).

**Wzorce i różnice.** Zapisane zależności kroku budowania (depfile Make i Ninja), jak `CONTENT_REACH`. Różnica: wiersz jest kluczowany id chunka, nie kafla, bo chunk spoza kafli nie ma własnego kafla, który mógłby wyjść.

### 6. Teren per chunk, szwy parami
- `terrainOf(id)` liczy chunk leniwie; `SHAPED_TERRAIN` zostaje jako `lazyRecord` nad nim, a `groundY` bierze chunk pod punktem.
- `LAID` per chunk to czysta funkcja własnej siatki i list `PADS`, `RAMPS`, `DIG_PADS`, `FLIGHT_RAMPS`. Bloki `shapeGrid` już biorą tylko elementy w zasięgu (E1b), więc wynik jest ten sam.
- `WAY_RAMPS`: strome drogi czytają grunt chunków pod sobą, więc liczą się leniwie per droga, a chunk bierze drogi, które go dotykają.
- `underDecks`: przyczółki mostów per chunk z sąsiadami w zasięgu pomostu.
- `stitchSeams` przetwarza pary szwów (właściciel o grubszej siatce, przy remisie wcześniejszy w tabeli) w kolejności grubości siatki właściciela. Chunk C zależy więc od par, w których jest naśladowcą, a ich właściciele od par z jeszcze grubszymi siatkami. Domknięcie ma głębokość najwyżej liczby różnych rozmiarów siatki (dziś do 4).
- Liczenie per chunk:
  - lista par z indeksu (granice) i końcowych rozmiarów siatek; rozmiar wynika z predykatów `w3Grid`, `siteGrid`, `flightGrid` i `breakGrid` na pudełkach, bez kształtowania, co commit 2 sprawdza dla każdego;
  - potem globalna pętla zawężona do domknięcia C, na kopiach siatek, w tej samej kolejności.
- Test: każdy chunk liczony sam, we własnym grafie modułów, w trzech kolejnościach, równy `SHAPED_TERRAIN` co do bitu.
- Stan po B3c6d1e: szwy i spadki pod pokładami są upieczone jako łaty punktów chunka (`TERRAIN_BAKE`), a nie liczone parami w czasie gry; powód w „Wykonanie (B3c6d1e)”.
- Moduły, które czytają teren na najwyższym poziomie, liczą wtedy tylko chunki, których dotykają. Te, które czytają wiele chunków, przechodzą na leniwe od największych (`street-props`, `alchemia/front-plaza`, `alchemia/index`, `metro`).

#### Wykonanie (commit 2, 4.12)
`lublin/chunk-terrain.ts` (`chunkTerrain`) liczy chunk na żądanie; `SHAPED_TERRAIN` to `lazyMap` nad nim (mapa, nie rekord, bo czytelnicy biorą `get` i `keys`), `WAY_RAMPS` to `lazyArray`. Wynik jest co do bitu ten sam co przebieg przez całą mapę. Różnice wobec planu wyżej:
- **Pomosty.** `underDecks` obniża razem komórki o wspólnym narożniku pod pomostem, w każdej siatce, która go ma. Chunk liczy się więc ze spójną składową swoich komórek (przeszukanie po kluczach narożników), nie z „sąsiadami w zasięgu pomostu”. Pierwsza wersja brała całe chunki sąsiadów i rosła wzdłuż mostów (do 434 m).
- **Szwy.** Głębokość nie jest ograniczona liczbą rozmiarów siatki: przy remisie właścicielem jest wcześniejszy w tabeli, więc wzdłuż rzędu równych siatek zależność biegnie przez narożniki aż do początku tabeli. `stitchedChunk` bierze więc z wcześniejszego szwu tylko tę część, którą dany szew czyta (punkty w komórce właściciela wokół jego punktów). Zależności zostają przy narożnikach chunka.
- **Rozmiar siatki (odstępstwo od planu).** Rozmiar siatki sąsiada pochodzi z jego ukształtowanej siatki (`shaped(id).cell`), nie z predykatów na pudełkach. Chunk liczy więc także sąsiadów swoich właścicieli, czyli drugi pierścień.
  - Pomiar na 23 chunkach: chunk sam liczy mediana 6, najwięcej 12 siatek `laid` (zamiast 23), w czasie mediana 23 ms, najwięcej 66 ms. Cała mapa w nowym kodzie 109–153 ms, w starym 167 ms.
  - Tańsze predykaty dadzą jeden pierścień: zostawione na później, gdy pomiar przy całym Lublinie tego zażąda.
- **Rampy stromych dróg** liczy się osobno dla każdej drogi, a chunk bierze drogi w zasięgu `WAY_REACH` (16 m). Tego zasięgu pilnuje tylko test 23 chunków na obecnych danych: droga dłuższa albo bardziej stroma przy krawędzi chunka wymaga sprawdzenia go od nowa.
- **Globalne zostają:** listy `PADS`, `RAMPS`, `FLIGHT_RAMPS`, `DIG_PADS`, `STEEP_WAYS` (z `sites.ts`), pomosty `mapDecks` i wyszukiwanie chunka pod punktem. To przeglądy surowych danych, a nie kształtowanie siatek; podział przyjdzie z kaflami.
- **Testy.** Zamiast osobnego grafu modułów: osobna instancja `chunkTerrain` na każdy chunk (te same pamięci podręczne nie przeciekają) oraz trzy kolejności. Do tego 40 losowych układów siatek 10, 5, 2,5 i 1,25 m dla `stitchedChunk` (z przesunięciem rzędów, czyli ze szwami w kształcie T).
- **Sondy mutacyjne:** 7, z czego 6 czerwonych. Zielona to węższe okno odczytu właściciela (bez komórki). Bilinearna interpolacja na krawędzi siatki ma niezerową wagę tylko na linii szwu, więc okno z komórką to zapas na linie łamania (`breaks`).
- **Start bez zmian**, bo czytelnicy przy imporcie nadal wymuszają cały teren (3 pary przemiennie, load 1,1–1,3):
  - import `@seki/sim` 1473–1851 ms po, 1410–1632 ms przed;
  - `setup` 1645–1864 ms po, 1726–1919 ms przed;
  - `heapTotal` 233,4 MB po, 231,9 MB przed. Siatki pośrednie per chunk (`laid`, `shaped`, `decked`) zostają w pamięci, bo czytają je sąsiedzi.

### 7. `WORLD_STREET_PROPS` per chunk
- `clear[c]` (odsiew `clearOfGame`) jest lokalny.
- `kept[c]` zależy od straganów i miejsc postaci w zasięgu `STOCK_REACH` (2,6 m) i `FIGURE_REACH`, a `unhung` od kawałków w odległości 1 m. Chunk bierze więc `clear` sąsiadów, których granice są w tym zasięgu. Predykaty są ograniczone odległością, więc wynik jest ten sam.
- Rekord staje się `lazyRecord` po chunku. Czytelnicy, którzy wyliczają całość przy imporcie, dostają chunki, których dotyczą:
  - `furniture-index`: komórki per chunk leniwie;
  - `traffic` (`:191`), `activity-spots`, `crowd-seats`;
  - `district-targ`, `katedralny-detail`, `plac-zamkowy-*` (znane miejsca, czyli ich chunki);
  - `barrier-room` (`footprints`, `DOOR_WAYS`).

#### Wykonanie (commit 3, 4.12)
`chunkStreetProps(chunks, raw)` w `street-props.ts` liczy chunk na żądanie; chunki leżą w `SpatialHash` po granicach. `WORLD_STREET_PROPS` to `lazyRecord` nad nim. Wynik jest co do bitu ten sam co przebieg przez całą mapę (skróty `WORLD_STREET_PROPS`, `WORLD_SCENERY`, `GAME_PROPS` i reszta bez zmian). Różnice wobec planu wyżej:
- **Dwa pierścienie.** `kept` sąsiada potrzebuje `clear` jego własnych sąsiadów, a łańcuch może wisieć na kawałku sąsiada. Chunk czyta więc najwyżej dwa pierścienie (test pilnuje tego dla każdego z 23 chunków). Pudełko zasięgu łańcuchów to granice chunka razem z końcami jego łańcuchów, poszerzone o 1 m (`HOLD_REACH`).
- **Niezmiennik:** każdy surowy kawałek leży w granicach swojego chunka (dziś 0 wyjątków, test). Na nim opiera się wyszukiwanie sąsiadów po granicach.
- **Czytelnicy:**
  - `furniture-index`: komórki 16 m per chunk, scalane leniwie z chunków, które komórka przecina, w kolejności tabeli;
  - `barrier-room`: odciski i drzwi fasad per komórka 16 m, drzwi z zasięgiem 4 m (`DOOR_REACH`); drzwi bramy S7 i kapsuły zostają stałe (`GAME_DOOR_WAYS`);
  - `district-targ`, `plac-zamkowy-*`, `katedralny-detail`, `activity-spots`, `traffic` (przystanki w zasięgu 10 m od trasy) biorą kawałki ze swojego miejsca przez `streetPropsNear(box, reach)`.
- **Zostają przy całej mapie:** `SEAT_SPOTS` (`crowd-seats`) i `world-map` (`WORLD_SCENERY`) nadal przechodzą wszystkie chunki przy imporcie. Oba budują listy dla całego świata, więc podział przyjdzie z kaflami.
- **Testy** (`street-props-chunks.test.ts`): każdy chunk sam w osobnej instancji, trzy kolejności, oraz sztuczny podział każdego chunka siatką 5 × 5 (także z chunkami zwężonymi do pudełek ich kawałków, z przerwami między nimi), porównany z jednym dużym chunkiem; czytelnicy po komórkach porównani z listą z całej mapy.
- **Sondy mutacyjne:** 9, wszystkie czerwone. Zasięgi czytelników (drzwi 4 m, przystanki 10 m, ławki) na dzisiejszych danych niczego nie zmieniają, bo żaden taki kawałek nie leży w innym chunku niż ten, który przecina miejsce czytelnika. Pilnuje ich więc przypadek ułożony ręcznie poza miastem: chunki 2 m od siebie, drzwi, ławka i przystanki tuż za granicą sąsiada. Czytelnicy przyjmują do tego źródło mebli (`StreetSource`: gra albo własne chunki testu). Równość czytelników przed i po (skróty) sprawdzono osobno.
- **Start:** suma importu `@seki/sim` i `setup` bez zmian; budowa indeksu mebli przeszła z importu do pierwszych zapytań w `setup`. Liczby w opisie commita.

### 8. Zaparkowane auta i tłum (do decyzji przy commicie 9)
- Tłum: pasy już powstają per chunk (`streetLanes`, `squareLanes`). Globalne są tylko indeksy (`grids()` w `barrier-room`, `offBarriers`, `offKerbParks`), więc da się je podzielić z tym samym wynikiem.
- Auta: porządek jest globalny. `kerbCars` idzie po łańcuchach ulic przez wiele chunków, a każde auto zależy od wcześniejszych w odległości 8 m, które zależą od swoich wcześniejszych. Zasięgu tej zależności nie da się ograniczyć, więc dokładny podział nie istnieje. Opcje:
  - (a) zostawić globalnie: dziś 0,5 s, na całe miasto ok. 75 s, odpada;
  - (b) jednorazowa zmiana treści: auta kładzione per kafel, nakładanie sprawdzane w kaflu, a na krawędzi kafla przerwa przy krawężniku jak przy wjeździe (`JUNCTION_CLEAR`). Zmienia `PARKED_CARS` raz; flagi po miejscu (G-978) zostają ważne dla aut, które zostały.
- Rekomendacja: (b) w osobnym PR-ze, z `pnpm scan:diff`, przeglądem `topography-curator` i decyzją użytkownika.
- Decyzja użytkownika 4.12: (b), auta per kafel (`docs/decyzje.md`).
- Wykonanie: B3c4 (9.12, §5): działka aut to kafel mapy, ciało auta w działce z zapasem 0,2 m od krawędzi; `PARKED_CARS` zmieniło jedno auto (taksówka nabrzeża przesunięta o 1,02 m), zapis bez zmian (auto po miejscu).

### 9. Wzorce i różnice
- **Unreal World Partition** (komórki siatki ładowane wokół źródeł strumieniowania, HLOD dla dali). U nas:
  - chunki wybierane po odległości do granic, bo nie leżą w siatce;
  - jedno źródło, czyli gracz;
  - dwa pierścienie zamiast warstw HLOD, a rolę HLOD pełni `FarCity` i daleka siatka komórek `map-city`.
- **Unity Addressables** (katalog z kluczem i skrótem, ładowanie po kluczu). Indeks kafli jest katalogiem z geometrią. Treść chunka liczy się leniwie i synchronicznie z kafli w pamięci, nie asynchronicznie.
- **Hi/Lo i rezerwacja zakresów id**: jak w punkcie 3.
- **Object Pool** (Nystrom, GoF). Nie pulujemy widoków: meble i budynki są wsadowane per komórka 128 m, więc pojedynczy widok to wpis w danych, nie obiekt sceny. Przed miganiem chroni histereza pierścieni i budżet wejść na klatkę. Puli używa `SpatialHash` (wolne uchwyty) i tak zostaje.
- **Lazy Load / Ghost** (PoEAA) jak w E1b, teraz per chunk dla terenu, ulicy i scenerii.

### 10. Plan commitów
Bramki każdego commitu:
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`;
- testy sim, engine i app;
- skan glitchy bez nowych miejsc;
- złoty hash podłogi bez zmian;
- skróty dwunastu struktur miasta z E1b bez zmian, chyba że commit mówi inaczej;
- test dwóch równych przebiegów Lublina;
- pomiar przed i po: import, `setup`, heap; od commitu 4 także etap `city` w przeglądarce.

1. docs: ten ADR (osobny PR).
2. sim: teren per chunk z domknięciem szwów. Test: chunk sam, we własnym grafie, w trzech kolejnościach, równy całości.
3. sim: `WORLD_STREET_PROPS` per chunk i czytelnicy z punktu 7. Test per chunk i kolejności.
4. sim: `SceneryCatalog` i `RenderSync` z pierścieniami, na razie z dzisiejszymi id widoków (`5_000_000 + i` w kolejności dzisiejszej tablicy). Dziś całe miasto mieści się w pierścieniach, więc zbiór widoków po starcie jest ten sam co przed zmianą (test z fałszywym `RenderPort`). Test kolejności wejścia chunków: trzy kolejności i wyjście z ponownym wejściem dają ten sam stan portu.
5. engine: odpowiedniki per chunk z punktu 5, test kolejności `map-city`, migawka `npr-perf` bez zmian.
6. core i sim: sloty widoków per kafel. Test: dodanie kafla do sztucznego indeksu nie zmienia id widoków pozostałych kafli.
7. core i sim: sloty bytów per kafel (z tłumem i przechodniami).
   - Test: dodanie kafla nie zmienia id ani skrótów innych kafli.
   - Test pojemności.
   - Zapis sprzed commitu wczytuje się tak samo (punkt 4).
   - Złoty hash podłogi bez zmian; przebieg Lublina zmienia się raz, z opisem w commicie.
8. app: etap `city` w `prepare` czeka na pierścienie wokół startu. Kafle ładowane w `MAP_TILE_DRAW_RADIUS`, z ekranem błędu i ponowieniem (ryzyko z E1a). Podział: część A, B1, A2, C1, C2, B2, B3a (warstwa `map`, trasa GPS w plasterkach), B3b (sim per kafel: B3b1 teren i nawierzchnie, B3b2 treść ulicy: B3b2a drogi, parkingi i drogi serwisowe, B3b2b bariery, fara, targ i meble; B3b3 miejsca, klucze i sceny: B3b3a mury, zabytki i klucze, B3b3b leniwe miejsca i sceny: B3b3b1 miejsca i treść postaci, B3b3b2 sceny: B3b3b2a sceny w grafie modułów miejsc, B3b3b2b plany dnia i tłum z siecią ruchu, metrem i placem Alchemii, B3b3b2c sceny mapy świata, B3b3b2d indeks Alchemii, girlandy i indeks treści), B3c (rejestr z częścią miasta: B3c1 rejestr z duchami i histerezą, dalej B3c2–B3c8 według „Plan B3c”).
9. sim: auta per kafel według decyzji z punktu 8 (osobny PR, zmiana treści, `scan:diff`, kurator).

## Konsekwencje
- Gra liczy i rysuje tylko chunki w pierścieniach. Na dzisiejszej mapie (ok. 1 km średnicy) to nadal całe miasto, więc zysk w grze pojawi się dopiero z nowymi dzielnicami. Testy z fałszywym portem zyskują od commitu 4, jeśli umieszczą gracza z dala od reszty.
- Id bytów Lublina zmieniają się raz (commit 7), a id widoków raz (commit 6). Zapis, złoty hash podłogi i treść się nie zmieniają.
- Koszt: `RenderSync` i cztery części engine dostają stan per chunk, a do testów dochodzą testy kolejności. Zaparkowane auta wymagają jednorazowej zmiany treści (punkt 8).
- Ryzyko: wejście chunka w trakcie gry kosztuje jego leniwe liczenie (teren, ulica, bariery). Budżet 2 wejść na synchronizację i zapas pierścieni ponad LOD (50 m w bliskim, przy 50 m/s auta to 1 s) muszą to zmieścić; pomiar przy commicie 4 na chunku `krakowskie-2-0`.
