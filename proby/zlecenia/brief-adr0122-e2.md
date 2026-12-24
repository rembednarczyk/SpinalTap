# Brief: ADR-0122 E2, `pnpm car:probe all --ref` (P2)

Rola: feature-builder. Gałąź `feat/adr0122-e2-car-probe-all` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e2-raport.md`.

## Cel
P2 z `docs/adr/0122-procedury-zamiast-tokenow.md`: `pnpm car:probe all --ref <ref> --out <katalog>` puszcza wszystkie rodziny (`dips`, `field`, `ledge`, `save`, `mirror`, `hump` i co jeszcze jest) dla HEAD i `ref`, zapisuje JSON i jedną tabelę różnic (przewrotki na bok i przez maskę, skoki, leżące, obroty, pary lustrzane, zapis co do bitu, podłoga w bloku, kroki > 2 cm) z flagą REGRESJA przy pogorszeniu.

## Wejścia
- ADR-0122 cały.
- `tools/car-probes/README.md`, `docs/mapa/auta/car-probe.md`, `tools/car-probes/src/car-probe-cli.ts`.
- Wzór zestawień robionych ręcznie: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1668b-raport.md` (sekcja 2 i 4).

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Narzędzie ma test w `tools/<nazwa>/test`, który pada przy zepsutej mierze (napisz mutację narzędzia i pokaż czerwień). Jeśli nowy katalog w `tools/`, sprawdź `tools/ci-scope` (CROSS_CUTTING) i `vitest` workspace, żeby test szedł w CI.
- Skrypt w root `package.json`. Instrukcja użycia: krótki plik w `docs/agenci-kroki/` (kiedy wołać, co czytać z wyniku), odsyłacz w ADR-0122 „Etapy”.
- Bramki: `pnpm gates --out <scratchpad>/<etap>-gates --pkgs tools` (albo pakiety, które dotykasz), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Ciężkie przebiegi przez `/home/user/bin/seki-heavy`; równolegle pracuje kilku agentów, więc jeden ciężki przebieg naraz.
- Limit ok. 25 plików. Raport do 2,5 tys. znaków, szczegóły w pliku raportu.
