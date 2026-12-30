## Poziome podesty schodów zamkowych i postać na wierzchu stopni (G-849, G-2276)

**Dla gracza**
- Schody zamkowe mają poziome podesty, a cała wysokość jest na stopniach z OSM (12, 40 i 13).
- Na długich schodach Starego Miasta i Podzamcza Seki nie idzie już w środku stopni: między stopniami są podesty, liczba stopni ta sama.

**Jak**
- Komórka siatki gruntu może mieć drobniejsze wysokości (`TerrainGrid.fine`). Schody zamkowe układają się tylko w swoich komórkach, reszta mapy ma grunt bit w bit jak dotąd (test na próbkach całego kafla).
- G-2276: grunt z NMT był dobry, źle leżał bieg (wszystkie stopnie przy dole, dalej poziomo). Gdy bieg stanąłby wyżej niż 0,45 m nad gruntem, wchodzą podesty.

**Dowód**
- Złote ślady ruchu i policji, przyczółki i `map-ground-golden` bez zmian.
- Nowa kontrola skanu `steps-over-ground`: w bazie 2 biegi bez liczby stopni w OSM (0,58 i 0,48 m, grunt załamuje się w połowie biegu). Z `steps-riser-norm` schodzi 7 wpisów.
- Zmienia się wysokość 5 latarni i 2 koszy przy schodach zamkowych.
- `drone-low-pool-sunk` na poprzedniej gałęzi padł na limicie 20 s, nie na znalezisku; osobno przechodzi.

**Do decyzji**
`ground-cut.test.ts`, `podzamcze-1-0`: `12 06dee386` → `12 326cd7b0` (siatka terenu tego kafla ma teraz drobniejsze komórki pod schodami).
