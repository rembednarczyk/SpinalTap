# Projekt: protezy kończyn, całe i częściowe (22.12)

Oznaczenia: [K] kod gry z plikiem i linią (`rnd/` = `packages/engine/src/renderer/`), [M] pomiar z plików VRM i klipów (`katalog/protezy-pomiar/`), [F] wynik wcześniejszej próby (`gen22/poziomy`, `gen22/modyfikacje`), [P] propozycja. Nic z tego projektu nie było jeszcze budowane ani renderowane. Liczby milimetrowe w opisach pozycji są propozycjami dla figury `ganger.vrm`; na innym ciele skalują się długością odcinka.

## 1. Najważniejsze wnioski

1. Projekt ma 31 pozycji: 19 ręki i barku, 12 nogi, w ośmiu rodzinach kształtu. Rodziny różnią się zarysem, napędem i sposobem przeniesienia siły.
2. Najwięcej wnoszą nogi. Trzy cechy widać z 10 m bez żadnego detalu: pusty tył łydki, trzpień zamiast łydki, szeroka stopa. Dziś żadna próba nogi nie istnieje.
3. Większość pozycji nóg i część rąk **zmniejsza** liczbę trójkątów postaci, bo usunięta skóra i but kosztują więcej niż proteza (kolumna „Zmiana w postaci”).
4. Gra steruje dziewięcioma kośćmi: głową, udami, podudziami, ramionami i przedramionami [K `rnd/model-rig.ts:12`], do tego dłońmi i palcami. Kostka, obojczyk i kości pomocnicze stoją. Dlatego 28 pozycji nie potrzebuje kości pomocniczych, a tłok przechodzący przez staw jest tylko w trzech (`reka-zebrowa-lokiec`, `reka-zebrowa-bark`, `noga-zebrowa-kolano`).
5. Tłok z prób na kościach `J_Mod_*` w grze by nie pracował: w `packages/*/src` nie ma ani jednego odwołania do `J_Mod` [K, przeszukanie]. Potrzebny jest mały krok w silniku (rozdz. 4) albo wariant bez tłoka.
6. Sztywna skorupa w obrysie zdrowej łydki nie zmieści się w biegu. Zdrowa łydka sięga 89 mm w tył [M], a przy kolanie 140° skorupa 200 mm od osi stawu może mieć 73 mm. Wszystkie sztywne podudzia mają więc wcięty tył.
7. Ręka opuszczona wisi 8° od pionu [M]. Od strony ciała żadna osłona nie może wystawać poza obrys zdrowej ręki. Grubość idzie na zewnątrz i w tył.

## 2. Ograniczenia, z których wynikają wymiary

### Zakresy ruchu, które proteza musi wytrzymać

| Staw | Kto i kiedy | Zgięcie | Źródło |
|---|---|---|---|
| Kolano | tłum: chód 72°, siad 83° (1,45 rad), kulenie ze strachu 117° (2,05 rad) | **117°** | [M], [K `rnd/activity-poses.ts:83`, `rnd/crowd-pose.ts:69`] |
| Kolano | postacie walczące i gracz: bieg 114–136°, chód w kucki do 123°, drabina 114–138° | **138°** | [M] |
| Kolano | kucnięcie w miejscu 151°, twarde lądowanie 144°, uderzenie przez auto 155° | tylko raport | [M] |
| Biodro w przód | siad 83°, kulenie 72° (1,25 rad), bieg 61°, kucnięcie 118° | **90°** tłum, 118° walka | [M], [K jw.] |
| Łokieć | telefon 150°, papieros 145°, drabina 110°, broń długa 99°, parasol 83° (1,45 rad) | **110°**, telefon i papieros 150° | [M], [K `rnd/crowd-puppet.ts:186`] |
| Nadgarstek | telefon 80°, tablet 58°, drabina 40° | 80° | [M] |
| Palce | broń w prawej: pełna pięść, kłykieć 69–80°, staw środkowy 83–86°; drabina 0,8 pięści | 86° | [K `rnd/finger-curl.ts:6`, `rnd/ladder-hands.ts:112`] |
| Kostka i palce stopy | zawsze | **0°** | [K `rnd/model-rig.ts:12`: brak stopy na liście] |

Przechodzień idzie 1,05–1,35 m/s [K `packages/sim/src/world/crowd.ts`, `walkerRole`], a uciekający cywil 3,4 m/s [K `packages/sim/src/systems/ai/civilian-ai-system.ts:39`]. Mieszanie z klipem biegu zaczyna się od 5 m/s [K `rnd/character-animation.ts:26, 200`]. Tłumowi wystarcza więc kolano do 117°; bieg 136° dotyczy gangów, policji i postaci walczących.

### Reguła zgięcia

Dwie sztywne części spotykają się na płaszczyźnie dzielącej kąt na pół. Po stronie zgięcia promień osłony w odległości d od osi stawu nie może przekroczyć d · tan((180° − kąt) / 2) (obliczone):

| Kąt | 40 mm | 60 | 80 | 100 | 140 | 200 | 260 |
|---|---|---|---|---|---|---|---|
| nadgarstek 80° | 48 | 72 | 95 | 119 | | | |
| kolano 117° | 25 | 37 | 49 | 61 | 86 | 123 | 159 |
| kolano 140° | 15 | 22 | 29 | 36 | 51 | 73 | 95 |
| łokieć 150° | 11 | 16 | 21 | 27 | 38 | 54 | 70 |

Dwa wnioski. Skorupa po zewnętrznej stronie stawu może dochodzić blisko osi. Po stronie zgięcia zostaje odsłonięty rdzeń o promieniu 13–22 mm [F], a skorupa zaczyna się 70–130 mm dalej.
Bryła obrotowa współosiowa ze stawem (bęben, krążek) nie podlega tej regule, bo przy zgięciu się nie przesuwa. Sprawdzono też, że zdrowa siatka sama w siebie wchodzi: łokieć przy 125° do 70 mm od osi, kolano przy 136° do 158–190 mm [M]. Proteza ma być lepsza od niej, a zera nie wymagamy przy 150°.

### Miejsce przy tułowiu i między udami

- Odstęp od osi ręki do skóry tułowia przy 8° od pionu, licząc wzdłuż ręki od barku [M]: mężczyzna 28 mm na 100 mm, 42 na 140, 55–68 na 180–340. Kobieta 9 na 100, 23 na 140, 38–51 na 180–220, potem 16–32 na 300–460. W spódnicy odstęp spada poniżej zera i nawet zdrowa ręka wchodzi w ubranie.
- Reguła [P]: od strony ciała obrys protezy ≤ obrys zdrowej ręki (26–49 mm ramię, 17–35 mm przedramię u mężczyzny [M]). Bęben i walec są **mimośrodowe**: 28 mm od osi w stronę ciała, do 68 mm na zewnątrz.
- Oś uda leży 82→66 mm od środka ciała u mężczyzny i 74→60 u kobiety, licząc od biodra do kolana [M]. Wewnętrzna strona osłony uda: najwyżej 60 mm u góry i 50 mm przy kolanie.
- `build` rozszerza figurę o wspólny mnożnik razem z protezą [K `rnd/model-figure.ts:84`], więc proporcja odstępów zostaje.

### Podłoga

