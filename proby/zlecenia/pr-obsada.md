**Zgoda użytkownika na scalenie po poprawkach: 31.12. Niezależna kontrola 2: przyjęte.**

**Co się zmienia dla gracza.** Dorośli (postacie z imieniem, przechodnie, gangerzy, policja) chodzą, biegają, robią przewrót i wstają z pełnym ruchem barków, pleców, dłoni i stóp, tak jak Seki od #2211 (G-2252, ADR-0145 etap 2). Mają go do 18 m od kamery, najwyżej czworo w ruchu naraz, najbliżsi pierwsi; dalej zostaje dzisiejszy ruch, przejście trwa 0,4 s. Długa spódnica Ume, Sachiko, Kiku i Setsuko idzie za nogami. Z plecakiem barki trzymają szelki i idą za klatką piersiową. Dzieci nie mają pełnego ruchu; ciosy obsady (G-2116), ranni, broń w ręku, osłona i auto zostają przy dotychczasowych klipach. `?ruch=dawny` pokazuje stary ruch. Jedna zmiana działa u wszystkich, także u dzieci i z `?ruch=dawny`: przy zatrzymaniu pochylenie pleców schodzi łagodniej (do 5 cm różnicy, u dzieci tylko po sprincie, do 2,3 cm).

**Dowód.**
- Rąbek długiej spódnicy: przy mijaniu nóg do 1,30 szerokości spoczynkowej, najwięcej 1,59; uda w chodzie i biegu nie widać.
- Koszt CPU przy czworgu naraz w chodzie: +0,92 ms na klatkę (sześcioro +1,22), sonda ośmiu osób bez karty graficznej. Kontrola na obciążonej maszynie: chód +0,96, bieg od +1,08 do +1,25 ms.
- Plecak: szelki kobiety w ubraniu najwyżej 0,5 mm w biegu i 1,0 w sprincie (bez poprawki 8,4 mm). Skóra krocza pod spodniami nie jest rysowana, więc nie wychodzi przy wstawaniu (G-2238).
- Nowe testy `full-reach`, `skirt-legs`, `cast-moves`; `full-motion` i `motion-others` przepisane na nową regułę; limity `rise-skin`, `arm-*` i `death-*` bez zmian.

**Zostaje.**
- Wstająca Ume i Sachiko: przez 2 klatki goleń przecina przód spódnicy.
- Pięć wyjątków dłoni Moriego (G-2254): leżenie, śmierć i telefon.

**Nie sprawdzono:** prawdziwy telefon i karta graficzna.
