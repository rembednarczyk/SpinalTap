feat(tools,engine): próbny płaszcz z połami na łańcuszkach, narzędzie generatora (ADR-0132 E3f, PR 4)

**Gracz nie zobaczy zmiany:** żaden plik z płaszczem nie wchodzi do manifestu ani obsady. Decyzja użytkownika z 27.12: jedna wąska runda i zamknięcie, do gry dopiero z gotowymi postaciami (E8b).

**Limit trójkątów karty płaszcza to 6600, a w pierwszej wersji tej próby był 5300.** Sam płaszcz ma 5843 (mężczyzna, 184 cm) i 6467 (kobieta, 150 cm), bo poły mają podszewkę, zagięte brzegi i kolumny na fałdy. Cała postać ma 17,6 i 19,0 tys. przy limicie 20 tys.

**Koszt jest wysoki:** jeden płaszcz 0,50 do 0,71 ms procesora na klatkę przy 60 klatkach i 0,62 do 0,80 przy 30; fartuch w tych samych seriach 0,09 do 0,11 i 0,12 do 0,16. W 0,5 ms nie mieści się pewnie ani jeden. Przyjście postaci kosztuje raz 18 do 26 ms (fartuch 4). Maszyna była dzielona (obciążenie 2,6 do 3,9); górnych wartości nie ma w zapisanym logu, a niezależna kontrola zmierzyła 0,60 do 0,68 i 0,75 do 0,87. Od 12 m od kamery wchodzi wersja nieruchoma (0,02 ms), przy oddalaniu się od 13,8 m, a na `low` zawsze. Przed wejściem do gry trzeba to obniżyć.

**Dwa progi obrazu niespełnione, a koszt ponad cel 0,5 ms:** czarna kreska przy pasie w kucaniu u kobiety (do 2,5 cm przy progu 1) i najjaśniejszy ton w jednym ujęciu (2,51 przy progu 2,5). To zamknięcie jako narzędzie mimo to, zgodnie ze zleceniem użytkownika z 27.12 (jedna wąska runda i zamknięcie); decyzja o obrazie i koszcie wraca do użytkownika przed wejściem płaszcza do gry. Oceny ostatniego filmu (film5) użytkownik nie wydał.

## Co jest
- Karta i krój płaszcza (`coat.py`), dwie poły po pięć łańcuszków (`coatchains.py`), porównanie z tkaniną z Blendera (`coatsim.py`), karta ciała Kurosawy.
- Silnik: opcjonalne pole `loose` w opisie płachty. Siad na tyle płaszcza, poła na jednym uniesionym udzie, zakład i schodzenie się w rozcięciu, światło w zagięciu przy pasie. Płachta bez tego pola liczy się jak dotąd.
- Słabsze, brązowe światło brzegowe (0,08) i obrys 3 mm tylko na siatce wskazanej w pliku (`importedCoat` w `npr/presets.ts`, `npr/outline.ts`).
- Film ubrań: chód i bieg od tyłu i ze skosa.

## Pomiar na kadrach ostatniego filmu
Oba płaszcze, co dziesiąta klatka chodu, biegu, zwrotu i kucania. Chód, bieg i zwrot nagrano przed dwiema ostatnimi poprawkami kucania; poły w biegu, zwrocie i siadzie leżą w obecnym kodzie tak samo (0,0 mm).
- jasna szarość najwyżej 0,1 cm² (próg 40);
- najjaśniejszy ton 2,51 razy jaśniejszy od podstawowego w jednym ujęciu, w pozostałych do 2,48: **próg 2,5 w tym jednym niespełniony**;
- najdłuższa przerwa obrysu rękawa 0,35 cm (próg 0,5), łącznie 0,0 %;
- szew z tyłu i brzeg rozcięcia w pliku różnią się o mniej niż 1 cm.

**Próg niespełniony:** czarna kreska przy pasie w kucaniu ma być do 1 cm. U mężczyzny z boku jest 0,5 cm, u kobiety w 20 z 84 klatek ponad 1 cm, najwięcej 2,5 cm, na przednim brzegu przy spodniach, a w kilku klatkach także mała ciemna plamka w zagięciu.

## Błąd znaleziony przy domykaniu
Przy 60 klatkach na sekundę lewa poła szła za prawą z obrazu pośredniego i w biegu ze zwrotem leżała do 13 mm inaczej niż przy 30. Poprawione. Film był nagrany przy 30 klatkach; tam położenie pół jest co do 0,1 mm takie samo przed poprawką i po niej. Narzędzia póz i kosztu ruszały poły osobno, bez zakładu; teraz jak gra.

## Do sprawdzenia przed wejściem do gry
Poły są wrażliwe na chwilę startu: przesunięcie początku o jedną klatkę zmienia ich położenie u mężczyzny w szybkim zwrocie do 561 mm, w biegu do 71 mm (fartuch do 22 mm). Kroki, które nie trafiają w 1/30 s, dają podobne różnice: do 73 mm w szybkim zwrocie przy 145 klatkach, do 56 mm w biegu ze zwrotem przy 72; przy 60, 90, 120 i 240 jest 0,0. To pomiar niezależnej kontroli, inny niż różnica 30 i 60 klatek.

## Świadomie zostaje
Poły sztywniejsze od wzoru w szybkim zwrocie, równe fałdy, linia rąbka w siadzie, rulonik w biegu.

## Sprawdzone
- Pliki ośmiu ciał w koszuli i spodniach oraz Moriego z fartuchem są bajt w bajt takie jak z `main`. `test_garments.py` i `test_chains.py`: zielone.
- Poślizg brzegu i opór powietrza sprawdzane krokiem 1/60, 1/90 i 1/145 s, bo stała 1/60 w ich miejscu psuła bieg przy 145 klatkach (największa odległość pół od przebiegu przy 30 rośnie do ok. 0,15-0,17 m).
- Testy: `coat-flaps`, `coat-legs`, `coat-look`, nowy przypadek w `sheet-worn` (gra rusza poły jako parę) i `test_coat.py` (puszczany ręcznie, jak reszta testów budowy; w CI go nie ma).
- Mutacje na GitHubie: 112 ze 112 zgodnych w dwóch przebiegach (ostatnie 12 po zmianie testów kroku) (`docs/mutacje/adr0132-e3f-plaszcz.json`), w tym jedna równoważna: dziewięć przejść z łydki zamiast trzech daje ten sam obraz do 0,05 mm. Z progów automatycznych bez testu są `CALM`, `BOX` i `FPS`: dwa numery postaci i zegar narzędzi podglądu. Kod Pythona: 19 z 19 mutacji lokalnych pada.
- `pnpm gates`: 0 z 7 padło (pełne testy pakietów idą w CI).
- Niesprawdzone: pełna gra z płaszczem, telefon, koszt karty graficznej, zdjęcia po poprawce 60 klatek (porównane są położenia stawów, bez nowego filmu).

Schemat zapisu, złote hashe i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
