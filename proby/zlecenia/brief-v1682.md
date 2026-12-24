# Brief: weryfikacja PR #1682 (ADR-0115 B3c8b3b, warstwy ruchu puszczane z kaflem)

Rola: change-verifier. Gałąź `feat/mapa-kafle-b3c8b3b`, head 2539dc98 (po scaleniu main), worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-acb4a7bcb5b42e769` (tylko czytaj, nie przełączaj gałęzi; własne próby w swoim worktree: `git fetch origin feat/mapa-kafle-b3c8b3b && git checkout -b v1682 FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1682-raport.md`. Budżet startu 20 tys. tokenów.

## Wejścia (najpierw tabele autora, potem własne próby)
- Diff: `git diff origin/main...FETCH_HEAD` (19 plików).
- ADR-0115 wiersz B3c8b3b i sekcja „Zostaje” (grep „B3c8b3b”).
- Raport autora: `scratchpad/skala-b3c8b3b-raport.md`. Wyniki: `scratchpad/b3c8b3b-gates2` (bramki 8/8 na 035cbd9b; potem zmienił się tylko `traffic-route-memories.test.ts`), `b3c8b3b-pomiary/pomiary.txt`, `b3c8b3b-memo/bench-memo.txt`, `b3c8b3b-mutate4`, `b3c8b3b-dowod`, mutacje w repo `docs/mutacje/b3c8b3b.json`. Nie powtarzaj tego, w co nie wątpisz.
- CI: `gh api "repos/rembednarczyk/SpinalTap/commits/2539dc98e5b7f0dcdce0651a1673e0caea91bf7a/check-runs?per_page=100"`.

## Narzędzia (ADR-0122, w main)
`pnpm lublin:pomiary`, `pnpm mutate <plik.json>`, `pnpm dowod <test> --files <...> --base origin/main` (docs/agenci-kroki/dowod.md). Ciężkie przez `/home/user/bin/seki-heavy`.

## Sprawdź
1. Dowód: nowe testy (`traffic-route-memories.test.ts` i testy wyjścia warstw) padają z kodem z main i przechodzą z gałęzią.
2. Mutacje: czy zestaw autora pokrywa `routesLeftCheck` (każda puszczana pamięć: `bendsOf`, `samplesOf`, `stretchesOf` w obu kolejnościach, `pointsBoxes`, plany trolejbusów), przycinanie dziur list, histerezę `toLeave` i pominięcie dzierżaw w `release`. Brakującą mutację, która nie pada, zgłoś.
3. Duch trasy: opróżniony duch to ten sam obiekt; czy żaden czytelnik nie trzyma odniesienia do starej geometrii (odczyt ducha = 0 w pomiarach). Trasa wracająca daje te same wyniki co przed wyjściem (determinizm, złoty hash bez zmian).
4. Pominięcia autora: plany patroli i `sweeps` w `traffic-bodies.ts` nie puszczają tras. Oceń uzasadnienie z ADR; realny wyciek albo odczyt martwej trasy to warunek.
5. Warunki v1677 (M1, M2, M4, M7) spełnione.
6. `keptSince` dla chunków bez kafla i id przy powrocie kafla z inną treścią: oceń, czy osiągalne dziś (gra nie włącza zwalniania); jeśli nie, uwaga do B3c8c/d, nie warunek.

Tylko nowe commity, bez amend/reset (we własnej gałęzi v1682 nie commitujesz kodu). Nie kończ, dopóki każde sprawdzenie nie da wyniku. Nie kończ tury z „czekam na wynik”. Bez npx (pnpm exec), testy z katalogu głównego worktree. Nie edytujesz kodu gałęzi.
