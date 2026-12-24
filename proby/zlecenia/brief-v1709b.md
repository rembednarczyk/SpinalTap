# Brief: weryfikacja PR #1709, runda 2 (ADR-0116 etap 5b)

Rola: change-verifier. Gałąź `feat/adr0116-5b-zapis-zaloga`, head 17faf415, worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-af9b549c93d564a7f` (tylko odczyt; własne próby: `git fetch origin feat/adr0116-5b-zapis-zaloga && git checkout -b v1709b FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1709b-raport.md`. Budżet startu 20 tys.

## Wejścia
- Twoja poprzednia weryfikacja `scratchpad/v1709-raport.md`. Raport autora `scratchpad/policja-5b-raport.md` (sekcja rundy 2), bramki `scratchpad/policja-5b-gates3`.
- Diff rundy 2: `git diff 74636caa..FETCH_HEAD`. Commity 979968b4, 73019549, c56137a9.
- CI: `gh api "repos/rembednarczyk/SpinalTap/commits/17faf4151b778bdd079a26e318afaac3da353481/check-runs?per_page=100"`.

## Sprawdź (szukasz powodów, by nie przyjąć)
1. Każda uwaga z v1709 naprawiona: posiłki przy heacie innej frakcji (Hebi dostaje swoje posiłki, załoga nie bierze tropu), `unit` 999 przy wczytaniu, droga jednopunktowa/zerowej długości.
2. Migracja 58→59 zmienia już tylko wersję (odstępstwo od briefu). Czy zapis v58 z aktywną jednostką lub wezwaniem nie gubi stanu, i czy brak pola przy braku jednostek jest spójny z tym, co zapisuje gra.
3. Kolumna v59 w G-208: czy dowód, że różnica wynika tylko z numeru wersji, jest powtarzalny.
4. Czas głównego testu załogi (autor: 2,5 s, pod obciążeniem 5,2 s) wobec limitu i 50% w tempie main. Jeśli powyżej, wskaż, jak skrócić.
5. Zapis i wczytanie w trakcie wysiadania i powrotu załogi dają ten sam przebieg.

Nie edytujesz kodu. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Ciężkie komendy przez seki-heavy. Nie przełączaj gałęzi w cudzych worktree. Tylko nowe commity, bez amend/reset. Nie pushujesz. Nie kończ, dopóki każde sprawdzenie nie da wyniku; nie kończ tury z „czekam na wynik”.
