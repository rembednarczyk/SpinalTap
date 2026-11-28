# ADR-0109: Shardy testów jednostkowych według czasów plików

Status: Przyjęty (28.11, decyzja użytkownika z 28.11 wieczorem: shardy dzielimy według czasów plików). Uzupełnia ADR-0046 (testy, CI) i ADR-0083 (czas testów); zamyka punkt (a) pozycji backlogu „Czasy jobów CI blisko limitów”.

## Kontekst

Testy jednostkowe idą w CI w trzech shardach (`vitest --shard=i/3`, limit joba 20 min). Vitest (`BaseSequencer.shard`, wersja 5) sortuje pliki po SHA-1 ścieżki i tnie na kawałki o równej liczbie plików, bez patrzenia na czas. Najcięższe pliki (`glitch-scan` 150–220 s, `traffic-junction-drive` ok. 130 s, `props-build` ok. 110 s) mogą trafić do jednego shardu, a pliki od 0,1 s do ponad 3 min dzielone po liczbie dają nierówne sumy. Pięć zielonych przebiegów main z 26–28.11: czas plików shardów 33,0 / 28,8 / 22,2 min, 42,0 / 31,1 / 23,7, 27,8 / 34,6 / 28,7, 51,5 / 45,6 / 38,5 i 33,0 / 25,9 / 21,0. 28.11 shard przekroczył albo dotknął limitu trzy razy (przebieg 46179120214: `Unit tests (1)` i `(2)` przerwane po 20 min; 46163048975: shard 2 18,9 min przy shardzie 3 8,4 min).

Do tego kolejność w shardzie: bez pamięci poprzednich przebiegów (w CI jej nie ma) Vitest puszcza najpierw większe pliki według rozmiaru na dysku. Mały plik, który trwa 2 min, startuje pod koniec i trzyma shard, gdy reszta robotników już skończyła.

## Wzorzec

Podział testów według czasów (timing-based test splitting) z CircleCI (`circleci tests split --split-by=timings`) i Knapsack Pro (tryb regular): czasy plików z poprzednich przebiegów, pakowanie do shardów o równej sumie. Algorytm: LPT (longest processing time first, R. L. Graham, „Bounds on multiprocessing timing anomalies”, 1969): pliki od najdłuższego, każdy do shardu o najmniejszej dotychczasowej sumie. Największy shard jest najwyżej 4/3 najlepszego podziału, a różnica największego i najmniejszego shardu nie przekracza czasu jednego pliku (ostatniego dołożonego do największego). Ta sama reguła (najdłuższe pierwsze, do wolnego robotnika) porządkuje pliki w shardzie: to szeregowanie listowe Grahama na robotnikach Vitest.

Różnice od wzorca:
- Czasy leżą w repo, a nie w usłudze (Knapsack) ani w pamięci CI (CircleCI). Powód niżej (źródło czasów).
- Knapsack Pro ma też tryb kolejki (shardy biorą pliki z kolejki na serwerze w trakcie przebiegu), który wyrównuje także wolne runnery. Nie mamy serwera kolejki, a podział z góry wystarcza przy rozrzucie, który mierzymy; tryb kolejki zostaje jako możliwy następny krok.
- Plik bez czasu (nowy albo przemianowany) dostaje medianę znanych czasów (CircleCI daje mu średnią, Knapsack dzieli takie pliki po liczbie).

## Decyzja

1. **Własny sequencer Vitest** `tools/test-time/src/sequencer.ts` (`TimeSequencer extends BaseSequencer`), w `vitest.config.ts` jako `test.sequence.sequencer`. `shard()` przy `--shard=i/n` liczy podział wszystkich plików przebiegu funkcją `splitByTime` (`tools/test-time/src/split.ts`, LPT, czysta) i zwraca pliki shardu i. Remisy czasu rozstrzyga ścieżka (z nazwą projektu), remisy sumy liczba plików, potem numer shardu, więc wynik nie zależy od kolejności plików na wejściu: każdy shard liczy ten sam podział, a suma shardów to dokładnie wszystkie pliki. Działa tak samo dla `vitest related` w PR (podział tylko powiązanych plików).
2. **Kolejka w shardzie.** `sort()` zostawia porządek Vitest dla grup i projektów (`groupOrder`, nazwa projektu, `isolate`: projekt `isolated` przed `shared`, bo robotnik bez izolacji trzyma pamięć tablic miasta między plikami tego samego projektu) i plik, który padł ostatnio (pamięć lokalna), a dalej zamiast rozmiaru pliku bierze zapisany czas, od najdłuższego.
3. **Źródło czasów: plik w repo** `tools/test-time/data/file-times.json` (mediana czasu każdego pliku z pięciu ostatnich zielonych przebiegów push na main, artefakty `unit-times-*` z reportera `tools/test-time/src/reporter.ts`), odświeżany poleceniem `pnpm test-time:refresh` (`tools/test-time/src/refresh.ts`: `gh run list` i `gh run download` jak job „Unit test time”, zapis jednej linii na plik i tabela shardów przed i po dla każdego przebiegu). Odrzucone: pobieranie czasów w każdym shardzie z ostatniego main przed testami. Każdy shard pobierałby osobno, a gdy jednemu się nie uda albo między startami shardów skończy się nowy przebieg main, shardy policzą różne podziały i część plików nie pójdzie wcale albo pójdzie dwa razy, bez czerwonego testu. Plik w repo jest ten sam w każdym shardzie danego commita, bez sieci i bez uprawnień `actions: read` w jobie testów. Stare czasy tylko trochę gorzej wyrównują, nigdy nie gubią pliku.
4. **Odporność.** Brak pliku czasów, zły JSON, zły kształt albo pusta lista: podział i kolejność Vitest (hasz ścieżki) z linią w logu, nigdy czerwony job z tego powodu. `TEST_TIME_SPLIT=<plik>` wskazuje inny plik czasów, `TEST_TIME_SPLIT=off` wyłącza podział. Shard pisze w logu swój udział: liczbę plików, szacowaną sumę, sumy wszystkich shardów i liczbę plików bez czasu.
5. **Odświeżanie.** Ręcznie, gdy shardy się rozjadą (log shardu podaje szacunek, artefakty prawdziwy czas) albo przybędzie dużo nowych plików; zmiana pliku w `tools/test-time/` uruchamia w PR wszystkie testy jednostkowe (`tools/ci-scope`, `UNIT_FULL`), więc nowy podział sprawdza pełny przebieg. Limit joba 20 min bez zmian.

