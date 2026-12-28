# Partia 1, część A: K0, noga z płozą, pokrywa ciemienia, stelaż plecowy

## Niezdane

| Co | Próg | Wynik | Uwaga |
|---|---|---|---|
| Płoza, chód, mężczyzna: styk nad podłogą | do 20 mm | 42.7 do 43.2 mm, mediana 23.3 do 23.4 | zdrowa stopa w tym samym klipie do 13.2 mm |
| Płoza, bieg, mężczyzna: styk nad podłogą | do 20 mm | 105.5 do 106.8 mm, mediana 85.7 do 87.2 | zdrowa stopa w tym samym klipie do 58.0 mm |
| Płoza, chód, kobieta: styk nad podłogą | do 20 mm | 32.0 do 32.7 mm, mediana 15.6 do 16.1 | zdrowa stopa w tym samym klipie do 14.1 mm |
| Płoza, bieg, kobieta: styk nad podłogą | do 20 mm | 82.9 do 84.5 mm, mediana 75.0 do 76.4 | zdrowa stopa w tym samym klipie do 59.4 mm |
| Płoza, kobieta, bieg: udo przy największym zgięciu | do 8 mm ponad zdrową nogę | 10.9 do 17.8 mm | dwie klatki z 90; fałda pod kolanem, zasłonięta udem |
| Zmiana wersji noga-ploza, 8 m | do 1 px | 1.38 do 2.67 px | skok w poprzek konturu, najgorszy z 8 kierunków |
| Zmiana wersji noga-ploza, 20 m | do 1 px | 0.78 do 1.78 px | skok w poprzek konturu, najgorszy z 8 kierunków |
| Zmiana wersji stelaz-plecowy, 8 m | do 1 px | 0.62 do 4.13 px | skok w poprzek konturu, najgorszy z 8 kierunków |
| Zmiana wersji stelaz-plecowy, 20 m | do 1 px | 2.25 do 4.13 px | skok w poprzek konturu, najgorszy z 8 kierunków |
| Zmiana wersji stelaz-plecowy, 45 m | do 1 px | 0.88 do 1.55 px | skok w poprzek konturu, najgorszy z 8 kierunków |
| Pole znaku noga-ploza, 3 m, poziomów: 4 | 30% do 200% z 1000 px | trzeci kierunek 8.34 do 9.32×, największy 11.01 do 11.81× | liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek |
| Pole znaku noga-ploza, 10 m, poziomów: 4 | 30% do 200% z 90 px | trzeci kierunek 10.47 do 11.1×, największy 11.27 do 11.58× | liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek |
| Pole znaku pokrywa-ciemienia, 3 m, poziomów: 2 | 30% do 200% z 400 px | trzeci kierunek 0.13 do 0.94×, największy 0.23 do 2.29× | z odzysku za duża (skóra wygolona wokół), na miarę za dyskretna |
| Pole znaku stelaz-plecowy, 3 m, poziomów: 4 | 30% do 200% z 5650 px | trzeci kierunek 2.17 do 3.98×, największy 2.48 do 4.23× | liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek |
| Pole znaku stelaz-plecowy, 10 m, poziomów: 4 | 30% do 200% z 505 px | trzeci kierunek 2.25 do 4.04×, największy 2.38 do 4.26× | liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek |

Przyczyna chodu: karta każe styk 60 mm przed kostką, a zdrowy but toczy się przez czubek ok. 175 mm przed nią. Przy odbiciu gra podnosi piętę, więc krótki styk odrywa się od podłogi. Dłuższy czubek i większy promień łuku dały kilka milimetrów. Naprawa należy do ruchu (dociąganie płozy do podłogi albo własny klip). W biegu nawet zdrowy but jest w klipie gry 27 do 58 mm nad podłogą.

Skoki wersji to głównie znikające poduszki, zawartość skrzynki i kołnierz leja. Drugi przebieg zmniejszył największy skok płozy z 4,3 do 2,7 px, a na 8 m trzy stelaże mieszczą się już w 1 px (przedtem 3,4 do 3,6 px). Futerał na miarę dalej skacze o 4,1 px, bo jest przy samym limicie trójkątów. Reszta wymaga wyższych limitów wersji L1 i L2 albo dalszych progów.

## Zdane

