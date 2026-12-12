# tools/car-probes: sondy fizyki aut jako polecenie

Decyzja użytkownika z 12.12 („Wdrażaj wszystkie 4 punkty”, punkt o sondach pisanych od nowa). Każdy naprawiacz fizyki aut (G-1232, G-1235, G-1255, G-1225) i weryfikator v1644 pisał od zera te same sondy: niecki i rowy w 1440 układach z 9 ziaren, parę lustrzaną, zapis w trakcie przejazdu, pole bloczków i uskoki. `pnpm car:probe` je zastępuje.

## Kiedy narzędzie, kiedy własna sonda
- **Narzędzie:** każda zmiana w `packages/sim/src/world/vehicle/` (zawieszenie, kontakt nadwozia, opony, obrót na koła, zapis aut). Puść rodziny, których zmiana dotyczy, przed commitem i wklej tabelę do raportu. Weryfikator puszcza to samo i porównuje.
- **Własna sonda:** nowa hipoteza, której żadna rodzina nie mierzy (ślad jednego przebiegu po podkrokach, nowy kształt gruntu, inna wielkość). Gdy taka sonda okaże się potrzebna drugi raz, dopisz ją tu jako rodzinę (plik w `src/families/`, wpis w `src/families/index.ts`, przypadek w teście).

## `pnpm car:probe`

```
pnpm car:probe <rodziny> [--ref origin/main | --no-ref] [--quick] [--threads 2] [--work <dir>] [--out <plik.json>] [--list 20] [--no-cache]
```

Rodziny (po przecinku; `dips` to `dip,ditch,hump`, `all` to wszystkie):
- **`dip`, `ditch`, `hump`** (sonda G-1232 i G-1235, `g1235-dipx`): auto przy połowie gazu przez nieckę (sinus), rów (strome brzegi, płaskie dno) albo garb w poprzek drogi, 4 s. Na rodzaj 4 głębokości × 5 długości × 4 prędkości × 6 modeli = 480 układów, każdy z 9 ziaren (prosto i cztery pary lustrzane: lekkie przesunięcie i skos startu), czyli 4320 przebiegów, 12960 dla `dips`. Tabela: przewrotki na bok i przez maskę (najniższy „up” poniżej 0,5; na bok, gdy przechył ≥ pochylenie), układy z medianą przewrotki, pary lustrzane z różnicą przechyłu > 0,4. Liczy jak `g1232/cnt.py`.
- **`mirror`** (`g1235-mirror`, `g1235-lock`): start i jego odbicie w x (przesunięcie, skos i skręt z przeciwnym znakiem) na płaskim, w niecce 0,6×7, w rowie 0,6×6 i na gruncie symetrycznym w x, 6 modeli, skręt 0 i 0,3, prędkość 0 i 20 m/s. Na przebieg: największa różnica pełnego stanu (nadwozie, koła z zamianą lewe-prawe) po 2 s i po drodze oraz pierwszy podkrok, w którym przekracza 1e-12. Podkrok narzędzie szuka ponownie w kroku 60 Hz, w którym różnica przekroczyła próg (`easeControls` i cztery `substep`, jak `driveCar` auta na kołach).
- **`save`** (`g1202 save cuts` z G-1209, zapisy G-1210, G-1212, G-1222): przejazd zapisany co 5 kroków tak, jak gra zapisuje auta gracza (`carsSnapshot` przez JSON) i wczytany (`restoreCars`), potem jazda do końca przebiegu. Sceny: zjazd z uskoku 1,5 m przy 10 m/s i 3 m przy 15 m/s, niecka 0,6×7 przy 20 m/s, rów 0,6×6 przy 25 m/s przez 8 s (przewrotka i obrót na koła w zapisie), zakręt na płaskim. Tabela: cięcia, koniec różny co do bitu, rozjazd > 1e-9 m albo inna liczba obrotów, największy rozjazd.
- **`field`** (pole bloczków G-1209 r2, sonda v1644): bloczki 0,3 m na siatce 1,5 m, 9 przesunięć × 6 modeli, gaz 0,3 przez 18 s. Tabela: obroty na koła, największy skok pozycji w jednym kroku (na HEAD v1644 17,74 m), przebiegi ze skokiem > 0,5 m, kroki z wypchnięciem (pozycja dalej niż 5 cm od ruchu z prędkości, G-1225), najgłębiej podłoga w bloku (`bodyUnder`), kroki z podłogą > 2 cm w bloku, auta leżące na końcu.
- **`ledge`** (sonda v1644 „land”): zrzut z 1,5 i 3 m na płaskie oraz zjazd z uskoku 1,5 m przy 10 m/s i 3 m przy 15 m/s, 7 modeli (z trolejbusem), 4 ziarna, 3 s. Na scenę jedna linia: najszybszy spadek vy, odbicie (największe vy w górę po lądowaniu), największa wysokość nad gruntem po lądowaniu, wywrotki, przebiegi bez lądowania.

