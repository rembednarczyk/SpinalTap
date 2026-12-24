# Brief: weryfikacja PR #1677 (ADR-0115 B3c8b3a, katalog, śpiący i grunt puszczane z kaflem)

Rola: change-verifier. Gałąź `feat/mapa-kafle-b3c8b3`, head 231e3328 (po scaleniu main), worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-a58ecea4513a0bb93` (tylko czytaj, nie przełączaj gałęzi; własne próby w swoim worktree: `git fetch origin feat/mapa-kafle-b3c8b3 && git checkout -b v1677 FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1677-raport.md`. Budżet startu 20 tys. tokenów.

## Wejścia
- Diff: `git diff origin/main...FETCH_HEAD` (ok. 16 plików kodu i testów + docs).
- ADR-0115, wiersze B3c8b3a/b3b w „Etapy” (grep „B3c8b3”), mapa kodu toru `docs/tory/lublin-kod.md` (tylko sekcje kafli).
- Bramki autora: `scratchpad/b3c8b3-gates2` (7/7) i `scratchpad/b3c8b3-gates` (pełny bieg przed aeb334de). Nie powtarzaj. CI: `gh api "repos/rembednarczyk/SpinalTap/commits/231e332864be80ee32b9435a6ff78bf95990d47f/check-runs?per_page=100"` (pełny test:rerun po aeb334de i 35579df3 jest tylko w CI).
- Raport autora w razie wątpliwości: `scratchpad/skala-b3c8b3-raport.md`.

## Narzędzia (ADR-0122, już w main)
- `pnpm lublin:pomiary --ref origin/main --out <scratchpad>/v1677-pomiary` daje naraz reach:equal, ring:edge, tiles:measure, stertę i skan; puść tylko, gdy wątpisz w liczby autora. Ciężkie przez `/home/user/bin/seki-heavy`.
- `pnpm mutate <plik.json>` i `pnpm dowod <test> --files <...> --base origin/main` dla mutacji i dowodu (docs/agenci-kroki/dowod.md).

## Sprawdź
1. Dowód: sonda `carParks: []` w `tiles-leave-session` i nowe testy (`tile-world-memories.test.ts`, scena z okrojonymi wierszami CONTENT_REACH w `tile-memories.test.ts`) padają z kodem z main i przechodzą z gałęzią (`pnpm dowod`).
2. Luki autora: brak mutacji `GentleBlocks.forget`, ulicy bez łańcucha, ponownego rozwiązania miejsc urządzeń. Zrób je (`pnpm mutate`); mutacja, która nie pada, to uwaga albo warunek.
3. Determinizm i zapis: kafel zapominany i liczony od nowa daje te same id (`TileEntityIds.restart`); `keyOf`/`idOf` śpiącego bez liczenia chunka zgodne z liczonym. Złoty hash bez zmian.
4. Ryzyko autora: kafel wracający z inną treścią zmienia id (G-188, postać przypięta poza chunkiem). Oceń, czy dziś osiągalne (kafel wraca po sha); jeśli nie, uwaga do b3b/B3c8d, nie warunek.
5. `bridgeDecksOf` eksportowany dla mutacji: czy nie zmienia zachowania `BRIDGE_DECKS`.

Nie kończ, dopóki każde sprawdzenie nie da wyniku. Nie kończ tury z „czekam na wynik”. Bez npx (pnpm exec), testy z katalogu głównego worktree. Nie edytujesz kodu gałęzi.
