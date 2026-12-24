# Brief: ADR-0122 E5, `pnpm bench:memo` (P7)

Rola: feature-builder. Gałąź `feat/adr0122-e5-bench-memo` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e5-raport.md`.

## Cel
P7 z `docs/adr/0122-procedury-zamiast-tokenow.md`: `pnpm bench:memo --ref <ref> --out <katalog>` w `tools/bench-ab`: mikrobenchmarki gorących pamięci treści (`perChunk` trafienie, `surfacesAt` z komórki, `parkedCarsOf`, `SHAPED_TERRAIN.get`, `WORLD_CHUNKS.props`, `CROWD_CHUNKS[id]`, `WORLD_STREET_PROPS[id]`, leniwe punkty, `footGroundAt`, `furnitureNear`, `barriersNear`), HEAD wobec `ref` w osobnym worktree, mediana z 5 przebiegów po 2 mln wywołań, tabela ns na wywołanie z flagą przy różnicy ponad próg szumu (ustal próg z dwóch przebiegów tego samego drzewa).

## Wejścia
- ADR-0122 cały; `tools/bench-ab/src/bench.ts` i README.
- Wzory ręczne: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1667-raport.md` (sekcja „Gra bez release”) i `scratchpad/v1669-raport.md` (punkt 5), skrypty w `scratchpad/v1669/`.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Narzędzie ma test w `tools/<nazwa>/test`, który pada przy zepsutej mierze (napisz mutację narzędzia i pokaż czerwień). Jeśli nowy katalog w `tools/`, sprawdź `tools/ci-scope` (CROSS_CUTTING) i `vitest` workspace, żeby test szedł w CI.
- Skrypt w root `package.json`. Instrukcja użycia: krótki plik w `docs/agenci-kroki/` (kiedy wołać, co czytać z wyniku), odsyłacz w ADR-0122 „Etapy”.
- Bramki: `pnpm gates --out <scratchpad>/<etap>-gates --pkgs tools` (albo pakiety, które dotykasz), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Ciężkie przebiegi przez `/home/user/bin/seki-heavy`; równolegle pracuje kilku agentów, więc jeden ciężki przebieg naraz.
- Limit ok. 25 plików. Raport do 2,5 tys. znaków, szczegóły w pliku raportu.