- Ubranie i ciało przy stelażu: ręce do 2,5 mm, pasy do 2,4 mm pod ubraniem, 90 klatek na dwóch ciałach.
- Pokrywa: nic nie wystaje ponad płytę, brak szczelin w 72 kierunkach, skłony i skręty głowy 0 mm w ubraniu.
- Kołnierz płozy bez szczelin; stopień: styk na stopnicy; pochylnia 20 stopni: 21,7 mm różnicy styku (karta: 2 cm, w rachunku 21,8 mm). Czubek listwy wchodzi pod górę 35 mm, zdrowy but 58 do 76 mm.
- Przenikanie płozy na mężczyźnie do 4,3 mm przy progu 8 mm.
- Poziomy różnią się bryłą o 27,6 do 198 mm (próg 26 mm) i w obrazie 8 do 196 razy bardziej niż dwa egzemplarze tego samego poziomu.
- K0: piąty poziom z wymieszanych wartości buduje się na trzech kartach, w czterech mieszankach i czterech wersjach (skład części idzie w całości z jednego poziomu, bo część bez nośnika budowa odrzuca), obraz w `arkusze/8-piaty-poziom.png`; dwa procesy dają te same bajty; kolejność kluczy nic nie zmienia; nazwa poziomu tylko w `polacz.py`.
- Rasteryzator sprawdzony wobec wcześniejszej próby: odchyłka do 9% (granica 10%).
- Złe przykłady padły wszystkie: płyta 5 mm w czaszce, styk 120 mm, ten sam poziom podany jako 1 i 2, L3 bez płozy.

## Trójkąty, wersje L0 do L3 (oba ciała tyle samo)

| Pozycja i poziom | Wynik | Limit | Stosunek do rozpisu | Wynik |
|---|---|---|---|---|
| noga-ploza/odzysk | 888 / 384 / 114 / 40 | 1010 / 454 / 152 / 50 | 1.23 | zdany |
| noga-ploza/seryjny | 780 / 338 / 92 / 40 | 900 / 405 / 135 / 45 | 1.22 | zdany |
| noga-ploza/sluzbowy | 656 / 294 / 100 / 40 | 700 / 315 / 105 / 40 | 1.31 | zdany |
| noga-ploza/na-miare | 512 / 234 / 74 / 40 | 530 / 238 / 80 / 40 | 1.35 | zdany |
| pokrywa-ciemienia/odzysk | 390 / 146 / 68 / 10 | 480 / 216 / 72 / 24 | 1.15 | zdany |
| pokrywa-ciemienia/seryjny | 366 / 115 / 15 / 10 | 390 / 176 / 58 / 20 | 1.31 | zdany |
| pokrywa-ciemienia/sluzbowy | 332 / 132 / 30 / 16 | 340 / 153 / 51 / 17 | 1.38 | zdany |
| pokrywa-ciemienia/na-miare | 104 / 36 / 15 / 10 | 170 / 76 / 26 / 10 | 0.87 | zdany |
| stelaz-plecowy/odzysk | 788 / 502 / 120 / 40 | 1260 / 567 / 189 / 63 | 0.88 | zdany |
| stelaz-plecowy/seryjny | 580 / 360 / 128 / 52 | 1090 / 490 / 164 / 54 | 0.74 | zdany |
| stelaz-plecowy/sluzbowy | 604 / 360 / 128 / 36 | 900 / 405 / 135 / 45 | 0.94 | zdany |
| stelaz-plecowy/na-miare | 668 / 284 / 92 / 28 | 670 / 302 / 100 / 34 | 1.39 | zdany |

## Rozmiar i pamięć

Bajty na trójkąt: noga-ploza 38.9, pokrywa-ciemienia 43.0, stelaz-plecowy 45.2; razem 42.3 (katalog zakłada 40). Pliki partii 605.4 kB, atlas PNG 35.8 kB.
Pamięć: siatki 0.45 MiB, atlas 5.33 MiB bez kompresji albo 1.33 MiB w KTX2. Telefon razem z obsadą 512 px (90 MiB) 95.8 MiB, z obsadą KTX2 (75 MiB) 76.8 MiB, próg 100.

## Czas

