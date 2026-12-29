Miasto zajmuje mniej pamięci, a marsz ma mniej długich klatek. Na telefonie nie zmierzono.

Część G-2042 (domyka ją dopiero pomiar na telefonie).

**Przyczyna.** Odśmiecanie tłumaczyło tylko część zacięć. Reszta to praca w jednej klatce: po wczytaniu kafla wszystkie auta miasta (ok. 200 MB) szły do karty od nowa, a atlas nazw po każdej nazwie.

**Zmiana.** Siatki miasta w tablicach typowanych; w buforach floty tylko auta w zasięgu rysowania (58-77 z 654); atlas nazw raz na klatkę; sprężyny bez tablicy na kulę.

**Pomiar** (bez karty, `full,elewacje`, minuta marszu, mediana z 3; `S/pamiec/w/*-gc-*`):

| | przed | po |
|---|---|---|
| sterta | 1096 MB | 349 MB |
| bufory poza stertą | 875 MB | 954 MB |
| najdłuższa praca klatki | 693 ms | 201 ms |
| klatki > 100 ms procesora | 9 | 3 |

Gorzej: bufory +9% (dane przeszły ze sterty), pełne odśmiecanie zdarza się też na postoju.

**Dowód.** Testy padają bez zmiany; mutacje: przeżywa 1, równoważna (pusta siatka). Utrata kontekstu, wczytanie w innej dzielnicy i nowa gra obejrzane w przeglądarce; zmiana jakości przeładowuje stronę.

**Obraz:** w 16 kadrach poza maską ruchu różni się 1-463 pikseli na 518 tys. Kontrola powtórzyła trzy kadry z zatrzymanym zegarem shaderów (640×360): Rynek co do piksela taki sam, a na dachu i parkingu różnica (1093 i 975 pikseli) jest taka jak między dwoma przebiegami main (1110 i 949) i w tych samych miejscach.

**Złoty hash gruntu** w `map-ground-golden.test.ts`: `8af61db2` → `31374391`, zmieniony ręcznie po niezależnej kontroli. Siatka trzyma liczby w 32 bitach, jak karta: kod z main zaokrąglony do 32 bitów daje ten sam nowy hash, indeksy, siatki i liczba wierzchołków bez zmian, pozycje różnią się najwyżej o 0,12 mm.
