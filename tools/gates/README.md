# tools/gates: bramki jednym poleceniem

Decyzja użytkownika z 12.12 (`docs/decyzje.md`, „Wdrażaj wszystkie 4 punkty”). Autor puszczał bramki z Definition of Done po jednej i czytał ich logi w osobnych turach. Na bramki i czekanie na nie szło 20–50% tokenów autora. `pnpm gates` puszcza je wszystkie i oddaje jedno krótkie podsumowanie. Pełne logi zostają w plikach.

```
pnpm gates [--pkgs sim,app] [--only a,b | --skip a,b] [--pelne] [--out <katalog>] [--keep-dist] [--bg]
pnpm gates --wait <katalog> [--timeout <s>]
```

## Bramki, od najtańszej
| bramka | polecenie | zamek `seki-heavy` |
|---|---|---|
| `typecheck` | `pnpm typecheck` | nie |
| `lint` | `pnpm lint` | nie |
| `depcheck` | `pnpm depcheck` | nie |
| `code-health` | `pnpm exec vitest run tools/code-health` | nie |
| `test:related` | `pnpm test:related` (testy zależne od zmiany wobec `origin/main`) | nie |
| `test:rerun` | `pnpm test:rerun <pakiety>`, tylko z `--pelne` albo `--only test:rerun` (ADR-0122 P20: pełne testy pakietów idą w CI) | tak |
| `hashes:check` | `pnpm hashes:check` | tak |
| `build` | `pnpm build --outDir <out>/dist --emptyOutDir`, potem usuwa ten katalog (zasady agentów). `packages/app/dist` zostaje nietknięty, bo z niego serwuje podgląd e2e puszczone obok (G-1535). `--keep-dist` buduje do `packages/app/dist` jak CI i go zostawia dla e2e autora | tak |

- Bramki idą po kolei, a porażka nie przerywa biegu, więc jeden bieg daje wynik każdej bramki. `hashes:check` biegnie po testach, nigdy obok nich (lekcja 17.11 w `.claude/agents/orchestrator.md`).
- Ciężkie bramki biorą miejsce zamka przez `/home/user/bin/seki-heavy` (albo `tools/heavy.sh`, gdy kopii nie ma). Lekkie idą bez zamka, żeby nie blokowały buildów innych agentów.
- Vitest dostaje `VITEST_MAX_WORKERS=2`, chyba że zmienna jest już ustawiona.
- `--pkgs` to pakiety dla `test:rerun`. Bez tej opcji narzędzie bierze katalogi `packages/<nazwa>` i `tools/<nazwa>` z testami spośród plików zmienionych wobec `origin/main` (commity gałęzi, drzewo robocze i nowe pliki). Bez pakietów `test:rerun` jest pomijany.
- `--only` i `--skip` przyjmują nazwy bramek z tabeli, rozdzielone przecinkami.
- Domyślnie `test:rerun` jest pominięty: w tabeli ma `pominięte (CI), lokalnie --pelne`. `--pelne` go przywraca (np. gdy CI padło i trzeba odtworzyć pełny przebieg), `--only test:rerun` puszcza tylko jego.

## Wynik
Jedna linia stanu, tabela (bramka, kod wyjścia, czas), a pod nią linie padniętych bramek, łącznie najwyżej 30. Przykład:

```
gates: PADA (padło 1 z 8, 412 s; pakiety sim; logi /…/scratchpad/opt1-gates)
typecheck     0   38 s
lint          1   51 s
…
build         0   95 s, dist usunięty
--- lint (kod 1): /…/scratchpad/opt1-gates/lint.log
  packages/sim/src/a.ts:10:5 'x' is assigned a value but never used (@typescript-eslint/no-unused-vars)
  ✖ 1 problem (1 error, 0 warnings)
```

Co trafia do linii porażki (`src/parse.ts`):
- typecheck: linie `error TS…`;
- lint: błędy ESLint, każdy jako `plik:linia:kolumna komunikat (reguła)`;
- depcheck: naruszenia dependency-cruisera;
- testy (code-health, test:related): `FAIL plik > test: pierwsza linia błędu` z raportu JSON Vitesta, przekroczenia czasu osobno jako `TIMEOUT`;
- test:rerun: jego własne podsumowanie bez plików, które przeszły po ponowieniu;
- hashes:check: jego raport;
- build: linie z błędem.

Gdy czytnik niczego nie znajdzie, narzędzie podaje ostatnie linie logu, a przy pustym logu linię, że polecenie nic nie wypisało. Narzędzie zdejmuje z otoczenia bramek ciszę `pnpm -s` (`npm_config_reporter`, `npm_config_loglevel`), bo pod nią `pnpm -r typecheck` nie przepuszcza błędów tsc. Dlatego `pnpm -s gates` daje te same linie porażek co `pnpm gates`. Kod wyjścia to 0, gdy żadna bramka nie padła, a 1, gdy któraś padła.

W katalogu `--out` (domyślnie `reports/gates`) zostają log każdej bramki (`<bramka>.log`, np. `test-related.log`), raporty JSON Vitesta, raport `hashes.json`, katalog `test-rerun/` i plik stanu `gates.json`. Agent podaje ten katalog w raporcie, a weryfikator czyta z niego wynik i nie powtarza bramek.

## W tle i czekanie
- `pnpm gates --bg --out <scratchpad>/<zadanie>-gates` startuje bieg w osobnym procesie i od razu wraca z jego PID. Stan po każdej bramce trafia do `gates.json`, wyjście procesu do `gates.log`.
- `pnpm gates --wait <katalog>` czeka w jednym wywołaniu (sprawdza stan co 5 s), aż bieg się skończy, i drukuje to samo podsumowanie z kodem biegu.
  - Po `--timeout` sekundach (domyślnie 540, mniej niż 10 minut jednego wywołania powłoki agenta) drukuje stan w toku i kończy kodem 3. Wtedy wołasz je jeszcze raz.
  - Kod 2 oznacza, że proces biegu skończył się przed końcem albo stan się nie pojawił.

Czekanie na bramki to jedno wywołanie `--wait`, nie kolejne tury `sleep; cat log` (`docs/agenci-zasady.md`).

## Wzorzec
Fasada (Facade, GoF) nad poleceniami bramek, które zostają bez zmian i dalej działają osobno. Podsumowanie wzoruje się na zbiorczym raporcie `turbo run` i `nx run-many`: jedna linia na zadanie, logi w plikach, szczegóły tylko porażek. Czekanie działa jak „wait for job” w kolejkach zadań (np. `gh run watch`, `kubectl wait`): jedno blokujące wywołanie z limitem zamiast odpytywania w turach.

Różnice wobec wzorca:
- bramki biegną po kolei, nie równolegle, bo maszynę dzieli kilku agentów, a ciężkie kroki i tak czekają na zamek;
- porażka nie przerywa biegu, bo agentowi potrzebny jest wynik każdej bramki w jednym przebiegu.

Test: `pnpm exec vitest run tools/gates` (czytniki logów, podsumowanie z limitem linii, opcje, decyzje czekania).
