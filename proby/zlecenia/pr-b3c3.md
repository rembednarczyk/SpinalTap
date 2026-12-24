## Co
ADR-0115 B3c3: renderer czyta mapę per chunk wokół miejsca, a nie całego miasta przy starcie.

- Nowy `mapcity/map-reach.ts`: chunki w pobliżu miejsca, wynik liczony raz na chunk, wpis pod kluczem z zapasem 1 m.
- Per chunk czytają: `landmarks/match` (kontekst 70 m), `remembranceNear` (`remembrancePlacesNear`), `utility-poles`, `steps-osm` (z porządkiem całej mapy).
- `SceneLamps` czyta światła grupy dopiero, gdy oko podejdzie; `planSceneHalos` pomija grupy bez wczytanego bloku.
- Sim: tylko eksport `MAP_REACH` i `BUILDING_OVERHANG`.
- Testy `renderer-tiles` i `map-reach-readers`; sekcja „Wykonanie (B3c3)” w ADR-0115.

## Wzorzec
Lazy Load i Spatial Partition (siatka chunków, „Game Programming Patterns”), zapytanie o sąsiedztwo z zapasem jak broad phase.

## Dowód
- Odczyty chunków nabrzeża przy starcie: 146 → 106 (reszta to auta B3c4 i sieć ruchu B3c5); przy punkcie na nabrzeżu z engine 120 → 0.
- Skróty czytelników i siatek renderera: 9/9 równe main w trzech kolejnościach.
- Mutacje 16/17 czerwone (zielona równoważna).
- Migawka NPR zgodna bez aktualizacji; `scan:diff` 4803 → 4803; `hashes:check` zgodny.
- Paczka `settings` +0,99 kB (gzip +0,30).
- Lokalnie: typecheck, lint, depcheck, code-health, test:related, engine i app 3088 testów, build.

## Nie sprawdzono
- Budżety wywołań rysowania i aktywnych siatek w scenach miasta lokalnie (G-1121, `beforeAll` ponad 90 s pod obciążeniem); sprawdzi CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
