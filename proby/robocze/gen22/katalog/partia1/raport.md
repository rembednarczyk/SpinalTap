# Partia 1, część A: K0, noga z płozą, pokrywa ciemienia, stelaż plecowy

## Runda 3: rozliczenie wad z drugiej niezależnej oceny (wszystkie dotyczą płozy)

Wejście płozy do gry: najpierw osobny PR z poprawką ruchu `ruch/dociaganie-do-podlogi.patch`, potem płoza. Ten sam warunek jest zapisany w karcie (`wymaga_w_silniku`). Poprawki nie ma w repo, więc w dzisiejszej grze płoza nadal wisi nad podłogą.

| Nr | Wada | Runda 2 | Teraz | Wynik |
|---|---|---|---|---|
| 1 | Styk z podłogą w dzisiejszej grze | chód 43 mm (m) i 33 (k), bieg 107 i 85, próg 20 | bez zmian; z poprawką ruchu chód 13 i 14, bieg 11 i 7 mm | niezdany w dzisiejszej grze, zdany z poprawką |
| 2 | Poprawka zmienia bieg wszystkich postaci, 2 ze 149 testów padają | dociągane były stopy u każdej postaci | działa tylko u osoby z płozą; ruch postaci z dwoma butami (stanie, chód, bieg, zwrot, siad, kucanie, oba ciała) jest identyczny co do bajtu | naprawione: te same testy silnika przechodzą bez zmian, razem z G-1593 i G-1594 (207 z 207, 12 plików); doszło 5 nowych, które padają bez poprawki albo bez zawężenia; typy silnika czyste |
| 3 | Film pokazuje ruch, którego gracz nie zobaczy | jedna wersja bez podpisu | dzisiejsza gra i ruch z poprawką obok siebie, podpis na każdej połowie przez cały film | naprawione |
| 4 | Kobieta, bieg: płoza przebija spódnicę | 4 do 5 klatek z co trzeciej, nie było w raporcie | policzone wszystkie 45 klatek: płoza w 7, zdrowa noga w 1, tak samo dziś i z poprawką; w chodzie 0 | niezdany, opisany; arkusz `9-ploza-spodnica.png` |
| 5 | Poślizg w biegu, mężczyzna, wobec lewej zdrowej nogi | 124 mm wobec 85 | próg to teraz lewa noga: 102 wobec 107 mm (kobieta 25 wobec 33) | zdany na tej miarce, ale patrz uwaga niżej: przy prawdziwej prędkości biegu 227 wobec 171 mm, niezdany |
| 6 | Zmiana wersji 1,12 px | z 8 i 20 m | z 9 i 23 m (zapisane w karcie płozy, 45 m bez zmian): najwyżej 0,99 px | zdany |
| 7 | Na miarę, łydka jak zdeformowana noga | gładka skóra | ciemny pas między dwoma złotymi szwami po obu bokach łydki, od kołnierza do skuwki; w rysunku, bez dodatkowych trójkątów; w najdalszej wersji (od 45 m) pasa nie ma | poprawione, obejrzane na dwóch ciałach, dwóch karnacjach i w rendererze gry |

Uwaga do poślizgu. Ruch płozy w biegu jest praktycznie ten sam co w rundzie 2. Wynik spadł ze 124 do 102 mm, bo prędkość podłoża bierze się ze zdrowej nogi, a ta po zawężeniu poprawki znów biegnie jak w klipie (3,99 zamiast 3,53 m/s). Postać w biegu ma naprawdę 5 m/s i wtedy płoza mężczyzny ślizga się o 56 mm dalej niż zdrowa lewa noga (kobiety o 3 mm mniej). Późniejsze puszczanie podłogi przez płozę sprawdzone w dwóch wariantach nic tu nie dało.

Uwaga do biegu kobiety. Podparcie liczy się z trzech klatek, w których zdrowy but jest najniżej. W szerszym oknie, już przy odrywaniu nogi, płoza jest do 29 mm nad podłogą, a zdrowy but do 72 mm.

