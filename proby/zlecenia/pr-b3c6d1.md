## Co
B3c6d1 (ADR-0115): świat symulacji przy `setup` czyta tylko chunki wczytanych kafli: teren symulacji, `groundY`, pasy tłumu, auta i bariery. Pozostałe czytelniki (W-3 w `StreamCatalog`, nawigacja Alchemii, miejsca tłumu, `clearOfGame`, meble, szwy, `bridges`) opisane w ADR-0115 jako B3c6d1b. Wzorce: World Partition, Virtual Proxy i duch (GoF, PoEAA), Spatial Partition (siatka 16 m dla `groundY`).

## Pomiar przed i po

Sonda `scratchpad/b3c6d1/probe/p-setup.test.ts` (wyniki `setup-before-*`, `setup-a3-*`, podsumowania `summ-before.txt`, `summ-a3.txt`): `Simulation.create` z pełnym tłumem i ruchem, gracz postawiony w punkcie przed załadowaniem modułów, bez rozgrzewki; chunki spoza kafli treści jako pułapka zapisująca odczyt pola (poza id, district, bounds) ze stosem; `props` tak samo; sieć ruchu pierścienia z trasami niepełnymi jako pułapka i `tilesNear` zapisującym kafel spoza pierścienia. Liczby to odczyty duchów w `setup`, pierwszym kroku i krokach 2–30.

| czytelnik | start przed / po | Nabrzeże przed / po | QUAY przed / po |
|---|---|---|---|
| GroundField (teren i pomosty w konstruktorze) | 129 / 0 | 389 / 0 | 547 / 0 |
| tilesNear (pasy tłumu przez barrier-room i crowd-system) | 0 / 0 | 10 877 / 0 | 12 708 / 0 |
| trasy-duchy (use, ownWay) | 0 / 0 | 116 / 0 | 224 / 0 |
| pola tłumu chunków | 0 / 0 | 62 / 1 | 65 / 0 |
| teren przez innych czytelników (W-3 w StreamCatalog, nawigacja Alchemii worldNav, miejsca aktorów, meble ulic, bariery) | 0 / 129 | 3 / 392 | 3 / 305 |
| meble i clearOfGame | 12 / 12 | 39 / 38 | 57 / 0 |
| razem (najdalszy chunk od pierścienia) | 141 / 141 (1380 m) | 11 486 / 431 (723 m) | 13 604 / 305 (2281 m) |
| w tym kroki po setup | 0 / 0 | 0 / 0 | 13 604 / 0 |

`groundY`, lamp-hosts, byLane i GAME_ACTORS wprost: 0 odczytów duchów już na main (district-m0 widać w clearOfGame). Na starcie liczba bez zmian, zmienia się czytelnik: odczyty terenu nabrzeża przez GroundField przeszły na W-3 w katalogu (124) i miejsca aktorów (5), które na main trafiały w tablice już wypełnione przez GroundField. Nad QUAY zostaje tylko nawigacja Alchemii (305).

Inne liczby:
- czas (sonda, jeden przebieg, szum ok. 10%): setup startu 1,57 → 1,15 s, setup Nabrzeża 1,77 → 0,76 s, pierwszy krok nad QUAY 1,40 s → 29 ms;
- rozmiar paczki (build gałęzi): `main` 987,18 kB (gzip 302,81 kB), `settings` 3454,02 kB (gzip 1073,18 kB); z main nie porównany (bez budowy main), nowe tablice to 2,1 kB źródła;
- nowe tablice: `ground-plan.generated.ts` 1,8 kB (19 pomostów z 5 chunków), `crowd-reach.generated.ts` 0,3 kB;
- skan: 77,5 s (346 testów), suma 4809 → 4809;
- mapa: 0,95 km² bez zmian;
- pamięć: nie mierzona.

## Zmiany

