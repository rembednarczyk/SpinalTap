# Łokieć krążkowy „seryjny” z 3D Builds: część A

Artefakt 3cb441e0-0164-4359-a151-2e3793721bb4 (prywatny), wersja 1798455794-0ec3. Pliki: `lokiec.stl`, `lokiec.vrm`, dodatkowo `lokiec.glb` + `atlas.png`, `l0.py` (retopologia i wstawienie), `gra-out/` (kadry z gry), źródła w `3cb441e0-…/project/`.

## Rozbieżności ze zleceniem
- `katalog.json` nie ma karty `lokiec-krazkowy` w `pozycje`, tylko wpis w `rezerwa` (bęben 64 mm). Wymiary wzięte z `projekt-protezy.md`, wiersze 146 i 238 (projekt sprzed budowy).
- `gniazda.py` nie ma gniazda łokcia. Rękę `ganger` zmierzyłem funkcją `promien` z tego pliku na `packages/app/public/models/ganger.vrm`.
- **Ślepota naruszona częściowo:** szukając wiersza 203 `W/raport.md`, wyświetliłem wiersze 195-210. Jest tam kilka zdań o wersji z Blendera: obejmy, krążek środkowy między zewnętrznymi, styk obejm 106° u mężczyzn, złe przykłady. Układ (bęben silnika na ramieniu, widły na przedramieniu) wybrałem po tej lekturze.
- Nieotwarte: arkusze 14-16, `glb/lokiec*`, `podglad/lokiec*`, `mods/staw.py`, a także `mods/karty/lokiec-krazkowy.json` (parametry wersji z Blendera). `gra/lokiec.ts` przeszukany grepem (bez trafień) i uruchomiony.
- Kadry w `W/raport.md` są na ciele `base-female`, moja wersja na `ganger` (tak każe zlecenie). Do części B oba łokcie muszą być na tym samym ciele.

## Zgodność z kartą
| Wymiar | Karta | Wynik |
|---|---|---|
| Bęben | Ø 64 × 58 mm | Ø 64 × 58 mm (bęben 41, policzki wideł i pokrywy osi) |
| Cięcie skóry | 45 mm nad, 55 mm pod osią | 45 i 55 mm na osi, płaszczyzny pochylone o 16° (z przodu dalej od osi) |
| Kołnierz dolny | r 34 mm przy 55 mm | 35-45 mm: skóra `ganger` ma tam 31,6-42,9 mm, więc r 34 schowałby się w ręce |
| Styk kołnierzy | ok. 117° | 111° (L0, co 1°) |
| Trójkąty, poziom 2 | 550 | 532 |

## Kolizje
Test dokładny 3D Builds `no_collisions()` 0-105°: zdany; najmniejszy odstęp kołnierzy 6,24 mm, bęben-widły 0,5 mm. L0 co 1°: pierwsza kolizja przy 111°. Poza spoczynkowa `ganger` ma już 4,3° zgięcia. Oś w grze jest lekko pochylona względem modelu, więc odstępów w silniku nie zmierzyłem, tylko obejrzałem kadry 0/60/120°.

## Trójkąty: STL 6924 -> L0 532
- Automat (Blender Decimate, 0,04 s): równo 550, ale jedna bryła bez podziału na role i kości; wyglądu nie oceniłem (render w Blenderze padł: „Couldn't open libEGL.so.1”).
- Użyta droga: siatka narysowana od nowa skryptem z wymiarów CAD (`l0.py`, 149 wierszy razem z pomiarami i wstawieniem). STL posłużył tylko do kontroli: gabaryt zgodny do 0,1 mm, średnia odchyłka powierzchni 0,58 mm; maksima 6,5-10,9 mm leżą na ścianach zakrywających gniazda, otwory osi i szyjkę.
- Rowki bębna (2 mm) w L0 są tylko ciemnym paskiem. Fazy bębna i otwór osi usunięte.

## Poprawki po pierwszych kadrach z gry
1. 444 wierzchołki skóry przy stawie miały mieszane wagi i skóra zachodziła na staw; teraz są sztywne po każdej stronie.
2. Pokrywy osi przeniesione z ramienia na widły (także w artefakcie), bo widły je przycinały.

## Czas (zegar, praca agenta)
| Krok | Czas |
|---|---|
| Pobranie narzędzia, instrukcja, pomiar ręki | 2 min 25 s |
| CAD: 5 części, złożenie, 1 poprawka nakładania, test kolizji, zapis | 40 s |
| Eksport STL i siatek, próba automatu | 1 min 29 s |
| Retopologia L0, role, wagi, VRM, 2 obiegi z kadrami | ok. 1 min 30 s |

Ręcznie: 135 wierszy opisu CAD i cała siatka L0. Narzędzie nie ma ustawienia liczby trójkątów w eksporcie, które bym znalazł.

## L1-L3 (tylko opis)
Proporcje z karty `kolano-krazkowe` (970/440/150/50) dają ok. 250/85/28. L1: bęben i policzki 12 boków, bez faz i pasków. L2: walec 8 boków, dwa kołnierze bez faz, widły jako dwa czworokąty. L3: jeden ciemny graniastosłup między kołnierzami.

## Nie sprawdzono
Klipy ruchu (bieg, kucanie), inne ciała, prawa ręka, odstępy w silniku, KTX2, wydajność. Zakładka „Try it”, zalecana przez typ, nie powstała, bo zlecenie jej nie obejmuje.
