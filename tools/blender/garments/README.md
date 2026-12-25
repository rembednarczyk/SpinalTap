# tools/blender/garments: ubrania z elementów i materiałów (ADR-0132 E3e, E3f)

Ubranie składa się z elementów krawieckich, a postać z warstw ubrań. Pliki trafiają dziś tylko do podglądu i testów: gra ich nie bierze (podpięcie: E10).

```
python3 -I tools/blender/garments/gcard.py                      # karty biblioteki, zwykły Python, także w CI
python3 -I tools/blender/garments/garmentbuild.py --card tools/blender/characters/chars/<id>/karta.json \
    --ubrania koszula,spodnie[,fartuch] --out postac.vrm [--baza glowa.vrm] [--polaczone] [--bez-wyciec]
python3 -I tools/blender/garments/garmentcheck.py --pozy pozy.json postac.vrm …
python3 -I tools/blender/garments/garmentsheet.py --out katalog --card … --ubrania … [--pozy pozy.json] postac.vrm …
python3 -I tools/blender/garments/test/test_garments.py [Corner|Sewn|Poses]   # numpy, scipy, Pillow, Node; 10–25 min
python3 -I tools/blender/garments/wzor.py --card … --baza glowa.vrm --out wzor.npz [--kroki 0,9,12]   # Blender 4.0, ok. 1 min na krok
python3 -I tools/blender/garments/test/test_wzor.py [Settings|Hanging]   # Settings bez Blendera
```

## Karty

- **Materiał** `materials/<klucz>.json` (E3f): bawełna, dżins, płótno, skóra, guma, wełna płaszczowa. `grubosc_mm` jednej warstwy, `ciezar_g_m2`, `zgiecie_uNm` (sztywność na zgięciu), `tarcie` (współczynnik), `luz_mm` od warstwy pod spodem, `luz_w_ruchu_mm` (tyle płachta trzyma się od nóg w ruchu) i `brzeg_mm`: jak grubo rysuje się brzeg wszyty, cięty, złożony i podwinięty. Brzegu, którego tkanina nie ma, nie da się uszyć. Ubranie wskazuje materiał polem `tkanina`, a element może mieć własny (pasek spodni jest ze skóry).
- **Element** `elements/<klucz>.json`: część ciała, rodzaj (jak się go szyje), krój w milimetrach, brzeg, szew (`sciegi_mm`: odległość ściegu od brzegu), rola koloru i materiał `Tops` albo `Bottoms`. Grubość bierze z materiału według brzegu, a własną ma tylko metal (klamra). Własny `luz_mm` mają tylko elementy naszyte na tkaninie; przód, plecy, rękaw i nogawki wiszą z luzem materiału. W koszuli i spodniach ta liczba jest na razie opisem: ich kształt daje `basewear.ROOM` i krój spodni, a luz materiału czyta dopiero fartuch. Dziesięć elementów: przód, plecy, rękaw, mankiet, kołnierz, kieszeń, listwa, pasek, klamra, nogawki.
- **Ubranie** `garments/<klucz>.json`: miejsce w ekwipunku (`glowa`, `tors`, `nogi`), numer warstwy, elementy z własnymi zmianami, połączenia (`szew`, `zakladka`, `zapiecie`), kolory ról i limit trójkątów. Kolory z tego pliku są barwą biblioteczną dla każdego ciała. Strój Moriego bierze je bez zmian (decyzja użytkownika 24.12: jaśniejsza koszula i spodnie jaśniejsze o jeden stopień), a jego `paleta` ma te same wartości; pilnuje tego `test_gcard.py`.
- **Postać** może zmienić krój elementu u siebie: `postac.ubranie.kroj` w `karta.json`, klucz `<ubranie>.<element>` (Mori: `koszula.kolnierz` z fasonem `mori`, czyli kołnierz z E3b).

## Jak powstaje ubranie