Oś kostki w staniu jest na 121 mm (mężczyzna) i 103 mm (kobieta) [M]. Stopa jedzie sztywno z podudziem, więc każda stopa protezy ma płaską podstawę na y = 0 przy pionowym podudziu. Płoza dotyka podłogi pod śródstopiem (60–110 mm przed osią kostki), kołek ma gumową stopkę 60 mm pod osią kostki. W chodzie zdrowa stopa i proteza pochylają się tak samo, więc proteza nie pogarsza styku, ale go też nie naprawi.

### Czytelność

Piksel to 2,6 mm z 3 m, 8,7 mm z 10 m, 21,9 mm z 25 m; znak wymaga trzech pikseli, czyli 26 mm z 10 m [F]. Kontur gry [K `packages/engine/src/renderer/model-library.ts:276`, 0,006 dla modeli z pliku] zwęża prześwity, więc szczeliny poniżej 26 mm z 10 m trzeba uznać za zamknięte. Stąd rodzina żebrowa ma jeden duży prześwit zamiast wielu małych.

## 3. Osiem rodzin kształtu [P]

| Rodzina | Zarys | Co przenosi siłę | Co zgina staw | Kto nosi |
|---|---|---|---|---|
| **Blok** (pancerna) | pełny, kanciasty, szerszy od zdrowego | gruba skorupa i rdzeń | silnik w osi, zamknięty w bębnie | ochrona, gangi, dokerzy po wypadkach |
| **Żebro** (szkieletowa) | dwie szyny i jeden prześwit na wylot | szyny z trzema poprzeczkami | odkryty tłok przez staw | warsztaty, studenci cybernetyki, mechanicy |
| **Resor** (sportowa) | wąska wstęga, łuk, brak objętości | płaska listwa kompozytowa | sprężystość listwy, w kolanie krążek | kurierzy, posłańcy, biegacze |
| **Imadło** (robocza) | walec bez zwężenia, tępy szeroki koniec | rura nośna | krótki siłownik obok osi w stałej obudowie | port, dźwigi, budowa |
| **Rewolwer** (wielozadaniowa) | jeden wyraźny gruby pierścień albo skrzynka z boku | rdzeń, wokół niego obrotowy bęben gniazd | silnik w osi | technicy sieci, serwisanci, kucharze |
| **Powłoka** (cywilna) | taki jak zdrowej kończyny | zakryty rdzeń | niewidoczny | biura, media, klinika |
| **Cięgno** (mechaniczna, bez prądu) | cienki trzon, taśma przez staw | pojedyncza rura | linka prowadzona po krążku, ciągnięta barkiem | bezrobotni, starsi, kto nie chce elektroniki |
| **Harmonia** (giętka) | karbowany wąż równej grubości | pierścienie na środkowej lince | zmiana ciśnienia w komorach | nurkowie, kanały, praca w wodzie |

Dwie rodziny ponad pięć wymaganych (Cięgno i Harmonia) mają powód: Cięgno daje jedyny kształt bez prądu, więc pierwszy poziom przestaje być zepsutą wersją drogiego. Harmonia ma miękki staw, więc dobrze znosi 150°.

## 4. Wspólna konstrukcja [P]

**Kołnierz cięcia.** Każda proteza zaczyna się kołnierzem: skóra znika 6 mm pod nim, brzeg cięcia zakrywa pierścień 18–24 mm, z mankietem miękkim po stronie ciała. Jeden profil w trzech średnicach: przedramię, udo, bark lub biodro. Szacunek 160 / 200 / 288–320 trójkątów (barku: pomiar poziomu 3 z próby).

**Płaszczyzny cięcia i kości.**

| Miejsce | Cięcie | Kość z wagą 1 poniżej cięcia | Co zostaje zdrowe |
|---|---|---|---|
| palec | środek paliczka bliższego | `J_Bip_*_{Index,Middle,…}1–3` | dłoń, pozostałe palce |
| dłoń | 25 mm nad nadgarstkiem, prostopadle do przedramienia | `J_Bip_*_Hand` i palce; kołnierz na `LowerArm` | 90% przedramienia |
| przedramię | połowa `LowerArm` (125 / 107 mm od łokcia) | `LowerArm`, `Hand`, palce | łokieć zdrowy, skóra pracuje |
| od łokcia | 45 mm nad łokciem, skośnie, z tyłu niżej | kołnierz na `UpperArm`, reszta jw. | bark i ¾ ramienia |
| od barku | koło w pachwinie barku, kąt 35° od pionu | `Shoulder` (kołnierz i naramiennik), `UpperArm` w dół | obojczyk |
| stopa | 60 mm nad kostką | `J_Bip_*_Foot` albo `LowerLeg` (w grze to samo) | łydka |
| podudzie | 130 mm pod kolanem | `LowerLeg` | kolano zdrowe |
| od kolana | 70 mm nad kolanem | kołnierz na `UpperLeg`, reszta `LowerLeg` | ⅚ uda |
| od biodra | pachwina i grzebień biodra | misa na `J_Bip_C_Hips`, `UpperLeg` w dół | miednica |

Kości zdrowego szkieletu zostają w pliku nawet pod protezą. Plik bez podudzia, przedramienia albo z odcinkiem krótszym od progu gra odrzuca, a środek chwytu liczy z kłykcia środkowego palca [K `rnd/model-rig.ts`, linie 30, 77, 99 i 208]. Dotyczy to także `gniazdo-barku`, gdzie cała ręka jest pusta.

**Trzy sposoby zgięcia, od najtańszego:**
1. **Bęben w osi stawu.** Obudowa na kości wyżej, wałek na kości niżej. Bez kości pomocniczych. Zakres pełny.
2. **Krążek z taśmą lub linką.** Krążek na osi stawu należy do części dolnej, taśma biegnie po stałym odcinku nad stawem i nawija się na krążek. Odcinek po obwodzie krążka jest zakryty osłoną, więc zmiany długości nie widać. Bez kości pomocniczych.
3. **Tłok przez staw.** Dwa sworznie: jeden 112 mm przed osią łokcia, drugi na dźwigni 34 mm; skok 56 mm do 110° [F]. Potrzebuje dwóch kości `J_Mod_*` na tłok i kilkunastu linii w silniku, które po ustawieniu szkieletu kierują cylinder i tłoczysko na siebie (zmiana w pakiecie renderera, osobny ADR albo wpis do planu). Do tego czasu pozycje Żebro budują się z bębnem i **nieruchomą** szyną, bez udawanego tłoka.

**Przewody.** Przewód po łuku nie przechodzi przez staw. Zwisające końce (`gniazdo-barku`) mogą stać na kościach `J_Sec_*`, bo te gra już rozpoznaje jako ruchome [K `rnd/spring-bones.ts:5, 37`]; czy kość bez spódnicy zadziała poprawnie, trzeba sprawdzić.

**Triki produkcyjne** (ogólnie znane w branży, bez przypisania do konkretnej gry): jeden zestaw części na wspólnym szkielecie; lustro lewa/prawa; jeden atlas z paletą kolorów, więc producent i poziom nie dodają materiału; drobny detal tylko w teksturze; usuwanie zakrytej skóry; wersje odległe tną detal, a zostawiają zarys. Postać ma dzięki temu protezę w jednym materiale, a poziomy mieszczą się w jednym atlasie 1024 [F].

**Wersje odległe.** Średnia ok. 45% trójkątów, daleka ok. 15%, do sprawdzenia. W dalekiej zostają: prześwit łydki, walec, naramiennik, bęben. Znikają śruby, palce osobno, fazy. Bryły wolno łączyć, ale obrys nie może zmienić się o więcej niż 9 mm (piksel z 10 m) w wersji od 10 m i 22 mm w wersji od 25 m.

