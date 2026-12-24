ADR-0121, etap E5: generowany indeks rejestrów.

- `rej.py index` zapisuje `docs/rejestry-indeks.md`. Na górze jest sekcja „Teraz” (31 linii, ok. 1,1 tys. tokenów).
- Statusy glitchy mają zbiór zamknięty, a `g-new` i `g-status` odrzucają inne wartości.
- `rej.py normalize` ujednolica statusy. Zmieniło 64 z 488 wpisów, tylko pierwsze słowo statusu; commit cc3682dd zawiera wyłącznie wynik tego polecenia.
- Każde polecenie zapisu przelicza indeks.
- Test: 7 przypadków, w tym test aktualności indeksu.

Wzorzec: ICM, indeksy generowane skryptem, nigdy ręcznie.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
