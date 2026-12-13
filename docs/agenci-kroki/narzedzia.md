# Narzędzia agentów: ściąga

Plik generowany przez `pnpm narzedzia --zapisz` (ADR-0122 P11), nie edytuj ręcznie: test `tools/code-health/test/narzedzia.test.ts`
sprawdza, że jest aktualny i że każde narzędzie odpowiada na `--help`.

Zanim otworzysz źródło narzędzia: `pnpm narzedzia` (lista z opisem w jednej linii), `pnpm narzedzia <nazwa>` albo
`pnpm <nazwa> --help` (składnia, wejście, wyjście, kody wyjścia). Wpis rejestru: `python3 -I tools/rejestry/rej.py show G-NNN`;
sekcja ADR-u: `pnpm adr <numer> <etap|nagłówek>`. Nowy skrypt w `package.json` dostaje `--help` w tym formacie
(pierwsza linia: co robi; `Użycie:`, `Wejście:`, `Wyjście:`, `Kody:`; 5–15 linii) albo powód w `tools/narzedzia/src/lista.ts`.

Bez pomocy (skrypty gry, bake i import mapy): `dev`, `build`, `preview`, `typecheck`, `lint`, `depcheck`, `test`, `test:coverage`, `test:e2e`, `e2e`, `ci`, `artifact`, `osm:fetch`, `osm:build`, `osm:preview`, `osm:props`, `osm:hydrants`, `osm:entrances`, `osm:trees`, `gugik:fetch`, `gugik:extract`, `gugik:roads`, `gugik:report`, `gugik:nmpt`, `rooms:write`, `map:bake:terrain`, `map:bake`, `scan:update`.

## Lista

