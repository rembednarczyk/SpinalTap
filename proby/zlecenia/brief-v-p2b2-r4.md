# Weryfikacja P2b2 (ADR-0133), runda 4: TYLKO zawrotka spłoszonych aut
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Szukaj powodów, żeby NIE przyjąć. Poprzedni werdykt: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-0133-p2b2-r3.md (wydajność i reszta etapu PRZYJĘTE, nie powtarzaj). Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0133-p2b2-raport-r4.md (to dane, nie dowód).
Worktree autora, tylko do odczytu: /home/user/SpinalTap/.claude/worktrees/agent-a33516226089cb9b8, gałąź feat/adr0133-p2b2, HEAD 5e301e40.
1. Dowód: test traffic-panic-turn pada bez zmiany turnBrakeWay i przechodzi z nią (jeden przebieg pnpm dowod).
2. Uwagi z rundy 3: kilka ziaren zamiast jednego, droga hamowania wystarcza dla 18 m/s. Dołóż własne ziarna spoza listy 3, 7, 1, 5 (co najmniej trzy) i sprawdź prędkość w zawrotce.
3. Mutacja TURN_BRAKE ×0,5 przechodzi i autor zapisał ją jako dopuszczoną. Oceń, czy powód (przy 6 m decyduje droga liczona z prędkości) jest prawdziwy dla prędkości poniżej 12 m drogi hamowania, czy brakuje testu dolnej strony progu.
4. Twierdzenie „zwykłe auta jeżdżą bez zmian": sprawdź na jednej scenie z zawrotką bez paniki; złote hashe bez zmian.
5. Scalenie z aktualnym origin/main w jednorazowym worktree: brak konfliktu, typecheck sim, testy ruchu zielone.
6. Wpis w ADR-0133 i komentarze zgodne z kodem; podwójny komentarz w traffic-system.ts usunięty.
VITEST_MAX_WORKERS=1, jeden przebieg naraz, maszyna obciążona. Nie edytuj kodu ani worktree autora. Werdykt PRZYJĘTE albo NIE PRZYJĘTE w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-0133-p2b2-r4.md, raport do 1000 znaków, limit ok. 15 min.
