# Brief: ADR-0122 E8, `--help` i `pnpm narzedzia`, `rej.py show` i `pnpm adr` (P11, P12)

Rola: feature-builder. Gałąź `feat/adr0122-e8-pomoc` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e8-raport.md`.

## Cel
- **P11:** każde narzędzie agentów wołane z root `package.json` (`tools/*`: gates, car-probes, review-probes, dowod, bench-ab, test-related, test-rerun, glitch-scan, pr-prep, ci-scope, hashes, i18n-scan, kontekst, orkiestracja, rejestry i inne z listy skryptów) odpowiada na `--help` kodem 0: składnia, wejście, wyjście, kody wyjścia, 5–15 linii. Gdzie pomoc już jest, ujednolić format, nie przepisywać. Skrypty gry (build, dev, e2e) i bake mapy pomiń, wypisz w raporcie, które pominięte i dlaczego.
- `pnpm narzedzia [nazwa]`: bez argumentu lista skryptów narzędzi z jedną linią opisu (z pierwszej linii `--help`); z nazwą pełna pomoc. Generuje też `docs/agenci-kroki/narzedzia.md` (`pnpm narzedzia --zapisz`), plik w repo.
- Test w `tools/code-health`: każdy skrypt narzędzia z listy odpowiada na `--help` kodem 0 i niepustym wyjściem, a `docs/agenci-kroki/narzedzia.md` jest aktualny (jak test indeksu rejestrów). Test pada, gdy usuniesz pomoc jednemu narzędziu.
- **P12:** `python3 -I tools/rejestry/rej.py show G-NNN|T-NNN|B-… [--pola status,klucze]`: sam wpis (glitch z `docs/glitches.md` albo archiwum, wiersz topografii) z numerami linii źródła; kod 1 dla nieznanego ID. Test w `tools/rejestry/test`.
- `pnpm adr <numer> [<etap|fragment nagłówka>]`: bez drugiego argumentu spis nagłówków ADR z numerami linii; z nim sama sekcja (od nagłówka do następnego nagłówka tego samego poziomu) albo wiersz tabeli „Etapy” zawierający etap (np. `pnpm adr 0115 B3c8b2` daje wiersz etapu i sekcję „Wykonanie” tego etapu). Nowy `tools/adr` z testem na małym ADR testowym.
- Uwaga: agent E7 równolegle dodaje `ci:czekaj` i `stan` w `tools/orkiestracja`; nie ruszaj tych plików poza `--help` istniejących skryptów `oddaj.sh`/`scal.sh`, jeśli ich nie mają.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Na starcie `pnpm install --offline --frozen-lockfile`.
- Narzędzie ma test w `tools/<nazwa>/test`, który pada przy zepsutej mierze (napisz mutację narzędzia i pokaż czerwień, np. `pnpm mutate`). Nowy katalog w `tools/`: sprawdź `tools/ci-scope` (CROSS_CUTTING), `pnpm-workspace.yaml` i workspace vitest, żeby test szedł w CI.
- Skrypt w root `package.json` (równolegle pracują agenci E7, E8, E9: dopisuj tylko swoje linie; konflikt w `package.json` rozwiąże orkiestrator). Każde nowe polecenie ma `--help` w formacie z P11 (składnia, wejście, wyjście, kody).
- Instrukcja użycia: krótki wpis w `docs/agenci-kroki/` (kiedy wołać, co czytać z wyniku), odsyłacz w ADR-0122 „Etapy”, w commicie `docs:` na końcu.
- Bramki: `pnpm gates --out <scratchpad>/<etap>-gates --pkgs tools` (albo pakiety, które dotykasz), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Ciężkie przebiegi przez `/home/user/bin/seki-heavy`.
- Limit ok. 25 plików. Raport do 2,5 tys. znaków, szczegóły w pliku raportu. Budżet startu 30 tys. tokenów.
- Wejście wspólne: `docs/adr/0122-procedury-zamiast-tokenow.md` punkty P9–P13 (grep „P9”, gałąź `docs/adr-0122-p9`, PR #1684, jeśli jeszcze nie w main: `git show origin/docs/adr-0122-p9:docs/adr/0122-procedury-zamiast-tokenow.md`); analiza z dowodami: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/analiza-procedur2/analiza-procedur2.md` (sekcja „Szkice interfejsów”).
