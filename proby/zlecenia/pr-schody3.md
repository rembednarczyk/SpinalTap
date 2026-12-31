fix(sim): schody na zboczach bez ziemi na stopniach, równe pasy i latarnia poza przejściem (G-2278, G-2277, G-2279)

**Dla gracza.** Na zboczach ziemia nie przykrywa stopni, stopnie szerokich schodów schodzą się na całej szerokości, na zakrętach są podesty, a latarnia przy schodach zamkowych (802; 246,4) stoi obok biegu.

**Jak.**
- G-2278: grunt pod biegiem jest poziomy w poprzek i ma wysokość z osi biegu (`step-bands.ts`, komórki 0,3125 m). Mur oporowy odpadł, bo naprawia tylko wyższy bok. Na zakręcie, gdzie dwa biegi leżą na sobie, oba są podestem (`step-landings.ts`).
- G-2277: wszystkie pasy biegu czytają grunt na jednej osi; bok przy sąsiednim pasie ma kolor stopnicy.
- G-2279: żadna latarnia nie staje w pasie schodów ani do 2,5 m za jego końcem.

**Dowód.** Stopnie pod ziemią 0,024% powierzchni, nierówne styki pasów 0 z 4568 (S/schody3/po3/po3.json; przed poprawką 7,85%, starsza sonda, S/schody3/przed/biegi.json). Chodzenie Seki po 150 biegach, marsz, bieg i kucanie: tyle samo niedojść co na main (61, 59, 64 z 890 każde; S/schody3/chod2, chod2p). UZUPEŁNIĆ: skan, `pnpm dowod`, mutacje, zdjęcia.

**Czego nie sprawdzono.** Zygzak w888479969 (754-769; -152 do -144) nadal zatrzymuje postać na części torów, jak na main. 11 złotych śladów ruchu i patroli ma nowe hashe. Postój za schodami przy (603,1; -184,6) i (-288,7; -6,5) to ściana budynku, nie teren.
