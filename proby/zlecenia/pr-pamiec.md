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

**Obraz:** zgodności co do piksela nie udowodniono, bo hologramy i lampiony ruszają się same. W 16 kadrach poza maską tego ruchu różni się 1-463 pikseli na 518 tys.

**DO DECYZJI: złoty hash gruntu** w `map-ground-golden.test.ts`: `8af61db2` → `31374391`. Siatka trzyma liczby w 32 bitach, jak karta. Kod z main z liczbami zaokrąglonymi do 32 bitów daje ten sam nowy hash. Bez tej zmiany bramki są czerwone.
