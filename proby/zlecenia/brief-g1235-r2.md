# Brief: G-1235 runda 2, miękki kontakt na E2 (ADR-0120 E4)

Rola: glitch-fixer, pakiet sim. Gałąź `fix/g1235-miekki-kontakt-r2` od `origin/main` (056b57ed lub nowszy, z E2 #1665). Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1235-r2-raport.md`.

## Cel
E4 było wstrzymane, bo czerwieniło G-1209 r2 przez skok G-1256. E2 jest w main. Teraz E4 na main: miękki kontakt w `pushOut` (ADR-0120 D5) razem z `MAX_CORRECTION` z E2, wszystkie testy zielone. Decyzja użytkownika 12.12 „Najpierw E2”: odstępstwo `REST` 0,05 m/s i próg podłogi 2 cm z E1 rozstrzygamy z liczbami po E2.

## Wejścia
- Gotowy materiał: `origin/try/g1256-e4` (cdda8e80) to E4 (`origin/fix/g1235-miekki-kontakt`, aa9d1840) scalone na E2 z rozwiązanym konfliktem w `pushOut`; znany problem: 4 przypadki `vehicle-block-pair` dają NaN, bo E4 dodaje parametr `h`. Zacznij od `git merge origin/fix/g1235-miekki-kontakt` na swojej gałęzi i weź rozwiązanie konfliktu z `try/g1256-e4` (`git show cdda8e80 -- packages/sim/src/world/vehicle/contact.ts`).
- Raport rundy 1: `scratchpad/g1235-raport.md` (sekcje parametrów, REST, wyniki na E1).
- Mapa: `docs/mapa/auta/_index.md`, karty `push-out.md`, `solve-block.md`, `ground-contacts.md`, `car-probe.md`.
- `docs/adr/0120-kontakt-nadwozia-z-gruntem.md`: „E4. G-1235” (test przyjęcia, mutacje), D5 (grep).
- G-1235, G-1265 grepem po ID w `docs/glitches.md`.
- Nie wczytuj: całych plików `packages/sim/src/world/vehicle/*` przed kartami, innych ADR-ów, rejestrów w całości.

## Warunki
- warunek: test przyjęcia i mutacje E4 z ADR-0120; `car:probe ledge, save, mirror, field, dips` bez nowych przewrotek względem main, zapis równy co do bitu; złoty hash zgłaszasz, nie zmieniasz;
- warunek: G-1209 r2, `vehicle-block-pair`, `vehicle-axle-k12` zielone;
- warunek: odstępstwo `REST` od D5 opisz w ADR-0120 („Wykonanie E4” albo przy D5) z liczbą, która go uzasadnia (test „tipped off a ledge”), i dodaj mutację, która je łapie;
- liczby dla decyzji o E1: w osobnej lokalnej gałęzi scal też `origin/fix/g1254-highestin` i podaj w raporcie: test podłogi G-1254 (wartości wobec progu 2 cm), G-1209 r2 (liczba obrotów), G-1227 (rów), G-1204. Bez commitów tej próby na gałęzi E4. Zaproponuj jedną z opcji (próg E1 przy miękkim kontakcie, relaks po podkroku, inne) z liczbami;
- jeśli G-1265 (`alongFace` bez progu WALL) wynika z tej samej zmiany i poprawka jest mała, możesz ją dołożyć z testem; inaczej tylko zmierz sondą szczeliny z v1665 (`scratchpad/v1665-raport.md`, sekcja „Sonda szczeliny”) i podaj wynik;
- po zmianie kodu popraw cytaty kart mapy w commicie `docs:` (`pnpm exec vitest run tools/mapa`; `pnpm mapa:index`).

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Bramki: `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1235-r2-gates --pkgs sim`, czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Limit ok. 25 plików. Rejestry przez `rej.py` w ostatnim commicie `docs:` (G-1235 „naprawione w PR”, gdy test przyjęcia przechodzi).
