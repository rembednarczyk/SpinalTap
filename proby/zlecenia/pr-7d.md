## Co
ADR-0116 etap 7d: quickhack `wipe_locator` na lokalizator przejętego radiowozu.
- `HackTargetKind` + `vehicle`; `wipe_locator` 4 RAM, wysyłanie 2 s, covert, tylko na `vehicle`.
- `scanner-system`: za kierownicą radiowozu z działającym lokalizatorem fokus skanera to radiowóz (`drivenLocatedCar`), przed stożkiem. Efekt kasuje `car.locator`; bez wzroku Tessenu `heatLost` w tym samym kroku (szukanie). Kara −5 zostaje.
- Cel wysyłania w zapisie `vehicle:driven`; schemat zapisu bez zmian (v65).
- Karta skanera „Radiowóz” / „Patrol car”, klucze i18n en/pl, `changelog.d/`.
- ADR: plan 7d przed budową i sekcja „Wykonanie (etap 7d)”.

## Sprawdzone
- `pnpm gates` zielone (typecheck, lint, depcheck, code-health, test:related 701, hashes:check, build); hashe determinism i reinforcement-sidestep bez zmian.
- Nowy test `police-locator-hack.test.ts` (4 przypadki); `pnpm dowod`: bez zmian w sim padają 2/4.
- Weryfikator: PRZYJĘTE (wysiadanie i utrata radiowozu w trakcie wysyłania, wygaśnięcie lokalizatora, zapis i wczytanie, konsumenci `HackTargetKind`, Chain nie przeskakuje na auta).

## Znane ograniczenia (do rejestru)
- Hack na radiowozie nie daje XP; `scanName` nazywa każde auto „Radiowóz” (dziś cel to tylko radiowóz z lokalizatorem).
- Za kierownicą z działającym lokalizatorem nie da się hakować innych celów (ok. 30 s), świadomie w ADR.

## Niesprawdzone
- Przeglądarka i telefon (przycisk skanera w HUD-zie jazdy), strojenie 2 s / 4 RAM w pościgu.
- Po scaleniu 7b+7c: `HackTargetKind` ma oba rodzaje (drone, vehicle); póki lokalizator działa, fokus radiowozu wyprzedza drony. Bramki po scaleniu 7/7, hashe bez zmian.
