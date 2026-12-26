# Podgląd gry na żywo (od 26.12; pełny opis: docs/agenci-kroki/zdjecia.md w worktree narzedzie, „Podgląd na żywo”)
Z katalogu SWOJEGO worktree, także przed commitem:

    /home/user/bin/seki-heavy timeout 600 node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/podglad.ts mega prog --parametry "weather=clear&look=full&crowd=off&traffic=off" --godzina 22 --out /tmp/claude-0/s/999399459739/scratchpad/<zadanie>-podglad/<n>

- Gra zostaje otwarta. Zmiana w tekście shadera wchodzi w 2-3 s, dwa kadry po niej to 36-39 s; pierwszy start ok. 80 s; zmiana liczby albo kodu w TS sama buduje i startuje od nowa (ok. 100 s).
- `--sam-shader`: gdy zmieniona liczba w TS wchodzi TYLKO do tekstu shadera (`${X.toFixed(2)}`). Jeśli idzie też do uniformu albo geometrii, zdjęcie jej nie pokaże.
- Kadry: nazwy z kadry.json albo plik listy jak w pnpm zdjecia (własne kamery). Po próbach w jednym miejscu trzymaj te same parametry i rozmiar: ich zmiana to nowy start.
- Do szukania liczb, nie do dowodu. Komplet do oceny i pary przed/po: S/zdjecia-ci.md.
- Na maszynie jedna otwarta gra naraz (4,6 GB). Po skończonym etapie: to samo polecenie z samym `--stop`.

## Ruch: pasek z areny (od 26.12, #2108)
`pnpm podglad --arena stop chod cios --out <katalog>` daje po jednym pasku klatek na sytuację, z boku i z przodu (start ok. 30 s, następna sytuacja ok. 15 s). Nowa sytuacja to wpis danych w `packages/app/src/arena/situations.ts`. Powtarzają się kroki symulacji; oczy mrugają inaczej, więc pasków nie porównuj różnicą pikseli. Opis: docs/agenci-kroki/zdjecia.md, ADR-0144.
