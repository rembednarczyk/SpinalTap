# Mutacje na maszynach GitHuba (od 26.12, decyzja użytkownika; pełny opis: docs/agenci-kroki/dowod.md)
Każda lista dłuższa niż 5 mutacji idzie tak, z katalogu SWOJEGO worktree i po commicie (liczy się HEAD, nie pliki na dysku):

    node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/dowod/src/mutate.ts docs/mutacje/<plik>.json --ci --out /tmp/claude-0/s/999399459739/scratchpad/<zadanie>-mut1 > /tmp/claude-0/s/999399459739/scratchpad/<zadanie>-mut1.log 2>&1

- W tle, BEZ seki-heavy (maszyna nic nie liczy). Gdy twoja gałąź ma już #2096, wystarczy `pnpm mutate … --ci`.
- **`--auto-linie --base origin/main` (od 29.12, obowiązkowe raz przed oddaniem):** samo psuje logikę zmienionych linii (warunki, wywołania, argumenty, granice), do 2 na linię i 40 w całości. Każda linia „przeżywa” to miejsce bez testu: dopisz test, który patrzy na skutek, albo napisz w raporcie jednym zdaniem, dlaczego zmiana niczego nie zmienia dla gracza. Puść razem ze swoją listą i `--auto-progi` w jednym przebiegu `--ci`; po poprawkach już tylko `--po`. Własna lista zostaje na rzeczy, których narzędzie nie widzi (podłączenia przez inne pliki, shadery).
- `--auto-progi --base origin/main` dokłada stałe liczbowe z twojej zmiany, tak samo jak lokalnie.
- Kolejna runda: dodaj `--po /tmp/claude-0/s/999399459739/scratchpad/<zadanie>-mut1/mutate.json` (można kilka, po przecinku, najnowszy pierwszy). Ruszy tylko to, co się zmieniło albo nie było zgodne. Gdy zmieniłeś plik, którego mutacja nie dotyka, a który niesie jej zachowanie, puść całość.
- Domyślnie 8 maszyn; nie podnoś, bo CI PR-ów też ich potrzebuje. Jeden przebieg naraz na zadanie.
- Wynik: `mutate.txt` i `mutate.json` w --out, kody 0/1/2 jak zwykle. `błąd` z dopiskiem „część k/n” to maszyna, nie test: puść jeszcze raz z --po.
- Gałęzi zmiany nie wypychasz; narzędzie dokłada commit do `proby/mutacje` samo.
- Lokalnie (przez seki-heavy) tylko kilka mutacji, gdy szukasz przyczyny.
