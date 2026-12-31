## Co się zmienia
Decyzja użytkownika z 31.12: „Zdjąć z 99 i całkowicie przerysować” (ADR-0143, wiersz P3i, porcja pierwsza). Działa w każdym wyglądzie, także bez `look`.

- **Wzornik** (`tools/graffiti`): 36 własnych wzorów z ziarna zamiast ośmiu wielokątów, w tym REMUR, NANA i アキラ. Warstwy farby, zacieki, pory tynku, trzy wieki.
- **Farba na tynku** (`npr/wall-graffiti.ts`): jeden atlas, bez własnego wywołania rysowania; bierze światło, deszcz i mgłę ściany.
- **Miejsca** (`tools/osm-import/src/graffiti-*.ts`): 357 malunków zamiast 911. Zero na 154 domach z listy zabytków (143 z rejestru i 11 wątpliwych), zero na domach na terenach kościelnych, za murem i w ścianie sąsiada. Ten sam wzór najbliżej 60 m (zmierzone 60,6 m), znaki Hebi do 90 m od jej ludzi.

## Koszt
Wywołań rysowania nie przybyło, trójkątów jest mniej: na telefonie z pełnym wyglądem od 1,5 do 8,9 tys. mniej, na `high` od 2,9 do 17,8 tys. (`graffiti-tri/skrypty/*/tri.json`). Atlas 2,81 MB, telefon 1,05 MB; w pamięci karty ok. 36 MB i 9 MB z mipmapami (policzone z rozmiaru). Czas klatki na karcie niezmierzony.

## Sprawdzone
Testy planu, kafli, shadera i atlasu, typy i lint. Dowód: test kafli i testy silnika padają bez zmiany, z nią przechodzą. Mutacje `docs/mutacje/adr0143-graffiti.json` na GitHubie przed poprawkami po kuratorze: 173 ze 174 złapane, do ostatniej dopisany test. Mutacje samych poprawek liczone osobno. Niezależna kontrola obejrzała wejścia do metra i bryły Alchemii (farba wycinała w nich dziury) i policzyła malunki na zabytkach, terenach kościelnych i za murami: 0. Kafle zgodne z generatorem. Obraz obejrzany w 28 kadrach nocą i o 13:00.

## Niesprawdzone
Telefon i karta graficzna. Wzór „porty” nie ma na razie żadnej ściany. Trzeci mural bliżej trasy, lampy na murach i mural patronki to następne porcje.
