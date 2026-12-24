## Co
Ostatnie kroki podziału `main.tsx` (H8c i H8d, `docs/plany/god-object-hunt-22-12.md`, kolejność zatwierdzona przez użytkownika 22.12). Bez zmiany zachowania, każdy krok w osobnym commicie:

- `hotkeys.ts`: klawisze systemowe i blokada kursora,
- `boot-params.ts`: trzynaście parametrów adresu czyta jedna funkcja,
- `reference-mode.ts`: kamera tytułu i nieruchoma klatka do migawki NPR,
- `debug-wiring.ts`: to, co API debugowania czyta z renderera; pięć opcjonalnych parametrów `createDebugApi` idzie jednym obiektem.

Po tej zmianie `main.tsx` składa grę i trzyma pętlę klatki.

## Sprawdzone
- Cztery nowe pliki testów: klawisze, wszystkie parametry (także pusty `?seed=` i nieznane wartości), kamera i start klatki referencyjnej, API debugowania.
- `pnpm gates` 7/7.

## Niesprawdzone
- Gra w przeglądarce lokalnie; e2e i migawkę NPR sprawdza CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
