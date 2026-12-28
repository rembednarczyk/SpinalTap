# Ciała po śmierci: G-1169, G-1152, G-1153, G-481, G-1301, G-2155, G-2160
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/ciala, gałąź fix/ciala-po-smierci z origin/main 103be4efd. Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-1152` (tylko odczyt). Praca LEKKA: jedna przeglądarka na raz, najlepiej podgląd na żywo (S/podglad-zywo.md) albo zdjęcia na GitHubie (S/zdjecia-ci.md).

## Najpierw pomiar
Wpisy są z grudnia i listopada, część mogły już naprawić późniejsze zmiany (`body-lay.ts`, `character-deaths.ts`, #2053, #2136, #2162). Każdy odtwórz na bazie testem albo sondą. Nieaktualny: napisz dowód, do rejestru dopisze orkiestrator. ADR-0119 i `docs/adr/archiwum/0090-nogi-z-klipow-mixamo.md` mówią, jaka ma być śmierć.

## Osobny commit i test na wpis
1. **G-1169** zwłoki po wczytaniu zapisu i po powrocie kawałka mapy leżą w pozie śmierci, tej samej, w której zostały (ten sam klip i strona, jeśli da się odczytać z tego, co już jest w zapisie; schematu zapisu nie zmieniasz).
2. **G-1152** upadek i leżące ciało nie wchodzą w ścianę: głowa, ręce i nogi po właściwej stronie. Rozszerz istniejące `layBody`, bez drugiej drogi. Sprawdź kąt, wnękę, cienką ścianę, auto i ciało przy krawędzi dachu. Bez przeskoku na końcu upadku.
3. **G-1153** stopy nie suną po ziemi w upadku z klipu: skracasz drogę bioder, stopa podparcia stoi, dopóki klip ją podpiera. Podaj przesuw przed i po (dziś do 0,6 m).
4. **G-481** ciało zabitego w skoku albo na drabinie opada na grunt pod nim (teren, dach, kładka), tak jak przy zwykłej śmierci.
5. **G-1301** cztery sceny a-d z testu przyjęcia we wpisie.
6. **G-2155** nogawka w szpic i but jak oderwany po upadku z biegu (Mori, ok. 110 klatek po upadku; S/v-e4-kadry3.png, jeśli jest). Ustal przyczynę i sprawdź na pięciu innych postaciach.
7. **G-2160** pierwsza klatka upadku w ruchu wkłada dłoń w spodnie: do 1 cm przy 30, 60 i 120 klatkach/s.
Gdy któryś okaże się osobną dużą pracą, zostaw go z opisem przyczyny i zrób resztę; mówisz o tym wprost w raporcie.

## Warunki
Zmieniasz `packages/engine`; symulacja, zapis i złote hashe zostają. Ruch rąk i dłoni żywych postaci bez zmian (to wymaga zgody użytkownika). Dzieci nie giną i nie dostają żadnych nowych reguł ciała. Bez krwi i ran. Koszt: leżące ciało nic nie liczy co klatkę; podaj czas upadku 12 osób naraz przed i po. Każdy test do 50 % limitu, pierwsza postać w pliku przez `beforeAll(scene.warm, 20_000)`.

## Dowód
Test każdego wpisu pada bez poprawki. Mutacje docs/mutacje/ciala.json, `--ci` (S/mutacje-ci.md). Film albo klatki przed i po dla 2, 3 i 6: S/pm/ciala. Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-ciala.md: pierwszy wiersz „Naprawia: G-…” tylko domknięte, zakończenie (stopka) jak w S/pr-pauza.md; plik w changelog.d.

## Kolizje
`plecak` zmienia dodatki postaci (`model-accessories.ts`, `back-pack.ts`, `model-dress.ts`), `malunek` i `koi` fasady, `petla` pakiet app. Nie ruszaj ich. Rejestru nie edytujesz; znaleziska poboczne w raporcie.
