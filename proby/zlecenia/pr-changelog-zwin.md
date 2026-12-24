## `pnpm changelog` zwija wpisy tylko z `--zwin`

Bez flagi (także z `--help`) skrypt od razu przenosił `changelog.d` do `CHANGELOG.md` i usuwał pliki. Agent E8 ADR-0122 wywołał go tak przypadkiem, sprawdzając pomoc narzędzi.

- `tools/changelog/changelog.mjs`: bez `--zwin` wypisuje użycie i kończy kodem 2, nic nie zmienia.
- Test: wywołanie bez argumentów i z `--help` zostawia plik w `changelog.d`, `--zwin` go zwija.
- `changelog.d/README.md`, nagłówek `CHANGELOG.md`, `.claude/agents/orchestrator.md`: nowe wywołanie.

### Sprawdzone
- `node tools/changelog/changelog.mjs` bez argumentów: kod 2, `changelog.d` bez zmian.

### Niesprawdzone
- Test vitest lokalnie (worktree bez zależności): wynik z CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
