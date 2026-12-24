# Brief: G-1269 (auto na dachu w poprzek rowu 0,4×1 m obracane 2-3 razy)

Rola: glitch-fixer, pakiet sim (`packages/sim/src/world/vehicle/righting.ts`). Gałąź `fix/g1269-dach-w-rowie`, baza origin/main. Raport do 2,5 tys. znaków, też do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1269-raport.md`. Budżet startu 30 tys.

## Wejścia
- `docs/glitches.md`: G-1269 (grep `### G-1269`); dla kontekstu pola Przyczyna G-1267 i G-1263 (archiwum: `docs/glitches-archiwum.md`).
- Sonda dachu z weryfikacji v1681b: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1681b*` (4 modele × 7 położeń krawędzi × 2 kierunki); jeśli jej nie ma, odtwórz ją z opisu w rejestrze.
- Karty `docs/mapa/auta/obrot-na-kola.md` i `ground-contacts.md`. Kroki `docs/agenci-kroki/car-probe.md`, `dowod.md`, `bramki.md`.

## Zadanie
1. Zmierz na main (sonda dachu w poprzek rowu 0,4×1 m): ile przebiegów ma więcej niż jeden obrót; ustal przyczynę.
2. Test przyjęcia: najwyżej jeden obrót w każdym przebiegu; pada na main, przechodzi z poprawką; próg z uzasadnieniem.
3. Sonda aut trzy razy: `pnpm car:probe all --ref origin/main --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1269-probe` (przed, po pierwszym działającym commicie, na końcu). Regresja w drugim przebiegu zatrzymuje pracę: napraw albo oddaj liczby.
4. `pnpm dowod`, `pnpm mutate docs/mutacje/g1269.json`. Rejestr przez `python3 -I tools/rejestry/rej.py` (przyczyna, status w PR).

## Zasady
- Nie ruszaj `tyre.ts` (osobna praca G-1268 czeka na decyzję użytkownika).
- Nowe testy do 50% limitu czasu przy tempie main; bez podnoszenia limitów i wyjątków. Złoty hash: jeśli się zmienia, stop i powód w raporcie.
- Bramki: `pnpm gates --skip test:rerun --pkgs sim --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1269-gates`.
- Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Nie pushuj. Commity po polsku ze stopką z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt`.
- Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
