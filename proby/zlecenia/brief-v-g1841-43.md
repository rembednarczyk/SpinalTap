# Weryfikacja: G-1841, G-1842, G-1843 (cofanie po wsiadaniu, kierunkowskazy auta graczki; ADR-0134)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Gałąź worktree-agent-a96e69dca74d8798d, worktree /home/user/SpinalTap/.claude/worktrees/agent-a96e69dca74d8798d (HEAD e72eeaa0, main scalony). Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1841-43-raport.md; bramki: katalog g1841-43-gates w scratchpadzie (7/7), mutacje docs/mutacje/g1841-43.json 16/16.
Zmiana:
- sim: drivetrain.ts nie wybiera R przy zaciągniętym ręcznym; vehicle-system.ts na końcu klipu wsiadania zwalnia pedały i przestawia R na 1 (017b749b, e063d192).
- engine: own-car-lamps.ts sumuje kurs co klatkę, skręt liczony od skrajnego kursu w drugą stronę, sygnał gaśnie po CANCEL_RUN = 3 m jazdy na prostych kołach (0334f2ac, 7522dd9c). Stare testy E4 dostały dobieg 3,1 m; asercja „po TURN_90 gaśnie” zmieniona na „zostaje” (nowe nagranie sprawdza gaśnięcie).
Sprawdź:
1. Dowód: nowe testy (vehicle-gear-on-entry.test.ts, own-car-lamps.test.ts) padają bez zmiany, przechodzą z nią (`pnpm dowod`).
2. Czy zmiana starych testów E4 nie luzuje sprawdzanego zachowania (porównaj asercje przed i po; progi 0,58/0,62 i 0,03/0,05 mają zostać).
3. Skutki uboczne sim: R na 1 po klipie. Czy graczka może celowo wsiąść i od razu cofać (R wybierany przyciskiem/hamulcem po puszczeniu ręcznego)? Czy auto zostawione na R z powodu cofnięcia do miejsca przez gracza traci coś, czego oczekuje gra? Auta ruchu i policji (driveCar, drivetrain) bez zmian zachowania? Testy vehicle-*, drivetrain-*, police-pit/chase (jeden plik naraz).
4. Kierunkowskaz: zmiana pasa gaśnie, rondo nie gaśnie za wcześnie, skręt 90° gaśnie 0,67–1,62 s po puszczeniu (koszt). Czy sygnał nie wisi bez końca przy jeździe po łuku (długi zakręt, parking), czy CANCEL_RUN liczy dystans, a nie czas (postój ze skręconymi kołami)?
5. Czas nowych testów ≤ 50% limitu; złoty hash bez zmian; e2e own-car-lamps autor puścił zielone (nie powtarzaj e2e).
Nie powtarzaj pełnych bramek; VITEST_MAX_WORKERS=2, z korzenia worktree. Nie edytuj kodu ani rejestru.
Werdykt (PRZYJĘTE / NIE PRZYJĘTE, do 1500 znaków) do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-g1841-43.md.
