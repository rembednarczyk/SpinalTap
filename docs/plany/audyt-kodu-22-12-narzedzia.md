# Audyt narzędzi, CI i testów, 22.12 (main 021e05fd027a64ab76e6c73906a0825cef956b21, tylko odczyt)

## Podsumowanie

Znalezisk S1 i S2 brak. Jest 8 znalezisk S3 i 17 drobnych (S4). Główna droga (bramki, CI pull requestów, skan glitchy, testy) liczy kody wyjścia poprawnie. Najsłabszy jest cotygodniowy `map-refresh`: od 14.11 żaden przebieg z listy nie otworzył PR-a (pięć razy dlatego, że repozytorium nie pozwala na to GitHub Actions), a od ADR-0115 brakuje mu też kroków pieczenia (przebieg 21.12 padł z tego powodu). Druga grupa to sukces zgłoszony mimo błędu: `merge:main` pisze „scalona” i kończy kodem 0, gdy scalenie się nie odbyło, a `grid:verify` pisze „bez nowych”, gdy skan albo porównanie padły. Trzecia to kasowanie bez sprawdzenia: `merge-pr` usuwa worktree gałęzi PR-a z niewypchniętą pracą, `apk-fetch` usuwa cudze katalogi, gdy dostanie wspólny katalog. Generacja mapy jest deterministyczna przy tych samych danych; niespójność wchodzi przy pobieraniu, które po błędzie zostawia źródło odświeżone w połowie. Wśród 1676 plików testów nie znalazłem `.only` ani pominięć bez powodu; sonda wykryła dwa testy silnika, które nic nie sprawdzają (N24, N25).

## Tabela

| ID | Waga | Pewność | Gdzie | Co |
|---|---|---|---|---|
| N1 | S3 | potwierdzone (logi CI, API) | .github/workflows/map-refresh.yml:151-181 | Odświeżenie mapy nie otworzyło PR-a od 14.11, gałęzie zalegają, nikt tego nie pilnuje |
| N2 | S3 | potwierdzone (log CI 21.12) | tools/map-refresh/src/steps.ts:59-60, config.ts:8, map-refresh.yml:157 | Brak pieczenia terenu i mapy; tablice pieczenia poza commitem |
| N3 | S3 | potwierdzone (gałąź z 14.12) | tools/osm-import/src/fetch.ts:114, 234-235; map-refresh/src/pipeline.ts:115-124 | Po błędzie pobierania zostaje mieszanka starych i nowych dzielnic, raport pisze „dane z repo” |
| N4 | S3 | potwierdzone sondą | tools/merge-main.sh:60-77, 104-112 | „scalona”, kod 0 i możliwy push, choć main nie wszedł |
| N5 | S3 | potwierdzone sondą (część) | tools/grid-verify/src/verify.ts:82, evaluate.ts:50 | Punkty skanu „ok” po padniętym skanie albo porównaniu |
| N6 | S3 | ślad w kodzie | tools/orkiestracja/merge-pr.sh:146, 156-177 | Kasuje niewypchnięte i niezacommitowane zmiany gałęzi PR-a |
| N7 | S3 | ślad w kodzie | tools/apk-fetch.sh:34-37 | Kasuje wszystkie starsze podkatalogi podanego katalogu, nie tylko swoje |
| N8 | S3 | ślad w kodzie | tools/merge-main.sh:54-57 | Ponowienie po padniętym kroku: „ma już origin/main”, kod 0, bez tablic, hashy i skanu |
| N9–N25 | S4 | w opisach | niżej | Drobne |

## Szczegóły

**N1. Cotygodniowe odświeżenie mapy nie daje PR-ów.** Wszystkie przebiegi z listy API od 14.11 do 21.12 skończyły się błędem albo anulowaniem. 14.11, 16.11, 23.11, 7.12 i 14.12 powód to „the repository does not let GitHub Actions open pull requests”: narzędzie policzyło mapę i wypchnęło gałąź. 30.11 przebieg przekroczył godzinę. Na origin leżą map-refresh/2026-11-16, 11-23, 12-07 i 12-14 bez PR-ów. Żaden skrypt z tools/orkiestracja nie czyta wyniku tego workflow, więc czerwień jest niewidoczna. Scenariusz: kurator sądzi, że mapa idzie za OSM, a zmiany z cotygodniowego przebiegu nie docierają do main (chyba że ktoś odświeży dane ręcznie). Poprawka: użytkownik włącza Settings > Actions > General > „Allow GitHub Actions to create and approve pull requests”, a `pnpm status` pokazuje wynik ostatniego przebiegu. Infra / Build (przełącznik: użytkownik).

