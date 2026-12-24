## Co
ADR-0130 etap 7: dym zaparkowanych aut po zderzeniu.
- Uszkodzenia zaparkowanego (`street.parkedDamage`, tylko w sesji) idą do renderera istniejącą drogą sceny: `ScenerySync` wysyła je w `Transform.damage` przy pojawieniu się auta i ponownie, gdy się zmienią.
- W silniku dym wybiera `SmokingCars`: te same progi (`smokeOf`, od 0,5) i wygląd co auto ruchu; wrak zaparkowanego dymi jak wrak ruchu.
- Zaparkowane dymią do zasięgu modeli bliskich (`VEHICLE_LOD.near`), razem z ruchem najwyżej 4 najbliższe auta; wybór bez alokacji w klatce.
- Uszkodzone auta parku w funkcji modułu, nie w metodzie `Fleet` (ADR-0031).

## Dowód
- Testy: `packages/sim/test/parked-damage-sync.test.ts`, `packages/engine/test/parked-smoke.test.ts`, `packages/app/test/parked-smoke-session.test.ts`; progi dymu jako liczby w teście, z obu stron.
- Mutacje `docs/mutacje/adr0130-e7.json` (16), zgodne.
- e2e `glitch-shots.spec.ts` uszkadza zaparkowane po wczytaniu chunku (zrzuty przed i po obejrzane).
- Weryfikator: PRZYJĘTE.

## Znane
- Złączenie z ADR-0134 E3 (#1926) w `vehicle-views.ts`: obie strony zostają (dym i kierunkowskazy).
