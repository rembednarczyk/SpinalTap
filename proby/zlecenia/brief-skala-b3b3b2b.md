Zadanie: ADR-0115, krok B3b3b2b (sim): reszta scen liczonych przy imporcie (meble, mury, teren) przy pierwszej potrzebie, tak żeby `schedules` i `crowd` wczytały się nad chunkami-duchami. Plan: ADR-0115, „Plan B3b3b2b” (ok. linii 1188) i stara lista ok. linii 1086.

Stan na main (48f379f2): B3b1–B3b3a, B3b3b1 (#1415) i B3b3b2a (#1419: 8 z 10 modułów miejsc nad duchami, `lazyArray`/`lazy`/`lazyPoint`, test `places-ghosts` z zapadką dla `schedules` i `crowd`) scalone.

Przeczytaj:
- ADR-0115 od „Wykonanie (B3b1)” do końca planu B3b3b2b i długu B3c; ADR-0114 (E1b, E1c), ADR-0046, ADR-0031, ADR-0083;
- w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad: skala-b3b3b2a-raport.md (jeśli jest; pomiar grafu importów), v1419-raport.md, k1419-raport.md (uwagi niżej), skala-b3b3b-raport.md;
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-b3b3b2b` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b3b3b2b origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami (zabicie procesu z braku pamięci już się zdarzyło). Maszynę dzieli agent ogólny (potrącenia: `packages/sim/src/world/vehicle`, `packages/sim/src/systems` związane z potrąceniem; metro etap 2 w PR #1416: `packages/core/src/world/metro-scene.ts`, `packages/engine/src/renderer/metro-*`, `packages/narrative`, `packages/app/src/controllers/metro-*`). Nie ruszaj tych plików. `packages/sim/src/content/metro*.ts` (wysokości peronów i pawilonów) możesz uleniwić, bo tor metra ich nie zmienia; jeśli na main pojawią się tam zmiany, scal `git merge -m` ze stopką, nie `pnpm merge:main`. Nie pushuj.

## Zakres
1. **Najpierw zmierz** (sonda z getterami jak w B3b3b2a): co wymuszają `schedules` i `crowd` (metro, `alchemia/index`, `front-plaza`, `terrace-steps`, `street-props`, sieć ruchu) i co liczy się przy imporcie `@seki/sim` (lista z planu). Jeśli zakres się nie mieści w jednym PR-ze (orientacyjnie ok. 25 plików treści), podziel: najpierw to, co odblokowuje `schedules` i `crowd`, reszta jako B3b3b2c z planem w ADR.
2. **Sceny przy pierwszej potrzebie** (`lazyArray`, `lazy`, `lazyPoint`): metro, sceny z terenem i z meblami z planu; czytelnicy na pierwsze użycie. Sieć ruchu (`traffic`, `traffic-junctions`) tylko jeśli konieczna dla `schedules`/`crowd`, inaczej zostaje w długu B3b2a. Engine (`SCENE_RADIOS`, `ROOM_DETAIL_SCENERY`, `SCENE_LAMP_GROUPS`) czyta przy starcie jak dziś. Wynik bitowo równy main.
3. **`schedules` i `crowd` w `places-ghosts`**: przenieś je z zapadki do listy modułów nad duchami (zapadka wymusza przeniesienie).
4. **Uwagi z przeglądów #1419 (tanie):**
   - k1419: komentarz w `places-tiles.test.ts` („The decks' ends…”) i ADR-0115 ok. linii 1091 nazywają końcami pomostów także punkty szwu z k1403; pisz „końce pomostów i punkty szwu z = 270 / z = 160 (k1403)”; (2430,4; 272,9) i (2402,9; 265,4) nie leżą na pomoście;
   - k1419: stara lista B3b3b2b ok. linii 1086: przy `tessen-w3/quay` dopisek „(zrobione w B3b3b2a)”;
   - k1419: `tools/topo-review.sh`, `map_re` ma łapać `packages/sim/src/content/(.*-detail|koi-back|tessen-w3/|alchemia/)` (i inne nazwy plików scen bez `scene`/`site`/`district-`, które znajdziesz);
   - k1419: wpis rejestru `python3 -I tools/rejestry/rej.py t-append T-166 "6.12 (przegląd #1419, ADR-0115 B3b3b2a): bez zmian (orto:diff 0, pomosty 19 bez zmian, bridgeDeckAt i groundY w 12 punktach równe main). Końce pomostów Mełgiewskiej, wiaduktu Zamkowej i kładki są w teście murów places-tiles; (2430,4; 272,9) i (2402,9; 265,4) to punkty szwu z = 270 poza pomostem (k1403), nie końce."`;
   - v1419: do długu B3c dopisz: odczyt `lazyArray` z wnętrza jej własnego `compute` po cichu daje pustą albo częściową tablicę (`filled=true` przed liczeniem); propozycja: jawny błąd przy odczycie w trakcie liczenia (z testem), jeśli tanie, zrób w tym PR, inaczej zostaw w długu.

## Testy i wzorce
- Wynik dla gracza bez zmian: złoty hash podłogi, dwa równe przebiegi Lublina, `hashes:check`, `tables:check`, skan bez nowych miejsc (`pnpm scan:diff origin/main report`), skróty scen, miejsc i postaci równe main w dwóch kolejnościach pierwszych odczytów, zapis bajt w bajt jak main.
- Sonda wywołań przy imporcie `@seki/sim`: po zmianie przy imporcie liczy się tylko sieć ruchu (albo to, co zostaje do B3b3b2c, wypisane w ADR).
- Sondy mutacyjne (np. jedna scena z powrotem liczona przy imporcie musi wywalić test); `pnpm bench:ab origin/main HEAD` w parach przeplatanych; czas testów sim i app w parach z main (ADR-0083); test sesji jak w B3b3b2a (import, nowa gra, teleport, 30 kroków).
- Wzorce: Lazy Load (Fowler), Virtual Proxy (GoF), Spatial Partition (Nystrom), World Partition (Unreal), memoizacja z grafem zależności; różnice w ADR-0115, nowa sekcja „Wykonanie (B3b3b2b)”, plan dalszy i dług B3c.

## Bramki
`pnpm typecheck`, `pnpm lint` (kod 0), `pnpm depcheck`, `pnpm build`; testy core, sim, engine, app, persistence; `pnpm exec vitest run tools/code-health`; `tables:check`, `hashes:check`, złoty hash bez zmian, skan bez nowych miejsc. Każdy nowy test poniżej ok. 5 s. Plik do 500 linii, funkcja do 120.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity; każdy, także commit scalenia, kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3b3b2b-raport.md: pomiar, podział, rozwiązanie, liczby przed i po, wynik wobec main, testy i sondy, dług, czego nie sprawdzono, gałąź, ścieżka worktree i SHA.
