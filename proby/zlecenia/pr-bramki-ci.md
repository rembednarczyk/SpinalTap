**Zmiana (decyzja użytkownika 31.12):** autor przed oddaniem pracy puszcza lokalnie typy, styl kodu i testy samej zmiany. Depcheck, code-health, testy powiązane, hashe i build liczy CI na PR-ze.

**Powód:** pełny bieg na wspólnej maszynie trwał 27 min, a jego testy padały na limicie czasu od obciążenia.

**Jak:**
- `pnpm gates` domyślnie robi typecheck, lint i `test:related --own`: testy zmienione i te, które same importują albo czytają zmieniony plik, do 60 s;
- `--bez-ci` przywraca poprzedni zestaw, gdy CI nie działa; `--pelne` dodaje pełne testy pakietów; `--only` puszcza wskazaną bramkę; `--keep-dist` buduje grę pod e2e autora;
- zasady agentów, szablon zlecenia, `CLAUDE.md` i `docs/decyzje.md` mówią to samo.

**Nic nie jest poluzowane:** main dalej wymaga zielonego CI, a limity testów są bez zmian. Log CI z #2220 potwierdza, że PR uruchamia testy `tools/code-health`.

**Sprawdzone:** testy narzędzi i nowy zestaw na tej zmianie.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
