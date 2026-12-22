# Krok: przeliczenie mapy, `pnpm map:przelicz`

Sekcja kroku zasad agentów (rdzeń: `docs/agenci-zasady.md`). Czytasz ją, gdy zmieniasz importer OSM (`tools/osm-import`) albo dane mapy i musisz odtworzyć wygenerowane tablice (ADR-0122 P18). Pomoc: `pnpm map:przelicz --help`.

## Kiedy wołać
- **Autor**, po zmianie importera albo danych mapy, zamiast sześciu poleceń po kolei: `pnpm map:przelicz --out <scratchpad>/<zadanie>-przelicz` (w tle albo jedną pętlą czekania; każdy krok sam bierze miejsce `seki-heavy`, więc samego narzędzia nie owijasz w `seki-heavy`).
- Kroki, w tej kolejności: `osm:build`, `map:bake:terrain`, `osm:props`, `map:bake`, `bake-fixpoint` (`tools/bake-fixpoint.sh`: obie ostatnie do punktu stałego, najwyżej dwie rundy) i `test-tablic` (`packages/sim/test/baked-terrain.test.ts`). Te same kroki robi `tools/merge-main.sh` po scaleniu main i `pnpm map:refresh` po pobraniu danych. Pliki, które kroki zapisują, wymienia jedna lista: `BAKED_TABLES` w `tools/map-przelicz/src/tables.ts` (G-1906); nowa tablica musi na nią trafić, inaczej pada `tools/map-przelicz/test/tables.test.ts`.
- **Po błędzie** poprawiasz przyczynę i wznawiasz od kroku, który padł: `pnpm map:przelicz --od <krok>` (nazwa albo numer 1–6); kroki przed nim nie idą drugi raz.
- **Weryfikator** czyta katalog autora (`map-przelicz.txt`) i sprawdza, że wygenerowane pliki są w commicie (`git status` czysty po przebiegu).

## Co czytać z wyniku
- Tabela `krok kod czas` na końcu (też `<out>/map-przelicz.txt` i `.json`): `0` przy każdym kroku to przeliczenie pełne; `pominięty` to krok przed `--od` albo po błędzie.
- Przy błędzie kod wyjścia 1, ogon logu kroku (`--tail`, domyślnie 30 linii) i gotowe polecenie wznowienia. Pełny log kroku: `<out>/<nr>-<krok>.log`; czytasz go `grep`/`tail`, nie w całości.
- `bake-fixpoint` z błędem i nazwą pliku znaczy, że tablice nie ustalają się w dwóch rundach (rekwizyty i teren zależą od siebie): to błąd zmiany, nie narzędzia.
- Wygenerowane pliki (`*.generated.ts`, tablice terenu) commitujesz razem ze zmianą importera. Do raportu wklejasz tabelę i ścieżkę katalogu.
- Kod 2 to złe argumenty (np. nieznany krok w `--od`), nic nie zostało uruchomione.
