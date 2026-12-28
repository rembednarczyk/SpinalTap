# G-2009, G-2010, G-2043, G-2044, G-2045, G-2154: drobne błędy sesji, zapisu, metra i rozmowy z gangiem
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/aplikacja3, gałąź fix/drobne-sesja-metro z najnowszego origin/main (baza porównań: `git merge-base HEAD origin/main`). Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2044` (tylko odczyt). Praca LEKKA: jeden vitest naraz; przeglądarka tylko raz, do G-2043. Testy packages/app są w projekcie „isolated”: bez `--project shared`.

## Osobny commit i test na wpis
Najpierw odtwórz każdy błąd na bazie. Wpis, którego się nie da odtworzyć, zostaje bez poprawki, z opisem próby w raporcie.
1. **G-2043** Wyjście do tytułu w trakcie pościgu zostawia czerwoną poświatę pod półprzezroczystym tłem. `quitToTitle` w `packages/app/src/session-flow.ts:118`. Sprawdź też inne efekty ekranu, które mają to samo źródło (obrażenia, skaner, zwolniony czas): mają zniknąć jedną drogą, bez listy wyjątków. Powrót do gry (nowa i wczytana) pokazuje poświatę tylko wtedy, gdy ta gra ją ma.
2. **G-2044** `saveAsync` (`controllers/save-controller.ts:148`) po podmianie sesji melduje „zapisano” w nowej grze. Wzór: G-1994 w autozapisie i `thisGame()` w metrze. Zapis sam ma się udać, znika tylko komunikat i dźwięk; `busy` nie może zostać włączone. Nieudany zapis starej gry: rozstrzygnij jak w autozapisie i napisz w raporcie.
3. **G-2045** `metro-controller.ts:69,116-141`: drugi bilet kupiony przed dojściem kafli pokazuje odmowę i puszcza kafle trwającej jazdy. Cel: jedna opłata, jedna jazda, bez odmowy, kafle trzymane do końca jazdy. Prawdziwa odmowa (brak pieniędzy, nieczynna stacja) działa jak dziś i puszcza swoje kafle.
4. **G-2009** Kontroler z `closeSilently` pominięty w `PANEL_TRAITS` (`packages/app/src/panels.ts:37`) ma dać błąd typów albo test. Wolimy typ. Dowód: dodany na próbę panel nie przechodzi.
5. **G-2010** `NarrativeRuntime.loadState` (`packages/narrative/src/narrative-runtime.ts:253`) przyjmuje stan ink bez `visitCounts` albo `turnIdx`. Ma rzucić i zostawić poprzednią historię, jak przy innych uszkodzeniach. Stare poprawne zapisy z `packages/persistence/test` muszą się wczytywać; sprawdź wszystkie wzorcowe zapisy.
6. **G-2154** Rozmowa z liderem gangu otwarta w chwili końca przestępstwa zostaje, a przyjęcie roboty nic nie robi. `packages/sim/src/world/{street-scenes,focus,end-talk}.ts`; wzór: G-1891 z #2142 i strażnik `tools/code-health/test/focus-writers.test.ts`. Cel: rozmowa kończy się razem z przestępstwem tą samą drogą co inne sceny ulicy. Do tego brakujący przypadek na `g.ai.turf` w `systems/ai/ganger-restraint.ts` albo usunięcie warunku, gdy dowiedziesz, że niczego nie zmienia.

## Warunki
Złoty hash bez zmian; jeśli drgnie, wykaż powód. Tekst dla gracza tylko w `i18n/{en,pl}`. Zdarzenie nazwane w ponad 20 plikach testów psuje `tools/test-related`: licz przed użyciem. Każdy test ≤ 50 % limitu. Zanim napiszesz nowy plik testu, sprawdź, czy nie istnieje.

## Dowód
Test każdego wpisu pada bez poprawki. Mutacje docs/mutacje/drobne-sesja-metro.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, plus wszystkie testy packages/app i packages/narrative w tle, bo bramki wybierają tylko 40 najbliższych. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-aplikacja3.md: pierwszy wiersz „Naprawia: …” tylko wpisy domknięte, zakończenie jak w S/pr-okna.md; changelog.d dla G-2043, 2044, 2045, 2154.

## Kolizje
`radiowoz3` zmienia `packages/sim/src/systems/police-*` i `traffic-*`, `lampa` zmienia `packages/engine`, `malunek` zmienia `packages/engine/.../mapcity`: nie ruszaj ich. Jeśli G-2043 wymaga metody renderera, dodaj ją w małym commicie i wymień w raporcie. Rejestru nie edytujesz; znaleziska poboczne w raporcie.