## 5. Cztery poziomy jako parametry [P]

Poziom jest zestawem wartości, bez warunków na numer poziomu w kodzie. Próba pokazała, że cztery poziomy różnią się czytelnie, gdy zmienia się bryła: z 10 m różnica między parami wynosiła 558–793 pikseli wobec 109 pikseli samej zmiany skóry [F `poziomy/tmp/liczby-po.txt`].

| Parametr | 1 z odzysku | 2 seryjny | 3 służbowy | 4 na miarę |
|---|---|---|---|---|
| kołnierz | dwie klamry, taśma, blizna | równy pierścień na śrubach | gładki pierścień bez śrub | wąska opaska 12–30 mm ze złota |
| szczelina stawu | 8–12 mm, widać środek | 4–5 mm | 1 mm | zakryta |
| osłony | jedna brakuje albo pochodzi z innej ręki | komplet | duże, zlane, ścięte krawędzie | ciągła powłoka |
| symetria | druga strona z innej rodziny | lustro | lustro i numer | dopasowana do ciała |
| kolor | dwa niepasujące, przetarty | jeden odcień kremowy albo szary | ciemny grafit, pole numeru 60 mm | skóra albo porcelana ze złotą linią |
| grubość | +8 mm z jednej strony | wzór | −2 mm | obrys zdrowej kończyny |

Czego poziom nie robi: nie zmienia miejsca cięcia, kości ani zakresu ruchu. Dzięki temu ten sam mieszkaniec może po awansie dostać lepszą wersję, a testy ruchu robi się raz na rodzinę. Przy każdej pozycji niżej podany jest **jeden dodatkowy** znak, po którym poznaje się poziom właśnie tej pozycji.

## 6. Ubrania i buty

- Gra nie ma slotu butów, a ubranie z ekwipunku chowa pod sobą tylko trójkąty rąk i tułowia [K `rnd/garment-cover.ts`]. But jest częścią pliku postaci. Generator usuwa więc but **po jednej stronie** wraz ze stopą.
- Cztery stany nogawki, wybierane przy generowaniu: `cała` (proteza ukryta, wystaje stopa), `podwinięta` (zwinięty wałek 24 mm, 25 mm nad kołnierzem, ok. 90 trójkątów), `krótka` (dół do połowy uda), `rozcięta` (zapięcie z boku od kolana). Pozycje z kolumną „tak” dla 10 m wymagają `podwiniętej` albo `krótkiej`. Jedna nogawka podwinięta i druga zwykła to sam w sobie znak z 10 m.
- Spódnica (2 z 7 wersji kobiecych [K `rnd/crowd-look.ts`]) odsłania podudzie bez zmian. Od biodra: tylko obrys do 60 mm, bo szorty pod spódnicą budowane są z trójkątów ud [K `rnd/model-shorts.ts:6-10`]. Usunięte udo zabierze im siatkę, więc `noga-*-biodro` ze spódnicą na razie się wykluczają.
- Spodnie z ekwipunku na nodze z protezą: osłona do 12 mm ponad obrys zdrowej nogi mieści się w luzie spodni 10–30 mm [M]. Imadło i schowek się nie mieszczą.
- Rękaw: do łokcia dla przedramion i dłoni, bez rękawa dla barku. Pod długim rękawem zostaje widoczna tylko dłoń. `reka-robocza-lokiec` i `przedramie-bebnowe` wymagają rękawa uciętego nad łokciem.
- Rękawiczka z ekwipunku nie wejdzie na chwytak ani hak: wykluczenie.

## 7. Zestawienie

Trójkąty: poziom 2 policzony z rozpisu brył w `protezy-pomiar/koszt.py`, wzorami z `gen22/modyfikacje/v2/bryly.py`. Pozostałe poziomy to 1,12 / 0,78 / 0,60 tej liczby, bo tak się miały wersje ręki z próby (5366, 4776, 3736); przy poziomie 4 próba dała 0,52, przyjęto ostrożniej. Rodzina Powłoka ma jedną liczbę (poziom 4 z próby: 2475), bo powstaje z siatki zdrowej kończyny. „Zmiana w postaci” to liczba po odjęciu usuniętej części ciała `ganger.vrm` [M: dłoń 1078, przedramię 307, ramię 471, udo 581, podudzie 704, stopa z butem 670].

