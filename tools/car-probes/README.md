# tools/car-probes: sondy fizyki aut jako polecenie

Decyzja użytkownika z 12.12 („Wdrażaj wszystkie 4 punkty”, punkt o sondach pisanych od nowa). Każdy naprawiacz fizyki aut (G-1232, G-1235, G-1255, G-1225) i weryfikator v1644 pisał od zera te same sondy: niecki i rowy w 1440 układach z 9 ziaren, parę lustrzaną, zapis w trakcie przejazdu, pole bloczków i uskoki. `pnpm car:probe` je zastępuje.

## Kiedy narzędzie, kiedy własna sonda
- **Narzędzie:** każda zmiana w `packages/sim/src/world/vehicle/` (zawieszenie, kontakt nadwozia, opony, obrót na koła, zapis aut). Puść rodziny, których zmiana dotyczy, przed commitem i wklej tabelę do raportu. Weryfikator puszcza to samo i porównuje.
- **Własna sonda:** nowa hipoteza, której żadna rodzina nie mierzy (ślad jednego przebiegu po podkrokach, nowy kształt gruntu, inna wielkość). Gdy taka sonda okaże się potrzebna drugi raz, dopisz ją tu jako rodzinę (plik w `src/families/`, wpis w `src/families/index.ts`, przypadek w teście).

## `pnpm car:probe`

```
pnpm car:probe <rodziny> [--ref origin/main | --no-ref] [--quick] [--threads 2] [--work <dir>] [--out <katalog | plik.json>] [--list 20] [--bez-pamieci]
```

Rodziny (po przecinku; `dips` to `dip,ditch,hump`, `all` to wszystkie poza `field64`):
- **`dip`, `ditch`, `hump`** (sonda G-1232 i G-1235, `g1235-dipx`): auto przy połowie gazu przez nieckę (sinus), rów (strome brzegi, płaskie dno) albo garb w poprzek drogi, 4 s. Na rodzaj 4 głębokości × 5 długości × 4 prędkości × 6 modeli = 480 układów, każdy z 9 ziaren (prosto i cztery pary lustrzane: lekkie przesunięcie i skos startu), czyli 4320 przebiegów, 12960 dla `dips`. Tabela: przewrotki na bok i przez maskę (najniższy „up” poniżej 0,5; na bok, gdy przechył ≥ pochylenie), układy z medianą przewrotki, pary lustrzane z różnicą przechyłu > 0,4. Liczy jak `g1232/cnt.py`.
- **`mirror`** (`g1235-mirror`, `g1235-lock`): start i jego odbicie w x (przesunięcie, skos i skręt z przeciwnym znakiem) na płaskim, w niecce 0,6×7, w rowie 0,6×6 i na gruncie symetrycznym w x, 6 modeli, skręt 0 i 0,3, prędkość 0 i 20 m/s. Na przebieg: największa różnica pełnego stanu (nadwozie, koła z zamianą lewe-prawe) po 2 s i po drodze oraz pierwszy podkrok, w którym przekracza 1e-12. Podkrok narzędzie szuka ponownie w kroku 60 Hz, w którym różnica przekroczyła próg (`easeControls` i cztery `substep`, jak `driveCar` auta na kołach).
- **`save`** (`g1202 save cuts` z G-1209, zapisy G-1210, G-1212, G-1222): przejazd zapisany co 5 kroków tak, jak gra zapisuje auta gracza (`carsSnapshot` przez JSON) i wczytany (`restoreCars`), potem jazda do końca przebiegu. Sceny: zjazd z uskoku 1,5 m przy 10 m/s i 3 m przy 15 m/s, niecka 0,6×7 przy 20 m/s, niecka 0,6×6 przy 20 m/s ze skośnego startu przy połowie gazu przez 10 s (sedan i datsun przewracają się, leżą i wracają na koła w trakcie zapisów), zakręt na płaskim (kąty znoszenia opon w zapisie). Tabela: cięcia, koniec różny co do bitu, rozjazd > 1e-9 m albo inna liczba obrotów, największy rozjazd.
- **`field`** (pole bloczków G-1209 r2, sonda v1644): bloczki 0,3 m na siatce 1,5 m, 9 przesunięć × 6 modeli, gaz 0,3 przez 18 s. Tabela: obroty na koła, największy skok pozycji w jednym kroku (na HEAD v1644 17,74 m), przebiegi ze skokiem > 0,5 m, kroki z wypchnięciem (pozycja dalej niż 5 cm od ruchu z prędkości, G-1225), najgłębiej podłoga w bloku i kroki z podłogą > 2 cm w bloku od drugiego kroku jazdy (G-1268, decyzja 13.12; krok 0 to już krok fizyki z autem postawionym na bloczkach, pomija m.in. hatchback 0.05,0.9 z 2,42 cm wobec 1,86 cm na main, poniżej progu E1 3 cm z G-1267), każde dwiema miarami: `bodyUnder` (punkty, które czytają kontakty) i `floorUnder` (cała podłoga co 0,3 m, widzi bloczek między rzędami, G-1254, ADR-0120 E1), mediana najgłębszej podłogi `floorUnder`, auta leżące na końcu.
- **`field64`** (test G-1256, ADR-0120 E2): to samo pole w 64 przesunięciach (siatka 8 × 8 co 0,1875 m w komórce 1,5 m), 384 przebiegi. Tylko z nazwy, poza `all`: ok. 7 razy dłużej niż `field`.
- **`ledge`** (sonda v1644 „land”): zrzut z 1,5 i 3 m na płaskie oraz zjazd z uskoku 1,5 m przy 10 m/s i 3 m przy 15 m/s, 7 modeli (z trolejbusem), 4 ziarna, 3 s. Na scenę jedna linia: najszybszy spadek vy, odbicie (największe vy w górę po lądowaniu), największa wysokość nad gruntem po lądowaniu, wywrotki, przebiegi bez lądowania.
- **`roof`** (sondy v1681b i v1703, G-1269, G-1271): auto na dachu w poprzek rowu 0,4×1 m, wału 0,4×1 m i 0,8×2 m, krawężnika 0,3 m i załomu w zbocze 30%, krawędź w 7 miejscach wzdłuż auta, oba kierunki, 6 modeli, hamulec i ręczny przez 14 s. Liczby: przebiegi z więcej niż jednym obrotem na koła (miejsce postawienia nie trzymało auta), bez obrotu, nie na kołach na końcu (up < 0,9); łapie regresje `righting*`.

