# Weryfikacja: ADR-0133 P2b1 (G-1849, G-1850, PASS_ROOM, odsyłacze)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Gałąź feat/adr0133-p2b1, worktree /home/user/SpinalTap/.claude/worktrees/agent-a5f35e0926634a50c (commity bc5d6d62, 79ea4ea4, ae851617, scalenie main bab05f35, 5e4fef3e). Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0133-p2b1-raport.md, szczegóły 0133-p2b1-szczegoly.md; bramki autora: katalog 0133-p2b1-gates2 (7/7). Brief autora: brief-0133-p2b1.md. Poprzedni werdykt P2a: v-0133-p2a.md (tam znaleziono G-1849, G-1850).
Uwaga: 5e4fef3e (vel = 0 w atrapach police-block-rules) to ta sama poprawka co PR #1978; nie oceniaj jej osobno.
Sprawdź:
1. Dowód: nowe testy padają bez zmiany, przechodzą z nią (`pnpm dowod`); mutacje docs/mutacje/adr0133-p2b1.json.
2. G-1849 (stopWay s0 + v·T + v²/2b przy pojawianiu i powrocie na rozkład) i G-1850 (graczka obok tylko do `reach`) naprawione bez nowych skutków: czy większy odstęp pojawiania nie robi pustych ulic albo aut pojawiających się na oczach graczki (G-1144, clearOfCars); powrót na środek pasa < 2 s nie powoduje otarcia o auto graczki.
3. PASS_ROOM 1 m: omijanie wraku 2,85 m w bok mieści się na pasie/jezdni (nie na chodniku, nie w przeciwnym pasie przy ruchu z naprzeciwka); odsyłacze PoRD w stałych traffic-*.ts są trafne (wyrywkowo 5).
4. Pomiar: bench:ab autora przerwany po 6 parach przy obciążeniu 11 i z inną bazą (A = 3e5e53fd, gałąź od 08168049). Powtórz `pnpm bench:ab origin/main` przy niższym obciążeniu, jeśli możliwe (co najmniej 10 par), i podaj medianę kroku sim; próg briefu: najwyżej +3%. Suma postojów sondy +1,7%, G-1597 mediana postojów 13,3 → 6,2: sprawdź, czy nie przez mniej aut w scenie.
5. Czas nowych testów ≤ 50% limitu; złoty hash bez zmian.
Nie powtarzaj pełnych bramek; VITEST_MAX_WORKERS=2, z korzenia worktree. Nie edytuj kodu ani rejestru.
Werdykt (PRZYJĘTE / NIE PRZYJĘTE, do 1500 znaków) do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-0133-p2b1.md.
