# Brief: ADR-0122 E7, `pnpm ci:czekaj` i `pnpm stan` (P9, P10)

Rola: feature-builder. Gałąź `feat/adr0122-e7-ci-stan` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e7-raport.md`.

## Cel
- **P9 `pnpm ci:czekaj <PR|sha> [--bg] [--limit 3600] [--out <plik>]`** w `tools/orkiestracja` (wspólny kod sprawdzania CI jest w `wspolne.sh` i `scal.sh`: wydziel, nie duplikuj). Czeka, aż wszystkie check-runy head są `completed` (`gh api repos/<repo>/commits/<sha>/check-runs?per_page=100&page=N`, bez `--paginate`), odpytuje z odstępem rosnącym (np. 30 s do 120 s). Wynik jedna linia: `ci: PR #N sha <sha> zielone 23/23` albo `ci: CZERWONE 2/23: <nazwy (wynik)>`, przy czerwonym do 30 linii pierwszych błędów z logów padniętych jobów (`gh api repos/<repo>/actions/jobs/<id>/logs`, grep błędów). Kody: 0 zielone (success/skipped/neutral), 3 czerwone, 4 limit, 2 zły argument. `--bg` tylko dokumentuje użycie z `run_in_background` (jedno powiadomienie zamiast strumienia zdarzeń PR). PR bez check-runów po 5 min: kod 4 z komunikatem.
- **P10 `pnpm stan [--zapisz <plik>] [--scratchpad <katalog>]`** w `tools/orkiestracja`: tabela otwartych PR-ów (numer, gałąź, head 8 znaków, CI zielone/czerwone/w toku z liczbami, mergeable), worktree z `git worktree list --porcelain` (ścieżka, gałąź, ahead/behind wobec origin/main, lock), 5 najnowszych plików `*-raport.md` w scratchpadzie (nazwa, czas). `--zapisz` podmienia tylko blok między `<!-- auto -->` i `<!-- /auto -->` w podanym pliku (dodaje blok na końcu, gdy go nie ma); reszta pliku bez zmian co do bajtu. Plik stanu jest poza repo (`/root/.claude/stan-orkiestratora.md`): testy na pliku tymczasowym.
- Testy: atrapa `gh` w PATH (jak istniejące testy `tools/orkiestracja/test`), repo testowe bare + klon; przypadki: zielone, czerwone z logiem, w toku do limitu, PR bez runów; stan z blokiem i bez, reszta pliku nietknięta.
- Dokumentacja: `docs/agenci-kroki/orkiestracja.md` (kiedy wołać), odsyłacz w ADR-0122 E7.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Na starcie `pnpm install --offline --frozen-lockfile`.
- Narzędzie ma test w `tools/<nazwa>/test`, który pada przy zepsutej mierze (napisz mutację narzędzia i pokaż czerwień, np. `pnpm mutate`). Nowy katalog w `tools/`: sprawdź `tools/ci-scope` (CROSS_CUTTING), `pnpm-workspace.yaml` i workspace vitest, żeby test szedł w CI.
- Skrypt w root `package.json` (równolegle pracują agenci E7, E8, E9: dopisuj tylko swoje linie; konflikt w `package.json` rozwiąże orkiestrator). Każde nowe polecenie ma `--help` w formacie z P11 (składnia, wejście, wyjście, kody).
- Instrukcja użycia: krótki wpis w `docs/agenci-kroki/` (kiedy wołać, co czytać z wyniku), odsyłacz w ADR-0122 „Etapy”, w commicie `docs:` na końcu.
- Bramki: `pnpm gates --out <scratchpad>/<etap>-gates --pkgs tools` (albo pakiety, które dotykasz), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Ciężkie przebiegi przez `/home/user/bin/seki-heavy`.
- Limit ok. 25 plików. Raport do 2,5 tys. znaków, szczegóły w pliku raportu. Budżet startu 30 tys. tokenów.
- Wejście wspólne: `docs/adr/0122-procedury-zamiast-tokenow.md` punkty P9–P13 (grep „P9”, gałąź `docs/adr-0122-p9`, PR #1684, jeśli jeszcze nie w main: `git show origin/docs/adr-0122-p9:docs/adr/0122-procedury-zamiast-tokenow.md`); analiza z dowodami: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/analiza-procedur2/analiza-procedur2.md` (sekcja „Szkice interfejsów”).