**N2. `map:refresh` pomija pieczenie.** Grupa build ma tylko `osm-build` i `osm-props` (steps.ts:59-60). Od ADR-0115 B3c6d1e potrzebna kolejność to osm:build, map:bake:terrain, osm:props z map:bake do punktu stałego (tak robią merge-main.sh:83-90 i map-przelicz). Przebieg 50783935623 z 21.12 padł w osm:props: „a bridge's piece at 1070.4, 160 is not in the baked terrain: `pnpm map:bake` writes it again”. Samo dodanie kroków nie wystarczy: `WATCHED_DIRS` (config.ts:8) i `paths` w map-refresh.yml:157 nie obejmują tablic, które merge-main.sh:94 ma na liście `baked` (packages/app/src/*.generated.ts, scene-blocks, metro-ground, crowd-reach, off-tile-counts, nav-ground, actor-reach, skyline-landmarks), więc PR wszedłby bez nich. Poprawka: wspólna lista kroków i tablic z map-przelicz, użyta tu i w merge-main.sh. Infra / Build.

**N3. Pobieranie OSM zostawia źródło odświeżone w połowie.** fetch.ts zapisuje data/osm/<dzielnica>.json w pętli, dzielnica po dzielnicy (114), tak samo teren (234-235). Gdy połączenie zerwie się na trzeciej dzielnicy, dwie pierwsze są już nowe. map-refresh oznacza źródło jako nieświeże i pisze, że jego dane są „z repo” (pipeline.ts:115-124), po czym buduje mapę z mieszanki. Gałąź map-refresh/2026-12-14, z raportem „nieświeże: osm”, ma zmieniony data/osm/krakowskie.json (205 linii) i nowy data/osm/sources.json. Budynek albo ulica na styku dzielnic może wejść w dwóch wersjach. Poprawka: zapis do katalogu tymczasowego i podmiana po całym pobraniu, albo przywrócenie plików źródła z gita po błędzie. Infra / Build.

**N4. `merge:main` zgłasza scalenie, którego nie było.** Gdy `git merge` odmawia bez konfliktu w plikach (nieśledzony plik, który main dodaje; kontrola w l. 46 ma `--untracked-files=no`), lista konfliktów jest pusta, skrypt idzie dalej, a błąd gita ginie w /dev/null (l. 60). Sonda na repozytorium tymczasowym (sondy/n-merge-main.sh): „merge:main: feat scalona z origin/main a80d36b”, kod 0, main nie jest przodkiem HEAD. Z `--push` wypycha stan bez main, po pełnym przeliczeniu i skanie. handoff.sh:108-111 obsługuje ten przypadek poprawnie (kod 3). Próba obalenia: zwykły konflikt i czyste scalenie działają, warunek dotyczy tylko odmowy gita. Poprawka: pusta lista konfliktów po nieudanym scaleniu kończy błędem z treścią od gita. Infra / Build.

**N5. `grid:verify` daje „ok” po padniętym skanie.** `scan()` w verify.ts nie sprawdza kodu ani Vitesta, ani `scan:diff` (l. 82). Sonda: `scan-diff.ts nosuchref report` kończy kodem 1 z pustym stdout, a `splitNewPlaces("", …)` zwraca pusty wynik, czyli `ok: true`. Wystarczy literówka w polu `baza` albo brak origin/main. Dwa dalsze ślady w kodzie: stary reports/glitch-scan.json z poprzedniego przebiegu jest przyjmowany, gdy skan padnie przed zapisem, a wzorzec `/^\s+\+ /` (evaluate.ts:50) pomija linie `^`, czyli klucze, które urosły, choć dokumentacja mówi o nowych i większych. Poprawka: sprawdzić oba kody, usunąć raport przed skanem, liczyć też `^`. Infra / Build.

