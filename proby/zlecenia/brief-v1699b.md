# Brief: weryfikacja PR #1699 runda 2 (G-1267)

Rola: change-verifier. Gałąź `fix/g1267-ratunek-pole` (wypchnięta, head 5881cf1f), worktree `/home/user/SpinalTap/.claude/worktrees/agent-aa58c3fe2d68a7fcf` (tylko odczyt; sondy w osobnym katalogu scratchpadu, możesz użyć swoich z rundy 1: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1699/`). Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1699b-raport.md`. Budżet startu 20 tys. tokenów.

## Wejścia
- Twoje uwagi z rundy 1 (do sprawdzenia, czy usunięte):
  - uwaga 1: auto w poprzek zbocza 15-30% zsuwa się 0,8-2,2 m także na ręcznym (main 0,03-0,07);
  - uwaga 2: zapis i wczytanie rozjeżdża 34/107 cięć do 1,62 m, bo `crawls` czyta `w.load` i `w.contact` spoza zapisu (main 0/107);
  - uwaga 3: nowe testy `vehicle-stuck-field` przekraczały 20 s w CI.
- Raport autora r2: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1267-r2-raport.md` (zbocze 0,02-0,14 m; zapis 27/107 „tylko od w.contact (G-1234)”, z kopią w.contact 0/107; car:probe 2 regresje w field pod progiem 3 cm).
- Diff rundy 2: `git -C <worktree> diff 8a09ff2f..HEAD -- packages/`. G-1234 grepem w `docs/glitches.md`. Decyzja „G-1267 przyjęte z progiem” w `docs/decyzje.md`.

## Co rozstrzygnąć
- Uwaga 2 to główne pytanie: 27/107 rozjazdów przy 0/107 na main. Czy to nadal skutek tej zmiany (pełzanie zależne od `w.contact` spoza zapisu), czy rozjazd istniejący na main, którego sonda main nie łapie? Podaj największy rozjazd i czy zmiana da się uzależnić tylko od stanu w zapisie bez szkody dla wyniku pól.
- Uwaga 1: Twoja sonda zbocza na head.
- Uwaga 3: czasy testów z CI na 5881cf1f (kontrola „Unit test time” i joby Unit tests), gdy skończą; jeśli jeszcze trwają, podaj czasy lokalne i zaznacz.
- `pnpm dowod` i mutacje autora czytasz z raportu; sam puszczasz tylko przy wątpliwości.

## Zasady
- Nie edytujesz kodu. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Ciężkie komendy przez seki-heavy. Nie przełączaj gałęzi w cudzych worktree.
- Werdykt PRZYJĘTE albo NIE PRZYJĘTE z uwagami. Nie kończ tury z „czekam na wynik”.
