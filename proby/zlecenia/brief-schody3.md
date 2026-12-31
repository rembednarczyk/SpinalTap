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
