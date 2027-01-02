# tools/blender/garments: ubrania z elementów i materiałów (ADR-0132 E3e, E3f, E4)

Ubranie składa się z elementów krawieckich, a postać z warstw ubrań. Pliki trafiają dziś tylko do podglądu i testów: gra ich nie bierze (podpięcie: E10).

```
python3 -I tools/blender/garments/gcard.py                      # karty biblioteki, zwykły Python, także w CI
python3 -I tools/blender/garments/garmentbuild.py --card tools/blender/characters/chars/<id>/karta.json \
    --ubrania koszula,spodnie[,fartuch|,plaszcz] --out postac.vrm [--baza glowa.vrm] [--polaczone] [--bez-wyciec] [--plachta lancuszki-rzad|stala]
python3 -I tools/blender/garments/garmentbuild.py --card …/mori/karta.json --ubrania koszula,buty,spodnie,fartuch --baza glowa.vrm --cale --out mori.vrm   # cała postać (E4)
python3 -I tools/blender/garments/garmentcheck.py --pozy pozy.json postac.vrm …
python3 -I tools/blender/garments/garmentsheet.py --out katalog --card … --ubrania … [--pozy pozy.json] postac.vrm …
python3 -I tools/blender/garments/test/test_garments.py [Corner|Sewn|Poses]   # numpy, scipy, Pillow, Node; 10–25 min
python3 -I tools/blender/garments/wzor.py --card … --baza glowa.vrm --out wzor.npz [--kroki 0,9,12]   # Blender 4.0, ok. 1 min na krok
python3 -I tools/blender/garments/test/test_wzor.py [Settings|Measures|Cloth|Hanging|Stride|Kneel]   # dwie pierwsze klasy bez Blendera; Hanging, Stride i Kneel ok. minuty na krok
python3 -I tools/blender/garments/test/test_chains.py [Numbers|Files]   # pierwsza klasa w sekundę, druga buduje trzy pliki, ok. minuty
python3 -I tools/blender/garments/test/test_coat.py [--zapisz]   # próbny płaszcz na dwóch ciałach, pół minuty; --zapisz odnawia dane pół dla testów silnika
python3 -I tools/blender/garments/test/test_whole.py [Numbers|Steps|Files|Poses] [--zapisz]   # cała postać; pierwsza klasa w sekundę, razem ok. 3 min; --zapisz odnawia plik testu silnika
python3 -I tools/blender/garments/test/test_built.py   # czego budowa całej postaci odmawia i jaki obrazek mają buty
python3 -I tools/blender/garments/test/test_atlas.py   # atlas, rysunek na ubraniu i zwarte liczby pliku (E6), pół minuty
python3 -I tools/blender/garments/test/test_colours.py   # barwy na pliku z repo, bez scipy, także w CI
python3 -I tools/blender/garments/ruch.py wzor|miara …   # łańcuszki w ruchu gry wobec tkaniny z Blendera, niżej
```

## Karty

