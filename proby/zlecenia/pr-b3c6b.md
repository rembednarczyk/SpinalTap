# Raport B3c6b (ADR-0115): wykonany B3c6b1, B3c6b2 opisany

Gałąź `feat/mapa-kafle-b3c6b` HEAD ac797f81. Main wciągnięty merge'em (0f2b8a28, main d6ee5d80 z #1577 i #1579).

## Wynik
Zakres briefu przekracza 25 plików i obejmuje dwa duże systemy, więc krok podzielony: **B3c6b1** (graf policji z kafli, A*, wyszukiwanie wstecz, wybór radiowozu) zrobiony, **B3c6b2** (`traffic-system`) opisany w ADR-0115 („Wykonanie (B3c6b1, 10.12)”, lista „Czego B3c6b1 nie robi”) i w nowym wierszu planu.

Wynik gry równy main: złoty hash bez zmian, `hashes:check` zielone, test dwóch przebiegów Lublina zielony, `tables:check` 67/67, orto 0, skan 4809 → 4809 (bez nowych miejsc), zapis bez zmian (wersja i schemat nietknięte).

## Pomiar (sonda w scratchpadzie, poza commitem)
Sesja symulacji nad pierścieniem ruchu (`TrafficRing.wanted`) wokół startu (12 kafli, 87/109 tras jezdnych), Nabrzeża (9, 67/109) i `QUAY` (4, 22/109): `setup`, 600 kroków ruchu, wezwanie policji i kroki do końca wezwania. Każdy odczyt ducha trasy ze stosem i rodzajem. Przed: kopia gałęzi B3c6a (56603304), po: HEAD.

| czytelnik | rodzaj | przed (start / Nabrzeże / QUAY) | po |
|---|---|---|---|
| `laneGraph` (`samplesOf`, `meetings`, `linkArc`, `linksBetween`) | pierwsze wezwanie | błąd ducha, 3,2 mln / 2,1 mln / 22,8 mln odczytów `length` przez pułapkę | 0 |
| `nearestLanePoint`, `lanePointsNear` (`boxOf`) | wezwanie | 16 / 26 / 62 trasy-duchy | 0 |
| `laneRoute` `h` | wezwanie | 223 / 36 / 0 | 0 |
| `nearestPatrol`, `comingIn` (`lanePoint`) | wezwanie | 2 / 0 / 0 | 0 |
| `comeAndGo` → `timetable`, `admit` → `lanePose` | co spojrzenie | 558 / 532 / 36 | 558 / 532 / 32 (B3c6b2) |
| `traffic-system` `boxes` (65–66) | import | 22 / 42 / 87 | bez zmian (B3c6b2) |
| `beatable`, `midGap`, `vehiclePlan`, `vehicleCount`, `deliveryLane` | `setup`, kroki | pola tabeli przez pułapkę | bez zmian (B3c6b2) |
| `drive`, `crowded`, `turning`, ciała pojazdów | `setup` | 0 / 23–1650 / 3–1650 | 0 (artefakt sondy przed: gracz przenoszony po `setup`) |
| `byLane`, `onCarLane`, `nearCarLane` | `setup` | 0 / 242–10 877 / 242–12 708 | bez zmian (B3c6d) |

Czas sondy przez pułapkę `Proxy` (nie miara gry): start 213 s → 6,4 s, Nabrzeże 139 s → 7,7 s, QUAY 1448 s → 3,4 s. Prawie cały koszt przed to budowa grafu z punktów tras przez pułapkę.

