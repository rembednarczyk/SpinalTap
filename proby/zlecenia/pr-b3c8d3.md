## Co
ADR-0115 B3c8d3 (mniejszy spójny zakres; `keptSince` dla chunka bez kafla przeniesiony do B3c8d3b):

- Stały spec `e2e/tiles-memory.spec.ts` (grupa 4): trasa start → wschód nabrzeża → start; sterta JS po GC przez CDP, kafle w pamięci przez `window.__seki.tiles()`; kafle startu wychodzą na nabrzeżu, wracają te same, sterta po powrocie najwyżej +10%, zero klatek postoju po teleporcie (`SessionLoop.heldFrames`, v1657). Liczby w załączniku `heap.json`.
- sim: tylko odczyt `MapTileStream.inMemory`.
- app: `reset` trackera GPS puszcza dzierżawy stron czekających na kafle (`WalkGrid.release`).
- Test sesji metra jedzie do przyjazdu: obie dzierżawy puszczone, 7 kafli startu wychodzi przy peronie.

## Liczby (lokalnie)
Sterta: start 733,6 MB, nabrzeże 372,3 MB, powrót 749,2 MB (+2,1%). Kafle treści 12 / 4 / 12. Klatki postoju 0 / 0 / 0.

## Sprawdzone
- `pnpm gates --pkgs sim,app` 7/7 zielone, hashe bez zmian; nowy spec e2e zielony lokalnie; `pnpm mutate docs/mutacje/b3c8d3.json` 3/3 sond pada.

## Niesprawdzone
- Czas speca na runnerze CI (lokalnie ok. 4,3 min, limit speca 420 s).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