**N6. `merge-pr` kasuje niewypchniętą pracę na gałęzi PR-a.** Kontrola „HEAD zawarty w scalonym i bez zmian” działa tylko dla worktree stojącego na innej gałęzi (l. 159-165). Gdy worktree stoi na gałęzi PR-a, idzie od razu `worktree unlock`, `worktree remove --force` i `branch -D` (171-176). Lokalna gałąź PR-a (146) i gałąź `worktree-<nazwa>` (169-170) są kasowane bez porównania z head. Scenariusz: agent dostał uwagi, ma lokalny commit bez pusha albo otwarte zmiany, orkiestrator scala zielony PR, poprawki znikają (commity zostają tylko w reflogu, zmiany nie). Lista wstrzymanych chroni jedynie PR-y zgłoszone jako wstrzymane. Nagłówek skryptu opisuje takie usuwanie jako zamierzone, więc to luka w projekcie. Poprawka: ta sama kontrola dla każdej gałęzi, przy niezgodności ostrzeżenie i pozostawienie. Infra / Build.

**N7. `apk-fetch` czyści cudze katalogi.** Po pobraniu `ls -1dt "$root"/*/ | tail -n +N | rm -rf` usuwa wszystko poza najnowszymi podkatalogami, bez sprawdzenia nazwy. Pomoc i docs/agenci-kroki/narzedzia.md:316 mówią „do katalogu sesji”; kto poda scratchpad, traci worktree i raporty innych agentów. Instrukcja orkiestratora używa osobnego `<scratchpad>/apk-dl`, więc dziś działa bezpiecznie. Poprawka: usuwać tylko katalogi o nazwie ze skrótu sha. Infra / Build.

**N8. Ponowione `merge:main` pomija kontrole.** Bez konfliktu scalenie commituje się w l. 60. Gdy potem padnie skan albo hashe:check, a tablice się nie zmieniły (drzewo czyste), drugie uruchomienie kończy w l. 54-57: „ma już origin/main”, kod 0, bez przeliczenia i bez skanu. Przy brudnym drzewie zatrzymuje się kodem 2, co jest poprawne. CI wyłapie czerwony skan, stąd S3, nie wyżej. Poprawka: `merge --no-commit` i commit dopiero po kontrolach, albo znacznik nieukończonego scalenia. Infra / Build.

### Drobne (S4)

