# Brief: weryfikacja PR #1681 (ADR-0120 E1: G-1254 podłoga widzi bloczki, G-1263 obrót, rów runda 2)

Rola: change-verifier. Gałąź `fix/g1254-highestin`, head defefdd0, worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-acc3651e7a7abef25` (tylko czytaj; własne próby: `git fetch origin fix/g1254-highestin && git checkout -b v1681 FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1681-raport.md`. Budżet startu 20 tys. tokenów.

## Wejścia
- Diff kodu: `git diff origin/main...FETCH_HEAD -- packages/` (body-ground.ts, righting.ts, testy).
- ADR-0120 sekcja E1 (grep „E1”), G-1254 i G-1263 grepem po ID w `docs/glitches.md`; decyzje użytkownika 12.12 w `docs/decyzje.md` (grep „3 cm”, „rów”).
- Tabele autora (czytaj, nie powtarzaj): `scratchpad/g1254-e1-r2-probe-all/car-probe.txt` (werdykt car:probe all --quick wobec bd4a5157: 0 regresji), `scratchpad/g1254-e1-r2-raport.md` (warianty INSIDE, bench:ab), bramki `scratchpad/g1254-e1-r2-gates`. CI: `gh api "repos/rembednarczyk/SpinalTap/commits/defefdd08ac6d310fd749ec30b456495f6f1227a/check-runs?per_page=100"`.

## Narzędzia (ADR-0122, w main)
`pnpm dowod <testy> --files <pliki src> --base origin/main`, `pnpm mutate <plik.json>` (docs/agenci-kroki/dowod.md), `pnpm car:probe all --ref origin/main --out <scratchpad>/v1681-probe` (puść pełny, nie --quick, wobec origin/main). Ciężkie przez /home/user/bin/seki-heavy.

## Sprawdź
1. Dowód: `vehicle-floor-inside`, testy progu podłogi 3 cm i G-1263 padają bez zmian w body-ground.ts/righting.ts i przechodzą z nimi (`pnpm dowod`).
2. Mutacje stałych progowych (reguła: każda stała progowa ma test, który pada przy poszerzeniu i przy usunięciu strażnika): `INSIDE` 0 i 0,15, usunięcie warunku rzędów pośrednich, `UPRIGHT`/`STAYS` w righting.ts, `FACE_UP` 0,4/0,6. Plik mutacji `scratchpad/v1681-mutacje.json`, `pnpm mutate`.
3. `car:probe all` pełny wobec origin/main: żadnej REGRESJA (rów 16/1, dip, hump, ledge, zapis równy co do bitu, mirror).
4. Złoty hash bez zmian; koszt pola bloczków ≤ 2× (tabela autora +68,8%).
5. Ryzyko autora: `STAYS` za limitem 48 odczytów; werdykt autora w field nie widzi `floorUnder` (rozdział headline/summary): oceń, czy to luka werdyktu (uwaga) czy błąd.

Nie kończ, dopóki każde sprawdzenie nie da wyniku. Nie kończ tury z „czekam na wynik”. Bez npx, testy z katalogu głównego worktree. Nie edytujesz kodu gałęzi.
