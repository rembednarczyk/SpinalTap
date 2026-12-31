Scalenie czeka na zgodę użytkownika po obejrzeniu filmu (`S/ruch/obsada/film4.mp4`, `film3.mp4`).

**Co się zmienia dla gracza.** Dorośli (postacie z imieniem, przechodnie, gangerzy, policja) chodzą, biegają, robią przewrót i wstają z pełnym ruchem barków, pleców, dłoni i stóp, tak jak Seki od #2211 (G-2252, ADR-0145 etap 2). Mają go do 18 m od kamery, najwyżej czworo w ruchu naraz, najbliżsi pierwsi; dalej zostaje dzisiejszy ruch, przejście trwa 0,4 s. Długa spódnica Ume, Sachiko, Kiku i Setsuko idzie za nogami. Dzieci, ciosy obsady (G-2116), ranni, broń w ręku, osłona i auto bez zmian. `?ruch=dawny` pokazuje stary ruch.

**Dowód.**
- Rąbek długiej spódnicy: przy mijaniu nóg do 1,30 szerokości spoczynkowej, najwięcej 1,59 (sonda `ruch/obsada/dom/p2.txt`); uda spod spódnicy w chodzie i biegu nie widać.
- Koszt CPU przy czworgu w pełnym ruchu naraz: +0,92 ms na klatkę (pięcioro +1,04, sześcioro +1,22; sonda ośmiu osób na przemian z `?ruch=dawny`, `ruch/obsada/dom/tlum4.txt`). Na Krakowskim (limit 5, w pełnym ruchu najwyżej troje) mediana 2,88 ms wobec 2,70 (`ruch/obsada/dom/koszt.log`).
- Testy `full-reach`, `skirt-legs`, `cast-moves`, przepisane `full-motion` i `motion-others`; limity `rise-skin`, `arm-*` i `death-*` bez zmian; mutacje: @MUT@.

**Po nagraniu filmów** wstawanie zmieniło się na 0,1-0,5 s: łydki nie schodzą przy podpieraniu tak nisko, łokieć i buty trzymają się ziemi (`rise-skin`); inaczej wygląda też śmierć w chodzie.

**Zostaje.**
- Wstająca Ume i Sachiko: przez 2 klatki (67 ms) goleń przecina przód spódnicy, wcześniej 5 klatek.
- Pięć wyjątków dłoni Moriego (G-2254) dalej potrzebne: dotyczą leżenia, śmierci i telefonu.

**Nie sprawdzono:** prawdziwy telefon i karta graficzna; pełne testy i e2e liczy CI.
