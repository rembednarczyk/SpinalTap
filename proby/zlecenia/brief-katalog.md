# Katalog modyfikacji ciała do generatora postaci (ADR-0132, rozszerzone E9): projekt
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. To etap projektu: czytasz i piszesz, bez Blendera, bez przeglądarki, bez testów (maszyna jest pełna). Kod gry i rejestr bez zmian. Wyniki w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/katalog/.
Polecenie użytkownika (22.12): „chciałbym też, abyśmy w generatorze postaci stworzyli znacznie więcej modyfikacji - pojedyncze elementy jak i całe/częściowe protezy kończyn [...] urozmaici generowanie mieszkańców zgodnie ze stopniem zamożności”.
## Źródła
- Repo (tylko odczyt): /home/user/SpinalTap. ADR: docs/adr/0132-generator-postaci-z-szesciu-widokow.md (Modyfikacje pierwszych ośmiu, Zamożność a wszczepy, Stroje, Wartości), 0142 (cieniowanie arkuszowe), 0076 i 0041 (modele i tłum), 0086 (ubrania). Kod: tools/blender/characters, packages/core/src/cyberware, engine renderer/crowd-*, loadout.ts, model-variant.ts.
- Próby: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/poziomy (jedna ręka w 4 poziomach: projekt.md, raport.md, parametry.py, proteza.py, arkusz-5..10.png), /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/modyfikacje (ucho z portami, ręka, kręgosłup: raport.md, czesci.py, arkusze v2), /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/STYL.md i WSPOLNE.md. Obejrzyj arkusze.
## Ustalone
- Styl: kinowe anime z lat 90., technika widoczna na ciele. Grafiki użytkownika to tylko inspiracja; żadnej istniejącej postaci, marki ani projektu nie odtwarzamy.
- Poziomy: 1 z odzysku, 2 seryjny, 3 służbowy, 4 na miarę (kolor skóry ze złotą opaską, porcelana ze złotem dla nielicznych). Brak wszczepu też jest wyborem.
- Reguły konstrukcji z ADR obowiązują. Wnioski z prób: poziom ma być parametrem, bez warunków na jego numer; siłowniki muszą coś pchać; osłony nie wchodzą w siebie przy zgięciu; ręka przy ciele nie wchodzi w tułów.
- Dorośli. Dzieci bez wszczepów (ciało rośnie), najwyżej sprzęt noszony. Bez elementów seksualizujących, bez gore, bez kpiny z niepełnosprawności: proteza to zwyczajna część życia w tym mieście.
- Limity: postać nazwana 20 000 trójkątów, z całą ręką 24 000; ręka do 4000; do 5 materiałów, wspólny atlas. Czytelność: 8 mm z 3 m, 26 mm z 10 m.
- Zapis i złoty hash bez zmian; wygląd tłumu ze strumienia losowego obok crowd-look.

## Nowa decyzja użytkownika (22.12), nadrzędna
„Zakładamy, że wszystkie modele mieszkańców nie będą uproszczone, tylko będą wychodziły z tego generatora”.
- Figury tłumu z 11 brył (crowd-puppet.ts, crowd-views.ts) znikają; zdania w ADR o prostych figurach i kolorze kończyny w crowd-look są nieaktualne, tak samo próg 15–20 m i limit 8 i 4 modeli z ADR-0076 etap 6.
- Każdy mieszkaniec ma twarz, ciało, ubranie i modyfikacje z generatora. Z daleka ta sama osoba może mieć mniej trójkątów i kości, wypieczonych przez generator, tylko gdy różnicy nie widać w pikselach. Nie wolno zastąpić jej inną figurą ani zgubić dużej modyfikacji.
- Dzisiejsze liczby: do 12 mieszkańców na kafel na high (ok. 40 naraz), 8 medium, 4 low (telefon, cel 30 kl./s); rysowanie do 60 m; tekstury postaci do 300 MiB na komputerze i 100 MiB na telefonie; dziś cały tłum to jedna siatka i jedno wywołanie na przebieg. Liczby mieszkańców nie zmniejszaj bez zapisania tego jako pytania do użytkownika.
- Kod prób jest w generatorze częściowo; katalogi pomiar i protezy-pomiar w gen22/katalog pochodzą z przerwanego przebiegu, wolno z nich skorzystać po sprawdzeniu.

## Wolność twórcza (użytkownik, 22.12)
„Posłużmy się trikami, które stosują takie gry jak cyberpunk 2077 aby to dowieźć - daje Ci wolność twórczą”.
- Wolno użyć każdej techniki, której gracz nie zauważy w ruchu. Kandydaci do oceny, nie lista obowiązkowa:
  - osoba składana z modułów na wspólnym szkielecie (głowa, włosy, ciało, warstwy ubrań, modyfikacje), scalona do jednej siatki i jednego materiału ze wspólnego atlasu, z kolorami z palety w wierzchołkach albo małej teksturze;
  - kilka wersji odległości z tej samej osoby, najdalej wypieczony obraz (impostor) tej osoby z kilku stron;
  - animacja z tekstury i instancje; rzadsze klatki daleko i poza środkiem kadru; wspólne fazy kroku z przesunięciem; mimika, palce, sprężyny i fizyka tylko blisko;
  - uproszczony cień i kontur daleko; niewidoczne z powodu budynków w ogóle nieliczone;
  - reżyseria: bogatsze osoby przy trasie gracza i w środku kadru, powtórki tej samej głowy albo stroju nigdy obok siebie, wymiana ludzi tylko poza wzrokiem, dogrywanie wyglądu z wyprzedzeniem, pula stałych „twarzy dzielnicy”.
- Test wygranej: ktoś ogląda film z przejścia ulicą i nie potrafi wskazać momentu zmiany wersji ani dwóch takich samych osób w kadrze.
- Technika przypisana konkretnej grze musi mieć publiczne źródło; bez źródła opisz ją jako ogólną. Cudzych plików, modeli i projektów nie używamy.