- `pnpm tables:check`: Porównuje tablice mapy wygenerowane w pamięci z zapisanymi w repo, bajt w bajt (ADR-0083).
- `pnpm changelog`: Zwija wpisy changelog.d/ do CHANGELOG.md („Nieopublikowane”, według daty) i usuwa zwinięte pliki.
- `pnpm scan:diff`: Klucze skanu glitchy, które doszły i odeszły od strony A do B, rodzaj po rodzaju.
- `pnpm scan:walk-coverage`: Pokrycie sześciu starszych kontroli kroków przez walk-blocked (walk-coverage.ts).
- `pnpm shots:compare`: Zrzuty przed i po zmianie obok siebie, z liczbami (ADR-0054): build i e2e/glitch-shots.spec.ts dla dwóch refów.
- `pnpm shots:palette`: Podział 60-30-10 zrzutów: baza, światło motywowane, akcenty (docs/zasady-lokacji.md §13).
- `pnpm bench:ab`: Pomiar A/B czasu dwóch refów w parach (ADR-0046): test Vitest albo dowolne polecenie.
- `pnpm bench:memo`: Mikrobenchmarki gorących pamięci treści, HEAD wobec refu (ADR-0122 P7), przypadki w memo-cases.ts.
- `pnpm test:rerun`: Testy jednostkowe na obciążonej maszynie: pliki padłe tylko na limitach czasu biegną jeszcze raz same.
- `pnpm test:related`: Testy blisko zmiany przed commitem: pliki testów w zasięgu importów zmienionych plików (decyzja 30.11).
- `pnpm test-time:refresh`: Odświeża zapisane czasy plików testów do podziału shardów CI (ADR-0109) z artefaktów przebiegów main.
- `pnpm orto:diff`: Dwie wersje mapy do przeglądu kuratora topografii, offline i bez builda: nawierzchnia, teren, pokłady.
- `pnpm orto:widths`: Szerokości jezdni zmierzone na ortofotomapie, zapisane jako tablica ortho-widths.generated.ts (ADR-0080).
- `pnpm pr:prep`: Gałąź sprawdzona przed scaleniem PR-a samym gitem: sha, czysty merge z main, konflikty, wspólne pliki.
- `pnpm merge:main`: Scala origin/main do bieżącej gałęzi i przelicza tablice mapy jednym poleceniem.
- `pnpm topo:review`: Pakiet do przeglądu kuratora topografii: porównanie gałęzi z bazą jednym poleceniem, nic nie zmienia w repo.
- `pnpm apk:fetch`: Pobiera APK z artefaktu CI do katalogu sesji i sprząta stare paczki.
- `pnpm hashes:check`: Oczekiwane wartości złotych testów przeliczone po scaleniu main (CUT_BEFORE, map-ground-golden, determinism).
- `pnpm grid:verify`: Lista kontrolna nowej siatki chunków mapy od początku do końca (umiejętność nowa-siatka).
- `pnpm map:refresh`: Miasto odświeżone z danych jednym deterministycznym poleceniem: pobranie, wyciągi, tablice, skan, hashe.
- `pnpm bundle:size`: Paczka JS gry według obszarów źródeł, zminifikowana i gzip (ADR-0114 E0).
- `pnpm reach:equal`: Czy gra per chunk jest bit w bit taka jak w refie (przegląd kroku ADR-0115): ta sama sonda na HEAD i refie.
- `pnpm ring:edge`: Odczyty danych mapy przez renderer wokół rysowanych chunków trafiają tylko w kafle pierścienia CONTENT_REACH.
- `pnpm tiles:measure`: Co start w każdym punkcie trzyma z kafli mapy Lublina i ile to kosztuje (ADR-0115), drzewo albo ref→HEAD.
- `pnpm lublin:pomiary`: Pomiary kroku Lublina HEAD wobec refu jednym poleceniem (ADR-0122 P1): reach, ring, tiles, sterta, skan.
- `pnpm mapa:index`: Indeks _index.md każdego klastra Mapy systemu (ADR-0121 (d)): linia na kartę i pliki, które karty cytują.
- `pnpm rej:index`: Rejestry glitchy, topografii i backlogu: indeks, odczyt wpisu, zapisy jednym poleceniem.
- `pnpm gates`: Bramki Definition of Done jednym poleceniem: typecheck, lint, depcheck, code-health, testy, hashe, build.
- `pnpm kontekst`: Sonda kontekstu agenta (ADR-0121 (e)): zwięzły raport z transkryptu agenta tej sesji.
- `pnpm oddaj`: Oddanie pracy agenta do PR-a (ADR-0122 P5), dla orkiestratora po raporcie agenta.
- `pnpm scal`: Scalenie zweryfikowanego PR-a squashem i sprzątanie worktree agentów (ADR-0122 P5), dla orkiestratora.
- `pnpm car:probe`: Sondy fizyki auta (rodziny przypadków) na bieżącym drzewie i refie, z werdyktem REGRESJA (ADR-0122 P2).
- `pnpm mutate`: Mutacje z listy, każda na czystej kopii commita we własnym worktree, i ich testy (ADR-0122 P3).
- `pnpm dowod`: Dowód testu: testy na kopii commita ze zmianą, potem z plikami --files z bazy, werdykt (ADR-0122 P4).
- `pnpm adr`: Sama sekcja ADR-u albo spis jego nagłówków, z numerami linii źródła (zamiast czytania całego pliku).
- `pnpm narzedzia`: Narzędzia agentów z package.json: lista z opisem, pełna pomoc jednego, ściąga w docs.

## pnpm tables:check

```text
Porównuje tablice mapy wygenerowane w pamięci z zapisanymi w repo, bajt w bajt (ADR-0083).
Użycie: pnpm tables:check [--trace build=<plik> --trace props=<plik>]
Wejście: dane importu i generatory osm:build, osm:props (--check); z --trace listy plików czytanych
  przez generatory w jobie CI „Map tables” (read-trace.ts).
Wyjście: jedna linia zgody albo opis różnic i polecenie do uruchomienia (stderr); z --trace:
  wejścia spoza table-inputs.ts i pliki, których zmiana nie uruchamia joba.
Kody: 0 zgodne, 1 różnice albo brakujące wejścia.
```

## pnpm changelog

```text
Zwija wpisy changelog.d/ do CHANGELOG.md („Nieopublikowane”, według daty) i usuwa zwinięte pliki.
Użycie: pnpm changelog
Wejście: changelog.d/RRRR-MM-DD-<opis>.md (pierwsza linia to wpis), CHANGELOG.md; bez argumentów.
Wyjście: CHANGELOG.md z nowymi punktami, pliki changelog.d usunięte, linia „changelog: folded N entries”.
  Agent tego nie woła: dopisuje plik w changelog.d (changelog.d/README.md), zwija wydanie.
Kody: 0 gotowe (także bez wpisów), 1 błąd odczytu albo zapisu.
```

## pnpm scan:diff

