fix(sim): schody na zboczach bez ziemi na stopniach, równe pasy i latarnia poza przejściem (G-2278, G-2277, G-2279)

**Dla gracza.** Na zboczach ziemia nie przykrywa stopni, stopnie szerokich schodów schodzą się na całej szerokości, a latarnia przy schodach zamkowych (802; 246,4) stoi obok biegu.

**Jak.**
- G-2278: grunt pod biegiem jest poziomy w poprzek i ma wysokość z osi biegu (`step-bands.ts`, komórki 0,3125 m). Teren obok zmienia się najwyżej do 1 m od biegu. Mur oporowy odpadł, bo naprawia tylko wyższy bok. Na zakrętach wyższy bieg schodzi do niższego stokiem.
- G-2277: wszystkie pasy biegu czytają grunt na jednej osi, a schody zamkowe dostały drobniejsze komórki.
- G-2279: żadna latarnia nie staje w pasie schodów ani do 2,5 m za jego końcem.

**Dowód.** UZUPEŁNIĆ po nowym wypieku: S/schody3/po2/po2.txt (udział stopni pod ziemią; przed 7,85%, S/schody3/przed/biegi.json), styki pasów, `pnpm dowod`, mutacje.

**Czego nie sprawdzono.** Zygzak w888479969 (754–763; -150 do -146): trzymetrowe pasy trzech biegów nakładają się i ziemia nadal wchodzi na część stopni. Postój za schodami przy (603,1; -184,6) i (-288,7; -6,5) to ściana budynku na końcu schodów, nie teren.
