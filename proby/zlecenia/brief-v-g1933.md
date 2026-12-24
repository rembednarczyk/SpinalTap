Weryfikacja paczki (change-verifier): G-1933 (S2, wsiadanie w trakcie podciągania cofa Seki) i G-1934. Werdykt i dowód osobno dla każdego ID. Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Worktree autora (tylko do odczytu): /home/user/SpinalTap/.claude/worktrees/agent-a36dc5ea79791c629, gałąź fix/g1933-wsiadanie, praca do dc2dbcd6, baza 22a34287. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1933-raport.md, bramki: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1933-gates i /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1933-gates2. Wpisy: rej.py show w /home/user/SpinalTap/.claude/worktrees/rejestr-1374.
Szukaj powodów, by NIE przyjąć:
1. Dowód: pnpm dowod, mutacje i auto-progi z logów autora; powtórz tylko wątpliwe.
2. Pełność: każda droga za kierownicę i z niej (własne auto, wciśnięcie się do cudzego, porwanie, metro, winda, kino, scenariusz, wczytanie w aucie) i każdy stan z ruchu pieszo (components.ts, player), którego on-foot.ts nie kasuje.
3. Skutki uboczne: kasowanie w środku kroku (kolejność systemów), animacja wsiadania, dźwięk lądowania, obrażenia od upadku przy wsiadaniu z wysokości (czy wsiadanie nie stało się ucieczką przed upadkiem), stan po wysiadce, ciało na barku.
4. Zapis w trakcie wsiadania: przed i po zmianie ten sam wynik po wczytaniu, stare zapisy; złoty hash bez zmian czy słusznie.
5. Drabina: zejście z odładowanej i zakaz łapania w drodze do drzwi; czy zwykłe wejście na drabinę przy aucie dalej działa.
6. Poboczne z raportu: potwierdź w kodzie zryw za kierownicą (canDash) i wysiadanie z ciasnej zatoki po włamaniu.
Maszyna obciążona: jeden przebieg naraz, VITEST_MAX_WORKERS=1.
Werdykt PRZYJĘTE albo NIE PRZYJĘTE zapisz w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-g1933.md, raport do 1500 znaków. Nie edytuj kodu ani worktree autora. Limit ok. 15 min.