```text
Klucze skanu glitchy, które doszły i odeszły od strony A do B, rodzaj po rodzaju.
Użycie: pnpm scan:diff <A> <B> [--fail-on-new]   np. pnpm scan:diff origin/main report
Wejście: strona to ref gita (baza skanu w commicie), „.” (baza w drzewie roboczym) albo
  report[:plik] (klucze ostatniego przebiegu skanu, domyślnie reports/glitch-scan.json).
Wyjście: liczby i klucze dodane oraz usunięte na rodzaj; ref sprzed kluczy daje same liczby.
Kody: 0 gotowe, 1 nowe klucze z --fail-on-new albo brak bazy strony, 2 zły argument.
```

## pnpm scan:walk-coverage

```text
Pokrycie sześciu starszych kontroli kroków przez walk-blocked (walk-coverage.ts).
Użycie: pnpm scan:walk-coverage [report]
Wejście: baza skanu tools/glitch-scan/test/baseline, z report ostatni przebieg (reports/glitch-scan.json).
Wyjście: linie pokrycia na kontrolę (stdout).
Kody: 0 gotowe, 1 brak raportu skanu.
```

## pnpm shots:compare

```text
Zrzuty przed i po zmianie obok siebie, z liczbami (ADR-0054): build i e2e/glitch-shots.spec.ts dla dwóch refów.
Użycie: pnpm shots:compare <ref-przed> <ref-po> <spots.json> [--hour 13 | --night] [--out <dir>] [--work <dir>] [--port <n>] [--no-cache]
Wejście: spots.json to lista GLITCH_SPOTS [[nazwa, x, z, yaw, pitch, y?]]; HEAD to bieżące drzewo ze zmianami,
  inny ref idzie do worktree w --work; SHOT_MODELS i SHOT_WEATHER przechodzą do specu.
Wyjście: linia na miejsce; w --out before/, after/, pair/<nazwa>.png, grid.png, report.json i logi;
  zrzuty refu z commita wracają z <work>/cache.
Kody: 0 gotowe, 1 ref nie zbudował się albo nie zrobił zrzutów, miejsce bez pary, 2 zły argument.
```

## pnpm shots:palette

```text
Podział 60-30-10 zrzutów: baza, światło motywowane, akcenty (docs/zasady-lokacji.md §13).
Użycie: pnpm shots:palette <zrzut.png>...
Wejście: PNG samego kanwasu bez HUD, np. z e2e/glitch-shots.spec.ts.
Wyjście: linia na zrzut: udziały w % i grupy poza pasmem („POZA: …”) albo „zgodne”.
Kody: 0 wszystkie zgodne, 1 zrzut łamie regułę, 2 brak argumentów.
```

## pnpm bench:ab

```text
Pomiar A/B czasu dwóch refów w parach (ADR-0046): test Vitest albo dowolne polecenie.
Użycie: pnpm bench:ab <ref-A> <ref-B> (--vitest <plik> --name "<część nazwy testu>" | -- <polecenie…>)
  [--pairs 12] [--max-load 4] [--max-wait 1800] [--before-each "<shell>"] [--work <dir>] [--out <plik.json>]
Wejście: HEAD to bieżące drzewo, inny ref idzie do worktree w --work (usuwany na końcu); para startuje
  przy obciążeniu 1 min poniżej --max-load, kolejność w parach naprzemienna.
Wyjście: jedna linia z medianą zmiany B/A - 1 na parę; wszystkie pary w --out (domyślnie <work>/bench-ab.json).
Kody: 0 gotowe, 1 nieudany przebieg, 2 zły argument.
```

## pnpm bench:memo

```text
Mikrobenchmarki gorących pamięci treści, HEAD wobec refu (ADR-0122 P7), przypadki w memo-cases.ts.
Użycie: pnpm bench:memo --ref <ref> --out <dir> [--calls 2000000] [--runs 5] [--rounds 2] [--floor 30]
  [--max-load 4] [--max-wait 1800] [--work <dir>]   (--ref HEAD: kalibracja progu na tym samym drzewie)
Wejście: HEAD to bieżące drzewo, ref idzie do worktree w --work; rundy naprzemienne HEAD/ref, jeden Vitest na rundę.
Wyjście: tabela przypadków (zmiana flagowana ponad max(--floor, szum rund)); <out>/bench-memo.json i bench-memo.txt.
Kody: 0 gotowe, 1 nieudany przebieg, 2 zły argument (--rounds co najmniej 2).
```

## pnpm test:rerun

