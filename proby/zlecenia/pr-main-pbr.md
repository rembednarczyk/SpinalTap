## Co
Main czerwony: `packages/sim/test/police-block-rules.test.ts` > „the traffic stops before the car across its lane…” pada TypeError (`car.vel` undefined).
Przyczyna: ADR-0133 P2a (#1970) dodał w `roomBeforePlayerCars` odstęp Gippsa z prędkością auta przed sobą (`c.car.vel`), a test etapu 6g (#1963) buduje auta bez `vel`. Oba PR-y były zielone osobno; razem padają na main (a52af363 i nowsze).
Poprawka: auta w teście dostają `vel: {0,0,0}` (stoją, jak zakładał test). Progi testu bez zmian; kod produkcyjny bez zmian.

## Dowód
Na origin/main 4d27e9da test pada (1/9), z poprawką 9/9. Typecheck i lint czyste.
