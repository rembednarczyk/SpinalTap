# Plecak, wersja 2: worek z klapą z plecionki (G-2149), runda 2

Propozycja, jeszcze nie w grze. Nic nie zacommitowano; repo i partia 1 były tylko do odczytu.

## Co jest
- `arkusze/1-plecak.png` (Hina, wersja 1 i 2), `1-plecak-dorosly.png`, `2-kolory.png`, `3-odleglosci.png`, nowy `4-inne-ciala.png` (mori, kaito, dorosły civilian, dwie klatki ze skrętem tułowia).
- `filmy/plecak-2.mp4`: 16 s, Hina i dorosły, chód, bieg, stop, odjazd kamery z 2 do 15 m (od 14 m wersja L1).
- `glb/`: L0-L3 dla pięciu ciał, tekstura 512 × 512. Mori ma teraz własną wielkość (`dorosly-waski`, 22 cm u dołu).
- `raport.json`: pełne pomiary. Kod: `mods/`, budowa `python3 mods/buduj_2.py`. Stan rundy 1: `tmp/r1`.

Bryłę robi generator w Pythonie, Blender tylko wczytał wszystkie 20 plików GLB z oczekiwaną liczbą trójkątów.

## Dwie przyczyny większości wad z daleka
1. **Mipmapy były wyłączone.** Podgląd dawał atlasowi próbnik z pliku VRoid, a ten ich nie czyta. Atlas ma teraz własny próbnik trójliniowy.
2. **Kontur gry rysuje się na skoku normalnych.** Sznurki, sprzączki, lamówki i fałdy miały ścianki prostopadłe do worka, więc z daleka zlewały się w czerń, a z bliska dawały kropki. Drobne części mają teraz normalne worka z małym odchyleniem. To samo usuwa siny pas: było nim światło krawędziowe gry.

## Wady z oceny rundy 1
| Wada | Co zrobiono | Wynik |
|---|---|---|
| Plamista plecionka z 10 m | mipmapy, bliższe tony pasków | rozrzut jasności klapy z 7-14 m: 29 → 13 % (z 5-7 m 29 → 17 %) |
| Czarna plama pod klapą | normalne, zwis paska 50 → 35 mm (civilian 44 → 28), cień fałd słabszy o połowę | piksele prawie czarne z 5-14 m, dzień: średnio 48 → 10 %, najwyżej 60 → 14 % |
| Mienienie w odjeździe | jak wyżej | zmiana klapy między klatkami: średnio 27,7 → 11,7 % (38 klatek PNG, 5-15 m, nieruchoma postać) |
| Kolce na rogach lamówek | wałek zwęża się do zera na ostatnich 9-12 mm, górne rogi klapek zaokrąglone | nie widać ich na arkuszach ani w zbliżeniach |
| Szary pas i sierp | normalne patrzą trochę w tył, tony tyłu i spodu bliżej worka | pas i sierp zniknęły w kadrach od tyłu, skosem i z boku |
| Odstające paski | pasek kieszeni 1,5 mm nad klapką, za jej brzegiem schodzi na kieszeń, sprzączka 3 mm | bez widocznej szczeliny; z boku wierzch paska klapy nadal łapie jasny brzeg światła |
| Płytkie fałdy | dolina od klapy (17 mm) do góry kieszeni (ok. 12,5 mm), fałdy także na bokach | czytelne od tyłu, skosem i z boku; sam obrys boku pozostaje gładki |
| Rwana linia lamówki | lamówka dna 1,5 mm nad workiem, punkty tam, gdzie kolumny worka | ciągła jasna lamówka, bez czarnych kropek; czarnej linii przy niej nie ma |
| Mori, ręka ze skrętem | dół 24,6 → 22 cm | 46,5 → 37,9 mm (wersja 1: 51,6); **poprawione częściowo**, rękaw nadal wchodzi w worek |
| Dorosły civilian, ręka | dół 26,4 → 25,6 cm | 6,6 → 2,2 mm (wersja 1: 3,2) |
| Szelki civilian | odsunięcie 3 → 3,8 mm | 3,2 → 2,2 mm (próg 3) |
| Lędźwie Hiny | ściana od pleców wchodzi w rowek kręgosłupa | dziś 7,3 → 3,2 mm (wersja 1: 3,6), ze skrętem 10,8 → 8,7 (8,8) |
| Włosy Hiny | dolny łuk klapy 2,3 cm niżej, góra bez zmian | widać dół klapy z łukiem i sprzączką; naszywka nadal pod włosami |
| Grafitowy jak granatowy | neutralny szary, jasna srebrzysta lamówka i szwy | od granatowego odróżnia się wyraźnie, ale w świetle gry jest teraz blisko czarnego; wybór należy do użytkownika |

## Pomiary, wersja 1 → wersja 2
Największa wartość w mm z sześciu klipów, co trzecia klatka. „Dziś”: ruch z obecnej gry. „Skręt”: gałąź ze skrętem tułowia.

