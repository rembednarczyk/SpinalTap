Polecenie użytkownika 12.12: `scal.sh` ma usuwać gałąź `worktree-agent-<id>`, którą harness zostawia obok gałęzi agenta.

- `tools/orkiestracja/scal.sh`: dla każdego podanego worktree dodaje do usuwanych gałąź `worktree-<nazwa katalogu>`, jeśli istnieje.
- Test w `tools/orkiestracja/test/orkiestracja.test.ts`: gałąź harnessu usunięta, inna `worktree-*` zostaje.
- Druga decyzja użytkownika 12.12: kod 4 (main ruszył w sim/engine/app) tylko dla PR-a, który sam zmienia te pakiety; test: PR z samym docs scala się mimo zmian w sim na main (pada bez poprawki). `docs/agenci-kroki/orkiestracja.md`, `docs/decyzje.md`.

Sprawdzone: test pada bez poprawki (`gałęzie: feat/x`), z poprawkami `tools/orkiestracja/test` 20/20; `bash -n`.
Nie sprawdzone: prawdziwe scalenie z nową wersją (pierwsze przy następnym PR agenta).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
