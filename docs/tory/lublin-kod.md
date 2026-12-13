# Mapa kodu toru Lublina (ADR-0114, ADR-0115)

Gdzie co leży w łańcuchu „mapa w kaflach”: pakiet, plik, kluczowa funkcja i jedna linia opisu. Mapa podaje tylko wskaźniki. Źródłem prawdy zostają kod i ADR-y: `docs/adr/0114-skalowanie-mapy-na-caly-lublin.md` (etapy E0–E5) i `docs/adr/0115-sceneria-i-id-per-kafel.md` (punkty 1–10, plan B3c i sekcje „Wykonanie”). Stan według `origin/main` 020a7a9b (B3c8c, #1694) z krokiem B3c8d (gałąź `feat/mapa-kafle-b3c8d`: gra zwalnia kafle, czytelnicy spoza pierścienia trzymają swoje).

Wzorzec: mapa kodu z ARCHITECTURE.md (A. Kladov, „ARCHITECTURE.md”, 2021) obok dziennika decyzji (ADR). Różnice: mapa obejmuje jeden tor (Lublin w kaflach), a nie całe repozytorium, i ma sekcję stanu łańcucha kroków. Jak u Kladova nazywa pliki i funkcje bez linków do linii, bo linie się przesuwają, a nazwy znajduje grep.

## Kontrakt (core, własność architekta)
- `packages/core/src/ports/map-tile-port.ts`: format i indeks kafli (`MapTileIndex`, `MapTilePort` asynchroniczny, `MapTileSyncPort` dla testów i narzędzi), promienie (`SCENERY_NEAR_RADIUS` 700 m, `SCENERY_FAR_RADIUS` 1500 m, `MAP_TILE_DRAW_RADIUS` równy promieniowi zdjęcia dalekiego pierścienia, `MAP_TILE_DRAW_UNLOAD_RADIUS` o ćwierć kafla dalej), `mapTilesWithin` (kafle z chunkiem w promieniu), `mapTilesHeld` (histereza wejścia i zdjęcia).
- `packages/core/src/world/tile-ids.ts`: `tileSlot`, `tileEntityId`: stałe sloty id per kafel (Hi/Lo, ADR-0115 p. 3).

## Dane na dysku
- `packages/app/public/map/`: `index.json` (kafle, chunki z granicami, bajty i sha warstw) i warstwy kafla `<id>.{chunks,props,map,traffic}.json` oraz `traffic-routes.json`. Warstwa `map` przychodzi zawsze dla wszystkich kafli, treść (`chunks`, `props`) i `traffic` tylko w pierścieniu.
- `tools/osm-import/src/tile-files.ts`: zapis i odczyt warstw (`layerFile`, `emitChunkLayer`, `emitMapLayer`, `tileOfChunk`); `tile-tables.ts` (`CITY_TABLES`) dla generatorów; `tiles-install.ts`: całe miasto z dysku przed modułami (setupFiles testów, narzędzia).
- `packages/sim/src/content/lublin/content-reach.generated.ts`: `CONTENT_REACH`, wiersz kafla to kafle, które czyta jego treść. Pieczone przez `pnpm map:bake` (test „is the table” w `packages/sim/test/baked-terrain.test.ts`, sonda `packages/sim/test/fixtures/content-reach.ts`, `contentReads`: zależności zapisane w trakcie, jak depfile Make/Ninja).

## Rejestr i strumień (sim)
- `packages/sim/src/content/lublin/tile-slot.ts`: `setLublinTables`, `lublinTables`: tablice miasta w slocie na `globalThis` (każdy graf modułów widzi te same). `LublinTables.missing`: strażnik wiersza (niżej); `mapTilesEntered` i `LublinTables.left`: liczniki wejść i wyjść kafli dla pamięci per chunk; `LublinTables.keptSince` (treść chunka bez wyjścia kafla z wiersza od danego licznika); `tilesLeftCheck`: wspólne sprawdzenie pamięci przed użyciem (licznik i tablice ze slotu przy każdym użyciu, v1663, B3c8b1).
- `packages/sim/src/content/lublin/tile-registry.ts`:
  - `MapTileRegistry`: tablice nad kaflami, chunk kafla spoza pamięci to duch (`ghostChunk`: id, dzielnica, granice, reszta rzuca błąd z nazwą kafla). Nad częścią miasta każdy chunk jest duchem, który napełnia się i opróżnia z kaflem; całe miasto od startu daje zwykłe obiekty i nic nie zwalnia (`letsGo`);
  - `wanted` (promień rysowania z wierszami `CONTENT_REACH`; histereza trzyma kafel w pamięci, nigdy nie dociąga), `toEnter`, `toLeave` (kafle do zwolnienia), `leave` (chunki wracają do duchów, wiersze mebli wychodzą, licznik `left`, B3c8a), `keptSince` (B3c8b1), `holds` (kafel pod punktem z całym wierszem), `missingAt`, `tilesOfChunks`;
  - `withContentReach`: kafle z dołączonymi wierszami.
- `packages/sim/src/content/lublin/tiles.ts`:
  - `openMapTiles(port, at?)`: rozruch (indeks, `map` wszystkich, treść `firstMapTiles`, ruch `TrafficRing.wanted`; bez `at` całe miasto);
  - `enterMapTiles`: wejście kafli z ponowieniem;
  - `MapTileStream` (`pump`, `ready`, `bring`, `missing`): strumień sesji, bez własnego pierścienia. Z opcją `release` `pump` zwalnia `toLeave` (`release`), poza kaflami z dzierżawą (`hold`, licznik odwołań po id kafla) i kaflami chunków punktu, a potem warstwy `traffic` z `TrafficLayers.toLeave` (B3c8b3b); gra włącza ją w `boot.ts` (B3c8d);
  - `holdAt(at: HoldAt)`: dzierżawa tego, co przynosi `bring(at)` (treść wokół punktu i kafle chunków z wierszami, warstwy pierścienia ruchu), albo samych kafli chunków (`{ chunks }`) (B3c8d); `bring` sam trzyma ją do rozstrzygnięcia (v1706);
  - `MAP_BOOT_AT`, `firstMapTiles`, `installMapTiles` (synchronicznie, testy), `installMapTilesAsync` (podgląd mapy).
- `packages/sim/src/content/lublin/traffic-layers.ts`: `TrafficRing` (pierścień warstw ruchu, szerszy od treści), `TrafficLayers` (sieć ruchu nad warstwami, histereza całej trasy bez dociągania; `leave`, `toLeave` z histerezą tras całych, `left`, `keptSince`, B3c8b3b); `traffic-slot.ts`: slot sieci na `globalThis` (`TrafficNet.left`, `keptSince`).
- `packages/sim/src/content/lublin/traffic-tiles.ts`: `TrafficTiles` (czytnik tabeli tras i warstw; `leave`: kawałki, węzły i krawędzie kafla wychodzą, trasy wracają do ducha, duch wypełniony opróżniany, trasa cała od startu z nowym duchem w slocie; `left`, `keptSince` po trasie, B3c8b3b).
- Pamięci trasy (B3c8b3b): `routesLeftCheck` (`content/traffic.ts`, jak `tilesLeftCheck` dla tras); `bends` i `sweeps` z erą (`systems/traffic-bodies.ts`, B3c8d), `samplesOf`, `stretchesOf`, `pointsBox` (`systems/traffic-body-stretches.ts`), plany trolejbusów w `vehiclePlan` (`world/traffic.ts`).
- `packages/sim/src/content/lane-graph.ts`: `LaneGraph` (graf policji z kafli, odczyt cały albo błąd z nazwą, B3c6b1).
- `packages/sim/src/world/dormant-restore.ts`: `savedChunks`: chunki śpiących z zapisu; wczytanie przynosi ich kafle (`tilesOfChunks`).
- `packages/sim/src/world/stream-catalog.ts`: `StreamCatalog` (szablony chunków liczone przy pierwszym pytaniu), `forgetTiles` (kafel, którego chunk stracił treść, zapomniany cały i liczony znowu od pierwszego chunka z tymi samymi id, B3c8b3a); `stream-keys.ts`: `KeyIndex`, `KeyedPlace` (miejsca z kluczem zostają rozwiązane, więc śpiący ma id i klucz bez liczenia chunka, `keyOf` najpierw pyta znane); `tile-entity-ids.ts`: `TileEntityIds.restart`.
- `packages/sim/src/world/ground-plan.ts`: `GroundChunks` (chunk gruntu czytany przy pierwszym odczycie, w mieście puszczany z treścią przez `tilesLeftCheck` razem z pokładami sąsiadów i mostami `kept`, `onDrop`), `ground.ts`: `GroundField`, `gentle-ground.ts`: `GentleBlocks.forget` (B3c8b3a).

## Leniwa treść i strażnik
- `packages/sim/src/content/lazy.ts`: `lazyRecord` (rekord liczony per klucz), `lazyHeight`, `lazyPlace` (wysokość punktu przy pierwszym odczycie, Virtual Proxy), `tilesIn` (strażnik: pierwszy odczyt nad kaflem bez całego wiersza rzuca z nazwą kafla i nic nie zapamiętuje, k1639); `lazyHeld` (wartość chunka puszczana z jego treścią) i `byChunk` w `lazyMap`, `lazyListedRecord`, `lazyRecord` (rekordy po id chunka, B3c8b1); punkt przeczytany trzyma tylko liczby (`valueOf` puszcza `compute` i `place`, B3c8b2).
- `packages/sim/src/content/builders.ts`: `placedLater` (rekwizyt sceny z wysokością przy odczycie).
- `packages/sim/src/content/lublin/terrain.ts`: `groundY` (teren chunka pod punktem); `chunk-terrain.ts`: `chunkTerrain`, `terrainOf` (teren chunka leniwie, szwy parami).
- `packages/sim/src/content/lublin/tile-memo.ts`: `TileMemo` (pamięć komórek, działek i chunków po id: wartość z chunkami, z których powstała, puszczana, gdy któryś nie jest już trzymany, B3c8b1), `ownChunk`, `chunksOfIds` (B3c8b2).
- Pamięci B3c8b2 (`TileMemo` albo rekord `byChunk`): bariery `LAID` i `WORLD_BARRIERS` (`world-barriers.ts`, klucz chunk i indeks linii jak `BARRIER_CUTS`), komórki drzwi, śladów i siatki aut (`barrier-room.ts`), komórki `crowd-barriers.ts`, pasy i `CROWD_CHUNKS` (`crowd.ts`), miejsca i siedzenia (`crowd-spots.ts`, `crowd-seats.ts`), `furniture-index.ts`, `chunkStreetProps` i `WORLD_STREET_PROPS` (`street-props.ts`), `STREET_PROPS_ON_WALLS` (`lamps-on-walls.ts`), ulice `streetChainsOf` i `chainsNearReads` (`lublin/roads.ts`), `perItem` (`lublin/terrain-items.ts`), `DeckGround.pieces` (`lublin/decks.ts`), komórki `world/vehicle/foot-zones.ts`. Zostają z decyzji o leniwych punktach: `activity-spots.ts`, `MAP_GAME_PROPS`, `SCENE_PROPS` (`world-map.ts`).
- `packages/sim/src/systems/crowd-system.ts`: chunk spoza strumienia z mieszkańcami nie pyta `CROWD_CHUNKS` (jego kafel mógł wyjść, B3c8b2).
- Ulice: `StreetChains.reads` i `chainsNearReads(box, reach)` (`lublin/roads.ts`): chunki wokół pudełka i chunki każdej ulicy, którą wymieniają, także ulicy bez łańcucha (v1669); `bridgeDecksOf` (`lublin/decks.ts`): kawałki pomostów chunka z ich `madeOf`, bez rekordu po chunku (B3c8b3a).
- `packages/sim/src/content/lublin/chunk-reach.ts`: `chunkReach`, `perChunk` (przez `tilesLeftCheck` puszcza chunki, których treści rejestr nie trzyma, B3c8a, B3c8b1), `chunksNearPoint`, `listedOnce`, `firstToList`: zapytania „chunki w zasięgu” po siatce; `map-chunks.ts`: `MAP_CHUNKS`, `MAP_REACH`, `BUILDING_OVERHANG`; `terrain-items.ts`: `LISTED_OVERHANG`, `CONTEXT` (zasięg z danych, B3c6d1e).

## Sceneria i id (sim, presentation)
- `packages/sim/src/presentation/scenery-sync.ts`: pierścienie bliski i daleki z histerezą (`SCENERY_*_RADIUS`, `*_UNLOAD_RADIUS`).
- `packages/sim/src/presentation/scenery-catalog.ts`: `SceneryCatalog`, `chunkedSceneryCatalog` (widoki per chunk, sloty id per kafel); `world-scenery.ts`; `render-sync.ts`: `RenderSync` (synchronizacja z `RenderPort` w pierścieniach).
- `packages/sim/src/world/tile-entity-ids.ts`: id bytów per kafel (ADR-0115 p. 3, commit 7).

## Renderer (engine)
- `packages/engine/src/renderer/mapcity/render-readers.ts`: `RENDER_READERS` (zasięgi czytelników renderera od granic chunka: zabytki, kaniony, widoki, słupy, schody, miejsca pamięci) i `RENDER_CONTEXT`. Jedyne źródło tych zasięgów dla testu i `ring:edge`.
- `packages/engine/src/renderer/mapcity/map-reach.ts`: `AT_SLACK`, `chunksNearBox`, `chunksNear`, `perMapChunk` (to `perChunk` z sim: puszczane z kaflem, B3c8c), `keyedAt`, `pointHeld` (treść pod punktem w pamięci): odczyty mapy wokół rysowanego chunka.
- Czytelnicy z zasięgiem: `landmarks/match.ts` (`LANDMARK_CONTEXT`), `canyon-plan.ts` (`SPAN_MAX`), `utility-poles.ts` (`STREET_REACH`), `steps-osm.ts` (`RUN_REACH`), `map-building.ts` (`remembranceNear`).
- `packages/engine/src/renderer/scenery-held.ts`: widoki scenerii trzymane per chunk i pierścień (`sceneryIndex` puszcza zakresy id kafla, który wyszedł); `map-city-slot.ts` liczy je przy `spawn` i puszcza przy `despawn` i `clear` także widok, którego miasto nie narysowało (obrys poniżej 3 punktów, B3c8d); `drones/lane-planner.ts`: trasy dronów z katalogu scenerii (części, kanion i plan puszczane z kaflem; grunt tylko nad treścią w pamięci, `pointHeld`, v1706).
- Pamięci renderera z kaflem (B3c8c): `places` (`steps-osm.ts`) i `DOGS` (`robodogs.ts`) jako `TileMemo`, `StreetProps.flush` z `tilesLeftCheck` (licznik `left` obok `mapTilesEntered`), `planSiteSigns` pomija elementy spoza pamięci. Narzędzia z `@seki/sim/lublin`: `tilesLeftCheck`, `TileMemo`, `perChunk`, `mapTilesLeft`.

## Sesja i rozruch (app)
- `packages/app/src/boot.ts`: rozruch `openMapTiles(port, MAP_BOOT_AT)` (kafle wokół startu) podany `MapTileStream` (B3c6d3b). `boot-tiles.ts`: `setBootTiles`; `map-tiles-fetch.ts`: port HTTP z `checkMapTileFormat`.
- `packages/app/src/boot.ts`: strumień z `release` (B3c8d). `map-tiles-fetch.ts`: `TILE_IDLE_MS`, żądanie bez bajtu przez limit jest przerwane i kończy się błędem (B3c8d, v1706).
- `packages/app/src/session-deps.ts`: `SessionTiles` (`ready`, `pump`, `bring`, `holds`, `holdAt`); bez `tiles` sesja działa nad całym miastem (testy, narzędzia).
- `packages/app/src/session-loop.ts`: `pump` co klatkę po synchronizacji renderera, krok i obraz stoją, gdy kafle wokół gracza nie są gotowe („block on slow streaming”), i wtedy `pump(at, false)` niczego nie zwalnia (pierścienie renderera są jeszcze przy starym miejscu, B3c8d).
- `packages/app/src/session-flow.ts` i `controllers/loading-controller.ts` (`bringTiles`): nowa gra i wczytanie czekają na etapie „Mapa” ekranu ładowania, z ponowieniem; dzierżawa punktu i śpiących do startu (B3c8d).
- `controllers/metro-controller.ts` (bilet czeka na kafle stacji; dzierżawa stacji docelowej i stacji odjazdu od biletu do przyjazdu, `stopHeld`, B3c8d), `hud-sync.ts` (`holds`: przestępstwa i grunt minimapy tylko nad treścią w pamięci, B3c8b1; `framing`: GPS szuka tylko w `frame`), `debug-api.ts` (`tilesAt`).

## GPS nad kaflami (app, B3c7)
- `controllers/gps-controller.ts`: `walkTiles` (strony proszą `SessionTiles.bring` z chunkami i punktem gracza).
- `gps/walk-pages.ts`: `pagedWalkGrid(source, tiles?)` (strona bez kafli czeka: `need` daje `PageState` `ready`/`wait`/`failed`; dzierżawy strony `holds` do pomalowania albo porażki, B3c8d), `WalkTiles` (`hold`), `heldWalkGrid`, `cityWalkGrid` (całe miasto).
- `gps/walk-paint.ts`: `walkPainter` (`paint`, `lacks`: strażnik chunków i środka części bryły, G-1262), `windowSolids` (części liczone per chunk, grunt pod częścią czytany tylko przy stronie), `PAINT_REACH`, `TOUCH`.
- `gps/route.ts`: `routeSteps` (pauza `WAIT` przy stronie czekającej na kafle), `AREAS` (etykiety obszarów z zalewów bez drogi, G-1117), `finish` (tylko siatka, która nie czeka).
- `gps/gps-tracker.ts`: plasterek klatki (`gpsSlice`) tylko w wywołaniu z klatki (`work`), `WAIT` kończy plasterek.

## Niezmienniki
- **CONTENT_REACH:** kafel wchodzi do pamięci razem z kaflami ze swojego wiersza. Treść kafla czyta tylko te kafle (test „is the table”, `pnpm map:bake`).
- **RENDER_READERS:** każdy odczyt renderera wokół rysowanego chunka trafia w kafle pierścienia (`map-reach-readers.test.ts` w engine, `pnpm ring:edge`: 0 braków).
- **Leniwe wysokości:** punkt liczy wysokość przy pierwszym odczycie. Strażnik `tilesIn` w `lazy.ts` rzuca nad kaflem bez całego wiersza i niczego nie zapamiętuje (`tile-registry-scenes.test.ts`).
- **Histereza:** kafel wchodzi w `MAP_TILE_DRAW_RADIUS`, a zostaje do `MAP_TILE_DRAW_UNLOAD_RADIUS`. Histereza trzyma, nigdy nie dociąga (`wanted`, `TrafficLayers.toEnter` bez `whole`).
- **Duchy:** gra nad kaflami wokół punktu nie czyta ducha ani przy imporcie, ani przy setup, ani w krokach (`packages/app/test/import-over-ring.test.ts`, 8 punktów). Świat jest równy grze nad całym miastem.
- **GPS nad kaflami:** strona maluje się tylko nad kaflami w pamięci, a brakujące dociąga (`lacks`). Trasa niepusta jest równa trasie nad całym miastem (`gps-tiles-session.test.ts`: trasy z Nabrzeża i trasa ze startu nad kaflami QUAY, której strony dociągają kafle). Wyszukiwanie bez drogi zalewa obszar raz (`gps-areas.test.ts`).
- **Wyjście i powrót kafla:** gra, która zwalnia kafle (`release`) w drodze start, wschód nabrzeża, start, ma po każdym odcinku stan zapisu i świat równe grze nad całym miastem, bez odczytu ducha (`tiles-leave-session.test.ts`, 3 ziarna). `perChunk` liczy chunk po powrocie od nowa (`tile-leave.test.ts`).
- **Pamięci treści z kaflem (B3c8b1):** każda pamięć z listy b1 rzuca odczyt nad kaflem, który wyszedł (nic nie trzyma), trzyma kafle, które zostały, daje miasto po powrocie, a kafel wracający z inną treścią (bez parkingów) daje tę treść, także gdy wyszedł i wrócił między dwoma użyciami (`tile-memories.test.ts`, moduły po `vi.resetModules`).
- **Pamięci treści B3c8b2:** to samo dla pamięci b2 nad rejestrem z wierszami `CONTENT_REACH` (`ringOf`): czytelnik rzuca także po wyjściu kafla z wiersza swojego chunka, kafel wracający bez parkingów, barier i mebli daje treść świeżego grafu, a linie barier przez granicę chunka i kafla (płot na nabrzeżu, mur pod Archikatedrą T-251) są po powrocie raz, jak w mieście (v1635). Pomost liczy kawałki z biegów chunków innych kafli i ma je w `madeOf` (v1667). Leniwe punkty i rekwizyty gry zostają z liczbami (`tile-memories.test.ts`).
- **Pamięci świata B3c8b3a:** katalog rzuca odczyt szablonów chunka nad kaflem, który wyszedł, zna id i klucz śpiącego bez liczenia chunka i po powrocie daje te same id; kafel wracający bez parkingów daje szablony świeżego katalogu nad tą treścią. Grunt rzuca wysokość i most nad kaflem, który wyszedł, a po powrocie daje to samo (`tile-world-memories.test.ts`). Wartość zrobiona z chunka kafla spoza wiersza (wiersze okrojone) wychodzi z tym kaflem: kawałki pomostu, ulice chunka, komórka stref pieszych (`tile-memories.test.ts`, v1669). Gra, która zwalnia kafle startu i dostaje je z powrotem bez parkingów, ma bryły tych kafli jak gra nad nimi od startu (`tiles-leave-session.test.ts`, sonda B3c8a).
- **Warstwy ruchu z kaflem (B3c8b3b):** kafel, który wychodzi, zabiera kawałki, węzły i krawędzie, a jego trasy są duchami z nazwą kafla; powrót daje stan czytnika nad tymi kaflami, a `toLeave` trzyma trasy całe ćwierć kafla za pierścieniem (`traffic-leave.test.ts`). Pamięci trasy w systemach dają po powrocie kafla z innymi kawałkami to, co świeży graf modułów (`traffic-route-memories.test.ts`); gra z `release` zwalnia też warstwy ruchu i jest równa grze nad całym miastem (`tiles-leave-session.test.ts`).
- **Pamięci renderera z kaflem (B3c8c):** odczyt renderera nad kaflem, który wyszedł, rzuca z nazwą kafla. Po powrocie wynik jest równy miastu, a po powrocie z inną treścią równy świeżemu grafowi modułów (słupy i `keyedAt` osobno, B3c8d). Indeks scenerii (także chunk inny niż pierwszy), bloki mebli z psami i planer dronów (także przy tym samym pierścieniu) patrzą znowu po wyjściu kafla, także gdy już wrócił; pies wychodzi z chunkiem, którego mury czytał (`renderer-tile-memories.test.ts`).
- **Dzierżawy (B3c8d):** gra z `release` puszcza kafle spoza pierścienia gracza poza dzierżawami. Strona GPS daleko od gracza maluje się z dzierżawą i ją puszcza (`gps-tiles-session.test.ts`), wczytanie przy wolnym porcie kończy się, a jazda metrem nie czyta ducha przy stacji odjazdu (`tiles-hold-session.test.ts`). Dzierżawa trzyma warstwę ruchu kafla bez treści, `release` nie zwalnia warstw obok treści chcianej, a niepobranej, a `holdAt` trzyma treść, warstwy i kafle chunków (`traffic-leave.test.ts`). Chunk z widokiem bez rysunku nie jest trzymany po wyjściu z pierścieni (`lane-wiring.test.ts`).
- **Równość z main:** krok bez zmiany reguł daje grę per chunk równą main co do bitu (`pnpm reach:equal`), złoty hash, `hashes:check`, `tables:check` i skan bez nowych miejsc.

## Testy (gdzie szukać)
- sim: `tile-registry*.test.ts`, `tile-leave.test.ts`, `tile-memories.test.ts`, `tile-world-memories.test.ts`, `map-tiles.test.ts`, `traffic-layers.test.ts`, `traffic-tiles.test.ts`, `traffic-leave.test.ts`, `traffic-route-memories.test.ts`, `police-over-tiles.test.ts`, `places-ghosts.test.ts`, `lazy-*.test.ts`, `scenery-rings.test.ts`, `scenery-tile-ids.test.ts`, `tile-entity-ids.test.ts`, `tile-ids-save.test.ts`, `baked-terrain.test.ts`.
- engine: `renderer-tiles.test.ts`, `map-reach-readers.test.ts`, `detail-tiles.test.ts`, `renderer-tile-memories.test.ts` (B3c8c), `lane-wiring.test.ts` (chunki trzymane po skoku, B3c8d).
- app: `import-over-ring.test.ts` (Z5), `tiles-leave-session.test.ts` (B3c8a), `tiles-hold-session.test.ts` (B3c8d), `map-tiles-fetch.test.ts`, `scenery-rings-session.test.ts`, `gps-tiles-session.test.ts`, `gps-areas.test.ts`, `gps-slices.test.ts`, `walk-pages.test.ts`; pomocnicy `test/fixtures/ring-ghosts.ts` (`shutRing`, `diskPort`, `noteGhostReads`, `noteBrings`).

## Narzędzia przeglądu i pomiaru (`tools/review-probes`, README tam)
- `pnpm reach:equal <ref>`: gra per chunk równa refowi co do bitu, ok. 45 s.
- `pnpm ring:edge [<ref>]`: odczyty renderera w pierścieniu `CONTENT_REACH`, zapas zasięgu, zmiany pierścienia wobec refu, ok. 5 s.
- `pnpm lublin:pomiary --ref <ref> --out <katalog>`: wszystkie miary kroku naraz (ADR-0122 P1); `pnpm bench:memo` (przypadki w `tools/bench-ab/src/memo-cases.ts`, z pamięciami trasy `mayMeet` i `vehiclePlan`).
- `pnpm tiles:measure [--ref <ref>]`: kafle i bajty przy rozruchu w punkcie, czas otwarcia i sesji, odczyty duchów, kafle dociągnięte i w pamięci po N krokach, ok. 40 s na drzewo.
- Obok: `pnpm hashes:check`, `pnpm tables:check`, `pnpm scan:diff origin/main report`, `pnpm map:bake`.

## Stan łańcucha B3c (12.12)
- Scalone: B3c1–B3c5 (rejestr z duchami i histerezą, czytelnicy całego miasta per chunk, auta i sieć ruchu per kafel), B3c6a–c (pierwsze użycie list, graf policji, `traffic-system` nad kaflami, auta przy krawężniku), B3c6d1–B3c6d2, B3c6d1d (`CONTENT_REACH`), B3c6d1e kroki 1–6 (#1617, #1626, #1632, #1635, #1639, #1640: zasięgi z danych, `RENDER_READERS`, leniwe wysokości ze strażnikiem), B3c6d3 (#1643: sesja nad `MapTileStream`, etap „Mapa”), B3c6d3b (#1650: rozruch nad kaflami wokół startu, czytelnicy renderera, ponowienia z odstępem).
- Scalone też: B3c7 (#1657: strona GPS czeka na swoje kafle ze strażnikiem chunków i środka części, G-1262, etykiety obszarów z zalewów, G-1117, plasterek raz na klatkę).
- Scalone też: B3c8a (#1663: `MapTileRegistry.leave`, `MapTileStream` z `release` i `hold`, `perChunk` czyszczone z kaflem; gra nie włącza zwalniania).
- Scalone też: B3c8b1 (#1667: `tilesLeftCheck`, `keptSince`, `TileMemo`, `lazyHeld`, teren, pomosty, meble, komórki, auta i pola `WORLD_CHUNKS` puszczane z kaflem; minimapa bez odczytu gruntu nad kaflem spoza pamięci).
- Scalone też: B3c8b2 (#1669: bariery z warunkami v1635, tłum, meble świata, ulice, `foot-zones`, `terrain-items`, `DeckGround.pieces` puszczane z kaflem; leniwe punkty i rekwizyty gry zostają z liczbami).
- Scalone też: B3c8b3a (#1677: katalog strumienia, śpiący, `GroundField`, sonda `carParks: []` w teście sesji, warunki v1669).
- Scalone też: B3c8b3b (#1682: warstwy ruchu z kaflem, `routesLeftCheck`, warunki v1677).
- Scalone też: B3c8c (#1694: pamięci renderera, `perMapChunk`, `places`, `DOGS`, `sceneryIndex`, bloki mebli, `LanePlanner`, `planSiteSigns`).
- W toku: B3c8d (`feat/mapa-kafle-b3c8d`): `release` w grze z dzierżawami (strony GPS, wczytanie, metro), limit czasu żądania, warunki v1682 i v1694.
- Dalej: B3c7b (etykiety spójnych obszarów liczone przy imporcie, zmienia pliki mapy, przegląd kuratora), B3c8d2 (pamięć jako stały pomiar i postój w pasie histerezy w przeglądarce, test sesji `HeldScenery` z `RenderSync`, sha warstw przy powrocie); podział w tabeli planu ADR-0115.

## Jak aktualizować
Autor kroku ADR-0114 albo ADR-0115 poprawia tę mapę w swoim commicie `docs:`: nowy albo przeniesiony plik czy funkcja, nowy niezmiennik z testem, nowe narzędzie i wiersz „Stan łańcucha”. Tylko wskaźniki (plik i funkcja, jedna linia), bez kopiowania kodu i liczb, które żyją w ADR-ze. Weryfikator sprawdza grepem, że nazwy z mapy istnieją na gałęzi.
