# Brief: G-1277 (start gry bez ponowienia ani ekranu błędu, gdy openMapTiles odrzuci: pusta strona)

Rola: glitch-fixer, pakiet app (`packages/app/src/boot.ts`). Gałąź `fix/g1277-start-ponowienie`, baza origin/main. Raport do 2,5 tys. znaków, też do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1277-raport.md`. Budżet startu 30 tys.

## Wejścia
- `docs/glitches.md`: G-1277 (grep `### G-1277`), test przyjęcia z wpisu. ADR-0115 (B3c6d, B3c8d: zegar portu `map-tiles-fetch.ts`). Uwaga: PR #1706 (gałąź `feat/mapa-kafle-b3c8d`) zmienia `boot.ts` i `map-tiles-fetch.ts` i lada chwila wejdzie do main; po jego scaleniu scal main do swojej gałęzi przed oddaniem.
- Kroki `docs/agenci-kroki/dowod.md`, `bramki.md`.

## Zadanie
1. Odtwórz: port, którego pierwsze żądanie pada raz, i port stale niedostępny. Ustal, gdzie rozruch gubi błąd.
2. Test przyjęcia z rejestru: po jednym błędzie gra startuje po ponowieniu; stale niedostępny port daje ekran błędu z przyciskiem ponowienia (tekst w `i18n/{en,pl}`). Pada na main, przechodzi z poprawką.
3. Jeden spec e2e rozruchu, jeśli dotknięty (`pnpm e2e --bg …`, potem `pnpm czekaj`).
4. `pnpm dowod`, `pnpm mutate docs/mutacje/g1277.json`. Rejestr przez `python3 -I tools/rejestry/rej.py` (przyczyna, status w PR).

## Zasady
- Nie ruszaj `packages/sim` (równolegle G-1268, 5b2).
- Nowe testy do 50% limitu czasu przy tempie main (CI liczy ok. 5 razy wolniej niż lokalnie pod obciążeniem: celuj lokalnie poniżej 2 s na test); bez podnoszenia limitów i wyjątków. Złoty hash: jeśli się zmienia, stop i powód w raporcie.
- Bramki: `pnpm gates --skip test:rerun --pkgs app --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1277-gates`.
- Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Nie pushuj. Commity po polsku ze stopką z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt`.
- Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
