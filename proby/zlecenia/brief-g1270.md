# Brief: G-1270 (punkt podłogi do 14-17 cm w bloczku po pełzaniu)

Rola: glitch-fixer, pakiet sim (`packages/sim/src/world/vehicle/body-ground.ts`). Gałąź `fix/g1270-podloga-w-bloczku`, baza origin/main. Raport do 2,5 tys. znaków, też do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1270-raport.md`. Budżet startu 30 tys.

## Wejścia
- `docs/glitches.md`: G-1270 (grep `### G-1270`); kontekst G-1267 i G-1254 (archiwum `docs/glitches-archiwum.md`), raport `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1267-raport.md`.
- Karty `docs/mapa/auta/ground-contacts.md`. Kroki `docs/agenci-kroki/car-probe.md`, `dowod.md`, `bramki.md`.

## Zadanie
1. Zmierz na main sondą pól G-1267 (pola bloczków 0,35 m co 1,2 i 1,5 m, zbocze 30% przodem pod górę pod hamulcem): głębokość każdego punktu podłogi, także wewnętrznego (reguła INSIDE). Ustal przyczynę.
2. Test przyjęcia z rejestru: żaden punkt podłogi nie głębiej niż 3 cm w bloczku (mediana), skok 5 cm; pada na main, przechodzi z poprawką; próg z uzasadnieniem.
3. Sonda aut trzy razy: `pnpm car:probe all --ref origin/main --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1270-probe` (przed, po pierwszym działającym commicie, na końcu). Regresja w drugim przebiegu zatrzymuje pracę: napraw albo oddaj liczby.
4. `pnpm dowod`, `pnpm mutate docs/mutacje/g1270.json`. Rejestr przez `python3 -I tools/rejestry/rej.py` (przyczyna, status w PR).

## Zasady
- Nie ruszaj `tyre.ts` (G-1268 czeka na decyzję) ani `righting.ts` (równolegle G-1271).
- Nowe testy do 50% limitu czasu przy tempie main; bez podnoszenia limitów i wyjątków. Złoty hash: jeśli się zmienia, stop i powód w raporcie.
- Bramki: `pnpm gates --skip test:rerun --pkgs sim --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1270-gates`.
- Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Nie pushuj. Commity po polsku ze stopką z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt`.
- Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
