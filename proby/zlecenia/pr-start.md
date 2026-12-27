Część G-2132

Start gry wypiekał szczegół ulic po 8 ms z klatki, w której nic się nie rysuje, część pracy robił dwa razy, a drzewa przepuszczał przez zwykłe tablice. Teraz etap „Ulice wokół ciebie” prawie znika, a cały start jest krótszy o ok. 1 do 4 s przy obciążeniu maszyny 4 do 8. Cel poniżej 1 s na zadanie nie jest osiągnięty. Najdłuższe zadanie to pierwsze rysowanie, w którym główny wątek czeka na SwiftShader, ale przed nim zostają też inne zadania ok. 1 s i dłuższe (niżej, „Czego nie ma”).

## Zmiana
- **Modele drzew i słupków prosto do buforów siatki** (`placeModel`, `sliced-bake.ts`, `detail-tiles.ts`). Wokół startu powstaje ok. 10,5 mln wierzchołków, głównie drzew. Skrót bajtów ośmiu bloków jest ten sam przed i po.
- **Szczegół czeka na pliki rekwizytów.** Bliskie komórki i bloki upieczone przed nimi szły do kosza. Czekanie kończy się najpóźniej z etapem `cityKit` (1800 klatek).
- **100 ms z klatki za ekranem ładowania** dla bloków, na które czeka start. Bloki na zapas i gra po starcie mają dotychczasowy przydział.
- **Dalekie drzewo budowane raz na gatunek** (`farModel`). Na jakości Low (dla słabszych telefonów, domyślna jest High) wypiek pyta o ten sam model ok. siedmiu razy.
- `MapCity.stepped` i nowe tempo to jedno pole `pace`.

## Pomiar
Chromium bez GPU, 640×360, `?seed=3`, Neon Koi, przebiegi na przemian. Maszyna dzielona, więc liczby różnią się między parami. Pary 1 do 4 mierzył autor, 5 i 6 niezależna kontrola.

| Para | Obciążenie | Gra pokazana, przed | po | Najdłuższe zadanie, przed | po | Skok, przed | po |
|---|---|---|---|---|---|---|---|
| 1 (zaszumiona) | 11–13 | 24,7 s | 18,7 s | 6,7 s | 4,0 s | 11,2 s | 8,9 s |
| 2 (zaszumiona) | 11–16 | 27,1 s | 15,7 s | 6,6 s | 4,2 s | 10,2 s | 10,1 s |
| 3 | 4–5 | 14,9 s | 12,1 s | 2,8 s | 2,6 s | 8,9 s | 4,6 s |
| 4 (po scaleniu main) | 6–7 | 18,9 s | 16,2 s | 3,7 s | 3,7 s | 8,4 s | 6,1 s |
| 5 (kontrola) | 6–8 | 14,9 s | 13,8 s | 2,9 s | 3,3 s | 6,8 s | 7,1 s |
| 6 (kontrola) | 6 | 20,0 s | 16,6 s | 5,0 s | 3,1 s | 9,2 s | 6,5 s |

Potwierdzony jest tylko krótszy start: 1,1 do 3,4 s w parach 3 do 6. Różnice najdłuższego zadania i skoku mieszczą się w szumie, w obie strony, i nie są zyskiem. Pary mierzono na domyślnej jakości High, przed ostatnią poprawką (dalekie drzewo budowane raz), która w szczególe bloku zmienia tylko jakość Low.

Etap „Ulice wokół ciebie”: 3,9 i 5,9 s przed, 0,4 i 0,3 s po (pary 1 i 2).

Najdłuższe zadanie to programy karty (ok. 0,3 s naszego kodu) i pierwsza klatka rozgrzewająca, w której główny wątek czeka na SwiftShader. Podział „0,76 s wypieku w zadaniu 2,1 s” ze zgłoszenia wynikał z przesunięcia zegara profilu o ok. 2 s względem listy zadań.

Rysowania w czterech stałych kadrach: 539, 338, 314, 312 przed i 540, 338, 313, 312 po; tyle samo siatek rekwizytów.

**Pamięć w szczycie startu (MB, proces karty + proces strony).** Warunek zlecenia: najwyżej 2 % więcej.

| Para | Przed | Po | Suma |
|---|---|---|---|
| 1 | 1493 + 2786 = 4279 | 1608 + 2327 = 3935 | −8 % |
| 2 | 1491 + 2528 = 4019 | 1608 + 2611 = 4219 | **+5 %, ponad warunek** |
| 3 | 1502 + 2900 = 4402 | 1601 + 2323 = 3924 | −11 % |
| 4 | 1602 + 2792 = 4394 | 1599 + 2649 = 4248 | −3 % |
| 5 (kontrola) | 1608 + 3238 = 4846 | 1606 + 2514 = 4120 | −15 % |
| 6 (kontrola) | 1499 + 2716 = 4215 | 1605 + 2637 = 4242 | +1 % |

Suma skacze głównie przez proces strony, więc jej spadek to nie zysk. Proces karty ma po zmianie zawsze ok. 1,6 GB; przed zmianą było to 1,5 albo 1,6 GB (cztery i dwa przebiegi). Po 30 s gry jest równo (1612 i 1605 MB, para 3).

**Wypiek na jakości Low** (Node, cały szczegół wokół miejsca naraz, mediana z czterech serii po 20 powtórzeń, serie na przemian):

| Miejsce | Przed | Po |
|---|---|---|
| Rynek | 185 ms | 175 ms |
| (20, −20) | 190 ms | 158 ms |

W mniej więcej połowie powtórzeń po zmianie w okno pomiaru wpada duże sprzątanie pamięci V8, przed zmianą w żadnym, więc mediana czasu procesora na Rynku jest wyższa (253 zamiast 193 ms; w drugim miejscu 162 zamiast 196). Ze sprzątaniem wymuszonym przed każdym wypiekiem (jedna seria, 11 powtórzeń) czas jest równy w granicy szumu: 184 przed i 189 ms po na Rynku, 183 i 175 ms w drugim miejscu. Telefonu nie mierzono.

## Czego nie ma
- Po pokazaniu gry zostają kawałki naszego kodu ponad 100 ms: pierwsza klatka (0,44 s) i dopasowanie ubrań (0,37 s). Przed zmianą najdłuższy miał 0,74 s. To pojedyncze profile.
- Za ekranem ładowania zostają zadania ok. 1 s i dłuższe: grunt komórek w pierwszej klatce (1,0 s w parze 4, 1,1 s w parze 6), auta z bliskimi komórkami po plikach rekwizytów (1,6 i 1,2 s) i pierwsze rysowanie (3,7 i 3,1 s). Dwa pierwsze to nasz kod.
- Telefon i karta graficzna niezmierzone. Wczytanie zapisu idzie tą samą drogą, ale zmierzono tylko nową grę i teleport.

## Testy
`sliced-bake`, `street-props`, `start-city`, `frame-slice`, `detail-tiles`: `pnpm dowod` pada bez zmiany i przechodzi z nią. `start-pace-wiring` sprawdza podpięcie na prawdziwym `BabylonRenderer`: czekanie przed plikami, tempo startu po nich, tempo gry po starcie. Mutacje `docs/mutacje/start-gry.json` z progami: 41 z 41. `pnpm gates` zielone. Złote hashe, migawki, zapis i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
