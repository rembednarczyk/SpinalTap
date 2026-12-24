Zadanie: ADR-0115, krok B3c (app, sim, core): rejestr z częścią miasta. To duży krok; Twoje zlecenie to PLAN PODZIAŁU B3c i PIERWSZY PODKROK (B3c1) jako jeden PR.

Stan na main (ce488e09 i późniejsze): B3b3b2d scalone (#1448). Import `@seki/sim` liczy już tylko sieć ruchu dla systemów (fasada `traffic.ts`) i 5 wywołań bazowych; `Simulation.create` czyta całe miasto; engine czyta sceny przy starcie. Wszystkie kafle (warstwy `map` i `chunks`) pobiera `boot.ts` przy starcie (`installMapTilesAsync`), bez ekranu błędu.

Przeczytaj:
- ADR-0115 w całości od sekcji 5 (wszystkie „Wykonanie (B…)”, długi B3c rozsiane po sekcjach: grep „B3c”), zwłaszcza linie o B3c: rejestr z promieniem `MAP_TILE_DRAW_RADIUS`, histereza, ekran błędu z ponowieniem (ADR-0057), strona siatki GPS jako źródło ładowania z etykietami spójnych obszarów (G-1117), sonda engine (`steps-osm`, `utility-poles`, `landmarks/match`, `skyline-layout-gen`, `REMEMBRANCE_PLACES`), czyszczenie pamięci podręcznych z kaflem (`CELLS`, `AROUND`, `perChunk`, komórki barier, siatka murów, `foot-zones`, `crowd-kerb-parks`, `kept-ways`, `STREETS`, `LUBLIN_STREET_PROPS`), plasterek trackera raz na klatkę, test mapy przy części kafli (uwaga kuratora #1391);
- ADR-0114 (E1b, E1c), ADR-0057, ADR-0046, ADR-0031, ADR-0083; docs/agenci-zasady.md;
- w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad: skala-b3b3b2d-raport.md, v1448-raport.md, k1448-raport.md.

Gałąź `feat/mapa-kafle-b3c1` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b3c1 origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy. Vitest z korzenia repo. Maszynę dzieli agent ogólny (ADR-0116 hovercar, PR #1444 w weryfikacji, potem etap 5): NIE ruszaj `packages/sim/src/systems/traffic*`, `vehicle*`, `police*`, `crime-system`, `packages/sim/src/world/vehicle`, `police-patrol`, `components/vehicle.ts`. Sieć ruchu per kafel (dług B3b3b2d) zostaw na późniejszy podkrok B3c po scaleniu #1444 i zapisz to w planie. Scalanie main: `git merge -m "…" origin/main` ze stopką. NIE PUSHUJ.

## Zakres
1. **Plan podziału B3c** (w ADR-0115, nowa sekcja „Plan B3c”): podkroki po ok. 25 plików, każdy z wynikiem dla gracza równym main albo opisaną zmianą, kolejność i zależności (w tym sieć ruchu per kafel po hovercarze). Najpierw zmierz: co przy starcie gry i `Simulation.create` czyta treść chunków spoza pierścieni wokół startu (sonda wywołań jak w B3b3b2d), co engine czyta przy starcie.
2. **B3c1**: wybierz pierwszy podkrok, który najwięcej odblokowuje i nie dotyka systemów ruchu. Kandydaci: (a) ekran błędu z ponowieniem przy starcie w `boot` i etap kafli w ekranie ładowania (Retry, Nygard „Release It!”, ADR-0057); (b) etykiety spójnych obszarów stron siatki GPS liczone przy imporcie (connected component labeling), które zamykają G-1117; (c) `MAP_TILE_DRAW_RADIUS` w core i rejestr kafli z histerezą bez jeszcze zwalniania (wejście kafli). Uzasadnij wybór w ADR. Jeśli wybierzesz (b), poprawka G-1117 ma test, który bez niej pada, i usuwa miejsca z bazy skanu, jeśli są.
3. Wynik dla gracza równy main (poza świadomą zmianą podkroku): złoty hash, `hashes:check`, `tables:check`, `pnpm scan:diff origin/main report` bez nowych miejsc, zapis bajt w bajt (albo podbita wersja z migracją, jeśli zmieniasz zapis, czego raczej unikaj).

## LEKCJE z poprzednich kroków
- `lazyArray`/`lazyRecord` to Proxy; gorące pętle (co klatkę, na pieszego, na krok systemu) dostają zwykłe tablice albo funkcje z własną pamięcią. Tabela czytelników w raporcie dla każdego eksportu, który zmieniasz.
- Pole dodawane do rekordu warunkowo spreadem daje dwie mapy V8 i spowalnia gorące pętle (#1444): pola zawsze w literale.
- Liczenie przeniesione z importu do ciała testu może przekroczyć 20 s na zajętym shardzie CI (#1446): ciężką oprawę wspólną dla plików testów trzymaj w `beforeAll`, długie jazdy w testach sesji rysuj rzadko.
- CI pomija e2e, gdy zmiana jest tylko w sim; jeśli ruszasz app/boot, e2e ruszy. Lokalnie: `pnpm build` i `pnpm e2e e2e/smoke.spec.ts` (bez M0) przy zmianach rozruchu.

## Wzorce
World Partition (Unreal), Spatial Partition (Nystrom), streaming z histerezą (Game Programming Patterns / level streaming), Retry z ekranem błędu (Nygard), connected component labeling (jeśli b). Różnice w ADR-0115 „Wykonanie (B3c1)”.

## Bramki
`pnpm typecheck`, `pnpm lint` (kod 0), `pnpm depcheck`, `pnpm build`; testy core, sim, engine, app, persistence, ui (jeśli ruszasz); `pnpm exec vitest run tools/code-health tools/i18n-scan`; `tables:check`, `hashes:check`, złoty hash bez zmian, skan bez nowych miejsc; nowy tekst dla gracza w `i18n/{en,pl}`. Każdy nowy test poniżej ok. 5 s. Plik do 500 linii, funkcja do 120. Zmiana widoczna dla gracza (np. ekran błędu): plik w `changelog.d/`.

## Commity i raport
Conventional Commits po polsku, bez `wip`, małe commity; każdy, także scalenie, kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` z pełnymi ścieżkami. NIE PUSHUJ. Liczby w commitach sprawdzaj z kodem.

Raport po polsku, wprost, bez myślników em, do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c1-raport.md: pomiar, plan podziału B3c, wybór B3c1 z uzasadnieniem, rozwiązanie, tabela czytelników, liczby przed i po, wynik wobec main, testy i sondy, smoke, dług, czego nie sprawdzono, gałąź, ścieżka worktree i SHA.
