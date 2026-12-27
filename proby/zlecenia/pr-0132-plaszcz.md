feat(tools,engine): próbny płaszcz z połami na łańcuszkach, narzędzie generatora (ADR-0132 E3f, PR 4)

**Gracz nie zobaczy zmiany:** żaden plik z płaszczem nie wchodzi do manifestu ani obsady. Decyzja użytkownika z 27.12: jedna wąska runda i zamknięcie, do gry dopiero z gotowymi postaciami (E8b).

**Limit trójkątów karty płaszcza to 6600, a w pierwszej wersji tej próby był 5300.** Sam płaszcz ma 5843 (mężczyzna, 184 cm) i 6467 (kobieta, 150 cm), bo poły mają podszewkę, zagięte brzegi i kolumny na fałdy. Cała postać ma 17,6 i 19,0 tys. przy limicie 20 tys.

**Koszt jest wysoki:** jeden płaszcz 0,50 do 0,71 ms procesora na klatkę przy 60 klatkach i 0,62 do 0,80 przy 30; fartuch w tych samych seriach 0,09 do 0,11 i 0,12 do 0,16. W 0,5 ms nie mieści się pewnie ani jeden. Przyjście postaci kosztuje raz 18 do 26 ms (fartuch 4). Maszyna była dzielona (obciążenie 2,6 do 3,9). Od 12 m od kamery wchodzi wersja nieruchoma (0,02 ms), przy oddalaniu się od 13,8 m, a na `low` zawsze. Przed wejściem do gry trzeba to obniżyć.

## Co jest
- Karta i krój płaszcza (`coat.py`), dwie poły po pięć łańcuszków (`coatchains.py`), porównanie z tkaniną z Blendera (`coatsim.py`), karta ciała Kurosawy.
- Silnik: opcjonalne pole `loose` w opisie płachty. Siad na tyle płaszcza, poła na jednym uniesionym udzie, zakład i schodzenie się w rozcięciu, światło w zagięciu przy pasie. Płachta bez tego pola liczy się jak dotąd.
- Słabsze, brązowe światło brzegowe (0,08) i obrys 3 mm tylko na siatce wskazanej w pliku (`importedCoat` w `npr/presets.ts`, `npr/outline.ts`).
- Film ubrań: chód i bieg od tyłu i ze skosa.

## Pomiar na kadrach przyjętego filmu
Oba płaszcze, co dziesiąta klatka chodu, biegu, zwrotu i kucania:
- jasna szarość najwyżej 0,1 cm² (próg 40);
- najjaśniejszy ton 2,51 razy jaśniejszy od podstawowego w jednym ujęciu, w pozostałych do 2,48 (próg 2,5);
- najdłuższa przerwa obrysu rękawa 0,35 cm (próg 0,5), łącznie 0,0 %;
- szew z tyłu i brzeg rozcięcia w pliku różnią się o mniej niż 1 cm.

**Próg niespełniony co do litery:** czarna kreska przy pasie w kucaniu ma być do 1 cm. U mężczyzny z boku jest 0,5 cm, u kobiety w 20 z 84 klatek ponad 1 cm, najwięcej 2,5 cm, na przednim brzegu przy spodniach. Obraz został z tym przyjęty.

## Błąd znaleziony przy domykaniu
Przy 60 klatkach na sekundę lewa poła szła za prawą z obrazu pośredniego i w biegu ze zwrotem leżała do 13 mm inaczej niż przy 30. Poprawione. Film był nagrany przy 30 klatkach; tam położenie pół jest co do 0,1 mm takie samo przed poprawką i po niej. Narzędzia póz i kosztu ruszały poły osobno, bez zakładu; teraz jak gra.

## Świadomie zostaje
Poły sztywniejsze od wzoru w szybkim zwrocie, równe fałdy, linia rąbka w siadzie, rulonik w biegu.

## Sprawdzone
- Pliki ośmiu ciał w koszuli i spodniach oraz Moriego z fartuchem są bajt w bajt takie jak z `main`. `test_garments.py` i `test_chains.py`: zielone.
- Testy: `coat-flaps`, `coat-legs`, `coat-look`, nowy przypadek w `sheet-worn` (gra rusza poły jako parę) i `test_coat.py` (puszczany ręcznie, jak reszta testów budowy; w CI go nie ma).
- Mutacje na GitHubie: 110 ze 110 zgodnych (`docs/mutacje/adr0132-e3f-plaszcz.json`), w tym jedna równoważna: dziewięć przejść z łydki zamiast trzech daje ten sam obraz do 0,05 mm. Z progów automatycznych bez testu są `CALM`, `BOX` i `FPS`: dwa numery postaci i zegar narzędzi podglądu. Kod Pythona: 19 z 19 mutacji lokalnych pada.
- `pnpm gates`: 0 z 7 padło (pełne testy pakietów idą w CI).
- Niesprawdzone: pełna gra z płaszczem, telefon, koszt karty graficznej, zdjęcia po poprawce 60 klatek (porównane są położenia stawów, bez nowego filmu).

Schemat zapisu, złote hashe i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