| Nr | Id | Nazwa pl / en | Rodzina | Rodzaj | Trójkąty brutto 1/2/3/4 | Zmiana w postaci (poz. 2) | Z 10 m | Z 25 m | Partia |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `palce-szyny` | Palce na szynach / Rail fingers | Żebro | element | 420/380/290/230 | -50 | nie, tylko 3 m | nie | P1 |
| 2 | `palec-sonda` | Palec z sondą / Probe finger | Rewolwer | element | 230/200/160/120 | -10 | nie, tylko 3 m | nie | P1 |
| 3 | `dlon-plytowa` | Dłoń płytowa / Plated hand | Blok | częściowa | 2280/2040/1590/1220 | +960 | ciemna dłoń z jasną płytą 60 × 70 mm | słabo | P2 |
| 4 | `dlon-zebrowa` | Dłoń żebrowa / Ribbed hand | Żebro | częściowa | 1420/1270/990/760 | +190 | prześwity 9–12 mm giną, zostaje chuda ciemna dłoń | nie | P2 |
| 5 | `chwytak-trojpalczasty` | Chwytak trójpalczasty / Three-jaw gripper | Imadło | częściowa | 850/760/590/460 | -320 | trzy szczęki, każda 26 mm, prześwit 30 mm | słabo | P3 |
| 6 | `hak-dwudzielny` | Hak dwudzielny / Split hook | Cięgno | częściowa | 570/510/400/310 | -570 | brak dłoni, wąski rozwidlony koniec 95 mm | słabo | P3 |
| 7 | `przedramie-listwowe` | Przedramię listwowe / Twin-blade forearm | Resor | częściowa | 1600/1430/1120/860 | +200 | podłużny prześwit 26 × 110 mm | słabo | P4 |
| 8 | `przedramie-bebnowe` | Przedramię bębnowe / Drum forearm | Rewolwer | częściowa | 2790/2490/1940/1490 | +1260 | bęben Ø 96 mm, najszerszy punkt ręki | tak | P5 |
| 9 | `przedramie-harmonijkowe` | Przedramię harmonijkowe / Bellows forearm | Harmonia | częściowa | 3020/2700/2110/1620 | +1470 | pierścienie co 27 mm, karbowany zarys | nie | P6 |
| 10 | `lokiec-krazkowy` | Wymieniony łokieć / Replacement elbow | Blok | element | 610/550/430/330 | +550 | ciemny bęben Ø 64 mm między odcinkami skóry | nie | P7 |
| 11 | `reka-zebrowa-lokiec` | Ręka żebrowa od łokcia / Ribbed arm, below elbow | Żebro | cała od łokcia | 2500/2230/1740/1340 | +840 | dwie szyny i pusty środek 28 mm | słabo | P7 |
| 12 | `reka-robocza-lokiec` | Ręka robocza od łokcia / Work arm, below elbow | Imadło | cała od łokcia | 1550/1380/1080/830 | +0 | walec Ø 92 mm bez zwężenia przy nadgarstku | tak | P8 |
| 13 | `reka-ciegnowa-lokiec` | Ręka cięgnowa od łokcia / Cable arm, below elbow | Cięgno | cała od łokcia | 1460/1300/brak/780 | -80 | taśma przez ramię i cienki trzon | słabo | P8 |
| 14 | `reka-plytowa-bark` | Ręka płytowa od barku / Plated arm, full | Blok | cała od barku | 3760/3360/2620/2020 | +1500 | naramiennik 150 × 120 mm | tak | P9 |
| 15 | `reka-zebrowa-bark` | Ręka żebrowa od barku / Ribbed arm, full | Żebro | cała od barku | 3250/2900/2260/1740 | +1040 | odkryty bęben barku i pusty środek ramienia | słabo | P10 |
| 16 | `reka-powlokowa-bark` | Ręka powłokowa od barku / Skinned arm, full | Powłoka | cała od barku | 2480/2480/2480/2480 | +620 | opaska 30 mm na barku | nie | P10 |
| 17 | `reka-harmonijkowa-bark` | Ręka harmonijkowa od barku / Bellows arm, full | Harmonia | cała od barku | 3810/3400/2650/2040 | +1540 | karbowany zarys od barku do nadgarstka | słabo | P6 |
| 18 | `naramiennik-plytowy` | Bark płytowy / Plated shoulder | Blok | element | 720/640/500/390 | +640 | bryła 150 × 120 mm na barku | tak | P9 |
| 19 | `gniazdo-barku` | Gniazdo barku bez ręki / Open shoulder socket | Cięgno | częściowa | 810/720/560/430 | -1140 | brak ręki, trzy przewody do 120 mm | tak | P9 |
| 20 | `przodostopie-listwowe` | Przodostopie listwowe / Leaf forefoot | Resor | element | 170/150/120/90 | -180 | nie, tylko 3 m | nie | N1 |
| 21 | `stopa-plytowa` | Stopa płytowa / Plated foot | Blok | częściowa | 540/480/370/290 | -190 | kanciasty blok bez buta, 250 × 95 mm | nie | N1 |
| 22 | `podudzie-ploza` | Podudzie z płozą / Running blade shank | Resor | częściowa | 720/640/500/380 | -510 | pusty tył łydki i łuk płozy 380 mm | tak | N2 |
| 23 | `podudzie-kolek` | Podudzie na trzpieniu / Pylon shank | Cięgno | częściowa | 600/540/420/320 | -610 | rura Ø 34 mm zamiast łydki | tak | N1 |
| 24 | `podudzie-piszczelowe` | Podudzie płytowe / Plated shank | Blok | częściowa | 1010/900/700/540 | -250 | jasna płyta piszczeli 90 × 260 mm | tak | N3 |
| 25 | `podudzie-podporowe` | Podudzie podporowe / Outrigger shank | Imadło | częściowa | 1270/1130/880/brak | -20 | szeroka stopa 150 mm i dwa pionowe walce | tak | N4 |
| 26 | `kolano-krazkowe` | Wymienione kolano / Replacement knee | Blok | element | 780/690/540/420 | +690 | ciemny bęben Ø 96 mm w podwiniętej nogawce | słabo | N5 |
| 27 | `noga-zebrowa-kolano` | Noga żebrowa od kolana / Ribbed leg, below knee | Żebro | cała od kolana | 1860/1660/1290/1000 | +290 | dwie szyny i prześwit 34 mm na 250 mm | tak | N6 |
| 28 | `noga-ploza-kolano` | Noga z płozą od kolana / Running blade leg | Resor | cała od kolana | 1140/1020/800/610 | -350 | łuk płozy i goły krążek kolana | tak | N2 |
| 29 | `noga-schowkowa-kolano` | Noga ze schowkiem / Locker leg | Rewolwer | cała od kolana | 1280/1140/890/680 | -230 | skrzynka 70 × 200 mm z boku łydki | tak | N5 |
| 30 | `noga-plytowa-biodro` | Noga płytowa od biodra / Plated leg, full | Blok | cała od biodra | 2140/1910/1490/1150 | -40 | jasne płyty uda i piszczeli z czarną przerwą kolana | tak | N7 |
| 31 | `noga-powlokowa-biodro` | Noga powłokowa od biodra / Skinned leg, full | Powłoka | cała od biodra | 1900/1900/1900/1900 | -60 | opaska 30 mm nad kolanem przy krótkim dole | nie | N7 |

**Rozjazd z próbą:** istniejąca ręka płytowa miała na poziomie 2 4776 trójkątów [F], a rozpis daje 3360, głównie dlatego, że zakłada prostszy bark i ramię (968 zamiast 1876). To cel przebudowy, a do jej wykonania należy liczyć 4800. Dla innych rodzin możliwy jest podobny błąd w górę, ok. 40% na częściach od łokcia wzwyż.

Limit ręki to 4000 trójkątów, postaci z całą ręką 24 000. Wszystkie pozycje mieszczą się w nim jako pojedyncze. `reka-harmonijkowa-bark` mieści się tylko z palcami bez osłon (z pełnymi 4240).

## 7a. Zakres ruchu i klipy, pozycja po pozycji

Ocena z obliczeń i pomiaru klipów, przed próbą. „ok” znaczy mieści się w regule zgięcia, „próba” znaczy zależy od rekwizytu albo siatki, „nie” znaczy wykluczenie w generatorze.

| Nr | Czym zgina | Zakres projektowy | Broń krótka (P) / długa | Telefon 150° | Drabina 110° | Rękaw |
|---|---|---|---|---|---|---|
| 1 | cięgno, kości palców | 86° w palcu | ok / ok | ok | ok | dowolny |
| 2 | jw., koniec sztywny | 86°, ostatni staw 0° | nie / ok w lewej | ok | ok | dowolny |
| 3 | bęben nadgarstka | 80°, palce 86° | ok / ok | ok | ok | do nadgarstka |
| 4 | kula nadgarstka | 80°, palce 86° | próba / ok | próba | ok | do nadgarstka |
| 5 | pierścień głowicy | nadgarstek 60°, szczęki 80° | próba / ok | próba | ok | do nadgarstka |
| 6 | linka, guma | jedno ramię 40° | nie / nie | druga ręka | próba | dowolny |
| 7 | łożysko nadgarstka | 80° | ok / ok | ok | ok | do łokcia |
| 8 | bęben nadgarstka | 80° | ok / próba w lewej | ok | ok | ucięty nad łokciem |
| 9 | komory nadgarstka | 80° | ok / ok | ok | ok | do łokcia |
| 10 | bęben łokcia | 117° | ok / ok | druga ręka | ok | do łokcia |
| 11 | tłok albo bęben | 125° z tłokiem, 150° z bębnem | ok / ok | tylko z bębnem | ok | krótki |
| 12 | siłowniki w obudowie, bęben | 125° | nie / ok | druga ręka | ok | ucięty nad łokciem |
| 13 | taśma i krążek | 135° z blokadą | nie / nie | druga ręka | próba | krótki |
| 14 | bębny | łokieć 125°, bark 90° | ok / ok | próba | ok | brak |
| 15 | jak 11, odkryty bark | 125° / 150°, bark 90° | ok / ok | tylko z bębnem | ok | brak |
| 16 | zakryty bęben | jak zdrowa | ok / ok | ok | ok | dowolny |
| 17 | trzy pierścienie | 150° rozłożone | ok / ok | ok | ok | brak |
| 18 | brak | ręka zdrowa, bark 90° | ok / ok, pas nośny do próby | ok | ok | brak |
| 19 | brak | brak ręki | druga ręka / nie | druga ręka | nie | brak |

