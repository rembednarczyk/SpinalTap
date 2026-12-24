ADR-0115, krok B3b3b1: miejsca postaci liczone przy pierwszym odczycie.

## Co się zmienia
- `lazyPoint` i `lazyHeight` (`content/lazy.ts`, Virtual Proxy): punkt z getterami `x`, `y`, `z` liczony raz przy pierwszym odczycie; `spotNear`, `againstWall` (`placesOn` w `places.ts`) i `ground()` w `terrain.ts` dają takie punkty.
- Treść, która tylko stawia postacie, nie czyta przy imporcie murów ani terenu; `GAME_PROPS`, `KANAL_PROPS`, `CROWD_*`, `SEAT_SPOTS` jako `lazyArray`, `SCHEDULES` i `KANAL_PATROL_SCHEDULES` jako `lazyRecord` (klucze patroli z `KANAL_PATROL_KEYS`).
- Uwagi z przeglądu #1412: jawny błąd nawisu budynku z id budynku i chunka, zasięg murów w teście z `max(d, d_facing)`, zabytki z `LANDMARK_BUILDINGS`, przypadek klocka nad ziemią (C1).
- B3b3b2a i B3b3b2b (sceny w grafie importów miejsc, sceny z meblami i terenem) zaplanowane w ADR-0115.

## Wynik wobec main
Zapis bajt w bajt jak na main (`SAVE_SCHEMA_VERSION` bez zmian), `KeyIndex` bez zmian, złoty hash bez zmian, `hashes:check`, `tables:check` zielone, skan 4803 bez przybyłych i ubyłych miejsc; skróty 775 eksportów równe main w dwóch kolejnościach odczytów. `bench:ab`: import 1571 → 1528 ms, sterta po imporcie 101 → 94 MB, cały test −1,3%.

## Wzorzec
Virtual Proxy (GoF), Lazy Load (Fowler, PoEAA), deskryptory aktorów z World Partition (Unreal); różnice w ADR-0115 „Wykonanie (B3b3b1)”.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