Przy okazji: po zawężeniu poprawki zagłębienie w udo kobiety w biegu przekroczyło próg o 0,4 mm (8,4 przy 8), bo zmienił się ruch odniesienia. Śruby obejm przesunięte o 2 mm do środka na poziomach 1 i 2, teraz 6,9 mm.

Co robi poprawka ruchu: silnik czyta spód płozy z siatki (dziś, gdy brakuje jednego buta, porzuca pomiar obu stóp). W chodzie opuszcza płozę tak nisko, jak zszedłby w tej chwili zdrowy but, a w biegu dociąga do podłogi obie stopy tej osoby. Najpierw ustępują biodra (do 8 cm), potem kolano, które zostaje zgięte o co najmniej 20 stopni. Koszt: kolano nogi z płozą rusza się żywiej, w chodzie do 22 stopni na klatkę (w klipie 13), w biegu do 43 (w klipie 29). Osoba z płozą biegnie więc trochę niżej niż reszta przechodniów, których stopy w klipie biegu są 3 do 6 cm nad podłogą. To osobna decyzja.

## Runda 2: wady, które nie wróciły

Opis i liczby rundy 2: `obiegi/runda2-raport/raport.md`. Poprawione i bez zmian w rundzie 3: mocowanie listwy, końce i łuk pasów stelaża, plamka na pasie, wysokość ładunku. Stelaża i pokrywy runda 3 nie dotknęła: 64 pliki siatek są identyczne co do bajtu. Zostaje niezdana zmiana wersji stelaża (do 1,62 px).

## Niezdane

| Co | Próg | Wynik | Uwaga |
|---|---|---|---|
| Płoza, chód, mężczyzna, w dzisiejszej grze: styk nad podłogą | do 20 mm | 42.5 do 42.9 mm, mediana 23.2 do 23.3 | zdrowa stopa w tym samym klipie do 13.2 mm |
| Płoza, bieg, mężczyzna, w dzisiejszej grze: styk nad podłogą | do 20 mm | 105.5 do 106.8 mm, mediana 85.5 do 86.9 | zdrowa stopa w tym samym klipie do 58.0 mm |
| Płoza, chód, kobieta, w dzisiejszej grze: styk nad podłogą | do 20 mm | 32.0 do 32.7 mm, mediana 15.6 do 16.1 | zdrowa stopa w tym samym klipie do 14.1 mm |
| Płoza, bieg, kobieta, w dzisiejszej grze: styk nad podłogą | do 20 mm | 82.9 do 84.6 mm, mediana 75.0 do 76.4 | zdrowa stopa w tym samym klipie do 59.4 mm |
| Płoza, bieg, kobieta, w dzisiejszej grze: przebita spódnica | nie więcej klatek niż zdrowa noga (1) | 7 z 45 klatek | łuk listwy przechodzi przez brzeg spódnicy przy największym zgięciu kolana |
| Płoza, bieg, mężczyzna, w dzisiejszej grze: poślizg przy prędkości postaci 5 m/s | do 170.9 mm (lewa zdrowa noga) | 182.7 do 182.8 mm | zdrowa noga też się ślizga, bo klip biegu jest wolniejszy niż postać |
| Płoza, bieg, kobieta, w dzisiejszej grze: poślizg przy prędkości postaci 5 m/s | do 89.7 mm (lewa zdrowa noga) | 94.3 do 94.8 mm | zdrowa noga też się ślizga, bo klip biegu jest wolniejszy niż postać |
| Płoza, bieg, kobieta, z poprawką ruchu: przebita spódnica | nie więcej klatek niż zdrowa noga (1) | 7 z 45 klatek | łuk listwy przechodzi przez brzeg spódnicy przy największym zgięciu kolana |
| Płoza, bieg, mężczyzna, z poprawką ruchu: poślizg przy prędkości postaci 5 m/s | do 170.9 mm (lewa zdrowa noga) | 227.1 do 227.2 mm | zdrowa noga też się ślizga, bo klip biegu jest wolniejszy niż postać |
| Zmiana wersji stelaz-plecowy, 8 m | do 1 px | 0.62 do 1.48 px | skok w poprzek konturu, najgorszy z 8 kierunków |
| Zmiana wersji stelaz-plecowy, 20 m | do 1 px | 0.88 do 1.62 px | skok w poprzek konturu, najgorszy z 8 kierunków |
| Pole znaku noga-ploza, 3 m, poziomów: 4 | 30% do 200% z 1000 px | trzeci kierunek 8.3 do 9.31×, największy 10.77 do 11.75× | liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek |
| Pole znaku noga-ploza, 10 m, poziomów: 4 | 30% do 200% z 90 px | trzeci kierunek 10.38 do 11.08×, największy 11.2 do 11.5× | liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek |
| Pole znaku pokrywa-ciemienia, 3 m, poziomów: 2 | 30% do 200% z 400 px | trzeci kierunek 0.13 do 0.94×, największy 0.23 do 2.29× | z odzysku za duża (skóra wygolona wokół), na miarę za dyskretna |
| Pole znaku stelaz-plecowy, 3 m, poziomów: 4 | 30% do 200% z 5650 px | trzeci kierunek 2.16 do 4.06×, największy 2.37 do 4.24× | liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek |
| Pole znaku stelaz-plecowy, 10 m, poziomów: 4 | 30% do 200% z 505 px | trzeci kierunek 2.26 do 3.96×, największy 2.27 do 4.38× | liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek |

Przyczyna chodu: karta każe styk 60 mm przed kostką, a zdrowy but toczy się przez czubek ok. 175 mm przed nią. Przy odbiciu gra podnosi piętę, więc krótki styk odrywa się od podłogi. W biegu nawet zdrowy but jest w klipie gry 27 do 58 mm nad podłogą. Obie rzeczy naprawia dopiero poprawka ruchu opisana wyżej.

Skoki wersji: płoza mieści się w 1 px od progów 9 i 23 m. Został stelaż: futerał na miarę do 1,62 px, bo jego limity są najniższe (670, 302, 100, 34) i wszystkie są pełne, oraz z odzysku 1,12 px z 20 m. Równo 1 px dałaby zmiana wersji na miarę z 12 i 33 m zamiast 8 i 20 m (szacunek z zaniku skoku z odległością, bez próby).

## Zdane

- Ubranie i ciało przy stelażu: ręce do 2,5 mm, pasy do 2,8 mm pod ubraniem, 90 klatek na dwóch ciałach.
- Pokrywa: nic nie wystaje ponad płytę, brak szczelin w 72 kierunkach, skłony i skręty głowy 0 mm w ubraniu.
- Kołnierz płozy bez szczelin; stopień: styk na stopnicy; pochylnia 20 stopni: 21,9 mm różnicy styku (karta: 2 cm, w rachunku 21,8 mm). Czubek listwy wchodzi pod górę 35 mm, zdrowy but 58 do 76 mm.
- Przenikanie płozy przy progu 8 mm: mężczyzna do 4,3 mm, kobieta do 6,9 mm ponad zdrową nogę (kolano zgięte najmocniej w biegu).
- Zmiana wersji płozy z 9, 23 i 45 m: do 0,99 px. Pokrywa z 8, 20 i 45 m: do 0,62 px.
- Poziomy różnią się bryłą o 27,6 do 198 mm (próg 26 mm) i w obrazie 8 do 196 razy bardziej niż dwa egzemplarze tego samego poziomu.
- K0: piąty poziom z wymieszanych wartości buduje się na trzech kartach, w czterech mieszankach i czterech wersjach (skład części idzie w całości z jednego poziomu, bo część bez nośnika budowa odrzuca), obraz w `arkusze/8-piaty-poziom.png`; dwa procesy dają te same bajty; kolejność kluczy nic nie zmienia; nazwa poziomu tylko w `polacz.py`.
- Rasteryzator sprawdzony wobec wcześniejszej próby: odchyłka do 9% (granica 10%).
- Pokrywa ciemienia: wszystkie 32 siatki (4 poziomy, 4 wersje, 2 ciała) co do bajtu takie jak w rundzie 1.
- Końce pasów: test w `testy/test_partia1.py`, do tego zły przykład z ramą odsuniętą o 20 mm.
- Złe przykłady padły wszystkie: płyta 5 mm w czaszce, styk 120 mm, ten sam poziom podany jako 1 i 2, L3 bez płozy.

