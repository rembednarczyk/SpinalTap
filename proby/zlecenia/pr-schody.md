## Schody miasta: jasne stopnie, zakryte boki, poziome podesty (G-850, G-847, G-849)

**Dla gracza**
- Schody w całym mieście są z jasnego granitu, jak plac obok. Krawędzie stopni zostają czytelne w dzień, nocą i w `?look=full`, a nocą schody nie świecą mocniej niż plac.
- Z boku biegu nie widać już przerwy między stopniem a ziemią. To sam rysunek, bez nowych kolizji.
- Schody na Zamek mają poziome podesty, a na placu dwa niskie stopnie. Wysokość jest na 65 stopniach z OSM (12, 40 i 13).

**Dowód**
- Nowa kontrola skanu `steps-albedo-drift` (baza 0), testy boków i schodów zamkowych padają bez zmian.
- Skan kafla 3_1: z bazy `steps-riser-norm` zeszło 7 wpisów schodów zamkowych, nowych brak.
- Boki to 6918 trójkątów w całym mieście (pomiar przed poprawką terenu).

**Do decyzji: dwa złote skróty**
`determinism` i `determinism-cars` stoją. Zmieniają się `map-ground-golden` (barwa i boki schodów) oraz `ground-cut` dla `podzamcze-1-0` (siatka terenu 1,25 m zamiast 2,5 m). Wartości nie wpisałem; proponowane są w raporcie.

**Ograniczenia**
- Teren zmienia się też do ok. 2 m poza schodami (jedna kratka siatki).
- Górny podest leży do 0,6 m niżej niż w imporcie, żeby stopnie trzymały normę.
- Koszt klatki i pełne e2e niesprawdzone.
