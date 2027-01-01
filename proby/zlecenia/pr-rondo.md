# fix(sim): pierwszeństwo na rondzie, lądowanie przed autem z tyłu, przystanek po skręcie (G-2327, G-2341, G-2342)

**Dla gracza.** Auta i trolejbusy wjeżdżające na rondo ustępują jadącym po nim i czekają, aż za rondem jest miejsce. Po 8 s czekania wjeżdżają przed tym, kto zwolni łagodnie (reguła gry). Trolejbus po skręcie w Lubartowską staje na przystanku. Auto poza wzrokiem wraca na rozkład tylko tam, gdzie to z tyłu wyhamuje.

**Pomiar, main → gałąź** (8:00, 60 s, 14 ziaren; `S/rondo/m-*.txt`, `k-*.txt`)
- Dmowskiego: postój ponad 40 s w 5 → 0 ziarnach, przejazdy 685 → 699, najechania 0 → 0.
- Mohyły: 1 → 1, przejazdy 679 → 679.
- Cybulskiego: 0 → 0, przejazdy 1121 → 1118, łączny postój 1634 → 2829 s.
- Al. Tysiąclecia i Lubartowska, 6 serii: najechania 1 → 2, przejazdy 4932 → 4927.
- Radiowóz na sygnale przez Cybulskiego, 16 ziaren: średnio 16,1 → 16,7 s (`syr-*.txt`).

**Czerwony test: `traffic-junction-meets`, Cicha, ziarno 8 (1 najechanie, oczekiwane 0).** Auta mijają się na ciasnym łuku Chmielnej (-93; 325), 175 m od Seki. To starszy błąd: w ziarnach 1-24 jest na main w 3, na gałęzi w tych samych 3 i w ziarnie 8 (`m-cicha*.txt`, `k-cicha*.txt`). Odsłaniają go inne chwile lądowań (G-2341). Test bez zmian, potrzebna decyzja.

**Dowód.** `pnpm dowod` dla każdego glitcha: pada bez zmiany, przechodzi z nią. Mutacje: `S/rondo-mut3`, `rondo-mut4`.

**Złote ślady.** traffic-golden: 23 sceny, 18 tylko przez dwa nowe pola stanu (`S/rondo/slady.txt`), nie wpisane.

**Zostaje.** Najechania przy (580; 382) i (742; 343) to osobne błędy.
