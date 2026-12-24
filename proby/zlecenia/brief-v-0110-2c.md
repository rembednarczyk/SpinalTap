Weryfikacja zmiany (change-verifier): ADR-0110 etap 2c, skrytka Hebi i czujki zleceń Hany (starcia zleceń). Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Worktree autora (tylko do odczytu): /home/user/SpinalTap/.claude/worktrees/agent-a036baadb43eb067f, gałąź worktree-agent-a036baadb43eb067f, HEAD 491e8ba3, baza 71f3760092e9261dad23af6ab93d10a94e21952e. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0110-raport.md i /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0110-raport-szczegoly.md.
Specyfikacja: docs/adr/0110-starcia-zlecen.md („Decyzja” pkt 1–5, „Stan etapów (20.12)”). Szukaj powodów, by NIE przyjąć:
1. Dowód: alchemia-stash i contract-yaw padają bez zmiany, przechodzą z nią; mutacje docs/mutacje/adr0110-2c.json (9/9).
2. Skan: contract-no-quiet-way 2→1, contract-spawn-in-sight 20→17; baza znanych naruszeń tylko spada (sprawdź, że nic nie dopisano).
3. Droga cicha do skrytki: 26/26 komórek celu poza stożkami; czy strażnicy przesunięci spod ławki i skrytki nie stoją w ścianie/meblu i czy patrzą w głąb schronu po zapisie i wczytaniu.
4. Czujki blokady poza wzrokiem Hany: czy nie wychodzą z mapy, czy blokada dalej działa (zasadzka, rajd Oyajiego bez regresji: testy zasadzek i rajdów).
5. Autor usunął oślepianie strażników skrytki z testu zasadzki: oceń, czy to nie osłabia testu.
6. Ryzyko autora: przy blokadzie strażnicy omiatają stożkiem, test sprawdza wariant bez blokady; oceń.
Decyzja orkiestratora (tryb nocny): front głośny skrytki liczony przez biegi schodów (pokój 14,6 m < 15 m); oceń, czy kod i ADR opisują to spójnie.
Werdykt PRZYJĘTE albo NIE PRZYJĘTE zapisz w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-0110-2c.md, raport do 1500 znaków. Nie edytuj kodu ani worktree autora. Limit ok. 15 min.
