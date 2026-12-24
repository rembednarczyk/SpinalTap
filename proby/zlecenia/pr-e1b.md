ADR-0114 E1b: treść miasta liczona przy pierwszym użyciu i odsiew przestrzenny przy starcie sesji. Wynik symulacji bez zmian.

## Zmiany
- Część 1 (Lazy Load, PoEAA, jako wirtualne proxy GoF, `content/lazy.ts`): bariery per chunk, bryły ulicy i budynki chunków, `WORLD_SCENERY`, zaparkowane auta, tłum, indeksy `barrier-room` i Fara liczą się przy pierwszym odczycie, nie przy imporcie.
- Część 2 (Spatial Partition, Game Programming Patterns; `SpatialHash` z core):
  - siatki w `clearOfGame`, `byParkedCar` i dla pasów ruchu w `fits`;
  - `shapeGrid` kształtuje bloki 16×16 tylko podkładkami i rampami w zasięgu;
  - `clearedBuilding` pomija prostokąty rozłączne z obrysem;
  - `flightDeckAt` sprawdza pudełko przed `deckAt`.
- ADR-0114: sekcje E1b części 1 i 2, pomiary, plan na E1c (teren i `WORLD_STREET_PROPS` per chunk).

## Dowód równości
- Skróty SHA-256 dwunastu struktur są identyczne przed i po każdym commicie: `WORLD_BARRIERS`, `WORLD_STREET_PROPS`, `WORLD_CHUNKS`, `WORLD_SCENERY`, `PARKED_CARS`, `CROWD_*`, `SHAPED_TERRAIN`, Fara i inne.
- Złoty hash podłogi testowej bez zmian.
- `lazy-content.test.ts`: inna kolejność odczytu w osobnym grafie modułów daje ten sam stan.
- `content-culling.test.ts`: `shapeGrid` równe `shapeHeight` punkt po punkcie. Sonda (zasięg rampy bez blendu) daje czerwony test.

## Pomiary (node, sesja bez renderera)
| | main przed E1b | po E1b |
|---|---|---|
| import `@seki/sim` | 5,9–6,1 s | 1,76–2,10 s |
| `setup` sesji | 0,35 s | 2,06–2,24 s |
| import i `setup` razem | 6,2–6,5 s | 3,8–4,3 s |
| pamięć importu | 106,6 MB | 73,3 MB |

## Bramki u autora
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`: zielone.
- Testy sim, engine, glitch-scan i code-health: 5624 testy, wszystkie zielone.
- Testy app: 700 testów, wszystkie zielone.
- e2e: nie puszczane lokalnie, bo renderer się nie zmienił. Pełne e2e w CI.

## Czego nie sprawdzono
- Pomiaru `prepare` w przeglądarce po części 2.
- Niezależnej weryfikacji (change-verifier) jeszcze nie było, jest w kolejce.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
