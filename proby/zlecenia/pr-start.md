Część G-2132

Start gry wypiekał szczegół ulic po 8 ms z klatki, w której nic się nie rysuje, część pracy robił dwa razy, a drzewa przepuszczał przez zwykłe tablice. Teraz etap „Ulice wokół ciebie” trwa ok. 1 s zamiast ok. 4 do 5,5 s, razem z czekaniem na kurtki postaci. Czas całego startu skacze między przebiegami bardziej niż ten zysk, więc podaję go jako rozrzut (niżej), bez obietnicy. Cel poniżej 1 s na zadanie nie jest osiągnięty. Najdłuższe zadanie to pierwsze rysowanie, w którym główny wątek czeka na SwiftShader, ale przed nim zostają też inne zadania ok. 1 s i dłuższe (niżej, „Czego nie ma”).

## Zmiana
- **Modele drzew i słupków prosto do buforów siatki** (`placeModel`, `sliced-bake.ts`, `detail-tiles.ts`). Wokół startu powstaje ok. 10,5 mln wierzchołków, głównie drzew. Skrót bajtów ośmiu bloków jest ten sam przed i po.
- **Szczegół czeka na pliki rekwizytów.** Bliskie komórki i bloki upieczone przed nimi szły do kosza. Czekanie kończy się najpóźniej z etapem `cityKit` (1800 klatek).
- **100 ms z klatki za ekranem ładowania** dla bloków, na które czeka start. Bloki na zapas i gra po starcie mają dotychczasowy przydział.
- **Dalekie drzewo budowane raz na gatunek** (`farModel`). Na jakości Low (dla słabszych telefonów, domyślna jest High) wypiek pyta o ten sam model ok. siedmiu razy.
- **Start czeka na ubrania w drodze.** Przy krótszym etapie ulic gra pokazywała się przed założeniem kurtek (do 8 s po pokazaniu). Teraz po etapie ulic, przed programami karty, start czeka na ubrania postaci, które są w scenie na jego początku, i na modele, na które idą. Limit to 1800 klatek, jak przy plikach. Plik zgubiony nie trzyma startu: liczy się pierwsza próba, nie ponowienia. Wczytanie zapisu idzie tą samą drogą.
- **Zerwane połączenie (#2127).** Szczegół miasta czeka na `cityKit.enter()`, czyli na pierwszą próbę plików, nie na ponowienia zegara. Plik, który przyszedł późno, wchodzi za następnym ekranem ładowania, zanim start upiecze szczegół, więc nic nie piecze się dwa razy.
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

Pary 1 do 6 mierzono przed ostatnimi poprawkami (dalekie drzewo budowane raz, czekanie na ubrania).

**Pary kontroli z rundy 2** (niezależna kontrola, wersja bez czekania na ubrania), sam czas do pokazania gry:

| Para | Przed | Po |
|---|---|---|
| K1 | 15,5 s | 19,9 s |
| K2 | 21,0 s | 17,7 s |
| K3 | 14,8 s | 13,8 s |
| K4 | 14,9 s | 12,8 s |
| K5 (kurtka opóźniona o 1 s) | 22,3 s | 14,3 s |
| K6 | 15,6 s | 19,6 s |

**Pary po ostatniej poprawce** (z czekaniem na ubrania, main 9985a5048 na przemian z tą gałęzią):

| Para | Obciążenie | Gra pokazana, przed | po | „Ulice wokół ciebie”, przed | po | Kurtki przed pokazaniem gry, przed | po | Pamięć, przed | po |
|---|---|---|---|---|---|---|---|---|---|
| 7 | 3–4 | 21,3 s | 17,7 s | 4,2 s | 1,0 s | 10,7 s | 6,0 s | 4276 MB | 3919 MB |
| 8 | 7–9 | 31,4 s | 23,1 s | 5,5 s | 1,1 s | 14,0 s | 7,5 s | 4004 MB | 3870 MB |

Dwie dalsze pary na tej samej wersji zrobiła niezależna kontrola (gra pokazana, przed → po): 19,9 → 15,1 s (obciążenie 4,3 i 2,9, więc na korzyść wersji „po”) i 21,1 → 14,9 s (8,8 i 8,6); „Ulice wokół ciebie” 3,4 → 0,9 i 3,6 → 0,7 s.

**Cały start:** w ośmiu parach K1 do K6, 7 i 8 różnica wynosi od −8,3 do +4,4 s, mediana −2,7 s; w dwóch parach start był wolniejszy o ok. 4 s. Pewny jest tylko krótszy etap „Ulice wokół ciebie”: 2,7–4,0 s przed i 0,1–0,4 s po w rundzie 2, a z czekaniem na ubrania 4,2 i 5,5 s przed, 1,0 i 1,1 s po. Różnice najdłuższego zadania i skoku mieszczą się w szumie, w obie strony, i nie są zyskiem.

**Dwie wolniejsze pary.** W K1 gra po „Shaders 100” rysowała jeszcze ok. 5 s klatek rozgrzewających (2451 wywołań zamiast 906). Najpewniej to kurtka założona w trakcie rozgrzewki: ostatni plik przyszedł po 13,2 s, razem z pierwszą klatką rozgrzewającą, a liczba buforów (4727) jest taka jak w przebiegach z kurtką przed pokazaniem gry (bez niej 4673). Nowe materiały nie są wtedy gotowe, a `start-prep.ts` rysuje, dopóki scena nie jest gotowa. Dziennik tego przebiegu nie zapisał nazwy ostatniego pliku, więc to wniosek, nie pomiar wprost. Teraz kurtki są założone przed rozgrzewką i w parach 7 i 8 jest 906 i 918 wywołań. W K6 liczba wywołań była zwykła (918), a dłużej trwało pierwsze rysowanie (5,5 s czekania na SwiftShader); przyczyny w naszym kodzie nie widać.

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

Suma skacze głównie przez proces strony, więc jej spadek to nie zysk. Proces karty ma po zmianie zawsze ok. 1,6 GB; przed zmianą było to 1,5 albo 1,6 GB (cztery i dwa przebiegi). W parach 7 i 8 suma spadła o 8 i 3 %. Po 30 s gry jest równo (1612 i 1605 MB, para 3).

**Wypiek na jakości Low** (Node, cały szczegół wokół miejsca naraz, mediana z czterech serii po 20 powtórzeń, serie na przemian):

| Miejsce | Przed | Po |
|---|---|---|
| Rynek | 185 ms | 175 ms |
| (20, −20) | 190 ms | 158 ms |

To mediany: w dwóch z czterech serii Rynek był po zmianie wolniejszy. W mniej więcej połowie powtórzeń po zmianie w okno pomiaru wpada duże sprzątanie pamięci V8, przed zmianą w żadnym, więc mediana czasu procesora na Rynku jest wyższa (253 zamiast 193 ms; w drugim miejscu 162 zamiast 196). Ze sprzątaniem wymuszonym przed każdym wypiekiem (jedna seria, 11 powtórzeń) czas jest równy w granicy szumu: 184 przed i 189 ms po na Rynku, 183 i 175 ms w drugim miejscu. Telefonu nie mierzono.

## Czego nie ma
- Po pokazaniu gry zostają kawałki naszego kodu ponad 100 ms: pierwsza klatka (0,44 s); dopasowanie ubrań (0,37 s) jest już za ekranem ładowania. Przed zmianą najdłuższy miał 0,74 s. To pojedyncze profile.
- Za ekranem ładowania zostają zadania ok. 1 s i dłuższe: grunt komórek w pierwszej klatce (1,0 s w parze 4, 1,1 s w parze 6), auta z bliskimi komórkami po plikach rekwizytów (1,6 i 1,2 s) i pierwsze rysowanie (3,7 i 3,1 s). Dwa pierwsze to nasz kod.
- Telefon i karta graficzna niezmierzone. Wczytanie zapisu mierzyła tylko kontrola w rundzie 2, przed czekaniem na ubrania (dwa razy: 27,4 i 25,1 s przed, 15,4 i 14,2 s po); po ostatniej poprawce kontrola wczytała zapis z sześcioma kurtkami (25,0 s, kurtki 5,6 s przed pokazaniem gry), bez pary „przed”.

## Testy
`sliced-bake`, `street-props`, `start-city`, `frame-slice`, `detail-tiles`: `pnpm dowod` pada bez zmiany i przechodzi z nią. `start-pace-wiring` sprawdza podpięcie na prawdziwym `BabylonRenderer`: czekanie przed plikami, tempo startu po nich, tempo gry po starcie, zgubiony kit i kit spóźniony. `start-clothes` sprawdza na nim ubrania: gry nie ma, dopóki kurtka albo jej model jest w drodze, jest po nieudanej próbie, także gdy ponowienie trwa; limit 1800 klatek pilnuje `start-prep`. Mutacje `docs/mutacje/start-gry.json` z progami: 60 z 60 (58 w jednym przebiegu, dwie dopisane po kontroli sprawdzone osobno). `pnpm gates` zielone. Złote hashe, migawki, zapis i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
