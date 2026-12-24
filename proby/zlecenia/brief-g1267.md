# Brief: G-1267, auto z kierowcą na polu bloczków bez wolnego miejsca (ADR-0120, po E1)

Rola: glitch-fixer, pakiet sim. Gałąź `fix/g1267-ratunek-pole` od `origin/main`. Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1267-raport.md`. Budżet startu 30 tys. tokenów.

## Cel
Po E1 (#1681) auto z kierowcą na nieskończonym polu bloczków stoi: 18/18 utkniętych (< 2 m po 30 s). Na main przed E1 12-13/18, a ruszały tylko przez podłogę w bloczkach (G-1254) albo obroty w miejscu (G-1263). Potrzebny mechanizm wyjścia, który nie przywraca żadnego z tych dwóch błędów.

## Wejścia
- Wpis G-1267 grepem w `docs/glitches.md` (test przyjęcia), G-1254 i G-1263 w `docs/glitches-archiwum.md`.
- `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1254-e1-r3-raport.md`, sekcja „Warunek 3”: sonda (6 modeli × 3 przesunięcia, gaz 0,6 skręt ±0,3 przez 15 s, hamulec 15 s; „w miejscu” = obrót < 1 m i < 6 s od poprzedniego), pola f03x12, f035x15, f03x15, f035x15-r7, f03x12-r9, tabela wariantów A-D i dlaczego odpadły (B łamie test „sedan/van dropped on its roof is turned upright once”, C przywraca G-1263, D: limit `SWEEP.reads` 48 i `fitsAt` 8 punktów obrysu).
- Mapa: `docs/mapa/auta/_index.md`, karty `obrot-na-kola.md`, `push-out.md`, `car-ground.md`, `car-probe.md`.
- `docs/adr/0120-kontakt-nadwozia-z-gruntem.md`: sekcja E1 i „Kruchość G-1209 r2”.
- Nie wczytuj całych plików `packages/sim/src/world/vehicle/*` przed kartami ani innych ADR-ów.

## Warunki
- Najpierw test, który pada na main: pole 1,2 m (bloczki 0,3×0,4) i 1,5 m (0,35), auto z kierowcą jak w sondzie; przyjęcie: utknięte najwyżej jak na main przed E1 (12-13/18), 0 obrotów w miejscu, podłoga nie wchodzi w bloczki (próg E1: mediana 3 cm, skok 5 cm). Gdy 18 przebiegów jest za drogich na test, test na podzbiorze + sonda na całości (sonda przez `pnpm exec vitest` z katalogu głównego worktree; `pnpm sonda` jest dopiero w PR #1689).
- Zielone: testy G-1254, G-1263, G-1209 r2 (najwyżej 2 obroty), „turned upright once”, G-1227, G-1204; `car:probe all --ref origin/main` bez nowych regresji, zapis równy co do bitu; złoty hash zgłaszasz, nie zmieniasz.
- Każda nowa stała progowa ma test, który pada przy poszerzeniu i przy usunięciu strażnika. Nie luzuj istniejących testów ani limitów.
- Koszt: `pnpm bench:ab origin/main HEAD` (pole bloczków po E1 było +68,8%, limit 2x).
- Gdy wyjście wymaga zmiany kontraktu (port, zdarzenie, komenda) albo nowego zachowania gracza (np. ratunek z ekranem), nie buduj: zapisz w raporcie 2-3 warianty z kosztem i kończ.
- Po zmianie kodu popraw cytaty kart mapy w commicie `docs:` (`pnpm exec vitest run tools/mapa`; `pnpm mapa:index`). Rejestr przez `python3 -I tools/rejestry/rej.py` w ostatnim commicie `docs:` (G-1267 „naprawione w PR”).
- Zmiana widoczna dla gracza: plik w `changelog.d/` z numerem G-1267.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Pliki edytuj narzędziem Edit; przed własnym skryptem sprawdź `pnpm narzedzia`.
- Bramki: `pnpm gates --skip test:rerun --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1267-gates --pkgs sim` (pełne testy pakietów w CI). Mutacje `pnpm mutate` (plik w `docs/mutacje/g1267.json`). Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