- **N9** (ślad potwierdzony logiem) tools/osm-import/src/fetch.ts:44-52: `get()` ponawia tylko odpowiedzi HTTP, zerwane połączenie rzuca od razu; 21.12 przepadło 1605 s pobierania, 14.12 podobnie (limit czasu nagłówków). orto i nmpt mają ponowienie. Poprawka: try/catch w pętli prób. Infra.
- **N10** (ślad) fetch.ts:59-66: każda odpowiedź 200 trafia do pamięci i manifestu przed odczytem, więc błąd usługi w XML zostaje w pamięci do `--refresh`. Poprawka: sprawdzić treść przed zapisem. Infra.
- **N11** (ślad) tools/gugik/src/fetch.ts:62-65: przerwany unzip zostawia niepusty katalog, który następny przebieg przyjmuje; `--refresh` rozpakowuje na stare pliki, więc budynki usunięte w źródle zostają lokalnie, a w CI nie. Poprawka: rozpakowanie obok i zamiana katalogu. Infra.
- **N12** (prawdopodobne) tools/orkiestracja/ci-wait.sh:93-122, merge-pr.sh:82-94: „zielone” znaczy, że wszystkie istniejące check-runy są zakończone. W chwili po „What changed”, zanim powstaną zadania z `needs`, możliwe jest „zielone 1/1”. Nie widziałem takiego przypadku. Poprawka: wymagać znanych nazw zadań. Infra.
- **N13** (ślad) tools/orkiestracja/main-check.sh:67-75, 80, 103, 123-124: commit, który tylko usuwa pliki, daje „pominięto”; wynik bez testów daje „zielone (0 plików testów)”; wspólny worktree bez blokady, więc dwa przebiegi przestawiają go sobie nawzajem. Poprawka: flock, a usunięcia i 0 testów opisane wprost. Infra.
- **N14** (ślad) handoff.sh:141-144: po błędzie map:przelicz scalenie jest już zacommitowane, więc ponowienie wypycha mapę z main bez przeliczenia. L. 124: konflikt „zmieniony i usunięty” wywraca `checkout --theirs` bez komunikatu. Poprawka: znacznik nieprzeliczonej mapy, obsługa jak w merge-main.sh:67. Infra.
- **N15** (ślad) refresh-board.py:257-267: `confirm` zapisuje wszystkie batche jako wysłane i kasuje plan już po pierwszym, choć podpowiedź mówi „po każdym udanym: confirm”; reszta tablicy zostaje stara. L. 159-163: błąd status.sh albo gh jest pomijany i paczka PR-ów robi się pusta. Poprawka: potwierdzanie numeru batcha, sprawdzenie kodów. Infra.
- **N16** (ślad) night.sh:46-52: brak znacznika końca (np. po ręcznej edycji) ucina plik stanu od bloku do końca. Poprawka: ciąć tylko przy obu znacznikach. Infra.
- **N17** (ślad) tools/test-related/src/related.ts:47-70: pliki nieśledzone nie wchodzą do zmian, literówka w ścieżce daje „no test near” i kod 0, `--max` bez liczby daje NaN. Poprawka: `git status --porcelain`, błąd dla nieistniejącej ścieżki. Infra.
- **N18** (ślad) tools/ci-scope/src/scope.ts:67-69: PR zmieniający tylko tools/e2e.sh, merge-main.sh, bake-fixpoint.sh albo .claude/settings.json nie uruchamia testów, choć czytają je czekaj/test/dist.test.ts:60, osm-import/test/table-inputs.test.ts:137, kontekst/test/hook.test.ts:81. Regresja wychodzi dopiero na main. Poprawka: wpisy w `READ_BY`. Infra.
- **N19** (ślad) ci.yml:240-243: `mapfile < <(node …)` gubi kod node, a pusta lista z `--passWithNoTests` przechodzi; tools/test-time/src/compare.ts:18-19 kończy kodem 0 także przy braku artefaktów. Poprawka: przypisanie do zmiennej przed mapfile. Infra.
- **N20** (ślad) tools/hashes/src/check.ts:129-164: plik złotego hasha z samymi pominiętymi testami daje „wszystkie skróty zgodne”. Poprawka: wymagać choć jednego zaliczonego testu na plik. Infra.
- **N21** (ślad) tools/glitch-scan/src/scan-tiles-cli.ts:88-94: po skanie, który padł przed zapisem, `--changed` łączy klucze ze starym raportem (kod wyjścia zostaje czerwony). merge-main.sh:99 pisze log pod stałą nazwą w /tmp, wspólną dla wszystkich worktree. Poprawka: usunąć raport przed skanem, mktemp na log. Infra.
- **N22** (ślad) tools/rejestry/rej.py:58: zapis wprost do pliku, bez blokady; przerwanie zostawia ucięty rejestr, dwa procesy gubią wpis. Poprawka: plik tymczasowy i zamiana, flock. Infra.
- **N23** (prawdopodobne) e2e/npr-perf.spec.ts:41-46: budżet ma tylko górne progi, więc pusta klatka z 0 wywołań rysowania przechodzi; dolny próg ma tylko models.spec (po G-495). Poprawka: `drawCalls > 0`. QA.
- **N24** (potwierdzone mutacją) packages/engine/test/building-parts-plan.test.ts:62-70: test poprawki G-049 (reklama nie zwisa na budynek pod spodem) niczego nie sprawdza. Dla `use: "historic"` nie powstaje żaden wierzchołek przy wszystkich 32 wyglądach, więc asercja w pętli się nie wykonuje. Po cofnięciu poprawki w sign-plan.ts:151 (`tall = f.b.height`) test nadal przechodzi. Poprawka: typ budynku, który dostaje reklamy, i warunek, że choć jedna powstała. Rendering / QA.
- **N25** (potwierdzone sondą) packages/engine/test/signage.test.ts:80-89: porównuje neony z hologramami miasta, których jest zero (inny test tego pliku wymaga właśnie zera), więc zawsze przechodzi. Poprawka: użyć dawnego rynku, jak w teście obok. tools/czekaj/test/e2e.test.ts:28 ma asercję zawsze prawdziwą (sekundy ≥ 0). Rendering, Infra.

