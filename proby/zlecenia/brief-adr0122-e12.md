# Brief: ADR-0122 E12, `changelog:nowy`, `map:przelicz`, generator briefów (P16, P18, P19)

Rola: feature-builder. Gałąź `feat/adr0122-e12-changelog-mapa-brief` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e12-raport.md`.

## Cel
- **P16 `pnpm changelog:nowy <slug> "<linia>" [--typ feat|fix|…]`** (`tools/changelog`, sprawdź, co już jest): tworzy plik w `changelog.d/` według konwencji z `changelog.d/README.md` (nazwa, format, język), sprawdza linię (bez myślnika em, długość, kropka, ID w nawiasie jeśli konwencja tego wymaga), wypisuje ścieżkę. Kod 2 przy złej linii z powodem, kod 3 gdy plik o tej nazwie istnieje.
- **P18 `pnpm map:przelicz [--od <krok>]`** (nowy `tools/map-przelicz`): kroki z `.claude/agents/glitch-fixer.md` (krok o przeliczeniu mapy: `osm:build`, `map:bake:terrain`, `osm:props`, `map:bake`, `bake-fixpoint`, test tablic) w tej kolejności, każdy przez `seki-heavy`, pełne logi do plików, tabela krok/kod/czas; zatrzymuje się na pierwszym błędzie z ogonem logu. `--od` wznawia od kroku. Test: atrapa poleceń w PATH, kolejność i zatrzymanie na błędzie. Odeślij do niego krok w `glitch-fixer.md` i `docs/agenci-kroki/`, gdzie lista jest dziś ręczna.
- **P19 `python3 -I tools/brief/brief.py <rola> <pola.json> [--out <plik>]`** (nowy `tools/brief`): składa brief ze stałych sekcji (zasady wspólne, bramki, oddanie, „nie kończ”, budżet startu z definicji roli) i pól zadania (cel, wejścia, warunki z weryfikacji, narzędzia). Wzorzec stałych sekcji: `.claude/agents/orchestrator.md` „Szablon briefu” i briefy w scratchpadzie `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-*.md` (przeczytaj 3–4, np. `brief-skala-b3c8c.md`, `brief-v1682.md`, `brief-adr0122-e7.md`). Test: wynik dla przykładowych pól zawiera wszystkie stałe sekcje, rola bez definicji daje kod 2. Jedna linia w „Szablonie briefu” orkiestratora o generatorze.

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
