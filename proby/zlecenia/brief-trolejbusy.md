# Zlecenie: trolejbusy kończące trasę w pasie aut (G-2326, G-1638) i auto pchane od tyłu (G-2325), zator na rondzie (G-2327)

S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/trolejbusy, gałąź fix/trolejbusy-konce od origin/main (z #2249 i #2250). Zasady: `S/brief-rules.md`. Baza: aktualny origin/main. Praca LEKKA; `map:przelicz` i `hashes:check` przez /home/user/bin/seki-heavy z timeout w środku.
1. **G-2326 i G-1638:** trolejbus stoi na końcu trasy w pasie aut, (598; 380) i (1098; 266). Sieć trolejbusowa w OSM idzie dalej; najpierw dalszy ciąg trasy (rodzina G-1614, `TROLLEY_RINGS`), a gdy go nie ma, koniec poza pasem aut. Pomiar z S/skrety (41 końców, 3 ziarna): najechania dziś 20, cel 0 o stojący trolejbus.
2. **G-2327:** zator na rondzie Dmowskiego ponad 40 s w 5 z 14 ziaren. Zmierz po punkcie 1 (S/skrety/rondo-*.txt), dopiero potem szukaj dalszej przyczyny.
3. **G-2325:** `lookAhead` w `traffic-yield.ts` i ten sam próg w `systems/ai/van-way.ts` liczą człowieka przy tylnym zderzaku jako stojącego na drodze. Auto ma odjechać, a nikogo nie potrącić.
Każdy glitch: osobny commit, test, pomiar. Złotych śladów nie wpisujesz: lista, wartości, przyczyna w `S/trolejbusy/slady.txt`. Przegląd kuratora topografii dla punktu 1.
**Oddaj:** `S/pr-trolejbusy.md`, changelog.d, mutacje, raport do 1500 znaków.

## Kolizje
Otwarty #2253 (fix/ludzie-grzezna) zmienia `content/{traffic-junctions,parked-fit,lane-graph-make,crowd}.ts`, `content/lublin/step-bands.ts`, `world/police-crew.ts`, `systems/police-stages.ts`, `systems/ai/ganger-walk.ts`, `world/vehicle/{beside-car,door-approach}.ts`: nie ruszaj ich, a gdy musisz, najmniejsza zmiana i słowo w raporcie. `packages/engine` zajęty (Seki, bruk).
Dalszy ciąg trasy bierz z danych OSM w repo, nie zmyślaj linii; gdy OSM nie rozstrzyga, zatrzymaj punkt i napisz. Liczba trolejbusów na mapie bez zmian. Przed końcem uruchom wszystkie `packages/sim/test/{traffic,trolley,vehicle,police}-*.test.ts` w partiach: CI #2253 pokazało, że wybór bramek lokalnych to za mało.
