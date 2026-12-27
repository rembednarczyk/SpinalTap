# G-2144, G-2145, G-2146: postać sceny ulicznej i wspomnienie w aucie
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/sceny2, gałąź fix/postac-sceny od 96e00a01b (PR #2133, wchodzi do main; baza porównań i `--base` = 96e00a01b). Wpisy: `python3 -I tools/rejestry/rej.py show G-2144` w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt). Praca LEKKA: jeden vitest naraz, bez przeglądarki. Najpierw odtwórz sondą, potem zmieniaj.

## Osobny commit i test na wpis
1. **G-2144 (S3)** `packages/sim/src/world/street-scenes.ts` `actorOf`/`stage`: `street2.npcs[def.id]` trzyma id postaci, której nie ma już w świecie (odeszła z kawałkiem mapy), więc nowa nie staje, a scena rusza bez niej i przepada. Cel: przy powrocie z 120, 250 i 500 m postać stoi na miejscu raz (nigdy dwie), a scena rusza z nią. Scena, która ma postać, nigdy nie rusza bez niej. Sceny bez postaci bez zmian.
2. **G-2145 (S3)**: postać zabita przed sceną: po odejściu na 250 m scena gra się bez nikogo i zapisuje jako obejrzana, a po zapisie i wczytaniu postać stoi żywa. Cel: zabita nie wraca i jej scena się nie gra, także po odejściu i po wczytaniu. Najpierw sprawdź, jak gra pamięta śmierć innych nazwanych postaci i ich ciał (`isNamedCast`, `keepCorpse`, ADR-0119 E5, trwałe flagi i zapis `encounters` w domenie), i użyj tej samej drogi. Schemat zapisu bez zmian: jeśli bez nowego pola się nie da, napraw część w obrębie sesji, a resztę opisz w raporcie. Żadnych nagród za taką scenę.
3. **G-2146 (S4)** `packages/app/src/session-loop.ts` `playPendingRecall`: wspomnienie rusza przy samym `isCalm`, więc może otworzyć się w aucie albo w locie. Cel: czeka tak jak scena (`freeHands`), rusza zaraz potem. Sprawdź otwarcia aktów II i III (ta sama droga) i to, że żadne nie utknie: wspomnienie wywołane rozmową, kliniką, w metrze i po wczytaniu nadal się gra. Epilog i ekran końcowy bez zmian, chyba że mają ten sam błąd.

## Warunki
Scena przerwana strzałem po starcie dalej przepada z wypłatą (G-1979, G-1980). Zwykły spacer bez zmian: wszystkie 15 scen z ENCOUNTERS uruchamia się w tych samych krokach co na bazie. Złoty hash: jeśli drgnie, wykaż, że wyłącznie z pkt 1-2, i zmień ręcznie z powodem w commicie. Bez nowych tekstów dla gracza, bez `any`, `Date.now`, `Math.random`. Jedna długa sytuacja na przypadek testu (`it.each`), lokalnie najwyżej 3 s na przypadek; zanim napiszesz nowy plik testu, sprawdź, czy nie istnieje.

## Dowód
Test każdego punktu pada bez poprawki. Mutacje docs/mutacje/postac-sceny.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, plus sam testy z nazwami street, encounter, recall, wake, dialogue, corpse, save i determinism. Opis PR S/pr-sceny2.md, pierwszy wiersz „Naprawia: …” tylko w pełni domknięte, zakończenie jak w S/pr-start.md; changelog.d; jedno zdanie w ADR-0034.

## Kolizje
Radiowóz i ruch (police-*, traffic-*), nogi (clips/*) i mokra ulica (npr/*): nie ruszaj. Rejestru nie edytujesz; znaleziska poboczne w raporcie.
