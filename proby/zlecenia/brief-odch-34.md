# Odchudzanie miasta, etapy 3 i 4: strumień kafli oraz drony, auta i meble
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Wymagania, przeczytaj w całości: docs/plany/odchudzanie-miasta.md, „Etap 3”, „Etap 4”, „Uwagi krytyka” 4. Pomiar odniesienia z telefonu: ADR-0079, „Drugi pomiar” (git show origin/rejestr-1374:docs/adr/0079-urzadzenie-docelowe-i-apk.md): kafle 1,12 ms, drony 1,04, auta 1,39, inne 1,70.
Dwie gałęzie od świeżego origin/main, dwa PR-y, najpierw etap 4, potem 3:
- perf/adr0079-drony-auta, worktree /home/user/SpinalTap/.claude/worktrees/odch-drony, opis /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-odch-4.md;
- perf/adr0079-kafle, worktree /home/user/SpinalTap/.claude/worktrees/odch-kafle, opis /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-odch-3.md.
W każdym najpierw pnpm install --offline --frozen-lockfile.
## Warunki
- Obraz i zachowanie bez zmian: listy próśb, zwolnień i ich kolejność identyczne ze starym wzorem na trasie 2 km (etap 3); kadr z dronami i autami bez różnic poza deszczem (etap 4). Złoty hash, zapis, liczba ludzi, aut i dronów bez zmian. Żadnych luzowanych progów.
- Zysk podaj jako czas w Node na tej samej scenie, przed i po, mediana z par, oraz liczbę liczeń na klatkę.
- Test najpierw pada (pnpm dowod); mutacje docs/mutacje/adr0079-kafle.json i adr0079-drony.json z progami w obie strony; pnpm gates raz na gałąź. Nowy test do 50% limitu czasu.
- Najwyżej jeden spec e2e naraz.
## Kolizje
W toku: facade2077 i canyon-signs (nadbudowy), światło i paleta (mrok), sim/systems/ai (wzrok), tools/blender (gen-ubrania). Nie ruszaj ich plików.
## Wynik
Raport do 1500 znaków na etap: zrobione, zmierzone, niesprawdzone.
