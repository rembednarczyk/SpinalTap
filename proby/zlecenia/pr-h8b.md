## Co
Drugi krok podziału `main.tsx` (H8b, `docs/plany/god-object-hunt-22-12.md`, kolejność zatwierdzona przez użytkownika 22.12). Bez zmiany zachowania.

Subskrypcje efektów gry przechodzą z `main.tsx` do `packages/app/src/presenters/gameplay-fx.ts`, w tej samej kolejności.

## Sprawdzone
- Nowy `gameplay-fx.test.ts`: każde zdarzenie daje ten sam efekt co przed zmianą, kolejność subskrypcji zachowana.
- `pnpm gates` 7/7.

## Niesprawdzone
- Gra w przeglądarce lokalnie; e2e sprawdza CI.
- G-1520 (stan pościgu po wczytaniu) siedzi w przeniesionym kodzie i zostaje bez zmian, ma osobny wpis.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
