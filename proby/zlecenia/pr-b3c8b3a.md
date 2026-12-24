ADR-0115 B3c8b3a: katalog strumienia, śpiący i grunt puszczają treść kafla razem z nim (krok podzielony na b3a i b3b, d2e9acad; b3b to warstwy ruchu).

- `stream-catalog.ts`: kafel, którego chunk stracił treść, zapominany w całości (`forgetTiles`, `TileEntityIds.restart`); przy następnym pytaniu liczony od nowa z tymi samymi id.
- Śpiący: `idOf` i `keyOf` bez liczenia chunka, miejsca z kluczem zostają rozwiązane.
- `GroundField`: `GroundChunks` puszcza chunk, pokłady, mosty i `GentleBlocks` przez `tilesLeftCheck`, tylko nad miastem.
- Warunki v1669: scena z okrojonymi wierszami `CONTENT_REACH` (M2–M4 czerwone), `chainsNearReads` z ulicami bez łańcucha, `lazyPlace` dwa kształty stanu.
- Testy: `tile-world-memories.test.ts`, sonda `carParks: []` w `tiles-leave-session` (czerwona z katalogiem z main: 609 brył zamiast 518).

Sprawdzone (autor): sterta 244,6 → 244,3 MB bez release, 228,0 → 227,8 z release; `reach:equal` równe, `ring:edge` 0 braków, skan 4809 → 4809, `hashes:check` i złoty hash bez zmian; `pnpm gates` 7/7 po poprawce code-health.
Nie sprawdzone: pełny `test:rerun` po aeb334de i 35579df3 (CI), mutacje `GentleBlocks.forget` i ulicy bez łańcucha, e2e. Weryfikacja: change-verifier.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
