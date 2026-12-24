## ADR-0115 B3c5c1: czytnik sieci ruchu z kafli

Pierwszy krok B3c5c (plan c1–c4 w ADR-0115). Gra dostaje czytnik tabeli tras i warstwy `traffic`, której pieczenie weszło w B3c5b (#1528). Nic w grze go jeszcze nie woła, więc wynik gry jest równy main: złoty hash, `hashes:check` i `tables:check` bez zmian.

**Zmiana**
- `packages/sim/src/content/lublin/traffic-pieces.ts`: czysty moduł (same importy typów) z kształtem warstwy i tabeli (przeniesiony z `tools/osm-import/src/traffic-layer.ts`, który go eksportuje dalej) oraz `routeOfPieces` i `piecesMeet`. Import (`netFromTiles`, `bakedDiffers`) i gra składają trasę tą samą funkcją.
- `packages/sim/src/content/lublin/traffic-tiles.ts`, `TrafficTiles`: tabela trzymana stale, `enter(id, json)` w dowolnej kolejności z kontrolą formatu, trasa cała dopiero ze wszystkimi kaflami z `row.tiles`, duch (Virtual Proxy jak chunki `MapTileRegistry`) daje pola tabeli i rzuca błąd przy odczycie geometrii, węzły i krawędzie grafu z kafli.

**Wzorce:** Linear Referencing (ISO 19148) dla kawałków, Virtual Proxy dla ducha trasy, Repository dla czytnika.

**Testy** `packages/sim/test/traffic-tiles.test.ts` (6 testów, ok. 1,4 s): trasy z kafli co do bitu równe `TRAFFIC_ROUTES`, `pointAt`/`pointOn` zgodne w ponad 10 000 punktów, graf równy `laneGraph()`, trzy kolejności wejścia kafli dają ten sam stan, duch rzuca błąd przy geometrii.

**Przegląd:** weryfikator PRZYJĘTE, kurator topografii ZGODNE (bajty kafli i tabeli tras bez zmian). Warunki kuratora i uwagi weryfikatora na c2–c4 są w backlogu (#1533).

Po dołączeniu main (B3c5b squash): konflikty add/add wzięte ze strony c1, `index.json` z generatora równy main; lokalnie 7 plików, 44 testy zielone.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
