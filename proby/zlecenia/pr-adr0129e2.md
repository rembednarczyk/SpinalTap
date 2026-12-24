## ADR-0129 etap 2: osłona NPC w obrazie

- Komponent `cover { pointId, normal, low, t }` i `coverSystem` (`packages/sim/src/systems/cover-system.ts`) w `createSystems()` po AI, przed `movementSystem`.
- Strzelec kucający za punktem (7a, faza `hide`) dostaje komponent; `t` rośnie do 1 w 0,5 s, spada do 0 w 0,4 s przy wstawaniu, opuszczeniu punktu albo obezwładnieniu; zabity traci go od razu.
- `render-sync` wysyła `Transform.cover { amount, lateral: 0, low }`.
- System nic nie rozstrzyga i nie losuje. Komponentu nie ma w zapisie (odtwarza się z `tactic.cover`); wersja zapisu bez zmian (68). Złoty hash bez zmian.
- Scena hali W-3 przeniesiona do `test/fixtures/w3-cover-hall.ts`.

Wybory w trybie nocnym (w ADR-ze): bez dodatkowego zmniejszenia sylwetki (geometria taśmy już kryje), bez obrotu plecami w sim (`yaw` zostaje dla stożka widzenia i strzału), `lateral` zawsze 0 do etapu 7b.

Dowód: `packages/sim/test/w3-cover-picture.test.ts` 5/5 pada bez systemu i synchronizacji, przechodzi z nimi. `pnpm gates` zielone u autora.

Nie sprawdzono: e2e i wyglądu w grze (renderer bez zmian; możliwe przycięcie okna `coverExit` po obejrzeniu).


Poprawka G-1480 w tym PR-ze: obezwładniony strzelec (nokaut, chwyt, potrącenie) traci osłonę w tym samym kroku; renderer porzuca `coverExit`, gdy postać jest obezwładniona w trakcie wyjścia.
