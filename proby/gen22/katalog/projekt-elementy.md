# Projekt: pojedyncze elementy na głowie, szyi, tułowiu, plecach i skórze (22.12)

Zakres: 40 elementów bez kończyn. Etap projektu: nic nie zbudowałem ani nie wyrenderowałem.
Oznaczenia: **[F]** fakt z kodu, tekstu gry albo próby (z miejscem), **[M]** mój pomiar z plików VRM w tym kroku (`elementy-pomiar/pom.py`, wynik `pom.txt`), **[P]** propozycja. Wszystkie wymiary elementów, liczby trójkątów, ceny świecenia i opisy poziomów są [P], jeśli nie napisano inaczej.
Skróty ścieżek: `rnd` = `packages/engine/src/renderer`, `npr` = `packages/engine/src/npr`, `ink` = `packages/narrative/ink/pl`.

## 1. Najważniejsze wnioski
1. **Trzy nośniki zamiast jednego:** rysunek na skórze (0 dodatkowych trójkątów), płytka po powierzchni (do 12 mm wysokości) i bryła. Na 40 elementów 7 to rysunek na skórze albo oku, z tego 4 nie dodają ani jednego trójkąta. Dzięki temu tani w liczbie trójkątów drobiazg nie konkuruje z dużą bryłą.
2. **Z 10 m działa 16 elementów** (tabela w rozdz. 5). Reszta jest świadomie na 3 m albo na rozmowę. Zmierzona próba to potwierdza: same drobne gniazda dawały z 10 m 13 pikseli, a zestaw panel, moduł ucha, gniazdo i złącze szyi 119 [F: `modyfikacje/raport.md`, „Liczby”].
3. **Mimika wyznacza granice.** Mrugnięcie i samogłoski ruszają konkretne pola twarzy [M, rozdz. 2]. Sztywna część nie może na nich leżeć, chyba że dostaje własny ruch (żuchwa) albo zastępuje oko w całości (oprawa).
4. **Świecenia w plikach postaci dziś nie ma jak zrobić.** Shader czyta z materiału postaci tylko teksturę bazową, a mapy świecenia są usuwane (`rnd/model-library.ts:264-270`). Potrzebny jest jeden mały krok w silniku (rozdz. 4). Bez niego każde światełko to osobna siatka i osobne wywołanie rysowania.
5. **Kołnierz, kaptur, kask i chusta zakrywają więcej, niż się wydaje.** Dlatego każdy element ma w tabeli 6 wynik dla 12 rzeczy noszonych: zostaje, zakryty, wycięcie, przesunięcie albo wykluczenie.

## 2. Ograniczenia, z których wynikają wymiary
### Czytelność (1920 × 1080, 80° w poziomie, obliczone)
| odległość | 1 piksel | 3 piksele | uwaga |
|---|---|---|---|
| 1,6 m (rozmowa) | 1,4 mm | 4 mm | linie rysowane od 3 mm |
| 3 m | 2,6 mm | 8 mm | próg z briefu |
| 10 m | 8,7 mm | 26 mm | próg z briefu |
| 25 m | 21,9 mm | 66 mm | tylko masa na barku, plecach albo wokół szyi |

- Kontur modelu ma 6 mm (`rnd/model-library.ts:276`) i dokłada się z obu stron cienkiego kształtu. Pręt anteny o średnicy 10 mm ma więc z daleka ok. 22 mm, czyli 2–3 piksele z 10 m. Ten sam kontur zlewa gęste szczeliny w czarną plamę [F: `modyfikacje/raport.md`, „Co się nie udało”], więc szczelina w bryle na 10 m ma co najmniej 18 mm albo jej nie ma.
- **Tłum ma dziś kontur 18 mm, trzy razy grubszy** (`rnd/crowd-views.ts:224` bierze domyślną wartość z `npr/outline.ts:4`). Mieszkańcy z generatora muszą dostać 6 mm, bo przy 18 mm znika każdy element z rozmiarów D i S.
- Telefon ma mniej pikseli, więc progi są tam gorsze. Nie policzyłem ich.

### Wymiary ciała [M] (mm, `ganger.vrm` / `base-female.vrm`; to dzisiejsze pliki, nie nowe głowy)
| miejsce | wartość |
|---|---|
| szerokość głowy z uszami na wysokości oka | 222 / 215 |
| szerokość czaszki 40 mm nad okiem | 185 / 181 |
| szyja w połowie, szerokość | 86 / 66 |
| kość głowy → wysokość oka | 63 / 62 |
| odstęp kość szyi → kość głowy | 89 / 73 |

Nowe głowy (droga B z ADR-0132) będą węższe w stosunku do ciała. Elementy mają więc **kotwice**, a wymiary podaję w milimetrach dla dorosłej głowy; każdy element ma dopuszczalną skalę 0,9–1,1, a nie rozciąganie w jednej osi.

### Strefy mimiki [M] (gdzie skóra rusza się o ponad 0,5 mm)
Układ: x od środka twarzy, y od wysokości oka, w mm. Zmierzone na czterech plikach (`ganger`, `base-female`, `kurosawa`, `seki`).
| strefa | zasięg | największy ruch | skutek |
|---|---|---|---|
| **oko** (`blink`) | \|x\| do 79, y od −20 do +24 | 22–23 mm | nic sztywnego, chyba że element zastępuje całe oko |
| **usta** (`a i u e o`) | \|x\| do 44, u `ganger` i `kurosawa` żuchwa do 63; y od −50 do −112 | 13–20 mm | nic sztywnego bez własnego ruchu |
| wolne | skroń i bok głowy za \|x\| 80; pas policzka y −22 do −48; czoło od y +28; cała potylica | 0 | tu siadają płytki |

- Gra rusza tylko `blink` i pięcioma samogłoskami (`rnd/vrm-meta.ts`, `FACE_SHAPES`; `rnd/face.ts`). Mrugnięcie co 2–6 s (`rnd/face.ts:5`), mowa zmienia sylabę co ok. 0,11 s. Miny uśmiechu i gniewu w kodzie nie działają (ADR-0132, „Kontekst z kodu”).
- [P] Generator ma liczyć te strefy sam z kształtów twarzy każdej głowy (próg 0,5 mm) i odrzucać element, który w nie wchodzi. Liczby z tabeli są punktem startu, a nie stałą.

### Ruch szyi w klipach gry
Z `pomiar/katy_glowy.txt` (głowa względem klatki). W stopniach, mieszkaniec stojący, rozmawiający i z telefonem: do przodu 45 (`phoneText`, `tablet`), do tyłu 24 (`talkLongNod`), na bok 27 (`talkNo`), skręt 43 (`talkAnnoyed`). W walce i upadku dużo więcej (skręt do 102, `takedownHeld`).
Skutki [P]:
- Element leży po jednej stronie szyi: albo jedzie z kością głowy, albo z kością szyi. Granica jest w połowie między `J_Bip_C_Neck` i `J_Bip_C_Head`.
- Przewód z głowy do szyi przy skręcie 43° zmienia odległość końców o ok. 60 mm (gniazdo 90 mm od osi, obliczone). Dlatego przewody domyślnie łączą dwa miejsca na tej samej kości. Wyjątek to postacie nazwane z łańcuchem `J_Sec_*` (ADR-0132 pkt 8).
- Pozy odbioru dla szyi: +45, −24, bok 27, skręt 43 bez widocznego przenikania; pozy walki tylko raportowane.

### Ubrania i nakrycia głowy
Zasięg liczony z kodu dla figury o dopasowaniu 1, w mm nad kością głowy (oko jest na 62–63):
| rzecz | miejsce w kodzie | co zakrywa |
|---|---|---|
| hełm | `rnd/garment-addons.ts:26,66` | kopuła: przód od 106, bok od 66, tył od 27; półszerokość 122 |
| czapka | `rnd/model-accessories.ts:59` | przód od 146, bok od 130, tył od 113; półszerokość 125 |
| chusta | `rnd/model-accessories.ts:100` | przód od 115, bok od 48 plus klapy do −60 przy x ±110, tył od −17: **uszy, żuchwa z boku i kark znikają** |
| wizjer | `rnd/garment-addons.ts:36,60` | opaska o promieniu 106 na wysokości ok. 55–95, do 75° w bok |
| maska | `rnd/model-accessories.ts:67` | promień 92, od −6 do 58, do 83° w bok |
| okulary | `rnd/model-accessories.ts:47` | zauszniki przy x ±79 na wysokości 74 |
| szal | `rnd/model-accessories.ts:87` | barki, obojczyki i kark |
| plecak | `rnd/model-accessories.ts:74` | łopatki i środek pleców |
| broń na plecach, tylko uzbrojeni | `rnd/loadout.ts:168-172` | skos między łopatkami |

- Bok hełmu ma półszerokość 122, a czaszka ok. 92, więc **płytka na skroni może wystawać do 20 mm i mieści się pod hełmem** (10 mm zapasu, obliczone, bez próby).
- Hełm nie chowa dziś włosów (`gen22/stroj/WYMAGANIA.md`, „Kamera i ekwipunek”). Nakrycia z generatora (E10) powinny czytać tę samą tabelę wyników co elementy.
- Obie rodziny nakryć wiszą na kości głowy albo klatki; silnik zna tylko te dwa miejsca (`rnd/model-rig.ts:36`). Elementy z generatora są w pliku osoby z wagami, więc tego limitu nie mają.