## Trójkąty, wersje L0 do L3 (oba ciała tyle samo)

| Pozycja i poziom | Wynik | Limit | Stosunek do rozpisu | Wynik |
|---|---|---|---|---|
| noga-ploza/odzysk | 898 / 440 / 123 / 35 | 1010 / 454 / 152 / 50 | 1.25 | zdany |
| noga-ploza/seryjny | 794 / 383 / 100 / 35 | 900 / 405 / 135 / 45 | 1.24 | zdany |
| noga-ploza/sluzbowy | 642 / 304 / 93 / 35 | 700 / 315 / 105 / 40 | 1.28 | zdany |
| noga-ploza/na-miare | 454 / 238 / 76 / 40 | 530 / 238 / 80 / 40 | 1.19 | zdany |
| pokrywa-ciemienia/odzysk | 390 / 146 / 68 / 10 | 480 / 216 / 72 / 24 | 1.15 | zdany |
| pokrywa-ciemienia/seryjny | 366 / 115 / 15 / 10 | 390 / 176 / 58 / 20 | 1.31 | zdany |
| pokrywa-ciemienia/sluzbowy | 332 / 132 / 30 / 16 | 340 / 153 / 51 / 17 | 1.38 | zdany |
| pokrywa-ciemienia/na-miare | 104 / 36 / 15 / 10 | 170 / 76 / 26 / 10 | 0.87 | zdany |
| stelaz-plecowy/odzysk | 812 / 442 / 160 / 52 | 1260 / 567 / 189 / 63 | 0.9 | zdany |
| stelaz-plecowy/seryjny | 604 / 300 / 144 / 44 | 1090 / 490 / 164 / 54 | 0.77 | zdany |
| stelaz-plecowy/sluzbowy | 628 / 300 / 132 / 44 | 900 / 405 / 135 / 45 | 0.98 | zdany |
| stelaz-plecowy/na-miare | 664 / 300 / 100 / 32 | 670 / 302 / 100 / 34 | 1.38 | zdany |

## Rozmiar i pamięć

Bajty na trójkąt: noga-ploza 38.9, pokrywa-ciemienia 43.0, stelaz-plecowy 44.9; razem 42.1 (katalog zakłada 40). Pliki partii 606.0 kB, atlas PNG 36.0 kB.
Pamięć: siatki 0.45 MiB, atlas 5.33 MiB bez kompresji albo 1.33 MiB w KTX2. Telefon razem z obsadą 512 px (90 MiB) 95.8 MiB, z obsadą KTX2 (75 MiB) 76.8 MiB, próg 100.

## Czas

| Runda i krok | Minuty |
|---|---|
| 1: K0: czytanie zlecenia, moduły, atlas, zapis, rasteryzator | 12.5 |
| 1: noga-ploza, bryła i obieg 1 | 1.5 |
| 1: pokrywa-ciemienia, bryła i obieg 2 całości | 3.4 |
| 1: stelaz-plecowy, bryła i obieg 3 całości | 3.6 |
| 1: poprawki po oglądaniu, skrypty pomiarów | 6.2 |
| 1: pomiary i poprawki po pomiarach | 16.5 |
| 1: arkusze, zmiana wersji na odległość, testy, filmy i podgląd (z czekaniem w kolejce) | 25.5 |
| 2: poprawki brył, pasów i ruchu płozy, z oglądaniem | 39.2 |
| 2: pomiary, testy i poprawki po nich | 33.4 |
| 2: filmy, arkusze, raport (z czekaniem w kolejce) | 4.2 |
| 3: zawężenie poprawki ruchu, pas na łydce, progi wersji | 14.6 |
| 3: pomiary, filmy i nowe testy silnika | 6.5 |
| 3: arkusze, renderer gry, testy, raport | 4.2 |

