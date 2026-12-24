# Brief: ADR-0122 E1, `pnpm lublin:pomiary` (P1)

Rola: feature-builder. Gałąź `feat/adr0122-e1-lublin-pomiary` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e1-raport.md`.

## Cel
P1 z `docs/adr/0122-procedury-zamiast-tokenow.md`: jedna komenda `pnpm lublin:pomiary --ref <ref> --out <katalog>` w `tools/review-probes`, która puszcza `reach:equal`, `ring:edge`, `tiles:measure`, pomiar sterty w node (start -> wschód nabrzeża, z `release` i bez, mediana z 2) i skan (`scan:diff` albo test skanu), i zapisuje `pomiary.json` plus tabelę tekstową HEAD wobec `ref` (równe/różne, braki, MB, czasy z ostrzeżeniem o szumie).

## Wejścia
- ADR-0122 cały (krótki).
- Istniejące: `tools/review-probes/src/{reach-equal,ring-edge,tiles-measure}.ts`, `docs/agenci-kroki/` (pliki o pomiarach, grep „tiles:measure”).
- Pomiar sterty, który agenci pisali ręcznie: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c8b2-raport.md` (grep „Sterta”) i skrypty w `scratchpad/b3c8b2/` (tylko do wzoru).
- Nie wczytuj kodu gry poza tym, czego wymaga uruchomienie miar.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Narzędzie ma test w `tools/<nazwa>/test`, który pada przy zepsutej mierze (napisz mutację narzędzia i pokaż czerwień). Jeśli nowy katalog w `tools/`, sprawdź `tools/ci-scope` (CROSS_CUTTING) i `vitest` workspace, żeby test szedł w CI.
- Skrypt w root `package.json`. Instrukcja użycia: krótki plik w `docs/agenci-kroki/` (kiedy wołać, co czytać z wyniku), odsyłacz w ADR-0122 „Etapy”.
- Bramki: `pnpm gates --out <scratchpad>/<etap>-gates --pkgs tools` (albo pakiety, które dotykasz), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Ciężkie przebiegi przez `/home/user/bin/seki-heavy`; równolegle pracuje kilku agentów, więc jeden ciężki przebieg naraz.
- Limit ok. 25 plików. Raport do 2,5 tys. znaków, szczegóły w pliku raportu.
