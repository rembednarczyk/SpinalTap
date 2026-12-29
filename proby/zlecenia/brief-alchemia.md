# Wnętrze Alchemii budowane po kawałku (G-2265)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/alchemia, gałąź perf/alchemia-po-kawalku z origin/main. Praca LEKKA (najwyżej jedna przeglądarka naraz).
Rejestr z wpisem: w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 `python3 -I tools/rejestry/rej.py show G-2265` (tylko czytasz).

## Co jest
Pomiar z #2201 (bez karty, `look=full,elewacje`): najdłuższa klatka jazdy to 419-507 ms, z tego ok. 400 ms to `build` w `packages/engine/src/renderer/alchemia/alchemia-view.ts:164`: całe wnętrze powstaje w jednej klatce. Narzędzia pomiaru: S/klatki/{miara3,klatki,dlugie}.mjs, seria4.sh i tabela w S/pr-klatki.md. Wzorzec budowy po kawałku: `mapcity/sliced-bake.ts` (G-2132) i przygotowanie w kawałkach z #2189.

## Zrób
1. Zmierz, z czego składa się te 400 ms (siatki, materiały, kompilacja, wysłanie do karty) i kiedy budowa rusza (odległość, kierunek).
2. Rozłóż budowę na klatki z limitem pracy na klatkę, w kolejności od tego, co widać z ulicy. Ma ruszać na tyle wcześnie, żeby przy pełnej prędkości auta wnętrze było całe, zanim widać je przez drzwi i szyby. Zmierz najkrótszy zapas w metrach.
3. Od razu w całości, jak dziś: wczytanie zapisu w środku, metro i skok, wejście do Alchemii zanim kawałki się skończą (wtedy dokończ resztę bez dziury w obrazie i kolizjach), pierwszy obraz gry.
4. Odejście w trakcie budowy i powrót: nic nie zostaje podwójnie ani w połowie; `dispose` w trakcie zwalnia wszystko.

## Cel i dowód
- Najdłuższa klatka na tej samej trasie jazdy krótsza o co najmniej 30 %, bez odśmiecania osobno; mediana nie gorsza niż 2 % ponad rozrzut. Pary przed i po, 3 razy, na przemian.
- Gotowe wnętrze identyczne z dzisiejszym: ta sama lista siatek, wierzchołków i materiałów (test porównuje budowę w kawałkach z budową naraz).
- Test liczący pracę na klatkę pada na main; testy punktów 3 i 4. Każdy test do 5 s lokalnie.
- Najwyżej 4 kadry przed i po (`pnpm zdjecia --ci`, S/zdjecia-ci.md): wejście z ulicy, hala, P-2, galeria; obejrzane.
## Bramki i oddanie
`pnpm dowod`, mutacje z `--auto-linie --base origin/main`, `pnpm gates` raz przez seki-heavy. Nie kończ, dopóki każda bramka nie da wyniku. Opis S/pr-alchemia.md do 1500 znaków z linią „Naprawia: G-2265” (gdy cel spełniony; inaczej „część G-2265”). Wpis w changelog.d.
## Kolizje
`klatki` (#2201: babylon.ts, sliced-bake.ts, prop-batch.ts, model-bounds.ts, model-bytes.ts, render-sync.ts, arrivals.ts), `malunek-nadbudow` (ściany, npr), `kreska-lod` (npr/ink-*, painted-ink, line-art), `ruch` i `mori-gra` (postacie): ich plików nie ruszaj; gdy musisz, zgłoś w raporcie.
