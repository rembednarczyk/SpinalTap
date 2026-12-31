fix(sim): schody na zboczach bez ziemi na stopniach, równe pasy i latarnia poza przejściem (G-2278, G-2277, G-2279)

**Dla gracza.** Na zboczach ziemia nie przykrywa stopni, stopnie szerokich schodów schodzą się na całej szerokości, na zakrętach są podesty, a latarnia przy schodach zamkowych (802; 246,4) stoi obok biegu.

**Jak.**
- G-2278: grunt pod biegiem jest poziomy w poprzek i ma wysokość z osi biegu (`step-bands.ts`, komórki 0,3125 m). Mur oporowy odpadł, bo naprawia tylko wyższy bok. Na zakręcie, gdzie dwa biegi leżą na sobie, oba są podestem (`step-landings.ts`).
- G-2277: wszystkie pasy biegu czytają grunt na jednej osi; bok przy sąsiednim pasie ma kolor stopnicy.
- G-2279: żadna latarnia nie staje w pasie schodów ani do 2,5 m za jego końcem.

**Dowód.** Stopnie pod ziemią 0,024% powierzchni, nierówne styki pasów 0 z 4568 (S/schody3/po3/po3.json; przed poprawką 7,85%, starsza sonda, S/schody3/przed/biegi.json). Skan (S/schody3/scan1.log): `walk-blocked` i `steps-strip-ledge` bez nowych miejsc, `steps-riser-norm` 30 -> 24, `steps-count-osm` 16 -> 15; przyjęte do bazy: `steps-tread-sunk` 1 -> 3, `steps-over-ground` 2 -> 3, `steps-under-ground` 0 -> 1. Ścieżka przez górny podest schodów zamkowych: 15 z 18 przejść, main 0 z 18 (S/schody3/walk1, walk1p). Chodzenie Seki po 150 biegach: niedojścia marsz 60, bieg 58, kucanie 63 z 890, main 61, 59, 64 (S/schody3/chod2, chod2p). `pnpm dowod` dla każdego z trzech ID: pada bez zmiany, przechodzi z nią (S/schody3/dowod-g*.log). UZUPEŁNIĆ: mutacje, zdjęcia.

**Do oceny.** Testy `castle-stairs` i `flight-ramps` pomijają punkty przy innych biegach (ich grunt jest teraz ich własny). Skan rysuje stopnie na gruncie z drobnymi komórkami, jak gra.

**Czego nie sprawdzono.** Zygzak w888479969 (754-769; -152 do -144) nadal zatrzymuje postać na części torów, jak na main. 11 złotych śladów ruchu i patroli ma nowe hashe. Postój za schodami przy (603,1; -184,6) i (-288,7; -6,5) to ściana budynku, nie teren.
