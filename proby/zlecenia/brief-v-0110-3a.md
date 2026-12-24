# Weryfikacja: ADR-0110 etap 3a (miejsca Kaito koi_back i south_gate)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Gałąź feat/adr0110-etap3a (baza 8f4b9550), worktree /home/user/SpinalTap/.claude/worktrees/agent-a7f5b26c555647a8e, commity e27420b0..f23a98d8. Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0110-3a-raport.md; bramki autora: katalog 0110-3a-gates3 w scratchpadzie (7/7).
Sprawdź:
1. Dowód: contract-kaito-sites.test.ts i nowe przypadki contract-yaw padają bez zmiany i przechodzą z nią (`pnpm dowod`).
2. Reguły ADR-0110 (pkt 4: front z osłoną i widokiem z ≥ 15 m, cicha droga, zasięg 25 m od Kaito) spełnione bez luzowania; bazy skanu tylko spadły (contract-spawn-in-sight 18→12, contract-no-loud-front 4→2), żadna nie wzrosła; plan-prop-under-game 12 jak na main.
3. Skutki uboczne: testy app i inne miejsca używające id `koi_back`/`south_gate` (grep), warianty blokady i pijaka (droga pijaka omija automat w (180; −60)), czy nowe punkty nie stoją w ścianach/na jezdni (sondy nawierzchni, jeśli są w repo).
4. Karta Placu Litewskiego zgodna z docs/zasady-lokacji.md i z kodem (współrzędne).
5. Decyzja autora do oceny: załoga wraku 11–15 m od niego, bo wrak 1,35 m zasłania tylko przysiad; czy to spójne z ADR.
6. Czas nowych testów ≤ 50% limitu; złoty hash bez zmian.
Nie powtarzaj pełnych bramek; jeden plik testów naraz, VITEST_MAX_WORKERS=2, z korzenia worktree. Nie edytuj kodu ani rejestru.
Werdykt (PRZYJĘTE / NIE PRZYJĘTE, do 1500 znaków) zapisz do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-0110-3a.md.