## 3. Wspólna konstrukcja [P]
### Trzy nośniki
| nośnik | budowa | koszt | gdzie |
|---|---|---|---|
| **R, rysunek** | trójkąty skóry pod wzorem dostają inne UV: pole ze wspólnego atlasu modyfikacji. Skóra pod wzorem nie jest dublowana, więc nic nie miga | 0 trójkątów, dodatkowe wierzchołki na brzegu pola | szwy, łaty, ścieżki, tatuaż, soczewka |
| **P, płytka** | obrys rzutowany na skórę promieniami, grubość 3–12 mm, ścięta krawędź 3 mm, skóra pod spodem usunięta, brzeg z ramką | 80–300 | panele, porty, klapy |
| **B, bryła** | części z biblioteki `modyfikacje/v2/bryly.py` (toczenie, skorupa, klocek, rura) na płytce montażowej | 200–1900 | moduł ucha, grzebień, kręgosłup |

- Rysunek w kolorze skóry musi brać odcień z palety osoby, a metal nie. Atlas potrzebuje znacznika „barwione / własny kolor”. Wzorzec jest w kodzie miasta: alfa 0,5 znaczy „barwione kolorem wierzchołka” (`npr/toon-shader.ts`, blok `CITYKIT`, linie 322–332). Decyzję podejmuje projekt techniczny.
- Każda bryła stoi na płytce montażowej z ramką. Nic nie wyrasta prosto ze skóry i nic nie unosi się nad włosami (reguła 2 i 8 z `modyfikacje/raport.md`).
- **Wagi:** cały element ma jeden zestaw wag. Głowa: waga 1 na `J_Bip_C_Head`. Tułów: jeden zestaw wzięty ze skóry pod środkiem elementu, jak segment kręgosłupa w próbie.
- **Nazwy materiałów mają znaczenie.** Materiał z `face`, `eye`, `lash`, `brow` albo `mouth` w nazwie nie dostaje konturu (`rnd/model-library.ts:190`), a `tops`, `bottoms`, `_HAIR` i `_SKIN` zmieniają rolę (`rnd/model-library.ts:149-150`). Mechanika nie może się więc nazywać np. `MECH_EyeRing`.

### Kotwice
`tęczówka L/P`, `oczodół L/P`, `skroń L/P`, `ucho L/P`, `ciemię L/P`, `strzałka` (środek czaszki od czoła do potylicy), `kąt żuchwy L/P`, `podbródek`, `krtań`, `bok szyi L/P`, `kark górny`, `kark dolny`, `obojczyk L/P`, `mostek`, `bark-pierś L/P`, `żebra L/P`, `bok pasa L/P`, `łopatka L/P`, `C7` (wystający kręg u nasady szyi), `lędźwie`. Kotwica to punkt, normalna i kierunek „w górę”, liczone z kości i jednego rzutu promienia na skórę. **Jedna kotwica mieści jeden element**, stąd biorą się wykluczenia. Kabel do pasa leży na `bok pasa`.

### Włosy
Trzy wyniki, wybierane przez kartę elementu:
- **wygolone pole:** kępki włosów z korzeniem w obrysie elementu + 8 mm znikają, a skóra dostaje cień zarostu 1–2 mm rysunkiem. Wymaga włosów z osobnych pasm albo czapki włosów z wycięciem w UV;
- **rozchylenie:** pasma ze środkiem bliżej niż 12 mm od elementu dostają odgięcie na zewnątrz w spoczynku. Tylko fryzury do ramion;
- **zakryte:** element jest pod włosami i nie jest budowany w siatce. Wtedy nie liczy się jako modyfikacja widoczna.
Sprężyny włosów odbijają się od kul zapisanych w pliku (`rnd/spring-bones.ts:92-102`), a kula, w której pasmo zaczyna, jest pomijana (`rnd/spring-bones.ts:208`). Element wyższy niż 15 mm dostaje więc własną kulę dodaną przez generator, a włosy w spoczynku muszą leżeć poza nią.

### Cztery poziomy jako parametry
Element nie pyta o numer poziomu. Czyta rekord; wartości startowe:
| parametr | z odzysku | seryjny | służbowy | na miarę |
|---|---|---|---|---|
| `wystaje` (mnożnik wysokości nad skórą) | 1,3 | 1,0 | 0,8 | 0,35 |
| `obrys` | prostokąt po innym sprzęcie, obrót 6–12° względem ciała | owal zgodny z kością | kanciasty, 8 boków, symetryczny | dokładnie po kształcie ciała |
| `styk` | klamry i blizna 6–10 mm | ramka na 2–4 śrubach | czarna uszczelka 4 mm | linia 2–3 mm bez uskoku |
| `szpara` / `szczelina główna` | 2–5 mm / otwarta, widać wnętrze | 1,5 mm / jedna | 0 / zakryta | 0 / brak |
| `przewody na wierzchu` | 1–2 | 0 | 0 | 0 |
| `części z innego kompletu` | 1–2 | 0, czasem wymieniona klapka | 0 | 0 |
| `znak` | zdrapana tabliczka albo numer mazakiem | marka 6–9 mm | numer 12–34 mm, kod | ukryty, 4–6 mm |
| `zużycie` | 1,0 | 0,6 | 0,3, tylko krawędzie | 0 |
| `światło` | bursztyn, słabe, czasem martwe | seledyn | cyjan, stałe | ciepła biel, tylko w użyciu |

Paleta z próby rąk po poprawkach [F: `poziomy/parametry.py`, `KOLORY`]: 1 rdzeń `#2b2f36`, zieleń `#5f7f78`, taśma `#c96a3a`; 2 szary plastik `#bcc0bb`, pomarańcz `#d9622b`, miedź `#c8783a`; 3 niebieski `#3b618f`, biały pas `#d5dbe0`; 4 kolor skóry ze złotem `#c79a4b`, porcelana `#e6e9f0` tylko dla nielicznych (podział przyjęty przez użytkownika, ADR-0132). Złoto tylko na poziomie „na miarę”. Skorupa ma być o 12–15 jednostek L ciemniejsza od skóry; przy ciemnych karnacjach z palety `SKIN` (`rnd/crowd-look.ts`) odwrotnie, jaśniejsza. **Tego żadna próba nie sprawdziła**, wszystkie były na jasnej skórze.

W kartach niżej podaję tylko to, co poziom zmienia **w kształcie albo wyposażeniu**. Kolor i zużycie wynikają z tabeli.

## 4. Światło
**Fakty z kodu**
- Materiał postaci ma jeden kolor świecenia na całość (`emissiveColor`, `npr/toon-material-factory.ts:107`), więc nie da się nim zapalić samej diody.
- Tłum i dekoracje mają gotowy sposób: wierzchołek z alfą 0 świeci własnym kolorem (`npr/toon-shader.ts:351-355` i `497-500`; tłum używa go do lamówek, `rnd/crowd-puppet.ts:214-235`; ustawienie `vertexFlags` w `npr/presets.ts:82`).
- Pliki VRM tracą kolory wierzchołków przy wczytaniu (`rnd/model-library.ts:420`, powód G-474), więc ten sposób dziś w nich nie zadziała.
- Miasto przygasza światła w dzień do połowy (`selfLit` od 1 w nocy do 0,5 w dzień, `npr/toon-city.ts:14`, `rnd/city-kit.ts:303`). Dla postaci wartość jest ustawiana raz na 1 (`npr/toon-material-factory.ts:113`) i nie znalazłem miejsca, które ją później zmienia.
- Poświata (`GlowLayer`, `rnd/stage.ts:74`) czyta `emissiveColor` i `emissiveTexture` materiałów (`rnd/city-kit.ts:166-168`). Świecenie z wierzchołków w niej nie uczestniczy.
- Wszczep oczu Seki to dziś dwie osobne bryłki z materiałem `heroineVisor` (`rnd/loadout.ts:411-433`), czyli dwa wywołania.

**Propozycja**
1. Świecące pole to osobne wierzchołki z alfą 0. Potrzebny krok w silniku: plik z generatora (rozpoznany po znaczniku w `extras`) zachowuje kolory wierzchołków i dostaje `vertexFlags`, a kolory są zawsze poprawnie wypełnione. Jedno wywołanie rysowania się nie zmienia. To zmiana w cudzym obszarze (Rendering), więc idzie do projektu technicznego.
2. Poświata jest **narysowana**: ciemna ramka i jeden jaśniejszy pierścień skóry wokół lampki. Prawdziwą dostają najwyżej postacie nazwane.
3. Dzień i noc: ta sama reguła co w mieście, 1 w nocy i 0,5 w dzień. W dzień lampka jest kolorowym szkłem, a w nocy świeci.
4. **Limit na osobę: jeden świecący element, razem do 4 cm².** Wyjątki: tusz reaktywny i ścieżki, które są cienkie, i wtedy na osobie nie świeci nic innego. Na ulicy świeci mniej więcej co czwarta osoba z modyfikacją.
5. Kolor mówi o stanie, a nie o modzie: seledyn `#7dffe4` działa (seryjny), cyjan `#45e8ff` sprzęt firmy, bursztyn `#ffbf4a` wymaga serwisu (z odzysku), ciepła biel `#fff6ec` tylko w użyciu (na miarę). Czerwony zostaje przeciwnikom (maska gangu `#ff2b3a`, `npr/presets.ts:51`), żeby mieszkaniec nie wyglądał jak cel.
6. Miganie tylko jako powolne pulsowanie z okresem od 2 s i zmianą o najwyżej 40%; nic nie błyska szybciej niż 3 razy na sekundę.

