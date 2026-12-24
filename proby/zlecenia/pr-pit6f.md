## Co
ADR-0116 etap 6f: podjazd radiowozu na pozycję PIT. Pierwsza po id jednostka pościgu poziomu 3, w promieniu 40 m od jej auta, podjeżdża do jej tylnego narożnika. Stronę wybiera bez losowania: najpierw pas w jej kierunku, potem przeciwny, przy remisie lewą. Gdy warunek odpada, wraca do kolumny w tym samym kroku.
- Nowy `sim/world/police-pit-approach.ts`. Wydzielenia w plikach 6e (`pitHunt`, `pitCars`, `axesOf`, `steerAt`, `speedTo`, `lookAhead`) nie zmieniają zachowania.
- Poprawka po weryfikacji: na pasie przeciwnym radiowóz sprawdza ruch z naprzeciwka 4 s naprzód (`ONCOMING_TIME`, prędkość względna). Pierwszeństwo ma tylko niższa jednostka jadąca w jej stronę.

## Pomiar
- Trzy proste Lublina: okno PIT po 3,72–3,78 s, obrót jej auta 139–159°. Ziarna 1, 7 i 42 dają to samo. Poziom 2 bez podjazdu.
- Lubartowska z autem z naprzeciwka, D = 50–250 m przy 8 i 13 m/s: bez zderzenia. Od 210 m PIT po 3,72 s.

## Dowód
- `pnpm dowod`: testy padają bez zmiany i przechodzą z nią.
- Mutacje: 33/33 padają, `--auto-progi` 4/4. Test `police-pursue-look` pilnuje przeniesionych progów `BEND_STEP` i `PASS_LOOK`.
- Weryfikacja: runda 1 NIE PRZYJĘTE (czołowe zderzenie na pasie przeciwnym), runda 2 PRZYJĘTE.
- `pnpm gates` 7/7, złoty hash bez zmian.

## Nie sprawdzone
- Ruch `on`, łuki i skrzyżowania, jej auto na repulsorach, koszt na telefonie.
- Poboczne w rejestrze: G-1838 (radiowóz po PIT-cie stoi na pasie przeciwnym), G-1839 (radiowóz staje przy aucie z naprzeciwka i gubi ją).
