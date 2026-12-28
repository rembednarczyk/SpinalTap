# Dziennik prób: Mori

Każdy obieg to jeden wiersz: co zmieniono, co wyszło, dlaczego coś cofnięto albo zostawiono. Nowe obiegi dopisuje autor etapu na końcu tabeli. Wartości docelowe są w `karta.json`, a nie tutaj. Obrazy i skrypty prób: gałąź `proby/generator-22-12`, katalog `proby/gen22` (nie trafiają do main). Wiersze z 22.12 odtworzone 23.12 z raportów prób i obrazów obiegów, bo próby nie prowadziły dziennika.

## Głowa, 22.12 (`glowa2/`, własny rasteryzator, bez gry)
| Obieg | Zmiana | Wynik | Cofnięte albo zostaje, dlaczego |
|---|---|---|---|
| A1 | siatka `ganger.vrm` przesunięta na punkty rzeźby B | kanciasty cień, prześwity skóry we włosach, dziura przy karku | podział siatki i normalne z rzeźby, bo same przesunięcia nie dają czystego cienia |
| A2–A6 | podział (1072 → 4288 trójkątów), przyklejenie, normalne B | z daleka równa B, z bliska ząbki cienia przy nosie i rozmyte kreski przy oku | droga A jest zapasem: droższa o 25 % trójkątów i zależna od pliku dawcy |
| B1 | rzeźba z 17 przekrojów, okulary, moduł, kabel, porty | od razu starszy mężczyzna; plama światła pod nosem i na szyi, cień szyi poszarpany | bryła zostaje, przekroje bez zmian do B7 |
| B2 | nowe pierścienie ust | ciemny pas przez całą dolną część twarzy | cofnięte: prawdopodobnie trójkąty łączące dolną wargę z drugim brzegiem ust, headB.py wycina je dziś osobno |
| B3 | ściany ust wycięte osobno, większy kontrast pasm | czysta twarz, włosy z przodu dalej z karbowanym brzegiem | ściany ust zostają |
| B4 | długie luźne kosmyki nad czołem | wyglądają jak doklejone kolce | skrócone w B5: kosmyk ma wyrastać z pasma |
| B5 | krótsze kosmyki, ciemne plamy opadłych policzków | plamy przy ustach wyglądają jak dziury | plamy cofnięte, opadły policzek ma być bryłą i kreską |
| B6 | włosy bliżej czoła, plamy usunięte | grzywka gęsta i drobna, dalej czepiec | drobna grzywka cofnięta |
| B7 | dwa kosmyki, czystszy cień żuchwy, kreska opadłego policzka | wersja przyjęta jako kierunek | zostaje; wady niżej |

**Wady B7 do usunięcia w E3b** (raport próby i uwagi orkiestratora): karbowany czepiec z przodu i równe pasy z boku, małżowina jak płaski owal, kreskowanie na obu policzkach jak stempel, wiek 50–55 zamiast 60, szyja wygląda na długą, za gruba kreska powieki przy mrugnięciu, proste wnętrze ust, 4548 trójkątów okularów i wszczepu przy limicie 1200.

## Głowa na ciele i cieniowanie, 22.12 (`cien/`)
| Obieg | Zmiana | Wynik | Cofnięte albo zostaje, dlaczego |
|---|---|---|---|
| C1 | głowa B7 na szkielecie `ganger.vrm`, 14 materiałów, 2,7 MB | wczytuje się w podglądzie i w grze, animacje działają | sposób osadzenia zostaje; koszula powyżej 1,33 m i krawat wycięte, bo zakrywały szyję |
| C2 | sam preset świateł (dopełnienie 0,55 → 0,18) | mniej wybielenia, ale nocą twarz za ciemna (jasność twarzy Seki 85 → 41) | cofnięte: psuje noc |
| C3 | shader arkuszowy z mapą cienia twarzy | z bliska blisko wzoru; bez mapy Mori jest płaski i młodszy | mapa cienia zostaje w pliku głowy, shader ma własny ADR-0142 |

## Mechanika, 22.12 (`modyfikacje/`)
| Obieg | Zmiana | Wynik | Cofnięte albo zostaje, dlaczego |
|---|---|---|---|
| M1 | drobne gniazda, szew i złącze na głowie (354 trójkąty) | ocena niezależnego krytyka 3/10: naklejki; z 10 m 13 pikseli różnicy | cofnięte: osprzęt poniżej 25 mm nie jest modyfikacją rozpoznawczą |
| M2 | moduł w miejscu ucha, panel ok. 90 × 33 mm, złącze szyi | z 10 m 119 pikseli, widać go w rozmowie | moduł zostaje znakiem Moriego, ale z głowy B7; szczelina wokół panelu poszarpana, stąd kołnierz w regułach |

