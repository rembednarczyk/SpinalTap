# Dłoń zabitego, który osuwa się jak ogłuszony (część G-2193)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/reka2, gałąź fix/reka-zabitego z origin/main PO scaleniu #2190. Praca LEKKA.

## Zgoda użytkownika (29.12)
„Tak” na pytanie: „czy tak samo unieść dłoń zabitego, który osuwa się jak ogłuszony (dziś do 8,8 cm w ziemi)?”. Obejmuje TYLKO tę śmierć: osunięcie jak przy ogłuszeniu, w tym zabicie zaraz po obudzeniu. Pozostałe śmierci, zwykłe wstawanie po powaleniu (prawa dłoń do 4,5 cm), chód, bieg i walka bez zmian, bajt w bajt.

## Zrób
1. Użyj reguły z #2190 (`renderer/clips/hands-over-ground.ts`, wejście przez `poseDown`), bez drugiej kopii. Przeczytaj S/brief-reka.md i S/pr-reka.md.
2. Zabity w leżeniu zostaje z dłonią na ziemi: znika opadanie uniesionej dłoni w 0,3 s, opisane w #2190 jako znany brak.
3. Długie leżenie zwłok: dłoń ma zostać na miejscu też po zapisie i wczytaniu, przy przeszukiwaniu i na pochyłym gruncie w tym samym stopniu co ciało. Sprawdź, czy zwłoki nie liczą reguły co klatkę bez potrzeby.
4. Testy: najgłębsza dłoń (cel do 1,5 cm, 39 postaci z nowym Morim, jeśli jest w main), skok na klatkę do 6 cm ponad dawny ruch, inne śmierci bez zmian. Każdy test pada na main.
5. Krótki film przed i po S/reka2/film-uz.mp4 (3 postacie), obejrzany klatka po klatce.

## Bramki i oddanie
`--auto-linie --base origin/main`, `pnpm gates` raz przez seki-heavy (`VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`). Nie kończ, dopóki każda bramka nie da wyniku. Wpis w changelog.d. Opis S/pr-reka2.md, pierwsza linia „Część G-2193 …”, bez słowa „Naprawia”.
## Kolizje
`brief-ciosy` (ciosy, G-2116) zmienia te same klipy: nie idzie równolegle.
