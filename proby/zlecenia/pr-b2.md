ADR-0115, krok B2 (app): mapa miasta i siatka marszu GPS bez treści całego miasta.

- Mapa miasta z rekwizytów gry chunka (`gamePropsOf`), bez brył budynków 23 chunków przy `setup`.
- Siatka marszu GPS malowana stronami 128 m przy pierwszej potrzebie (wzorzec: Lazy Load, Fowler; podział przestrzeni na strony jak Spatial Partition, Nystrom; różnice wobec HPA* w ADR-0115 „Wykonanie (B2, 5.12)”).
- Uwagi weryfikatora #1383: test wystroju dla rekwizytu ostatniego chunka, opis kosztu radia i kroków ponad 8 ms w ADR, ocena `Signage.show` po B2.

Przed i po: `setup` czyta treść 1 chunka (było 23); nowa gra 2 strony siatki i 6 chunków (było 25). Nowa gra z pierwszą trasą w node 807 → 643 ms; pierwsza trasa GPS w przeglądarce 154–188 → 55–76 ms. Dalekie trasy płacą malowanie przy pierwszym użyciu (dwie dalekie trasy 82 → 278 ms; suma z nową grą 889 → 921 ms).

Wynik dla gracza bez zmian: skrót całej siatki równy main, 155 tras identycznych z main co do punktu, warstwa gry mapy równa. Złoty hash bez zmian, `scan:diff` 4801 → 4801. Sondy mutacyjne 15, czerwonych 14 (zielona: `clearLine` bez `need`, bez skutku).

Dług dla B3 w ADR: malowanie wielu stron w jednej klatce przy pierwszej dalekiej trasie (do rogu Podzamcza 40 stron, ok. 200 ms w node; propozycja Time Slicing), `MAP_CHUNKS` całego miasta w mapie (6 ms), tablice siatki i A* na prostokąt miasta, cel bez drogi pieszo zalewa 66 stron.

Nie sprawdzono: prawdziwy telefon, zacięcie klatki przy dalekiej trasie w przeglądarce.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
