# Brief: G-1273 (van na załomie w zbocze 30% w górę na gazie 0,3 obracany dwa razy)

Rola: glitch-fixer, pakiet sim (`packages/sim/src/world/vehicle/righting.ts`). Gałąź `fix/g1273-van-zalom`, baza origin/main. Raport do 2,5 tys. znaków, też do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1273-raport.md`. Budżet startu 30 tys.

## Wejścia
- `docs/glitches.md`: G-1273 (grep `### G-1273`), pokrewne G-1272, G-1274, G-1275 (ten sam obszar: `atCap`, `turnFor`, `liftOut`). Weryfikacja v1707 (`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1707-raport.md`).
- Karta `docs/mapa/auta/obrot-na-kola.md`. Kroki `docs/agenci-kroki/car-probe.md`, `dowod.md`, `bramki.md`.

## Zadanie
1. Odtwórz z rejestru i ustal przyczynę drugiego obrotu. Jeśli ta sama przyczyna tłumaczy G-1274 albo G-1275, napisz to w raporcie (nie naprawiaj ich bez potwierdzenia liczbami).
2. Test przyjęcia z rejestru: pada na main, przechodzi z poprawką.
3. Sonda aut trzy razy: `pnpm car:probe all --ref origin/main --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1273-probe` (przed, po pierwszym działającym commicie, na końcu). Regresja w drugim przebiegu zatrzymuje pracę: napraw albo oddaj liczby.
4. `pnpm dowod`, `pnpm mutate docs/mutacje/g1273.json`. Rejestr przez `python3 -I tools/rejestry/rej.py` (przyczyna, status w PR).

## Zasady
- Nie ruszaj `tyre.ts`, `wheel-spin.ts` (równolegle G-1268) ani `body-ground.ts` (PR #1711 w drodze do main).
- Nowe testy do 50% limitu czasu przy tempie main (CI liczy ok. 5 razy wolniej niż lokalnie pod obciążeniem: celuj lokalnie poniżej 2 s na test); bez podnoszenia limitów i wyjątków. Złoty hash: jeśli się zmienia, stop i powód w raporcie.
- Bramki: `pnpm gates --skip test:rerun --pkgs sim --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1273-gates`.
- Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Nie pushuj. Commity po polsku ze stopką z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt`.
- Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
