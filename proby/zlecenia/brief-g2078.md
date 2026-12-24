# Paczka G-2078 + G-2079: wróg na tropie trzyma wzrok na Seki, po szukaniu wraca do swojego kierunku
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Wpisy: git show origin/rejestr-1374:docs/glitches.md (G-2078, G-2079; tło G-2068, G-2069 w archiwum, kod z #2068).
Gałąź fix/g2078-wzrok-na-tropie, worktree /home/user/SpinalTap/.claude/worktrees/wzrok od origin/main (ma #2068). Najpierw pnpm install --offline --frozen-lockfile. Commit, test i dowód osobno na glitch.
Pliki: packages/sim/src/systems/ai/ganger-perception.ts, packages/sim/src/world/look-around.ts, węzeł WatchPlayer w packages/sim/src/systems/ai.
## G-2078
Dziś wróg idący za tropem prosto na na wpół zauważoną Seki w 5 z 9 prób (Kagami, 9-13 m) nie alarmuje przez 20 s, bo rozglądając się nie zatrzymuje na niej wzroku, choć na posterunku to robi. Ma być: gdy w drodze do tropu albo w trakcie rozglądania widzi Seki (ten sam warunek wzroku co na posterunku), trzyma na niej wzrok tak jak WatchPlayer; gdy ją straci, wraca do przerwanego tropu i dokańcza go.
Granice: tempo wykrywania, zasięgi, stożek wzroku, kucanie, przebranie, światło i tłum bez zmian. Zmienia się tylko kierunek patrzenia i kolejność. Najpierw zmierz przyczynę sondą (4 frakcje, 9 odległości i kątów, dzień i noc, Seki stoi, kuca, idzie), zapisz tabelę przed i po w PR. Skradanie nie może stać się niemożliwe: podaj, o ile skraca się czas do alarmu, gdy Seki kuca poza stożkiem i gdy przecina drogę 6, 10 i 14 m od wroga. Jeśli mediana ucieczki kucającej Seki spada o więcej niż 20%, opisz to na początku raportu.
## G-2079
Przyjazny wróg (WatchPlayer) po szukaniu i wróg z giveLead w miejscu, w którym stoi, kończą 1,2-1,4 rad obok. Ma być: zobaczenie Seki kończy szukanie, a po wszystkim wróg wraca do kierunku, od którego zaczął (0,001 rad). Nowy trop w połowie wahania zaczyna od tego samego kierunku bazowego. Test ma łapać mutację „bez warunku onTheSpot w track”.
Bez nowego pola w zapisie; jeśli się nie da, opisz i nie podnoś SAVE_SCHEMA_VERSION.
## Bramki
pnpm dowod, mutacje w docs/mutacje/g2078-wzrok.json w obie strony, raz pnpm gates. Złotego hasha nie zmieniaj; jeśli się rusza, podaj stary, nowy i zdarzenie, które go rusza. changelog.d po polsku. PR: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-g2078.md bez nagłówka z tytułem, pierwsza linia „Naprawia: G-2078, G-2079”, stopka jak w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-g2068.md. Raport do 1500 znaków.
## Kolizje
Żadna otwarta gałąź nie rusza packages/sim/src/systems/ai. Trzy inne prace renderują, kolejka seki-heavy bywa długa: pojedyncze testy vitest z 2 workerami uruchamiaj bez niej, przez nią tylko gates i mutate.
