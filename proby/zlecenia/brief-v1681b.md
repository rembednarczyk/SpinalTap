# Brief: weryfikacja PR #1681 runda 3 (ADR-0120 E1: G-1254, G-1263)

Rola: change-verifier. Gałąź `fix/g1254-highestin`, head ab4785f5, worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-acc3651e7a7abef25` (tylko czytaj; własne próby: `git fetch origin fix/g1254-highestin && git checkout -b v1681b FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1681b-raport.md`. Budżet startu 20 tys. tokenów.

## Kontekst
Poprzednia weryfikacja (`scratchpad/v1681-raport.md`, NIE PRZYJĘTE) postawiła trzy warunki. Runda 3 (commity 45b988f7, 527bc7ce, fcaa3b35) spełnia 1 i 2. Warunek 3 (auto z kierowcą nie utyka gorzej niż na main) użytkownik 12.12 wydzielił do G-1267 („Wydziel ratunek”), więc nie jest warunkiem tego PR.

## Wejścia (najpierw tabele autora)
- Raport autora: `scratchpad/g1254-e1-r3-raport.md`; sonda `g1254-e1-r3-probe` (car:probe all pełny wobec 0ed33ab8: 1 regresja mirror > 1e-12 46 → 48, autor: to samo na defefdd0), bramki `g1254-e1-r3-gates` (sim 8/8), dowód `g1254-e1-r3-dowod`, mutacje `g1254-e1-r3-mutate`, sondy pól `g1263r3/`.
- Diff rundy 3: `git diff defefdd0 FETCH_HEAD -- packages/`.
- CI: `gh api "repos/rembednarczyk/SpinalTap/commits/ab4785f5aed902023330a44e3a5933e158d609bb/check-runs?per_page=100"`.

## Narzędzia (ADR-0122, w main)
`pnpm dowod`, `pnpm mutate`, `pnpm car:probe` (docs/agenci-kroki/dowod.md, pomiary.md). Ciężkie przez /home/user/bin/seki-heavy.

## Sprawdź
1. Warunek 1: `standsAt` z gruntem pod najniższym kołem usuwa przyczynę G-1263 (nie tylko objaw na siatce 1,2 m). Spróbuj innej siatki i rozmiaru bloczków niż w teście; obroty w miejscu > 0 to warunek.
2. Warunek 2: test strażnika `!ends` pada przy jego usunięciu (`pnpm mutate`, mutacje autora).
3. Regresja mirror 46 → 48 par > 1e-12: czy to szum zaokrągleń, a nie asymetria nowej logiki (`lines()` niesymetryczne w x z v1681).
4. Poza nigdy nie idzie w górę: czy auto na dachu na polu dalej obraca się najwyżej raz, a rów, garb, półka i zapis bez zmian wobec main.
5. Złoty hash bez zmian.
Ocena G-1267 i G-1268 tylko jako uwaga (wpisy w rejestrze w tym PR).

Tylko nowe commity, bez amend/reset (nie commitujesz kodu gałęzi). Nie kończ, dopóki każde sprawdzenie nie da wyniku. Nie kończ tury z „czekam na wynik”. Bez npx (pnpm exec), testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
