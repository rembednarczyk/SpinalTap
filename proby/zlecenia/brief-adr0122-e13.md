# Brief: ADR-0122 E13, pełne testy pakietów tylko w CI w `pnpm gates`, `mutate` na testach powiązanych (P20, P21)

Rola: feature-builder. Gałąź `feat/adr0122-e13-gates-mutate` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e13-raport.md`.

## Cel
- **P20** `tools/gates`: domyślnie bez bramki `test:rerun` (pełne testy pakietów idą w CI); `--pelne` przywraca ją; `--only test:rerun` dalej działa. Tabela wyniku ma wiersz `test:rerun` z `pominięte (CI)`. Test w `tools/gates/test`, który pada, gdy domyślny plan znów zawiera `test:rerun`. Popraw opis w nagłówku `gates.ts` i `--help` (agent E8 równolegle dodaje `--help` wszystkim narzędziom: jeśli konflikt w `tools/gates`, zachowaj jego format pomocy, dopisz flagę).
- **P21** `tools/dowod` (`mutate`): gdy mutacja w pliku JSON nie podaje testów, testy dobiera `vitest related <mutowany plik>` (jak `tools/test-related`), a nie cały pakiet; gdy pierwsza mutacja nie da wyniku testów (błąd konfiguracji, brak pliku, błąd składni po zamianie poza mutowanym miejscem), całość kończy się kodem 2 z przyczyną, zamiast puszczać resztę. Test: plik mutacji bez testów używa powiązanych; zepsuta konfiguracja kończy po pierwszej mutacji. Sprawdź w `/tmp/seki-heavy-wait.log` dwa padnięte przebiegi `mutate` z 12.12 (rc != 0) i opisz w raporcie, czy nowe zachowanie by je skróciło.
- Dokumentacja: `docs/agenci-kroki/bramki.md` (zdanie o `--skip test:rerun` zamienić na domyślne i `--pelne`), `docs/agenci-kroki/dowod.md`, odsyłacz w ADR-0122 E13.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Na starcie `pnpm install --offline --frozen-lockfile`.
- Narzędzie ma test w `tools/<nazwa>/test`, który pada przy zepsutej mierze (napisz mutację narzędzia i pokaż czerwień, np. `pnpm mutate`). Nowy katalog w `tools/`: sprawdź `tools/ci-scope` (CROSS_CUTTING), `pnpm-workspace.yaml` i workspace vitest, żeby test szedł w CI.
- Skrypt w root `package.json` (równolegle pracują agenci E7–E12: dopisuj tylko swoje linie; konflikt w `package.json` rozwiąże orkiestrator). Każde nowe polecenie ma `--help` w formacie z P11 (składnia, wejście, wyjście, kody).
- Instrukcja użycia: krótki wpis w `docs/agenci-kroki/` (kiedy wołać, co czytać z wyniku), odsyłacz w ADR-0122 „Etapy”, w commicie `docs:` na końcu.
- Bramki: `pnpm gates --out <scratchpad>/<etap>-gates --pkgs tools` (albo pakiety, które dotykasz), czekanie `pnpm gates --wait`; pełne testy pakietów (`test:rerun`) tylko w CI: `--skip test:rerun`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Ciężkie przebiegi przez `/home/user/bin/seki-heavy`.
- Limit ok. 25 plików. Raport do 2,5 tys. znaków, szczegóły w pliku raportu. Budżet startu 30 tys. tokenów.
- Wejście wspólne: `docs/adr/0122-procedury-zamiast-tokenow.md` punkty P20–P22 (grep „P20”; jeśli jeszcze nie w main: `git show origin/docs/adr-0122-p14:docs/adr/0122-procedury-zamiast-tokenow.md`, PR #1685); analiza z dowodami: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/analiza-procedur2/analiza-procedur2.md` (dziennik `/tmp/seki-heavy-wait.log` (linie `ran=` od 20:24Z 12.12)).
