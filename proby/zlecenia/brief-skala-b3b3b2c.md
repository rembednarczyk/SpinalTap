Zadanie: ADR-0115, krok B3b3b2c (sim): reszta scen i treści liczonych przy imporcie `@seki/sim` przy pierwszej potrzebie, tak żeby import `@seki/sim` liczył już tylko sieć ruchu (przez fasadę `traffic.ts` dla systemów). Plan: ADR-0115, „Plan B3b3b2c (sim)” (ok. linii 1267) i „Dług B3c (dopisany w B3b3b2b)”.

Stan na main (po #1436, e02fc648 i późniejsze): B3b3b2b scalone (`schedules` i `crowd` nad duchami, sieć ruchu w `traffic-net.ts` za fasadą `traffic.ts`, `metroEntrances()`/`metroPlatforms()` jako zwykłe tablice dla dachów w deszczu). Na main jest też ragdoll potrąconego (#1437, engine).

Przeczytaj:
- ADR-0115 od „Wykonanie (B3b1)” do końca, zwłaszcza „Wykonanie (B3b3b2b)”, „Plan B3b3b2c” i dług B3c; ADR-0114 (E1b, E1c), ADR-0046, ADR-0031, ADR-0083;
- w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad: skala-b3b3b2b-raport.md (pomiar, sonda wywołań), v1436-raport.md i v1436-r2-raport.md (LEKCJA niżej), k1436-raport.md (uwaga 1 o `map_re`);
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-b3b3b2c` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b3b3b2c origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami. Maszynę dzieli agent ogólny (hovercar etap 3: `packages/sim/src/world/vehicle`, `hover*`, zapis `packages/persistence`, `packages/core/src/save`, `packages/app/src/controllers` aut, `packages/ui` HUD auta, i18n `prompt.car.*`; jedno auto Tessenu na Nabrzeżu w treści). Nie ruszaj tych plików; jeśli trafisz na konflikt w treści Nabrzeża, napisz w raporcie. Scalanie main: `git merge -m "…" origin/main` ze stopką. Nie pushuj.

## LEKCJA z B3b3b2b (weryfikator v1436 NIE PRZYJĘTE w rundzie 1)
`lazyArray` to Proxy: każdy odczyt elementu przechodzi przez pułapkę. Engine czytał `METRO_ENTRANCES` w sprawdzeniu dachu dla każdej kropli deszczu co klatkę: ok. 10 razy drożej. Zasada: każdy eksport, który przerabiasz na `lazyArray`, sprawdź u WSZYSTKICH czytelników (sim, engine, app). Czytelnik w gorącej pętli (co klatkę, na kroplę, na pieszego, na krok systemu) dostaje zwykłą tablicę przez funkcję `lazy` (wzór: `metroEntrances()` w `metro.ts`, fasada `traffic.ts`). W raporcie wypisz tabelę: eksport, czytelnicy, rodzaj odczytu (jednorazowy / gorący), co zrobione. Do tego sonda kosztu dla każdego gorącego czytelnika, którego dotykasz (przed i po, jak sonda dachów).
Druga lekcja: przy przenoszeniu treści między plikami sprawdź wyjątki skanów (`tools/i18n-scan/src/scan.ts` EXCEPTIONS, baza glitch-scan) i puść `tools/i18n-scan` w bramkach.

## Zakres
1. **Najpierw zmierz** sondą wywołań (jak w B3b3b2b), co przy imporcie `@seki/sim` czyta treść chunków; porównaj z listą planu. Jeśli zakres przekracza ok. 25 plików treści, podziel: najpierw mapa świata (`world-map`: `WORLD_CHUNKS`, `ROOM_DETAIL_SCENERY`, `WORLD_NAV` z detalami scen), potem indeks Alchemii z nawigacją, girlandy i `ck-stage` jako B3b3b2d z planem w ADR.
2. **Sceny przy pierwszej potrzebie** (`lazyArray`, `lazy`, `lazyPoint`) według planu: detale scen mapy świata, `metro-detail`, `metro-nav`, `kanal-underground`/`trasa-detail`, `district-targ`/`katedralny-lights`, `room-dressing-rooms`, `capsule-room`/`capsule-detail`, indeks Alchemii (`terrace-steps`, `square`, `entrance`, `p2`, `front-shell`, `metro-door`, `t1-dress`, `t2-dress`) i jej graf nawigacji, girlandy (`plac-zamkowy-festoons`, `market-festoons`), `ck-stage` przez `world/passersby`.
3. `parked-cars` przez `barrier-room` i `world-barriers` przechodzą na `traffic-net.ts`; fasadę `traffic.ts` czytają potem tylko systemy i świat.
4. Engine (`SCENE_RADIOS`, `ROOM_DETAIL_SCENERY`, `SCENE_LAMP_GROUPS`, `P1_RAMP_GRADE`, `METRO_*`) czyta przy starcie jak dziś, ale gorący czytelnik dostaje zwykłą tablicę (LEKCJA).
5. Test chunków-duchów (`places-ghosts`) dostaje `world-map` i indeks treści (zapadka wymusza przeniesienie).
6. **Uwaga k1436 (tania):** `tools/topo-review.sh`, `map_re` dopisz `packages/sim/src/content/(cleared-buildings|sidewalks|kerb-bays|aisle-bays|kept-ways|parked-|castle-|interior-areas)`.
7. **Nit z v1436 r2:** w `metro.ts` nad `metroPlatforms` stoją dwa komentarze JSDoc pod rząd, a `METRO_PLATFORMS` nie ma opisu: popraw przy okazji.

## Testy i wzorce
- Wynik dla gracza bez zmian: złoty hash podłogi, dwa równe przebiegi Lublina, `hashes:check`, `tables:check`, skan bez nowych miejsc (`pnpm scan:diff origin/main report`), skróty scen, miejsc, postaci i nawigacji równe main w co najmniej dwóch kolejnościach pierwszych odczytów, zapis bajt w bajt jak main.
- Sonda wywołań przy imporcie `@seki/sim`: po zmianie tylko sieć ruchu (albo to, co zostaje do B3b3b2d, wypisane w ADR).
- Sondy mutacyjne; `pnpm bench:ab origin/main HEAD` w parach przeplatanych (kroki miasta, sesja); czas testów sim i app w parach z main (ADR-0083); test sesji (import, nowa gra, teleport, 30 kroków). Start i pamięć sesji przed i po (to pierwszy krok, w którym import może realnie zmaleć).
- Wzorce: Lazy Load (Fowler), Virtual Proxy (GoF), Spatial Partition (Nystrom), World Partition (Unreal), memoizacja z grafem zależności; różnice w ADR-0115, nowa sekcja „Wykonanie (B3b3b2c)”, plan dalszy i dług B3c.

## Bramki
`pnpm typecheck`, `pnpm lint` (kod 0), `pnpm depcheck`, `pnpm build`; testy core, sim, engine, app, persistence; `pnpm exec vitest run tools/code-health tools/i18n-scan`; `tables:check`, `hashes:check`, złoty hash bez zmian, skan bez nowych miejsc. Każdy nowy test poniżej ok. 5 s. Plik do 500 linii, funkcja do 120.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity; każdy, także commit scalenia, kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. NIE PUSHUJ (w B3b3b2b gałąź została raz wypchnięta wbrew briefowi). Formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3b3b2c-raport.md: pomiar, podział, rozwiązanie, tabela czytelników (LEKCJA), liczby przed i po, wynik wobec main, testy i sondy, dług, czego nie sprawdzono, gałąź, ścieżka worktree i SHA.