- **Materiał** `materials/<klucz>.json` (E3f): bawełna, dżins, płótno, skóra, guma, wełna płaszczowa. `grubosc_mm` jednej warstwy, `ciezar_g_m2`, `zgiecie_uNm` (sztywność na zgięciu), `tarcie` (współczynnik), `luz_mm` od warstwy pod spodem, `luz_w_ruchu_mm` (tyle płachta trzyma się od nóg w ruchu) i `brzeg_mm`: jak grubo rysuje się brzeg wszyty, cięty, złożony i podwinięty. Brzegu, którego tkanina nie ma, nie da się uszyć. Ubranie wskazuje materiał polem `tkanina`, a element może mieć własny (pasek spodni jest ze skóry).
- **Element** `elements/<klucz>.json`: część ciała, rodzaj (jak się go szyje), krój w milimetrach, brzeg, szew (`sciegi_mm`: odległość ściegu od brzegu), rola koloru i materiał `Tops`, `Bottoms` albo `Shoes`. Grubość bierze z materiału według brzegu, a własną ma tylko metal (klamra). Własny `luz_mm` mają tylko elementy naszyte na tkaninie; przód, plecy, rękaw i nogawki wiszą z luzem materiału. W koszuli i spodniach ta liczba jest na razie opisem: ich kształt daje `basewear.ROOM` i krój spodni, a luz materiału czyta dopiero fartuch. Luz bawełny i `basewear.ROOM` muszą być równe; pilnuje tego `test_gcard.py`. `grubosc_mm` tkaniny służy tylko jako dolna granica grubości brzegów, a ciężar, zgięcie i tarcie bawełny i dżinsu nie zmieniają jeszcze żadnego ubrania, bo opada tylko płócienna płachta fartucha. Czternaście elementów: przód, plecy, rękaw, mankiet, kołnierz, kieszeń, listwa, pasek, klamra, nogawki oraz cztery elementy buta: podeszwa, przyszwa, cholewka, gumka.
- **Ubranie** `garments/<klucz>.json`: miejsce w ekwipunku (`glowa`, `tors`, `nogi`), numer warstwy, elementy z własnymi zmianami, połączenia (`szew`, `zakladka`, `zapiecie`), kolory ról i limit trójkątów. Kolory z tego pliku są barwą biblioteczną dla każdego ciała. Strój Moriego bierze je bez zmian (decyzja użytkownika 24.12: jaśniejsza koszula i spodnie jaśniejsze o jeden stopień), a jego `paleta` ma te same wartości; pilnuje tego `test_gcard.py`.
- **Postać** może zmienić krój elementu u siebie: `postac.ubranie.kroj` w `karta.json`, klucz `<ubranie>.<element>` (Mori: `koszula.kolnierz` z fasonem `mori`, czyli kołnierz z E3b).

## Jak powstaje ubranie

1. `tailor.py` bierze skórę szablonu przesuniętą polem karty (E3c), więc postać z dziurą w skórze pod ubraniem (Mori) ubiera się jak każda inna. Koszula i spodnie wiszą krojem `basewear.py`, dół koszuli wchodzi pod pasek i ma tam wagi spodni.
2. Dopiero powieszona koszula jest cięta w szwach. Cięta wcześniej pękała pod pachą (tlum-tega: krawędź 29 cm). `panels.sewn` daje punktom po obu stronach szwu jedno miejsce, jedną normalną i jeden zestaw wag, więc szew nie ma jak się rozejść.
3. Drobne elementy (`pieces.py`) biorą miejsce i wagi z tkaniny pod nimi. Kieszeń fartucha leży na punktach jego płachty.
4. Fartuch (`apron.py`): dolna część płachty uczy się ruchu przy budowie (`drape.py`), bo w grze nie ma fizyki tkaniny. Płachta opada jak jej materiał (`drape.sukno`: ciężar, tarcie i zgięcie z karty) w czternastu krokach (skłon, chód, bieg, klęk, siad, postawa wyprostowana) i trzyma się spodni tam, gdzie na nich leży (tarcie): bez tego ścieka między uda i rąbek dostaje ząb długości 6 cm. Potem jeden zestaw wag bioder, ud i podudzi oraz jeden kształt spoczynkowy szuka najmniejszej sumy błędów we wszystkich krokach naraz. Najdroższe jest wejście w spodnie (`OUT`), liczone w punktach oraz w środkach krawędzi i trójkątów. Z tyłu płachta ma tylko podwinięty brzeg, ułożony w stronę, która w każdym kroku zostaje za płachtą.
5. `layers.py` wycina to, czego nie widać: skórę pod ubraniem z zapasem 6,5 cm od dekoltu, 14 cm od mankietu i 32 cm od nogawki (w głąb rury widać dalej), wyspy skóry zamknięte tkaniną z czterech stron, koszulę pod karczkiem fartucha oraz płachtę pod kieszenią. Spodni pod fartuchem nie wycina, bo płachta odchodzi od nóg.
6. Kolory i ściegi rysuje jeden obrazek 128 × 128, kolumna na rolę. Wysokość w kolumnie to odległość od brzegu, a w poprzek kolumny tkanina ciemnieje: punkt leżący blisko wyższej części (kołnierza, mankietu, paska, płachty) dostaje ciemniejsze miejsce. Renderer gry nie rzuca takich cieni sam.

## Cała postać (`--cale`, E4)

