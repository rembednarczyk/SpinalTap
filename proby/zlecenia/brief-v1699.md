# Brief: weryfikacja PR #1699 (G-1267, pełzanie auta z kierowcą z pola bloczków)

Rola: change-verifier. Gałąź `fix/g1267-ratunek-pole` (wypchnięta, head 8a09ff2f), worktree `/home/user/SpinalTap/.claude/worktrees/agent-aa58c3fe2d68a7fcf` (tylko odczyt; własne sondy w osobnym katalogu w scratchpadzie). Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1699-raport.md`. Budżet startu 20 tys. tokenów.

## Wejścia
- Opis PR #1699 (`gh api repos/rembednarczyk/SpinalTap/pulls/1699 --jq .body`), raport autora `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1267-raport.md`.
- G-1267 i G-1270 grepem w `docs/glitches.md`; `docs/decyzje.md` wpis „G-1267 przyjęte z progiem E1 (13.12)” (użytkownik przyjął regresję field 1 → 4 kroki > 2 cm, poniżej 3 cm).
- Karty `docs/mapa/auta/{obrot-na-kola,drive-car,ground-contacts}.md`.

## Co sprawdzić (szukasz powodów, by nie przyjąć)
- `pnpm dowod`: test `vehicle-stuck-field` pada bez zmiany, przechodzi z nią.
- Pełzanie nie działa poza warunkami: auto bez kierowcy, bez pedału, na boku i na dachu, na zboczu, w ruchu > 0,7 m/s, auto gracza na zwykłej jezdni i krawężniku (czy `slides` nie zmienia jazdy poza polem; `car:probe` bit-równe w innych rodzinach to potwierdza, sprawdź raport sondy).
- Czy auto może pełznąć przez ścianę, płot albo bryłę (`SolidIndex`), skoro podłoga nie ma tarcia: sonda z autem z kierowcą wciśniętym w murek/ścianę na bloczkach.
- Zapis i wczytanie w trakcie pełzania daje ten sam przebieg (stan `gaveUp`/`slides` w zapisie albo wyliczany).
- Wynik CI bierzesz z PR (`gh api repos/rembednarczyk/SpinalTap/commits/<sha>/check-runs?per_page=100`); uwaga: testy aut na main przekraczają limit czasu od #1681 (osobna poprawka w toku), więc te czerwone joby oceniaj po nazwach testów.

## Zasady
- Nie edytujesz kodu. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Ciężkie komendy przez seki-heavy. Nie przełączaj gałęzi w cudzych worktree.
- Werdykt PRZYJĘTE albo NIE PRZYJĘTE z uwagami. Nie kończ tury z „czekam na wynik”.