```text
Testy jednostkowe na obciążonej maszynie: pliki padłe tylko na limitach czasu biegną jeszcze raz same.
Użycie: pnpm test:rerun <pakiet | ścieżka | filtr>... [-- <opcje vitest>]   np. pnpm test:rerun sim app
Wejście: nazwa pakietu z packages/ albo tools/, ścieżka testu albo filtr Vitest; VITEST_MAX_WORKERS ogranicza workery.
Wyjście: krótkie podsumowanie (asercje osobno); wyjście Vitest w --log-dir (domyślnie reports/test-rerun).
Kody: 0 nic nie pada po powtórce, 1 asercja, błąd, limit czasu także w powtórce, 2 brak celów.
```

## pnpm test:related

```text
Testy blisko zmiany przed commitem: pliki testów w zasięgu importów zmienionych plików (decyzja 30.11).
Użycie: pnpm test:related [<plik>...] [--list] [--depth 3] [--hub 20] [--max 40] [-- <opcje vitest>]
Wejście: bez plików zmiana wobec origin/main i drzewa roboczego (git diff --name-only); graf importów
  do --depth kroków z pominięciem hubów, dalecy zależni z data/far.json, najbliższe najpierw, do --max.
Wyjście: lista wybranych testów, potem vitest run na nich (--list: tylko lista).
Kody: 0 testy zielone albo nic do uruchomienia, inny kod Vitest przy czerwieni.
```

## pnpm test-time:refresh

```text
Odświeża zapisane czasy plików testów do podziału shardów CI (ADR-0109) z artefaktów przebiegów main.
Użycie: pnpm test-time:refresh [--runs 5] [--dir <katalog pobrań>] [--from <katalog>] [--repo owner/nazwa]
Wejście: artefakty unit-times-* najnowszych przebiegów main przez gh (albo pobrane wcześniej w --from,
  katalogi <n>-<id>-<sha>).
Wyjście: tools/test-time/data/file-times.json (mediana na plik); podział shardów każdego przebiegu.
Kody: 0 gotowe, 1 brak przebiegów z czasami albo błąd gh.
```

## pnpm orto:diff

```text
Dwie wersje mapy do przeglądu kuratora topografii, offline i bez builda: nawierzchnia, teren, pokłady.
Użycie: pnpm orto:diff <ref-A> <ref-B> [--cell <id>] [--box x0,z0,x1,z1] [--out PLIK] [--work DIR]
Wejście: mapa każdego refu z jego źródeł (tablice importu, teren gry, pokłady); HEAD to bieżące drzewo
  ze zmianami; rastry pokrycia z data/orto tego checkoutu (dzielnica bez rastra liczona jako none).
Wyjście: krótki tekst różnic; cały wynik jako JSON do --out.
Kody: 0 gotowe, 1 błąd odczytu refu, 2 zły argument.
```

## pnpm orto:widths

```text
Szerokości jezdni zmierzone na ortofotomapie, zapisane jako tablica ortho-widths.generated.ts (ADR-0080).
Użycie: pnpm orto:widths [--check] [--list]
Wejście: zapisane wyciągi OSM, data/orto/*.cover.png i obraz z pamięci podręcznej narzędzia orto; offline.
Wyjście: tools/osm-import/src/ortho-widths.generated.ts; --check tylko porównuje, --list drukuje każdą drogę.
Kody: 0 gotowe albo tablica zgodna, 1 tablica różni się od danych (--check).
```

## pnpm pr:prep

```text
Gałąź sprawdzona przed scaleniem PR-a samym gitem: sha, czysty merge z main, konflikty, wspólne pliki.
Użycie: pnpm pr:prep <gałąź> [--no-fetch] [--prefix <p>] [--out PLIK]
Wejście: origin po git fetch --prune (bez --no-fetch); inne otwarte gałęzie z tym samym prefiksem.
Wyjście: jedna linia (pełny sha, merge czysty albo pliki w konflikcie, wspólne pliki, złote hashe
  i pliki generowane do ponownego CI); szczegóły JSON w --out (domyślnie reports/pr-prep-<gałąź>.json).
Kody: 0 gotowe, 1 błąd gita, 2 zły argument.
```

## pnpm merge:main

