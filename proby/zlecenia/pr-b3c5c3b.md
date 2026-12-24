Krok B3c5c3b z ADR-0115 (warunek W6 kuratora kb3c5c3a, przed c3): moduły `@seki/sim`, `city-map`, `presenters/metro-map` i `game-session` ładują się nad samym pierścieniem START i nabrzeża z duchami zamkniętymi od początku, bez błędów i bez odczytów duchów. Wynik gry równy main.

## 1. Wybór per stała i powód

| Stała | Wybór | Powód |
|---|---|---|
| `NEAR_POINTS` (kiosk metra, app) | **pieczone**: `packages/app/src/metro-near.generated.ts` (9 wierszy), `pnpm map:bake` | punkty to pozycje aktorów w całym mieście; leniwość przesunęłaby odczyt 23 chunków na otwarcie kiosku. Test `metro-near.test.ts`: równość tekstu i `metroNear(id)` każdej stacji równe liczonemu z treści |
| `LANDING_TOP`, `ARKADY_PAVEMENT`, `ARKADY_PIECES`, `ARKADY_PAVEMENT_PROP` | **leniwie** (`lazyArray`, `lazyFields`) | czytelnicy już leniwi; płyty biorą wysokość z kilkudziesięciu punktów NMT, tablica rosłaby ze sceną |
| `CAR_WASH_PLACE.y` (oraz podłogi `CLINIC_SITE`, `KOI_SITE`, `TRASA_PODZIEMNA`) | **pieczone**: `SITE_HEIGHTS` w `lublin/sites.ts` (4 liczby, cm, z punktem pomiaru) | leniwa wysokość rozlewa się na dziesiątki stałych liczonych przy imporcie (`interiors.ts`, `PADS`, `HAND_PASSAGES`, `BUILDING_CUTS`); test `baked-terrain.test.ts` czyta każdą z kafli |
| `DEPTAK_STALLS`, `DEPTAK_KIOSKS`, `DEPTAK_PROPS` | **leniwie** (`lazyArray`) | meble jednego chunka, czytelnicy leniwi |
| siatka pod `T0_LINE` i `T2_PADS` | **pieczone**: `ALCHEMIA_GRIDS` w `alchemia/grids.ts` (2 wpisy) | `shapeGrid` filtruje wszystkie `PADS` po prostokątach, więc pady muszą być znane bez kafla |
| stacje i wejścia metra w app (`METRO_ENTRANCES`, `metroLayerVm`, `metroNear`, `metroMapVm`, `METRO_STATION_NAMES`) | **bez odczytu**, z planu (`metroStationSite`, `METRO_STATION_SITES`, `METRO_ENTRANCE_SITES`) | nazwa, dzielnica, węzeł i miejsca wejść znane bez terenu |
| `buildCityMap`: napisy wnętrz i budynki usunięte przez sceny | **pieczone** w `city-map-game.generated.ts` (pola `interiors` 13 wierszy, `cleared` 1) | wzorzec B3c5c3a; bez okna mapa rzucała na nabrzeżu |
| silnik: `ROOM_LAMPS`, `ALCHEMIA_LAMPS`, `DEPTAK_SIGNS`, `SKYLINE_LANDMARKS`, `TIER_SET`, `NIGHT_SET`, pokoje W-3 i P-2, `SHAFTS`, wejścia `walk-pages` | **leniwie** | dane rysowania czytane przy budowie |

k1498: `lazy`, `lazyArray`, `lazyFields` i pamięć `roomLamps` zapisują wartość dopiero po udanym obliczeniu; błąd ducha zostawia je nieobliczone, żaden czytelnik go nie łapie.

## 2. Wzorce i różnice
- **Lazy Load jako Virtual Proxy** (Fowler, PoEAA; GoF Proxy): eksport zachowuje nazwę i typ, praca przy pierwszym czytelniku. Różnica: błąd ducha nie jest zapamiętywany (wzorzec zakłada pewne źródło, nasze bywa nieobecne).
- **Dane pieczone offline** (Unity NavMesh bake, minimapa/HLOD World Partition UE5): tablice pisane testem w trybie zapisu (`metro-near`, pola mapy) oraz kilka liczb pieczonych ręcznie (`SITE_HEIGHTS`, `ALCHEMIA_GRIDS`) pod testem, który czyta je z kafli. Różnica: liczby ręczne nie mają automatycznego zapisu; zmieniają się tylko z nowym NMT albo siatką, a test pada z nazwą miejsca.
- **Ghost** (PoEAA) w testach: rejestr z duchami zamkniętymi od początku i proxy zapisującym każdy odczyt przed błędem (`packages/app/test/fixtures/ring-ghosts.ts`).