## 5. Katalog
Rozmiar: **D** drobiazg (rozmowa), **S** średni (3 m), **B** duża bryła (10 m). Trójkąty: pełna wersja, od poziomu 1 do 4; liczby są szacunkami z rozmiarów części w próbie (panel, moduł ucha, gniazdo i złącze szyi razem 1420, kręgosłup 5532 w geometrii i 1892 w teksturze [F: `modyfikacje/raport.md`]). „Rdzeń” to propozycja do katalogu, „rezerwa” wchodzi, gdy zostanie czas.

### 5.1 Oczy i oprawy
**1. `oko-soczewka`, wymienione oko.** D, nośnik R, rdzeń. Kość `J_Adj_L_FaceEye` / `R`, pole tęczówki. 0 trójkątów, pole atlasu 64 × 64.
- Rysunek: pierścienie przysłony i mały ząb zamka na obwodzie, błysk prostokątny zamiast owalnego. Powieka i mrugnięcie działają bez zmian.
- Poziomy: 1 tęczówka w innym kolorze i rozmiarze niż drugie oko (8 zamiast 11 mm), widoczny pierścień; 2 jednakowe oczy z drobną skalą na obwodzie; 3 jednolity ciemny dysk z cienkim cyjanowym łukiem; 4 naturalna tęczówka, zdradza ją tylko przesłona w kształcie listków, gdy patrzy się z 1 m.
- Powód: „Oczy z zoomem” w ofercie sklepu (`ink/sellers.ink:580`), reklama chromowanych oczu w metrze (`ink/metro.ink:75`).
- Światło: łuk 1 mm, tylko poziom 3, noc.
- Granica: **nie robimy pary jednolitych jasnych krążków bez tęczówek** u ochroniarza ani żołnierza, bo to znak rozpoznawczy znanej postaci.

**2. `oko-oprawa`, tubus w miejscu oka.** S, B z odległości portretu, rdzeń (Genzō: „jedno oko z widzeniem w nocy, w grubej oprawie z drona”, ADR-0132). Kość `J_Bip_C_Head`. 260 / 220 / 200 / 140.
- Pierścień 44 mm na krawędzi oczodołu, tubus 30 mm, wystaje 18 mm. Zastępuje całe oko, a skóra powieki pod nim znika. Strefa mrugnięcia sięga x 79, więc pierścień ma kołnierz do 60 mm, a zmarszczka powieki poza nim zostaje nieruchoma po tej stronie (osobny kształt `blink` bez tej połowy).
- Mrugnięcie: dwie płytki przesłony ruszane tym samym kształtem `blink`. Bez nich twarz wygląda na martwą.
- Poziomy: 1 tubus z drona z trzema różnymi śrubami i przewodem do skroni; 2 gładki pierścień, gumowa muszla, marka; 3 prostokątny, płaski (wystaje 10 mm), numer na kołnierzu; 4 cienki złoty pierścień 4 mm i ciemne szkło w linii twarzy, jak monokl.
- Kolizje: okulary i wizjer wykluczone, maska styka się od dołu (promień 92 na wysokości do 58) i przechodzi.
- Światło: soczewka 8 mm, tylko noc.

**3. `plyta-oczodolu`, płyta od brwi do kości policzkowej.** B (78 × 62 mm), rdzeń. Kość `J_Bip_C_Head`, zawsze jedna strona. 320 / 280 / 240 / 160.
- Po ciężkim urazie: płyta odtwarza kształt łuku brwiowego i policzka, w niej jedna duża i jedna mała soczewka obok siebie, w różnych rozmiarach. Dolna krawędź na y −46, żeby zostać nad strefą ust; brew po tej stronie znika.
- Poziomy: 1 płyta z obudowy sprzętu, nity, soczewki od dwóch producentów; 2 gładka łuska z jedną szczeliną; 3 ścięta, z numerem 12 mm; 4 rzeźba odtwarza drugą połowę twarzy, soczewka udaje oko, zdradza złota linia obrysu.
- Kolizje: wyklucza okulary, wizjer, `oko-oprawa` i `panel-skroni` po tej stronie. Hełm mieści się, bo górna krawędź jest na y +30 (93 nad kością), pod przodem hełmu na 106. Kształt `blink` po tej stronie znika razem z okiem, soczewka nie mruga.
- Ton: powód w historii (wypadek, praca), bez krwi i odsłoniętej tkanki.

### 5.2 Uszy i skronie
**4. `ucho-modul`, moduł w miejscu małżowiny.** B (70 × 92 mm, wystaje 16–24), rdzeń, zbudowany w próbie v2. Kość `J_Bip_C_Head`, kotwica ucho. 520 / 420 / 360 / 260.
- Małżowina znika, płytka 6 mm, na niej puszka z jedną wyraźną siatką głośnika. Mori ma taki w tabeli ósemki, więc **u tłumu puszka jest owalna i bez kabla do szyi**, żeby nie kopiować jego znaku.
- Poziomy: 1 obudowa po radiu, obejma przez potylicę, przewód do policzka; 2 owalna puszka z miedzianym pierścieniem 34 mm; 3 płaski prostokąt z numerem i zaciskiem na kask; 4 niski dysk w kolorze skóry ze złotym obrzeżem, wielkości ucha.
- Kolizje: krótkie włosy z wygolonym polem 8 mm; długie zakrywają (przy rozchyleniu widać połowę); hełm z miejscem na ucho; chusta zakrywa; maska: gumka zaczepia się o moduł, więc boczna krawędź dostaje wycięcie.
- Powód: utrata słuchu, praca w hałasie portu, podsłuch („Mam tylko jeden wszczep, w uchu”, `ink/sellers.ink:608`).
- Światło: kreska 3 × 14 mm.

**5. `ucho-cewka`, procesor za uchem z cewką.** S (cewka 34 mm, przewód 70 mm), rdzeń. Kość `J_Bip_C_Head`. 190 / 170 / 140 / 90.
- Zwyczajny aparat słuchowy: łuk za małżowiną, krótki przewód i okrągła cewka 45 mm nad i za uchem. Obydwa końce na głowie, więc przewód się nie rozciąga. Dobry u starszych osób.
- Poziomy: 1 cewka przyklejona plastrem, łuk po naprawie; 2 kolorowa cewka z marką; 3 cewka z kodem, bez przewodu; 4 cienka złota spinka udająca kolczyk na górnej krawędzi ucha.
- Kolizje: długie włosy zakrywają łuk, cewka zostaje jako wypukłość; czapka od 130 nad kością omija cewkę (na 95–110); hełm zakrywa.

**6. `malzowina`, sztuczne ucho.** S (66 × 38 mm), rdzeń. 240 / 220 / 180 / 160.
- Kształt ucha zbudowany z 3–4 listew albo jednej skorupy, więc obrys głowy zostaje ludzki. To odróżnia go od modułu.
- Poziomy: 1 łapka z drutu i siatki, otwory widoczne; 2 miękki szary odlew z jednym zatrzaskiem; 3 ażurowe ucho z antenką 20 mm w górnej krawędzi; 4 rzeźbione ucho ze złotą albo porcelanową obrączką, trochę zbyt równe.
- Kolizje: jak zwykłe ucho, więc wszystkie nakrycia działają.

**7. `panel-skroni`, płyta od skroni po kąt żuchwy.** B (90 × 33 mm, wystaje 5), rdzeń, zbudowany w próbie v2 (Kaito ma „łącze od skroni po żuchwę”). 380 / 320 / 260 / 60.
- Dwie płytki ze szczeliną 2 mm. Dolna kończy się na x powyżej 64 i nad ruchem żuchwy, bo mowa rusza skórę do x 63 [M].
- Poziomy: 1 jedna płytka brakuje, pod nią widać taśmę styków; 2 dwie równe płytki; 3 jedna kanciasta z numerem; 4 sam szew 3 mm po obrysie i trzy złote punkty.
- Kolizje: baki i zarost ucięte w obrysie; długie włosy przed uchem zakrywają, zakładane za ucho pokazują; okulary: zausznik na x 79 przechodzi nad płytką, więc górna krawędź jest na y +6; wizjer (promień 106) mieści się nad płytką.
- Światło: pionowa kreska 3 × 20 mm w górnej płytce.

**8. `szyna-skroniowa`, mocowanie na osprzęt.** S (46 × 14 mm, wystaje 7), rdzeń. 110 / 90 / 90 / 50.
- Prowadnica z dwoma zatrzaskami, 34 mm nad i przed uchem. Sama jest skromna, ale przyjmuje `okular-na-szynie`, `lampa-na-szynie` i `mikrofon-na-szynie`.
- Poziomy: 1 szyna przykręcona krzywo; 2 z zaślepką; 3 z zaciskiem kasku i kodem; 4 dwa płaskie magnesy pod skórą, widoczne jako złote kropki 6 mm.
- Kolizje: hełm zakrywa pustą szynę, a z osprzętem jest wycięcie albo wykluczenie; czapka zostawia ją odsłoniętą.

**9. `pole-gniazd`, wygolona skroń z gniazdami.** S (55 × 38 mm), rdzeń. R + P. 180 / 150 / 120 / 40.
- Asymetryczna grupa: jedno gniazdo 14 mm i trzy po 7 mm na wygolonym polu; fryzura z wygolonym bokiem jest częścią elementu. Pole ma ostry brzeg i z 3 m działa mocniej niż same gniazda.
- Poziomy: 1 pięć różnych gniazd, jedno zaklejone taśmą, blizna; 2 cztery równe w ramce; 3 jedno prostokątne złącze pod klapką; 4 trzy perły w rzędzie na linii włosów.
- Powód: student cybernetyki i technik sieci (`scan.job.6`, `scan.job.2`, `packages/ui/src/i18n/pl/world.ts:221-225`).

