# Plecak, wersja 2: worek z klapą z plecionki (G-2149), runda 3

Propozycja, jeszcze nie w grze. Nic nie zacommitowano; repo i partia 1 były tylko do odczytu.

## Co jest
- `arkusze/`: `1-plecak.png` (Hina, wersja 1 i 2), `1-plecak-dorosly.png`, `2-kolory.png`, `3-odleglosci.png`, `4-inne-ciala.png`, nowy `5-od-przodu.png` (wersja 1, poprzednia runda i teraz).
- `filmy/plecak-2.mp4`: 16 s, Hina i dorosły, chód, bieg, stop, odjazd kamery z 2 do 15 m (od 14 m wersja L1).
- `glb/`: L0-L3 dla pięciu ciał, tekstura 512 × 512.
- `raport.json`: pełne pomiary. Kod: `mods/`, budowa `python3 mods/buduj_2.py`. Stan rundy 2: `tmp/r2`.

## Wady z oceny rundy 2
| Wada | Co zrobiono | Wynik |
|---|---|---|
| 1. Bladoliliowy bok od przodu (warunek przyjęcia) | ściana boczna patrzy prosto w bok i jest lekko podcięta ku plecom, róg za nią odwraca się w tył | **Hina: próg spełniony we wszystkich 6 kolorach i 4 kątach.** Wiśniowy 36°: ×3,19 → ×1,25, RGB 150/117/141 → 85/46/61. **Dorosły: spełniony od 36°, przy 20° nie**, tabela niżej |
| 2. Haczyki lamówki w górnych rogach klapy | górny róg zaokrąglony, lamówka kończy się przed rogiem | haczyk z boku zniknął; pod dużym powiększeniem zostaje mały ostry koniec |
| 3. Jasna nitka nad prawą kieszenią | fałdy ku bokom słabiej odchylają normalne | zniknęła w kadrach z 1,3 m |
| 4. Biała plama i ząb przy lamówce dna, białe brzegi kieszeni | trzy punkty więcej na rogu, lamówka zwęża się i bierze normalne ściany obok | **częściowo**: ząb i plama mniejsze; jasny koniec lamówki i jasny brzeg na dalszej kieszeni nadal widać z 1,3 m |
| 5. Kanciaste lamówki klapek | 9 punktów na łuku zamiast 6, trójkąty zabrane schowanym ściankom | łuk łagodny w kadrach gry, z 1,3 m widać jeszcze pojedyncze załamania |
| 6. Cętki na klapkach z 7-12 m | osobny panel plecionki o 32 % mniejszym kontraście | **mały zysk**: rozrzut jasności z 7-10 m 31 → 29 %. Klapka ma wtedy ok. 50 pikseli i cętki robią na niej głównie pasek, sprzączka i lamówka |
| 7. Klapa sięga 37 % | dolny łuk niżej u dorosłych | ok. 40 % wysokości plecaka od tyłu (z arkusza kolorów) |
| 8. Włosy Hiny na klapie | nic, zgodnie z oceną | bez zmian |
| 9. Mori, chód ze skrętem | nic, decyzja użytkownika | rękaw nadal do 25 mm w worku, 13 z 20 klatek; inne ciała 0 mm |
| 10. Noc z 10 m | ton worka i fałd +12 % | w kadrze ganger w koniaku: średnia pasa pod klapą 20 → 26, pikseli prawie czarnych (poniżej 20) 57 → 24 % |
| 11. Grafitowy blisko czarnego | +18 % jasności, jaśniejsza lamówka i szwy | na arkuszu kolorów wyraźnie jaśniejszy od czarnego |

### Jasność worka i kieszeni od przodu, wielokrotność jasności od tyłu (próg 1,5)
| Kąt od przodu | Hina: wiśniowy | Hina: 6 kolorów | Dorosły: 6 kolorów |
|---|---|---|---|
| 20° | 1,35 | 1,29-1,44 | **1,61-2,16** |
| 36° | 1,25 | 1,15-1,49 | 1,24-1,41 |
| 60° | 1,25 | 1,19-1,40 | 0,92-0,95 |
| 90° | 0,96 | 0,96-0,97 | 0,93-0,96 |

To średnia po widocznych pikselach worka i kieszeni, bez klapy i lamówek (`tmp/przod.py`). Największe wartości ma zawsze czarny. U dorosłego przy 20° zza ramienia wystaje mało plecaka i prawie trzecia część tego skrawka to jego krawędź w świetle krawędziowym gry; sama ściana jest ciemna (mediana ×1,22-1,47). Wersję 1 porównano wzrokowo na arkuszu 5, nie liczono jej.

## Pomiary, wersja 1 → wersja 2
Największa wartość w mm z sześciu klipów, co trzecia klatka. „Dziś”: ruch z obecnej gry. „Skręt”: gałąź ze skrętem tułowia.

