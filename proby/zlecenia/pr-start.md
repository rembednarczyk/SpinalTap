Część G-2132

Start gry wypiekał szczegół ulic po 8 ms z klatki, w której nic się nie rysuje, część pracy robił dwa razy, a drzewa przepuszczał przez zwykłe tablice. Teraz etap „Ulice wokół ciebie” prawie znika, a cały start jest krótszy. Najdłuższe zadanie nadal trwa ponad sekundę, bo jest nim pierwsze rysowanie w SwiftShaderze, nie nasz kod.

## Zmiana
- **Modele drzew i słupków prosto do buforów siatki** (`placeModel`, `sliced-bake.ts`, `detail-tiles.ts`). Wokół startu powstaje ok. 10,5 mln wierzchołków, głównie drzew. Skrót bajtów ośmiu bloków jest ten sam przed i po.
- **Szczegół czeka na pliki rekwizytów.** Bliskie komórki i bloki upieczone przed nimi szły do kosza. Czekanie kończy się najpóźniej z etapem `cityKit` (1800 klatek).
- **100 ms z klatki za ekranem ładowania** dla bloków, na które czeka start. Bloki na zapas i gra po starcie mają dotychczasowy przydział.
- `MapCity.stepped` i nowe tempo to jedno pole `pace`.

## Pomiar
Chromium bez GPU, 640×360, `?seed=3`, Neon Koi, przebiegi na przemian. Maszyna dzielona, obciążenie 4 do 16, więc liczby różnią się między parami.

| Para | Gra pokazana, przed | po | Najdłuższe zadanie, przed | po | Skok, przed | po |
|---|---|---|---|---|---|---|
| 1 | 24,7 s | 18,7 s | 6,7 s | 4,0 s | 11,2 s | 8,9 s |
| 2 | 27,1 s | 15,7 s | 6,6 s | 4,2 s | 10,2 s | 10,1 s |
| 3 | 14,9 s | 12,1 s | 2,8 s | 2,6 s | 8,9 s | 4,6 s |
| 4 (po scaleniu main) | 18,9 s | 16,2 s | 3,7 s | 3,7 s | 8,4 s | 6,1 s |

Etap „Ulice wokół ciebie”: 3,9 i 5,9 s przed, 0,4 i 0,3 s po (pary 1 i 2).

Najdłuższe zadanie to programy karty (ok. 0,3 s naszego kodu) i pierwsza klatka rozgrzewająca, w której główny wątek czeka na SwiftShader. Podział „0,76 s wypieku w zadaniu 2,1 s” ze zgłoszenia wynikał z przesunięcia zegara profilu o ok. 2 s względem listy zadań.

Rysowania w czterech stałych kadrach: 539, 338, 314, 312 przed i 540, 338, 313, 312 po; tyle samo siatek rekwizytów.

Pamięć w szczycie, procesy strony i karty razem: 4402 MB przed, 3924 MB po (para 3), 4394 i 4248 MB (para 4). Sam proces karty ma w chwili startu do 8 % więcej (pary 1 do 3), bo bloki na zapas są gotowe wcześniej; po 30 s gry jest równo (1612 i 1605 MB).

## Czego nie ma
- Po pokazaniu gry zostają kawałki naszego kodu ponad 100 ms: pierwsza klatka (0,44 s) i dopasowanie ubrań (0,37 s). Przed zmianą najdłuższy miał 0,74 s. To pojedyncze profile.
- Za ekranem ładowania przerwy ponad 1 s zostają: grunt komórek w pierwszej klatce, auta z bliskimi komórkami po plikach rekwizytów i pierwsze rysowanie.
- Telefon i karta graficzna niezmierzone. Wczytanie zapisu idzie tą samą drogą, ale zmierzono tylko nową grę i teleport.

## Testy
`sliced-bake`, `street-props`, `start-city`, `frame-slice`, `detail-tiles`: `pnpm dowod` pada bez zmiany i przechodzi z nią. Mutacje `docs/mutacje/start-gry.json` z progami: 35 z 35. `pnpm gates` zielone. Złote hashe, migawki, zapis i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
