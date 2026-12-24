# Brief: ADR-0122 E9, `pnpm wt:start` (P13)

Rola: feature-builder. Gałąź `feat/adr0122-e9-wt-start` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e9-raport.md`.

## Cel
- **P13 `pnpm wt:start <gałąź> [--base origin/main] [--log <plik>]`** w nowym `tools/wt-start`, wołane w worktree, które harness już utworzył (isolation worktree, gałąź `worktree-agent-…`): `git fetch origin <baza-bez-origin/>`, utworzenie albo przełączenie na `<gałąź>` od bazy (gdy gałąź istnieje na origin: od `origin/<gałąź>`, np. runda poprawek), `pnpm install --offline --frozen-lockfile` z wyjściem do pliku logu (fallback bez `--offline` przy braku pakietów w magazynie), jedna linia wyniku: `wt: <gałąź> od <sha 8> install ok (12 s) load 2.1`. Kody: 0 ok, 1 błąd install (z ogonem 20 linii logu), 2 zły argument albo brudne drzewo (nie nadpisuje zmian), 3 gałąź istnieje lokalnie i wskazuje na inny commit niż oczekiwany (wypisuje oba sha, nic nie przełącza).
- Bez `git stash`, `reset --hard`, force. Nie przełącza gałęzi w innym worktree (sprawdza `git worktree list`, gałąź zajęta gdzie indziej: kod 2).
- Test: repo testowe bare + klon + worktree w katalogu tymczasowym, `pnpm` podmieniony atrapą w PATH; przypadki: nowa gałąź, istniejąca na origin, brudne drzewo, gałąź zajęta w innym worktree, błąd install.
- Dokumentacja: `docs/agenci-kroki/wt-start.md` i jedna linia w `.claude/agents/orchestrator.md` „Szablon briefu” (start agenta: `pnpm wt:start <gałąź>` zamiast listy komend), odsyłacz w ADR-0122 E9.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Na starcie `pnpm install --offline --frozen-lockfile`.
- Narzędzie ma test w `tools/<nazwa>/test`, który pada przy zepsutej mierze (napisz mutację narzędzia i pokaż czerwień, np. `pnpm mutate`). Nowy katalog w `tools/`: sprawdź `tools/ci-scope` (CROSS_CUTTING), `pnpm-workspace.yaml` i workspace vitest, żeby test szedł w CI.
- Skrypt w root `package.json` (równolegle pracują agenci E7, E8, E9: dopisuj tylko swoje linie; konflikt w `package.json` rozwiąże orkiestrator). Każde nowe polecenie ma `--help` w formacie z P11 (składnia, wejście, wyjście, kody).
- Instrukcja użycia: krótki wpis w `docs/agenci-kroki/` (kiedy wołać, co czytać z wyniku), odsyłacz w ADR-0122 „Etapy”, w commicie `docs:` na końcu.
- Bramki: `pnpm gates --out <scratchpad>/<etap>-gates --pkgs tools` (albo pakiety, które dotykasz), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Ciężkie przebiegi przez `/home/user/bin/seki-heavy`.
- Limit ok. 25 plików. Raport do 2,5 tys. znaków, szczegóły w pliku raportu. Budżet startu 30 tys. tokenów.
- Wejście wspólne: `docs/adr/0122-procedury-zamiast-tokenow.md` punkty P9–P13 (grep „P9”, gałąź `docs/adr-0122-p9`, PR #1684, jeśli jeszcze nie w main: `git show origin/docs/adr-0122-p9:docs/adr/0122-procedury-zamiast-tokenow.md`); analiza z dowodami: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/analiza-procedur2/analiza-procedur2.md` (sekcja „Szkice interfejsów”).
