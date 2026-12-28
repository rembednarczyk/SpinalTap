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
=====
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
