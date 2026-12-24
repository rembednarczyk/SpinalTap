## Co
ADR-0119 E4: zamrażarki i bagażniki, zapis v66.
- `world/stowage.ts`: ciało (także ogłuszonego) chowane do zamrażarki albo bagażnika auta gracza; schowanie ogłuszonego to śmierć z przyczyną `stowed` zwykłą drogą systemu śmierci (reputacja, XP, morderstwo przy świadku), łup torbą u stóp.
- Zapis v66: flagi `stowed:<x,y,z>`, `CarSnapshot.trunk`; migracja 65→66 w `stowed-bodies.ts` (ukryte ciała zdejmowane, flagi kryjówek podnoszone; ogłuszony z kluczem dostaje `dead:<key>`, kurier M0 także `killed:hebi_courier`).
- `migrations-early.ts` wydziela migracje 1–17 (`migrations.ts` 534 → 255 linii, czysty przenos).
- Zamrażarka w kuchni Fumiko (ostatni prop `ALCHEMIA_PROPS`, id innych bez zmian).

## Hash
determinism 27337bec → b260047d; reinforcement-sidestep seed 21 95df994b → a1d9ea00, seed 5 5acbc0c1 → 9c07eeba. Jedyna przyczyna: `SAVE_SCHEMA_VERSION` 65 → 66 (z wersją 65 te same przebiegi dają stare wartości). Zatwierdzone przez użytkownika 17.12, wpisane ręcznie.

## Sprawdzone
- `pnpm gates` (poza hashami przed ich wpisaniem), sidestep osobno.
- Weryfikator: NIE PRZYJĘTE (brak `killed:hebi_courier` w migracji), po poprawce delta zgodna; dowód `body-stowage` i `stowed-bodies-save` pada bez zmiany; brak podwójnego łupu/XP.

## Niesprawdzone
- Wygląd chowania w przeglądarce; e2e w CI.
- Po scaleniu 7b (#1798): wiersze sidestep z main, kolumna golden po E4: seed 21 a1d9ea00, seed 5 403a6a5c (zgody użytkownika 17.12 na oba hashe).