| Nr | Czym zgina | Zakres projektowy | Siad 83° | Kulenie 117° | Bieg 138° | Kucnięcie 151° | Nogawka i but |
|---|---|---|---|---|---|---|---|
| 20 | listwa stała | stopa 0° | ok | ok | ok | ok | dowolna, bez buta |
| 21 | kostka zablokowana | 0° | ok | ok | ok | ok | podwinięta nad kostkę, bez buta |
| 22 | kolano zdrowe | 140° | ok | ok | ok | 12 mm w udo | podwinięta lub krótka, bez buta |
| 23 | kolano zdrowe | 151° | ok | ok | ok | ok | podwinięta lub krótka, bez buta |
| 24 | kolano zdrowe | 140° | ok | ok | ok | raport | podwinięta lub krótka, bez buta |
| 25 | kolano zdrowe | 140° | ok | ok | ok | raport | podwinięta lub krótka, bez buta |
| 26 | bęben kolana | 122° | ok | ok | nie (tylko cywile) | nie | podwinięta lub krótka, but zostaje |
| 27 | tłok z przodu albo bęben | 138° | ok | ok | ok | raport | podwinięta lub krótka, bez buta |
| 28 | krążek kolana | 140° | próba (stołek) | ok | ok | 12 mm w udo | podwinięta lub krótka, bez buta |
| 29 | bęben kolana | 140° | ok | ok | ok | raport | podwinięta lub krótka, bez buta |
| 30 | bębny kolana i biodra | kolano 140°, biodro 118° | próba (siedzisko) | ok | ok | raport | krótka, bez buta |
| 31 | zakryty bęben | jak zdrowa | ok | ok | ok | raport | krótka, but zostaje |

„Raport” znaczy, że zdrowa noga też tu przenika sama siebie (obrys do 270 mm od osi [M]), więc wynik porównuje się z nią. Na drabinie kolano dochodzi do 114–138°, a stopa stoi 5 cm przed linią szczebli [K `rnd/clips/body-pose.ts:180`]; szeroka stopa z pozycji 25 i łuk płozy wymagają tam próby. Kto schodzi po drabinie, ma nogę z pozycji 21, 23, 24 albo 27.

## 8. Katalog: ręka i bark

Skróty kolizji: T telefon (łokieć 150°, nadgarstek 80°), B broń, D drabina, C ręka przy ciele.

**1. `palce-szyny`.** Dwa palce skrajne albo wskazujący ze środkowym. Każdy to trzy człony o boku 11 mm z sworzniem w osi kości palca, na opasce kłykci 14 mm. Napęd: cięgno po grzbiecie, zasłonięte listwą. Zakres 86°, między członami 3 mm przerwy po stronie wewnętrznej. B i D bez zmian, bo palce chodzą na zwykłych kościach. Rękaw bez znaczenia. Poziomy: 1 jeden palec krótszy o 12 mm i owinięty taśmą; 2 równe; 3 czarne tulejki bez przerw; 4 dwa złote pierścienie na skórze. Tylko na 3 m. Powód: ręka z prasy, warsztat.

**2. `palec-sonda`.** Wskazujący: długi człon Ø 13 mm z końcówką pomiarową 9 mm i małą lampką. Nie zgina się w ostatnim stawie, więc przy pełnej pięści wystaje 20 mm: w prawej ręce wyklucza broń krótką (spust), w lewej bez ograniczeń. Poziomy: 1 zwykła końcówka od miernika na opasce; 2 kapturek; 3 dwie końcówki i kod; 4 sonda chowana, widać złoty krążek w opuszce. Nosi technik sieci miejskiej, zawód ze skanera [K `packages/ui/src/i18n/pl/world.ts`, `scan.job.2`].

**3. `dlon-plytowa`.** Sprawdzona w próbie. Nadgarstek z bębnem Ø 44 mm, dłoń z dwóch płyt, pięć palców po 312 trójkątów. Zakres: nadgarstek 80°, od spodu ścięcie 45°. B: wnętrze dłoni ma zostać w odległości zdrowej, bo punkt chwytu jest stały (−18, 35, 10 mm) [K `rnd/loadout.ts:36`]. T: rekwizyt leży na płaskiej płycie. Poziomy: 1 bez osłony grzbietu, widać trzy cięgna; 2 jedna kremowa płyta; 3 płyta zlana z kłykciami, numer; 4 porcelanowy grzbiet ze złotą linią.

**4. `dlon-zebrowa`.** Pięć promieni śródręcza Ø 8 mm zbiegających się w kulistym nadgarstku Ø 30 mm, palce bez osłon. Prześwity 9–12 mm widać z 3 m; z 10 m zostaje dłoń węższa o 15 mm. Drobne prześwity w wersji odległej zamykają się ciemną płytką. B: na środku śródręcza podkładka 40 × 30 mm, żeby chwyt miał o co się oprzeć. D dobrze. Poziomy: 1 jeden promień z gwintowanego pręta i nakrętek; 2 komplet; 3 promienie spięte poprzeczką z numerem; 4 polerowane, z porcelanową podkładką.

**5. `chwytak-trojpalczasty`.** Trzy szczęki co 120° na głowicy Ø 60 mm: kciuk, wskazujący i serdeczny, na ich kościach, więc istniejące zaciskanie działa bez zmian. Kości małego i środkowego zostają puste, środkowa musi istnieć. Szczęka: dwa człony 26 × 18 mm z gumą. Trzy szczęki ściska jeden pierścień na głowicy. B: broń długa tak (lewa na łożu), krótka w prawej wymaga próby. T: telefon 70 mm mieści się między szczękami, ale nakładki muszą sięgnąć 35 mm; papieros nie. Poziomy: 1 szczęki różnej długości; 2 równe; 3 z żółtą kreską udźwigu; 4 smukłe 20 mm, matowa stal i złoty pierścień. Nosi: doker, operator dźwigu, zaplecze baru.

**6. `hak-dwudzielny`.** Dwa zagięte pręty Ø 9 mm, jeden stały, drugi na sworzniu z gumą, linka do opaski na ramieniu. Zacisk robi guma, linka otwiera. Ramię ruchome stoi na kości wskazującego z wagą 1; prześwit 0–40 mm. Lewa ręka: parasol tak, miska nie. Prawa: wyklucza broń, telefon i papierosa, więc generator daje go tylko po lewej, a `phoneTalk`, w którym lewa zgina się do 114° [M], zostaje bez zmian. Poziomy: 1 gumka z dętki; 2 dwie równe gumki i osłona sworznia; 3 klips na taśmę i numer; 4 ciemny brąz z uchwytem z drewna.

**7. `przedramie-listwowe`.** Dwie listwy 22 × 6 mm po bokach, 26 mm przerwy między nimi, 110 mm długości, na końcu lekka dłoń z czterema palcami bez osłon i kciukiem. Nie ma napędu w przedramieniu: nadgarstek obraca się na łożysku, listwy uginają się pozornie. Strona ciała: listwa w obrysie zdrowym (21–24 mm). T: brak objętości po stronie zgięcia, więc 150° bez kolizji. Poziomy: 1 listwy z obciętych drzwi auta, dwa kolory; 2 równe; 3 jedna szersza płyta z otworem 26 mm; 4 kompozyt z cienką złotą wstawką. Nosi kurier dronów. Prześwit czyta się z 10 m, gdy widać go z boku.

