# Brief: G-1265 (auto w przejściu węższym od siebie o kilka mm między ścianami ponad 0,5 m wjeżdża na nie albo wisi nosem w górę)

Rola: glitch-fixer, pakiet sim (`packages/sim/src/world/vehicle/body-ground.ts`). Gałąź `fix/g1265-waskie-przejscie`, baza origin/main. Raport do 2,5 tys. znaków, też do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1265-raport.md`. Budżet startu 30 tys.

## Wejścia
- `docs/glitches.md`: G-1265 (grep `### G-1265`); kontekst ADR-0120 (kontakt nadwozia), G-1256 i G-1254 w archiwum (`docs/glitches-archiwum.md`), weryfikacja v1665 (`scratchpad/v1665*`, jeśli jest).
- Karty `docs/mapa/auta/ground-contacts.md`. Kroki `docs/agenci-kroki/car-probe.md`, `dowod.md`, `bramki.md`.

## Zadanie
1. Zmierz na main: sedan i hatchback, dwie ściany heightAt 0,6-1,2 m, przejście węższe od auta o 2-20 mm, wjazd prosto (i skośnie 5°); co robi para przeciwna w `alongFace` (body-ground.ts:325-332) wobec progu WALL 0,5 m z `wayOut` (body-ground.ts:121). Ustal przyczynę.
2. Test przyjęcia z rejestru (albo uzasadniony, jeśli rejestr go nie ma): auto nie wjeżdża na ściany i nie wisi nosem w górę; pada na main, przechodzi z poprawką.
3. Sonda aut trzy razy: `pnpm car:probe all --ref origin/main --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1265-probe` (przed, po pierwszym działającym commicie, na końcu). Regresja w drugim przebiegu zatrzymuje pracę: napraw albo oddaj liczby.
4. `pnpm dowod`, `pnpm mutate docs/mutacje/g1265.json`. Rejestr przez `python3 -I tools/rejestry/rej.py` (przyczyna, status w PR).

## Zasady
- Nie ruszaj `tyre.ts` (równolegle G-1268) ani `righting.ts`.
- Nowe testy do 50% limitu czasu przy tempie main (CI liczy ok. 5 razy wolniej niż lokalnie pod obciążeniem: celuj lokalnie poniżej 2 s na test); bez podnoszenia limitów i wyjątków. Złoty hash: jeśli się zmienia, stop i powód w raporcie.
- Bramki: `pnpm gates --skip test:rerun --pkgs sim --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1265-gates`.
- Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Nie pushuj. Commity po polsku ze stopką z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt`.
- Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
