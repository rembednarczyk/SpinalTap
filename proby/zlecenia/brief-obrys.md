# G-622: obrys skóry postaci liczony na procesorze przy każdym wczytaniu i klonie
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/obrys, gałąź perf/obrys-postaci od fix/wczytywanie-postaci (PR #2122, wejdzie do main jako squash; potem scal origin/main). Wpis: `python3 -I tools/rejestry/rej.py show G-622` w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt). Praca LEKKA: jeden proces vitest naraz, przeglądarka tylko do pomiaru, przez seki-heavy, najwyżej dwa przebiegi po 5 min.

## Stan
Loader glTF woła `refreshBoundingInfo(true, true)` dla każdej siatki ze szkieletem, a `Mesh._copySource` liczy to znowu przy klonie. Pomiar w Chromium bez GPU: start w Neon Koi trwa 22,6 s, w tym 2,37 s obrysu (1,94 s pliki, 0,43 s klony); nowa postać 24-58 ms, 45 siatek naraz 194 ms; najdłuższe zadanie z obrysem 914 ms. Obrys czyta Babylon przy odrzucaniu siatek poza kadrem i sortowaniu przezroczystych; cienie liczą od korzenia figury (`shadow-square.ts`). Pudełko z samej geometrii zgadza się w `civilian`, `kaito`, `mori` i `seki`, ale w `base-female`, `ganger` i `kurosawa` jest przesunięte o 1,3-1,5 m, więc samo `useBoundingInfoFromGeometry` dla wszystkich plików jest błędem. W testach robi to już `skipSkinnedBounds` (packages/engine/test/game-models.ts).

## Cel
Ta sama gra i ten sam obraz, bez tej pracy na głównym wątku. Najprostsza droga, którą trzeba sprawdzić najpierw: obrys liczony raz na plik (albo wypieczony z danych) i przekazywany klonom, w układzie, w którym Babylon go czyta. Wybierz według pomiaru, a nie według wygody; możliwe wersje: raz na plik i kopia do klonów; wspólne pudełko figury z zapasem na pozy; pominięcie w loaderze i własne pudełko w `ModelLibrary`.

## Warunki
1. Żadna siatka postaci nie znika z kadru wcześniej niż dziś: każdy plik z manifestu, pozy stania, chodu, biegu, kucania, siadu, leżenia, trafienia i ciosu; kamera z ośmiu stron i postać przy każdym brzegu kadru. Porównaj z dzisiejszym obrysem i z prawdziwym zasięgiem wierzchołków w pozie. Gdy dzisiejszy obrys sam gubi siatkę w pozie, napisz, czego nie psujesz, i nie naprawiaj tego po cichu.
2. Ruchome dodatki bez zmian: łańcuszki tkaniny (`sheet-*`), broń, hełmy, ubrania z ekwipunku, postacie w podglądzie menu i w samochodzie, ciała leżące.
3. Kolejność rysowania przezroczystych (włosy, okulary) taka jak dziś.
4. Pomiar przed i po w tym samym przebiegu i na tej samej maszynie: czas obrysu przy starcie, przy nowej postaci i najdłuższe zadanie. Podaj też, ile z 22,6 s startu to jest, bez obiecywania więcej. W tym samym pomiarze nazwij pięć najdłuższych zadań startu (jest tam zadanie 4,9 s bez obrysu): co je wypełnia. Tylko raport.
5. Bez dodatkowej pracy na klatkę. Liczba wywołań rysowania w tych samych kadrach nie większa niż dziś plus 2 %.

## Dowód
Test, który pada bez zmiany (liczba przeliczeń obrysu na plik i na klon) i testy z punktu 1 na prawdziwych plikach; nowy test najwyżej 50 % limitu 20 s w CI, które jest 3,5-5 razy wolniejsze. Mutacje docs/mutacje/obrys-postaci.json, `--ci` (S/mutacje-ci.md). Wszystkie testy `packages/engine/test/model-*` i `character-*`. Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Bez nowych migawek: różnica w migawce znaczy błąd. Opis PR S/pr-obrys.md, pierwszy wiersz „Naprawia: G-622”, stopka jak w S/pr-modele.md; changelog.d tylko, gdy zysk przy starcie przekracza sekundę w pomiarze. Zdanie w ADR-0076.

## Kolizje
Próba tułowia (tulow): `character-models.ts`, `model-rig.ts`, `skin-under.ts`. Płaszcz: `character-models.ts` (jedna linia). Światło (mgla): `npr/*`, `mapcity/*`. Rejestru nie edytujesz; znaleziska poboczne w raporcie.

## Dopisek 27.12, 08:55
PR #2122 (modele) wszedł do main jako squash. Przed bramkami scal origin/main; przy konflikcie w plikach z #2122 wersja z main jest tą samą treścią co Twoja baza.