Jeden plik bez ubrania i butów dawcy: skóra zszyta z głową E3b, dłonie, koszula, buty, spodnie i fartuch. Na razie tylko Mori, bo tylko on ma głowę z generatora. `--cale` wymaga `--baza` z `head.py`, koszuli (chowa szew szyi) i butów (skóry stóp w pliku nie ma). Bez `--cale` pliki obsady w koszuli i spodniach są bajt w bajt takie jak przedtem; u Moriego E6 zmieniło kołnierz, kieszeń i troczek fartucha także w tym trybie.

1. **Dłonie** (`characters/hands.py`): dłonie szablonu w rozmiarze mężczyzny z karty. Długość i szerokość to udziały wzrostu (`LENGTH`, `BREADTH`), a nadgarstek pasuje do przedramienia. Palce są w spoczynku lekko zgięte, najmocniej mały. Mocniej nie wolno: gra sama zgina palce i liczy od pozy pliku.
2. **Buty** (`shoes.py`): kopyto rysowane od stawów kostki i palców. Podeszwa z obcasem, przyszwa, cholewka i gumka z boków leżą na jednej siatce, więc schodzą się punkt w punkt. But zgina się w śródstopiu, a góra cholewki idzie z golenią.
3. **Szyja** (`characters/neckseam.py`): dolne rzędy szyi rozchodzą się pod karczkiem koszuli do otworu w skórze barków, a pas trójkątów łączy je z ciałem. Punkty na granicy głowy i ciała mają to samo miejsce, normalną i wagi, więc szew nie otwiera się w żadnej pozie. Porty i kabel się nie ruszają.
4. **Plik** (`finish.py`): bez siatek, tekstur i liczb dawcy, których nic nie używa; odmowa, gdy trójkątów jest ponad 20 000 (`garmentbuild.WHOLE`) albo wagi punktu nie sumują się do 1.

Po zmianie, którą widać, `test_whole.py` powie, że `packages/engine/test/whole-figure.glb` jest nieaktualny; `--zapisz` pisze go od nowa. To cały plik Moriego, na którym testy silnika sprawdzają w CI kości, wagi, trójkąty, ręce w klipach, materiały, miny i kolor góry, a `test_colours.py` (numpy i Pillow) barwy obrazka. Progi szyi, dłoni i butów pilnuje `docs/mutacje/adr0132-e4-kroje.json`, puszczane lokalnie, bo przebieg mutacji na GitHubie nie buduje głowy: `SEKI_GLOWA=<plik z head.py --hair A> pnpm mutate docs/mutacje/adr0132-e4-kroje.json --czesc 1/3`.

## Atlas i rysunek (E6)

Cała postać ma jeden obrazek 2048 × 2048 (WebP bez strat) i pięć materiałów (`whole.MATERIALS`): `dress.top` barwi `Tops`, czyli samą koszulę. U góry leżą bez zmian obrazki głowy i wyspy skóry, na dole `atlas.py` rozkłada ubrania na kawałki i maluje je na nowo: szew, ścieg, cień wyższej warstwy i rysunek z karty.

Pole `rysunek` w karcie ubrania to linie na sześciu widokach: `{"widok": "przod", "rodzaj": "szew|panel|zagniecenie|kant|nit", "punkty": [[w poprzek, poziom], …]}`, do tego `oba`, `sila` i `szer`. Miary i progi opisuje nagłówek `drawing.py`. Progi pilnuje `docs/mutacje/adr0132-e6-kroje.json` (lokalnie), a karty `adr0132-e6.json` (`--ci`).

## Miary