| Krok | Minuty |
|---|---|
| K0: czytanie zlecenia, moduły, atlas, zapis, rasteryzator | 12.5 |
| noga-ploza, bryła i obieg 1 | 1.5 |
| pokrywa-ciemienia, bryła i obieg 2 całości | 3.4 |
| stelaz-plecowy, bryła i obieg 3 całości | 3.6 |
| poprawki po oglądaniu, skrypty pomiarów | 6.2 |
| pomiary i poprawki po pomiarach | 16.5 |
| arkusze, zmiana wersji na odległość, testy, filmy i podgląd (z czekaniem w kolejce) | 25.5 |

Wniosek: sama bryła jednej pozycji z czterema poziomami to 2 do 5 minut, K0 12 minut. Reszta to oglądanie, poprawki, pomiary i kolejka. Skoro K0 już jest, realne są 4 pozycje na partię (jedna trudna z ruchem i trzy proste).

## Karta a budowa

| Karta | Zbudowane | Powód |
|---|---|---|
| Łuk listwy 380 mm | 384 mm od leja do gumy (mężczyzna), 348 mm (kobieta); cała listwa 547 i 506 mm | listwa zaczyna się wyżej na leju, a czubek jest dłuższy o 45 mm za gumą, żeby zmniejszyć prześwit w chodzie |
| Druga blacha 160 mm | 193 mm po łuku (181 mm na kobiecie), z grubością 198 mm | blacha musi objąć dwie śruby i zejść poza zgięcie |
| Rama 460 × 280 mm | ta sama wysokość, w poprzek zwężona do ok. 243 mm na wąskich barkach | inaczej szyny wchodzą w rękawy |
| Różnica ładunku 1 i 2: 100 mm | 75 mm | rant i klamry podnoszą skrzynkę do 325 mm |
| Płyta równo z czaszką | wierzch 12 do 14 mm nad skórą (na miarę 8,5 mm) | leży na grubości włosów, inaczej włosy przez nią przechodzą |

## Co wygląda źle, arkusz po arkuszu

- Poziomy, płoza: górny koniec listwy wystaje prosto nad zacisk, a zacisk seryjny jest gruby jak klocek.
- Poziomy, pokrywa: na miarę prawie znika, widać tylko złotą zapinkę i drobne rowki włosów.
- Poziomy, stelaż: skrzynka i kontener są bardzo proste; kontener służbowy sięga do potylicy i zasłania kark.
- Styk, płoza: na poziomie z odzysku blizna ma postrzępiony brzeg, a cień leja jest poszarpany (tak cieniuje rasteryzator).
- Styk, pokrywa: skóra wokół płyty wygląda jak jednolita jasna obwódka, bez przejścia we włosy.
- Styk, stelaż: pas na barku łamie się w kilku miejscach zamiast płynnie leżeć.
- Odległości: nocą z 25 m płoza seryjna, służbowa i na miarę zlewają się z tłem; pokrywa z 25 m to kilka pikseli.
- Osoby: na boku kobiety przez dolny pas przebija mała ciemna plamka; ciemna skóra i złoto na miarę słabo się odcinają.
- Chód płozy: w pięciu z ośmiu klatek gumę widać nad podłogą; surowy klip unosi też zdrowy but.
- Siad i stopień: w siadzie guma i zdrowy but są lekko pod podłogą (klip gry); czubek płozy dochodzi do samego podstopnia.
- Wersje: najprostsza wersja pokrywy z bliska prześwituje skórą (z 45 m niewidoczne), najprostsza płoza jest kanciasta.
- Renderer gry, płoza: kreska obrysu wokół cienkiej listwy jest gruba i ją przyciemnia.
- Renderer gry, stelaż: białe pole z numerem w słońcu się prześwietla, a boki kontenera i pasy są prawie czarne.
- Filmy: obie nogi bywają nad podłogą (tak samo zdrowy but), listwa płozy nie ugina się pod ciężarem, a ładunek na stelażu jest sztywny i nie drga.

## Czego nie sprawdzono

- Cieniowanie arkuszowe z ADR-0142 i ubrania z E10.
- Prawdziwy telefon; pamięć jest policzona, bez pomiaru na urządzeniu.
- Wejście po schodach i po pochylni w ruchu: gra nie ma takich klipów, więc to przymiarka stojącej postaci.
- Osoby z włosami długimi albo spiętymi pod pokrywą.
- Ślepa ocena: zestaw 10 obrazów czeka w `slepa/`, klucz w `slepa-klucz.json`; ocenia ktoś inny, próg 7 z 10.
- `plecak-szkolny` i `lokiec-krazkowy` to część B, nieruszane.
