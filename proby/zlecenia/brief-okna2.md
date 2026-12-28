# G-2048, G-2064, G-2165, G-2049, G-2050: okna na padzie i klawiaturze, wysiadanie z zastawionego auta
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/okna2, gałąź fix/okna-pad-klawiatura z origin/main dc875c8bb (baza porównań: `git merge-base HEAD origin/main`). Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2048` (tylko odczyt). Praca LEKKA: jeden vitest naraz; przeglądarka tylko do pomiaru układu okien (jsdom nie liczy układu), pojedynczo i przez seki-heavy.

## Osobny commit i test na wpis
Najpierw odtwórz każdy błąd na bazie. Czego się nie da odtworzyć, zostaje bez poprawki, z opisem próby.
1. **G-2048** `packages/ui/src/menus/use-screen-nav.ts`: strzałka w dół z lewej zakładki ustawień (667 × 375) pomija wiersze i staje na „Tekstury postaci”; przy ustawieniu czekającym na przeładowanie z „Dostępność” (pl), „Controls” (en) i „Dotyk i pad” trafia na „Przeładuj teraz”. Cel ogólny, bez wyjątków na nazwy: w dół idzie do najbliższego wiersza pod spodem, także gdy leży poza stożkiem 45°, i nie przeskakuje bliższych rzędów. Każdy element okna ma być osiągalny samymi strzałkami.
2. **G-2165** Breach, górny rząd, pierwsze dwa pola: strzałka w dół nic nie robi. Ta sama wspólna nawigacja; jeśli przyczyna jest inna, napisz jaka. Reguły Breacha (który rząd albo kolumna jest dozwolona) bez zmian.
3. **G-2064** Klawisz Tab wychodzi z okna czekania na HUD pod spodem. Sprawdź wszystkie okna z `aria-modal` (`ending/end-screen.tsx`, `wait/wait-panel.tsx`) i pozostałe pełnoekranowe panele z `game-ui.tsx`: jedna wspólna pułapka fokusu, a po zamknięciu fokus wraca tam, gdzie był. Esc i pad działają jak dziś.
4. **G-2049** `canGetOut` (`packages/sim/src/world/vehicle/car-seat.ts:19`) nie pyta o wolne miejsce, więc podpowiedź obiecuje wysiadanie, którego sim odmawia. Podpowiedź i odmowa mają czytać tę samą regułę wolnego miejsca. Jeżeli wysiąść się nie da, graczka ma wiedzieć dlaczego: krótki tekst w `i18n/{en,pl}` w stylu istniejących podpowiedzi. Koszt: pytanie leci co krok, zmierz i nie licz kolizji bez potrzeby (np. tylko gdy auto stoi).
5. **G-2050** Trzy brakujące testy dosuwania Seki do ściany (`traffic-push.ts`, `beside-car.ts`): ześlizg zawsze włączony, zasięg bez głębokości odsunięcia, powrót na start przy środku ciała w aucie od początku kroku. Tylko testy, w osobnym nowym pliku.

## Warunki
Układ i wygląd okien bez zmian. Istniejące testy nawigacji padem (`packages/ui/test/pad-menu-nav.test.tsx` i pokrewne) bez luzowania. Sprawdź 667 × 375, 854 × 480 i 1280 × 720, polski i angielski. Złoty hash bez zmian. Zdarzenie nazwane w ponad 20 plikach testów psuje `tools/test-related`. Każdy test ≤ 50 % limitu; jeden przejazd na przypadek.

## Dowód
Test każdego wpisu pada bez poprawki. Dla nawigacji: tabela „okno × rozmiar × język”: ile elementów nieosiągalnych strzałkami przed i po (cel 0 po, dla wszystkich okien ze wspólnej nawigacji). Mutacje docs/mutacje/okna-pad-klawiatura.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, plus wszystkie testy packages/ui. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-okna2.md: pierwszy wiersz „Naprawia: …”, zakończenie jak w S/pr-okna.md; changelog.d dla G-2048, 2064, 2165, 2049.

## Kolizje
PR #2148 zmienia `packages/app/src/{session-flow,session-parts}.ts`, `controllers/{dialogue,metro,save}-controller.ts`. `radiowoz3` zmienia `packages/sim/src/systems/police-*`, `world/police-*` i `systems/traffic-player-cars.ts`: nie ruszaj ich. `swiatlo-postaci` zmienia `packages/engine`. Rejestru nie edytujesz; znaleziska poboczne w raporcie.
