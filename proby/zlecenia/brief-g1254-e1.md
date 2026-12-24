# Brief: ADR-0120 E1, G-1254 z G-1263

Rola: glitch-fixer, pakiet sim. Gałąź `fix/g1254-highestin` (wypchnięta, 2799096c: E1 z rundy 1), dalej na niej, tylko nowe commity. Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1254-e1-raport.md`.

## Cel
E1 (podłoga nie wchodzi w bloczki, `highestIn`, przejście poziomu) do scalenia na main, który ma już E2 (#1665) i E4 (#1668, miękki kontakt). Razem z G-1263: obrót na koła nie stawia auta drugi raz w tym samym miejscu (decyzja użytkownika 12.12: naprawiać na gałęzi E1).

## Wejścia
- Mapa: `docs/mapa/auta/_index.md`, karty `car-ground.md`, `meeting.md`, `obrot-na-kola.md`, `push-out.md`, `car-probe.md`.
- `docs/adr/0120-kontakt-nadwozia-z-gruntem.md`: „E1. G-1254” (test przyjęcia, mutacje, koszt), „Wykonanie E4” (FACE_UP, REST), punkt „Kruchość G-1209 r2”.
- G-1254, G-1263, G-1227, G-1204 grepem po ID w `docs/glitches.md`.
- Raporty: `scratchpad/g1254-raport.md` (runda 1, sekcja czerwonych testów), `scratchpad/g1235-r2-raport.md` (sekcja „Decyzja o E1”: liczby E1+E2+E4).
- Nie wczytuj: całych plików `packages/sim/src/world/vehicle/*` przed kartami, innych ADR-ów, rejestrów w całości.

## Warunki
- Najpierw `git merge origin/main -m "chore: scalenie main do fix/g1254-highestin" ` (ze stopką z CLAUDE.md), konflikty rozwiąż na korzyść E2/E4 w `contact.ts`.
- warunek (decyzja użytkownika 12.12 „Próg E1 3 cm, zgoda”): test przyjęcia G-1254 przy miękkim kontakcie ma próg podłogi 3 cm (mediana), skok 5 cm bez zmian (najgorsze ziarno). Wpisz decyzję w `docs/decyzje.md` i zmień próg w ADR-0120 E1; mutacja `SPACING` 0,6 ma nadal padać (wcześniej przez skok 6,1 cm).
- warunek (decyzja 12.12): test hatchbacka z szerszym bloczkiem oczekuje 0 obrotów.
- G-1263: obrót na koła wybiera miejsce, z którego auto nie wraca od razu do tej samej sytuacji; G-1209 r2 (najwyżej 2 obroty) zielony; test, który pada bez poprawki.
- G-1227 (rów hatchback 0,6×6@15, mediana przechyłu ≤ 0,5) i G-1204 zielone; `car:probe ledge, save, mirror, field, dips` bez nowych przewrotek względem main, zapis równy co do bitu; złoty hash zgłaszasz, nie zmieniasz.
- Uwaga z v1668b (jeśli tanio): próg `FACE_UP` 0,5 w `contact.ts` jest pilnowany testem tylko na skrajach (0 i 1,01); test stoku ok. 55° (miękki) i 65° (sztywny) przypiąłby go.
- Koszt: `pnpm bench:ab origin/main HEAD` jak w ADR E1.
- Po zmianie kodu popraw cytaty kart mapy w commicie `docs:` (`pnpm exec vitest run tools/mapa`; `pnpm mapa:index`).
- Przy ponad 25 plikach G-1263 idzie osobnym commitem w tej samej gałęzi, nie osobnym PR.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Bramki: `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1254-e1-gates --pkgs sim`, czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Rejestry przez `rej.py` w ostatnim commicie `docs:` (G-1254, G-1263 „naprawione w PR”).