## Pomiar

Czas plików shardu w minutach, suma czasów plików (reporter `tools/test-time`) z artefaktów przebiegów main; „przed” to podział, który naprawdę poszedł (zgodny co do pliku z odtworzeniem haszu Vitest w `splitByHash`), „po” to LPT z czasami z pliku w repo (mediana tych pięciu przebiegów):

| Przebieg main | przed (hasz) | po (LPT) | największy shard |
|---|---|---|---|
| 46170952902 (4134459) | 33,0 / 28,8 / 22,2 | 28,3 / 27,8 / 27,8 | 33,0 → 28,3 |
| 45929009883 (b28d8b4) | 42,0 / 31,1 / 23,7 | 32,4 / 32,2 / 32,3 | 42,0 → 32,4 |
| 45915588384 (df443f3) | 27,8 / 34,6 / 28,7 | 31,4 / 29,1 / 30,6 | 34,6 → 31,4 |
| 45909641779 (d98466c) | 51,5 / 45,6 / 38,5 | 46,1 / 44,4 / 45,0 | 51,5 → 46,1 |
| 45866324494 (86f773d) | 33,0 / 25,9 / 21,0 | 26,4 / 26,8 / 26,7 | 33,0 → 26,8 |

Poza próbą (czasy z pięciu przebiegów starszych od sprawdzanego, jak po odświeżeniu sprzed kilku dni): największy shard 33,0 → 28,1, 42,0 → 33,1, 34,6 → 31,0 min czasu plików.

Czas ściany kroku testów: symulacja szeregowania listowego na trzech robotnikach (Vitest na runnerze z 4 CPU bierze 3) z prawdziwymi czasami plików odtwarza zmierzone kroki joba z dokładnością do 0,5 min (przed: 12,1 wobec 12,6 min, 15,4 wobec 15,9, 13,0 wobec 13,6, 10,0 wobec 10,3, 9,6 wobec 10,0). Po zmianie (podział i kolejność według czasów, czasy spoza próby) największy krok: 12,1 → 9,4, 15,4 → 11,1, 13,0 → 10,3 min, czyli ok. 22–28% mniej. Sam podział z kolejnością Vitest daje mniej (11,1, 14,1 i 11,7 min), bo długi mały plik nadal może wystartować na końcu.

## Konsekwencje

- Shardy kończą się w podobnym czasie; najdłuższy krok testów na main z 10–16 min do ok. 9–11 min przy tym samym rozrzucie runnerów, czyli zapas ok. 9 min do limitu 20 min zamiast 4–7.
- Zmiana w `tools/test-time` i `vitest.config.ts`, bez zmian testów, gry, zapisu i hashy. Bramka czasu i jej artefakty bez zmian (`mergeTimes` dalej zakłada, że plik jest w jednym shardzie).
- Kolejność plików w shardzie inna niż dotąd. Projekty bez izolacji (`shared`) były sprawdzane przebiegami w losowej kolejności (`vitest.config.ts`), a Vitest dalej czyści mocki między plikami.
- Ryzyko: czasy się starzeją (nowe ciężkie pliki, przyspieszone stare). Skutek to tylko gorsze wyrównanie; log shardu pokazuje szacunek, a odświeżenie to jedno polecenie i jeden commit.
- Ryzyko: cały przebieg na wolnym runnerze (46179120214: shardy 1 i 2 po 20 min, shard 3 13,5 min, łącznie ponad 53 min kroków) przy równym podziale daje ok. 18 min na shard, nadal blisko limitu. Podział wyrównuje shardy, a nie przyspiesza runnera; dalsze kroki to czwarty shard albo tryb kolejki, osobną decyzją.
- Ryzyko: plik testu w dwóch projektach (dziś nie ma, projekty są rozłączne) dostaje dwa miejsca w podziale z tym samym czasem, każdy w jednym shardzie.
