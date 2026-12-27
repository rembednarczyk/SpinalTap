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

## Runda 3, wąska i ostatnia (27.12, 12:00)
Zakres to tylko te punkty, w tej kolejności:
1. **Scal origin/main (9985a5048, #2127).** Konflikt jest w `babylon-renderer.ts`; #2127 zmienił też `city-kit-loader.ts`, `garment-wear.ts` i `renderer-loading.ts`. Sprawdź, kiedy rozstrzyga się `cityKit.ready` po zerwanym połączeniu: tempo „hold” nie może trwać dłużej niż pierwsza, nieudana próba, i nie czeka na ponowienia zegara `FileRetries`. Test na ten przypadek.
2. **Start czeka na ubrania w drodze.** Kurtki (`garment-wear.ts`, `characters.models.garmentsLoading`) mają być założone przed pokazaniem gry jak dotąd. Limit klatek jak przy plikach. Plik zgubiony (404 albo zerwanie) nie przedłuża startu: czekasz na pierwszą próbę, nie na ponowienia. Czekanie liczy tylko ubrania postaci, które i tak są w scenie na starcie. Ta sama reguła przy wczytaniu zapisu. Test: gra nie jest pokazana, dopóki ubranie jest w drodze; jest pokazana po limicie i po nieudanej próbie. Mutacje do start-gry.json.
3. **Dwa testy na nowy kod:** kolejność `placements.push(...group.full, ...group.coarse)` w detail-tiles.ts i gatunek w pamięci dalekich drzew (`prop-models.ts`).
4. **Sprawdzenie w przeglądarce:** moment `w.worn.set` względem pokazania gry, dwa przebiegi nowej gry (skrypt kontroli S/v-start2, dziennik kurtka.log). Oba za ekranem ładowania.
5. **Dwie pary startu na przemian przez seki-heavy** po poprawce. W dwóch z sześciu par kontroli start był wolniejszy o ok. 4 s; w jednej z nich po „Shaders 100” gra rysowała dodatkowe klatki rozgrzewające (2451 zamiast 906 wywołań). Zajrzyj w `start-prep.ts` i `pass-warmup.ts`, czy nowe tempo może wydłużyć rozgrzewkę; jeśli tak, usuń przyczynę, jeśli nie znajdziesz w 30 min, napisz to w opisie.
6. **Opis PR:** tabela uzupełniona o pary kontroli z rundy 2 (15,5→19,9; 21,0→17,7; 14,8→13,8; 14,9→12,8; 22,3→14,3; 15,6→19,6 s). Pewny jest zysk etapu „Ulice wokół ciebie” (2,7–4,0 s → 0,1–0,4 s); czas całego startu podaj jako rozrzut z medianą, bez obietnicy. Wypiek Low: dopisz, że w dwóch z czterech serii Rynek był wolniejszy. Changelog zgodny z tym.

Niczego więcej nie zmieniasz. Gdy punkt 2 zjada cały zysk etapu (start nie krótszy w medianie par), napisz to wprost w raporcie: wtedy zmiana nie wchodzi.
