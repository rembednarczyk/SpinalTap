# Odchudzanie miasta, etap 5: bufor geometrii do 70 m (ADR-0079 E3b)
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Plan: docs/plany/odchudzanie-miasta.md w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt), „Etap 5”, „Każdy PR” i „Uwagi krytyka” 1 i 2. Wzór pracy i opisu: PR #2065 (etap 2, scena rynek-modele) i #2075.
Worktree: /home/user/SpinalTap/.claude/worktrees/odch-bufor, gałąź perf/adr0079-bufor od świeżego origin/main (git worktree add z /home/user/SpinalTap, potem pnpm install --offline --frozen-lockfile).

## Zakres
packages/engine/src/npr/line-art.ts: do bufora geometrii nie idą siatki, których najbliższa głębokość wzdłuż osi kamery przekracza 70 m. Nie dla ?look=kreska i ?look=full, gdzie kreska sięga dalej. Najpierw sprawdź w kodzie, do jakiej odległości każdy odbiorca bufora (kreska, cień kontaktowy, mokre odbicia, mgła, efekty rozgrywki) naprawdę go czyta. Jeśli któryś czyta dalej niż 70 m, próg ma wynikać z niego, a nie z planu; zapisz to w opisie PR.
Granica bez przeskoku widocznego dla gracza: siatka na granicy nie może migać między klatkami.

## Warunki przyjęcia
1. 0 różnych pikseli ponad próg 0,2 w zatrzymanej scenie wobec wersji bez pomijania: Rynek, Krakowskie w dal, dach, widok z góry, noc w deszczu i dzień; zoom i zmiana pola widzenia.
2. Siatka 75 m od oka przy bocznej krawędzi, o głębokości poniżej 70 m, zostaje; duża siatka ze środkiem daleko i brzegiem blisko zostaje; próg testowany z obu stron.
3. rynek-modele: co najmniej 15 wywołań mniej, limit w perf-budgets.json obniżony kilka procent nad wynik. Jeśli zysk jest mniejszy, napisz to wprost i oddaj pomiar bez zmiany w kodzie: etap wtedy odpada.
4. Koszt samego sprawdzania w Node: mniejszy niż oszczędność (wywołanie w buforze to ok. 14 µs na telefonie).
5. Bez zmian w liczbie ludzi, aut, dronów, w złotym hashu, zapisie i kontraktach. Migawki NPR bez zmian.

## Kolizje
P1b mrok (worktree mrok): toon-shader, dusk-look, screen-fx, skyline. Ich plików nie ruszaj. G-2011 (worktree dlonie): klipy postaci.
## Oddanie
Opis PR: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-odch-5.md (bez linii z tytułem; stopka jak w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-odch-3.md), zrzuty i narzędzia w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/odch-5/, mutacje docs/mutacje/adr0079-bufor.json, dopisek „Zrobione” w planie na swojej gałęzi. Po pracy usuń swój dist.
