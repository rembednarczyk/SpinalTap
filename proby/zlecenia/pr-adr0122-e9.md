## ADR-0122 E9 (P13): `pnpm wt:start`

Jedna komenda przygotowuje worktree agenta: fetch bazy, gałąź od `origin/<gałąź>` albo od bazy, install offline z powrotem do online tylko przy braku paczek w magazynie. Jedna linia wyniku: `wt: <gałąź> od <sha8> install ok (N s) load X.X`.

- `tools/wt-start` (args, plan, CLI, `--help`), skrypt `wt:start` w `package.json`.
- Kody: 0 ok; 1 błąd ls-remote, fetch albo install (ogon 20 linii logu); 2 zły argument, brudne drzewo, gałąź zajęta w innym worktree; 3 gałąź lokalna na innym commicie (oba sha).
- Bez stash, reset i force.
- Dokumentacja: `docs/agenci-kroki/wt-start.md`, linia w „Szablon briefu” orkiestratora, odsyłacz w wierszu E9 ADR-0122.

### Sprawdzone
- `tools/wt-start/test/wt-start.test.ts`: 12 przypadków, 9 na prawdziwym repo (bare, klon, worktree, atrapa pnpm).
- `pnpm mutate`: 9/9 mutacji pada.
- `pnpm gates --skip test:rerun`: 7/7 (pełne testy pakietów w CI, decyzja 12.12).

### Niesprawdzone
- Zachowanie przy prawdziwym braku paczek offline w magazynie (sprawdzone na atrapie pnpm).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
