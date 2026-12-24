## Stragan na Placu Litewskim (ADR-0128, etap 4)

Decyzja użytkownika 17.12 („Tak, po 0128 e3”). Wybór w trybie nocnym: stragan jako tło (handlują tylko NPC, odpowiedź 1A ADR-0128), bez sklepu dla graczki i bez nowych kluczy i18n.

- Model `market-stall` wokół miejsca sprzedawcy z etapu 3, front na południe; skrzynie tragarza (`market-goods` kształt 2) i 3 drobiazgi `clutter`. Bryły ulicy chunku `krakowskie-1-0` dopisane na końcu (identyfikatory przed nimi bez zmian); scena karty `plac-litewski` od x 90 (było 96).
- `AT_STALL` 1 → 1,45 m (kupująca nie stoi w ladzie, jak klienci straganów na deptaku); testy handlu czytają stałą.
- Środek straganu (92,0; −52,5), skrzynie (93,75; −52,3), na granitowej posadzce przed ławką 2; poza OSM (wpis T do nadania przez kuratora).
- Karta `docs/lokacje/plac-litewski.md`, ADR-0128 „Etap 4”, `changelog.d/2026-12-18-stragan-placu-litewskiego.md`.

Dowód: `plac-litewski-stall.test.ts` (3) i `market-trade.test.ts` padają 5/5 na plikach sprzed zmiany, przechodzą ze zmianą. Bramki 7/7, złoty hash i wersja zapisu bez zmian; e2e `npr-perf -g "market on Plac Litewski"` 1/1 (migawka bez zmian).
Nie sprawdzono: zrzut straganu (glitch-shots: `citySettled` po 140 s), wygląd z bliska w dzień i nocą. Weryfikacja i przegląd kuratora w toku.