## Karta i rysunek, 23.12 (E3)
| Obieg | Zmiana | Wynik | Cofnięte albo zostaje, dlaczego |
|---|---|---|---|
| K1 | `views.svg` rysowany kodem z karty i szablonu ciała | postać czytelna, ale kosmyki na skroni wchodziły na czoło, a w nadgarstkach i kolanach były szpary | pasma tylko do 36 stopni od osi, części zachodzą na siebie |
| K2 | pasma z boku od wspólnego punktu | strzępy nad czołem w widoku z boku | pasma zaczynają się 0,3 cm za linią włosów |
| K3 | kabel do obu portów z zapasem na ruch głowy | próba miała 12,3 cm przy potrzebnych 14,5 i 16,2 cm (głowa na lewy bok o 27 stopni) | 15,6 i 16,6 cm w karcie, sprawdza `card.py` |
| K4 | pomiar kołnierza dzisiejszego `ganger.vrm` | koszula sięga z boków do y = 3,5 cm, porty leżą na −3,6 i −5,3 cm | zapisane w karcie: E3b musi uciąć kołnierz, inaczej portów nie widać |
| K5 | długość kabla liczona z klatek klipów gry (postój, terminal, rozmowa), a nie z obrotów wokół jednej osi | K3 zaniżyło ruch: przyjęło skręt 43 stopnie, a postój idleM4 skręca głowę o 78 i oddala porty na 15,72 i 17,29 cm; po skórze szyi do portu 2 jest 18,6 cm | długości z K3 cofnięte, w karcie 16,3 i 19,1 cm; w spoczynku pętla jest większa i nie dochodzi do kołnierza |
| K6 | okulary cofnięte z z = 11,35 na 10,15, wartość próby osobno | mostek leży na grzbiecie nosa, oprawka ma ok. 0,3 cm luzu od skrzydła | zostaje, pilnuje `card.py` |
| K7 | brzeg koszuli wznosi się łukiem od kołnierza do barku | uskok 17 mm przy x = ±100 mm zniknął | zostaje: sylwetka z E4 będzie z nią porównywana |
| K8 | barwa bazowa obudowy #ddd3bd → #8f8878, druga #c9bda4 → #7d7668 | karta miała obudowę o 15 L jaśniejszą od skóry przy regule „ciemniejsza o 12–15 L”; teraz różnica 12,8 | rozstrzygnięcie orkiestratora 23.12: zostaje wygląd z arkusza próby, gdzie moduł leżał po stronie cienia; kość słoniowa tylko na fartuchu |
| K9 | kula powiek (1,62, z 6,62) i gałka (1,78, z 6,31) jako osobne pola, cofnięcie gałki o 0,45 cm przy mrugnięciu | przód gałki z 8,24 na 8,09 cm, czyli 0,15 cm za powieką; przy kącikach zostaje 0,02 cm | zostaje: z jedną kulą gałka leżałaby na powierzchni powieki i migotała |
| K10 | wysokość z włosami 23,9 → 23,6 cm, wartość próby osobno; na liście klipów kabla obrót w miejscu | turnLeft oddala porty na 14,02 i 15,73 cm, mniej niż idleM4 | długości kabla bez zmian |
| K11 | profile pierścieni, gniazda, śruby i dławik z kodu próby do karty | kabel z K5 skręcał do przodu wewnątrz dławika i przebijał jego ściankę (0,31 cm od osi przy luzie 0,13); dioda i gniazdo policzkowe próby wisiały 0,06 i 0,04 cm nad podłożem | przebieg z K5 zmieniony: najpierw prosto w dół (16,31 i 19,10 cm), dioda i gniazda osadzone; pilnuje `card.py` |

