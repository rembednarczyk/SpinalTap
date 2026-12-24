# Brief: ADR-0122 E3, `pnpm mutate` i `pnpm dowod` (P3, P4)

Rola: feature-builder. Gałąź `feat/adr0122-e3-dowod` od `origin/main`. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0122-e3-raport.md`.

## Cel
P3 i P4 z `docs/adr/0122-procedury-zamiast-tokenow.md`, nowy `tools/dowod`:
- `pnpm mutate <plik.json> --out <katalog>`: lista mutacji (plik, dokładny tekst wystąpujący raz, zamiana, testy vitest, oczekiwanie `pada`), każda na czystej kopii w tymczasowym `git worktree` (nigdy w drzewie wywołującego), wynik tabela pada/przechodzi i zgodność z oczekiwaniem; worktree sprzątane także po błędzie.
- `pnpm dowod <test...> --base origin/main --files <ścieżki>`: testy na HEAD i z plikami z `base` (w tymczasowym worktree), wynik „dowód: pada bez zmiany, przechodzi z nią” albo opis, czemu nie.
- Format pliku mutacji opisz w `docs/agenci-kroki/`; dodaj przykład z prawdziwej mutacji (np. `CONDITION` w `packages/sim/src/world/vehicle/contact.ts` z ADR-0120 E2).

## Wejścia
- ADR-0122 cały.
- Wzory ręcznych mutacji: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c8b2/mutate.py`, `scratchpad/v1669-raport.md` (sekcja dowodu).
- `tools/gates` (jak puszcza vitest i zapisuje wyniki) tylko w części uruchamiania testów.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Narzędzie ma test w `tools/<nazwa>/test`, który pada przy zepsutej mierze (napisz mutację narzędzia i pokaż czerwień). Jeśli nowy katalog w `tools/`, sprawdź `tools/ci-scope` (CROSS_CUTTING) i `vitest` workspace, żeby test szedł w CI.
- Skrypt w root `package.json`. Instrukcja użycia: krótki plik w `docs/agenci-kroki/` (kiedy wołać, co czytać z wyniku), odsyłacz w ADR-0122 „Etapy”.
- Bramki: `pnpm gates --out <scratchpad>/<etap>-gates --pkgs tools` (albo pakiety, które dotykasz), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Ciężkie przebiegi przez `/home/user/bin/seki-heavy`; równolegle pracuje kilku agentów, więc jeden ciężki przebieg naraz.
- Limit ok. 25 plików. Raport do 2,5 tys. znaków, szczegóły w pliku raportu.