1. `tailor.py` bierze skórę szablonu przesuniętą polem karty (E3c), więc postać z dziurą w skórze pod ubraniem (Mori) ubiera się jak każda inna. Koszula i spodnie wiszą krojem `basewear.py`, dół koszuli wchodzi pod pasek i ma tam wagi spodni.
2. Dopiero powieszona koszula jest cięta w szwach. Cięta wcześniej pękała pod pachą (tlum-tega: krawędź 29 cm). `panels.sewn` daje punktom po obu stronach szwu jedno miejsce, jedną normalną i jeden zestaw wag, więc szew nie ma jak się rozejść.
3. Drobne elementy (`pieces.py`) biorą miejsce i wagi z tkaniny pod nimi. Kieszeń fartucha leży na punktach jego płachty.
4. Fartuch (`apron.py`): dolna część płachty uczy się ruchu przy budowie (`drape.py`), bo w grze nie ma fizyki tkaniny. Płachta opada jak jej materiał (`drape.sukno`: ciężar, tarcie i zgięcie z karty) w czternastu krokach (skłon, chód, bieg, klęk, siad, postawa wyprostowana) i trzyma się spodni tam, gdzie na nich leży (tarcie): bez tego ścieka między uda i rąbek dostaje ząb długości 6 cm. Potem jeden zestaw wag bioder, ud i podudzi oraz jeden kształt spoczynkowy szuka najmniejszej sumy błędów we wszystkich krokach naraz. Najdroższe jest wejście w spodnie (`OUT`), liczone w punktach oraz w środkach krawędzi i trójkątów. Z tyłu płachta ma tylko podwinięty brzeg, ułożony w stronę, która w każdym kroku zostaje za płachtą.
5. `layers.py` wycina to, czego nie widać: skórę pod ubraniem z zapasem 6,5 cm od dekoltu, 14 cm od mankietu i 32 cm od nogawki (w głąb rury widać dalej), wyspy skóry zamknięte tkaniną z czterech stron, koszulę pod karczkiem fartucha oraz płachtę pod kieszenią. Spodni pod fartuchem nie wycina, bo płachta odchodzi od nóg.
6. Kolory i ściegi rysuje jeden obrazek 128 × 128, kolumna na rolę. Wysokość w kolumnie to odległość od brzegu, a w poprzek kolumny tkanina ciemnieje: punkt leżący blisko wyższej części (kołnierza, mankietu, paska, płachty) dostaje ciemniejsze miejsce. Renderer gry nie rzuca takich cieni sam.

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

Ta sama płachta w tych samych czternastu krokach wisi jako tkanina w Blenderze, z ciężarem, zgięciem, tarciem i luzem z karty materiału (`wzor.settings`; krzywe przechodzą przy ustawieniach bawełny, dżinsu i skóry z samego Blendera). Obok stoi opadanie z `drape.py` i płachta z pliku, a miara to odległość tych samych punktów.

- Blender powtarza wynik co do bajta przy tej samej liczbie wątków (`THREADS`), a przy innej płachta w klęku leży do 3 cm inaczej. Dlatego wzór służy tylko do miary i żadna jego liczba nie trafia do pliku postaci.
- Zmierzone na Morim, centymetry od wzoru (połowa punktów / najdalszy punkt):

| krok | opadanie w `drape.py` | płachta z pliku |
|---|---|---|
| skłon | 1,9 / 4,7 | 3,0 / 7,3 |
| chód | 1,6–2,3 / 9,1 | 3,7–4,1 / 21,0 |
| bieg | 1,2–2,5 / 10,7 | 3,0–4,5 / 26,1 |
| klęk | 4,5–4,9 / 15,4 | 6,2–6,4 / 36,1 |
| siad | 1,5 / 4,5 | 3,1 / 8,1 |
| prosto | 3,9 / 5,7 | 1,4 / 2,8 |

- Co z tego wynika: opadanie w `drape.py` rozciąga płótno (wyprostowany rąbek o 4,9 cm niżej niż wzór), ale kształt w wykroku ma podobny. Płachta z pliku w wykroku idzie rogiem za każdą nogą osobno, a tkanina wisi między nimi skosem od uda do uda: stąd 21–36 cm różnicy na rogu i schodek rąbka. Jednym zestawem wag tego się nie da zmniejszyć; to zadanie łańcuszków.
- W prawym klęku wzór po 60 klatkach jeszcze się zsuwa (17 mm na klatkę), w pozostałych krokach stoi (do 4 mm).
