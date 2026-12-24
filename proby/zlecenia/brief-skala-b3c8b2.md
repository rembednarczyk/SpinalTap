# Brief: ADR-0115 B3c8b2, reszta pamięci treści w sim

Rola: lublin-rozrost. Gałąź `feat/mapa-kafle-b3c8b2` od `origin/main` (3b08a3e0 lub nowszy, z B3c8b1 #1667). Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c8b2-raport.md`.

## Cel
Wiersz B3c8b2 planu ADR-0115 (ok. linia 1461): bariery z warunkami v1635, tłum, `furniture-index`, `WORLD_STREET_PROPS`, `STREET_PROPS_ON_WALLS`, `MAP_GAME_PROPS`, `SCENE_PROPS`, `terrain-items`, `foot-zones`, leniwe punkty (decyzja z planu: trzymają tylko liczby, kafel wraca ten sam po sha). Mechanizm z b1 (`TileMemo`, `lazyHeld`, `byChunk`, `tilesLeftCheck`, `keptSince`). Gra dalej nie włącza `release`.

## Wejścia
- `docs/adr/0115-sceneria-i-id-per-kafel.md`: wiersze B3c8b1–b3, „Wykonanie (B3c8b1)” z „Zostaje” (ok. linia 3700).
- Mapa kodu toru: `docs/tory/lublin-kod.md`.
- Raport weryfikatora b1: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1667-raport.md`, sekcja „keptSince i pamięci wielochunkowe” (znalezisko `DeckGround.pieces`, decks.ts:200-206).
- Test b1 jako wzór: `packages/sim/test/tile-memories.test.ts`.

## Warunki
- warunek (v1635): `BARRIER_CUTS`, linie barier przez granicę chunka dokładnie raz po powrocie kafla, T-251 bez zmian;
- warunek (v1667): `DeckGround.pieces` (WeakMap po LublinGroundData) liczy kawałki pomostów z biegów chunków innych kafli: albo pamięć ma `madeOf` z tymi chunkami, albo test pokazuje, że wynik nie zależy od cudzych kafli; popraw nieścisły komentarz decks.ts:200-202;
- każda nowa pamięć w `tile-memories.test.ts` (po `vi.resetModules`), mutacja zdejmująca jej czyszczenie daje czerwień;
- przy ponad 25 plikach podziel dalej (b2a, b2b) w pierwszym commicie `docs:` i zrób tylko pierwszą część.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Bramki: `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c8b2-gates --pkgs <pakiety zmiany>`, czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Pomiary jak w b1: sterta w node (start -> wschód nabrzeża, z `release` i bez), `tiles:measure`, `reach:equal origin/main`, `ring:edge`, skan.
- Złoty hash zgłaszasz, nie zmieniasz. Rejestry przez `rej.py` w ostatnim commicie `docs:`, potem `python3 -I tools/rejestry/rej.py index`.
