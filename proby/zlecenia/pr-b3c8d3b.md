## Co
ADR-0115 B3c8d3b:

- `keptSince` dla chunka spoza kafli (hala W-3, Trasa Podziemna): `pnpm map:bake` piecze `OFF_TILE_REACH` (`off-tile-reach.generated.ts`) tą samą sondą co `CONTENT_REACH` (uogólnione `chunkReads`). `MapTileRegistry` trzyma pamięć takiego chunka, dopóki cały jego wiersz jest w pamięci i żaden kafel wiersza nie wyszedł od `since`.
- GPS (uwaga v1740, potwierdzona sondą): po końcu wyszukiwania tracker puszcza dzierżawy siatki swojego zadania (`job.grid.release`), więc zmiana celu nie zostawia dzierżawy strony starego wyszukiwania.

## Sprawdzone
- `pnpm gates` 7/7; `pnpm mutate docs/mutacje/b3c8d3b.json` 5/5; `reach:equal` równe; złoty hash bez zmian.
- Weryfikator vB3c8d3b: PRZYJĘTE (dowód obu zmian, wyścig nowego celu, reguła po wyjściu i powrocie kafla).
- Kurator kB3c8d3b: PRZYJĘTE (wiersze pełne i ciasne, `map:bake` deterministyczny, skan 4809 → 4809).

## Niesprawdzone
- e2e tej zmiany (gracz jej nie widzi).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
