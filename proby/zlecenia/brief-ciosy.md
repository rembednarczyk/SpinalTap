# G-2116: ciosy wręcz mają dosięgać celu
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. Wpis: `python3 -I tools/rejestry/rej.py show G-2116` w worktree rejestr-1374 (tylko odczyt). Baza: origin/main po porcji nogi-1 (wspólny `melee-poses.ts`) i po kroku 2 areny. Worktree /home/user/SpinalTap/.claude/worktrees/ciosy, gałąź fix/ciosy-dosiegaja.

## Co widać
Pasek `S/arena2/cios.png`: trafienie jest (błysk, odchylenie), a pięść Seki kończy ok. 30 i 80 cm przed Hebi, pałka Hebi ok. 40 cm od jej głowy. Symulacja liczy zasięg od środka atakującego do brzegu ciała (pięści 1,5 m, pałka 2,2 m), klip ciosu nie zna odległości.

## Cecha (obraz)
W kroku trafienia pięść, stopa albo broń dotyka celu (do 5 cm przed nim, najwyżej 3 cm w nim), na wysokości, na której cios trafia. Najpierw zmierz na wierzchołkach odstęp dla każdej broni białej i kopnięcia przy najmniejszej, średniej i największej odległości trafienia, u Seki i wrogów.
- Sam obraz: krok albo wypad ciała w stronę celu i powrót, oraz dociągnięcie ręki. Pozycja, zasięg, czas i obrażenia w symulacji bez zmian; hashe bez zmian. Jeśli odległości nie da się pokryć wypadem bez śliskich stóp albo skoku, oddaj pomiar i propozycję zasięgu do decyzji użytkownika, nie zmieniaj go sam.
- Cel, który się cofa po pierwszym ciosie, a drugi trafia go z 80 cm: sprawdź kolejność ruchu i trafienia.
- Cios w powietrze, blok i parowanie bez zmian; kamera z oczu bez zmian; stopa atakującego nie ślizga się; żaden staw nie skacze ponad 15 cm na klatkę przy wejściu i powrocie (G-2071).

## Dowód
Pasek areny `cios` przed i po, drugi pasek z ostrzem i kopnięciem, osiem postaci w Node, próg w obie strony, mutacje na GitHubie, bramki raz. Opis PR S/pr-ciosy.md, pierwsza linia „Naprawia: G-2116”.
