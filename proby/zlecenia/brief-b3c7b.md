# Brief: ADR-0115 B3c7b (etykiety spójnych obszarów siatki marszu liczone przy imporcie)

Rola: lublin-rozrost. Gałąź `feat/mapa-b3c7b-etykiety`, baza origin/main. Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c7b-raport.md`. Budżet startu 40 tys.

## Wejścia
- ADR-0115: „Zostaje” po wykonaniu B3c7 (grep „B3c7b”) i „Warunki kuratora (k1657) na B3c7b”.
- T-022 (`docs/topografia.md`), G-1264 (odcięte obszary siatki marszu; tylko do pomiaru, naprawa osobno).
- Kroki: `docs/agenci-kroki/bramki.md`, `dowod.md`, `map-przelicz.md` (lub `pnpm help map:przelicz`).

## Zadanie
1. Etykiety spójnych obszarów liczone przy imporcie (indeks per strona: etykiety komórek strony i ich obszary w całym mieście), wchodzą do `AREAS` jako wartości startowe; pierwszy zalew do celu bez drogi nie dociąga już całej części mapy.
2. Warunki k1657: test „etykieta z importu równa etykiecie z zalewu” na wszystkich obszarach; `tables:check` zielone; liczba i obrys obszarów w raporcie dla kuratora (dziś dwa główne: zachód x −200..1122, Nabrzeże x 2300..2700).
3. Pliki mapy przez `pnpm map:przelicz`, nie ręcznie. `lublin:pomiary` przed i po (`reach:equal`, `ring:edge`, skan bez nowych kluczy).
4. `pnpm dowod`, mutacje, bramki: `pnpm gates --skip test:rerun --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c7b-gates`. Wpis w ADR-0115 „Wykonanie (B3c7b, 13.12)”.

## Zasady
- Równolegle w PR #1706 (B3c8d, zwalnianie kafli): nie ruszaj `boot.ts`, dzierżaw ani `HeldScenery`. Złoty hash: jeśli się zmienia, stop i powód w raporcie.
- Nowe testy do 50% limitu czasu przy tempie main; bez podnoszenia limitów i wyjątków.
- Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Nie pushuj. Commity po polsku ze stopką z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt`.
- Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
