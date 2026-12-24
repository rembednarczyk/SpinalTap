# Brief: weryfikacja PR #1711 (G-1265, para przeciwna wychodzi wzdłuż auta w wąskim przejściu)

Rola: change-verifier. Gałąź `fix/g1265-waskie-przejscie` (head 890542f0), worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-aa3daa7c0c5dd7e9e` (tylko odczyt; własne próby w swoim worktree: `git fetch origin fix/g1265-waskie-przejscie && git checkout -b v1711 FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1711-raport.md`. Budżet startu 20 tys.

## Wejścia
- Opis PR (`gh api repos/rembednarczyk/SpinalTap/pulls/1711 --jq .body`), raport autora `scratchpad/g1265-raport.md`, bramki `scratchpad/g1265-gates`.
- Diff `git diff origin/main...FETCH_HEAD -- packages/ docs/adr/0120-*`. G-1265 grepem w `docs/glitches.md`. ADR-0120 D3.
- CI: `gh api "repos/rembednarczyk/SpinalTap/commits/890542f096e251d42dfec1ab3fe0d03857149898/check-runs?per_page=100"`.

## Sprawdź (szukasz powodów, by nie przyjąć)
1. Wyjście wzdłuż auta (`outAlong`): czy nie przepycha auta przez cienką ścianę, słupek albo płot (przeszkoda cieńsza niż `FACE.reach`), ani nie przesuwa go wstecz na stopniu, schodach, krawężniku, w rowie i przy wjeździe na rampę. Porównaj z main.
2. Sondy autora: odtwórz jedną (szczelina z rejestru) i sprawdź, że 3 pozostałe złe przebiegi w sondzie brzegowej są identyczne na main.
3. `car:probe all` nie zawiera tej gałęzi kodu (autor). Oceń, czy nowa rodzina albo przypadek w istniejącej jest potrzebny, czy wystarczy test `vehicle-narrow-gap`.
4. Czas testu `vehicle-narrow-gap` wobec limitu (do 50% w tempie main) i koszt `driveCar` (`pnpm bench:ab origin/main HEAD`, jeśli skrypt istnieje).
5. Zapis i wczytanie w trakcie kontaktu w przejściu dają ten sam przebieg.

Nie edytujesz kodu. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Ciężkie komendy przez seki-heavy. Nie przełączaj gałęzi w cudzych worktree. Tylko nowe commity, bez amend/reset. Nie pushujesz. Nie kończ, dopóki każde sprawdzenie nie da wyniku; nie kończ tury z „czekam na wynik”.