- `packages/sim/src/world/ground-plan.ts` (nowy): `GroundPlan` i `GroundChunks`. Granice chunków od razu, teren i pomosty przy pierwszym pytaniu, zapis rekordu dopiero po udanym odczycie (k1498). `decksOf` (pomosty własne i sąsiadów, których pudełko z planu sięga granic), `flightsOf`, `planned`.
- `packages/sim/src/world/ground.ts`: czwarty argument `plan`. Bez niego czyta od razu jak dotąd (małe światy). Klasa nadal ma 20 członków.
- `packages/sim/src/world/gentle-ground.ts`: granice i funkcja terenu zamiast chunków.
- `packages/sim/src/world/streaming.ts`: plan miasta dla `WORLD_CHUNKS`.
- `packages/sim/src/content/lublin/ground-plan.ts` i `ground-plan.generated.ts` (nowe): plan pieczony przez `pnpm map:bake`.
- `packages/sim/src/content/lublin/terrain.ts`: `groundY` po siatce 16 m (`chunksNearPoint(MAP_REACH, 0, 0)`).
- `packages/sim/src/content/crowd.ts`: `crowdLanesOf(chunk)`, `CROWD_CHUNKS` po pasach chunka, `carSegments` z wierszy tabeli; `crowd-spots.ts` (nowy) z `CROWD_SPOTS` (limit 500 linii: 499 → 415).
- `packages/sim/src/content/crowd-reach.generated.ts` (nowy): `CROWD_LANE_OVERHANG` 1,34 m.
- `packages/sim/src/content/parked-fit.ts`: `laneGrid` z wierszy tabeli.
- `packages/sim/src/content/barrier-room.ts`: siatka pasów tłumu per chunk; z listy komórki 16 m bariera układa pasy tylko chunków, których granice leżą w jej zasięgu plus przewieszka (po osiach). Wynik ten sam, a bariera przy krawędzi kafla nie czyta chunka-ducha za nią (bez filtra 76 błędów ducha `stare-miasto-1-1` wokół Nabrzeża).
- `packages/sim/src/world/crowd.ts`: pasy chunka z `crowdLanesOf`.
- `packages/sim/src/systems/crowd-system.ts`: chunk spoza strumienia bez żywych mieszkańców pomijany przed `CROWD_CHUNKS`.
- `tools/merge-main.sh`: `crowd-reach.generated.ts` na liście tablic `map:bake`.

Dowody równości: złoty hash bez zmian (determinism zielony bez `-u`, z testem dwóch przebiegów Lublina), `hashes:check` zielony; sonda `scratchpad/b3c6d1/probe/p-equal.test.ts` na kopii main be30b4ce i na gałęzi daje identyczne skróty pasów tłumu (53), barier wszystkich chunków (3315), `PARKED_CARS` (302), `CROWD_CHUNKS` i świata po setup i 60 krokach nad startem, Nabrzeżem i QUAY (1184 / 560 / 7 encji; wyniki `probe/equal-head.txt`, `probe/equal-main.txt`, kopia main usunięta); plan pieczony równy `planOf(WORLD_CHUNKS)`, pasy wszystkich chunków razem równe `crowdLanes()`, `decksOf` każdego chunka i szybu równe wyroczni main (`decksReaching` w teście), świat nad Nabrzeżem po setup i 20 krokach (id, komponenty, miejsce każdej encji) równy temu samemu światu nad całym miastem.

## Testy (dopisane do istniejących plików)

- `packages/sim/test/tile-registry-readers.test.ts`, describe „the simulation's ground over the map tiles' registry (ADR-0115 B3c6d1)”: GroundField z planem nad rejestrem wokół startu bez odczytu, równy miastu w punktach startu, błąd z nazwą na nabrzeżu dwa razy i dla `bridges`, po wejściu kafli równy miastu (1,0 s); `decksOf` równe wyroczni (2 ms); `groundY` czyta granice tylko chunków z komórki 16 m (0,5 s).
- `packages/sim/test/baked-terrain.test.ts`: plan terenu (26 ms) i przewieszka pasów tłumu (1,1–2,9 s) to tablice z danych; bariera znajduje każdy punkt pasa w zasięgu, także pasa wystającego poza chunk (33 ms).
- `packages/sim/test/tile-registry-readers.test.ts`: bariera we wczytanych chunkach 2,2–6 m od chunka-ducha wokół Nabrzeża bez błędu i jak w mieście (0,1 s).
- `packages/sim/test/traffic-asked.test.ts` (W5b, zmiana testu): rozgrzewa pasy per chunk (`crowdLanesOf`) zamiast całego miasta przed barierami, jak dotąd. Bez tego test padał w pierwszym `test:rerun` (bariera chunka kafla 2_-1 układała pasy sąsiedniego chunka kafla 2_1, a pytania tłumu 2,6 m liczyły się jako pytania barier). To dopasowanie oprzyrządowania do pamięci per chunk, nie osłabienie: oba testy W5b mierzą dalej te same pytania tłumu, aut i barier.
- `packages/sim/test/traffic-layers.test.ts`, describe „the world's setup over the traffic's ring (ADR-0115 B3c6d1)”: świat nad Nabrzeżem z pułapkami od początku (trasy niepełne, kafle ruchu spoza pierścienia, teren i pomosty chunków spoza kafli czytane przez teren symulacji), równy światu nad miastem (3,2 s); `byLane` i `onCarLane` przy kawałkach tras niepełnych w pierścieniu czytają tylko wiersze (0,1 s).

