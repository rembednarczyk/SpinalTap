## Co się zmienia
Decyzja użytkownika z 31.12: „zrób wiatr, płynne przejścia i dalekie drzewa” (ADR-0143, wiersz P3g-2, punkty pierwszy i drugi; trzeci wszedł w #2242). Tylko w pełnym wyglądzie (`?look=full`); na jakości `low` ruszają się tylko trzy drzewa przy klinice.

- **Wiatr** (`npr/leaf-wind.ts`, `leaf-wind-clock.ts`): korony kołyszą się w porywach, a liście drżą osobno; pnie i gałęzie stoją. Do ok. 9 cm w suchy dzień, 25 cm w pełnym deszczu. Liczy go karta w wierzchołkach. Tę samą funkcję dostaje bufor głębi i normalnych Babylona, także dla miejsca na ekranie, więc kreska idzie za liściem.
- **Przejście między poziomami drzewa** (`mapcity/tile-fade.ts`): nowy poziom wchodzi rastrem na stary w 0,3 s, potem stary tak samo znika. Rysuje to druga siatka na tych samych wierzchołkach. Po skoku kamery i za ekranem ładowania zmiana jest od razu.
- **Słońce przez liście** (`npr/leaf-light.ts`): w dzień liść odwrócony od słońca przepuszcza połowę jego światła (poza rzuconym cieniem), więc korona nad głową nie jest czarna.

Na zdjęciach testowych, w których gra jest krokowana ręcznie, wiatru nie ma, więc migawki od niego nie zależą.

## Koszt
Jeden wektor `wind` na materiał i kilka funkcji sinus na wierzchołek liścia. Przejście kosztuje jedno wywołanie rysowania na blok, tylko w czasie zmiany. Czas klatki na karcie graficznej niezmierzony.

## Sprawdzone
Testy wiatru, przejść, kafli, kliniki, krzewów, mebli i code-health, typy i lint. Mutacje `docs/mutacje/wiatr-w-lisciach.json`: 14 z 15 złapanych na GitHubie, do piętnastej dopisany test, który ją łapie. Nagranie z gry w deszczu: ruszają się liście i ich kreska, pnie i ściany stoją.

## Niesprawdzone
Telefon i karta graficzna, przejście między poziomami oglądane w grze w ruchu. Cień księżyca nie zna drzew, więc nie rusza się z nimi.
