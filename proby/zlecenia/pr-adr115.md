ADR-0115: sceneria, teren i id per kafel. Łączy E1c i E2 z ADR-0114. Zmiana tylko w dokumentacji, kod pójdzie kolejnymi PR-ami według planu z punktu 10.

## Najważniejsze decyzje
- **Pierścienie scenerii wokół gracza:**
  - daleki: 1500 m, zwalnianie od 1564 m; budynki i teren;
  - bliski: 700 m, zwalnianie od 764 m; meble, bariery i auta.
  
  `RenderPort` się nie zmienia. `RenderSync` dostaje `SceneryCatalog`. Najpierw obsługuje wyjścia, potem wejścia od najbliższego chunka. W grze najwyżej 2 wejścia na synchronizację.
- **Stałe sloty id z kafla:** wzorzec Hi/Lo, przy czym „hi” wynika ze współrzędnych kafla.
  - Byty: 100M + slot × 20 000. Widoki: 1G + slot × 10 000.
  - Chunki spoza kafli zostają przy dzisiejszych schematach, więc złoty hash podłogi się nie zmienia.
  - Test CI pada, gdy kafel zużywa ponad połowę zakresu.
- **Zapis:** zapis nie trzyma `EntityId`, więc `SAVE_SCHEMA_VERSION` zostaje 54. Poprawia to założenie ADR-0114 o migracji.
- **Teren per chunk:** szwy domykane parami. `WORLD_STREET_PROPS` per chunk, z zasięgiem sąsiadów.
- **Zaparkowane auta per kafel:** decyzja użytkownika 4.12, zapisana w `docs/decyzje.md`. Pójdą osobnym PR-em na końcu etapu, z przeglądem kuratora topografii i `scan:diff`.
- **Wzorce:** Unreal World Partition, Unity Addressables, Hi/Lo (Fowler, PoEAA), Object Pool. Różnice opisane są w punkcie 9.
- **Stałe pierścieni w `core/src/ports/map-tile-port.ts`:** zgoda orkiestratora w ramach tego ADR-u.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
