ADR-0115, commit 4 z planu: sceneria w dwóch pierścieniach wokół gracza (`SceneryCatalog` i `ScenerySync`), bez zmiany `RenderPort`.

## Zmiany
- `presentation/scenery-catalog.ts`: sceneria po chunku i pierścieniu. Daleki (1500 m, zwolnienie 1564 m): budynki, teren, grunt, oznakowanie; bliski (700/764 m): `street-props`, `vehicle`. Id widoków jak dziś.
- `WORLD_SCENERY_CATALOG`: `WORLD_SCENERY` podzielone po `MAP_CHUNKS` bez reszty.
- `presentation/scenery-sync.ts`: sloty chunk × pierścień z histerezą; najpierw wyjścia („unloaded”, bliski przed dalekim, widoki od końca), potem najwyżej 2 wejścia na synchronizację, od najbliższego chunka. Bez gracza sceneria bez zmian.
- `RenderSync` oddaje scenerię `ScenerySync`; `GameSession` dostaje katalog. Stałe pierścieni w `core/src/ports/map-tile-port.ts` (zgoda w ADR-0115).

## Odstępstwa (ADR-0115, „Wykonanie (commit 4)”)
1. Miasto (2,9 km) nie mieści się w pierścieniach: start dostaje 7543 z 8916 widoków; brak Nabrzeża (1,8 km od startu) i mebli trzech chunków Podzamcza. Obraz bez zmian, bo kamera rysuje do 320 m, budynki do 1400 m, meble do 650 m; panorama, drony, patrole i dźwięk pokoi czytają `WORLD_SCENERY` wprost. Test: start to dzisiejsza lista przefiltrowana do pierścieni (te same id, ta sama kolejność).
2. Pierwsza synchronizacja po `clear` w kolejności id (jak dziś), bo `map-city` przydziela bariery do bloków z meblami (`barrierBlock`); kolejność późniejszych wejść to sprawa commitu 5.

## Dowód
- `scenery-rings.test.ts` (8 testów): budżet, kolejność, histereza, ten sam stan po 4 drogach, zabrane auta.
- `scenery-world.test.ts`: podział bez reszty, start równy liście przefiltrowanej.
- `scenery-rings-session.test.ts` (fałszywy `RenderPort`): przeskok na Nabrzeże, wyjścia przed wejściami, najwyżej 2 sloty na klatkę, na koniec stan jak przy starcie w tym miejscu.
- Sondy mutacyjne: 9 z 9 czerwonych.

## Pomiary
- Pierwsza synchronizacja 3,4–7,8 ms z budową katalogu (dziś 2,4–3,9 ms), kolejne 0,1–0,3 ms. Start w node w szumie (`heapTotal` 235,0 → 235,3 MB).
- `npr-perf` dc/am bez zmian: reference 202/90, phone-w3-hala 69/44, phone-low 210/141 (trójkąty niżej). Migawka NPR zgodna.

## Sprawdzone
typecheck, lint, depcheck; sim, engine, app, core, code-health, glitch-scan (6930 testów); `scan:diff origin/main` 0/0; build; `hashes:check` (złoty hash nietknięty).

## Nie sprawdzone lokalnie
Sceny „city in TPP” z `npr-perf` (limit `beforeAll` 90 s pod obciążeniem także na main; sprawdzi CI), etap `city` w przeglądarce, telefon. Przegląd topography-curator w toku.

Wzorce: strumieniowanie komórek wokół źródła z histerezą (Unreal World Partition, streaming sources), budżet wczytań na klatkę (time slicing), Spatial Partition („Game Programming Patterns”).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
