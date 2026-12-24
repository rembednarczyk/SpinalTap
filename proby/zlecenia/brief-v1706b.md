# Brief: weryfikacja PR #1706 runda 2 (ADR-0115 B3c8d po v1706)

Rola: change-verifier. Gałąź `feat/mapa-kafle-b3c8d`, head d47908f5, worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-a63363561057bfaa0` (tylko czytaj; własne próby: `git fetch origin feat/mapa-kafle-b3c8d && git checkout -b v1706b FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1706b-raport.md`. Budżet startu 20 tys.

## Wejścia
- Twoja runda 1: `scratchpad/v1706-raport.md`. Raport autora: `scratchpad/skala-b3c8d-raport.md`, sekcja „Runda v1706”.
- Diff rundy: `git diff 89d2f898..FETCH_HEAD` (0ac521de `bring` z `holdAt`, 80ce26bf `LanePlanner` z `pointHeld`, d72cd5a6 `TILE_IDLE_MS`, docs).
- CI: `gh api "repos/rembednarczyk/SpinalTap/commits/d47908f503ea68b348226072757ff822bd29877a/check-runs?per_page=100"` (e2e i Unit test time z CI, nie powtarzaj pełnego e2e).

## Sprawdź
1. Oba e2e (`npr-perf` :112, :163) zielone w CI; jeśli CI jeszcze trwa, oceń kod i zaznacz, że wynik CI czytasz na końcu.
2. `bring` z `holdAt`: czy dzierżawa jest zwalniana po rozstrzygnięciu we wszystkich ścieżkach (także błąd, przerwanie, drugi `bring` w trakcie); czy nie zostaje kafel trzymany na zawsze.
3. `LanePlanner` z `pointHeld`: czy plan nad pamięcią częściową nie daje dronom ani ruchowi drogi przez budynek albo w powietrzu; porównanie z planem nad całym miastem.
4. `TILE_IDLE_MS`: czy stojące żądanie (brak bajtów) dalej pada, a wolne przechodzi; czy zegar jest kasowany przy przerwaniu.
5. Limit 25 plików na PR przekroczony (autor): sprawdź, czy któraś kontrola CI lub reguła repo to blokuje.

Nie edytujesz kodu. Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Ciężkie przez seki-heavy. Nie przełączaj gałęzi w cudzych worktree. Nie pushujesz. Nie kończ, dopóki każde sprawdzenie nie da wyniku; nie kończ tury z „czekam na wynik”.
