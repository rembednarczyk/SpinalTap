# ADR-0109: Shardy testów jednostkowych według czasów plików

Status: Przyjęty (28.11, decyzja użytkownika z 28.11 wieczorem: shardy dzielimy według czasów plików). Uzupełnia ADR-0046 (testy, CI) i ADR-0083 (czas testów); zamyka punkt (a) pozycji backlogu „Czasy jobów CI blisko limitów”.

## Kontekst

Testy jednostkowe idą w CI w trzech shardach (`vitest --shard=i/3`, limit joba 20 min). Vitest (`BaseSequencer.shard`, wersja 5) sortuje pliki po SHA-1 ścieżki i tnie na kawałki o równej liczbie plików, bez patrzenia na czas. Najcięższe pliki (`glitch-scan` 150–220 s, `traffic-junction-drive` ok. 130 s, `props-build` ok. 110 s) mogą trafić do jednego shardu, a pliki od 0,1 s do ponad 3 min dzielone po liczbie dają nierówne sumy. Pięć zielonych przebiegów main z 26–28.11: czas plików shardów 33,0 / 28,8 / 22,2 min, 42,0 / 31,1 / 23,7, 27,8 / 34,6 / 28,7, 51,5 / 45,6 / 38,5 i 33,0 / 25,9 / 21,0. 28.11 shard przekroczył albo dotknął limitu trzy razy (przebieg 46179120214: `Unit tests (1)` i `(2)` przerwane po 20 min; 46163048975: shard 2 18,9 min przy shardzie 3 8,4 min).

Do tego kolejność w shardzie: bez pamięci poprzednich przebiegów (w CI jej nie ma) Vitest puszcza najpierw większe pliki według rozmiaru na dysku. Mały plik, który trwa 2 min, startuje pod koniec i trzyma shard, gdy reszta robotników już skończyła (`props-build.test.ts` był ostatnim plikiem shardu 2 na main).

## Wzorzec

Podział testów według czasów (timing-based test splitting) z CircleCI (`circleci tests split --split-by=timings`) i Knapsack Pro (tryb regular): czasy plików z poprzednich przebiegów, pakowanie do shardów o równej sumie. Algorytm: LPT (longest processing time first, R. L. Graham, „Bounds on multiprocessing timing anomalies”, 1969): pliki od najdłuższego, każdy do shardu o najmniejszej dotychczasowej sumie. Największy shard jest najwyżej 4/3 najlepszego podziału, a różnica największego i najmniejszego shardu nie przekracza czasu jednego pliku (ostatniego dołożonego do największego). Kolejności w shardzie według czasów (najdłuższe pierwsze, szeregowanie listowe Grahama na robotnikach) nie przyjmujemy: patrz poprawka z #1109 niżej.

Różnice od wzorca:
- Czasy leżą w repo, a nie w usłudze (Knapsack) ani w pamięci CI (CircleCI). Powód niżej (źródło czasów).
- Knapsack Pro ma też tryb kolejki (shardy biorą pliki z kolejki na serwerze w trakcie przebiegu), który wyrównuje także wolne runnery. Nie mamy serwera kolejki, a podział z góry wystarcza przy rozrzucie, który mierzymy; tryb kolejki zostaje jako możliwy następny krok.
- Plik bez czasu (nowy albo przemianowany) dostawał medianę znanych czasów (CircleCI daje mu średnią, Knapsack dzieli takie pliki po liczbie). Od 11.12 idzie poza LPT, z haszu ścieżki: patrz „Wykonanie: plik bez czasu i plik usunięty” niżej.

## Decyzja

