Zamyka G-2222, część G-2268. ADR-0143 P3a-3 c. Zgoda użytkownika 30.12: „Same okna w drzwiach muszą mieć głębię spasowaną z sąsiednimi oknami, wykonaj znalezione poprawki i wtedy możemy scalać”.

**Zmiana** obrazu, tylko z `?look=elewacje`: klinika ma portal z kolumnami i tarczą z koziołkiem oraz sieć na dachu, w szybach drzwi widać ten sam pokój co w witrynach. Cokoły są przeszkodą jako część bryły ściany, więc złote ślady ruchu stoją. Przeszkoda (28 cm od lica, po 50 cm z obu stron drzwi) działa też bez `elewacje`, gdzie kolumn nie widać: kto idzie przyklejony do ściany i na nią napiera, staje przed drzwiami. Sąsiednie fronty dostały zworniki, konsole i naczółki.

**Siatka** („zwiększyć limit siatki, aby przeszły”, 29.12): 14 frontów 22 348 trójkątów i 41 961 wierzchołków, telefon 3186.

**Obraz:** `S/pm/p3a3c/ark-koniec.png`. Bez `elewacje` ściana kliniki różni się od main o 0,01 i 0,59 % pikseli, dwa biegi main o 0,08 i 0,76 %.

**Koszt klatki** (bez karty graficznej): `zdobienia` i `prog`: high +9 i +15 %, medium +16 i +9 %, low +13 i +14 %, pamięć obrazów bez zmian (`S/p3a3c-koszt/art`; medium `zdobienia` i high `prog` z dwóch par zamiast trzech).

**Dowód:** `clinic-*` (podłączenie drzwi, szyldu i obręczy w `clinic-door-wiring`), `facade2077*`; mutacje 124 z 129 (`S/p3a3c-mut3`), dwie z pozostałych pięciu zamknięte testem, trzy bez skutku dla gracza (sam znacznik toru i powtórzony warunek w `worn.ts`), osiem mutacji cokołów pada. Bramki: zielone (`S/p3a3c-gates3`).

**Uwaga:** miasto z `elewacje` ma 2 502 381 wierzchołków przy limicie 2,5 mln, tyle samo co w main; test limitu liczy bez `elewacje` (2 480 902).

**Zmienione testy (rundy 1-4):** `facade2077` (limit, kolumny do 0,30 m przy drzwiach kliniki), `-crown*` (sieć na całym grzebieniu), `-inserts` (panele ustępują ozdobom), `-mural` (własna nić), `wall-coat`, `wall-net`, `wall-wear` (liczby po ocenie obrazu), `koi-pond` (miejsce witryny).

**Nie sprawdzono:** karta graficzna, telefon. Odłożone: prześwit, sterczyny i arkady koronki.
