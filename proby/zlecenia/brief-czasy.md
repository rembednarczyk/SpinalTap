# G-2248: testy na GitHubie z zapasem przed limitem 20 minut
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/czasy, gałąź test/zapas-czasu-ci z origin/main. Praca LEKKA, bez przeglądarki.

## Problem
29.12 część 6 z 8 testów jednostkowych #2189 przerwano po 20 min 18 s, brakowało jednego pliku (`packages/sim/test/traffic-junction-drive.test.ts`, 207 s na main). Ten sam zestaw na main: 18,5 min, zwykle 9-15. Maszyny GitHuba różnią się ok. 1,6 raza. Log: S/pamiec/u6.log. Najdłuższy plik: `packages/engine/test/arm-clip.test.ts`, 377 s, na wolnej maszynie 643 s (z podziału z 28.12 zostały `arm-clip-gaits`, `arm-clip-cloth`, `arm-clip-cast.ts`). Wpisy: G-2248 i notatka o arm-clip z 28.12 w docs/glitches.md (rejestr: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2248`, tylko odczyt). Podział na części: ADR-0109, `tools/test-time` i zapisane czasy.

## Zrób
1. Lista plików ponad 120 s na GitHubie z trzech ostatnich pełnych biegów main i z #2187, #2189 (logi: `gh api repos/rembednarczyk/spinaltap/actions/jobs/<id>/logs`).
2. **Przyspiesz przyczynę, zanim podzielisz:** profil `arm-clip` (`--cpu-prof`), potem `traffic-junction-drive` i następne. Wspólne dane liczone raz, wierzchołki wybrane raz, bez powtórnego ładowania modeli. **Bez utraty przypadków, bez rzadszych klatek, bez luźniejszych progów** (zasada użytkownika). Dowód: te same liczby przypadków i te same mierzone minimum i maksimum przed i po, i mutacje, które dalej padają.
3. Dopiero potem podział na pliki do 180 s na GitHubie.
4. Kolejność w części: najdłuższe pliki startują pierwsze, a czas części liczy się z liczby robotników, a nie z samej sumy. Sprawdź, czy narzędzie podziału tak robi; jeśli nie, popraw z testem.
5. Odśwież zapisane czasy istniejącym narzędziem. Strażnik: test, który pada, gdy zapisany czas pliku przekracza 240 s (lista wyjątków tylko maleje).
Limitów zadań i testów nie podnosisz.

## Dowód
Tabela: plik, sekundy przed i po (GitHub albo ta sama maszyna, trzy przebiegi, mediana), szacowany czas każdej z 8 części. Cel: żadna część ponad 15 min na wolnej maszynie (czas zwykły × 1,6). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-czasy.md, bez wpisu w changelog.d.

## Kolizje
`reka` zmienia `renderer/clips` i testy leżących (`rise-skin`, `lying-*`, `leg-skin`); `mori-gra` modele i manifest; `dzielnice` `npr/wall-*`. Tych testów nie ruszaj. Rejestru nie edytujesz.
