ADR-0115, commit 3 z planu: `WORLD_STREET_PROPS` liczone per chunk, na żądanie, z wynikiem równym przebiegowi przez całą mapę co do bitu.

## Zmiany
- `chunkStreetProps(chunks, raw)`: chunk na żądanie; chunki w `SpatialHash` po granicach. Chunk czyta najwyżej dwa pierścienie (`kept` sąsiada potrzebuje `clear` jego sąsiadów).
- Czytelnicy biorą tylko chunki swojego miejsca przez źródło mebli (`StreetSource`: `propsOf` + `chunksNear`; w grze `GAME_STREET`):
  - `furniture-index`: komórki 16 m per chunk;
  - `barrier-room`: odciski i drzwi fasad per komórka 16 m (`facadeDoorsOf`, zasięg drzwi 4 m, pamięć per komórka);
  - `district-targ`, `plac-zamkowy-*`, `katedralny-detail`, `activity-spots` (`benchSeatNear`), `traffic` (`stopsAlong`) przez `propsNear`.
- `SEAT_SPOTS` i `world-map` nadal przechodzą wszystkie chunki przy imporcie.
- ADR-0115: sekcja „Wykonanie (commit 3)” (odstępstwo od pkt 7: dwa pierścienie zamiast sąsiadów w zasięgu) i uwaga kuratora z #1343 o rampach stromych dróg (`WAY_REACH` 16 m).

## Dowód
- Skróty 12 struktur bez zmian (`WORLD_STREET_PROPS` 8151319233c75f3f, `WORLD_SCENERY` 3f513d9ff07e7e32) i skróty czytelników (`ACTIVITY_SPOTS`, stragany, detal placów, `SEAT_SPOTS`, `GAME_PROPS`, `GAME_ACTORS`, `TRAFFIC_ROUTES`, `inFootprint` i `barrierBlocked` w 9032 punktach) identyczne przed i po.
- `street-props-chunks.test.ts` (12 testów): kawałki w granicach chunka; każdy chunk sam w osobnej instancji równy całej mapie, najwyżej dwa pierścienie; podział 5 × 5 (ponad 10 000 kawałków) równy jednemu chunkowi; kolejność odwrotna i przeplatana; przypadek ułożony ręcznie z drzwiami, ławką i przystankami tuż za granicą sąsiada.
- Sondy mutacyjne: 9 z 9 czerwonych (zasięgi drzwi 4 m, przystanków 10 m i ławek pilnuje przypadek ułożony ręcznie).
- `scan:diff origin/main`: 4786 → 4786, 0 nowych i 0 ubyłych; `hashes:check` zgodny, złoty hash nietknięty.
- typecheck, lint, depcheck, build; sim 2729 testów, engine/core/narrative/persistence/ui/tools 6094, app 700.

## Start
Import `@seki/sim` + `setup`, średnia sumy z 3 par: 3620 → 3485 ms (szum), `heapTotal` 233,5 → 235,0 MB. Budowa indeksu mebli przeszła z importu do `setup`.

## Nie sprawdzone lokalnie
e2e (renderer nietknięty), `test:coverage`, build, `scan:diff`, testy app i engine po ostatnim commicie (refaktor czytelników pod test; skróty czytelników równe). Przegląd topography-curator w toku.

Wzorce: Lazy Load (PoEAA), Spatial Partition i Spatial Hash („Game Programming Patterns”), strumieniowanie komórek jak w Unreal World Partition.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
