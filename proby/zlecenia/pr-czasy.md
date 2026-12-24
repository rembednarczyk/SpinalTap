Main jest czerwone od 13:02. Pełne przebiegi a0a3d3c9, 16145a99, bfdddd88 i ec7e8f37 miały po jednym albo dwa shardy testów jednostkowych przerwane limitem 20 min, a pozostałe kończyły się po 11–14 min. Przyczyną jest nierówny podział: plik czasów (ADR-0109, #1109) ma 3 dni.

- **Braki w pliku czasów:** 58 plików bez czasu, łącznie 205 s (np. `contract-raid` 49 s, `contract-ambush` 37 s).
- **Pliki wolniejsze niż zapisano:** wiele działa dziś o połowę dłużej (`tessen-hunt-trail` 61 → 93 s, `vehicle-carjack` 45 → 68 s).
- **Obciążenia shardów według dzisiejszych pomiarów:** przy starym podziale 1258, 1279 i 1702 s; przy nowym 1413 s każdy.

`pnpm test-time:refresh` nie miał skąd wziąć danych: artefakty `unit-times` są tylko w zielonych pełnych przebiegach, a dziś zielone były tylko przebiegi samej dokumentacji. Czasy pochodzą więc z logów shardów trzech dzisiejszych pełnych przebiegów main (ec7e8f37, a0a3d3c9, c32a6229), mediana na plik. Format pliku bez zmian.

Ten PR naprawia też czerwone pokrycie w #1233: tam pełny przebieg stracił dwa shardy na limicie czasu i scalone pokrycie `core` spadło poniżej progu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
