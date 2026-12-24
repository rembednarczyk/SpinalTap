## Co
ADR-0115 krok B3c2b: przejścia, rzeczy gry i schody liczone per chunk i per scena. Pole `props` chunków startu nie czyta już kafli nabrzeża. Wynik dla gracza bez zmian.

## Zmiany
- Przejścia per chunk: ręczne `HAND_PASSAGES` osobno, mapowe z `mapPassagesOf`, budynki chunka biorą swoje przez `chunkPassages`; `inPassage` i `nearGame` szukają tylko w chunkach w zasięgu `PASSAGE_OVERHANG` (40 m; dziś najdalej 23,9 m). `PASSAGES` całego miasta zostaje dla sieci ruchu (B3c5).
- Rzeczy gry per scena: `game-scenes.ts` (M0, kanał, targ Alchemii, W-3), każda z prostokątem terenu; chunk dostaje rzeczy scen, których teren go dotyka.
- `METRO_FOOTPRINTS` ze stałych miejsc wejść, bez terenu.
- Schody per chunk w `barrier-room` (`flightsOf`, `nearFlight`, `LISTED_OVERHANG` 6 m).
- `chunksNearPoint`: lista chunków raz na komórkę 16 m.
- Po przeglądach #1463: `W3_CLEARED` jako własna lista W-3 (k1463), test graniczny zapasu latarni (v1463).

Wzorzec: podział przestrzenny na komórki (spatial partitioning, „Game Programming Patterns”, rozdz. Spatial Partition) z zasięgiem nawisu obiektu poza komórkę, jak w ADR-0115.

## Dowody
- Odczyty kafli nabrzeża przez `props`: przed 2 drogi (przejścia, rzeczy W-3), po 0. `street` nadal 106 odczytów od aut (B3c4/B3c5).
- Skróty treści i symulacji równe main w trzech kolejnościach odczytów; złoty hash bez zmian; `scan:diff` 4803/4803; zapis bez zmian.
- Mutacje: 19/21 czerwonych, dwie zielone wyjaśnione w ADR.
- Po merge main: `tile-registry-scenes.test.ts` i `determinism.test.ts` zielone (17 testów).

## Bramki
typecheck, lint, depcheck, code-health, test:related, sim/core/persistence (3826), hashes, tables, skan, build zielone. W lokalnym przebiegu engine+app padają 2 testy `barrier-models` przez mock z `metro-roof-plain` w tym samym wątku; to samo na main, zgłoszone jako G-1165.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
