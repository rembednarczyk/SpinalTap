## Co
ADR-0089 etap 7a (wariant C AI walki, decyzja użytkownika 17.12 „Tak, najpierw W-3”): strzelcy NPC w hali W-3 walczą zza osłon.

- 8 ręcznych punktów osłon za taśmami L1 i L2 (`content/tessen-w3/cover.ts`), opisane w karcie `docs/pomieszczenia/w3-hall.md`. Identyfikator punktu zgodny z `pointId` ADR-0129.
- `systems/ai/ganger-cover.ts`: gałąź `HoldsCover` → `FightFromCover`, fazy go/hide/peek/wait; strzał tylko z żetonem ataku i po wstaniu, potem powrót za ten sam punkt. Kuc przez `posture`.
- Wyjście z alarmu zwalnia punkt i strzelec wstaje.
- Zapis: `TacticSnapshot.cover`, `SAVE_SCHEMA_VERSION` 67 → 68 z migracją i testem.
- Walka poza W-3 bez zmian (taktyka losowana przy pierwszym strzale, jak w etapie 4).

## Dowód
- Weryfikator r1 NIE PRZYJĘTE (losowanie rng w mieście, brakujące testy), r2 PRZYJĘTE:
  - sondy w mieście: 8 przebiegów bit w bit jak w bazie;
  - mutacje 7/7;
  - kuc/wstań bez oscylacji.
- `w3-cover` 9 testów, `cover-tactic-save` 4.
- Złoty hash 6d2fa43a → bc23334b tylko przez numer wersji zapisu: z wyzerowaną wersją `e1fc52c9` na gałęzi i w bazie.

## Do oceny w grze
Na razie osłonę bierze pierwszy strzelec fali ze śluzy S; reszta walczy w otwartym polu jak w wariancie B. Generator punktów i flankowanie po ocenie.
