## Luki skryptów orkiestratora po pierwszym pomiarze (19.12)

1. Wstrzymane PR-y: lista poza repo (`ORKIESTRACJA_WSTRZYMANE`, domyślnie /root/.claude/wstrzymane-pr.txt), `pnpm state --hold/--release`; `round` pokazuje „wstrzymany” zamiast „do scalenia”; `merge-pr` i `after-merge` kończą kodem 10; `handoff` zdejmuje wstrzymanie po pushu; `after-merge --refresh` pomija wstrzymane.
2. „Unit test time”: `round` i `ci:wait` wypisują plik, tytuł testu i czas z procentem limitu (do 3 na job).
3. `handoff` aktualizuje opis istniejącego PR-a (PATCH), `--keep-body` wyłącza.

Tylko narzędzia i dokumentacja, bez weryfikatora. Bramki OK 0/7; 7 nowych testów pada bez zmiany. Na żywo: `round` z wstrzymanym #1903, `merge-pr --dry-run` kod 10, `handoff --dry-run`, `state --hold/--release` na kopii.

Nie sprawdzono: PATCH opisu na prawdziwym PR-ze, zdjęcia wstrzymania przez prawdziwy handoff, after-merge na żywo, shellcheck (brak w środowisku).

## Poprawka CI (19.12)
CI padało na 3 testach `round`: `przekroczenia` w common.sh używało zakresu bajtów w awk, którego gawk w locale C.UTF-8 (runner) nie przyjmuje („Invalid collation character”). Poprawka: `LC_ALL=C awk` w `przekroczenia`; fixture'y testów z `LC_ALL=C.UTF-8` jak na runnerze. Dowód z gawk: stary common.sh 4/28 pada, nowy 28/28. `vitest run tools/orkiestracja` 3× 82/82 (raz z shuffle), bramki OK 0/7.
