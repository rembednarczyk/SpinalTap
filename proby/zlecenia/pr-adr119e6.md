ADR-0119 E6: zabici członkowie terytoriów gangów wracają.

## Zmiany
- `packages/sim/src/world/gang-return.ts`: lista `territoryMembers` (24 członków grup terytoriów i 4 patrole Rynku, gangerzy z `territory` bez `tag`).
- Powrót: gracz w innej dzielnicy, a chunk członka śpi (`territory-system`), albo czekanie od 1 h lub przez świt (`waitMinutes`, `GANG_RULES.returnWaitHours` w core).
- Opadają `dead:<key>` i `looted:<key>`, gdy w świecie nie ma już bytu z kluczem. Członek wraca z szablonu, z pełnym zdrowiem, bez pamięci walki, poza kadrem (przy wczytaniu chunka).
- Ludzie kontraktów, zadań i zadań pobocznych nie wracają. Żal gangu bez zmian.
- Same flagi: zapis (v65) i złote hashe bez zmian. ADR z wykonaniem, `changelog.d/`.

## Sprawdzone
- `pnpm gates` u autora zielone; determinism i reinforcement-sidestep uruchomione ręcznie.
- `gang-return.test.ts`: bez zmiany padają 2 testy powrotu, z nią 4/4.
- Weryfikator: PRZYJĘTE (zapis i wczytanie w trakcie odrodzenia bez rozjazdu, ganger kontraktu zostaje, myjnia bez pojawienia w kadrze).

## Niesprawdzone / poza etapem
- Ponownie zabity członek daje ten sam łup (`loot:<key>`) i zastępuje nieodebraną torbę z poprzedniej śmierci; poprawka wymaga zmiany zapisu (ADR „Poza E6”).
- Po E4 (#1796) członek wraca mimo zwłok schowanych w zamrażarce lub bagażniku: do decyzji.
- e2e (renderer bez zmian).
