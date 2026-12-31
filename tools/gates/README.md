# tools/gates: bramki jednym poleceniem

**Od 31.12 (decyzja użytkownika) autor puszcza tylko `typecheck`, `lint` i testy samej zmiany (`test:related --own`), a resztę tabeli liczy CI na PR-ze.** Pełny bieg u nas trwał 27 min, a jego testy padały na limicie czasu od obciążenia maszyny. Gdy CI nie działa, `--bez-ci` przywraca wszystko poza `test:rerun`.

Decyzja użytkownika z 12.12 (`docs/decyzje.md`, „Wdrażaj wszystkie 4 punkty”). Autor puszczał bramki z Definition of Done po jednej i czytał ich logi w osobnych turach. Na bramki i czekanie na nie szło 20–50% tokenów autora. `pnpm gates` puszcza je wszystkie i oddaje jedno krótkie podsumowanie. Pełne logi zostają w plikach.

```
pnpm gates [--pkgs sim,app] [--only a,b | --skip a,b] [--bez-ci | --pelne] [--out <katalog>] [--keep-dist] [--bg]
pnpm gates --wait <katalog> [--timeout <s>]
```

## Bramki, od najtańszej
| bramka | polecenie | zamek `seki-heavy` |
|---|---|---|
| `typecheck` | te same pakiety i `tsc --noEmit -p .` co `pnpm typecheck`, z pamięcią tsc (`checker-cli.ts typecheck`, niżej) | nie |
| `lint` | `eslint .` jak `pnpm lint`, z pamięcią ESLint (`checker-cli.ts lint`, niżej) | nie |
| `depcheck` (CI) | `pnpm depcheck` | nie |
| `code-health` (CI) | `pnpm exec vitest run tools/code-health` | nie |
| `test:related` | `pnpm test:related --own`: testy zmienione i te, które same importują albo czytają zmieniony plik, do 60 s zapisanego czasu. Z `--bez-ci` `pnpm test:related` (testy zależne od zmiany wobec `origin/main`, według zapisanego czasu, z testami czytającymi zmieniony katalog) | nie |
| `test:rerun` (CI) | `pnpm test:rerun <pakiety>`, tylko z `--pelne` albo `--only test:rerun` (ADR-0122 P20: pełne testy pakietów idą w CI) | tak |
| `hashes:check` (CI) | `pnpm hashes:check` | sam, tylko gdy uruchamia testy (drzewo spoza pamięci) |
| `build` (CI) | `pnpm build --outDir <out>/dist --emptyOutDir`, potem usuwa ten katalog (zasady agentów). `packages/app/dist` zostaje nietknięty, bo z niego serwuje podgląd e2e puszczone obok (G-1535). `--keep-dist` puszcza build także bez `--bez-ci`, do `packages/app/dist` jak CI, i zostawia go dla e2e autora | tak |

- Bramki idą po kolei, a porażka nie przerywa biegu, więc jeden bieg daje wynik każdej bramki. Wyjątek: `build` rusza od startu biegu obok pozostałych (`BESIDE` w `src/plan.ts`), bo nie czyta testów i pisze poza drzewo albo do `packages/app/dist`, którego żadna bramka nie czyta. Jego czekanie na zamek idzie w czasie typechecku. `hashes:check` biegnie po testach, nigdy obok nich, bo jego kopie złotych testów leżą w drzewie (lekcja 17.11 w `.claude/agents/orchestrator.md`).
- Ciężkie bramki biorą miejsce zamka przez `/home/user/bin/seki-heavy` (albo `tools/heavy.sh`, gdy kopii nie ma). Lekkie idą bez zamka, żeby nie blokowały buildów innych agentów.
- Vitest dostaje `VITEST_MAX_WORKERS=2`, chyba że zmienna jest już ustawiona. `code-health` dostaje `SEKI_CITY_CACHE=off`: żaden jego test nie czyta miasta, a jego rozgrzewanie w `globalSetup` brało 40 s w nowym drzewie.
- `--pkgs` to pakiety dla `test:rerun`. Bez tej opcji narzędzie bierze katalogi `packages/<nazwa>` i `tools/<nazwa>` z testami spośród plików zmienionych wobec `origin/main` (commity gałęzi, drzewo robocze i nowe pliki). Bez pakietów `test:rerun` jest pomijany.
- `--only` i `--skip` przyjmują nazwy bramek z tabeli, rozdzielone przecinkami.
- Bramki liczone przez CI mają w tabeli `liczy CI, lokalnie --bez-ci`, a `test:rerun` `liczy CI, lokalnie --pelne`. `--pelne` puszcza wszystko, `--only hashes:check` jedną z nich (np. gdy padła w CI i trzeba ją odtworzyć), `--only test:rerun` puszcza tylko jego.

