# Paczka G-2068 + G-2069: trop Seki po cudzym strzale, dryf po rozglądaniu
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Wpisy: git show origin/rejestr-1374:docs/glitches.md.
Gałąź fix/g2068-trop-seki, worktree /home/user/SpinalTap/.claude/worktrees/trop-seki od origin/main (ma #2063). Najpierw pnpm install --offline --frozen-lockfile. Commit, test i dowód osobno na glitch.
## G-2068
Wróg, który ma trop Seki z jej strzału, kroków, ostatniego widzenia albo meldunku kompana, a potem usłyszy obcy strzał albo dostanie od obcego, idzie dalej do tropu i rozgląda się dopiero tam. Decyzja: tryb nocny 24.12. Wróg bez tropu, i ten, który już się rozgląda, działa jak po #2063 (nie zaczyna wahania od nowa).
Rozróżnij trop Seki od tropu „we własnym miejscu” bez nowego pola w zapisie, jeśli się da (np. search > 0 i looksOnTheSpot); jeśli bez pola się nie da, opisz to w raporcie i nie podnoś SAVE_SCHEMA_VERSION sam. Sprawdź drogę bez dojścia (gotNowhere), keepsFloor, wroga z ofiarą, osłonę, przebranie, ogłuszenie.
## G-2069
Po rozglądaniu na miejscu wróg kończy dokładnie w kierunku, od którego zaczął (tolerancja 0,001 rad), także po 20 szukaniach z rzędu i w spowolnionym czasie. Strażnik z ai.watch wraca jak dziś.
Przy okazji uzupełnij testy z kontroli #2063: wahanie w spowolnionym czasie, alarm kompana u Tessenu i Kagami, Math.ceil w sweepAnew.
## Bramki
pnpm dowod, mutacje w docs/mutacje/g2068-trop-seki.json w obie strony, raz pnpm gates. Złotego hasha nie zmieniaj; jeśli się rusza, podaj w raporcie stary, nowy i zdarzenie, które go rusza. changelog.d po polsku. PR: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-g2068.md bez nagłówka z tytułem, pierwsza linia „Naprawia: G-2068, G-2069”. Raport do 1500 znaków.
## Kolizje
Brak wspólnych plików z pracami w toku (osiłek: fale Hebi w packages/sim/src/content i ai; jeśli dotyka ganger-ai-system.ts, zmiany małe).
