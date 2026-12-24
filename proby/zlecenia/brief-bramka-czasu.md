Zadanie (Infra/QA, ADR-0046, ADR-0083): bramka „Unit test time” na main 8e40ed0d (po #1446) jest czerwona: 8 testów ponad 75% limitu 20 s. Ustal przyczynę i napraw u przyczyny, bez podnoszenia limitów.

Repo /home/user/SpinalTap; pracujesz w swoim worktree, gałąź `fix/bramka-czasu-leniwe-miasto` od origin/main. Nie pushuj. Ciężkie komendy przez /home/user/bin/seki-heavy; vitest z korzenia repo.

## Fakty
- Log bramki: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/main-test-time-8e40.log. Ponad limit: `alchemia-market` 19,1 s, `alchemia-ramp-pass` 16,6, `police-car-session` 16,5 (lokalnie po #1446 2,7 s!), `content-culling-near` byLane 16,2, `contract-raid` raid_east 15,8, `kairos-traffic` 16,5, `street-props-chunks` 17,1, `traffic-bodies-beside` 15,4.
- W logu: „Reference: none found, nothing compared”, „0 green runs of main with test times”, tempa shardów 1,00. Bramka nie miała odniesienia z zielonych przebiegów main, więc nie skalowała czasu tempem shardu (ADR-0083 „Limity w tempie maina”). Main był czerwony od 13fcc623 (#1442) do #1446, a push z PR-u, który przeszedł pełny CI na tej samej bazie, nie uruchamia niczego (ci.yml, krok `tested`), więc artefaktów `unit-times-*` z main może brakować.
- Hipoteza 2: #1442 (B3b3b2c) i #1448 (B3b3b2d) przeniosły liczenie treści miasta z importu modułów do pierwszego odczytu, czyli często do ciała pierwszego testu pliku. Czas importu nie liczy się do limitu testu, ciało tak. Na #1446 pomiar: pierwsza budowa miasta przy `newGame` 2,2 s w ciele testu.
- Przed #1442 (ed762fd7 i wcześniej) bramka na main przechodziła?

## Do zrobienia
1. Ustal przyczynę liczbami: (a) ile zielonych przebiegów main z artefaktami `unit-times-*` widzi bramka (`tools/test-time`, sposób szukania odniesienia), czy brak odniesienia to skutek czerwonego main i pomijania przebiegów po merge; (b) dla 8 testów: czas lokalnie na ed762fd7 (przed #1442) i na origin/main, osobno ciało pierwszego testu i import pliku (wzór: sondy w #1446, `performance.now` do pliku w scratchpad); ich czasy na CI z artefaktów main sprzed 13fcc623, jeśli są.
2. Napraw u przyczyny:
   - jeśli to brak odniesienia: bramka ma znajdować odniesienie mimo krótkiej serii czerwonych main (np. dłuższe okno albo przebiegi PR na tej bazie z pełnym przebiegiem), opisane w ADR-0083;
   - jeśli to liczenie miasta w ciele testu: wspólny wzorzec rozgrzewki (np. `beforeAll`, który buduje miasto jako oprawę pliku, jak w #1446 `police-car-session.test.ts`, albo helper w `packages/app/test` / `packages/sim/test`), zastosowany w plikach, których dotyczy; bez zmiany tego, co testy sprawdzają;
   - może być oba.
3. Każdą zmianę testu sprawdź: czas przed i po (3 przebiegi, zanotuj load), test dalej pada na swojej mutacji, jeśli ma oczywistą.
4. Wpis do ADR-0046 albo ADR-0083 (przyczyna, liczby, wzorzec rozgrzewki dla testów nad leniwym miastem). Wyjątek w `tools/test-time/src/exceptions.ts` tylko z uzasadnieniem i tylko jeśli to praca samego testu.

Nie ruszaj kodu produkcyjnego sim/engine (to tor mapy, agent B3c1 pracuje w `packages/sim`, `packages/app`, `boot`) ani plików patrolu (#1444). Zmieniaj testy i `tools/test-time`, `.github` tylko jeśli konieczne.

## Bramki
`pnpm typecheck`, `pnpm lint`, testy zmienionych plików, `pnpm exec vitest run tools/test-time tools/code-health`. Commity Conventional Commits po polsku ze stopką:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez amend, force-push, gołego `git stash`, bez pusha. Raport po polsku, wprost, bez myślników em, do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/bramka-czasu-raport.md: przyczyna z liczbami, poprawka, czasy przed i po, czego nie sprawdzono, gałąź, worktree, SHA.
