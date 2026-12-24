# Weryfikacja: G-1837 (załoga blokady odchodzi z jezdni, nie wraca przy remount)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Gałąź worktree-agent-a559bae70e56f873c, worktree /home/user/SpinalTap/.claude/worktrees/agent-a559bae70e56f873c (fix eb2beeeb, testy 8cc265eb..30e59028, scalenie main). Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1837-raport.md; bramki: katalog g1837-gates2 w scratchpadzie (test:related 423/424; jedyny czerwony police-block-rules pada też na main, poprawka w PR #1978, nie licz go przeciw tej zmianie).
Zmiana: `keepsCrew` (police-block.ts) wskazuje jednostkę przy blokadzie albo przy remount; crime-system nie daje jej tropu, crewWalk (police-crew.ts) zdejmuje trop z innych źródeł tym, którzy nie walczą; police-call-system przekazuje `kept`.
Sprawdź:
1. Dowód: police-block-crew.test.ts pada bez zmiany (ok. 18 m), przechodzi z nią (`pnpm dowod`); mutacje docs/mutacje/g1837.json padają.
2. Skutki uboczne, przede wszystkim: przy remount crewWalk zdejmuje trop także załodze zwykłego wezwania (ADR-0116 5b) w czasie pościgu pieszo; czy załoga, która powinna ścigać graczkę albo reagować na hałas/strzał obok, nadal to robi (walczący zachowują trop? co z zaalarmowanymi, które jeszcze nie walczą?). Testy police-chase, police-crew, police-call, police-siren, police-patrol (jeden plik naraz).
3. Czy reguła nie robi z załogi „głuchej”: strzał lub widok graczki przy blokadzie nadal ją aktywuje (ADR-0116 6g, ADR-0094 jeśli dotyczy).
4. Czas nowych testów ≤ 50% limitu; złoty hash bez zmian.
Nie powtarzaj pełnych bramek; VITEST_MAX_WORKERS=2, z korzenia worktree. Nie edytuj kodu ani rejestru.
Werdykt (PRZYJĘTE / NIE PRZYJĘTE, do 1500 znaków) do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-g1837.md.