### 5.3 Czaszka
**10. `pokrywa-ciemienia`, klapa serwisowa w czaszce.** B (112 × 80 mm, wystaje 4–7), rdzeń. Kość `J_Bip_C_Head`. 340 / 280 / 240 / 120.
- Płyta po krzywiźnie czaszki nad i za uchem, jedna szczelina, zawias i zamek. Widoczna z boku, z tyłu i z góry, czyli tam, gdzie kamera gry często patrzy.
- Poziomy: 1 płyta trochę za mała, 4 klamry, szrama przez włosy; 2 owal z zawiasem i dwiema śrubami; 3 sześciokąt, numer 20 mm; 4 włosy rosną po obu stronach, a przez nie idzie złota linia przedziałka w kształcie płyty.
- Kolizje: wysokość do 7 mm mieści się pod hełmem i czapką (czaszka 92, czapka 125); włosy: wygolone pole obowiązkowe, długie włosy z drugiej strony mogą je przykrywać; kaptur zakrywa.
- Najtańsza duża bryła na głowie, dobra do pierwszej partii.

**11. `grzebien-chlodzacy`, żebra chłodnicy na środku głowy.** B, sylwetka (130 × 24 mm, wysokość 32), rdzeń. 260 / 240 / 200 / 90.
- Pięć żeber o różnej wysokości, z najwyższym w drugim miejscu od przodu, co 26 mm. Odstęp zostaje czytelny mimo konturu. Pod spodem wygolony pas 40 mm.
- Poziomy: 1 żebra z procesora komputera, jedno wygięte, drut; 2 plastikowe w dwóch kolorach; 3 niski ciąg pod osłoną (18 mm); 4 trzy cienkie złote grzebienie wpięte we włosy jak ozdoba.
- Kolizje: hełm, czapka, chusta i kaptur wykluczone u poziomów 1–2; poziom 3 pod hełm z wycięciem. Dzisiejszy hełm ma nad czubkiem głowy ok. 50 mm, a nad końcami grzebienia ok. 30 (obliczone na `ganger`), więc zmieściłby go na styk; wykluczenie zakłada ciaśniejszy hełm z E10.
- Granica: nie robimy go jako kolorowego irokeza z włosów; to ma być chłodnica.

**12. `antena`, pręt albo płetwa za uchem.** B, sylwetka (160 mm, średnica 10 przy nasadzie i 6 na końcu), rdzeń. Kość `J_Bip_C_Head`, bez sprężyny. 120 / 100 / 110 / 60.
- Wychyla się 20° do tyłu i 8° na bok, po jednej stronie. Najtańszy element zmieniający sylwetkę.
- Poziomy: 1 teleskopowa od radia, zgięta, z kawałkiem taśmy; 2 krótka gumowa 110 mm; 3 płaska płetwa 60 × 90 mm z numerem; 4 złota szpilka 90 mm wzdłuż włosów.
- Kolizje: hełm wykluczony (poziom 3 ma wycięcie), czapka i kaptur wykluczone, parasol: czubek zostaje poniżej czaszy przy długości do 160 mm **(niesprawdzone na nowych figurach)**. Dwie anteny naraz są zakazane, bo wyglądają jak uszy zwierzęcia albo robota z kreskówki.
- Światło: punkt 6 mm na końcu poziomu 3, wolno pulsuje w nocy.

### 5.4 Żuchwa, gardło, szyja
**13. `zuchwa`, wymieniona dolna szczęka.** B (od kąta do kąta, wysokość 46 mm), rdzeń, **wyższe ryzyko**. 620 / 540 / 460 / 240.
- Skorupa od kąta żuchwy przez podbródek; usta i dolna warga zostają żywe. Górna krawędź pod wargą przy y −70 na środku i y −50 przy kącie.
- Mimika: mowa rusza podbródek o 13–20 mm [M], więc skorupa musi się ruszać tak samo. Generator liczy z kształtu twarzy obrót wokół stawu żuchwy i zapisuje skorupie własny kształt o tym samym numerze (`a`, `o` i pozostałe). Zawiasy przy uszach to nieruchome krążki 24 mm, na których obrót widać i rozumie się.
- Poziomy: 1 dwa niedopasowane płaty, śruby, widoczny pręt zawiasu; 2 gładka łuska z miedzianymi krążkami; 3 prosta, z numerem na podbródku; 4 kształt i kolor skóry, zdradza go linia pod wargą i zbyt ostry kąt.
- Kolizje: zarost znika; maska wykluczona u 1–2 (promień maski 92 przecina krążki); wysoki kołnierz: przy pochyleniu głowy 45° podbródek schodzi na mostek, więc kołnierz wyższy niż 40 mm jest wykluczony.
- Jeśli kształty nie wyjdą, zapas: sama `plytka podbródka` 50 × 30 mm na jednym kształcie.

**14. `krtan-glosnia`, sztuczna krtań.** S (46 × 34 mm, wystaje 6), rdzeń. Kość `J_Bip_C_Neck`. 200 / 170 / 140 / 70.
- Owal pod jabłkiem Adama z poziomą kratką głośnika. Powód: choroba, wypadek, praca w smogu. Zmienia też głos, więc jest haczyk dla dźwięku (poza tym projektem).
- Poziomy: 1 głośnik z domofonu na opasce; 2 owal z kratką; 3 płaska z przyciskiem i numerem; 4 trzy złote nacięcia 14 mm w skórze.
- Kolizje: pochylenie 45° chowa ją pod brodą bez przenikania, jeśli wystaje do 6 mm (do sprawdzenia); golf i szal zakrywają, koszula rozpięta pokazuje.
- Światło: tylko podczas mowy, wspólna wartość z ruchem ust. Wymaga silnika, więc najpierw bez światła.

**15. `filtr-szyjny`, szczeliny filtra powietrza.** S (3 szczeliny po 30 mm z każdej strony), rezerwa. R + P. Kość `J_Bip_C_Neck`. 160 / 140 / 120 / 0.
- Dla dokerów i ludzi znad Bystrzycy: „Inhalatory na smog znad Bystrzycy” (`ink/sellers.ink:75`). Zastępuje maskę.
- Poziomy: 1 wkręcany wkład 40 mm z jednej strony; 2 listwy z wymienną wkładką; 3 kaseta z datą wymiany; 4 same nacięcia rysunkiem.
- Granica: szczeliny są techniczne, w ramce, żeby nie wyszły skrzela potwora.

**16. `porty-karku`, para gniazd.** D/S (średnice 20 i 15 mm), rdzeń (Seki: „dwa porty na karku”, `ink/m3-echo.ink:100`). Kość `J_Bip_C_Neck`. 130 / 110 / 90 / 40.
- Niesymetrycznie, pod linią włosów, jak na przyjętym rysunku `seki/arkusz_porty_po.png`. U tłumu układ jest inny (jeden, dwa albo trzy w pionie), żeby układ Seki był tylko jej.
- Poziomy: 1 jedno gniazdo z innego zestawu, zaślepka z korka; 2 dwa z miedzianym środkiem; 3 płaskie prostokątne z klapką; 4 dwa złote krążki 8 mm.
- Kolizje: włosy do ramion, kaptur, szal i wysoki kołnierz zakrywają. Widoczne przy krótkich, upiętych i podgolonych. W pliku Seki kołnierz sięga z tyłu do 1,369 m, a porty leżą na 1,373–1,401 (`stroj/WYMAGANIA.md`), więc margines jest mały.

**17. `wtyk-glowny`, złącze u podstawy czaszki.** S (36 × 42 mm, wystaje 14), rdzeń, zbudowany w próbie v2 jako koniec kręgosłupa. Kość `J_Bip_C_Head`. 260 / 220 / 190 / 60.
- Jedno duże gniazdo na wygolonym karku. Wyklucza `porty-karku`; łączy się z `kregoslup` i `kostka-danych`.
- Poziomy: 1 złącze przemysłowe z kapslem na łańcuszku; 2 owalna płytka i miedziany pierścień; 3 kwadratowe, zamykane; 4 płaska perła 16 mm.
- Przy odchyleniu głowy o 24° musi zostać co najmniej 10 mm do kołnierza kurtki.

**18. `obrecz-szyi`, pierścień wokół szyi.** B (wysokość 48 mm, wystaje 8–12), rdzeń. 560 / 480 / 420 / 120.
- Podpora po operacji odcinka szyjnego. Trzy pierścienie: dolny na `J_Bip_C_Neck`, środkowy z jednym zestawem wag pół na pół, górny na `J_Bip_C_Head`; szczeliny 4 mm przyjmują ruch. Szyja ma 66–86 mm szerokości [M], więc pierścień 90–110 mm czyta się z 10 m jako osobny kolor między głową i tułowiem.
- Poziomy: 1 dwie połówki z różnych obręczy na zawleczce; 2 trzy szare pierścienie z zatrzaskiem; 3 zamknięty, z białym pasem i numerem; 4 stos cienkich złotych obrączek albo kolor skóry z dwiema liniami.
- Kolizje: golf, szal i wysoki kołnierz wykluczone; zwykły kołnierz otwarty o 15 mm; `krtan-glosnia`, `porty-karku` i `filtr-szyjny` wykluczone.
- Granica: ma wyglądać jak sprzęt medyczny, a nie obroża. Bez kółka, kłódki i smyczy z przodu.
- Dłuższa szyja w ciasnych pozach (+45°): pierścienie zajdą na siebie od przodu; limit widocznego przenikania 3 mm.

