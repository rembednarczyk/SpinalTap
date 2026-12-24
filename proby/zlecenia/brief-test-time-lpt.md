# Brief: nowy plik testów bez czasu nie przestawia podziału shardów (tools/test-time, ADR-0109)

Polecenie użytkownika 10.12 (pętla: kolejne pozycje z planu). Pozycja backlogu „Usprawnienia procesu” [11.12, #1577]: bramka „Unit test time”: nowy plik testów bez zapisanego czasu wchodzi do podziału LPT (`splitByTime`, ADR-0109) z medianą i przestawia przydział plików do shardów; pliki przeniesione do innego shardu płacą zimny start workera w pierwszym teście (B3c6a: parked-street-rules, police-call 1,42 czasu main, pliki w swoim shardzie 1,01-1,02). Obejście do dziś: nowe testy dopisywane do istniejących plików. Cel: nowy plik bez czasu nie przestawia przydziału istniejących (np. dokładany na końcu do najlżejszego shardu).

## Start
- Gałąź `fix/test-time-nowy-plik-bez-przestawiania` od `origin/main`. Obszar Infra (`tools/test-time`, ewentualnie konfiguracja vitest w root i `.github/workflows` tylko gdy konieczne).
- Przeczytaj: ADR-0109 i ADR-0083 (`docs/adr/`), `tools/test-time/src` (`splitByTime`, sekwencer `shard()`), jego testy w `tools/test-time/test`, workflow CI z jobami „Unit tests (1..4)” i „Unit test time”, raport z #1577 w scratchpadzie (`skala-b3c6a-raport.md`, sekcja o czasie testów, i `utt1577/`, `utt1577b/`).
- Nie pushuj. Tylko nowe commity, bez amend/reset. Conventional Commits po polsku, stopka:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, `rm` z pełną ścieżką.

## Wymagania
1. Test, który pada na main: dla zapisanych czasów i zbioru plików z jednym nowym plikiem bez czasu przydział istniejących plików do shardów jest taki sam jak bez nowego pliku (dziś się zmienia).
2. Zmiana: najpierw LPT po plikach ze znanym czasem (bez zmian względem main), potem pliki bez czasu dokładane do najlżejszych shardów w stałej kolejności (deterministycznie, np. po ścieżce). Uwzględnij plik usunięty (czas zapisany, pliku nie ma) i plik przemianowany. Bramka „Unit test time” nadal liczy czasy nowego pliku względem limitu (ADR-0083) bez zmian progów.
3. Wzorzec: podział według czasów (CircleCI timing-based splitting, Knapsack Pro: tryb „regular” z plikami bez czasu jako ostatnimi), LPT (Graham 1969). Opisz w ADR-0109 (dopisek „Wykonanie”) i różnice.
4. Nie podnosimy limitów ani progów. Nowy test dopisz do istniejącego pliku testów `tools/test-time`.
5. Zaktualizuj pozycję w `docs/backlog.md` przez polecenie w raporcie (nie edytuj backlogu w tej gałęzi).

## Bramki
typecheck, lint, depcheck, testy `tools/test-time`, `pnpm test:related`. Jeśli dostępna jest symulacja podziału na zapisanych czasach z artefaktów (np. skrypt w `tools/test-time`), pokaż przydział przed i po dla zbioru z main plus jednego nowego pliku. Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”. Zacommituj przed raportem.

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/test-time-lpt-raport.md`: przyczyna, zmiana, wzorzec i różnice, test (pada bez, przechodzi z), przydział przed i po, bramki z logami, czego nie sprawdzono (pełny przebieg CI), polecenie `rej.py replace` dla pozycji backlogu. Odpowiedz krótko po polsku z commitami.
