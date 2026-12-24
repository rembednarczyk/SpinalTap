# Brief: ADR-0122 E11, `pnpm czekaj` i podsumowanie e2e (P15, P17)

Rola: feature-builder. Gałąź `feat/adr0122-e11-czekaj-e2e` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e11-raport.md`.

## Cel
- **P15 `pnpm czekaj <pid|plik> [--na <wzorzec>] [--limit 600] [--tail 30]`** w nowym `tools/czekaj`: z PID czeka na koniec procesu, z plikiem czeka na wzorzec (regex) albo na brak zmian pliku przez 60 s, gdy wzorca nie podano; potem ogon pliku (`--tail`) i jedna linia (`czekaj: koniec po 312 s` albo `czekaj: wzorzec „…” po 45 s`). Kody: 0 koniec/wzorzec, 4 limit (z ogonem), 2 zły argument. Limit domyślny 600 s pasuje do limitu jednego wywołania Basha; dokumentacja mówi, że przy kodzie 4 wołasz ponownie w tej samej turze.
- **P17 `tools/e2e.sh --bg --out <katalog>`**: obecne `pnpm e2e` (przeczytaj `tools/e2e.sh` i `docs/agenci-kroki/bramki.md`, część e2e) dostaje tryb, który zapisuje pełny log do `<katalog>/e2e.log` i tabelę `<katalog>/e2e.txt` + `e2e.json` (spec, wynik, czas, ponowienia; load average na starcie i końcu, port, commit). Bez `--out` zachowanie bez zmian. Podsumowanie razem z `pnpm czekaj <katalog>/e2e.json` daje jedno czekanie.
- Testy: `tools/czekaj/test` (proces, który kończy się po 2 s; plik z wzorcem; limit), test parsera podsumowania e2e na zapisanym logu Playwrighta (bez uruchamiania przeglądarki).
- Dokumentacja: `docs/agenci-kroki/bramki.md` (czekanie i e2e) i `docs/agenci-zasady.md` sekcja „Czekanie i wyniki poleceń”: jedno zdanie o `pnpm czekaj`; odsyłacz w ADR-0122 E11.

- Agenci E7 (`tools/orkiestracja`), E8 (`--help` we wszystkich narzędziach, `tools/code-health`, `tools/rejestry`, `tools/adr`) i E9 (`tools/wt-start`) pracują równolegle: nie ruszaj ich plików. Twoje nowe polecenia mają `--help` w formacie P11 (pierwsza linia: opis jednym zdaniem; potem składnia, wejście, wyjście, kody).
- Pliki edytuj narzędziem Edit, nie heredokiem Pythona (`docs/agenci-zasady.md`).

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Na starcie `pnpm install --offline --frozen-lockfile`.
- Narzędzie ma test w `tools/<nazwa>/test`, który pada przy zepsutej mierze (napisz mutację narzędzia i pokaż czerwień, np. `pnpm mutate`). Nowy katalog w `tools/`: sprawdź `tools/ci-scope` (CROSS_CUTTING), `pnpm-workspace.yaml` i workspace vitest, żeby test szedł w CI.
- Skrypt w root `package.json` (równolegle pracują agenci E7–E12: dopisuj tylko swoje linie; konflikt w `package.json` rozwiąże orkiestrator). Każde nowe polecenie ma `--help` w formacie z P11 (składnia, wejście, wyjście, kody).
- Instrukcja użycia: krótki wpis w `docs/agenci-kroki/` (kiedy wołać, co czytać z wyniku), odsyłacz w ADR-0122 „Etapy”, w commicie `docs:` na końcu.
- Bramki: `pnpm gates --out <scratchpad>/<etap>-gates --pkgs tools` (albo pakiety, które dotykasz), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Ciężkie przebiegi przez `/home/user/bin/seki-heavy`.
- Limit ok. 25 plików. Raport do 2,5 tys. znaków, szczegóły w pliku raportu. Budżet startu 30 tys. tokenów.
- Wejście wspólne: `docs/adr/0122-procedury-zamiast-tokenow.md` punkty P14–P19 (grep „P14”; jeśli jeszcze nie w main: `git show origin/docs/adr-0122-p14:docs/adr/0122-procedury-zamiast-tokenow.md`, PR #1685); analiza z dowodami: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/analiza-procedur2/analiza-procedur2.md` (tabela kandydatów, wiersze 6–12).
