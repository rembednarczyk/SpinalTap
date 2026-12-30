# Poziome podesty schodów zamkowych i postać zanurzona w schodach (G-849, G-2276)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/podesty, gałąź fix/podesty, wychodzi z przyjętej zmiany schodów (PR #2214, gałąź fix/schody-jasne). Gdy #2214 wejdzie do main, scal main. Poprzednie zlecenie: S/brief-schody.md, kontrola: S/v-schody.

## Stan
G-849 jest już raz zrobione na gałęzi `fix/schody-podesty` i wycofane w fix/schody-jasne (9a3132926). Podesty wyszły poziome, biegi mają 12, 40 i 13 stopni po 0,129-0,157 m, z bazy `steps-riser-norm` zeszło 7 wpisów. Problem: siatka gruntu 1,25 m objęła cały kafel `podzamcze-1-0` i zmieniła ślady w `traffic-golden` (5), `police-unit-golden` (1), `abutments`, `ground-cut`; padł też `drone-low-pool-sunk` z nieznanej przyczyny.

## Zakres
1. **G-849.** Odtwórz wynik tamtej gałęzi, ale zagęszczenie gruntu ma działać tylko w obrysie schodów i podestów (z wąskim przejściem do siatki kafla, bez szczelin na styku). Poza obrysem wysokości gruntu mają być bit w bit takie jak dziś: test na próbkach całego kafla. Wtedy złote ślady ruchu i policji nie powinny drgnąć. Jeśli mimo to się zmienią, ustal dlaczego i opisz; wartości nie wpisujesz.
2. **`drone-low-pool-sunk`:** ustal przyczynę i usuń ją albo pokaż, że nie dotyczy tej zmiany.
3. **G-2276** (z obliczeń, nikt nie widział tego w ruchu): na 10 biegach 100 stopnic stoi ponad 0,45 m nad gruntem, po którym się chodzi, najwięcej 1,69 m przy (673,5; -197,8), dalej (687,6; -183,8) i (762,4; 217,2). Najpierw obejrzyj trzy najgorsze miejsca w `pnpm podglad` z Seki idącą po biegu. Jeśli postać rzeczywiście tonie w stopniach, podnieś grunt chodzenia pod biegiem tym samym mechanizmem co w punkcie 1 (albo obniż bieg, gdy to on jest źle posadowiony; sprawdź z danymi OSM i NMT). Ruch pieszych, aut i osłon w tych miejscach sprawdź testami. Dodaj kontrolę skanu: stopnica nie wyżej niż 0,45 m nad gruntem chodzenia, baza 0 albo wpisane wyjątki z powodem.
4. Jeśli punkt 3 okaże się większy niż poprawka tych 10 biegów, zrób 1 i 2, a w raporcie opisz, co jest potrzebne.

Prawdziwy Lublin: schody zamkowe mają poziome podesty; nie zmieniasz ich miejsca, szerokości ani liczby biegów.

## Zdjęcia
Schody zamkowe z dołu, z góry i z boku oraz trzy miejsca z G-2276 z postacią na środku biegu, przed i po, w dzień; jeden kadr nocą z `?look=full`.

## Kolizje
`obsada` pracuje nad ruchem postaci w engine, `zdobienia` nad fasadami, `luki` dopisuje testy miasta. Rejestru glitchy nie edytujesz. Dane mapy przez `pnpm -s osm:build` tylko przez seki-heavy.
