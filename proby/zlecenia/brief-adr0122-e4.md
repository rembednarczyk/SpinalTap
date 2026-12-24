# Brief: ADR-0122 E4, `oddaj` i `scal` dla orkiestratora, hook sondy kontekstu (P5, P6)

Rola: feature-builder. Gałąź `feat/adr0122-e4-orkiestracja` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e4-raport.md`.

## Cel
P5 i P6 z `docs/adr/0122-procedury-zamiast-tokenow.md`:
- `tools/orkiestracja/oddaj.sh <worktree> <tytuł> <plik-opisu>`: w worktree `git merge origin/main -m "chore: scalenie main do <gałąź>"` ze stopką (dwie linie z CLAUDE.md przekazane zmienną środowiskową albo plikiem, bez identyfikatora modelu w repo), przy konflikcie stop z kodem błędu; `python3 -I tools/rejestry/rej.py index` i commit, jeśli zmienił plik; `git push -u origin HEAD:<gałąź>` z ponowieniem przy błędzie sieci; PR przez `gh api repos/<repo>/pulls -f title -f head -f base=main -F body=@plik --jq .number`. Wypisuje numer PR i sha.
- `tools/orkiestracja/scal.sh <PR>`: head PR, check-runs (`per_page=100`) wszystkie `success` albo `skipped`, inaczej stop; czy main ruszył w `packages/{sim,engine,app}` od bazy scalenia (stop z komunikatem); merge `gh api -X PUT .../merge -f merge_method=squash -f sha=<pełny>`; usunięcie lokalnej gałęzi i worktree agentów podanych argumentem (`git worktree unlock`, `remove --force`, `branch -D`).
- Żadnego force-push, amend, `--no-verify`, `git stash`. Tylko `gh api` REST (GraphQL i `gh pr` nie działają).
- Test: skrypty w trybie `--dry-run` na lokalnym repo testowym (bare + klon w katalogu tymczasowym, `gh` podmieniony atrapą w PATH).
- P6: hook `SubagentStop` w `.claude/settings.json` woła `tools/kontekst` dla agenta, który skończył (sprawdź, co hook dostaje na stdin: id agenta albo ścieżka transkryptu) i dopisuje jedną linię do `~/.claude/kontekst-dziennik.md`; błąd nie blokuje (exit 0), limit czasu 30 s. Sprawdź hook zgodnie z dokumentacją Claude Code (pipe-test na sztucznym wejściu).

## Wejścia
- ADR-0122 cały; `.claude/agents/orchestrator.md` sekcje „Cykl” i merge (grep „merge”, „gh api”).
- `tools/kontekst/kontekst.py` (wejście i flagi), `docs/agenci-kroki/kontekst.md`.
- Istniejące: `tools/pr-prep`, `tools/merge-main.sh` (uwaga: `merge-main.sh` jest zakazany dla orkiestratora, bo robił `--no-edit`; nie używaj go, możesz zostawić bez zmian).

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Narzędzie ma test w `tools/<nazwa>/test`, który pada przy zepsutej mierze (napisz mutację narzędzia i pokaż czerwień). Jeśli nowy katalog w `tools/`, sprawdź `tools/ci-scope` (CROSS_CUTTING) i `vitest` workspace, żeby test szedł w CI.
- Skrypt w root `package.json`. Instrukcja użycia: krótki plik w `docs/agenci-kroki/` (kiedy wołać, co czytać z wyniku), odsyłacz w ADR-0122 „Etapy”.
- Bramki: `pnpm gates --out <scratchpad>/<etap>-gates --pkgs tools` (albo pakiety, które dotykasz), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Ciężkie przebiegi przez `/home/user/bin/seki-heavy`; równolegle pracuje kilku agentów, więc jeden ciężki przebieg naraz.
- Limit ok. 25 plików. Raport do 2,5 tys. znaków, szczegóły w pliku raportu.
