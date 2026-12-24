Krok B3c6d1e łańcucha Lublina (ADR-0115): teren chunka czyta tylko chunki, które się z nim stykają, zamiast całej grupy Śródmieścia.

- Teren chunka liczy się z własnej siatki i wiersza tablicy `TERRAIN_BAKE` (`terrain-bake.generated.ts`, `pnpm map:bake`). Tablica trzyma pokłady według właściciela, rampy przyczółków, końce stromych dróg i łaty punktów przesuwanych przez spadki pod pokładami i szwy.
- Rampy, schody i strome drogi biorą tylko elementy w `ITEM_REACH`. Właściciela ustala się przy elemencie. Pamięci zapisują wynik dopiero po sukcesie.
- Zasięg terenu i `groundY` spadł z 693 m do 20 m, pokładów z 449 m do 0 m. Granica jest liczona wzorem `terrainReach` (87,3 m).
- `CONTENT_REACH` przepieczony. Pierścień kafli bez zmian, bo trzymają go auta zaparkowane, bariery i ulica (kolejne kroki).
- Wynik gry równy main: złoty hash bez zmian, hashe zgodne, orto 0, pomosty 19, skan 4809 bez nowych miejsc, tablice 67/67, `test:rerun` 4959 testów zielone.
- ADR-0115: sekcja „Wykonanie (B3c6d1e)”, poprawki Z4.

Wymaga przeglądu `topography-curator`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
