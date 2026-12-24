ADR-0122 E4 (P5 i P6): skrypty orkiestratora i hook sondy kontekstu.

- `pnpm oddaj [--dry-run] [--stopka plik] <wt> <tytuł> <opis>`: scalenie main ze stopką (bez stopki kod 2), `rej.py index`, push z ponowieniami, PR przez `gh api` REST (bez duplikatu), konflikt to kod 3 z otwartym scaleniem.
- `pnpm scal [--dry-run] <PR> [wt...]`: CI na bieżącym head całe success/skipped (kod 3), main nie ruszył w sim/engine/app (kod 4), head = origin/<gałąź> (kod 2), squash z pełnym sha, sprzątanie worktree i gałęzi bez bieżącego i głównego.
- Hook `SubagentStop` w `.claude/settings.json`: `tools/kontekst/hook.py` dopisuje linię do `~/.claude/kontekst-dziennik.md`, zawsze kod 0, limit 30 s.
- Krok `docs/agenci-kroki/orkiestracja.md`.

Sprawdzone (autor): 18 testów `tools/orkiestracja` (atrapa `gh`, bare origin), 7 testów hooka, 10 mutacji pada, pipe-test hooka na prawdziwym transkrypcie, `pnpm gates` 8/8. Przegląd orkiestratora: scal.sh i settings.json.
Nie sprawdzone: żaden prawdziwy merge przez scal.sh (tylko --dry-run na zamkniętym PR).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
