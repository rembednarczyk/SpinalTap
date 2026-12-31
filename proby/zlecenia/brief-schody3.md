# Schody na zboczach: ziemia na stopniach, ścianki między pasami, latarnia w przejściu (G-2278, G-2277, G-2279)
Zasady: S/brief-rules.md, umiejętność glitch-triage, wpisy glitchy grepem w docs/glitches.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/schody3, gałąź fix/schody-zbocza od origin/main PO scaleniu #2218 (podesty; sprawdź `git log origin/main --grep '#2218'`, bez niego nie zaczynaj). Najpierw `pnpm install --offline --frozen-lockfile`. Praca LEKKA, zdjęcia na GitHubie (S/zdjecia-ci.md) z `look=full` i `look=full,elewacje`.

## Stan po #2218
`TerrainGrid.fine` daje drobne komórki gruntu (122 pod schodami zamkowymi), `packages/sim/src/content/lublin/castle-stairs.ts`, `terrain.ts` (`fineUnder`), silnik: `renderer/mapcity/{steps-flight,steps-plan,terrain-fine,ground-plan}.ts`. Kontrola #2218: postać idzie po pochyłym gruncie, stopnica najwyżej 0,41 m nad stopami; szare skosy na górnym biegu to pionowe boki stopni na styku pasów (różnica 5-11 cm).

## Zakres, osobny commit, test i dowód na glitch
1. **G-2278 (S3):** na zboczu poprzecznym ziemia zakrywa wyższy bok biegu. Wyrównaj grunt w poprzek pasa schodów na drobnych komórkach (ta sama metoda co pod Zamkiem) albo mur oporowy przy wyższym boku; wybierz jedno rozwiązanie dla wszystkich biegów i uzasadnij liczbą. Zmierz wszystkie biegi z OSM: udział powierzchni stopni pod ziemią przed i po (dziś najgorsze (674; -198) i (687; -184), ponad 1/3). Cel: 0 % na każdym biegu, bez progu ponad 0,08 m na wejściu i zejściu, bez zmiany gruntu poza pasem i 1 m obok.
2. **G-2277 (S4):** 377 uskoków w 76 miejscach styku pasów. Wyrównaj podstopnie sąsiednich pasów jednego biegu; gdzie się nie da, ścianka ma kolor stopnicy. Drobiazg: bok przy (-288,7; -5) wisi do 15 cm nad gruntem.
3. **G-2279 (S4):** latarnia (802; 246,4) na wprost marszu. Sprawdź, czy położenie jest z OSM; odsuń za krawędź biegu regułą dla wszystkich latarni w pasach schodów, bez wyjątku dla jednej.
4. **Do sprawdzenia, najpierw odtwórz:** idąc w jedną stronę Seki staje tuż za schodami przy (603,1; -184,6) i (-288,7; -6,5). Ustal przyczynę; popraw, jeśli leży w tym samym miejscu kodu, inaczej opisz ją z dowodem w raporcie.

## Sondy
Chodzenie w górę i w dół środkiem i 1 m od obu brzegów każdego biegu, bieg i kucanie; Seki, przechodzień i policjant; auta i patrole przy schodach bez zmiany tras; ślady ruchu i hash determinizmu (złotych wartości nie wpisujesz, podajesz przyczynę).

