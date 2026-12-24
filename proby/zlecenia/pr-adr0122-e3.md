ADR-0122 E3 (P3 i P4): `pnpm mutate` i `pnpm dowod` w nowym `tools/dowod`.

- `pnpm mutate <plik.json> --out <katalog>`: bieg bazowy, potem każda mutacja na świeżej kopii commitu w osobnym `git worktree` (`mkdtemp` poza drzewem, własne `pnpm install --prefer-offline`), tabela wynik / oczekiwano / zgodne, JSON i logi; kopie sprzątane w `finally` i przy SIGINT/SIGTERM. Plik mutacji niepasujący do commitu: kod 2, nic nie rusza.
- `pnpm dowod <test...> --files <...> --base origin/main`: testy na kopii HEAD i z plikami z bazy; werdykt „pada bez zmiany, przechodzi z nią” albo powód.
- Jeden bieg zajmuje jedno miejsce `seki-heavy`; `--timeout` zabija grupę procesów Vitesta.
- `tools/dowod` w `pnpm-workspace.yaml` i lockfile, krok `docs/agenci-kroki/dowod.md`, przykład `docs/mutacje/adr0122-e3.json`.

Sprawdzone (autor): mutate na przykładzie 8/8 zgodnych (w tym `CONDITION 1e-6` z ADR-0120 E2), dowod na E2 (`--base 056b57ed^`) daje dowód, `pnpm gates` 8/8. Orkiestrator: po scaleniu main `pnpm install --frozen-lockfile` i `vitest tools/dowod/test` 16/16; przegląd `rmSync` (tylko katalog mkdtemp i kopie).
Nie sprawdzone: zachowanie po `kill -9` (zostaje worktree `seki-dowod-*`, opisane w `dowod.md`).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
