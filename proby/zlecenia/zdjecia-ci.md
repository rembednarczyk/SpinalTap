# Zdjęcia z gry na maszynach GitHuba (od 26.12; pełny opis: docs/agenci-kroki/zdjecia.md w worktree narzedzie)
Z katalogu SWOJEGO worktree, po commicie (liczy się HEAD), w tle, BEZ seki-heavy:

    node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/cli.ts <lista.json> --ci --ref HEAD --przed origin/main --out /tmp/claude-0/s/999399459739/scratchpad/<zadanie>-zdj1 > /tmp/claude-0/s/999399459739/scratchpad/<zadanie>-zdj1.log 2>&1

- Kiedy: komplet kadrów do oddania, do oceny i do porównania przed/po, oraz pomiary własnym skryptem. Osiem kadrów przed i po: ok. 9 min.
- Kiedy lokalnie (`S/pm/zdj.mjs` przez seki-heavy, dalej działa): jeden szybki podgląd w trakcie poprawiania, gdy kolejka jest krótka. Kadr tu 6-12 s, tam 22-120 s.
- Do prób `"rozmiar": [640, 360]`, do oceny pełny. Najwyżej 8 maszyn, jeden przebieg naraz na zadanie.
- Bez zmian w kodzie para też różni się o ok. 2-12% pikseli (deszcz, woda, drony, migające szyldy). Do porównań pikseli: weather=clear&crowd=off&traffic=off&models=off i para tego samego commitu jako miara szumu.
- Gałęzi zmiany nie wypychasz; narzędzie dokłada commit do `proby/mutacje` samo.
