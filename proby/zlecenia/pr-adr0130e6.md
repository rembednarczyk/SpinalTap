## Co
ADR-0130 etap 6: czyny przy zderzeniach aut.
- Uderzenie autem graczki w cudze auto (ruch albo zaparkowane) jest wandalizmem, gdy zderzenie jest jej (`crashIsHers`: własna prędkość i zbliżanie powyżej `RAM_SPEED`, zaparkowane bez progu zbliżania).
- Wrak patrolu z jej uderzeń kosztuje −5 u Tessen (`reputation.ts`).
- Auto bez kierowcy, które stoczy się w zaparkowane, nie jest jej czynem i nie oznacza auta jako rozbitego przez nią.
- `policeAssault` bez zmian (ADR-0130 §6); błąd patrolu wjeżdżającego w jej stojące auto to G-1786, osobny PR.

## Dowód
- `packages/sim/test/crash-deeds.test.ts`: progi z obu stron (4,5 i 3,5 m/s, zbliżanie 2,8 m/s, udział wraku 1,05 i 0,95).
- Mutacje `docs/mutacje/adr0130-e6.json`: 13/13 zgodnych (w tym `if (parked)` bez strażnika kierowcy, −4 zamiast −5, koszt bez wraku, RAM_SPEED ±1).
- Bramki autora `pnpm gates --pkgs sim,core`: 7/7. Złoty hash bez zmian.
- Weryfikator: runda 1 NIE PRZYJĘTE (strażnik `mine` bez testu), runda 2 PRZYJĘTE na c5862cfb.

## Znane
- `rammedPolice` liczy po linii środków aut, `crashIsHers` po normalnej styku; ujednolicenie po scaleniu tego PR-a (rejestr).
