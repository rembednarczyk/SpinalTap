ADR-0115, krok B3b3a: mury budynków i zabytki per chunk i leniwie.

## Co się zmienia
- Siatka murów 16 m (`places.ts`) wypełnia się chunk po chunku; komórka jest gotowa, gdy ma wszystkie chunki w zasięgu `BUILDING_OVERHANG` (40 m, na danych 35,6 m).
- `landmarksNear` bierze zabytki tylko z chunków wokół budynku; teren pod klockami W-3 i myjni liczy się tylko dla budynków, które ich dotykają.
- Chunk klucza postaci liczy się z punktu przed odsunięciem od muru; zapis zgodny, `SAVE_SCHEMA_VERSION` bez zmian.
- Nowe kontrole skanu K2b (`chain-piece-uncovered-chunk`) i K1 (`chain-seam-end-chunk`), baza 0.
- Sceny przy imporcie i leniwe miejsca postaci: B3b3b, plan w ADR-0115 „Wykonanie (B3b3a, 5.12)”.

## Wynik wobec main
Skan 4803 → 4803 bez zmiany kluczy, złoty hash bez zmian, `hashes:check` i `tables:check` zielone. `bench:ab` (6 par): import 1526 → 1511 ms, nowa gra 657 → 589 ms, sterta bez zmian; `landmarksNear` przy `Simulation.create` 23 → 6 chunków.

## Wzorzec
Lazy Load (Fowler), Spatial Partition (Nystrom), World Partition (Unreal), memoizacja z grafem zależności, jak B3b1–B3b2b; różnice w ADR-0115.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
