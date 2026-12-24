## Skrypty rundy i scalenia orkiestratora, strażniki wtop (19.12)

Decyzje użytkownika z 19.12: skrypty oszczędzające tokeny, wycofanie kopii ze scratchpada, płynność PR-ów (limit 5, main do PR-a tylko gdy scalenie wymaga, poprawki po NIE PRZYJĘTE bez pushu do PRZYJĘTE), trzy strażniki wtop.

- `pnpm round`: status, CI main, tytuły padających testów, zielone PR-y do scalenia, „otwarte X/5”, sekcja „porzucone”.
- `pnpm after-merge`: auto-G z tytułu i opisu, kilka map, dziennik nocy, `--board`, bez rozsyłki main (`--refresh` tylko na żądanie).
- `pnpm handoff` sam rozwiązuje konflikt ograniczony do plików mapy i indeksu rejestrów (main + `map:przelicz`).
- `merge-pr` usuwa tylko worktree tego PR-a; `registry-commit` robi `pull --no-rebase` przy odrzuconym pushu.
- `pnpm night`, `pnpm board`, `pnpm state` przeniesione do main.
- Hook PreToolUse `tools/orkiestracja/guard-hook.sh` w `.claude/settings.json`: odmawia kopii skryptów ze scratchpada, ostrzega przy checkoucie za origin/main, przy błędzie przepuszcza.
- Reguły: lekcja wskazuje strażnika, weryfikator sprawdza progi w obie strony, po 2. NIE PRZYJĘTE tej samej klasy pytanie do użytkownika.

Tylko narzędzia i dokumentacja, bez weryfikatora. Bramki: OK 0/7, 476 testów `tools/orkiestracja`. Każdy nowy test padał bez swojej zmiany. Dry-run na żywo: after-merge #1903, merge-pr, round, handoff, night, board, state; sumy md5 stanu bez zmian.

Nie sprawdzono: prawdziwego scalenia z zapisem tablicy, hooka w żywej sesji (tylko test na rurze), `map:przelicz` na prawdziwym konflikcie.