**8. `przedramie-bebnowe`.** Rdzeń r 16 mm i bęben Ø 96 × 55 mm na odcinku 170–225 mm od łokcia, przesunięty 20 mm na zewnątrz i 4 mm w tył. Na obwodzie pięć gniazd: latarka, wkrętak, szczypce, miernik, puste. Bęben obraca się tylko w spoczynku i nie potrzebuje animacji. Po stronie zgięcia 44 mm przy dopuszczalnych 45 dla 150° [obliczone]. C: 28 mm. Wyklucza długi rękaw i mocowanie opaski na tym przedramieniu. B: długa broń prawa ręka tak; w lewej bęben zderzy się z łożem, wymaga próby. Poziomy: 1 dwa gniazda puste, jedno zaklejone; 2 pełny komplet; 3 zakryty kaptur z numerem; 4 cienki pierścień 24 mm, a narzędzia pod skórzaną powłoką. Najsilniejszy znak z 25 m w ręce.

**9. `przedramie-harmonijkowe`.** Pięć pierścieni Ø 70→52 mm co 27 mm, między nimi fałdy r 24 mm. Pierścień to osobna sztywna część na `LowerArm`. Dłoń płytowa. Powód: hermetyczne, praca w wodzie. T i D bez kolizji, bo pierwszy pierścień jest dopiero 150 mm od łokcia. Kosztuje najwięcej z przedramion i ma słaby znak z 10 m, dlatego jest rezerwą. Poziomy: 1 łata z gumy i dwie opaski ślimakowe; 2 jednolite; 3 osłonięte dwoma pancernymi półpierścieniami; 4 fałdy z jedwabistej tkaniny między złotymi pierścieniami.

**10. `lokiec-krazkowy`.** Cięcie 45 mm nad i 55 mm pod osią łokcia, dłoń zdrowa. Bęben Ø 64 × 58 mm w osi, dwa kołnierze. Bęben współosiowy zakresu nie ogranicza, ogranicza go kołnierz:  dolny r 34 mm leży przy 55 mm, więc od ok. 117° dotyka górnego [obliczone]. Drabina i broń się mieszczą, telefon idzie w drugą rękę. Poziomy: 1 zawias z tarczą jak z drzwi; 2 bęben; 3 z ogranicznikiem i skalą; 4 gładki pierścień wtopiony w skórę. Powód: staw zużyty przy dźwiganiu.

**11. `reka-zebrowa-lokiec`.** Kołnierz na ramieniu, widelec, dwie szyny Ø 14 mm w rozstawie 42 mm, trzy poprzeczki i 28 mm pustego środka. Tłok przez łokieć z tyłu na zewnątrz: sworznie jak w rozdz. 4. Próba w wersji drugiej miała 0 mm przenikania do 120° i 2,1 mm przy 125° [F]. Powyżej 130° tłok kończy skok, więc klipy telefonu i papierosa wymagają obcięcia kąta albo drugiej ręki. Bez kości pomocniczych: bęben zamiast tłoka, szyny zostają. Poziomy: 1 tłok od siłownika drzwi, jedna szyna z rury; 2 komplet; 3 szyny w jednej ramie; 4 szyny polerowane, z porcelanowym nadgarstkiem.

**12. `reka-robocza-lokiec`.** Walec Ø 92 mm od 100 mm od łokcia do głowicy, bez zwężenia, mimośród 18 mm na zewnątrz; po stronie zgięcia spłaszczony do 27 mm na 100 mm i 46 mm na 175 mm. Chwytak trójpalczasty z pozycji 5, dwa krótkie siłowniki w obudowach przy głowicy. Sztywny pręt oporowy po zewnętrznej, zaczepiony w kołnierzu powyżej łokcia i kończący się przed osią, więc nie musi się wydłużać. T tylko drugą ręką, B długa tak, D tak. Poziomy: 1 przerobiona pneumatyka, spawy, brak osłony siłownika; 2 gładki walec; 3 graniaste, z napisem udźwigu 60 mm; 4 rzadki, węższy o 20 mm, czarny lakier.

**13. `reka-ciegnowa-lokiec`.** Lej z tworzywa na ramieniu, zewnętrzne zawiasy z krążkami Ø 40 mm po obu stronach łokcia, trzon Ø 30 mm, hak albo drewniana dłoń o stałym uchwycie. Taśma 22 mm po plecach do drugiego barku: tu na `UpperChest`, w razie kurtki pod spodem. Zakres 135°, blokada ręczna. Bez kości pomocniczych. C bardzo dobrze. Poziomy: 1 skórzany lej i sznur; 2 tworzywo cieliste; 3 służbowe nie występuje (firma nie daje mechanicznej, świadomy brak); 4 czerniony metal, laka i drewno, rzemieślnicza. Nosi ten, kto nie chce „ani grama” elektroniki.

**14. `reka-plytowa-bark`.** Istniejąca próba w czterech poziomach. Do poprawy z raportu: ciemna wnęka kołnierza na poziomie 1 i 2, ręka 75–78° od pozy T wchodząca w tułów na 7,6–19 mm [F]. Nowa reguła C (28–49 mm) ma to rozwiązać; jeśli nie, zostaje osobna decyzja o większym odchyleniu ręki w grze. Naramiennik 150 × 120 mm na `Shoulder`, który w grze stoi [K jw.], więc ramię uniesione do 90° chowa się pod nim: przerwa 14 mm.

**15. `reka-zebrowa-bark`.** Barkiem jest odkryty bęben Ø 84 mm bez naramiennika, z ramienia zostają dwie szyny. Reszta z pozycji 11. Różni się od 14 zarysem barku: okrągły, węższy o 40 mm. Poziomy: 1 bęben z obcego zestawu, większy; 2 komplet; 3 osłonięty półpierścień; 4 bęben porcelanowy.

**16. `reka-powlokowa-bark`.** Obrys zdrowej ręki, szczeliny w łokciu i nadgarstku zakryte. Powstaje z siatki zdrowej ręki, jak poziom 4 w próbie. Poziomy: 1 pożółkła powłoka w obcym odcieniu, z rozdarciem 60 mm na przedramieniu, przez które widać rdzeń; 2 jednolita, trochę za gładka, inny odcień niż ciało; 3 szara powłoka techniczna z numerem; 4 skóra i złota opaska 30 mm na barku, porcelana dla nielicznych. Z 25 m niewidoczna i taka ma być.

**17. `reka-harmonijkowa-bark`.** Dwanaście pierścieni od barku do nadgarstka, środkiem linka. Łokieć bez osi: trzy środkowe pierścienie dzielą zgięcie wagami 25/50/75%, co przy 110° daje po 27° na każdą z czterech przerw. Przy rozstawie 27 mm pierścienie mogłyby mieć wtedy r do 55 mm, a mają 33, więc się nie zderzą [obliczone, bez uwzględnienia ściskania od mieszania wag]. Fałdy po stronie zgięcia zachodzą na siebie. To jedyna pozycja, w której waga nie jest sztywna. Palce bez osłon. Poziomy jak 9.

**18. `naramiennik-plytowy`.** Zdrowa ręka, na barku płyta 150 × 120 mm na kołnierzu obejmującym bark, skóra pod nią zostaje. Napęd wspomagający z tyłu, bez ruchu. Łączy się z `plyta-barku` i `stelaz-plecowy` z projektu elementów (tam jest odciążenie klatki). Poziomy: 1 jeden bark i pas spinający pod drugą pachą; 2 klips; 3 numer 60 mm; 4 porcelanowa muszla. Różni się od 14 tym, że ręka jest zdrowa.

