# Brief: G-1268 (auto zrzucone przodem na płaski grunt przesuwa się 4-20 m)

Rola: glitch-fixer, pakiet sim. Gałąź `fix/g1268-zrzut-przodem`, baza origin/main (13e03c31, po G-1267). Raport do 2,5 tys. znaków, też do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1268-raport.md`. Budżet startu 30 tys.

## Wejścia
- `docs/glitches.md`: G-1268 (grep `### G-1268`), dla kontekstu G-1267 i G-1234 (tylko pola Opis i Przyczyna).
- Karty `docs/mapa/auta/{obrot-na-kola,drive-car,ground-contacts}.md`.
- Kroki: `docs/agenci-kroki/car-probe.md`, `dowod.md`, `bramki.md`.

## Zadanie
1. Najpierw zmierz na main: zrzut przodem z 1,5; 2 i 2,5 m na płaski grunt, 4 modele, z kierowcą i bez, gaz 0. Ustal, czy to odbicie po uderzeniu przodem, brak tarcia po lądowaniu (np. stan `slides` z G-1267) czy obrót. Jeśli na main przesunięcie ≤ ok. 1 m, zgłoś to i zakończ (glitch nieaktualny).
2. Test przyjęcia: przesunięcie najwyżej ok. 1 m (próg z pomiaru, uzasadniony w commicie; test pada przy poszerzeniu progu i bez strażnika).
3. Poprawka w `packages/sim/src/world/vehicle/*`. Sonda aut trzy razy (przed, po pierwszym działającym commicie, na końcu): `pnpm car:probe all --ref origin/main --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1268-probe`. Regresja w drugim przebiegu zatrzymuje pracę.
4. `pnpm dowod`, mutacje `pnpm mutate` (plik `docs/mutacje/g1268.json`).
5. Rejestr przez `python3 -I tools/rejestry/rej.py`: G-1268 (przyczyna, status w PR) oraz dopisek do G-1234 z weryfikacji v1699b: „rozjazd po wczytaniu na polu bloczków 0,3 m urósł po G-1267 z 1,62 do 2,93 m (keptContact, 27/108 cięć); na main tam, gdzie auta jadą (pole 0,12), do 5,27 m”.

## Zasady
- Nowe testy do 50% limitu czasu przy tempie main, bez podnoszenia limitów i wyjątków `tools/test-time`. Złoty hash: jeśli się zmienia, stop i powód w raporcie.
- Bramki: `pnpm gates --skip test:rerun --pkgs sim --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1268-gates`.
- Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Nie pushuj. Najpierw `pnpm narzedzia`, jeśli istnieje. Commity po polsku ze stopką z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt`.
- Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
