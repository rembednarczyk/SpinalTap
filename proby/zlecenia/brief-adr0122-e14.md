# Brief: ADR-0122 E14, pamięć wyników per sha (P22, czyli P8 (b))

Rola: feature-builder. Gałąź `feat/adr0122-e14-pamiec-sha` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e14-raport.md`.

## Cel
- Wspólny moduł pamięci wyników (np. `tools/seki-cache` albo w istniejącym pakiecie narzędzi): klucz = narzędzie + sha drzewa (`git rev-parse <ref>^{tree}`, nie sha commita, żeby scalenia bez zmian kodu trafiały w pamięć) + wersja narzędzia (hash jego plików źródłowych) + argumenty; katalog poza repo (`/tmp/seki-cache/<narzędzie>/<klucz>`, zmienna `SEKI_CACHE`), zapis atomowy (plik tymczasowy i rename), `--bez-pamieci` wymusza liczenie. Limit rozmiaru katalogu z usuwaniem najstarszych.
- Użycie: bazy `--ref` w `pnpm car:probe` (wszystkie rodziny), `pnpm lublin:pomiary`, `pnpm bench:memo`/`bench:ab` (uwaga: benchmarki czasu są wrażliwe na obciążenie: pamiętaj tylko bazę z tej samej sesji pomiaru albo wcale, opisz decyzję), wynik `hashes:check` dla drzewa. Wynik narzędzia mówi, że baza przyszła z pamięci (`baza: z pamięci <klucz 8>`).
- Test: drugi przebieg z tym samym drzewem nie liczy bazy (atrapa liczenia zlicza wywołania), zmiana pliku narzędzia unieważnia klucz, `--bez-pamieci` liczy, zepsuty plik w pamięci jest ignorowany i liczony od nowa.
- Dowód zysku: z `/tmp/seki-heavy-wait.log` policz, ile przebiegów 12.12 trafiłoby w pamięć (te same narzędzie i ref).
- Dokumentacja: `docs/agenci-kroki/pomiary.md` (jedno zdanie), odsyłacz w ADR-0122 E14, wpis P8 (b) w ADR-0122 oznacz jako wykonany w E14.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Na starcie `pnpm install --offline --frozen-lockfile`.
- Narzędzie ma test w `tools/<nazwa>/test`, który pada przy zepsutej mierze (napisz mutację narzędzia i pokaż czerwień, np. `pnpm mutate`). Nowy katalog w `tools/`: sprawdź `tools/ci-scope` (CROSS_CUTTING), `pnpm-workspace.yaml` i workspace vitest, żeby test szedł w CI.
- Skrypt w root `package.json` (równolegle pracują agenci E7–E12: dopisuj tylko swoje linie; konflikt w `package.json` rozwiąże orkiestrator). Każde nowe polecenie ma `--help` w formacie z P11 (składnia, wejście, wyjście, kody).
- Instrukcja użycia: krótki wpis w `docs/agenci-kroki/` (kiedy wołać, co czytać z wyniku), odsyłacz w ADR-0122 „Etapy”, w commicie `docs:` na końcu.
- Bramki: `pnpm gates --out <scratchpad>/<etap>-gates --pkgs tools` (albo pakiety, które dotykasz), czekanie `pnpm gates --wait`; pełne testy pakietów (`test:rerun`) tylko w CI: `--skip test:rerun`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Ciężkie przebiegi przez `/home/user/bin/seki-heavy`.
- Limit ok. 25 plików. Raport do 2,5 tys. znaków, szczegóły w pliku raportu. Budżet startu 30 tys. tokenów.
- Wejście wspólne: `docs/adr/0122-procedury-zamiast-tokenow.md` punkty P20–P22 (grep „P20”; jeśli jeszcze nie w main: `git show origin/docs/adr-0122-p14:docs/adr/0122-procedury-zamiast-tokenow.md`, PR #1685); analiza z dowodami: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/analiza-procedur2/analiza-procedur2.md` (dziennik `/tmp/seki-heavy-wait.log` (linie `ran=` od 20:24Z 12.12)).
