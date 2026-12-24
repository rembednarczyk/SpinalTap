## Co
ADR-0116 etap 7b: drony zwiadowcze Tessenu.
- Przy pościgu Tessen na poziomie 3 dwa drony przylatują z 250 m i wiszą 10 m nad Seki, 5 m w bok; utrzymują kontakt (`hunterContact`), więc `lastKnown` idzie za nią, a radiowozy jadą tam, gdzie jest; nie strzelają.
- Spadają po trzech trafieniach albo po zwarciu ze skanera (istniejący rodzaj celu `device`); strącony wraca po 60 s.
- `sim`: `world/scout-drones.ts`, `systems/scout-drone-system.ts` w `createSystems()`; drony bez klucza, więc poza zapisem (v65 bez zmian).
- Kontrakt: wariant `ViewDescriptor` `{ kind: "drone" }` (`core/src/ports/types.ts`), plan dopisany do ADR przed budową.
- `engine`: `DroneViews.scout()` rysuje drony istniejącym modelem niskiego patrolu (bez zmiany wyglądu), na każdej jakości.

## Etap 7c w tym PR-ze (quickhack na drony)
- `HackTargetKind` `drone` (ping i krótkie spięcie), cel `scout:<ranga>`, dron musi być w locie; `restoreScoutDrones` po wczytaniu; i18n `scan.kind.drone`. Hash bez zmian. Weryfikator: PRZYJĘTE.
- Po scaleniu #1800 (wirniki dronów) slot drona zwiadowczego dostaje `spun` (poprawka typu w `drone-views.ts`).

## Sprawdzone
- `pnpm gates` 7/7 (także po poprawce zapisu); hash determinism bez zmian (podłoga bez poziomu 3); hash reinforcement-sidestep seed 5 (3 gwiazdki) zmieniony, zatwierdzony przez użytkownika 17.12 (5acbc0c1 → 5194cf0b, cały wiersz).
- Poprawka po CI: stan dronów (lot, trafienia, czas powrotu) we flagach domeny, więc zapis i wczytanie w czasie pościgu dają ten sam przebieg; schemat bez zmian (v65). Dron liczony względem graczki: nie zostaje za szybkim autem. Weryfikator delty: PRZYJĘTE (sonda zapisu w trzech chwilach, 70 s krok w krok).
- Weryfikator: PRZYJĘTE (konsumenci `ViewDescriptor`, kolejność systemów, brak losowań bez poziomu 3, metro zrywa kontakt, dowód 3/6 pada na bazie).

## Znane ograniczenia (do rejestru)
- Ping nie oznacza drugiego drona; łańcuch na dronach bez testu.
- Licznik powrotu drona poza zapisem; drony lecą prosto, bez omijania budynków.

## Niesprawdzone
- Wygląd dronów w grze, zestrzelenie myszą i dotykiem, kontakt pod dachem budynku sondą.