## Kolizje
`dostawcze` (#2226) zmienia `lane-clear` i meble deptaka, `wzory` (#2222) `npr/wall-*`, `obsada` pracuje w `clips/`. Rejestru nie edytujesz. Zmiana terenu: kurator topografii ogląda przed scaleniem.


## Stan na 31.12, 05:20 (część 5: praca istnieje, nie zaczynaj od nowa)
Worktree schody3, HEAD a07522df1, drzewo czyste. Przekazanie poprzedniego agenta:
DALEJ: część 4 zamknięta przy granicy kontekstu (ok. 290 tys.). Kod gotowy, ale NIE do PR: zostały luki z mutacji, zdjęcia i złote ślady. Worktree /home/user/SpinalTap/.claude/worktrees/schody3, HEAD a07522df1, drzewo czyste, nic w tle. S=/tmp/claude-0/s/999399459739/scratchpad.

**Zrobione** (5a61122bc, d2d52b886, mutacje, a07522df1)
- `walk-blocked` to była prawdziwa regresja: ścieżka w65351910 na górnym podeście zamku i w1306444446 u stopy w1306444444 kończyły się ścianką. Zamek ma teraz skarpę 1,6 m z boków. Przy końcu biegu ze ścieżką za rogiem grunt leży najwyżej 5 cm nad mapą (`open`, `FILL`). Zamek: 15 z 18 przejść, main 0; w1306444446: 15 z 18, main 18 (pada tor +0,4 m).
- `STEEPEST` 0,6 -> 0,55 (bieg stał 0,66 m nad ziemią), `LEVEL` 0,03 -> 0,005.
- Skan zielony. Do bazy przyjęte: tread-sunk 1 -> 3, over-ground 2 -> 3, under-ground 0 -> 1; riser-norm 30 -> 24, count-osm 16 -> 15.
- `map:przelicz` 3-6, typy i lint zielone. Testy zmiany: 665 i 49 zielone. `pnpm dowod` dla trzech ID: pada bez zmiany, przechodzi z nią.
- Chodzenie Seki: niedojścia 60/58/63 z 890, main 61/59/64. Gorzej niż main: 9 torów w zygzaku i 3 przy (734,2; 148,5); lepiej: 15.

**Złote ślady:** determinism zielony, 11 scen traffic-golden i police-unit-golden czerwone; wartości w S/schody3/zl.log, niewpisane. Nie wiem, które pole się rusza.

**Do zrobienia**
1. Mutacje (S/schody3-mut3.log, dalej `--ci --po`): przeżywa 21, 1 błąd maszyny (labels.ts:180).
   - Równoważne: step-bands.ts:108 `d <= FLAT`, :159, steps-osm.ts:27.
   - Prawdziwe luki: step-landings.ts:45, props-steps.ts:43 (`q.x` -> 0), castle-stairs.ts:109, step-bands.ts:107.
   - Do sprawdzenia: step-bands.ts:108 (druga) i :178, `LIFT`, `LEAN`, steps-plan.ts:113, 189, 191, 192, steps-osm.ts:63, 86, 89, cell-ground.ts:80, labels.ts:174.
2. Zdjęcia CI `full` i `full,elewacje`: zamek, (-232; -19), zygzak (757; -149).
3. Przechodzień i policjant na schodach; budżet trójkątów.
4. S/pr-schody3.md skrócić do 1500 znaków. Udział 0,024% i styki 0 z 4568 są sprzed tych zmian: powtórzyć S/schody3/po3.ts.
5. Kurator topografii przed scaleniem.

**Do oceny:** `castle-stairs.test.ts` (zasięg 6,4 -> 7,35 m) i `flight-ramps.test.ts` pomijają punkty przy innych biegach. Przy (-232; -19) stopień stoi 0,67 m nad ziemią po niższej stronie: cena za drożną ścieżkę.

### Od orkiestratora, w tej kolejności
1. Scal origin/main (doszły tylko dokumenty). Złote ślady: ustal, które pole się rusza (najpewniej wysokość albo pochylenie auta przy schodach) i pokaż na jednej scenie. Zmiana torów jazdy aut albo patroli daleko od schodów byłaby błędem. Wartości nadal niewpisane, podaj je w pliku.
2. Mutacje: zamknij testami cztery prawdziwe luki (step-landings.ts:45, props-steps.ts:43, castle-stairs.ts:109, step-bands.ts:107) i rozstrzygnij „do sprawdzenia”. Stałe wyglądu (LIFT, LEAN) wystarczy jeden test progu z obu stron. Nie goń mutacji równoważnych, wypisz je.
3. Baza skanu urosła o cztery klucze (tread-sunk, over-ground, under-ground). Dla każdego podaj miejsce i powód; jeżeli da się usunąć ruszeniem jednej liczby bez utraty drożności, usuń. Stopień 0,67 m nad ziemią przy (-232; -19): sprawdź, czy skarpa albo policzek schodów go zakrywa, i pokaż na zdjęciu.
4. Zdjęcia na GitHubie przed i po: zamek, (-232; -19), zygzak (757; -149), dzień i noc, `look=full` i `look=full,elewacje`. Obejrzyj je sam.
5. Przechodzień i policjant na schodach, budżet trójkątów, powtórzony pomiar po3.ts, opis PR do 1500 znaków, changelog.d. Raport do 1500 znaków zaczyna się od GOTOWE.


## CI na PR #2231, 31.12 06:47 (dla rundy 2, wiążące tak samo jak uwagi blokujące)
Poza 11 złotymi śladami pada jeszcze pięć rzeczy, których raport nie podał (testy samej zmiany ich nie wybrały). Każdą odtwórz u siebie, napraw i pokaż zieloną; żadnego progu nie podnoś:
1. `packages/sim/test/trasa-podziemna.test.ts` „digs the terrain out under the Trybunał”: zapadlisko 0,448 m przy ścianie, próg 0,4. Zmiana gruntu przy schodach sięga pod Trybunał na Rynku.
2. `packages/sim/test/lamps-on-walls.test.ts`: lampa (801,4; 247,7), brak muru -0,2 m wzdłuż linii.
3. `packages/engine/test/map-ground-golden.test.ts`: 4493 wierzchołki zamiast 4485. Ustal, skąd osiem nowych; jeżeli to sam nowy grunt pod biegiem, podaj wartości do wpisania ręcznie, bez wpisywania.
4. `tools/code-health/test/god-objects.test.ts`: `Site` w tools/osm-import/src/props-site.ts ma 21 metod, limit 20: wydziel, nie dopisuj do bazy.
5. `e2e/npr-perf.spec.ts:375` telefon na deptaku: liczba trójkątów ponad budżet (`activeTriangles`). Znajdź, które bieg, podest albo ścianka dokłada trójkąty na `low`, i odchudź je.
Pełny wynik: `gh api repos/rembednarczyk/spinaltap/commits/fe6fd1d5159d8bdd49c8aeb7632a94545c6c71ed/check-runs?per_page=100`.


## Runda 3 (wąska, po kontroli 2 z 31.12)
Pełny wynik kontroli 2 i kuratora 2: ostatnie wiersze `type=="result"` w /root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/subagents/workflows/wf_096a9135-c43/journal.jsonl. Reszta zmiany jest dobra (zamek bez zatrzymań, zygzak lepszy niż na main): nie przebudowuj jej.
1. **Blokada:** schody w294098693, zakręt przy (737,5; 144,1): przechodzień w górę utyka na torach -0,6; -0,2; +0,2; +0,4 m (4 z 26, main 0 z 26). Skarpa po wewnętrznej stronie zakrętu (`besideBend`, `SIDE`, `FLAT` w step-bands.ts) ma nachylenie do ok. 1,0 przy granicy 0,70. Złagodź ją tylko w tym rogu albo regułą dla wszystkich zakrętów, jeżeli pomiar nie pogorszy innych biegów. **Wyjście awaryjne:** gdy po dwóch próbach nadal utyka, te jedne schody zostają w kształcie z main, a wpis idzie do rejestru.
2. Test: przechodzień w górę i w dół tych schodów na torach co 0,2 m (dziś `flight-bends-walk.test.ts` prowadzi tylko Seki). Klucze skanu (738; 143) i (736; 144) z tego samego zakrętu powinny wtedy zniknąć.
3. Uwagi blokujące kuratora 2, jeżeli są.
4. Czerwone testy z CI na bieżącym HEAD poza 11 złotymi śladami (te wpisuje orkiestrator po scaleniu main).
Sprawdź na koniec sondą S/v-schody3c/v-npc.ts, że reszta przechodniów (842 tory, 60 niedojść) się nie pogorszyła.
Kurator 2: PRZYJĘTE bez uwag blokujących; wiersze topografii w S/schody3-kurator2.json.
CI na 46a1463f2 (31.12 10:45): na razie padają tylko 11 złotych śladów i `map-ground-golden` (4485 na 4493 wierzchołki; podaj wartości i skąd osiem nowych, wpisuje je orkiestrator). Reszta zadań dobiega; sprawdź check-runs przed startem.
CI 46a1463f2 dobiegło: wszystko inne zielone (e2e też), padają tylko 11 złotych śladów i map-ground-golden.
