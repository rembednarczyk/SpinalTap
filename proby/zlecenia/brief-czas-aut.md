# Brief: czas testów aut po E1 ADR-0120 (#1681) blokuje CI

Rola: glitch-fixer, pakiet sim. Gałąź `perf/czas-testow-aut` od `origin/main`. Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/czas-aut-raport.md`. Budżet startu 30 tys. tokenów. Priorytet: najwyższy, blokuje scalanie wszystkich PR-ów.

## Fakty
- CI na main d5f361b1 (#1681, E1: podłoga nie wchodzi w bloczki, `highestIn`): `Unit tests (4)` czerwone, limit 20 s przekroczony: `vehicle-high-centred` (van z półki 3 m i 3,5 m), `hover-lublin` (patrol z basenu W-3), `vehicle-righting-solids` (grzbiet 0,3 m z murkiem, donicami, ścianą; płot), 21-29 s.
- Kontrola „Unit test time” na PR-ach #1687 i #1688 (zmiany tylko w tools) czerwona: przy tempie main 15,9-17,4 s, ponad 75% limitu: `vehicle-bank` (G-1198, uskok 3 m), `vehicle-righting-solids` (3 przypadki), `vehicle-high-centred` (pole bloczków 1,2 m: datsun, hatchback, taxi, nowe testy ponad 50%; van z półki 3,5 m). Log: `gh api repos/rembednarczyk/SpinalTap/actions/jobs/150862620903/logs`.
- `bench:ab` autora E1: pole bloczków +68,8% (najgorsza para +92,3%), jezdnia i stok szybsze.

## Cel
Wrócić z tymi testami poniżej progów kontroli (nowy test ≤ 50%, każdy ≤ 75% limitu przy tempie main), zgodnie z ADR-0083: profil, nie wyższy limit. Najpierw profil (`--cpu-prof` jednego testu albo licznik wywołań), potem tańsza ścieżka w kodzie E1 (np. `highestIn`, odczyty bloków, `bodyUnder`) przy tym samym wyniku symulacji.

## Warunki
- Wynik symulacji równy co do bitu: `car:probe save` bit-równe, złoty hash bez zmian (zgłaszasz, nie zmieniasz), testy E1 (G-1254, G-1263) i G-1209 r2 zielone.
- Bez podnoszenia limitów i bez wpisów w `tools/test-time/src/exceptions.ts`. Zmniejszenie pracy samego testu (mniej kroków, krótszy czas symulacji) tylko gdy test nadal pada na mutacji, którą łapał; każdą taką zmianę uzasadnij w raporcie z dowodem (`pnpm dowod`).
- Pomiar przed i po: czasy tych testów (`pnpm exec vitest run <pliki> --reporter verbose`, z katalogu głównego worktree, przez seki-heavy) i `pnpm bench:ab origin/main HEAD`.
- Gdy samo przyspieszenie kodu nie wystarczy: raport z wariantami i kończ, bez wyjątków w test-time.
- Uwaga: równolegle agent G-1267 pracuje w `righting.ts` (ratunek z pola bloczków); nie zmieniaj logiki obrotu, tylko koszt.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Pliki edytuj narzędziem Edit; przed własnym skryptem sprawdź `pnpm narzedzia`.
- Bramki: `pnpm gates --skip test:rerun --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/czas-aut-gates --pkgs sim`. Mutacje `pnpm mutate` gdy dodajesz strażnika. Po zmianie kodu cytaty kart mapy (`pnpm exec vitest run tools/mapa`; `pnpm mapa:index`). Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