| Ciało, ruch | Szpara barki | Szpara pas | Szelki pod ubraniem | Worek w ubraniu | Ręka w plecaku |
|---|---|---|---|---|---|
| dziecko civilian, dziś | 7,9 → 2,5 | 3,6 → 3,2 | 0,3 → 0,1 | 7,6 → 4,2 | 7,9 → 1,1 |
| dziecko civilian, skręt | 11,2 → 5,1 | 8,8 → 8,7 | 2,3 → 2,2 | 9,3 → 4,2 | 14,9 → 7,3 |
| dorosły civilian, dziś | 7,2 → 2,5 | 3,4 → 2,5 | 0,3 → 0,1 | 8,1 → 3,9 | 0,0 → 0,0 |
| dorosły civilian, skręt | 9,4 → 5,1 | 9,1 → 8,4 | 2,3 → 2,2 | 9,3 → 3,9 | 3,2 → 0,0 |
| mori, dziś | 5,6 → 2,6 | 13,4 → 9,6 | 2,4 → 2,5 | 2,2 → 0,6 | 32,5 → 10,8 |
| mori, skręt | 8,3 → 7,3 | 17,1 → 13,2 | 1,9 → 0,0 | 2,2 → 0,8 | 51,6 → 33,7 |
| ganger, dziś | 3,8 → 2,4 | 6,8 → 4,7 | 0,0 → 0,0 | 6,0 → 2,5 | 10,1 → 0,7 |
| ganger, skręt | 8,0 → 7,4 | 10,3 → 8,4 | 0,0 → 0,0 | 6,7 → 2,7 | 13,4 → 3,2 |
| kaito, dziś | 3,8 → 2,4 | 6,5 → 4,6 | 0,0 → 0,2 | 5,9 → 2,4 | 8,6 → 0,7 |
| kaito, skręt | 7,9 → 7,6 | 10,0 → 8,0 | 0,0 → 0,5 | 6,7 → 2,7 | 13,3 → 3,1 |

Progi (szpara 20 mm, szelki 3 mm) spełnione wszędzie. Ręka: głębokość w wypukłym obrysie plecaka, ta sama miara dla obu wersji. Na samej bryle worka (`mods/pomiar/reka_w_bryle.py`) ręka wchodzi tylko u mori ze skrętem.

| | L0 | L1 | L2 | L3 | Tekstura |
|---|---|---|---|---|---|
| Trójkąty (limit 2600/900/220/50) | 1370 → 2584 | 508 → 854 | 122 → 162 | 32 → 32 | |
| Bajty, ganger | 50 400 → 110 192 | 21 200 → 36 808 | 8 388 → 9 100 | 4 940 → 4 812 | 36 020 → 61 335 |
| Bajty, dziecko | 51 276 → 112 676 | 22 772 → 37 912 | 9 364 → 9 876 | 5 724 → 5 540 | wspólna |

Zmiana wersji: progi 14, 32 i 63 m, największy skok konturu 0,91 px. Klapa w odjeździe 5-15 m: zmiana między klatkami średnio 11,8 → 10,2 % wobec rundy 2.

## Wady, które zostają
- Dorosły od przodu przy 20°: jasna krawędź plecaka, powyżej progu.
- Cena poprawki boku: na zewnętrznej krawędzi lewej kieszeni dorosłego z 1,3 m od tyłu widać nową jasną nitkę szeroką na 1-3 px, a na krawędzi worka wąski jasny brzeg. Bez niej czarny u Hiny miał przy 36° ×1,69.
- Resztki z wad 2, 4, 5 i 6, opisane w tabeli.
- Włosy Hiny zakrywają górę klapy i naszywkę z X.
- L0 waży dwa razy tyle co w wersji 1, tekstura 1,7 raza.

## Decyzje użytkownika
- Mori przy skręcie tułowia: bez plecaka, mniejszy ruch ręki albo zostawić.
- Kolor dla Nao (grafitowy to propozycja) i szósty kolor, koniak.

## Do wpięcia w grę
- Tekstura musi mieć mipmapy, także po spakowaniu do KTX2; bez nich wraca mienienie.
- Normalne trzeba brać z pliku. Przeliczone z siatki przywrócą jasny bok, siny pas i czarną plamę pod klapą.

## Nie sprawdzono
- Samej gry: tylko podgląd z jej rendererem, bez tłumu i czasu klatki. KTX2 nie było robione.
- Ruch ze skrętem tułowia obejrzano na dwóch klatkach we własnym podglądzie, nie w rendererze gry. Włosy w pomiarach idą sztywno za głową.
- Od przodu mierzono Hinę i gangera, stojących, w dzień. Pozostałych ciał od przodu nie oglądano.
- Cętki i mienienie zmierzono na gangerze w koniaku, w dzień, przed ostatnią zmianą normalnych krawędzi kieszeni.
- Nao nie był rysowany (to samo ciało co Hina). Testów partii 1 nie dostosowano do wersji 2.
