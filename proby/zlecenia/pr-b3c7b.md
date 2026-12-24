ADR-0115 B3c7b: etykiety spójnych obszarów siatki marszu liczy import (`pnpm map:bake`); trafiają do `AREAS` jako wartości startowe, więc pierwsze wyszukiwanie do celu bez drogi kończy się bez zalewu.

- `packages/app/src/gps/walk-areas.ts`: `windowAreas` (spójne obszary okna z sąsiedztwem A*), `importedAreas` (etykiety strony przy malowaniu z tablicy). Strażnik liczby obszarów strony wyłącza tablicę na stałe i wraca do zalewów z B3c7.
- Tablica `packages/app/src/walk-areas.generated.ts` (`WALK_AREAS`, 3,3 KB), pieczona testem „is the table” w `walk-areas.test.ts` dopisanym do `map:bake`. Bez nowego portu i warstwy kafla.
- `route.ts`, `walk-pages.ts` (`pagedWalkGrid(source, tiles?, table)`), `walk-grid.ts` (wspólne `STEP_DX`, `STEP_DZ`, `shut`).
- Testy według warunków k1657: etykieta z importu równa etykiecie z zalewu na wszystkich 247 obszarach; pierwsza trasa do doków maluje najwyżej 8 stron; nieaktualna tablica się wyłącza.

Liczby: pierwsze wyszukiwanie do doków 66 → 3 strony, 127 799 → 82 pytania o komórki, 380–1762 → 50–71 ms; trasa na róg Podzamcza bez zmian (1340 m). `reach:equal` równe co do bitu, `ring:edge` 0 braków, skan 4809 → 4809, `tables:check` 67 zgodnych, złoty hash bez zmian. `dowod` OK, mutacje 8/8, bramki 7/7.

Obszary dla kuratora: 247, z nich 26 ≥ 400 m²: zachód x −200..1122, Nabrzeże x 2300..2700, pas zachodniego Nabrzeża x 2300..2384 z 60..262 (G-1264), podwórza.

Konflikt z #1706 w `walk-pages.ts` (oba dopiski zostają: `letGo(p)` przed `done[p] = 1`, `labels?.page(p, win)` po malowaniu), ADR-0115 i `docs/tory/lublin-kod.md`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
