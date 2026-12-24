# H4: podział wezwań policji bez zmiany zachowania (ADR-0116)
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Zgoda użytkownika 23.12 (docs/decyzje.md, „Zgody na zmiany zachowania gry”, pkt 2). Kandydat H4: docs/plany/god-object-hunt-22-12.md, wiersz H4 w ADR-0116; rejestr tylko do odczytu w /home/user/SpinalTap/.claude/worktrees/rejestr-1374.
Gałąź refactor/h4-policja od świeżego origin/main (z #2034); zanotuj sha. packages/sim/src/systems/police-call-system.ts, 446 linii.
**Najpierw siatka, osobny commit:** test zapisujący co krok stan jednostek (etap, stage czas, tor, along, flagi, żywe auto albo jego brak, załoga) i zdarzenia dla scen: wezwanie i przyjazd, wysiadanie i powrót, pościg, blokada, PIT, przejęcie patrolu, odwołanie, zapis i wczytanie w każdym etapie. Porównanie ze skrótem na ziarnach 1, 2, 3, zmierzonym na main. Skróty nie mogą się zmienić w żadnym następnym commicie.
**Podział, commit na plik:**
1. police-unit-body.ts: carOf, spotOf, embody, disembody, standsParked, parkedOf (wejście i zejście z planszy).
2. police-dispatch.ts: dispatch, takeAnswer, takeCall, huntCar, pullUp, joinHunt, afterHer, stopHer, release, recall, wayBack, beatOn.
3. police-stages.ts: tabela etap -> krok (Record<PoliceStage, …>), strażnik left = -1 nazwany i opisany; brak etapu w tabeli ma być błędem typów.
4. W systemie zostaje kolejność kroków. Eksporty zmieniają adres u wywołujących, bez ponownego eksportu.
Granice możesz zmienić, jeśli powstałby cykl importów; opisz powód. Pola jednostki pisze najwyżej jeden moduł na pole; gdzie to niemożliwe bez zmiany zachowania, wypisz pole i piszących.
**Zakaz:** zmiana zachowania, kolejności losowań i iteracji, zapisu, złotego hasha. Znaleziony błąd opisz w raporcie, nie naprawiaj.
**Dowód:** golden hash i reinforcement-sidestep bez zmian, wszystkie testy police-* i tessen-hunt zielone bez zmiany asercji (dozwolona zmiana importu). Mutacje: przestawiona kolejność dwóch kroków, pominięty release, pominięty disembody, left bez strażnika; każda ma zapalić siatkę.
Kolizje: packages/engine (palce, pelna-moc, hełm), i18n (g2023-zlote) są cudze; w sim nikt poza Tobą nie pracuje.
Nowy worktree: pnpm install --offline --frozen-lockfile. Bramki raz na końcu: VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 3500 pnpm gates w tle; nie dwie naraz, sprawdź uptime. Nie kończ, dopóki bramka nie da wyniku. Nowe commity, bez pusha. Bez changelogu (gracz nic nie widzi).
Opis PR-a: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-h4.md. Raport do 1500 znaków.