Znane, nie liczone: G-1865, G-1871, G-1872; luki test:related G-1312, G-1346, G-1347, G-1357, G-1402, G-1576, G-1577, G-1650; backlog:66 (bramka czasu nowych plików) i backlog:67 (pierwszy map:bake z nowym wejściem metra).

Poza zakresem: nic.

## Sondy

Wszystkie w sondy/, na własnym worktree albo repozytorium tymczasowym (usunięte po pracy).

- n-merge-main.sh: nieśledzony plik blokuje scalenie, wynik jak w N4.
- `scan-diff` z nieistniejącym refem i `splitNewPlaces("")`: wynik jak w N5. Pełnego `grid:verify` nie uruchamiałem.
- `requireAssertions` w Vitest na 211 szybkich plikach, w których statycznie widać testy z asercjami tylko w pętlach (1691 testów i 2 kontrolne). Bez wykonanej asercji kończy się 5 testów. Dwa z nich (tools/code-health god-objects, tools/rooms locations) są puste, bo listy zaległości zeszły do zera, co jest poprawne. dressing.test.ts:100 też jest poprawny: pusty wynik oznacza brak ozdób na dachu. Zostają N24 i N25. Pierwszy przebieg, z flagą w wierszu poleceń, był nieważny: flaga nie dociera do projektów Vitesta, co wykazał test kontrolny.
- Mutacja sign-plan.ts:151 dla N24: 2 pliki, 8 testów, wszystkie zielone.
- 38 wolniejszych plików z tej listy (od 4 s, np. baked-terrain, police-chase, import-over-ring) sonda pominęła.
- API GitHuba, tylko odczyt: lista przebiegów map-refresh, logi 14.12 i 21.12, zawartość gałęzi z 14.12.

## Przejrzane

- .github/workflows: ci.yml, map-refresh.yml, android.yml; konfiguracje: playwright, vitest, eslint, dependency-cruiser, package.json, .claude/settings.json.
- tools/*.sh (heavy, merge-main, bake-fixpoint, e2e, apk-fetch, topo-review), build-artifact.mjs, shrink_glb.py.
- tools/orkiestracja: common, merge-pr, ci-wait, guard-hook, after-merge, abandoned, handoff, registry-commit, main-check, round, night, state, status, refresh-board.py.
- tools: gates, test-related, hashes, seki-cache, test-time (bez części times.ts), rejestry (rej, numery), ci-scope, map-refresh, map-przelicz, wt-start, sonda, czekaj, test-rerun, pr-prep, grid-verify, code-health, session-mode.
- tools/dowod: mutate, outcome, runs, copies, auto, users; tools/glitch-scan: klucze, porównanie, baza, kafle, pamięć kafli; tools/shots: checkout, compare, shots-cache.
- tools/osm-import: fetch, fetch-manifest, build, table-write, tables-check, tile-files, table-inputs, read-trace, osm, load; tools/gugik: fetch, nmpt-fetch, extract; tools/orto: fetch, http, build.
- Testy: skrypt statyczny po wszystkich 1676 plikach (9575 testów): brak asercji, asercje tylko w pętlach albo warunkach, .only, pominięcia. Obejrzane ręcznie: kandydaci z tej listy, smoke.spec.ts i npr-perf.spec.ts w części.

## Nie przejrzane

- Wypieki .py: przeczytany w całości tylko shrink_glb.py, w fragmentach city_street, city_vehicles i city_kit_gltf (`kept_models`), reszta tylko grepem po losowości i połkniętych wyjątkach; tools/blender, tools/garments, tools/textures.
- Generatory tablic w tools/osm-import (drogi, budynki, rekwizyty, woda) poza wczytywaniem i zapisem: szukałem w nich tylko losowości, czasu i sortowania zależnego od locale.
- Reguły skanu glitchy (co jest glitchem), reszta tools/dowod, orto/diff, tools/narzedzia, kontekst, mapa, animations, mesh-tools, changelog.
- Specy e2e poza smoke i npr-perf; treść większości testów pakietów (sprawdzona tylko skryptem).
- Skryptów orkiestracji, bramek, e2e i pełnego importu mapy nie uruchamiałem.
