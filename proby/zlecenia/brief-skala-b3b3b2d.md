Zadanie: ADR-0115, krok B3b3b2d (sim): indeks Alchemii z grafem nawigacji, `metro-door`, `t1-dress`, `t2-dress`, girlandy Placu Zamkowego i targu, `ck-stage` oraz indeks treści przy pierwszej potrzebie. Po tym kroku import `@seki/sim` liczy już tylko sieć ruchu przez fasadę `traffic.ts` dla systemów. Plan: ADR-0115, „Plan B3b3b2d (sim)” i „Dług B3c (dopisany w B3b3b2c)” (koniec sekcji 5, ok. linii 1342).

Stan na main (13fcc623 i późniejsze): B3b3b2c scalone (#1442: 39 list scen w `lazyArray`, `lazyFields`, `lazyNav`, `interiors()` i `worldNav()` jako zwykłe tablice dla gorących pętli, kopia chunków w `GroundField`, test `lazy-hot-readers`, `world-map-lazy` z grafem Alchemii wczytanym przed pomiarem, zapadka w `places-ghosts`).

Przeczytaj:
- ADR-0115 od „Wykonanie (B3b3b2b)” do końca sekcji 5, ADR-0114 (E1b, E1c), ADR-0046, ADR-0031, ADR-0083; docs/agenci-zasady.md;
- w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad: skala-b3b3b2c-raport.md (pomiar, sonda wywołań, tabela czytelników), v1442-raport.md (sonda kosztu, pętla świateł scen +25–35%), k1442-raport.md (uwaga 1 o `map_re`), v1436-raport.md (LEKCJA).

Gałąź `feat/mapa-kafle-b3b3b2d` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b3b3b2d origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami. Vitest uruchamiaj z korzenia repo (z `packages/sim` testy kafli padają na „tiles are not installed”). Maszynę dzieli agent ogólny (hovercar etap 4, patrol kinematyczny: `packages/sim/src/world/vehicle`, `hover*`, `police*`, systemy patrolu, zapis `packages/persistence`, `packages/core/src/save`, kontrolery aut w app, HUD auta w ui). Nie ruszaj tych plików; jeśli trafisz na konflikt, napisz w raporcie. Scalanie main: `git merge -m "…" origin/main` ze stopką. NIE PUSHUJ.

## LEKCJA (B3b3b2b i B3b3b2c)
`lazyArray` to Proxy: każdy odczyt elementu przechodzi przez pułapkę, a wspólne domknięcie `lazy` też kosztuje w gorącej pętli (`interiorAt` 0,60 wobec 0,40 µs). Każdy eksport, który przerabiasz, sprawdź u WSZYSTKICH czytelników (sim, engine, app). Czytelnik w gorącej pętli (co klatkę, na kroplę, na pieszego, na krok systemu, w nawigacji tłumu i AI) dostaje zwykłą tablicę z funkcji z własną pamięcią albo kopię (wzór: `interiors()`, `worldNav()`, `GroundField`, fasada `traffic.ts`). W raporcie tabela: eksport, czytelnicy, rodzaj odczytu (jednorazowy / gorący), co zrobione, oraz sonda kosztu przed i po dla każdego gorącego czytelnika, którego dotykasz. Szczególnie: `streetPropsNear` (indeks rzeczy ulicy budowany przez girlandy) i graf nawigacji Alchemii (`ALCHEMIA_NAV`, `METRO_DOOR_LINK` w `worldNav`), bo czytają je piesi i AI.
Przy przenoszeniu treści między plikami sprawdź wyjątki skanów (`tools/i18n-scan/src/scan.ts` EXCEPTIONS, baza glitch-scan) i puść `tools/i18n-scan` w bramkach.

## Zakres
1. **Najpierw zmierz** sondą wywołań (jak w B3b3b2c), co przy imporcie `@seki/sim` czyta treść chunków; porównaj z listą planu (graf Alchemii 11 708, girlandy Placu Zamkowego 9504, fasada sieci ruchu 7523, girlandy targu 860, `ck-stage` 16). Jeśli zakres przekracza ok. 25 plików treści, podziel i zapisz plan dalszy w ADR.
2. Indeks Alchemii (`alchemia/index`: kawałki budynków z terenem, `front-plaza`, `terrace-steps`, `square`, `entrance`, `p2`, `front-shell`, `deptak-night`, `pavilion`), `alchemia/metro-door`, `t1-dress`, `t2-dress` oraz graf nawigacji (`alchemia/nav`, `parking-nav`, `mall-nav`, `p2-nav`, `shelter-nav`, `front-nav`) przy pierwszej potrzebie. Czytelnicy w mapie świata: `ALCHEMIA_PROPS`, `ALCHEMIA_CUTS`/`ALCHEMIA_VAULTS`, `ALCHEMIA_NAV`, `METRO_DOOR_LINK`, `P1_CARS`, `T1_DETAIL`, `T2_DETAIL`, rzeczy frontu i parkingu; engine `P1_RAMP_GRADE` i rzeczy Alchemii przy starcie.
3. Girlandy (`plac-zamkowy-festoons`, `market-festoons`) i indeks rzeczy ulicy (`streetPropsNear`) przy pierwszej potrzebie.
4. `ck-stage` przez `world/passersby`.
5. Indeks treści (`content/index.ts`): reeksport `TRAFFIC_ROUTES` z fasady liczy sieć przy imporcie indeksu. Czytelnicy indeksu poza systemami przechodzą na `traffic-net.ts` albo fasada zostaje tylko dla systemów (wybierz i opisz w ADR).
6. Test duchów: `world-map` i indeks treści z zapadki do listy modułów nad duchami w `places-ghosts`; z `world-map-lazy` znika wczytywanie grafu Alchemii przed pomiarem. Cztery wartości, których sondy mutacyjne B3b3b2c nie łapały (pawilon i lampa metra na Placu Zamkowym, pawilon B Dworca, zajęte miejsca P-1), mają teraz padać w tym teście: pokaż to mutacją.
7. Dług B3c: `metroEntrances()` i `metroPlatforms()` to dalej wspólne `lazy`; zmierz sondą kosztu (dachy w deszczu) i jeśli koszt jest jak w `interiorAt`, daj im własną pamięć.
8. **Uwaga k1442 (tania):** `tools/topo-review.sh`, `map_re` dopisz `^packages/sim/src/world/(ground|streaming)\.ts|^packages/sim/src/content/(interior-floors|room-dressing-)`.

## Testy i wzorce
- Wynik dla gracza bez zmian: złoty hash podłogi, dwa równe przebiegi Lublina, `hashes:check`, `tables:check`, skan bez nowych miejsc (`pnpm scan:diff origin/main report`), skróty scen, miejsc, postaci, nawigacji i rzeczy ulicy równe main w co najmniej dwóch kolejnościach pierwszych odczytów, zapis bajt w bajt jak main.
- Sonda wywołań przy imporcie `@seki/sim`: po zmianie tylko sieć ruchu przez fasadę (albo to, co zostaje, wypisane w ADR).
- Sondy mutacyjne; `pnpm bench:ab origin/main HEAD` w parach przeplatanych (kroki miasta, sesja); czas testów sim i app w parach z main (ADR-0083); test sesji (import, nowa gra, teleport, 30 kroków). Start i pamięć sesji przed i po.
- CI pominie e2e, gdy zmiana dotyczy tylko sim. Puść lokalnie `pnpm build` i `pnpm e2e e2e/smoke.spec.ts` (bez testu M0, wolnego już na main) i zanotuj load.
- Wzorce: Lazy Load (Fowler), Virtual Proxy (GoF), Spatial Partition (Nystrom), World Partition (Unreal), memoizacja z grafem zależności; różnice w ADR-0115, nowa sekcja „Wykonanie (B3b3b2d)”, plan dalszy (B3c) i dług.

## Bramki
`pnpm typecheck`, `pnpm lint` (kod 0), `pnpm depcheck`, `pnpm build`; testy core, sim, engine, app, persistence; `pnpm exec vitest run tools/code-health tools/i18n-scan`; `tables:check`, `hashes:check`, złoty hash bez zmian, skan bez nowych miejsc. Każdy nowy test poniżej ok. 5 s. Plik do 500 linii, funkcja do 120.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity; każdy, także commit scalenia, kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. NIE PUSHUJ. Formatuj ręcznie jak otaczający kod (ok. 160 znaków). Liczby w treści commitów sprawdzaj z kodem (w B3b3b2c commit podał 37 list zamiast 39).

Raport po polsku, wprost, bez myślników em, do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3b3b2d-raport.md: pomiar, podział, rozwiązanie, tabela czytelników (LEKCJA), liczby przed i po, wynik wobec main, testy i sondy, smoke, dług, czego nie sprawdzono, gałąź, ścieżka worktree i SHA.