```text
Scala origin/main do bieżącej gałęzi i przelicza tablice mapy jednym poleceniem.
Użycie: pnpm merge:main [--push]
Wejście: bieżąca gałąź robocza (nie main); konflikt tylko w *.generated.ts i kaflach mapy bierze wersję main,
  konflikt w innym pliku przerywa scalanie i wypisuje pliki.
Wyjście: tablice przeliczone (osm:build, map:bake:terrain, osm:props, map:bake do punktu stałego), hashes:check
  i test skanu glitchy, commit scalenia z podsumowaniem; --push wypycha gałąź. Ciężkie kroki przez heavy.sh.
Kody: 0 scalone, 1 krok padł (konflikt, przeliczenie, hashe, skan), 2 zły argument albo gałąź.
```

## pnpm topo:review

```text
Pakiet do przeglądu kuratora topografii: porównanie gałęzi z bazą jednym poleceniem, nic nie zmienia w repo.
Użycie: pnpm topo:review [--base REF] [--out DIR] [--no-hashes]
Wejście: worktree gałęzi zmiany; baza domyślnie merge-base z origin/main.
Wyjście: DIR/topo-review.md: zmienione pliki mapy, orto:diff BASE HEAD (z JSON), scan:diff BASE .,
  hashes:check (bez --no-hashes) i lista kontrolna kuratora. Ciężkie kroki przez heavy.sh.
Kody: 0 pakiet zapisany, 2 zły argument.
```

## pnpm apk:fetch

```text
Pobiera APK z artefaktu CI do katalogu sesji i sprząta stare paczki.
Użycie: pnpm apk:fetch <download_url> <sha> <katalog> [--keep N]
Wejście: krótko ważny link do artefaktu seki-senshi-apk (workflow android.yml), sha szesnastkowy.
Wyjście: plik w <katalog>/<sha7>/, zostaje N najnowszych paczek (domyślnie 2); drukuje ścieżkę APK.
Kody: 0 pobrane, 1 brak pliku .apk w artefakcie albo błąd pobierania, 2 zły argument.
```

## pnpm hashes:check

```text
Oczekiwane wartości złotych testów przeliczone po scaleniu main (CUT_BEFORE, map-ground-golden, determinism).
Użycie: pnpm hashes:check [--write [--bare]] [--out PLIK]
Wejście: pliki złotych testów, każdy uruchomiony raz jako kopia z miękkimi expect (testy bez zmian).
Wyjście: na porażkę liczby (cięcia, siatki, wierzchołki) te same albo nie i nowy hash; --write wpisuje
  hash tylko przy tych samych liczbach (--bare także bez liczb); determinism i grunt nigdy (ręcznie).
Kody: 0 nic nie pada (po zapisie), 1 inaczej.
```

## pnpm grid:verify

```text
Lista kontrolna nowej siatki chunków mapy od początku do końca (umiejętność nowa-siatka).
Użycie: pnpm grid:verify <nazwa> [--full] [--start | --stop]
Wejście: deklaracja docs/siatki/<nazwa>.json; --full uruchamia też wolne bramki; --start uzbraja hook Stop
  (.claude/grid-active), --stop rozbraja, gdy każdy punkt rozstrzygnięty.
Wyjście: reports/grid-<nazwa>.json i podsumowanie reports/grid-<nazwa>.md.
Kody: 0 każdy punkt rozstrzygnięty, 1 zostały nierozstrzygnięte, 2 zły argument albo brak deklaracji.
```

## pnpm map:refresh

```text
Miasto odświeżone z danych jednym deterministycznym poleceniem: pobranie, wyciągi, tablice, skan, hashe.
Użycie: pnpm map:refresh [--offline] [--sources=osm,gugik,orto] [--from-cache] [--skip=<krok|grupa>,…] [--twice]
Wejście: źródła z sieci (bez --offline) albo pamięć podręczna; ciężkie, przez seki-heavy.
Wyjście: reports/map-refresh.md i .json: różnice i werdykt.
Kody: 0 raport bez przeglądu, 2 raport do kuratora (także stare źródło), 3 HTTP 429, 1 albo inny błąd narzędzia.
```

## pnpm bundle:size

```text
Paczka JS gry według obszarów źródeł, zminifikowana i gzip (ADR-0114 E0).
Użycie: pnpm bundle:size [--dist <katalog z assets/*.js i .map>] [--out <raport.json>] [--keep]
Wejście: bez --dist vite build --sourcemap do katalogu tymczasowego (ciężkie, przez seki-heavy;
  --keep go zostawia); z --dist gotowy build ze źródłami map obok plików JS.
Wyjście: linia na obszar i suma sim; --out ten sam wynik jako JSON.
Kody: 0 gotowe, 1 błąd builda albo odczytu.
```

