## Co
ADR-0112, czwarty wpływ pogody: burza zakłóca hakowanie (wariant potwierdzony przez użytkownika 17.12).
- `core`: `hackCost(id, icepick, storm)`, `stormJamsHacks`, `STORM_HACK_RAM` = 1; ICEpick znosi dopłatę.
- `sim`: skaner liczy koszt przy starcie wgrywania z pogody kroku (`stepWeather`); zapłacony koszt w `Upload.ram`, więc zwrot spójny, gdy burza zmienia się w trakcie.
- `ui`/`app`: hook `weather`, `RamVm.storm`, lista skanera pokazuje koszt z dopłatą i „Burza: +1 RAM za quickhack” (i18n en/pl).
- Wpisy w ADR-0112 i `docs/decyzje.md` (także: pad z tymi samymi poziomami pomocy celowania co dotyk), `changelog.d/`.

## Sprawdzone
- `pnpm gates` 7/7; złoty hash i zapis bez zmian.
- Weryfikator: PRZYJĘTE (dowody 3 testów padają na bazie; 160 testów sim/app z quickhackami pominiętych przez `test:related` zielone; i18n-scan 11/11). Okno jednego kroku na granicy burzy obsługuje istniejący `QuickhackFailed no-ram`.

## Niesprawdzone
- Wygląd wiersza „Burza” w karcie skanera (dotyk, skala UI) w przeglądarce; e2e w CI.
