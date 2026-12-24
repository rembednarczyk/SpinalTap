## Co
ADR-0115, krok B3b1: teren i nawierzchnie w `@seki/sim` liczone per kafel i leniwie, z sąsiadów w zasięgu zależności (`TERRAIN_RANGE` 720 m; szwy biorą oczko siatki od sąsiada sąsiada). Brak kafla w zasięgu kończy się jawnym błędem z nazwą chunka. Plan B3b2 (drogi, auta, tłum, meble) i B3b3 (miejsca postaci i klucze, `landmarksNear`, `GAME_PROPS`, sceny) w ADR-0115, sekcja „Wykonanie (B3b1)”.

Wzorce: Lazy Load (Fowler, PoEAA), Spatial Partition (Nystrom), komórki z zależnościami jak w Unreal World Partition; różnice w ADR.

## Wynik wobec main
- Bitowo równy: skróty 24 struktur i 741 340 zapytań (wysokość, pomosty, nawierzchnie); złoty hash bez zmian, dwa równe przebiegi Lublina, `hashes:check`, `tables:check`, skan glitchy 4801 → 4801 bez zmian kluczy.
- Klucze zapisu: żadna z 29 odsuwanych od muru postaci nie zmienia chunka klucza, `SAVE_SCHEMA_VERSION` bez zmian.
- Pomiar (mediany 6 par): import sim 2070 → 2008 ms, sesja 1648 → 1720 ms, nowa gra 781 → 791 ms, sterta 239 → 234,5 MB, teleport na Nabrzeże 227 → 223 ms (całość w szumie; import nie tanieje, póki sceny z B3b3 wymuszają teren).

## Testy
`packages/sim/test/terrain-tiles.test.ts` (6 testów, ok. 1,1 s; 3 testy zasięgu padają na main), sondy mutacyjne 21 (11 czerwonych, 10 zielonych to luźne marginesy zasięgu). Lokalnie: typecheck, lint, depcheck, build, 912 plików / 6653 testy, code-health.

Pierwszy commit ma tytuł `wip(sim)`; squash przy scaleniu da poprawny tytuł.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
