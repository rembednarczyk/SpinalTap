# Brief: weryfikacja PR #1703 (G-1269, auto na dachu w poprzek rowu obracane raz)

Rola: change-verifier. Gałąź `fix/g1269-dach-w-rowie` (head db0602e6), worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-a3dd46ec76ee08568` (tylko odczyt; sondy w osobnym katalogu scratchpadu). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1703-raport.md`. Budżet startu 20 tys.

## Wejścia
- Opis PR (`gh api repos/rembednarczyk/SpinalTap/pulls/1703 --jq .body`), raport autora `scratchpad/g1269-raport.md`, sondy autora `scratchpad/g1269/`, bramki `scratchpad/g1269-gates`, sonda aut `scratchpad/g1269-probe`.
- Diff `git diff origin/main...db0602e6 -- packages/`. G-1269 grepem w `docs/glitches.md`. Karta `docs/mapa/auta/obrot-na-kola.md`.
- CI: `gh api "repos/rembednarczyk/SpinalTap/commits/db0602e67ffaf2860f85978532c63b9de9ddff96/check-runs?per_page=100"`.

## Sprawdź (szukasz powodów, by nie przyjąć)
1. Czy `readsLevel` z progiem 27° nie odrzuca miejsc, które powinny być przyjęte: auto na dachu na zboczu 15-30%, przy krawężniku, na wypukłej jezdni, przy schodach i rampach w Lublinie (czy auto nie zostaje dłużej na dachu albo nie szuka miejsca dalej). Porównaj czas do postawienia i odległość przesunięcia z main.
2. Mutacje: test nie wiąże pasma 0,25-0,3 m (próg 0,3 m przechodzi) — oceń, czy to luka.
3. Wał 0,4×1 m (znalezisko autora: delivery 6/7 z dwoma obrotami, main 12/28): czy zmiana go pogarsza.
4. Zapis i wczytanie w trakcie obrotu daje ten sam przebieg.
5. `pnpm dowod` i mutacje autora czytasz z raportu; sam puszczasz tylko przy wątpliwości.

Nie edytujesz kodu. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Ciężkie komendy przez seki-heavy. Nie przełączaj gałęzi w cudzych worktree. Nie kończ tury z „czekam na wynik”.
