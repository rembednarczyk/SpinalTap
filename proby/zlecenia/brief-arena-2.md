# Arena mechanik, krok 2: strona `?arena`, sytuacje `stop`, `chod`, `cios`, pasek klatek

S=/tmp/claude-0/s/999399459739/scratchpad. Najpierw S/brief-rules.md, potem ADR-0144 (docs/adr/0144-arena-mechanik.md), S/plan-sandbox-razem.md (PR 5, p. 2 i 6) i S/pr-arena-1.md. Decyzja użytkownika: docs/decyzje.md:777 pkt 6.
Worktree /home/user/SpinalTap/.claude/worktrees/arena2, gałąź feat/arena-2, zaczęta od feat/arena-1 (PR w CI, wejdzie do main przed tym krokiem). Pakiety zainstalowane.

## Cel
Agent robiący nogi, ręce albo tułów ma dostać powtarzalny pasek klatek jednej sytuacji bez tytułu i nowej gry. Miara: od polecenia do paska zimny start najwyżej ok. 60 s, a kolejna sytuacja na otwartej stronie wyraźnie krócej. Zmierz i podaj.

## Zakres
1. Strona `?arena=<sytuacja>` jako wiersz w `PAGES` (`boot.ts`): ładowana tylko pod tym adresem. Zwykła gra bez nowego kosztu startu, pobierania i menu (pokaż wielkość plików builda przed i po).
2. Plac w chunku: podłoga jako bryła (`deck`), schody i pochylnia na 3 m, siatka metra na podłodze tylko wtedy, gdy nie wymaga zmian w engine. Światło stałe, godzina z parametru.
3. Sytuacje jako dane: ziarno, stan startu, lista wejść i chwile klatek. `stop` (bieg, zatrzymanie, po płaskim i na schodach), `chod` (chód, bieg, sprint, skręt), `cios` (Seki uderza Hebi i dostaje cios; Hebi oszczędzają nieuzbrojoną do flagi `met_fixer`, strzelec sam jej nie zauważa: sytuacja ma sama zapewnić walkę). Ten sam adres daje zawsze te same klatki co do kroku symulacji.
4. Rysowanie wyłącznie przez wspólne części: `game-renderer.ts`, `world-view.ts`, `presenters/time-of-day.ts`, `presentCombat`. Stały krok czasu, rysowanie na żądanie, znak gotowości.
5. Pasek klatek w narzędziu: rozszerz istniejące `pnpm podglad` (tools/zdjecia), nie twórz drugiego procesu ani nowej komendy w root, jeśli da się bez. Wynik: jeden PNG z klatkami obok siebie, podpis czasu i sytuacji, kamera z boku i z przodu; opcjonalnie mp4. Opis w docs/agenci-kroki/zdjecia.md.
6. Z kontroli kroku 1: test wczytania zapisu z południa (`TimeOfDaySync.reset` z `sent = 1` dziś przechodzi).

## Dowód
- Test w Node: arena podaje `RenderPort` te same wywołania i argumenty co gra dla tego samego świata; różnice tylko na jawnej liście z powodem. Dwa przebiegi sytuacji dają te same pozycje, inne ziarno inne.
- Test, że gra nie ładuje kodu areny.
- Obejrzyj paski trzech sytuacji własnymi oczami i opisz, co na nich widać: czy Seki stoi na podłodze, czy cios trafia, czy kamera pokazuje całe ciało. Zostaw je w S/arena2/ (`stop.png`, `chod.png`, `cios.png`).
- Ta sama chwila ruchu w arenie i w pełnej grze, jeden kadr obok siebie: poza Seki ma być ta sama. S/arena2/zgodnosc.png.
- Mutacje na GitHubie: S/mutacje-ci.md. Najwyżej jeden nowy spec e2e, start w `beforeAll`, poniżej połowy limitu. `pnpm gates` raz na końcu.

## Kolizje
Nie ruszaj: `packages/app/src/boot-params.ts` (farba), `packages/engine/src/renderer/{character-animation,arm-*,sheet-*}.ts` (ręce, fartuch), `packages/engine/src/npr/*` i `mapcity/*` (farba, kreska), `e2e/ui-scale.spec.ts`. Drugi agent (worktree karta) pracuje nad buforem geometrii w engine: bez zmian w silniku.
Maszyna: dwie ciężkie prace naraz; wszystko z przeglądarką przez /home/user/bin/seki-heavy. Najpierw kod i testy w Node, przeglądarka krótko.

## Poza zakresem
Osłona, auto, panel dla człowieka, link na telefon (następny krok). Żadnych poprawek ruchu: gdy arena pokaże błąd ruchu, opisz go.

## Oddajesz
Małe commity, opis PR w S/pr-arena-2.md, paski w S/arena2/, czasy zimnego i ciepłego startu, lista plików kroku 3.
