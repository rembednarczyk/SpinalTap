## Co
Hook PreToolUse `tools/orkiestracja/guard-hook.sh` odmawia `pkill` i `killall` jako polecenia (decyzja użytkownika 20.12, incydent G-1699: `pkill -f tools/dowod` jednego agenta zabił `pnpm dowod` weryfikatora).

- Wzorzec: polecenie na początku, po `;`, `&`, `|`, `(`, backticku albo nowej linii, także z `sudo`.
- Działa bez warunku `round.sh` (obejmuje też kopie hooka).
- Przechodzą: `kill <PID>`, wzmianki w tekście (`grep pkill`, komunikat commita).
- Lekcja w `docs/agenci-kroki/lekcje-orkiestratora.md` („Wtopy 19.12”) nazywa strażnika.

## Sprawdzone
- `guard-hook.test.ts` 5/5 (nowy przypadek: 7 odmów, 5 przepuszczeń, kopia bez round.sh).
- `pnpm gates` zielone (121 s).

## Nie sprawdzone
- Heredoc z linią zaczynającą się od `pkill` zostanie odrzucony (fałszywy alarm, rzadki).

Zmiana tylko w narzędziach i dokumentacji: weryfikator niepotrzebny.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