### 5.5 Obojczyki, mostek, żebra, brzuch
Zasada dla całej grupy: elementy leżą powyżej linii biustu albo na boku, są takie same dla każdej budowy ciała i nie wymuszają odkrytego ubrania. Pokazuje je rozpięta koszula, podkoszulek roboczy albo wycięcie w ubraniu z ramką.

**19. `szyna-obojczyka`, listwa wzdłuż kości.** S (124 × 16 mm, wystaje 6), rdzeń. Wagi: `J_Bip_L_Shoulder` do 60%, reszta `J_Bip_C_UpperChest`, jeden zestaw na element. 170 / 150 / 130 / 40.
- Poziomy: 1 listwa z trzema wkrętami i przewodem w dół; 2 z zatrzaskiem na pasek torby; 3 z numerem pracownika 12 mm; 4 linia złota 4 mm po obojczyku, czyta się jak naszyjnik.
- Kolizje: pasek torby i plecaka leży na niej (przesunięty o 6 mm), kurtka zapięta zakrywa, podniesiona ręka podnosi obojczyk, więc koniec przy barku kończy się 30 mm przed stawem.
- Powód: nośność po protezie barku, punkt zasilania.

**20. `klapa-mostka`, klapka serwisowa.** S (58 × 76 mm, wystaje 5), rdzeń. Kość `J_Bip_C_UpperChest`, górna krawędź 25 mm pod wcięciem mostka. 180 / 160 / 140 / 50.
- Prostokąt z zawiasem i zamkiem: rozrusznik serca, zasilanie, dostęp dla lekarza.
- Poziomy: 1 klapka od licznika, uszczelka z taśmy; 2 z marką i symbolem serca; 3 z kodem do odczytu przez ratownika; 4 linia i jeden złoty zamek 8 mm.
- Granica: **bez okrągłego świecącego krążka na środku klatki**, bo to znak rozpoznawczy znanej postaci. Bez światła.

**21. `plyta-barku`, płyta nośna od obojczyka po bark.** B (165 × 130 mm), rdzeń. Wagi jak segment: `J_Bip_C_UpperChest` z `Shoulder`, jeden zestaw. 420 / 360 / 300 / 110.
- Przejmuje ciężar protezy ręki od barku: leży na przodzie i górze barku, z tyłu schodzi 60 mm na łopatkę. Bez protezy występuje po rekonstrukcji barku. To jedyny element przodu tułowia czytelny z 25 m (masa na barku, wniosek 5 z `poziomy/raport.md`).
- Poziomy: 1 wygięta blacha z dwoma pasami pod drugą pachą; 2 skorupa z pomarańczowym polem; 3 niebieska z białym pasem i numerem 34 mm; 4 skóra ze złotą linią obrysu.
- Kolizje: wymaga rozwiązania brzegu z projektem protez (kołnierz barku to jego część); podkoszulek i koszula bez rękawa zostają, kurtka zakrywa, a szew rękawa dostaje 8 mm luzu. Ręka uniesiona o 90°: krawędź przy szyi musi mieć 20 mm odstępu.

**22. `zebra-listwy`, listwy po boku klatki.** S (3 listwy po 90 mm), rezerwa. Kość `J_Bip_C_Chest`, jeden zestaw. 210 / 180 / 150 / 0.
- Pod zwykłym ubraniem niewidoczne, dlatego rezerwa. Działa tylko z wycięciem w roboczej bluzie.
- Kolizja z ręką opuszczoną: osłony rąk już dziś wchodzą w tułów na 18–19 mm (`poziomy/raport.md`), więc listwy nie idą pod pachę i nie łączą się z protezą tej samej strony.

**23. `filtr-krwi`, wkład w boku.** S (70 × 46 mm, wystaje 12), rdzeń. Kotwica żebra na wysokości `J_Bip_C_Spine`. 260 / 220 / 180 / 90.
- „Filtr krwi na sake” ze sklepu (`ink/sellers.ink:584`): kaseta z okienkiem poziomu. Ubranie ma nad nią wycięcie z lamówką 6 mm, więc widać ją także na zapiętej bluzie.
- Poziomy: 1 obcy wkład na opasce i rurka do pasa (oba końce na `J_Bip_C_Hips` albo `Spine`, bez przejścia przez talię); 2 kaseta z okienkiem; 3 płaska z datą; 4 dwa złote krążki 10 mm.
- Kolizje: ręka przy ciele, siad i pochylenie w talii. Element leży 25 mm od linii zgięcia. Światło: okienko 6 × 20 mm, bursztyn, gdy wymaga wymiany.

### 5.6 Kręgosłup i plecy
**24. `kregoslup`, pełny odcinek z gniazdami.** B, rdzeń, zbudowany w próbie. Segment ma jeden zestaw wag; kości od `Hips` do `Neck`. W teksturze 1100 / 1000 / 900 / 420, w geometrii do 5500 tylko dla postaci nazwanej.
- Domyślnie wersja z segmentami w teksturze: z tyłu przy 3 m jest bardzo podobna (`modyfikacje/raport.md`), a co trzeci segment dostaje prawdziwy garb 8 mm, żeby bok nie stracił zębów. Kabli brak, chyba że jest `przewod-do-pasa`.
- Poziomy: 1 segmenty z dwóch zestawów w różnych rozmiarach, dwa odsłonięte przeguby; 2 równy rytm 4 + 5 + 3 z miedzią na co drugim; 3 zakryta listwa z numerem między łopatkami; 4 rząd złotych punktów wzdłuż pleców i delikatny relief kręgów.
- Kolizje: ubranie musi mieć rozcięcie albo wykrój na plecach; kurtka zakrywa wszystko poza 60 mm przy karku; plecak zostawia górny i dolny odcinek; wyklucza `ucho-asekuracyjne` na C7, chyba że jest częścią kompletu.
- Podobieństwo: grafika użytkownika `5-kregoslup.png` jest inspiracją; nasz rytm, płyta krzyżowa i jasne skrzydełka są własne, a kabli idących do sufitu nie bierzemy.

**25. `listwa-ledzwiowa`, krótka podpora dolnych pleców.** B (150 × 110 mm z tyłu i zaczepy do boków), rdzeń. Wagi: segmenty między `J_Bip_C_Hips` i `J_Bip_C_Spine`. 520 / 460 / 400 / 0.
- Dla dźwigających: operator dźwigu, doker, dostawca. Cztery segmenty i płyta krzyżowa wchodząca pod pas. **Leży na ubraniu** (pas i koszula), więc nie wymaga gołych pleców i pasuje do prawie każdego stroju.
- Poziomy: 1 pas transportowy i dwie listwy; 2 plastikowy gorset z klamrami; 3 ciemny stelaż z białym pasem; 4 nie występuje, bogaty nie dźwiga (świadomy brak: karta dopuszcza trzy poziomy).
- Kolizje: dół kurtki dłuższy niż 5 cm poniżej pasa zakrywa; siad na ławce ma 40 mm na element, więc grubość do 25 mm.

**26. `chlodnica-lopatkowa`, dwie kratki między łopatkami.** B (dwie po 118 × 56 mm, wystają 14), rdzeń. Wagi `J_Bip_C_UpperChest`, jeden zestaw na kratkę. 340 / 300 / 260 / 60.
- Gra już zna problem: „Bluzy z kapturem, w których chłodzenie wszczepów nie paruje” (`ink/sellers.ink:744`). Ubranie ma nad kratkami dwa wycięcia z siatki, więc element działa na ulicy w ubraniu.
- Trzy szerokie lamele po 14 mm, a nie gęste żebra, żeby z 10 m nie zlały się w plamę.
- Poziomy: 1 wentylatory z obudowy komputera, różne, jeden w siatce; 2 równe kratki z ramką; 3 ukryte pod klapą z numerem; 4 dwie skośne linie 60 mm w skórze ze złotą krawędzią.
- Kolizje: plecak wykluczony, broń na plecach zakrywa. Światło brak. Para tylko u postaci nazwanych (osobny efekt).

**27. `ucho-asekuracyjne`, uchwyt na linę.** S (62 × 40 mm, wystaje 30), rdzeń. Kotwica C7, wagi `J_Bip_C_UpperChest`. 190 / 170 / 160 / 70.
- Kabłąk na płytce, za który przypina się linę: dźwigi, dachy, serwis neonów. Stoi na kościach pod skórą albo na górze `kregoslup`.
- Poziomy: 1 karabinek przyspawany do obcej płytki; 2 składany kabłąk; 3 z numerem i czerwono-białą taśmą; 4 nie występuje w pracy; jako ozdoba składany złoty zaczep w linii skóry.
- Kolizje: wystaje przez rozcięcie w bluzie z oczkiem; kaptur opuszczony zakrywa; plecak i hełm z tyłu (dolna krawędź 27 nad kością głowy) zostają nad nim przy odchyleniu 24° (sprawdzić).

### 5.7 Skóra
Wszystkie to nośnik R, 0 trójkątów, chyba że napisano inaczej.
**28. `sciezki`, świecące linie pod skórą.** S, rdzeń. Skroń → szyja → obojczyk albo tylko szyja. Linie rysowane 3 mm; świecące odcinki jako taśma 3 mm wycięta w skórze, 24–60 trójkątów.
- Poziomy: 1 linie przerywane, jeden odcinek martwy, prześwitują jak siniec; 2 równe, po jednej stronie; 3 krótkie i proste, pod kątem 45°; 4 linie w odcieniu skóry widoczne tylko w ostrym świetle, złote w użyciu.
- Dzień: ciemniejsza linia, bez świecenia. Noc: do 0,8. Ren ma ścieżki na dłoni (ADR-0132), więc u tłumu dłoń zostaje dla niego i projektu protez.

