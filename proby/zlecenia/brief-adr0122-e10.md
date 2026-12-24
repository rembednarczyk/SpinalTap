# Brief: ADR-0122 E10, `pnpm sonda` z biblioteką (P14)

Rola: feature-builder. Gałąź `feat/adr0122-e10-sonda` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e10-raport.md`.

## Cel
- **`pnpm sonda <plik.ts> [--out <katalog>] [--timeout 600]`** w nowym `tools/sonda`: uruchamia plik sondy spoza repo (scratchpad) z konfiguracją vitest/vite repo (aliasy `@seki/*`, ten sam setup co testy sim), przez `/home/user/bin/seki-heavy`, z 2 workerami; sonda eksportuje funkcję zwracającą obiekt, który narzędzie zapisuje jako JSON do `--out` i streszcza w jednej linii (klucze najwyższego poziomu, czas). Kody: 0 ok, 1 sonda rzuciła (ogon stosu 20 linii), 2 zły argument, 4 limit czasu. Sondy nie trafiają do katalogów testów repo, nie ma własnych `vitest.config`.
- **Biblioteka `tools/sonda/lib.ts`**: pomocniki, które sondy powtarzają (z analizy: `Simulation` w 128 agentach, `teleportPlayer` 113, `newCar` 65, `driveCar` 51). Przejrzyj kilkanaście sond w transkryptach (`/root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/subagents/agent-*.jsonl`, przez skrypt `python3 -I` szukający Write do `*.ts` w scratchpadzie, nie czytaj plików w całości) i istniejące pomocniki w `tools/car-probes`, `tools/review-probes` i testach sim (`packages/sim/test/helpers` albo podobne). Wydziel wspólne funkcje (symulacja w punkcie mapy, auto i jazda, teleport gracza, kroki, zrzut stanu do JSON); nie duplikuj tego, co już jest w car-probes: importuj.
- Testy w `tools/sonda/test`: przykładowa sonda (np. auto jedzie 2 s po płaskim) daje JSON o oczekiwanym kształcie; sonda rzucająca daje kod 1; limit czasu kod 4.
- Dokumentacja: `docs/agenci-kroki/sonda.md` (kiedy pisać sondę, szablon pliku, pomocniki), jedna linia w `docs/agenci-kroki/pomiary.md`, odsyłacz w ADR-0122 E10.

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
