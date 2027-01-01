# Zlecenie: ludzie grzęznący przy ścianach, autach i krawędziach (G-2318, G-2323, G-2314, G-2316), pierwsze szukanie drogi załogi (G-2322) i wolny test (G-2324)

Zasady: `S/brief-rules.md` (S = /tmp/claude-0/s/999399459739/scratchpad). Worktree /home/user/SpinalTap/.claude/worktrees/grzezna, gałąź fix/ludzie-grzezna od origin/main z #2250. #2249 (dostawy: `van-way.ts`, `van-round.ts`, `passerby-walk.ts`, `territory-groups.ts`) wejdzie do main lada chwila: gdy `git fetch` go pokaże, scal origin/main zwykłym merge commitem przed końcowymi pomiarami. Praca LEKKA, bez przeglądarki. Najpierw `pnpm install --offline --frozen-lockfile`. Pełne wpisy: docs/glitches.md na gałęzi rejestr-1374.

Każdy glitch: osobny commit, test, który pada bez poprawki, pomiar przed i po na co najmniej 3 ziarnach.
1. **G-2318 i G-2323:** strażnicy z radiowozu suną coraz wolniej wzdłuż ściany albo grzęzną na stojącym aucie i nie dochodzą na miejsce. Najpierw przyczyna (krok po kroku: cel, kierunek, kolizja, droga), dopiero potem poprawka w nawigacji pieszych, bez wyjątków dla konkretnych miejsc. Cel: 0 z 19 przebiegów z grzęźnięciem; kto nie ma drogi, wraca do wozu, a nie stoi.
2. **G-2316:** tłum staje ponad 2 s w siedmiu miejscach torów (S/przejscia). Ustal przyczynę. Gdy to ta sama co w punkcie 1, jedna poprawka.
3. **G-2314:** przechodzień ze stopni przy krawędzi pomostu Zamkowej, 7 z 780. Cel 0, pozostałe przejścia bez pogorszenia.
4. **G-2322:** pierwsze szukanie drogi pieszo do 180 ms w jednym kroku. Cel: żaden krok ponad 20 ms na tej samej maszynie, wynik szukania bez zmian. Możliwe: rozłożenie na kroki albo węższe okno; załoga nie może przez to stać dłużej niż 0,5 s.
5. **G-2324:** przygotowanie `police-over-tiles.test.ts` (makeLaneGraph, 3,3 s lokalnie, ponad 10 s na GitHubie). Przyspiesz `makeLaneGraph` albo podziel test; limitu nie podnoś. Graf ma wyjść identyczny (hashes:check, `lane-graph` bez zmian).

**Kolizje, nie ruszaj:** seki-gra i cien2 (packages/engine), przewrot (`takedown-system.ts`, przewrót). `van-way.ts` i `van-round.ts` świeżo z #2249: zmiana tylko, gdy konieczna, z ponownym `van-wedge` i `van-posts`.
**Złote ślady:** nie wpisujesz; lista, wartości i przyczyna w `S/grzezna/slady.txt`.
**Oddaj:** `S/pr-grzezna.md` (ok. 1500 znaków, „Naprawia: …”), changelog.d, mutacje z `--auto-linie --base origin/main`, raport do 1500 znaków. Gdy nie zdążysz ze wszystkim, oddaj punkty 1, 2 i 5, resztę wypisz.

## Wyniki CI pierwszej wersji (#2253, 6892e2dbd, 1.01 06:20): do naprawy w rundzie 2
Logi: S/grzezna/ci1/*.log. Na main te testy są zielone (4e50d2bc3), więc to zmiany tej gałęzi. Progów i asercji nie luzować.
1. `police-block.test.ts` > level 3 on Al. Tysiąclecia, ziarna 1, 3, 7: załoga blokady nie stoi na swoim miejscu za autem, zanim Seki dojedzie.
2. `flight-chase.test.ts` > schody z wiaduktu Zamkowej (G-255): `expected null not to be null` dla (742; 163) → (725,5; 167) i (731,8; 161,9) → (730,4; 164,6), czyli nie ma już przejścia. Podejrzane: nowe warunki w `step-bands.ts`, `crowd.ts`, `ganger-walk.ts`.
3. `police-abandoned.test.ts` > poziom 1 i 3: następne auto pościgu (unit 5) nie rusza w ciągu sekundy, gdy załoga poprzedniego nie żyje.
4. `baked-terrain.test.ts` > tabela kafla 0_1: treść czyta dwa kafle więcej niż tabela. Sprawdź, czy te dwa kafle są naprawdę potrzebne (dziesięć linijek na kafel to dłuższe wczytywanie), i dopiero wtedy `pnpm map:bake`.
5. 11 śladów `police-unit-golden`: zostają dla orkiestratora, ale lista ma odpowiadać ostatecznemu kodowi.
Przed oddaniem lokalnie: te cztery pliki oraz wszystkie `packages/sim/test/police-*.test.ts`, `flight-*`, `crowd-*` i `baked-*`, w partiach po 3-4 pliki.