## Pamięć bramek (pomiar 19.12)
Przy G-1092 bramki trwały 427 s: typecheck 131 s, lint 80 s, hashes:check 153 s (139 s czekania na zamek). Nowe drzewo liczyło wszystko od zera. Teraz:
- **typecheck** (`src/checkers.ts`): te same pakiety co `pnpm -r typecheck` (lista z `pnpm ls -r`), każdy swoim `tsc --noEmit -p .` z `--incremental`, plik `.tsbuildinfo` w `node_modules/.cache/seki-gates/tsc`. Najwyżej 4 naraz (`GATES_TSC_JOBS`), największe najpierw. `pnpm -r --parallel` startował 39 procesów naraz i jądro zabiło dwa (OOM w cgroupie dzielonym przez agentów). tsc sprawdza każdy plik po skrócie treści i ponownie sprawdza pliki zależne od zmienionego: błąd w niezmienionym pliku sim po zmianie w core wychodzi tak samo jak bez pamięci (próba 19.12: te same 51 błędów). Pakiet ze skryptem innym niż `tsc --noEmit -p .` idzie swoim skryptem.
- **lint**: `eslint . --cache --cache-strategy content`, plik w `node_modules/.cache/seki-gates/eslint.json`. Żadna reguła z `eslint.config.js` nie czyta innych plików (bez typów, bez `import/no-cycle`), więc wynik pliku zależy tylko od jego treści i konfiguracji; zmiana konfiguracji przelicza wszystko. Reguła międzyplikowa (np. typowana z `parserOptions.project` albo `import/*`) wymaga zdjęcia `--cache` z tej bramki.
- **Wspólna pamięć drzew** w `/tmp/seki-gates-memory` (`src/memory.ts`): drzewo bez własnej pamięci bierze ją stąd, a oddaje ją tylko po zielonym biegu. Ścieżki ESLint przenosi na swój katalog. Obca pamięć to tylko start, bo tsc i ESLint sprawdzają każdy wpis treścią pliku (test `test/memory.test.ts`: zmiana w `a` psuje niezmienione `b` w drugim drzewie). Tak samo miasto testów (`node_modules/.cache/seki-city`, plik z kluczem wszystkich wejść w nazwie).
- **hashes:check** bierze miejsce zamka sam i tylko wtedy, gdy uruchamia testy. Drzewo sprawdzone wcześniej wraca z pamięci bez czekania.
- `SEKI_CACHE=off pnpm gates` sprawdza wszystko od zera, bez pamięci tsc, ESLint i hashy. Przy podejrzeniu fałszywej zieleni porównaj oba biegi.

CI dalej puszcza `pnpm typecheck` i `pnpm lint` bez pamięci.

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
- bramki biegną po kolei, nie równolegle, bo maszynę dzieli kilku agentów, a ciężkie kroki i tak czekają na zamek (poza buildem, który rusza obok od startu);
- porażka nie przerywa biegu, bo agentowi potrzebny jest wynik każdej bramki w jednym przebiegu.

Test: `pnpm exec vitest run tools/gates` (czytniki logów, podsumowanie z limitem linii, opcje, decyzje czekania, pamięć bramek na prawdziwych tsc i ESLint w dwóch drzewach).
