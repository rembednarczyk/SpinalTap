## Co
ADR-0115, krok C1: czytelnicy scenerii w engine (trasy dronów i patroli, meble barier, emitery dźwięku pokoi) biorą tylko chunki w pierścieniach. W grze engine nie buduje całego `WORLD_SCENERY` ani `worldSceneryId`.

- 11538665 `test(sim)`: uwagi weryfikatora #1377 (test kolejności źródeł w slocie chunka, głośny błąd widoku z chunkiem spoza katalogu, 7543 widoki scenerii w ADR).
- fac7c7b5 `feat(engine)`: bloki mebli barier per chunk.
- c57c9786 `feat(engine)`: emitery dźwięku pokoi z bliskiego pierścienia.
- 2e3a9076 `feat(engine)`: `LanePlanner`, trasy dronów i patroli z trzymanych chunków, przeplanowanie w krokach w budżecie klatki.
- 968631d2 `docs(adr)`: „Wykonanie (C1, 5.12)” w ADR-0115.

## Liczby
- Lista całego miasta przy rozruchu: 833 ms na main, teraz nie powstaje.
- Trasy dronów i patroli: 277 ms w jednej klatce tytułu na main, teraz 267 ms w 3 klatkach (najdłuższa 200 ms pod SwiftShaderem).
- Node: czytelnicy engine 842 → 748 ms, heap 211,2 → 205,5 MB.
- Ekran ładowania i rozruch strony: w rozrzucie.

## Sprawdzone
typecheck, lint, depcheck, build, code-health; testy sim, engine i app (5718); `hashes:check`; `scan:diff` 4801 → 4801; skróty struktur E1b równe main; 12 sond mutacyjnych czerwonych. Trasy, meble i emitery na starcie jak na main.

## Ryzyka
- Flota patroli to 10 najdłuższych tras z trzymanych chunków, więc poza startem może wybrać inną ulicę niż main.
- W `lublin-preview` nie latają drony ani patrole (id widoków spoza kafli).
- Krok planu do 16 ms na ciepło przy budżecie 8 ms.

Dług: C2 (`far-city`, `signage-plan`, `dressing`, `radio-speakers`), B2 (`city-map`, `walk-grid`).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
