Weryfikacja zmiany (change-verifier): G-1831, przyspieszenie testów skanu i bank-between. Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Worktree autora (tylko do odczytu): /home/user/SpinalTap/.claude/worktrees/agent-abc069713ab32ff06, HEAD 33fc62b8, po scaleniu origin/main 293b30d2. Raport: scratchpad/g1831-raport.md, bramki: scratchpad/g1831-gates.
Zmiana dotyka tylko wydajności: lane-reach.ts (siatka odcinków withinReach dla walker/furniture-on-car-lane), vehicle-pieces.ts (sondy zbliżeń liczone raz na rodzaj), decodePng i sourceRemnants w packages/engine/test, Float64Array w prop-in-cornice, nearCut w packages/sim/src/world/ground.ts (najpierw prostokąt szybu).
Szukaj powodów, by NIE przyjąć:
1. Tożsamość wyników: czy reports/glitch-scan.json (counts, keys, found) jest identyczny z main. Przy siatce withinReach sprawdź przypadki brzegowe: odcinek dokładnie w zasięgu i odcinek przecinający komórkę bez końców w niej.
2. ground.ts (sim): czy nearCut daje dokładnie ten sam wynik, także dla szybu obróconego i dla punktu na granicy prostokąta; złoty hash bez zmian.
3. vehicle-pieces: czy przeniesienie kosztu sond do testu closeup-door nie gubi sond, które wcześniej sprawdzał off-body. Uwaga: #1953 zmienia w tym samym pliku kindIn (zakres glass), więc przy scaleniu będzie konflikt, oceń, czy da się go rozwiązać mechanicznie.
4. Czasy: autor szacuje najwyżej 37% limitu na CI. Sprawdź lokalnie jeden przebieg najwolniejszych testów.
Nie edytuj kodu ani rejestru, limit ok. 15 min. Werdykt PRZYJĘTE albo NIE PRZYJĘTE zapisz do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-g1831.md (do 1200 znaków) i podaj ten sam tekst w odpowiedzi.