Ta sama sonda (`src/car-probe.ts`) liczy bieżące drzewo (`HEAD` z niezacommitowanymi zmianami) i ref. Ref trafia do odłączonego worktree w `--work` (`pnpm install --frozen-lockfile --prefer-offline`) i jest usuwany po pomiarze. Każde drzewo liczy własny Vitest z jego modułami aut (`src/sim-modules.ts`: import po ścieżce, typy z bieżącego drzewa) na `--threads` procesach, a przypadki rodziny są rozdzielone co `--threads`-ty. Wynik każdego drzewa trafia do wspólnej pamięci wyników (`tools/seki-cache`, ADR-0122 P22, katalog `$SEKI_CACHE`, domyślnie `/tmp/seki-cache`) osobno dla każdej rodziny. Kluczem jest drzewo kodu (`packages`, instalator kafli, lockfile, konfiguracja testów; dla `HEAD` z niezacommitowanymi zmianami), rodzina, `--quick` i skrót źródeł narzędzia, nie commit: commit z samą dokumentacją na main trafia w pamięć. Druga runda wobec tego samego kodu liczy więc tylko to, co się zmieniło, a baza z pamięci ma w wyniku linię `baza: z pamięci <klucz> (<rodzina>)`. `--bez-pamieci` (dawniej `--no-cache`, nadal działa) liczy od nowa i nadpisuje wpis.