**19. `gniazdo-barku`.** Brak ręki. Płyta barku z gniazdem Ø 58 mm, klapka, trzy przewody 60–120 mm. Pusty rękaw nie wchodzi w grę, bo dłoń trzymałaby rekwizyty w powietrzu: generator daje tę pozycję tylko rolom bez rekwizytów i z jedną ręką w użyciu, wyklucza drabinę, broń długą i skrzynię. Tło: Nobu ma pusty rękaw i kable z ramienia [K `packages/narrative/ink/pl/enc-shinsekai.ink:7-10`]. Poziomy: 1 kable w taśmie; 2 zaślepka seryjna; 3 zaślepka z kodem, czeka na wymianę; 4 gładki krążek ze złotą obwódką, ręka zdjęta na noc.

## 9. Katalog: noga

Skróty: S siad 83°, K kucanie, R bieg, P podłoga.

**20. `przodostopie-listwowe`.** Od połowy stopy: listwa 70 × 8 mm wygięta w górę o 20 mm na końcu, na mankiecie śródstopia. Pięta zdrowa. P: listwa na 0 mm w dwóch punktach. But zdjęty. Tylko 3 m. Poziomy: 1 wycięta ze starej opony; 2 równa; 3 z podeszwą antypoślizgową; 4 dwa palce rozdzielone jak w skarpecie z osobnym palcem.

**21. `stopa-plytowa`.** Kołnierz 60 mm nad kostką, bęben kostki Ø 56 mm, który w grze nie pracuje, więc ma ograniczniki po obu stronach i wygląda na zablokowany, stopa z trzech brył: pięta, śródstopie, palce, 250 × 95 mm. P: płaska podeszwa, faza 4 mm. R i K bez zmian wobec zdrowej. Poziomy: 1 stara podeszwa buta przyklejona pod płytą; 2 komplet; 3 stalowy nosek z numerem; 4 niska, z rzeźbionym łukiem i porcelaną. Nogawka `podwinięta` nad kostkę.

**22. `podudzie-ploza`.** Lej do 150 mm pod kolanem, z tyłu wycięty do r 45 mm, dalej jedna listwa 60 × 9 mm: cofa się na 90 mm za oś w połowie i wraca pod śródstopie, 380 mm łuku. Odległość wybrzuszenia od kolana 300 mm, a reguła przy 140° pozwala tam na 109 mm, więc R przechodzi. K 151°: dopuszczalne 78, więc 12 mm wejdzie w udo, tylko raport. P: styk 50 mm pod śródstopiem, guma 8 mm, brak pięty. W spoczynku postać na dwóch płozach wygląda niestabilnie, więc tłum dostaje jedną. S dobrze. Poziomy: 1 resor piórowy z auta, dwie blachy; 2 jedna listwa; 3 szersza 76 mm z otworem; 4 czarny kompozyt ze złotym brzegiem i dopasowanym lejem. Najsilniejsza sylwetka za najmniej trójkątów.

**23. `podudzie-kolek`.** Lej, rura Ø 34 mm, gumowa stopka Ø 70 mm z boku ucięta. Amortyzator: krótka sprężyna w rurze, bez ruchu. P: stopka pod osią kostki. S, K, R bez ryzyka, bo jest cieńsza od nogi. Poziomy: 1 rura rusztowania i korek; 2 anodowana z regulacją długości (dwa zaciski); 3 z małą płytą stopy 90 mm; 4 toczony drewniany trzon z mosiężną stopką. Jest świadomie zwykła: bez dziwnych gestów i bez komentarza w dialogach.

**24. `podudzie-piszczelowe`.** Płyta piszczeli 90 × 260 mm z przodu i boków, tył otwarty, widać rdzeń r 22 mm i jeden płaski amortyzator osadzony obiema końcami w podudziu. Łydka zatem **nie wypełnia** obrysu: tył r 26 mm od 130 do 200 mm, dalej do 45 mm. R: dopuszczalne przy 130 mm 47, zapas 21 mm. Stopa z pozycji 21. Poziomy: 1 płyta z obcego kompletu, przykręcona za wysoko o 20 mm; 2 równa; 3 zlana ze stopą, numer 60 mm; 4 porcelana z cienkim złotym pęknięciem. Odróżnia się od żebrowej pełnym przodem.

**25. `podudzie-podporowe`.** Dwa pionowe siłowniki Ø 38 mm po bokach rury, sworznie na płycie pod lejem i na stopie, więc nie przechodzą przez staw i stoją. Stopa 260 × 150 mm z dwoma wysuniętymi łapami. C/uda: siłownik wewnętrzny leży 45 mm od osi, środek ciała 66 mm od osi. Stopa wystaje do wewnątrz tylko 50 mm, na zewnątrz 100. P: cztery punkty. R: tył r 40 mm od 160 mm, dopuszczalne 58. Tylko jedna na osobę, spodnie `podwinięte` albo `krótkie`. Poziomy: 1 stopa z żebrowanej blachy, dwa różne siłowniki; 2 komplet; 3 żółte łapy i napis; 4 nie ma (nikt nie zamawia podpory na miarę, świadomy brak). Nosi doker, magazynier.

**26. `kolano-krazkowe`.** Cięcie 90 mm nad i 90 mm pod kolanem, stopa i but zdrowe. Bęben Ø 96 × 88 mm, osłona rzepki na podudziu, w tył nic. K: kołnierze r 50 mm dotykają się od ok. 122° [obliczone]. Tłum mieści się, walka nie, więc tylko dla cywilów. S dobrze. Poziomy: 1 opaska z drugiego kompletu; 2; 3 z ogranicznikiem i skalą; 4 pierścień złoty na skórze 14 mm. Powód: kolana po latach noszenia.

**27. `noga-zebrowa-kolano`.** Kołnierz, widelec, dwie szyny Ø 16 mm w rozstawie 50 mm, prześwit 34 mm na 250 mm, stopa z belek z dwoma palcami. Tłok przez kolano z **przodu** (z tyłu brak miejsca przy 117°): sworznie na udzie i na dźwigni 40 mm przed osią. Skok trzeba policzyć w partii. Bez kości pomocniczych bęben. K do 138° przy szynach 20 mm za osią. Poziomy: 1 jedna szyna z ramy roweru; 2; 3 trzecia szyna i osłona tłoka; 4 dwie wygięte listwy z porcelanową stopą.

**28. `noga-ploza-kolano`.** Pozycja 22 z krążkiem kolana Ø 72 mm i lejem na udzie. Dwie wersje dzielą płozę i różnią się górą: pusty odcinek zaczyna się przy samym kolanie. R: wybrzuszenie to samo. Nie dla ról siedzących długo: przy siadzie 83° płoza wystaje 90 mm w tył i może wejść w nogę stołka, do próby. Poziomy jak 22 i osobny znak: 1 zawias bez osłony, 4 krążek ze złotą obwódką.

**29. `noga-schowkowa-kolano`.** Kolano w bębnie Ø 90 mm, na zewnętrznej stronie podudzia skrzynka 70 × 200 × 45 mm z klapką, stopa z dwóch płyt. Skrzynka od 90 do 290 mm pod kolanem, tylko na zewnątrz: 75 mm od osi. Do środka obrys zdrowy. R: tył r 32 mm od 90 mm, dopuszczalne 33. Poziomy: 1 brak klapki, w środku butelka i klucz; 2 klapka; 3 plomba i numer; 4 szuflada bez szczeliny, sam złoty zamek. Nosi serwisant i kurier.

