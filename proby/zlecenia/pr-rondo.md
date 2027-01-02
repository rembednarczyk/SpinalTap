# fix(sim): pierwszeństwo na rondzie, lądowanie przed autem z tyłu, przystanek po skręcie (G-2327, G-2341, G-2342)

**Dla gracza.** Auta i trolejbusy wjeżdżające na rondo ustępują jadącym po nim i czekają, aż za rondem jest miejsce. Kto stoi przed rondem 4 s, tego wpuszcza jadący, który zwolni łagodnie (reguła gry). Trolejbus po skręcie w Lubartowską staje na przystanku. Auto poza wzrokiem wraca na rozkład tylko tam, gdzie to z tyłu wyhamuje.

**Pomiar, main z łukiem Chmielnej (#2267) → gałąź** (8:00, 60 s, 14 ziaren; `S/rondo/r2/m0-*.txt`, `k2-*.txt`)
- Cybulskiego: łączny postój 1634 → 2009 s (+23%), przejazdy 1121 → 1112, postoje ponad 8 s: 1 → 7, najechania 0 → 0.
- Dmowskiego: postój ponad 40 s w 5 → 0 ziarnach, łączny postój 3798 → 1615 s, przejazdy 685 → 679.
- Mohyły: 1 → 1 ziarno, przejazdy 679 → 681.
- Cicha, ziarna 1-24: 0 najechań (`k0-cicha.txt`, przed ostatnią zmianą ronda), `traffic-junction-meets` zielony bez zmian.

**OTWARTE: radiowóz na sygnale przez Cybulskiego, 15 ziaren: od wjazdu do zjazdu 14,7 → 17,3 s (`syr-m.txt`, `syr-k.txt`).**

**Dowód.** Testy pakietu ronda i mutacje: `S/rondo/mut5`, `mut6`, `mut8`, `mut10`.

**Złote ślady.** traffic-golden: 6 z 23 scen (`S/rondo/slady2.txt`), nie wpisane.

**Zostaje.** Najechanie auta i trolejbusu przy (742; 343) to starszy błąd: ta sama para zderza się na main (`para58b-main.txt`).
