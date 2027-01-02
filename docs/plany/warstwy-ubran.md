# Ubrania warstwami, miejsca w ekwipunku i bielizna Seki (31.12)

Plan do ADR-0132, etapy E14a–E14j. **Polecenie użytkownika (31.12):** „Dorzuć do planu generatora postaci: ubrania na postaci są warstwami/zajmują sloty. Bez ubrań Seki jest w bieliźnie. W załączniku referencje bielizny. Prawdopodobnie potrzebne będzie zwiększenie ilości slotów na ubrania w inventory. Oddzielnym etapem może być dorysowanie brakujących części ubrania ze stroju Seki itd. Rozejrzyj się jak ten problem jest rozwiązywany w gamedevie i dopasuj do tego plan”.

Zmienia decyzję z 23.12 „zostaw na razie trzy miejsca w ekwipunku”. Arkusze wzoru leżą poza repozytorium, tak jak wzór z 29.12.

## Stan dziś
- Miejsca są trzy: głowa, tors, nogi (`GarmentSlot`), 11 ubrań w katalogu. Kurtka i kamizelka zajmują to samo miejsce, wizjer i kask też. Bluzki i butów nie da się zmienić.
- Ubranie z ekwipunku zmienia kolor materiału, dokłada sztywną bryłę albo zakłada plik (`garment-dresser`, ADR-0086). Zdjęcie kurtki nie odsłania bluzki.
- Generator buduje strój z osobnych siatek w kolejności od skóry (E3e), ale powierzchnie niewidoczne pod spodem wycina na stałe. Pod kurtką może więc brakować pleców bluzki.

