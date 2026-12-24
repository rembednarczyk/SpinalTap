# Brief B3c5c3a (ADR-0115): mapa miasta bez odczytu treści chunków (warunek W5a kuratora, przed c3)

Polecenie użytkownika 10.12: łańcuch Lublina B3c5c (c1–c4) → migracja zapisu v58 → B3c6. c1 (#1536) i c2 (#1544) są scalone. Kurator kb3c5c2 postawił warunek W5a **przed c3**: warstwa gry mapy miasta nie może czytać treści chunków. Ten krok robi tylko to.

## Start
- Gałąź `feat/mapa-kafle-b3c5c3a` od `origin/main` (zawiera #1544 i docs #1545).
- Przeczytaj: ADR-0115 (plan B3c5c, wykonanie c1 i c2, uwagi), `docs/backlog.md` (akapit „Cały Lublin”, wpis z 10.12 o W5a/W5b/W4), w scratchpadzie `kb3c5c2-raport.md` (§5 i §6, sonda `topo-kb3c5c2/probe/topo-decks.test.ts` i `probe/reads.txt` ze stosami odczytów), `vb3c5c2-raport.md`, `skala-b3c5c2-raport.md`.
- Nie pushuj. Tylko nowe commity, bez amend i reset. Conventional Commits po polsku, stopka:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, `rm` z pełną ścieżką.

## Problem (kb3c5c2 §5)
`buildCityMap` czyta 4 klucze `.ground` treści chunków:
- `krakowskie-1-0.ground`: pomosty (`bridgeDecksOf` ← `deckGroundAt` ← `groundY`), wysokość grupy rekwizytów M0 (`district-m0.ts:40`);
- `krakowskie-2-0.ground` i `krakowskie-2-1.ground`: **nawierzchnie** (`surfaceLiftAt` ← `surfaceY` ← `restingY` ← `onPaving` myjni, `district-car-wash.ts:73`, `CAR_WASH_PROPS` w M0);
- `stare-miasto-1-0.ground`: pomosty czytane przez samą mapę (`buildDistrictMap` → `groundAt` = `ground(x,z).y`, `city-map.ts:196`, `minimap.ts:57`), klasyfikacja pomost/blok rekwizytu.
W c2 jest bezpiecznie (całe miasto w pamięci). Od c3, gdy część kafli to duchy, budowa mapy rzuci wyjątek. Ciche zastępstwo (surowy NMT, pusta lista) jest zabronione: rekwizyty przeszłyby z bloków do pomostów, a auta myjni dostałyby inną wysokość.

## Zakres i wybór wariantu
- **Wariant A (zalecany przez orkiestratora):** wynik potrzebny mapie (prostokąty, klasyfikacja pomost/blok, linki, woda, wysokości rekwizytów M0 i myjni, jeśli mapa ich potrzebuje) pieczony w danych: warstwa kafla `map` albo tablica pod `tables:check`. Skaluje się na cały Lublin, bo mapa całego miasta nie wymaga wtedy treści żadnego chunka. Wzorzec: dane wypiekane offline (baking, jak navmesh i lightmapy; „Game Programming Patterns” nie ma tu nazwy, podaj źródło, np. Unreal World Partition HLOD/minimapa albo Unity NavMesh bake) plus Repository po stronie gry.
- **Wariant B:** chunki scen przypięte do pierścienia treści listą wyprowadzoną z `game-scenes.ts` (nie ręczną), z testem, że lista odczytów mapy jest jej podzbiorem. Prostszy, ale trzyma treść scen w pamięci stale i rośnie z każdą sceną.
- Wybierz A, chyba że znajdziesz mocny powód przeciw (np. pieczenie wymaga przeniesienia logiki engine do importu). Decyzję z uzasadnieniem zapisz w ADR-0115 (sekcja „Wykonanie (B3c5c3a)”).
- Popraw komentarz testu mapy i opis w ADR: „pomosty i nawierzchnie”, a `stare-miasto-1-0` czyta `groundAt` mapy.

## Testy (warunki kuratora W5a)
- `buildCityMap` przy rejestrze wokół `QUAY` (kafle Krakowskiego to duchy) nie rzuca i daje mapę głęboko równą main (`toEqual`). W wariancie A lista dozwolonych odczytów (`DECKS_READ` albo jej odpowiednik) jest pusta.
- Mutacja „duch zwraca `[]` zamiast błędu” ma dać czerwony test (sonda mutacyjna w scratchpadzie, wynik w raporcie).
- W wariancie A: zmiana pieczonych danych bez zmiany kodu (i odwrotnie) daje czerwone `tables:check` albo test równości pieczenia.
- Nowe testy krótkie (Unit test time: test > 75% z 20 s w tempie maina pada). Limitów nie podnosimy.

## Bramki
typecheck, lint, depcheck, `tools/code-health`, `pnpm test:related` (bez argumentu), `pnpm hashes:check`, złoty hash podłogi bez zmian (nie aktualizuj; jeśli się zmienia, opisz i zatrzymaj się), test dwóch równych przebiegów Lublina, `pnpm tables:check`, `pnpm orto:diff` (0), skan bez nowych miejsc (`pnpm scan:diff origin/main report`), `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2 przez seki-heavy), build. Jeśli zmienia się rysowanie mapy albo minimapy w engine: migawka NPR bez zmian (`pnpm e2e e2e/npr-perf.spec.ts` bez `--update-snapshots`). Zaczekaj na wynik każdej bramki przed raportem; nie kończ pracy z bramką w toku.

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c5c3a-raport.md`: wybrany wariant i powód, wzorzec i różnice, zmiany, testy W5a z dowodem (mutacje), bramki z logami (`scratchpad/b3c5c3a/`), czego nie sprawdzono, obszary cudze (engine: `city-map`, `minimap`), uwagi do c3 (W5b, W4, kształt `nodes`/`edges` w `TrafficTiles.take` przed zapisem). Odpowiedz krótko z commitami i nazwą gałęzi.