Wniosek: sama bryła jednej pozycji z czterema poziomami to 2 do 5 minut, K0 12 minut. Reszta to oglądanie, poprawki, pomiary i kolejka. Skoro K0 już jest, realne są 4 pozycje na partię (jedna trudna z ruchem i trzy proste).

## Karta a budowa

| Karta | Zbudowane | Powód |
|---|---|---|
| Łuk listwy 380 mm | 335 mm od leja do gumy (mężczyzna), 305 mm (kobieta); cała listwa 528 i 489 mm | listwa zaczyna się na półce leja, a czubek jest dłuższy o 45 mm za gumą, żeby zmniejszyć prześwit w chodzie |
| Druga blacha 160 mm | 193 mm po łuku (181 mm na kobiecie), z grubością 198 mm | blacha musi objąć dwie śruby i zejść poza zgięcie |
| Rama 460 × 280 mm | ta sama wysokość, w poprzek zwężona do ok. 243 mm na wąskich barkach | inaczej szyny wchodzą w rękawy |
| Różnica ładunku 1 i 2: 100 mm | 75 mm | rant i klamry podnoszą skrzynkę do 325 mm |
| Płyta równo z czaszką | wierzch 12 do 14 mm nad skórą (na miarę 8,5 mm) | leży na grubości włosów, inaczej włosy przez nią przechodzą |

## Co wygląda źle, arkusz po arkuszu

- Poziomy, płoza: koniec listwy wystaje kilka milimetrów nad górną obejmę; na miarę od tyłu i od przodu pasa prawie nie widać, więc z tych stron łydka jest gładka.
- Poziomy, pokrywa: na miarę prawie znika, widać tylko złotą zapinkę i drobne rowki włosów.
- Poziomy, stelaż: skrzynka i kontener są bardzo proste; kontener służbowy schodzi teraz poniżej ramy, na wysokość bioder.
- Styk, płoza: na poziomie z odzysku blizna ma postrzępiony brzeg, a cień leja jest poszarpany (tak cieniuje rasteryzator).
- Styk, pokrywa: skóra wokół płyty wygląda jak jednolita jasna obwódka, bez przejścia we włosy.
- Styk, stelaż: między barkiem a ramą pas biegnie prosto w powietrzu, bo jest napięty; z bliska widać na nim odcinki.
- Odległości: nocą z 25 m płoza seryjna, służbowa i na miarę zlewają się z tłem; pokrywa z 25 m to kilka pikseli.
- Osoby: u kobiety pas ma małe nacięcie na dolnej krawędzi, a róg dolnej poduszki wystaje obok niego; ciemna skóra i złoto na miarę słabo się odcinają.
- Chód płozy: w środku kroku obie stopy są w klipie gry kilka centymetrów nad podłogą, zdrowy but tak samo; poprawka ruchu tego w chodzie nie zmienia, bo dociąganie obu stóp szarpało kolanem.
- Przed i po: przy odbiciu w chodzie różnica jest mała (guma niżej o ok. 3 cm), w biegu wyraźna.
- Siad i stopień: w siadzie guma i zdrowy but są lekko pod podłogą (klip gry); czubek płozy dochodzi do samego podstopnia.
- Wersje: najprostsza wersja pokrywy z bliska prześwituje skórą (z 45 m niewidoczne), najprostsza płoza jest kanciasta.
- Renderer gry, płoza: kreska obrysu wokół cienkiej listwy jest gruba i ją przyciemnia.
- Renderer gry, stelaż: białe pole z numerem w słońcu się prześwietla, a boki kontenera i pasy są prawie czarne.
- Filmy: płoza w dwóch wersjach obok siebie, stelaż w dzisiejszej grze; w chodzie różnica między połowami jest mała, w biegu wyraźna; listwa płozy nie ugina się pod ciężarem, a ładunek na stelażu jest sztywny i nie drga.
- Spódnica: przy największym zgięciu kolana łuk listwy przechodzi przez jej brzeg; z 3 m od tyłu widać listwę wychodzącą spod brzegu, bez wyraźnej dziury.
- Wersje, płoza na miarę: w trzeciej wersji (od 23 m) pas jest szerszy i bliżej przodu niż w pierwszej, bo lej ma tylko pięć ścian.

