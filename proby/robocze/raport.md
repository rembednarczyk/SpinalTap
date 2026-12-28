# Partia 1, część A: K0, noga z płozą, pokrywa ciemienia, stelaż plecowy

## Runda 2: rozliczenie wad z niezależnej oceny

Poprawka ruchu (wady 1 i 2) jest propozycją dla silnika gry: `ruch/dociaganie-do-podlogi.patch`, cztery pliki w `packages/engine/src/renderer`, pasuje do main 294a68a1e. Nie ma jej w repo, więc w dzisiejszej grze płoza dalej wisi nad podłogą. Reszta jest w bryłach tej partii.

| Nr | Wada | Próg | Runda 1 | Teraz | Wynik |
|---|---|---|---|---|---|
| 1 | Płoza, chód: guma nad podłogą | do 20 mm | 43 (m), 33 (k) | 13,1 (m), 14,4 (k) z poprawką ruchu; bez niej jak przedtem | zdany tylko z poprawką silnika |
| 2 | Płoza, bieg: guma nad podłogą | do 20 mm | 107 (m), 84 (k), zdrowy but 58 | 11,2 (m), 14,0 (k), zdrowy but do 11,1 z poprawką ruchu; bez niej jak przedtem | zdany tylko z poprawką silnika |
| 3 | Kobieta, bieg, zgięcie pod kolanem | do 8 mm ponad zdrową nogę | 11 do 18 | 7,5, w klipie dzisiejszym i poprawionym | zdany |
| 4 | Mocowanie listwy na dole leja | dwa punkty, bez szpary | jeden klocek, wolny koniec | tył leja to płaska półka, listwa leży na niej, dwie obejmy (służbowy: jedna wysoka obudowa na dwie śruby) | poprawione |
| 5 | Na miarę wygląda jak kikut | oględziny | lej z uciętym dnem | lej przechodzi łydką w listwę i kończy się złotą skuwką, bez zacisku | poprawione |
| 6 | Zmiana wersji płozy, 8, 20 i 45 m | do 1 px | 2,7, 1,8 i 0,6 | 1,12, 1,12 i 0,67 px | niezdany o ułamek: z odzysku z 8 m 1,12, służbowy z 8 m 1,12, służbowy z 20 m 1,12 |
| 7 | Z odzysku, prawy pas w powietrzu | do 1 mm od ramy | 9,7 (m), 3,6 (k) | 0,21 mm, pas kończy się na osi prożka, z klamrą | zdany |
| 8 | Na miarę, końce obu pasów | do 1 mm | do 10,5 | 0,86 mm; poprzeczki sięgają teraz rurek ramy (przedtem wisiały 2 cm od nich) | zdany |
| 9 | Seryjny i służbowy, szczelina pas-rama | do 1 mm | 0,4 do 4,5 | 0,45 mm; test na 4 poziomach, 3 wersjach z pasami i 2 ciałach, na bryłach z rundy 1 oblewa | zdany |
| 10 | Załamanie pasa na barku i odstawanie z przodu | 3 do 4 mm | ostre V, ok. 9 mm | pas napięty po łuku barku, 22 odcinki zamiast 17 (na miarę 13), środek taśmy 3,7 mm nad ubraniem (na miarę 4,2) | poprawione |
| 11 | Kobieta, ciemna plamka na dolnym pasie | brak | widoczna | dolna poduszka skrócona ze 170 do 110 mm, ciemnej plamki na pasie nie ma; zostało małe nacięcie na dolnej krawędzi pasa (wchodzi w fałdę kamizelki, do 2,8 mm) i ciemny róg poduszki wystający na kamizelce obok pasa | plamka usunięta, dwie drobne resztki |
| 12 | Służbowy zasłania kark | rama nad barkami | kontener do potylicy | ładunek 50 mm niżej, poprzeczkę i szyny widać z tyłu nad kontenerem | poprawione |
| 13 | Zmiana wersji stelaża, 8, 20 i 45 m | do 1 px | 4,1, 4,1 i 1,6 | 1,48, 1,62 i 0,99 px | niezdany: na miarę z 8 m 1,48, z odzysku z 20 m 1,12, na miarę z 20 m 1,62 |

Co robi poprawka ruchu: silnik czyta spód płozy z siatki (dziś, gdy brakuje jednego buta, porzuca pomiar obu stóp), w chodzie opuszcza płozę tak nisko, jak zszedłby w tej chwili zdrowy but, a w biegu dociąga do podłogi obie stopy, u każdej postaci. Najpierw ustępują biodra (do 8 cm), potem kolano, które zostaje zgięte o co najmniej 20 stopni. Koszt: przy odbiciu w chodzie kolano nogi z płozą obraca się do 22 stopni na klatkę (w klipie gry do 13), czyli żywiej niż zdrowe.

## Niezdane