## pnpm reach:equal

```text
Czy gra per chunk jest bit w bit taka jak w refie (przegląd kroku ADR-0115): ta sama sonda na HEAD i refie.
Użycie: pnpm reach:equal <ref> [--points START,QUAY,x:z] [--steps 900] [--cell 7.3] [--work <dir>] [--out <plik>] [--no-cache]
Wejście: HEAD to bieżące drzewo ze zmianami, ref idzie do worktree w --work (usuwany); wynik refu
  z commita (i czystego HEAD) wraca z <work>/cache.
Wyjście: „reach:equal: równe (…)” albo różnice (gdzie, czytnik, pierwszy różny element); JSON do --out.
Kody: 0 równe, 1 różnice, 2 zły argument albo błąd sondy.
```

## pnpm ring:edge

```text
Odczyty danych mapy przez renderer wokół rysowanych chunków trafiają tylko w kafle pierścienia CONTENT_REACH.
Użycie: pnpm ring:edge [<ref>] [--step 10] [--points START,QUAY,x:z] [--reach 150,200] [--out <plik>]
Wejście: siatka co --step m i nazwane punkty; z refem wiersze refu (git show) i zmiana pierścienia;
  --reach dodaje czytniki o tych zasięgach (tylko raport).
Wyjście: czytniki z zasięgami, liczba chybionych odczytów (0 oczekiwane), każdy chybiony i margines; --out JSON.
Kody: 0 brak chybień, 1 czytnik drzewa chybia, 2 zły argument.
```

## pnpm tiles:measure

```text
Co start w każdym punkcie trzyma z kafli mapy Lublina i ile to kosztuje (ADR-0115), drzewo albo ref→HEAD.
Użycie: pnpm tiles:measure [--points START,QUAY,x:z] [--ref <ref>] [--steps 60] [--work <dir>] [--out <plik.json>]
Wejście: sonda tiles-probe.ts w Vitest na bieżącym drzewie, z --ref także w worktree refu w --work (usuwany).
Wyjście: krótka tabela i uwagi; pełne dane (id kafli, pierwsze odczyty duchów, czasy) do --out.
Kody: 0 gotowe, 1 odczyt kafla, którego drzewo nie trzyma (duch), albo błąd sesji, 2 błąd sondy albo argumentu.
```

## pnpm lublin:pomiary

```text
Pomiary kroku Lublina HEAD wobec refu jednym poleceniem (ADR-0122 P1): reach, ring, tiles, sterta, skan.
Użycie: pnpm lublin:pomiary --ref <ref> [--out <dir>] [--work <dir>] [--only reach,ring,tiles,heap,scan] [--runs 2] [--steps 30]
Wejście: reach:equal, ring:edge, tiles:measure, sterta node na drodze start -> wschód nabrzeża (mediana
  --runs przebiegów, drzewa na przemian) i skan glitchy (test skanu na HEAD, potem scan:diff <ref> report).
Wyjście: tabela; w --out pomiary.json, pomiary.txt i log każdego pomiaru.
Kody: 0 bez flag, 1 flaga (gra nierówna, chybienia, duchy, nowe klucze), 2 pomiar nie ruszył albo zły argument.
```

## pnpm mapa:index

```text
Indeks _index.md każdego klastra Mapy systemu (ADR-0121 (d)): linia na kartę i pliki, które karty cytują.
Użycie: pnpm mapa:index [--stdout] [FOLDER ...]
Wejście: karty .md folderów docs/mapa/ (bez FOLDER wszystkie), ich frontmatter i cytaty `ścieżka:linia symbol`.
Wyjście: FOLDER/_index.md (karty według rodzaju, potem plik → karty); --stdout drukuje zamiast zapisu.
Kody: 0 gotowe, 1 zły argument albo brak folderu.
```

## pnpm rej:index

