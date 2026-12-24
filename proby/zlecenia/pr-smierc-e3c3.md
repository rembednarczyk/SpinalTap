## Co

ADR-0119 E3 część 3: podniesienie ciała przytrzymaniem klawisza.

- Przy ciele z łupem krótkie naciśnięcie przeszukuje ciało, a ekran łupu otwiera się przy puszczeniu klawisza. Przytrzymanie przez 0,4 s podnosi ciało, a łup zostaje w środku.
- Port `InputFrame.interactHeld` jest opcjonalny. Wpisują go adaptery klawiatury, pada i dotyku oraz `mergeFrames`. Uzasadnienie jest w ADR-0119, w sekcji „Wykonanie E3, część 3”.
- Utrata kontroli, czyli telefon albo menu postaci, przerywa przytrzymanie bez skutku.
- Podpowiedź na przycisku jest krótka: „Przeszukaj ciało”. Przytrzymanie ma osobną linię „Przytrzymaj: podnieś”, w HUD i na przycisku dotykowym „Użyj”.
- Torba z łupem w nowym stylu przechodzi do części 4, bo w środowisku nie ma Blendera, a nowy styl zmienia zapis i złoty hash.

## Sprawdzone

- Weryfikatorzy vE3c3 i vE3c3b: PRZYJĘTE.
  - Wszystkie nowe testy padają bez zmiany i przechodzą z nią.
  - Te same klatki wejścia dają identyczny przebieg gry, a zapis i wczytanie w trakcie przytrzymania niczego nie psują.
- `pnpm gates`: zielone. Złoty hash b66202aa bez zmian, zapis v62 bez zmian.

## Czego nie sprawdzono

- Prawdziwego telefonu i pada.
- Przycisku „Użyj” na właściwym foncie: treść ma 46 px przy 48 px przycisku, pomiar na fontach zastępczych.
- `SessionLoop` zeruje `bodyHold` z aplikacji, bez komendy, tak jak dziś `dialogueActive`. Komenda `cancel-hold` jest w backlogu.