**29. `panel-skorny`, wyświetlacz pod skórą.** S (46 × 26 mm), rdzeń. Bok szyi albo pod obojczykiem. 2–8 trójkątów na świecące pole.
- Treść: 3–4 cyfry albo słupek, nieczytelne z 3 m, ale rozpoznawalne jako ekran. Napisy z cyfr i znaków własnych, bez tekstu do tłumaczenia.
- Poziomy: 1 pół ekranu martwe, przyklejona folia; 2 zegar i bateria; 3 numer zmiany i status; 4 pojawia się tylko w użyciu, poza tym gładka skóra.
- Kolizje: kołnierz i szal zakrywają. Światło: świecą same cyfry, 4–6 cm², czyli trochę ponad limit; dlatego jasność do 0,6.

**30. `tusz-reaktywny`, tatuaż świecący nocą.** S/B (pas przez szyję i bark do 140 mm), rdzeń. „Śpi za dnia, świeci pod neonem” (`ink/sellers.ink:158`).
- W dzień cienki ciemny rysunek, w nocy kolor z palety `ACCENTS` (`rnd/crowd-look.ts`). Ten element najmocniej różni dzień od nocy, a kosztuje najwyżej 140 trójkątów.
- Wzory własne: fale, trawy, układ scalony, siatka ulic, ptaki. **Bez węży**, bo wąż na karku to znak Hebi (`ink/m3-lustro.ink:61`), i bez znaków prawdziwych grup.
- Poziomy: 1 rozlany, w jednym kolorze, z dziurą po usuniętym wszczepie; 2 gotowy wzór; 3 nie występuje (firmy zakazują, świadomy brak); 4 wzór przez cały bark, w dwóch kolorach.
- Wymaga silnika: jasność zależna od pory dnia (rozdz. 4 pkt 3), a do tego taśm świecących 60–140 trójkątów. Zapas: sam rysunek dzienny.

**31. `szwy`, linie paneli i blizny montażowe.** D/S, rdzeń. Policzek pod okiem, linia żuchwy, za uchem, szyja dookoła.
- Poziomy: 1 blizna z sześcioma śladami po szyciu, 6 mm; 2 prosta linia z dwoma punktami; 3 linia z małym numerem; 4 linia przy szyi 2 mm i zbyt równa skóra powyżej (Kurosawa, ADR-0132).
- Rysunek idzie przez strefę ruchu bez problemu, bo rozciąga się ze skórą. Pod oczami omijać y od −20 do +24, żeby linia nie wchodziła w kreskę powieki.

**32. `lata-skory`, wymieniony płat skóry.** S (70–130 mm), rdzeń. „Sztuczna skóra w czterdziestu odcieniach” (`ink/sellers.ink:584`).
- Najtańszy i najbardziej „ludzki” znak zamożności: skóra, która nie całkiem pasuje. Bez trójkątów, bez światła, działa z krótkim rękawem, na szyi, policzku i ciemieniu.
- Poziomy: 1 odcień wyraźnie inny (3–4 stopnie palety), kwadratowy brzeg, rowek; 2 odcień bliski, brzeg owalny; 3 szary podkład techniczny z numerem partii; 4 odcień idealny, brak porów, zmarszczek i zarostu w obrysie.
- Uwaga: odcień łaty zależy od karnacji osoby, liczony z niej, a nie stały.

**33. `plytki-podskorne`, wypukłości pod skórą.** S (4–7 płytek po 24–40 mm), rdzeń. Czoło, kość policzkowa, obojczyki, kark. R + relief 2–3 mm w siatce skóry: 0 nowych trójkątów, przesunięte wierzchołki.
- Pancerz podskórny z katalogu przedmiotów (`subdermal_weave`, `packages/core/src/cyberware/cyberware.ts:50`). Czyta się z cienia, więc zależy od cieniowania arkuszowego (ADR-0142).
- Poziomy: 1 nierówne, jedna prześwituje metalem; 2 równe rzędy; 3 kanciaste, symetryczne; 4 układ jak rzeźba kości policzkowych.
- Granica: siatka 1072 trójkątów na twarzy VRoid jest za rzadka; dopiero głowa B (3172) daje szansę. Na starych plikach tylko rysunek cienia.

### 5.8 Sprzęt noszony na wszczepie
Osobne karty, bo dają różnorodność bez kolejnej operacji: zmienia się z pogodą, pracą i porą dnia. Dzieci (bez wszczepów, brief) mogą nosić tylko rzeczy, które nie wymagają gniazda; z tej listy żadnej.

**34. `kostka-danych`.** S (44 × 26 × 58 mm), rdzeń. W `porty-karku` albo `wtyk-glowny`. 90 / 80 / 70 / 40. Kolorowy wtyk z zawieszką: praca, nauka, muzyka. Poziomy: 1 owinięty taśmą, 2 z marką, 3 z numerem i smyczką do kołnierza, 4 płaski złoty wisior. Kołnierz i kaptur wykluczają. Światło: punkt 4 mm.

**35. `okular-na-szynie`.** B (ramię 90 mm i szybka 46 × 34 mm przed okiem), rdzeń. Wymaga `szyna-skroniowa`. 230 / 200 / 170 / 90. Szybka stoi 24 mm przed okiem, poza ruchem powieki; ma dwa położenia wypieczone w karcie: przed okiem i podniesiona na czoło. Poziomy: 1 lupa zegarmistrza na drucie; 2 prosty ekran; 3 celownik technika z osłoną; 4 bezramkowe szkło na złotym włosie. Wyklucza okulary, wizjer, hełm. Szybka jest nieprzezroczystym, jasnym polem, bo przezroczystość to osobny materiał.

**36. `lampa-na-szynie` i `mikrofon-na-szynie`.** S (52 × 30 mm; ramię 95 mm do kącika ust), rdzeń, dwa warianty jednej karty. 140 / 120 / 120 / 50. Lampa: mechanik, serwis tuneli. Mikrofon: kurier, straganiarz, ochrona; końcówka stoi 15 mm poza strefą ust. Lampa nie daje prawdziwego światła, ma tylko jasne szkło 20 mm (3 cm²).

**37. `stelaz-plecowy`.** B (460 × 280 mm, odstaje 45), rdzeń. Wagi `J_Bip_C_UpperChest`, dół na przegubie do `J_Bip_C_Hips` przez `listwa-ledzwiowa`. 900 / 780 / 640 / brak. Zewnętrzna rama do noszenia: dwie szyny, poprzeczka nad barkami, zaczep na skrzynkę. Czytelny z 25 m od tyłu i z boku, przez ubranie. Poziomy: 1 rama od plecaka turystycznego ze spawem; 2 z marką i pomarańczową poprzeczką; 3 z białym pasem i numerem 60 mm; 4 nie występuje. Wyklucza plecak, `chlodnica-lopatkowa`, broń na plecach; siedzenie na ławce tylko bez stelaża (postać z nim stoi albo opiera się).

**38. `oslona-deszczowa`.** B (zależnie od osłanianego elementu, +12 mm), rdzeń. „Parasole, kurtki przeciwdeszczowe, folia na implanty” (`ink/m4-ulica.ink:161`). 60–140. Worek z żółtej albo mlecznej folii ściągnięty gumką na `ucho-modul`, `pokrywa-ciemienia`, `grzebien-chlodzacy`, `antena` albo `stelaz-plecowy`. Nieprzezroczysta, trzy duże fałdy, więc czyta się lepiej niż element pod spodem. Poziomy: 1 reklamówka i taśma; 2 żółty pokrowiec; 3 z paskiem odblaskowym i numerem; 4 dopasowany kapturek w kolorze ubrania. Zakładanie w deszczu: wygląd ma wersję „deszcz” dobieraną przy pojawieniu się osoby, bez podmiany na oczach gracza.

**39. `pokrowiec`.** S (jak element pod spodem, +6 mm), rdzeń. 60–100. Robiony na drutach albo szyty pokrowiec na moduł, płytę ciemienia lub obręcz: babcia, barmanka, ktoś, komu marznie metal. Rysunek splotu w teksturze. Poziom liczy się z wykonania: 1 z resztek włóczki, 2 kupny z wzorem, 3 brak (regulamin), 4 jedwab z haftem. Wyklucza światło elementu pod spodem.

**40. `przewod-do-pasa`.** B, tył i bok (średnica 14, długość 420 mm), rezerwa, **wyższe ryzyko**. 300–420. Od `listwa-ledzwiowa` albo dolnego segmentu `kregoslup` do skrzynki na pasie. Próba pokazała rozciąganie kabli 2,1–2,9 raza przy pochyleniu 60°, gdy górny koniec był wysoko na plecach, i że samymi wagami się tego nie usunie. Dlatego oba końce leżą **poniżej** `J_Bip_C_Spine`. Wersja od karku tylko dla postaci nazwanej z łańcuchem `J_Sec_*`. Poziomy: 1 trzy różne przewody i opaska; 2 jeden z marką; 3 płaska taśma pod pasem; 4 brak.