Limit testu 20 s, najdłuższy nowy 3,2 s (16%).

## Sondy mutacyjne

`scratchpad/b3c6d1/mut/mut.py`, wyniki `scratchpad/b3c6d1/mut/wyniki.txt`, logi `mut/*.log`. Kolumny: test integracyjny (traffic-layers), testy czytelników (tile-registry-readers), tablice (baked-terrain).

| mutacja | wynik |
|---|---|
| m1 streamer bez planu | czerwony (integracyjny) |
| m2 rekord chunka zapisany przed odczytem | czerwony (czytelnicy) |
| m3 `decksOf` bez sąsiadów | czerwony (czytelnicy) |
| m4 plan czytany od razu mimo podania | czerwony (integracyjny, czytelnicy) |
| m5 `groundY` po wszystkich chunkach | czerwony (czytelnicy) |
| m6 `laneGrid` z tras | czerwony (integracyjny, drugi test) |
| m7 `carSegments` z tras | czerwony (integracyjny, drugi test) |
| m8 przewieszka 0 w filtrze barier | czerwony (tablice) |
| m9 crowd-system pyta o tłum chunka spoza strumienia | czerwony (integracyjny) |
| m10 siatka pasów barier z całego miasta | czerwony (integracyjny, traffic-asked, czytelnicy) |
| m11 pasy chunka w world/crowd z całego miasta | czerwony (integracyjny) |
| m12 inna wysokość w planie | czerwony (czytelnicy, tablice) |
| m13 inna przewieszka w tablicy | czerwony (tablice) |
| m14 pasy chunka bez pasów scen | czerwony (tablice) |
| m15 przewieszka 0 w liście komórki | zielony, równoważna |
| m16 bariera bez filtra granic chunka | czerwony (czytelnicy) |

m15 jest równoważna: lista komórki bierze zapas 8 m, który mieści dziś zasięg barier (do ok. 1,6 m) z przewieszką 1,34 m, a granice chunka i tak sprawdza filtr. Wszystkie mutacje puszczone na końcowym kodzie (7cb8476f); pierwsza runda w `mut/wyniki-runda1.txt`.

## Wzorce i różnice (pełniej w ADR-0115)

- World Partition (Unreal): teren symulacji zna z góry każdą komórkę (granice i plan), treść czyta przy pierwszym pytaniu; kafle wchodzą rejestrem, bez osobnego „streaming source”.
- Virtual Proxy i Lazy Load (GoF; Fowler, PoEAA): chunk w `GroundChunks` i pasy w `crowdLanesOf` liczone przy pierwszym odczycie; nieudany odczyt niczego nie zapamiętuje (k1498), błąd ducha z nazwą idzie do wołającego.
- Spatial Partition (Nystrom, GPP): `groundY` i bariery pytają siatkę 16 m; zasięg barier powiększony o przewieszkę pieczoną z danych.
- Pieczenie z testem równości (jak `metro-ground.generated.ts`): plan i przewieszka przez `map:bake` i `merge:main`, bez ręcznej listy.

## Bramki (logi w `scratchpad/b3c6d1/gates/`)