| Co | Próg | Wynik | Uwaga |
|---|---|---|---|
| Płoza, chód, mężczyzna, w dzisiejszej grze: styk nad podłogą | do 20 mm | 42.5 do 42.9 mm, mediana 23.2 do 23.3 | zdrowa stopa w tym samym klipie do 13.2 mm |
| Płoza, bieg, mężczyzna, w dzisiejszej grze: styk nad podłogą | do 20 mm | 105.5 do 106.8 mm, mediana 85.5 do 86.9 | zdrowa stopa w tym samym klipie do 58.0 mm |
| Płoza, chód, kobieta, w dzisiejszej grze: styk nad podłogą | do 20 mm | 32.0 do 32.7 mm, mediana 15.6 do 16.1 | zdrowa stopa w tym samym klipie do 14.1 mm |
| Płoza, bieg, kobieta, w dzisiejszej grze: styk nad podłogą | do 20 mm | 82.9 do 84.6 mm, mediana 75.0 do 76.4 | zdrowa stopa w tym samym klipie do 59.4 mm |
| Zmiana wersji noga-ploza, 8 m | do 1 px | 0.62 do 1.12 px | skok w poprzek konturu, najgorszy z 8 kierunków |
| Zmiana wersji noga-ploza, 20 m | do 1 px | 0.88 do 1.12 px | skok w poprzek konturu, najgorszy z 8 kierunków |
| Zmiana wersji stelaz-plecowy, 8 m | do 1 px | 0.62 do 1.48 px | skok w poprzek konturu, najgorszy z 8 kierunków |
| Zmiana wersji stelaz-plecowy, 20 m | do 1 px | 0.88 do 1.62 px | skok w poprzek konturu, najgorszy z 8 kierunków |
| Pole znaku noga-ploza, 3 m, poziomów: 4 | 30% do 200% z 1000 px | trzeci kierunek 8.41 do 9.31×, największy 11.07 do 11.75× | liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek |
| Pole znaku noga-ploza, 10 m, poziomów: 4 | 30% do 200% z 90 px | trzeci kierunek 10.49 do 11.08×, największy 11.2 do 11.5× | liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek |
| Pole znaku pokrywa-ciemienia, 3 m, poziomów: 2 | 30% do 200% z 400 px | trzeci kierunek 0.13 do 0.94×, największy 0.23 do 2.29× | z odzysku za duża (skóra wygolona wokół), na miarę za dyskretna |
| Pole znaku stelaz-plecowy, 3 m, poziomów: 4 | 30% do 200% z 5650 px | trzeci kierunek 2.16 do 4.06×, największy 2.37 do 4.24× | liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek |
| Pole znaku stelaz-plecowy, 10 m, poziomów: 4 | 30% do 200% z 505 px | trzeci kierunek 2.26 do 3.96×, największy 2.27 do 4.38× | liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek |

Przyczyna chodu: karta każe styk 60 mm przed kostką, a zdrowy but toczy się przez czubek ok. 175 mm przed nią. Przy odbiciu gra podnosi piętę, więc krótki styk odrywa się od podłogi. W biegu nawet zdrowy but jest w klipie gry 27 do 58 mm nad podłogą. Obie rzeczy naprawia dopiero poprawka ruchu opisana wyżej.

Skoki wersji: największy skok spadł z 4,1 do 1,6 px. Został futerał na miarę, bo jego limity są najniższe (670, 302, 100, 34) i wszystkie są pełne. Równo 1 px dałaby zmiana wersji na miarę z 12 i 33 m zamiast 8 i 20 m albo limit drugiej wersji ok. 360 i trzeciej ok. 130 trójkątów (to szacunek z zaniku skoku z odległością, bez próby). Pozostałe przekroczenia to 1,12 px, czyli jeden stopień siatki pomiaru; zniknęłyby przy progach 9 i 23 m.

## Zdane

- Ubranie i ciało przy stelażu: ręce do 2,5 mm, pasy do 2,8 mm pod ubraniem, 90 klatek na dwóch ciałach.
- Pokrywa: nic nie wystaje ponad płytę, brak szczelin w 72 kierunkach, skłony i skręty głowy 0 mm w ubraniu.
- Kołnierz płozy bez szczelin; stopień: styk na stopnicy; pochylnia 20 stopni: 21,9 mm różnicy styku (karta: 2 cm, w rachunku 21,8 mm). Czubek listwy wchodzi pod górę 35 mm, zdrowy but 58 do 76 mm.
- Przenikanie płozy na mężczyźnie do 4,3 mm przy progu 8 mm.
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

Bajty na trójkąt: noga-ploza 38.6, pokrywa-ciemienia 43.0, stelaz-plecowy 44.9; razem 42.0 (katalog zakłada 40). Pliki partii 604.3 kB, atlas PNG 35.8 kB.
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

- Poziomy, płoza: koniec listwy wystaje kilka milimetrów nad górną obejmę; na miarę cień na jasnej łydce ma schodkowaną krawędź (rasteryzator).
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
- Filmy: płoza nagrana z poprawką ruchu, stelaż w dzisiejszej grze; w chodzie obie nogi bywają nad podłogą, listwa płozy nie ugina się pod ciężarem, a ładunek na stelażu jest sztywny i nie drga.

## Czego nie sprawdzono

- Cieniowanie arkuszowe z ADR-0142 i ubrania z E10.
- Prawdziwy telefon; pamięć jest policzona, bez pomiaru na urządzeniu.
- Wejście po schodach i po pochylni w ruchu: gra nie ma takich klipów, więc to przymiarka stojącej postaci.
- Osoby z włosami długimi albo spiętymi pod pokrywą.
- Wskutek poprawki ruchu zmienia się też bieg postaci bez modyfikacji (stopy schodzą na podłogę). Testy silnika z poprawką: 147 ze 149 zielonych. Dwa padają (bieg z gardą, G-1593, i chód rannego, G-1594), bo wymagają nóg dokładnie jak w klipach; trzeba by zmienić te testy albo zawęzić poprawkę. Pełnych bramek ani e2e nie uruchamiano.
- Ślepa ocena: zestaw 10 obrazów po zmianach czeka w `slepa/`, klucz w `slepa-klucz.json`; ocenia ktoś inny, próg 7 z 10.
- `plecak-szkolny` i `lokiec-krazkowy` to część B, nieruszane.