**30. `noga-plytowa-biodro`.** Misa na `Hips` 40 mm pod kością biodrową, z przodu wycięta na szerokość 120 mm; bęben biodra Ø 90 mm **na zewnątrz**, na poziomie osi stawu. Uda dwie płyty, z tyłu płaska poduszka do siedzenia. S: przód uda na 100 mm od biodra ≤ 87 mm dla 98° [obliczone]. K 118°: ≤ 60, przód 60 na 100 mm zgodnie z wycięciem. C/uda: do środka 60→50 mm. Kolano i podudzie z 24. Poziomy: 1 misa na pasach przez drugie udo; 2; 3 zlana z pasem na sprzęt; 4 jak rzeźba, porcelana i złoto. Dół: krótki.

**31. `noga-powlokowa-biodro`.** Obrys zdrowej nogi, stopa w zwykłym bucie, jedyna noga z butem na obu stopach. Poziomy: 1 pożółkła, pęknięta za kolanem; 2 równa, bez pieprzyków i cieni; 3 szara z numerem na łydce; 4 skóra i złota opaska 30 mm nad kolanem. Pod długimi spodniami niewidoczna, więc generator daje ją tylko z krótkim dołem.

## 10. Łączenie, wykluczenia i kto nosi [P]

- Najwyżej jedna duża proteza (od barku, od łokcia, od kolana, od biodra) i dwie częściowe na osobę. Postać nazwana może mieć więcej.
- Obie strony tej samej kończyny: ta sama rodzina i ten sam poziom, wyjątek poziom 1, gdzie obce części są zasadą.
- Suma trójkątów liczy się dla całej postaci. Dwie ręce płytowe to +3000 według rozpisu, a do +5800 w wykonaniu z próby; razem z figurą ok. 15 000 [M] i elementami z drugiego projektu trzeba sprawdzić 24 000.
- `hak-dwudzielny`, `palec-sonda` tylko w lewej, `gniazdo-barku` tylko w roli bez rekwizytów. Rekwizyty bierze prawa, miskę lewa [K `rnd/activity-props.ts:85`], parasol lewa [K `rnd/crowd-pose.ts:120`].
- Rodzina × zawód: port i dźwig Imadło; kurierzy Resor; technik Rewolwer; ochrona Blok (poziom 3); klinika i biura Powłoka; bezrobotni i starsi Cięgno; studenci cybernetyki i mechanicy Żebro; kanały i nabrzeże Harmonia. Zawody ze skanera istnieją w grze [K `packages/ui/src/i18n/pl/world.ts`, `scan.job.*`].
- Proteza z powodu pracy, wypadku, choroby albo wyboru; nikt w dialogach nie komentuje jej z litością ani żartem. Tylko dorośli.
- Wytwórcy (NEUROTEK, SYNAPSE i warsztaty w grze) mogą mieć własny kolor opaski w palecie; bez nowego materiału.

## 11. Kolejność budowy [P]

Każda partia ma jedną nową konstrukcję i korzysta z gotowej poprzedniej. Czas pracy 1–2 h na partię jest celem ze zlecenia, nie pomiarem.

| Partia | Zawartość | Nowa konstrukcja | Potrzebuje |
|---|---|---|---|
| **N1** | 23 `podudzie-kolek`, 21, 20 | cięcie nogi, zdjęcie buta z jednej strony, nogawka `podwinięta` | nic |
| **N2** | 22 `podudzie-ploza`, 28 | listwa po łuku, krążek kolana | N1 |
| **P1** | 1, 2 | palce na kościach | nic |
| **P2** | 3, 4 | kołnierz przedramienia, dłoń | P1 |
| **P3** | 5, 6 | szczęki na kościach palców | P2 |
| **N3** | 24 | płyta z przodu, tył otwarty | N1 |
| **P5** | 8 | bęben mimośrodowy | P2 |
| **P9** | 14 (poprawki), 18, 19 | bark i odstęp od ciała | gotowa próba |
| **N4**, **N5** | 25; 26 i 29 | podpory; bęben kolana, skrzynka | N1 |
| **P4**, **P8** | 7; 12 i 13 | listwy; walec, lej z taśmą | P2, P3 |
| **P7**, **N6** | 10 i 11; 27 | tłok przez staw | kości pomocnicze |
| **N7**, **P10** | 30 i 31; 15 i 16 | misa biodra, powłoka z siatki ciała | N3, P9 |
| **P6** | 9 i 17 | pierścienie, wagi mieszane | P2 |

Pierwsza trójka, która najbardziej zróżnicuje ulicę: N1, N2, P5. Pozycje do odpuszczenia, gdyby katalog trzeba było skrócić: 9, 20, 10, 15.

**Odbiór każdej partii.** Pozy: łokieć 0, 60, 110, 150; nadgarstek 80; ręka 8° od pionu na obu ciałach; kolano 0, 83, 117, 138, 151; biodro 90, 118; pełna pięść. Próg [F]: do 3 mm w miejscu widocznym, 8 mm w zasłoniętym, powyżej 138° i 125° w łokciu tylko raport. Styk z podłogą: najniższy punkt od 0 do 2 mm w pozie spoczynkowej. Zrzuty z 3, 10 i 25 m, z różnicą wobec zdrowej kończyny i między poziomami.

## 12. Dlaczego się nie powtarzają

Różnica musi być w bryle: prześwit na wylot (7, 11, 15, 27), brak objętości (6, 13, 19, 23), łuk (20, 22, 28), najgrubszy punkt w połowie (8), stała grubość (9, 12, 17), masa na końcu (5, 25), masa na barku (14, 18), masa z boku (29), pełny przód (24, 30), obrys zdrowy (16, 31). Trzy pary są najbliżej siebie i mają rozstrzygnięcie: 22 i 28 dzielą płozę, różni je kolano; 11 i 15 dzielą przedramię, różni je bark; 14 i 18 dzielą naramiennik, różni je ręka. Przy scalaniu katalogu można je zapisać jako jedną pozycję z dwoma cięciami.

Kształty wyprowadzono z funkcji i z pomiarów klipów. Nie wzorowano ich na żadnej postaci, marce ani projekcie; przed budową partii wystarczy porównać obrys z najbardziej znanymi projektami cyberpunku i odrzucić podobny.

## 13. Czego nie wiadomo

1. Nic nie było budowane. Trójkąty, odstępy i czytelność z 10 m to obliczenia i oceny, nie rendery.
2. Uchwyt broni i telefonu w chwytaku, haku i dłoni żebrowej nie był sprawdzany w grze.
3. Nogi nie mają żadnej wcześniejszej próby, więc ich szacunki są mniej pewne niż ręki.
4. Pomiary pochodzą z dwóch ciał (`ganger`, `base-female`) i nie obejmują nowych głów ani skrajnego `build` 0,8 i 1,25.
5. Nie wiadomo, czy cięcie nogawki po jednej stronie da się zrobić na siatce spodni VRoid bez poprawiania ręcznie.
6. Łączny koszt klatki przy tłumie z protezami i proporcje wersji odległych wymagają pomiaru.

**Decyzje, których projekt nie podejmuje sam:** (a) krok w silniku dla tłoka przez staw albo rezygnacja z niego; (b) większe odchylenie rąk w grze dla szerokich barków; (c) wyłączanie telefonu i papierosa w ręce z protezą, która nie zgina się do 150°.
