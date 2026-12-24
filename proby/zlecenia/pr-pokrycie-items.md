## Co
Main jest czerwony od #1393 (5.12) w jobie „Typecheck, lint, architecture, unit tests”: `Coverage for branches (99.77%) does not meet "packages/core/src/items/**" threshold (100%)`. Niepokryta była gałąź broni bez amunicji w `grantWeapon` (`inventory.ts:275`).

## Zmiana
Jeden test w `packages/core/test/items-inventory.test.ts`: pałka wręczona przez fabułę trafia do slotu melee z pustym magazynkiem, sakiewka zostaje ta sama, `ammoAdded` 0.

## Dowód
- Przed: `inventory.ts` 98,86% gałęzi, niepokryta linia 275.
- Po: `inventory.ts` 100% (testy core 583/583).
- Progu nie ruszałem.

## Czego nie sprawdzono
Pełne `test:coverage` lokalnie; wynik da push na main (PR biegnie bez pokrycia).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
