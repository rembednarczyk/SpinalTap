## Co
`handoff` ostrzega przed pushem, gdy gałąź zmienia `packages/*/src` (poza plikami testów) i nie dodaje pliku w `changelog.d/`: linia `handoff: UWAGA: …` na stderr i dopisek „changelog: BRAK” w wyniku. Push idzie dalej, bo nie każda zmiana w src jest widoczna dla gracza; `--no-changelog` mówi to wprost („changelog: pominięty”).

Druga zmiana: `handoff` odmawia (kod 2), gdy skrypt leży w oddawanym worktree. Gałąź agenta niesie swoją, często starą wersję narzędzi, a scalenie main podmienia plik w trakcie; #1881 i #1903 dostały przez to handoff sprzed #1905 (bez PATCH opisu i zdjęcia wstrzymania). Wołanie: `pnpm -C <główny checkout> handoff …`.

## Po co
Lekcja z własnej poprawki orkiestratora G-1092 (#1906): wpis w `changelog.d/` wszedł dopiero drugim pushem, co kosztowało drugi przebieg CI. Lekcja ze strażnikiem w `docs/agenci-kroki/lekcje-orkiestratora.md` (wtopy 19.12).

## Testy
- `handoff-merge.test.ts`: ostrzeżenie przy src bez wpisu (push mimo to), `--no-changelog`, brak ostrzeżenia przy samych testach i narzędziach. Fikstura dostała wpis w changelog.d, więc dotychczasowe wyniki bez zmian.
- odmowa przy skrypcie z oddawanego worktree (bez commitów i wywołań gh).
- `tools/orkiestracja/test` 85/85 lokalnie, `tools/code-health` 8/8 (ściąga narzędzi przeliczona).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