## Czego nie sprawdzono

- Cieniowanie arkuszowe z ADR-0142 i ubrania z E10.
- Prawdziwy telefon; pamięć jest policzona, bez pomiaru na urządzeniu.
- Wejście po schodach i po pochylni w ruchu: gra nie ma takich klipów, więc to przymiarka stojącej postaci.
- Osoby z włosami długimi albo spiętymi pod pokrywą.
- Poprawka ruchu: uruchomione 12 plików testów silnika dotyczących nóg i ciała oraz jeden nowy, bez pełnych bramek, mutacji i e2e. Skręcanie w biegu, walka i rany z płozą nie były oglądane.
- Płozę kobiety w ruchu widać tylko na arkuszach, film pokazuje mężczyznę.
- Ślepa ocena: zestaw 10 obrazów po zmianach czeka w `slepa/`, klucz w `slepa-klucz.json`; ocenia ktoś inny, próg 7 z 10.
- `plecak-szkolny` i `lokiec-krazkowy` to część B, nieruszane.

# Partia 1, część B: plecak szkolny i łokieć krążkowy

## Plecak szkolny

Zwykła rzecz, bez poziomów i bez danych rozgrywki. Zastępuje dodatek `bag` (G-2149). Dwa warianty kształtu (dorosły, dziecko) i cztery kolory z dzisiejszej puli. Bryła: korpus z zaokrąglonymi krawędziami, klapa z dwoma paskami, kieszeń, uchwyt, dwie szelki od górnej krawędzi przez barki, pod pachami do dna.

Trójkąty: dorosły 1370 / 508 / 122 / 32, dziecko 1374 / 508 / 122 / 32. Zmiana wersji przy 10, 28 i 63 m, największy skok konturu 0,94 piksela (limit 1).

Największe wartości z co trzeciej klatki, dzisiejszy dodatek z co dziewiątej (mm), mediana szpary w strefie; limit szpary 20, szelek 3. Ręka w plecaku nie ma limitu w zleceniu, więc jest tylko podana. Klipy: stanie, chód, bieg, zwrot w biegu, siad, kucanie.

| Kto i silnik | szpara barki, nowy | szpara pas, nowy | szelki pod ubraniem | ręka w plecaku | szpara barki / pas, dziś | ręka w plecaku, dziś |
|---|---|---|---|---|---|---|
| dziecko civilian, dzisiejsza gra | 7,9 | 3,6 | 0,3 | 3,6 | 45,5 / 12,5 | 4,7 |
| dziecko civilian, gałąź ze skrętem tułowia | 11,2 | 8,8 | 2,3 | 11,9 | 45,7 / 68,9 | 8,5 |
| dorosly civilian, dzisiejsza gra | 7,2 | 3,4 | 0,3 | 0,0 | 45,5 / 12,5 | 4,7 |
| dorosly civilian, gałąź ze skrętem tułowia | 9,4 | 9,1 | 2,3 | 0,3 | 45,7 / 68,9 | 8,5 |
| dorosly mori, dzisiejsza gra | 5,6 | 13,4 | 2,4 | 22,7 | 49,8 / 15,1 | 29,7 |
| dorosly mori, gałąź ze skrętem tułowia | 8,3 | 17,1 | 1,9 | 49,0 | 50,1 / 71,2 | 42,7 |
| dorosly ganger, dzisiejsza gra | 3,8 | 6,8 | 0,0 | 8,4 | 51,5 / 28,5 | 0,0 |
| dorosly ganger, gałąź ze skrętem tułowia | 8,0 | 10,3 | 0,0 | 3,2 | 52,1 / 73,9 | 0,0 |
| dorosly kaito, dzisiejsza gra | 3,8 | 6,5 | 0,0 | 5,6 | 51,5 / 28,6 | 0,0 |
| dorosly kaito, gałąź ze skrętem tułowia | 7,9 | 10,0 | 0,0 | 3,3 | 52,2 / 73,6 | 0,0 |