## Jak robią to inne gry
| Problem | Rozwiązanie w grach | Co bierzemy | Różnica u nas |
|---|---|---|---|
| ile miejsc | Cyberpunk 2077 ma sześć miejsc na części ubioru: głowa, twarz, tors wewnętrzny i zewnętrzny, nogi, stopy; do tego całe stroje. Dodatek graczy Equipment-EX ma ich ponad 30, z osobną warstwą pod koszulką, środkową i na kamizelki ([lista](https://github.com/psiberx/cp2077-equipment-ex)) | sześć miejsc i siódme na kamizelkę | bez biżuterii i osobnych stron ciała: na telefonie lista ma się zmieścić bez przewijania |
| spodnie w butach, koszula pod kurtką | „garment support” w Cyberpunku: każda część ma liczbę porządkową, a siatka zapisany kształt „wciśnięty”; wyższa warstwa wciska niższą ([opis](https://wiki.redmodding.org/cyberpunk-2077-modding/for-mod-creators-theory/3d-modelling/garment-support-how-does-it-work)) | porządek warstw w karcie i jeden kształt „wciśnięty” w pliku ubrania | kształt liczy generator z luzów w karcie, a nie grafik ręcznie |
| ciało przebija przez ubranie | ukrywanie zakrytych części ciała: maski fragmentów siatki w Cyberpunku, węzły Remove Mesh Blocks i Clip with Mesh w Mutable do Unreal Engine ([opis](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/CustomizableObjectNodeModifierRemoveMeshBlocks)) | ciało i każde ubranie podzielone na strefy; ubranie mówi, które zakrywa | pocięcie na segmenty z osobnymi siatkami daje widoczne szwy, więc siatka jest jedna, a strefy to zakresy jej trójkątów |
| koszt wielu siatek | trzy drogi w Unreal: wspólna poza, kopia pozy i scalanie siatek; scalona siatka jest najtańsza w rysowaniu ([dokumentacja](https://dev.epicgames.com/documentation/en-us/unreal-engine/working-with-modular-characters-in-unreal-engine)) | po każdej zmianie ubrania strój scalany raz w jedną siatkę | liczba wywołań rysowania zostaje dzisiejsza |
| pancerz a wygląd | Cyberpunk od 2.0 przeniósł pancerz do wszczepów, a wygląd wybiera się w szafie ([opis zmian](https://www.cyberpunk.net/en/news/49060/update-2-0)) | szafa z zapisanym wyglądem jako późny, osobny etap | pancerz zostaje w ubraniach, bo stoją na nim poziomy i cechy z ADR-0059 |

## Propozycja
### Siedem miejsc
| Miejsce | Warstwa | Przykłady | Chroni |
|---|---|---|---|
| głowa | 60 | kask, czapka | głowę |
| twarz | 50 | wizjer, okulary, maska | głowę |
| tors, spód | 10 | bluzka, koszula | tors i ręce, mało |
| kamizelka | 30 | kamizelka z płytami | tors |
| tors, wierzch | 40 | kurtka, płaszcz | tors i ręce |
| nogi | 20 | spodnie, spódnica, ochraniacze kolan z nimi | nogi |
| stopy | 25 | buty | nogi, mało |

- Kurtka leży na kamizelce albo pod nią: decyduje karta kamizelki, bo w stroju „Ostatni kurs” kamizelka jest na wierzchu.
- Rękawice czekają: nowe ręce ze wszczepu (E12) i rękawica konkurują o to samo miejsce.
- Limit pancerza strefy (8) zostaje. Dzisiejsze wartości dzielą się między warstwy tak, żeby ten sam strój chronił jak przed zmianą.

### Bielizna jako warstwa podstawowa
- Należy do ciała, jest zawsze i nie jest przedmiotem: nie ma jej w ekwipunku i nie da się jej zdjąć.
- Krój według arkusza: granatowy stanik z czarną taśmą pod spodem, śliwkowo-granatowe figi z czarnym pasem. Krój, wycięcia i zabudowanie dokładnie jak na wzorze (użytkownik, 31.12), materiał matowy i kryjący.
- Zwykła postawa i zwykłe kamery, w podglądzie i w mieście: bez osobnych ujęć, póz i animacji. Tkanki miękkie nie dostają większego ruchu niż pod ubraniem.
- Dotyczy tylko Seki (27 lat). Mieszkańcy mają stały strój bez rozbierania. Dzieci nie mają takiego stanu w plikach ani w kodzie, pilnuje tego test.

### Komentarze przechodniów
- Gdy Seki idzie w samej bieliźnie, przechodzień do 8 m od niej rzuca czasem jedno zdanie w napisie i idzie dalej. Najwyżej jeden komentarz na 20 s w całej okolicy i bez powtórki tego samego w ciągu kilku minut (liczby do sprawdzenia w grze).
- Droga jak dla okrzyków gangsterów (`WorldReaction`, klucze `world.bark.*`): sama prezentacja, bez wpływu na zachowanie, zapis i złoty hash.
- Ton: zdziwienie, żart, troska o pogodę, obojętność miasta, które widziało już wszystko. Bez uwag o ciele, zaczepek i podtekstów. Mówią tylko dorośli.
- 12–16 zdań po polsku i angielsku, osobne na deszcz i noc. Teksty idą do użytkownika przed wejściem do gry.

### Rysowanie
1. Ciało i każde ubranie mają te same strefy (ok. 24: szyja, klatka, plecy, brzuch, biodra, ramię, przedramię, udo, łydka, stopa itd., lewa i prawa osobno).
2. Założenie stroju: od najwyższej warstwy w dół zbierane są strefy zakryte w całości, a niższe warstwy tracą w nich trójkąty. Zostaje zakładka 2 cm pod brzegiem, żeby w ruchu nie było dziury.
3. Warstwa częściowo zakryta bierze kształt „wciśnięty” w strefach pod wyższą.
4. Wynik jest scalany w jedną siatkę na stary atlas. Liczone raz przy zmianie, poza klatką rozgrywki.

### Kabury i paski
**Użytkownik (31.12):** „Broń na ciele niech dostaje kabury i paski - może przy okazji wykorzystamy je na już ubranych modelach”.
- **Dziś** broń wisi w powietrzu: `loadout.ts` ma tylko niewidoczne punkty zaczepienia na prawym biodrze, lewym biodrze i skośnie na plecach. Kabury, pasa ani paska nie rysuje.
- **Zestaw części:** pas biodrowy z kaburą pistoletu, pętla na pałkę, pasek przez pierś z pochwą na ostrze, pas nośny broni długiej, opaska udowa jako wariant bez spodni.
- **Osobna warstwa** (70, nad ubraniem), wspólna dla wszystkich: dopasowuje się do warstwy pod spodem, więc ten sam pas leży na spodniach i na gołym biodrze.
- **Kiedy widać:** gdy postać ma daną broń, także gdy trzyma ją w ręce (pusta kabura). Nie jest przedmiotem, nie zajmuje miejsca w ekwipunku i nie chroni.
- **Kto nosi:** Seki, policja, Tessen, Hebi i inni uzbrojeni, w krojach frakcji: służbowy, uliczny, taktyczny. Kolory z materiałów postaci.
- Paski są scalane z siatką stroju, więc nie dokładają wywołań rysowania. Pas skrosowany „Ostatniego kursu” zostaje i może trzymać pochwę ostrza.

### Brakujące części stroju
Najpierw spis ze skryptów Seki, potem dorysowanie. Spodziewane braki: plecy, boki i rękawy bluzki pod kurtką i kamizelką, podszewka i przód rozpiętej kurtki, pas spodni pod bluzką, cholewki butów pod nogawką, tył kamizelki, całe stopy.

## Etapy
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Przyjęte, gdy |
|---|---|---|---|---|
| E14a (zrobione 02.01, #2274, arkusz przyjęty) | ciało Seki bez dziur, ze stopami i bielizną jako warstwą podstawową; arkusz dla użytkownika | M | E8s w grze | arkusz przyjęty przez użytkownika; test: żadna postać poza dorosłą Seki nie ma tej warstwy |
| E14i | kabury i paski na broń na dzisiejszych, ubranych modelach: Seki, policja, gangi; zdjęcia przed i po. Drugi, mały krok po E14c: te same paski na ciele bez ubrania | M | E8s w grze | na zdjęciach żadna schowana broń nie wisi w powietrzu; przebicie najwyżej 2 mm w chodzie, biegu, kucaniu i siadzie; liczba wywołań rysowania bez zmian; dobycie i schowanie broni trafia w kaburę |
| E14j | dłoń sięga po broń: ruch dobycia i schowania z klipów `Rifle Put Away`, `Drawing Gun` i `Pro Melee Axe Pack` (użytkownik dograł klipy 01.01), koniec drogi dłoni liczony do kabury, pętli albo paska; czas 0,4 s bez zmian | M | E14i | w chwili zmiany miejsca broni dłoń najwyżej 4 cm od chwytu, broń nie przeskakuje między klatkami; film przyjęty przez użytkownika przed wejściem do gry |
| E14b | spis i dorysowanie brakujących części stroju „Ostatni kurs” | L | E14a | każda część osobno na ciele nie ma dziury z żadnej strony; w pełnym stroju obraz bez różnic wobec dzisiejszego |
| E14c | strefy, zakrywanie, kształt „wciśnięty” i scalanie w grze | L | E14b | wszystkie zestawienia części w chodzie, biegu, kucaniu i siadzie: przebicie najwyżej 2 mm, zero dziur; tyle samo wywołań rysowania i trójkątów co dziś w pełnym stroju |
| E14d | siedem miejsc w `core`, podział pancerza, zapis w wersji 71 z migracją | M | nic, scalany razem z E14e | stary zapis: ten sam strój, ten sam pancerz w każdej strefie; bluzka i buty dołożone, żeby nikt nie został bez nich |
| E14e | ekran ekwipunku na siedem miejsc, zdejmowanie i zakładanie widoczne na podglądzie; dotyk, pad, klawiatura | M | E14c, E14d | mieści się na telefonie 640 × 360 bez przewijania; pusty slot da się wybrać i pokazuje pasujące rzeczy z plecaka |
| E14h | komentarze przechodniów na Seki w samej bieliźnie, PL i EN | S | E14e | teksty przyjęte przez użytkownika; test: odstęp, zasięg, tylko dorośli, żadnej zmiany w zachowaniu przechodniów i policji |
| E14f | 11 ubrań katalogu w nowych warstwach | M na partię | E10, E14c | jak E14c, razem z E11 |
| E14g | szafa w kapsule przy Jezuickiej: zapisany wygląd niezależny od pancerza | M | E14e, kapsuła | wygląd nie zmienia pancerza ani przebrań (ADR-0033) |

E10 i E11 budują ubrania od razu w strefach i warstwach z tego planu. E12 (wszczepy) korzysta z tych samych stref na wycięcia.

## Pomiar E14a (02.01)
- **Krój z tyłu (użytkownik, 02.01, po przyjęciu arkusza):** dolna część bielizny z tyłu jest wycięta wyżej, tak jak na wzorze: brzeg idzie skosem od kroku do biodra (`LEG_BACK` w `baselayer.py`), 10 cm od środka kończy się na 0,867 m zamiast 0,818 m. Przód, pasek na biodrze i kolory bez zmian.
- **Plik:** `seki.vrm` 1,98 → 2,84 MB, wariant KTX2 2,73 → 3,60 MB. Tekstury w karcie bez zmian (8 MiB w KTX2, 32 MiB bez), bo skóra i kolory warstwy leżą w wolnych miejscach dwóch dawnych obrazów. Na ekranie tyle samo trójkątów i wywołań: siatki ciała nie używa żaden węzeł.
- **Warstwa a ciało:** to jedna powierzchnia, trójkąt jest albo skórą, albo materiałem, a wspólny brzeg wisi na tych samych kościach. Przebicie jest więc niemożliwe, rozejście brzegu w pozach 0 mm. Długość brzegów zmienia się o najwyżej 0,5 %, pojedyncza krawędź w siadzie do 2,3 razy.
- **Ciało a dzisiejszy strój, dla E14c:** udział miejsc zakrytych w spoczynku, które wychodzą ponad 1 mm za powierzchnię stroju, i największe wyjście. Liczone do najbliższego miejsca ubrania, więc pod pachą, gdzie rękaw dotyka tułowia, wynik jest górną granicą. To nie jest usterka gry: ciała pod ubraniem dziś nie widać.

| Poza | kurtka | spodnie |
|---|---|---|
| stoi | 6,8 %, do 28 mm | 1,5 %, do 6 mm |
| chód 1,4 m/s | 7,9 %, do 28 mm | 1,6 %, do 13 mm |
| bieg 7,5 m/s | 8,6 %, do 29 mm | 5,5 %, do 24 mm |
| kucanie | 8,4 %, do 27 mm | 20,9 %, do 26 mm |
| kucanie w ruchu | 7,8 %, do 28 mm | 13,4 %, do 26 mm |
| siad | 10,7 %, do 28 mm | 25,9 %, do 27 mm |

Ponad 10 mm wychodzą: w kurtce pacha z rękawem i tors, w spodniach biodra i kolana. Te strefy E14c ukrywa pod ubraniem w pierwszej kolejności.

## Rysunek ciała E14a2 (02.01)
- **Skąd kształt:** tablice w `bodylines.py` mówią, gdzie arkusz wzoru ma płat cienia, linię i cieplejsze miejsce. Rysunek idzie do dwóch obrazów o jednym układzie: kolor i mapa cienia. Płat ma w mapie poziom 255 i własny kolor, więc jeden ton z każdej strony światła. Brzegi cienia na nogach i rękach trzyma tablica `PINS`.
- **Plik:** `seki.vrm` 4,06 → 4,39 MB, wariant KTX2 4,83 → 5,25 MB. Gdy gra zacznie rysować ciało (E14c), karta dostanie kolor (4 MiB w KTX2, 16 MiB bez) i mapę cienia, która zostaje w PNG (4 MiB): `pnpm wypiek:ktx2` pakuje tylko kolor.
- **Ubrana Seki:** siatki twarzy, ciała i włosów, które gra rysuje, są bajt w bajt takie jak przed zmianą, a w ich obrazach żaden używany piksel się nie różni.
- **Zostaje:** brzuch i talia z boku różnią się od wzoru, bo wzór stoi w innej postawie; wycięcie i kolor warstwy; duże płytki wszczepów na plecach; rwący się obrys (G-2402, shader). Przedramiona i dłonie, które gra rysuje dziś, mają dawny wygląd; próba z tym samym rysunkiem to `build.py --dlonie`.

## Spis części i pomiar E14b (02.01)
Skrypty: `tools/blender/characters/seki/wardrobe.py` (części) i `sewing.py` (cięcie, brzegi, szwy). Każda część to osobna siatka w `seki.vrm` (`Bluzka.baked`, `Spodnie.baked`, `Buty.baked`, `Kurtka.baked`) z polami `czesc`, `kolejnosc` i `strefy`. Nie używa ich żaden węzeł, więc gra ich nie rysuje.

| Część | Kolejność | Z czego dziś | Czego brakowało, dorysowane |
|---|---|---|---|
| bluzka | 10 | trójkąt pod szyją (187 trójkątów) | plecy, boki, krótkie rękawy, dół do 89 cm, brzegi 3 mm, lamówka 11 mm przy szyi, szwy i fałdy przy pasie |
| spodnie | 20 | spodnie z naszytą kieszenią, kieszeń lewego uda, ochraniacze kolan z paskami | pas na 96,5 cm w równej odległości od ciała, z brzegiem 3 mm i szwem, nogawki od 23 do 15 cm, zwężone na 48 mm z trzema fałdami nad podwinięciem, krok do 28 mm niżej, bo ciało jest tam niżej niż materiał |
| buty | 25 | cholewka, ściągacz, podeszwa z bieżnikiem | brzeg i wnętrze cholewki, ściągacz szerszy u góry do 23 mm z tyłu i od zewnątrz, bo łydka jest tam szersza niż but, i równy na całej wysokości; cholewka pod nim rozchyla się do 6 mm |
| kurtka | 40 | kurtka, wyłogi, kołnierz, zamek, naramiennik, znak na plecach | wnętrze i grubość 3 mm przy szyi, dole i mankietach, dół z tyłu do 8,5 mm bliżej ciała |

- Kamizelki (30) w tym stroju nie ma. Pas z klamrą i końcówką zostaje warstwą 70. Dwa stare rękawy, które leżą w rękawach kurtki, do części nie weszły.
- **Plik:** 2,84 → 4,06 MB, KTX2 3,60 → 4,83 MB. Dawne siatki i obrazy są bajt w bajt te same, nowego obrazu nie ma.
- **Ile niższa warstwa wychodzi przez wyższą**, udział miejsc ponad 1 mm i największe wyjście. Liczone do najbliższego miejsca materiału, więc pod pachą, w kroku i w bucie wynik jest górną granicą. Naprawa w ruchu należy do E14c.

| Para | spoczynek | chód | bieg | kucanie | siad |
|---|---|---|---|---|---|
| ciało, bluzka | 0,0 %, 0 mm | 2,6 %, 20 mm | 2,8 %, 21 mm | 2,7 %, 17 mm | 2,4 %, 18 mm |
| ciało, spodnie | 3,1 %, 27 mm | 3,3 %, 32 mm | 6,1 %, 34 mm | 15,8 %, 24 mm | 19,1 %, 35 mm |
| ciało, kurtka | 1,5 %, 21 mm | 7,5 %, 24 mm | 7,4 %, 24 mm | 7,0 %, 23 mm | 7,9 %, 26 mm |
| bluzka, spodnie | 51,6 %, 7 mm | 55,5 %, 11 mm | 60,3 %, 15 mm | 69,0 %, 17 mm | 72,3 %, 17 mm |
| bluzka, kurtka | 13,3 %, 20 mm | 22,6 %, 22 mm | 21,8 %, 22 mm | 21,0 %, 20 mm | 21,7 %, 24 mm |
| spodnie, buty | 17,4 %, 16 mm | 17,4 %, 16 mm | 17,4 %, 16 mm | 17,4 %, 16 mm | 18,2 %, 14 mm |

Liczone tam, gdzie w spoczynku wyższa warstwa leży do 3 cm od niższej. Bluzka wpuszczona w spodnie i nogawka w bucie potrzebują kształtu „wciśnięty” z E14c: osobno mają leżeć luźno.

## Ryzyka
- **Pamięć:** pełne ciało i pełne ubrania to więcej trójkątów w pliku niż na ekranie. Limit 300 MiB modeli jest prawie pełny (281,6), więc E14a mierzy przyrost przed budową reszty.
- **Przebrania (ADR-0033)** czytają ubranie na torsie: po podziale liczy się warstwa wierzchnia, którą widać.
- **Fabuła:** Seki może wejść w scenę w bieliźnie. Sceny i rozmowy zostają bez zmian i nie wspominają o stroju; E14e sprawdza, czy któraś nie opisuje ubrania, którego nie ma na sobie.
- **Kabury i ruch:** pas z kaburą nie może przebijać spodni ani wisieć nad gołym biodrem. Te same warstwy i luzy co ubrania, pomiar w chodzie, biegu, kucaniu i siadzie.

## Decyzje użytkownika (31.12)
„Tak, siedem miejsc, a bielizna taka jak na referencjach bez dodatkowych zabudowań - w mieście można paradować w samej bieliźnie, przechodnie nie reagują poza rzucaniem komentarzy”.
- Siedem miejsc jak w tabeli wyżej.
- Krój bielizny dokładnie według arkusza, bez dokładania materiału.
- Ubranie można zdjąć wszędzie, także w mieście. Policja, gangi i przechodnie zachowują się jak zwykle, dochodzą tylko komentarze.