### 5.9 Zestawienie
Kości w skrócie: H = `J_Bip_C_Head`, N = `J_Bip_C_Neck`, U = `J_Bip_C_UpperChest`, C = `J_Bip_C_Chest`, S = `J_Bip_C_Spine`, B = `J_Bip_C_Hips`, Sh = `J_Bip_*_Shoulder`. „10 m” to przewidywanie z wymiarów, nie obraz: T tak, t słabo, – nie.
| nr | id | rozmiar | kości | nośnik | trójkąty 1 / 2 / 3 / 4 | 10 m | światło | udział |
|---|---|---|---|---|---|---|---|---|
| 1 | oko-soczewka | D | oko | R | 0 | – | noc, 3 | rdzeń |
| 2 | oko-oprawa | S | H | B | 260 / 220 / 200 / 140 | t | noc | rdzeń |
| 3 | plyta-oczodolu | B | H | P | 320 / 280 / 240 / 160 | T | noc | rdzeń |
| 4 | ucho-modul | B | H | B | 520 / 420 / 360 / 260 | T | tak | rdzeń |
| 5 | ucho-cewka | S | H | P | 190 / 170 / 140 / 90 | – | brak | rdzeń |
| 6 | malzowina | S | H | B | 240 / 220 / 180 / 160 | t | brak | rdzeń |
| 7 | panel-skroni | B | H | P | 380 / 320 / 260 / 60 | T | tak | rdzeń |
| 8 | szyna-skroniowa | S | H | P | 110 / 90 / 90 / 50 | – | brak | rdzeń |
| 9 | pole-gniazd | S | H | R + P | 180 / 150 / 120 / 40 | t | brak | rdzeń |
| 10 | pokrywa-ciemienia | B | H | P | 340 / 280 / 240 / 120 | T | brak | rdzeń |
| 11 | grzebien-chlodzacy | B | H | B | 260 / 240 / 200 / 90 | T | brak | rdzeń |
| 12 | antena | B | H | B | 120 / 100 / 110 / 60 | T | noc, 3 | rdzeń |
| 13 | zuchwa | B | H + kształty | B | 620 / 540 / 460 / 240 | T | brak | rdzeń, ryzyko |
| 14 | krtan-glosnia | S | N | P | 200 / 170 / 140 / 70 | t | mowa | rdzeń |
| 15 | filtr-szyjny | S | N | R + P | 160 / 140 / 120 / 0 | – | brak | rezerwa |
| 16 | porty-karku | D/S | N | P | 130 / 110 / 90 / 40 | – | brak | rdzeń |
| 17 | wtyk-glowny | S | H | P | 260 / 220 / 190 / 60 | t | brak | rdzeń |
| 18 | obrecz-szyi | B | N, H | B | 560 / 480 / 420 / 120 | T | tak, 3 | rdzeń |
| 19 | szyna-obojczyka | S | Sh, U | P | 170 / 150 / 130 / 40 | t | brak | rdzeń |
| 20 | klapa-mostka | S | U | P | 180 / 160 / 140 / 50 | t | brak | rdzeń |
| 21 | plyta-barku | B | U, Sh | B | 420 / 360 / 300 / 110 | T (25 m) | brak | rdzeń |
| 22 | zebra-listwy | S | C | P | 210 / 180 / 150 / 0 | – | brak | rezerwa |
| 23 | filtr-krwi | S | S | P | 260 / 220 / 180 / 90 | t | bursztyn | rdzeń |
| 24 | kregoslup | B | B do N | B + R | 1100 / 1000 / 900 / 420 | T | brak | rdzeń |
| 25 | listwa-ledzwiowa | B | B, S | B | 520 / 460 / 400 / – | T | brak | rdzeń |
| 26 | chlodnica-lopatkowa | B | U | P | 340 / 300 / 260 / 60 | T | brak | rdzeń |
| 27 | ucho-asekuracyjne | S | U | B | 190 / 170 / 160 / 70 | t | brak | rdzeń |
| 28 | sciezki | S | jak skóra | R | 24–60 | t (noc) | noc | rdzeń |
| 29 | panel-skorny | S | jak skóra | R | 2–8 | t (noc) | tak | rdzeń |
| 30 | tusz-reaktywny | S/B | jak skóra | R | 60–140 | T (noc) | noc | rdzeń |
| 31 | szwy | D/S | jak skóra | R | 0 | – | brak | rdzeń |
| 32 | lata-skory | S | jak skóra | R | 0 | t | brak | rdzeń |
| 33 | plytki-podskorne | S | jak skóra | R + relief | 0 | – | brak | rdzeń, głowa B |
| 34 | kostka-danych | S | N albo H | B | 90 / 80 / 70 / 40 | t | punkt | rdzeń |
| 35 | okular-na-szynie | B | H | B | 230 / 200 / 170 / 90 | T | noc | rdzeń |
| 36 | lampa / mikrofon na szynie | S | H | B | 140 / 120 / 120 / 50 | t | lampa | rdzeń |
| 37 | stelaz-plecowy | B | U, B | B | 900 / 780 / 640 / – | T (25 m) | brak | rdzeń |
| 38 | oslona-deszczowa | B | jak element | B | 60–140 | T | brak | rdzeń |
| 39 | pokrowiec | S | jak element | B | 60–100 | t | brak | rdzeń |
| 40 | przewod-do-pasa | B | B, S | B | 420 / 340 / 300 / – | t | brak | rezerwa |

Duże bryły czytelne z 10 m: 3, 4, 7, 10, 11, 12, 13, 18, 21, 24, 25, 26, 30 (noc), 35, 37, 38 = 16 pozycji. Na poziomie „na miarę” prawie wszystkie tracą tę czytelność i taki jest zamiar przyjęty przez użytkownika („kolor skóry ze złotą opaską”).

## 6. Z czym się kłóci
`.` zostaje, `Z` zakryty (części pod spodem nie buduje się i element nie liczy się jako widoczny), `W` rzecz noszona dostaje wycięcie albo luz, `P` element albo rzecz przesuwa się, `X` wykluczenie. „1–2” znaczy tylko te poziomy.
| id | krótkie włosy | długie włosy | kaptur | czapka | hełm | wizjer | okulary | maska | chusta | szal, golf | kurtka zapięta | plecak |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| oko-soczewka | . | . | . | . | . | Z | . | . | . | . | . | . |
| oko-oprawa | . | P | . | . | . | X | X | . | . | . | . | . |
| plyta-oczodolu | . | P | . | . | . | X | X | . | . | . | . | . |
| ucho-modul | wygolone 8 mm | Z / P | Z | . | W | . | W zausznik | W gumka | Z | . | . | . |
| ucho-cewka | . | Z | Z | . | Z | . | . | . | Z | . | . | . |
| malzowina | . | Z / P | Z | . | Z | . | . | . | Z | . | . | . |
| panel-skroni | baki ucięte | Z / P | Z | . | . | . | . | W | Z | . | . | . |
| szyna-skroniowa | wygolone | Z | Z | . | Z | W | . | . | Z | . | . | . |
| pole-gniazd | wygolone | P na jedną stronę | Z | Z częściowo | Z | . | . | . | Z | . | . | . |
| pokrywa-ciemienia | wygolone | P na jedną stronę | Z | Z | Z | . | . | . | Z | . | . | . |
| grzebien-chlodzacy | wygolony pas | P | X | X | X 1–2, W 3 | . | . | . | X | . | . | . |
| antena | . | . | X | X | X, W 3 | . | . | . | X | . | . | . |
| zuchwa | zarost znika | . | . | . | . | . | . | X 1–2 | Z z boku | X > 40 mm | . | . |
| krtan-glosnia | . | . | . | . | . | . | . | . | . | Z | . | . |
| filtr-szyjny | . | Z | . | . | . | . | . | . | Z | X | W kołnierz | . |
| porty-karku | . | Z | Z | . | . | . | . | . | Z | Z | . | . |
| wtyk-glowny | wygolone | Z / P | Z | . | . | . | . | . | Z | Z | W 10 mm | . |
| obrecz-szyi | . | P | . | . | . | . | . | . | W | X | W 15 mm | . |
| szyna-obojczyka | . | . | . | . | . | . | . | . | . | Z | Z | W pasek |
| klapa-mostka | . | . | . | . | . | . | . | . | . | . | Z | . |
| plyta-barku | . | . | . | . | . | . | . | . | . | W | Z, luz 8 mm | W pasek |
| zebra-listwy | . | . | . | . | . | . | . | . | . | . | Z | . |
| filtr-krwi | . | . | . | . | . | . | . | . | . | . | W ramka | . |
| kregoslup | . | Z góra | . | . | . | . | . | . | Z góra | Z góra | Z, W na plecach | Z środek |
| listwa-ledzwiowa | . | . | . | . | . | . | . | . | . | . | na ubraniu; Z przy długiej | P |
| chlodnica-lopatkowa | . | Z częściowo | W | . | . | . | . | . | . | . | W siatka | X |
| ucho-asekuracyjne | . | P | X 1–3 | . | . | . | . | . | . | Z | W oczko | X |
| sciezki, panel-skorny, tusz, szwy, łata, płytki | . | Z na karku | Z na karku | . | . | . | . | Z dół twarzy | Z | Z szyja | Z tułów | . |
| kostka-danych | . | P | X | . | . | . | . | . | X | X | W | . |
| okular-na-szynie | . | P | X | . | X | X | X | . | X | . | . | . |
| lampa / mikrofon | . | P | X | . | X lampa | . | . | W mikrofon | X | . | . | . |
| stelaz-plecowy | . | P | X | . | . | . | . | . | . | . | na ubraniu | X |
| oslona-deszczowa, pokrowiec | jak element | jak element | X | X | X | . | . | . | X | . | . | jak element |