- Złe przykłady: dzisiejszy dodatek pada w każdym z dziesięciu przebiegów, szelki bez zaczepu też (koniec 15 mm od dna).
- Ręka przecina bok plecaka u kobiety w sukni z pasami (do 23 mm dziś, do 49 mm po zmianie ruchu tułowia) i u dziecka po tej zmianie (12 mm). Dzisiejsze pudełko ma u tej kobiety 30 i 43 mm, więc w nowym ruchu nowy plecak jest o 6 mm gorszy. U mężczyzn ręka zahacza o nowy plecak do 8 mm w dzisiejszej grze, a o pudełko wcale, bo nowy leży bliżej ciała. Przyczyna: jej ramiona wiszą bliżej pleców niż u innych; dalsze zwężanie robi z plecaka walizkę. Do poprawienia odsunięciem ramion w ruchu. Klatki ruchu ze skrętem tułowia pochodzą z gałęzi `feat/tulow-z-klipow` (43a4010d0) i są zapisane w `ruch/przechodnie-skret-tulowia.json`; samą kopię gałęzi usunąłem.
- Kolory: dzisiejszy `bag` podaje wartości z `BAGS` jako kolor wierzchołków bez przeliczenia sRGB, więc gra pokazuje je jaśniej, niż mówi zapis. Paleta plecaka jest przeliczona tak, żeby w grze wyglądał jak dziś.
- Nao nosi w `manifest.json` kolor `#2a2f3a`, spoza czterech kolorów `BAGS`. Paleta go nie ma, więc PR wejścia musi dodać piąty wiersz albo wybrać granatowy.
- Rozbłysk na ścianie plecaka: w ujęciach z tyłu jasność ściany zmienia się między klatkami najwyżej o 1,9 z 255 (dziś 2,7), jasnych pikseli jest do 0,4%. Ten pomiar nie ma złego przykładu, więc rozstrzyga film.
- Włosy Hiny wchodzą końcami w górę plecaka, tak samo jak w dzisiejsze pudełko. Kolizja w pliku nic nie da: `spring-bones.ts` pomija kolizje, w których koniec włosów leży już w pozie spoczynkowej.

### Wejście do gry (osobny PR)

1. Zamiast kształtu `bag` w `model-accessories.ts` siatka z pliku `glb/plecak-szkolny-<wariant>-<ciało>-L0..3.glb`: wczytana raz na ciało i wariant, przypięta do szkieletu postaci (plecak ugina się razem z tułowiem, nie wisi na jednej kości klatki).
2. Kolor: numer z `BAGS` to przesunięcie v o 16 px atlasu, jeden materiał i jeden atlas z częścią A.
3. Dziecko używa wariantu „dziecko” i skali postaci, jak dziś. Gdy ciało nie ma swojego pliku, zostaje `bag`.
4. Wersje na odległość z progami z karty i test, że plecak nie zostaje na postaci po zmianie zestawu.

## Łokieć krążkowy, poziom seryjny

Cięcie 45 mm nad i 55 mm pod osią, dłoń zdrowa. Bęben zmierzony na gotowej siatce: średnica 64,0 mm, długość 58,1 mm. Zewnętrzne krążki trzymają ramię, środkowy przedramię, dwie obejmy na skórze (szczelina 0 mm), pomarańczowe zaślepki w osi.

Trójkąty 744 / 340 / 110 / 36 (karta: ok. 770), pliki 28 / 14 / 7 / 4 kB. Zmiana wersji przy 8, 20 i 45 m, skok do 0,62 piksela.

