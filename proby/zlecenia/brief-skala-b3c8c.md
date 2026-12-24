# Brief: ADR-0115 B3c8c (pamięci renderera puszczane z kaflem)

Rola: lublin-rozrost. Gałąź `feat/mapa-kafle-b3c8c` od origin/main (66380d6f, po B3c8b3b #1682). Tylko nowe commity, bez amend/reset, bez push. Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c8c-raport.md`. Budżet startu 40 tys. tokenów.

## Cel (ADR-0115, „Etapy”, wiersz B3c8c)
Pamięci renderera (engine): `perMapChunk`, `places` w `steps-osm`, widoki trzymane (`scenery-held`), czytelnicy per chunk z licznikiem `left` (jak `entered`), `planSiteSigns` przy rozruchu poza startem; oraz `DOGS` (`robodogs.ts`, sim) z listy b2. Kryterium: migawka NPR bez zmian, złoty hash bez zmian. Gra dalej nie włącza zwalniania (B3c8d). Limit ok. 25 plików, twardy: przy większym zakresie oddaj spójną część z zielonymi bramkami i opisz resztę (podział c1/c2 pierwszym commitem `docs:`).

## Wejścia
- ADR-0115: wiersz B3c8c w „Etapy”, sekcje „Wykonanie” B3c8b1 i B3c8b3b jako wzorzec mechanizmu (`TileMemo`, `keptSince`, `tilesLeftCheck`, `routesLeftCheck`), bez czytania całego ADR.
- Mapa kodu toru: `docs/tory/lublin-kod.md` (sekcje kafli i renderera).
- Diff B3c8b3b dla wzorca: `git show 66380d6f --stat`.
- `packages/engine/src/{renderer,npr,effects}` należy do roli Rendering/NPR: zmiany tylko w zakresie pamięci per kafel, bez zmian wyglądu.

## Uwagi z weryfikacji v1682 (do sekcji „Zostaje” ADR w commicie `docs:`, wykonanie w B3c8d)
- test, że dzierżawa zatrzymuje warstwę ruchu kafla, którego treści nie ma w pamięci (mutacja „release bez pominięcia dzierżaw” przeżywa);
- test strumienia, że `release` nie zwalnia warstwy ruchu obok treści chcianej, a jeszcze niepobranej (zbędne pobranie);
- `sweeps` w `traffic-bodies.ts` bez `routesLeftCheck`: zamknąć przed sprawdzaniem sha warstwy przy powrocie kafla;
- komentarz `TrafficLayers.leave` („which makes its index again”) opisuje równoważne `changes++`: popraw, jeśli dotykasz pliku.

## Narzędzia (ADR-0122, w main)
- `pnpm lublin:pomiary --ref origin/main --out <scratchpad>/b3c8c-pomiary` na końcu (HEAD wobec ref w jednym biegu).
- Dowód `pnpm dowod <testy> --files <pliki src> --base origin/main`; mutacje `docs/mutacje/b3c8c.json` i `pnpm mutate` (docs/agenci-kroki/dowod.md).
- `pnpm bench:memo --ref origin/main`.
- Bramki: `pnpm gates --out <scratchpad>/b3c8c-gates --pkgs engine,sim,app`. Migawka NPR: jeden spec `e2e/npr-perf.spec.ts` lokalnie, bez aktualizacji migawki (ma zostać równa).
Ciężkie przez `/home/user/bin/seki-heavy`. Bez npx (pnpm exec), testy z katalogu głównego worktree, nie przełączaj gałęzi w cudzych worktree.

Nie kończ, dopóki każda bramka i pomiar nie da wyniku. Nie kończ tury z „czekam na wynik”. Dokumentacja (ADR-0115 „Wykonanie” i „Zostaje”, mapa kodu toru, backlog przez rej.py) w commicie `docs:` na końcu.