## Głowa w generatorze, 23.12 (E3b)
| Obieg | Zmiana | Wynik | Cofnięte albo zostaje, dlaczego |
|---|---|---|---|
| G1 | głowa z karty na ciele `ganger.vrm`, trzy fryzury z pasm o różnej szerokości nad ciemną czapką | czoło rysują końce pasm i kreski w teksturze, czepiec zniknął | zostaje |
| G2 | koszula ścięta stożkiem wokół szyi, nowy kołnierz z podszewką | porty odsłonięte, brzeg zamknięty | zostaje; na karku skóra przebijała, więc szyja zwęża się pod kołnierzem |
| G3 | przekroje karty za kątem żuchwy rozsunięte o co najmniej 0,45 cm | zniknął czarny ślad za żuchwą: przekroje mijały się i siatka się zawijała | zostaje |
| G4 | ciało i włosy w jednym buforze wierzchołków | fartuch miał rozmiar plakietki, teraz sięga ud jak dziś | zostaje: silnik mierzy postać buforem koszuli |
| G5 | skóra tułowia wraca pod koszulę, znika tylko szyja i barki | bez niej koszula „wchodziła” w skórę na 38–51 mm w siadzie i kucaniu; teraz raport jak dziś | zostaje |
| G6 | wariant B: tony bliskie czapce, pasma na przodzie czubka tylko w teksturze, smugi po kącie czaszki | zniknęły jasne łaty i brązowe łuki | zostaje |
| G7 | fryzura A niższa o 0,4 cm | czubek 23,7 cm wobec 23,6 cm z karty (było 24,1) | zostaje |
| G8 | kabel policzony w klatkach klipów z karty, bez łańcucha `J_Sec_*` | rozciąga się najwyżej o 33 % (idleM5, klatka 18), w skórę wchodzi do 0,10 cm, w kołnierz wcale | zostaje do E5; limit karty to 0,3 cm |
| G9 | kalibracja barw: pasy szarości 40–200 zmierzone w podglądzie w świetle i w cieniu | shader i gradacja gry działają jak gamma ok. 2,1 z lekko niebieskim światłem, stąd pomarańczowa skóra i czarny moduł przy dobrych barwach karty | karta trzyma barwy widziane, `paint.film()` przelicza je na barwy pliku |
| G10 | luźna płytka za wargami zastąpiona zamkniętym workiem od krawędzi warg (`openings.py`), w siatce skóry | przy ustach otwartych (a, i, u, e, o) i widoku do 75 stopni z boku, 25 z góry i z dołu tło nie prześwituje; pilnuje test promieniami | zostaje; pierwsze normalne worka świeciły na różowo w świetle krawędziowym, więc patrzą do przodu, a trójkąty są zwrócone do wnętrza otwartych ust |
| G11 | ścianka od brzegu powieki do gałki, gałka węższa (połowa szerokości 1,36 cm) | tło znikło z kącika oka; gałka leży za skórą od 0,015 cm (oczy otwarte) do 0,43 cm (zamknięte), wcześniej przebijała skórę przy skroni o 0,004 cm | zostaje; położenie i promień gałki bez zmian |
| G12 | powieki schodzą się na 0,55 wysokości dolnej, fałd ruszany o 55 % | mrugnięcie to cienka linia, było grubą skośną kreską | zostaje |
| G13 | jedna mapa rysunku na cały czepiec zamiast kafli, linia włosów w alfie i nieregularna, pasma w dwóch tonach | zniknęły prosta krawędź na skroni, białe pióra z tyłu i prążki w B | zostaje; za uchem krawędź tworzą pasma siatki, bo tekstura jest tam za rzadka na pojedyncze włosy |
| G14 | kołnierz leżący z rogami i stójką na karku, kołnierz pod kablem krótszy, podszewka zachodzi 0,6 cm pod kamizelkę | czytelna koszula zamiast podkoszulka, porty odsłonięte, bez szczelin na barkach | zostaje; ścianki ust w osobnej siatce podgląd liczył jako skórę wchodzącą w nią na 50–117 mm, stąd jedna siatka |
| G15 | oprawka 0,085 i zausznik 0,12 cm promienia, brwi siwe i prawa niżej | okulary nie rozpadają się na kreski w rozmowie | zostaje |
| G16 | pomiar kabla: na wspólnej krawędzi o stronie decydują wszystkie trójkąty razem | podwinięty brzeg kołnierza dawał fałszywe 1,3 cm w kołnierzu przy kablu nad nim | poprawiony `cableplay.py`, test z podwiniętym brzegiem |
| G17 | kołnierz i karczek od nowa (`collar.py`): karczek zaczyna się na samych punktach cięcia koszuli i wchodzi w szyję, kołnierz to jedna fałda z podwiniętym brzegiem, napięta nad koszulą | zniknęła szczelina przy uchu ze skórą, biała szczelina przy module, zęby przy szyi i kolec na barku; promienie z 18 stron i trzech wysokości nie trafiają w szparę | zostaje; w G14 podszewka była osobną siatką ułożoną na oko pod kamizelką i na barkach się rozchodziła |
| G18 | fałda przy uchu na −2,7 zamiast −6,75 cm, kark na −0,2, pod portami bez zmian; barki niżej o 1,9 cm (lewy) i 2,7 cm (prawy) | ramiona opadają od kołnierza, szyja jest krótsza w widoku z przodu, oba porty odsłonięte | zostaje; w G14 barki rosły na zewnątrz od kołnierza i wyglądały jak ochraniacze |
| G19 | odstęp kołnierza od szyi policzony z klatek klipów | przy uchu i na karku 0,6–1,5 cm; w najgorszej klatce (idleM3) szyja ma do fałdy jeszcze 0,15 cm | zostaje; ciaśniejszy przebija szyja, luźniejszy wygląda na za duży |
| G20 | bokobrody z pełnych kosmyków zamiast pojedynczych włosów, okrągły płatek ucha (19 punktów obrysu), przeszycie na kołnierzu, płytsze normalne gałki | zniknęły oderwane kwadraciki tekstury przy uchu; przeszycie rysuje brzeg kołnierza | zostaje; jasny pasek światła krawędziowego na powiece przy nosie od 60 stopni jest nadal, bo leży na skórze |
| G21 | brzeg karczku idzie za skórą szyi (jej wagi), stopa stójki leży na karczku, podwinięty brzeg kończy się nad koszulą | raport podglądu: skóra twarzy w koszuli w 3 pozach na 6,8–7,2 mm przed poprawką, po niej 0 w tych pozach; w porównaniu z dzisiejszym Morim 15 wad do 16 i żadnej w głowie; w jednym przebiegu podglądu, w pozie „stoi”, 6 punktów skóry za portami zeszło 15 mm pod karczek, z ośmiu stron niewidoczne | zostaje; zagłębienie leży pod materiałem, a cofnięcie karczku odsłoniłoby szyję pod portami |
| G22 | bez 6 pustych trójkątów na końcach podwiniętego brzegu kołnierza i bez punktów, których nie używa żaden trójkąt; testy wag ubrania i ruchu kołnierza | wygląd bez zmian: rogi pozostałych trójkątów takie same co do bajta; A 19 649 trójkątów, plik 3,34 MiB; dolny brzeg kołnierza rusza się w klipach najwyżej o 0,51 cm (idleM4) | zostaje; punkty bez trójkąta miały zerową normalną, a glTF wymaga jednostkowej |
| G23 | liczby kabla po zmianie klipów postoju mężczyzn (G-2035): idleM, idleM4 i idleM5 to teraz inne pliki, bez skrętu głowy o 78 stopni | najdalej sięga klip terminala (tablet, klatka 174): port 1 na 14,24, port 2 na 15,95 cm, potem turnLeft (14,02 i 15,73); wcześniej idleM4 (15,72 i 17,29) | długość kabla i głowa bez zmian, zapas urósł z 0,6 do 2,1 cm (port 1) i z 0,5 do 1,9 cm (port 2, z owinięciem); w klipach rozciąga się najwyżej o 22 % (talkAnnoyed, było 33 %) i nie wchodzi ani w skórę, ani w kołnierz |

