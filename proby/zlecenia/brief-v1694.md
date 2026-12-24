# Brief: weryfikacja PR #1694 (ADR-0115 B3c8c, pamięci renderera puszczane z kaflem)

Rola: change-verifier. Gałąź `feat/mapa-kafle-b3c8c`, head cc273fc2 (po scaleniu main 5e45a57b), worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-a5a4dc5b51d27a4dc` (tylko czytaj, nie przełączaj gałęzi; własne próby w swoim worktree: `git fetch origin feat/mapa-kafle-b3c8c && git checkout -b v1694 FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1694-raport.md`. Budżet startu 20 tys. tokenów.

## Wejścia (najpierw tabele autora, potem własne próby)
- Diff: `git diff origin/main...FETCH_HEAD` (ok. 13 plików kodu: engine `mapcity/*`, `scenery-held.ts`, `drones/lane-planner.ts`; eksporty `@seki/sim/lublin`).
- ADR-0115 sekcja „Wykonanie (B3c8c, 12.12)” (grep „B3c8c”).
- Raport autora: `scratchpad/skala-b3c8c-raport.md`. Wyniki w scratchpadzie: `b3c8c-gates`, `b3c8c-pomiary`, `b3c8c-memo`, `b3c8c-mutate`, `b3c8c-dowod`, `b3c8c-e2e.log`. Nie powtarzaj tego, w co nie wątpisz.
- CI: `gh api "repos/rembednarczyk/SpinalTap/commits/cc273fc23b78f85cafb6c9e56eba73ad88da07d2/check-runs?per_page=100"` (zielone 12/12).

## Narzędzia
`pnpm lublin:pomiary`, `pnpm mutate <plik.json>`, `pnpm dowod <test> --files <...> --base origin/main`. Ciężkie przez `/home/user/bin/seki-heavy`.

## Sprawdź
1. Dowód: nowe testy padają z kodem z main i przechodzą z gałęzią.
2. Mutacje: czy zestaw autora pokrywa każdą pamięć z sekcji ADR (`perMapChunk`/`tilesLeftCheck` z `keptSince`, `keyedAt`, indeks scenerii, bloki mebli, planer dronów, schody, słupy). Brakującą mutację, która nie pada, zgłoś.
3. Odczyt nad kaflem, który wyszedł, rzuca błąd z nazwą kafla: czy żaden czytelnik w grze nie trafi na to dziś (gra nie włącza zwalniania; B3c8d to włączy). Ryzyko dla B3c8d to uwaga, nie warunek.
4. Kafel wracający daje ten sam wygląd i te same wyniki co przed wyjściem; złoty hash, migawki NPR i budżety bez zmian.
5. Koszt: `bench:memo` i czas klatki bez regresji wobec main.

Tylko nowe commity, bez amend/reset (we własnej gałęzi nie commitujesz kodu). Nie kończ, dopóki każde sprawdzenie nie da wyniku. Nie kończ tury z „czekam na wynik”. Bez npx (pnpm exec), testy z katalogu głównego worktree. Nie edytujesz kodu gałęzi.
