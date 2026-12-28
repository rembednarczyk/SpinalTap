# Plecak, wersja 2: worek z klapą z plecionki (G-2149)

Propozycja, jeszcze nie w grze. Nic nie zacommitowano; repo i partia 1 były tylko do odczytu.

## Co jest
- `arkusze/1-plecak.png`: Hina, wersja 1 i 2, cztery widoki. `arkusze/1-plecak-dorosly.png`: to samo na dorosłym (osobny arkusz, bo limit to osiem pól).
- `arkusze/2-kolory.png`: sześć kolorów. `arkusze/3-odleglosci.png`: 1,5, 3, 10 i 28 m, dzień i noc.
- `filmy/plecak-2.mp4`: 16 s, Hina i dorosły, chód, bieg, stop, odjazd kamery z 2 do 15 m (od 14 m wersja L1).
- `glb/`: L0-L3 dla pięciu ciał i jedna tekstura 512 × 512. Civilian ma niższą górę z powodu długich włosów, także w wersji dorosłej (`dorosly-wlosy`).
- `raport.json`: pełne pomiary. Kod: `mods/`, karta `mods/karty/plecak-2.json`, budowa `python3 mods/buduj_2.py`.

Bryłę zrobił generator w Pythonie z partii 1, a nie ręczna praca w Blenderze: z niego są dopasowanie do pleców, wagi i wersje na odległość. Wszystkie 20 plików GLB wczytuje się w Blenderze z oczekiwaną liczbą trójkątów.

## Pomiary, wersja 1 → wersja 2
Największa wartość w mm z sześciu klipów (stanie, chód, bieg, zwrot w biegu, siad, kucanie), co trzecia klatka. „Dziś”: ruch z obecnej gry. „Skręt”: gałąź ze skrętem tułowia.

| Ciało, ruch | Szpara barki | Szpara pas | Szelki pod ubraniem | Worek w ubraniu | Ręka w plecaku |
|---|---|---|---|---|---|
| dziecko civilian, dziś | 7,9 → 6,9 | 3,6 → 7,3 | 0,3 → 0,8 | 7,6 → 3,6 | 7,9 → 3,5 |
| dziecko civilian, skręt | 11,2 → 10,3 | 8,8 → 10,8 | 2,3 → **3,2** | 9,3 → 3,8 | 14,9 → 13,1 |
| dorosły civilian, dziś | 7,2 → 6,9 | 3,4 → 7,3 | 0,3 → 0,8 | 8,1 → 3,8 | 0,0 → 0,0 |
| dorosły civilian, skręt | 9,4 → 10,3 | 9,1 → 10,8 | 2,3 → **3,2** | 9,3 → 3,8 | 3,2 → **6,6** |
| mori, dziś | 5,6 → 7,2 | 13,4 → 10,0 | 2,4 → 2,5 | 2,2 → 0,0 | 32,5 → 20,2 |
| mori, skręt | 8,3 → 11,9 | 17,1 → 13,9 | 1,9 → 0,0 | 2,2 → 0,0 | 51,6 → 46,5 |
| ganger, dziś | 3,8 → 3,2 | 6,8 → 5,9 | 0,0 → 0,0 | 6,0 → 2,6 | 10,1 → 9,7 |
| ganger, skręt | 8,0 → 10,0 | 10,3 → 8,7 | 0,0 → 0,0 | 6,7 → 3,1 | 13,4 → 9,9 |
| kaito, dziś | 3,8 → 3,2 | 6,5 → 5,7 | 0,0 → 0,2 | 5,9 → 2,5 | 8,6 → 8,6 |
| kaito, skręt | 7,9 → 10,1 | 10,0 → 8,7 | 0,0 → 0,5 | 6,7 → 3,1 | 13,3 → 10,2 |

Progi: szpara do 20 mm (spełniony wszędzie), szelki do 3 mm (civilian na gałęzi ze skrętem: 3,2). Rękę obu wersji zmierzono od nowa jedną miarą, głębokością w wypukłym obrysie plecaka, bo klapa wersji 2 jest otwartym płatem; dlatego liczby wersji 1 różnią się od raportu partii 1.

| | L0 | L1 | L2 | L3 | Tekstura |
|---|---|---|---|---|---|
| Trójkąty (limit 2600/900/220/50) | 1370 → 2570 | 508 → 840 | 122 → 162 | 32 → 32 | |
| Bajty, ganger | 50 400 → 106 060 | 21 200 → 35 820 | 8 388 → 9 012 | 4 940 → 4 724 | 36 020 → 51 027 |
| Bajty, dziecko | 51 276 → 108 328 | 22 772 → 36 636 | 9 364 → 9 740 | 5 724 → 5 452 | wspólna |

Zmiana wersji: progi 14, 32 i 63 m (wersja 1: 10, 28, 63), największy skok konturu 0,94 px. Przy progu 10 m było do 1,3 px, więc L0 widać o 4 m dłużej.

## Poprawki po wersji 1
- Włosy Hiny leżą na klapie, a ich końce nie są ucięte jej górą. Wewnętrzna warstwa włosów nadal wchodzi do worka, od zewnątrz jej nie widać na arkuszu ani w obejrzanych klatkach.
- Dolny róg w ubraniu: z 7,6-9,3 mm do najwyżej 3,8 mm. Nie zniknął.
- Szelka idzie po biodrze bez załamania; na klatce jej wierzchołki zaczynają się 3,1-3,3 mm od ubrania.
- Linia klapy to teraz lamówka, bez kropek.
- Plecak dorosłego ma 24,6 cm szerokości u dołu, bo przy 29 cm ręka w biegu wchodziła w niego o 25 mm.

## Wady
- Klin przy lędźwiach civilian (Hina, dzieci) jest większy niż w wersji 1 o 2-4 mm; u pozostałych mniejszy.
- Szpara przy barkach na gałęzi ze skrętem wzrosła u mori, gangera i kaito o 2-4 mm.
- Mori: ręka w chodzie z gałęzi ze skrętem nadal wchodzi w obrys o 46,5 mm.
- Z 5-14 m kontur gry zalewa czernią sznurek i koniec paska, więc pod klapą robi się ciemna plama. Plecionka z 10 m jest stłumiona, ale jeszcze niejednolita i w odjeździe kamery lekko się mieni. Z 14 m (L1) jest spokojniej.
- Włosy Hiny zasłaniają dużą część klapy i naszywkę z X.
- Grafitowy (Nao) jest bardzo podobny do granatowego. Fałdy czyta się głównie z cienia w teksturze, bryła jest płytka.
- L0 waży dwa razy tyle co w wersji 1.

## Nie sprawdzono
- W samej grze: tylko w podglądzie z jej rendererem, bez tłumu i pomiaru czasu klatki. Tekstura nie była pakowana do KTX2.
- Migotanie oceniono okiem na wybranych klatkach, bez liczby.
- W rendererze gry obejrzano Hinę i gangera. Mori tylko we własnym podglądzie; kaito i dorosły civilian w ostatecznej wersji tylko w pomiarach. Nao nie był rysowany (ma to samo ciało co Hina).
- Ruch ze skrętem tułowia sprawdzono pomiarami, bez obrazu. Włosy w pomiarach idą sztywno za głową.
- Testów partii 1 nie dostosowano do wersji 2; złe przykłady w pomiarach (szelki bez zaczepu, skok L0-L3) są odrzucane.
