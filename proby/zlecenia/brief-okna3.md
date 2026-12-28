# G-2170, G-2171, G-2172, G-2166 i druga część G-2008: okna na strzałki i pada, podpowiedź wysiadania, dosunięcie przez ścianę, tytuł bez miasta
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/okna3, gałąź fix/okna-strzalki z origin/main (baza porównań: `git merge-base HEAD origin/main`). Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2170` (tylko odczyt). Praca LEKKA: jeden vitest naraz, przeglądarka tylko do G-2170.

## Osobny commit i test na wpis
Najpierw odtwórz każdy błąd na bazie. Czego nie da się odtworzyć, zostaje bez poprawki, z opisem próby.
1. **G-2170** Telefon, kiosk metra, mapa miasta, dziennik, karta postaci i postępy: strzałki i pad mają działać tą samą wspólną drogą, co reszta okien (`packages/ui/src/menus/use-screen-nav.ts`, `focus-trap.tsx`, `data-pad-nav`, wzór #2151). Zrób listę wszystkich okien gry i pokaż w raporcie, które jej nie mają po zmianie i dlaczego. Najpierw sprawdź w kodzie i w przeglądarce, które okna naprawdę są głuche: wpis powstał z samego kodu. Strzałki w polu wpisywania, suwaku i przewijanej treści działają jak dziś; na mapie miasta strzałki albo gałka przesuwają mapę, jeśli dziś to robią, i nie wolno tego zabrać. Fokus widać, zaczyna w sensownym miejscu, nie ginie po zmianie listy. Escape i B zamykają jak dziś. Rozdzielczości: telefon 806x347, 1280x720.
2. **G-2171** `hud.tsx` dokłada klawisz do odmowy („[E] Brak miejsca, by wysiąść”). Odmowa ma być bez klawisza na klawiaturze, padzie i dotyku; prawdziwe akcje zachowują klawisz. Rozróżnienie w danych podpowiedzi, a nie po treści tekstu.
3. **G-2172** `pushPlayerOut` (`packages/sim/src/systems/traffic-push.ts`) sprawdza tylko koniec odsunięcia: Seki 0,7 m w obrysie auta przeszła przez ścianę 5 cm. Sprawdzaj całą drogę. Gdy każda droga zamknięta, ustal najłagodniejsze wyjście i opisz je; Seki nie może utknąć w aucie ani drgać. Sprawdź cienkie ściany, narożnik, dwa auta, płot.
4. **G-2166** Wyjście do tytułu z ekranu brakujących kafli czyści renderer, a `SessionLoop.render` nie woła drawWorld, dopóki brakuje kafla, więc tło tytułu może być puste. Najpierw odtwórz. Wyjście: tytuł pokazuje miasto z kafli, które są, albo spokojne tło jak przed pierwszym wczytaniem; nigdy czarny ekran bez menu.
5. **G-2008, tylko druga część:** uszkodzony stan ink przy gotowych kaflach pokazuje graczowi surowy angielski błąd (`loadAsync` w `save-controller.ts`). Tekst dla gracza z i18n en/pl, szczegół do konsoli. Pierwszej części (powrót do tytułu na ekranie ładowania) nie ruszaj: test czeka na decyzję.

## Warunki
Złoty hash bez zmian; jeśli drgnie przez G-2172, wykaż powód. Tekst gracza tylko w `i18n/{en,pl}`. Zmiany okien i klawiszy sprawdza też `packages/app/test/panel-keys-ui.test.tsx`. Zdarzenie nazwane w ponad 20 plikach testów psuje `tools/test-related`. Każdy test ≤ 50 % limitu. Zanim napiszesz nowy plik testu, sprawdź, czy nie istnieje.

## Dowód
Test każdego wpisu pada bez poprawki. Mutacje docs/mutacje/okna-strzalki.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, plus wszystkie testy packages/ui i packages/app w tle, bo bramki wybierają 40 najbliższych. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-okna3.md: pierwszy wiersz „Naprawia: …” tylko wpisy domknięte w całości, osobny akapit „Część G-2008: …”, zakończenie jak w S/pr-radiowoz4.md; plik w changelog.d.

## Kolizje
`radiowoz4` zmienia `packages/sim/src/{systems,world}/police-*`, `tulow` i `malunek` zmieniają `packages/engine`: nie ruszaj ich. Rejestru nie edytujesz; znaleziska poboczne w raporcie.
