ADR-0115, commit 2 z planu: teren Lublina liczony per chunk, na żądanie, z wynikiem równym przebiegowi przez całą mapę co do bitu.

## Zmiany
- `lublin/chunk-terrain.ts` (`chunkTerrain`): teren chunka na żądanie. `SHAPED_TERRAIN` to leniwa mapa (`lazyMap`), `WAY_RAMPS` leniwa tablica; rampa drogi liczona dopiero, gdy chunk jej dotyka.
- Pomosty (`underDecks`): chunk liczony razem z komórkami połączonymi wspólnym narożnikiem pod pomostem.
- Szwy (`stitchedChunk` w `seams.ts`): z wcześniejszych szwów brane tylko punkty, które dany szew czyta.
- ADR-0115, sekcja „Wykonanie (commit 2)”: odstępstwo od pkt 6 (rozmiar siatki sąsiada z jego ukształtowanej siatki, więc drugi pierścień sąsiadów), składowa pomostów zamiast „sąsiadów w zasięgu”, szwy po częściach.

## Pomiary
- Chunk: mediana 6, najwięcej 12 z 23 siatek; czas mediana 23 ms, najwięcej 66 ms.
- Cała mapa: 167 ms → 109–153 ms.
- Start (3 pary na zmianę): import `@seki/sim` 1410–1632 → 1473–1851 ms, `setup` 1726–1919 → 1645–1864 ms (szum), `heapTotal` 231,9 → 233,4 MB. Start nie zyskuje jeszcze, bo moduły czytające teren przy imporcie wymuszają całość; zysk przyjdzie z kolejnymi commitami ADR-0115.

## Dowód
- `chunk-terrain.test.ts`: każdy chunk sam w świeżej instancji, trzy kolejności, rampy i 40 losowych układów siatek (także szwy w kształcie T) równe całej mapie co do bitu.
- Sondy mutacyjne: 6 z 7 czerwonych; zielona (węższe okno odczytu właściciela szwu) to zapas bez wpływu na wynik.
- 12 skrótów struktur miasta bez zmian (`SHAPED_TERRAIN` dea3c13e200a06d8), `hashes:check` zgodny, złoty hash nietknięty.
- `pnpm scan:diff origin/main report`: 4786 → 4786, 0 nowych i 0 ubyłych miejsc.
- typecheck, lint, depcheck, build; sim, engine, app, glitch-scan, code-health: 6345 testów zielonych.

## Nie sprawdzone lokalnie
e2e i migawka `npr-perf` (renderer nietknięty, teren równy co do bitu), `pnpm test:coverage`, pamięć przy całym Lublinie. Przegląd topography-curator w toku.

Wzorce: Lazy Load (PoEAA) i Spatial Partition („Game Programming Patterns”); szwy jak w terenie kafelkowym z dopasowaniem krawędzi sąsiadów (Unreal World Partition, landscape components).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
