# ADR-0143 P3b-3: gęste kable z lampionami nad deptakiem jak na wizji
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (S = ten katalog). Worktree /home/user/SpinalTap/.claude/worktrees/lampiony, gałąź feat/adr0143-p3b3-lampiony z origin/main (z nadbudowami #2094). Najpierw `pnpm install --offline --frozen-lockfile`.

## Po co
Użytkownik trzyma się wizji („trzymamy się referencji wizji”) i dostał obietnicę osobnego zlecenia na lampiony. Na wizji między kurtynami neonów wiszą wachlarze kabli z równymi sznurami lampionów. U nas jest kilka losowych kabli, a lampion to gładka jaskrawa kostka bez ramki. To część wzorcowego fragmentu ulicy klinika – Neon Koi, cel 8/10 w cechach „gęstość lampionów”, „wygląd lampionu z bliska”, „układ kabli”.

## Wzór (obejrzyj przed pracą)
- Obrazy: S/wizja/shots/pelna-moc-{mega,dachy,prog,zdobienia}.png; inne ujęcia S/wizja/shot.mjs.
- Kod: S/wizja/src/variants/pelna-moc/nad.js wiersze 9–23 (układ, zwis, lampion), materialy.js wiersz 58 (materiał lampionu). Oś Z wizji jest odwrócona względem gry.
- Liczby: 15 punktów zaczepienia po stronie północnej, x = 246, 256, 266, 276, 286, 296, 304, 313, 323, 333, 346, 357, 369, 384, 402; z każdego wachlarz 3 kabli (4 dla x 300–340, czwarty bez lampionów) do punktów po południowej stronie co ok. 6,5 m; wysokość zaczepu 5,6–9,2 m; zwis `0,35 + 0,035 · długość`; kabel do 34 m. Lampion 23 × 31 cm (0,20 × 0,27 · 1,15), co 1,55 m wzdłuż kabla, pierwszy 0,8 m od ściany, obrót losowy, czapka i krótka zawieszka 12 cm, jeden kolor na kabel. Szkło: jasny środek blisko bieli `#fff2dc`, ciemniejszy brzeg góra–dół, ciemna ramka z czterech stron w kolorze · 0,10, lekkie migotanie 8%.

## U nas
- `packages/engine/src/renderer/mapcity/canyon-plan.ts`: `spanCables`, `drawSpanCables`, `cable`, `CABLE_CLEARANCE` 3,5 m, `LANTERN_DROP`. Pytają o nie: rysowanie, niskie patrole (`drones/patrol-world.ts`), skan glitchy.
- Wzór organizacji: `neon-curtain.ts` (`CURTAIN_ROWS`, `STRETCH`, `onStretch`): stałe rzędy na odcinku deptaka zastępują losowe, reszta miasta bez zmian.

## Zakres
1. Za `?look=elewacje` (i w `full`) odcinek deptaka x 246–404 dostaje stałe wachlarze według liczb wzoru, zaczepione na prawdziwych fasadach. Losowe kable i lampiony na tym odcinku znikają razem z tym przełącznikiem.
2. Lampion według wzoru: ramka, czapka, zawieszka, jasny środek, kolor z zestawu wzoru. Nocą świeci, dniem jest zgaszony albo ledwo widoczny jak pręty (`ROD_LOOK.day`). Z daleka (ok. 40 m i więcej) nie migocze: użyj sposobu, którym pręty trzymają najmniejszą szerokość.
3. Telefon (`lite`): dziś lampionów nie ma. Sprawdź, ile kosztuje wersja uproszczona (kwadrat świecący w jednym rysowaniu z istniejącym materiałem szyldów). Jeśli nie dokłada wywołań rysowania i mieści się w budżecie trójkątów, włącz; jeśli nie, zostaw bez i podaj liczby.
4. Reszta miasta za przełącznikiem: tylko nowy wygląd lampionu na dzisiejszych kablach, bez dokładania kabli.

## Czego nie wolno zepsuć
- Bez parametru gra ma 0 innych pikseli (2 kadry) i te same trasy patroli (11 pasów, te same miejsca).
- Kable i lampiony nie przecinają: szyldów, prętów kurtyn, wykuszy, balkonów, nadbudów, koron drzew, megaekranów, snopów Bramy; prześwit 3,5 m nad brukiem. Niskie patrole przelatują nad albo między nimi tak jak dziś nad kurtynami.
- Korony domów, kopuła Akweduktu i nadbudowy z P3b-2 zostają czytelne: udział zasłoniętych wierzchołków koron najwyżej +2 punkty względem main (przyrząd z P3b-2: poszukaj w `packages/engine/test/neon-curtain.test.ts`). Pręty kurtyn mają zostać widoczne w kadrze `mega`.
- Zabytki: żaden kabel nie zaczepia się o Bramę Krakowską, kościół ani Trybunał poza zdejmowalną warstwą 2077 (sprawdź listę zabytków w `docs/topografia.md`).
- Budżety trójkątów, wywołań rysowania i limity testów bez zmian. Skaczące piksele przy ruchu oka co 3 cm: najwyżej 0,40% w kadrze z 50 m (dziś 0,31%).

## Dowód
Test czysty (bez przeglądarki) na układ, odstępy, prześwit i brak kolizji; każdy próg z dwóch stron i w pliku mutacji `docs/mutacje/adr0143-p3b3.json` (w tym każde miejsce, w którym nowy kod jest podłączony). Migawka `nadbudowy-2077` zmieni się tylko, jeśli lampiony wchodzą w jej kadr: wtedy nowa, obejrzana.
Arkusz S/pm/p3b3/ark1.png: wizja, main, po; kadry `mega`, `zdobienia`, `dachy`, `prog`, lampion z 3 m, widok z dachu na ulicę, dzień (`mega` 13:00), telefon (`?quality=low`). „Przed” to dist nadbudów: S/pm/p3b2/dist-r5. Własny dist zostaw w S/pm/p3b3/dist-po i podaj sha. Najwyżej 6 kadrów na jedno wejście do kolejki. Obejrzyj każdy kadr przed oddaniem.
Opis PR: S/pr-p3b3.md (dla gracza prostym językiem, tabela pomiarów, czego nie sprawdzono). ADR-0143: wiersz etapu P3b-3 i krótki stan; `changelog.d/` jeden plik. Rejestru glitchy nie edytujesz: znaleziska w raporcie.

## Kolizje
Równolegle: farba (P1d-1: `npr/toon-shader`, `painted-ink`, `wall-paint`, `paint-*`), ręce (`arm-clear`, `render-sync`), fartuch (`sheet-*`, `tools/blender`). Nie zmieniaj tych plików; gdy lampion potrzebuje zmiany w tuszu albo farbie, opisz ją w raporcie. Potem na ten etap wejdzie P1d-2 (światło lampionów na ścianach, promień 3,8 m, siła 0,10): wystaw listę położeń i kolorów lampionów jedną czystą funkcją.
