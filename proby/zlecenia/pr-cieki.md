## BDOT10k etap 3 i 4: cieki (reguła importu) i pomiar mostów

- `pnpm gugik:waterways` wyciąga cieki BDOT10k na powierzchni do `data/gugik/cieki.json`.
- Reguła `tools/osm-import/src/bdot-waterways.ts`: mały ciek OSM (strumień, rów, kanał) blisko jednego cieku BDOT (każdy punkt do 12 m, średnio dalej niż 3 m) dostaje przebieg BDOT. Pomija kursy rzeczne i szersze niż 5 m, wymaga wycinka BDOT co najmniej 0,8 długości drogi OSM (uwagi kuratora: rów w815441384 przy Bystrzycy).
- Dziś przenosi się tylko rów w995914397 w Nabrzeżu (10_1), który leży pod łęgiem i sceną doków, więc kafle są bajt w bajt bez zmian.
- Pomiar: Czechówka i Bystrzyca 0,6–1,4 m od BDOT, zbiorników do dodania brak; mosty, wiadukty i kładki zgodne z OSM i ortofoto (wiadukt Zamkowej zostaje w wersji OSM).
- Kurator: UWAGI uwzględnione; wpisy T-404 (rów, celowe) i T-406 (Czechówka pod trawą, do poprawy, G-1506).

**Sprawdzone:** testy reguły 6/6 (padają bez nowych warunków), przeliczenie kafli bez zmian, `pnpm gates` zielone, złoty hash bez zmian.

**Nie sprawdzone:** zrzuty w grze, e2e lokalnie. Uwaga: numer T-404 koliduje z PR #1824 i gałęzią słupków BDOT; przenumerowanie przy scaleniu.