| bramka | wynik | log |
|---|---|---|
| typecheck | 0 | `typecheck.log` |
| lint | 0 | `lint.log` |
| depcheck | 0 | `depcheck.log` |
| code-health | 0 | `code-health.log` |
| test:related | 0, 285 testów | `test-related.log` |
| determinism (złoty hash bez `-u`, dwa przebiegi Lublina) i testy terenu, pasów, traffic-asked, traffic-layers | 0, 15 plików, 111 testów | `determinism-ground.log` |
| map:bake | 0, po nim 0 zmienionych plików | `map-bake.log`, `after-bake-status.txt` |
| hashes:check | 0, wszystkie skróty zgodne | `hashes.log` |
| tables:check | 0, 67 tablic | `tables.log` |
| orto:diff origin/main HEAD | 0 m², 0 punktów, pomosty 19 bez zmian | `orto.log` |
| skan | 0, 346 testów | `scan.log` |
| scan:diff origin/main report | 4809 → 4809, 0 nowych, 0 ubyłych | `scan-diff.log` |
| test:rerun sim core app persistence | OK, 702 pliki, 4850 testów, 0 padniętych | `test-rerun.log` |
| build | 0 (`dist` usunięty) | `build.log` |

Bramki puszczone na 7595486c (ostatni commit z kodem); a93221af zmienia tylko ADR. Pierwsza runda (na 8ad08c76) w `gates/runda1/`: wszystko zielone poza `test:rerun`, gdzie padł `traffic-asked.test.ts` (opis wyżej), oraz wcześniejszymi depcheck (cykl `ground-plan.generated.ts` ↔ `ground-plan.ts`) i code-health (GroundField 23 członków), poprawionymi w 21e0179f.

## Czego nie sprawdzono

- Pełne `pnpm test:coverage` i e2e (zmiana w sim bez renderera; CI po otwarciu PR).
- Pamięć i rozmiar paczki względem main (bez budowy main).
- Czasy sondy to jeden przebieg na maszynie współdzielonej z innymi agentami.
- Zapis: format bez zmian (żaden plik persistence ani `SAVE_SCHEMA_VERSION`), sprawdzony tylko testami persistence w `test:rerun`.
- Sonda „po” mierzy tylko start, Nabrzeże i QUAY, nie siatkę punktów.

## Obszary cudze

Tylko sim (własność Simulation/ECS), `tools/merge-main.sh` (Infra, jedna linia listy tablic) i ADR-0115 (Architekt, sekcja wykonania). Bez zmian w `systems/ai`, `package.json`, persistence, app, engine.

## Uwagi do kolejnych kroków

B3c6d1b (lista w ADR-0115): W-3 w `StreamCatalog` liczony od razu (124 odczyty na starcie), nawigacja Alchemii `worldNav()` w konstruktorze streamera (305 nad Nabrzeżem i QUAY), `CROWD_SPOTS`/`SEAT_SPOTS`/`ACTIVITY_SPOTS` jako całe listy, `clearOfGame` (miejsca gry, bloki district-m0, myjnia), `CROWD_BLOCKS`, meble przechodnio (do 723 m), zasięg szwów terenu z danych, `bridges` przy strzale i `deckLanding` (pierwsze pytanie czyta 5 chunków mostów), test integracyjny zera odczytów z rejestrem zamkniętym od początku.

B3c6d2 (policja D1–D6): bez zmian w tym kroku. Test `traffic-layers` dostał pułapkę `far` w `ringNet`, przydatną do D5 (kafle czytane przez `laneRoute`, `startsToward`, `wayBack`).

B3c6d3 (rozruch): `GroundField` miasta nad rejestrem nie czyta duchów przy konstrukcji, ale pierwsze pytanie o wysokość w chunku-duchu to błąd z nazwą; rozruch musi mieć kafle w promieniu pytań gracza, dronów i pojazdów, zanim padnie pytanie. `bridges` czyta wszystkie mosty przy pierwszym strzale z terenem: przed rozruchem nad częścią miasta albo mosty w pierścieniu, albo plan mostów z wysokościami. `groundY` przy pierwszym pytaniu w chunku nadal czyta sąsiadów przez szwy (to B3c6d1b).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