1. **Własny sequencer Vitest** `tools/test-time/src/sequencer.ts` (`TimeSequencer extends BaseSequencer`), w `vitest.config.ts` jako `test.sequence.sequencer`. `shard()` przy `--shard=i/n` liczy podział wszystkich plików przebiegu funkcją `splitByTime` (`tools/test-time/src/split.ts`, LPT, czysta) i zwraca pliki shardu i. Remisy czasu rozstrzyga ścieżka (z nazwą projektu), remisy sumy liczba plików, potem numer shardu, więc wynik nie zależy od kolejności plików na wejściu: każdy shard liczy ten sam podział, a suma shardów to dokładnie wszystkie pliki. Działa tak samo dla `vitest related` w PR (podział tylko powiązanych plików).
2. **Kolejność w shardzie zostaje Vitest** (bez własnego `sort()`): projekty, potem z pamięci Vitest pliki, które padły, i najdłuższe, a bez pamięci (CI) większe pliki pierwsze. Pierwsza wersja układała pliki shardu od najdłuższego według zapisanych czasów i została cofnięta po pierwszym przebiegu CI (poprawka z #1109 niżej).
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

Czas ściany kroku testów: symulacja szeregowania listowego na trzech robotnikach (Vitest na runnerze z 4 CPU bierze 3) z prawdziwymi czasami plików odtwarza zmierzone kroki joba z dokładnością do 0,5 min (przed: 12,1 wobec 12,6 min, 15,4 wobec 15,9, 13,0 wobec 13,6, 10,0 wobec 10,3, 9,6 wobec 10,0). Po zmianie (podział według czasów spoza próby, kolejność Vitest według rozmiaru pliku) największy krok: 12,1 → 10,5, 15,4 → 12,4, 13,0 → 11,8 min, czyli ok. 10–20% mniej. Symulacja nie zna rywalizacji plików o procesor i pamięć (niżej), więc to górna granica zysku.

## Konsekwencje

- Shardy mają podobną sumę czasu plików; najdłuższy krok testów na main z 10–16 min do ok. 10,5–12,5 min według symulacji przy tym samym rozrzucie runnerów (zapas ok. 7,5–9,5 min do limitu 20 min zamiast 4–7).
- Zmiana w `tools/test-time` i `vitest.config.ts`, bez zmian testów, gry, zapisu i hashy. Bramka czasu i jej artefakty bez zmian (`mergeTimes` dalej zakłada, że plik jest w jednym shardzie).
- Kolejność plików w shardzie według tej samej reguły co dotąd (rozmiar pliku), tylko z innym zestawem plików; projekt `shared` był sprawdzany przebiegami w losowej kolejności (`vitest.config.ts`).
- Ryzyko: czasy się starzeją (nowe ciężkie pliki, przyspieszone stare). Skutek to tylko gorsze wyrównanie; log shardu pokazuje szacunek, a odświeżenie to jedno polecenie i jeden commit.
- Ryzyko: cały przebieg na wolnym runnerze (46179120214: shardy 1 i 2 po 20 min, shard 3 13,5 min, łącznie ponad 53 min kroków) przy równym podziale daje ok. 18 min na shard, nadal blisko limitu. Podział wyrównuje shardy, a nie przyspiesza runnera; dalsze kroki to czwarty shard albo tryb kolejki, osobną decyzją.
- Ryzyko: plik testu w dwóch projektach (dziś nie ma, projekty są rozłączne) dostaje dwa miejsca w podziale z tym samym czasem, każdy w jednym shardzie.

## Poprawka po pierwszym przebiegu CI (#1109, 28.11 wieczorem)

Pierwsza wersja miała też własny `sort()`: pliki shardu od najdłuższego według zapisanych czasów (LPT na robotnikach). Przebieg 46186870812: `Unit tests (3)` czerwony, `props-build.test.ts` (dwa pełne przebiegi generatora `osm:props`) przekroczył limit testu 240 s (251 s), a shard trwał 19,1 min.

Przyczyna, z pomiaru:
- Runner shardu 3 (AMD EPYC 7763) był wolny: wszystkie pliki ok. 1,38 raza dłuższe od mediany main, także w fazie projektu `isolated`, zanim ruszyły ciężkie pliki (shardy 1 i 2 na EPYC 9V74: 1,22–1,24).
- `props-build` był 1,79 raza dłuższy od mediany (140 s), czyli ok. 30% ponad tempo runnera. Nowa kolejność puściła najcięższe pliki projektu `shared` (`props-build`, `tessen-hunt-trail`, `seki-skirt`, `model-release`, `vehicle-carjack`) razem na trzech robotnikach. Na main `props-build` był ostatnim plikiem shardu 2 i szedł prawie sam (109–181 s, zawsze ostatni w logu).
- Ciężkie pliki (mediana od 30 s) na shardach 1 i 2 tego przebiegu były 1,39 i 1,35 raza dłuższe od mediany wobec 1,24 i 1,21 reszty, czyli ok. 12% więcej. Na ośmiu przebiegach main ciężkie i średnie pliki zwalniały tak samo (różnica do 0,06). To ten sam efekt co przy podziale `traffic-junction-drive` na trzy pliki w #1064 (ADR-0046).
- Lokalnie (`seki-heavy`, z pokryciem, obciążona maszyna): `props-build` sam 136 i 160 s, obok `seki-skirt` i `tessen-hunt-trail` na trzech robotnikach 205 i 205 s (+28–51%). Shard 3/3 lokalnie: kolejność według czasów 65,1 min czasu plików i 1344 s ściany, kolejność Vitest 53,8 min i 1118 s (oba przebiegi z przekroczonymi limitami przez obciążenie maszyny, więc tylko kierunek).
- Zysku z kolejności nie było widać: krok testów do sumy czasu plików na trzy robotniki na #1109 1,16–1,17, na trzech przebiegach main 1,04–1,18.

Poprawka: bez własnego `sort()`, kolejność Vitest; zostaje sam podział według czasów. Limitów nie zmieniamy.

## Wykonanie: plik bez czasu i plik usunięty (11.12, #1577)

Plik bez czasu wchodził do LPT z medianą i przestawiał przydział reszty. Na #1577 (B3c6a) dwa nowe pliki testów przeniosły `parked-street-rules` i `police-call` z shardu 2 do 1, gdzie ich pierwsze testy płaciły zimny start workera (`isolate: false`, wspólna pamięć miasta): 1,42 czasu main wobec 1,01–1,02 plików, które zostały w swoim shardzie. Bramka czasu pojedynczych testów (ADR-0083) odrzucała przez to cudze testy. Obejście do 11.12: nowe testy dopisywane do istniejących plików.

Pomiar na liście plików main z 11.12 (1345 plików, 184 bez czasu, bo czasy są z #1234; cztery shardy), skrypt symulacji podziału w scratchpadzie zadania:
- jeden nowy plik przenosił 420–605 innych plików, zależnie od ścieżki;
- usunięcie jednego pliku z czasem przenosiło 116–1012 plików, a przemianowanie 0–613.

Zmiana w `splitByTime` (`tools/test-time/src/split.ts`):
1. LPT idzie tylko po plikach z zapisanym czasem.
2. Plik bez czasu (nowy albo przemianowany) dostaje shard z haszu rendezvous (highest random weight, D. Thaler, C. Ravishankar, „Using name-based mappings to increase hit rates”, 1998; wersja techniczna 1996): shard o najwyższym SHA-1 z numeru shardu i klucza pliku. Wynik zależy tylko od klucza i liczby shardów, więc nowy plik nie rusza żadnego innego, także innych plików bez czasu. Do sumy shardu w logu liczy się z medianą jak dotąd.
3. Plik usunięty (czas zapisany, pliku nie ma w przebiegu ani na dysku; sequencer sprawdza dysk, żeby plik pominięty w `vitest related` nie był brany za usunięty) zostaje w LPT jako miejsce bez pliku i nie trafia do żadnego shardu. Pliki po nim w kolejności LPT zostają tam, gdzie były. Przemianowanie to usunięcie i nowy plik naraz: stara ścieżka trzyma miejsce, nowa idzie z haszu. Odświeżenie czasów (`pnpm test-time:refresh`) usuwa takie miejsca, bo pliku już nie ma w artefaktach.

Po zmianie ten sam pomiar daje 0 przeniesionych plików dla nowego, usuniętego i przemianowanego pliku. Wyrównanie na prawdziwych czasach dwóch przebiegów main z #1577 (suma czasu plików shardów, min): 37,1 / 40,8 / 29,8 / 24,3 → 32,8 / 39,7 / 30,2 / 29,4 i 36,9 / 31,9 / 29,7 / 29,6 → 32,3 / 31,4 / 30,3 / 34,0, czyli największy shard 40,8 → 39,7 i 36,9 → 34,0.

Różnice od wzorca:
- Knapsack Pro w trybie regular dokłada pliki bez czasu na koniec, po liczbie, a CircleCI pakuje je ze średnią razem z resztą (jak nasza dawna mediana). Sprawdziliśmy dokładanie na koniec do najlżejszego shardu: przy 184 plikach bez czasu dokładanych w kolejności ścieżek nowy plik przesuwa wszystkie pliki po nim o jeden shard (0–184 przeniesionych), czyli ten sam zimny start. Hasz rezygnuje z wyrównania tych plików po liczbie (przy 184 plikach rozrzut ok. 6 plików na shard, przy medianie 0,23 s to kilka sekund) na rzecz stałości. Prawdziwego czasu tych plików nie znamy w żadnym wariancie.
- Usuniętego pliku wzorce nie obsługują osobno: znikający czas zmienia u nich podział. U nas zostaje jego miejsce, bo każda zmiana przydziału to zimny start w pierwszym teście pliku.
- Raz, przy wejściu tej zmiany, podział zmienia się dla większości plików, bo main liczył 184 pliki bez czasu z medianą w LPT. Tak samo działa każde odświeżenie czasów. Progi bramki „Unit test time” (ADR-0083) bez zmian; bramka nadal liczy czasy testów nowego pliku względem limitu.

## Dopisek 22.12: najdłuższy plik sharda startuje pierwszy

Kolejność w shardzie zostaje taka, jaką układa Vitest, z jednym wyjątkiem: najdłuższy plik według zapisanych czasów startuje pierwszy w swoim projekcie (`sort` w `sequencer.ts`). `traffic-junction-drive.test.ts` trwa do 8,5 min i startował po 10 minutach, więc na wolnym runnerze (EPYC 7763) shard 2 dobijał do 19,6 min z 20 i dwa razy został przerwany (main 96e2a422, #2028). Pełnej kolejności od najdłuższego nadal nie ma z powodu z decyzji: ciężkie pliki startują wtedy razem i zwalniają. Czasy plików odświeżone z 5 przebiegów main; po 11 dniach największy shard miał 42 min czasu plików zamiast 35.

## Dopisek 28.12: czasy odświeżają się same (decyzja użytkownika)

Powód: 9 z 33 nieudanych przebiegów PR to limit 20 min sharda albo bramka czasu, a plik czasów w repo odświeża się ręcznie. Wzorzec: CircleCI i Knapsack Pro biorą czasy z poprzednich przebiegów przy każdym podziale; poprawka małą liczbą przeniesień to „bounded-move rebalancing” (Aggarwal, Motwani, Zhu, 2003).

1. Job „What changed” (`tools/test-time/src/fresh.ts`, ok. 10 s, najwyżej 1 min) bierze medianę 3 najnowszych przebiegów main z czasami i czasy wcześniejszych przebiegów tego samego PR-a. Czas z PR-a liczy się dla pliku, którego main nie ma, który PR zmienia albo który PR spowalnia (`isSlower`). Każdy shard przelicza się wcześniej na tempo main (`filePace`).
2. Wynik idzie jako jedno wyjście joba (`times`, ok. 25 tys. znaków), więc każdy shard czyta te same bajty. To usuwa powód odrzucenia z „Decyzji” 3 (osobne pobieranie w każdym shardzie). Gdy krok się nie uda, wyjście jest puste i wszystkie shardy dzielą według pliku z repo jak dotąd. Bez commitów robota i bez uprawnień zapisu.
3. Podział startuje od pliku z repo, a nowe czasy tylko go poprawiają (`evenOut`): dopóki najcięższy shard jest ponad najlżejszym o więcej niż 5% średniej, jeden plik o czasie najbliższym połowie różnicy przechodzi do najlżejszego. Nowe LPT przy każdym przebiegu przestawiałoby większość plików, a przestawiony plik płaci zimny start, który bramka czasu czyta jako wolniejszy test (#1577).
4. Plik bez żadnego czasu ma szacunek z rozmiaru i tempa co najmniej 3 plików o tym samym początku nazwy, inaczej z całego pakietu (`estimate.ts`). Średni błąd na czasach z repo 5,2 s wobec 6,4 s dla mediany; z 95 plików od 30 s rozpoznaje 39, mediana żadnego.
5. Reporter zapisuje czasy po każdym pliku, a czerwony albo przerwany shard oddaje je jako `split-times-*` (3 dni). Bramka czasu czyta dalej tylko `unit-times-*`.
6. 29.12 (G-2197): scalenie, którego PR przeszedł pełne CI na tej samej bazie, nie liczy testów drugi raz, więc jego przebieg na main nie ma czasów. Bramka czasu (ADR-0083), podział i `test-time:refresh` biorą wtedy czasy z przebiegu tego PR-a (`tested.ts`). Artefakty `unit-times-*` z PR-ów zostają przez 30 dni zamiast 3.

## Dopisek 29.12: pokrycie tylko tam, gdzie jest raport, i długie pliki z przodu (G-2248)

Powód: część 6 z 8 w #2189 przerwana po 20 min 18 s. Pomiar na jednej maszynie: `arm-clip.test.ts` trwa 124 s bez pokrycia i 260 s z nim (pokrycie V8 liczy każdy blok i wyłącza wklejanie funkcji).

1. Pokrycie liczą tylko testy pakietów, które są w raporcie: core, sim, persistence, ui, narrative i każdy nowy. Testy engine, app i tools biegną w osobnych projektach Vitest bez pokrycia (`vitest.config.ts`, `tools/test-time/src/coverage.ts`). Progi zostają; spełniają je teraz same testy mierzonych pakietów, więc warunek jest ostrzejszy. Przypadki i klatki bez zmian.
2. Projekty w części idą blokami od tego, który ma najdłuższy plik, a w każdym bloku najdłuższy plik jest pierwszy. Pełnej kolejności od najdłuższego nadal nie ma (powód wyżej). Log części podaje czas ściany przy trzech robotnikach zamiast samej sumy (`wallOf`).
3. Strażnik: test pada, gdy zapisany czas pliku przekracza 240 s (`FILE_MAX_MS`); lista wyjątków `LONG_FILES` jest pusta i może tylko maleć.
