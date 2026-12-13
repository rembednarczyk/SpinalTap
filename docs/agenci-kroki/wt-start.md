# Krok: start pracy w worktree (`pnpm wt:start`)

Sekcja kroku zasad agentów (ADR-0122 P13, `tools/wt-start`). Czytasz ją na starcie pracy w worktree, które utworzył harness (gałąź `worktree-agent-…`). Zastępuje listę komend z briefu: `git fetch`, `git switch -c`, `pnpm install --offline --frozen-lockfile`, `ls node_modules`.

## Kiedy
- Pierwsze polecenie autora (naprawiacza, budowniczego, łowcy) po przeczytaniu briefu: `pnpm wt:start <gałąź z briefu>`. Baza domyślna to `origin/main`; inna tylko wtedy, gdy brief ją podaje (`--base origin/<gałąź>` albo sha).
- Runda poprawek: ta sama gałąź, która jest już na origin. Narzędzie bierze ją od `origin/<gałąź>`, nie od bazy.
- Weryfikator na gałęzi autora: `pnpm wt:start <gałąź autora>` daje tę samą gałąź z origin i `node_modules`.
- Narzędzie nie potrzebuje `node_modules` (same moduły Node), więc działa w świeżym worktree.

## Wynik
Jedna linia: `wt: feat/x od 1a2b3c4d install ok (12 s) load 2.1`. Sha to commit, od którego zaczyna gałąź (`origin/<gałąź>` albo baza); load to średnie obciążenie z 1 minuty, do decyzji, czy puszczać ciężkie przebiegi teraz. `bez --offline` w nawiasie znaczy, że w magazynie pnpm brakowało pakietów i install pobrał je z sieci. Pełne wyjście install jest w `reports/wt-start/install.log` (`--log <plik>` zmienia miejsce); nie czytaj go przy wyniku `ok`.

| kod | znaczenie | co robisz |
|---|---|---|
| 0 | gałąź gotowa, install ok | praca |
| 1 | błąd fetch albo install; pod linią ogon 20 linii logu | przy braku sieci albo błędzie lockfile zgłoś w raporcie, nie obchodź |
| 2 | zły argument, brudne drzewo (lista zmian) albo gałąź wybrana w innym worktree (ścieżka) | zmiany z drzewa zatwierdź albo zgłoś; gałęzi cudzego worktree nie przełączasz, zgłoś orkiestratorowi |
| 3 | gałąź istnieje lokalnie na innym commicie niż oczekiwany (oba sha) | nic nie zostało przełączone; zgłoś oba sha orkiestratorowi, nie resetuj |

Narzędzie nie robi `stash`, `reset --hard` ani force i nie dotyka innych worktree. Nowa gałąź nie śledzi bazy (`--no-track`).