- Zgięcie 0, 60 i 97° (największe w klipach gry): części się nie przecinają.
- Styk obejm: 117° u kobiet, jak w karcie, ale 106° u mężczyzn, bo mają grubszą rękę. Przy 120° obejmy zachodzą na siebie 3,9 mm (kobiety) i 12,5 mm (mężczyźni). Trzeba ograniczyć zgięcie do 105° albo zrobić węższą obejmę dla grubych rąk.
- W klipach łokieć gry skręca się też wokół innych osi, więc środkowy krążek przechyla się między zewnętrznymi do 9 mm w biegu i 16 mm w kucaniu. Ocena „zdany” w ruchu dotyczy tylko obejm, przechył nie jest do niej wliczony. Z zewnątrz go nie widać, zrobiony mechanizm by się zaciął.
- Złe przykłady: zgięcie 130°, oś pochylona o 40° i obejma o 15% za szeroka padają.

### Porównanie z drugą wersją

Własny plik VRM z łokciem na ciele `base-female` w tych samych kadrach:

`cd W/tmp/b/gra && /home/user/bin/seki-heavy timeout 900 node W/gra/lokiec.ts <katalog wyników> <nazwa>=<plik.vrm>`, gdzie W to katalog partii. Wynik: cztery obrazy po trzy pola 640 × 640 (0, 60, 120°). Mój plik: `podglad/lokiec-krazkowy-seryjny-k.vrm`. Katalog `tmp/b/gra` to kopia repozytorium z jednym dopiskiem w podglądzie (zgięcie łokcia), więc musi zostać.

## Film

`filmy/plecak-szkolny.mp4`, 18 s: dziecko i dorosły, dziś obok nowego, chód, bieg i zatrzymanie, z boku i z tyłu, w silniku z dzisiejszej gry. Nowy leży na plecach i nie faluje; czubki włosów Hiny znikają w klapie. Przyszły ruch ze skrętem tułowia jest zmierzony i na arkuszach, bez filmu.

## Czasy części B

Koniec bryły plecaka i początek łokcia są podane z dokładnością do ok. minuty.

- B: plecak-szkolny, czytanie zlecenia, bryła i pierwsze oglądanie: 14,8 min
- B: lokiec-krazkowy, od zera do pliku gotowego do gry (najkrótsza wersja): 7,0 min
- B: lokiec-krazkowy, obrazy w rendererze gry: 2,0 min
- B: plecak i łokieć razem, pomiary i poprawki (z czekaniem w kolejce): 12,0 min
- B: arkusze, film, testy, raport (z czekaniem w kolejce): 11,7 min

## Co wygląda źle, arkusz po arkuszu

- Plecak, dziecko: końce włosów przecinają górną krawędź klapy i robią z niej postrzępioną linię; dolny pasek szelki załamuje się przy biodrze.
- Plecak, dorosły: z boku między przodem szelki a klatką piersiową widać wąski pasek światła, a w dole pleców plecak odstaje klinem.
- Osoby i kolory: u kobiety brązowy plecak przebija pasmami włosów przez klapę; czarny jest w praktyce szary.
- W ruchu, dziecko: przy pochyleniu w biegu włosy idą sztywno za głową (tak robi arkusz, w grze się kołyszą).
- W ruchu, dorosły: w biegu między plecakiem a lędźwiami jest wąski klin światła.
- Wersje: czwarta wersja łokcia jest z bliska kanciasta, a obejma ma poszarpaną krawędź na skórze (z 45 m niewidoczne).
- Łokieć, bryła: ramiona widełek są proste i cienkie jak na wielkość bębna.
- Łokieć w grze z 0,5 m: bęben w cieniu jest prawie czarny, a obejma w słońcu zlewa się ze skórą i rękawem.
- Łokieć w grze z daleka: z 10 m zostaje pomarańczowa kropka i ciemna przerwa w ręce, czyli to, co zapowiada karta.

## Czego nie sprawdzono

- Prawdziwy telefon, pełne bramki repozytorium, e2e, ślepa ocena.
- Wejście plecaka do gry i zużycie pamięci w tłumie.
- Nao i dzieci z puli: w grze mają ten sam plik ciała co Hina (`civilian.vrm`, skala 0,74–0,76), ale obejrzana jest tylko Hina.
- Długie włosy innych fryzur na plecaku, płaszcze i kurtki, siedzenie na krześle z oparciem.
- Łokieć pod długim rękawem, w walce i na filmie: obrazy są nieruchome, ruch tylko zmierzony.
