# Brief: weryfikacja PR #1706 (ADR-0115 B3c8d, gra zwalnia kafle, dzierżawy odczytu)

Rola: change-verifier. Gałąź `feat/mapa-kafle-b3c8d`, head 89d2f898 (po scaleniu main 9675c23e), worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-a63363561057bfaa0` (tylko czytaj, nie przełączaj gałęzi; własne próby w swoim worktree: `git fetch origin feat/mapa-kafle-b3c8d && git checkout -b v1706 FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1706-raport.md`. Budżet startu 20 tys. tokenów.

## Wejścia (najpierw tabele autora, potem własne próby)
- Diff: `git diff origin/main...FETCH_HEAD` (sim `MapTileStream.holdAt`/`pump`, app dzierżawy GPS/wczytanie/metro i `TILE_FETCH_MS`, engine `LanePlanner`, `HeldScenery` G-1272).
- ADR-0115 sekcja „Wykonanie (B3c8d, 13.12)”. Warunki z poprzedniej weryfikacji: `scratchpad/uwagi-b3c8d-z-v1694.md` i `scratchpad/brief-skala-b3c8d.md`.
- Raport autora: `scratchpad/skala-b3c8d-raport.md` (wyniki bramek, mutacji 22/22, dowodu i pomiarów w scratchpadzie, prefiks `b3c8d`). Nie powtarzaj tego, w co nie wątpisz.
- CI: `gh api "repos/rembednarczyk/SpinalTap/commits/89d2f89833cdf0392a2b60b425809864de577c7a/check-runs?per_page=100"`.

## Narzędzia
`pnpm lublin:pomiary`, `pnpm mutate <plik.json>`, `pnpm dowod <test> --files <...> --base origin/main`, `pnpm e2e --bg --out <scratchpad>/v1706-e2e e2e/<spec>.spec.ts` i `pnpm czekaj <scratchpad>/v1706-e2e/e2e.json`. Ciężkie przez `/home/user/bin/seki-heavy`.

## Sprawdź
1. Warunki z `uwagi-b3c8d-z-v1694.md`: każdy spełniony albo uczciwie przeniesiony na B3c8d2 (lista w opisie PR).
2. Każdy czytelnik spoza pierścienia (GPS, wczytanie, metro, zbrodnie `crimeInReach`, drony, psy) albo trzyma dzierżawę, albo nie czyta kafla, który może wyjść. Szukaj czytelnika bez dzierżawy, który w grze trafi na błąd „its tile is not loaded”.
3. G-1272: test pada bez 12077e94, przechodzi z nim; czy podobny wyciek nie zostaje dla innych rodzajów scenerii.
4. Kafel wracający: te same wyniki co przed wyjściem; `reach:equal`, `ring:edge`, skan, złoty hash, `hashes:check` bez zmian (topografia bez zmian, dlatego bez kuratora).
5. Koszt: skok na nabrzeże 15,3 → 18,6 s; czy limit 30 s żądania kafla i pętla „obraz stoi” nie dają zawieszenia ani wycieku przy wolnej sieci.

Tylko nowe commity, bez amend/reset (we własnej gałęzi nie commitujesz kodu). Nie kończ, dopóki każde sprawdzenie nie da wyniku. Nie kończ tury z „czekam na wynik”. Bez npx (pnpm exec), testy z katalogu głównego worktree. Nie edytujesz kodu gałęzi. Nie pushujesz.
