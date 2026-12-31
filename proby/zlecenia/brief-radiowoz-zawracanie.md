# Radiowóz przy zawracaniu i na ostrym zakręcie: G-2290, G-2291, G-2289
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Treść glitchy: `awk "/^### G-2290 /{f=1;print;next} /^### /{f=0} f" docs/glitches.md` w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt). Worktree /home/user/SpinalTap/.claude/worktrees/radiowoz, gałąź fix/radiowoz-zawracanie od origin/main (d76c3a49a, z #2230 i #2239). Najpierw `pnpm install --offline --frozen-lockfile`. Praca LEKKA: sama symulacja, bez zdjęć i przeglądarki.

## Stan
Poprzednio: #2175, #2181, #2209, #2230 (S/brief-radiowoz5.md, S/brief-radiowoz-domkniecie.md, opisy PR S/pr-radiowoz*.md). Objazd po 10 s z #2230 działa przy omijaniu na drodze, nie przy samym zawracaniu. Kod: `packages/sim/src/world/police-{turn,round,driver,beside}.ts`. Sondy i ustawienia z numerami tras podają wpisy i opisy PR; szukaj ich w S (grep „p304”, „calls 30”).

## Kolejność (osobny test, który pada na main, i osobny commit na glitch)
1. Jeden pomiar wszystkich ustawień z trzech wpisów, wynik S/radiowoz-zawracanie/przed.json. Ten sam skrypt mierzy „po”.
2. **G-2290 (S3):** wóz na wezwaniu stoi bez końca, gdy Seki stoi 2 m od punktu zawracania. Ma po ok. 10 s wybrać inne wyjście, tak jak przy omijaniu na drodze: zawrócić w innym miejscu, cofnąć się albo podjechać dalej i wysadzić załogę, jeśli już jest blisko celu. Użyj istniejącego mechanizmu, bez nowego trybu jazdy. Nie wolno jej potrącić ani zepchnąć.
3. **G-2291 (S3):** ostry zakręt (294; 122), wóz wychodzi 3,5 m obok pasa i staje przy ścianie z pełnym gazem. Najpierw przyczyna z liczbami: prędkość na wejściu, promień, skręt. Poprawka ma działać dla każdego takiego zakrętu, bez wyjątku dla miejsca.
4. **G-2289 (S4):** otarcia 0,5–1,9 kJ przy zawracaniu. Sprawdź, ile zostaje po punktach 2 i 3; resztę opisz liczbą, nie dokładaj mechanizmu.
Wolno oddać częściowo; nie wolno pogorszyć dojazdów.

## Warunki przyjęcia
- G-2290: w podanych ustawieniach żadnego postoju ponad 20 s, pchnięć Seki ponad 0,3 m nie przybywa.
- G-2291: ziarna 7001 i 7103 bez uderzenia w ścianę i bez przestawiania, dojazd nie dłuższy niż dziś.
- Średni czas dojazdu na wezwania i w pościgu nie rośnie o więcej niż 3 %, żadne udane dziś wezwanie nie przestaje się udawać (zestaw z testów i sond #2230).
- Koszt kroku symulacji bez mierzalnego wzrostu (pomiar przeplatany).
- Złote ślady `police-unit-golden`, `traffic-golden`, `determinism`: nie wpisujesz ich, podajesz listę, wartości i przyczynę w S/radiowoz-zawracanie/slady.txt.
- Zachowanie policji wobec gracza się nie zmienia (gwiazdki, strzały, areszt).
- Mutacje docs/mutacje/radiowoz-zawracanie.json z `--auto-linie --base origin/main` (S/mutacje-ci.md).

## Kolizje
Nikt inny nie pracuje w `packages/sim/src/world/police-*`. Otwarte gałęzie: drzewa i gladkie (engine/mapcity), graffiti (core/world/decals, kafle map/*.json), seki-gra (blender), cien2 (npr/toon-*). Rejestru nie edytujesz.

**Oddaj:** opis PR S/pr-radiowoz-zawracanie.md (ok. 1500 znaków), wpis w changelog.d/, raport do 1500 znaków.
