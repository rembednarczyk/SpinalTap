## B3c8c (ADR-0115): pamięci renderera oddają treść kafla, który wychodzi

- `perMapChunk` korzysta z `perChunk` z sim (`tilesLeftCheck`, `keptSince`): przepisy, słupy, biegi schodów, całe `keyedAt`.
- `places` w `steps-osm` i `DOGS` w `robodogs.ts` jako `TileMemo` z chunkami, z których powstały (psy bram: chunk przejścia i chunki murów przy wylotach).
- `sceneryIndex`, `StreetProps.flush` (licznik `left`) i `LanePlanner` liczą od nowa po wyjściu kafla, także gdy kafel wrócił.
- `planSiteSigns` pomija elementy nad treścią spoza pamięci (`pointHeld`, wspólne z `site-drones`).
- Sim tylko eksportuje `tilesLeftCheck`, `TileMemo`, `perChunk`, `mapTilesLeft` z `@seki/sim/lublin`.
- Gra nadal nie włącza zwalniania (`release`); to B3c8d. Wygląd bez zmian.
- Dokumentacja: ADR-0115 „Wykonanie” i „Zostaje”, mapa kodu toru, backlog, indeks.

### Sprawdzone
- `lublin:pomiary` wobec main: `reach:equal` bit-równe, `ring:edge` 0 braków, skan 4809 → 4809, rozmiar paczki i start bez zmian.
- `e2e/npr-perf.spec.ts` 14/14 bez nowej migawki; złoty hash bez zmian.
- `pnpm mutate docs/mutacje/b3c8c.json`: 10/10 pada; `pnpm dowod`: test pada bez zmiany, przechodzi z nią.
- `pnpm gates --pkgs engine,sim,app`: 8/8.

### Niesprawdzone
- Zysk pamięci renderera w przeglądarce i zachowanie z włączonym `release` (B3c8d).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
