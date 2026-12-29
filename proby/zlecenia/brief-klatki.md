# Krótsze najdłuższe klatki przy chodzeniu po mieście: G-2249, G-2041
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/klatki, gałąź perf/najdluzsze-klatki z origin/main. Praca LEKKA (bez długich serii zdjęć, najwyżej jedna przeglądarka naraz).
Wpisy: `python3 -I tools/rejestry/rej.py show G-2249`, `show G-2041`. Poprzednia praca: #2189 (bufory floty aut i mebli rosną z zapasem, przygotowanie w kawałkach), jej opis i pomiar w S/brief-pamiec.md i S/pr-pamiec.md, skrypty pomiaru tam wskazane.

## Zrób, każde osobnym commitem z własnym testem
1. **Kilka nowych postaci w jednej klatce (G-2249).** Najpierw zmierz: marsz i jazda po Krakowskim, 10 najdłuższych klatek, z rozbiciem na buildCivilian, buildGanger, skinCharacter, wczytanie modelu, resztę. Potem rozłóż budowę: limit pracy na klatkę (np. jedna postać albo budżet czasu z ClockPort, bez performance.now w core i sim), kolejność od najbliższej Seki. Postać spoza budżetu ma się pojawić najpóźniej po kilku klatkach i nigdy nie wskoczyć w kadr z bliska: zmierz najdłuższe opóźnienie i odległość. Rozmówca, wróg w walce i osoby w scenie startu powstają od razu, jak dziś. Wczytanie zapisu i metro bez zmian.
2. **Zapas miejsc floty (G-2249):** test, że zapas w FleetBuffers liczy się z największego auta.
3. **Bufory mebli ulic 381 MB (G-2249):** policz, co je zajmuje (kopie na dzielnice, osobne kolory, nieużywane kanały). Zdejmij to, co nie zmienia obrazu. Gdy oszczędność wymaga zmiany obrazu albo przebudowy, tylko raport z liczbą.
4. **Druga kopia tekstur Seki w menu (G-2041, 33 MiB):** podgląd w menu bierze te same tekstury co scena, jeśli silnik ten sam. Gdy podgląd ma osobny silnik i wspólna tekstura jest niemożliwa, zwalniaj kopię po zamknięciu menu i zmierz ponowne otwarcie. Sprawdź utratę kontekstu karty i szybkie otwieranie i zamykanie.

## Cel i dowód
Najdłuższa klatka na tej samej trasie krótsza o co najmniej 30 %, mediana bez pogorszenia ponad 2 %: pary przed i po, po 3 przebiegi, na przemian. Wygląd i losy postaci (ubrania, los, trasy) bez zmian: skróty i testy wariantów jak na main, złote ślady symulacji bez zmian. Test liczący budowy na klatkę pada na main.
## Bramki i oddanie
Mutacje z `--auto-linie --base origin/main`, `pnpm gates` raz przez seki-heavy. Nie kończ, dopóki każda bramka nie da wyniku. Opis S/pr-klatki.md (do 1500 znaków, linia „Naprawia: G-2249, G-2041” tylko dla domkniętych; częściowe jako „część G-…”). Wpis w changelog.d, jeśli gracz to odczuje.
## Kolizje
`ruch` (szkielet, klipy, model-rig), `mori-gra` (pose-room, model-library, file-parts, character-activities), `lzejsza` (kreska, pacer, przebiegi obrazu), `dzielnice` (ściany): tych plików nie ruszaj albo zgłoś w raporcie. Nie zmieniaj liczby ludzi.