## Zmiana
- `packages/sim/src/content/lane-graph.ts` (nowy): `LaneGraph` nad węzłami i krawędziami z kafli i polami tabeli. `node`, `out`, `along`, `into` dają wynik całego miasta albo błąd z nazwą (węzeł, trasa i brakujące kafle). Indeks `along`/`into` liczony na nowo po wejściu kafla, w kolejności id.
- `packages/sim/src/content/lane-graph-make.ts` (nowy): budowa grafu z punktów, przeniesiona bez zmian z `police-lanes.ts`. Woła ją tylko sieć całego miasta (leniwie) i pieczenie.
- `police-lanes.ts`: wyszukiwania tylko przez `LaneGraph` i punkty tras jezdnych, koszty w mapach po id, start i cel za wszystkimi id (remisy jak na main), filtry po pudełkach z tabeli (`BOX_SLACK` 1e-6).
- `police-call-system.ts`: `answerCall`, filtr pudełka rewiru w `nearestPatrol` (`NEAR_UNIT` + `NEAR_JUMPS` 1 m; suma skoków krawędzi zerowych 2,6e-13 m, test trzyma < 0,5 m), `nearestUnit` od najbliższego pudełka.
- `traffic-layers.ts`, `traffic-slot.ts`, `traffic-source.ts`, `traffic.ts`: `graph` w sieci, `LANE_GRAPH`.
- `tools/osm-import/src/traffic-bake.ts` (obszar Infra): pieczenie porównuje z `makeLaneGraph`, nie z `laneGraph()` (inaczej tautologia).

**Dowód równości:** wyszukiwania są deterministyczne, bez odcięcia, czytają tylko przez akcesory „całe albo błąd”, więc zakończone bez błędu przeczytały to samo co nad całym miastem i dają ten sam wynik. Filtry pomijają tylko trasy, które nie mogą zmienić wyniku.

**W3 z kb3c5c1** (topologia w tabeli zamiast ograniczonego A*): ograniczonego A* nie ma, objazd przez niewczytany kafel to błąd z nazwą, nie inna droga. Topologii nie dodałem: 43,6 KB dziś, ok. 7 MB na Lublin trzymane stale, a droga i powrót i tak potrzebują geometrii z kafli. **Decyzja do przeglądu kuratora.**

## Testy i mutacje
Testy dopisane do istniejącego `packages/sim/test/police-over-tiles.test.ts` (polecenie koordynatora o shardach CI); nowy plik tylko z danymi: `packages/sim/test/fixtures/police-lanes-main.ts` (kod main jako punkt odniesienia, nie plik testów). 7 nowych testów, każdy 0,001–0,4 s po `beforeAll` (razem ok. 1,3 s; cały plik 8 testów).
- całe miasto: 144 pary A*, 12 wyszukiwań wstecz, 24 drogi z rewirów, 24 wezwania (2 ziarna, 2 godziny), najbliższe pasy: równe main;
- pierścienie start/Nabrzeże/QUAY: każdy odczyt grafu równy main albo błąd z nazwą; przy punkcie 256 par, 16 wstecz, 24 wezwania bez błędu; z dalekich rewirów 8/8/16 z 24 dróg to błąd z nazwą; po wejściu reszty kafli cały graf;
- patrol o pudełku najdalej od celu osiąganego w 400 m (287 m) wybierany jak na main;
- graf nad co drugim kaflem (bez domknięcia pierścienia) i mały graf ręczny dla `into` z `links`.

Mutacje (`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c6b/mut.py`, logi `mut.log`, `mut2.log`, `mut3.log`): 17 z 20 czerwonych. Zielone z wyjaśnieniem: filtr zawężony o 100 m (największy odstęp na mapie 287 m < 300 m, więc wynik ten sam; zawężenie o 115 i 120 m czerwone), start/cel A* z id ujemnymi (mutant równoważny przy dopuszczalnej heurystyce), `MEET` 10 → 11 (żaden pas nie spotyka innego między 10 a 11 m; `MEET` 5 czerwone). `into` bez kontroli i bez `links` były zielone w pierwszej rundzie, po dopisaniu testów czerwone.

