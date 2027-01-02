**Dla gracza.** Bez zmian w grze; nowy jest tylko dział „Kod” w Autorach (AMD FSR 1, MIT). PR dodaje przełącznik `?piksele=1|0.85|0.7[,skala|,zwykle]`, domyślnie wyłączony. O włączeniu 0,85 decyduje użytkownik po pomiarze na telefonie: `?koszt=moc&piksele=0.85`.

**Jak działa.** Scena i przebiegi liczą mniejszy obraz, płótno ma dzisiejszy rozmiar, a ostatni przebieg powiększa obraz wzdłuż krawędzi i wyostrza. Bez podanego sposobu adres znaczy teraz `skala` (wcześniej `zwykle`), bo to ją pokazały przyjęte zdjęcia. `zwykle` zostaje do porównania, udział 0,6 i sposób `ostro` wypadły.

**Dowód.**
- Prawdziwy `Stage` i silnik Babylona na atrapie WebGL 2 (`fewer-pixels.test.ts`): rozmiary płótna i obrazu dla 0,85 i 0,7, nieparzyste okna, obrót telefonu, suwak, zoom, utrata kontekstu.
- Przebiegi na klatkę w teście: `low` i `medium` 8 → 8, `high` 13 → 12. Bez parametru te same przebiegi, programy i rozmiar.
- `pnpm dowod`: pada bez zmiany, przechodzi z nią (`S/piksele-dowod`).
- Mutacje: MUTACJE

**Ocena obrazu przy 0,85:** 8, 7, 8, 7, 9.

**Nie sprawdzono:** milisekund na telefonie, migotania w dłuższym ruchu, pełnych testów i e2e (liczy CI).

**Kolizja:** #2271 zmienia te same linie w `boot-params.ts` i jego teście; kto wejdzie drugi, zostawia oba pola.