## 3. Zmiany
- sim: `SITE_HEIGHTS` (sites.ts), `alchemia/grids.ts` (nowy), arkady/deptak-stalls leniwe, plaza/terraces na pieczonej siatce, `metro.ts` plan stacji (`MetroStationSite`, `METRO_STATION_SITES`, `metroStationSite`), eksport `lazy`/`lazyArray`/`lazyFilled` z `content/index.ts`; test `packages/sim/test/baked-terrain.test.ts`.
- app: `metro-near-table.ts` + `metro-near.generated.ts` (nowe), `presenters/metro-map.ts` i `metro.ts` z planu, `city-map-game-table.ts`/`city-map-game.ts` pola `interiors` i `cleared`, `city-map.ts` z tablicy, `gps/walk-pages.ts` leniwe; `package.json` `map:bake` pisze obie tablice.
- testy app: `import-over-ring.test.ts` (W6), `metro-near.test.ts`, fixtures `ring-ghosts.ts`, `metro-near.ts`, `city-map-game.ts` (rozszerzone), `city-map-game.test.ts` (W5a bez okna).
- engine (obszar Rendering): 11 plików przełączonych na `lazy`/`lazyArray` (lista w ADR); testy silnika bez zmian.

## 4. Testy W6 i dowody (mutacje)
- `packages/app/test/import-over-ring.test.ts`: `it.each` nad `round(START)` (duch `nabrzeze-0-0`) i `round(NABRZEZE)` (duch `krakowskie-2-1`), `setLublinTables`, `vi.resetModules`, import czterech modułów, `expect(reads).toEqual([])`. 0,27 s na pierścień (transformacja w `beforeAll`).
- `city-map-game.test.ts` (W5a): moduły ładowane bez okna, nad nabrzeżem i startem, lista odczytów pusta.
- Mutacje (`scratchpad/b3c5c3b/mutate.py`, log `mutate.log`): **12/12 czerwone**, pliki przywrócone. Kod main przy imporcie: `NEAR_POINTS` (czerwony: `stare-miasto-0-0 buildings read`), `METRO_ENTRANCES` ze stacji, `CAR_WASH_PLACE.y` z `rawHeight`, `LANDING_TOP`, `DEPTAK_STALLS`, siatka T2 z `chunk.terrain`, `ROOM_LAMPS`; W5a: `INTERIORS`, `clearedBuilding`; pieczenie: klinika +1 cm, oczko 2,5 → 5 m, liczba w tablicy kiosku.
- U1: `pnpm map:bake` przy zmienionych obu tablicach: kod 0, obie przywrócone co do bajtu (`bake-u1.log`).
- Równość z main nad całym miastem: zrzut JSON 26 wartości (wszystkie stałe wyżej, `PADS`, `ALCHEMIA_PADS`, `buildCityMap()`, `metroLayerVm`, `metroNear`/`metroMapVm` każdej stacji, lampy i znaki silnika) z kopii main (`git archive`, usunięta po pomiarze) i z gałęzi: identyczny co do bajtu (`probe/equal.txt`, sonda `probe/p-dump.test.ts`).

## 5. Odczyty przy imporcie przed i po
Sonda `probe/p-reads.test.ts` (miejsce wywołania każdego odczytu, cały rejestr miasta):
- main: **14 miejsc** (`probe/reads-main.txt`): sim 5 kluczy (`krakowskie-2-0/2-1`, `stare-miasto-0-0/0-1` teren, meble `krakowskie-2-1`), app przez `NEAR_POINTS` 115 kluczy z 23 chunków. Dalsze ukryte za wspólnymi pamięciami podręcznymi wyszły przy duchach zamkniętych od początku (sonda pierścieniowa `probe/p-ring.test.ts`, przebiegi `ring-1..12.txt`): `METRO_ENTRANCES`, `METRO_STATION_NAMES`, `PLATFORMS`, `walk-pages` i 11 plików silnika.
- po: **0 miejsc** dla sim, app, engine, persistence, narrative (`probe/reads-after2.txt`); nad START i NABRZEZE wszystkie moduły i `buildCityMap` ok, 0 odczytów (`probe/ring-final.txt`).