Ta sama sonda (`src/car-probe.ts`) liczy bieżące drzewo (`HEAD` z niezacommitowanymi zmianami) i ref. Ref trafia do odłączonego worktree w `--work` (`pnpm install --frozen-lockfile --prefer-offline`) i jest usuwany po pomiarze. Każde drzewo liczy własny Vitest z jego modułami aut (`src/sim-modules.ts`: import po ścieżce, typy z bieżącego drzewa) na `--threads` procesach, a przypadki rodziny są rozdzielone co `--threads`-ty. Wynik zatwierdzonego drzewa (refu i czystego `HEAD`, bez zmian w `packages/`) trafia do pamięci `<work>/cache/car-probe` osobno dla każdej rodziny. Kluczem jest commit, rodzina, `--quick` i skrót źródeł narzędzia. Druga runda z tym samym `--work` liczy więc tylko `HEAD`.

Wynik: na rodzinę linia z liczbą przebiegów, zmienionych co do bitu (skrót stanu końcowego auta) i ze zmienionym wynikiem (przewrotka, rozjazd zapisu, wywrotka), tabela ref | HEAD z gwiazdką przy różnicy i do `--list` przebiegów, które się zmieniły: najpierw ze zmienionym wynikiem, potem według największej zmiany pierwszej liczby. Pełne wiersze obu drzew, tabela i wszystkie zmiany idą do `--out`. `--no-ref` liczy samo drzewo. `--quick` to mniejsza próba do pętli autora: 3 ziarna w `dips`, 3 modele w `mirror` i `save` (zapis co 15 kroków), 3 przesunięcia po 9 s w `field`, 2 ziarna w `ledge`. Kod 0 po pomiarze, 2 przy błędzie (koniec logu Vitesta w komunikacie).

Przykład (`pnpm car:probe ditch --quick` na gałęzi, która nic nie zmienia):

```
car:probe: HEAD d51094e3 wobec origin/main d51094e3; ditch (--quick), 2 wątki, 40 s
ditch: 1440 przebiegów; zmienione co do bitu 0, wynik inny 0
                                         origin/main  HEAD
  przewrotki na bok                               45  45
  …
```

Czas przy 2 wątkach: patrz sekcja „Pomiar” w raporcie OPT-2 i opis PR (pełne `dips` 12960 przebiegów, `--quick` 4320).

## Wzorzec
Test charakteryzacyjny, czyli złoty wzorzec (golden master; M. Feathers, „Working Effectively with Legacy Code”), w wersji różnicowej (differential testing; W. McKeeman, 1998), jak `pnpm reach:equal`. Różnice:
- wzorcem nie jest plik w repozytorium, tylko przebieg tej samej sondy na refie, więc po świadomej zmianie fizyki nie ma czego przepisywać;
- porównanie ma dwa poziomy: co do bitu (skrót stanu końcowego) i co do wyniku (liczby z tabeli, przewrotki, rozjazdy). `reach:equal` pyta tylko „równe czy nie”, a zmiana fizyki zwykle zmienia bity wszędzie, więc liczy się, czy zmienił się wynik i w którą stronę;
- `mirror` to relacja metamorficzna (niezmienniczość odbicia; Chen, Cheung, Yiu 1998): sprawdza drzewo samo ze sobą, a ref daje tylko punkt odniesienia.

## Testy
`test/car-probes.test.ts`, ok. 2 s: porównanie na wierszach fixture (zmieniony wynik przed zmianą liczby, gwiazdka w tabeli, przebieg bez pary), łączenie shardów w kolejności przypadków, rozwijanie nazw rodzin, a na kodzie gry małe próby każdej rodziny ze stałymi liczbami z main (przewrotki w rowie, pierwszy podkrok lustra w niecce, zapis bez rozjazdu, pole i uskok).