```text
Rejestry glitchy, topografii i backlogu: indeks, odczyt wpisu, zapisy jednym poleceniem.
Użycie: python3 -I tools/rejestry/rej.py <polecenie> … (pnpm rej:index = polecenie index)
  index [--dzis D.MM] [--stdout]   przelicza docs/rejestry-indeks.md (z --stdout drukuje)
  show ID [--pola status,klucze]   sam wpis G-NNN (rejestr i archiwum), T-NNN albo B-N, z numerami linii
  g-new, g-keys, g-status, g-note, g-archive, g-sieve, t-new, t-append, b-append, replace, normalize:
                                   zapisy rejestru, składnia w nagłówku rej.py
Wejście: docs/glitches.md, docs/glitches-archiwum.md, docs/topografia.md, docs/backlog.md, docs/decyzje.md
  w bieżącym katalogu (uruchamiaj z katalogu repozytorium).
Wyjście: jedna linia wyniku zapisu; show: „ID plik:od-do”, potem „linia: treść”.
Kody: 0 gotowe, 1 brak wpisu (show) albo błąd zapisu, 2 zły argument.
```

## pnpm gates

```text
Bramki Definition of Done jednym poleceniem: typecheck, lint, depcheck, code-health, testy, hashe, build.
Użycie: pnpm gates [--pkgs sim,app] [--only a,b | --skip a,b] [--out <katalog>] [--keep-dist] [--bg]
        pnpm gates --wait <katalog> [--timeout <s>]
Wejście: pakiety z --pkgs (testy pakietów), zestaw bramek: tools/gates/README.md; ciężkie przez seki-heavy.
Wyjście: log każdej bramki w --out (domyślnie reports/gates) i jedno podsumowanie: bramka, kod, czas,
  a przy padniętej nazwy testów i pierwsze linie błędów; --bg wraca od razu, --wait czeka i drukuje to samo.
Kody: 0 wszystkie zielone, 1 bramka padła, 2 zły argument, 3 limit --wait minął (wołaj ponownie).
```

## pnpm kontekst

```text
Sonda kontekstu agenta (ADR-0121 (e)): zwięzły raport z transkryptu agenta tej sesji.
Użycie: pnpm kontekst <agentId | ścieżka .jsonl> [--katalog <dir>] [--agenci <dir>] [--json]
        pnpm kontekst --ostatnie N [--katalog <dir>] [--json]
Wejście: transkrypty subagents (--katalog, KONTEKST_KATALOG albo najnowszy w ~/.claude), budżety startu
  z definicji agentów (.claude/agents); definicje i progi: tools/kontekst/README.md.
Wyjście: tury, tokeny (także po wagach), start wobec budżetu, duże wyniki i flagi; --ostatnie N mediany
  na typ agenta; --json to samo jako JSON.
Kody: 0 gotowe, 2 brak transkryptu albo zły argument, 3 transkrypt bez tur z usage.
```

## pnpm oddaj

```text
Oddanie pracy agenta do PR-a (ADR-0122 P5), dla orkiestratora po raporcie agenta.
Użycie: pnpm oddaj [--dry-run] [--stopka <plik>] <worktree> <tytuł> <plik-opisu>
Wejście: worktree gałęzi agenta; stopka atrybucji z --stopka albo ORKIESTRACJA_STOPKA.
Wyjście: scalenie origin/main, gdy gałąź go nie ma, indeks rejestrów, push, PR przez gh api; jedna linia
  „oddaj: PR #<n> sha <sha> gałąź <gałąź> (…)”. --dry-run robi kroki lokalne, push i POST tylko wypisuje.
Kody: 0 gotowe, 2 zły argument albo stan, 3 konflikt scalenia, 4 indeks rejestrów, 5 push, 6 API GitHuba.
```

## pnpm scal

```text
Scalenie zweryfikowanego PR-a squashem i sprzątanie worktree agentów (ADR-0122 P5), dla orkiestratora.
Użycie: pnpm scal [--dry-run] <PR> [<worktree agenta>...]
Wejście: PR otwarty do main; check-runy head (wszystkie success albo skipped); main nie ruszył
  w packages/{sim,engine,app} od bazy, gdy PR je zmienia.
Wyjście: jedna linia „scal: PR #<n> scalony squash, sha <sha> (head <sha>); …”; usuwa podane worktree
  i ich gałęzie. --dry-run czyta PR, CI i git, a scalenie i sprzątanie tylko wypisuje.
Kody: 0 scalone, 2 zły argument albo stan PR-a, 3 CI nie całe zielone, 4 main ruszył w sim/engine/app, 6 API GitHuba.
```

## pnpm car:probe