`garmentcheck.py` mierzy zapisany plik w pozach silnika (`tools/character-preview/src/poses`, siad i kucanie z `SEKI_POZY_SIAD=1`):
- **warstwa nad warstwą:** o ile centymetrów miejsce niższej warstwy wystaje przed wyższą. Liczy się tylko to, co widać od zewnętrznej strony tkaniny i czego nie zakrywa druga fałda tej samej warstwy;
- **plama:** ile centymetrów kwadratowych niższej warstwy albo niższego elementu widać z ośmiu stron i dwa razy z góry przed tkaniną, która w spoczynku leżała na tym miejscu. Sama głębokość nie wystarcza: 0,4 cm może mieć łata 7 × 13 cm. Spodnie przed płachtą fartucha liczą się także tam, gdzie w spoczynku nic na nich nie leżało: kolano przebija płachtę pod rąbkiem. Co leży na złej warstwie już w spoczynku, tego ta miara może nie zobaczyć; od tego jest następna;
- **kolejność w obrysie:** jaka część obrysu elementu, od jego zewnętrznej strony, jest nim, a nie tkaniną, która według kart ma leżeć pod nim. Nie zależy od tego, co na czym leży w spoczynku. Pasek liczy się z ośmiu stron (od 0,91 u tlum-tega do 0,99, limit 0,85; koszula 4 mm przed paskiem daje 0,75, a 6 mm 0,28), szelki i troczek z trzech stron od przodu, w swojej przedniej połowie (tył szelki zasłania klatka piersiowa, a nie koszula), mankiety w poprzek ręki, z przodu i z tyłu (od 0,977, limit 0,9; mankiet schowany 3 mm pod rękaw 0,02), płachta fartucha, kieszenie, listwa, guziki i klamry z tej strony, na której leżą;
- **płachta w spodniach:** ile centymetrów kwadratowych fartucha leży wewnątrz spodni, niezależnie od kierunku patrzenia;
- **rąbek fartucha:** o ile centymetrów schodzi i podnosi się między rogami, gdy postać stoi prosto;
- **szew:** największa odległość punktów, które w pliku leżą w jednym miejscu;
- **dziury:** piksele z 18 stron i 3 wysokości, w których widać by było wycięty trójkąt, a w pliku po wycięciu widać tam lewą stronę tkaniny;
- **element na tkaninie:** o ile najwyżej element odstaje od tkaniny pod nim (szelka na całej długości do 2,5 cm: nad wklęśnięciem pleców jest napięta, ale nie dalej niż `apron.HOLLOW`, 12 mm; bez tego odstawała o 5 cm; kieszeń fartucha wzdłuż normalnej płachty, bo płachta jest pod nią wycięta i odległość do brzegu wycięcia mierzyłaby szerokość kieszeni), i jak daleko nad koszulą albo jak głęboko w niej leży dolny brzeg kołnierza i jak bardzo faluje z tyłu;
- **krok spodni:** ile centymetrów kwadratowych lewej strony spodni widać w szczelinie, którą wykrok albo kucanie otwiera w pachwinie. Udział bioder w środku kroku (`FORK_HELD`) ją zmniejsza, ale większy gniecie przód spodni tęgich postaci w siadzie.

## Wzór z symulacji (`wzor.py`, `clothsim.py`)

Ta sama płachta w tych samych czternastu krokach wisi jako tkanina w Blenderze, z ciężarem, zgięciem, tarciem i luzem z karty materiału (`wzor.settings`; krzywe przechodzą przy ustawieniach bawełny, dżinsu i skóry z samego Blendera). Obok stoi opadanie z `drape.py` i płachta z pliku, a miara to odległość tych samych punktów i pole wewnątrz spodni. Do odległości liczą się punkty wolne w całości (104 ze 130 pod paskiem), bo punkt trzymany przy pasku jest blisko niezależnie od tego, jak płachta wisi. Pole liczy się z każdego trójkąta, który nie jest trzymany w całości, w 16 miejscach trójkąta i tym samym pytaniem co `garmentcheck.within` (czy spodnie otaczają miejsce z więcej niż połowy stron): płachta wchodzi w uda najpierw w pasie tuż pod paskiem.

- Blender powtarza wynik co do bajta przy tej samej liczbie wątków (`THREADS`), a przy innej płachta w klęku leży do 3 cm inaczej. Dlatego wzór służy tylko do miary i żadna jego liczba nie trafia do pliku postaci.
- Zmierzone na Morim: centymetry od wzoru (połowa punktów / najdalszy punkt) i centymetry kwadratowe wewnątrz spodni. Sam wzór ma w każdym kroku 0 cm².