Wynik wobec refu zaczyna werdykt (ADR-0122 P2, `src/verdict.ts`): jedna tabela wszystkich rodzin z liczbami, w których niżej znaczy lepiej (`headline` rodziny): przewrotki na bok i przez maskę, układy z medianą przewrotki i pary lustrzane (`dip`, `ditch`, `hump`), pary lustrzane rozjechane na końcu i w drodze (`mirror`), koniec różny co do bitu i rozjazd zapisu (`save`), obroty, skoki, wypchnięcia, podłoga w bloku, kroki > 2 cm i leżące (`field`), wywrotki, bez lądowania, odbicie i wysokość po lądowaniu (`ledge`). Przy liczbie wyższej na HEAD o więcej niż margines (0 dla liczników, 1e-3 dla metrów i m/s, zaokrąglenie wierszy) stoi `REGRESJA`, przy niższej `lepiej`. Nagłówek podaje liczbę regresji. Werdykt nie zmienia kodu wyjścia: świadoma zmiana fizyki może coś pogorszyć, a decyzję podejmuje autor z weryfikatorem.

Potem na rodzinę linia z liczbą przebiegów, zmienionych co do bitu (skrót stanu końcowego auta) i ze zmienionym wynikiem (przewrotka, rozjazd zapisu, wywrotka), tabela ref | HEAD z gwiazdką przy różnicy i do `--list` przebiegów, które się zmieniły: najpierw ze zmienionym wynikiem, potem według największej zmiany pierwszej liczby. `--out <katalog>` zapisuje `car-probe.json` (werdykt, lista regresji, pełne wiersze obu drzew, tabele i wszystkie zmiany) i `car-probe.txt` (cały wynik tekstowy); `--out <plik.json>` zapisuje sam JSON. `--no-ref` liczy samo drzewo. `--quick` to mniejsza próba do pętli autora: 3 ziarna w `dips`, 3 modele w `mirror` i `save` (zapis co 15 kroków), 3 przesunięcia po 9 s w `field`, 2 ziarna w `ledge`. Kod 0 po pomiarze, 2 przy błędzie (koniec logu Vitesta w komunikacie).

