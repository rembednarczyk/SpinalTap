# Zlecenie: trolejbusy kończące trasę w pasie aut (G-2326, G-1638) i auto pchane od tyłu (G-2325), zator na rondzie (G-2327)

Zacznij DOPIERO po scaleniu #2249 (dostawy) i #2250 (skręty): te same pliki i kafle. Zasady: `S/brief-rules.md`. Baza: aktualny origin/main. Praca LEKKA; `map:przelicz` i `hashes:check` przez /home/user/bin/seki-heavy z timeout w środku.
1. **G-2326 i G-1638:** trolejbus stoi na końcu trasy w pasie aut, (598; 380) i (1098; 266). Sieć trolejbusowa w OSM idzie dalej; najpierw dalszy ciąg trasy (rodzina G-1614, `TROLLEY_RINGS`), a gdy go nie ma, koniec poza pasem aut. Pomiar z S/skrety (41 końców, 3 ziarna): najechania dziś 20, cel 0 o stojący trolejbus.
2. **G-2327:** zator na rondzie Dmowskiego ponad 40 s w 5 z 14 ziaren. Zmierz po punkcie 1 (S/skrety/rondo-*.txt), dopiero potem szukaj dalszej przyczyny.
3. **G-2325:** `lookAhead` w `traffic-yield.ts` i ten sam próg w `systems/ai/van-way.ts` liczą człowieka przy tylnym zderzaku jako stojącego na drodze. Auto ma odjechać, a nikogo nie potrącić.
Każdy glitch: osobny commit, test, pomiar. Złotych śladów nie wpisujesz: lista, wartości, przyczyna w `S/trolejbusy/slady.txt`. Przegląd kuratora topografii dla punktu 1.
**Oddaj:** `S/pr-trolejbusy.md`, changelog.d, mutacje, raport do 1500 znaków.