| krok | opadanie w `drape.py` | w spodniach | płachta z pliku | w spodniach |
|---|---|---|---|---|
| skłon | 2,1 / 4,7 | 0 | 3,2–3,3 / 7,3 | 0 |
| chód | 1,9–3,0 / 9,1 | 0 | 4,7–4,8 / 21,0 | 0 |
| bieg | 1,5–3,1 / 10,7 | 0 | 3,3–5,4 / 26,1 | 0 |
| klęk lewy | 5,1 / 13,6 | 23 | 7,2 / 36,1 | 0 |
| klęk prawy | 5,4 / 15,4 | 108 | 8,4 / 28,9 | 0 |
| siad | 1,5 / 4,5 | 7 | 3,5 / 8,1 | 0 |
| prosto | 4,3 / 5,7 | 0 | 1,5 / 2,8 | 0 |

- **Cel nauki nie jest czysty.** Opadanie wchodzi w spodnie tuż pod paskiem: w klęku na 23 i 108 cm², w siadzie na 7. Płachta z pliku tam nie wchodzi, bo nauka osobno karze wejście w spodnie (`OUT`). Kto uczy się z opadania czegoś innego (łańcuszki), musi to uwzględnić.
- Co z tego wynika: opadanie w `drape.py` rozciąga płótno (wyprostowany rąbek o 4,9 cm niżej niż wzór), ale kształt w wykroku ma podobny. Płachta z pliku w wykroku idzie rogiem za każdą nogą osobno, a tkanina wisi między nimi skosem od uda do uda: stąd 21–36 cm różnicy na rogu i schodek rąbka. Jednym zestawem wag tego się nie da zmniejszyć; to zadanie łańcuszków.
- W prawym klęku wzór po 60 klatkach jeszcze się zsuwa (17 mm na klatkę), w pozostałych krokach stoi (do 4 mm).

## Płachta na łańcuszkach (`chains.py`, `ruch.py`)

Dół fartucha wisi na trzech łańcuszkach po cztery stawy, od paska do rąbka, przy bokach i w środku (`lancuszki-rzad`, domyślnie). `--plachta stala` daje płachtę bez łańcuszków, do porównania; tylko ona działa z `--polaczone`. Do gry łańcuszki wejdą z Morim (E7).

- **Wagi:** punkty pod paskiem mają każdą wagę dwa razy po połowie: na kopiach kości, z którymi się dotąd ruszały, i na stawach. Silnik pokazuje jedno, drugie albo drogę między nimi, więc przejście przy oddalaniu nie skacze, a z daleka i na telefonie widać płachtę nieruchomą. Dlatego 250 z 894 wierzchołków fartucha ma więcej niż cztery wpływy; po zejściu do czterech płachta z daleka odchodziła o centymetry.
- **Kształt:** dół jest wygładzony w poprzek (`even`), bo nauka robi w środku rąbka wcięcie na centymetr. W środku dołu jest punkt więcej między kolumnami oddalonymi o ponad 2 cm (42 trójkąty, razem 1446 z 1700; całe ciało z ubraniem Moriego 9480 z 9500), a fałda pod środkowym łańcuszkiem jest zaokrąglona (`rounded_over`).
- **Opis w pliku** (`extras.sheets`): łańcuszki, nogi, luz, tarcie i zgięcie z karty płótna. Każda noga ma dwa stożki: prosty w pozie pliku i `bent` w siadzie, gdzie udo jest płaskie nad kością i szerokie po bokach, więc oś stożka leży 3–6 cm za kością; do tego kość `over`, na której wisi i od której liczy się kąt zgięcia. Tarcie idzie do pliku w piątej części (`HOLDS`), a zgięcie najwyżej 0,75 (`FOLDS`).

Ruch liczy `packages/engine/src/renderer/sheet-net.ts`: opadanie, nitki wzdłuż, w poprzek i na skos, odpychanie od ud, goleni i pachwiny (stożki o grubości nogi w spodniach; `spring-bones.ts` ma jedną kulę o promieniu 7,5 cm w połowie uda i nic na goleni, a jego łańcuszki nie trzymają się sąsiadów) i tarcie o nogę. O drogę nóg pyta w miejscach tkaniny także między łańcuszkami, bo ramka stawu (`sheet-skin.ts`) obraca się i w dół łańcuszka, i w poprzek do sąsiadów. Tkanina, do której noga dopiero się zbliża, ustępuje przed nią stopniowo (9 cm powietrza, `AIR` i `CUSHION` w `sheet-legs.ts`), a pchnięcie nogi nie daje jej pędu na zewnątrz, więc udo w biegu jej nie podrzuca. Naprzód idzie na stałe co 1/30 s, a klatka pośrednia pokazuje drogę od ostatniego takiego momentu (`GATHER` w `sheet-chains.ts`), więc przy 30, 60 i 120 klatkach na sekundę płachta leży tak samo.