## Całe ciało, 27.12 (E4, `garmentbuild.py --cale`)
| Obieg | Zmiana | Wynik | Cofnięte albo zostaje, dlaczego |
|---|---|---|---|
| C1 | dolne rzędy szyi zszyte z otworem skóry barków, dłonie w rozmiarze ze wzrostu, but z czterech elementów, plik bez danych dawcy | 19 443 trójkąty, skóra przebijała koszulę w pozach o 0,62 cm, na gardle białe smugi | szew zostaje, reszta poprawiona w C2 |
| C2 | rzędy szyi najpierw w dół przez karczek, potem do barków, pas bez części nad stawem ramienia, gardło oświetlone jak okrągła szyja | skóra nad koszulą 0 cm, smugi zniknęły | zostaje |
| C3 | podeszwa 2 cm niżej względem kostki, obcas 25 mm na 32 % długości, nosek niższy o 9 mm, but węższy o 7 mm, gumka jaśniejsza | but tonął w podłodze w siadzie na 2,61 cm, teraz 1,02; prawy i lewy but już się nie przecinają (10 punktów miało wagi drugiej nogi) | zostaje |
| C4 | dłoń węższa (×1,165 na ×1,111), nadgarstek ×0,978, śródręcze 4 mm od strony kciuka | nasada palca wskazującego wychodziła przez telefon w 114 ze 114 klatek, teraz tak jak na ciele dawcy | zostaje |
| C5 | podbicie buta smuklejsze pod nogawką | but wchodził w brzeg nogawki na 16,6 mm, teraz 7,1; całość 19 339 trójkątów | zostaje, obraz przyjęty 27.12; plik czeka na E6 i E7 |
