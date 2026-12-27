Naprawia: G-2127, G-2128

Scena uliczna zapisywała się jako obejrzana od razu po wejściu w jej promień, a pierwszy strzał kończył ją na dobre. Wejście pod ostrzałem, autem albo w skoku zużywało więc scenę, która jest tylko raz. Teraz scena czeka, aż walka się skończy i Seki stanie na nogach. Druga poprawka: podczas wspomnienia i epilogu postać stojąca obok Seki nie gra już rozmowy.

## Zmiana
- **Start sceny (G-2127).** `runEncounters` pyta o dwie istniejące miary: `playerEngaged` (strzał z ostatnich 3 s albo wróg w walce do 30 m) i `freeHands` (auto, lot, drabina, podciąganie, kino, chwyt, ciało na ramieniu). `freeHands` przeszło z `carry-system` do `on-foot`, bez zmiany treści. Postać sceny stoi na miejscu także w czasie czekania.
- **Postać zabita w tej walce.** Dopóki ciało leży na miejscu, scena się nad nim nie gra i nie zapisuje się jako obejrzana (wyjątki niżej).
- **Wspomnienie i epilog (G-2128).** Otwierają się przez `openTalk` bez rozmówcy i mówią HUD-owi, że wskazany cel zniknął. Stara podpowiedź nie wraca po zamknięciu.
- **Jedna droga z aplikacji (ADR-0031 H9b).** Rozmowę Moriego po przebudzeniu też otwiera `openTalk`. Strażnik `focus-writers` obejmuje `packages/app/src`.

Scena przerwana strzałem po starcie nadal przepada z wypłatą za to, co zrobiono (G-1979, G-1980).

## Dowód
Na Placu Litewskim, ze strzelcem 6 m od Seki, scena poety przed zmianą zaczynała się i przepadała. Po zmianie nie zaczyna się pod ostrzałem, a rusza po 3 s od ostatniego strzału. Mori obok Seki grał „talk” przez wspomnienie i epilog, teraz nie gra.

`street-scene-start` i `recall-partner` to nowe testy; razem ze strażnikiem `focus-writers` padają bez zmiany i przechodzą z nią (`pnpm dowod`). Test kolejności zdarzeń po przebudzeniu przeszedł na starym kodzie i przechodzi na nowym.

`interrupted-scene` czeka teraz 4 s po strzale, zanim oczekuje następnej sceny, bo zaraz po strzale żadna już nie rusza. Oczekiwane wyniki są te same.

Mutacje `docs/mutacje/sceny-uliczne.json`: 20 z 20, w tym próg 3 s i 30 m w obie strony. `pnpm gates` zielone. 47 plików testów wybranych po nazwach (sceny, rozmowy, wspomnienia, determinizm): 272 testy zielone. Złote hashe, zapis i budżety bez zmian.

Niezależna kontrola przeszła wszystkie 15 scen zwykłym spacerem, 180 przejść na main i tyle samo po zmianie: 147 startów i 147, lista zdarzeń identyczna.

## Czego nie ma
- Postać sceny, która zniknęła razem z kawałkiem mapy (Seki odeszła daleko i wróciła), nie staje z powrotem i scena gra się bez niej. Tak było i przed zmianą; do osobnego wpisu.
- Postać zabita w walce: po odejściu na 250 m i powrocie scena gra się bez nikogo i zapisuje jako obejrzana, a po zapisie i wczytaniu na miejscu postać stoi żywa. Oba do osobnych wpisów.
- Sprawdzone testami bez przeglądarki. e2e puszcza CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
