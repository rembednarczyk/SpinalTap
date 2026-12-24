# Brief: G-1256 + test k12 (G-1259), ADR-0120 E2

Rola: glitch-fixer, pakiet sim. Gałąź `fix/g1256-blok-pary` od `origin/main`. Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1256-raport.md`.

## Cel
Para punktów podłogi w przeciwległych licach bloków daje źle uwarunkowany `block` w `contact.ts` i skok auta o 2–24 m. Naprawa według ADR-0120 D3 i D4 (warunek bloku, reguła pary przeciwnej, `MAX_CORRECTION`) plus test założenia k12 > 0 dla `bottomOut`. Decyzja użytkownika 12.12: E2 idzie teraz, bo E4 (G-1235, miękki kontakt) jest zablokowane przez G-1256 (test G-1209 r2: sedan skacze 3,35 m przez parę z `out` 3,6e6).

## Wejścia
- Najpierw mapa: `docs/mapa/auta/_index.md`, karty `solve-block.md`, `push-out.md`, `ground-contacts.md`, `bottom-out.md`, `car-probe.md`. Kod tylko w miejscach cytowanych przez karty.
- `docs/adr/0120-kontakt-nadwozia-z-gruntem.md`: „E2. G-1256, warunek bloku…” (test przyjęcia i mutacje), D3 i D4 w „Decyzji” (grep), punkt „Kruchość G-1209 r2”.
- G-1256 i G-1259 grepem po ID w `docs/glitches.md`.
- Raport E4 tylko w części o śladzie skoku: `scratchpad/g1235-raport.md` (grep „Ślad” / „out”).
- Nie wczytuj: całych plików `packages/sim/src/world/vehicle/*` przed kartami, innych ADR-ów, rejestrów w całości.

## Warunki
- warunek: test przyjęcia i mutacje dokładnie jak w ADR-0120 E2 (sonda pola bloków 6 modeli × 64 przesunięcia bez kroku > 0,5 m i bez dachu; test jednostkowy z ziarnami ze śladów; test ruchu `block` dla pary przeciwnej; test k12 dla 7 modeli);
- warunek: `car:probe ledge, save, mirror, field, dips` bez nowych przewrotek względem main, zapis równy co do bitu, złoty hash zgłaszasz, nie zmieniasz;
- warunek: G-1209 r2 zielone na Twojej gałęzi;
- jeśli zdążysz: próba E4 na E2 w osobnej lokalnej gałęzi (`git merge origin/fix/g1235-miekki-kontakt`, gałąź jest wypchnięta): wynik G-1209 r2 i `car:probe dips` w raporcie, bez commitów tej próby na `fix/g1256-blok-pary`;
- po zmianie kodu popraw cytaty kart mapy w swoim commicie `docs:` (`pnpm exec vitest run tools/mapa`; `pnpm mapa:index`).

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Bramki: `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1256-gates --pkgs sim`, czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Limit ok. 25 plików. Rejestry przez `rej.py` w ostatnim commicie `docs:` (G-1256 i G-1259 „naprawione w PR”, bez numeru PR).
