# G-2132: start gry i pierwsze sekundy bez długich zadań głównego wątku
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/start, gałąź perf/start-rekwizyty od origin/main (jest w nim #2122 i #2123). Wpis: `python3 -I tools/rejestry/rej.py show G-2132` w worktree rejestr-1374 (tylko odczyt). Praca LEKKA: jeden proces vitest naraz; przeglądarka tylko do pomiaru, przez seki-heavy, przebieg do 5 min, najwyżej sześć przebiegów w całej pracy.

## Co wiadomo
Profil z G-622: S/obrys/{pomiar.mjs,pomiar2.log,profil.cpuprofile} (Chromium bez GPU, wejście w Neon Koi). Start 13,4 s, zadania razem ok. 9,5 s. Najdłuższe zadanie 2,1 s ok. 8,6 s od startu: `street-props.ts` `bakeDue` → `prop-block.ts` `continueNear` → `prop-batch.ts` `bake` 0,76 s, programy karty ok. 0,4 s przez `start-prep.ts`, `bufferData` 0,17 s, reszta kod natywny. Dalej klik Start 1,2 s i grunt z buforami aut 0,8 s. Wypiek jest już cięty na kawałki (`sliced-bake.ts`), a mimo to przy starcie idzie w jednym zadaniu.

## Kolejność
1. **Pomiar, zanim zmienisz kod.** Rozbij start na etapy na osi czasu: praca głównego wątku, czekanie na sieć i dekodowanie, celowe czekanie (`start-prep.ts`, bramki gotowości), rysowanie programowe SwiftShadera, którego na telefonie nie ma. Tabela: etap, ile ms, czy blokuje pokazanie gry, czy widać go jako zacięcie po pokazaniu. Najdłuższe zadanie za ekranem ładowania kosztuje tylko czas; po pokazaniu gry jest zacięciem.
2. **Trzy cele, w tej kolejności:** (a) krótszy cały start, przez usunięcie pracy zbędnej albo liczonej dwa razy i przez robienie pracy w czasie, gdy główny wątek i tak czeka na pliki; (b) po pokazaniu gry żadnego zadania naszego kodu ponad 100 ms bez rysowania; (c) za ekranem ładowania pasek postępu odświeża się co najmniej raz na sekundę.
3. Weź najwyżej trzy najtańsze zmiany z największym zyskiem. Zmiana, której zysk nie wychodzi poza szum w dwóch parach przebiegów na przemian, wypada.

## Warunki
- W chwili pokazania gry jest gotowe to samo co dziś: te same rekwizyty, grunt, modele, programy karty. Nic nie wskakuje później niż dziś.
- Ten sam wynik wypieku co do bajtu i ta sama liczba wywołań rysowania.
- Pamięć w szczycie startu nie większa niż dziś plus 2 %.
- Wczytanie zapisu, szybka podróż i teleport korzystają z tej samej drogi: zmierz jeden skok przed i po; nie może być wolniejszy.
- Bez nowych parametrów dla gracza.

## Dowód
Test, który pada bez zmiany: liczba powtórzonych prac albo najdłuższy kawałek, liczone w jednostkach pracy, bez zegara ściennego. Nowy test najwyżej 50 % limitu 20 s w CI, które jest 3,5-5 razy wolniejsze. Mutacje docs/mutacje/start-gry.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Bez nowych migawek: różnica w migawce znaczy błąd. Opis PR S/pr-start.md, pierwszy wiersz „Naprawia: G-2132” tylko gdy najdłuższe zadanie spadło poniżej 1 s, inaczej „Część G-2132”; tabela z pomiaru przed i po; stopka jak w S/pr-modele.md. changelog.d tylko, gdy start skrócił się o ponad sekundę. Zdanie w ADR właściwym dla wypieku rekwizytów.

## Kolizje
Światło na bruku (PR #2124, wejdzie lada chwila): `map-city.ts`, `toon-material*.ts`, `babylon-renderer.ts`. Pliki po awarii (worktree pliki): `detail-textures.ts`, `city-kit-loader.ts`, `boot-cast.ts`, być może `main.tsx`. W tych plikach zmieniaj jak najmniej. Rejestru nie edytujesz; znaleziska poboczne w raporcie.

## Dopisek 27.12, 09:59
PR #2124 (światło na bruku i w mgle: `npr/*`, `mapcity/map-city.ts`, `neon-sources.ts`, `babylon-renderer.ts`, `toon-material*.ts`) wchodzi do main. Przed bramkami scal origin/main.
