# Raport B3c6b2 (ADR-0115): traffic-system nad częścią kafli

Gałąź `feat/mapa-kafle-b3c6b2` od `origin/main` 18cf7d80 (zawiera #1581 i #1582), bez push. HEAD 387e327b (bramki na f2b2d6a3; 387e327b zmienia tylko jedno zdanie ADR).

Commity:
- 053c95bf feat(sim): B3c6b2, ruch nad częścią kafli bez odczytu tras-duchów (ADR-0115)
- 88ecb716 fix(sim): zapas filtra nearestPatrol z milimetra join, nie ze skoków krawędzi (v1581, ADR-0115)
- a5b876ea test(sim): remis listy otwartej A* rozstrzygany niższym węzłem jak na main (v1581)
- f2b2d6a3 docs(adr): ADR-0115 wykonanie B3c6b2, ruch nad częścią kafli
- 387e327b docs(adr): ADR-0115 B3c6b2, liczba dróg w teście NEAR_SLACK

## Wynik
`traffic-system`, rozkład pojazdów i rewiry patroli nie czytają tras-duchów: odczyty przez ruch nad pierścieniami startu, Nabrzeża i QUAY spadają do 0 (zostaje tylko świat symulacji przy `setup`, B3c6d). Wynik gry równy main: złoty hash bez zmian, `hashes:check` zgodne, test dwóch przebiegów Lublina zielony, `tables:check` 67/67, orto 0, skan 4809 → 4809, zapis nietknięty (bez zmian schematu i wersji). 17 plików względem main (16 kodu i testów w `packages/sim`, ADR-0115).

## Pomiar (sonda `b3c6b2/probe/p-traffic.test.ts`, logi `traffic-before-*.txt`, `traffic-after1-*.txt`)
Sonda B3c6b1 przeniesiona na ten worktree; sieć z polami `rows` i `whole` pierścienia. Przed: HEAD = origin/main 18cf7d80. Po: 053c95bf (kod jak HEAD).

| czytelnik | rodzaj | przed: start / Nabrzeże / QUAY | po |
|---|---|---|---|
| `traffic-system` `boxes` (65–66, punkty tras) | import | 22 / 42 / 87 tras-duchów | 0 |
| `lanePose` (patrole w `comeAndGo` → `admit`) | co spojrzenie | 558 / 532 / 32 | 0 |
| `lanePose` patroli | pierwszy krok | 2 / 2 / 4 | 0 |
| `timetable` (`use` + `length` przez pułapkę) | co spojrzenie | 2232 / 2128 / 128 | 0 |
| `beatable`, `patrolBeats` (53, 57, 58) | pierwszy krok | 280–1092 / pole | 0 |
| `midGap`, `vehiclePlan` | pierwszy krok | 2–51 / pole | 0 |
| `crowd` 175/177, `parked-cars` 123 (pola), `tilesNear` (`byLane`, `onCarLane`, `nearCarLane`) | `setup` | 0–12 708 | bez zmian (B3c6d) |

Czas sondy (3 punkty, 600 kroków i wezwanie, przez pułapkę, nie miara gry): 21,2 s → 17,2 s (start 8,5 → 5,9 s, Nabrzeże 8,3 → 7,6 s, QUAY 3,4 → 3,1 s). Wezwania przechodzą wszystkie etapy jak przed.

## Zmiany z dowodami
- `TRAFFIC_ROWS` i `routeWhole` (`content/traffic.ts`, typ `TrafficRow` w `traffic-lane.ts`, pola `rows`, `whole` w `TrafficNet`): wiersze tabeli (pola trasy bez geometrii, pudełko). Pola trasy pełnej to kopia pól wiersza (`routeOfPieces`), więc wartości te same co z trasy. Sieć narzędzi (`own`) liczy wiersze z tras (`rowsOf`, pudełko z punktów).
- Rozkład (`world/traffic.ts`) i rewiry (`police-patrol.ts`) z wierszy; `stops` trolejbusu tylko z trasy pełnej (`stopsOf`), a rozkład trolejbusu liczy się tylko dla trasy w zasięgu albo pojazdu na ulicy.
- `traffic-system`: filtr `beyond`: pudełko z tabeli (`> r + BOX_SLACK`) przed pudełkiem punktów (`> r`, jak main, liczone przy pierwszym użyciu); patrol pomijany przy pudełku rewiru z tabeli dalej niż `PATROL_RADIUS + BOX_SLACK`; `then` w trasę niepełną kończy gościa (`remove`). `TrafficRing.wanted` trzyma trasy do `radius + BOX_SLACK` (pas 1 µm), żeby filtr nie przepuścił ducha.
- Dowód (każdy rozkład mapy): pudełko z tabeli jest zaokrąglone na zewnątrz do centymetra, więc zawiera punkty (test: odstęp ≤ `BOX_SLACK`); punkt pasa to interpolacja punktów, więc odległość gracza od niego ≥ `offBox(tabela) − ε`, ε ≪ 1e-6 m. Pas: filtr tabeli odrzuca tylko trasy, które main odrzucał, a przepuszczone przechodzą dokładnie test main. Patrol: odrzucony tylko wtedy, gdy `admit` main odrzucał go na pierwszym teście, bez skutków ubocznych przed nim.
- Ciała pojazdów: czytają tylko trasy pojazdów na ulicy, które są pełne (wjazd przez `beyond` z pudełkiem punktów, gość przez kontrolę `then`); `modelsOf` i długość w `tooLateFor` z wierszy.
- v1581: `NEAR_JUMPS` (1 m, uzasadniony skokami krawędzi) → `NEAR_SLACK = JOIN_GAP + BOX_SLACK`. Skok jest odcinkiem łamanej i wlicza się do `length`; jedyny ubytek to `join` (punkt w 1 mm od poprzedniego, także punkt celu). Zapas 1 m nie był potrzebny, test sumy skoków też nie: zastąpiony testem przesłanek filtra. Tekst B3c6b1 w ADR poprawiony.
- v1581: test remisu `Open.less` na małym grafie ręcznym.

## Testy i mutacje (logi `b3c6b2/mut/mut1.log`, `mut1b.log`, `mut2.log`, `mut3.log`, skrypt `mut.py`, listy `m1.json`–`m3.json`)
Nowe testy dopisane do istniejących plików (bez nowego pliku testów):
- `traffic-layers.test.ts`: wiersze = pola tras miasta (też `own`), pudełka trzymają punkty (7–8 ms); gra nad pierścieniem Nabrzeża (42 duchy), 200 kroków od 10:00: pojazdy i patrole jak nad całym miastem, zero odczytów trasy niepełnej po `setup`, także `patrolOn` każdego rewiru (3,0–3,4 s lokalnie; plik importuje `../src` statycznie, porównanie w grafie modułów pliku).
- `traffic-deptak.test.ts`: `then` w trasę niepełną (sieć miasta z pierścieniem za deptakiem „niepełnym”): pojazd znika, nie jedzie dalej jako gość (1,8 s). Scenariusz G-1008 wydzielony do `toTheSeam`, test main bez zmiany zachowania.
- `police-over-tiles.test.ts`: przesłanki `NEAR_SLACK` na ok. 80 drogach nad całym miastem (w teście „answers over the whole city's tiles”, 0,27 s); remis `Open.less` (40 ms).

Mutacje czerwone (12): bez filtra tabeli dla pasa (42 odczyty), bez filtra rewiru (40), bez kontroli `then`, `patrolBeats`/`timetable`/`midGap` z tras zamiast wierszy, wiersze `own` bez `models`, `join` 1 m, długość ×0,99, `NEAR_SLACK` −10 m, remis odwrócony, remis bez rozstrzygania (po zmianie kolejności łuków w teście; w pierwszej wersji zielony).
Zielone z wyjaśnieniem (3): `vehicleCount` z tras (czyta tylko trasy pełne: ta sama wartość bez pułapki), pierścień bez `BOX_SLACK` (pas 1 µm, pusty na dzisiejszej mapie), filtr rewiru zawężony o 100 m (żaden patrol w biegu testu nie wjeżdża z pasa 160–260 m; równość z dowodu, nie z testu, jak w B3c6b1).

## Bramki (logi `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c6b2/gates/`), na HEAD f2b2d6a3
- `pnpm typecheck` 0, `pnpm lint` 0, `pnpm depcheck` 0 (`typecheck.log`, `lint.log`, `depcheck.log`);
- `vitest run tools/code-health` 0 (`code-health.log`);
- `pnpm test:related` (bez argumentu): 40 plików, 294 testy, zielone (`test-related.log`); wcześniej na commicie 1: 293 (`test-related-c1.log`);
- `seki-heavy pnpm hashes:check`: wszystkie skróty zgodne (`hashes.log`);
- złoty hash i test dwóch przebiegów Lublina (`determinism.test.ts`, `determinism-floor-content.test.ts`, bez `-u`): 11/11 (`determinism.log`);
- `seki-heavy pnpm tables:check`: 67 tablic zgodnych (`tables.log`); tablic nie dodawałem;
- `pnpm orto:diff origin/main HEAD`: 0 m², 0 punktów, pomosty bez zmian (`orto.log`);
- skan 346/346 i `pnpm scan:diff origin/main report`: „no key came or went”, 4809 → 4809 (`scan.log`, `scan-diff.log`);
- `seki-heavy` z `VITEST_MAX_WORKERS=2 pnpm test:rerun sim core app persistence`: 700 plików, 4826 testów, 0 nieudanych, bez przekroczeń czasu (`test-rerun.log`, `test-rerun-vitest.log`); pod obciążeniem pliki `traffic-layers.test.ts` 6,2 s (11 testów), `traffic-deptak.test.ts` 5,7 s (7), `police-over-tiles.test.ts` 2,9 s (9);
- `seki-heavy pnpm build` 0 (`build.log`), `dist` usunięty.

## Liczby
- Mapa: 0,95 km² (bez zmian). Pamięć i czas startu gry nie mierzone osobno: gra jedzie nad całym miastem, zmiana usuwa tablicę pudełek liczoną przy imporcie z punktów 109 tras (zastąpioną leniwymi pudełkami tylko tras w zasięgu); różnica poniżej szumu pomiaru.
- Czas skanu: 70,5 s (346 testów), bez zmian w skanie.
- Paczka: główny plik `main` 987,18 kB (gzip 302,81 kB), jak po B3c6b1 (987 kB, gzip 303 kB).

## Wzorce i różnice (opis w ADR-0115, „Wykonanie (B3c6b2)”)
World Partition (tabela tras jako dane zawsze wczytane, teraz też dla rozkładu i filtrów); liniowe odniesienie ISO 19148 (pojazd poza widokiem to trasa i miara z wiersza, punkt tylko z trasy pełnej); Virtual Proxy i duch (duch tylko dla geometrii, pola tabeli bez pośrednika); szeroka faza z pudełkami (Ericson, rozdz. 7) jako test konserwatywny przed dokładnym testem main, więc wynik bitowo równy, nie „w tolerancji”.

## Czego nie sprawdzono
- e2e (zmiana bez renderera i UI); gry z częścią miasta nie ma do B3c6d, więc w grze nadal całe miasto, a gałąź `then` w trasę niepełną nie występuje.
- Pamięci i czasu startu gry nie mierzyłem (wyżej).
- Gra nad pierścieniem w teście ma świat symulacji z pasami całego miasta (`tilesNear` całego miasta, B3c6d); sonda mierzy to samo.
- Wezwanie nad pierścieniem w teście nie wchodzi (pokrywa je sonda i testy B3c6b1); `wayBack`, `beatOn` do rewiru-ducha bez zmian (B3c6d, D4).

## Obszary cudze
Brak: zmiany tylko w `packages/sim` (Simulation/ECS, poza `systems/ai`) i ADR. `TrafficRing.wanted` (`content/lublin/traffic-layers.ts`) zmienia zasięg pierścienia o 1 µm (`BOX_SLACK`): treść `lublin`, więc do przeglądu `topography-curator` razem z filtrami po pudełkach; tablice, skan i orto bez zmian.

## Uwagi do B3c6c–d
- B3c6d: świat symulacji przy `setup` czyta jeszcze pola duchów przez pułapkę (`crowd.ts` 175, 177: `use`, `ownWay`; `parked-cars.ts` 123: `use`) — przejście na `TRAFFIC_ROWS` jest trywialne i należy do B3c6d razem z `tilesNear`.
- B3c6d: test gry nad pierścieniem z tego kroku (`traffic-layers.test.ts`) można przełączyć na prawdziwe duchy i `tilesNear` pierścienia, gdy świat przy `setup` będzie per kafel.
- B3c8: pamięci po indeksie trasy (`pointsBoxes` w `traffic-system`, `samplesOf`, `stretchesOf` w `traffic-body-stretches`, `bendsOf` w `traffic-bodies`, plany w `world/traffic.ts`) do wyczyszczenia, gdy trasa wychodzi z kaflem; licznik zmian zamiast `held.size` (v1581 pkt 4).
- Pojazd w widoku na końcu pasa z `then` w trasę niepełną znika w widoku gracza. Nieosiągalne przy spójnym pierścieniu (W4); gdy B3c8 zacznie zwalniać kafle, warto sprawdzić, czy histereza trzyma `then` trasy z pojazdem na ulicy.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