## Bramki (logi w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c6b/gates/`)
Wszystkie po merge main, na HEAD ac797f81:
- `pnpm typecheck` 0, `pnpm lint` 0, `pnpm depcheck` 0 (`typecheck.log`, `lint.log`, `depcheck.log`);
- `vitest run tools/code-health` 2/2 (`code-health.log`);
- `pnpm test:related` 40 plików, 302 testy, zielone (`test-related.log`); `traffic-layer` (pieczenie) puszczony osobno razem z determinizmem: 20/20 (`determinism-traffic-layer.log`);
- `seki-heavy pnpm hashes:check`: wszystkie skróty zgodne (`hashes.log`);
- złoty hash i test dwóch równych przebiegów Lublina (`determinism.test.ts`, bez `-u`): 10/10 (`determinism-names.log`);
- `seki-heavy pnpm tables:check`: 67 tablic zgodnych (`tables.log`);
- `pnpm orto:diff origin/main HEAD`: 0 m², 0 punktów, pomosty bez zmian (`orto.log`);
- skan glitchy 346/346 i `pnpm scan:diff origin/main report`: „no key came or went”, 4809 → 4809 (`scan.log`, `scan-diff.log`);
- `seki-heavy` z `VITEST_MAX_WORKERS=2 pnpm test:rerun sim core app persistence`: 700 plików, 4822 testy, 0 nieudanych (`test-rerun.log`; pierwszy przebieg przepadł z restartem kontenera, powtórzony w całości); `police-over-tiles.test.ts` w nim 8 testów, 3,5 s pod obciążeniem (limit 20 s);
- `seki-heavy pnpm build` 0 (`build.log`), `dist` usunięty. Główny plik `main` 987 kB (gzip 303 kB); porównania z main nie robiłem (kod `lane-graph-make` tylko przeniesiony, więc różnica paczki to kilka kB klasy `LaneGraph`).

## Wzorce i różnice
World Partition (tabela z pudełkami i `links` jako „always loaded”, graf per kafel); ISO 19148 (węzeł to trasa i miara, punkt z trasy, nie z zapisanych x, z, bo te dałyby inną heurystykę A*); Virtual Proxy i duch (GoF, PoEAA): błąd z nazwą, nigdy mniej grafu; A* z dopuszczalną heurystyką (Hart, Nilsson, Raphael 1968) bez zmian, różnica tylko w strukturach (mapy po id); dowód równości przez kompletność odczytu zamiast testu wszystkich par.

## Czego nie sprawdzono
- e2e (zmiana bez renderera i UI); gry z częścią miasta nie ma do B3c6d, więc w grze graf ma zawsze całe miasto.
- Pamięci i czasu startu nie mierzyłem osobno: w grze z całym miastem graf z kafli zastępuje budowę grafu z punktów (wcześniej ok. 0,8–0,9 s przy pierwszym wezwaniu wg B3c5c1), więc pierwsze wezwanie jest tańsze; liczby gry nie mierzone.
- `patrolOn` w porównaniu wezwań bierze HEAD (uwaga v1564: porównanie koliste; zmianę `patrolOn` łapie `police-patrol.test`).

## Uwagi do B3c6b2–d
- B3c6b2: `boxes` przy imporcie z pudełek tabeli; patrole na rewirach-duchach co spojrzenie (prefiltr po pudełku z `PATROL_RADIUS`); pola rozkładu ze zwykłych wierszy; `then` w ducha; ciała pojazdów; `stops`.
- B3c6d: `wayBack` i `beatOn` do rewiru-ducha to błąd z nazwą; `nearestPatrol` sprawdza drogi z rewirów do 401 m od celu, a pierścień ruchu trzyma 260 m z domknięciem, więc wezwanie przy brzegu pierścienia może dać błąd w grze. Zasięg pierścienia pod wezwanie (cel plus `NEAR_UNIT`) albo czekanie na kafel do ustalenia przy rozruchu.

## Obszary cudze
`tools/osm-import/src/traffic-bake.ts` (Infra): jedna zmiana źródła porównania. Przegląd `topography-curator`: graf policji i odpowiedź na W3.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
