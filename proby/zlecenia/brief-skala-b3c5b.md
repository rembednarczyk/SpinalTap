# Brief: ADR-0115 B3c5b, generator i warstwa `traffic` (sieć ruchu pieczona przy imporcie)

Decyzja użytkownika 10.12: „Puść B3c5b i B3c6”. Kolejność w slocie Lublina: B3c5b → B3c5c → migracja zapisu v58 (flagi `parked-taken:<n>` na miejsca) → B3c6. To zlecenie obejmuje TYLKO B3c5b.

## Baza
- B3c5a (PR #1513, gałąź `feat/mapa-kafle-b3c5`, HEAD 71eeb835) jest przyjęte przez kuratora (k1513) i weryfikatora (v1513), ale jeszcze nie scalone: czeka na G-1191 (kontrola „Unit test time” czerwona też na main). Zrób gałąź `feat/mapa-kafle-b3c5b` od `origin/feat/mapa-kafle-b3c5`. Gdy #1513 wejdzie na main, orkiestrator powie; wtedy scal `origin/main` (merge z -m i stopką, bez rebase).
- ADR-0115, sekcje „Drogi do wyboru”, „Decyzja (B3c5, 10.12)”: droga A. Brief B3c5: `brief-skala-b3c5.md`, raporty `skala-b3c5-raport.md`, `skala-b3c5-czas-raport.md`, przegląd kuratora `k1513-raport.md` (wszystko w scratchpadzie).

## Zakres B3c5b
- Generator importu (tym samym kodem co gra, `@seki/sim/lublin`, jak `osm:props`) liczy całą sieć i zapisuje:
  - nową warstwę kafla `traffic`: kawałki tras z liniowym odniesieniem na trasie (ISO 19148: id trasy, miary od i do, punkty, przystanki, zakręty i łuki w kawałku) oraz węzły i krawędzie grafu policji w kaflu;
  - tabelę tras (id, użycie, ulica, długość, prędkość, pojazdy, `then`, `ring`, dzielnica, pudełko) w kolejności miasta, w warstwie trzymanej stale.
- Zmiana kontraktu `MapTileLayer` (core, obszar Architekta): opisz w ADR-0115 i trzymaj się granic pakietów z CLAUDE.md.
- Gra jeszcze NIE czyta warstwy (to B3c5c). Wynik gry równy main.

## Warunki kuratora k1513 dla B3c5b (obowiązkowe testy)
1. Test równości sieci pieczonej z siecią liczoną z całego miasta z odciskiem geometrii (fingerprint), pilnowany w `tables:check`.
2. Kawałki każdej trasy pokrywają [0, długość] bez dziur i nakładek powyżej 0,01 m.
3. Gra czyta id/s0/reversed/half z treści i nigdy ich nie przelicza (dotyczy też tego, co B3c5a już zapisało).
4. Węzły grafu policji leżą na pasach.

## Zasady
- Wzorce: Linear Referencing (ISO 19148), pieczenie sieci pasów (ZoneGraph UE5, MassTraffic), dane trzymane stale (World Partition „always loaded”). Opisz różnice w ADR.
- Zmiana importu i treści `lublin` → przegląd agenta `topography-curator` po Twojej pracy (zleca orkiestrator).
- Rozmiar: zmierz warstwę `traffic` i tabelę (surowo i gzip) dziś i ekstrapoluj na Lublin; dług warstwy `map` (ok. 250 MB) nie może rosnąć.
- Złoty hash podłogi bez zmian (podłoga nie ma aut). `pnpm hashes:check`, `pnpm tables:check`, skan glitchy bez nowych miejsc.
- Małe commity, Conventional Commits po polsku, stopka sesji. Nie pushuj. Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, bez amend.
- Bramki: typecheck, lint, depcheck, test:related, testy sim/core/persistence/app, build.

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c5b-raport.md`: co zrobione, pomiary rozmiaru, testy warunków k1513, bramki, czego nie sprawdzono, uwagi do B3c5c i B3c6.
