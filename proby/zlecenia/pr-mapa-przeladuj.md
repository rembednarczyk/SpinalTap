## Co
ADR-0115 B3c8d4: nowa mapa wdrożona w czasie sesji.

- Gdy sha kafla nie zgadza się z indeksem, aplikacja pobiera indeks ponownie. Inny indeks oznacza nowe wdrożenie: stan `mapUpdated` i okno w UI „mapa zaktualizowana, przeładuj stronę”.
- Tekst okna w `i18n/{en,pl}`.
- Opis wykonania w ADR-0115.

## Sprawdzone
- `pnpm gates` u autora zielone, testy app i ui (`loading-screen.test.tsx`).

## Niesprawdzone
- Pełne e2e (w CI).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
