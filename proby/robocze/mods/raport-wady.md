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