Przykład: zmiana G-1232 (docisk na środku osi, #1641) widziana narzędziem, `pnpm car:probe dip,mirror --quick --ref c181d77d^` (skrót, pełny wynik ok. 6 tys. znaków):

```
car:probe: HEAD 4b506675 wobec c181d77d^ b463c2c6; dip,mirror (--quick), 1 wątki, 63 s
dip: 1440 przebiegów; zmienione co do bitu 1440, wynik inny 4
                                            c181d77d^  HEAD
  przewrotki na bok                                10  10
  przewrotki przez maskę                            0  0
  układy z medianą przewrotki                       3  5  *
  pary lustrzane z różnicą przechyłu > 0,4          4  0  *
  - dip 0.6x8@25 datsun s1: bok → –; maxRoll 1→0.009, minUp -0.1312→0.8234, maxPitch 0.303→0.567
  - dip 0.6x5@15 hatchback s1: – → bok; maxRoll 0.023→1, minUp 0.9889→-1, maxPitch 0.148→0.189
  …
mirror: 48 przebiegów; zmienione co do bitu 48, wynik inny 48
                                                             c181d77d^  HEAD
  flat: różnica po 2 s / par > 1e-9 / podkrok > 1e-12        2.25e-2 / 12 / 0  4.26e-14 / 0 / brak  *
  dip0.6x7: różnica po 2 s / par > 1e-9 / podkrok > 1e-12    4.61e+0 / 12 / 0  2.42e-3 / 3 / 201  *
  …
```

Czas (4 rdzenie dzielone z innymi agentami, load average 13-36): pełne `dips` (12960 przebiegów) przy 2 wątkach ok. 105-130 s na drzewo, razem z worktree refu i instalacją ok. 260 s; `dips --quick` ok. 20 s na drzewo przy 1 wątku; `mirror,save,field,ledge` w pełnej próbie ok. 40 s na drzewo przy 2 wątkach; druga runda z tym samym `--work` i niezmienionym drzewem 1 s (pamięć). Pełny przebieg puszczaj przez `/home/user/bin/seki-heavy`.

## Wzorzec
Test charakteryzacyjny, czyli złoty wzorzec (golden master; M. Feathers, „Working Effectively with Legacy Code”), w wersji różnicowej (differential testing; W. McKeeman, 1998), jak `pnpm reach:equal`. Różnice:
- wzorcem nie jest plik w repozytorium, tylko przebieg tej samej sondy na refie, więc po świadomej zmianie fizyki nie ma czego przepisywać;
- porównanie ma dwa poziomy: co do bitu (skrót stanu końcowego) i co do wyniku (liczby z tabeli, przewrotki, rozjazdy). `reach:equal` pyta tylko „równe czy nie”, a zmiana fizyki zwykle zmienia bity wszędzie, więc liczy się, czy zmienił się wynik i w którą stronę;
- `mirror` to relacja metamorficzna (niezmienniczość odbicia; Chen, Cheung, Yiu 1998): sprawdza drzewo samo ze sobą, a ref daje tylko punkt odniesienia.

## Liczby z main (przykład, bez asercji w teście)
12.12, main d51094e3 (przed G-1255): `pnpm car:probe dips` daje nieckę 26 przewrotek na bok i 0 przez maskę, rów 134 na bok i 16 przez maskę, układy z medianą przewrotki 2 i 12, 0 par lustrzanych z różnicą przechyłu > 0,4, garb 0. To są liczby G-1235: wszystkie 12960 wierszy równe plikom sondy ręcznej `g1235/d-main-*.txt`. Po zmianie fizyki aut liczby się przesuwają i to jest wynik narzędzia, nie błąd jego testu.

## Testy
`test/verdict.test.ts`, 5 przypadków (werdykt na wierszach fixture: liczby `headline` każdej rodziny i ich marginesy, REGRESJA powyżej marginesu i nie na nim, w tym 0,124 -> 0,125 m przy marginesie 1 mm, etykiety niezależne od wierszy, jedna tabela, pliki `--out`). Dowód mutacji (13 z 13 pada): `>=` zamiast `>` w fladze, flaga bez marginesu i bez zaokrąglenia różnicy, odwrócony kierunek, ref równy HEAD, `mirror` liczy podkrok 0 albo koniec na progu, `save` bity z rozjazdu, `ledge` wywrotka przy 0,5 albo bez marginesu, `field` bez marginesu albo skok od 0,4 m, raport bez flagi.

`test/car-probes.test.ts`, 13 przypadków, ok. 3,5 s (najdłuższy ok. 1,2 s). Test sprawdza narzędzie, nie liczby gry, więc zmiana fizyki aut (ADR-0120) go nie rusza:
- porównanie na wierszach fixture: zmieniony wynik przed zmianą liczby, gwiazdka w tabeli, liczniki bitów i wyników, przebieg bez pary;
- progi na danych syntetycznych: przewrotka przy up 0,49, a nie 0,5; para rozjechana przy 0,41, a nie 0,4; mediana układu; wypchnięcie przy 5,01 cm, a nie 5 cm;
- shardy w kolejności przypadków i nazwy rodzin;
- na kodzie gry dla każdej rodziny pierwszy przypadek `--quick`: kształt wiersza, ten sam wynik dwa razy i zmiana podłożona w modułach auta (auto położone na bok w 30. kroku), którą porównanie znajduje (bity, a w `dip` i `ledge` także wynik);
- `mirror`: asymetria podłożona w drugim podkroku czwartego kroku daje dokładnie ten podkrok, a zmiana po krokach daje ostatni podkrok kroku;
- `save`: wczytanie, które gubi kąty znoszenia opon, rozjeżdża się w zakręcie;
- `field`: auto przerzucone o 2 m w jednym kroku daje skok i wypchnięcie; auto opuszczone o 1 m na jeden krok daje podłogę `floorUnder` i `bodyUnder` głębiej niż 0,8 m i więcej kroków w bloku;
- `field64`: 6 × 64 przypadki o różnych kluczach, poza `all`, wołana z nazwy.
Liczby gry z `field` i `field64` nie są przypięte. Dowód mutacji miar E1 (każda daje czerwony test): bez `floor`, bez licznika kroków `floorUnder`, `field64` w `all`. Dowód mutacji (każda daje czerwony test): OVER 0,51, SPLIT 0,39, KICK 0,07, FIRST 1e-5, podkrok bez szukania w kroku albo bez numeru podkroku, zapis bez liczenia bitów albo z progiem rozjazdu 1e3 m, porównanie bez liczników.
