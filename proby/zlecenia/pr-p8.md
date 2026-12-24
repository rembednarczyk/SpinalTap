ADR-0122 P8, decyzja użytkownika 12.12: najpierw pomiar czasu ciężkich przebiegów, potem ewentualna pamięć wyników.

- `tools/heavy.sh`: po zakończeniu zadania druga linia w `/tmp/seki-heavy-wait.log`: `ran=<s> rc=<kod>`. Kod 200 z polecenia zamieniany na 201 (200 oznacza dla pętli zajęte miejsce, wcześniej polecenie szło drugi raz).
- ADR-0122: punkt P8 i etap E6; `docs/decyzje.md`: wpis z liczbami kolejki z 12.12.

Sprawdzone: ręczny test (kod 3, kod 200 → 201, argumenty ze spacją), `bash -n`, `vitest tools/rejestry tools/code-health` 13/13.
Nie sprawdzone: brak testu automatycznego skryptu (istniejące testy go nie obejmują).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