```text
Sondy fizyki auta (rodziny przypadków) na bieżącym drzewie i refie, z werdyktem REGRESJA (ADR-0122 P2).
Użycie: pnpm car:probe <dips|dip|ditch|hump|mirror|save|field|ledge|field64|all>[,…] [--ref origin/main | --no-ref]
  [--quick] [--threads 2] [--work <dir>] [--out <dir | plik.json>] [--list 20] [--no-cache]
Wejście: HEAD to bieżące drzewo ze zmianami, ref idzie do worktree w --work (usuwany); wiersze drzewa
  z commita wracają z <work>/cache/car-probe.
Wyjście: werdykt wobec refu, na rodzinę tabela ref | drzewo i zmienione przypadki; --out <dir> daje
  car-probe.json i car-probe.txt, --out <plik.json> sam JSON.
Kody: 0 bez regresji, 1 regresja, 2 zły argument albo błąd sondy.
```

## pnpm mutate

```text
Mutacje z listy, każda na czystej kopii commita we własnym worktree, i ich testy (ADR-0122 P3).
Użycie: pnpm mutate <plik-mutacji.json> [--out <katalog>] [--only <nazwa,…>] [--ref HEAD] [--no-baseline] [--timeout 900] [--no-lock]
Wejście: {"opis", "testy", "mutacje": [{"nazwa", "plik", "tekst", "zamiana", "testy", "oczekiwanie": "pada|przechodzi"}]}
  (docs/agenci-kroki/dowod.md); liczy commit --ref, niezatwierdzone zmiany nie wchodzą do kopii.
Wyjście: najpierw przebieg bez mutacji (baza), potem tabela pada/przechodzi wobec oczekiwania;
  mutate.json, mutate.txt i logi w --out (domyślnie reports/mutate). Checkout wołającego nietknięty.
Kody: 0 każdy wiersz zgodny, 1 wiersz niezgodny, 2 zły argument albo plik mutacji.
```

## pnpm dowod

```text
Dowód testu: testy na kopii commita ze zmianą, potem z plikami --files z bazy, werdykt (ADR-0122 P4).
Użycie: pnpm dowod <test…> --files <ścieżki…> [--base origin/main] [--ref HEAD] [--out <katalog>] [--timeout 900] [--no-lock]
Wejście: testy i pliki zmiany z commita --ref; plik, którego baza nie ma, znika w przebiegu bez zmiany.
Wyjście: oba przebiegi i werdykt „dowód: pada bez zmiany, przechodzi z nią” albo dlaczego nie;
  dowod.json, dowod.txt i logi w --out (domyślnie reports/dowod). Checkout wołającego nietknięty.
Kody: 0 dowód jest, 1 dowodu nie ma, 2 zły argument (brak testu w commicie, --files bez różnicy).
```

## pnpm adr

```text
Sama sekcja ADR-u albo spis jego nagłówków, z numerami linii źródła (zamiast czytania całego pliku).
Użycie: pnpm adr <numer> [<etap|fragment nagłówka>]   np. pnpm adr 0115 B3c8b2, pnpm adr 122 Etapy
Wejście: docs/adr/<numer>-*.md (numer z zerami albo bez); drugi argument bez wielkości liter.
Wyjście: bez drugiego argumentu „linia: ## nagłówek” dla każdego nagłówka; z nim wiersze tabel,
  których pierwsza komórka to etap, i sekcje (od nagłówka do następnego tego samego poziomu),
  których nagłówek ma etap jako słowo, a gdy żadnego, zawiera fragment; każda po linii „plik:od-do”.
  Ponad 4 pasujące sekcje: ich spis do zawężenia.
Kody: 0 wynik, 1 brak trafienia albo za dużo sekcji, 2 zły argument albo brak ADR-u.
```

## pnpm narzedzia

```text
Narzędzia agentów z package.json: lista z opisem, pełna pomoc jednego, ściąga w docs.
Użycie: pnpm narzedzia [<nazwa>] [--zapisz]
Wejście: skrypty root package.json poza pominiętymi (gra, bake i import mapy: tools/narzedzia/src/lista.ts);
  opis każdego to pierwsza linia jego `--help`.
Wyjście: bez nazwy „nazwa  opis” na narzędzie; z nazwą pełna pomoc; --zapisz przepisuje
  docs/agenci-kroki/narzedzia.md (pomoc wszystkich, jak sprawdza test tools/code-health).
Kody: 0 gotowe, 1 narzędzie bez poprawnej pomocy (lista i --zapisz wypisują które), 2 nieznana nazwa.
```
