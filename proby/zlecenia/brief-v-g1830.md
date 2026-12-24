Weryfikacja zmiany (change-verifier): G-1830, leżaki kina przed Centrum Kultury tylko w czasie seansu. Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Worktree autora (tylko do odczytu): /home/user/SpinalTap/.claude/worktrees/agent-a10bd894599109c7e, gałąź worktree-agent-a10bd894599109c7e, commity 7f38d797, 186871e6, 93ffd285. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1830-raport.md, bramki autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1830-gates (7/7), zrzuty: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1830-shots/ (przed/po, ziarno 7, dzień 2, 15:00 i 21:10).
Specyfikacja: ADR-0111 §3 (kino 19–24 w dni kina), wpis G-1830 w docs/glitches.md (grep). Szukaj powodów, by NIE przyjąć:
1. Dowód: ck-stage-loungers.test.ts pada bez zmiany, przechodzi z nią; mutacje docs/mutacje/g1830.json (11/11, trzy przeżywające opisane przez autora: oceń, czy uzasadnione).
2. Granice czasu: 18:59/19:00, 23:59/0:00, dni bez kina, wieczory holo; czy seatAt nie sadza nikogo na niewidocznym leżaku i czy NPC siedzący o 23:59 wstaje po 0:00.
3. Zapis i wczyt w trakcie seansu i tuż po; przełączenie siatki przy przeskoku czasu (sen, wczytanie).
4. Renderer: osobna siatka ck-stage-loungers, czy nie dubluje rysowania, czy nie zmienia budżetu (npr-perf bez placu według autora; sprawdź, czy żadna scena e2e nie widzi placu).
5. Obejrzyj zrzuty przed/po.
Znalezisko autora (projektor 1,5 m od grajka cały dzień) to osobny glitch: oceń tylko, czy zmiana go nie pogarsza.
Werdykt PRZYJĘTE albo NIE PRZYJĘTE zapisz w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-g1830.md, raport do 1500 znaków. Nie edytuj kodu ani worktree autora. Limit ok. 15 min.
