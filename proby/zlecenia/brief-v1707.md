# Brief: weryfikacja PR #1707 (G-1271, auto na dachu w poprzek wału obracane raz; rodzina roof w car:probe)

Rola: change-verifier. Gałąź `fix/g1271-dach-na-wale` (head d1947b94, po scaleniu main 9675c23e), worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-aa98e27ef45d2405a` (tylko odczyt; własne próby w swoim worktree: `git fetch origin fix/g1271-dach-na-wale && git checkout -b v1707 FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1707-raport.md`. Budżet startu 20 tys.

## Wejścia
- Opis PR (`gh api repos/rembednarczyk/SpinalTap/pulls/1707 --jq .body`), raport autora `scratchpad/g1271-raport.md`, katalogi `scratchpad/g1271-{gates,dowod,mutate,probe*}`.
- Diff `git diff origin/main...FETCH_HEAD -- packages/ tools/car-probes`. G-1271 grepem w `docs/glitches.md`. Karta `docs/mapa/auta/obrot-na-kola.md`. Poprzednia weryfikacja tej funkcji: `scratchpad/v1703-raport.md`.
- CI: `gh api "repos/rembednarczyk/SpinalTap/commits/d1947b94377ad177617e2ad4136d6ebe7cbe58be/check-runs?per_page=100"`.

## Sprawdź (szukasz powodów, by nie przyjąć)
1. Zmiana kolejności w `atCap` i na końcu `turnFor` (najpierw cała podłoga, potem same rzędy): czy na gruntach bez wału auto nie stawiane jest dalej albo później niż na main (zbocza 15-30%, krawężnik, rów, schody i rampy w Lublinie). Porównaj czas do postawienia i przesunięcie.
2. `liftOut` nad wałem: czy nie przenosi auta przez ścianę, płot albo do budynku (miejsce przy ścianie, wał przy krawędzi mapy).
3. Rodzina `roof` w car:probe: czy łapie regresję (zmutuj `atCap` albo próg z G-1269 i sprawdź, że roof pokazuje regresję); czy czas ok. 30 s na drzewo mieści się w zasadach narzędzia.
4. Luka opisana przez autora: wybór miejsca z samych rzędów w `atCap` bez testu. Oceń, czy przyjąć jako znaną lukę.
5. Zapis i wczytanie w trakcie obrotu nad wałem daje ten sam przebieg.

Nie edytujesz kodu. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Ciężkie komendy przez seki-heavy. Nie przełączaj gałęzi w cudzych worktree. Tylko nowe commity, bez amend/reset. Nie pushujesz. Nie kończ, dopóki każde sprawdzenie nie da wyniku; nie kończ tury z „czekam na wynik”.