`ruch.py wzor` wiesza tkaninę w Blenderze na tych samych nogach klatka po klatce (1–2 min na klip), a `ruch.py miara` porównuje z nią gotowe pliki (`--co-ile 1`: spodnie przed płachtą w każdej klatce, ok. 2 s na klatkę). Pozy daje `tools/character-preview/src/poses` z `SEKI_POZY_PLACHTA=1`. Wyniki na Morim są w ADR-0132, „Fartuch na łańcuszkach”.

## Próbny płaszcz (`coat.py`, `coatchains.py`)

Wełniany płaszcz do kolan, rozpięty, z rozcięciem z tyłu, na karcie `garments/plaszcz.json`. Użytkownik zamknął próbę 27.12: zostaje w generatorze, a do gry wejdzie z gotowymi postaciami (ADR-0132, „Płaszcz próbny”).

- **Krój** (`coat.py`): góra leży nad koszulą, od paska w dół wiszą dwie poły z fałdami, podszewką i zagiętym brzegiem. Szew na plecach i brzeg lewej poły to jedna linia; prawa wchodzi pod lewą o `zaklad_rozciecia_mm`.
- **Łańcuszki** (`coatchains.py`): pięć na połę, po cztery stawy, ułożone wzdłuż tkaniny. Wpis w `extras.sheets` ma dodatkowo `loose`: opóźnienie za zwrotem, opór, sztywność, wysokość siedziska, grubość łydki dla obrazu, siatkę ze słabszym światłem brzegowym (`mesh`) i połę, na której leży ta druga (`over`). Znaczenie pól: `SheetLoose` w `packages/engine/src/renderer/sheet-file.ts`.
- **Wzór z Blendera** (`coatsim.py`): te same nogi klatka po klatce, z prawdziwymi pozami filmu (`SEKI_POZY_FILM=1`). Służy tylko do porównania.
- Testy silnika (`packages/engine/test/coat-*.test.ts`) stoją na danych z pliku Kurosawy (`coat-sheets.json`). Po zmianie kroju albo stałych `test_coat.py` powie, że się rozeszły; `--zapisz` je odnawia, a położenia pół w `coat-flaps.test.ts` trzeba wtedy obejrzeć na filmie i wpisać od nowa.

## Plecak (`plecak/`, G-2149)

`python3 -I tools/blender/garments/plecak/buduj.py` (sam numpy, scipy i Pillow, bez Blendera) pisze `packages/app/public/garments/backpack.glb`: worek z klapą z plecionki dopasowany do czterech ciał (`child`, `civilian`, `ganger`, `kaito`), każde w czterech wersjach odległości (`-L0` do `-L3`, zmiana co 14, 32 i 63 m), i jeden obrazek 512 × 512 z sześcioma paskami kolorów. Ten sam kod i te same pliki postaci dają ten sam plik bajt w bajt; `--sprawdz` porównuje go z plikiem w repo.

- `karta.json`: części z wymiarami w metrach, warianty wielkości, limity trójkątów; `palety.json`: kolory pasków w kolejności `PACK_COLOURS` z `crowd-look.ts`. Nowy kolor dopisuje się na końcu obu list.
- `plecy.py` mierzy plecy postaci na jej pliku, `worek.py`, `klapy.py` i `dodatki.py` budują części, `atlas.py` maluje obrazek, `zapis.py` czyta VRM i pisze GLB. Korzeń kości musi być na liście `joints`, inaczej silnik dopisuje własny i przesuwa wagi o jedną kość.
- Po zmianie: `pnpm wypiek:ktx2 packages/app/public/garments/backpack.glb --out packages/app/public/garments/ktx2` (kopie mipmap dostaje obrazek, którego próbnik o nie prosi) i `python3 -I tools/blender/garments/test/test_plecak.py`.
