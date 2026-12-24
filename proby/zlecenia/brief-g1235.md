# Brief: G-1235, miękki kontakt nadwozia (ADR-0120 E4)

Rola: glitch-fixer, pakiet sim. Gałąź `fix/g1235-miekki-kontakt` od `origin/main`. Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1235-raport.md`.

## Cel
Samotny narożnik w kontakcie nadwozia daje sztywny impuls i przewraca auto (rów, niecka). Miękki kontakt w `pushOut` według ADR-0120 D5. E4 idzie teraz przed E1 (decyzja użytkownika 12.12).

## Wejścia
- Zacznij od mapy: `docs/mapa/auta/_index.md` i karty `push-out.md`, `ground-contacts.md`, `solve-block.md`, `obrot-na-kola.md`, `car-probe.md` (pilot ADR-0121: sprawdzamy, ile kodu czytasz na starcie, więc najpierw karty, kod tylko w cytowanych miejscach).
- `docs/adr/0120-kontakt-nadwozia-z-gruntem.md`: „Etapy” (kolejność) i „E4. G-1235: miękki kontakt (D5)” z testem przyjęcia i mutacjami; D5 w „Decyzji” (grep).
- G-1235 grepem po ID w `docs/glitches.md`.
- Nie wczytuj: całych plików `packages/sim/src/world/vehicle/*` przed kartami, innych ADR-ów, rejestrów w całości.

## Warunki
- warunek: test przyjęcia i mutacje dokładnie jak w ADR-0120 E4 (car:probe dips: niecka 0 przewrotek, rów najwyżej 134 na bok i 16 przez maskę; `vehicle-bank` z ziarnami i medianą trzech; test widocznej miękkości do 5 cm);
- warunek: `car:probe ledge, save, mirror, field` bez nowych przewrotek, zapis równy co do bitu;
- uwaga: po E4 przyjdzie E1 (gałąź `fix/g1254-highestin`, niewypchnięta), która dokłada punkty wnętrza podłogi; test rowu G-1227 (hatchback 0,6×6@15, mediana przechyłu ≤ 0,5) ma po E1 przechodzić dzięki E4. Jeśli możesz, sprawdź E4 także na tej gałęzi (`git -C /home/user/SpinalTap/.claude/worktrees/agent-a8bbdc684a7dabf8f log` tylko do odczytu, własną próbę rób przez `git merge` w osobnej gałęzi u siebie) i podaj wynik G-1227 w raporcie;
- po zmianie kodu popraw cytaty kart mapy w swoim commicie `docs:` (`pnpm exec vitest run tools/mapa` musi przejść; `pnpm mapa:index`).

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Bramki: `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1235-gates --pkgs sim`, czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Złoty hash zgłaszasz, nie zmieniasz. Limit ok. 25 plików. Rejestry przez `rej.py` w ostatnim commicie `docs:`.
