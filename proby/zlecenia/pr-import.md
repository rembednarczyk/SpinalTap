Poprawka importu z przeglądu topography-curator #1344 (ADR-0114, przygotowanie pod cały Lublin): chunk kawałka liczony z punktu po zaokrągleniu, jak w poprawce G-810.

## Zmiany
- `props-gen.ts` (słupki krawężników): chunk z punktu po `r1`.
- `props-figures.ts`: bez fallbacku `?? chunk`; postać poza każdym chunkiem to błąd importu z nazwą gospodarza i jego chunka.
- `props-site.ts`: wspólna funkcja `ownerOf(site, p, what)` (funkcja, nie metoda `Site`, żeby nie przekroczyć 20 metod; zapadka god objects).
- `props.test.ts`: chunk sprawdzany przez `Site.chunkAt` co do bitu zamiast tolerancji 0,05 m; nowy test na zapisanych kaflach obejmuje drzwi, kalkomanie, postacie i słupki.

## Dowód
Na kaflach sprzed regeneracji nowy test pada dokładnie na jednym kawałku: „bollard at 428.2, -20 in krakowskie-2-0, lies in krakowskie-2-1”. Po `pnpm osm:props` przechodzi.

## Treść `lublin`
Zmienia się tylko ten słupek: z kafla 1_-1 do 1_0, te same liczby (`428.2,-0.2,-20,-0.06,165`). Zbiór kawałków bez zmian (10049, skrót po sortowaniu `8c9b26fee5bd21b3`). Zmieniły się skróty przynależności do chunka:

| Skrót | Przed | Po |
|---|---|---|
| `WORLD_STREET_PROPS` | 8151319233c75f3f | a2272a5520629225 |
| `WORLD_CHUNKS` | ad3e4c971a05cf9f | f7097b102d1962de |
| `WORLD_SCENERY` | 3f513d9ff07e7e32 | b255ad7480221d32 |
| `CHUNKS_SORTED` | 0a13d688d75be403 | 76f6d0e0212dca33 |

Bez zmian: `WORLD_BARRIERS`, `PARKED_CARS`, `CROWD_*`, `SHAPED_TERRAIN`, Fara, `ROOM_DETAIL_SCENERY` i czytelnicy mebli (`barrierBlocked`, `inFootprint` w 9032 punktach, `ACTIVITY_SPOTS`, `TRAFFIC_ROUTES`, `SEAT_SPOTS`). Złoty hash podłogi nietknięty, `hashes:check` zgodny.

## Sprawdzone
typecheck, lint, depcheck, `tables:check` (34), testy tools (1893), sim/core/engine/narrative/persistence/ui (6930), app (700), `scan:diff origin/main` 4786 → 4786 (0/0), build. Nie sprawdzone lokalnie: e2e, `test:coverage`. Bez `changelog.d` (gracz zmiany nie widzi). Przegląd topography-curator w toku.

Wzorzec: niezmiennik przynależności do komórki siatki (Spatial Partition, „Game Programming Patterns”) pilnowany po stronie generatora i odbiorcy.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
