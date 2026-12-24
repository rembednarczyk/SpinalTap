# Brief: weryfikacja PR #1706 runda 3 (B3c8d po v1706b: zegar portu)

Rola: change-verifier. Gałąź `feat/mapa-kafle-b3c8d`, head 121caefa (po scaleniu main z #1707, #1708, #1710). Worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-a63363561057bfaa0` (tylko czytaj; własne próby: `git fetch origin feat/mapa-kafle-b3c8d && git checkout -b v1706c FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1706c-raport.md`. Budżet startu 20 tys. Lekka runda: tylko to, co zmieniło się od Twojej rundy 2 (`scratchpad/v1706b-raport.md`, model `v1706b-h1.py`).

## Wejścia
- Diff rundy: `git diff d47908f5..FETCH_HEAD -- packages/` (d91091d5 zegar portu w `map-tiles-fetch.ts`, test kolejki 6 połączeń) i scalenie #1708 w `packages/app/src/gps/walk-pages.ts`.
- Raport autora `scratchpad/skala-b3c8d-raport.md`, sekcja „Runda v1706b”.
- CI: `gh api "repos/rembednarczyk/SpinalTap/commits/121caefa4403750d64c377a792de23b884933d91/check-runs?per_page=100"`.

## Sprawdź
1. Zegar portu na Twoim modelu kolejki HTTP/1.1 (50, 100, 140 KB/s): żaden plik nie pada przy wolnym, płynącym łączu; całkowity zastój portu pada po `TILE_IDLE_MS` i przerywa wszystkie żądania; zegar kasowany, gdy port pusty. Koszt opisany przez autora (pojedynczy zastój wychodzi dopiero, gdy stanie cały port): czy realnie może zawiesić start (np. jedno żądanie wisi bez końca przy płynącym porcie, potem port pusty — czy wtedy pada).
2. `walk-pages.ts` po scaleniu #1708: oba dopiski (`letGo(p)` przed `done[p] = 1`, `labels?.page(p, win)` po malowaniu), `letGo` nie czyści `areas.label`; testy gps i walk zielone (`pnpm reach:equal origin/main` raz).
3. CI: e2e (w tym `npr-perf` :112, :163) i Unit test time zielone na 121caefa; jeśli CI trwa, oceń kod i przeczytaj wynik na końcu.

Nie edytujesz kodu. Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Ciężkie przez seki-heavy. Nie przełączaj gałęzi w cudzych worktree. Nie pushujesz. Nie kończ, dopóki każde sprawdzenie nie da wyniku; nie kończ tury z „czekam na wynik”.