- **Wykluczenia między elementami:** jeden element na kotwicę; `plyta-oczodolu` i `panel-skroni` po tej samej stronie; `obrecz-szyi` z całą grupą szyi; `antena` z `grzebien-chlodzacy`; `stelaz-plecowy` z `chlodnica-lopatkowa`.
- **Wykluczenia z protezami** (do uzgodnienia z projektem protez): po stronie protezy od barku nie ma `zebra-listwy` ani `szyna-obojczyka`, jest `plyta-barku`.
- Tłum ma dziś 12% kapturów i 12% czapek (`rnd/crowd-look.ts`, `hairRoll`). U tych osób element na głowie wybiera się z listy, która przy nich zostaje: 1–4 (przy kapturze tylko oczy i twarz), 13, 14, skóra twarzy i tułów.

## 7. Limity na osobę [P]
| | postać nazwana | mieszkaniec blisko | mieszkaniec dalej |
|---|---|---|---|
| duże bryły | 1, wyjątkowo 2, gdy leżą po różnych stronach ciała | 1 | ta sama, w wersji 30–150 trójkątów |
| średnie | do 3 | do 2 | kolor na skórze albo nic, zależnie od wielkości |
| drobiazgi | do 4 | do 2 | znikają |
| trójkąty elementów | do 2500 (kręgosłup w geometrii wchodzi zamiast) | do 1200 | do 250 |
| świecące | 1 | 1 u co czwartej osoby z modyfikacją | ta sama plama koloru |

- **Reguła odległości:** element znika albo przechodzi w rysunek, gdy jego największy wymiar ma mniej niż 2 piksele. Przy 1920 pikselach to odległość w metrach równa wymiar w mm / 1,75: gniazdo 20 mm od 11 m, moduł ucha 92 mm od ok. 50 m. **Duża bryła nigdy nie znika przed granicą rysowania 60 m**, tylko upraszcza kształt. Tak czytam decyzję użytkownika „bez uproszczonych modeli”.
- Każda karta ma trzy wersje z jednego przepisu: pełną, średnią (bez śrub, szczelina rysowana, połowa boków) i daleką (jedna bryła w tym samym obrysie i kolorze). Przejście sprawdza się pikselami, zgodnie z briefem.
- Atlas: 33 elementy z geometrią korzystają ze wspólnych pól materiału (skorupa, metal, guma, kratka, szkło, tkanina) w czterech paletach. Własne pola potrzebują tylko rysunki: łącznie ok. 35 pól po 128 × 128, czyli połowa arkusza 1024 × 1024 (obliczone, bez próby ułożenia). Jeden arkusz 1024 px to 5,3 MB w pamięci karty (ADR-0132, „Wartości”).

## 8. Dlaczego się nie powtarzają
Dwa elementy uznaję za różne, gdy różnią się miejscem, obrysem albo tym, co robi osoba, a nie tylko nazwą. Pary, na które trzeba uważać:
- `ucho-modul`, `ucho-cewka`, `malzowina`: puszka zamiast ucha; ucho zostaje, obok krążek; ucho ludzkie w innym materiale. W obrysie głowy różne wszystkie trzy.
- `porty-karku` i `wtyk-glowny`: drobne dołki na szyi kontra jedna wypukła płytka na głowie.
- `pole-gniazd` i `pokrywa-ciemienia`: skroń z dołkami i fryzurą kontra gładka duża płyta z tyłu.
- `szyna-obojczyka` i `klapa-mostka`: jeśli po arkuszu wyjdą podobne, zostaje klapa.
- `zebra-listwy`, `filtr-szyjny`, `przewod-do-pasa`: rezerwa, bo widać je najrzadziej albo są najdroższe w ryzyku.

**Odrzucone, z powodem:** pełna opaska zamiast obu oczu (zabiera oczy, na których stoi rozmowa, i przypomina kilka znanych postaci); trzy świecące punkty w trójkącie na oprawie; okrągły reaktor w klatce; para gładkich krążków zamiast oczu; irokez z kabli; kły i szpony; wszczepy na biodrach i biuście jako ozdoba; otwarta czaszka z widocznym mózgiem; licznik długu wyświetlany na czole (kpina z biedy).

## 9. Dziury w dzisiejszych wszczepach gracza
Osiem wszczepów gracza (`packages/core/src/cyberware/cyberware.ts:41-121`) ma dziś widoczne tylko oczy i ręce, jako proste bryły (`rnd/loadout.ts:411-460`). Propozycja dopasowania do E12, bez zmiany mechaniki:
| wszczep | element |
|---|---|
| `hitomi_optics_mk1` | `oko-soczewka` i `szwy` przy skroni zamiast świecących kostek |
| `subdermal_weave` | `plytki-podskorne` |
| `synapse_booster`, `kairos_overclock` | `porty-karku` Seki z zajętym gniazdem albo `sciezki` na karku |
| `kumo_cyberdeck` | `kostka-danych` w dolnym porcie (jedyny wszczep z klasą i poziomem, `implant-grade.ts`, więc jedyny, z którego da się dziś odczytać poziom wykonania) |
| `steady_grip`, `tsubame_reflex`, `kitsune_tendons` | kończyny, projekt protez |

Seki ma włosy do karku i kołnierz blisko portów, więc przed E12 trzeba zmierzyć, co z tego w ogóle widać zza pleców z 2,2 m.

## 10. Kolejność budowy i odbiór
**Partia A (małe ryzyko, największa różnica, bez zmian w silniku):** `ucho-modul`, `panel-skroni`, `wtyk-glowny` i `kregoslup` w teksturze (kod jest w `modyfikacje/v2/czesci.py`), nowe `pokrywa-ciemienia`, `antena`, `grzebien-chlodzacy`, `plyta-barku`, `chlodnica-lopatkowa`, `szwy`, `lata-skory`. Światła narysowane kolorem, bez świecenia.
**Partia B (twarz i szyja):** `oko-soczewka`, `oko-oprawa`, `plyta-oczodolu`, `ucho-cewka`, `malzowina`, `pole-gniazd`, `krtan-glosnia`, `porty-karku`, `obrecz-szyi`, `szyna-skroniowa` z osprzętem.
**Partia C (tułów i noszone):** `szyna-obojczyka`, `klapa-mostka`, `filtr-krwi`, `listwa-ledzwiowa`, `stelaz-plecowy`, `ucho-asekuracyjne`, `kostka-danych`, `oslona-deszczowa`, `pokrowiec`. Wymaga wycięć w ubraniach.
**Partia D (po kroku w silniku):** `sciezki`, `panel-skorny`, `tusz-reaktywny`, świecenie wszystkich poprzednich, `zuchwa` z kształtami, `plytki-podskorne` na głowie B, rezerwa.

**Test przyjęcia elementu:**
1. Żaden wierzchołek sztywnej części nie leży w strefie mimiki; przy `blink` i pięciu samogłoskach na 1,0 przenikanie do 1 mm (żuchwa do 2 mm).
2. Szyja w pozach +45, −24, bok 27, skręt 43: przenikanie do 3 mm na widoku, 8 mm w miejscu zasłoniętym (progi z `modyfikacje/raport.md`).
3. Każda para element i nakrycie z tabeli 6 daje zapisany wynik; `.` i `W` sprawdza pomiar przenikania.
4. Liczba pikseli różnych od tej samej osoby bez elementu: B na poziomach 1–3 z 10 m co najmniej 90 (zestaw głowy z próby v2 miał 119), S z 3 m co najmniej 200. Progi do korekty po partii A.
5. Ten sam element na karnacji najjaśniejszej i najciemniejszej z palety `SKIN` oraz na głowie kobiecej i męskiej.
6. Noc i dzień: ten sam kadr; w nocy świecące pole nie jest najjaśniejszą rzeczą na osobie z 10 m, chyba że to tusz.
7. Ślepa próba: ktoś, kto nie zna katalogu, dostaje parę „ten sam poziom, inny element” i „ten sam element, inny poziom” i mówi, co się zmieniło.

## 11. Czego nie wiadomo
- **Nowych głów i włosów jeszcze nie ma.** Strefy mimiki i wymiary pochodzą z dzisiejszych plików VRoid. Wygolone pola zależą od tego, czy włosy będą z osobnych pasm; jeśli tłum dostanie fryzury jako jedną skorupę, każde pole wymaga osobnego wariantu fryzury i wtedy proponuję najwyżej trzy: bok, tył, pas środkiem.
- Wycięcia w ubraniach przy tłumie: czy ubranie w ogóle da się ciąć na osobę, rozstrzyga projekt techniczny. Zapas: gotowe trzy warianty bluzy (goły kark, siatka na łopatkach, okienko w boku).
- Nikt nie sprawdził żadnego elementu na ciemnej skórze, w Babylonie, w ruchu i w deszczu.
- Kształty twarzy na mechanice (`zuchwa`, przesłona w `oko-oprawa`) wymagają kształtów w tej samej siatce po scaleniu do jednego materiału. Jeśli tłum pójdzie w animację z tekstury bez kształtów twarzy, żuchwa zostaje tylko dla postaci nazwanych.
- Trójkąty i widoczność z 10 m to szacunki. Pierwsza partia ma je poprawić, zanim powstaną następne.
- Klip siedzenia tłumu nie był mierzony (`katy_klipow.txt` ma tylko klipy z listy), więc grubość `listwa-ledzwiowa` 25 mm jest do sprawdzenia.
