ADR-0115 B3c8d: gra zwalnia kafle mapy (`release: true` w boot.ts); czytelnicy spoza pierścienia trzymają kafle dzierżawą do odczytu.

- sim: `MapTileStream.holdAt`, `pump(at, letGo)`; `sweeps` zamknięte erą `routesLeftCheck` (v1682).
- app: dzierżawy dla strony GPS, wczytania i metra (stacja docelowa i odjazdu, od biletu do przyjazdu); limit żądania kafla 30 s (`TILE_FETCH_MS`); bez zwalniania, gdy obraz stoi; test `crimeInReach`.
- engine: `LanePlanner` przelicza plan, gdy wyjdzie kafel, który czytał (v1694); testy słupów, `keyedAt`, indeksu scenerii, psa z `WALL_READ`.
- G-1276 (nowy, naprawiony tutaj, 12077e94): grunt o obrysie poniżej 3 punktów zostawał w `HeldScenery` po despawn; z `release` strona padała po skoku na nabrzeże.

Pomiary (przed → po): sterta JS na nabrzeżu 386,4 → 371,1 MB, drugi raz 390,2 → 378,2 MB; skok na nabrzeże 15,3 → 18,6 s (kafle wracają z portu). `reach:equal` równe co do bitu, `ring:edge` 0 braków, skan 4809 → 4809. Złoty hash i `hashes:check` bez zmian.

Dowód: `dowod` pada bez zmiany, przechodzi z nią; mutacje 22/22; bramki 7/7.

Runda po v1706 (NIE PRZYJĘTE):
- Podzamcze (npr-perf:112, 0ac521de, sim): `bring` dalekiego punktu się zakleszczał, bo klatki przy graczu zwalniały kafle, które przyszły pierwsze; `bring` trzyma teraz `holdAt(at)` do rozstrzygnięcia. Test w `tile-leave.test.ts`.
- W-3 (npr-perf:163, 80ce26bf, engine): `LanePlanner.canyonSteps` czytał grunt kafla spoza pamięci; planer bierze grunt tylko tam, gdzie treść jest w pamięci (`pointHeld`). Ten sam błąd groził na main po wczytaniu zapisu przy W-3. Test sesji start → most W-3.
- Limit żądania (d72cd5a6, app): `TILE_FETCH_MS` zastąpiony limitem braku postępu `TILE_IDLE_MS` (zegar od nowa przy nagłówku i każdym kawałku ciała). Test: 42 żądania sączone ponad 4 s każde przechodzą przy limicie 1 s; zatrzymane w połowie pada. ADR-0115: uzasadnienie z równoległymi żądaniami rozruchu.
- Lokalnie cały `e2e/npr-perf.spec.ts` 14/14, bramki 7/7, mutacje 25/25.

Runda po v1706b (NIE PRZYJĘTE: zegar od wywołania get liczył kolejkę HTTP/1.1 jako brak bajtów):
- Zegar portu (d91091d5): każdy bajt dowolnego żądania odnawia jeden zegar `TILE_IDLE_MS`; gdy cały port nic nie dostaje przez limit, wszystkie żądania w drodze są przerywane. Test: 41 żądań w kolejce 6 połączeń, bajt co 200 ms, ostatnie czekają ok. 30 s, limit 1 s: wszystkie przychodzą; zatrzymane w połowie przy pustym porcie pada po 1 s. Na d72cd5a6 test pada.
- G-1278 (nowy, S4, v1706b): plan kanionu `LanePlanner` nad częściową pamięcią nie odświeża się, gdy kafel dojdzie.
- 28 plików za zgodą orkiestratora (warunki v1706 i v1706b). Bramki 7/7 po scaleniu #1707, #1708 i #1710.

Na B3c8d2: pamięć jako stały pomiar, postój w pasie histerezy w przeglądarce, test sesji `HeldScenery` z `RenderSync`, sha `chunks`/`props` przy powrocie kafla (G-188, W-3), porzucona strona GPS trzyma dzierżawę, zwolnienie dzierżawy metra przy przyjeździe bez testu sesji.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
