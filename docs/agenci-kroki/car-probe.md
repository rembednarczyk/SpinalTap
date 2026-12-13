# Krok: fizyka aut, `pnpm car:probe all --ref`

Sekcja kroku zasad agentów (rdzeń: `docs/agenci-zasady.md`). Czytasz ją, gdy zmieniasz albo weryfikujesz `packages/sim/src/world/vehicle/` (ADR-0122 P2). Narzędzie i rodziny: `tools/car-probes/README.md`.

## Kiedy wołać
- **Autor**, w pętli: rodziny, których dotyczy zmiana, z `--quick` (`pnpm car:probe dips,field --quick --ref origin/main`, ok. 20-60 s na drzewo).
- **Autor**, przed oddaniem pracy: raz pełne `all` przez `seki-heavy`, wynik do katalogu w scratchpadzie:
  `/home/user/bin/seki-heavy pnpm car:probe all --ref origin/main --threads 2 --out <scratchpad>/<zadanie>-car-probe`.
  Pamięć wyników (`tools/seki-cache`, klucz po drzewie kodu) trzyma wynik refu i HEAD, więc druga runda liczy tylko to, co się zmieniło (`baza: z pamięci <klucz>`).
- **Weryfikator** czyta katalog autora (`car-probe.txt`) i puszcza narzędzie sam tylko wtedy, gdy wątpi w wynik albo HEAD się zmienił.

## Co czytać z wyniku
- Pierwsza tabela, `werdykt (niżej lepiej)`: jedna linia na liczbę każdej rodziny, ref | HEAD. Nagłówek podaje liczbę regresji.
- `REGRESJA` przy linii: HEAD gorszy od refu (więcej przewrotek, skoków, rozjazdów, głębsza podłoga w bloku). Każdą regresję autor wyjaśnia w raporcie (świadomy koszt zmiany albo błąd do poprawy); weryfikator nie przyjmuje regresji bez wyjaśnienia. `lepiej` to poprawa.
- Pod werdyktem tabele rodzin i przebiegi, które zmieniły wynik (np. `dip 0.6x5@15 hatchback s1: – → bok`): od nich zaczyna się szukanie przyczyny regresji.
- `car-probe.json`: `regressions` (lista linii z REGRESJA), `verdict`, pełne wiersze obu drzew. Do raportu wklejasz werdykt i ścieżkę katalogu, nie wiersze.
- Kod wyjścia 0 także przy regresjach; 2 to błąd narzędzia (koniec logu Vitesta w komunikacie), nie wynik pomiaru.