## 6. Bramki (logi w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c5c3b/`)
| Bramka | Wynik | Log |
|---|---|---|
| typecheck | 0 | `typecheck.log` |
| lint | 0 | `lint.log` |
| depcheck | 0 naruszeń, 1512 modułów | `depcheck.log` |
| tools/code-health | 2/2 | `code-health.log` |
| test:related | 40 plików, 246 testów zielone (w tym 19 testów silnika) | `related.log` |
| hashes:check | wszystkie zgodne | `hashes.log` |
| złoty hash + dwa równe przebiegi Lublina (`determinism.test.ts`) | 10/10, hash bez zmian | `determinism.log` |
| tables:check | 67 tablic zgodnych | `tables.log` |
| orto:diff origin/main HEAD | powierzchnia 0 m², teren 0, pomosty 19 bez zmian | `orto.log` |
| skan + scan:diff origin/main report | 4809 → 4809, 0 nowych, 0 ubyłych | `scan.log`, `scan-diff.log` |
| test:rerun sim core app persistence (VITEST_MAX_WORKERS=2, seki-heavy) | OK: 690 plików, 4765 testów, 0 padniętych | `rerun.log` |
| test:rerun engine (bo zmieniony silnik) | OK: 299 plików, 2353 testy, 0 padniętych | `engine.log` |
| build | 0; wobec kopii main: `main` 985,84 → 986,38 kB (gzip 302,21 → 302,50), `settings` 3437,90 → 3438,82 kB (gzip 1067,37 → 1067,72); `dist` usunięty | `build.log`, `main-build.log` |
| e2e smoke-play (start aplikacji zmieniony) | pierwszy przebieg 2/3: oba układy dotykowe zielone, „real input” przekroczył 90 s przy obciążeniu 7,2 na 4 rdzeniach (poll ticku zaczął się w 86,8 s), bez błędów strony i konsoli; powtórka samego „real input” (obciążenie 3,8 na starcie) też 90 s. A/B na przemian z kopią main, ślad włączony: gałąź 1,1 / 1,0 / 1,1 min zielone, main 1,2 / 1,1 / 1,3 / 1,0 min zielone, kroki śladu w tych samych sekundach co do 1–3 s. Wniosek: porażki to obciążenie kontenera (znane z backlogu 26.11), nie zmiana | `e2e.log`, `e2e-2.log`, `e2e-3.log`..`e2e-5.log`, `e2e-main*.log`, `steps.py` |

## 7. Czego nie sprawdzono
- Pamięć i czas startu nie mierzone osobno (paczka +0,5 kB, patrz build; import modułów nad pierścieniem 0,27 s w teście; start w e2e A/B w granicach rozrzutu).
- Pełne `pnpm test:e2e` (to CI) i `pnpm test:coverage` jako całość (pakiety puszczone przez `test:rerun` bez pokrycia); ui, narrative i tools tylko w zakresie `test:related`.
- Gra z samym pierścieniem w czasie rozgrywki (B3c6): czytelnicy w czasie gry dalej biorą całość (`INTERIORS`/`interiorAt`, `METRO_STATIONS`/`kioskAt`, lampy, `SHAFTS`, sylwetka zamku); przy rejestrze bez okna to głośne błędy ducha, nie ciche wartości.
- Test silnika `tile-ghosts.ts` dalej otwiera duchy przy ładowaniu modułów; nie zmieniany (obszar Rendering).
- Zapis: bez zmian schematu, nie sprawdzany osobno poza testami persistence w `test:rerun`.

## 8. Obce obszary
- engine `packages/engine/src/renderer/{alchemia,mapcity,rooms,tessen-w3}` (Rendering): tylko opakowanie stałych w `lazy`/`lazyArray`, bez zmiany wyniku (równość zrzutu lamp i znaków z main).
- root `package.json` (Infra): skrypt `map:bake` puszcza też `metro-near.test.ts`.
- sim `content/metro.ts`, `content/index.ts` (Simulation): plan stacji i eksport pomocników leniwości.
- Przegląd `topography-curator` wymagany (treść `lublin`: `sites.ts`, `alchemia`), choć wartości są równe main.

## 9. Uwagi dla c3 i B3c6
- W5b (c3): test W2 na punktach, o które gra pyta, per chunk przy samym pierścieniu; teraz ma sens, bo import nie czyta niczego.
- W4 (c3): zero tras jezdnych z `then` do ducha w `TRAFFIC_RANGE.high`.
- `TrafficTiles.take` (vb3c5c2): sprawdzać kształt `nodes` i `edges` razem z resztą przed zapisem kawałków.
- B3c6: wnętrza i stacje leniwe per wpis albo pieczone, sylwetka zamku pieczona (widoczna właśnie wtedy, gdy kafla zamku nie ma); `tile-ghosts.ts` w silniku może zamknąć duchy od początku (decyzja właściciela Rendering).
- Po każdej zmianie NMT albo siatki Alchemii `baked-terrain.test.ts` padnie z nazwą miejsca: poprawka ręczna liczb w `SITE_HEIGHTS`/`ALCHEMIA_GRIDS`.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