| Ciało, ruch | Szpara barki | Szpara pas | Szelki pod ubraniem | Worek w ubraniu | Ręka w plecaku |
|---|---|---|---|---|---|
| dziecko civilian, dziś | 7,9 → 2,5 | 3,6 → 3,2 | 0,3 → 0,1 | 7,6 → 4,2 | 7,9 → 3,0 |
| dziecko civilian, skręt | 11,2 → 5,1 | 8,8 → 8,7 | 2,3 → 2,2 | 9,3 → 4,2 | 14,9 → 12,3 |
| dorosły civilian, dziś | 7,2 → 2,5 | 3,4 → 3,2 | 0,3 → 0,1 | 8,1 → 3,9 | 0,0 → 0,0 |
| dorosły civilian, skręt | 9,4 → 5,1 | 9,1 → 9,4 | 2,3 → 2,2 | 9,3 → 3,9 | 3,2 → 2,2 |
| mori, dziś | 5,6 → 2,7 | 13,4 → 9,6 | 2,4 → 2,5 | 2,2 → 0,6 | 32,5 → 10,6 |
| mori, skręt | 8,3 → 8,0 | 17,1 → 13,2 | 1,9 → 0,0 | 2,2 → 0,8 | 51,6 → 37,9 |
| ganger, dziś | 3,8 → 2,4 | 6,8 → 4,7 | 0,0 → 0,0 | 6,0 → 2,5 | 10,1 → 8,6 |
| ganger, skręt | 8,0 → 7,4 | 10,3 → 8,4 | 0,0 → 0,0 | 6,7 → 2,7 | 13,4 → 9,5 |
| kaito, dziś | 3,8 → 2,4 | 6,5 → 4,6 | 0,0 → 0,2 | 5,9 → 2,4 | 8,6 → 8,6 |
| kaito, skręt | 7,9 → 7,6 | 10,0 → 8,0 | 0,0 → 0,5 | 6,7 → 2,7 | 13,3 → 8,3 |

Progi (szpara 20 mm, szelki 3 mm) spełnione wszędzie. Ręka: głębokość w wypukłym obrysie plecaka, ta sama miara dla obu wersji. Szpara to mediana z siatki punktów, więc ściana dopasowana do rowka kręgosłupa obniża ją także tam, gdzie z zewnątrz tego nie widać.

| | L0 | L1 | L2 | L3 | Tekstura |
|---|---|---|---|---|---|
| Trójkąty (limit 2600/900/220/50) | 1370 → 2572 | 508 → 854 | 122 → 162 | 32 → 32 | |
| Bajty, ganger | 50 400 → 108 344 | 21 200 → 36 424 | 8 388 → 9 076 | 4 940 → 4 812 | 36 020 → 51 946 |
| Bajty, dziecko | 51 276 → 110 444 | 22 772 → 36 952 | 9 364 → 9 804 | 5 724 → 5 540 | wspólna |

Zmiana wersji: progi 14, 32 i 63 m, największy skok konturu 0,91 px.

## Wady, które zostają
- **Mori, chód ze skrętem: szeroki rękaw naprawdę wchodzi w worek, do 25 mm, w 13 z 20 klatek.** Zmierzone na samej bryle worka i kieszeni (`mods/pomiar/reka_w_bryle.py`), nie na wypukłym obrysie (tam 37,9 mm). W dzisiejszym ruchu i u pozostałych ciał: 0 mm. Wersji 1 tą miarą nie liczono. Do decyzji przed wpięciem gałęzi ze skrętem: mori bez plecaka albo mniejszy ruch ręki.
- Włosy Hiny zakrywają górę klapy i naszywkę z X.
- Nocą z 10 m pas pod klapą jest ciemny: 45 % pikseli poniżej 20 (było 72 %), bo cały plecak ma wtedy średnią 26.
- Worek dziecka wchodzi w ubranie do 4,2 mm (runda 1: 3,8, wersja 1: 9,3).
- L0 waży dwa razy tyle co w wersji 1.

## Do wpięcia w grę
- Tekstura musi mieć mipmapy, także po spakowaniu do KTX2; bez nich wraca mienienie.
- Normalne trzeba brać z pliku. Przeliczone z siatki przywrócą czarną plamę i siny pas.

## Nie sprawdzono
- Samej gry: tylko podgląd z jej rendererem, bez tłumu i czasu klatki. KTX2 nie było robione.
- Ruch ze skrętem tułowia obejrzano na dwóch klatkach we własnym podglądzie, nie w rendererze gry. Włosy w pomiarach idą sztywno za głową.
- Mienienie i czarną plamę zmierzono na gangerze w koniaku, w dzień; Hinę w odjeździe obejrzano na klatkach filmu.
- Nao nie był rysowany (to samo ciało co Hina). Testów partii 1 nie dostosowano do wersji 2.
