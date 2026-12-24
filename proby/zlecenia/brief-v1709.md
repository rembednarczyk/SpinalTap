# Brief: weryfikacja PR #1709 (ADR-0116 etap 5b: zapis policji v59, załoga radiowozu)

Rola: change-verifier. Gałąź `feat/adr0116-5b-zapis-zaloga`, head 74636caa (po scaleniu main bf5316cf), worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-af9b549c93d564a7f` (tylko czytaj; własne próby: `git fetch origin feat/adr0116-5b-zapis-zaloga && git checkout -b v1709 FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1709-raport.md`. Budżet startu 20 tys.

## Wejścia
- Opis PR (`gh api repos/rembednarczyk/SpinalTap/pulls/1709 --jq .body`), raport autora `scratchpad/policja-5b-raport.md`, bramki `scratchpad/policja-5b-gates2`.
- ADR-0116 (etap 5a „Wykonanie” i 5b), G-1211 grepem w `docs/glitches.md`. Diff `git diff origin/main...FETCH_HEAD`.
- CI: `gh api "repos/rembednarczyk/SpinalTap/commits/74636caae4cdf7a41d355dbe7c1ced87ae053124/check-runs?per_page=100"`.
- Złoty hash 8bf0ead5 → 1d4e735c zmieniony decyzją użytkownika 13.12 (tylko numer wersji); nie kwestionuj decyzji, sprawdź tylko, że z wersją 58 wychodzi poprzedni hash.

## Sprawdź (szukasz powodów, by nie przyjąć)
1. Zapis i wczytanie w każdym etapie wezwania (jazda, `dismount`, załoga w drodze, `remount`, odjazd): stan po wczytaniu równy co do bitu przebiegowi bez zapisu (kilka ziaren, kilka chwil cięcia). Migracja 58→59 na prawdziwym zapisie v58.
2. Walidator `validate-police.ts`: uszkodzony zapis (brak pola, zły klucz załogi, NaN) nie wywraca gry.
3. Załoga: czy wsiada zawsze albo radiowóz odjeżdża po `CREW_WAIT`; czy strażnik nie zostaje w świecie na zawsze ani nie jedzie z radiowozem, gdy go nie było przy drzwiach; LOD i wyjście kafla w trakcie.
4. Odstępstwa autora: reguła w `ganger-perception.ts` (bez heatu Tessen załoga tylko obserwuje) i wyjątek w `crime-system` przy heat 0. Czy nie zmieniają zachowania innych posiłków ADR-0029 (zwykłe wezwanie ochrony bez policji).
5. Czasy nowych testów (do 50% limitu w tempie main).

Nie edytujesz kodu. Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Ciężkie przez seki-heavy. Nie przełączaj gałęzi w cudzych worktree. Nie pushujesz. Nie kończ, dopóki każde sprawdzenie nie da wyniku; nie kończ tury z „czekam na wynik”.
