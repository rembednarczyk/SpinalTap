# Rejestr glitchy

Proces: [ADR-0054](adr/0054-proces-glitchy.md). Skala, priorytety i szablon: umiejętność `glitch-triage` (`.claude/skills/glitch-triage/SKILL.md`). Pełne wpisy naprawionych i odrzuconych: [glitches-archiwum.md](glitches-archiwum.md). Liczniki skanu: `tools/glitch-scan/test/glitch-baseline.json`, miejsca: `reports/glitch-scan.json`.

## Otwarte

### G-982 Zygzak krawężnika na narożnikach skrzyżowań ulic z osią przesuniętą przez BDOT10k (Krakowskie, graf ulic)
- Status: później (S4: uskoki 0,11–0,57 m na 1,5–3 m krawężnika, przyjęte do bazy skanu przy włączeniu E3)
- Ważność: S4 · Zasięg: 5 miejsc `kerb-jag` w krakowskie-2-0 · Koszt: średni
- Gdzie: Plac Wolności z Bernardyńską (371,5; −196,7) 0,11 m i (379,5; −198,2) 0,57 m; Świętoduska z Zieloną (354,0; −48,2) 0,26 m i (353,2; −48,3) 0,44 m; Kozia z Bernardyńską (360,4; −148,3) 0,22 m; Lubartowska z Bajkowskiego (437,0; −22,7) 0,20 m i (436,7; −21,3) 0,28 m; Plac Wolności przy wjeździe w177528401 (280,8; −170,7) 0,51 m
- Dowód: skan `kerb-jag` na tablicach z grafem (27.11). Ulice spotykają się tam z różną szerokością albo z osią jezdni przesuniętą przez BDOT10k (Bernardyńska w173565900 o 2,2 m, Zielona o 0,9 m, Lubartowska o 0,7 m). Zaokrąglenie narożnika (`cornered` w `street-ground.ts`: domknięcie o promień krawężnika w dysku węzła) kończy się na brzegu dysku, a krawężnik za nim robi uskok.
- Próba (27.11): rampa każdego krawężnika na złączu dwóch odcinków w linii (commit na gałęzi E3) poprawia złącza z przesunięciem, ale tych narożników nie dotyka.
- Poprawka (proponowana): rampa przesunięcia każdej strony także na ramionach skrzyżowania, przed zaokrągleniem narożnika, albo dysk węzła sięgający końca rampy.
- Pakiet właściciela: tools/osm-import (streets)
- Test przyjęcia: skrzyżowanie trzech ulic, jedna z osią jezdni przesuniętą o 2,2 m: krawężnik bez zygzaka ponad 0,1 m (jak `jags` w `street-ground.test.ts`); miejsca znikają z bazy `kerb-jag`.
- Kurator 27.11: T-360 usuwa miejsce Lubartowska z Bajkowskiego (kerb-jag krakowskie-2-0 430..440,-30..-20).
- Próba 27.11 noc (gałąź fix/g982-rampa-w-skrzyzowaniu, 6bf7b502, bez PR): rampa stron także dla par odcinków idących prosto przez skrzyżowanie zdejmuje jedno miejsce (krakowskie-1-1 190,80), ale dodaje 3 kerb-gap-bare (krakowskie-1-1 200..210,20..30 i 190..200,90..100, krakowskie-2-1 390..400,40..50); miejsca z wpisu zostają. Plac Wolności z Bernardyńską to inny układ: krótki łącznik w1054482135 (6,2 m, prawa strona 4,84 m z BDOT10k) skręca w Bernardyńską o ok. 30°, na progu STRAIGHT_ON, więc idzie gałęzią narożnika bez rampy stron; dodanie tam rampy psuje test Lubartowskiej z Olejną i nie usuwa zygzaka w teście syntetycznym. Kandydat: rampa stron przed zaokrągleniem narożnika (najpierw ramp, potem domknięcie w dysku), z testem narożnika Olejnej jako ograniczeniem.
- Kurator E4 r2 28.11: klasa obejmuje 34 klucze kerb-jag Podzamcza i Nabrzeża na grafie E4, w tym 3 nowe po wyjątkach KERBS_CHECKED (617,4; 467,8), (629,3; 541,1), (1057,8; 267,9), 0,22–0,31 m.
- 28.11: Łęczyńska przy zebrze (2663,1; 109,4), zygzak 0,36–0,46 m, na grafie E4 przeszła z testu G-837 (kerb-jag-places) do tej klasy; test ma ją znów objąć, gdy G-982 zostanie naprawione.
- fix/e4-wyjatki-szerokosci 28.11: nowy kerb-jag na złączu wyjątku KERBS_CHECKED Ronda Mohyły w330086796 (1087,8; 454,4) 0,17 m (podzamcze-2-1 1080..1090,450..460). Z wyjątkami Ronda Dmowskiego (1061,5; 322,8) 0,26 m i ul. Podzamcze (1078,3; 614,7) 0,23-0,25 m były jeszcze dwa; te wyjątki są wstrzymane (G-999) i wrócą z nimi.
### G-981 Przechodzień z trasy tłumu przy ukośnej fasadzie nadal przerzuca stronę skrętu (pozostałość G-980)
- Status: zgłoszone (27.11)
- Ważność: S3 · Zasięg: ucieczki przy fasadach ukośnych do kierunku „od gracza”, gdy przechodzień startuje kilka dziesiątych metra od punktu testu G-980; Krakowskie Przedmieście przy (275,4; −123,9) · Koszt: duży
- Gdzie: przechodzień postawiony na trasie tłumu (kurs 0,22 rad, NNE) w punkcie tej trasy 0,39 m od (275,4; −123,9), gracz 2 m na wschód; ziarna 3, 17 i 29. Na próbie grafu ulic E3 ten sam przechodzień (1002005, ziarno 17) rodzi się tam sam z siebie.
- Dowód: 5 skoków kursu w 5 s, jak przed poprawką G-980 (#1084), która działa tylko w punkcie (275,4; −123,9). Na próbie E3 sceny `flee-wall` trafiały w to miejsce: 4 skoki z graczem 1 m (ziarno 17) i 3 skoki (ziarno 29), po 0,5 do 0,8 rad. Od 27.11 sceny `flee-wall` są przypięte miejscem (`setWalkerDown` w `packages/sim/test/helpers.ts`), więc tego miejsca już nie sprawdzają.
- Próby (27.11, wycofane): ograniczenie szybkości obrotu uciekającego (steering behaviours, C. Reynolds 1999), także z obrotem w miejscu, pamięcią zamierzonego kierunku i obrotem plecami do gracza. Przy 8 rad/s przechodzień przy zachodniej ścianie hali W-3 skręca w narożnik i stoi 3 s, a w pościgu w zaułku przy (316; −95) skręca w narożnik zamiast uciec w górę; przy 20 rad/s pada już tylko W-3. Logika ucieczki w ciasnych miejscach polega na natychmiastowych zwrotach.
- Poprawka (proponowana): wybór całego kierunku ucieczki z mapy bezpieczeństwa (Brogue), nie tylko remisu skosów, z ADR-em i pomiarem budżetu W-3.
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: przechodzień na trasie tłumu w punkcie 0,39 m od (275,4; −123,9), gracz 2 m i 1 m na wschód: najwyżej 2 skoki kursu w 5 s i odległość od gracza co najmniej `FLEE_RADIUS`, na ziarnach 3, 17, 29; testy ucieczki zielone.

### G-965 Przycięty bieg schodów przy Szkolnej z za długim stopniem na skarpie
- Status: później (S4: jeden stopień ok. 0,6 m zamiast normy ok. 0,33 m w dolnej części biegu)
- Gdzie: bieg w66258183 (865,7–882,7, 593,8–603,4) w podzamcze-1-2, klucz skanu `steps-riser-norm podzamcze-1-2 883,597`
- Dowód: po G-963 bieg kończy się na krawężniku Szkolnej, 3 m przed osią ulicy. Dolne 6 m biegu leży na skarpie o nachyleniu ok. 0,6 (teren gry od −9,8 m przy krawężniku do −5,7 m), a `layFlight` nie mieści tam biegu normy (najwyżej 12 stopni, potem podest) nad terenem, więc stawia stopnie po terenie (`dueAt`): stopień 0,60 m na podstopniu 0,149 m. Przed G-963 bieg sięgał 3 m dalej, na jezdnię, i mieścił się w normie. Miejsce przyjęte w bazie skanu świadomie w PR G-963.
- Diagnoza (23.11, noc): bieg ma 17,36 m i 6,24 m wzniosu; pierwsze 10 m terenu gry wznosi się o 5,2 m (nachylenie 0,52–0,64 na odcinkach 0,5 m). Najstromszy bieg normy to podstopień 0,17 m na stopniu 0,26 m (nachylenie 0,65), czyli ok. 31 podstopni bez podestu na tym odcinku, a norma pozwala na 12 (`STEP_NORM.maxRun`); podest na takim zboczu leży pod terenem. `layFlight` nie ma więc rozwiązania w normie i wraca do stopni po terenie (`dueAt`). Sprawdzone: zapas „jeden bieg bez podestu” przed `dueAt` tego miejsca nie zdejmuje (zdejmuje inne, stare-miasto-1-1 736,143, kosztem biegu ponad 12 podstopni, więc odrzucony).
- Poprawka: teren gry pod biegiem, nie renderer. Skarpa z NMT przy Szkolnej jest bardziej stroma niż prawdziwe schody, które leżą we wcięciu: wcięcie terenu wzdłuż biegu do profilu biegu normy (jak `FLIGHT_RAMPS` w `sites.ts`), z przeglądem kuratora. Test przyjęcia: miejsce znika z bazy `steps-riser-norm`.

### G-016 Auta zaparkowane do 10 m za zebrą na dwukierunkowej 3 Maja
- Status: później (S4; pełny art. 49 PoRD dla dróg dwukierunkowych, po G-015)
- Gdzie: (−115,58, 31,83) 3,0 m, (−103,16, −32,87) 7,75 m, (−115,53, 25,62) 9,0 m za zebrą

### G-026 Zawrotki na wąskich ulicach mają promień ok. 1,5 m
- Status: zgłoszone (S4 proponowana)
- Gdzie: 7 nowych zawrotek z G-023 (rozstaw pasów 2,7–3,3 m)
- Dowód: weryfikator G-023: sedan 4,5 m obraca się prawie w miejscu; na Alei promień 8–14,5 m.
- Test przyjęcia: kontrola minimalnego promienia zawrotki albo zawracanie wielopunktowe.

### G-027 Skok pozycji auta na Zielonej
- Status: zgłoszone (do potwierdzenia)
- Gdzie: Zielona#21:d, z (271,6, −18) do (238,6, 4,7) w jednym kroku
- Dowód: sonda weryfikatora G-023 (seed 3, 8:00, 60 s); może być resynchronizacją auta poza wzrokiem.

### G-036 Sąsiednie zawrotki na Alei Tysiąclecia przy targu stykają się w wierzchołku
- Status: zgłoszone (z G-006)
- Ważność: S3 · Gdzie: ok. (756, 345) · Dowód: naprawiacz G-006: półokręgi o różnym promieniu sięgają tego samego wierzchołka; 24 zdarzenia kolizji na seedach 1–2 już na starej bazie (rodzina G-025/G-026, `turnRound`/`uTurn`).

### G-041 Wzór bruku placu przesuwa się na granicy chunków
- Status: zgłoszone (z G-018)
- Ważność: S4 (proponowana) · Zasięg: każdy plac `square` na granicy chunków · Koszt: mały
- Gdzie: Plac Litewski, x ≈ 20 (szew krakowskie-0-1/1-1)
- Dowód: naprawiacz G-018, zrzut po poprawce: wzór płyt nie łączy się na szwie. Bruk `square` jest przycięty osobno w każdym chunku, a UV liczone z prostokąta kawałka (`obbLocal`); możliwy też podwójny `square` w chunku (bez pomiaru z-fightingu).
- Pakiet właściciela: packages/engine (renderer/mapcity)

### G-042 Strome schody pod brukiem placu mogą przebijać bruk
- Status: zgłoszone (z G-018)
- Ważność: S4 (proponowana) · Zasięg: 15 pasów schodów w 100% pod `square`/`cobble`, np. krakowskie-2-0 (414, −90), podzamcze-1-0 (886, 223), stare-miasto-0-0 (575, −70) · Koszt: mały
- Dowód: naprawiacz G-018. Importer stawia schody na wierzchu (`ORDER` steps: 8), a renderer pod placem (stopnie +0,05, `square` +0,08). Do decyzji, która warstwa wygrywa. Osobno: 15 stromych biegów z płaskimi odcinkami ma pojedyncze podstopnie < 4,5 cm (np. stare-miasto-1-0 (680, −193)), których `steps-micro-riser` nie liczy.
- Pakiet właściciela: packages/engine (renderer/mapcity) / tools/osm-import

### G-007 Strzałki na pasach i napis BUS
- Status: później (ADR-0052 „Na później”)

## Proponowane kontrole skanu (`tools/glitch-scan`)

| Kontrola | Definicja | Baza |
|---|---|---|
| `landmark-default-height` | Budynek z listy zabytków skanu (`LANDMARK_BUILDINGS`) z `source: "default"` (wysokość z wartości domyślnej dzielnicy) | 3 (w66258167 Kaplica Trójcy, w67508958 Teatr Osterwy, w66330578 kościół Nawrócenia św. Pawła); 2 po G-204, 1 po #208 (Teatr Osterwy); G-204 |
| `church-fake-tower` | Kościół (`use: church`), któremu `addTowers` dokłada wierzchołki wież, a nie ma go na liście kościołów z prawdziwą wieżą (NMPT/OSM; dziś: Brygidki w66264082, św. Jozafata w69916021, św. Mikołaja w66258180, Świętego Ducha w66264126, cerkiew Przemienienia w66264148, Bernardyni w66330578) | 4 po #198 (Kapucyni, św. Piotra, św. Wojciecha, Niecała 4; Karmelici zdjęci w #198); G-215 |
| `church-tower-off-building` | Środek wieży proceduralnej (`towerSpots`) poza obrysem swojego budynku | 0 po #198 (w skanie od #198); G-212 |
| `church-over-nmpt` | Budynek `use: church` z `source: "default"` bez pomiaru albo z okapem lub kalenicą ponad 1,5 m nad pomiarem NMPT (`CHURCH_SURFACE`); dawniej proponowana jako `church-default-height` | 9 przed #208, 0 po #208; G-216 |
| `church-part-below-roof` | Kościół z pomiarem NMPT, w którego obrysie ponad 15 % komórek leży co najmniej 2 m nad terenem i ponad 3 m pod okapem gry (niższa część na wysokości nawy); dane z siatki NMPT jak `CHURCH_SURFACE` albo lista udziałów | 5 (szacunek z sondy #208: Świętego Ducha, św. Piotra, Brygidki, Karmelici, św. Mikołaja); G-238 |
| `osm-tower-default-height` | Budynek z OSM z `man_made=tower` albo `tower:type` bez `height` i `building:levels` (wysokość z wartości domyślnej dzielnicy) | 1 (w680377807 dzwonnica św. Mikołaja, G-235; w1382552285 wieża św. Jozafata poprawiona w #207); G-224 |
| `tower-area-missing` | Obrys z OSM `man_made=tower` (zamknięta droga, środek w mapie) bez budynku gry o tym ID, ani własnego, ani części innego | 2 (w1002739983, w1002739984 Pałac Lubomirskich, G-249); 3 przed #216 (G-098); 0 po #220 |
| `measured-over-nmpt` | Budynek albo część z pomiarem NMPT w tabeli jak `CHURCH_SURFACE` (rozszerzonej o budynki niekościelne: Pałac Lubomirskich w67508859 okap 11,0 i wierzch 12,0, wieże w1002739983/4 wierzch 17,9, w232805924 wierzch 4,6, sprostowane z 5,1 przy przeglądzie #224), którego okap albo wierzch w grze odbiega od pomiaru o ponad 1,5 m | 1 (w232805924, G-251); 0 po G-251; T-136, T-137 |
| `tower-roof-ridge` | Część albo budynek z `man_made=tower` lub `tower:type`, z dachem (`roof` > 0) i bez `roofShape`, który renderer rysuje jako czterospadowy z kalenicą, choć NMPT ma jeden wierzchołek | 1 (szacunek: w1090997970 Brygidki, T-060) |
| `steps-narrower-than-walls` | Bieg `highway=steps` między dwoma równoległymi `barrier=wall` (do 15 m od osi po obu stronach), gdy odstęp murków przekracza szerokość pasa `steps` w grze o ponad 1 m. Wymaga murków w wyciągu | 1 (schody zamkowe); G-203 |
| `plan-prop-off-target` | Rekwizyt z wpisu planu z `points` przesunięty przez generator o ponad 4 m od swojego punktu albo na drugą stronę ściany budynku | 2 (reflektory Zamku); G-206 |
| `landmark-missing` | Lista ID z OSM: r7224409, w66286371, w66286341, w66264159, w66264120, w232362876, w66286338, r2366732, w48500136, w450180469, w66258167, w67508958, w66330578. Liczy ID, których nie ma w `MAP_CHUNKS` albo które usuwa `clearedBuilding`. Do tego monumenty Placu Litewskiego (n481952877, n481952879, n481952880) wśród rekwizytów `monument` w promieniu 1 m | 2 (Osterwy, Bernardyni) |
| `landmark-overbuilt` | Budynek z `verticalOf(...).rise > 0` w promieniu 30 m od środka landmarku, którego nazwa pasuje do /brama\|wieża\|trybuna\|katedr\|ratusz\|zamek\|donżon\|kościół\|bazylika\|kaplica/i, i którego `y + height + roof + rise` przekracza szczyt landmarku | 2 (w66293355 przy Bramie Grodzkiej, w66324576 przy Kościele Ewangelicznym). Dla pełnego `isLandmark` baza wynosi 12 (m.in. pałace i urzędy w Krakowskim) |
| `terrain-off-pads` | `\|groundY − rawHeight\| > 0,3 m` na siatce co 5 m poza `PADS` (z `blend`), rampami schodów i pomostami | 0 |
| `terrain-off-dtm` | Test w tools/osm-import, bo potrzebuje `data/terrain`: `\|rawHeight − NMT 1 m\| > 1,0 m` na siatce co 10 m w prostokątach dzielnic | 2 w Krakowskim i na Starym Mieście; reszta miasta niezmierzona |
| `street-attr-mismatch` | Kawałek ulicy, którego nazwa, flaga `oneway` albo kierunek różni się od najbliższej drogi OSM o tej nazwie (≤ 1 m) | 0 |
| `building-cleared-unregistered` | Budynek usuwany przez `clearedBuilding` spoza listy z rejestru topografii | 0 (lista: w672635872, w672635873, w458298766, w1354195809) |
| `building-part-ignored` | Test importu: budynek z `building:part` wyższym od własnej bryły o ponad 3 m. Wymaga zachowania części w ekstrakcie | ≥ 5 w próbce, do ustalenia po ponownym pobraniu |
| `civic-as-residential` | Budynek gry z `use` ∉ {civic, historic, church}. Część A: jego tagi OSM mają `office=government`, `government=*` albo `amenity` ∈ {townhall, courthouse, library, theatre, post_office, arts_centre}. Część B: w obrysie leży punkt `amenity` ∈ {townhall, courthouse, theatre, library, arts_centre}, obrys ma `building` ∈ {yes, public, government, civic}, a adresy punktu i obrysu są zgodne albo któregoś brak (jak G-051). Test importu, bo potrzebuje tagów i punktów z `data/osm` | A 2 (w55897069, w67498728), B 2 (w67508958 Teatr Osterwy, w55897083), razem 4 na efeb31b (G-097, G-120) |
| `part-buried-in-roof` | Część z OSM podniesiona na obrys (`soffit`), której szczyt (ściany i dach) leży poniżej połaci dachu obrysu nad środkiem części; połać liczona jak `addHipRoof` (wcięcie `min(rise/0,84+0,35; 1,15·pole/obwód)`) | 1 (w619138853 na Ratuszu, G-117) |
| `fractional-levels-rounded` | Obrys albo część z ułamkowym `building:levels` bez `height`, w których ściany nad cokołem przekraczają `building:levels × 3,2 m` o ponad 0,5 m | 6 (G-116) |
| `landmark-colour-ignored` | Budynek z `isLandmark` z `roof:colour` albo `building:colour` w OSM, któremu gra rysuje dach albo tynk z innej rodziny kolorów | 25 (G-118) |
| `vehicle-below-surface` | Pojazd z `PARKED_CARS` albo blok sceny ze skórką `car`, `van`, `wreck`: w środku i 4 narożnikach obrysu `groundY + SURFACE_LIFT(nawierzchnia)` wyżej od spodu pojazdu o ponad 0,15 m | 38 z 87 (G-130) |
| `vehicle-on-pavement` | Pojazd jak wyżej z ≥ 1 narożnikiem na `sidewalk`, `footway`, `steps` albo `square` bez `road` i `cobble`, poza listą celowych z rejestru (T-077: wrak (152.6, −51), furgonetka (112, −42)) | 3 bez listy (2 auta z 1/5 narożnika na `footway` przy (922.9, 430.6) i (745.9, 447.7), blok `car` (400.5, −23.5)); 0 po dopisaniu do rejestru albo poprawce |
| `small-freestanding-tall` | Obrys `source: "default"` o polu do `SMALL_ALONE_AREA` = 50 m², bez innego obrysu bliżej niż 1 m, z `levels` > 1 | 2 (G-127; zostają przybudówki z G-134) |
| `landmark-monument-generic` | Pomnik z `LANDMARK_MONUMENTS`, którego rekwizyt `monument` ma kształt ogólny (`figure` albo `abstract`) zamiast własnego | 2 (G-128) |
| `old-town-ring-cuts-block` | Budynek z `addr:street` ∈ {Rynek, Grodzka (na zachód od Bramy Grodzkiej, x < 705), Jezuicka, Złota, Dominikańska, Archidiakońska} ze środkiem poza `OLD_TOWN_RING`; para: `outside-ring-in-old-town` (budynek z adresem Królewskiej, Podwala, Kowalskiej, Lubartowskiej albo Noworybnej, bez `historic=city_gate`, ze środkiem w obrysie) | 22 i 0 (G-271, T-142) |
| `green-wall-plastered` | Budynek albo część z zielonym `building:colour` w OSM (green, darkgreen, #rgb z przewagą G) i zielonym `roof:colour` albo `building:part=tower`, którego kolor ściany (`style.plaster`) leży w paletach tynku (`PLASTER_SWATCHES`); węższy przypadek `landmark-colour-ignored` | 3 (w618268118, w617763432, w619138854; G-272, T-143) |
- Źródło: audyt topografii 1 (kurator, 31.10); `part-buried-in-roof`…`landmark-colour-ignored`: audyt gmachów publicznych (kurator, 31.10); cztery ostatnie: audyt Placu Litewskiego i Pedetu (kurator, 31.10).

### G-055 Liczba wywołań rysowania skacze między klatkami w ustalonym mieście
- Status: zgłoszone (z weryfikacji G-031)
- Ważność: S4 (proponowana) · Koszt: nieznany
- Dowód: w tym samym punkcie (300, −60) przy ustalonym mieście kolejne klatki dają 223 i 163 wywołania. Sprawdzić, skąd różnica (komórki przebudowywane leniwie, glow, cienie), i czy nie zaszumia budżetów w `npr-perf`.
- Pakiet właściciela: packages/engine

### G-060 Części `building:part` niższe od obrysu pomijane przy pokryciu < 75% (Podzamcze)
- Status: zgłoszone (z przeglądu topografii G-049)
- Ważność: S4 (proponowana) · Zasięg: 2 budynki · Koszt: mały
- Gdzie: w1306000298 (650.3, 479.5), w1306000299 (658.8, 503); T-019
- Dowód: części OSM w73833861/65 i w587306232 mają 4 kondygnacje, w73833864 ma 2, a obrysy w grze mają 16 m (pokrycie 43% i 32%). Tagowanie OSM niespójne; możliwe rozwiązanie: rysować części, resztę obrysu zostawić
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: nowa kontrola skanu `building-part-lower-ignored` (okap części > 1 kondygnację niżej od ścian obrysu w jej środku), baza 2 → 0

### G-069 Postać zespawnowana pod mostem trafia na pomost
- Status: zgłoszone (z weryfikacji G-062)
- Ważność: S4 (proponowana) · Zasięg: pod pomostami · Koszt: mały
- Dowód: `settle`/`clearSpot` (`placement.ts:17`), teleport w `app/debug-api.ts` (l.145), `street-scenes`, `micro-events` i spawn tłumu biorą najwyższy pomost; rekwizyty ulicy też (artwork (745, 166.4), stragan (750.1, 177.7) na pomoście Zamkowej)
- Pakiet właściciela: packages/sim (content, world)
- Test przyjęcia: spawn w punkcie pod pomostem z prześwitem > 2 m stoi na terenie
- 29.11 (po #1142): stragan (750,1; 177,7) i postać kolejki stoją na pomoście Zamkowej, bo treść liczy wysokość punktu przez ground(x, z), który zwraca najwyższy pomost; clearSpot stawia stopy już według zasięgu kroku. Poprawka dotyka kilku systemów sim (street-scenes, micro-events, tłum, debug-api), więc koszt raczej średni niż mały.

### G-079 Wypełnione wirydarze klasztorów Kapucynów i Dominikanów
- Status: zgłoszone (audyt bram i przejazdów) · Ważność: S4 · Koszt: średni (dziury multipoligonów)
- Gdzie: r5420680, r2366732; ścieżki wirydarza i przejście w586408568 w środku bryły; T-042
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: dziedziniec z `inner` multipoligonu jest otwarty i dostępny przejściem z OSM; `runsInside` widzi dziury, więc w586408568 (wirydarz Dominikanów → Zaułek Giedroycia, `tunnel=yes`) dostaje przejście przez r2366732 (uwaga kuratora z przeglądu G-076)
- 13.11 audyt luk SM: ta sama reguła wypełnia 22 inne dziedzińce multipoligonów (ok. 6 450 m²): SM r5420359 420, r3119721 137, r6477272 112, r18246399/400/401 69+67+26, r6477346 63, r7224409 41; Krakowskie r1071052 2 849, r1071050 819, r14476826 638, r1071051 205, r1207679 204, r1207677 155, r5420467 96, r17337408 70, r1156579 31; Podzamcze r6476362 234, r6476361 213. Jedna reguła: inner >= 20 m² otwarty, chyba że NMPT/LoD2 pokazuje dach; ważność do S3. Proponowana kontrola courtyard-filled (baza 24 pierścienie).
- 14.11: zakres poszerzony o dziedzińce Centrum Kultury r1071050 i Szkoły Urszulanek r14476826 (T-042). Test przyjęcia obejmuje też 4 drzewa z OSM (n7261650288…90, n9992771464), które mają wrócić do gry po otwarciu dziedzińców, czyli spadek osm-furniture-missing o 4.
- 29.11 karta CK: z 819 m² r1071050 otworzyć tylko duży wirydarz w67884879 (615 m²); dwa małe są zadaszone (NMPT ok. 10 m), reguła z NMPT je zostawi. Holo-wystawa ADR-0111 nad dziedzińcem zależy od tej poprawki.
- 24.12 Brama Krakowska r7224409: dziedziniec 6 × 7 m (w676244919) potwierdzony zdjęciami użytkownika i NMPT (0 m). Idzie pierwszy z listy, razem z G-2084; plan docs/plany/brama-krakowska-dziedziniec.md.

### G-080 Dach dwuspadowy i pulpitowy liczony od prostokąta całego obrysu
- Status: zgłoszone (weryfikacja ADR-0064 etap 1, PR #78) · Ważność: S4 · Koszt: średni
- Gdzie: budynki wieloskrzydłowe: Zamek w48500136 (jedna połać nad wszystkimi skrzydłami), w232362886, r18246400
- Pakiet właściciela: packages/engine (`mapcity/roof-shapes.ts`)
- Test przyjęcia: osobna kalenica lub połać na każde skrzydło obrysu wklęsłego
- 15.11 G-841: Zamek w48500136 ma przepis z attyką, który chowa dach; reguła ogólna dla budynków wieloskrzydłowych dalej otwarta

### G-081 Deptaki węższe niż pierzeja: goły teren między pasem bruku a fasadami
- Status: zgłoszone (audyt dróg, T-045)
- Ważność: S3 (proponowana: główna ulica Lublina wygląda jak 8 m chodnik w błocie) · Zasięg: deptaki bez `width`, 59 z 206 przekrojów · Koszt: średni
- Gdzie: Krakowskie Przedmieście w177528393 (266..327, −73..−86), Jezuicka w173565066 (541..619, −120..−135), Grodzka w385706810 (663..679, 82..105)
- Dowód: przekroje co 10 m od osi do fasady: KP 21,2 m między fasadami, 9,6 m bez nawierzchni
- Przyczyna: `lineBands` (`ground.ts`) buforuje `pedestrian` na `width ?? 8`
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kontrola `pedestrian-bare` 59 → ≤ 10

### G-086 Nawierzchnie: kostka na jezdni jako asfalt, ścieżki gruntowe jako utwardzone
- Status: zgłoszone (audyt dróg) (T-052) · Ważność: S4 · Koszt: średni (kontrakt `GroundSurface` w core, ADR)

### G-099 Pas poszerzenia Krakowskiego bez mebli z planu (latarnie, obeliski)
- Status: zgłoszone (z przeglądu kuratora G-052) · Ważność: S3 (proponowana; ciemne ulice nocą) · Zasięg: pas 660 × 70 m · Koszt: mały–średni
- Gdzie: T-061 (Narutowicza, Peowiaków, Zesłańców Sybiru, Bernardyńska; obeliski na Placu Kochanowskiego)
- Przyczyna: plan `docs/world/lublin-props.todo.json` (29.10) ma pozycje tylko w starych prostokątach; reguła `lamps.krakowskie-side` nie obejmuje pasa poniżej −200
- Pakiet właściciela: tools/osm-import (plan mebli)
- Test przyjęcia: kontrola `lit-street-dark` (odcinki nazwanych dróg z `lit=yes` dalej niż 30 m od latarni, w metrach) w pasie 0; obeliski w promieniu 1 m od węzłów OSM. Ostrożnie z ADR-0064 etap 3 (oświetlenie z `lit`), który robi to samo w całym mieście
- 14.11 audyt ADR-0077: przyczyna szersza: osm:props czyta statyczny plan, nie wyciągi; poprawka: data/osm/points/furniture.json z osm:fetch i kontrola osm-furniture-missing (baza 72: 70 w pasie, 2 słupki poza nim)
- 14.11 gałąź ccr-ec2c4269-ilh8k8-furniture-osm: furniture.json z osm:fetch, grupy osm.furniture.*; pas z < −200: +28 drzew, +28 słupków, +4 ławki i inne; osm-furniture-missing 97 -> 33 (w pasie 69 -> 5; reszta to 28 węzłów planu odrzuconych przy rozstawieniu); przegląd kuratora w toku
- 14.11: meble i drzewa w pasie z < −200 przyszły z wyciągu OSM (gałąź furniture-osm, przegląd kuratora ZGODNE Z UWAGAMI). Do zrobienia zostają latarnie, obeliski n481952883 i n7788786232 oraz tablice n11407618262 i n13589357167.

### G-111 Resztka G-094: krawędzie przedsionka Trasy Podziemnej
- Status: zgłoszone (z weryfikacji G-094) · Ważność: S4 · Zasięg: 1 wejście · Koszt: mały
- Gdzie: `packages/sim/src/content/kanal-underground.ts:113-122`; przy południowej ścianie przedsionka (z −58,0…−57,6) wnętrze zaczyna się 0,81–1,03 m za fasadą, przy północnej 0,06–0,35 m; pokój drzwi wystaje do 0,21 m przed fasadę przy z ≈ −56,5 (z histerezą wnętrze trzyma się do 0,66 m na Rynku)
- Przyczyna: pokój drzwi ma tylko 1 m szerokości, a fasada ma załamanie z minimum 567,21 przy z −57,7; kontrola `interior-entrance-gap` próbkuje tylko oś przejścia, a `interior-outside-building` ma tolerancję 0,3 m
- Pakiet właściciela: packages/sim
- Test przyjęcia: kontrola `interior-entrance-gap` próbkuje całą szerokość przejścia (co 0,25 m) i daje 0; schodkowe pokoje wzdłuż fasady

### G-115 Megawieża Tatar z Nabrzeża: podstawa nad horyzontem
- Status: zgłoszone (z ADR-0063 etap 2; było już przed nim) · Ważność: S4 · Koszt: mały
- Gdzie: panorama (ADR-0051), wieża Tatary (1900, 1500) widziana z Nabrzeża; T-056
- Pakiet właściciela: packages/engine (mapcity/skyline)
- Test przyjęcia: podstawa wieży poniżej linii terenu panoramy z każdego punktu Nabrzeża

### G-118 Kolory z OSM (`building:colour`, `roof:colour`) pomijane na zabytkach
- Status: zgłoszone (audyt gmachów publicznych, kurator 31.10)
- Ważność: S4 (proponowana) · Zasięg: 25 budynków gry z kolorami w OSM, wszystkie to zabytki albo ich części · Koszt: średni
- Gdzie: Ratusz (żółty tynk, czerwony dach, zielona wieża) i Trybunał (beżowy, zielony dach blaszany) jako szare tynki i grafitowe dachy; T-066
- Dowód: `facade-style.ts`: dla `civic` tynk z `CIVIC_PLASTER` i dach zawsze z `ROOFS_METAL`; import nie przenosi tagów koloru do `LublinBuildingData`
- Pakiet właściciela: tools/osm-import (pole koloru w widoku) i packages/engine (mapcity/facade-style); kontrakt widoku `building`, więc dopisek do ADR-0064
- Test przyjęcia: zabytek z `roof:colour=green|red` dostaje dach z odpowiedniej rodziny palety (miedź, dachówka), a z `building:colour` najbliższy tynk palety; kontrola `landmark-colour-ignored` 25 → 0

### G-119 Ratusz i Trybunał bez przepisu zabytku (fasada jak każdy gmach)
- Status: częściowo naprawione w #571; drobne różnice S4 do zbiorczego przeglądu; wcześniej: w PR #571 (przegląd kuratora runda 2: ZGODNE); wcześniej: w poprawce, runda 2 (PR #571: portyk wielkiego porządku, wieża według NMPT/LOD2); wcześniej: w przepisie (gałąź ccr-ec2c4269-ilh8k8-g119); wcześniej: zgłoszone (audyt gmachów publicznych, kurator 31.10); to praca ADR-0062 etap 4
- Ważność: S3 (proponowana; dwa główne punkty orientacyjne, zgłoszenie użytkownika „trzeba poprawić urząd miasta”) · Zasięg: szeroki (Plac Łokietka, Rynek) · Koszt: duży
- Gdzie: Ratusz w66264120 z częściami w619138853 i w619138854; Trybunał w66264159; T-064, T-065, T-067
- Dowód: zrzuty `ratusz-s`, `ratusz-wide`, `ratusz-ne` i `trybunal-wide` (scratchpad kuratora): Ratusz wygląda jak biurowiec z siatką 5 rzędów okien i bez wejścia, a jego wieża jest grafitowym słupkiem nad połacią
- Przyczyna: brak przepisu w `landmarks/recipes.ts`; plan fasad dla `civic` (ADR-0051)
- Pakiet właściciela: packages/engine (mapcity/landmarks)
- Test przyjęcia: przepis Ratusza: ryzalit w osi fasady południowej z wejściem głównym, wieża z OSM z tarczą zegara (do potwierdzenia zdjęciem), kondygnacje w rytmie fasady klasycystycznej, kolory z T-066, warstwa 2077 bez nadbudowy (podpis, światło na gzymsach). Przepis Trybunału: wieżyczka zegarowa na kalenicy, jeśli potwierdzi ją zdjęcie. Przegląd kuratora ze zdjęciem; migawka NPR obejrzana
- Kurator 15.11 (zdjęcia użytkownika: Lublin360 2017, GSV 2025; przegląd modelu na main 6e7ea41, bez przepisu w landmarks/recipes.ts): w grze ryzalit w619138853 to gładki prostopadłościan pod połacią (G-117), fasada civic z równą siatką wysokich okien i gzymsami (facade-style), drzwi (415,1; −85,0), 3 biegi po 9 stopni w1095048695–97, kolor #ffff00 jako blady żółty z palety, brak masztu na dachu. W Lublinie, do przepisu: portyk na całą szerokość ryzalitu z 4 kolumnami o gładkich trzonach (głowice jońskie wg użytkownika; na zdjęciach słabo widoczne) na cokole, belkowanie z balkonem z tralkową balustradą na piętrze (nie trójkątny fronton; nad ryzalitem attyka); szerokie schody przed portykiem na jego szerokość (ok. 8–9 stopni, donice po bokach); parter skrzydeł z boniowaniem pasowym i prostokątnymi oknami, piętro z oknami zamkniętymi półkoliście w płycinach łukowych, wyższe piętro z prostokątnymi oknami z naczółkami; tynk piaskowy (jasna ochra) z jaśniejszymi, kremowymi detalami; maszt z flagą na osi ryzalitu; tablice pamiątkowe na lewym skrzydle. Wieża z OSM w619138854 i zegar nie są widoczne na tych zdjęciach: tarczę od strony Bramy Krakowskiej (wschód) potwierdzić zdjęciem przed przepisem. T-067
- 15.11 zdjęcie użytkownika (Street View 05.2025, narożnik od Placu Łokietka): wieża wyrasta z osi ryzalitu nad portykiem, dolna kondygnacja w kolorze elewacji z zegarem, wyżej kwadratowa z pilastrami, zielony hełm z latarnią i iglicą; trzy flagi nad balkonem; skrzydła z oknami półkolistymi w płycinach i niskim czerwonym dachem. W przepisie (gałąź ccr-ec2c4269-ilh8k8-g119).
- Poprawka użytkownika 15.11: flag nad balkonem jest pięć, nie trzy.
- Przepis ratusza w PR #571 (c768d2f): portyk z kolizją, balkon, 5 flag, fasada pałacowa, wieża z zegarem i hełmem 5 m (OSM bez roof:height), dach 3,5 m (G-117). W przeglądzie kuratora.
- Kurator 15.11, przegląd c768d2f: NIEZGODNE (T-067). P1 portyk wielkiego porządku: kolumny przez parter i I piętro, balkon przed oknami II piętra na ok. 10 m (NMPT 9,6–11,0 m, flagi do 15,2 m; Lublin360 2017: głowice na wysokości łuków okien I piętra); dziś balkon na gzymsie parteru ok. 5,8 m, COLUMN_TOP 6 w porticoes.ts do podniesienia razem z asercją w lublin-vertical.test.ts. P2 wieża: korpus 25 → ok. 30,5 m (NMPT 29,6–31,8), szczyt 30,1 → ok. 38 m (NMPT 38,2, LOD2 37,7), kondygnacja z zegarem ok. 4 m, miedziana ok. 6 m, hełm z latarnią i iglicą ok. 7,5 m; wysokości z danych GUGiK (korekta importu dla w619138854), hełm 5 m overGuess wtedy zbędny. Przyjęte: dach skrzydeł 3,5 m (G-117), blok ryzalitu, cofnięcie 1,5 m jak OSM, drzwi przepisu, 4 kolumny, 5 flag, zegar, okna.
- 15.11 kurator, przegląd rundy 2 (ecc0696, T-067): ZGODNE, P1 i P2 przyjęte (balkon 10,3 m, maszty 15,5 m, wieża 30,5/38,1 m wobec NMPT 29,6–31,8/38,2 m). Niekrytyczne, do osobnej drobnej poprawki (S4): zwieńczenie wieży jako kwadratowa miedziana latarnia z niską piramidką, kulą i wiatrowskazem zamiast dzwonu i okrągłej latarni; na kondygnacji miedzianej okno półkoliste i okrągła tarcza zamiast szczeliny (GSV 2025, fc71f17e)
- Scalone w #571 (15.11). Zostają drobne różnice S4: zwieńczenie wieży (kwadratowa latarnia, piramidka, kula, wiatrowskaz), okno półkoliste kondygnacji miedzianej, stopnie schodów, głowice jońskie, tablice pamiątkowe.
- 15.11 przegląd S4: resztki po #571 (zwieńczenie wieży, okno półkoliste, stopnie, głowice jońskie, tablice) to praca przepisu zabytku w engine (landmarks) ze zrzutami i przeglądem zdjęć; koszt średni, poza partią S4 (wygląd zabytku, nie drobny glitch mapy).

### G-121 Poczta Główna jako sklep z nadbudową
- Status: zgłoszone (audyt gmachów publicznych, kurator 31.10); przed poprawką trzeba potwierdzić budynek zdjęciem albo w rejestrze NID
- Ważność: S4 (proponowana) · Zasięg: 1 · Koszt: mały
- Gdzie: w69672579 (−45, −75), Krakowskie Przedmieście 50; punkt `amenity=post_office` „Poczta Główna” n2526835832; T-070
- Dowód: OSM `building=retail`, `building:levels=5`, więc w grze `commercial` z witrynami, nadbudową +6 m i bez nazwy
- Pakiet właściciela: tools/osm-import (`corrections.ts` z wpisem T-070, albo poprawka w OSM)
- Test przyjęcia: po potwierdzeniu `use=civic` z nazwą „Poczta Główna” i bez nadbudowy

### G-122 Gmachy publiczne z domyślną wysokością i płaskim dachem
- Status: później (czeka na ADR-0064 etap 11 (LOD2) albo 14 (NMPT); bez danych poprawka byłaby zgadywaniem)
- Ważność: S4 · Zasięg: 7 (Sąd Okręgowy, Collegium Maximum, Collegium Medicum, Świętoduska 3, Peowiaków 13 ×2, Teatr Osterwy) · Koszt: średni
- Gdzie: T-071
- Dowód: `source: "default"` albo brak `roof:shape` przy `use=civic`: 4 kondygnacje i dach płaski
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: wysokość z LOD2 albo NMPT (mediana w obrysie) i dach z LOD2; rozbieżność > 20% z OSM do przeglądu kuratora

### G-126 Pedet z domyślną wysokością `commercial` i fasadą kamienicy
- Status: zgłoszone (12.11, przejście krakowskie-1-0: wysokość naprawiona w #429: 19,8 m, 4 kondygnacje, `source: lod1`, LoD2 okap 20,7, kalenica główna 21,4; zostaje fasada `shop=mall`). Zgłoszenie użytkownika 31.10: „brakuje rozbudowania galerii Pedet”
- Ważność: S3 (proponowana; punkt orientacyjny Krakowskiego z podpisem) · Zasięg: 1 (zasada dotyczy też innych `building=retail` bez `building:levels`) · Koszt: mały (wysokość), średni (fasada domu towarowego)
- Gdzie: w67508935 (124.1, −128.1), Krakowskie Przedmieście 40; T-073
- Dowód: OSM `building=retail`, `shop=mall`, bez `building:levels`, `height` i `building:part`. W grze `levels: 3`, `source: "default"`, ściany 10,4 m nad najwyższym terenem; zrzuty `pedet-ne.png`, `pedet-east.png`, `pedet-north.png`, `pedet-sw.png` (scratchpad kuratora) pokazują trzykondygnacyjną fasadę kamienicy z siatką okien, bez witryn
- Przyczyna: `defaultLevels` w `tools/osm-import/src/building-tags.ts` daje każdemu `commercial` 3 kondygnacje, a renderer rysuje go jak kamienicę z witryną
- Pakiet właściciela: tools/osm-import (wysokość: `corrections.ts` z wpisem T-073 albo dane LOD2/NMPT); packages/engine/src/renderer/mapcity (fasada `shop=mall`/`department_store`: pasy witryn i pełne ściany pięter handlowych zamiast okien mieszkań)
- Test przyjęcia: `shop=mall` dostaje fasadę handlową (test planu fasady w engine); baza `landmark-overbuilt` bez wzrostu

### G-128 Pomniki Placu Litewskiego jako ta sama stojąca postać (Piłsudski bez konia)
- Status: zgłoszone (audyt Placu Litewskiego, kurator 31.10). Zgłoszenie użytkownika: „brakuje pomnika Józefa Piłsudskiego”
- Ważność: S3 (proponowana; zabytek z listy kuratora nie do rozpoznania) · Zasięg: 2 z 3 pomników `LANDMARK_MONUMENTS` (Piłsudski n481952877, 3 Maja n481952880); Unia n481952879 ma własny obelisk · Koszt: średni (model konny), mały (blok 3 Maja)
- Gdzie: (−45.8, −13.3) i (−87.1, −22.6); T-075; zrzuty `pilsudski.png`, `pilsudski-diag.png`
- Dowód: `shapeOf` w `tools/osm-import/src/props-gen.ts` daje każdemu `monument` poza obeliskiem i koziołkiem kształt 1 (`figure`): cokół 1,8 m i postać ok. 2,1 m, razem ok. 3,9 m. `landmark-missing` liczy tylko obecność rekwizytu, więc daje 0
- Pakiet właściciela: packages/engine/src/renderer/mapcity (`prop-civic.ts`: kształty `equestrian` i `constitution`); tools/osm-import (`shapeOf` po ID planu); packages/sim (`furniture.ts`: kolizja cokołu nowego kształtu)
- Test przyjęcia: n481952877 rysowany jako pomnik konny ok. 7,3 m (cokół ok. 3 m, koń z jeźdźcem ok. 4,3 m) w brązie, warstwa 2077 według planu (neonowy kontur, graffiti AR na cokole); 3 Maja jako blok z orłem; kontrola `landmark-monument-generic` 2 → 0; budżet wywołań rysowania bez wzrostu (kształt w siatce mebli bloku)

### G-129 Fontanna multimedialna na Placu Litewskim bez strumieni, czaszy i pokazu
- Status: zgłoszone (audyt Placu Litewskiego, kurator 31.10). Prośba użytkownika: „fontanna na Litewskim powinna być spektakularna”
- Ważność: S3 (proponowana; najważniejsza atrakcja placu) · Zasięg: 1 (zasada dotyczy też kaskady w503047622 i fontanny z wieżą ciśnień w256406832) · Koszt: średni; 12.11 (kurator, przegląd paczki, T-281): woda w niecce płytka i przejrzysta, dno jasne (granit). Test przyjęcia: w dzień niecka ma jasność ≥ 0,7 jasności kostki placu; kaskada w503047622 schodkowa z jasnego kamienia.
- Gdzie: w503047621 (x −35..−4.7, z 18.9..56.6); T-076; zrzuty `fountain.png`, `fountain-wide.png`
- Dowód: 16 dysz `fountain-jets` (`JETS["fountain-multimedia"] = 16` w `props-gen.ts`), każda to rurka 1 m z kulką (`fountainJets` w `prop-civic.ts`); woda w niecce płaska, bez czaszy w środku, balustrady i stopni-siedzisk
- Propozycja (NPR, 2077, bez nowych siatek): (1) dysze w siatce mebli bloku jako 3 pierścienie po obrysie (np. 48 + 32 + 16) i pióropusz w środku; strumienie to pionowe wstęgi z przecięciem w kształcie krzyża (2 quady, bez przezroczystości sortowanej), wysokości 1–4 m, w środku 8–12 m; (2) czasza z balustradą i drewniane stopnie z obrysu w siatce terenu, jak obrzeże `planBasin`; (3) poświata w siatce halo miasta (już jedna): kolory strumieni z palety neonu ADR-0051 (cyjan, magenta, bursztyn), nocą mocniejsze; (4) pokaz: wieczorem (21:00, w grze codziennie albo w piątki i soboty z `ClockPort`) wysokość i kolor z fazy w atrybucie wierzchołka, czytany przez istniejący materiał w shaderze; bez animacji CPU na wierzchołkach; (5) mgła z dysz jako istniejące cząsteczki pary (`STEAM_VENTS`), do 2 źródeł. Holo nad strumieniami (ADR-0051) opcjonalnie, w warstwie reklam
- Pakiet właściciela: packages/engine/src/renderer/mapcity (`prop-civic.ts`, `ground-plan.ts`); tools/osm-import (`props-gen.ts`: liczba i układ dysz z obrysu)
- Test przyjęcia: test planu: fontanna multimedialna ma ≥ 96 strumieni i czaszę w środku obrysu; `npr-perf` krakowskie-tpp bez wzrostu wywołań rysowania i aktywnych siatek (dziś 386 / 164); zrzut nocny z pokazem obejrzany przez kuratora

### G-134 Budynek z sąsiadem spoza chunków stoi w grze samotnie, a ścieżki kondygnacji zaokrąglają różnie
- Status: częściowo naprawione (#105: przecinek dziesiętny i zaokrąglenie w ścieżce z wysokością); przybudówki bez głównego budynku otwarte
- Ważność: S4 · Zasięg: w231832052 (Podwale 3, 14,8 m) i w231372264 (DPS „Kalina”, 13 m) jako samotne wysokie bloki; ułamkowe kondygnacje w ścieżce `heights`/`partTier`
- Gdzie: `tools/osm-import/src/generate.ts` (budynek trafia do chunka po środku obrysu, sąsiad ze środkiem poza chunkami nie trafia wcale); `parseLevels` dzieli po przecinku („4,5” daje 5, dziś brak w danych); ścieżka z wysokością przepuszcza ułamkowe `levels`, które renderer zaokrągla w górę, a ścieżka kondygnacji po G-116 w dół
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: spójne zaokrąglenie w obu ścieżkach z testem; budynki główne w66293125 (Podwale 3) i w171014956 (DPS „Kalina”) w grze albo przybudówki wycięte (T-080); proponowana kontrola `building-neighbour-missing` (obrys dzieli węzeł OSM z budynkiem nieobecnym w grze), baza ≥ 2

### G-137 Brama Grodzka bez attyki z wazami od strony Grodzkiej
- Status: odłożone (1.11, decyzja orkiestratora: sylwetka poza dachem z OSM wymaga wyjątku od ADR-0062; T-083)
- Ważność: S4 · Koszt: średni (nowy element zestawu poza bryłą)
- Pakiet właściciela: packages/engine (renderer, przepisy zabytków)

### G-142 Atlas nazw budynków: 32 wiersze na 118 nazw, część tabliczek pusta
- Status: zgłoszone (1.11, weryfikator ADR-0062 etap 2; etap w main, #109)
- Ważność: S3 · Zasięg: 121 nazwanych budynków (118 różnych nazw), 32 wiersze `NAME_SLOTS` bez zwalniania (29 po rezerwacji napisów zabytków); które tabliczki wyjdą puste, zależy od kolejności wczytywania komórek
- Gdzie: `packages/engine/src/renderer/mapcity/map-signs.ts` (`planBuildingSigns`, `slotFor`)
- Pakiet właściciela: packages/engine (renderer)
- Poprawka do wyboru: większy atlas, zwalnianie wierszy przy wyładowaniu komórki albo atlas na chunk; budżet tekstur na telefonie
- Test przyjęcia: wszystkie nazwy z wczytanych komórek mają wiersz; test ładowania w różnej kolejności
- 4.12 (kurator, #1349 r3 @ 59cb83de): atlas 64 wiersze (60 na nazwy) dla nazw najbliższych komórce 128 m gracza (NameRows, zasięg 1000 m); tabliczki zależą tylko od miejsca (4 drogi x 6 punktów, 0 różnic nazw), napis portyku Ratusza we wszystkich drogach. Stare Miasto mieści się w 120 m (0 przeskoków na 51 przejściach; w 250 m mediana 0, maks. 8), całe miasto nie: 125 nazw na 60 wierszy, w 320 m od środka chunków Starego Miasta brakuje do 4 nazw (np. Pałac Parysów, Cerkiew św. Jozafata). Scalone w #1349 (6f102bbf). Dalszy krok: atlas na całe miasto albo zamknięcie po decyzji.

### G-144 Szczeliny w asfalcie na styku dróg OSM na załamaniu
- Status: zgłoszone (1.11, naprawiacz G-138)
- Ważność: S4 · Zasięg: ok. 20 miejsc pod pasami ruchu poza Aleją Tysiąclecia, szczeliny 0,1–0,25 m (np. Mełgiewska 2370,285; Turystyczna 2526,357 i 2606,332); nabrzeze-1-1 (12.11): `lane-off-ground` Turystyczna#122:0 (2526; 357), miejsce wymienione w G-144; skan wciąż je liczy.
- Przyczyna: bufory dróg w `tools/osm-import/src/ground.ts` (`bufferLine`) mają ścięte końce, a do tego `simplifyRing` 0,3 i zaokrąglenie do 0,1
- Poprawka: zaokrąglone albo zachodzące końce buforów na styku dróg; tabele przez `osm:build`
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: punkty pasów co 0,1 m bez nawierzchni → 0 poza zawracaniem na Alei Tysiąclecia; `lane-off-ground` 9 → 8
- Uwaga weryfikatora G-138: `lane-off-ground` próbkuje co 1 m, więc wynik zależy od przesunięcia próbek (7–12 przy tej samej geometrii); Mełgiewska 2370,285 i Turystyczna 2606,332 wypadły z bazy tylko przez przesunięcie. Przy poprawce próbkować co 0,1 m i liczyć skupiska; co 0,1 m jest 29 skupisk, ok. 21 poza Aleją Tysiąclecia
- Poboczne: `groundY` daje 0 poza mapą, a `GroundField` grunt najbliższego chunka; pasy już tam nie wychodzą, inni użytkownicy obu funkcji mogą trafić na rozbieżność
- Kurator E4 27.11: na grafie E4 gołe próbki co 0,2 m: Mełgiewska (2370; 285) 3 → 0, Turystyczna (2606; 332) 1 → 0, (2526; 357) 0; resztę przesiać g-sieve po scaleniu.

### G-147 Stopy bliskich megawież po impostorze bliżej niż płaszczyzna panoramy
- Status: zgłoszone (1.11, weryfikator ADR-0067); dziś niewidoczne
- Ważność: S4 · Zasięg: wieże `near` w ok. 31% par „kamera w chunku – wieża”, np. z Krakowskiego (90, −200) ku wieży (−513, −204)
- Przyczyna: skala impostora do szczytu wieży (ADR-0067) przesuwa stopy bliskich wysokich wież z 288 m na 217–260 m od kamery, w pas, w którym stoją jeszcze budynki miasta (do `maxZ` 320 m); możliwa odwrócona głębia wobec zabudowy
- Dowód: sonda weryfikatora (`scratchpad/v-mega-sonda2.json`), zrzuty A/B stara/nowa formuła bez widocznej różnicy poza światłami i deszczem
- Poprawka: test, że żaden fragment wieży nie wypada bliżej niż skorupa przy danych miasta w kierunku kamery, albo osobna skala dla stopy; przy okazji kontrole `megablock-*` przenieść do `tools/glitch-scan` z bazą w `glitch-baseline.json` (dziś w teście engine)
- Pakiet właściciela: packages/engine (renderer), tools/glitch-scan

### G-150 Źle położone dachy (zgłoszenie gracza niepotwierdzone)
- Status: zgłoszone, niepotwierdzone (1.11, łowca): z kadru gracza 922af477 nie da się wskazać usterki; potrzebne miejsce albo nowy zrzut
- Ważność: S4 dla znalezionych kandydatów · Zasięg: rzadki
- Kandydaci: 10 dachów niekościelnych ponad 0,7 m poza obrysem (Hotel Hostel Królewska (517,0; −144,8) 1,05 m, nr 487 mansarda (720,6; 300,8) 0,91 m, (451,3; −20,6) 0,84 m, Teatr NN (724,1; 145,2) i inne); okapy w bryle wyższego sąsiada: G-162
- Przyczyna (przypuszczalna): `offsetRing(ring, 0.35)` w `roof-plan.ts` i `roof-shapes.ts` daje mitrę bez ograniczenia przy ostrych kątach
- Kontrola skanu: `roof-out-of-outline` (bez kościołów), baza 10
- Pakiet właściciela: packages/engine (renderer/mapcity)

### G-154 Nieoznakowane przejścia nie chronią przed parkowaniem
- Status: zgłoszone (1.11, weryfikator G-143); dziś bez auta przy takim przejściu
- Ważność: S4 · Zasięg: 88 `footway=crossing` i 17 `path=crossing` bez zebry
- Poprawka: odstęp zaparkowanych aut od przejść bez zebry jak od zebr; kontrola skanu
- Pakiet właściciela: packages/sim (parked-cars), tools/osm-import

### G-161 Markiza zasłania dolny rząd liter tablicy lokalu
- Status: zgłoszone (1.11, łowca G-148)
- Ważność: S4 · Zasięg: zależny od kadru; np. STAJNIA SMAKU (489,2; −76,3), zrzut g148-k-stajnia
- Przyczyna: góra markizy 0,08 m (`AWNING_GAP`) pod tablicą przy wysięgu 1,0 m; z oczu gracza bliżej niż ok. 10 m zasłania litery
- Pakiet właściciela: packages/engine (facade-props.ts)

### G-162 Okapy dachów w bryłach wyższych sąsiadów
- Status: zgłoszone (1.11, łowca G-150)
- Ważność: S4 · Zasięg: 50 z 112 dachów niepłaskich, np. Zamek (945,9; 209,6), Brama Rybna (569,5; −12,6), Hotel Avatary Miasta (551,2; −36,8); w większości ukryte w murze
- Przyczyna: stały `EAVES = 0.35` bez sprawdzenia ściany wspólnej
- Pakiet właściciela: packages/engine (roof-plan.ts, roof-shapes.ts); „później” dopuszczalne po ocenie kuratora

### G-163 Hydrant magentowy zamiast czerwonego (brak czerwieni w palecie)
- Status: zgłoszone (1.11, weryfikator #124)
- Ważność: S4 · Zasięg: 6 hydrantów nadziemnych (`st-hydrant`)
- Przyczyna: paleta modeli ulicznych nie ma czerwieni; najbliższa próbka `fabric-magenta` #8e2457 w dzień wygląda różowo
- Poprawka: próbka czerwieni w palecie i przepieczenie plików modeli ulicznych (osobny PR, budżet rozmiaru GLB)
- Pakiet właściciela: packages/engine (paleta), tools (wypiek)

### G-166 Sztukmistrz na linie nad Grodzką
- Status: zgłoszone (1.11, kurator przy G-149)
- Ważność: S3 · Zasięg: Grodzka (617.1, 25.8), n7168903380; plan ulic P1 („model do zrobienia + lina”)
- Stan: od #132 pominięty (`SKIPPED_ART.rope`), wcześniej postać na cokole w uliczce
- Poprawka: figura linoskoczka na linie ok. 6–8 m nad ulicą między w66293391/w66293395 a Warsztatami Kultury r3119721, bez kolizji z graczem; T-096
- Pakiet właściciela: packages/engine (renderer/mapcity), tools/osm-import

### G-167 Wolnostojące pomniki z grup `plaque` pominięte
- Status: zgłoszone (1.11, kurator przy G-149)
- Ważność: S3 · Zasięg: Pomnik Ofiar Getta (66.7, 129.6), stela Popiełuszki (475.3, −195.4), kamienie Maharszal (870.5, 298.8), Hołodomor (1044.8, 423.9), Glatsztejn (996.6, 283.0)
- Przyczyna: grupa `plaque` pomijana w całości (`SKIPPED.plaque`), choć `artShape` daje im stelę, a tablice odrzuca
- Poprawka: `kind=plaque` przez `artShape`; kontrola skanu `memorial-freestanding-missing` (baza ok. 12, w tym 5 w pasie z < −200 z G-099, św. Józef n10803415137, wodopój n4348652375); T-100
- Pakiet właściciela: tools/osm-import

### G-168 Neon „Przypadek? Nie sądzę!” niewidoczny
- Status: zgłoszone (1.11, kurator przy G-149)
- Ważność: S4 · Zasięg: Stare Miasto (485.6, 11.4), n9382021599
- Przyczyna: `SKIPPED_ART.neon` podaje, że wisi z szyldami fasad (ADR-0044), ale wśród szyldów go nie ma; jest tylko etykieta `sight`
- Poprawka: dodać do szyldów fasad albo poprawić powód; T-099
- Pakiet właściciela: tools/osm-import, packages/engine

### G-169 Kontenery w środku Giełdy na Kresowej rozbijają rzędy straganów
- Status: zgłoszone (1.11, kurator #124, rekomendacja nieblokująca)
- Ważność: S4 · Zasięg: 3 z 6 kontenerów w środku placu, 9,5–14,8 m od krawędzi: (2331.5, 228.5), (2320.5, 240.5), (2332.5, 245.5); zachodnia część placu w odłamkach po 1–3 stragany; straganów 158 zamiast 180
- Poprawka: kontenery przy skraju obrysu, przed straganami; wolne miejsca kuratora: (2302.5, 248.5), (2313.5, 255.5), (2340.5, 211.5), (2357.5, 255.5), (2319.5, 252.5), (2327.5, 252.5); wtedy 178 straganów (sonda `scratchpad/topo-r3/topo-alt.ts`)
- Pakiet właściciela: tools/osm-import (props-bulky)

### G-172 Etykieta poziomu na slocie może być nieaktualna po zapisie z innej karty
- Status: zgłoszone (1.11, weryfikator ADR-0066 etap 2)
- Ważność: S4 · Zasięg: `SlotDifficulties` (`packages/app/src/presenters/difficulty.ts:41`) rozpoznaje slot po dacie z dokładnością do minuty; `refreshSlots` dekoduje nieznane sloty dwa razy
- Poprawka: profil w `SaveSlotInfo` (zmiana portu `core/src/ports`, zgoda architekta) zamiast drugiego odczytu
- Pakiet właściciela: packages/core (ports), packages/app

### G-175 Odstęp zaparkowanego auta od pasa ruchu liczony od środka, nie od narożnika
- Status: zgłoszone (1.11, weryfikator #143); było przed #143
- Ważność: S4 · Zasięg: `fits` (`tools/osm-import/src/parked-cars.ts`) mierzy `LANE_CLEAR` 1,4 m od środka auta; narożnik auta przy Placu Zamkowym (739; 233,2) 0,92 m od osi pasa, auto na pasie postojowym Ruskiej (963,5; 472,1) 1,30 m; jadące auto ma 0,27–0,43 m luzu
- Poprawka: odstęp od narożników prostokąta auta; kontrola skanu z bazą
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-181 Drobne pola sesji po wczytaniu
- Status: zgłoszone (1.11, weryfikator #145)
- Ważność: S4 · Zasięg: (a) wczytanie w metrze gubi ofertę fixera po przyjeździe (seed 2, `met_genzo`, jazda shinsekai → doki, zapis w trakcie; oryginał dostaje `phone_genzo_offer` w kroku 658, wczytana gra nie, `watch.district` null); (b) histereza wnętrza w progu (`INTERIOR_KEEP`) nie jest odtwarzana, `interiorAt` w `session-resume.ts:23` liczy bez poprzedniego wnętrza, więc wczytanie 0,1 m za ścianą kliniki daje fałszywe `InteriorEntered`; (c) `session.lastThreat` poza zapisem (regeneracja RAM w walce), rozjazdu nie zmierzono
- Pakiet właściciela: packages/sim

### G-186 Obserwator `onReadyObservable` przybywa przy każdej nowej grze (do sprawdzenia w przeglądarce)
- Status: zgłoszone (1.11, autor i weryfikator #151); możliwy artefakt NullEngine
- Ważność: S4 · Zasięg: na NullEngine `scene.onReadyObservable` rośnie o 1 na każde newGame (9 → 13 w 5 cyklach); źródło prawdopodobnie `scene.whenReadyAsync(true)` w `packages/engine/src/renderer/start-prep.ts:181`, które na NullEngine się nie rozwiązuje
- Weryfikator #171: liczba obserwatorów waha się między przebiegami tego samego kodu (0 albo 1 w fazach `city` i `prepared`), więc sondy sesji powinny ją pomijać albo czekać na `isReady`
- Poprawka: sprawdzić w przeglądarce (nowa gra przed gotowością sceny); jeśli rośnie, anulowanie oczekiwania przy `cancelPrepare`/clear
- Pakiet właściciela: packages/engine (renderer)

### G-190 Puste pasy postojowe OSM
- Status: częściowo naprawione: skan w main (1.11, #169: `kerb-strip-no-car-street` baza 3, `bay-strip-empty-known` baza 4, `bay-strip-sparse` 0); zostaje poprawka generatora: łatka zatok przy ulicach dostaw (`docs/plany/g190-zatoki-przy-ulicach-dostaw.patch`) razem z G-133; Łęczyńska w1159135271 (OSM `capacity=23`, w grze 0: obrys płytszy niż auto w poprzek) do decyzji, np. nadwozie nad krawężnikiem
- Klucze skanu: kerb-strip-no-car-street stare-miasto-0-1 572,155; kerb-strip-no-car-street stare-miasto-0-1 556,74; bay-strip-empty-known krakowskie-2-1 375,2; bay-strip-empty-known podzamcze-0-0 536,175; bay-strip-empty-known podzamcze-2-1 950,466; bay-strip-empty-known nabrzeze-1-0 2649,76
- Ważność: S4 · Zasięg: w232362980 (Kowalska, lane, 2,2 m: spadek, nawierzchnia, wyjście poza obrys), w232362991 (Kowalska, diagonal, 3,4–3,9 m: za płytki na skos z tagu, 8 z 12 zatok bez modelu), w356947938 (najbliższa droga z ruchem 75 m dalej), w1159135271 (Łęczyńska, perpendicular, 3,4 m: za płytki na układ prostopadły), w1514058885 (Świętoduska, parallel, 2,45 m: 18 zatok na spadku, G-133); krakowskie-2-1 (12.11): `bay-strip-empty-known` w1514058885 Świętoduska (375; 2): pas postojowy bez aut na spadku ponad LEVEL_DROP (G-133).; stare-miasto-0-1 (12.11): `kerb-strip-no-car-street` 2 trafienia: parking w232362978 (572; 155) 54,5 m i w895572841 (556; 74) 23,5 m, oba przy ulicy dla dostaw bez aut; ta sama klasa co T-107.; podzamcze-0-0 (12.11): `bay-strip-empty-known` w232362991 Kowalska (536; 175): skos 3,4..3,9 m za płytki na auta pod 60° (G-133); ten sam pas, który wpis już wymienia.; podzamcze-2-1 (12.11): `bay-strip-empty-known` w1517184173 Ruska, północny krawężnik (950; 466): wszystkie zatoki na spadku > `LEVEL_DROP` (G-133); ten sam pas, który G-133 już wymienia.; nabrzeze-1-0 (12.11): `bay-strip-empty-known` w1159135271 Łęczyńska (2649; 76), pas prostopadły 3,4 m za płytki dla auta; znane.
- Poprawka: płytki pas z tagiem `diagonal`/`perpendicular` → mniejszy kąt albo krótszy model; spadek przez G-133 (pochylenie aut); `bay-strip-sparse` dziś pomija pasy bez auta
- Kurator #162: także odcinek Kowalskiej w232362980 x 644..668 bez zatok, bo ulica ma `use: deliveries`, a `bayCars` bierze tylko `CAR_STREETS` (T-107); zatoka w1544340690 s=24,8 (689,2; 171,8) odrzucona przez odstęp od chodnika w173566578, a na ortofoto stoi tam auto. Proponowane kontrole: `kerb-strip-no-car-street` (baza ≥ 1) i `bay-strip-sparse` także dla pasów bez aut (baza ≥ 5)
- Pakiet właściciela: packages/sim (kerb-bays), tools/glitch-scan
- 15.11 przegląd S4: Świętoduska w1514058888/89/90 (G-813) to ten sam spadek ponad LEVEL_DROP co w1514058885; dopisane do EMPTY_STRIPS_KNOWN (6bab190, gałąź ccr-ec2c4269-ilh8k8-s4-batch-1).

### G-196 Ciała i powaleni posiłkowie ochrony zostają do końca sesji
- Status: częściowo naprawione w #174 (1.11, PRZYJĘTE): powalony żywy posiłek nie znika już po końcu heatu i nie zajmuje limitu; zostaje otwarte: ciała i powaleni posiłkowie nie mają chunku, leżą do końca sesji, a `sent` rośnie w kolejnych heatach
- Ważność: S4 · Zasięg: powalony, ale żywy posiłek ma AI; po końcu heatu, gdy jest daleko i poza wzrokiem, `runReinforcements` (`packages/sim/src/systems/crime-system.ts`) usuwa go jak żywego, więc ciało znika ze świata bez zapisu; do tego ciała posiłków nie mają chunku i zostają do końca sesji, a `sent` rośnie w kolejnych heatach (wpływ na wybór enforcerów od `n`)
- Poprawka: odsyłanie tylko posiłków na nogach; powaleni zostają jak ciała; ciała posiłków sprzątane razem z chunkiem, w którym leżą; test jednej sesji
- Pakiet właściciela: packages/sim

### G-198 Wejście OSM bez drzwi, a drzwi zastępcze na innej ścianie
- Status: zgłoszone (1.11, kurator #167, T-111)
- Ważność: S4 · Zasięg: wejście główne n12776690896 (−143,1; 32,2): brak gniazda drzwi w promieniu 1,5 m, reguła zastępcza stawia drzwi klatki 16 m dalej na innej ścianie
- Poprawka: budynek z wejściem OSM przy rysowanej ścianie dostaje drzwi w najbliższym gnieździe tej ściany albo żadnych zastępczych; kontrola `entrance-door-elsewhere` (baza dziś 1) → 0. Przy okazji do rozważenia: wybór ściany drzwi klatki wg `addr:street` (40 ze 179 drzwi patrzy na inną ulicę niż adres, np. Pałac Lubomirskich (60,4; 99,3) od Radziwiłłowskiej) i kontrola `door-on-osm-passage` (drzwi do 3 m od osi `tunnel=building_passage`/`covered=yes`, baza 1: Niecała 4, T-109)
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-205 Dolne kandelabry schodów zamkowych stoją na skarpie zamiast na murkach u stóp schodów
- Status: zgłoszone (1.11, audyt zespołu zamkowego, T-115)
- Ważność: S4 · Zasięg: lokalny · Koszt: mały
- Gdzie: (770,9; 224,3), (773,6; 211,8), (775,3; 233,4), (780,3; 225,3), (784,7; 234,4); wpis planu `zamek.stairs-lamps`
- Po #194 (T-115, T-127): (826,2; 235,8) stoi 1 m w głąb pasa biegu 5 w1306105687, na stopniach; (792,0; 248,5) i (796,4; 237,2) 0,55–0,85 m za osią murków biegu głównego, na trawie zbocza (latarnie na balustradzie dopiero w Z4). Test przyjęcia rozszerzony: żaden kandelabr nie stoi na pasie `steps`
- Przyczyna: wpis planu ma jedną linię od schodów w65351905 do biegu głównego i 16 sztuk rozłożonych wzdłuż niej
- Poprawka: dwa wpisy: 10 pojedynczych przy balustradach biegu głównego i 6 podwójnych na murkach po obu stronach stóp schodów (ok. x 762..768, z 233..252)
- Pakiet właściciela: tools/osm-import (`docs/world/lublin-props.todo.json`)
- Test przyjęcia: żaden kandelabr schodów nie stoi dalej niż 6 m od biegu albo murka

### G-206 Reflektory fasady zachodniej Zamku świecą na dziedziniec
- Status: zgłoszone (1.11, audyt zespołu zamkowego, T-116)
- Ważność: S4 · Zasięg: lokalny (nocny widok z placu) · Koszt: mały
- Gdzie: (850,3; 222), (852,5; 240); plan `zamek.floodlights` (x 846 w bryle)
- Przyczyna: punkty planu leżą w obrysie Zamku, a generator przenosi je na najbliższy wolny grunt, tu za ścianą
- Poprawka: punkty planu na przedpolu bramy (x ok. 828..834); w generatorze nie przenosić rekwizytu przez ścianę budynku
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kontrola `plan-prop-off-target` (baza 2) → 0

### G-207 Skarpy Wzgórza Zamkowego prawie bez drzew
- Status: zgłoszone (1.11, audyt zespołu zamkowego, T-117)
- Ważność: S3 (proponowana) · Zasięg: lokalny (tło Zamku z placu, alei i Błoni) · Koszt: średni
- Gdzie: skarpa północna x 840..1010, z 255..300 (2 drzewa), południowa x 830..1010, z 140..200 (0)
- Dowód: ortofoto PZGiK: gęsty drzewostan; drzewa w grze tylko z węzłów OSM `natural=tree`
- Poprawka: reguła drzew na zboczach w zieleni (`leisure=park`, `landuse=grass`) z gęstością z ortofoto, poza ścieżkami, schodami, klifami i osią widokową schodów
- Pakiet właściciela: tools/osm-import (rekwizyty)
- Test przyjęcia: ≥ 1 drzewo na 150 m² zbocza obu skarp, 0 drzew na ścieżkach i schodach
- 14.11 audyt ADR-0077: skarpy x 830..1010, z 140..300: 6500 m² korony z ortofoto, 2 drzewa w grze, pokrycie 3%; część zgłoszenia o drzewach z danych w całym mieście (G-nowy, krok 5)

### G-214 Kościół Bernardynów bez swojej wieży i sygnaturki, za wysoka nawa
- Status: zgłoszone (2.11, kurator, przegląd #190)
- Ważność: S3 (proponowana) · Zasięg: lokalny (Bernardyńska, widok z Krakowskiego Przedmieścia i Placu Wolności) · Koszt: mały; 12.11 (kurator, przegląd G-215): wieżę da się dodać jednym wpisem w `BELL_TOWERS` po scaleniu G-215, bez korekty importu: w66330578, środek (378,1; −247,7), half 2,75, top ok. 32,5, tip 39,2 (rzut w obrysie OSM); sygnaturka (375,4; −240,1) do y 31,8 wymaga mniejszego rodzaju wpisu
- Gdzie: w66330578 (364,7; −239,8), Krakowskie; T-120
- Dowód: NMPT GUGiK 0,5 m: wieża (378,1; −247,7), ok. 5,5 × 5,5 m, hełm do y 39,2; sygnaturka (375,4; −240,1) do y 31,8; kalenica nawy y 24,5 (gra 30,1, `source: default`). Po #190 gra nie ma żadnej wieży, przed #190 miała dwie na zachodzie
- Przyczyna: OSM nie ma wieży jako części; renderer zgaduje wieże przy zachodnim szczycie
- Poprawka: korekta importu: część `building:part=tower` (korpus do y ok. 32,5, hełm do 39,2) i sygnaturka; `height`/`roof:height` nawy z NMPT; potem zdjąć w66330578 z `TOWERLESS_OSM` (G-049 sam wyłącza wieże proceduralne)
- Pakiet właściciela: tools/osm-import (corrections), packages/engine (lista)
- Test przyjęcia: najwyższy wierzchołek bryły w promieniu 4 m od (378,1; −247,7) ma y 39,2 ± 1, poza nim nic nie przekracza y 32; dziś pada (brak wieży, kalenica 30,1)

### G-217 Bieg 2 i bieg przed bramą schodów zamkowych węższe niż w rzeczywistości
- Status: zgłoszone (2.11, kurator, przegląd #194)
- Ważność: S4 (proponowana) · Zasięg: lokalny, oś widokowa Placu Zamkowego · Koszt: mały (dane)
- Gdzie: T-126; w1305940836 (x 776,8..781,4), w1306105687 (x 824,9..829,2), podest w56965512
- Dowód: ortofoto PZGiK (siatka 2 m): bieg 2 ok. 15,5 m (z 236,8..252,5), bieg 5 ok. 15 m (z 231..247); w grze po #194 po 10 m, obok biegu 2 trawa (779; 251)
- Przyczyna: `width=10` z rozstawu murków biegu głównego nadane wszystkim biegom; OSM nie ma `width`
- Poprawka: w `TAG_CORRECTIONS` `width=15` dla w1305940836 i w1306105687 (oś OSM bliska środka pasa z ortofoto, do sprawdzenia przy poprawce), podest w56965512 i w1305889407 co najmniej tyle co sąsiedni bieg; sprawdzić, czy kandelabry i kosze przy biegach nie lądują na stopniach
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: pas `steps` biegu 2 i 5 ≥ 14,5 m; punkty bez nawierzchni na osi poprzecznej biegu 2 (±7,5 m) = 0; żaden rekwizyt na pasie `steps`

### G-218 Pas bez nawierzchni między brukiem Placu Zamkowego a stopą schodów zamkowych
- Status: zgłoszone (2.11, kurator, przegląd #194; wcześniej jako poboczne w G-213)
- Ważność: S4 (proponowana) · Zasięg: lokalny, pierwszy plan widoku z placu na schody · Koszt: mały
- Gdzie: T-128; x ok. 759..765, z ok. 233..256
- Dowód: sonda nawierzchni (762; 245) i (760; 245): żaden obrys; zrzut `g203-plac` (ciemny pas przed schodami); ortofoto: ciągły chodnik z płyt
- Przyczyna: luka w OSM (żaden obszar nie pokrywa chodnika między parkingiem w294103450 a ścieżką w56965514)
- Poprawka: obszar chodnika w korektach importu (np. `footway` / plac pieszy z obrysem od krawędzi parkingu do pierwszego stopnia) z wpisem T-128, albo uzupełnienie OSM i ponowne pobranie
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: punkty bez nawierzchni w prostokącie x 758..766, z 236..254 (co 0,5 m) = 0

### G-221 Kamienica przy Archidiakońskiej w66293533 bez żadnych drzwi
- Status: zgłoszone (2.11, naprawiacz G-197; kurator #201: stan sprzed G-197, nie jego skutek)
- Uwaga kuratora (#201): zdjęte drzwi (654,9; 9,0) stały na Grodzkiej 7 r3119721 (G-227), a w66293533 (ok. 664; 12,5) nie miała drzwi ani przed, ani po; jej wejście OSM n2969572872 (667,8; 15,0) na rogu od Archidiakońskiej odpada na stopniu 1,15 m (T-109). Poprawka najlepiej przez to wejście (próg albo stopień przed drzwiami), nie przez gniazda reguły klatek
- Ważność: S4 · Zasięg: w66293533: ściana 8,9 m od Archidiakońskiej (oś 2,2 m) nie dostaje gniazda drzwi; T-110 oczekuje wejścia od Archidiakońskiej
- Poprawka: ustalić, czemu reguły gniazd nie stawiają drzwi na ścianie od Archidiakońskiej; kontrola skanu „kamienica przy ulicy bez drzwi”
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-227 Grodzka 7 (Warsztaty Kultury) r3119721 bez żadnych drzwi po G-197
- Status: zgłoszone (2.11, kurator #201, T-130)
- Ważność: S4 · Zasięg: 1 kamienica na Grodzkiej przy Placu po Farze (ok. 641; 21) · Koszt: mały–średni (reguły drzwi)
- Gdzie: r3119721 (multipolygon z patio w232362988); ściany od Grodzkiej 23,7 m (oś w293488505 2,9 m) i od Archidiakońskiej 30,4 m (oś w173565359 4,6 m)
- Dowód: tabela drzwi przed PR #201 miała tu tylko (654,9; 8,95) na ścianie SE od zamkniętego podwórza (przez Trasę Podziemną, G-197); po #201 0 drzwi na obrysie (sonda `topo-g197-doors.py`). Lokale w OSM: Warsztaty Kultury n6335671428 i n2604112432, Poczta n4466716892, Trakt Królewski n9874495717, Bubble.Vibe n10931435786
- Przyczyna: do ustalenia: reguła 3 odrzuca obie ściany od ulicy (`facesStreet`: próbki 2/6/10 m przed ścianą w budynku po drugiej stronie wąskiej Grodzkiej? brak gniazd?), a reguła 2 nie stawia drzwi pod szyldami tych lokali
- Poprawka: drzwi klatki na ścianie od Grodzkiej (adres); kontrola skanu `tenement-no-door` (kamienica z adresem i ścianą do 6 m od osi nazwanej ulicy bez drzwi; baza do policzenia, co najmniej 2: r3119721, w66293533 z G-221)
- Pakiet właściciela: tools/osm-import, tools/glitch-scan
- Test przyjęcia: r3119721 ma drzwi na ścianie od Grodzkiej albo Archidiakońskiej; `tenement-no-door` spada

### G-228 Stopnie sąsiednich pasów jednego biegu na różnej wysokości
- Status: zgłoszone (2.11, naprawiacz G-213)
- Ważność: S4 · Zasięg: biegi szersze niż pas, dzielone na pasy (G-203, G-213): `planSteps` próbkuje teren osobno na osi każdego pasa, więc stopnie sąsiednich pasów rozjeżdżają się o 2–3 cm (np. w48304281x), na schodach zamkowych do ok. 0,06 m
- Poprawka: renderer zna cały bieg (nowe pole w `GroundOut`/`GroundSurface`, kontrakt w core) i liczy stopnie raz na bieg; test na dwóch pasach jednego biegu
- Pakiet właściciela: tools/osm-import, packages/core (kontrakt), packages/engine

### G-229 Krótkie biegi schodów z OSM leżą płasko na wygładzonym terenie
- Status: zgłoszone (2.11, naprawiacz G-213)
- Ważność: S4 · Zasięg: 51 dróg schodów, np. w1435832499 (1,3 m, schody zamkowe): reguła G-018 w `planSteps` nie daje stopni, gdy NMT nie daje 4,5 cm na stopień
- Poprawka: bieg z `highway=steps` dostaje stopnie mimo płaskiego NMT (np. minimalna wysokość z `step_count` albo z sąsiednich podestów); kontrola skanu „schody bez stopni”
- Także (kurator, przegląd #219, T-131): portal Archikatedry w66335060 (603,5; −184,6) po rampie G-236 wznosi się 0,76 m (`step_count` 7 daje ok. 1,12 m), a bieg jest rysowany jako bruk: 0,48 m na 19 stopniach po 0,33 m w kawałku chunka `stare-miasto-0-0`, poniżej `MIN_RISER`. Dla biegu ze `step_count` liczba i głębokość stopni z tagu (7 stopni na 6,2 m to stopnie z podestem), a nie z długości pasa
- Pakiet właściciela: packages/engine (terrain), tools/osm-import
- Po G-781 odsłonięte płaskie biegi Ratusza od Pl. Łokietka w1095048695/w1095048696 (step_count 9, ok. 1,4 m) w krakowskie-2-0 (411..421; -86..-90): szare płyty bez stopni 4 cm pod chodnikiem

### G-234 Pasy schodów ucięte brzegiem chunka: klin rysowany w poprzek albo niewidoczny
- Status: zgłoszone (2.11, naprawiacz G-213); stan sprzed G-213, bazy skanu 1 i 1
- Klucze skanu: steps-across-run podzamcze-1-0 729,160; steps-band-hidden krakowskie-0-1 -200,125
- Ważność: S4 · Zasięg: w56965515 przy (729; 160): trójkąt 1,6 × 0,9 m z brzegu z = 160 rysowany w poprzek (`steps-across-run` 1); w80139527 przy (−200; 125): pas 3 × 0,2 m przy brzegu x = −200, którego `planSteps` nie rysuje (`steps-band-hidden` 1)
- Poprawka: schody nie przycinane do chunka, tylko całe do chunka ze środkiem pasa (zmienia zasadę „outline clipped to the chunk” z `model.ts`, sprawdzić szew chunków); bazy obu kontroli → 0
- Pakiet właściciela: tools/osm-import (ground, model), tools/glitch-scan

### G-235 Dzwonnica kościoła św. Mikołaja z wysokości domyślnej, wysokość bez źródła
- Status: zgłoszone (2.11, kurator, przegląd #207; wydzielone z G-224)
- Ważność: S3 (proponowana: kościół na Czwartku bez pionowego akcentu) · Zasięg: 1 budynek (Podzamcze) · Koszt: średni (najpierw źródło, potem dane)
- Gdzie: T-129; w680377807 (879,1; 545), wolnostojąca dzwonnica ok. 5 m na południe od kościoła w66258180, rzut wydłużony ok. 7–7,5 × 2,5–3 m z dachem czterospadowym (ortofoto PZGiK, przegląd #209; dawne „ok. 7 × 7 m” błędne, obrys OSM 6,8 × 2,2 m poprawny co do kształtu). Po #209 dach namiotowy 3 m nad ścianą 3,3 m (szczyt y 3,8)
- Dowód: w grze `source: default`, 3,3 m (1 kondygnacja), szczyt y 0,8 przy terenie y −2,5. OSM: `building=yes`, `man_made=tower`, `tower:type=bell_tower`, bez `height` i `building:levels`
- Czego brak: wysokości. NMPT GUGiK nie nadaje się: maks. y 15,7 w obrysie to korona drzewa (odbicia od gruntu w obrysie, odchylenie 4–6 m, drzewa obok do y 18,2). Pl. Wikipedia nie podaje wysokości. Nie zgadywać
- Źródła do sprawdzenia (kolejno, bez łamania licencji i zabezpieczeń): (1) chmura punktów LAS GUGiK (te same dane otwarte co NMT/NMPT) z klasyfikacją: punkty klasy 6 (budynek) w obrysie, maks. wysokość minus teren; drzewa (klasy 3–5) odpadają same; (2) zdjęcia z kategorii Commons „Belfry of Church of Saint Nicholas in Lublin” (licencja każdego pliku osobno): liczba kondygnacji i proporcja do kalenicy kościoła lub sąsiedniej kamienicy z `height`/`building:levels` w OSM; (3) karta zabytku NID A/226 (zespół kościoła) w zabytek.pl, jeśli opis podaje wysokość lub kondygnacje. Wynik i źródło wpisać do T-129
- Poprawka: korekta `height` (ewentualnie `roof:shape`/`roof:height` hełmu) w `tools/osm-import/src/corrections.ts` z odsyłaczem T-129 i źródłem w komentarzu
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: szczyt bryły w680377807 (`y + height + roof`) ± 1 m od wartości ze źródła, `source: height`; kontrola `osm-tower-default-height` 1 → 0

### G-237 Schody bez `width` z OSM rysowane na 3 m: nachodzą na siebie na zakrętach i wchodzą w budynki
- Status: zgłoszone (2.11, kurator, przegląd #204; stan sprzed G-213)
- Ważność: S4 · Zasięg: wszystkie 87 dróg `highway=steps` w wyciągach poza schodami zamkowymi (żadna nie ma `width`) · Koszt: średni
- Gdzie: T-132; metalowe schody do wejścia Donżonu w66258166 (884,5..887; 218..222), w888479969 (754..763; −150,5..−145,5), zakręt w293370649 (572; −69,5)
- Dowód: ortofoto PZGiK (2.11): schody Donżonu ok. 1–1,2 m, w888479969 ok. 1,2–1,6 m; w grze pas 3 m (`PATHS.steps`). Przy Donżonie pasy trzech biegów po 1,9 m nachodzą na siebie i 1,5 m w obrys wieży. Przy w293370649 pasy biegu 0,6 m na zakręcie leżą na górnych 1,5 m biegu 3,5 m i po #204 ich stopnie idą w poprzek stopni tamtego biegu
- Poprawka: szerokość schodów bez `width` z kontekstu (np. bieg przy `entrance` albo krótki ze `step_count` ≤ 12: 1,5 m; metalowe `surface=metal`: 1,2 m), korekty z ortofoto w `TAG_CORRECTIONS` dla Donżonu i w888479969; pas biegu na zakręcie przycięty do dwusiecznej kąta, bez nakładania na sąsiedni bieg
- Pakiet właściciela: tools/osm-import (ground)
- Test przyjęcia: pas w66258166 ≤ 1,5 m i bez części w obrysie w450180469; żaden pas schodów nie nachodzi ponad 0,1 m² na pas innego biegu tej samej drogi; kontrola `steps-runs-overlap` liczy takie pary (baza do ustalenia przy wdrożeniu)
- Pas 3 m biegu w503077033 przy wejściu n4934217573 (0,2..3,4; -71..-74,4) wchodzi 0,2 m w ścianę Poczty i po G-781 blokuje drzwi wejścia

### G-238 Niższe części kościoła w jednym obrysie stoją na wysokości nawy
- Status: zgłoszone (2.11, kurator, przegląd #208)
- Ważność: S4 (proponowana: sylwetka bryły, nie zabytek z listy) · Zasięg: 5 kościołów (Świętego Ducha i Brygidki przy deptaku i Narutowicza, św. Piotra, Karmelici Bosi, św. Mikołaja) · Koszt: średni (obrysy części z NMPT)
- Gdzie: T-133; w66264126 (383,1; −78,5), w66335226 (464,2; −210), w66264082, r5420467 (366,2; 116,7), w66258180 (880; 563)
- Dowód: sonda weryfikatora #208 (`v-g216-out.txt`, NMPT GUGiK 0,5 m): udział obrysu ≥ 2 m nad terenem i > 3 m pod okapem gry: 58 %, 33 %, 31 %, 29 %, 17 %; przybudówki, prezbiteria i skrzydła klasztoru (Karmelici) stoją w grze 5–9 m za wysoko
- Przyczyna: OSM ma jeden obrys bez `building:part`, korekta G-216 daje jedną wysokość głównej bryły
- Poprawka: części `building:part` z wysokością z NMPT w korektach importu (`tools/osm-import/src/corrections.ts`, odsyłacz T-133), co najmniej kościół Karmelitów osobno od skrzydeł; bez zmiany wysokości nawy
- Pakiet właściciela: tools/osm-import, tools/glitch-scan
- Test przyjęcia: kontrola `church-part-below-roof` 5 → 0; okap i kalenica nawy w grze dalej w 1,5 m od `CHURCH_SURFACE`

### G-241 Obaleni albo zabici takedownem przechodnie bez klucza mogą ginąć przy zapisie (do potwierdzenia)
- Status: zgłoszone (2.11), prawdopodobnie nie do odtworzenia: weryfikator G-233 ustalił, że `takedownDistance` odrzuca `passerby` i `interactable`, a obalani cywile mają klucz; zamknąć po sondzie
- Ważność: S4 · Zasięg: cywile bez klucza nie mają `enemy`, więc `strayBodies` (G-233) ich nie bierze
- Poprawka: sonda zapis/wczytanie z obalonym cywilem; jeśli ginie, rozszerzyć `strayBodies` z testem
- Pakiet właściciela: packages/sim, packages/persistence

### G-245 Wieże z OSM z rzędami świecących okien co ok. 8 m zamiast strzelnic i otworów dzwonnych
- Status: zgłoszone (2.11, kurator, przegląd #209)
- Ważność: S4 · Zasięg: Donżon w450180469, Baszta Gotycka w66286376 (wieże obronne); dzwonnice w680377807 i w1382552285 do sprawdzenia po G-235/G-246; Wieża Trynitarska zgodna (okna na kondygnacjach) · Koszt: mały do średniego
- Gdzie: T-135; Podzamcze (893,1; 214,6), Stare Miasto (512,6; −143)
- Dowód: fasada wieży (`freeTower`) daje wysokie okna „civic” w kondygnacjach co ok. 8 m, nocą oświetlone; Donżon dwa rzędy dookoła (zrzut `g232-shots/g232-donzon-po.png`, ten sam układ przed #209). Rzeczywistość: Donżon i Baszta mają małe otwory i strzelnice, dzwonnice otwory na dzwony tylko u góry
- Poprawka: dla `tower:type=defensive` małe ciemne otwory (strzelnice) bez świecenia; dla `tower:type=bell_tower` otwory dzwonne w górnej kondygnacji, niżej ślepa ściana; Wieża Trynitarska bez zmian
- Pakiet właściciela: packages/engine (renderer/mapcity), tools/osm-import (przeniesienie `tower:type`)
- Test przyjęcia: kontrola skanu `tower-lit-tiers` (budynek z `tower: true` i `tower:type` defensive albo bell_tower z oświetlanymi oknami poniżej górnej kondygnacji) 2 → 0

### G-257 Obrys cerkwi św. Jozafata (nawa i wieża) w OSM ok. 0,9 m na północ od rzeczywistego
- Status: zgłoszone (2.11, kurator przy przeglądzie #226)
- Ważność: S4 · Zasięg: 2 budynki, nawa w69916021 (284,4; −11,9) i wieża w1382552285 (270; −9,2), Krakowskie, przy Zielonej · Koszt: mały (OSM) do średniego (przesunięcie obrysu w imporcie)
- Gdzie: T-129
- Dowód: NMPT GUGiK 0,5 m (kafel `topo-g210/dl-nmpt/jozaf.asc`, sonda `topo-g246-scripts/topo-edges.py`): rzut wieży ok. 0,9 m na południe i 0,2–0,3 m na zachód od obrysu OSM (krawędź północna 0,1–0,4 m wewnątrz obrysu, południowo-zachodnia 1,1–1,4 m na zewnątrz); południowa elewacja nawy 1,4–2,1 m na zewnątrz obrysu (z okapem ok. 0,5 m). Wierzchołek dachu wieży NMPT y 9,4 w (269,7; −10,0), w grze nad środkiem obrysu (269,99; −9,16); ortofoto PZGiK: dach symetryczny, więc przesunięty jest obrys, nie dach. Kotwica gry nie jest winna (sąsiedni w232805913 na tym samym kaflu ok. 0,4 m, Brygidki T-060 co do 0,5 m)
- Poprawka: najlepiej u źródła, poprawka obrysów w OSM według ortofoto i NMPT (dane GUGiK są otwarte), potem ponowny import; inaczej korekta z przesunięciem obrysu (`TAG_CORRECTIONS` umie dziś tylko skalę) dla obu budynków razem, z odsyłaczem T-129
- Pakiet właściciela: tools/osm-import (dane `data/osm`)
- Test przyjęcia: przesunięcie obrysu w69916021 i w1382552285 dopasowane do skoków NMPT ≤ 0,5 m; wierzchołek wieży w grze ≤ 0,5 m od (269,7; −10,0)

### G-260 Po zapisie przy przypiętym, zaalarmowanym strażniku i odejściu 600 m `ai.lost` różni się o krok
- Status: zgłoszone (2.11, weryfikator G-239)
- Ważność: S4 · Zasięg: `hebi-bramowa`, ziarna 7 i 13, gracz teleportowany 600 m po zapisie i wczytaniu; `ai.lost` 1,55 vs 1,567, hash się rozjeżdża; tak samo na cb6c014 bez zmian G-239
- Poprawka: do ustalenia (licznik `lost` przypiętego AI liczony przed/po kroku wczytania)
- Pakiet właściciela: packages/sim (AI, streaming)
- Uwaga: ocucony napastnik bez klucza po zaalarmowaniu jest przypięty bez limitu (`sleepPinned` obsługuje tylko AI z kluczem; z czytania kodu, niesprawdzone)

### G-261 Żaden test nie pilnuje Rynku poza obrysem Trybunału przy wykopie Trasy Podziemnej
- Status: zgłoszone (2.11, weryfikator G-252)
- Ważność: S4 (luka w testach) · Zasięg: mutacja `blend: 10` w padzie Trasy (dół 2,5–2,8 m na Rynku) przechodzi wszystkie testy; dziś Rynek przy narożniku Trybunału (571,25; −68,75) jest 0,36 m niżej poza obrysem budynku (siatka 4 m: 0,50 m), a komentarz w `sites.ts` mówi „slope stays inside the Trybunał's walls”
- Poprawka: test „Rynek poza obrysem w66264159 nie niżej niż X cm od NMT” i poprawa komentarza albo padu
- Pakiet właściciela: packages/sim (content/lublin)

### G-262 Postać z kolejki do straganu pod wiaduktem Zamkowej stoi na pomoście, 2,75 m nad ladą
- Status: zgłoszone (2.11, przegląd topografii PR #228, T-139)
- Ważność: S4 (proponowana; widoczne z Podwala i z wiaduktu) · Zasięg: 1 postać, `stare-miasto-1-1` (751,27; −13,32; 178,30), gospodarz stragan (750,1; −16,07; 177,7) · Koszt: mały
- Dowód: `addFigures` (`tools/osm-import/src/props-figures.ts`) stawia stojącą postać na `max(surfaceY)` pod podeszwami i sprawdza tylko ich wzajemną różnicę (`SOLE_STEP`), nie poziom gospodarza; `surfaceY` przy wiadukcie zwraca pomost (jak G-069), więc kolejka trafia na wiadukt, zwrócona do straganu pod nim
- Pakiet właściciela: tools/osm-import (props)
- Test przyjęcia: stojąca postać nie dalej niż 0,5 m w pionie od `y` gospodarza (miejsce odrzucone z powodem np. `host level`); kontrola skanu `figure-off-host-level` 1 → 0; tabela z `pnpm osm:props`

- Dług z weryfikacji #228 (do tego samego kroku albo osobno): `FIGURE_SOLES` (x ±0,12) węższe niż buty mężczyzny (±0,18, z ręką na biodrze ±0,23), dziś 1 róg buta 0,15 m w chodniku (palący 589,34; 570,29); stopy siedzących i `figure-off-seat` sprawdzają jeden punkt pod stopami (dziś bez przekroczeń, rozrzut do 5,6 cm); postacie bez brył (świadome w ADR-0058).
### G-265 Reguła G-259 zdejmuje zwykłą latarnię przy stylizowanej, która potem odpada
- Status: zgłoszone (2.11, weryfikator G-259)
- Ważność: S4 (dziś 0 przypadków w danych) · Zasięg: `byStyledLamp` (`tools/osm-import/src/props-lamp-looks.ts:23-26`, `props-gen.ts:376`) liczy stylizowane latarnie z `placed`, przed odrzuceniem (poza chunkiem, w budynku, przed szyldem, `crowded`), więc może zostawić ciemne miejsce
- Poprawka: lista stylizowanych z końcowej tabeli (po odrzuceniach); kontrola `lamp-gap` (miejsce, gdzie przed regułą stała latarnia, bez żadnej latarni w N m) albo test sondy weryfikatora (pastorał poza chunkiem, `street-lamp` w chunku)
- Pakiet właściciela: tools/osm-import (props)

### G-267 Latarenki pastorałów wchodzą w korony drzew
- Status: częściowo (kontrola w main #1153; do zrobienia reguła odstępu latarni od korony w generatorze); wcześniej: kontrola w main (#1153, lamp-in-crown baza 11: 7 lamp-road, 4 lamp-modern-pole); pastorały ze zgłoszenia już poza koronami; do zrobienia reguła odstępu latarni od korony w generatorze; wcześniej: w PR (29.11, gałąź test/g267-lamp-in-crown): pastorały Placu Litewskiego ze zgłoszenia już poza koronami (0 ze 110); nowa kontrola skanu lamp-in-crown, baza z main 11 (7 lamp-road, 4 lamp-modern-pole na Krakowskim i Podzamczu); poprawka reguły w generatorze zostaje do zrobienia; wcześniej: zgłoszone (2.11, naprawiacz G-264/G-266; widoczne na zrzucie `shots/g264/g266-after-pierzeja-east.png`)
- Klucze skanu: lamp-in-crown krakowskie-0-1 6,23; lamp-in-crown krakowskie-0-1 -1,71; lamp-in-crown krakowskie-0-1 -13,79; lamp-in-crown krakowskie-0-1 -34,110; lamp-in-crown krakowskie-1-1 86,-7; lamp-in-crown podzamcze-0-1 696,476; lamp-in-crown podzamcze-0-1 708,491; lamp-in-crown podzamcze-0-1 714,524; lamp-in-crown podzamcze-0-2 706,704; lamp-in-crown podzamcze-1-2 867,604; lamp-in-crown podzamcze-2-2 1075,745
- Ważność: S4 · Zasięg: pastorały przy drzewach na pierzei Placu Litewskiego (m.in. x ≈ −80 i 8) i prawdopodobnie na deptaku; wyższe słupy miały oprawy nad koronami · Koszt: mały
- Poprawka: reguła odstępu latarni od drzewa w generatorze (latarenka poza bryłą korony) albo przesunięcie latarni wzdłuż linii; kontrola skanu `lamp-in-crown` (punkt latarenki w bryle korony drzewa), baza z main → 0
- Pakiet właściciela: tools/osm-import (props), tools/glitch-scan

### G-269 Neony we wnętrzach kliniki i Neon Koi świecą przez ściany na ulicę
- Status: zgłoszone (2.11, naprawiacz G-263)
- Ważność: S4 · Zasięg: każdy `neon` z `S7_INTERIORS` dostaje w `buildNeon` światło punktowe 11 m, 1,2 m przed szyldem; szacunek zasięgu na bruku przed fasadą: klinika „NUMER 7” ok. 5,7 m, dwa `#eafcff` ok. 1,5 m, „PULS 48” i `#ff4d6d` ok. 0,6 m; Koi „KOI LIVE” ok. 4,4 m, `#ff2e88` ok. 1,3 m, „JUKE” ok. 0,5 m; neony wnętrz stale zajmują sloty świateł (8 na scenę), także z ulicy · Koszt: mały do średniego
- Poprawka: mechanizm `clip` (prostokąt światła) z G-263 dla świateł neonów wnętrz; engine potrzebuje prostokąta pokoju z deskryptora propa (pole w widoku neonu albo `RoomSite` w engine: zmiana w sim, kontrakt widoku); sloty świateł wnętrz tylko w pobliżu pokoju
- Pakiet właściciela: packages/engine (npr, renderer), packages/sim (widok neonu)
- Dane: `scratchpad/g263-fix/clinic-koi.txt`

### G-271 Obrys Starego Miasta `OLD_TOWN_RING` odcina pierzeje wewnątrz murów (Rynek 3–5, Grodzka, Dominikanie, Jezuicka)
- Status: zgłoszone (2.11, kurator, przegląd PR #236; T-142)
- Ważność: S4 (dziś bez skutku w grze: żadna latarnia w odciętych pasach) · Zasięg: reguła importu `oldTownLook` i kontrola skanu `lamp-road-in-old-town`; 22 budynki z adresem ulic wewnątrz murów mają środek poza obrysem · Koszt: mały (dane wielokąta i test)
- Gdzie: `tools/osm-import/src/old-town.ts`; Rynek 3, 4, 5 (w66309785 (540; −30), w66309787, w66293437), Grodzka 18–36 pierzeja północna (w66293367 (634; 79) … w66293349 (701; 144)), Grodzka 2 w232362888 (570; 2), Bazylika Dominikanów w66286338 (727; −55), Archidiakońska 9 w66293665, Dominikańska 3 w66286347, Jezuicka 15, 17, 19, 21 (w66286344, w66286327, w66286329, w66286331, w813194693); także język Placu Łokietka w177524462 przy południowej ścianie Bramy Krakowskiej (x 464–482, z −95…−107) wewnątrz obrysu
- Dowód: sonda kuratora `topo-ring` (scratchpad sesji): budynki z `addr:street` ∈ {Rynek, Grodzka (x < 705), Jezuicka, Złota, Dominikańska, Archidiakońska} ze środkiem poza obrysem = 22; budynki z adresem Królewskiej, Podwala, Kowalskiej, Lubartowskiej i Noworybnej w obrysie = 0
- Przyczyna: obrys prowadzony cięciwami między bramami i dwoma odcinkami `barrier=city_wall` (w609951474, w232362994; w żywym OSM, nie w `data/osm`), zamiast za tyłami pierzei
- Poprawka: wierzchołki za tyłami działek: północ za Rynkiem 3–5 i za północną pierzeją Grodzkiej (między nią a Rybną 11–13 i Kowalską), wschód po krawędzi skarpy za Dominikanami (x ok. 765), południe za Jezuicką 15–21 (z ok. −167), od Bramy Krakowskiej na południowy wschód po jej ścianie (bez języka Placu Łokietka); Królewska, Podwale, Kowalska i Rybna za Bramą Rybną zostają na zewnątrz. Komentarz w `old-town.ts`: oba odcinki muru są w OSM, ale poza wyciągiem `data/osm`. Przegląd `topography-curator`
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kontrola skanu `old-town-ring-cuts-block` 22 → 0 przy `outside-ring-in-old-town` (adresy Królewskiej, Podwala, Kowalskiej, Lubartowskiej, Noworybnej w obrysie) = 0; `lamp-road-in-old-town` = 0

### G-273 Kroki wyższe niż STEP_HEIGHT na biegu w56965515 po G-255; SEAM_STEP bez testu
- Status: zgłoszone (2.11, weryfikator G-255 runda 4, dług po #233)
- Ważność: S4 · Zasięg: krok 0,56–0,58 m przy chodzie w wewnętrznym narożniku zakrętu (729,89; 162,80) −15,63 → (729,96) −15,07 (styk pomostów odcinków w marginesie 1,9 m poza rysowanym pasmem); krok 0,56–0,60 m przy szczycie biegu na wiadukt (733,6; 160,9) −14,1 → −13,55 (na main tego nie było); `SEAM_STEP` (0,45) w `packages/sim/src/world/ground.ts:26` to ręczna kopia `STEP_HEIGHT` bez testu zgodności · Koszt: mały
- Poprawka: wyrównanie styku pomostów w narożniku i u szczytu do ≤ STEP_HEIGHT; test `SEAM_STEP === STEP_HEIGHT` (albo stała we wspólnym module bez cyklu)
- Pakiet właściciela: packages/sim (content/lublin decks, world/ground)
- Także (stare, nie z G-255): podrzut 1,0 m na wiadukt przy (727,67; 157,66) (reguła G-062); 1,73 m (728,88; 156,77) i 2,0 m (736,68; 159,97) tylko przy wymuszonej prędkości 10–14 m/s
- 29.11: część „SEAM_STEP bez testu” załatwiona: packages/sim/test/flight-walk.test.ts:94 sprawdza expect(SEAM_STEP).toBe(STEP_HEIGHT) (najpóźniej od #583, 15.11). Zostają kroki 0,56–0,60 m w narożniku (729,89; 162,80) i u szczytu biegu (733,6; 160,9) do zmierzenia na dziś.

### G-276 Na WebGL1 wnętrze pokoju kapsułowego prawie czarne
- Status: zgłoszone (2.11, weryfikator G-263; także na main 8b8ee07, nie regresja)
- Ważność: S4 · Zasięg: przeglądarki bez WebGL2: brak cyjanowego paska i oświetlonych mebli w pokoju kapsułowym; ostrzeżenia `texImage2D: invalid format` i framebuffer o zerowym rozmiarze (te same na main) · Koszt: do ustalenia
- Poprawka: ustalić przyczynę (format tekstury palety/emisji na WebGL1, render target), wnętrze czytelne na WebGL1
- Pakiet właściciela: packages/engine (rooms, npr)

### G-277 Pasy bez nawierzchni w bruku (rynsztok/dziura ok. 0,2–0,3 m)
- Status: zgłoszone (2.11, autor ADR-0058 etapu 7b)
- Ważność: S4 · Zasięg: pas szer. ok. 0,2–0,3 m, 7 cm niżej, częściowo bez nawierzchni: Zamkowa (760,6; 186,0), deptak (404,9; −98,2) · Koszt: do ustalenia
- Poprawka: ustalić źródło (szew pasów nawierzchni, krawężnik, rynsztok z importu) i domknąć nawierzchnię; kontrola skanu na szczeliny nawierzchni (punkt chodnika bez nawierzchni otoczony nawierzchnią)
- Pakiet właściciela: tools/osm-import (ground), packages/engine (renderer/mapcity)

### G-290 Strażnicy liczą obecność w strefie w mundurze jako czyn zabroniony mimo znanego kodu
- Status: zgłoszone (4.11, naprawiacz G-280; do sprawdzenia, czy zamierzone)
- Ważność: S4 · Zasięg: `zoneActive` w `world/disguise.ts` nie uwzględnia `codeKnown` (jego odpowiednik w `crime-system.ts` tak); przy przyjaznej postawie Tessen „Cover blown” bez skutku
- Pakiet właściciela: packages/sim (world/disguise.ts)

### G-291 Kamera i start strzału TPP w bryle ściany przy ramieniu dociśniętym do ściany
- Status: zgłoszone (4.11, autor G-275 runda 2; stan sprzed G-275)
- Ważność: S3 · Zasięg: przesunięcie ramienia 0,55 m bez przycinania; 8/739 pozycji we wnętrzach startuje strzał za ścianą, kamera widzi przez ścianę (kapsuła z = −134,37 przy ścianie −134,2…−134,5)
- Poprawka: przycinać ramię do pierwszej przeszkody (`rayGeometry`), wspólnie dla sim (`aimOrigin`) i kamery
- Pakiet właściciela: packages/sim (world/hitscan) i packages/engine (camera)

### G-292 Pole nawigacji prowadzi NPC wzdłuż stóp krawędzi niskiego pomostu Mełgiewskiej, gdzie ruch staje
- Status: zgłoszone (4.11, autor G-255 runda 8; także na main)
- Ważność: S4 · Zasięg: (2457,9; 311,4), stok terenu plus krawędź w zasięgu próbek dają „za stromo”; pościg (738,3; 182,8) → (756,7; 158,3) pod wiaduktem Zamkowej nie dochodzi także na main
- Pakiet właściciela: packages/sim/src/systems/ai (steering)

### G-296 Pomost kładki podzamcze-2-0 kończy się na szwie z = 160 bez ciągu w chunku obok
- Status: zgłoszone (5.11, naprawiacz G-278)
- Ważność: S4 · Zasięg: kładka x 1073,8–1082,2, z 160–162,1; krawędź 0,03–1,9 m nad terenem; brak w danych importu
- Pakiet właściciela: tools/osm-import (pomosty mostów)

### G-300 Rysowany bruk odbiega od `surfaceY` o kilka cm na wygiętym terenie
- Status: zgłoszone (5.11, naprawiacz G-293); po #275 na deptaku (127; −55) do 2,5 cm; pełna naprawa wymaga, żeby drapowanie znało siatkę chunka (2,5 / 5 / 4 m) albo żeby sim czytał `drapeY`
- Ważność: S4 · Zasięg: wszędzie, gdzie `drape` (trójkąty do 5 m) odstaje od terenu; dotyczy aut (G-130), postaci i kontroli skanu; na deptaku (127; −55) do 4,5 cm
- Pakiet właściciela: packages/engine (mapcity/ground-plan) i sim

### G-302 Test kolizji hali Alchemii pomija pionowe ściany
- Status: zgłoszone (5.11, weryfikator #259)
- Ważność: S4 (luka w testach) · Zasięg: „makes solid what a body walking round the hall would bump into” liczy tylko powierzchnie niepionowe; przesunięcie zachodniej ściany bryły o 0,3 m do środka przechodzi przez cały zestaw
- Pakiet właściciela: packages/engine (test alchemii)

### G-303 Chwyt oburęczny: płytkie przenikania w przysiadzie i skoki przy drabinie
- Status: zgłoszone (5.11, weryfikator #258 runda 2)
- Ważność: S4 · Zasięg: dobycie i chowanie w przysiadzie (`drawn` 0,50–0,67) przedramię w kolbie 1–2 cm; heroine z rifle w przysiadzie z celowaniem kolba w ramieniu < 1 cm; przy `drawn` 0,5 broń przeskakuje z pleców do rąk w jednej klatce; wejście i wyjście z drabiny lub mantle obraca tors skokowo do 37°; ślizg stopy w przysiadzie z celowaniem 0,07
- Pakiet właściciela: packages/engine (renderer, two-hand-hold)

### G-309 FPP w połowie drabiny: kadr w całości wypełnia szczebel, dłoni nie widać
- Status: zgłoszone (5.11, autor poprawek drabin, PR #269)
- Ważność: S3 · Zasięg: oko ok. 0,3 m za szczeblami; wymaga decyzji o widoku FPP na drabinie
- Pakiet właściciela: packages/engine/src/camera

### G-311 Rozglądanie się na drabinie obraca ciało dowolnie, także plecami do szczebli
- Status: zgłoszone (5.11, autor poprawek drabin, PR #269)
- Ważność: S3 · Zasięg: każda drabina; poprawka wymaga osobnego obrotu ciała w `Transform` (zmiana kontraktu, ADR)
- Pakiet właściciela: packages/sim i packages/core (kontrakt `Transform`)

### G-312 Drabina łapie tylko przy kącie podejścia do 52°; na wprost z 0,6 m już nie łapie
- Status: zgłoszone (5.11, autor poprawek drabin, PR #269)
- Ważność: S3 · Zasięg: każda drabina; do decyzji, jaki kąt i zasięg mają łapać
- Pakiet właściciela: packages/sim (ruch, drabiny)

### G-319 Łamane linii metra na mapie przechodzą pod zwykłymi budynkami, a skan nie widzi zabytków poza importem
- Status: zgłoszone (5.11, kurator, ponowny przegląd PR #270)
- Ważność: S4 · Zasięg: róg Kozia/Bernardyńska ścina narożnik przez w67498752 (ok. 17 m; wierne punkty (390; −144), (362; −149), (368; −172)); w luce T-022 odcinek (1580; 232) → (1738; 386) pod 5 budynkami, a (1738; 386) → (2084; 384) ok. 19 m na północ od łuku ulicy (lepiej (1803; 377), (1891; 368), (1962; 367), (2044; 378)); odcinek (506; −389) → (590; −1840) 5 m od Pałacu Sobieskich w181283749 (wierniej Bernardyńską (583; −528), (639; −627) i Zamojską (662; −728)). Kontrola `metro-line-protected` poza prostokątami importu widzi tylko `PROTECTED_AREAS`: dodać listę zabytków poza importem (punkt i promień, m.in. kościół św. Agnieszki w171014937, Pałac Sobieskich), baza 0; od PR #279 też odcinek Plac Litewski (88; −60) → (240; −66) pod w67504389 i w67504391 (34 m), punkty w T-163
- Pakiet właściciela: packages/sim (`content/metro.ts`), tools/glitch-scan

### G-324 Chunk terenu z siatką 4 m nie zgadza się z siatką drapowania bruku 2,5 m
- Status: zgłoszone (5.11, weryfikator PR #275)
- Ważność: S4 · Zasięg: chunk x 240..460, z −20..160; po #275 328 próbek bruku pod terenem, najgłębiej 0,35 m; także nieciągłość `h` na progu `DECK_HEADROOM` (G-062) daje „namiot” trawy pod końcami pomostów Mełgiewskiej (np. (2483,6; 416,1) 1,00 m) i kropkowane obrysy na spodzie pomostu
- Pakiet właściciela: packages/engine (mapcity/ground-plan, cell-builder)

### G-328 Cywil uciekający w ślepy zaułek biega w miejscu w promieniu ucieczki
- Status: częściowo naprawione w #305 (6.11, 396131c; wariant z gracza (0; 2), ziarno 11, 1002001: osaczony cywil staje zamiast zawracać ku graczowi, drogi ±3π/4 usunięte). Pozostałe warianty z tego wpisu (43/1002008 gracz (3; 0), 11/1002001 i 7/1002001 gracz (2; 0), 3/1002002 i 29/1002002 gracz (0; −2)) mają inną przyczynę: migotanie skrętu 0 / −π/4 na granicy sondy; przeniesione do G-343 (weryfikator #305)
- Ważność: S3 · Zasięg: zaułek ok. (308,4; −101,5), ziarno 11, przechodzień 1002001, gracz o (0,2): przez 10 s nie wychodzi z promienia; także w pościgu: zaułek przy (316; −95) zatrzymuje uciekającego na main (465 skoków kąta); pościg w róg (316; −95) dalej ok. 465 skoków (poprawka z G-326 wycofana, bo przypinała cywila do ściany); także ziarno 43, 1002008, gracz 3 m: cywil staje 1,18 m od gracza; gracz stojący w zaułku przy (308; −101): 213 skoków
- Pakiet właściciela: packages/sim/src/systems/ai (civilian-ai-system, `runFrom`)
- 17.11 przy G-928, także na main: deptak (300; -84) ziarno 13 przechodzień stoi 6,9 s przy (316,3; -100,1) w panice; (310; -100) ziarno 8 cywil 658 skoków yaw w 720 krokach (też G-369).

### G-329 Cywil 294 (koi-regular-2) drga w miejscu podczas paniki po strzałach
- Status: częściowo naprawione w #310 (6.11; przechodzień 294: 84 → 10 skoków, 1082: 283 → 40 w nagranym przebiegu; w tickach 1060–1159 u 294 zostaje 7)
- Ważność: S4 · Zasięg: nagrany przebieg `determinism.test.ts`, ticki ok. 1060–1159
- Pakiet właściciela: packages/sim/src/systems/ai

### G-339 Uskok na końcach pomostów: pomost poziomy w poprzek, droga obok na terenie (T-166)
- Status: zgłoszone (5.11, kurator, przegląd G-330)
- Klucze skanu: deck-abutment-step podzamcze-2-0 1070,160
- Ważność: S4 · Zasięg: 8 końców (Mełgiewska, wiadukt Zamkowej, kładka Podzamcza) · Koszt: średni; 12.11 (przejście stare-miasto-1-1): koniec (732,2; 151,7) to styk z górnym stopniem w294098693: uskok chodzenia 0,51–0,54 m na całej szerokości pasa (G-686, `steps-riser-tall` (732; 151)). Na końcu NW (727,9..728,9; 156,0..158,4) `deck-abutment-step` do 1,73 m.; podzamcze-2-0 (12.11): `deck-abutment-step` 1 kwadrat (3 próbki): kładka (1073,8; 161,7), (1073,8; 161,1), (1073,9; 160,6), pomost -25,66 wobec gruntu 0,3 m dalej; to ten sam koniec co w T-166 (1073,8; 161,6), bez nowych końców.; 12.11 (G-686, PR #476): koniec (732,2; 151,7) i (732,5; 151,3) usunięty rampą `flightTopRamps` (`deck-abutment-step` 10 → 8, `steps-riser-tall` 1 → 0). Zostaje koniec NW (727,9..728,9; 156,0..158,4) do 1,73 m przy schodach w56965515 oraz końce Mełgiewskiej i kładki.
- Gdzie: (2456,5; 296,6) 0,45 m; (2408,5; 280,0) 0,35 m; (2446,2; 246) 0,25 m; (727,7; 157,5) 0,89 m; (763,6; 182,7) 0,36 m; (1073,8; 161,6) 0,29 m
- Przyczyna (przypuszczalna): `makeDeck` bierze `rawHeight` końców osi i robi pomost poziomy w poprzek; droga obok idzie za poprzecznym spadkiem NMT
- Pakiet właściciela: packages/sim (content/lublin decks, terrain PADS/RAMPS)
- Test przyjęcia: kontrola `deck-end-step` (różnica `groundY` 0,15 m przed i za krawędzią > 0,15 m, poza drogą pod mostem) = 0
- 16.11 (kurator, po G-898 #655): przyczyna zmierzona, inna niż przypuszczalna. W 85 z 195 próbek krawędzi pomostów z progiem 0,02-0,45 m surowy NMT 1 m 0,25 m za obrysem leży na poziomie pomostu (-0,20…+0,09 m), a siatka importu 0,15-0,68 m pod NMT (kształtowanie terenu ±0,0). Rozmycie Gaussa NMT (BASE_SIGMA 1,5 m) i siatka 2,5 m wciągają skarpę lub rów pod mostem w pas obok końca pomostu. Miejsca: Zamkowa SW (729-732; 152-156), chodnik wiaduktu (754-764; 183-189), kładka (1070-1083; 162), Mełgiewska (2449-2451; 258-259), (2405-2445; 241-266), most Lutosławskiego (2440-2486; 406-439). Proponowana reguła importu (tools/osm-import/src/terrain.ts): rozmycie z maską, w którym 1 m komórki NMT pod obrysem man_made=bridge (pomostu) nie wchodzą do średniej dla punktów siatki poza obrysem (splot znormalizowany), albo punkty siatki do 2,5 m od boku pomostu i 3,6 m od końca biorą min(surowy NMT, pomost), gdy |surowy NMT − pomost| ≤ 0,15 m. Gdzie surowy NMT jest niżej o > 0,45 m, skarpa zostaje (T-new z tego przeglądu). Kontrola: deck-side-below-nmt, baza 85.

### G-348 Długi przebieg e2e z modelami pod SwiftShaderem rośnie do 6–7 GB i kończy się OOM; zatrzymany zegar Playwrighta blokuje rysowanie
- Status: zgłoszone (5.11, autor broni białej)
- Ważność: S4 (narzędzia testowe) · Zasięg: przebieg ok. 20 min z modelami: RSS 6–7 GB, OOM-kill (nie wiadomo, czy wyciek w grze, czy `toDataURL` co klatkę); `page.clock.pauseAt` + `runFor` blokuje rysowanie, bo `GpuPacer` dostaje fence od Chrome tylko przy prawdziwych klatkach; zrzuty z dokładnym czasem wymagają innej drogi
- Pakiet właściciela: e2e (QA), packages/app (`GpuPacer`)

### G-353 Plac `square` przy jezdni bez krawężnika i kratek (T-176)
- Status: zgłoszone (5.11, kurator, przegląd G-337)
- Ważność: S4 · Zasięg: północna krawędź al. Tysiąclecia 164,5 m (x 640–806), także T-162, T-164, T-169; renderer rysuje krawężnik tylko przy `sidewalk`, `grateAt` nie stawia kratek przy placu · Koszt: średni
- Pakiet właściciela: packages/engine (`ground-plan.ts`), tools/osm-import (`grateAt`), tools/glitch-scan
- Test przyjęcia: nowa kontrola skanu `square-road-no-kerb` (długość krawędzi jezdni, przy której z zewnątrz leży `square`/pedestrian, bez przejść) = 0
- Kurator E4 27.11: na grafie E4 x 625–735 chodnik z krawężnikiem przy jezdni; zostaje x 806–872 (T-173, przystanek).

### G-354 Schowana pałka przenika brzeg spódnicy modelu VRM
- Status: zgłoszone (5.11, weryfikator PR #297)
- Ważność: S4 · Zasięg: broń biała w kaburze na biodrze przy modelach VRM ze spódnicą · Koszt: mały
- Pakiet właściciela: packages/engine (`weapon-mount`)
- Test przyjęcia: w TPP z modelem VRM ze spódnicą schowana broń nie wchodzi w siatkę spódnicy (zrzut przed/po)

### G-360 Nawigacja AI przepuszcza krawędź pomostu ze stopniem 0,25–0,45 m, a ruch postaci na niej staje
- Status: zgłoszone (5.11, naprawiacz G-349)
- Ważność: S3 · Zasięg: rampa na wschodnim końcu Zamkowej psuła pościgi (`flight-chase`, `under-deck-ai`); pozostałe stopnie przyczółków z `deck-abutment-step` (wiadukt Zamkowej 9, kładka podzamcze-2-0 3) · Koszt: średni
- Pakiet właściciela: packages/sim (nawigacja, `systems/ai`)
- Test przyjęcia: pole nawigacji nie prowadzi przez krawędź wyższą niż `STEP_HEIGHT`; pościgi pod mostami bez zmian

### G-362 Pomost mostu Lutosławskiego 0,9 m za nisko na zachodnim końcu; plac przed nim obniżony (T-177)
- Status: zgłoszone (6.11, kurator, przegląd G-349)
- Ważność: S4 · Zasięg: x 2436–2444, z 428–441, ok. 25 m²; plac do 0,72 m poniżej NMT, podejście ok. 26% · Koszt: mały
- Pakiet właściciela: tools/osm-import (`bridge-ends.ts`, wysokość końca pomostu), packages/sim (`abutments.ts`)
- Propozycja: wysokość końca pomostu z NMT przed przyczółkiem (pas OUT), gdy wyższy niż na końcu osi; podnosić pomost zamiast obniżać plac. Kontrola skanu `abutment-cut` (teren w zasięgu ramp przyczółków poza pomostem > 0,3 m pod NMT; baza 7)
- Test przyjęcia: na (2440; 437,5) teren nie niżej niż NMT − 0,3 m
- 13.11: poprawione na gałęzi ccr-ec2c4269-ilh8k8-g739 (ae90173): kładka przy moście Lutosławskiego (2440,9; 434,7) → (2439,4; 435,6), koniec −27,32 → −26,74; ortofoto: nowy koniec na utwardzeniu przy zachodnim narożu pomostu; zamknąć po scaleniu

### G-365 Wyjście pawilonu metra `targ` A prowadzi na rabatę zamiast na bruk (T-158)
- Status: zgłoszone (6.11, kurator, przegląd #303; zaległość z T-158)
- Klucze skanu: metro-exit-bare podzamcze-1-0 720,290
- Ważność: S4 · Zasięg: otwór (722; 286) wychodzi na rabatę z 289,6–292,6; według T-158 otwór miał dostać stronę parkingu albo pawilon miał się przesunąć · Koszt: mały; `metro-exit-bare` 27 (cała baza miasta) to próbki tej rabaty (przegląd podzamcze-1-0, 12.11); test przyjęcia: `metro-exit-bare` 27 → 0 bez brukowania rabaty
- Pakiet właściciela: packages/sim (`content/metro.ts`); przegląd kuratora
- Test przyjęcia: wyjście pawilonu na nawierzchni `square`/`sidewalk`, nie na rabacie
- 18.11 (przesiew): klucz metro-exit-bare zniknął z bazy w #599 (kostka do ścian przy ulicach pieszych); test przyjęcia mówił „bez brukowania rabaty”, więc do przeglądu kuratora: czy wyjście prowadzi na bruk, czy rabatę zabrukowano.
- Po E4 (#1096, 28.11) klucze skanu tego wpisu zniknęły z bazy main (g-sieve): do sprawdzenia przez kuratora, czy naprawione, czy tylko przesunięte.
- 29.11 przegląd kuratora: nie naprawione. Klucz zniknął, bo reguła pierzei (bare-fronts.ts, #599) położyła square na niezmapowanej rabacie (ściółka = paving w cover). Do poprawy jedno i drugie: otwór na stronę parkingu albo przesunięcie pawilonu oraz rabata poza wypełnieniem pierzei (zmapować rabatę w treści jako bed/green albo wykluczyć ściółkę z wypełnienia). Test przyjęcia bez zmian. Propozycja kontroli skanu: metro-exit-front-fill (próbka przed otworem tylko na kawałku front: true), dziś 27 miejsc.

### G-367 Jasna „piła” pod stropem przejścia z hali na peron metra
- Status: zgłoszone (6.11, autor ADR-0071 etap 4, do potwierdzenia)
- Ważność: S4 · Zasięg: ściana przejścia pod stropem; prawdopodobnie światło księżyca między kawałkami stropu · Koszt: mały
- Pakiet właściciela: packages/engine (`renderer/metro`, cienie/światło)

### G-369 Cywil biega w kieszeni ok. 0,9 m przy graczu 1 m i drga w miejscu w pościgu 4 m/s (resztki G-343, G-328, G-326)
- Status: zgłoszone (6.11, weryfikator #310)
- Ważność: S4 · Zasięg: ucieczka przy graczu 1 m: 3/1002001 (0; −1) 35 skoków w drugiej połowie, 11/1002001 (1; 0) 44 (okres ok. 0,5 s); pościg 4 m/s: 43/1002008 115–163, 11/1002001 (0; −2) 239, 19/1002002 (0; 2) 29; 11/1002001 przy (310; −96) napiera na róg skrzyni 274 (sonda ±0,5 promienia ciała nie widzi rogu, pas z G-338) · Koszt: średni
- Pakiet właściciela: packages/sim/src/systems/ai (civilian-ai-system, steering)
- Test przyjęcia: w tych przypadkach skoki w drugiej połowie ≤ 4, bez biegu w miejscu

### G-378 Graf poziomów łączy węzły tylko prostą: ścigający bez prostej do drzwi albo narożnika wraca na posterunek
- Status: zgłoszone (6.11, naprawiacz G-368)
- Ważność: S4 · Zasięg: targ A 15 m na północ od otworu, za murem podwórza przy doki A, shinsekai A przy (u −6, w 6) · Koszt: średni
- Pakiet właściciela: packages/sim (`world/nav.ts`, `steering`)

### G-384 Winda Alchemii: z północnej połowy klatki na górze żaden przycisk nie jest w zasięgu
- Status: zgłoszone (6.11, weryfikator #312)
- Ważność: S4 · Zasięg: górny przycisk (−1,0; −1,8 od środka) dalej niż `BUTTON_REACH` 3 m z (0; 1,05) i (0,95; 1,0); trzeba podejść pół metra na południe. Przy okazji: `lift-bake.ts` kopiuje wymiar `BUTTON` z sim zamiast brać go z planu · Koszt: mały
- Pakiet właściciela: packages/sim (`content/alchemia-lift.ts`), packages/engine (`renderer/alchemia/lift-bake.ts`)
- 29.11 pomiar na main (środek gracza w kabinie ±0,62 m, BODY_RADIUS 0,38, BUTTON_REACH 3 m): górny poziom (10,7, strona n) cały w zasięgu, najdalej 2,83 m, więc zgłoszony przypadek naprawiony przy przebudowie bram (G-939). Zostaje P-2 (−9,2, strona e): z narożnika SW kabiny 3,11 m do przycisku (c.x+1,65; c.z+1,5), o 0,11 m za daleko; reszta poziomów 2,83–2,90 m. lift-bake.ts już nie istnieje (część „przy okazji” nieaktualna). Poprawka P-2: panel w kabinie (wzorzec: car operating panel) albo zasięg przycisku liczony od kabiny w treści windy zamiast stałej BUTTON_REACH w factory.ts; koszt raczej średni (mechanizm button dostaje własny zasięg).

### G-385 Strzelec 15 m niżej o dwa biegi schodów metra nigdy nie trafia (shinsekai A, doki A, seed 11)
- Status: zgłoszone (6.11, naprawiacz G-368; także na main)
- Ważność: S4 · Zasięg: oddaje wszystkie strzały, zero trafień; prawdopodobnie linia strzału przez strop przejścia albo kąt · Koszt: nieznany
- Pakiet właściciela: packages/sim (walka, raycast)

### G-389 Wariant A strzału jednym kciukiem: celowanie z ● nie kasuje zatrzaśniętego sprintu, a po zmianie broni na białą jeden krok ma `aim`
- Status: zgłoszone (6.11, weryfikator #322)
- Ważność: S4 · Zasięg: `aim` z ● dochodzi po zatrzaskach (`InputLatches.apply` w `keymap.ts`), więc po puszczeniu ● gracz wraca do sprintu; przy zmianie palna → biała przez jeden krok `posture.aiming` = true (flaga broni spóźnia się o krok). Test sesji B nie obejmuje tapnięcia ◎ krótszego niż krok (tylko test jednostkowy) · Koszt: mały
- Pakiet właściciela: packages/engine (`input`), packages/app (`touch-fire.ts`)

### G-392 Cembrowiny fontann 0,46–0,66 m nad brukiem: krok „na kamień i do wody” nie działa na większości odcinków
- Status: zgłoszone (6.11, naprawiacz G-372; także na main)
- Ważność: S4 (treść) · Zasięg: `BASIN_RIM.top` 0,45 m plus spadek terenu; komentarz w `basins.ts` („Seki steps up onto the stone”) rozmija się z krokiem 0,45 m · Koszt: mały
- Pakiet właściciela: packages/sim (`content/lublin/basins.ts`)

### G-393 Czubek dachu podzamcze 591: gracz spada 22 m przez widoczny płaski dach
- Status: zgłoszone (6.11, weryfikator PR #321)
- Ważność: S4 · Zasięg: jedno miejsce w mieście; trójkątny kawałek dachu 1,5 × 0,41 m przy (613,5–615; 333,9–334,4) liczy się jako wąska bryła; z 8 punktów czubka gracz zostaje na 2 (przed G-372 na 8), idąc w wierzchołek spada już 0,62 m od niego; przyczyna: `LEVEL_HOPS` = 3 i szukanie oparcia tylko w poprzek najwęższego kierunku (`foothold` w `movement-system.ts`); sondy `scratchpad/v-g372b-tip.test.ts.txt`
- Pakiet właściciela: packages/sim (movement-system)

### G-394 Epicki lub legendarny wpis o stałej rzadkości w sklepie albo tabeli łupu wypada bez cech
- Status: zgłoszone (6.11, weryfikator PR #323); ukryte, dziś bez skutku
- Ważność: S4 · Zasięg: `stockGrade` (`core/shop/shops.ts`) i tabele łupu nie losują cech dla wpisu epickiego lub legendarnego o stałej rzadkości, a walidacja zapisu przyjmuje brak pola `traits`; dziś żaden taki wpis nie istnieje; poprawka: test treści, że każdy wpis epicki lub legendarny przechodzi przez `rollTraits`, albo walidacja wymagająca cech od epickiego
- Pakiet właściciela: packages/core (items, shop)

### G-395 Wiaty przystankowe z OSM jako zamknięte garaże (T-187)
- Status: zgłoszone (6.11, kurator, przegląd #327)
- Ważność: S4 · Zasięg: 3 wiaty (w672635872, w672635873, w672635874), 2 widoczne od #327 · Koszt: mały; test przyjęcia: `shelter_type=public_transport` daje prop `bus-shelter` na obrysie zamiast budynku, budynków `use=garage` z `amenity=shelter` jest 0; kontrola skanu `shelter-as-building` (baza 3)
- Pakiet właściciela: tools/osm-import (`building-tags.ts`, `props-gen.ts`)

### G-397 Taras Alchemii to strefa bez walki przy zasadzce Kagami
- Status: zgłoszone (6.11, weryfikator PR #327)
- Ważność: S4 · Zasięg: NPC nie jeżdżą windą, czyściciele na placu nie alarmują się przez 40 s, a ekrany tarasu blokują strzały w obie strony; gracz zjeżdża windą i walczy na placu, więc bez softlocka; do decyzji: zejście czyścicieli schodami albo celowe schronienie
- Pakiet właściciela: packages/sim (systems/ai, content Alchemii)

### G-398 Haki `hook_retrieve_2` i `hook_protect_2` obiecują widok z tarasu, którego ekrany nie dają
- Status: zgłoszone (6.11, weryfikator PR #327)
- Ważność: S4 · Zasięg: ekrany tarasu blokują linię wzroku do wszystkich celów (0,2–5,5 m od oka); tekst haka albo przezierność ekranów do poprawy
- Pakiet właściciela: packages/sim (content), packages/narrative

### G-399 Dostawa Kaito→Hana: limity 50/65/80 s liczone na dawną trasę, haki przy kładce nad Grodzką poza trasą
- Status: zgłoszone (6.11, weryfikator PR #327)
- Ważność: S4 (balans) · Zasięg: trasa ma teraz ok. 200 m; limity za luźne, haki dostawy nie leżą na drodze
- Pakiet właściciela: packages/sim (content kontraktów)

### G-402 `PAD_DEADZONE_RANGE` w engine to martwa kopia zakresu z ui, a `shapeStick` nie chroni się przed strefą ≥ 0,95
- Status: zgłoszone (6.11, weryfikator PR #329)
- Ważność: S4 · Zasięg: `packages/engine/src/input/keymap.ts:204` (nieużywany eksport) i `packages/ui/src/store/ui-vm.ts:265`; przy `deadzone >= PAD_OUTER_DEADZONE` dzielnik w `shapeStick` jest zerowy lub ujemny, dziś chroni tylko `sanitizeSettings`
- Pakiet właściciela: packages/engine (input)

### G-403 `ghost-click.test.tsx`: timer odpala się po rozebraniu jsdom pod obciążeniem
- Status: zgłoszone (6.11, weryfikator PR #329)
- Ważność: S4 (testy) · Zasięg: timer z `packages/ui/src/.../ghost-click.ts:18` daje „Errors 1” przy load ok. 30 mimo zielonych testów; osobno plik przechodzi
- Pakiet właściciela: packages/ui

### G-404 Końce pomostów: kawałek pomostu i kawałek terenu pokrywają się z różnicą ok. 0,1 mm
- Status: zgłoszone (6.11, weryfikator PR #328)
- Ważność: S4 · Zasięg: np. (731,9; 152,2) cobble/cobble, (761,9; 184,3) i (2446,2; 240,7) footway; cięcie G-320 i skan wymagają całego przekroju w 1 mm, więc ich nie łapią; możliwe resztkowe migotanie; także: skan `paving-coplanar` porównuje kod nawierzchni przez `!==` (`tools/glitch-scan/test/paving-coplanar.ts:41`), lepiej `Math.round`
- Pakiet właściciela: packages/engine (mapcity), tools/glitch-scan

### G-405 Krawężniki: pasek na `h()+0,164` zamiast przy płytach `drapeY+0,16`, bez kontroli w skanie
- Status: zgłoszone (6.11, weryfikator PR #328)
- Ważność: S4 · Zasięg: w 1808 z 6512 próbek pasek pod płytami chodnika (do −24 cm przy (−199,8; −50,4)), w 197 nad nimi o < 1 mm (ryzyko migotania); 2 pary krawężnik/krawężnik w jednej płaszczyźnie: (365,3; −152,0), (635,7; 252,0); przegrany kawałek G-320 zachowuje krawężniki pod zwycięzcą; nowa kontrola skanu potrzebna
- Pakiet właściciela: packages/engine (mapcity), tools/glitch-scan

### G-406 Rynek jako mozaika kostki i płyt; kostka na 11 skrzyżowaniach wbrew bliższej osi OSM (T-189, T-190)
- Status: zgłoszone (6.11, kurator, przegląd #328)
- Ważność: S4 · Zasięg: Rynek r2082677 (pasy 8 m linii `sett` w obszarze `paving_stones`), 11 skrzyżowań 91 m²; poprawka: nawierzchnia Rynku ze zdjęcia jedną korektą w `corrections.ts`, przy dwóch liniach nawierzchnia bliższej osi (wymaga rodzaju źródła w `GroundEntry`); kontrola skanu `paving-specific-lost` (baza 11); pokrewne T-045
- Pakiet właściciela: tools/osm-import

### G-407 Wspomaganie pada bez testu sesji i bez opisu w ADR i changelogu
- Status: zgłoszone (6.11, weryfikator PR #333)
- Ważność: S4 · Zasięg: ADR-0072 etap 4 wymaga testu sesji bez renderera z syntetycznym `PadState` i tym samym celem co etap 3, jest tylko test adaptera (`packages/engine/test/browser-input-look.test.ts`); opis „Zbudowane” etapu 3 i `changelog.d/2026-11-06-wspomaganie-celowania.md` nie wspominają przyciągania z LT i spowolnienia pada
- Pakiet właściciela: packages/app (testy), docs

### G-408 Przyciski dotykowe nie filtrują `pointerType`; `aimTargets` liczone co krok także przy samej myszy
- Status: zgłoszone (6.11, weryfikator PR #333)
- Ważność: S4 · Zasięg: na urządzeniu hybrydowym klik myszą w ◎ albo przeciągnięcie myszą po strefie obrotu dostaje wspomaganie jak dotyk (`packages/ui/src/touch/pad-button.tsx`); `feedAimAssist` liczy cele (w TPP z podwójną linią wzroku) w każdym kroku także u gracza bez dotyku i pada, choć wynik nie jest używany
- Pakiet właściciela: packages/ui (touch), packages/app

### G-411 Ikony 9 mm i 5.56 w ładownicy na telefonie prawie nieodróżnialne; linie „Sprzedaj” z ikoną i bez nie są wyrównane
- Status: zgłoszone (6.11, weryfikator PR #334)
- Ważność: S4 · Zasięg: ładownica 16 px w kolorze zwykłej rzadkości (`crop-844-pouch.png`), lada „Sprzedaj” na 844×390; do ADR-0073 etap 2
- Pakiet właściciela: packages/ui (icons, trade)

### G-412 `rayHit`: koszt `cutEntry` także w chunkach bez szybów (+19%); promień z krypty w górę przeskakuje przykrycie
- Status: zgłoszone (6.11, weryfikator PR #335)
- Ważność: S4 · Zasięg: `packages/sim/src/world/ground.ts`: `cutEntry` przy każdym kroku (ok. 0,35 µs na promień, zdjąć warunkiem `chunkCuts[at].length > 0`); `vaultExit`/`rayHit`: promień z krypty w górę nie trafia w teren ulicy nad peronem, np. Kanal A (434.14; −0.72; −109.68) → (427.25; 1.23; −120.50), było przed #335, może przykrywa to strop-bryła
- Pakiet właściciela: packages/sim (world/ground)

### G-413 Resztki po ADR-0059 etap 5: nieaktualne komentarze testów, martwa stała, brak testu pasma skrytek i posiłków targu
- Status: zgłoszone (6.11, weryfikator PR #331)
- Ważność: S4 · Zasięg: komentarze `packages/sim/test/stealth-scenes.ts:82-84` i `save-load-hack-fight.test.ts:11-13` opisują stare reguły; `CONTRACT_CREW_LEVEL = 0` martwa w `packages/core/src/contracts/contracts.ts:173`; żaden test nie sprawdza poziomu skrytki ani posiłków w obszarze targu (`districtLevelAt`)
- Pakiet właściciela: packages/sim, packages/core

### G-414 Skrytka `stash:kanal-alley` (459,5; −99) leży w dzielnicy `shinsekai-7`, nie w `kanal`
- Status: zgłoszone (6.11, weryfikator PR #331; było przed PR)
- Ważność: S4 · Zasięg: nazwa i pasmo skrytki nie zgadzają się z dzielnicą; do sprawdzenia z kuratorem topografii
- Pakiet właściciela: packages/sim (content)

### G-415 Strzelec nie strzela do gracza przykucniętego za krawędzią osłony, stoi do `GIVE_UP` (20 s)
- Status: zgłoszone (6.11, naprawiacz G-381); decyzja projektowa (ADR-0016, osłony)
- Ważność: S3 · Zasięg: `firingPosition` sprawdza linię wzroku do torsu stojącego (`CHEST` 1,25), a AI celuje w `chestOf(player)`, niżej przy kucaniu; strzelec stoi na stanowisku z zerową prędkością, np. doki, gracz kuca na stosie kontenerów SW, strzelec przy `doki-aisle-s` 0,47 m, 10 s bez ruchu; poprawka (stanowisko na niski tors) zmienia działanie osłon
- Pakiet właściciela: packages/sim (`world/nav.ts`, AI strzelca)

### G-416 `routeAcrossLevels` oscyluje na granicy `ARRIVE`, gdy cel stoi na biegu schodów; węzeł `doki-pier` 0,6 m nad pomostem
- Status: zgłoszone (6.11, naprawiacz G-381)
- Ważność: S4 · Zasięg: przy `kanal A` strzelec chodzi tam i z powrotem przy węźle `head` co krok (0,476–0,528 m), gdy oba końce biegu sięgają celu przez `via`; węzeł `doki-pier` w `DOKI_NAV` 0,6 m nad podłogą pomostu (linia wzroku z oka wyżej niż strzelca)
- Pakiet właściciela: packages/sim (`world/nav.ts`, content doków)

### G-417 `memoAt` w `cable-spans.ts` trzyma ok. 135 MB sterty do końca pliku skanu; pozostałe wolne kontrole i `decksAt` liniowo
- Status: zgłoszone (6.11, weryfikator PR #336 i naprawiacz G-409)
- Ważność: S4 (testy) · Zasięg: pamięć `memoAt` na poziomie modułu (zwalniać po kontroli albo płaski klucz); nieruszane kontrole vehicle-outside-passage, paving-coplanar, drone-low-pool 4–7 s pod obciążeniem; `decksAt` w `packages/sim/src/world/deck.ts` przegląda liniowo pomosty chunka (indeks przestrzenny przyspieszyłby cable-low, drone-low-pool i kontrole rekwizytów)
- Pakiet właściciela: tools/glitch-scan, packages/sim (world/deck)

### G-418 Synapse booster (900 €$) w tabeli Tessenu podnosi wartość worka strażnika poza kontrolą E10
- Status: zgłoszone (6.11, weryfikator PR #337)
- Ważność: S4 (balans) · Zasięg: E10 sprawdza tylko worki Hebi; złote hashe nie przechodzą przez worek pokonany przez gracza, więc nie pilnują tabel łupu; do etapu 8 (test balansu)
- Pakiet właściciela: packages/core (items/loot), testy balansu

### G-419 Po ADR-0073 etap 2: brak testu sesji ikon w pasku broni, mały zapas kontrastu w HUD, nachodzące etykiety slotów na telefonie
- Status: zgłoszone (6.11, weryfikator PR #340)
- Ważność: S4 · Zasięg: `icon: WEAPON_ICONS[weapon]` w `packages/app/src/weapon-hud.ts:33` bez testu sesji; `ICON_BACKGROUNDS.hud` zakłada tło #c8c8c8 (rzadka 3,04:1, przy bieli 2,4:1); na 800/844 etykiety „2 SECONDARY” i „3 MELEE” nachodzą (było przed #340); ikony `magazine` i hełmu Tessen mało czytelne w 31 px; skróty nazw bez kluczy `item.*.short` ucinane na desktopie
- Pakiet właściciela: packages/app, packages/ui

### G-424 Zapis v30 z ogłuszonym wrogiem: migracja 30→31 nie stawia `fought` na ciałach
- Status: zgłoszone (6.11, weryfikator PR #337)
- Ważność: S4 · Zasięg: zabicie ciała ogłuszonego przed aktualizacją liczy jedną walkę stylu ciosu (np. pistolet) zamiast skradania; nadal najwyżej jedna walka na wroga; poprawka: migracja stawia `fought` na encjach `downed`/`unconscious` albo świadome pozostawienie
- Pakiet właściciela: packages/persistence (migrations)

### G-425 Spec `touch-layout` nie sprawdza sklepu kliniki na telefonie; `clampItemLevel(NaN)` zwraca NaN
- Status: zgłoszone (6.11, weryfikator PR #341)
- Ważność: S4 · Zasięg: oferta kliniki z nowym wierszem cyberdecku nie ma kontroli układu na 844×390; `clampItemLevel(NaN)` → NaN propaguje się do `deckStats` (dziś nieosiągalne, walidacja wymaga liczb całkowitych)
- Pakiet właściciela: e2e, packages/core (items)

### G-426 Aktywna broń rzadkości niezwykłej ma ramkę w kolorze paska aktywnej; na telefonie sloty broni bez ikon i z wychodzącą etykietą
- Status: zgłoszone (6.11, weryfikator PR #342)
- Ważność: S4 · Zasięg: `packages/ui/src/styles.css:981`, `equipment-slots.tsx:17`: uncommon i pasek aktywnej to ten sam cyjan #5ff2ff, różni je tylko grubość dolnej krawędzi; na 844×390 sloty broni bez ikon, „2 SECONDARY” wychodzi na sąsiedni slot (było przed #342)
- Pakiet właściciela: packages/ui (inventory)

### G-429 `place=square` rysuje drugą identyczną kostkę placu (T-200)
- Status: zgłoszone (6.11, kurator)
- Ważność: S4 · Zasięg: 7 par w mieście (28 144 m²), m.in. r10460232 na r7690183; kontrola `ground-duplicate` (baza 7)
- Pakiet właściciela: tools/osm-import

### G-430 Pierścienie kostki triangulowane jak pełna tarcza (T-201)
- Status: zgłoszone (6.11, kurator)
- Ważność: S4 · Zasięg: 14 kawałków, np. Plac Krąpca (163,3; 57,3): 159 m² trójkątów na 71 m² obrysu, przykrywa rabatę; kontrola `ground-tri-overdraw` (baza 14)
- Pakiet właściciela: tools/osm-import, packages/engine (mapcity)

### G-431 Szew gołego terenu na granicach chunków przy trawnikach (poza placami)
- Status: zgłoszone (6.11, kurator)
- Ważność: S4 · Zasięg: trawnik upraszczany po przycięciu do chunku nie domyka sąsiedniej nawierzchni; kontrola `ground-chunk-gap` (sonda: 61,4 m próbek przed G-421)
- Pakiet właściciela: tools/osm-import (ground)

### G-432 Kontrola `pad-unregistered` sprawdza tylko format `T-NNN`, nie istnienie wiersza; scena `alchemia-tpp` patrzy obok hali
- Status: zgłoszone (6.11, weryfikator PR #343)
- Ważność: S4 · Zasięg: rejestr topografii jest na gałęzi sesji, więc kontrola w main nie może sprawdzić wiersza (rozważyć przeniesienie `docs/topografia.md` do main albo listę T w danych); budżet `alchemia-tpp` słabo mierzy halę; `raid_north` startuje z zachodu T1 do czasu T2 (etap 2); (krakowskie-2-0): dwa `pad-unregistered` to pady wnętrz `CLINIC_SITE` (w67499277, 322; -68) i `KOI_SITE` (w66330644, 316; -99) z `ROOM_SITES`, bez `row`; do wiersza T albo wyjątku przy naprawie.; 12.11 (kurator, przegląd paczki): pady `ROOM_SITES` są celowe, wiersz T-280. Poprawka: `row: "T-280"` przy padzie w `sites.ts`, `pad-unregistered` −2.
- Pakiet właściciela: tools/glitch-scan, e2e

### G-435 Zapisane ustawienia z K przypisanym do sterowania zostają (`sanitizeBindings` nie odrzuca `RESERVED_KEYS`)
- Status: zgłoszone (6.11, weryfikator PR #346)
- Ważność: S4 · Zasięg: K otwiera Rozwój i jednocześnie wykonuje przypisaną akcję; tak samo T i B; poprawka: `sanitizeBindings` odrzuca klucze zarezerwowane z ostrzeżeniem
- Pakiet właściciela: packages/app (settings), packages/engine (input)

### G-437 Po awansie maks. zdrowie rośnie, a zdrowie nie: blok HUD widoczny do leczenia; stopka Dziennika bez K
- Status: zgłoszone (6.11, naprawiacz rundy 3 PR #346)
- Ważność: S4 · Zasięg: 100/100 → 100/109 po awansie trzyma blok zdrowia na ekranie (decyzja: dolać różnicę przy awansie albo ukrywać blok przy zdrowiu ≥ poprzedniego maks.); stopka Dziennika („J zamknij · I ekwipunek · Tab karta postaci”) nie wymienia K; odznaki przebrania i przekroczonej puli oraz kolumna buffów nachodzą na minimapę na komputerze: pomiar weryfikatora 7.11 na 1024×600–1920×1080 to −17 px (pula), −31/−32 px (przebranie, najdłuższa etykieta pl), −53 px (obie), identycznie na main; `e2e/hud-layout.spec.ts` mierzy tylko blok bez odznak
- Pakiet właściciela: packages/sim (progression), packages/ui (HUD, dziennik)

### G-441 Iglaki z OSM rysowane jako drzewa liściaste (T-212)
- Status: zgłoszone (7.11, kurator, przegląd G-423)
- Ważność: S4 · Zasięg: 5 drzew i szpaler 9 drzew z `leaf_type=needleleaved`; poprawka: model iglaka w stylu NPR, kontrola skanu `tree-needleleaved-as-broadleaved` (baza 6)
- Pakiet właściciela: tools/osm-import (props), packages/engine (renderer/mapcity)

### G-442 Drzewa poza NMPT bez wysokości z tagu `height` (T-214)
- Status: zgłoszone (7.11, kurator, przegląd G-423)
- Ważność: S4 · Zasięg: topola biała n1929177005 ma 13,3 m zamiast 25 m; poprawka: pobierać `height` w `osm:trees`, kontrola `tree-height-vs-osm-tag` (różnica ponad 3 m, baza 1)
- Pakiet właściciela: tools/osm-import

### G-443 Pnie starych dębów o ok. 40% za grube (T-215)
- Status: zgłoszone (7.11, kurator, przegląd G-423)
- Ważność: S4 · Zasięg: r 0,87/0,92 m wobec 0,62/0,64 m z obwodu; także kolizja w sim; poprawka: pień skalowany słabiej niż korona
- Pakiet właściciela: packages/engine (renderer/mapcity), tools/osm-import

### G-446 Starsze pady zmieniają teren na drogach i chodnikach (`pad-on-road` baza 8; T-051, T-002)
- Status: zgłoszone (7.11, naprawiacz rundy 3 PR #343; kontrola `pad-on-road` z tego PR)
- Ważność: S4 · Zasięg: pad T-051 przy Bajkowskiego zmienia teren na 7 drogach i chodnikach o 0,5–1,5 m (w40052294 +1,52 m); pad T-002 przy (2515; 387) obniża ścieżkę w972606056 o 1,80 m; także rampa zachodnia Alchemii nachodzi na chodnik w232464426 przy z 52–56 (przypadkiem w tolerancji); krakowskie-2-0 (12.11): `pad-on-road` 3 to pad myjni T-051 (385..415; −50..−21), celowa scena.; krakowskie-2-1 (12.11): `pad-on-road` 3 próbki to znów pad myjni T-051: w40052294 (384; -17) +1,52 m na 40 m, w173531768 (398; -17) 1,02 m na 13 m, w232805957 (385; -16) 1,54 m na 8 m; celowa scena.; nabrzeze-1-1 (12.11): `pad-on-road` pad T-002 przesuwa ścieżkę w972606056 o -1,80 m na 18 m (2515; 387); znane.
- Pakiet właściciela: packages/sim (content, pady), tools/glitch-scan
- część T-051 usunięta w G-754 (f395319); zostaje krakowskie-2-0 415,-40 (alejka w1208186144 pod maszynownią, wewnątrz sceny) i T-002 nabrzeze-1-1 2515,387

### G-448 `traffic.test.ts` „takes turns at crossings by the market” przekracza 5 s pod obciążeniem
- Status: zgłoszone (7.11, naprawiacz G-334)
- Ważność: S4 (test) · Zasięg: przy load ok. 14 pada na limicie 5000 ms, osobno przechodzi; najpierw pomiar kosztu, bez podnoszenia limitu
- Pakiet właściciela: packages/sim (traffic)

### G-452 Szczeliny 1–15 cm między przylegającymi budynkami z OSM (T-223)
- Status: zgłoszone (7.11, kurator, przegląd G-440; widoczność do potwierdzenia zrzutem)
- Ważność: S4 · Zasięg: 241 par, 1731 m szczelin w mieście; poprawka: przy imporcie dociągać ściany do sąsiada w odległości ≤ 0,15 m; kontrola `building-sliver` (baza 241)
- Pakiet właściciela: tools/osm-import (buildings)

### G-453 Karta skanu na telefonie zasłania cel misji
- Status: zgłoszone (7.11, weryfikator #353; sprzed tego PR, po nim o 24 px szerzej)
- Ważność: S4 · Zasięg: 4 px przy jednej linii celu, przy 667×375 pl cała druga linia celu (264×20 px); poprawka: karta poniżej celu albo cel nad kartą; dopisać do kontroli `touch-layout`
- Pakiet właściciela: packages/ui (HUD, skan)

### G-454 E2E: `step` przy zamrożonej symulacji nie przesuwa gracza z wciśniętym drążkiem
- Status: zgłoszone (7.11, weryfikator #353; do potwierdzenia, może błąd sondy)
- Ważność: S4 (test) · Zasięg: `step(30)` z drążkiem wciśniętym przez CDP nie rusza gracza, przed i po #353; możliwe, że wejście dotykowe nie idzie przez `step`
- Pakiet właściciela: e2e (QA), packages/app (input)

### G-456 Napad `raid_east` w `m4-contracts` zależy od kolejności id encji
- Status: zgłoszone (7.11, budowniczy ADR-0074 etap 2)
- Ważność: S4 (test) · Zasięg: przy zmianie id gangerzy stoją ok. 600 kroków przy wschodniej ścianie hali (x 436,4), test wisi na granicy 960 kroków
- Pakiet właściciela: packages/sim (AI, treść Alchemii), packages/app (test)

### G-462 Inne ruiny z OSM rysowane jak budynki
- Status: zgłoszone (7.11, kurator przeglądu #357; poza w66286396, które zamyka #357)
- Ważność: S4 · Zasięg: w232362881 (`ruins=yes`), `building=ruins` w67498742, w813194693, w1330433247; do rozważenia razem z G-053; stare-miasto-0-1 (12.11): ruina Rybna 12 w232362881 (539,6; 113,7) ma w LoD2 i LoD1 2024 budynek 385 m² (okap 6,4, kalenica 12 m, LoD1 9,2 m), w grze 0%; ten sam przypadek co T-015.
- Pakiet właściciela: tools/osm-import, packages/engine (mapcity)

### G-463 Złote hashe nie obejmują XP zleceń, premii za brak wykrycia i wrogów powyżej poziomu 1
- Status: zgłoszone (7.11, weryfikator #351; potwierdzone sondą)
- Ważność: S4 (test) · Zasięg: zmiana XP zleceń, `undetectedXp`, mnożnika powyżej poziomu 1 albo kroków zadań poza pierwszym nie zmienia `determinism` ani `reinforcement-sidestep`; poprawka: scenariusz hasha ze zleceniem ukończonym bez wykrycia i wrogiem z pasma powyżej 1
- Pakiet właściciela: packages/sim (test)

### G-464 Model przejścia testu balansu powiela logikę gry
- Status: zgłoszone (7.11, weryfikator #351)
- Ważność: S4 (test) · Zasięg: `balance-model.ts:128` (HP gracza bez `levelModifiers`, HP wroga bez `npcHealth`), `:205` (pasmo z tabeli zamiast `gradeEnemy`), `:218` (`questGains` zamiast `evaluateQuests`/`questLogXp`); rozjazd z grą może przejść niezauważony
- Pakiet właściciela: packages/sim (test)

### G-467 Chodnik przy Arkadach nie do przejścia bez skoku (T-218)
- Status: zgłoszone (7.11, kurator przeglądu #357 runda 2)
- Ważność: S4 · Zasięg: na północnym końcu chodnika stopnie 0,54 i 0,75 m i czoło 0,63–1,2 m, uskok 0,5 m między podestem a płytą a −2…0; wszystko ponad `STEP_HEIGHT` 0,45 m; poprawka: koniec chodnika jako schody (rampa jak T2_STAIRS), płyta a −2…0 na poziomie podestu; kontrola `alchemia-walk-step` (baza 3)
- Pakiet właściciela: packages/sim (Alchemia), tools/glitch-scan

### G-470 Kostka do fasad Peowiaków dalej na zachód i po stronie południowej (T-225, T-226)
- Status: zgłoszone (7.11, kurator, przegląd G-450)
- Ważność: S4 · Zasięg: 361 próbek przy w69672573 i ok. 1000 po stronie południowej; poprawka wzorem T-211 i T-221; kontrola skanu `facade-footway-bare` (goła próbka do 3 m od osi `footway`, po stronie budynku, najwyżej 1,5 m od ściany; bazę zmierzyć w całym mieście)
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-472 Luki OSM przy Peowiaków: przesmyk z budynkiem i plac (T-227, T-229)
- Status: zgłoszone (7.11, kurator, przegląd G-450; do weryfikacji)
- Ważność: S4 · Zasięg: niski budynek z dachem dwuspadowym i brukowany przesmyk (x −1…21) oraz utwardzony plac 283 m² (x 61–78) bez danych w OSM; przejście krakowskie-1-0 (12.11): na placu T-229 LoD2 i LoD1 2024 mają niski budynek (61..74; −207..−191), 111 m², okap 2,7, kalenica 3,6 m. Za Teatrem Osterwy stoi dobudówka (132..147; −190..−176), 136 m², okap 3,9, kalenica 5,4 m (LoD1 4,1), na ortofoto 2025-04 jasny płaski dach, w OSM nic; leży w niej 67 m² `landuse-bare`. Dwa budynki LoD2 bez OSM (82..89; −156..−134) i (86..105; −178..−157) zostały rozebrane (parking, brak w LoD1 2024). Poprawka: `ADDED_BUILDINGS` z obrysem LoD2 i wysokością LoD1, albo wpis do OSM
- Pakiet właściciela: tools/osm-import (korekty)

### G-473 Na telefonie dwa toasty naraz zasłaniają „Użyj” i skok
- Status: zgłoszone (7.11, naprawiacz G-466)
- Ważność: S4 · Zasięg: karta dzielnicy i „Zapisano grę” razem: stos 126 px (y 76–202) nachodzi na „Użyj” i skok przy 844×390, 800×370 i 667×375 (ok. 26 px przy 800×370); poprawka: limit wysokości stosu toastów pod `.touch-mode` albo jeden toast naraz na telefonie
- Pakiet właściciela: packages/ui (HUD)

### G-476 Brak stałego testu, że zwykły glTF zachowuje kolory wierzchołków
- Status: zgłoszone (7.11, weryfikator #368)
- Ważność: S4 · Zasięg: po G-474 kolory wierzchołków zdejmowane są tylko z VRM; weryfikator sprawdził sondą z syntetycznym GLB z COLOR_0 (glTF zachowuje, VRM 0.x, VRM 1.0 i VRM w .glb tracą), ale sonda nie została w repo; wystarczy dopisać ją do `packages/engine/test/model-cast-colours.test.ts`
- Pakiet właściciela: packages/engine (renderer: modele postaci)

### G-478 Murki `barrier=wall` przy deptakach nie mają bryły (T-234)
- Status: zgłoszone (7.11, kurator przeglądu #366)
- Ważność: S4 · Zasięg: murki grobli Zamkowej w294098689/w294098690 i mur ogrodu Karmelitów (brak w OSM) zostawiają goły grunt; `barrier=wall` nie jest importowane (`features.ts:66`); por. T-178; nowa kontrola `wall-unbuilt` (`barrier=wall` ≤ 5 m od osi drogi pieszej bez bryły); po G-477 latarnie grobli stoją 0,3 m za kostką, na osi przyszłych murków: postawić je na murku albo zostawić przerwę
- Pakiet właściciela: tools/osm-import, tools/glitch-scan
- 14.11 audyt ADR-0077: w294098689 i w294098690 są w grze jako wall (podzamcze/stare-miasto.generated.ts, od #418); do weryfikacji i zamknięcia; mur ogrodu Karmelitów (brak w OSM) zostaje

### G-480 Po podniesieniu ciała na ziemi zostaje ciemny przedmiot w miejscu głowy
- Status: zgłoszone (7.11, budowniczy ADR-0075 etap 2)
- Ważność: S4 · Zasięg: widoczne na zrzucie niesienia (`4-niesienie-bok.png`); wygląda na nakrycie głowy albo dodatek stroju korpo (`garment-addons.ts`), który nie idzie za niesionym ciałem; prawdopodobnie sprzed etapu 2
- Pakiet właściciela: packages/engine (renderer)

### G-482 Z perkiem Quick Takedown klip duszenia urywa się w 60%
- Status: zgłoszone (7.11, weryfikator #371)
- Ważność: S4 · Zasięg: renderer liczy czas klipu od zmiany fazy (1,2 s), a perk skraca duszenie do 0,72 s; upadek zaczyna się z głową na 1,41 m zamiast 1,28 m (bez skoku, krok 0,074 m/klatkę); poprawka: czas fazy w widoku (`Transform`, zmiana portu) albo skalowanie klipu
- Pakiet właściciela: packages/engine (renderer), packages/core (ports)

### G-483 Sonda ścian przy odkładaniu ciała może trafiać w teren na stoku
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone (7.11, weryfikator #371; tylko z kodu, niezweryfikowane sondą)
- Ważność: S4 · Zasięg: `body-lay.ts` sprawdza ściany na 0,3 m nad korzeniem przez `rayGeometry` po wszystkich bryłach, w tym terenie; na stoku ponad ok. 30% ciało może się obrócić albo przesunąć bez ściany; do sprawdzenia testem na nachylonym terenie
- Pakiet właściciela: packages/engine (renderer)

### G-486 Odłożone ciało może spaść przez niską barierkę bez oparcia
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone (7.11, weryfikator #373; z kodu)
- Ważność: S4 · Zasięg: `blocked` w `carry-system.ts` pomija warunek `foothold` z `blocks`; barierka do 0,45 m nad uskokiem nie zatrzymuje ciała, które może spaść z balkonu
- Pakiet właściciela: packages/sim

### G-487 Ciało bez klucza zmienia wygląd po wczytaniu gry
- Status: zgłoszone (7.11, weryfikator #372)
- Ważność: S4 · Zasięg: `stray-bodies.ts:31` liczy `look = fnv1a("#"+id)`, a po wczytaniu `id` jest nowe; rabuś za życia ma `look` z klucza `${id}:m${i}` (`micro-events.ts:54`), więc zmienia wygląd już przy przejściu w ciało; ofiary pomocy z `passerBy` bez klucza tak samo; łamie ADR-0076 §1 (wygląd stały między zapisami); widoczne dopiero od etapu 2 (warianty); naprawa: `look` w `StrayBodySnapshot` (migracja) albo z danych zapisu
- Pakiet właściciela: packages/sim, packages/persistence

### G-491 Auto na rampie P−1 pojawia się i znika na szczycie rampy
- Status: częściowo w PR #382 (8.11; auta pojawiają się i znikają poza szczytem rampy, ale wyjeżdżające znika w (450; 26), w połowie kwartału Lubartowskiej, w polu widzenia z placu; poprawka: `OUT_WAY` do Olejnej (454,9; 42,8), razem z G-510 i G-492)
- Ważność: S4 · Zasięg: przy chodniku Bajkowskiego auto wjeżdżające i wyjeżdżające z P−1 materializuje się i znika zamiast włączać się w ruch
- Pakiet właściciela: packages/engine (renderer)

### G-492 Auta w ruchu nie mają bryły w symulacji
- Status: zgłoszone (7.11, budowniczy ADR-0074 etap 4)
- Ważność: S4 · Zasięg: tak jak drony; gracz przechodzi przez jadące auto na P−1 i na ulicach; przy okazji: trzy osoby na P−1 (parkingowy, technik, ochroniarz) to mieszkańcy tłumu bez dialogów
- Pakiet właściciela: packages/sim

### G-496 Posiłki w dokach mogą stać w bryłach
- Status: zgłoszone (7.11, naprawiacz G-485; pomiar zgrubny)
- Ważność: S4 · Zasięg: test `reinforcement-sidestep.test.ts` (G-208) notuje kroki z wnikaniem w bryły do 0,38 m, przed i po G-485 (900 kroków: ziarno 21 ok. 1355, ziarno 5 ok. 1746); licznik filtruje wysokość brył prosto, więc część to może być fałsz; do sprawdzenia sondą; weryfikator #377: po G-485 wnikanie posiłków w bryły ponad 1 mm 116/106 → 0/0 kroków (liczby autora 1355/1746 liczyły bryły podłogi), do zamknięcia po sondzie
- Pakiet właściciela: packages/sim (AI, ruch)

### G-498 Kontrola `underground-level-exit` liczy krawędzie grafu zamiast wyjść
- Status: częściowo naprawione (#398: kontrola liczy wyjścia); zostaje część renderera; wcześniej: częściowo w PR #398 (8.11; kontrola liczy wyjścia po punktach na granicy, nie krawędzie; zostaje część renderera: aktywne siatki miasta nad sceną `alchemia-p1`)
- Ważność: S4 · Zasięg: `tools/glitch-scan/test/level-exit-checks.ts`: dwie krawędzie przez jedne drzwi dają „2 wyjścia”, więc kontrola może przepuścić poziom z jednym wyjściem; przy okazji: scena `alchemia-p1` pod ziemią ma aktywne siatki miasta nad sobą (`map-ground` 11, `map-signs` 11, `map-near` 7), brak zasłaniania dla wnętrz podziemnych to kandydat na oszczędność budżetu
- Pakiet właściciela: tools/glitch-scan, packages/engine (renderer)

### G-499 Migracja do v36 wskrzesza Sachiko z zapisu, w którym była martwa albo ranna
- Status: zgłoszone (7.11, weryfikator #375)
- Ważność: S4 · Zasięg: `packages/persistence/src/alchemia-parking.ts` usuwa stan Sachiko (wzorzec `MOVED_PEOPLE` z etapu 1), więc po wczytaniu zapisu v35 wraca zdrowa; wzorzec przyjęty, ale skutek nieopisany w ADR ani w teście
- Pakiet właściciela: packages/persistence

### G-501 Przebranie zdejmuje pożyczoną górę albo dół wariantu postaci
- Status: zgłoszone (7.11, weryfikator #376)
- Ważność: S4 · Zasięg: `loadout.ts:448` bierze własną teksturę pliku, więc w przebraniu postać traci teksturę ubrań pożyczoną z innego modelu (ADR-0076 etap 2); przy okazji: akcesoria bez obrysu i cienia odstają od stylu modeli; `donorsOf` wczytuje każdy plik manifestu, by poznać jego bazę (przy limicie 5 plików na telefonie problem w etapie 4); `models.spec` nie sprawdza aktywnych siatek, tylko wywołania; `npr-perf` „Nabrzeże at night” przekracza limit czekania na klatkę przy load ok. 19
- Pakiet właściciela: packages/engine (renderer)

### G-502 Latarnia poety z `district-m0.ts` stoi w kamienicy w67498725
- Status: zgłoszone (7.11, naprawiacz G-489)
- Ważność: S4 · Zasięg: prop gry pod `ground(100, -21)` („the lamp Shiro reads his poems under”) stoi 1,3 m w kamienicy; kontrola `furniture-in-building` liczy tylko `WORLD_STREET_PROPS`, więc propów gry nie widzi; przy okazji: `solidsAt` w `wave2-encounters.test.ts` filtruje wysokość brył bezwzględnie (`top < 0.3 || bottom > 1.8`), w wyższych dzielnicach (targ y ≈ −20, doki y ≈ −28) może nic nie sprawdzać
- Pakiet właściciela: packages/sim (treść), tools/glitch-scan

### G-504 Latarnie i słupy trakcji przebijają pomosty mostów Mełgiewskiej (T-240)
- Status: zgłoszone (7.11, kurator przeglądu #381; z danych)
- Ważność: S4 · Zasięg: 3 `lamp-road` i 3 `trolley-pole` stoją pod pomostem, pięć z nich 3,8–4,4 m niżej, więc słup przebija płytę; kontrola `pole-through-deck` dla słupów od 4 m (baza 6, w tym (2445,6; 246,4) z G-361); po G-503 (#383) 3 `lamp-road` stoją już na pomoście, zostają słupy trakcji
- Pakiet właściciela: tools/osm-import (props), tools/glitch-scan

### G-505 Fartuch NPC ma postrzępiony kontur
- Status: zgłoszone (7.11, weryfikator #376)
- Ważność: S4 · Zasięg: `model-apron.ts` tnie całymi trójkątami (próg `FACING` 0,35, ±0,09 wzrostu), więc boki kamizelki i spodni Mori mają białe zęby, a rąbek fartucha Kenty wystaje zębami spod bioder siedzącego; poprawka: przycięcie trójkątów na granicy albo maska; przy okazji: test „at most four looks” w `model-variants.test.ts` przekracza 20 s pod obciążeniem (4000 kroków `setTimeout(0)` dla 12 modeli)
- Pakiet właściciela: packages/engine (renderer)

### G-508 Kanciaste górki terenu
- Status: zgłoszone (7.11, użytkownik)
- Ważność: S3 · Zasięg: w wielu miejscach miasta wzniesienia terenu z NMT wyglądają kanciasto (widoczne płaskie trójkąty i ostre załamania zamiast łagodnych zboczy); do ustalenia: rozdzielczość siatki terenu (4 m i skośne cięcie), wygładzanie NMT przy imporcie, normalne cieniowania (płaskie zamiast uśrednionych), krawędzie NPR na załamaniach; najpierw pomiar i zrzuty kilku miejsc, potem poprawka z testem `map-ground-golden`; pomiary opiekuna mapy: krakowskie-0-0 szum NMT przy ścianach (1 krawędź > 20° pod budynkiem), krakowskie-0-1 jeden lokalny dół (G-523: 4 krawędzie > 20°); zalecany próg kontroli `terrain-crease` 15° bez obrysów budynków
- Pakiet właściciela: tools/osm-import (teren), packages/engine (renderer: teren)

### G-515 Cywile w modelu VRoid trzymają lewą rękę przy twarzy bez parasola
- Status: zgłoszone (8.11, budowniczy ADR-0076 etap 3a)
- Ważność: S4 · Zasięg: poza parasola riga zostaje na modelu VRoid, choć parasol jest ukryty; u Ume i innych starszych mocno odmładza sylwetkę; przy okazji: pochylenie starszych na Base_Male (Sabu, Goro, Genzō) słabo czyta się z boku (głowa Sabu wysunięta o ok. 10 cm, na zrzucie prawie prosto), do podniesienia `stoop` w manifeście
- Pakiet właściciela: packages/engine (renderer: pozy, modele)
- Przegląd 22.12 (naprawione częściowo): Lewa ręka naprawiona: character-models.ts:324 zeruje rig.leftHold pod modelem (test idle-hands-model.test.ts). Zostaje druga część wpisu: pochylenie starszych na ganger.vrm w packages/app/public/models/manifest.json jest takie samo jak w #395 z 8.11 (Sabu 0,5, Goro 0,25, Genzō 0,2), a model-figure.ts bez zmian od 15.11.

### G-516 Spódnica Seki przebita w pozach siedzenia i snu
- Status: zgłoszone (8.11, naprawiacz G-514)
- Ważność: S4 · Zasięg: sonda `seki-skirt`: w `sit` 2,0 cm, w `sleep` 6,9 cm (oba uda, spread 0); dotyczy scen, w których bohaterka siada albo śpi; przy okazji: poza `holdingDown` nie klęczy naprawdę (tylne kolano ok. 0,27 m nad ziemią, tylna stopa w powietrzu); po #396 tylne kolano i stopa w `holdingDown` 0,29 i 0,34 m nad ziemią, a oko FPP w duszeniu (`choke-arms.ts`, `eyeHeightAt(0.7)` 1,284 m) ok. 9 cm pod głową TPP: do wyrównania przy prawdziwym klęczeniu
- Pakiet właściciela: packages/engine (renderer: pozy)

### G-518 Hina (dziecko) ma kolizję i strefę trafień dorosłego
- Status: zgłoszone (8.11, weryfikator #395)
- Ważność: S4 · Zasięg: po etapie 3a Hina rysuje się w skali 0,74, ale kolizja i trafienia w sim mają wymiar dorosłego, więc trafienie może wypaść nad głową; przy okazji: `fit` przycinany do 0,8 (torba Hiny ok. 8% za duża), niejednorodne skalowanie korzenia przekosi rekwizyty w dłoni (miotła Ume ok. 6%)
- Pakiet właściciela: packages/sim (wymiary postaci), packages/engine (renderer)

### G-519 Kratki ściekowe i krawężnik przy kostce T-243 na KP, 3 Maja i Kołłątaja
- Status: zgłoszone (8.11, kurator przeglądu #397)
- Ważność: S4 · Zasięg: 9 kratek usuniętych przez `grateAt` (odrzucenie „kerb” w `props-decals-street.ts`), m.in. (−113,9; −38,3), (−118,0; −53,9), (−132,2; −54,8), (−103,7; −80,5), (−97,7; −81,3), (−97,4; −75,0), (−103,4; −74,5), (−107,7; −112,3), (−110,5; −134,2); reguła przepuszczała gołą ziemię, a odrzuca kostkę `square`; między jezdnią a `square` nie rysuje się krawężnik, w rzeczywistości jest; poprawka: krawężnik i kratki przy obszarach-chodnikach (np. `footway=sidewalk` → `sidewalk`) albo `square` w regule; kontrola `grate-kerb-square` (baza ≥ 9; w mieście 182 odrzuceń „kerb”)
- Pakiet właściciela: tools/osm-import (props-decals-street), packages/engine (renderer: krawężniki)

### G-520 Jezdnia 3 Maja i róg KP/3 Maja/Kołłątaja przesunięte na wschód (T-244)
- Status: zgłoszone (8.11, kurator przeglądu #397)
- Ważność: S4 · Zasięg: x −122…−100, z −64…−13; na ortofoto zachodni krawężnik ok. 3–4 m dalej na zachód niż krawędź jezdni w grze (−113,8 przy z −40); w grze ten pas to chodnik i kostka T-243 (wcześniej goła ziemia), w rzeczywistości lewy pas ruchu i asfalt skrzyżowania; por. T-094
- Pakiet właściciela: tools/osm-import

### G-523 Dół 3,7 m w dziedzińcu pod w55897055 (krakowskie-0-1)
- Status: zgłoszone (8.11, opiekun mapy; do oceny kuratora: prawdziwy dół czy artefakt NMT)
- Klucze skanu: steps-band-hidden krakowskie-0-1 -200,125
- Ważność: S4 · Zasięg: teren spada z 0,6 do −3,5 m na ok. 25 × 15 m (x −175..−150, z −5..10), najgłębiej (−160; 5); czarny cokół ściany 3–4 m od dna (`pit-e`, `pit-f`, `pit-g`); `SHAPED_TERRAIN` bez `PADS`; to tu 4 krawędzie terenu > 20° (G-508); przy okazji: `steps-band-hidden` na krawędzi chunka (−200; 125), pasmo 3 × 0,2 m, niewidoczne dla gracza
- Pakiet właściciela: tools/osm-import (teren NMT)

### G-525 Objazd gracza przez auta ruchu nie zna ścian
- Status: zgłoszone (8.11, weryfikator #399; na rampie P−1 naprawiane w #399 runda 2)
- Ważność: S3 · Zasięg: `traffic-system.ts` (`MAX_ASIDE` 2,8 m) zjeżdża w bok bez sprawdzania brył; na rampie P−1 auto przejeżdżało przez ścianę; do sprawdzenia kabiny, fartuch P−1 i wąskie przejazdy w mieście
- Pakiet właściciela: packages/sim

### G-526 Lampa hali Alchemii oświetla przez strop ściany brył na dachu
- Status: zgłoszone (8.11, naprawiacz G-509)
- Ważność: S4 · Zasięg: światło punktowe food hallu w obrysie klipu oświetla od dołu ściany boczne brył na dachu (trawniki zielonego dachu ok. 860 punktów próbnych, domek klatki, kiosk windy); przeciek tego samego rodzaju co G-263; był przed G-509
- Pakiet właściciela: packages/engine (renderer: światła punktowe)

### G-527 Goła ziemia na podwórzach i przy gmachach Krakowskiego Przedmieścia wschód (krakowskie-1-1)
- Status: zgłoszone (8.11, opiekun mapy, komórka krakowskie-1-1; naprawa po G-521, bo te same pliki korekt)
- Ważność: S3 · Zasięg: 87 kwadratów 10 × 10 m `landuse-bare`, 1540 m² w 60 skupieniach (6159 próbek 0,5 m); największe: 397 m² (x 115..177; z 10..31) i 151 m² (119..191; 5..45) przy UM Collegium Maximum w67499318 (`amenity=university`), 291 m² (146..180; 100..141) i 113 m² (168..180; 109..131) za w232674406 i kamienicami, 145 m² (205..217; −20..7) i 48 m² (203..222; 8..18) przy garażach w67499326 i w67499315, 106 m² (20..42; 122..140) i 42 m² (20..29; 139..144) przy Collegium Medicum w232674395 i kościele w232674421, dziedziniec SP nr 24 przy w232674397 (ok. 136 m² w 4 skupieniach), zaplecze Radziwiłłowskiej 33 m² (147..166; 93..98); zrzuty `shots/opiekun-k11/coll-g.png`, `yard-s-g.png`; przyczyna jak G-513 i G-521 (OSM bez nawierzchni podwórek, dziedzińców uczelni i szkoły); ok. 94% powierzchni to 6 największych skupień; test przyjęcia jak `landuse-bare-krakowskie.test.ts`
- Pakiet właściciela: tools/osm-import (korekty)

### G-533 Auto rampy P−1 nie objeżdża gracza na dolnej połowie pasa w dół
- Status: zgłoszone (8.11, weryfikator #399)
- Ważność: S4 · Zasięg: `ownWayRoom` w `packages/sim/src/content/traffic-ramp.ts` bierze najmniejsze miejsce w oknie 14 m naprzód, a łuk u stopy rampy (miejsce 0) wchodzi w okno już od z ≈ 8; na pasie w dół przy z ≈ 8–22 auto IN stoi i trąbi, choć do wschodniej ściany są prawie 2 m; przykład: ziarno 1234, gracz (416,15; 12), 1,3 m od osi pasa, auto stoi 8 s i rusza po zejściu gracza; bezpieczne, ale zachowawcze; test `alchemia-ramp-pass` ma przypadki „down” tylko przy z 4–8
- Pakiet właściciela: packages/sim (ruch aut)

### G-546 Kurosawa nosi młodzieżową bluzę z kapturem zamiast garnituru
- Status: zgłoszone (8.11, weryfikator #404; czeka na plik z VRoid Studio, ADR-0076 decyzja 1 B)
- Ważność: S4 · Zasięg: `kurosawa.vrm` (HairSample_Male CC0) ma bluzę z kapturem w jasnych pasach i rękawach; ciemny odcień z `dress` i okulary łagodzą, ale człowiek Kagami wygląda młodziej, niż pasuje do postaci; przy okazji drobne z weryfikacji: tytuł testu w `model-kurosawa.test.ts` wymienia Kaito, a sprawdza tylko Base_Male; komentarz „in a dark suit” w `model-manifest.test.ts` nieaktualny; krój `M00_006` bez numeru wersji w `model-library.ts`
- Pakiet właściciela: packages/engine (renderer: modele), packages/app/public/models

### G-550 Nieudana asercja na teksturach w testach modeli kończy worker vitest brakiem pamięci
- Status: zgłoszone (8.11, budowniczy ADR-0076 etap 4a)
- Ważność: S4 · Zasięg: `toContain` na tablicy tekstur w `packages/engine/test/model-variants.test.ts` przy porażce wypisuje graf sceny i kończy się OOM w workerze (SIGABRT) zamiast czytelnego błędu; `model-kurosawa.test.ts` obchodzi to porównaniem wartości logicznych; poprawka: porównywać nazwy albo wartości logiczne
- Pakiet właściciela: packages/engine (testy)

### G-555 Import nie rysuje obszarów `highway=service` z `area=yes`
- Status: zgłoszone (8.11, kurator przeglądu #405)
- Ważność: S4 · Zasięg: `areaSurface` zwraca null dla `highway=service` + `area=yes`, więc asfalt tych obszarów nie powstaje; 4 obszary, ok. 2 970 m²: w232464419 (410 m²), w283151244 (1 567 m²), w294902807 (864 m²), w1022724910 (131 m², pętla podjazdu kliniki Radziwiłłowska 13); propozycja kontroli `highway-area-undrawn`, baza 4
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-565 Jezdnia Ruskiej przy Szkolnej i przy Targu na Ruskiej węższa od prawdziwej
- Status: zgłoszone (8.11, kurator przeglądu #408; T-249)
- Ważność: S4 · Zasięg: przy przystanku Szkolna (x 845–880, z 486–520) i przy sklepach obok Targu na Ruskiej (x 676–714, z 565–575) pas jezdni kończy się 2–3 m przed prawdziwym krawężnikiem; przy Szkolnej zewnętrzny asfaltowy pas ze strzałkami (ok. 2 m) leży pod kostką `zatoka-szkolna`; OSM w732251517 bez `lanes`, w213515733 `lanes=3`; na ortofoto ok. 20 m od krawężnika do krawężnika
- Pakiet właściciela: tools/osm-import (szerokość jezdni)

### G-566 Wcięcie Nadstawnej 4 to w grze otwarte podwórze, a w rzeczywistości niski dach
- Status: zgłoszone (8.11, kurator przeglądu #408; T-248)
- Ważność: S4 · Zasięg: obrys w73833921 (x 758–781, z 464–491) ma w OSM 9 m przerwy na zachód między (761; 464,9) a (758,1; 474); w grze dostępny dziedziniec wyłożony kostką, na ortofoto dach zamknięty skrzydłami budynku; zrzut `topo-408-shots/notch.png`
- Pakiet właściciela: tools/osm-import (korekty budynków)

### G-585 Na telefonie same pliki dawców ubrań przekraczają limit plików modeli
- Status: zgłoszone (8.11, budowniczy ADR-0076 etap 4b)
- Ważność: S4 · Zasięg: profil `low` ma limit 5 plików, a dawców jest 6 (ok. 260 MiB tekstur); limitu nie da się spełnić bez etapu 5 (tekstury tła 512 px) albo mniejszego zbioru dawców
- Pakiet właściciela: packages/engine (renderer: modele), tools (shrink_glb)

### G-590 Na telefonie plik obsady spoza dawców nie czeka 30 s i pobiera się przy każdym powrocie
- Status: zgłoszone (8.11, weryfikator #410; skutek G-585)
- Ważność: S4 (tylko profil Low wybrany ręcznie; domyślnie High także na telefonach, decyzja 1.11) · Zasięg: profil `low`: dawcy sami przekraczają limit 5 plików, więc `kurosawa.vrm` wypada od razu; 3 wyjścia i powroty co 2 s dały 4 pobrania (ok. 45 MiB tekstur na wczytanie); poprawka: limit liczony bez dawców albo w MiB
- Pakiet właściciela: packages/engine (renderer: modele)

### G-595 Cała flota zaparkowanych aut jest aktywna, gdy jej obrys zahacza o stożek widoku
- Status: częściowo naprawione: odcinanie floty po stożku scalone w #417 (12.11) (rynek-tpp 232/91 → 229/90); budżet #409 to przesłanianie za ścianami, nie stożek (diagnoza w zgłoszeniu błędna), decyzja użytkownika 11.11: wyjątek w ADR-0046 i przesłanianie w backlogu
- Ważność: S3 · Zasięg: zaparkowane auta są we wspólnej siatce floty z zasięgiem rysowania 240 m (`VEHICLE_LOD` w `vehicle-views.ts`); jedno nowe auto 170 m od kamery (Kapucyńska, (153,7; −147,9)) poszerza obrys siatki tak, że przecina stożek widoku sceny `reference`, i cała flota staje się aktywna, choć auta w kadrze nie ma: 193/82 → 196/83; poprawka: podział floty na komórki albo obrys liczony z aut w zasięgu, bez podnoszenia budżetu; blokuje #409
- Pakiet właściciela: packages/engine (renderer: pojazdy)

### G-630 Budynki LoD1 dopasowane luźno (IoU 0,5–0,7) zostają przy starej wysokości
- Status: zgłoszone (12.11, kurator przeglądu wysokości LoD1) ; osobny PR po heights
- Ważność: S4 · Zasięg: 25 budynków z różnicą > 3 m, np. Kowalska 5 (w66309797) 24,5 m wobec LoD1 14,8 m obok Kowalskiej 7 z 15,3 m (uskok 9 m), Kuratorium Oświaty (T-253); proponowana kontrola `lod1-loose-match` (baza 25)
- Pakiet właściciela: tools/osm-import
- 18.12: Biblioteka Pedagogiczna w55897083 13,3 m wobec NMPT 21,6 m (kontrola height-under-nmpt, G-1548); też G-1562.

### G-633 Klasztor Dominikanów: środek dachu 5 m nad LoD1
- Status: zgłoszone (12.11, kurator przeglądu wysokości LoD1)
- Klucze skanu: landmark-vs-lod1 stare-miasto-1-0 749,-104
- Ważność: S4 · Zasięg: środek dachu 30,9 m wobec 25,8 m w LoD1; poza zmianą heights, wynik sondy kuratora; przejście stare-miasto-1-0 (12.11): `landmark-vs-lod1` 1 w komórce to ten sam przypadek (30,9/25,8 m, IoU 0,90); po #459 bez zmian
- Pakiet właściciela: tools/osm-import, packages/engine (receptury landmarków)
- 15.11 przesiew po kluczach skanu: klucz landmark-vs-lod1 stare-miasto-1-0 749,-104 nadal w bazie; wpis aktualny.

### G-636 Bariera leżąca na ścianie budynku liczy się w skanie jako wycięta
- Status: zgłoszone (12.11, scalenie #418 z main; baza `barrier-parallel-cut` 14 → 15 opisana w commicie 529888c)
- Klucze skanu: barrier-parallel-cut podzamcze-0-1 539,517; barrier-parallel-cut krakowskie-2-0 387,-27; barrier-parallel-cut stare-miasto-0-1 558,100
- Ważność: S4 · Zasięg: mur oporowy w227679479 na Podzamczu (539; 517) biegnie po południowej ścianie garażu w444375263, który stoi w grze od G-556; `inBuilding` w `barrier-room.ts` słusznie go tnie, a kontrola liczy odcinek jako „cut”; poprawka: import pomija odcinek bariery leżący na ścianie budynku albo kontrola go nie liczy; po niej baza wraca do 14; (krakowskie-2-0): `barrier-parallel-cut` płot w173531574 (387; -27) 8 z 16 m; tnie go myjnia T-051 (scena celowa), nie ściana budynku; kontrola liczy go jak G-636.; stare-miasto-0-1 (12.11): `barrier-parallel-cut` mur w436266757 (558; 100), odcinek 2 z 5 m; ta sama klasa (niepotwierdzone, że leży na ścianie budynku).; 12.11 (kurator, przegląd paczki): mur w436266757 (555..561; 100) to inna przyczyna, nie ściana budynku: najbliższa ściana gry (r6477272) jest 7,2 m dalej. Odcinek tnie trasa wzdłuż muru (cięcia w `crowd-barriers.ts`), czyli przypadek, który kontrola ma łapać. Do rozstrzygnięcia przy naprawie: trasę odsunąć albo przyjąć cięcie jako celowe z wierszem T.
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-642 Testy AI teleportują gracza na y = 0 i zadają mu obrażenia od upadku
- Status: zgłoszone (12.11, naprawiacz G-625)
- Ważność: S4 · Zasięg: `teleportPlayer(sim, { x, y: 0, z })` na wysokim terenie daje 155–217 pkt w nogę w pierwszym kroku (wschód mapy); `barrier-ai.test.ts` (l. 34) robi to samo, dziś na niskim terenie; testy powinny brać `ground(x, z)` jak `barrier-detour.test.ts`, inaczej „gracz traci zdrowie” może przejść z niewłaściwego powodu
- Pakiet właściciela: packages/sim (testy)

### G-645 Po wczytaniu zapisu wszystkie pościgi `wide` przebudowują rastry w jednym kroku
- Status: zgłoszone (12.11, weryfikator #426)
- Ważność: S4 · Zasięg: pamięć `chases` (`steering.ts:660`) nie trafia do zapisu, a `chaseDetour` nie podlega limitowi `mayPlan`; pierwszy krok po wczytaniu buduje rastry `wide` wszystkich gangerów z `chase` naraz (54,7 ms na okno, przy kilku oknach N razy więcej); to samo przy zmianie `floor|reach`; determinizm bez zmian
- Pakiet właściciela: packages/sim (systems/ai)

### G-648 Budynek z relacji bierze użytek tylko z relacji, nie z obrysu
- Status: zgłoszone (12.11, kurator przeglądu G-600)
- Ważność: S4 · Zasięg: VIVO ma w grze `use` = residential, bo relacja ma `building=yes`, a obrys w376043568 (`building=retail`, `shop=mall`) jest pomijany; poprawka: `buildingUse` bierze też tagi obrysu (`role=outline`); kontrola `building-use-vs-outline` (co najmniej 1 trafienie)
- Pakiet właściciela: tools/osm-import

### G-649 Mur oporowy i chodnik przy Podwalu przesunięte o 1,8–3 m na północ
- Status: zgłoszone (12.11, kurator przeglądu G-613, T-259)
- Ważność: S3 · Zasięg: x 695–760: mur w67626198 i oś chodnika w56965511 z OSM leżą 1,8–3 m na północ od rzeczywistości; ściana oporowa w BDOT10k (`OT_BUUO_L`, przez (739,2; −178,6), (726,2; −184,5), (706,5; −191,2)) pokrywa się ze stopniem NMT, ortofoto ma kostkę od 1,8–2,4 m na południe od osi do ścian domów; trasa tłumu idzie przez to po skarpie (NMT 1,5–2 m nad chodnikiem, x 735: 182,7 wobec 180,6 m); poprawka: geometria muru i chodnika według BDOT10k; kontrola `barrier-vs-bdot` (mur oporowy OSM > 1,5 m od linii BDOT10k, baza ≥ 1)
- Pakiet właściciela: tools/osm-import

### G-650 Dwie alejki przy Radziwiłłowskiej bez tras tłumu po G-613
- Status: zgłoszone (odblokowane 12.11 po naprawie G-655 w #437); wcześniej: odblokowane (12.11: G-655 naprawiony w #437); wcześniej: zablokowane przez G-655 (12.11; kryterium ≥ 1 m od płotu niemożliwe bez osłabienia `walker-on-car-lane`: oś pasa ruchu Radziwiłłowskiej 2,8–3,7 m od płotu, bo jezdnia zachodzi na chodnik; kontrola alejek bez tras liczona dosłownie daje 17, przy 3 największych alejkach chunku 2)
- Ważność: S4 · Zasięg: po odsunięciu tras od płotów alejki przy w232805994 (x 45–80, z ok. 105, Pałac Lubomirskich, Plac Litewski 3) i w232805996 (x −63…−11, Plac Litewski 5) zostały bez przechodniów, w promieniu 30 m brak trasy; kryterium: trasa ≥ 1 m od płotu, a gdy pętla jest za wąska, jedna linia zamiast zniknięcia; kontrola `footway-alley-unwalked` (alejka powyżej `ALLEY_AREA` bez próbki trasy w 5 m, baza 2)
- Pakiet właściciela: packages/sim (tłum)

### G-652 `glitch-scan.test.ts` ma 2236 linii i rośnie
- Status: zgłoszone (12.11, weryfikator G-600)
- Ważność: S4 · Zasięg: `tools/glitch-scan/test/glitch-scan.test.ts` (wyjątek spoza reguły ESLint o 500 liniach, ADR-0031) dostaje kolejne kontrole przy każdej zmianie mapy; podział na pliki według rodzaju kontroli
- Pakiet właściciela: tools/glitch-scan

### G-653 Odcięty ganger na ulicy nie szuka drogi przez graf poziomów
- Status: zgłoszone (12.11, runda wydajności #426)
- Ważność: S4 · Zasięg: gdy ani okno `near`, ani `wide` nie prowadzi do celu, ganger na ulicy wraca na posterunek bez `routeAcrossLevels` (jak na main); droga kładką lub schodami nad barierą nie jest szukana; pytanie co krok kosztowało 2,7 s na test (4790 wywołań, `attach` liczy wzrok do wszystkich węzłów), więc jeśli ma wrócić, to rzadko (np. raz na cel w komórce 32 m) i z limitem na krok
- Pakiet właściciela: packages/sim (systems/ai)

### G-656 Alejka z donicami w krakowskie-1-1 zapada się w `unloop` i zostaje bez trasy
- Status: zgłoszone (12.11, naprawiacz G-650)
- Ważność: S4 · Zasięg: pas x 199…229, z 83…104 przy murach oporowych w1365971524/25/27/31: po G-613 `unloop` zjada pętlę z 180 do 69 próbek, reszta leży na ścianach i budynku, alejka bez przechodniów; rozwiązanie razem z G-650 (jedna linia zamiast zapadniętej pętli)
- Pakiet właściciela: packages/sim (tłum)

### G-661 Goły plac na północ od VIVO
- Status: zgłoszone (12.11, kurator przeglądu G-647; T-260)
- Ważność: S4 · Zasięg: Podzamcze, x 1101–1120, z 239,7–252, ok. 55 m² gołe od G-647 (wcześniej przykryte trawnikiem r11978659); ortofoto: jasna nawierzchnia placu; poprawka: kostka lub płyty do krawędzi garażu albo reguła gołej ziemi z ortofoto (ADR-0077 krok 1.1)
- Pakiet właściciela: tools/osm-import

### G-663 Drogi `segregated=yes` za wąskie
- Status: zgłoszone (12.11, kurator przeglądu G-647; T-262)
- Ważność: S4 · Zasięg: 62 drogi `highway=path` z `segregated=yes` (Podzamcze, Nabrzeże) mają pas 2 m (`PATHS.path`); np. w65351890 przy (1038; 305): kostka ok. 4 m i asfalt rowerowy ok. 2,4 m; poprawka: szerokość z `footway:width` + `cycleway:width` albo domyślnie ok. 2,5 + 2 m, dwie nawierzchnie; kontrola skanu `path-segregated-width`
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-666 Pamięć pościgu `chase` nie jest czyszczona, gdy cel przejdzie przez barierę
- Status: zgłoszone (12.11, naprawiacz G-644; także na main)
- Ważność: S4 · Zasięg: `chase` gangera (`ganger-walk.ts`) zostaje, dopóki cel jest w `CHASE_DRIFT` (8 m) od starego; gdy gracz przeskoczy płot w tym promieniu, ganger może dojść do starego celu i stać po złej stronie bariery
- Pakiet właściciela: packages/sim (systems/ai)

### G-668 Trawnik `T-246/trawnik-nadstawna-3` leży na dachu
- Status: zgłoszone (12.11, kurator przeglądu G-627)
- Ważność: S4 · Zasięg: Podzamcze, x 814–823, z 474–489, przy zachodniej ścianie w73833932 (5,6 m): na obu nalotach krawędź dachu ok. 2,5 m na zachód od obrysu OSM, zarośla przy x 812–818; najpierw sprawdzić obrys w73833932, potem przesunąć trawnik
- Pakiet właściciela: tools/osm-import

### G-669 `T-170/trawnik-pawilonow` sięga na kostkę z misami drzew
- Status: zgłoszone (12.11, kurator przeglądu G-627)
- Ważność: S4 · Zasięg: Podzamcze, x 840–870, z 361–369: południowe 3–4 m trawnika do ścieżki w227698420 to kostka z misami drzew; niski priorytet
- Pakiet właściciela: tools/osm-import

### G-673 `added-grass-off-green` liczy cały obrys trawnika, nie widoczną trawę
- Status: zgłoszone (12.11, kurator przeglądu G-667; opcjonalne)
- Ważność: S4 · Zasięg: ścieżki biegnące przez ręczny trawnik zaniżają jego zieleń, np. `T-245/trawnik-klinika` 53% całego obrysu, a 67% tam, gdzie gra pokazuje trawę (ścieżka w1011367932 i ciemny pas przy ścianie kliniki); poprawka: liczyć po górnej nawierzchni w grze; przy okazji odsunąć południową krawędź trawnika-kliniki o ok. 1 m od ściany
- Pakiet właściciela: tools/glitch-scan

### G-676 Uskok 6,2 m między dachem VIVO a dachem garażu
- Status: zgłoszone (12.11, kurator przeglądu G-662; niski priorytet)
- Ważność: S4 · Zasięg: VIVO r5601275 przy ukośnej ścianie NE (x 1106–1120, z 228–240): w grze dach VIVO 17,2 m (jedna wysokość LoD1 dla całej galerii), garaż 11 m; w rzeczywistości uskok < ok. 1 m (garaż jasny na całej szerokości na nalocie 2025-04, uskok 6 m dałby cień ok. 5,8 m; trawnik r11978659 ciągnie się po obu dachach, tarasowy dach „Tarasy Zamkowe”); przy cyplu NW krawędź garażu prawdopodobnie obniża się do ok. 7–8 m
- Pakiet właściciela: tools/osm-import

### G-679 Trzy pary identycznych kawałków nawierzchni placów na Krakowskim
- Status: zgłoszone (12.11, ADR-0078 etap 1)
- Ważność: S4 · Zasięg: tabele `krakowskie.generated.ts`: 3 pary identycznych obrysów placów w krakowskie-1-0, 0-1 i 1-1 (centroidy (56; −46), (−48; 43), (66; 33)), podwójne rysowanie i podwójne samoprzecięcia w `ground-ring-self-cross`; kandydat na kontrolę duplikatów nawierzchni
- Pakiet właściciela: tools/osm-import, tools/glitch-scan
- 15.11 przesiew po kluczach skanu: samoprzecięcia tych par zniknęły z ground-ring-self-cross (#559), ale skan nie liczy duplikatów obrysów, więc samo zdublowanie nie jest potwierdzone jako naprawione; do sprawdzenia kontrolą duplikatów.

### G-681 Linia środkowa Radziwiłłowskiej 0,2–1,5 m na południe od rzeczywistej
- Status: zgłoszone (12.11, kurator przeglądu #454; niski priorytet)
- Ważność: S4 · Zasięg: Krakowskie, x −88…−20, z ok. 113: w grze 113,0–113,6, w rzeczywistości ok. 113,7 (wschód) i 114,0–114,5 (zachód) według ortofoto 2025-04; linia idzie osią drogi z OSM przesuniętą przez `fitLanes`, nie osią malowania; mniej niż 1/3 pasa; odsyłacz G-655, G-675
- Pakiet właściciela: tools/osm-import

### G-682 Goły teren na nawierzchni wzdłuż Królewskiej
- Status: potwierdzone (12.11, kurator: ortofoto i 2 zrzuty; T-263); dodatkowo 12 próbek `kerb-fill-wide-estimated` (496..500; −202..−201) przy w40052496 (Królewska, `lanes=2`, bez `width`; korekta T-247 obejmuje tylko w66829063); udział ortofoto w pasie przy SE ścianie w66286377 to dach przechylony o 4–5 m, a nie nawierzchnia
- Klucze skanu: landuse-bare stare-miasto-0-0 470,-200; landuse-bare stare-miasto-0-0 520,-150
- Ważność: S3 · Zasięg: pas ukośny od ok. (478; −195) do (525; −145) i (505..525; −195..−215), 29 kwadratów, 2576 próbek `landuse-bare` (ok. 644 m²); nakładka ortofoto: 340 m² jasna nawierzchnia, 257 m² asfalt, 35 m² zieleń; pasy między jezdnią a chodnikami przy krzywiźnie Królewskiej i placu; kandydat do kroku 1.1 ADR-0077 (goła ziemia z ortofoto, w toku)
- Pakiet właściciela: tools/osm-import

### G-683 Wylot bramy poza osią frontu: Brama Krakowska i Wieża Trynitarska
- Status: potwierdzone dla (463; −94) (12.11, kurator; zrzut `sm00-krakowska-zach`; OSM −0,74 m, gra −1,80 m); poprawka: oś przejazdu łamana jak w OSM (w491869410 i w66264116, po ok. 21°) albo wylot w środku frontu przedbramia; Trynitarska liczona względem obrysu OSM, który LoD2 przesuwa o ok. 4 m (T-264), do potwierdzenia zdjęciem
- Klucze skanu: gate-mouth-off-axis stare-miasto-0-0 463,-94 (Trynitarska (587; −140) i (588; −154) zeszły z bazy 24.11)
- Wieża Trynitarska naprawiona (24.11, gałąź `feat/wieza-trynitarska`, etap K4 Archikatedry, T-353): obrys wieży 4,9 m na zachód jak w LoD2 i NMPT, przejazd Gruella w osi; zostaje Brama Krakowska (463; −94)
- Ważność: S4 · Zasięg: `gate-mouth-off-axis` = 1 (od 24.11, K4): (463; −94) −1,80 m od środka frontu 7,47 m; wcześniej także Trynitarska (587; −140) −0,81 m z 5,90 m i (588; −154) −4,44 m z 15,84 m; G-136 (Brama Grodzka) zapowiadał pomiar Krakowskiej; najpierw pomiar z OSM i ortofoto
- Pakiet właściciela: packages/sim (`GATE_PASSAGES`), tools/glitch-scan
- Po E4 (#1096, 28.11) klucze skanu tego wpisu zniknęły z bazy main (g-sieve): do sprawdzenia przez kuratora, czy naprawione, czy tylko przesunięte.
- 29.11: wcześniejszy dopisek „klucze zniknęły” wynikał z błędu g-sieve (#1149); 463,-94 jest nadal w bazie gate-mouth-off-axis.

### G-687 `startOf` wybiera komórkę za cienkim płotem
- Status: zgłoszone (12.11, naprawiacz G-643; także na main)
- Ważność: S4 · Zasięg: szukanie komórki startowej w promieniu 2 (`steering.ts`) bierze komórkę po drugiej stronie płotu; ganger przy płocie podwórka (114,7; 85,3) dostaje drogę „przez” płot
- Pakiet właściciela: packages/sim (systems/ai)

### G-688 Pierwszy krok pościgów i pierwszy krok po wczytaniu budują wszystko naraz
- Status: zgłoszone (12.11, naprawiacz G-643; także na main)
- Ważność: S3 · Zasięg: pierwszy krok pościgu buduje rastry near wszystkich celów naraz (133–187 ms przy 18 pościgach); pierwszy krok po wczytaniu buduje wszystkie trzymane drogi wide od razu (do 1,6 mln komórek); poprawka: ta sama kolejka z budżetem co w G-643 (#455); powiązane z G-645
- Pakiet właściciela: packages/sim (systems/ai)

### G-690 Siedem linii barier z OSM nieobecnych w grze; bramy 4 → 2 w stare-miasto-0-0
- Status: zgłoszone (12.11, naprawiacz G-685; do triage)
- Ważność: S4 · Zasięg: poprawiony raport `tools/orto --all`: w783241007 (płot, 202 m i 93 m w dwóch komórkach), w295849311 (mur, 114 m), w296752323, w292125943, w296750495, w1395539925, w618560965 nie mają barier w danych gry; w stare-miasto-0-0 mapa ma 4 punkty `gate`, gra 2; możliwy glitch importera (#418) albo celowe pominięcie; krakowskie-2-1 (12.11): raport komórki: nierysowana linia bariery w783241007 (płot 202 m); bez nowych id.; stare-miasto-0-1 (12.11): raport komórki: nierysowany płot w783241007, 92,8 m (część w tej komórce); bez nowych id.
- Pakiet właściciela: tools/osm-import
- 14.11 audyt ADR-0077, świeże OSM: 9 linii w mapie bez bariery w grze (453 m): 7 z opisu, płot w233257785 (26 m, x ≈ −204, z ≈ −47) i toll_booth w1002731074 (wartownia); 14 z 80 węzłów gate bez otworu w grze

### G-692 Budynek z domyślną wysokością 13,2 m przy kalenicy LoD2 6 m (w67504382)
- Status: zgłoszone (12.11, autor G-639)
- Ważność: S4 · Zasięg: w67504382: wysokość domyślna 13,2 m, LoD2 przy IoU 1,00 daje kalenicę 6 m, LoD1 niedopasowany; żadna kontrola tego nie łapie; propozycja: kontrola wysokości domyślnej wobec LoD2, gdy LoD1 brak
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-693 Lublinianka płaska na 19 m przy okapie LoD2 17,1 m
- Status: zgłoszone (12.11, autor G-639)
- Ważność: S4 · Zasięg: dach głównej bryły w LoD2 ma równo 4,0 m, a reguła dachów z LoD2 (#G-639) bierze dach > 4 m; do decyzji próg ≥ 4 m albo wyjątek
- Pakiet właściciela: tools/osm-import

### G-695 Okap od ulicy z najniższej połaci powłoki LoD2
- Status: zgłoszone (12.11, kurator przeglądu #459)
- Ważność: S3 · Zasięg: reguła dachów z LoD2 (#459) bierze okap jako najniższy punkt powłoki głównej bryły, więc fasada od ulicy wychodzi za nisko: Złota 3 −4,1 m, Lubartowska 23 w66309793 −3,6 m, Rybna 6 w66293219 −2,7 m, Centrum Kultury −1,5 m (skrzydła 12,7 do 15,6 m, środkowy trakt do 18,4 m); poprawka: okap od strony ulicy z `addr:street` (azymut ±50°) albo per część; kontrola `lod2-street-eaves` (baza 3)
- Pakiet właściciela: tools/osm-import, tools/gugik, tools/glitch-scan

### G-696 Dachy LoD2: mansarda jako czterospadowy, pałace z kondygnacjami kamienic, Narutowicza 4 jednym obrysem
- Status: zgłoszone (12.11, kurator przeglądu #459; niski priorytet)
- Ważność: S4 · Zasięg: Pałac Parysów w66330695 ma w LoD2 mansardę (połacie 60° do 15,6 m, 16° do 18,2 m), w grze czterospadowy (`roofType` 1130); pałace bez `building:levels` (Czartoryskich, Parysów, Potockich) dostają kondygnacje po 2,7–3,3 m zamiast 2 wysokich; Narutowicza 4 (WBP): zabytkowe skrzydło od ulicy płasko na 14 m, w rzeczywistości okap ok. 8,5 m i kalenica 12,4 m (jeden obrys OSM, do podziału na części)
- Pakiet właściciela: tools/osm-import

### G-698 Kuria Metropolitalna płasko na 13,1 m: LoD2 dzieli ją na dwa budynki
- Status: zgłoszone (12.11, autor G-639)
- Ważność: S4 · Zasięg: w66293168: LoD2 ma dwa budynki o IoU 0,45 i 0,50 z obrysem OSM, więc reguła dachów z LoD2 (#459, dopasowanie 1:1, IoU ≥ 0,7) jej nie obejmuje; LoD1 2024 ma ją w całości (IoU 0,91), płasko 13,1 m przy LoD2 10,8–15,5 m; poprawka: dopasowanie wielu budynków LoD2 do jednego obrysu (części)
- Pakiet właściciela: tools/osm-import, tools/gugik

### G-699 Podjazd i taras przy Zamku węższe niż w Lublinie: goły teren między pasem drogi a licem (T-265)
- Status: zgłoszone (12.11, kurator, przegląd podzamcze-1-0)
- Ważność: S4 · Zasięg: Podzamcze, Zamek w48500136. Od północy (844..920; 262..273) ok. 382 m² gołego terenu między pasem 4 m drogi w66258158 a licem, a na ortofoto asfaltowy podjazd ok. 10 m z parkowaniem. Od południa (830..920; 202..209) ok. 130 m² przy licu i taras (882..900; 193..200) ok. 89 m², na ortofoto kostka. Zrzuty `pz10d-pn-podjazd`, `pz10d-pd-taras`; podzamcze-2-0 (12.11): `landuse-bare` 865 próbek w x 920..930 (z 160..370) tuż za granicą komórki podzamcze-1-0; niepotwierdzone, że to ciąg pasów przy Zamku z wpisu.; 12.11 (kurator, przegląd paczki): pas (920..975; 183..263) w podzamcze-2-0 jest ciągiem wpisu. Droga w66258158 okrąża wschodni koniec Zamku przy Kaplicy Trójcy, a goły teren między jezdnią a licem i kaplicą przechodzi przez x = 920 bez przerwy (wycinek `topo-paczka/crop/pz20w.png`). Do poprawy przedpola (920..960; 227..262) i (944..959; 195..229), twarde 70% i 97%. Zieleń zbocza na wschód od drogi to T-117 i zostaje. Test przyjęcia uzupełnić o `landuse-bare` w (920..975; 183..263) bez próbek zieleni ortofoto < 100.” Z T-274 i G-713 usunąć zastrzeżenie „niepotwierdzone, że ciąg
- Pakiet właściciela: tools/osm-import (`ADDED_AREAS` albo korekta `width`)
- Test przyjęcia: `landuse-bare` w (844..920; 255..273) 1527 → mniej niż 100, w (830..920; 202..212) i na tarasie 873 → mniej niż 100; zbocze z trawą bez nawierzchni
- 16.11 (G-874): pas 2,6-3 m odsłonięty spod skrzydła pn. (x 904-942, z 253-262) dochodzi do gołego podjazdu: landuse-bare podzamcze-1-0 910,250; bare-on-cover podzamcze-2-0 930,250

### G-700 Ganger w `seek` podchodzi do bariery na 0,4 m
- Status: zgłoszone (12.11, z weryfikacji #461)
- Ważność: S4 · Zasięg: czujnik `FEELER` z #461 to linia ze środka ciała bez promienia 0,38 m, więc przy ruchu prawie równoległym do bariery ganger dochodzi do 0,38 m (cienki płot 114.7,85.3, strona -1, g11) i 0,41 m (mur 214,-28); na 503bff0 2,3–2,6 m; wydostaje się, na końcu przebiegu ponad 2 m; poprawka: czujnik jako kapsuła z promieniem ciała (dwie równoległe linie)
- Pakiet właściciela: packages/sim (systems/ai)

### G-701 Przy cienkim płocie i murze ganger dalej stoi, czekając na plan
- Status: zgłoszone (12.11, z weryfikacji #461)
- Ważność: S4 · Zasięg: płot 114.7,85.3 (n12, strona +1) i mur 214,-28 (strona -1): postój 245 i 103 kroki, jak przed #461, bo `FEELER` jest zablokowany z obu stron; reszta G-694; poprawka: przy obu stronach zablokowanych krok wzdłuż bariery albo pierwszeństwo w kolejce
- Pakiet właściciela: packages/sim (systems/ai)

### G-702 Wczytanie przy zaalarmowanym tłumie za płotem rozjeżdża się po ok. 95 krokach
- Status: zgłoszone (12.11, z weryfikacji #461; tak samo na 503bff0)
- Ważność: S4 · Zasięg: tłum 18 zaalarmowany, gracz 6 m za płotem 2359, zapis w trakcie czekania na plan; od kroku ok. 95 pozycje odbiegają od ciągłej gry, do 1,9 m po 300 krokach; powiązane z G-645 (pamięć `chases` poza zapisem)
- Pakiet właściciela: packages/sim (systems/ai), packages/persistence

### G-706 Normalne nawierzchni przyciętej brzegiem mapy czytają teren 0 za brzegiem
- Status: zgłoszone (12.11, z naprawy G-703)
- Ważność: S4 · Zasięg: `groundNormal` drape'a próbkuje ±0,75 m, więc przy brzegu mapy każda nawierzchnia przycięta brzegiem (nie tylko schody) dostaje normalną liczoną z terenem 0 za brzegiem; skutek: złe cieniowanie pasa przy brzegu (nie zmierzone); G-703 (#463) poprawia to tylko dla schodów (`onItsSide` w `steps-plan.ts`); do tego stopnie pasa przyciętego skośnie rysują się na pełnym prostokącie, ok. 1 m za brzegiem, na poprawnej wysokości
- Pakiet właściciela: packages/engine/src/renderer/mapcity (drape)

### G-722 Pamięć wygenerowanego miasta w CI nie trafia
- Status: zgłoszone (12.11, z naprawy G-719 i G-720)
- Ważność: S4 · Zasięg: tylko `venues.test.ts` (przez `test/city.ts`) korzysta z pamięci miasta (ADR-0046); CI nie zachowuje `node_modules/.cache`, a klucz obejmuje całe `packages/{core,sim,engine}/src`, więc nie trafiłby nawet przy zachowaniu; `generatedCity()` woła `generate` bez lod1/lod2, więc test liczy inne miasto niż tabele. Po G-719 test ma zapas (ok. 9 s w CI przy limicie 20 s); do zrobienia przy następnym spowolnieniu importu: węższy klucz i `actions/cache`
- Pakiet właściciela: tools/osm-import (test/city.ts), .github

### G-723 Klasa: ruch aut odłożony (decyzja użytkownika 31.10, „samochody na później”)
- Status: zgłoszone, klasa (12.11, porządki rejestru: 11 wpisów scalonych, pełne opisy w archiwum)
- Ważność: S3 (najwyższa w klasie) · Zasięg: ruch aut i pasy jezdni (zawrotki, ślepe końce, szerokość, dziury, pochylenie aut, hash ruchu)
- Członkowie (pełne opisy w `docs/glitches-archiwum.md`):
  - G-003 (S4) Zawrót na Alei Tysiąclecia zahacza o skraj chodnika przed targiem — lokalny
  - G-022 (S3) Pas aut kończy się przed krótkim łańcuchem tej samej jezdni, który nie dostaje pasa — lokalny (6 miejsc, 8 ślepych końców)
  - G-024 (S3) Jednokierunkowe pasy kończą się przed ulicą dla dostaw (Lubartowska, Kowalska, Świętoduska) — lokalny (6 końców)
  - G-025 (S3) Istniejące zawrotki na Alei Tysiąclecia wychodzą poza nawierzchnię — lokalny, trasa główna
  - G-037 (S3) Pas Andersy kończy się na pasach Mełgiewskiej: auta czekają na siebie
  - G-074 (S3) Ślepe końce pasów po poszerzeniu Krakowskiego (Peowiaków, Kapucyńska, Dolna Panny Marii) — 3 skrzyżowania
  - G-083 (S3) Drogi dla aut bez nazwy i łącznice bez pasów ruchu — 7 dróg bez nazwy + 3 łącznice, ok. 550 m
  - G-092 (S3) Ulice ok. 3–4 m z dwoma pasami: auto zachodzi na chodnik — wąskie ulice dwukierunkowe (po G-082 m.in. Staszica miejscami, Łęczyńska#120)
  - G-093 (S4) Dziura w nawierzchni jezdni Narutowicza — lokalny
  - G-133 (S4) Pojazdy na stromych ulicach bez pochylenia: dolny koniec odstaje od bruku — 8 pojazdów odstaje ponad 0,2 m, najgorzej dostawczak (544.7, 167.7) o 0,44 m
  - G-524 (S4) Złoty hash nie obejmuje ruchu aut — `determinism.test.ts` liczy hash z `snapshot` (zapis), a pojazdów w zapisie nie ma
- Pakiet właściciela: packages/sim (traffic), tools/osm-import (drogi)
- 5.12 (przegląd kuratora #1406): przyczyna G-024 to reguła useOf dla dzielnicy kanal, która obejmuje prostokąt chunków, a nie mury (wiersz T z tego przeglądu). Poza końcami z G-024 auta zawracają też na Królewskiej (460,0; −154,7), Kowalskiej (669,2; 160,0), Furmańskiej (625,6; 160,0) i Podwalu (751,4; 160,0). Poprawka jako reguła dla całego miasta: useOf z OLD_TOWN_RING zamiast district

### G-724 Klasa: luki kontroli i testów skanu
- Status: zgłoszone, klasa (12.11, porządki rejestru: 8 wpisów scalonych, pełne opisy w archiwum)
- Ważność: S4 (najwyższa w klasie) · Zasięg: kontrola albo test skanu czegoś nie widzi lub jest za wolny; gra bez skutku, ryzyko przeoczenia przyszłych glitchy
- Członkowie (pełne opisy w `docs/glitches-archiwum.md`):
  - G-146 (S4) `onPassageAxes` i skan przejazdów: słabe przy trasie równoległej do osi
  - G-153 (S4) Skan `furniture-overlap` pomija słupki — np. stojak (-137.1, -52.2) z bryłą na słupku (-137.9, -53.1)
  - G-176 (S4) Skan aut przy krawężniku luźniejszy niż generator — `parked-car-multilane-kerb` zwalnia auto w każdym `amenity=parking`, także podziemnym i dachowym, a generator tylko w naziemnych
  - G-223 (S4) Test skanu `market-piece-on-crowd-lane` przekracza 20 s przy load ponad 20 — `tools/glitch-scan`, kontrola `market-piece-on-crowd-lane`
  - G-346 (S4) Kontrola `deck-slot` nie widzi pomostu powyżej zasięgu stopy — `deck-slot` porównuje z `groundY`, a postać stoi na ziemi z `reach` = stopa + `STEP_HEIGHT`
  - G-370 (S4) Skan `metro-shaft-open` nie sprawdza ścian pawilonu powyżej ulicy (szkło nad cokołem) — wszystkie wejścia metra
  - G-657 (S4) Skan `walker-on-car-lane` sprawdza tylko wierzchołki tras — `tools/glitch-scan/test/glitch-scan.test.ts:606–608` bierze `l.points` zamiast próbek co metr, więc długi odcinek trasy blisko pasa ruchu mo
  - G-691 (S4) Zapadka bazy skanu przepuszcza zawyżoną bazę po scaleniu z innej podstawy — `glitch-scan.test.ts` sprawdza tylko „znaleziono ≤ baza”
- Pakiet właściciela: tools/glitch-scan

### G-725 Klasa: reguły importu bez skutku dziś (uśpione)
- Status: zgłoszone, klasa (12.11, porządki rejestru: 2 wpisów scalonych, pełne opisy w archiwum)
- Ważność: S4 (najwyższa w klasie) · Zasięg: reguła importu ma lukę, która dziś nie zmienia miasta; wróci przy poszerzaniu mapy albo nowych danych
- Członkowie (pełne opisy w `docs/glitches-archiwum.md`):
  - G-222 (S4) Reguła wieży z OSM: krawędzie (bok wieży, maszty, wieże różnej wysokości) — `tools/osm-import/src/building-towers.ts:59` mierzy od wierzchołków wieży do ścian kościoła (wieża bokiem bliżej niż 10 m zostanie pominięta
  - G-225 (S4) Reguła drogi pod ziemią (G-197) zdejmuje też nawierzchnię nad tunelem i przejazdy bramne — `tools/osm-import/src/props-doors.ts:234`: odcinek ulicy z chunków pokrywający się w rzucie z drogą pod ziemią przestaje być ulicą
- Pakiet właściciela: tools/osm-import

### G-726 Klasa: goły teren komórek (podwórza, przedpola, szczeliny; ADR-0077)
- Status: zgłoszone, klasa (12.11, porządki rejestru: 12 wpisów scalonych, pełne opisy w archiwum)
- Ważność: S3 (najwyższa w klasie) · Zasięg: ziemia bez nawierzchni tam, gdzie ortofoto ma kostkę lub asfalt; jedna reguła ważności z przeglądu paczki 12.11 (S3 przy ≥ ok. 1000 m² twardej, inaczej S4); poprawka regułami ADR-0077 (krok 1.1 i dalsze), nie ręcznymi obszarami
- Członkowie (pełne opisy w `docs/glitches-archiwum.md`):
  - G-704 (S3) Podwórza Starego Miasta przy Archikatedrze, Dominikanach, Farze i Podwalu to goła ziemia (T-266, T-268) — stare-miasto-1-0, 7 podwórzy, ok. 2500 m² gołego terenu, w tym 1960 m² twardej nawierzchni na ortofoto: (627..666
  - G-705 (S3) Goły teren przy gmachach i sklepach Krakowskiego (krakowskie-1-0): Pedet, Teatr Osterwy, Urszulanki, Narutowic — krakowskie-1-0, `landuse-bare` 6144 próbki (1536 m²), z czego ok. 1300 m² do poprawy. Pedet w67508935 (108..142
  - G-709 (S3) Goły teren w krakowskie-2-0: podwórza, przedpola Dolnej Panny Marii i deptaka, szczeliny przy jezdni i dwa bud — krakowskie-2-0, goły teren 16083 m²: podwórza 14 / 4655 m² (twarde 80%), przedpola 15 / 7101 m² (twarde 88%), szczeliny przy jezdni > 3 m 11
  - G-710 (S3) Goły teren w krakowskie-2-1: przedpola przy fasadach i szczeliny przy jezdni (T-271) — krakowskie-2-1, goły teren 10063 m²: przedpola 13 / 5222 m² (twarde 70%), szczeliny przy jezdni > 3 m 2 / 2780 m² (twarde 66%), podwórza 1 /
  - G-711 (S3) Goły teren w stare-miasto-0-1: podwórza i przedpola przy Rybnej, Lubartowskiej i Kowalskiej (T-272) — stare-miasto-0-1, goły teren 6600 m²: podwórza 7 / 4223 m² (twarde 100%), przedpola 4 / 1344 m² (twarde 100%), szczeliny, obrys LoD2 i inne
  - G-712 (S3) Goły teren w podzamcze-0-0: podwórza, przedpola i szczeliny przy Kowalskiej, Furmańskiej i Alei Tysiąclecia (T — podzamcze-0-0, goły teren 10945 m²: podwórza 10 / 5958 m² (twarde 89%), przedpola 10 / 1620 m² (twarde 79%), szczeliny przy jezdni > 3 m 2 /
  - G-713 (S3) Goły teren w podzamcze-2-0: przedpola i szczeliny przy wschodnim Wzgórzu Zamkowym, Alei Tysiąclecia i VIVO (T- — podzamcze-2-0, goły teren 7147 m²: przedpola 5 / 1263 m² (twarde 77%), szczeliny przy jezdni > 3 m 16 / 2941 m² (twarde 73%), inne 5 / 1166
  - G-714 (S3) Goły teren w podzamcze-2-1: przedpola i szczeliny przy Ruskiej, Podzamczu i Cerkiewnej (T-275) — podzamcze-2-1, goły teren 9543 m²: przedpola 7 / 5009 m² (twarde 39%), szczeliny przy jezdni > 3 m 16 / 1624 m² (twarde 85%), inne 4 / 569 m
  - G-715 (S4) Goły teren w nabrzeze-0-0: szczeliny przy jezdni Mełgiewskiej i bulwaru (T-276) — nabrzeze-0-0, szczeliny przy jezdni > 3 m 3 / 526 m² (twarde 77%)
  - G-716 (S4) Goły teren w nabrzeze-0-1: przedpole DPS "Kalina" i szczeliny przy jezdniach Andersa, Towarowej i Kalinowszczy — nabrzeze-0-1, goły teren 6567 m²: przedpola 2 / 1725 m² (twarde 23%), szczeliny przy jezdni > 3 m 8 / 749 m² (twarde 48%), inne 7 / 908 m²,
  - G-717 (S3) Goły teren w nabrzeze-1-0: przedpola przy fasadach i szczeliny przy jezdniach Łęczyńskiej i Mełgiewskiej (T-27 — nabrzeze-1-0, goły teren 10164 m²: przedpola 9 / 5935 m² (twarde 15%), szczeliny przy jezdni > 3 m 10 / 1958 m² (twarde 65%), inne 2 / 263 m
  - G-718 (S3) Goły teren w nabrzeze-1-1: przedpole przy fasadach i szczeliny przy jezdni Turystycznej (T-279) — nabrzeze-1-1, goły teren 6779 m²: przedpole 1 / 3104 m² (twarde 44%), szczeliny przy jezdni > 3 m 6 / 1913 m² (twarde 60%), inne 1 / 113 m²
- Pakiet właściciela: tools/osm-import (ADR-0077)
- 13.11 krok 1.2 ADR-0077 (gałąź ccr-ec2c4269-ilh8k8-adr77-kerb): szczeliny przy jezdni kładzione z ortofoto, kerb-gap-bare -54%, kerb-strip-bare -64%; zostaje asfalt przy jezdni (etap asfaltu)
- Krok 1.2 ADR-0077 w main (#510, 13.11).
- 13.11 audyt luk SM: SM goły teren 19 218 m², podwórza i przedpola 48 składowych / 12 670 m², goły asfalt 9 720 m². Przyczyna w bare-cover.ts: dropLoose odrzuca regiony o średniej szerokości < FILL.looseWidth 6 m (podwórza 2,2-4,3 m), klasa asfalt niekładziona; landuse-bare ich nie liczy. Proponowana kontrola yard-bare. Kolejność: po G-771.

### G-727 Klasa: odłożone do poszerzania mapy
- Status: zgłoszone, klasa (12.11, porządki rejestru: 2 wpisów scalonych, pełne opisy w archiwum)
- Ważność: S3 (najwyższa w klasie) · Zasięg: sprawy za obecnym brzegiem mapy albo wymagające danych spoza obecnych komórek (decyzja użytkownika 8.11)
- Członkowie (pełne opisy w `docs/glitches-archiwum.md`):
  - G-096 (S3) Narożnik Starego Miasta za brzegiem z = −240 (Pałac Ordynacki, Kuria) — lokalny, 7 budynków, 2 zabytki
  - G-680 (S4) Probostwo 11: przejazd bramowy bez tagu w OSM — w444375185 × w252541795 (`service=driveway`, 12 m w budynku, bez `tunnel`), (468
- Pakiet właściciela: tools/osm-import

### G-728 Klasa: szerokość jezdni i styk jezdnia–chodnik (krawężniki, szczeliny, wypełnienia)
- Status: zgłoszone, klasa (12.11, porządki rejestru: 9 wpisów scalonych, pełne opisy w archiwum)
- Klucze skanu: sidewalk-under-carriageway stare-miasto-1-0 750,-180; sidewalk-under-carriageway stare-miasto-1-0 690,-210; kerb-gap-bare stare-miasto-1-0 610,-220; kerb-strip-bare stare-miasto-1-0 610,-220; kerb-gap-bare stare-miasto-0-0 530,-180
- Ważność: S3 (najwyższa w klasie) · Zasięg: jezdnia z domyślnej szerokości albo dopasowana do chodnika tylko z jednej strony wchodzi pod chodnik lub zostawia szczelinę; kontrole `sidewalk-under-carriageway`, `footway-on-carriageway`, `kerb-gap-bare`, `kerb-strip-bare`, `kerb-fill-wide-estimated`; przegląd 12.11: footway bez `footway=sidewalk` nie wchodzi do `fitToKerb` (Peowiaków). Poprawka regułą dla całego miasta, nie po jednej ulicy
- Członkowie (pełne opisy w `docs/glitches-archiwum.md`):
  - G-082 (S4) Domyślna szerokość jezdni wycina zmapowane chodniki
  - G-112 (S3) Szerokość jezdni z chodnika przy skrzyżowaniu zwęża całą ulicę — Łęczyńska w85717509, Montażowa w40052079, 566 m
  - G-113 (S3) Dwukierunkowa jezdnia zwężana symetrycznie od chodnika z jednej strony — Podwale w40052391 3,6 m, Staszica w1150131461 4,4 m, w232805965 4,7 m (po G-111 także Łęczyńska i Montażowa, jeśli zostaną dopasowane)
  - G-192 (S4) Uproszczona oś chodnika: auta kilka cm w zmapowanej szerokości — `simplifyLine` 0,5 m w imporcie przesuwa oś chodnika do ok. 0,09 m
  - G-451 (S4) Klin gołego terenu między chodnikiem a jezdnią Kościuszki (T-222) — zachodni krawężnik x 9–17, z −142…−189, ok. 13 m²
  - G-471 (S4) Szczelina przy południowym krawężniku Peowiaków (T-228) — x −44…57, 1134 próbki
  - G-635 (S4) Trzy próbki `kerb-fill-wide-estimated` przy nowych skrawkach chodnika na Podzamczu — (879,5
  - G-671 (S4) Próg 0,5 m² w `chunkGround` gubi małe wycinki wypełnień krawężnikowych na granicach chunków — `tools/osm-import/src/ground.ts` `chunkGround`: wycinki pasm `holed` (wypełnienia chodnika przy krawężniku) poniżej 0,5 m² w chunku są odrzu
  - G-674 (S4) Północny krawężnik Radziwiłłowskiej przy Placu Litewskim przed trawnikiem OSM — w914787972 i w331453920, x −87…−40: goły pas 1–2,8 m między północną krawędzią asfaltu (z 119,1–119,7) a trawnikiem w1011367949
- Pakiet właściciela: tools/osm-import (ground, `fitToKerb`, `kerbFills`)
- 13.11 przegląd ADR-0078 etap 2 (G-744): Podwale w179264852 +7 próbek sidewalk-under-carriageway (750,-180; 690,-210) przyjęte przez GLITCH_BASELINE=accept; przyczyna jak G-082/G-113, goły pas przy elewacji 755..758 do poprawy razem z nimi (T-046).
- 13.11 audyt luk SM: kerb-gap-bare 1 358 próbek (Podwale płd. 307, Królewska 299, Kowalska-Lubartowska 569), kerb-fill-wide-estimated 775, sidewalk-under-carriageway 52, footway-on-carriageway 65; przypisanie ADR-0080 PR 7, szerokości PR 10 po G-771.
- 13.11 G-771: pokrycie SM bez pustych nalotów dodało 92 próbki kerb-gap-bare (szczeliny 0,07-0,2 m przy z -178, x 500..540) i klucze 470,70; 610,-220 Podwale; przyjęte accept
- 14.11 G-771: kerb-strip-bare SM-1-0 610,-220 (Podwale w40052391 610,-213, 3,1 m gołego asfaltu do nowego trawnika) i kerb-gap-bare SM-0-0 530,-180 (szczelina 0,15 m) przyjęte accept
- 20.11 (przesiew): klucz kerb-gap-bare stare-miasto-1-0 610,-220 zniknął z bazy (#597 albo wcześniej); zostają 4 z 5.
- 29.11 (g-sieve po #1149): z bazy kerb-gap-bare zniknęły stare-miasto-1-0 610,-220 i stare-miasto-0-0 530,-180; zostają 3 z 5.

### G-729 Szyld Neon Koi wchodzi na szyld BANK POWSZEDNI
- Status: odłożone za priorytet mapowania i refaktoru (decyzja użytkownika 12.11: „póki co trzymaj obecne priorytety”); zgłoszone (12.11, zgłoszenie użytkownika; przyczyna do potwierdzenia)
- Ważność: S3 (widoczne w głównym miejscu gry, deptak przy klinice, kadr sceny `reference`) · Zasięg: szyld baru Neon Koi i szyld lokalu BANK POWSZEDNI na sąsiednim budynku w66330644 (313,9; −102,1), Krakowskie Przedmieście. Hipoteza: #459 (dachy z LoD2, G-639) podniósł okap w66330644 z 11,5 m (domyślne) na 12,7 m i w opisie PR-a „szyld i górny rząd okien idą w górę”, więc szyld banku wjechał w szyld Neon Koi; do potwierdzenia zrzutem przed/po #459
- Pakiet właściciela: tools/osm-import (szyldy lokali, `venue-names.ts`, rozstawienie szyldów na fasadzie) albo packages/engine (szyldy NPR), zależnie od przyczyny
- Test przyjęcia: kontrola skanu nakładania szyldów sąsiednich fasad (nowy rodzaj, np. `sign-overlap`, baza policzona na main) w tym miejscu 0; zrzut dzienny i nocny z deptaka przed Neon Koi bez nakładania

### G-730 Rekwizyty przed Trybunałem Koronnym stoją w wejściu do budynku
- Status: odłożone po mapowaniu (12.11, zgłoszenie użytkownika; pozycja „Ogródki Rynku przy lokalach” w backlogu)
- Ważność: S3 (zablokowane albo zasłonięte wejście zabytku w środku Rynku) · Zasięg: Rynek, Trybunał Koronny; rekwizyty (stoliki, parasole albo inne meble) postawione na wejściu do budynku; do sprawdzenia, czy kontrola skanu wejść (`door-*`, meble przy drzwiach) to łapie
- Pakiet właściciela: tools/osm-import (rozstawienie rekwizytów, `props-*`)
- Test przyjęcia: brak rekwizytów w strefie wejść Trybunału i innych zabytków Rynku (kontrola skanu dla stref wejść, baza obniżona); zrzut dzienny przed/po

### G-732 NPC w pozie siedzącej idzie, nogi niewidoczne
- Status: odłożone (testy regresji w main #719; nie odtwarza się, czeka na potwierdzenie użytkownika w grze); wcześniej: testy regresji w main (#719, 18.11); nie odtwarza się, czeka na potwierdzenie użytkownika w grze; wcześniej: w PR #719 (18.11, testy regresji; nie odtwarza się na main po #711, czeka na potwierdzenie użytkownika w grze); wcześniej: zgłoszone (12.11, zgłoszenie użytkownika); do zrobienia razem z pozycją backlogu „Animacje ruchu”
- Ważność: S3 · Zasięg: część NPC z modelami przesuwa się w pozie siedzenia (ADR-0040 aktywności, ADR-0058 etap 8 pozy przy ławkach), a nogi nie są widoczne; przypuszczalnie poza aktywności `sit` zostaje po wyjściu z miejsca siedzenia albo ukrycie nóg pod siedziskiem nie jest zdejmowane przy ruchu; to błąd przełączania stanu (siedzi albo idzie), nie brak klipu
- Pakiet właściciela: packages/engine (`activity-poses.ts`, modele postaci), ewentualnie packages/sim (stan aktywności)
- Test przyjęcia: test sesji, że postać w ruchu (prędkość > 0) nigdy nie ma pozy `sit` ani ukrytych nóg; przejście siad → wstawanie → chód w kolejności; zrzut przed/po
- 18.11 (pod nieobecność): test symulacji (14 przejść siad ↔ chód z planów dnia) i testy renderera (rig i model VRM) przechodzą bez zmian w kodzie; mutacja, w której renderer ignoruje koniec aktywności, wywraca testy renderera. Jeśli użytkownik nadal widzi błąd, potrzebne miejsce i godzina w grze.

### G-733 Ścieżki z `surface` asfalt, żwir lub grunt rysowane jako jasna kostka (T-282)
- Status: zgłoszone (12.11, kurator, przegląd G-721)
- Ważność: S4 · Zasięg: 55 dróg `footway`/`path` z tagiem `surface=asphalt|gravel|ground|…`, głównie Podzamcze i Nabrzeże (np. w351669238); barwa ziemi z typu drogi, nie z tagu `surface`; poprawka: pole `surface` w danych importu i barwa z mediany ortofoto dla tego `surface`; kontrola `footway-surface-mismatch` (baza 55)
- Pakiet właściciela: tools/osm-import (pole w danych ziemi), packages/engine (`ground-plan.ts`)

### G-736 Teren wystaje nad pomosty wiaduktów i przyczółków (860 próbek `ground-over-deck`)
- Ważność: S4 (szare łaty bez bruku na pomoście, do 0,25 m) · Zasięg: koniec NE wiaduktu Zamkowej (780..790; 190..206), 245 próbek do 0,25 m; przyczółki Mełgiewskiej (G-349), ok. 610 próbek do 0,155 m; kładka podzamcze-2-0, 2 próbki
- Opis: teren pod obrysem pomostu leży wyżej niż pomost + 0,01 m i przebija przez jego nawierzchnię. Kontrola `ground-over-deck` (G-686, runda 2, 253613f) liczy próbki co 0,25 m; baza 860.
- Status: częściowo; część 1 scalona (13.11, #482); zostaje 397 próbek: Zamkowa NE 230 celowe (T-284), Mełgiewska zachód nad chodnikiem (G-737, T-283), kładka podzamcze-2-0 2 próbki (do sprawdzenia z ortofoto, T-166); wcześniej: w PR #482 (13.11, 4e65501, część 1: `underDecks` dla wszystkich pomostów, `ground-over-deck` 860 → 397: Mełgiewska 613 → 165, Zamkowa NE 245 → 230, kładka 2 → 2; przegląd kuratora ZGODNE Z UWAGAMI, bez blokad; T-283, T-284); reszta: pomost nad tunelem w66258159 (`tunnel-decks.ts`) pod garbem terenu, do poprawy u źródła w imporcie; wcześniej: zgłoszone (13.11, naprawiacz G-686)
- Pakiet właściciela: packages/sim (content/lublin abutments)

### G-750 Biały rękaw postaci w kadrze FPP przepala się w słońcu (1,3–1,6% dolnej połowy kadru)
- Ważność: S4 · Zasięg: widok z pierwszej osoby w dzień, każde ujęcie
- Opis: po G-742 resztę przepalenia ujęć dnia daje rękaw bohaterki; połowa progu 3% z G-721
- Status: zgłoszone (13.11, naprawiacz G-742)
- Pakiet właściciela: packages/engine (materiał postaci, widok FPP)
- Test przyjęcia: `pnpm shots:compare` o 12:00: przepalenie samego rękawa < 0,5% dolnej połowy kadru
- 13.11: rękaw to proceduralny rekwizyt `vm-sleeve` (`cyberIvory`) w `camera-rig.ts`, nie model; poprawka materiałem do czasu rąk z modelu (backlog „Animacje ruchu”)

### G-751 Pasy przeciwne Ruska/Podzamcze nachodzą na siebie (0,3–2 m)
- Ważność: S3 · Zasięg: ok. (1000–1036; 462); ok. 64 kolizje aut na 10 ziaren (sonda G-744)
- Opis: przeciwne pasy leżą 0,3–2 m od siebie, poniżej szerokości aut; reguła G-744 ustępowania nie wystarcza przy stałym nachodzeniu
- Status: zgłoszone (13.11, naprawiacz G-744)
- Pakiet właściciela: packages/sim (content/traffic, pasy)
- Test przyjęcia: sonda ziaren 1–40: 0 kolizji przy Ruskiej; odstęp przeciwnych pasów ≥ szerokość auta + 0,2 m

### G-752 Ciasna: dwa dostawczaki się nie mijają (pasy 2,2–2,5 m od siebie)
- Ważność: S4 · Zasięg: ul. Ciasna; 14 kolizji na 10 ziaren (sonda G-744)
- Opis: jezdnia za wąska na dwa pasy z dostawczakami; potrzebna reguła: ruch jednokierunkowy albo mijanie z ustępowaniem
- Status: zgłoszone (13.11, naprawiacz G-744)
- Pakiet właściciela: packages/sim (content/traffic)
- Test przyjęcia: sonda ziaren: 0 kolizji na Ciasnej

### G-753 Kolizje aut na przecięciu dróg przy Cerkiewnej (ok. 1098; 273)
- Ważność: S4 · Zasięg: skrzyżowanie ok. (1098; 273)
- Opis: auta zderzają się na przecięciu tras poza regułą G-744 (to nie ruch z naprzeciwka)
- Status: zgłoszone (13.11, naprawiacz G-744)
- Pakiet właściciela: packages/sim (systems/traffic, skrzyżowania)
- Test przyjęcia: sonda ziaren 1–40: 0 kolizji na skrzyżowaniu

### G-774 Raster cover poszerza trawniki na sąsiedni bruk (wygładzanie 1,5 m) i klasyfikuje zielonkawy bruk jako green
- Ważność: S4 · Zasięg: całe miasto; np. pierścień skweru Podzamcze (1045, 424), pętle w1343050082, w154012559, w515648305
- Opis: THRESHOLDS.smooth=1 rozlewa zieleń o ok. 0,5-0,75 m na bruk; bruk z ExG 0,05/0,03/0,15 (2023-09) przekracza średnią greenExg 0,026. Zawyża fill-on-green i reguły kładące trawę z rastra (G-761 był fałszywym alarmem z tego powodu).
- Status: zgłoszone (13.11, naprawiacz G-761)
- Pakiet właściciela: tools/orto

### G-779 Łaty G-760 mniejsze niż 0,5 m² odrzucane przez chunkGround
- Ważność: S4 · Zasięg: złącza z małymi łatami w całym mieście
- Opis: chunkGround odrzuca każdy kawałek pod 0,5 m², więc część łat pęknięć i klinów G-760 nie trafia do tabel; ich zachowanie daje ground-strip-overlap +3 klucze, kerb-gap-bare -2
- Status: zgłoszone (14.11, naprawiacz G-777)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: łaty G-760 w tabelach; ground-strip-overlap nie rośnie

### G-780 Goły klin przy końcu jednej jezdni na węźle innej drogi (97,9;98,4)
- Ważność: S4 · Zasięg: 97,2;98,6 (jezdnia/trawa), ok. 0,35 m²; podobne złącza z jednym końcem
- Opis: bit końca odrzucony (dzieli obrys pasa); łata klina nakłada się z wypełnieniem z ortofoto, które nie czyta łat (overlap +1); wypełnienie czytające łaty psuje 2693;432 (gap +1, kerb +1)
- Status: zgłoszone (14.11, naprawiacz G-777)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: brak gołych komórek 0,1 m w tarczy 97,2;98,6; ground-strip-overlap i gap nie rosną

### G-783 Dziury fill-gap na krawędziach chunków: obrys wypełnienia nie sięga za chunk
- Ważność: S4 · Zasięg: nabrzeze x=2500 i z=270, podzamcze z=370 (np. 2500,295.25; 2544,269.88; 795.5,369.88)
- Opis: obrys wypełnienia bare-cover kończy się na krawędzi chunka; sąsiedni chunk tnie po swojemu, zostaje goła szczelina
- Status: zgłoszone (14.11, naprawiacz G-769)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: fill-gap bez miejsc na krawędziach chunków

### G-784 Romb gołego terenu w siodle trawnika i kostki
- Ważność: S4 · Zasięg: krakowskie-1-0 (110; -192.5) i podobne w bazie fill-gap
- Opis: oba obrysy (trawnik i kostka) rozwiązują siodło siatki osobno, każdy ścina narożnik, zostaje romb gołego terenu
- Status: zgłoszone (14.11, naprawiacz G-769)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: fill-gap bez rombów w siodłach

### G-785 Trawnik poniżej 1 m² po przycięciu do kafli odrzucony, kostka zostawia dziurę na krawędzi
- Ważność: S4 · Zasięg: krakowskie-2-0 (396.5; -90.25), stare-miasto-1-0 (699.4; -90.9)
- Opis: kawałek trawnika po przycięciu do kafli spada poniżej progu i jest odrzucany, a kostka nie wchodzi w jego miejsce
- Status: zgłoszone (14.11, naprawiacz G-769)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: fill-gap bez dziur po odrzuconych małych kawałkach na krawędzi kafli

### G-787 Patyna, plandeki i szklane dachy jako zieleń w komórkach z dwoma nalotami letnimi
- Ważność: S4 · Zasięg: krakowskie, podzamcze, nabrzeze, stare-miasto-1-x: ok. 2,7 tys. próbek (np. podzamcze 670,540; krakowskie 260,-210)
- Opis: Reguła patyny z G-775 działa tylko przy jednym nalocie letnim; rozszerzona na całe miasto daje przez bare-cover 7 nowych kluczy (bare-on-cover +3, fill-on-green +2, ground-strip-gap +2)
- Status: zgłoszone (14.11, naprawiacz G-775)
- Pakiet właściciela: tools/orto (classify.ts) + tools/osm-import (bare-cover)
- Test przyjęcia: grass-on-light-paving poniżej 20 m², bez nowych kluczy

### G-788 Przedpole kościoła św. Piotra: trawa i goły teren zamiast kostki pod przechyloną patyną dachu
- Ważność: S4 · Zasięg: Stare Miasto, (470..480; -200..-190)
- Opis: Po G-775 zostaje trawa 9 m² (2 kawałki) i goły teren ok. 14 m² na przedpolu kościoła św. Piotra (OSM w66335226) obok przystanku Brama Krakowska 02. Ortofoto 2024-06: kostka placu w cieniu; 2025-04: przechylony dach z patyną daje klasę asphalt/green; bare-cover zostawia asphalt gołym. Oczekiwane: square. Topografia: T-291. Zastępuje G-786.
- Status: zgłoszone (14.11, kurator, przegląd G-775)
- Pakiet właściciela: tools/orto, tools/osm-import

### G-789 Powtórzone identyczne kawałki placu w tabelach
- Ważność: S4 · Zasięg: krakowskie-0-1 (plac -5;-5, kawałki #141 i #143), krakowskie-0-0 3;-73, krakowskie-1-1 112;58 i 115;45, podzamcze-1-0 885;218
- Opis: ten sam obrys square dwa razy w ground jednego chunku; podwaja klucze skanu i rysowanie
- Status: zgłoszone (14.11, naprawiacz G-781)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: żaden chunk nie ma dwóch identycznych kawałków gruntu

### G-790 Ciemny trójkąt i wyszczerbiony róg u podstawy biegu schodów (1009; 446..450)
- Ważność: S4 · Zasięg: Podzamcze (1009; 446) trójkąt, (1009; 450) schodkowy lewy dolny róg biegu
- Opis: widoczne przed i po G-781; róg wygląda na kształt kawałka steps (flightStrips), trójkąt przyczyna nieustalona
- Status: zgłoszone (14.11, naprawiacz G-781), do łowcy
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: zrzut 1009,6;447,5 bez ciemnego trójkąta i ze zwartym rogiem biegu

### G-791 Wejścia OSM bez drzwi na rysowanej ścianie (9 miejsc)
- Ważność: S4 · Zasięg: 9 miejsc bazy entrance-no-door: krakowskie-0-1 -143,32; krakowskie-1-0 156,-265; krakowskie-2-0 427,-245 i 432,-242; podzamcze-0-1 527,437; podzamcze-1-1 748,428; stare-miasto-0-0 588,-237; stare-miasto-0-1 590,17; stare-miasto-1-1 668,15
- Opis: wejście entrance=* w 1,5 m od ściany drzwi, reguły odrzucają wszystkie sloty, brak drzwi w 2 m
- Status: zgłoszone (14.11, naprawiacz G-781)
- Klucze skanu: entrance-no-door krakowskie-0-1 -143,32; entrance-no-door krakowskie-1-0 156,-265; entrance-no-door krakowskie-2-0 427,-245; entrance-no-door krakowskie-2-0 432,-242; entrance-no-door podzamcze-0-1 527,437; entrance-no-door podzamcze-1-1 748,428; entrance-no-door stare-miasto-0-0 588,-237; entrance-no-door stare-miasto-0-1 590,17; entrance-no-door stare-miasto-1-1 668,15
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: entrance-no-door spada, ground-over-steps nie rośnie

### G-792 laidOf odwraca dziury pierścieni zmienionych w pierwszej fazie roundJoints
- Ważność: S4 · Zasięg: pasy z pętlą (dziura), które dostały bit końca
- Opis: laidOf (G-777) obraca każdą ścieżkę ujemną, także prawdziwą dziurę z union w rings; dziura pętli liczy się jako przykryta, szczelina lub łata w niej może nie powstać; niezweryfikowane sondą
- Status: zgłoszone (14.11, naprawiacz G-782)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: laidOf obraca tylko obrysy pasów, dziury zostają dziurami

### G-793 Przycięcie przy zmianie dzielnicy: budowa kawałków miasta w jednej klatce
- Ważność: S3 · Zasięg: każda zmiana dzielnicy; 30–35 MB buforów wierzchołków; pod SwiftShaderem klatki 0,5–8 s
- Opis: bufferData i _createVertexBuffer kawałków miasta w jednej klatce przy wejściu do dzielnicy; do rozważenia budowa rozłożona na klatki albo dociąganie przy granicy dzielnicy (całe miasto w ładowaniu przekracza budżet ADR-0079); też dynamiczne bufory (updateVerticesData) potrafią zablokować klatkę
- Status: zgłoszone (14.11, pomiar ładowania wstępnego)
- Pakiet właściciela: packages/engine (renderer)
- Test przyjęcia: zmiana dzielnicy bez klatki > 100 ms w raporcie hitch-report
- Audyt kodu 22.12 (M7, M8, docs/plany/audyt-kodu-22-12-miasto-npr.md): poza plasterkami budują się w jednej klatce też meble uliczne z poświatami wszystkich bloków (street-props.ts:180) i wystrój galerii Alchemii (gallery-detail-view.ts:48); koszt niezmierzony.

### G-794 Linie pasa wchodzą w skrzyżowanie i przecinają linię zatrzymania
- Ważność: S4 · Zasięg: Krakowskie (-109,8; 115) lane-dash 3 Maja ok. 4,5 m w pas Radziwiłłowskiej; Podzamcze (741–745; 356–361) lane-dash za linią zatrzymania do zebry
- Opis: linie pasa biegną do węzła OSM zamiast kończyć się na krawędzi skrzyżowania albo przed linią zatrzymania (P-12); stan sprzed G-782; proponowana kontrola: lane-dash/edge przecinające stop tej samej jezdni albo wchodzące > 1 m w cudzą jezdnię w obrębie węzła
- Status: zgłoszone (14.11, kurator, przegląd G-782), do audytu dróg
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kontrola skanu bez kluczy w tych miejscach

### G-799 Hydranty nadziemne z OSM odpadają przy rozstawieniu (8 z 14)
- Ważność: S4 · Zasięg: osm.hydrants: 14 w planie, 6 w grze
- Opis: osm:props --items: osm.hydrants 14 asked, 6 placed; MAX_MOVE 3 m albo kolizja z budynkiem lub jezdnią (przyczyna do ustalenia)
- Status: zgłoszone (14.11, audyt ADR-0077)
- Pakiet właściciela: tools/osm-import (props-gen)
- Test przyjęcia: każdy hydrant nadziemny z planu stoi ≤ 3 m od węzła albo ma powód w raporcie osm:props

### G-805 Styl latarni: lamp-road na deptakach Śródmieścia, lamp-park przy peronach i na chodnikach
- Ważność: S4 · Zasięg: 7 linii krakowskie-side, ok. 14 lamp na Dworcu Podzamcze, 8 chodników footway=sidewalk
- Opis: YIELDING przejmuje tylko linie na ulicach samochodowych, więc deptaki lit=yes zostają z lamp-road z planu; PATH stawia lamp-park przy peronach i na chodnikach ulic. W rzeczywistości przy deptaku stoją latarnie stylizowane (Peowiaków, Commons 2009). T-298
- Status: zgłoszone (14.11, przegląd kuratora G-798)
- Pakiet właściciela: tools/osm-import (props-lit), docs/world/lublin-props.todo.json
- 15.11 przegląd S4: nadal na main (YIELDING tylko lamp-road na ulicach samochodowych, PATH dla footway=sidewalk i peronów bez zmian). Koszt średni: decyzja o wyglądzie (latarnie stylizowane przy deptaku, chodnik przy ulicy bez własnych lamp-park), przegląd kuratora. Ta sama rodzina co G-798, bez dubletu.

### G-811 kerbFills pomija stronę zmierzonej drogi zostawioną przy szacunku
- Ważność: S3 · Zasięg: ulice ADR-0080 PR 10 z jedną stroną HELD; kerb-gap-bare 810 → 823 (127 nowych kluczy), kerb-fill-wide-estimated 71 → 72
- Opis: Na gałęzi ccr-ec2c4269-ilh8k8-adr80-pr10 (b17eb17) strona drogi zostawiona przy szacunku (reguły: ścieżka przed krawężnikiem, strona węższa niż least/2) nie dostaje kerbFills, więc między jezdnią a chodnikiem zostaje goły pas. Do tego lawn-on-leafoff-paving 94 → 105 (trawnik na pasie zwolnionym przez węższą jezdnię, Nabrzeże). Blokuje scalenie PR 10.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import, tools/orto
- Runda 3 (054a446): kerb-gap-bare +127 → +70 nowych (suma 810 → 671), kerb-fill-wide-estimated +12, lawn-on-leafoff-paving +17 bez zmian (to drobiny canopyHard przy krawężniku, nie pas po węższej jezdni). Skan nadal czerwony; decyzja o bazie u użytkownika.
- PR 10 scalony w #565 (15.11) z bazą przyjętą decyzją użytkownika; zostaje kerb-gap-bare +70 i kerb-fill-wide-estimated +12 do poprawy.
- Kurator E4 27.11: na Podzamczu i Nabrzeżu z grafem E4 kerbFills nie działa (kerb-fill-wide-estimated 62 → 26, kerb-fill-flicker 70 → 31); po włączeniu E4 zostaje tylko poza grafem.

### G-816 Odcinek reguły lit bez stacji liczy się jako oświetlony; przebieg uzupełniający powtarza stację, która właśnie odpadła
- Ważność: S4 · Zasięg: SW róg Krakowskiego (-160..-130; -270..-260), rząd drzew w1550442735
- Opis: Znalezione przy G-812: odcinek krótszy niż pół rozstawu nie dostaje stacji, a liczy się jako oświetlony; drugi przebieg powtarza tę samą zablokowaną stację.
- Status: częściowo; część 1 naprawiona (#574); część 2 otwarta; wcześniej: częściowo w PR #574 (część 1); część 2 otwarta; wcześniej: częściowo w poprawce (przegląd S4 15.11, gałąź ccr-ec2c4269-ilh8k8-s4-batch-1, f429ad9: część 1, przebieg bez stacji nie oświetla; 16+2 takich linii w mieście, +8 elementów w tablicy); część 2 otwarta; wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import (props-lit)
- 15.11 przegląd S4, część 2 na main: 4 stacje przebiegu uzupełniającego leżą < 1 m od stacji pierwszego przebiegu i znowu odpadają: w1004767721 (1120,8; 381,7), w58643325 (2470,2; 417,3), w427417969 (1104,8; 176,3) i (1111,9; 205,4); do tego w172992144 (2427,9; 264,5), (2442,8; 255,3) bez latarni po obu przebiegach. Miejsce ze zgłoszenia (SW róg Krakowskiego) po G-812/G-821 już tego nie pokazuje. Koszt średni (przesunięcie stacji uzupełnienia względem pierwszego przebiegu). Sonda: scratchpad s4-p816.test.ts.

### G-822 Pasy ruchu rozłożone równo na zmierzoną szerokość razem z zatoką
- Ważność: S4 · Zasięg: Lubartowska w230504488 na gałęzi ADR-0080 PR 10: 3 pasy po ok. 4,1 m w 12,5 m
- Opis: Po pomiarze z ortofoto jezdnia ma 12,5 m (lewo 7,25, prawo 5,25); trzy pasy dzielą równo całą szerokość razem z zatoką lub parkowaniem, linie stoją 4,4 m od siebie zamiast 3,5 m.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import, packages/sim
- 15.11 przegląd S4: nadal na main po scaleniu PR 10 (#565): markings.ts dzieli całą szerokość przez liczbę pasów (lw = w / lanes), w230504488 ma w tablicy 12,5 m (7,25/5,25). Koszt średni (która strona to zatoka, ortofoto).

### G-823 Zebry z węzłów: 132 na gałęzi PR 10 wobec 136 na main
- Ważność: S4 · Zasięg: 4 zebry z węzłów OSM znikają na gałęzi ADR-0080 PR 10
- Opis: crossingBand kładzie zebrę od stopy węzła na przesuniętej jezdni (054a446), ale 4 nadal brakuje wobec main.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- 15.11 przegląd S4: nadal na main (#565): pól crossing 136 na 6e7ea41, 132 na main; brak zebr przy (2386,4; 336,0), (2351,9; 339,5) (Nabrzeże) i (1090,1; 491,6) (Podzamcze, sąsiednia przesunięta o 8 m); trzy inne przesunięte o ok. 3 m. Koszt średni (crossingBand: off liczony od przesuniętej osi).

### G-824 Komórka canopyHard przy krawężniku dołączana do trawnika (lawn-on-leafoff-paving)
- Ważność: S4 · Zasięg: 17 próbek 0,1–0,55 m od krawędzi jezdni, m.in. Rondo Cybulskiego, Mełgiewska
- Opis: Drobiny poniżej 8 komórek klasy canopyHard przy krawężniku (prawdopodobnie sam krawężnik) joinSpecks dołącza do trawnika; potrzebny krawężnik między asfaltem a pasem zieleni zamiast zgadywania klasy.
- Status: zgłoszone
- Pakiet właściciela: tools/orto, tools/osm-import
- 15.11 przegląd S4: nadal (joinSpecks bez pojęcia krawężnika); koszt średni; ta sama rodzina co G-826 (klasy ortofoto przy krawędzi jezdni), bez dubletu.

### G-826 Pokrycie ortofoto 2025-04 klasuje jasny asfalt jezdni jako paving
- Ważność: S3 · Zasięg: m.in. pod latarniami G-821; kontrola lamp-on-orto-carriageway ich nie widzi
- Opis: bare-cover kładzie bruk na prawdziwym asfalcie; kontrola lamp-on-orto-carriageway (baza 146) ma przez to słabą moc. Poprawić klasyfikator albo porównywać z jezdnią poszerzoną o łącznice i placement.
- Status: zgłoszone
- Pakiet właściciela: tools/orto

### G-827 Drzewa reguły koron: resztki po G-815 — dach garaży spoza OSM, drugie drzewo na koronie drzewa OSM, pary wierzchołków co 2,2 m
- Ważność: S4 · Zasięg: 2 drzewa na dachach/okapach, 3 drzewa 2,4–2,8 m od drzewa OSM, 5 par drzew reguły w odstępie 2,2 m; Krakowskie, Podzamcze, Nabrzeże
- Opis: Po rundzie 2 G-797 (2b26e13). Dachy: (552,5; 428,5) 5,9 m na pasie dachów garaży w podwórzu, których nie ma w OSM (CHM 4–6 m, ortofoto bez korony); (580,5; 516,5) 6 m na narożniku dachu, korona krzewu obok (wątpliwe). Drugie drzewo na koronie drzewa OSM w zasięgu rysowanej korony: (564,5; 118,5) przy OSM (564,3; 115,7), (1074,5; 562,5) przy (1073,6; 560,3), (2683,5; 82,5) przy (2685,9; 83,1); zasięg przy stawianiu liczony z wierzchołka CHM, rysowany z wariantu. Pary 2,2 m na jednej plamie CHM: (417,5; −198,5), (520,5; 342,5), (2482,5; 95,5), (2514,5; 96,5), (2658,5; 73,5). Nakładki scratchpad/topo-g797r2/rf.png, s1.png, s2.png.
- Status: zgłoszone (przegląd kuratora G-797 r2, 15.11)
- Pakiet właściciela: tools/osm-import (crown-trees.ts, crown-grid.ts)
- Test przyjęcia: drzewo reguły dalej od drzewa gry niż jego rysowana korona; brak drzewa reguły na (552,5; 428,5)
- 15.11 przegląd S4: nie sondowane osobno (crown-trees.ts bez zmian od #567); koszt średni, trzy osobne reguły; powiązane z G-806/G-814 (gałąź g814, drzewa przy ścianach), bez dubletu.

### G-829 Granitowe słupki z OSM (material=granite) rysowane jako żeliwne
- Ważność: S4 · Zasięg: 16 węzłów barrier=bollard przy Placu Litewskim (x 98–140, z −52…−86)
- Opis: Plan nie rozróżnia materiału słupków; po G-819 wszystkie są czarne żeliwne z łańcuchem. Do zbiorczego przeglądu S4.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import, packages/engine (mapcity)
- 15.11 przegląd S4: nadal (plan i engine bez materiału słupka); koszt średni (nowy wariant w prop-shapes i bit materiału w imporcie, zrzuty); niezależne od G-830–G-833.

### G-830 Pl. Łokietka: wschodni rząd słupków (w1514057823) 0,4–0,5 m od rzędu z ortofoto, bo jezdnia w grze zachodzi na krawężnik
- Ważność: S4 · Zasięg: Krakowskie, Lubartowska przy Pl. Łokietka x 446,4–447,0, z −61…−36 (15 słupków)
- Opis: Po G-818 (gałąź ccr-ec2c4269-ilh8k8-g818, 01170dc) słupki linii w1514057823 przesunięte z jezdni na chodnik o 0,40–0,54 m na wschód (KERB_REACH). Ortofoto 2025-04 (krakowskie-2-0, 0,25 m/px, profil poprzeczny i zbliżenie 48 px/m) pokazuje rząd dokładnie na linii OSM, na granicy szarej jezdni i jasnej kostki, czyli na krawężniku: jezdnia w grze sięga tu ok. 0,4 m za krawężnik, a słupki stoją na chodniku obok prawdziwego rzędu. Do tego rozstaw na ortofoto ok. 1,5 m (72 px przy 48 px/m), w grze 1,8 m: 15 słupków zamiast ok. 17. Poprawka: krawędź jezdni Lubartowskiej przy Pl. Łokietka z ortofoto (szerokość albo oś), po niej słupki wracają na linię OSM bez przesunięcia; rozstaw linii z ortofoto. Zachodni rząd w1514057822 zgodny (odchyłka do 0,2 m). Zrzut: scratchpad topo-g818r/zoom-1514057823-2025-04-8.png. T-301
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (Infra / Build)
- Test przyjęcia: kontrola skanu: słupek linii OSM dalej niż 0,3 m od linii (baza 23 przesunięcia z G-818); krawędź jezdni a rząd słupków z OSM przy krawężniku
- 15.11 przegląd S4: u innego agenta (gałąź g825, ta sama przyczyna co G-825: jezdnia importu szersza/węższa od ortofoto).

### G-831 Rząd słupków z łańcuchem przez stanowiska prostopadłe na Karmelickiej (strona zachodnia/północna)
- Ważność: S4 · Zasięg: Karmelicka, ok. 50 m rzędu z łańcuchem (x≈230..270, z≈130..160) po stronie bez wyłączenia zatok
- Opis: Po G-820 P2 rząd odpada przy zatokach widocznych na ortofoto, ale strona zachodnia Karmelickiej nie przekracza progu (asfalt ≥80% okna ±4 m na głębokości 0–2,5 m): na ortofoto 2025-04 stoją tam auta prostopadle do krawężnika, a w grze biegnie przez nie rząd z łańcuchem (zrzut g820-r2-karmelicka). Strona wschodnia wyłączona poprawnie (49,8 m). T-303
- Status: zgłoszone (kurator 15.11, przegląd rundy 2 G-820)
- Pakiet właściciela: tools/osm-import (props-kerb-bollards, baysOf)
- Test przyjęcia: Karmelicka: brak słupków reguły na obu stronach odcinka stanowisk prostopadłych; kontrola skanu: słupek reguły, za którym 0–2,5 m na ortofoto auto/asfalt na ≥60% okna ±4 m (baza po wdrożeniu 0)
- 15.11 przegląd S4: dotyczy reguły z PR #573 (G-820), jeszcze nie na main; sprawdzić po scaleniu #573. Koszt: G-831 i G-833 mały–średni (baysOf, ROW_TURN w props-rows.ts), G-832 średni (dwa naloty lub maska cienia); G-831 i G-832 to ten sam detektor baysOf z przeciwnym błędem.

### G-832 Fałszywe wyłączenia rzędu słupków przez cienie na ortofoto (zatoki G-820 P2)
- Ważność: S4 · Zasięg: ok. 60–100 m krawężnika: 3 Maja zach. 24 m (x≈-115, z 75..99), Staszica 15 m (178..190, 32..40), Narutowicza 3 odcinki 18 m (95..109, -260..-250; 260..267, -167), Radziwiłłowska płd. 43 m (36..78, z≈104..109) niepewne
- Opis: Detektor zatok (baysOf) bierze cień budynku na ortofoto 2025-04 za asfalt. Na nalocie 2024-06 za krawężnikiem 3 Maja i Staszica jest jasny chodnik bez aut, Narutowicza (95,-255) i (263,-167) to chodnik w cieniu kamienicy i wieży; w grze brak tam rzędu. Radziwiłłowska płd. na 2024-06 ma auta ustawione skośnie na przedpolu budynku, więc wyłączenie może być trafne (do sprawdzenia na GSV). T-303
- Status: zgłoszone (kurator 15.11, przegląd rundy 2 G-820)
- Pakiet właściciela: tools/osm-import (props-kerb-bollards, loadOrtoAsphalt)
- Test przyjęcia: 3 Maja zach. i Staszica mają rząd; detektor zatok wymaga zgodności dwóch nalotów (2024-06 i 2025-04) albo odrzuca próbki w masce cienia
- 15.11 przegląd S4: dotyczy reguły z PR #573 (G-820), jeszcze nie na main; sprawdzić po scaleniu #573. Koszt: G-831 i G-833 mały–średni (baysOf, ROW_TURN w props-rows.ts), G-832 średni (dwa naloty lub maska cienia); G-831 i G-832 to ten sam detektor baysOf z przeciwnym błędem.

### G-833 Łańcuch rzędu słupków kończy się na rogu placu zamiast zawinąć łuk
- Ważność: S4 · Zasięg: narożniki placów z rzędami G-820 (np. Pl. Wolności, zrzut g820-r2-plac-wolnosci-naroznik); liczba do policzenia sondą
- Opis: Po G-820 P5 słupki idą po łuku narożnika placu, ale łańcuch przy ROW_TURN 35° (props-rows.ts) nie skręca za róg: na łuku stoją słupki bez łańcucha albo rząd urywa się na rogu, a w rzeczywistości łańcuch biegnie ciągle po łuku do przerwy na zebrze. T-303
- Status: zgłoszone (kurator 15.11, przegląd rundy 2 G-820)
- Pakiet właściciela: tools/osm-import (props-rows, props-kerb-corners)
- Test przyjęcia: rząd na łuku narożnika placu ma łańcuch między każdą parą sąsiednich słupków do przerwy na przejściu
- 15.11 przegląd S4: dotyczy reguły z PR #573 (G-820), jeszcze nie na main; sprawdzić po scaleniu #573. Koszt: G-831 i G-833 mały–średni (baysOf, ROW_TURN w props-rows.ts), G-832 średni (dwa naloty lub maska cienia); G-831 i G-832 to ten sam detektor baysOf z przeciwnym błędem.

### G-834 Reguła okapu koron odrzuca prawdziwe drzewa przy ścianach
- Ważność: S4 · Zasięg: 8 punktów z listy G-814: (351,5; −64,5), (409,5; 145,5), (406,5; 148,5), (740,5; −190,5), (530,5; 128,5), (530,5; 110,5), (577,5; 418,5), (2317,5; 444,5)
- Opis: onEave (#567, G-815 P1) uznaje koronę połączoną płasko z dachem za okap, gdy korona na ortofoto zajmuje mniej niż 60%; prawdziwe drzewa w podwórzach odpadają. Do zbiorczego przeglądu S4.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (crown-trees)

### G-835 Latarnie parkowe w korycie Bystrzycy
- Ważność: S3 · Zasięg: Nabrzeże, (2441,0; 344,7), (2444,1; 374,5), (2450,1; 404,1)
- Opis: lamp-park na terenie koryta (y −30,5) w wodzie OSM w949475137, ok. 20 m od ścieżek; znalezisko audytu W-3 15.11. Kontrola skanu prop-in-water (baza 3)
- Status: zgłoszone
- Klucze skanu: prop-in-water nabrzeze-0-1 2441,345; prop-in-water nabrzeze-0-1 2444,375; prop-in-water nabrzeze-0-1 2450,404
- Pakiet właściciela: tools/osm-import

### G-839 Wyspa między łącznicą Ruskiej w216655518 a Lwowską to goła ziemia, na ortofoto kostka
- Ważność: S4 · Zasięg: Podzamcze (1069–1078; 437–447)
- Opis: Było tak przed G-825; znalezione w rundzie 2 G-825. Także klin między łącznicą Andersa w40051729 a Mełgiewską jako square, na ortofoto asfalt (klasa G-826)
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- 15.11 kurator (G-825 r2): klin łącznicy Andersa przy Mełgiewskiej (2319-2334; 315-327), ok. 20 m²: na ortofoto asfalt do z 321,4 (x 2326) i 324,4 (x 2330); stan jak w main

### G-842 Sygnalizatory na jezdni wewnątrz dużych skrzyżowań (square na asfalcie)
- Ważność: S4 · Zasięg: Rondo Dmowskiego n1946478264 (1104,1;264,7), (1043,6;277,9); rondo Cybulskiego (2539,8;268,2), (2481,7;302,3); 3 Maja (-115,1;53,6)
- Opis: offRoad wybiera square we wnętrzu skrzyżowania, który na ortofoto jest asfaltem; łuk prawoskrętu przy Rondzie Dmowskiego (1095-1110; 261-265,8) ma w grze square zamiast jezdni. Narusza T-031. Proponowana kontrola signal-in-junction
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (props-place)
- 15.11: n1946478264 po G-825 r3 stoi na klinie (1094,5; 279), który na ortofoto jest jezdnią; cel ok. (1104; 260,3) na placu za krawężnikiem (13 m od węzła, poza zasięgiem 12 m)
- Kurator 28.11 noc: sygnalizator (2481,7; 302,3) po T-383 stoi w (2479,6; 302,7), nadal na narożnym chodniku grafu (2474–2486; 302–310), który na ortofoto 2025-04 jest asfaltem (stan jak na main).

### G-843 Obrys zebry zachodzi pod chodnik
- Ważność: S4 · Zasięg: krakowskie-0-1 (434,3; -10,3)
- Opis: Znalezione przy etapie 1 ADR-0084 (woda). Klasa G-836 (zebry z węzłów)
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-845 Kliny wypełnień kerbFills na narożnikach dwóch ulic (krawężnik w Y)
- Ważność: S3 · Zasięg: Podzamcze (531,410), (770,531), (538,477); Nabrzeże (2637,250)
- Opis: runRings z 1–3 próbek o skoku szczeliny 0,3–2,8 m na styku dwóch jezdni; znalezione przy G-837 (zrzuty f7, f8)
- Status: zgłoszone
- Klucze skanu: kerb-gap-bare krakowskie-0-1 -130,40; kerb-gap-bare krakowskie-1-1 220,150; kerb-gap-bare nabrzeze-1-0 2650,110; kerb-gap-bare nabrzeze-0-1 2360,430; kerb-gap-bare podzamcze-2-1 920,470
- Pakiet właściciela: tools/osm-import
- 15.11 (przegląd G-836): kliny V między drogą przejścia a chodnikiem na końcach zebr: kerb-gap-bare (−100,−70), (180,70), (2390,330), (2670,100), (650,550), (1060,460); kerb-jag (−125,45), (225,155), (2655,115)
- G-836 r2: ząbki i szczeliny przy końcach zebr (kerb-jag -112,154; 2363,435; kerb-gap-bare 920,473) przyjęte do bazy
- 20.11 (przesiew): kerb-gap-bare krakowskie-0-1 -130,40 i nabrzeze-0-1 2360,430 zniknęły z bazy (#597); zostają 3 z 5.
- Kurator E4 27.11: na grafie E4 klucze 2650,110 i 920,470 znikają, w tych samych narożnikach kerb-jag 2660,100 i 910–930,460–480, kerb-gap-bare 910,460; nie zamykać.
- Po E4 (#1096, 28.11) klucze skanu tego wpisu zniknęły z bazy main (g-sieve): do sprawdzenia przez kuratora, czy naprawione, czy tylko przesunięte.
- 29.11 (g-sieve po #1149): z bazy kerb-gap-bare zniknęły 4 z 5 miejsc (krakowskie-1-1 220,150; nabrzeze-1-0 2650,110; nabrzeze-0-1 2360,430; podzamcze-2-1 920,470); zostaje 1.

### G-848 Sim STEP_RISE 0,16 poza normą stopnia 0,15
- Ważność: S4 · Zasięg: flightRamps (packages/sim/src/content/lublin/shape.ts)
- Opis: STEP_RISE 0.16 zamiast STEP_NORM.riser z G-840; zmiana ruszy złoty hash determinizmu
- Status: zgłoszone
- Pakiet właściciela: packages/sim

### G-851 Szwy 0,1–0,25 m kerb-gap-bare na końcach pasów square po G-825
- Ważność: S4 · Zasięg: podzamcze-0-1 (530,390), podzamcze-2-0 (1110,330)
- Opis: Przyjęte w r3 G-825 (7bfd370); szczelina między końcem pasu square a krawędzią przesuniętej jezdni
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Kurator E4 27.11: na grafie E4 znika 1110,330; przy 530,390 zamiast kerb-gap-bare kerb-jag 530,380 i ground-strip-gap 520–540,390–410.

### G-856 Dołek między końcem muru nabrzeża W-3 a pokładem mostu Lutosławskiego
- Ważność: S4 · Zasięg: Nabrzeże, W-3, x 2477,5..2480, z 416,6..418,5
- Opis: Mur nabrzeża (bryła z wierzchem W3_Y) kończy się na z 418,5, a krawędź pokładu biegnie ukośnie (z 418,4 przy x 2477, 416,6 przy x 2480). W trójkącie ok. 2 m² teren ławy leży 0,2–0,8 m pod posadzką (groundY −28,8..−29,4); z nabrzeża widać go jako brązową dziurę przy końcu barierki (kadr w3r2-nabrzeze-sciana). Do wody się nie wyjdzie (szczelina przy x 2477 ma mniej niż 0,2 m). Oczekiwane: mur albo pad nabrzeża do krawędzi pokładu (wielokąt, nie prostokąt), wierzch W3_Y ±0,05. T-002
- Status: zgłoszone
- Pakiet właściciela: packages/sim/src/content/tessen-w3 (site.ts, quay.ts), packages/sim/src/content/lublin/sites.ts

### G-857 crossing-shape-kerb liczy asfalt wlotu skrzyżowania i szwy jako brak krawężnika
- Ważność: S4 · Zasięg: np. (625,151), (913,345)
- Opis: Fałszywe trafienia kontroli z #581, znalezione przy G-836
- Status: zgłoszone
- Pakiet właściciela: tools/glitch-scan
- Kurator 15.11 (G-836): (913,345) nie jest fałszywe, to zebra węzła n4586176953 skośna o ok. 50° (P3 G-836); prawdziwe są też (927,468) i (2361,432). Klucze kerb-gap-bare (−160,50) i (2680,360) bez zmiany nawierzchni w kwadracie: szum progu

### G-858 Wypełnienia gołej ziemi odrzucane przez crossesItself po cięciu
- Ważność: S4 · Zasięg: ok. 40 kawałków w mieście, największe 33 m² (975,407) i 28 m² (373,−171)
- Opis: cutByPieces odrzuca wypełnienia, których obrys po cięciu sam się przecina; znalezione przy G-853
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- 15.11 porządki rejestru: G-863 to duplikat tego wpisu; klucz frontage-bare 370,-170 (G-853 r2), największe miejsca (975,407) ok. 33 m², (373,-171) ok. 28 m².

### G-859 Reguła gołej ziemi przy krawężniku zmienia trawę i square co <5 m
- Ważność: S4 · Zasięg: kerb-fill-flicker: 71 znalezisk na main (komórki 0,5 m reguły gołej ziemi) i 7 trawników OSM sięgających jezdni
- Opis: Znalezione kontrolą z G-825 r4; baza 63 kluczy
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-860 Zygzak krawężnika 0,98 m przy zebrze łącznicy Ruskiej
- Ważność: S4 · Zasięg: podzamcze-2-1 (1059,8; 447,9), kerb-jag 1050,440
- Opis: Pas chodnika przesuniętej jezdni G-825 (r1–r3), złapany kontrolą kerb-jag z #581
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- kurator 15.11: wcięcie 0,33 m w krawędzi chodnika przy zebrze (1060,3–1060,8; 447,4–447,7) i odłamki sidewalk od G-825 r3 7bfd370; na main krawędź prosta; ortofoto 2025-04: krawężnik prosty
- Kurator E4 27.11: przy łącznicy Ruskiej na grafie E4 nowe kerb-gap-bare 1050,450 i 1070,440; obejrzeć przed zamknięciem.

### G-861 Kalinowszczyzna przy wylocie łącznicy w175886780 (2361,432): jezdnia gry ok. 3 m węższa niż na ortofoto
- Ważność: S4 · Zasięg: nabrzeze-0-1, (2355..2368, 426..438)
- Opis: Jezdnia w1551268848 i w139586650 na osi ścieżki w406693442 ma w grze ok. 6,8 m, a na ortofoto 2025-04 i 2024-06 ok. 9,5–10 m. Zebra n4087364975 kończy się na krawężniku gry: 6,8 m wobec ok. 9 m pasów (przegląd G-836 r2).
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Kurator E4 27.11: na grafie E4 Kalinowszczyzna w1551268848 9,4 m (BDOT10k 9,5), ortofoto 9,5–10 m: szerokość zgodna; zebra n4087364975 do sprawdzenia (kerb-jag i kerb-gap-bare 2360,420).
- Szerokość naprawiona w E4 (#1096 scalony 28.11): Kalinowszczyzna 9,4 m wobec 9,5–10 m na ortofoto. Zostaje zebra n4087364975 (kerb-jag i kerb-gap-bare 2360,420), do sprawdzenia przez kuratora.

### G-862 Resztki G-825: square przy zebrze łącznicy Ruskiej na zieleni, trawa zamiast square przy Andersie
- Ważność: S4 · Zasięg: podzamcze-2-1 (1062–1066,4; 443,3–447,3); nabrzeze-0-1 (2355,6–2356,6; 357–358)
- Opis: Po G-825 r5: pas square przy zebrze ma 8,6 m², z czego 5,2 m² na zieleni ortofoto 2025-04 (zieleń do z 446,5 przy x 1062,5–1065, kostka tylko ok. 1 m przy krawędzi jezdni, możliwe G-826); na main granica szła po zieleni. Andersa: trawa zamiast square 0,3–0,8 m (kurator r4). Proponowana kontrola kerb-strip-square-on-green: pas square kerbFills z >50% i >2 m² zieleni ortofoto, baza 1 (podzamcze-2-1 1060,440).
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (kerb-fill.ts)
- Kurator E4 27.11: na grafie E4 (1064; 445) sidewalk zamiast square, nadal na zieleni; (2356; 357,5) road zamiast trawy (obszar łącznicy Andersa, P5); zostaje otwarte.

### G-869 crossing-shape-kerb przeczy kerb-jag przy skośnym krawężniku: zebra-prostokąt kończy się przed krawężnikiem albo wcina róg w chodnik
- Ważność: S4 · Zasięg: 6 miejsc, np. (158,-198), (676,570)
- Opis: Po G-836 r3: koniec zebry przechodzi na koniec boku, więc 0,2–0,5 m przed krawężnikiem w osi; alternatywa wcina róg w chodnik (test G-837 kerb-jag-places). Baza crossing-shape-kerb 42->46 przyjęta przez użytkownika 15.11 do czasu naprawy. Docelowo koniec zebry dopasowany do skośnego krawężnika (czworokąt), wtedy baza wraca w dół.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (zebra-fit.ts)
- Kurator 15.11 (G-836 r3): ten sam rodzaj w kluczach ze scalenia main e3a5bdc: (−122,50), (185,75), (1090,255), 0,3–0,5 m; zasięg 9 miejsc

### G-871 Front ulicy pieszej przechodzi przez mur OSM na podwórze przy Zielonej
- Ważność: S4 · Zasięg: Zielona (296–310; −33..−20), podwórze za murem w503177989
- Opis: Front ulicy pieszej przechodzi przez barrier=wall OSM (inSight zatrzymują tylko ściany budynków) i kładzie kostkę na podwórzu z wjazdem w503177990; uwaga kuratora G-853 r2
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-879 Uproszczenie obrysu budynku (0,3 m) zostawia gołe próbki między ścianą tablicy a obrysem z mapy
- Ważność: S4 · Zasięg: import budynków (prepareOutline), całe miasto
- Opis: Import zakrywa ziemię obrysem z mapy, tablica trzyma obrys uproszczony do 0,3 m; między nimi zostają gołe próbki, które skan słusznie liczy. Znalezione przy G-875.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-880 Robotniki vitest projektu shared dochodzą do ok. 1,8 GB sterty przy limicie Node 2 GB
- Ważność: S4 · Zasięg: vitest.config.ts projekt shared (isolate: false), pełne test:coverage
- Opis: Zgłoszone przy ADR-0083 krok 3: jeden robotnik przekroczył 2 GB w teście modeli engine, także z SEKI_CITY_CACHE=off (stan sprzed zmiany). Możliwy związek z G-865 (silniki bez dispose, PR #608).
- Status: zgłoszone
- Pakiet właściciela: vitest.config.ts, packages/engine/test

### G-887 Szczeliny fill-gap wzdłuż północnej ściany bryły Karmelickiej 7
- Ważność: S4 · Zasięg: krakowskie-2-1, 327..333,98..100
- Opis: Po G-872 (bryła Karmelickiej 7) 5 szczelin 0,02–0,11 m² między wypełnieniem a północną ścianą bryły; klucze przyjęte w bazie decyzją użytkownika 16.11, do naprawy w imporcie
- Status: zgłoszone
- Klucze skanu: fill-gap krakowskie-2-1 327,100; fill-gap krakowskie-2-1 328,100; fill-gap krakowskie-2-1 330,99; fill-gap krakowskie-2-1 331,99; fill-gap krakowskie-2-1 333,98
- Pakiet właściciela: tools/osm-import

### G-889 joinLoose dołącza do frontu deptaka wąskie pasy dowolnie daleko od osi (pas zieleni za Karmelicką 12–37 m)
- Ważność: S4 · Zasięg: Karmelicka: pas ścieżka–parking (344..351; 58..88), ok. 47 m² kostki na zieleni
- Opis: Przegląd kuratora #595: zoneFronts/joinLoose (bare-fronts.ts) dołącza do frontu każdy wolny region o średniej szerokości <3 m stykający się z frontem, bez limitu odległości od osi; pas zarośli dostaje kostkę (ortofoto 2024-06). Propozycja: dołączać tylko komórki w reach+zoneMargin+FRONT.strip od osi; kontrola skanu front-far.
- Status: odłożone (17.11, pierwsze podejście za szerokie, wariant b w notatce); wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: pas (344..351; 58..88): brak komórek frontu dalej niż 14 m od osi Karmelickiej; kostka na pasie poniżej 5 m²
- 17.11 noc (agent, gałąź ccr-ec2c4269-ilh8k8-g889, 65ab11b, nie do scalenia): odcięcie joinLoose na reach+zoneMargin+FRONT.strip (14 m) naprawia pas (kostka 28,75 → 4,5 m²), ale w mieście zabiera ok. 2017 m² kostki, z czego 993 m² potwierdza ortofoto, i daje 41 nowych kluczy skanu (landuse-bare +12, ground-strip-gap +19, bare-on-cover +5, kerb-gap-bare +3, fill-on-green +1, metro-exit-bare +1), walk-lawn-bare 14 954 > 14 600. Następne podejście (wariant b): za 14 m nie kłaść kostki domyślnej (korony, cień, komórki bez klasy), zostawić to, co ortofoto pokazuje samo; front-far wtedy z bazą. Pole frontu bez osi deptaka w krakowskie-1-0 (130..160; −160..−100) to ten sam mechanizm.

### G-890 Plamka zieleni pokrycia przy krawężniku w kostce zostaje trawnikiem (T-285) i migocze z kostką
- Ważność: S4 · Zasięg: pierwszy przebieg reguły gołej ziemi, całe miasto
- Opis: joinSpecks (T-285) zostawia plamkę zieleni z pokrycia dotykającą jezdni jako trawnik w kostce; kerb-fill-flicker. Klucze krakowskie-2-1 300,100 i 310,50 przyjęte 16.11 (G-825, #595). Do decyzji kuratora: plamka przy krawężniku nie jest dołem po drzewie.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: kerb-fill-flicker krakowskie-2-1 300,100; kerb-fill-flicker krakowskie-2-1 310,50

### G-924 Wejście ochrony (600; -8) w zamkniętej komórce: posiłki i oddział pościgu stoją
- Ważność: S3 · Zasięg: posiłki ciepła i pościg Tessen na Starym Mieście
- Opis: Znalezione przy G-922: komórka wejścia zamknięta, brak otwartej w 2 m (pole null); oddział z tego wejścia stoi (Rynek 520,0; 540,20; 560,60; 620,-60).
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: każde SECURITY_ENTRIES w otwartej komórce połączonej z ulicą
- 17.11 (orkiestrator): przy G-922 pościg je omija (wayless), zostają posiłki ciepła. Przeniesienie wejścia zmienia scenariusze dwóch testów tessen-hunt-trail (zamknięte wejście Grodzkiej jako przypadek awaryjny): do zrobienia razem z nowym przypadkiem zamkniętego wejścia w teście; spotNear wypycha tylko z budynków, a komórka jest zamknięta w rastrze nawigacji.

### G-925 Szeroka droga pościgu nie planuje dla idącego spoza okna celu
- Ważność: S3 · Zasięg: pościgi z dalszych niż ok. 96 m na oś od celu
- Opis: Znalezione przy G-922: chaseDetour/outsideWindow zwraca null; pościg Tessen czeka w ok. 28% punktów siatki, inni stoją.
- Status: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: idący 100-140 m od celu poza oknem dochodzi

### G-927 Walka na ok. 20 m przebudowuje rastry okna bliskiego co kilka kroków (kroki 40-90 ms)
- Ważność: S3 · Zasięg: walka oddziału lub posiłków, np. 520,-60
- Opis: Znalezione przy G-922, także na main: near r+1 f+1 co kilka kroków przy ok. 20 m od Seki.
- Status: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: walka 40 s bez kroku ponad budżet
- Przy G-928 nie odtworzył się (pościg Tessen 520,-60, ziarno 3, bez tłumu): to raczej inna przyczyna niż objazdy ucieczki.

### G-932 Technicy W-3 na zachodnim końcu hali kołyszą się albo stoją w panice
- Ważność: S3 · Zasięg: hala W-3, zachód (x 2504-2512, z 401-437)
- Opis: Znalezione przy sprawdzaniu G-928, identyczne na main: technik w (2508; 437) i (2511; 436,5) w scenie walki (ziarna 3/7/42) ma 416 skoków yaw w 480 krokach ucieczki i po 5 s jest 3,3 m od startu; siatka: 67 z 376 przypadków ma >= 20 skoków, 59 stoi > 2 s (np. (2504; 401) 4,7 s). Sondy: scratchpad/g928h/.
- Status: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: technik uciekający z zachodniego końca hali: zacięcie <= 2 s, skoki yaw < 5, ucieczka >= 10 m

### G-933 Zapis po końcu pościgu Tessen z żywym zaalarmowanym oddziałem rozjeżdża się po wczytaniu
- Ważność: S3 · Zasięg: zapis w dniu 3+ pościgu Tessen, posiłki ochrony
- Opis: Znalezione przy weryfikacji G-922 r3, także na main przed G-922 (91deba6): po wczytaniu hash inny, różnią się pole reinforcements i pozycje oddziału. Sondy: scratchpad/v-g922r3/.
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: zapis po końcu pościgu z żywym oddziałem: ten sam hash krok po kroku po wczytaniu
- 17.11 (orkiestrator): odtwarza się na main także z calmForSave i krokiem przed zapisem (sonda L1 weryfikatora G-922 r3, 11 odcinków, scratchpad/g933-sonda-L1.test.ts.txt, log g933-l1.log). Snapshot tuż po wczytaniu identyczny; różnica już w pierwszym kroku: strażnik posiłków security:1 w grze oryginalnej widzi Seki (lost 0, lastKnown na nią), we wczytanej nie (lost 1/60). Różnice encji po wczytaniu: inne id (1644/1645 kontra 1637/1638), inna kolejność w świecie (wczytane posiłki na początku), prevYaw, player.lastHitBy, combatant.engaged/melee.stunned/ai.sees undefined zamiast false. Kandydat: kolejność encji albo id posiłków odtworzonych z reinforcementsSnapshot zmienia wynik percepcji lub ruchu przy kilku strażnikach tuż przy Seki. Prosta sonda (oddział 2 przy Rynku, koniec pościgu, zapis) nie odtwarza. Do dalszej pracy, nie drobiazg.

### G-935 Patrol z trasą po tropie na innym poziomie nie wraca na trasę
- Ważność: S3 · Zasięg: patrole z ai.route na piętrach (W-3: P2 i kierownik zmiany na antresoli)
- Opis: Znalezione przy weryfikacji G-929: HoldPosition wraca przez walk.walkTo(pose.position) (ganger-ai-system.ts:163), a walkTo (ganger-walk.ts:165) chodzi tylko po swoim poziomie. P2 po tropie do (2522; 416) ląduje na parterze pod galerią (2547,3; 433,5) i tam zostaje. Także: trop na antresoli nad halą (nieosiągalny) zostawia P2 przy oknie galerii (z 430,7).
- Status: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: P2 po tropie na parterze wraca na trasę antresoli w 60 s
- 17.11 (orkiestrator, tryb bez agentów): sam powrót na trasę przez graf poziomów (routeAcrossLevels w HoldPosition) nie wystarcza. Sonda P2 (W3_PATROL_MEZZANINE, ziarno 3): z tropem do (2522; 416) schodzi i utyka na schodach w (2508,4; -27,6; 428,9), 1 m nad podłogą hali, z tropem na zawsze (head() bierze cel wprost, gdy heightApart > SAME_FLOOR, a pursueTo uznaje 1 m za to samo piętro, LEVEL_GAP 1,5 m); z tropem do (2510; 424) u stóp schodów nie rusza wcale. Naprawa wymaga zmian w ganger-walk (pursueTo/head na schodach) i pewnie zmienia złote hashe: osobna praca, nie drobiazg. Zmian nie wypchnięto.

### G-947 Ławki i pastorały planu na T0 przed Alchemią zdjęte przez bryły gry
- Ważność: S3 · Zasięg: T0 przed frontem Alchemii (x 388–436, z −3…28)
- Opis: Kontrola plan-prop-under-game (PR #803): 12 ręcznych punktów planu (inOsm: false) stoi tam, gdzie gra postawiła bryły C5 i O5, więc import je zawsze zdejmuje: ławki bench-west#0–3 (404,75; 0/6/12/18: podium C5, kolumna przejścia, skrzydło L1), bench-south#0–1 (388,5 i 394,5; −0,6: obrys frontu, podium), pastorały #1–4, #6, #7 ((401,5; −2,8), (388,5; 12), (406,6; 25), (412,5; 27,8), (435,4; 14), (429; 23,6)). Na T0 gra pokazuje 5 z 11 ławek i 3 z 9 pastorałów planu. Poprawka: przenieść punkty planu na wolne miejsca placu i tarasów albo usunąć z planu z wpisem w topografii.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (content/lublin plan, lublin-props.todo.json), tools/osm-import
- Naprawa po scaleniu O5 (feat/alchemia-o5-front zmienia front i tarasy L2), punkty rozstawić wtedy na nowym układzie; przegląd kuratora.
- O5 scalony (#805, 20.11): kurator potwierdził, że O5 nie zmienia liczby miejsc plan-prop-under-game (13 → 13). Naprawa po scaleniu #804 (te same pliki planu i tablic).

### G-949 Automat planu na Placu Łokietka na drodze do Bramy Krakowskiej, niewidoczny dla skanu
- Ważność: S4 · Zasięg: Plac Łokietka (440; −100)
- Opis: Znalezisko przy G-948: ręczny punkt planu street.vending-machines (440; −100) leży na drodze treści GATE_WALK; import przesuwa go na (439,6; −101), a gra go zdejmuje. Kontrola plan-prop-under-game go nie widzi, bo element przesunięty o więcej niż 0,1 m nie pasuje do punktu (MATCH). Poprawka: przenieść punkt poza drogę i poszerzyć dopasowanie kontroli o przesunięcie importu.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (content/lublin plan), tools/glitch-scan
- Kurator (przegląd G-948): street.vending-machines#3 leży na osi GATE_WALK (0,00 m), clearSpot przesuwa go o 1,08 m na (439,6; −101), nadal 1,03 m od osi, więc clearOfGame = false. Poprawka kontroli: dopasować punkt ręczny do najbliższego elementu tego samego rodzaju w LUBLIN_STREET_PROPS w promieniu 1,5 m, obecność w WORLD_STREET_PROPS sprawdzać dla niego z MATCH 0,1 m (baza 13 = 12 z G-947 + krakowskie-2-0 440,-100; wynik stały dla 1,5–3 m). Punkt przenieść dalej niż 1,5 m od osi, np. na zachodni bruk przy słupkach Królewskiej.

### G-950 Szeroki raster pościgu liczony w całości w jednym kroku przy zmianie piętra
- Ważność: S3 · Zasięg: pościgi po schodach i rampach (Alchemia: hala P0, rampa P−1)
- Opis: Pomiar agenta perf pościgu (20.11): w pościgu do hali (ziarno 3) szeroki raster piętra −6,25 powstaje w plasterkach (gotowy w kroku 303), ale napastnik schodzi w tym czasie na −6,5 i raster idzie do kosza; napastnik stoi ok. 60 kroków u stóp schodów (241–301), potem wideWay liczy raster −6,5 w całości w jednym kroku. W parkingu na rampie szerokie rastry −5,75, −6, −6,25, −6,5 liczone w całości w jednym kroku każdy (kroki 643, 667, 691, 717). W grze skoki klatki jak G-643 i postój napastnika. Poprawka: piętro rastra zaokrąglone do pasma (np. jeden raster na bieg schodów) albo zawsze w plasterkach; zmiana zachowania, osobny PR z testem.
- Status: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai (pościg, nav-share), packages/sim/src/world/nav.ts

### G-952 Auto rampy szarpie po objechaniu gracza
- Ważność: S4 · Zasięg: rampa P−1 Alchemii, trasa 109
- Opis: Pomiar agenta testu ramp-pass (20.11): po objechaniu gracza (x 411,05, z 8, kurs π) auto trzy razy staje i rusza przy s 33,4 (kroki 743–775). Do zbadania: histereza odstępu od ciała albo zmiana pasa po objeździe.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (systems/traffic-system.ts)

### G-954 Auto ruchu hamuje przed ciałem nad lub pod pasem
- Ważność: S4 · Zasięg: ruch uliczny pod pomostami i przy rampie P−1 (lookAhead, pushOut gracza)
- Opis: Znalezisko przy G-953 (20.11): lookAhead nie sprawdza wysokości, więc auto staje przed ciałem stojącym 4 m nad pasem w obrysie (sonda); na rampie P−1 może hamować przed ludźmi z parkingu nad nią. pushOut gracza też nie patrzy na wysokość (gracza nad lub pod autem może zepchnąć).
- Status: zgłoszone
- Pakiet właściciela: packages/sim (systems/traffic-system.ts)
- Etap 1 ADR-0136 (23.12): pushOut gracza sprawdza już wysokość; zostaje lookAhead.

### G-955 Chodnik Lubartowskiej zapada się w przejście rampy E Alchemii
- Ważność: S4 · Zasięg: Krakowskie, chodnik Lubartowskiej x 442,5–445, z 29–36
- Opis: Przegląd kuratora PR #816 (20.11): zachodnia krawędź chodnika (linia (442,6; 26,4)→(454,5; 61,5), 2,5 m) leży w komórce siatki między kolumną 442,5 (na rampie E) a 445 (na NMT): 0,38–0,50 m pod NMT, oś do 0,16 m, spadek w poprzek do 17%; #816 dokłada do 0,08 m. Poprawka: zagęścić siatkę pod wschodnim brzegiem rampy (siteGrid/flightGrid, FLIGHT_CELL), chodnik na NMT, uskok na ściankę oporową z balustradą wzdłuż x ok. 442,5 (wzorzec Arkad T-218, parapety P−1).
- Status: zgłoszone
- Pakiet właściciela: packages/sim (content/lublin teren, alchemia terraces)

### G-956 Nierówne stopnie rampy E Alchemii
- Ważność: S4 · Zasięg: rampa E Alchemii x 436,3–441,7, z 30–56
- Opis: Przegląd kuratora PR #816: stopnie idą za gruntem chodzonym (rampa pod padami, over false; linia T0 z 32,5 i przejście T1 łamią spadek): 0,098 / 0,184 / 0,269 / 0,269, 12 × 0,168, potem 0,199–0,245 i 0,095; lokalny spadek do 26,9% przy projektowanych 16,8%. Poprawka: EAST_RAMP z over: true i początkiem na linii siatki z 32,5 (precedens T-219, schody T1 → T2).
- Status: zgłoszone
- Pakiet właściciela: packages/sim (content/alchemia terraces, terrace-steps.ts)

### G-984 Goły pas przed fasadami na południu Placu Łokietka po zwężeniu Królewskiej (T-360)
- Ważność: S3 · Zasięg: ok. 44 m², x 427–437, z −136…−148, krakowskie-2-0
- Opis: Między ścieżką w232362953 a fasadami w66335319 i w66335268 pas 5–6 m bez gruntu; E3 kładło tu plac, T-360 i main nie. Ortofoto: kostka placu w cieniu budynku, dlatego bare-on-cover go nie zgłasza. Prawdopodobnie wypełnienie wysp grafu (ISLAND_MAX) albo kerbGaps po zmianie krawężnika. Przegląd kuratora E3, P2.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (streets/graph-bands)
- Test przyjęcia: punkty (432; −142), (431; −139), (434; −145) mają grunt square albo sidewalk

### G-985 Kawałek trawy na płytach chodnika przy (336; −230)
- Ważność: S4 · Zasięg: ok. 9 m², krakowskie-2-0
- Opis: Graf kładzie trawnik x 335–338, z −230…−233 przy narożniku budynku; ortofoto 2025-04 pokazuje tam płyty chodnika. Przegląd kuratora E3, P11.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (streets)

### G-986 Rząd słupków z łańcuchem przerwany na łuku narożnika Placu Wolności z Dolną Panny Marii
- Ważność: S4 · Zasięg: (324–331; −178…−186), krakowskie-2-0
- Opis: Ortofoto 2025-04: jeden rząd z łańcuchem po łuku krawężnika (r ok. 5–6 m), ok. 7 słupków co 1,2 m od (324,9; −178,9) do (329,8; −185,6). Gra (main i graf) przerywa rząd na narożniku przerwami 2,8–3,8 m. Przegląd kuratora E3, P8.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (props kerb rows)

### G-987 Zebra na Placu Łokietka 3 m zamiast 9 m
- Ważność: S4 · Zasięg: Plac Łokietka (443; −94,5)
- Opis: Przejście n481931007 w grze ma 3 m i jest skręcone o ok. 7°; ortofoto 2025-04: 9 m (z −89,6…−98,6), krawędzie prostopadłe do jezdni. Szerokość z domyślnej, OSM nie ma width. Przegląd kuratora E3, P7.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (zebra-fit)

### G-988 Plac z reguły gołej ziemi o 8 cm niżej od chodnika grafu przy zachodnim chodniku Lubartowskiej
- Ważność: S4 · Zasięg: x 421–431, z −57…−25, krakowskie-2-0 (ok. 168 m²); ta sama klasa co sidewalk-step na main
- Opis: Po zwężeniu Lubartowskiej (T-360) chodnik grafu kończy się na dalszej krawędzi zmapowanego chodnika w1054482102, a resztę do fasad kładzie reguła gołej ziemi z ortofoto jako square (0,08 m) obok sidewalk (0,16 m): uskok wzdłuż x ≈ 430,5. Ortofoto 2025-04: jedna płaska nawierzchnia od krawężnika do fasad, plac w kratę dopiero od z ok. −33. Poprawka: wypełnienie, które styka się z chodnikiem grafu, kładzione jako sidewalk (square tylko przy placu z mapy); wymaga oznaczenia chodników grafu w tablicach. Szew 0,05 m z tego samego miejsca naprawiony (łączenie stykających się kawałków chodnika). Przegląd kuratora E3, P1.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (bare-cover, streets/graph-bands)
- Klucze skanu: sidewalk-step krakowskie-2-0 442,-54
- 27.11: szew 0,05 m z tego samego miejsca (dwa kawałki chodnika grafu ze wspólną ukośną granicą opisaną różnymi wierzchołkami, zaokrąglane osobno do 0,1 m) zostaje. Trzy próby wycofane: łączenie stykających się kawałków przed zaokrągleniem (+23 kerb-gap-bare w dzielnicy przez otwarcie o THIN), łączenie tylko czystych po zaokrągleniu (szew wraca), zakładka 0,06 m (+4 ground-ring-self-cross, +14 kerb-gap-bare). Poprawka u źródła: wspólna granica kawałków z jednego podziału (te same wierzchołki). Miejsca: landuse-bare, bare-on-cover i ground-strip-gap przy (430–432; −82…−57).
- 27.11 (później): szew 0,05 m naprawiony u źródła: wspólne wierzchołki T-połączeń kawałków grafu (weldTJunctions, wzorzec tjunc.c z qbsp), test t-junctions; przy okazji kerb-gap-bare w dzielnicy 702 -> 642. Zostaje uskok 8 cm placu z reguły gołej ziemi.

### G-991 Uskok terenu za końcami pomostów mostów na Mełgiewskiej i Andersa (graf E4)
- Ważność: S3 · Zasięg: 4 miejsca deck-abutment-step: (2443,6–2444,5; 241,5–242), (2413,3–2415,8; 310,8–311,6), (2416,8–2418,8; 328,4–329,1), (2440,3–2441,6; 429–429,8)
- Opis: Na próbie E4 grunt 0,3 m za końcem pomostu leży 0,3–2,0 m niżej niż pomost; złącze jezdni grafu z końcem pomostu (streets/abutment-joints.ts) kładzie asfalt 10 m dalej, ale nie podnosi terenu. Na main tych miejsc nie ma. Przegląd kuratora E4, P7.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (streets/abutment-joints, teren pomostów)
- Test przyjęcia: deck-abutment-step bez kluczy w nabrzeze-0-0 i nabrzeze-0-1
- Klucze skanu: deck-abutment-step nabrzeze-0-0 2444,242; deck-abutment-step nabrzeze-0-1 2415,311; deck-abutment-step nabrzeze-0-1 2418,329; deck-abutment-step nabrzeze-0-1 2441,429
- Po E4 (#1096, 28.11) klucze skanu tego wpisu zniknęły z bazy main (g-sieve): do sprawdzenia przez kuratora, czy naprawione, czy tylko przesunięte.
- 29.11 (g-sieve po #1149): zniknęło tylko nabrzeze-0-0 2444,242; trzy miejsca w nabrzeze-0-1 są nadal w bazie na siatce 10 m (2410,310, 2410,320, 2440,420). Wcześniejszy dopisek „wszystkie zniknęły” wynikał z błędu g-sieve (porównanie bez siatki).

### G-992 Przystanek przy Lubartowskiej (702; 692) na kawałku jezdni wypełnienia zamiast na chodniku
- Ważność: S4 · Zasięg: podzamcze-0-2 (701,9; 691,9)
- Opis: Na próbie E4 pod przystankiem leży road (wypełnienie), na main sidewalk; ortofoto 2025-04: chodnik z kostki z wiatą i czekającymi. Przegląd kuratora E4, P7.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (streets)
- Klucze skanu: bus-stop-on-fill podzamcze-0-2 702,692

### G-993 Sygnalizatory reguły G-825 r3 przeskakują między narożnikami węzła, ok. 10 m od słupa
- Ważność: S4 · Zasięg: 6 węzłów: n304514596, n2348421821, n1838236176, n646753017, n2328762095, n481919937
- Opis: Reguła najbliższego chodnika daje na main i na grafie E4 pozycje po przeciwnych stronach węzła, 4–10 m od niego; ortofoto 2025-04 przy Rondzie Cybulskiego: słup na wysepce przy węźle (2464,7; 242,1), pozycja E4 na asfalcie za łukiem narożnika. Poprawka: słup przy krawężniku na prostopadłej z węzła po stronie ruchu, do półszerokości jezdni + 2 m od węzła, na wysepce, jeśli jest. Przegląd kuratora E4, P8.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (props-place)
- Test przyjęcia: każdy sygnalizator do półszerokości jezdni + 3 m od swojego węzła OSM

### G-994 Wyspa malowana Ronda Dmowskiego jako chodnik z krawężnikiem
- Ważność: S4 · Zasięg: (1056–1060; 297–326), ok. 120 m²
- Opis: Pas ukośnych linii za prawą linią krawędziową w184191188 to na ortofoto 2025-04 asfalt w poziomie jezdni; E4 kładzie sidewalk (krawężnik 0,16 m), main square. Przegląd kuratora E4, P10.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Kurator po E4 28.11: ta sama klasa na Rondzie Mohyły w330086796 (+3,2…+7,0 od osi, ok. 45 m × 3,8 m) i przy ul. Podzamcze w1004768546 (−2,7…−5, (1083–1086; 570–600)); wyjątki KERBS_CHECKED biorą tam same pasy ruchu.

### G-995 Opaska betonowa przy krawężniku ulic grafu leży jako trawnik
- Ważność: S4 · Zasięg: Turystyczna w90972510 (2546–2567; 272–302), (1077–1078; 492–499), wjazd (813–815; 747–751)
- Opis: Na ortofoto PZGiK 2025-04 między krawężnikiem a trawą jest jasna opaska z betonu albo kostki 0,6–2 m; graf E4 kładzie trawnik (vergeOf) od samego krawężnika. Reguła: trawnik od miejsca, gdzie ortofoto przechodzi w zieleń, pas kostki szerszy niż 0,5 m jako square. Przegląd kuratora E4, runda 2, R2-P6.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (streets/graph-bands)
- Miejsca skanu (komórki 10 m): lawn-strip-on-paving nabrzeze-1-1 2540..2550,270..280; 2550..2560,290..300; 2560..2570,290..300; 2560..2570,300..310; podzamcze-2-1 1070..1080,490..500; podzamcze-1-2 810..820,740..750; 810..820,750..760.
- Kurator 28.11 noc: Turystyczna w384719820 strona NW s10–s18 (2490–2510; 316–340), opaska betonowa +5,6…+6,8 m od osi jako trawnik od samego krawężnika (T-383; na main trawnik od +6,0). Klucze lawn-on-leafoff-paving nabrzeze-0-1 2490,320; nabrzeze-0-1 2490,330; nabrzeze-1-1 2500,330 należą do tej klasy, nie do G-824.

### G-996 Łącznica Al. Solidarności w60149306 na czubku trawiastej wysepki
- Ważność: S4 · Zasięg: (520–524; 387,5–389,5), ok. 4 m², podzamcze-0-1
- Opis: BDOT10k 10 m przy łącznicy dwupasowej: jezdnia grafu E4 wchodzi 1–1,5 m na wysepkę z trawą (ortofoto 2025-04); na main trawa i plac. Do pomiaru łącznicy i wyjątku KERBS_CHECKED. Przegląd kuratora E4, runda 2, R2-P5.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (streets)
- Miejsca skanu (komórki 10 m): lane-place-on-green podzamcze-0-1 520..530,380..390 i 520..530,390..400.

### G-998 Pas postojowy Placu Zamkowego pod chodnikiem grafu
- Ważność: S4 · Zasięg: Plac Zamkowy w364239030 (744–746; 296–318), ok. 50 m², podzamcze-1-0
- Opis: Na grafie E4 między aleją a wschodnim krawężnikiem (−7,4 m od osi) leży chodnik −6,6…−4,3 z krawężnikiem; na ortofoto PZGiK 2025-04 to kostka placu z autami parkującymi równolegle. Jedna szerokość jezdni nie pasuje, bo przy zebrze jezdnia ma 8,8 m. Poprawka: pas postojowy jako obszar parkingu z ortofoto (ADDED_AREAS, wzorzec T-164) z pierwszeństwem nad pasem chodnika grafu. Przegląd kuratora po E4.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (corrections, streets/graph-bands)

### G-1000 Kliny chodnika grafu na pasie wewnętrznym Ronda Mohyły
- Ważność: S4 · Zasięg: Rondo Mohyły w330086796, złącza z sąsiednimi odcinkami ronda: (1088–1101; 448–461) ok. 41 m² i (1110–1119; 448–458) ok. 13 m², podzamcze-2-1
- Opis: Po wyjątku KERBS_CHECKED T-382 (7 m, same pasy) wyspa grafu między pasmami odcinków ronda leży jako chodnik z krawężnikiem na pasie wewnętrznym; na ortofoto PZGiK 2025-04 asfalt z przerywaną linią pasa. Zachodni klin +23 m² wobec main (część z ≥ 452 była na main), wschodni nowy (na main jezdnia na trawniku). Linie pasów ruchu go nie przecinają. Poprawka: wyspa grafu na asfalcie ortofoto, dotykająca jezdni z dwóch stron, jako road (reguła dla miasta, rodzina G-994). Przegląd kuratora wdrożenia wyjątków po E4.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (streets/graph-bands)
- Klucze skanu: kerb-jag podzamcze-2-1 1080,450; kerb-gap-bare podzamcze-2-1 1110,440; kerb-gap-bare podzamcze-2-1 1110,450

### G-1002 Słupki OSM 3 Maja na krawędzi jezdni po wyjątku T-380
- Ważność: S4 · Zasięg: 3 Maja w757848901, n7077680591, n7077680592, n7077680593 (−117,0…−116,9; −3,3…1,9), krakowskie-0-1
- Opis: Krawężnik zachodni wyjątku T-380 (−6,0 m od osi, zgodny z ortofoto) leży na x −117,1; słupki w punktach OSM stoją 0,06–0,23 m w jezdni. Na ortofoto PZGiK 2025-04 słupki są w cieniu na −6,6 m od osi, ok. 0,5 m za krawężnikiem: OSM jest przesunięty o ok. 0,5 m. Poprawka: słupek OSM w jezdni do 0,5 m od krawężnika odsunąć za krawężnik (rozstawienie, jak G-830). Przegląd kuratora wdrożenia wyjątków po E4.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import (props-place)

### G-1003 Postać z rozkładu w trakcie spadania: wczytana gra rozjeżdża się w pierwszym kroku
- Ważność: S4 · Zasięg: postacie z rozkładem dnia postawione poza podłogą (wariant planu albo stop w powietrzu); dziś żaden plan gry, wykryte sondą
- Opis: Sonda weryfikatora etapu 1 ADR-0108 (28.11): wariant planu Oyajiego 12 m na wschód od lady stawia go w powietrzu za płytą P3; zapis w trakcie spadania i wczytanie rozjeżdżają się już w pierwszym kroku, bo stan spadania postaci (fall) nie trafia do EntitySnapshot. Przy wariantach na płycie (2, 4, 6 m) rozjazdu nie ma. Nie sprawdzone na main.
- Status: zgłoszone (28.11, weryfikator ADR-0108 e1)
- Pakiet właściciela: packages/sim/src/world
- Test przyjęcia: zapis postaci w trakcie spadania i wczytanie dają ten sam hash po N krokach; treść wariantów rozkładu stawia postacie na podłodze

### G-1007 Trasy 76 i 77 jadą czołowo po jednej linii na Ruskiej
- Ważność: S3 · Zasięg: Ruska x 1000–1035, podzamcze-2-1; traffic-junction-drive ziarna 9 i 11 (zakleszczenia po 58 s), także na main
- Opis: Pas trasy 76 po zmianie pasa (G-989) i pas trasy 77 leżą na jednej linii w przeciwnych kierunkach; auta spotykają się czołowo i stoją. Znalezione przy G-999 (28.11).
- Status: zgłoszone (29.11, przy G-999)
- Pakiet właściciela: packages/sim (content/traffic, traffic-drops)
- Test przyjęcia: traffic-junction-drive „by Ruska and Lwowska” ziarna 9 i 11 bez zakleszczeń dłuższych niż próg

### G-1004 Załamanie pasa trasy 69 na narożniku SW Ronda Dmowskiego
- Ważność: S3 · Zasięg: (1049,6; 282,8), podzamcze-2-0; na main 1 kolizja na 12 ziaren, z szerokością T-381 8
- Opis: Pas trasy 69 ma tam załamanie ok. 60°, auto wjeżdża w stojące auto trasy 50. Znalezione przy G-999 (28.11).
- Status: zgłoszone (29.11, przy G-999)
- Pakiet właściciela: packages/sim (content/traffic)
- Test przyjęcia: traffic-junction-drive: bez kolizji tras 69 i 50 przy (1049,6; 282,8) na 12 ziarnach
- Weryfikator #1114 (29.11): po poprawce G-999 rondo przestaje się korkować (sonda (1075; 285), 12 ziaren: stanie 7444 → 4657 s), a kolizje przy tym narożniku rosną 13 → 22 (trasy 69/50, 69/11 w (1049,6; 282,8), 77/51 w (1052,8; 283,2)); żadnej nie poprzedza pominięcie ustępowania. Do testu przyjęcia: kontrola drive(…, 1075, 285) w traffic-junction-drive.

### G-1005 Kolizje tras 69 i 64 przy (1095; 270)
- Ważność: S4 · Zasięg: (1095; 270), Rondo Dmowskiego, także na main
- Opis: Auta tras 69 i 64 zderzają się w tym miejscu w traffic-junction-drive. Znalezione przy G-999 (28.11).
- Status: zgłoszone (29.11, przy G-999)
- Pakiet właściciela: packages/sim (systems/traffic)
- Test przyjęcia: traffic-junction-drive bez kolizji tras 69 i 64 przy (1095; 270)

### G-1006 Wyjątki KERBS_CHECKED Dmowskiego i ul. Podzamcze ruszają obrysy 400 m dalej
- Ważność: S3 · Zasięg: podzamcze (całe), nabrzeze-0-1; kiosk przy parkingu w227679484, nowa goła próbka (640,75; 566,25)
- Opis: osm:build z wpisami w330086794 (T-381) i w1004768546 (T-384) przesuwa obrysy w całym Podzamczu i w nabrzeze-0-1 o 0,01–0,1 m, ok. 400 m od obu dróg; landuse-bare-podzamcze (kioski) pada 3 przy progu 2. Zmiana dwóch dróg nie powinna ruszać geometrii daleko od nich (nielokalność, jak roadStations w E3). Blokuje powrót T-381 i T-384.
- Status: zgłoszone (29.11, przy G-999)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: z oboma wpisami obrysy dalej niż 50 m od obu dróg bez zmian; landuse-bare-podzamcze zielony
- Sonda 29.11 (orkiestrator): z wpisami T-381 i T-384 zmienia się m.in. trawa Nabrzeża ok. 1,5 km dalej, np. ring przy (2390; 380): zostaje wierzchołek (2389,8; 353,5), 0,056 m od prostej krawędzi, który bez wpisów usuwa simplifyRing (tolerancja 0,3, removeCollinear 0,02). Kanoniczny start pierścienia przed Douglas–Peuckerem (próba, niescalona) tego nie zmienia: ta sama różnica 36 linii w nabrzeze.generated.ts. Do sprawdzenia: czy ten ring z wpisami idzie przez simplifyRing (holed? powrót do oryginału przez selfIntersects?) i czy jego wejście (difference z sumą pasm ulic dzielnicy) ma z wpisami inne wierzchołki.
- Druga sonda 29.11: log w simplifyRing dla pierścieni z wierzchołkiem przy (2389,8; 353,5) nie złapał żadnego wywołania ani na main, ani z wpisami. Ten pierścień nie przechodzi przez simplifyRing (np. droga holed albo inny etap), więc dodatkowy wierzchołek przychodzi z wejścia: operacji clippera na pasmach albo trawie dzielnicy. Następny krok: zrzut pasma trawy przed chunkGround w obu wariantach.

### G-1012 Lokalny podgląd gry pod SwiftShaderem często nie zgłasza gotowości (ready) w 15 min
- Ważność: S4 · Zasięg: narzędzia: zrzuty i e2e w kontenerze sesji (vite preview + chromium SwiftShader), ok. 4 z 6 prób 29.11
- Opis: window.__seki.ready (scene.executeWhenReady) nie przychodzi przez 15 min w ok. 2/3 prób, a w pozostałych przychodzi po ok. 105 s. Sonda 29.11: brak wiszących żądań sieci, brak pageerror, maszyna bezczynna, więc przyczyna leży w scenie (materiał albo efekt nigdy isReady pod SwiftShaderem). W CI rozruch przechodzi. Skutek: zrzuty wyglądu (umiejętność glitch-shots) trzeba ponawiać po kilka razy.
- Status: zgłoszone (29.11, orkiestrator przy zrzutach Wiernych hologramu)
- Pakiet właściciela: packages/app (rozruch), e2e (QA)
- Test przyjęcia: 10 kolejnych rozruchów podglądu w kontenerze daje ready w 180 s; ślad, który materiał albo efekt nie jest gotowy
- 29.11: ten sam objaw w CI: fpp-hands i npr-perf (TPP) bez ready w 60 s na #1122 i #1138; po jednym ponowieniu oba zielone.

### G-1014 Ekipy zleceń pojawiają się przy graczu po przyjęciu i nie dają drogi cichej
- Ważność: S3 · Zasięg: wszystkie zlecenia; zgłoszone przy zleceniach Hany (retrieve, protect): postacie pojawiają się na miejscu i od razu otwierają konflikt
- Opis: Zgłoszenie użytkownika 29.11: postacie zleceń Hany powstają na miejscu, otwierając konflikt (eskorta pod nosem); powinny powstawać gdzie indziej, a miejsce ma pozwalać przejść zlecenie cicho i głośno. Dotyczy wszystkich zleceń. Ekipa powstaje po przyjęciu przez streamer (contract-system.ts, spawnWaiting) w stałych punktach (market.ts TARG_CONTRACT_SITE_SPAWNS, contract-plans.ts SITE_PLANS). Wzorce: spawn poza polem widzenia gracza z minimalną odległością (AI Director, Left 4 Dead); starcie z wieloma podejściami, cichym i głośnym (immersive sim: Deus Ex, Dishonored). Audyt miejsc w toku (łowca, 29.11).
- Status: zgłoszone (29.11, użytkownik)
- Pakiet właściciela: packages/sim (content: market.ts, contract-plans.ts; systems: contract-system), packages/core (contracts)
- Test przyjęcia: każda postać ekipy przy przyjęciu poza wzrokiem gracza i dalej niż ustalona odległość; każde miejsce ma drogę do celu poza stożkami widzenia strażników i front do wejścia głośno
- 29.11 audyt łowcy (sondy sim, wyniki w scratchpadzie sesji contract-spawns/): ekipa powstaje przy przyjęciu, gdy chunk miejsca jest załadowany (gracz w 30 m od granic), inaczej przy pierwszym załadowaniu; reguły widoczności i dystansu nie ma. Od zleceniodawcy żadna ekipa nie jest widoczna (ściany, piętra). Naruszenia: protect raid_east 10,5 m od Hany (piętro wyżej), raid po 6,5/9,5 s, ekipa przy Oyajim po ok. 17 s, a gracz ma do niego 32 m i trzy piętra (brak czasu na przygotowanie); koi_back 24,6 m za ścianą baru. Drogi ciche (36 kierunków, stożki widzenia): tessen_office 0 z 2, kanal_bridge 0 z 9 stojąc (5 w kucki), hebi_stash: skrzynia w stożkach strażników 4–5,5 m od nich (alarm 4 z 4 po 1,5 s przy skrzyni), cicho tylko z hakami hook_retrieve_1/2. Retrieve: samo wzięcie skrzyni nie wywołuje pościgu; pierwsze zlecenie 0 z 24; z wariacją 5 z 12 (42%): modyfikator ambush (2 osoby) albo zwrot setup (3), zasadzka od razu alerted, jeden z punktów (418,6; 66) 9,4 m od Hany na drodze powrotu.
- 29.11 etap 1 ADR-0110 (gałąź feat/adr0110-testy-starc): trzy rodzaje skanu glitchy z bazą znanych naruszeń (tylko spada), w tools/glitch-scan/test/contract-world.ts i contract-sites.ts. contract-spawn-in-sight (reguła 1: widać ze stanowiska zleceniodawcy albo bliżej niż 25 m i mniej niż piętro 3 m): 24 naruszenia w 23 kluczach (koi_back 6 punktów 19,4–24,6 m od Kaito; hebi_stash zasadzka 418,6; 66 9,4 m od Hany oraz czujka i dwie zasadzki na T2 widoczne; czujki raid_north i raid_east; tessen_office 4 i quay_terminal 9 punktów widocznych od Genzō). contract-no-quiet-way (reguła 4, raster nawigacji, stożki w kucki): 2 (? hebi_stash, ? tessen_office). contract-no-loud-front (front 15–30 m z osłoną i widokiem): 4 (? koi_back, ? south_gate, ? hebi_stash, ? tessen_office). raid_east (P2, 8,7 m nad Haną, niewidoczny) reguły 1 nie łamie, jego kłopot to czas (reguła 2, etap 2); kanal_bridge ma drogę cichą w kucki.
- 29.11 etap 2a ADR-0110 (gałąź feat/adr0110-zasadzka): zasadzka po zleceniu (ambush, zwrot setup) powstaje niezaalarmowana jak strażnik na posterunku, we wszystkich miejscach (contract-plan.ts). Nowe punkty hebi_stash poza wzrokiem Hany i ponad 25 m od niej: T2 na południe od włazu (443,5; 87,2), przekop P-2 przy wyjściu na T2 (417,6; 95,5) i (418,2; 91,0). Test contract-ambush.test.ts: przed 4 z 4 czerwone, po 4 z 4 zielone (gracz w kucki wraca włazem do Hany, zasadzka niezaalarmowana; idąc wprost na nią zostaje zauważony); także ziarno 11 i lockdown. contract-spawn-in-sight 23 -> 20 kluczy (znikają 419,66; 446,100; 439,101). Zapowiedź: brief.modifier.ambush wskazuje drogę powrotną, cel i dziennik po wykonaniu zlecenia z ambush albo setup mówią, że ktoś czeka (contract.objective.clearedAmbush, journal.returnPastAmbush). Zostaje na etap 2/3: strażnicy skrytki widzą gracza przy skrzyni i ich strzały budzą zasadzkę (contract-no-quiet-way hebi_stash), czujka hebi-lookout ma wyjście z włazu w stożku; zasadzki koi_back (300,-110: 19-25 m od Kaito) i quay_terminal (3 punkty widoczne od Genzō) bez zmiany punktów; zasadzki eliminate stoją przy celach i widzą gracza zaraz po pojawieniu się (brak czekania z pkt 1 w grze).
- Etap 2a scalony w #1171 (29.11): zasadzka niezaalarmowana, punkty hebi_stash na drodze powrotu, zapowiedź w celu i dzienniku tylko w rodzajach z ambush (B1 weryfikatora: setup w protect, escort i infiltrate nie zapowiada nikogo). Zostaje: strażnicy skrytki widzą gracza przy skrzyni i ich strzały budzą zasadzkę (etap 2c, G-1024), czujka hebi-lookout przy włazie, koi_back i quay_terminal (etap 3).
- 29.11 etap 2b ADR-0110 (gałąź feat/adr0110-rajd): fala rajdu na Oyajiego pojawia się, gdy gracz wejdzie w strefę 15 m przy jego stanowisku na P3 (|dy| < 1,5 m), albo po 45 s od przyjęcia, i tylko gdy gracz nie widzi żadnego jej punktu (world/crew-arrival.ts, wzorzec AI Director z Left 4 Dead, punkty stałe z treści). Nowe punkty: raid_north na P-1 przy alejce pokładu (402; 20-22,8), raid_east na chodniku Lubartowskiej (440,6; 18-24), oba w pasie targu, ponad 25 m od Hany i poza jej wzrokiem. Test contract-raid.test.ts: przed 5 z 5 czerwonych (fala po 6,5/9,5 s, gdy gracz jest na P0/P1; kontakt 5,3/8,6 s po pojawieniu się), po 5 z 5 zielonych (gracz biegnący od Hany wchodzi w strefę po 14,3 s; kontakt po 17,5 s raid_east i 18,5 s raid_north, ziarna 1-3, 5, 7-9, 12). Zostaje: zapowiedź „przygotuj się” w HUD (brak), opisy miejsc contract.site.raid_* mówią o schodach trzonów, a fala idzie schodami ruchomymi.
- Etap 2b scalony w #1186 (29.11): fala rajdu na Oyajiego po dojściu gracza w strefę 15 m na P3 albo po 45 s, poza jego wzrokiem; kontakt po 16,2–20,8 s od pojawienia (podest nad schodami ruchomymi, galeria, lada); punkty raid_east na chodniku Lubartowskiej (440,6; 4–12). Zostaje: zapowiedź w HUD przed atakiem, opisy contract.site.raid_* (schody trzonów), etap 2c (skrytka Hebi).

### G-1020 Trzy stojaki rowerowe stawiają rower 0,17–0,21 m od ściany
- Ważność: S4 · Zasięg: stojaki (704,5; 136,0) przed Bramą Grodzką, (245,9; −201,7), (665,5; 72,7), (853,2; 241,2)
- Opis: Sonda łowcy (29.11): rower na stojaku stoi prostopadle do ściany, a odstęp stojaka od ściany (bike-rack 1,1 w props-kinds.ts:180) nie liczy długości roweru, więc koło dochodzi do 0,17–0,21 m od elewacji; przy Bramie Grodzkiej 0,37 m. Możliwa przyczyna zgłoszenia użytkownika o źle ustawionych rowerach w kącie przed Bramą Grodzką; czeka na jego zrzut albo opis. Propozycja: obrót stojaka równolegle do ściany albo odstęp z długości roweru.
- Status: zgłoszone (29.11, łowca; czeka na potwierdzenie użytkownika)
- Pakiet właściciela: tools/osm-import (rozstawienie stojaków)
- Test przyjęcia: minWallToBike co najmniej 0,6 m dla (704,5; 136) i żaden rower bliżej niż 0,3 m od ściany w całym mieście

### G-1021 Otwór schodów do P-2 jest dla auta gracza pełną podłogą fartucha P-1
- Ważność: S4 · Zasięg: fartuch P-1 Alchemii, otwór P1_STAIR_DOWN
- Opis: Znalezisko naprawiacza i weryfikatora G-1016 (#1168): p1DriveFloor nie wycina otworu schodów P1_STAIR_DOWN, więc auto gracza, które od #1168 zjeżdża na P-1, przejeżdża nad otworem jak po podłodze. Wydzielone z G-1017.
- Status: zgłoszone (29.11, weryfikator #1168)
- Pakiet właściciela: packages/sim (content/alchemia/parking.ts)
- Test przyjęcia: auto gracza nad otworem P1_STAIR_DOWN nie ma podłoża p1DriveFloor (zatrzymuje je krawędź albo bariera)

### G-1023 Meble ulicy stoją pod nawierzchnią o SURFACE_LIFT, a prop-sunk mierzy bez podniesienia
- Ważność: S4 · Zasięg: meble na bruku i chodnikach w całym mieście
- Opis: Sonda naprawiacza G-1019 (29.11): mebel stoi na groundY, a nawierzchnię rysuje się na groundY + SURFACE_LIFT (bruk 8 cm, chodnik 16 cm), np. stojak (15; 119,3) 0,16 m pod chodnikiem. Kontrola prop-sunk porównuje z groundY bez podniesienia, więc tego nie widzi; G-258 mógł zostać zamknięty za wcześnie.
- Status: zgłoszone (29.11, naprawiacz G-1019)
- Pakiet właściciela: packages/sim (street-props.ts) albo packages/engine; kontrola tools/glitch-scan/test/prop-sunk.ts
- Test przyjęcia: prop-sunk liczy zagłębienie względem wysokości rysowanej nawierzchni (groundY + lift); stojak (15; 119,3) stoi na chodniku ±0,02 m

### G-1025 Długi skaner (ponad ok. 16 s): auta poza wzrokiem co kilka sekund przeskakują RESYNC do przodu
- Ważność: S4 · Zasięg: ruch uliczny przy skanerze trzymanym ponad ok. 16 s
- Opis: Sonda weryfikatora #1173 (29.11): 40 s skanera, ziarna 3, 77, 101, 2024: 31–35 przeskoków RESYNC (przed G-1018 14–20, bez skanera 0), 3–5 z nich zaczyna się albo kończy w stożku widoku z czystą linią wzroku dalej niż 156 m (watched sprawdza tylko pozycję startu i zasięg radius × SEEN_SHARE). W oknie 20–24 s mediana drogi 1,21–1,67. Propozycja: w spowolnieniu po BEHIND_MAX wstrzymać RESYNC albo nie liczyć opóźnienia narosłego ponad limit.
- Status: zgłoszone (29.11, weryfikator #1173)
- Pakiet właściciela: packages/sim (systems/traffic-system.ts)
- Test przyjęcia: kairos-traffic.test.ts: 40 s skanera, przeskoki RESYNC najwyżej tyle co bez skanera w tym samym czasie gry, żaden w stożku widoku z czystą linią wzroku

### G-1026 Warunek zasadzki liczony w sim osobno od endsInAmbush w core
- Ważność: S4 · Zasięg: zlecenia z zasadzką (modyfikator ambush, zwrot setup)
- Opis: Znalezisko weryfikatora #1171 (29.11): to, czy zasadzka stoi, sim liczy w trzech miejscach (contract-plan.ts:157 hasAmbush, :169 planExtras, contract-plan-system.ts:70) bez warunku rodzaju z KIND_MODIFIERS, a zapowiedź w HUD i dzienniku daje core endsInAmbush z tym warunkiem. Dziś zgodne (sonda 200 ziaren × 10 id: 0 rozjazdów), ale dodanie punktów zasadzki rodzajowi bez ambush w KIND_MODIFIERS postawi zasadzkę bez zapowiedzi. Propozycja: sim pyta endsInAmbush.
- Status: zgłoszone (29.11, weryfikator #1171)
- Pakiet właściciela: packages/sim (systems/contract-plan.ts, contract-plan-system.ts)
- Test przyjęcia: test sim: dla każdej pary rodzaj i miejsce zasadzka stoi wtedy i tylko wtedy, gdy endsInAmbush daje true

### G-1027 Kontrola bike-wheel-floating nie widzi zakopanych opon ani rowerów proceduralnych z telefonu
- Ważność: S4 · Zasięg: stojaki rowerowe w całym mieście (skan glitchy)
- Opis: Uwaga weryfikatora #1174 (29.11): kontrola skanu liczy tylko opony w powietrzu i tylko modele z street-props.glb. Zakopanie opony w gruncie i rowery proceduralne (telefon) pilnuje dziś tylko rack-tilt.test.ts na sztucznym gruncie. Po G-1019 w mieście: model najgłębiej 0,008 m w gruncie, rowery proceduralne 5–15 mm.
- Status: zgłoszone (29.11, weryfikator #1174)
- Pakiet właściciela: tools/glitch-scan (test/bike-wheels.ts)
- Test przyjęcia: kontrola liczy też oponę ponad 0,05 m w gruncie i rowery proceduralne; baza 0

### G-1028 Meble i obiekty bez bryły kolizji: audyt całego miasta
- Ważność: S3 · Zasięg: całe miasto: meble uliczne, detal miejsc, wnętrza
- Opis: Zgłoszenie użytkownika 29.11: wszystkie słupki mają mieć kolizje; sprawdzić, gdzie jeszcze brakuje kolizji. Pomiar wstępny: słupki z tabeli mebli (2608) mają bryłę w furniture.ts (PARTS), ale bez bryły są m.in. figure 352, shrubs 299 (żywopłoty i krzewy), lamp-wall-lantern 191, granite-block 72, cafe-garden 37 (stoliki i krzesła), a-frame-sign 30, bus-stop 18, floodlight 15, planter 12, fountain-jets 11. Nie sprawdzone: słupki i meble spoza tabeli (detal miejsc gry, przejścia, Alchemia, wnętrza, dressing pomieszczeń), rysowane w engine bez odpowiednika w sim.
- Status: zgłoszone (29.11, użytkownik; pomiar orkiestratora)
- Pakiet właściciela: packages/sim (content/lublin/furniture.ts PARTS, content/*), packages/engine (rysowane bez bryły)
- Test przyjęcia: kontrola skanu: każdy rysowany obiekt stały wyższy niż ok. 0,3 m i szerszy niż ok. 0,1 m ma bryłę w sim albo jest na liście świadomie przechodnich (np. fontanna, wiszące, płaskie); baza tylko spada
- Audyt łowcy 29.11: słupki z bryłą 2590 z 2590 (próba ruchu 14 z 14 zablokowanych), jedyne źródło słupków to StreetPropItem bollard; pojazdy 320, drzewa 2032, bariery (poza otworami bram), rusztowania i kontenery mają bryły. Braki rozpisane: G-1034 łańcuchy słupków, G-1035 krzewy, figury i siedziska, G-1036 przystanki, potykacze, donice i ogródki, G-1037 drobne meble i detal. Kontrola skanu: solid-missing (próg 0,45 m = STEP_HEIGHT zamiast 0,3, ok. 863 miejsc dziś) i chain-walkable (1608 odcinków), baza tylko spada.

### G-1029 Auto gracza przy wschodniej ścianie rampy P-1 staje w otwartej części
- Ważność: S4 · Zasięg: rampa P-1 Alchemii, pas x 416,5–418 (chodnik rampy), z −0,3
- Opis: Sonda naprawiacza G-1017 (29.11): sedan z (417; −14), gaz 0,5, zjeżdża do x 415,8 i staje przy z −0,3 (y −2,32), także na main. Przyczyna do ustalenia: ściana i parapet albo krawędź chodnika rampy (walk 416,5).
- Status: zgłoszone (29.11, naprawiacz G-1017)
- Pakiet właściciela: packages/sim (world/vehicle, content/alchemia/parking.ts)
- Test przyjęcia: auto z (417; −14) z gazem 0,5 dojeżdża do stopy rampy albo jedzie wzdłuż ściany bez zatrzymania

### G-1030 Cywile uciekają od strzału przez piętra i stropy
- Ważność: S4 · Zasięg: całe miasto, miejsca na kilku poziomach
- Opis: Znalezisko naprawiacza G-1024 (29.11): react w packages/sim/src/systems/crime-system.ts liczy promień zakłócenia gunshot w poziomie, bez poziomu i linii wzroku; siostrzany przypadek G-1024 (alarm gangu), którego poprawka (poziom plus clearSight) da się tu powtórzyć.
- Status: zgłoszone (29.11, naprawiacz G-1024)
- Pakiet właściciela: packages/sim (systems/crime-system.ts)
- Test przyjęcia: strzał piętro wyżej bez otwartej linii nie płoszy cywilów pod stropem; na tym samym poziomie płoszy jak dziś

### G-1031 Przewrócone auto bez styku kół przelatuje przez teren
- Ważność: S3 · Zasięg: auto gracza po przewróceniu, np. koniec górnego mostu Mełgiewskiej (2438; 248)
- Opis: Sonda naprawiacza G-1022 (29.11): przy końcu górnego mostu Mełgiewskiej jedno koło na końcu pomostu (prześwit poniżej 2 m), auto się przewraca, traci styk wszystkich kół i spada przez skarpę: ciało auta nie zderza się z terenem, tylko koła. Związane z G-339.
- Status: zgłoszone (29.11, naprawiacz G-1022)
- Pakiet właściciela: packages/sim (world/vehicle)
- Test przyjęcia: auto przewrócone na skarpie przy (2438; 248) zostaje na terenie (ciało ponad gruntem) i nie trafia do catchFallen

### G-1032 Auto gracza wjeżdża na kładkę Podzamcza i spada z jej boku
- Ważność: S4 · Zasięg: kładka Podzamcza (1070–1083; 160–161)
- Opis: Sonda naprawiacza G-1022 (29.11): kładka jest węższa niż sedan; auto wjeżdża, spada z boku, catchFallen cofa je 7–9 razy, przed i po G-1022. Propozycja: bariera przy wjeździe albo kładka niejezdna dla aut.
- Status: zgłoszone (29.11, naprawiacz G-1022)
- Pakiet właściciela: packages/sim (world/drive-surface.ts, treść kładki)
- Test przyjęcia: auto gracza nie wjeżdża na kładkę (bariera albo brak podłoża jezdnego) i nie wpada w catchFallen
- Weryfikator #1184 (29.11): na main auto zapada się 0,6–1,2 m w pokład kładki (1070,1; 160,3)–(1083,2; 160,9) i w kierunku na zachód 9 razy wraca przez catchFallen; od G-1022 (zasięg from + STEP) przejeżdża kładką, ale spada z niej do rowu Czechówki 2,9–4,7 m pod pokładem. Test przyjęcia jak wyżej, plus: auto jedzie kładką w obu kierunkach w ±0,3 m od pokładu albo nie wjeżdża na nią wcale.

### G-1033 catchFallen bez zapamiętanego miejsca stawia auto na najwyższym podłożu, pod mostem na pomoście
- Ważność: S4 · Zasięg: auto gracza po wczytaniu albo bez stood, pod mostami
- Opis: Sonda naprawiacza G-1022 (29.11): world-car.ts przy braku stood używa driveHeightAt(g, x, z) z from = Infinity, więc pod mostem stawia auto na pomoście; start (2438,2; 248,1). Łączy się z uwagą weryfikatora #1168 (stood null po wczytaniu).
- Status: zgłoszone (29.11, naprawiacz G-1022)
- Pakiet właściciela: packages/sim (world/vehicle/world-car.ts)
- Test przyjęcia: auto bez stood złapane pod mostem wraca na jezdnię pod pomostem, nie na pomost

### G-1035 Krzewy, stojące figury i granitowe siedziska bez bryły
- Ważność: S3 · Zasięg: shrubs 421 z 459 (np. (−142,9; −51,2), (1034,1; 312,4)), stojące figure 209 (np. (−78,2; −252,5), (512,7; −207,5)), granite-block 70 (np. (18,2; −45,7), (−61,3; −50,0))
- Opis: Audyt G-1028 (29.11): próba ruchu przeszła środkiem krzewów 11 z 14, stojących ludzi 14 z 14, siedzisk 14 z 14. Siedzisko granitowe ma szczyt 0,45 m równy STEP_HEIGHT, więc jego bryła potrzebuje szczytu ok. 0,5 m, inaczej gracz na nie wejdzie. Siedzące figury siedzą na ławkach z bryłą.
- Status: zgłoszone (29.11, audyt G-1028)
- Pakiet właściciela: packages/sim (content/lublin/furniture.ts PARTS; figury przez figureLayout)
- Test przyjęcia: pchnięcie w krzew, stojącą postać i siedzisko zatrzymuje gracza na co najmniej 0,45 m od środka
- 30.11: w PR tylko granitowe siedziska (70, bryła do 0,5 m). Krzewy wstrzymane: bryły 20 krzewów pierścienia przed W-3 (ok. (2544; 336), y −25) wydłużają drugą falę korytarza S w w3-start-save-session (gracz poziomu 6 zabija 3 zamiast ≤ 2). Najpierw ustalić drogę fali przez pierścień, potem krzewy z decyzją o balansie. Stojące figury osobno.
- 30.11: granitowe siedziska z bryłą 0,55 × 0,55 × 0,5 m w main (#1221, weryfikator PRZYJĘTE; zawis 5 cm po wskoczeniu w G-1051). Zostają krzewy (bryły wydłużają drugą falę W-3 w korytarzu S: 3 zabicia zamiast najwyżej 2, potrzebna decyzja o balansie) i stojące figury.
- 30.11: krzewy z bryłą ciała w main (#1227, weryfikator PRZYJĘTE): 299 krzewów z WORLD_STREET_PROPS; test korytarza S W-3 na poziomie 6 z mediany ziaren 75–77 (raster nawigacji w kawałkach, ziarno 77 chaotyczne także bez krzewów; decyzja użytkownika: bryły bez zmiany trudności). Zostają: 160 krzewów Alchemii (front-green 124, dach 20, front-rooms 14, hala 2) bez bryły ciała (razem z G-1037) i stojące figury.
- 30.11: stojące figury (stand, hips, smoke) z bryłą ciała w PR #1247: słup koła stóp (0,24 m, 0,3 z rękami na biodrach) do 1,7 m, siedzący bez własnej. Zostaje 160 krzewów Alchemii bez bryły (razem z G-1037).
- 30.11: weryfikator #1247 NIE PRZYJĘTE dla słupa r 0,3 (podciąganie na głowę figury z rękami na biodrach); poprawione kształtem postaci z góry (szerokość ramion × 0,26 m, poniżej FOOTHOLD_WIDTH). Figury są teraz osłoną: zatrzymują strzały i wzrok SI jak inne meble (seeThrough tylko dla kamery); do decyzji użytkownika, czy tak ma zostać.
- 30.11: krzewy Alchemii poza dachami frontu z bryłą w PR #1248 (G-1037); 124 krzewy przy balustradach dachów frontu bez bryły, dachy bez ludzi.
- 3.12: decyzja użytkownika o figurach (docs/decyzje.md, „Stojące figury jako osłona”): na razie wariant 2, figura zatrzymuje tylko ciało, strzał i wzrok SI przechodzą (nowa flaga bryły obok seeThrough i sightThrough). W kolejce po G-1063, przed pałką NPC. Wraca przy osłonach i AI walki (backlog P1 nr 3).
- 3.12: wariant 2 w gałęzi fix/figury-tylko-cialo: flaga bryły bodyOnly (stojące figury mapy z furnitureProps, 181 z 346 figur w WORLD_STREET_PROPS, według weryfikatora #1303) i kanały promieni RayChannel w world/hitscan.ts (body, shot, sight, camera; wzorzec: kanały kolizji). Figura zatrzymuje ciało i raster nawigacji, strzał (hitscan, clearShot: decyzja strzału gangera, snajpera, firingPosition, cel ofiary, wręcz, obezwładnienie, wybuch, cele wspomagania celowania) i wzrok (clearSight) przez nią przechodzą. Test figure-body-only.test.ts (pada bez zmiany 4 z 4). Pomiar bez zmian: korytarz S W-3 z zapisu startowego mediana zdrowia 0,639 przed i po (zabicia 3), poziom 6: 0,374 (2); T1 ziarna 77 i 2: czasy 104 s i 268 s, obrażenia bez zmian; złoty hash podłogi bez zmian (na podłodze nie ma figur); skan: 4786 → 4786.
- 3.12: wariant 2 w main (#1303, weryfikator PRZYJĘTE). Luka w pokryciu: zachowanie na figurze sprawdzają tylko ganger, HasClearShot i firingPosition; snajper, wręcz, obezwładnienie, sabotaż i aimTargets idą tym samym kanałem strzału bez własnego testu na figurze. Zostaje 160 krzewów Alchemii bez bryły (razem z G-1037).
- Przegląd 22.12 (naprawione częściowo): Granit, krzewy mapy i stojące figury mają bryły: packages/sim/src/content/lublin/furniture.ts:432-452 (#1221, #1227, #1247, #1303), krzewy Alchemii poza dachami frontu #1248. Zostają 124 krzewy przy balustradach dachów frontu bez bryły: packages/sim/src/content/alchemia/index.ts:323 bierze z FRONT_GREEN_PROPS tylko 'tree', a po tych tarasach się chodzi (ADR-0093 O5). Rejestr prowadzi tę resztę w G-1037.

### G-1036 Przystanki, potykacze, donice i ogródki kawiarni bez bryły
- Ważność: S3 · Zasięg: bus-stop 18 z 19 (np. (233,9; −164,2)), a-frame-sign 30 (np. (546,0; −74,1)), planter 21 z 32 (np. (138,6; −56,3)), cafe-garden 38 (np. (−131,4; −163,4))
- Opis: Audyt G-1028 (29.11): słupy przystanków, potykacze, donice i ogródki (stoliki, krzesła, słup parasola, barierka 0,55 m) bez bryły; próba ruchu przeszła 14 z 14 dla każdego rodzaju, donice 11 z 14. Podest ogródka 0,12 m zostaje do przejścia.
- Status: zgłoszone (29.11, audyt G-1028)
- Pakiet właściciela: packages/sim (content/lublin/furniture.ts PARTS)
- Test przyjęcia: gracz zatrzymany przy każdym z czterech rodzajów; przez podest ogródka przechodzi
- PR #1193 (30.11) obejmuje przystanki, potykacze i donice; trasy i miejsca tłumu omijają je przez bodyClearance (weryfikator: przechodzień w rogu donicy (280,8; -79,0) przez 38 s). Ogródki kawiarni (cafe-garden, 38) zostają otwarte, wpis nie idzie do archiwum.

### G-1037 Drobne meble i detal pomieszczeń bez bryły
- Ważność: S4 · Zasięg: floodlight 15 (np. (461,0; −97,0)), street-plate na słupie 4, kosze na peronach metra 4 ((61,0; 13,9), (430,0; −120,0), (718,8; 273,0), (2514,0; 385,0)), room-detail ok. 33 (w3h-station ×4 przy (2519–2537; 412–424), w3h-barrels, w3h-jack, w3b-pump, lit-skid ×3, targ-bulb-pole ×3, clinic-stool, fh-stool, fara-telescope, kat-terminal, dw-kiku, metro-vent ×4, metro-validator ×4)
- Opis: Audyt G-1028 (29.11): mniejsze obiekty stojące rysowane bez bryły; próba ruchu przeszła przez każdy z listy. Do rozpoznania przy okazji: 4 budynki przepuszczające na 3,25 m (#388 (−168,7; −32,2), #1368 (315,1; −94,0), #1389 (376,8; −175,6), Wieża Trynitarska (587,1; −153,8); możliwe przejścia), 9 bloków wnętrz solid:false przy (309–321; −99,8), słupki bram barier.
- Status: zgłoszone (29.11, audyt G-1028)
- Pakiet właściciela: packages/sim (furniture.ts, content/*-detail.ts)
- Test przyjęcia: każdy obiekt z listy zatrzymuje gracza
- 29.11 (G-1036, orkiestrator): donice Alchemii (hala, dach, plac, arkady: ALCHEMIA_HALL_PROPS, ALCHEMIA_ROOF_PROPS, FRONT_PLAZA_PROPS, FRONT_ROOM_MODELS) mają bryły z treści Alchemii (np. planterSolids tylko pod drzewem), nie z furnitureProps; np. donica przy fontannie P0 (416,3; 44,3) bez bryły, gracz przechodzi środkiem. G-1036 obejmuje tylko meble mapy (WORLD_STREET_PROPS).
- 30.11: krzewy i donice Alchemii (hala, dach, pokoje frontu, plac) z bryłą w PR #1248: modelBoxes bierze solidPrisms (bez figur), model podniesiony nad podłogę sklepu tylko z bryłą mapy, podest kwiaciarni 0,5 m. Zostają: 124 krzewy przy balustradach dachów frontu (front-green, dachy bez ludzi) i reszta listy (reflektory, tablice, kosze metra, detal pomieszczeń).
- 30.11 (weryfikator #1248): planterSolids placu, a może też ROOF_PLANTER_SOLIDS i FRONT_PLANTER_SOLIDS, dublują teraz bryłę donicy z modelBoxes (ta sama 1,2 × 1,2 × 0,6 m); do sprzątnięcia osobno.
- 1.12: zdublowane bryły donic usunięte w PR #1256 (planterSolids placu i ROOF_PLANTER_SOLIDS dachu; FRONT_PLANTER_SOLIDS zostaje, bo donic zieleni frontu nie ma w modelBoxes).

### G-1038 Rajd na Oyajiego po limicie 45 s: gracz czekający przy schodach P0 i P1 ma kontakt przed 15 s
- Ważność: S4 · Zasięg: Alchemia, stopy schodów ruchomych P0 (425,6; 40,75) i P1 (417,5; 39)
- Opis: Weryfikatorzy #1186 (29.11): gdy gracz zwleka u stóp schodów ruchomych P0 albo P1 na drodze fali, fala po limicie 45 s ma kontakt po 7,8–15,0 s od pojawienia (ziarna 5 i 7). ADR-0110 §2 mówi o 15 s po dojściu gracza, nie mówi, czy reguła obejmuje limit.
- Status: zgłoszone (29.11, weryfikator #1186; decyzja do ADR-0110)
- Pakiet właściciela: packages/sim (world/crew-arrival.ts, content/alchemia/market.ts)
- Test przyjęcia: decyzja w ADR-0110 §2 i test postoju na drodze fali po limicie w contract-raid.test.ts

### G-1039 Pogoda: stany krótsze niż 10 minut gry ok. 1,3 razy na dobę
- Ważność: S4 · Zasięg: pogoda w całym mieście (core weatherAt)
- Opis: Weryfikator #1190 (29.11): przy próbkach co 10 min, 365 dób, 16 ziaren 420–510 stanów rocznie trwa jedną próbkę: próg bez histerezy, więc dźwięk i HUD mogą na chwilę przełączyć stan. Kanały są ciągłe; dotyczy tylko id stanu.
- Status: zgłoszone (29.11, weryfikator #1190)
- Pakiet właściciela: packages/core (world/weather.ts)
- Test przyjęcia: weather.test.ts: żaden stan nie trwa krócej niż 10 minut gry (histereza progów)

### G-1040 Pomniki i rzeźby z OSM bez bryły w grze (m.in. Pomnik Matki Sybiraczki)
- Ważność: S3 · Zasięg: 17 punktów w 4 dzielnicach, m.in. Sybiraczki (−162,2; −203), Kochanowskiego (130,6; −254), Obelisk Grunwaldzki (158,9; −252,7), Statua Maryi (180,3; −220), Koziołek Wiktoria (133,6; −239), Pomnik Ofiar Getta (66,7; 129,6), św. Józef (371,3; 119,5), MB Niepokalana (891,3; 583,9)
- Opis: Przegląd kuratora karty CK (29.11): punkt sights tourism=artwork albo historic=memorial/monument z kształtem wolnostojącym bez rekwizytu monument/artwork w 3 m; rekwizyty bierze tylko statyczny plan z 29.10 (pas z < −200 poza nim, wyciąg furniture.json bez tourism=artwork); obeliski z G-099 wchodzą tu.
- Status: zgłoszone (29.11, kurator, karta CK)
- Pakiet właściciela: tools/osm-import (plan rekwizytów)
- Test przyjęcia: kontrola skanu art-sight-no-prop: baza ok. 13 (17 bez neonu, liny i 2 murali z decyzją), po poprawce 0 poza listą wyłączeń

### G-1041 Strzał z niskiej bryły (ławka, donica, skrzynia) nie liczy się jako z gruntu
- Ważność: S4 · Zasięg: lokalnie: T1 Alchemii, Zaułek Panasa i podobne miejsca z niskimi bryłami na stoku
- Opis: Weryfikator #1182 (30.11): od G-1024 strzelec na bryle 0,32–0,73 m nad terenem nie stoi na gruncie (próg podłoga–teren FLOOR_IS_TERRAIN 0,3 w combat-system.ts), więc ganger 1,5 m niżej na stoku słyszy tylko po linii wzroku; kilka par na 3024 (arcades, lookout, panasa).
- Status: zgłoszone (30.11, weryfikator #1182)
- Pakiet właściciela: packages/sim (systems/combat-system.ts)
- Test przyjęcia: contract-ambush.test.ts: strzał z ławki przy Panasa budzi gangera na stoku jak strzał z chodnika

### G-1051 Granitowe siedzisko: gracz stoi ok. 5 cm nad kamieniem po wskoczeniu (bryła 0,5 m, model 0,45 m)
- Ważność: S4 · Zasięg: miasto
- Opis: #1221: bryła wyżej od modelu, żeby nie wchodzić krokiem (grunt obok do 3,2 cm wyżej, próg kroku 0,45 m); propozycja: model graniteBlock w prop-street.ts do wierzchu 0,5 m
- Status: zgłoszone
- Pakiet właściciela: engine
- Test przyjęcia: packages/sim/test/street-furniture-bodies.test.ts

### G-1062 Artyści i widzowie przed Centrum Kultury w pozach zastępczych, bez rekwizytów
- Ważność: S4 · Zasięg: plac przed Centrum Kultury (−139; −183), czynności perform_music, perform_circus, paint, dance, watch
- Opis: ADR-0111 etap 2 (30.11): nowe czynności grają pozy zastępcze z samego ciała w activity-poses.ts (bez instrumentu, maczug, pędzla, rusztowania, ekranu kina i leżaków); widzowie kina stoją, bo leżaków jeszcze nie ma. Właściwe animacje, rekwizyty, detal sceny, światło i dźwięk ze źródła to etap 3.
- Status: zgłoszone (30.11, ADR-0111 etap 2)
- Pakiet właściciela: packages/engine (renderer/activity-poses.ts, clips, detal sceny)
- Test przyjęcia: ADR-0111 etap 3: migawka sceny i testy póz z rekwizytami

### G-1065 Ciało upuszczone na krzew bez prędkości poziomej stoi w jego bryle, aż ruszy
- Ważność: S4 · Zasięg: krzewy z noFoothold (#1257): wczytanie zapisu z graczem na krzewie sprzed #1257, możliwe zwłoki zrzucone z ramienia
- Opis: Weryfikator #1257 (1.12): pushOut działa tylko przy ruchu, więc ciało postawione na krzewie bez prędkości poziomej (teleport, stary zapis) staje w bryle na ziemi; po pierwszym kroku wychodzi (22/22). Bez upadku przez bryłę i zawiśnięcia.
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (movement-system pushOut)
- Test przyjęcia: gracz postawiony w środku krzewu bez ruchu jest po 1 kroku symulacji poza jego bryłą
- 1.12 (orkiestrator): bez poprawki na razie. pushOut działa tylko w ruchu (movement-system moveAcross); wypychanie także stojących ciał dotyka każdego ciała w każdym kroku (koszt, zmiana zachowania w wielu testach, możliwy złoty hash). Przypadek: tylko zapis sprzed #1257 z graczem na krzewie albo zrzucone ciało; po 1 kroku ciało wychodzi. Koszt poprawki większy niż zysk; wrócić, jeśli pojawi się częstsza ścieżka.

### G-1067 Datek przed Centrum Kultury odnawia się po wczytaniu gry: reputacja do kupienia
- Ważność: S4 · Zasięg: plac przed Centrum Kultury, grajek i żongler
- Opis: Weryfikator #1261 (1.12): pamięć datku (session.street2.tipped) nie trafia do zapisu, zgodnie z ADR-0111 §4, więc zapis i wczytanie w trakcie występu pozwalają dawać datek znowu: +1 reputacji u mieszkańców za 5 kredytów bez limitu. Do decyzji: zostawić (ADR) albo trzymać klucze datków w zapisie (zmiana schematu z migracją).
- Status: zgłoszone
- Pakiet właściciela: packages/sim (world/stage-tips.ts), ewentualnie persistence
- Test przyjęcia: zapis i wczytanie w trakcie tego samego występu nie przywraca datku
- Decyzja użytkownika 23.12: datek raz na występ, pamiętany w zapisie (migracja przy najbliższym podbiciu wersji).

### G-1068 Łańcuchy słupków w wylotach zebr szerszych w Lublinie niż w grze
- Ważność: S4 · Zasięg: 6 łańcuchów: w444114992 (−102,1; −173,5), (−101,3; −175,1); w814972373 (273,2; −155,2), (278,3; −157,7), (270,4; −166,1); w1261814239 (221,1; 154,2)
- Opis: Zebra w grze ma 3 m (CROSSING_ALONG, T-312), na ortofoto 4–10 m; łańcuch obok zebry gry zamyka część prawdziwego wylotu, gdzie słupki są bez łańcuchów (T-392). Proponowana kontrola chain-in-zebra-mouth: łańcuch ≤ 2 m od końca oznakowanej footway=crossing, baza 6 (przy 3 m wychodzi 19). Źródło: przegląd kuratora PR #1262 (G-1056).
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: żaden łańcuch ≤ 2 m od końca oznakowanej drogi przejścia albo w szerokości zebry z ortofoto

### G-1078 Rozpychanie przepycha przez cienką ścianę postać zaczynającą krok w klinie brył
- Ważność: S4 · Zasięg: postać ze środkiem w bryle albo w klinie węższym niż ciało na początku kroku (np. po teleporcie, odrodzeniu, wyjściu z auta); w grze nie znaleziono już drogi do tego stanu
- Opis: pushOut wychodzi z bryły najbliższą ścianą, także po drugiej stronie cienkiej (0,2 m). Po G-1076 podciągnięcie nie prowadzi już do takiego stanu. Znalezisko naprawiacza G-1076.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (movement-system)
- Weryfikator #1291 (3.12): w przeglądzie miasta wokół klatki P-1 pushOut zostawia ciało do kilku cm w ścianie bocznej w narożniku wewnętrznym (12 przebiegów, tak samo przed i po G-1080), a ten stan jest osiągalny w grze. Druga uwaga weryfikatora: odcinek pochyłego krawężnika wyższy o 3 cm bez oparcia stopy (reguła G-372, P-1 x 409,7–410) zatrzymuje jak ściana także przy chodzeniu; osobne zgłoszenie, jeśli przeszkadza w grze.

### G-1082 Na wjeździe z Ruskiej na rondo Mohyły auto ronda i auto Ruskiej z pasa obok czekają na siebie
- Ważność: S3 · Zasięg: wjazd z Ruskiej na rondo Mohyły (1080,2; 449,4), poranny szczyt; 1 z 28 ziaren (14) z graczem obok jezdni, 44 s
- Opis: Auto ronda (Mohyły#114:0) stoi w (1080,2; 449,4) i ustępuje autu Ruska#112:1, które stoi 7,6 m za nim w pasie obok; odstęp 2,9 m jest większy niż FOLLOW_GAP 2,2 m, więc queuedBehind (G-999) tego nie łapie i oba czekają. Odmiana G-999. Znalezisko naprawiacza G-1081 (pomiar drive(14, 1081, 448) z graczem w (1067; 423)).
- Status: zgłoszone
- Pakiet właściciela: packages/sim (systems/traffic-system.ts)
- Test przyjęcia: drive(14, 1081, 448, gracz (1067; 423)): żadne auto nie stoi dłużej niż 20 s

### G-1087 Zapis w trakcie dojścia do auta gubi drogę i czekanie
- Ważność: S4 · Zasięg: zapis i wczytanie w czasie wsiadania
- Opis: saved-cars.ts:51 zapisuje z aktu wsiadania tylko rodzaj i czas klipu. Po wczytaniu Seki od razu siedzi w aucie, bez dojścia i bez czekania przy drzwiach (weryfikator PR #1312, 3.12). Czas czekania ginął już wcześniej.
- Status: zgłoszone
- Pakiet właściciela: sim (world/vehicle)
- 6.12 weryfikator #1440: dotyczy też radiowozu Tessenu; zapis w 1. kroku aktu wsiadania, po wczytaniu przebieg inny od kroku 0 (auto z ulicy tak samo, dx 7,7 m po 300 krokach).
- 17.12 (ADR-0116 8a): dotyczy też zapisu tuż po kradzieży przy świadku: w kroku po wczytaniu Seki stoi 1,7 m dalej, heat.lastKnown się różni.

### G-1089 Wysoki kierowca wyciągany z auta przebija dach o ok. 3 cm
- Ważność: S4 · Zasięg: przechodnie wyglądu 3 i 4 (1,84 i 1,92 m)
- Opis: W niskim fotelu (ADR-0097, 3.12) najwyżsi z tłumu sięgają czubkiem głowy 1,06 m, do 3 cm ponad dach zbliżenia. Widać to tylko u kierowcy wyciąganego z auta w pierwszej chwili.
- Status: zgłoszone
- Pakiet właściciela: engine (renderer/clips)

### G-1090 Obrzeże drzwi na poziomym kołnierzu leży w płaszczyźnie ściany
- Ważność: S4 · Zasięg: drzwi sportowego auta z bliska
- Opis: Kopia drzwi przesunięta w poprzek auta (PR #1313) daje na poziomym kołnierzu nad szybą 24 czworokąty obrzeża w płaszczyźnie ściany kołnierza, z normalną niejednoznaczną; może migotać, gdy krawędź kołnierza widać (weryfikator #1313, 3.12).
- Status: zgłoszone
- Pakiet właściciela: engine (renderer)

### G-1091 Napaść przy porwaniu auta liczy się przy naciśnięciu, a nie przy wyciąganiu kierowcy
- Ważność: S4 · Zasięg: porwanie auta z ruchu
- Opis: takeCar (packages/sim/src/systems/vehicle-system.ts, offend(ctx, "assault", …)) zgłasza napaść w chwili naciśnięcia klawisza. Od #1312 kierowca siedzi, póki Seki nie dojdzie do drzwi, więc świadek widzi napaść do ok. 3 s przed wyciągnięciem kierowcy (weryfikator #1312, 3.12).
- Status: zgłoszone
- Pakiet właściciela: sim (systems)

### G-1094 Wyciągany kierowca ma nogi pod ziemią przy upadku
- Ważność: S3 · Zasięg: każde porwanie auta z kierowcą (akt pulled), t 2,0–2,6 s
- Opis: Weryfikator PR #1315 (3.12): stopy wyciąganego kierowcy schodzą 0,23–0,59 m pod ziemię w t 2,0–2,6 s klipu Removing Driver (na main 0,49–0,81 m, więc nie regresja #1315). Biodra idą za outOfDoor i stand, a klip zakłada wyższy fotel.
- Status: zgłoszone
- Pakiet właściciela: engine (renderer/clips)
- Test przyjęcia: test silnika: najniższy wierzchołek wyciąganego kierowcy nad ziemią przy drzwiach w każdej chwili aktu pulled

### G-1096 Wsiadanie, wysiadanie i wyciąganie przebijają górę drzwi niskiego auta
- Ważność: S3 · Zasięg: każde wsiadanie i wysiadanie (Seki i NPC) oraz wyciąganie wysokich NPC, auto zbliżenia wielkości Countacha
- Opis: Pomiar przy PR #1315 (3.12; wszystkie wierzchołki po skinningu względem dachu nad nimi, co 0,05 s): góra drzwi ok. 0,90 m nad ziemią przy progu. Wsiadanie: Seki 17,6 cm ponad (na main 29,5), NPC 11–40 cm; wysiadanie: Seki 14,6 cm (main 11,7), NPC 16–23 cm; wyciąganie: wygląd 2 2,8 cm, 3 8,7 cm, 4 6,0 cm. Klipy Mixamo są z wyższego auta. Decyzja użytkownika 3.12 „Podział”: osobne zadanie (dopasowanie klipów do niskich drzwi; wzorzec: osobne animacje wejścia na klasę pojazdu albo schylanie pod framugą jak ograniczenie prześwitu).
- Status: zgłoszone
- Pakiet właściciela: engine (renderer/clips)
- Test przyjęcia: car-seat-model: akty enter, exit, pulled, Seki i wyglądy 0–4, wszystkie wierzchołki pod dachem i górą drzwi
- 3.12 (weryfikator #1315, runda 4): przy wsiadaniu i wysiadaniu wierzchołki modeli schodzą 12–34 cm pod jezdnię, tak samo na main; nie ustalono, czy to stopy, czy niewidoczna siatka. Sprawdzić przy dopasowaniu klipów (test przyjęcia: także nad jezdnią). Wyciąganie wysokich po #1315: wygląd 3 do 5,2 cm, wygląd 4 do 4,1 cm ponad górę drzwi; w grze ich nie ma, bo kierowcy są z puli niskich (#1319).

### G-1098 Stojący przechodzień nie ustępuje biegnącemu, biegnący przenika przez niego
- Ważność: S3 · Zasięg: ulice z tłumem, ucieczki i biegi NPC
- Opis: Weryfikator #1322 (4.12): przechodzień tła, który stoi (pali, rozmawia), nie robi miejsca biegnącemu NPC, a biegnący przechodzi przez jego ciało. Po #1322 uciekający nie liczą przechodniów tła jako przeszkody (zapis ich nie trzyma, G-1097), więc ustąpić musi przechodzień: krok w bok albo odsunięcie, jak w modelu sił społecznych (Helbing, Molnár 1995), po stronie tłumu tła.
- Status: zgłoszone
- Pakiet właściciela: sim (systems/ai, tłum tła)

### G-1099 Strefa głowy gracza nad głową modelu Seki
- Ważność: S4 · Zasięg: trafienia w głowę gracza
- Opis: Weryfikator oczu Seki (4.12): ciało gracza w sim ma 1,8 m, a model Seki 1,68 m (FIGURE_HEIGHT, G-1095). Strefa głowy (armor-zones) leży więc ok. 12 cm nad głową modelu: strzał nad włosami liczy się jako trafienie w głowę. Ciało gracza i strefy powinny wynikać z wysokości modelu, z osobnym ciałem NPC.
- Status: zgłoszone
- Pakiet właściciela: sim (bodies, armor-zones)

### G-1100 Test seki-skirt w starej skali modelu 1,15
- Ważność: S4 · Zasięg: testy engine
- Opis: Weryfikator oczu Seki (4.12): packages/engine/test/seki-skirt.test.ts liczy spódnicę w skali 1,15, a Seki od #1315 ma skalę 1,04 (1,68 m). Test przechodzi, ale sprawdza inną postać niż w grze; przenieść na stałą skali z character-models.
- Status: zgłoszone
- Pakiet właściciela: engine (renderer)

### G-1101 Światła targu dochodzą do pełni dopiero przy aucie przy dużej prędkości
- Ważność: S4 · Zasięg: gęste skupiska lamp (targi Ruskiej i placu Zamkowego) przy jeździe autem i sprincie
- Opis: Po #1330 (ADR-0047, dopisek 4.12) wymiana światła w miejscu toon idzie po kolei: stare gaśnie 0,25 s, potem nowe wchodzi 0,25 s. Autem 25 m/s przez targ Ruskiej najbliższa lampa przed autem ma wagę poniżej 0,5 przez 56–69% czasu, lampy dochodzą do 0,5 w medianie dopiero przy aucie (40–60% za nim); światło na ziemi pod autem 0,075 wobec ok. 0,086 na main. Bieg 6 m/s: 6–23% czasu, 0,5 w medianie 3 m przed graczem. Teleport 9,9 m (poniżej progu cięcia 10 m): miejsca ustalone po 0,48 s, suma wag chwilowo 3 z 8. Pomiar weryfikatora PR #1330 (sondy w scratchpadzie sesji). Kierunek: wchodzenie nowego światła równolegle z gaśnięciem starego albo tempo przenikania zależne od prędkości fokusu.
- Status: zgłoszone
- Pakiet właściciela: packages/engine/src/npr (toon-point-lights), Rendering / NPR
- Wprowadzone w PR #1330 (scalony 4.12); kierunek poprawki w dopisku ADR-0047 „Konsekwencje”.

### G-1102 Neon trolejbusu migocze z dalszych odległości
- Ważność: S4 · Zasięg: trolejbusy na liniach, każda dzielnica
- Opis: Po #1338 neon warstwy 2077 na trolejbusie to linia 2 cm wzdłuż krawędzi dachu. Na zrzutach z podglądu (scratchpad sesji, pojazdy/po3) jest kropkowana; z dalszych odległości przekrój spada poniżej piksela, więc w ruchu i na telefonie będzie migotać (aliasing cienkiej geometrii). Zgłoszenie weryfikatora PR #1338. Kierunek: minimalna szerokość linii w pikselach albo neon tylko w LOD near, w lite i far zastąpiony pasem w teksturze.
- Status: zgłoszone
- Pakiet właściciela: tools/city_vehicle_livery.py, packages/engine (vehicle-props), Rendering / NPR

### G-1103 Barwy trolejbusu odbiegają od zdjęcia wozu 4035
- Ważność: S4 · Zasięg: trolejbusy na liniach
- Opis: Po #1338 trolejbus odbiega od wzoru (docs/world/koncepty/pojazdy/mpk-lublin-trolejbus-barwy.jpg) w szczegółach widocznych z bliska: biały pas wychodzi liliowo-szary (próbka paint #c8ccd4 niebieskawa, kanał nie przekroczy #ff); szyby granatowe zamiast czarnych; biały łuk jest na obu bokach, a na zdjęciu tylko na lewym boku pod oknem kierowcy (opis w ADR-0058 jako panel przednich drzwi też się nie zgadza); nad szybą czołową czerwony pas zamiast czarnego przodu. Zgłoszenie weryfikatora PR #1338. Kierunek: próbka bieli bez odcienia w palecie zestawu, łuk tylko po stronie kierowcy, czarny przód nad szybą, poprawka opisu w ADR-0058.
- Status: zgłoszone
- Pakiet właściciela: tools/city_vehicle_livery.py, Rendering / NPR

### G-1105 Końce zderzaków Porsche 930 kanciaste i jaśniejsze z boku
- Ważność: S4 · Zasięg: Porsche 930 w ruchu i zaparkowane, widok z boku z bliska
- Opis: Z boku końce przedniego i tylnego zderzaka (mieszki) są kanciaste i jaśniejsze niż reszta nadwozia (zrzut porsche-bok-dzien z e2e/vehicle-shots.spec.ts). Od przodu zderzak jest czysty. Najpewniej skutek upraszczania po częściach przy budżecie zbliżenia 2956/3000 trójkątów (PR #1347).
- Status: zgłoszone
- Pakiet właściciela: tools (wypiek aut), packages/app/public/city/vehicles

### G-1106 Zbliżenie veh-koziol-hi: kabina otwarta i podłoga za wysoko
- Ważność: S3 · Zasięg: veh-koziol-hi na 5 bryłach (klucze ? closeup <bryła>:veh-koziol-hi w bazie skanu vehicle-closeup-cabin-open i vehicle-closeup-seat)
- Opis: skan zbliżeń z #1352: z oka 34–39 z 48 promieni wychodzi z kabiny, podłoga 0,21–0,30 m, na vanie i dostawczym brak siedziska
- Status: zgłoszone
- Pakiet właściciela: tools (city_vehicles), packages/engine (vehicle-models)
- Test przyjęcia: skan vehicle-closeup-cabin-open i vehicle-closeup-seat bez kluczy veh-koziol-hi
- 18.12: ADR-0131 E1 w PR #1864 (kabina Kozła GT, sonda throughGlass); reszta aut w etapach 2–3.
- 19.12 audyt: przejmuje klucz delivery:veh-koziol-hi po zamknięciu G-1104.

### G-1107 Czarna łata osłony przed tylnym kołem Porsche w zbliżeniu
- Ważność: S4 · Zasięg: veh-porsche-hi, widok z boku z bliska
- Opis: Plastik osłony 930 przed tylnym kołem (x≈0,84, z≈−0,7) świeci jak czarna łata: po upraszczaniu normalne wierzchołków są skręcone wobec nawinięcia. Na main podobna ciemna osłona, w #1361 (zbliżenia 12k) bez zmian. Zrzut: scratchpad auta-12k/porownanie/porsche-bok-dzien.png. Znalezione przy #1361.
- Status: zgłoszone
- Pakiet właściciela: tools (city_vehicle_looks), engine

### G-1108 Powrót do tytułu w czasie jazdy metrem nie kończy jazdy
- Ważność: S4 · Zasięg: metro, wyjście do menu tytułowego
- Opis: quitToTitle nie kończy jazdy metrem: na tytule zostaje wagon w rendererze, metroRide w UI i dźwięk wagonu; nowa gra albo wczytanie czyści stan. Błąd sprzed #1359 (znaleziony przy jego weryfikacji).
- Status: zgłoszone
- Pakiet właściciela: app

### G-1109 Skan deck-paint numeruje grunty po liście, nie po id gry
- Ważność: S4 · Zasięg: tools/glitch-scan, kolejność osłon gruntów
- Opis: mapGround w tools/glitch-scan (deck-paint.ts) używa 1_000_000 + i zamiast worldSceneryId, więc po #1360 (id widoków z kafli) kolejność osłon w skanie (drawnAbove po id) może odbiegać od gry przy 685 odwróconych parach gruntów. Zmienia się tylko podział trójkątów, nie zakryty obszar. Znalezione przy weryfikacji #1360.
- Status: zgłoszone
- Pakiet właściciela: tools/glitch-scan

### G-1110 Wersja -lite Porsche 930 ma dziurę w burcie kierowcy (+x)
- Ważność: S3 · Zasięg: Porsche 930 w jakości Low (telefon), wersja -lite z bliska
- Opis: 44 z 65 sond po +x i 4 po -x trafia w pustkę; uproszczenie gubi panel drzwi od 338 trójkątów karoserii (promienie przez karoserię 133 -> 208). Prawdopodobnie city_qem._simplify z seams dodaje wierzchołki o różnych bitach dla tej samej zaokrąglonej pozycji (brak at.setdefault jak w wersji z atrybutami). Poprawka zmieni wypiek Datsuna.
- Status: zgłoszone
- Pakiet właściciela: tools (city_qem, wypiek aut)

### G-1113 Auto pod HELD pchnięte tyłem w dół zbocza jedzie wstecz na hamulcu do 20 m/s
- Ważność: S4 · Zasięg: wsiadanie i wysiadanie z auta na zboczu, gdy coś je potrąci
- Opis: Sonda weryfikatora #1373: sedan pod HELD (brake 1, ręczny) pchnięty tyłem w dół zbocza rozpędza się wstecz do ok. 20 m/s, bo przy biegu wstecznym pedały się zamieniają (automatic) i hamulec działa jak gaz wstecz. Istniejące zachowanie, także na main. Radiowóz zawisu (ADR-0116) trzyma się pod HELD od #1373.
- Status: zgłoszone
- Pakiet właściciela: sim (world/vehicle: step, car-act)

### G-1114 Radiowóz Tessenu w zbliżeniu -hi: refleksy szyb, kropki na progach i jaśniejsze tło napisu
- Ważność: S4 · Zasięg: radiowóz Tessenu (veh-tessen-hi), zbliżenie przy wsiadaniu, z bliska
- Opis: Po #1378 (weryfikacja r3, scratchpad v1378r3): (1) przednia i tylna szyba mają oliwkowo-żółte refleksy źródła i poszarpane granatowe łaty przy dolnej krawędzi (widać z góry i z tyłu); (2) granatowe kropki na przednich końcówkach białych progów przy nadkolu; (3) tło napisu TESSEN to płaska szarość bez cieniowania drzwi, z bliska jaśniejszy prostokąt pod literami; (4) kremowy pasek 2–5 tekseli na styku bieli z lakierem (antyaliasing źródła). Do tego ślepa plamka skanu vehicle-skin-remnant przy progu 70% otoczenia: nie widzi okrągłej jasnej plamy od promienia 5 tekseli (ok. 3 cm) ani pasa szerszego niż 3 teksele; metryka po wyspach łapie wszystko, ale fałszywie chromowane piasty cyber. Do zrobienia razem z etapem 3 ADR-0116 albo osobno w tools.
- Status: zgłoszone
- Pakiet właściciela: tools, engine

### G-1123 Test barier liczy nosiciela latarni bez wyłączenia fundamentów Fary
- Ważność: S4 · Zasięg: packages/sim/test/barriers.test.ts:97; dziś bez skutku w grze
- Opis: Test barier wyznacza murek-nosiciel latarni własnym warunkiem zamiast lampHostWall, więc nie wyłącza FARA_RUIN_IDS. Dla fundamentów Fary test jest łagodniejszy niż kod: reguła obejmująca zabytek nie zostałaby wykryta tym testem (łapie ją lamp-on-monument-wall w skanie). Znalezisko weryfikatora #1408.
- Status: zgłoszone (5.12, weryfikacja #1408)
- Pakiet właściciela: sim (test)
- Test przyjęcia: test używa lampHostWall; sonda: reguła bez wyłączenia Fary daje czerwony test barier

### G-1124 Latarnia drogowa na niskim murku stanęłaby jako pełny słup na koronie, bez filara
- Ważność: S4 · Zasięg: 0 przypadków w mieście (utility-poles); przyszłe boczne ulice Podzamcza
- Opis: Reguła G-1122 rysuje filar balustrady tylko dla latarni parkowych, pastorałów i kandelabrów. Latarnia drogowa (utility-poles) przypisana do niskiego murku zostałaby narysowana jako słup pełnej wysokości na koronie, bez filara i bez skrócenia. Dziś żadna nie wypada na murku. Znalezisko weryfikatora #1408.
- Status: zgłoszone (5.12, weryfikacja #1408)
- Pakiet właściciela: engine mapcity (prop-lamp-mount.ts), sim lublin/furniture.ts
- Test przyjęcia: latarnia drogowa na niskim murku stoi na filarze krótsza o wysokość murku albo reguła ją pomija i murek się tnie; kontrola skanu dla rodzajów spoza listy

### G-1125 Wysoki model postaci siedzi nad stołkiem, stopy w powietrzu
- Ważność: S3 · Zasięg: NPC w modelach z biodrami wyżej niż rig (np. tomo 1,12 m) w czynnościach sit i sleep na stołku
- Opis: plantedOffset i stołek ActivityProps liczą z nóg rigu (0,79 m), a nie z rig.hips modelu: tomo siedzi ok. 0,33 m nad stołkiem, stopy ok. 0,17 m nad ziemią (pomiar NullEngine, feat/metro-etap2); metro liczy już z rig.hips (metro-ride.ts seatHeightOf)
- Status: zgłoszone (5.12, feature-builder metro etap 2)
- Pakiet właściciela: packages/engine (activity-rig.ts, activity-props.ts)

### G-1127 Zapasowi pasażerowie metra bez ławki pod sobą
- Ważność: S4 · Zasięg: wagon metra bez obsady scenki (ridersFor, zapas ADR-0117 §6)
- Opis: Przegląd #1416: zapasowi pasażerowie ridersFor stoją i siedzą poza ławkami: cywil siedzi w drzwiach, fixer śpi na z −4,6, obaj bez ławki pod sobą; fixer to model roli fixera (kaito.vrm), nie anonimowy wariant tła. Gra pokazuje ich tylko, gdy przejazd nie ma obsady (np. stary zapis)
- Status: zgłoszone (6.12, weryfikator #1416)
- Pakiet właściciela: packages/engine (renderer/metro-plan.ts ridersFor)

### G-1128 Migawka NPR nie widzi odbicia sondy w kałużach
- Ważność: S4 · Zasięg: test migawki NPR (e2e/npr-perf.spec.ts), każda zmiana odbicia mokrej ulicy
- Opis: Weryfikacja #1418 (G-1126): kadr referencyjny migawki NPR to chodnik w deszczu bez stojącej wody, a mokra ulica odbija sondę tylko w kałużach (step(0.25, standing) w toon-shader.ts). Migawka nie łapie więc zmian odbicia sondy; przez to czerwone kałuże G-1126 przeszły niezauważone. Poprawka: drugi kadr migawki (albo przesunięty obecny) z kałużą stojącej wody w deszczu nocą, np. 795,339 z zrzutów weryfikatora (scratchpad v1418-shots).
- Status: zgłoszone
- Pakiet właściciela: Rendering / NPR (packages/engine/src/npr), QA (e2e)
- Test przyjęcia: e2e/npr-perf.spec.ts: migawka z kałużą zmienia się po cofnięciu wetReflection do kwantyzacji per kanał

### G-1130 Auto podskakuje, gdy pod jego kołem pojawi się ciało
- Ważność: S3 · Zasięg: stojące albo wolne auto, na którym koło trafia na nagle położone ciało (potrącenia ADR-0118, odłożone ciało)
- Opis: Znalezisko autora rundy 2 potrąceń (#1427, 6.12): garb ciała ok. 0,2 m pojawia się pod oponą stojącego auta naraz, zawieszenie szarpie autem (obrót do 1,1 rad/s, koło 0,4–0,5 m/s przy przesunięciu 3 cm). Po #1427 koło nie zadaje już ciosu w takiej sytuacji, ale samo auto dalej podskakuje. Kierunek: garb narastający przez kilka kroków albo pominięcie ciała, które pojawiło się już pod kołem.
- Status: zgłoszone (6.12, autor #1427)
- Pakiet właściciela: packages/sim (run-over.ts, world-car.ts, hover/zawieszenie)
- Test przyjęcia: test sim: ciało położone pod kołem stojącego auta nie daje obrotu nadwozia ponad 0,1 rad/s; pada na main

### G-1131 Nadwozie przenika wstającego po potrąceniu
- Ważność: S4 · Zasięg: auto pełznące poniżej 4 m/s na pieszego, który wstaje po potrąceniu (ADR-0118)
- Opis: Weryfikator rundy 2 potrąceń (#1427, 6.12): wstawanie trwa 1,1 s, a nadwozie potrąca wstającego od nowa dopiero powyżej 4 m/s; poniżej tej prędkości auto może przez to wstawanie zachodzić na postać. Świadoma luka opisana w ADR-0118 („Runda 2 po weryfikacji”).
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone (6.12, weryfikator #1427)
- Pakiet właściciela: packages/sim (world-car.ts, strike.ts)
- Test przyjęcia: test sim: auto 2 m/s na wstającego nie wchodzi nadwoziem w jego koło kolizji; pada na main

### G-1132 Potrącony z tłumu zmienia wygląd w chwili uderzenia
- Ważność: S4 · Zasięg: każde potrącenie mieszkańca tłumu (ADR-0118, ADR-0101)
- Opis: Weryfikator rundy 2 potrąceń (#1427, 6.12): potrącony mieszkaniec tłumu zamienia się z kukły tłumu w cywila npc o tym samym look, ale model jest z innej puli, więc w chwili uderzenia postać wygląda inaczej. Ten sam mechanizm co zastępcy z ADR-0101.
- Status: zgłoszone (6.12, weryfikator #1427)
- Pakiet właściciela: packages/sim (strike.ts, stand-in.ts), packages/engine (model-cast)
- Test przyjęcia: test: wygląd kukły tłumu i cywila po podmianie wskazują ten sam plik modelu; pada na main

### G-1133 Nieaktualny komentarz o ragdollu etapu 2 w core i sim
- Ważność: S4 · Zasięg: kod, bez wpływu na grę
- Opis: packages/core/src/ports/struck.ts i packages/sim strike-run.ts mówią o trzymaniu klatki do ragdolla etapu 2; po etapie 2 (#1437) to nieaktualne
- Status: zgłoszone
- Pakiet właściciela: core,sim

### G-1134 Kierunek leżenia po potrąceniu sprzeczny z wleczeniem
- Ważność: S4 · Zasięg: potrącenia pieszych
- Opis: rest.yaw z symulacji kładzie głowę wzdłuż ruchu, a ciało ciągnięte za biodra układa się głową do tyłu; ragdoll (#1437) obraca ciało wokół bioder do rest.yaw, więc ślizg wygląda głową naprzód
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim,engine

### G-1135 Ragdoll potrąconego zamrożony ponad budżet zostaje w pół siedzącej pozie
- Ważność: S4 · Zasięg: potrącenia, telefon przy 4 i więcej ciałach
- Opis: Ragdolls.keepBudget zamraża na stałe; ciało zamrożone na masce leży z głową 0,33 m nad jezdnią (żywe 0,08 m) do wstania albo zniknięcia (v1437)
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: engine
- Audyt kodu 22.12 (postacie-kamera): ciało z zamrożonym ragdollem może zawisnąć w powietrzu.

### G-1136 Koszt promieni ścian ragdolla niezmierzony w scenie
- Ważność: S4 · Zasięg: wydajność przy wielu potrąceniach
- Opis: drive.ts probeWalls: ok. 68 promieni na sekundę na ciało, do ok. 400 przy 6 ciałach; koszt pick w prawdziwej scenie niezmierzony (v1437)
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: engine

### G-1137 Ragdoll potrąconego: stopy, dłonie i głowa riga do 0,55 m od cząstek przy obrocie w locie
- Ważność: S4 · Zasięg: potrącenia z obrotem w locie
- Opis: poseRig (ragdoll/pose-rig.ts) zgina kolano i łokieć tylko w ich płaszczyźnie z obcięciem do zakresu stawu i gubi skręt, więc końce kończyn odchodzą od cząstek do 0,55 m przy spin; test stawów sprawdza tylko węzły riga (v1437 r2)
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: engine

### G-1138 Ragdoll postaci poza zasięgiem rysowania nie znika i liczy się do budżetu
- Ważność: S4 · Zasięg: potrącenia poza kadrem
- Opis: CharacterViews.update pomija Ragdolls.follow dla niewidocznych (if (!shown) continue), więc wpis nie znika po końcu rzutu, liczy się do budżetu i może zamrozić widoczne ciała; kolejne potrącenie poza zasięgiem startuje ze starej pokazanej pozy (v1437 r2)
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1139 Aktor kurosawa-zamkowa trzy razy w GAME_ACTORS w tym samym punkcie
- Ważność: S4 · Zasięg: dane postaci, Zamek
- Opis: Klucz kurosawa-zamkowa występuje 3 razy w GAME_ACTORS w punkcie (738,165); komentarz w schedules.ts zakłada unikalne klucze (v1436)
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1140 Deszcz: sprawdzenie dachów hal ok. 0,77 ms na klatkę
- Ważność: S4 · Zasięg: wydajność w deszczu
- Opis: builtRoofOver kosztuje ok. 2,2 ms na klatkę przy 2100 kroplach (sonda w Node), z czego hallRoofOver ok. 0,77 ms; tak już na main 4ce11a0b (v1436 r2). Kandydat na indeks przestrzenny dachów
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1142 Ruch uliczny staje za autem gracza zostawionym na pasie, nie wymija go
- Ważność: S3 · Zasięg: całe miasto, auta gracza
- Opis: Ruch traktuje każdą encję car jako przeszkodę (roomBeforePlayerCars) i jej nie wymija; aside działa tylko wobec ciała gracza. Auto gracza zostawione na pasie zatrzymuje kolumnę na stałe. Znalezione przy ADR-0116 etap 3 (syrena odłożona z tego powodu).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1145 Auto sąsiedniego pasa długo trzyma patrol poza ulicą i blokuje RESYNC
- Ważność: S4 · Zasięg: Turystyczna (ziarno 7: wjazd po 16 s; RESYNC zablokowany ok. 30 s), PR #1444
- Opis: admit() odrzuca patrol przez tooLateFor/crowded przy aucie równoległego pasa, a freeFor blokuje powrót na rozkład; patrol znika z ulicy na kilkanaście sekund.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1146 Radiowóz hover szerszy niż zasięg pasa przy furgonetkach
- Ważność: S4 · Zasięg: pasy z wąską jezdnią na trasach patroli (niesprawdzone), PR #1444
- Opis: halfSize tessen-hover daje szerokość 2,24 m wobec ok. 2,2 m furgonetki, dla której liczono zasięg pasa; możliwe wejście nadwozia na krawężnik. Do zmierzenia.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1148 lazy-hot-readers nie łapie Proxy w tablicach sceny CK
- Ważność: S4 · Zasięg: test packages/sim/test/lazy-hot-readers (po #1448)
- Opis: Test sprawdza w miejscach sceny tylko gettery rekordów; STAGE_AUDIENCE albo CINEMA_CROWD jako lazyArray w makeRoles (stageStop czyta show.audience[i] co krok) przechodzi zielono (v1448, mutacja M2b). Dziś na main to zwykła tablica, luka strażnika.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1149 lazy-hot-readers nie wykrywa rekordu lazyRecord w gorącej pętli
- Ważność: S4 · Zasięg: test packages/sim/test/lazy-hot-readers (po #1448)
- Opis: Kontrola getterów nie widzi Proxy lazyRecord (deskryptory wartości); dziś żaden gorący rekord tak nie powstaje, ale strażnik by go nie złapał (v1448).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1150 enterMapTiles: równoległe wywołanie kończy się sukcesem przed wejściem kafli i nie widzi błędu
- Ważność: S4 · Zasięg: rejestr kafli przy częściowym starcie (B3c6)
- Opis: Drugie wywołanie z kaflami w drodze filtruje je przez ask() i od razu się spełnia; wołający po await może czytać ducha (v1453). Przed B3c6 wspólna obietnica na kafel albo sprawdzenie has().
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1151 ci-scope nie puszcza smoke e2e przy zmianie ścieżki rozruchu w sim (@seki/sim/map-tiles)
- Ważność: S4 · Zasięg: CI, PR zmieniające packages/sim/src/content/lublin/tiles.ts
- Opis: PR #1453 zmienia funkcję wołaną przez boot.ts, a ci-scope ocenia: no e2e, nothing a browser draws changed. Rozruch sprawdza tylko lokalny smoke autora (v1453).
- Status: zgłoszone
- Pakiet właściciela: tools

### G-1153 Stopy suną po ziemi w upadku z klipu śmierci po skróceniu bioder (DEATH_CARRY)
- Ważność: S3 · Zasięg: każdy upadek z klipu Death i Death From The Back (strzał w stojącego NPC), całe miasto
- Opis: Od ADR-0119 E0 (#1461) poseDeathFromClip skraca poziome niesienie bioder do DEATH_CARRY 0,5 m (współczynnik 0,45 i 0,44), a nogi zostają względem bioder, więc stopy przesuwają się po ziemi do ok. 0,6 m w trakcie upadku. Poprawka: trzymać stopy na miejscu (IK nóg w klipie śmierci) i skracać tylko tułów, albo przesunąć byt w symulacji (ADR-0119, Poza E0). Znalezione przy weryfikacji v1461b.
- Status: zgłoszone
- Pakiet właściciela: engine
- Ustalenia (29.12, gałąź fix/ciala-po-smierci, wyjęte z paczki): stopy trzymane tam, gdzie stoi na nich klip (plan przesunięcia kostki na klatkę, commity 7e2714862, 1db13c0d6, f25069ee9), zmniejszają przesuw z 0,65 do 0,11 m w chodzie, ale skrócone biodra schodzą na stopę: ok. 0,65 s po strzale z przodu udo wchodzi w dłoń (do 41 mm, przed zmianą 0), a ok. 1,35 s po strzale z tyłu w chodzie noga przechodzi przez nogę (osie 0,5-2 cm, przed zmianą co najmniej 11). Puszczanie stopy, gdy biodra zejdą o 3-13% długości nogi (jedna próba, 360 upadków, 60 kl./s), usuwa oba błędy, ale stopy jadą dalej 14-24 cm (test na zastępczej postaci), a nogi Hany w chodzie po strzale w głowę zbliżają się do 8,5 cm (przed zmianą 14,4). Następny krok: przesunąć byt w symulacji razem z biodrami albo klip z krótszym niesieniem, zamiast trzymania stóp przy skróconych biodrach. Pilnują tego testy całego upadku w death-hands-model i death-legs-model.

### G-1156 Zaparkowane auto PARKED_CARS na pasie łącznicy Ruskiej w216655518
- Ważność: S4 · Zasięg: Podzamcze, (1065,5; 449,3), jedno auto
- Opis: kerbCars stawia auto (p264) przy krawężniku Ruskiej w228683887/w173071058 tam, gdzie odchodzi bezimienna łącznica w216655518 (lanes=1, prawoskręt); środek auta 0,28 m od jej osi. Łącznica nie ma w grze pasa ani ruchu (T-047), więc dziś nie blokuje; po poprawce T-047 tak. Przyczyna: kerbCars pomija drogi spoza ROAD_CHAINS (bezimienne *_link). Proponowana kontrola skanu parked-car-on-lane (k1469, przegląd #1469): baza 7 aut, w tym p264; wariant tylko łącznice i drogi z lanes: 1 auto. Uwagi k1469 do static-car-on-lane na później: przejazdy przez budynek (tunnel=building_passage) liczyć jak drogę otwartą; auto pod mostem daje fałszywy alarm (2 mosty); przy lanes i width brać width jak import.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1159 Trasy patroli Śródmieścia bez połączenia w grafie pasów
- Ważność: S4 · Zasięg: Staszica i pętla Bajkowskiego (shinsekai-7): A* nie znajduje drogi między nimi ani z Nabrzeża
- Opis: Sieć ulic dla aut leży w kilku osobnych obszarach (ADR-0050). Wezwanie w Śródmieściu obsłuży tylko patrol tej samej części sieci albo jednostka z startsToward; patrol z drugiej trasy nie dojedzie. Pomiar laneRoute od połowy jednej trasy do 0,9 drugiej: Staszica i Bajkowskiego dojeżdżają tylko do siebie samych; Podzamcze między sobą 1174 i 1932 m; Nabrzeże 322 i 330 m; między dzielnicami brak drogi (scratchpad hover-etap5/reach.out).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1160 Radiowóz na wezwaniu blokuje pas na wąskiej ulicy
- Ważność: S4 · Zasięg: ulice, na których pullOver nie mieści prawego boku radiowozu na jezdni
- Opis: W stanie engage radiowóz stoi ok. 60 s; gdy zjazd do krawężnika nie mieści się na jezdni, stoi na pasie, a ruch za nim czeka (nie wymija jak gracza). ADR-0116 etap 5a.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1161 Przycięcie przy pierwszym wezwaniu Tessenu: budowa grafu pasów
- Ważność: S4 · Zasięg: pierwsze wezwanie w sesji
- Opis: laneGraph() budowany leniwie w kroku symulacji: 0,65-1,6 s na maszynie testowej. Do rozważenia budowa w tle przy starcie albo podział na kroki. ADR-0116 etap 5a.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1169 Zwłoki wczytane albo wracające z chunkiem leżą w pozie ogłuszenia, nie śmierci
- Ważność: S3 · Zasięg: każde zwłoki po wczytaniu zapisu albo powrocie chunka
- Opis: Widok z transformacją dead przy spawnie gra pozę obezwładnienia zamiast pozy śmierci (uwaga z E0, ADR-0119). Znalezisko E1.
- Status: częściowo (#2172); wcześniej: częściowo (29.12, gałąź fix/ciala-po-smierci: po powrocie kawałka mapy i po wczytaniu na tej samej stronie; po otwarciu strony od nowa brak przyczyny śmierci w Transform); wcześniej: zgłoszone
- Pakiet właściciela: engine
- Częściowo w #2172: po otwarciu strony od nowa zwłoki leżą w ostatniej klatce klipu Death. Zostaje poza zależna od przyczyny śmierci (wymaga pola w kontrakcie).

### G-1170 Torba zabitego za ciałem może wpaść w ścianę albo za krawędź
- Ważność: S4 · Zasięg: zabici przy ścianie, barierce, krawędzi
- Opis: E1 ADR-0119: bagPastBody kładzie torbę 0,8 m za ciałem (od strony Seki w chwili śmierci) bez sprawdzenia kolizji, jak G-918; E3 przenosi łup na ciało.
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1171 Sortowanie w sim przez localeCompare zależy od ustawień regionalnych
- Ważność: S4 · Zasięg: packages/sim: corpses.ts:57 (capCorpses), simulation.ts:302, streaming.ts:175
- Opis: Weryfikacja #1490 (k1490): sim sortuje klucze przez String.prototype.localeCompare, którego wynik zależy od ICU i ustawień regionalnych środowiska. Dziś klucze są ASCII i wynik jest stały w jednym buildzie Node, ale reguła determinizmu sim wymaga porównania niezależnego od środowiska (proste < na kodach znaków). W capCorpses dotyczy tylko remisu dwóch uśpionych zwłok bez id w jednym ticku
- Status: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: test sim: sortowanie kluczy z literami spoza ASCII daje ten sam porządek przy różnych locale (porównanie kodów znaków)

### G-1173 Sonda doorFaults nie sprawdza, czy drzwi niosą panel burty
- Ważność: S4 · Zasięg: packages/engine/test/vehicle-door-probes.ts (doorFaults), test vehicle-look-models
- Opis: Weryfikacja #1491 (k1491): doorFaults buduje siatkę panelu tylko z miejsc, gdzie promień trafia lakier drzwi, więc drzwi bez panelu (panel zostaje na nadwoziu, jak Datsun przed #1491) dają puste sprawdzenia opening i card; stary plik Datsuna padał tylko przez drobne paski. Pole lakieru drzwi z boku: stary Datsun 0,053 m², nowy 0,939 m². Brakuje warunku: lakier drzwi pokrywa część pola obrysu drzwi
- Status: zgłoszone
- Pakiet właściciela: engine
- Test przyjęcia: test vehicle-look-models: drzwi z panelem na nadwoziu (stary veh-datsun-hi) padają na warunku pokrycia panelu, bez pasków

### G-1174 Drzwi Kozła GT (veh-koziol-hi): pasek nadwozia i szczeliny w otworze
- Ważność: S3 · Zasięg: Kozioł GT na 5 bryłach (klucze ? closeup <bryła>:veh-koziol-hi w bazie skanu vehicle-closeup-door: sedan, hatchback, taxi, van, delivery), drzwi otwarte i widok z fotela
- Opis: Sonda doorFaults (#1491): pasek lakieru nadwozia na drzwiach wzdłuż 0,6-0,8 m cięcia (y ok. 1-1,4 m), 510-1500 promieni przez otwór na ulicę i na lakier boczka; zbliżenie z vehicle-props.glb nie ma kabiny po linii drzwi (źródła nie ma w kontenerze, jak G-1104)
- Status: zgłoszone
- Pakiet właściciela: tools (city_vehicles, city_vehicle_doors), packages/app/public/city
- Test przyjęcia: skan vehicle-closeup-door bez kluczy veh-koziol-hi

### G-1175 Drzwi nożycowe hovera Tessenu: paski i promienie przy dachu
- Ważność: S4 · Zasięg: veh-tessen-hi, drzwi otwarte (klucz ? closeup tessen-hover:veh-tessen-hi w bazie skanu vehicle-closeup-door)
- Opis: Sonda doorFaults (#1491): paski 3 i 16 cm2 przy cięciu drzwi, 22 promienie przez otwór i 47 na boczek przy y 1,45-1,50 m; do potwierdzenia zrzutem, bo hover ma inną kabinę
- Status: zgłoszone
- Pakiet właściciela: tools (city_vehicle_hover), packages/app/public/city/vehicles
- Test przyjęcia: skan vehicle-closeup-door bez klucza veh-tessen-hi

### G-1177 Złoty hash determinizmu nie pilnuje fizyki aut
- Ważność: S4 · Zasięg: packages/sim/test/determinism.test.ts (podłoga testowa)
- Opis: Weryfikacja #1492 (v1492): podłoga testowa złotego hasha nie ma żadnego auta (komentarze v52, v53, v55), więc zmiany reguł jazdy, kontaktu nadwozia i obracania aut (G-1158) nie zmieniają hasha. Fizykę aut pilnują tylko testy jednostkowe i test dwóch równych przebiegów Lublina. Do rozważenia: jedno auto z kierowcą AI i jedno zaparkowane na podłodze testowej (zmieni złoty hash raz, ręcznie)
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: determinism.test.ts: podłoga z autem; zmiana reguły jazdy zmienia złoty hash

### G-1178 Kryty odcinek rampy P-1: punkt auta wyżej niż 2,7 m widzi taras nad stropem
- Ważność: S4 · Zasięg: Podzamcze, rampa parkingu P-1, kryty odcinek (ok. x 414, z 12-14)
- Opis: Weryfikacja #1492 (v1492): zapytanie o wysokość gruntu od ok. 2,7 m nad rampą widzi taras nad stropem, więc auto postawione na nosie albo z pochyleniem 60° pod stropem ląduje na tarasie. Przewrotka na bok sięga ok. 2,2 m, więc w zwykłym przebiegu nie zachodzi; przewrotki przez przód nie odtworzono. W samym P-1 taras jest niewidoczny do 3,5 m
- Status: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: test sim: auto z punktem skrzyni 3 m nad krytą rampą P-1 zostaje pod stropem

### G-1181 Miejsce obrotu auta (spotFor) nie widzi brył: przesuwa przez płoty, żywopłoty i na zaparkowane auta
- Ważność: S3 · Zasięg: przewrócone auto przy płotach, żywopłotach, parkingach; zbocza (Szkolna), Plac Zamkowy 722,284
- Opis: Weryfikacja #1492 (v1492e, 8871 miejsc nad stopniem na pasach aut): spotFor szuka tylko poziomu terenu. Przez płoty i na auta 93 → 113 (od rundy 4), budynki 0. Zmiana poziomu >1 m 44 → 141 po zasięgu 5 m z rundy 6: 88 na zboczu Szkolnej (do 4,5 m w górę stoku, +3,5 m), Plac Zamkowy 722,284 (wąski wykop, auto w poprzek, podniesione 3,5 m na plac), Mełgiewska +2 m, Al. Unii Lubelskiej +1,2 m. Kurs auta w szukaniu stały; krokiem luzowania mógłby być kurs dopasowany do wykopu.
- Status: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: spotFor omija bryły i nie zmienia poziomu o więcej niż 1 m, gdy auto spadło z mniej niż 1 m

### G-1184 Test świateł drona przyjmuje pasek reklamy sterczący 12 cm z ekranu (wersja z pudełek)
- Ważność: S4 · Zasięg: drony reklamowe, daleki LOD i bliski bez pliku (boxDrone)
- Opis: Raport G-1176 (#1506): w wersji z pudełek pasek reklamy przechodzi przez ekran, więc odsunięty o 12 cm nadal go dotyka i test go przyjmuje, choć sterczy jak żebro; odsunięcia o 5 i 30 cm padają. Model z pliku łapie każdy przypadek. Naprawa wymaga reguły grubości paska w seat. Dawniej poboczne w G-1176.
- Status: zgłoszone
- Pakiet właściciela: engine (drones)
- Test przyjęcia: drone-lights.test.ts: pasek odsunięty od ekranu o więcej niż 3 cm pada we wszystkich LOD
- Uwagi z weryfikacji #1506 (v1506, 10.12): dron reklamowy ma 998 z 1000 trójkątów, więc kolejna lampa albo pasek wymaga niższego `AIRFRAME_TRIS` dla tego rodzaju (`tools/city_drones.py`); docstring `lights()` nadal mówi „all looking down”; brak nocnego zrzutu drona z ulicy po G-1176 (dorobić przy `shots:compare`).

### G-1186 Szew rzeki OSM z taflą basenu W-3 i ostra krawędź mgły nad lądem
- Ważność: S4 · Zasięg: ujście W-3 x 2505..2506,5, z 467..478; mgła buildWater nad skarpą zachodnią z 452..462
- Opis: Weryfikacja #1509 (v1509): rzeka OSM i tafla basenu mają różne nieprzezroczyste materiały w odległości 0..0,07 m, więc na kilku metrach może być szew albo migotanie (nie uskok). Mgła buildWater to płaskie prostokąty z ostrą krawędzią; najwyższa warstwa (alfa 0,05) wisi 1,4..2,2 m nad skarpą. Ocenione liczbami, bez zrzutów. Kosmetyka: w3-site.test.ts:66 ma 1,5 zamiast W3_BASIN_BLEND.
- Status: zgłoszone
- Pakiet właściciela: engine (water), sim
- Test przyjęcia: zrzut ujścia W-3 nocą i w dzień bez widocznego szwu i krawędzi mgły

### G-1188 Auto ruchu stoi poza rozkładem, gdy gracz przy aucie na pasie patrzy pod prąd
- Ważność: S4 · Zasięg: lokalny
- Opis: Weryfikacja #1514 (v1514): 8:00, ruch high, sedan gracza na pasie, gracz 3 m obok patrzy pod prąd; auto ruchu jedzie za rozkładem ok. 114 s z rozjazdem 758 m i nie wraca na rozkład, bo RESYNC jest blokowany wzrokiem gracza w miejscu startu. Tak samo przed G-1187. Do oceny, czy rozjazd ma limit (np. zniknięcie poza wzrokiem).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1189 E2E: 25 wywołań newGame płaci ok. 60 s kliknięć za tłem tytułu i 30-40 s waitForGame
- Ważność: S4 · Zasięg: CI E2E, wszystkie shardy
- Opis: Znalezisko G-1166 (#1519): ta sama przyczyna co w G-1166 dotyczy pozostałych wywołań newGame (smoke-play real input, smoke, gpu-queue, hud-layout, wait-window i inne); przejście na startNewGame tam, gdzie tytuł nie jest przedmiotem testu, skróci shardy o minuty. giveKaitoPistol przez jump przebudowuje świat (klatka 8,8 s) w każdym specu, który go używa.
- Status: zgłoszone
- Pakiet właściciela: e2e

### G-1190 Rozruch gry pod SwiftShaderem: pierwsze długie zadanie 13-16 s, ok. 23 s kompilacji i GL przed tytułem
- Ważność: S4 · Zasięg: start gry, słabe GPU i telefony
- Opis: Znalezisko G-1166 (#1519): profil CPU rozruchu pod SwiftShaderem, ok. 23 s z 43 s przed gotowym tytułem to (program) (kompilacje shaderów i wywołania GL), tło tytułu rysuje Lublin ok. 2 s/klatkę. Do zbadania w engine, czy to samo kosztuje na słabych telefonach (start i ekran tytułu).
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1193 Stołek nazwanych postaci bez mebla to goły prostopadłościan
- Ważność: S4 · Zasięg: Mei, Ren, zamknięte stragany i inne siedzące postacie bez mebla sceny
- Opis: Znalezisko G-1162 (#1524): rekwizyt stołka to bryła zastępcza (pudło), wbrew zasadzie komiksowego realizmu (docs/zasady-lokacji.md): potrzebny model stołka albo siedzisko ze sceny.
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1207 Ciało w podziemiu płycej niż ok. 1,8 m pod podłogą, którą widzą jego końce, dostaje cios koła z góry
- Ważność: S4 · Zasięg: ciała w pomieszczeniach pod ziemią (GroundVault) z płytkim przykryciem; jedyne takie miejsce: przepust W-3 x 2495-2509, z 406-408 (przykrycie 1,6 m)
- Opis: Z weryfikacji G-1199 (v1558): końce ciała biorą wysokość z sinkHeightAt (podłoga nad ciałem), przycięte do spadku 1,5; przy przykryciu < ok. 1,8 m auto nad ciałem trafia w jego końce, co G-1196 wcześniej blokował. Teoretyczne: w żywej sondzie auto do przepustu nie dojeżdża (bryły), 0 ciosów przed i po.
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone (teoretyczne)
- Pakiet właściciela: sim
- Test przyjęcia: ciało w przepuście W-3, auto nad nim: 0 garbów i ciosów

### G-1208 Ciało leżące na bryle 0,6-1,2 m nieznanej gruntowi bierze wysokość końców z gruntu pod bryłą
- Ważność: S4 · Zasięg: ciało na skrzyni, masce, podwyższonym parterze, wystające poza bryłę
- Opis: Z weryfikacji G-1199 (v1558): końce ciała z sinkHeightAt widzą grunt pod bryłą, nie jej wierzch, więc auto na gruncie obok dostaje cios w końce ciała leżącego na bryle (przed G-1199 nie). Realne tylko, gdy ciało wystaje poza bryłę.
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone (teoretyczne)
- Pakiet właściciela: sim
- Test przyjęcia: ciało na skrzyni 1 m wystające 0,5 m poza nią: auto obok skrzyni nie dostaje ciosu

### G-1224 Ragdoll bierze wyrzut z ostatniego ciosu części auta zamiast z launchT, więc obrót w locie zaczyna się za wcześnie
- Ważność: S4 · Zasięg: rzuty z niesieniem skróconym przez ścianę (#1586), obrót ok. 0,1-0,3 s za wcześnie
- Opis: Z v1586: packages/engine/src/renderer/ragdoll/drive.ts:138 (launchOf) wyznacza wyrzut z ostatniego ciosu części auta, a od #1586 niesienie przyciśnięte do ściany kończy się wcześniej niż ostatni cios; kosmetyka obrotu w locie.
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: engine
- Test przyjęcia: test ragdolla: start obrotu w locie równy launchT planu dla rzutu przyciśniętego do ściany

### G-1225 Normalna koła z różnicy centralnej czyta krawędź stopnia jako zbocze 31 st.: auto stojące kołami jednej strony na krawężniku albo grzbiecie 0,3 m zsuwa się z niego
- Ważność: S4 · Zasięg: auto stojące albo pełznące kołami jednej strony na krawężniku, grzbiecie albo stopniu 0,2-0,3 m
- Opis: Z G-1203: groundNormal (±0,25 m) przy kole 0,12-0,16 m od krawędzi stopnia 0,3 m daje normalną (-0,51; 0,86; 0); połowa nacisku sprężyny pcha auto w bok (2,7 m/s w 0,07 s przy wyrzucie; przy postoju pełzanie 0,02-0,04 m/s i zsunięcie w ok. 2 s). body-ground ma już minmod (G-1158 r4), koła nie. Minmod dla kół łamie dziś G-1198 r2 (zjazd z uskoku) i przejazd po leżącym (strike).
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: auto stojące kołami jednej strony na krawężniku 0,3 m (koła 0,1-0,2 m od krawędzi) bez gazu nie przesuwa się w bok o więcej niż 0,05 m w 5 s, trzy ziarna
- Decyzja użytkownika 12.12 (wariant a): gałąź fix/g1225-kolo-na-krawezniku czeka na G-1254 (podłoga nie widzi bloczka, ADR kontaktu nadwozia); zmiana ziaren G-1209 r2 odrzucona.
- 12.12: gałąź fix/g1225-kolo-na-krawezniku wypchnięta jako kopia (bez PR); etap E3 ADR-0120 po E4 i E1.

### G-1228 traffic-asked nie łapie nearCarLane czytającego tylko kafle pod punktem (W5b)
- Ważność: S4 · Zasięg: test, nie gra
- Opis: Z weryfikacji B3c6d1 (v1594): mutacja tilesNear(x,z,0) w nearCarLane zielona na main i po #1594: pudełko kafla z PIECE_OVERHANG 2,5 m mieści zasięg barier (do 1,65 m: 1,2 m plus pół grubości muru 0,9 m) w punktach z danych; największy znany występ kawałka 2,03 m, więc luka możliwa, choć żaden punkt barier dziś w nią nie trafia
- Status: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: traffic-asked z kawałkiem wystającym ponad ok. 0,85 m poza swoje chunki przy punkcie bariery: mutacja tilesNear(x,z,0) w nearCarLane daje czerwony test

### G-1234 Punkt styku koła nie trafia do zapisu: wczytanie gry w trakcie zjazdu auta z krawędzi rozjeżdża jego tor do 0,47 m
- Ważność: S4 · Zasięg: auto zapisane w chwili, gdy koło trzyma zachowany punkt styku na krawędzi uskoku (od #1602); 23 z 59 chwil zjazdu vana z 2,9 m
- Opis: Od #1602 (G-1233) WheelState.contact jest stanem niesionym między krokami (keptContact), a saved-cars.ts go nie zapisuje. Po wczytaniu koło traci trzymanie do następnego trafienia promieniem, więc tor auta różni się od toru bez zapisu do 0,47 m (weryfikator v1602, sonda zapis-head); auto i tak staje na kołach. Łamie obietnicę saved-cars.ts, że wczytana gra jedzie dalej jak zapisana. Poprawka wymaga pola w zapisie auta, podbicia SAVE_SCHEMA_VERSION i migracji.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: persistence
- Test przyjęcia: zapis i wczytanie vana w każdej z 59 chwil zjazdu z uskoku 2,9 m daje tor równy torowi bez zapisu (stateHash po 120 krokach)
- v1616 (sonda g1210-save, HEAD 861bc53b): zapis i wczytanie hatchbacka w chwili zjazdu z uskoku 1,5 m pod gazem 0,5 (spadek 2,5%, przód za krawędzią, koła --oo) rozjeżdża tor o 4,36 m po 4 s, nie 0,47 m; 3/660 cięć różnych, żadne w czasie trzymania G-1210.
- Z G-1222: atTheWheel(5) z sedanem 30 km/h po potrąceniu pieszego, zapis 12 kroków po kontakcie: hash po wczytaniu równy, auto gracza rozjeżdża się od 32. kroku (1e-6 m, potem więcej); tak samo na main 6b4e0174.
- Z G-1267 r2 (13.12): poza punktem styku (w.contact) poza zapisem jest też obciążenie koła (w.load). Na polu bloczków 0,3 m co 1,2 m wczytanie rozjeżdża tor także na main: 6/107 zapisów, do 5,27 m. Na G-1267 r2 27/107 rozjazdów, wszystkie od w.contact: z kopią w.contact 0/107 (pełzanie czyta obciążenia po sprężynach podkroku, nie z kroku wcześniej).
- v1699b (weryfikator G-1267, 13.12): rozjazd po wczytaniu na polu bloczków 0,3 m urósł po G-1267 z 1,62 do 2,93 m (keptContact, 27/108 cięć); na main tam, gdzie auta jadą (pole 0,12), do 5,27 m.

### G-1237 Auto na dachu na schodach skośnych do kursu zjeżdża kilka razy wolniej niż ze stoku o tym samym nachyleniu
- Ważność: S4 · Zasięg: auto na dachu na schodach ponad 26,6 st., kurs skośny do biegu schodów
- Opis: Z weryfikacji G-1204 (v1610): sedan na dachu na schodach 35,8 st., kurs 1,0 rad do schodów: zjazd 0,65 m w 2 s, przy kursie ±0,3 1,3 m, na gładkim stoku 2,96 m. Część punktów dachu wraca do normalnej gruntu (marsz po ścianie zatrzymany obrysem).
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1239 Auto stojące na bloku traci udział kół w ciężarze bez ruchu i dostaje późny obrót
- Ważność: S4 · Zasięg: van z kołem FR na bloku 0,3 m szerokim 1,2 m, gaz 0,3
- Opis: Z weryfikacji #1612 (v1612): auto stoi nieruchomo (v 0,00), podłoga dotyka bloku, a udział kół w ciężarze spada 0,89 -> 0,68 w 5 s; po spadku poniżej BEARS 0,75 obrót unstuck po ok. 6 s postoju. Main 8eb8ecfe tak samo. Mechanizm nieustalony (pełzanie sprężyn albo tarcie podłogi).
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: van, blok 1,2 m pod FR, gaz 0,3, 12 s: udział kół stały w postoju (±0,05), bez obrotu albo obrót przed 3,5 s postoju

### G-1240 Porzucony van na tarce dostaje obrót za obrotem
- Ważność: S4 · Zasięg: van bez kierowcy na grzbietach 0,3 m co 3,5 m, grzbiet pod środkiem
- Opis: Z weryfikacji #1612 (v1612, runda 2): van położony na dachu albo boku dostaje 5 obrotów w 36 s, przesuwany o 1-1,5 m. Między obrotami staje na kołach, więc gaveUp (TRIES 2) nie działa. Main 8eb8ecfe i HEAD #1612 tak samo; sedan i delivery 1 obrót.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: van na tarce 3,5 m, na dachu i na boku, 36 s bez kierowcy: najwyżej 2 obroty

### G-1241 Auto na hamulcu wsunięte w bryłę walczy z nią co krok: kotwica postoju ściąga je z powrotem w ścianę
- Ważność: S4 · Zasięg: auto na ręcznym albo hamulcu, które zachodzi na bryłę (postawione carOn w bryle, dopchnięte do ściany)
- Opis: Z G-1210: kotwica hold (holdStill) zostaje tam, gdzie auto stało w bryle; collideSolids wypycha je po kroku, a następny krok ściąga z powrotem. Sedan na ręcznym, ściana 0,1/0,2/0,3 m w boku: 3/6/9 m pchnięć w 30 krokach (main 5b0548a1), fizyka liczy auto w ścianie, obraz pokazuje je wypchnięte. car-spawn-floor.test.ts, miejsce level street (70,-50, kurs 1): sedan stawiany 0,45 m w bryle; z kotwicą idącą za pchnięciem v.y 0,062 > 0,05 m/s (próg testu). Dla auta postawionego obrotem naprawione w G-1210 (pushAside).
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: sedan na ręcznym, ściana 0,1/0,2/0,3 m w boku, 60 kroków: pchnięcia w krokach 30-60 < 0,01 m (mediana); car-spawn-floor bez zmiany progu

### G-1242 Auto postawione obrotem stoi trzymane także po krótkim gazie, z dala od miejsca obrotu
- Ważność: S4 · Zasięg: auto po obrocie unstuck, kierowca puszcza krótki gaz i toczy się bez pedału
- Opis: Z v1616 (uwaga A): trzymanie setDown z G-1210 trwa, dopóki kierowca nie uzbiera 3 s pedału na kołach; auto toczące się bez pedału po krótkim gazie staje przy v < 0,2 m/s także pod górę 5% (main 5b0548a1: stacza się 3,9 m). Dla gracza raczej zaleta; do decyzji, czy trzymanie ma wygasać przy pierwszym pedale. Bez progu spadku (zbocze 40% stoi), tak jak auto na ręcznym.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: auto po obrocie, gaz 0,5 przez 0,5 s, potem bez pedałów pod górę 5%: toczy się wstecz jak auto bez obrotu (±0,2 m)

### G-1243 Auto między dwiema ścianami bliższymi niż jego obrys drga: pchnięcie ścian zmienia znak co krok
- Ważność: S4 · Zasięg: auto ukośnie w alejce węższej niż jego obrys pod tym kursem (na dachu przed obrotem i w jego pierwszych 0,4 s, w poprzek alejki 3 m)
- Opis: Z G-1212: collideSolids pcha koła ciała kolejno, przód i tył w przeciwne ściany; suma zmienia znak co krok. Sedan na dachu, kurs 0,1 rad, alejka 0,1 m z każdej strony: ±0,08 m na krok przez 0,4 s obrotu (1,5 m łącznie); sedan w poprzek alejki 3 m: ±0,7 m na krok przed obrotem. Tak samo na main 1bde62b1; G-1212 skraca to do czasu wyprostowania auta.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: sedan, hatchback, van na dachu z kursem 0,1/-0,1/0,15 w alejce 0,1 m: mediana pchnięć od początku obrotu <= 0,1 m; auto w poprzek alejki 3 m: pchnięcie na krok przed obrotem <= 0,05 m

### G-1244 Auto na dachu na grzbiecie wzdłuż wąskiej alejki zostaje po obrocie w ścianach
- Ważność: S4 · Zasięg: auto na dachu w alejce niewiele szerszej od auta z grzbietem 0,3 m wzdłuż jej osi (ridgeL alley)
- Opis: Z G-1212 (#1619) i weryfikacji #1570: żaden kurs, własny ani ściany, nie daje miejsca zdejmującego auto z grzbietu, więc ostatnie rozluźnienie stawia je narożnikami w ścianach jak na main; hatchback w alejce 0,6 m: pchnięcie po obrocie 0,73 m (main przed G-1202) -> 2,05 m. Kurs ściany nic tu nie daje, koszt szukania rośnie 1600-1770 -> 2520-2730 odczytów.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: ridgeL alley 0,6 m, sedan/hatchback/van, kursy 0/0,1/-0,1: po obrocie 0 narożników w ścianie albo auto na grzbiecie bez pchnięć > 0,1 m (mediana)

### G-1245 Obrót przesuwa auto przez przerwę węższą od niego (ogrodzenie, rząd słupków): droga sprawdzana linią, bryły cofają auto, zostaje narożnikami w ścianie
- Ważność: S4 · Zasięg: auto na dachu w przejściu niewiele szerszym od auta, z przerwą w ogrodzeniu albo rzędem słupków z jednej strony
- Opis: Z weryfikacji #1619: szukanie przy własnym kursie wybiera wolne miejsce za ogrodzeniem (przesunięcie -2,5 / -3,5 m), bo clearOfSolids sprawdza drogę odcinkiem środek-miejsce, nie zamiecionym obrysem. Auto ciągnięte przez przerwę 1,6 m albo między słupkami co 1,2 m wraca pod collideSolids i kończy z 1-2 narożnikami w ścianie: 4,5-85 m pchnięć po obrocie (4 modele, kurs 0,1 i 0,3). Tak samo na main 1bde62b1 i po G-1212.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: sedan, hatchback, van na dachu z kursem 0,1/0,3 w alejce 0,1 m z przerwą 1,6 m w jednej ścianie i z rzędem słupków 0,3 m co 1,2 m: mediana narożników po obrocie 0, pchnięcia po obrocie <= 0,1 m

### G-1246 orto:diff porównuje oba refy na kaflach bieżącego checkoutu (zmiana kafli daje 0)
- Ważność: S3 · Zasięg: narzędzie przeglądu kuratora (tools/orto), każda zmiana kafli public/map od #1332
- Opis: diff-snapshot.ts rozpakowuje z refu A tylko packages/core i packages/sim, a kafle (ADR-0114 E1a) wczytuje tools/osm-import/src/tiles-install.ts z dysku bieżącego checkoutu do globalThis (Symbol.for seki.lublin-tables), więc obie strony liczą teren, nawierzchnię i pomosty na tych samych kaflach. Sonda k1617: surface Słowikowskiego w40049369 asphalt -> sett w data/osm/podzamcze.json, osm:build zmienia kafel 3_2 (51 linii), orto:diff HEAD~1 HEAD: nawierzchnia 0 m². Od #1617 (TERRAIN_BAKE) zmiana obrysu pomostu w kaflach daje po stronie A wyjątek 'a bridge's piece ... is not in the baked terrain'. Przeglądy z kaflami zmienionymi po 4.12 opierały orto 0 na porównaniu samego kodu (T-NNN: brak; raport scratchpad k1617-raport.md).
- Status: zgłoszone (k1617, 11.12)
- Pakiet właściciela: Infra / Build (tools/orto)
- Test przyjęcia: zmiana surface jednej drogi w data/osm i osm:build: orto:diff baza..HEAD pokazuje nawierzchnię > 0 m² w chunku tej drogi; zmiana obrysu pomostu: orto:diff przechodzi i pokazuje pomost zmieniony; każdy ref czyta własne kafle (rozpakowane z packages/app/public/map refu, osobny proces albo slot ustawiany per snapshot)

### G-1247 Dodatnie przypadki stopy chodzącego (G-372) bez testu
- Ważność: S4 · Zasięg: testy stopy i ruchu (thin-top, walk, deck-*, alchemia-plaza, terrace-steps, strike-ground-wall)
- Opis: Z v1624: mutacje parametrów FOOT w foothold (up 0,1, width 0,5, step 0,3) przechodzą przez 14 plików testów stopy i ruchu; czerwieni się tylko pairs:true (thin-top, targ lift). Gzyms o ścianę i wąski wierzch ze stopniem obok, które foothold ma przyjmować, nie mają testu, więc regresja stopy chodzącego przejdzie niezauważona.
- Status: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: test, który pada na mutacjach up, width i step w FOOT: chodzący stoi na gzymsie przy ścianie i na wąskim wierzchu ze stopniem obok

### G-1248 Punkty toru potrąconego w bryle przy rampie P-1 i w W-3 przy spoczynku poza bryłą
- Ważność: S4 · Zasięg: rzuty r2 przy rampie P-1 Alchemii (414,-10 a3 50 roof; 414,10 a1 70 i a2 100 somersault), 4 rzuty w W-3 z sondy v1627; także na main
- Opis: Z G-1216 (#1627) i v1627: 1-3 punkty toru lotu albo ślizgu leżą w bryle, choć spoczynek jest poza nią. Przy rampie P-1 to pewnie okolica G-1221 (stopnie przykrycia rampy). W Alchemii sonda v1627 widzi też 2 wypchnięcia > 0,5 m (miejsca niezapisane). Wszystko zastane na main ce331919.
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzuty 414,-10 a3 50 km/h roof i 414,10 a1 70 / a2 100 somersault oraz 4 rzuty W-3 z sondy scratchpad/v1627: żaden punkt toru w bryle
- Z G-1221 (#1634): rzuty r2 414,10 a1 70 i a2 100 somersault bez punktów toru w bryle (przyczyna: czoło stopnia przykrycia rampy). Zostaje 414,-10 a3 50 roof (3 punkty, inna przyczyna) i rzuty W-3.

### G-1249 Podłoga rzutu pod pomostem mostu bez prześwitu pieszego (2 m) jest ścianą dla leżącego ciała
- Ważność: S4 · Zasięg: skraje pomostów mostów do 2 m nad terenem, np. most przy W-3 (pas x 2474-2482, z 411-416); innych mostów nie mierzyłem
- Opis: Z G-1219: strikeWorld.floor bierze ziemię pieszych (GroundField.heightAt z regułą G-062, DECK_HEADROOM 2 m), więc gdzie pomost jest najwyżej 2 m nad terenem, wierzch pomostu jest podłogą rzutu: uskok 1,9-2,1 m w pasie 0,5-0,75 m przy skraju pomostu. Leżące ciało (0,45 m) zmieściłoby się pod pomostem, a zatrzymuje się na pasie jak na ścianie (cios 3-10 m/s).
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzut wzdłuż brzegu pod mostem przy W-3 (2499,5;429,0 a3 fender 90 km/h, ziarna 1..3): ślizg przechodzi pod pomostem tam, gdzie prześwit jest większy niż 0,6 m, bez ciosu w pas

### G-1250 Cios i zabranie prędkości przy zatrzymaniu ślizgu na skarpie (hitSteep) bez testu
- Ważność: S4 · Zasięg: testy ślizgu potrąconego (strike-bank, strike-slope)
- Opis: Z v1630: mutacja usuwająca zabieranie prędkości w twarz skarpy w hitSteep przechodzi przez 52 testy strike i run-over. Cios przy zatrzymaniu na skarpie i miejsce spoczynku po nim nie mają testu, więc regresja ryzyka śmierci w takich rzutach przejdzie niezauważona.
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzut G-1219 (strip 2499,5;429,0 a3 fender 90 km/h): cios przy zatrzymaniu na pasie w zadanym przedziale; mutacja bez zabierania prędkości daje czerwień

### G-1251 Lico portalu rampy P-1 od zewnątrz: prześwit nad rampą 2,151 m przy z 10,7
- Ważność: S4 · Zasięg: jedno miejsce
- Opis: lico portalu rampy P-1 od zewnątrz przy z 10,7: prześwit nad rampą 2,151 m < 2,2 m, tak samo na main; test prześwitu zaczyna od z 11,0, więc lica portalu nie sprawdza (znalezione przy G-1221, kurator k1634)
- Status: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: packages/sim/test/player-car-p1-ramp.test.ts (prześwit od z 11,0)

### G-1252 Wąski wierzch trzymany potrąconego tylko na części powierzchni: ciało zsuwa się na część nietrzymaną, wpada w bryłę i dostaje cios z wypchnięcia
- Ważność: S4 · Zasięg: wąskie wierzchy (< 0,5 m) z podłogą obok tylko przy części krawędzi, np. krawężnik Zamku (-4,19; 11,05) w narożniku dwóch pryzmatów; inne miejsca niezmierzone
- Opis: Z G-1222: foothold leżącego ciała (LIES) zależy od punktu próbnego 0,1 m za bokiem wierzchu i od EDGE_MARGIN 0,05 m, więc ten sam wierzch jest podłogą w jednym punkcie, a 0,1-0,2 m dalej nie. Ciało ląduje na trzymanej części, w ślizgu wjeżdża na nietrzymaną, podłoga spada na ziemię pod wierzchem, środek jest w bryle, a wall wypycha go z ciosem: rzut -4,19,11,05 r4 a5 30 km/h wrap s1 (sonda g1222-sillthrows) cios 2,77 m/s, ryzyko 6,03 -> 7,59%; tor w bryle 4/1080 rzutów przy tym krawężniku (2 także na main, na granicy z = 11,15). Rodzina G-1248 i G-1223.
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzuty sondy g1222-sillthrows przy (-4,19; 11,05), ziarna 1..3: zsunięcie z wąskiego wierzchu bez punktu toru w bryle i bez ciosu ze ściany

### G-1253 Szczelina węższa od ciała między podestami zrzuca potrąconego na ziemię pod nią z ciosem z wypchnięcia
- Ważność: S4 · Zasięg: szczeliny 0,05-0,3 m między bryłami tej samej wysokości (np. pary budynków z G-452); układ syntetyczny: 20/180 rzutów przy 0,05 m, 24/180 przy 0,30 m
- Opis: Z v1638 (G-1222): strikeWorld.floor liczy podłogę w punkcie środka ciała, więc nad szczeliną 5 cm między dwoma podestami 0,6 m daje ziemię; ciało w ślizgu wpada w szczelinę i wall wypycha je z ciosem do ok. 4,8 m/s. Zastane na main 6e62576a, tak samo na HEAD G-1222. Rodzina G-1252.
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzuty przez szczelinę 0,05 m między podestami 0,6 m poza sklepieniem, ziarna 1..3: spoczynek na podeście, bez ciosu ze ściany

### G-1257 Ciało spadające z krawędzi po ślizgu ma fazę slide i pozę leżenia zamiast lotu
- Ważność: S4 · Zasięg: rzuty z drugim lądowaniem po G-1223 (ok. 0,7% rzutów sond przy dachach i krawędziach; np. 65,5,28,4 a7 90 somersault s207)
- Opis: Z G-1223 (v1645): phaseOf (strike-run.ts:26) wyznacza lot jako t < landT, a landT to pierwsze lądowanie; isLying (run-over.ts:55) też. Renderer (engine/renderer/ragdoll/track.ts, landingOf i roadAt) bierze pierwsze trafienie ground, więc przez 0,3-0,8 s spadania z krawędzi figura leży na drodze opadającej razem z nią. Kontrakt StrikePhase w core.
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: engine
- Test przyjęcia: rzut z rejestru G-1223: między oderwaniem od krawędzi a drugim lądowaniem faza i poza lotu

### G-1258 Potrącony w szybkim ślizgu w dół schodów i ramp P-1 trzyma się stopni zamiast oderwać się na krawędzi
- Ważność: S4 · Zasięg: schody i rampy P-1 w Alchemii, rzuty 70-100 km/h, 5/16960 rzutów sondy r2 G-1223 (np. 459,25 a4 100 wrap, 444,25 a4 70 forward)
- Opis: Z G-1223 (raport autora, v1645 potwierdza zastanie na main d51094e3, plan identyczny): zejście ślizgu w jednym kroku jest mniejsze niż DROP (0,3 m), więc ciało nie odrywa się, ale na próbkę toru schodzi o 0,52-0,72 m, a odcinki toru tną stopnie. Oderwania na wypukłości przy dużej prędkości (v²/r > g) model nie zna.
- Status: odłożone (decyzja 13.12: ragdoll i ciała tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzuty 459,25 a4 100 wrap i 444,25 a4 70 forward (sonda r2 G-1223): spadek najwyżej 0,5 m na próbkę toru, bez odcinka toru w bryle

### G-1264 Odcięte obszary siatki marszu GPS (podwórza i pas zachodniego Nabrzeża)
- Ważność: S4 · Zasięg: 247 odciętych obszarów siatki marszu, 26 o powierzchni co najmniej 400 m²
- Opis: Kurator k1657 (12.12): poza dwoma głównymi obszarami (zachód x −200..1122 i Nabrzeże x 2300..2700) siatka marszu ma odcięte obszary, np. pas zachodniego Nabrzeża x 2300..2384, z 60..262 (10 300 m²), podwórza (727; −8) 2896 m² i (291; −233) 2004 m². GPS nie wyznaczy do nich trasy pieszo. Do audytu bram i dróg. Propozycja kontroli skanu walk-pocket: obszar co najmniej 400 m² poza dwoma głównymi, klucz komórka środka, baza 24. Lista: scratchpad topo-k1657-comps.out (poza repo).
- Status: zgłoszone
- Pakiet właściciela: app (gps, siatka marszu) i dane mapy

### G-1272 Drugi wybór atCap (same rzędy podłogi) bez testu i sondy
- Ważność: S4 · Zasięg: obrót na koła, gdy żadne miejsce nie ma całej podłogi wolnej (pole bloczków G-1209 r2)
- Opis: Źródło: v1707 (13.12), weryfikacja G-1271. atCap w righting.ts wybiera najpierw miejsce z całą podłogą (floorUnder), potem z samymi rzędami (rowsUnder, G-1209 r2). Drugiego wyboru nie pilnuje żaden test ani sonda: mutacja atCap bez rzędów przechodzi na gałęzi G-1271, atCap -> undefined przechodzi też na origin/main; rodzina field car:probe nie ma ani jednego obrotu na koła (obroty razem 0), więc atCap nie ćwiczy. Luka sprzed G-1271. Szczegóły: scratchpad v1707-raport.md.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/test, tools/car-probes)
- Test przyjęcia: test albo rodzina car:probe, w której auto na dachu bez miejsca z całą podłogą trafia w atCap; mutacja atCap bez rzędów pada

### G-1274 Dostawczy na schodach 0,17/0,3 m kończy obrót z up 0,87
- Ważność: S4 · Zasięg: auto dostawcze na dachu na schodach 0,17 m wysokości i 0,3 m głębokości (krawędź 0), także na main
- Opis: Źródło: v1707 (13.12), sonda weryfikatora G-1271 (A). Po 14 s auto dostawcze ma up 0,87: nie stoi na kołach (próg 0,9) mimo obrotu; ten sam wynik na main (nie z G-1271). Szczegóły: scratchpad v1707-raport.md i v1707/.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle/righting.ts)
- Test przyjęcia: dostawczy na dachu na schodach 0,17/0,3 m, krawędź 0: po 14 s up > 0,9

### G-1275 Van w alejce przy wale 0,8x2 zostaje na dachu, dostawczy kończy obrót rogami w ścianie
- Ważność: S4 · Zasięg: auto na dachu na wale 0,8x2 m w alejce między dwiema ścianami (bryły 2,5 m), także na main
- Opis: Źródło: v1707 (13.12), sonda weryfikatora G-1271 (B, wał przy ścianach). Van w alejce obustronnej zostaje na dachu 14 s (brak obrotu); auto dostawcze kończy obrót z 2 rogami w bryle ściany. Te same wiersze co do bitu na main (nie z G-1271). Szczegóły: scratchpad v1707-raport.md i v1707/.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle/righting.ts)
- Test przyjęcia: wał 0,8x2 w alejce między ścianami, 4 modele: auto stoi na kołach w 14 s, żaden róg w bryle po obrocie

### G-1279 Koła napędzane w powietrzu rozkręcają się do ogranicznika, auto ląduje na kołach szybszych od jazdy
- Ważność: S4 · Zasięg: auto z gazem w powietrzu (rów, skok, koło zwisające w szczelinie pola bloczków)
- Opis: Znalezisko G-1268 (13.12). Koło bez styku dostaje cały napęd (tyreForces, gałąź w powietrzu), bez kontroli trakcji; ogranicza je tylko ogranicznik obrotów. Rów 0,6x8 przy 25 m/s (datsun): tylne koła w locie 31 m/s przy jeździe 22 m/s; na drugim brzegu pchają auto do przodu (+6 kN) i nos opada 1,43 rad/s, lądowanie nosem przy 0,70 rad, przewrotka przez maskę (sonda ditch po G-1268: przez maskę 1 -> 10). Pole bloczków (hatchback 0.1,0): tylne koło zwisające w szczelinie 38 m/s. Prawdziwa kontrola trakcji i ogranicznik obrotów nie dają kołu w powietrzu rozpędzić się ponad jazdę.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: koło napędzane w powietrzu pod gazem nie wyprzedza prędkości auta o więcej niż próg kontroli trakcji; sonda ditch: przez maskę wraca w stronę main (1)

### G-1280 Hamowanie silnikiem bierze znak z przełożenia, nie z obrotu: auto toczące się do tyłu na biegu 1 jest pchane do tyłu
- Ważność: S4 · Zasięg: auto z kierowcą bez gazu toczące się wstecz na biegu do przodu szybciej niż ok. 2,3 m/s
- Opis: Znalezisko G-1268 (13.12). wheelTorques (drivetrain.ts): hamowanie silnikiem to -(1-gaz)·braking·rpm/limiter razy przełożenie, a rpm liczone z |obrotu|. Na biegu 1 przy obrocie wstecz moment ma znak przełożenia, więc przyspiesza koła wstecz zamiast je hamować. Działa, gdy obroty z kół przekraczają bieg jałowy (sedan: |v| > ok. 2,3 m/s). Pomiar: sedan zrzucony przodem z 2 m na main toczył się wstecz 2,47 m/s, hamowanie silnikiem ok. 0,2 m/s² do tyłu.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: auto na biegu 1 bez gazu toczące się wstecz 3 m/s zwalnia co najmniej tak, jak bez hamowania silnikiem

### G-1281 Opór toczenia poniżej 0,5 m/s proporcjonalny do prędkości: auto z kierowcą bez pedałów nie staje
- Ważność: S4 · Zasięg: auto z kierowcą bez gazu i hamulca toczące się wolniej niż 0,5 m/s
- Opis: Znalezisko G-1268 (13.12). tyreForces: opór toczenia rolling·load·clamp(vx/0,5), więc poniżej 0,5 m/s maleje z prędkością i auto zwalnia wykładniczo (stała ok. 4 s), nie staje. Sedan po zrzucie przodem z 2 m (poprawka G-1268): 0,6 m/s po wylądowaniu, 0,18 m/s po 6 s, 2,2-4,0 m drogi po 10 s. Opór Coulomba zatrzymałby je w ok. 5 s po ok. 1,5 m; automat bez pełzania nie pomaga.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: auto z kierowcą bez pedałów puszczone z 0,6 m/s na płaskim staje (v < 0,05 m/s) w czasie i drodze oporu Coulomba (ok. 5 s, ok. 1,5 m)

### G-1282 Stojąca załoga radiowozu przy heacie 0 blokuje zerowanie watch.sent: numeracja posiłków rośnie w czasie wezwania
- Ważność: S4 · Zasięg: sim, policja: crime-system.ts:420, heat 0 ze stojącą załogą radiowozu (left.every), numeracja posiłków G-179
- Opis: Źródło: weryfikacja v1709b (13.12). Przy heacie 0 stojąca załoga radiowozu sprawia, że warunek left.every nie przechodzi i watch.sent nie jest zerowane; numeracja posiłków (G-179) rośnie dalej w czasie wezwania.
- Status: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/systems/crime-system.ts:420)
- Test przyjęcia: heat 0 ze stojącą załogą radiowozu: watch.sent zerowane, numeracja posiłków zaczyna się od początku przy następnym wezwaniu

### G-1283 Test Hebi sprawdza tylko próbę posiłku, nie wejście posiłku do gry
- Ważność: S4 · Zasięg: QA, policja: packages/sim/test/police-crew*.test.ts, posiłek Hebi (koło Grafy bez wejścia poza wzrokiem graczki)
- Opis: Źródło: weryfikacja v1709b (13.12). Test Hebi sprawdza tylko próbę posiłku (watch.reinforce > 0), nie wejście posiłku Hebi do gry; brak pokrycia koła Grafy bez wejścia poza wzrokiem graczki.
- Status: zgłoszone
- Pakiet właściciela: qa (packages/sim/test/police-crew*.test.ts)
- Test przyjęcia: test Hebi: posiłek faktycznie wchodzi do gry poza wzrokiem graczki, także w kole Grafy

### G-1284 car:probe bez rodziny z wąskim przejściem: gałąź alongFace wzdłuż auta poza pomiarem rutynowym
- Ważność: S4 · Zasięg: QA, auta: car:probe, wąskie przejścia (szczelina, słupki, szczelina na stopniu)
- Opis: Źródło: v1711 (13.12). car:probe nie ma rodziny z wąskim przejściem (szczelina, słupki, szczelina na stopniu); gałąź alongFace wzdłuż auta nie wchodzi do pomiaru rutynowego.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: qa (car:probe)
- Test przyjęcia: car:probe ma rodzinę wąskiego przejścia pokrywającą alongFace; pomiar rutynowy ją uruchamia

### G-1285 Przejście węższe od auta o 2 mm między słupkami 0,05-0,1 m: auto przejeżdża (do decyzji, czy tolerancja)
- Ważność: S4 · Zasięg: sim, auta: przejście o 2 mm (1 mm na bok) węższe od auta między słupkami 0,05-0,1 m; main 14 przypadków, po G-1265 16 na ok. 772
- Opis: Źródło: v1711 (13.12). Auto przejeżdża przez przejście węższe o 2 mm (1 mm na bok) między słupkami 0,05-0,1 m: na main 14 przypadków, po G-1265 16 na ok. 772. Do decyzji, czy to tolerancja.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle)
- Test przyjęcia: decyzja: tolerancja 1 mm na bok opisana w ADR-0120, albo auto nie przejeżdża przez przejście węższe o 2 mm

### G-1286 ADR-0120 D3 nie opisuje przypadku up = Infinity (twarz od nieba)
- Ważność: S4 · Zasięg: docs/ADR: ADR-0120 D3, twarz od nieba po G-1265 daje wyjście wzdłuż auta zamiast null; rodzina roof bez zmian
- Opis: Źródło: v1711 (13.12). ADR-0120 D3 nie opisuje przypadku up = Infinity (twarz od nieba), który po G-1265 daje wyjście wzdłuż auta zamiast null; rodzina roof bez zmian.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: architekt (docs/adr/0120)
- Test przyjęcia: ADR-0120 D3 opisuje przypadek up = Infinity i jego wynik

### G-1287 Zapis i wczytanie auta pełzającego po polu bloczków rozjeżdża tor do 2 m (także na main)
- Ważność: S4 · Zasięg: auto pełzające z kontrolą trakcji po polu bloczków, zapis i wczytanie w trakcie jazdy
- Opis: Źródło: weryfikacja v1714 (13.12), sonda zapisu z cięciem co 3 kroki (carsSnapshot, JSON, restoreCars). Na polu bloczków (car:probe field) tor po wczytaniu rozjeżdża się z torem bez zapisu: datsun 0.1,0 na main 56/160 cięć do 2,05 m, z G-1268 33/160 do 1,34 m; hatchback 0.05,0.9: 55 i 52. Klasa G-1234 (stan kontaktu, np. punkt styku, nie trafia do zapisu). Lądowanie, zrzut przodem i pełzanie pod górę: 0 rozjazdów na 1120 cięć.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle/saved-cars.ts)
- Test przyjęcia: auto na polu bloczków zapisane i wczytane w dowolnym kroku jedzie co do bitu jak bez zapisu (sonda save na polu: 0 rozjazdów)

### G-1288 Koło i nadwozie przy poślizgu łączonym nie wymieniają jednego impulsu: obrót z pełnej siły wzdłużnej, nadwozie po elipsie tarcia
- Ważność: S4 · Zasięg: auto w poślizgu łączonym (zakręt na gazie albo hamulcu, e > 1 w elipsie tarcia)
- Opis: Źródło: weryfikacja v1714 (13.12), uwaga do G-1268. tyre.ts: obrót koła rozwiązany (spinAfter) z pełną siłą wzdłużną along(), a nadwozie po elipsie tarcia dostaje k·fx, gdy e > 1. Przy poślizgu łączonym koło oddaje nadwoziu mniej impulsu, niż samo straciło. Elipsa wewnątrz rozwiązania psuła test poślizgu ogona vehicle-physics (0,193 przy progu 0,14), dlatego G-1268 zostawił ją po rozwiązaniu. Niespójność częściowa, nie blokuje.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle/tyre.ts)
- Test przyjęcia: koło w poślizgu łączonym (e > 1) i nadwozie wymieniają ten sam impuls wzdłużny co do 0,01 N·s na podkrok, test poślizgu ogona vehicle-physics nadal zielony

### G-1289 Auto cofające pod strome zbocze wpada w pętlę obrotów na koła
- Ważność: S4 · Zasięg: auta cofające pod zbocze 30-40% (van, dostawczy na 30%, większość modeli na 40%), na main
- Opis: Znalezisko G-1273 (13.12, sonda brzegowa 288 przebiegów). Ogon wbija się w zbocze, obrót nie odsuwa auta od zbocza, więc po obrocie stan się powtarza (hatchback pod 40% przy hamulcu 0,2: 3-4 obroty w 20 s).
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle/righting.ts)
- Test przyjęcia: sonda brzegowa G-1273: cofanie pod zbocze 30-40% daje najwyżej 1 obrót w 20 s

### G-1290 Kilka obrotów na koła z rzędu na grzbiecie wzdłuż auta i przy ścianie
- Ważność: S4 · Zasięg: grzbiet wzdłuż auta przy gazie 0,3 i krawędzi 0,6 (4 modele po 2 obroty), hatchback za ścianą przy wale 0,4×1 (3 obroty), dostawczy przy ścianie z krawędzią 1,2 (2 obroty); na main
- Opis: Znalezisko G-1273 (13.12, sonda brzegowa). Przypadki z więcej niż jednym obrotem sprzed zmiany G-1273, niezarejestrowane.
- Status: odłożone (decyzja 13.12: fizyka auta tylko ewidentne przełamania); wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle/righting.ts)
- Test przyjęcia: te przypadki sondy brzegowej: najwyżej 1 obrót

### G-1292 targetPresence w planie kontraktu gubi warunek any
- Ważność: S4 · Zasięg: kontrakty, których cel ma obecność z warunkiem any (dziś żaden)
- Opis: Znalezisko v1718 (13.12): sim/src/world/contract-plan.ts:61 targetPresence przepisuje tylko all i none, więc any z bazy celu po cichu znika. Ryzyko ukryte, ujawni się przy pierwszym celu z any.
- Status: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/contract-plan.ts)
- Test przyjęcia: cel kontraktu z obecnością any zachowuje any w planie

### G-1293 stream-catalog-lazy nie przełącza obecności z warunkiem any
- Ważność: S4 · Zasięg: test sim/test/stream-catalog-lazy.test.ts (podwórko myjni i inne obecności any)
- Opis: Znalezisko v1718 (13.12): test zbiera flagi warunków tylko z all i none (stream-catalog-lazy.test.ts:56,107), więc obecność any nie jest sprawdzana przy leniwym katalogu.
- Status: zgłoszone
- Pakiet właściciela: sim (packages/sim/test)
- Test przyjęcia: test przełącza flagi także z any i obejmuje podwórko myjni

### G-1296 Radiowóz: drzwi pasażera bez panelu wewnętrznego
- Ważność: S4 · Zasięg: radiowóz, otwarte drzwi pasażera widziane z bliska lub z wnętrza
- Opis: Znalezisko 5b2 (13.12): renderer radiowozu (packages/engine/src/renderer) rysuje drzwi pasażera bez wewnętrznego panelu, widać pusty środek.
- Status: zgłoszone (13.12)
- Pakiet właściciela: packages/engine
- Test przyjęcia: otwarte drzwi pasażera radiowozu mają panel wewnętrzny; migawka obejrzana przed commitem

### G-1298 Kroki: armourLoad zależy od stanu przedmiotu, więc tempo i masa kroku zmieniają się z zużyciem ubrania
- Ważność: S4 · Zasięg: kroki gracza z pancerną odzieżą (audio i sim)
- Opis: Znalezisko (13.12): packages/sim/src/presentation/footstep-profile.ts:34 armourLoad liczy garmentArmor(g, zone) z worn, a ta wartość zależy od stanu przedmiotu; masa kroku (mass: 1 + armourLoad) zmienia się z zużyciem. Do rozstrzygnięcia, czy zamierzone.
- Status: zgłoszone (13.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: ta sama odzież w różnym stanie daje ten sam armourLoad albo test dokumentuje zależność

### G-1300 Śmierć E2: brak testu uśpionych zwłok ze starego zapisu liczonych do puli; komentarz SimulationOptions.crowd nieaktualny
- Ważność: S4 · Zasięg: usuwanie zwłok poza kadrem (ADR-0119 E2, PR #1730), po scaleniu #1730
- Opis: Po scaleniu #1730: brak testu, że uśpione zwłoki wczytane ze starego zapisu liczą się do puli (sleepers.forget; dawny test w packages/sim/test/corpse-cap.test.ts). Komentarz SimulationOptions.crowd w packages/sim/src/simulation.ts:57 ("Never saved, so it changes no outcome") nieaktualny: ustawienie wybiera też pulę zwłok.
- Status: zgłoszone (13.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: zwłoki uśpione ze starego zapisu wczytane i liczone do puli, forget zwalnia miejsce; komentarz crowd opisuje pulę zwłok

### G-1302 Nabrzeże, narożnik Grafa i ronda Cybulskiego: kawałek chodnika ok. 4 m² zamieniony w trawę do krawężnika
- Ważność: S4 · Zasięg: nabrzeze-0-0 (2493,5–2495,9; 212,3–215,3), po sieci ulic per dzielnica (E4 cz.3)
- Opis: Ten sam obrys, w main sidewalk, teraz grass. Ortofoto: 2,4 m² kostki (przy krawężniku i zebrze), 1,6 m² zieleni. Klasa G-825
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kostka wzdłuż krawężnika i przy zebrze, klucz lawn-strip-on-paving znika
- Klucze skanu: lawn-strip-on-paving nabrzeze-0-0 2490,210

### G-1303 Nabrzeże, Mełgiewska: pas trawy 0,15 m między ciągiem pieszym a chodnikiem skrócony, goła rysa ok. 6,5 m
- Ważność: S4 · Zasięg: nabrzeze-1-0 (2616,5–2623; 137–140), po sieci ulic per dzielnica (E4 cz.3)
- Opis: Kawałek trawy 66 w main sięga x 2616,5–2631, teraz 2623–2631; goły teren +0,43 m². Ortofoto: zieleń
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: pas trawy ciągły jak w main, klucze ground-strip-gap znikają
- Klucze skanu: ground-strip-gap nabrzeze-1-0 2610,130; ground-strip-gap nabrzeze-1-0 2620,130

### G-1304 Auto bez pedałów pełznie bokiem na zboczu 20–30%
- Ważność: S3 · Zasięg: auto bez gazu i hamulca na zboczu 20–30% (packages/sim, ruch pojazdów)
- Opis: Znalezisko z G-1183 (#1753, 16.12): po poprawce opony przy prędkości bliskiej zera auto bez pedałów na zboczu 20–30% nadal pełznie bokiem (ruch bez napędu).
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: auto bez pedałów zaparkowane na zboczu 20–30% stoi w miejscu przez 60 s (przesunięcie poniżej 0,05 m)

### G-1305 Policja v1742c/d: pierwsze auto zatrzymuje się przy skrzyżowaniu
- Ważność: S4 · Zasięg: radiowóz oddziału 6b przy skrzyżowaniu (packages/sim/src/world/police*)
- Opis: Z weryfikacji v1742c/d (#1742): pierwsze auto jadące do miejsca czynu zatrzymuje się przy skrzyżowaniu zamiast je przejechać. Do potwierdzenia sondą.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: radiowóz jadący na wezwanie przejeżdża skrzyżowanie bez postoju, test w police-crew

### G-1306 Policja: pullUp zatrzymuje radiowóz bliżej, niż pozwala droga hamowania
- Ważność: S4 · Zasięg: pullUp radiowozu (packages/sim/src/world/police*)
- Opis: Z v1742c/d (#1742): pullUp ustawia postój bliżej celu, niż wynika z drogi hamowania przy prędkości dojazdu, więc radiowóz przejeżdża cel albo hamuje nienaturalnie.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: postój pullUp nie bliżej niż droga hamowania z prędkości dojazdu; test dla 3 prędkości
- Przegląd 22.12 (nadal jest): packages/sim/src/systems/police-call-system.ts:184: gdy graczka stoi na pasie z przodu, to = max(s+1, min(stop+8, her.s-8)), więc postój nadal wypada bliżej niż droga hamowania v²/8; kod bez zmian od #1742. Komentarz mówi, że to celowe (mocniejsze hamowanie, żeby na nią nie wjechać), ale warunek testu przyjęcia nie jest spełniony i testu dla 3 prędkości brak. Do zamknięcia decyzją, nie jako naprawione.

### G-1308 Policja: Grafa s12/s30 przez 40 s bez radiowozu
- Ważność: S3 · Zasięg: ziarna 12 i 30, okolica Grafa (packages/sim, oddział policji)
- Opis: Z v1742c/d (#1742): w scenach s12 i s30 przez 40 s od wezwania nie ma żadnego radiowozu w okolicy Grafa.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: s12 i s30: radiowóz w okolicy w ciągu 25 s od wezwania

### G-1309 Policja: kolejność ciał (zwłok) po wczytaniu zapisu inna niż przed zapisem
- Ważność: S4 · Zasięg: ciała w świecie po wczytaniu (packages/sim)
- Opis: Z v1742c/d (#1742): po wczytaniu zapisu kolejność ciał w kolekcji różni się od kolejności przed zapisem, co zmienia wybór ciała przez radiowóz.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: zapis i wczytanie: te same ciała w tej samej kolejności, test wyboru ciała

### G-1310 Policja: pullUp przy MAX_UNITS
- Ważność: S4 · Zasięg: oddział policji przy limicie MAX_UNITS (packages/sim/src/world/police*)
- Opis: Z v1742c/d (#1742): zachowanie pullUp przy osiągniętym MAX_UNITS jest niezdefiniowane i nieprzetestowane.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: test: przy MAX_UNITS wezwanie wsparcia nie gubi jednostki ani nie dubluje postoju

### G-1311 gangWitnesses nie sprawdza, czy miejsce czynu leży na terenie członka gangu
- Ważność: S4 · Zasięg: packages/sim/src/systems/gang-witness.ts
- Opis: Z #1758 (1A+2A, 16.12): gangWitnesses uznaje członka za świadka bez sprawdzenia, czy miejsce czynu leży na jego terenie.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: czyn poza terenem gangu nie odbiera tolerancji członkowi, test w gang-witness

### G-1312 test:related przy zmianie crime-system nie wybiera determinism, territory ani street-crime*
- Ważność: S3 · Zasięg: tools/test-related (zależności crime-system)
- Opis: Z #1758 (16.12): test:related dla zmiany crime-system pomija determinism.test.ts, testy territory i street-crime*, więc gates u autora nie łapią regresji.
- Status: zgłoszone (16.12)
- Pakiet właściciela: tools
- Test przyjęcia: test:related po zmianie crime-system wybiera determinism, territory i street-crime*

### G-1313 Brak wskaźnika postępu przytrzymania E3
- Ważność: S4 · Zasięg: przytrzymanie 0,4 s (E3 cz.3, #1748), packages/ui
- Opis: Przytrzymanie 0,4 s z E3 cz.3 nie pokazuje graczowi wskaźnika postępu.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/ui
- Test przyjęcia: podczas przytrzymania widoczny pasek postępu do 0,4 s

### G-1316 Zwłoki z kluczem ze starych zapisów bez broni
- Ważność: S4 · Zasięg: zwłoki wczytane ze starych zapisów (packages/sim, persistence)
- Opis: Z vE3: zwłoki z kluczem we wczytanym starym zapisie nie mają broni, więc ścieżka łupu (klucz) różni się od nowej gry.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: wczytanie starego zapisu ze zwłokami z kluczem: klucz do wzięcia, brak błędu bez broni

### G-1317 Hebi: trafienie radiowozu z załogą podnosi Hebi z 1 na 2 (raport po heat.faction), 3× HeatChanged w jednym kroku, brak testu strzału NPC przy patrolu
- Ważność: S3 · Zasięg: pościg Hebi (v1737, packages/sim, do 6b)
- Opis: Z v1737: przy pościgu Hebi trafienie radiowozu z załogą podnosi Hebi 1→2 (raportowane po heat.faction); w jednym kroku powstają 3 zdarzenia HeatChanged; brak testu strzału NPC przy patrolu.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: pościg Hebi: trafienie radiowozu daje jedno HeatChanged i poziom zgodny z decyzją; test strzału NPC przy patrolu

### G-1318 Zakleszczenie ruchu: rondo Cybulskiego (także main, ziarno 404) i Mełgiewska/Grafa po postoju radiowozu
- Ważność: S3 · Zasięg: rondo Cybulskiego (ziarno 404), Mełgiewska/Grafa (packages/sim, ruch)
- Opis: Z v1737: ruch zakleszcza się na rondzie Cybulskiego (także na main, ziarno 404) oraz na Mełgiewskiej/Grafa po postoju radiowozu.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: ziarno 404: ruch na rondzie Cybulskiego płynie 120 s bez postoju dłuższego niż 30 s

### G-1319 traffic-siren: liczenie co krok
- Ważność: S4 · Zasięg: traffic-siren (packages/sim, v1737)
- Opis: Z v1737: system traffic-siren przelicza dane co krok symulacji zamiast przy zmianie, zbędny koszt.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: traffic-siren liczy tylko przy zmianie stanu jednostki; test liczby wywołań

### G-1320 roomRight: róg z jezdni
- Ważność: S4 · Zasięg: roomRight (v1737)
- Opis: Z v1737: roomRight wybiera róg pomieszczenia z jezdni zamiast z wnętrza.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: róg roomRight leży w obrysie pomieszczenia

### G-1321 Zwłoki z ramienia ze starym death.tick
- Ważność: S4 · Zasięg: zwłoki noszone na ramieniu, wczytane ze starego zapisu (packages/sim)
- Opis: Z review po #1730: zwłoki z ramienia mają po wczytaniu stary death.tick.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: zwłoki z ramienia po wczytaniu mają poprawny death.tick

### G-1322 Policja: drugi radiowóz oddziału 3 spóźniony o 10–25 s, przy ziarnie 2 tylko jeden
- Ważność: S3 · Zasięg: oddział 3, ziarno 2 (6b2, packages/sim)
- Opis: Z v6b2 (16.12, #1759): drugi radiowóz oddziału 3 przyjeżdża o 10–25 s później, przy ziarnie 2 przyjeżdża tylko jeden.
- Status: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: oddział 3: dwa radiowozy w ciągu 10 s od pierwszego, ziarno 2 też

### G-1323 Zmiana celu GPS bez resetu może zostawić dzierżawę strony starego wyszukiwania (niepotwierdzone)
- Ważność: S4 · Zasięg: GPS (v1740, packages/sim)
- Opis: Niepotwierdzone. Z v1740: zmiana celu bez reset może zostawić dzierżawę strony starego wyszukiwania. Wyciek dzierżawy GPS naprawiono w B3c8d3b (#1743), więc do sprawdzenia, czy zgłoszenie jeszcze aktualne.
- Status: zgłoszone (16.12, niepotwierdzone)
- Pakiet właściciela: packages/sim
- Test przyjęcia: zmiana celu GPS bez reset zwalnia dzierżawę strony starego wyszukiwania

### G-1335 Chód w kucki bez pięści: kostka pod podłogą przez kilka klatek
- Ważność: S3 · Zasięg: wąski (gracz i NPC, chód w kucki bez dobytych pięści)
- Opis: Proceduralny chód w kucki bez pięści obniża kostkę do −0,19 m na kilka klatek (znalezisko poboczne naprawy G-1334, PR #1774).
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: crouch-clips.test.ts: chód w kucki bez pięści, kostki ≥ −0,03 m w każdej klatce

### G-1336 Kuc z pięściami w gardzie: kostka pod podłogą przy schodzeniu, tylna stopa za wysoko w klęku
- Ważność: S4 · Zasięg: wąski (gracz i NPC z pięściami w gardzie ≥ 0,6, kuc w miejscu)
- Opis: Weryfikacja PR #1774: przy gardzie ≥ 0,6 w kucu w miejscu kostka w trakcie schodzenia spada do −0,031…−0,037 m (na HEAD^ ≥ +0,007), a w ustalonym klęku tylna kostka jest na 0,087 m zamiast 0,060 jak bez pięści. Test G-1334 puszcza tylko guard = 0. Sonda weryfikatora: v-g1334-probe.test.ts (scratchpad orkiestratora).
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: fist-clips.test.ts: kuc z gardą 0,6 i 1, kostki ≥ −0,03 m, tylne kolano jak w klęku bez pięści

### G-1337 Cięcie ostrzem obraca postać o ok. 41° na klatkę
- Ważność: S3 · Zasięg: lokalny
- Opis: Przy ataku bronią białą postać obraca się o ok. 41° na klatkę, czytelny skok orientacji. Źródło: znalezisko weryfikatora 17.12, PR #1778.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-1338 Pałka po trafieniu: urwane przejście klipu 0,07/0,13 s
- Ważność: S4 · Zasięg: lokalny
- Opis: Po trafieniu pałką klip przechodzi w następny w 0,07/0,13 s, bez płynnego przejścia. Źródło: znalezisko weryfikatora 17.12, PR #1778.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-1339 Przeładowanie przerwane strzałem przeskakuje pozę bez przejścia
- Ważność: S4 · Zasięg: lokalny
- Opis: Strzał w trakcie przeładowania przełącza pozę skokowo, bez przejścia między klipami. Źródło: znalezisko weryfikatora 17.12.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-1340 Przeładowanie z perkiem obraca postać o ok. 4° na klatkę
- Ważność: S4 · Zasięg: lokalny
- Opis: Przeładowanie z perkiem obraca postać o ok. 4° na klatkę. Źródło: znalezisko weryfikatora 17.12.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-1341 Po przekroczeniu limitu czasu zostają kopie katalogu dowod
- Ważność: S4 · Zasięg: rzadki
- Opis: Po przekroczeniu limitu czasu w repozytorium zostają kopie katalogu dowod. Źródło: znalezisko weryfikatora 17.12.
- Status: zgłoszone
- Pakiet właściciela: tools

### G-1342 W TPP pięści zostają uniesione przez 15 s w czasie rozmowy
- Ważność: S3 · Zasięg: lokalny
- Opis: W widoku TPP pięści pozostają uniesione przez 15 s podczas rozmowy. Źródło: znalezisko weryfikatora 17.12, PR #1781.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-1343 fists.test sprawdza stałą przed zachowaniem
- Ważność: S4 · Zasięg: rzadki
- Opis: Test fists.test sprawdza stałą przed zachowaniem; kolejność asercji do odwrócenia. Źródło: znalezisko weryfikatora 17.12, PR #1781.
- Status: zgłoszone
- Pakiet właściciela: QA

### G-1344 Po onProps nie odświeżają się widoki łupu w prop-views
- Ważność: S3 · Zasięg: lokalny
- Opis: Po wywołaniu onProps widoki łupu w prop-views nie są odświeżane. Źródło: znalezisko weryfikatora 17.12, PR #1782.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-1346 test:related w pnpm gates pomija testy sim osiągane przez index.ts
- Ważność: S3 · Zasięg: szeroki
- Opis: test:related nie uruchamia testów sim osiąganych przez index.ts; przypadek: loot.test w PR #1782. Źródło: znalezisko weryfikatora 17.12.
- Status: zgłoszone
- Pakiet właściciela: tools
- Przegląd 22.12 (naprawione częściowo): Krawędzie po nazwie przez index.ts działają: --list dla samego loot.ts, loot-system.ts albo body-loot.ts wybiera sim/test/loot.test.ts. Zostaje przypadek z wpisu: dla wszystkich plików src z PR #1782 loot.test.ts jest wśród 237 kandydatów, ale odpada przez limit --max 40 (wybranych 47), a pnpm gates woła related.ts bez podniesienia limitu (tools/gates/src/plan.ts:77).

### G-1347 test:related pomija corrections.test.ts przy zmianie data/osm/*.json
- Ważność: S3 · Zasięg: szeroki
- Opis: Zmiana data/osm/*.json nie uruchamia tools/osm-import/test/corrections.test.ts w test:related. Źródło: znalezisko weryfikatora 17.12, PR #1771.
- Status: zgłoszone
- Pakiet właściciela: tools

### G-1348 Brak testu istnienia ID korekt OSM i landmark-heights w wyciągach
- Ważność: S3 · Zasięg: szeroki
- Opis: Brak testu, że każde ID korekty OSM i landmark-heights istnieje w wyciągach; zmiana ID w OSM po cichu wyłącza korektę (Karmelici r5420467→w1588492813). Źródło: znalezisko weryfikatora 17.12, PR #1771.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-1349 Kładki poza ulicą: 10 z 15; brak kontroli skanu footbridge-off-street
- Ważność: S3 · Zasięg: lokalny
- Opis: 10 z 15 kładek leży poza ulicą, a skan nie ma kontroli footbridge-off-street. Źródło: znalezisko weryfikatora 17.12, PR #1771.
- Status: zgłoszone
- Pakiet właściciela: tools/glitch-scan

### G-1351 Chodniki Szewskiej i Probostwa leżą na jezdni
- Ważność: S3 · Zasięg: lokalny
- Opis: Chodniki ulic Szewskiej i Probostwa leżą na jezdni. Źródło: uwagi kuratora, PR #1771.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- 18.12 kurator G-1350: zawęzić do Szewskiej w1054482092 (oś footway 1,1–2 m w asfalcie, poza tolerancją 1 m z decyzji 18.12; krawędź w cieniu na ortofoto) i Probostwa w1593339262; wiersz T w gałęzi G-1350.

### G-1352 Pliki veh-porsche*.glb bez pliku .license
- Ważność: S4 · Zasięg: rzadki
- Opis: Pliki veh-porsche*.glb nie mają pliku .license. Źródło: znalezisko weryfikatora 17.12.
- Status: zgłoszone
- Pakiet właściciela: tools

### G-1353 Stopa ześlizguje się ze szczebla przy wyjściu z drabiny na wysokości ≠ 1,1 m
- Ważność: S3 · Zasięg: lokalny
- Opis: Przy wyjściu z drabiny na wysokości innej niż 1,1 m stopa ześlizguje się ze szczebla. Źródło: znalezisko weryfikatora 17.12, PR #1784.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-1354 Pas 5 cm w onWayOut drabiny
- Ważność: S4 · Zasięg: rzadki
- Opis: W onWayOut drabiny jest pas 5 cm. Źródło: znalezisko weryfikatora 17.12, PR #1784.
- Status: zgłoszone
- Pakiet właściciela: packages/sim

### G-1355 Klip drabiny bez interpolacji
- Ważność: S4 · Zasięg: lokalny
- Opis: Klip drabiny odtwarzany jest bez interpolacji. Źródło: znalezisko weryfikatora 17.12, PR #1784.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-1356 Manifest drabiny wskazuje brakujący folder broadside/
- Ważność: S4 · Zasięg: rzadki
- Opis: Manifest drabiny wskazuje nieistniejący folder broadside/. Źródło: znalezisko weryfikatora 17.12, PR #1784.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-1357 test:related nie łapie pięciu zależności testów (zapis, credits, mapa, fikstury migracji, propy Alchemii)
- Ważność: S4 · Zasięg: narzędzia · Koszt: średni
- Opis: Zmiana nie uruchamia powiązanych testów w: reinforcement-sidestep przy zmianie wersji zapisu; credits.test przy nowym glb; tools/mapa/test/mapa.test.ts przy przesunięciu cytowanej linii; fikstur saves-before-tile-ids i łańcucha migracji w packages/app/test/item-level-session.test.ts; testów liczących propy Alchemii od końca (PAVILION_ROOF_PROPS.length) przy dodaniu propu na końcu ALCHEMIA_PROPS. Źródło: znalezisko weryfikatora.
- Status: zgłoszone
- Pakiet właściciela: tools (test:related, mapa zależności)
- Test przyjęcia: test:related dla każdej z pięciu zmian wybiera wskazany test

### G-1358 Obserwowany mieszkaniec, który powinien się schować przed deszczem, zachowuje starą aktywność przy zmianie slotu
- Ważność: S4 · Zasięg: lokalny · Koszt: mały
- Opis: crowd-system.ts:97: obserwowany mieszkaniec, który powinien się schować przed deszczem, zachowuje starą aktywność przy zmianie slotu (ADR-0112).
- Status: zgłoszone
- Pakiet właściciela: packages/sim (crowd-system.ts)
- Test przyjęcia: test crowd-system: obserwowany mieszkaniec chowa się przy zmianie slotu na deszczowy

### G-1359 stepWeather ignoruje parametr URL ?weather=
- Ważność: S4 · Zasięg: rzadki · Koszt: mały
- Opis: stepWeather nie uwzględnia parametru URL ?weather=, więc wymuszona pogoda nie obowiązuje w tej ścieżce.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (pogoda) albo packages/app
- Test przyjęcia: test: ?weather=rain wymusza pogodę także w stepWeather

### G-1360 glitch-shots: limit 180 s za krótki na SwiftShader
- Ważność: S4 · Zasięg: narzędzia · Koszt: mały
- Opis: Limit 180 s w glitch-shots jest za krótki na SwiftShader (bez GPU); zrzuty przerywane przez timeout.
- Status: zgłoszone
- Pakiet właściciela: e2e (glitch-shots)
- Test przyjęcia: glitch-shots kończy zrzut na SwiftShader w podniesionym limicie

### G-1362 Panorama: podHash w shaderze rośnie przy długiej grze (precyzja)
- Ważność: S4 · Zasięg: rzadki · Koszt: mały
- Opis: Panorama: podHash w shaderze rośnie wraz z czasem długiej gry, więc maleje precyzja float i ruch kładek oraz reklam może się rwać.
- Status: zgłoszone
- Pakiet właściciela: packages/engine (panorama)
- Test przyjęcia: podHash ograniczony (modulo) i stabilny po wielogodzinnej grze

### G-1363 Drony zwiadowcze: droneAt trzyma drona 10 m nad graczką bez względu na geometrię, w tunelu wisi w bryle
- Ważność: S4 · Zasięg: rzadki · Koszt: średni
- Opis: ADR-0116 7b: droneAt trzyma drona 10 m nad graczką bez względu na geometrię, w tunelu wisi w bryle. Do tego: kolejność skaner→drony w createSystems() nieudokumentowana komentarzem (ADR-0002); dach pomieszczenia sprawdzany tylko w kodzie.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (droneAt, createSystems)
- Test przyjęcia: test: dron w tunelu i pod dachem nie leży w bryle; komentarz kolejności w createSystems()

### G-1364 Wirniki dronów: przy 30 kl./s krok 36° wobec połowy podziałki 22,5°, łopaty pozornie kręcą się wstecz
- Ważność: S4 · Zasięg: rzadki · Koszt: mały
- Opis: drone-rotors.ts ROTOR_SPEED: przy 30 kl./s krok 36° przekracza połowę podziałki 22,5° (efekt wagon wheel), łopaty pozornie kręcą się wstecz. Drony zwiadowcze mają beat: 0, więc oba wirniki są w tej samej fazie.
- Status: zgłoszone
- Pakiet właściciela: packages/engine (drone-rotors.ts)
- Test przyjęcia: krok wirnika na klatkę poniżej połowy podziałki; wirniki w różnych fazach

### G-1365 Hovercar cywilny: brak zbliżenia -hi, brak kołysania i dźwięku
- Ważność: S4 · Zasięg: lokalny · Koszt: średni
- Opis: ADR-0116 7a: cywilny hovercar nie ma zbliżenia -hi, kołysania ani dźwięku.
- Status: zgłoszone
- Pakiet właściciela: packages/engine (auta, audio)
- Test przyjęcia: hovercar ma model -hi, kołysanie i dźwięk

### G-1366 Walka (ADR-0125 3b): cztery rozjazdy po parowaniu, wczytaniu w powaleniu i śmierci w powaleniu
- Ważność: S3 · Zasięg: lokalny · Koszt: średni
- Opis: (1) postrzał NPC ogłuszonego po parowaniu gra uppercut zamiast „Taking Punch” (renderer poznaje cios kończący po długości ogłuszenia); (2) wczytanie zapisu w trakcie powalenia pokazuje stojącego NPC (knockedAt poza zapisem, grozi migracją schematu); (3) śmierć w powaleniu z ragdollem niesprawdzona; (4) pierwsza klatka zabitego po progu 0,12 s osiada z pozy powalenia zamiast grać klip śmierci (knockdown-clips.ts:109).
- Status: częściowo (#2053: pkt 1, 3 i 4; zostaje pkt 2); wcześniej: zgłoszone
- Pakiet właściciela: packages/engine, packages/sim, packages/persistence
- Test przyjęcia: testy: klip po postrzale ogłuszonego, wczytanie w powaleniu, śmierć w powaleniu, klip śmierci od pierwszej klatki
- 23.12 (ADR-0125 4b2c, #2053): pkt 1, 3 i 4 naprawione z testami (fist-clips, knockdown-death); w pkt 3 powalenie wracało po podniesieniu ciała z ragdolla (stawy do 2,3 m od miejsca). Zostaje pkt 2: wczytanie w powaleniu, przy najbliższym podbiciu wersji zapisu.

### G-1367 ADR-0119 E4: migracja usuwa powalone ciało bez łupu, gdy nie ma torby
- Ważność: S3 · Zasięg: lokalny · Koszt: mały
- Opis: Migracja ADR-0119 E4 usuwa powalone ciało bez łupu, gdy nie ma torby (możliwa utrata ciała przy wczytaniu starego zapisu).
- Status: zgłoszone
- Pakiet właściciela: packages/persistence (migrations.ts)
- Test przyjęcia: test migracji: powalone ciało bez torby zostaje

### G-1368 Burza (ADR-0112): weatherAt liczone dwa razy na klatkę
- Ważność: S4 · Zasięg: lokalny · Koszt: mały
- Opis: Przy burzy weatherAt jest liczone dwa razy na klatkę (zbędny koszt).
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: weatherAt wywołane raz na klatkę

### G-1369 ADR-0119 E6: ponowna śmierć członka z tym samym kluczem zastępuje nieodebraną torbę i broń poprzedniej śmierci
- Ważność: S3 · Zasięg: lokalny · Koszt: średni
- Opis: packages/core/src/items/loot.ts:391: klucz pojemnika bez ticku, więc ponowna śmierć członka z tym samym kluczem zastępuje nieodebraną torbę i broń poprzedniej śmierci; łup ponownie zabitego identyczny (strumień loot:<key>).
- Status: zgłoszone
- Pakiet właściciela: packages/core (items/loot.ts)
- Test przyjęcia: test: dwie śmierci tego samego członka dają dwie torby i różny łup

### G-1371 Datsun: szewron na zbliżeniu
- Ważność: S4 · Zasięg: lokalny · Koszt: mały
- Opis: Szewron widoczny na zbliżeniu Datsuna. Zrzut: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-dt-speck.png.
- Status: zgłoszone
- Pakiet właściciela: packages/engine (auta, Blender)
- Test przyjęcia: nowy zrzut zbliżenia Datsuna bez szewronu

### G-1372 fpp-hands.test nie przywraca fetch (brak vi.unstubAllGlobals)
- Ważność: S4 · Zasięg: narzędzia · Koszt: mały
- Opis: fpp-hands.test podmienia fetch i nie przywraca go (brak vi.unstubAllGlobals), co może przeciekać do innych testów.
- Status: zgłoszone
- Pakiet właściciela: packages/engine (test)
- Test przyjęcia: fpp-hands.test wywołuje vi.unstubAllGlobals w afterEach

### G-1373 vitest uruchomiony z katalogu packages/sim pada bez kafli mapy (setupFiles tylko w głównym configu)
- Ważność: S4 · Zasięg: narzędzia · Koszt: mały
- Opis: vitest z katalogu packages/sim pada bez kafli mapy, bo setupFiles jest tylko w głównym configu.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (konfiguracje vitest)
- Test przyjęcia: vitest uruchomiony w packages/sim przechodzi albo jasno wskazuje root

### G-1374 Upadek po Quick Takedown: biodra przeskakują o ok. 0,10 m w jednej klatce
- Ważność: S4 · Zasięg: walka wręcz, Quick Takedown
- Opis: Przy przejściu z duszenia w upadek biodra ofiary przeskakują o ok. 0,103 m w jednej klatce (przy pełnym duszeniu 0,039 m). grab-clip.ts, layHeld i fallClipTime; test pilnuje tylko głowy (próg 0,1). Weryfikator ADR-0125 e3c r2, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Rendering / NPR (engine/src/renderer)
- Test przyjęcia: skok bioder przy przejściu duszenie→upadek poniżej 0,05 m na klatkę, mierzony przez CharacterViews

### G-1375 Wczytanie zapisu z obudzonym strażnikiem: alerted=false, lastKnown zostaje
- Ważność: S4 · Zasięg: zapis i wczytanie, AI strażników
- Opis: Zapis z obudzonym strażnikiem (alerted=true, search=0) po wczytaniu daje alerted=false przy zachowanym lastKnown. Hash zgadza się z grą bez wczytania, więc możliwa normalizacja; do sprawdzenia. Weryfikator ADR-0125 e3c, 17.12.
- Status: zgłoszone
- Pakiet właściciela: AI / NPC (sim/src/systems/ai)
- Test przyjęcia: firstDivergence null i ten sam stan alerted po wczytaniu w chwili alarmu
- 17.12: weryfikator e3c r2 potwierdza, nadal otwarte; hash przy wczytaniu zgodny, możliwa normalizacja.

### G-1376 Ping na dronie zwiadowczym nie oznacza drugiego drona; Chain na dronach bez testu
- Ważność: S4 · Zasięg: quickhacki, drony zwiadowcze (ADR-0116 7c)
- Opis: Przy dwóch dronach ping oznacza tylko zhakowanego; zachowanie perka Chain na dronach nie ma testu. Weryfikator ADR-0116 7c, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: test: ping przy dwóch dronach i Chain z drona na drona (albo jawny brak)

### G-1377 Wczytany dron zwiadowczy przesunięty, gdy graczka teleportuje się w ostatnim kroku przed zapisem
- Ważność: S4 · Zasięg: zapis i wczytanie, drony zwiadowcze
- Opis: Dron liczony względem graczki: przy teleporcie (np. metro) w ostatnim kroku przed zapisem wczytany dron stoi w innym miejscu niż bez wczytania. Weryfikator ADR-0116 7c, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: firstDivergence null dla zapisu w kroku teleportu przy aktywnym dronie

### G-1378 wipe_locator nie daje XP za hack
- Ważność: S4 · Zasięg: quickhacki, radiowóz (ADR-0116 7d)
- Opis: xpKey zwraca undefined dla auta bez klucza, więc grantQuickhackXp wychodzi bez XP. ADR nie rozstrzyga, czy tak ma być. scanner-system.ts. Weryfikator 7d, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: decyzja w ADR-0116 i test XP za wipe_locator zgodny z nią

### G-1379 scanName nazywa każde auto „Radiowóz”
- Ważność: S4 · Zasięg: skaner, karta celu
- Opis: scanner-system.ts:71 zwraca „Radiowóz” dla każdego e.car. Dziś celem jest tylko radiowóz z lokalizatorem, ale przy kolejnych celach vehicle nazwa będzie myląca; zawęzić do isPoliceCar. Weryfikator 7d, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: karta zwykłego auta jako celu nie mówi „Radiowóz”

### G-1381 glitch-shots przekracza limit 100 s przy kliknięciu Start na Starym Mieście
- Ważność: S4 · Zasięg: narzędzia, zrzuty z gry
- Opis: Spec glitch-shots przy load 7–15 nie dochodzi do gry na Starym Mieście (Start > 100 s) w obu buildach; dwukrotnie przy ADR-0058 e6, 17.12. Log scratchpad adr58-shots-plate.log.
- Status: zgłoszone
- Pakiet właściciela: QA (e2e)
- Test przyjęcia: zrzut stare-miasto-1-1 kończy się w limicie przy obciążeniu jak w CI

### G-1383 Schody Podwala w1021530105: teren wbrew incline i NMT
- Ważność: S4 · Zasięg: lokalny
- Opis: Na schodach w1021530105 przy (778,3; −13,5) teren gry rośnie o 0,47 m w kierunku biegu, NMT płaski (−0,08 m); wzorzec T-131 (T-396). Kurator 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools/osm-import, wypiek terenu)
- Test przyjęcia: teren pod schodami zgodny z NMT w granicy 0,15 m

### G-1384 Targ „Pod Zamkiem” (w65351889) to pusty plac
- Ważność: S4 · Zasięg: lokalny
- Opis: Targ w65351889 w Podwalu nie ma straganów ani rekwizytów (T-398). Kurator 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools/osm-import, rekwizyty)
- Test przyjęcia: marketplace-empty 0 w podwale-0-0
- Klucze skanu: marketplace-empty podwale-0-0 919,-133

### G-1385 Podwale: walk-blocked, duplikat hali sportowej, zapadnięty stopień do sprawdzenia
- Ważność: S4 · Zasięg: Podwale
- Opis: Klucze do sprawdzenia przez naprawiacza: walk-blocked podwale-1-1 1060..1070,80..90; building-duplicate podwale-0-1 842,-5 (hala sportowa w1266177251); steps-tread-sunk podwale-1-1 1108,66. Kurator 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools/osm-import)
- Test przyjęcia: każdy z trzech kluczy znika albo dostaje wpis T jako zamierzony

### G-1386 npr-perf: poza bohaterki (broń w ręce albo nie) zmienia ok. 800 px migawki reference-m0
- Ważność: S4 · Zasięg: e2e, migawki NPR
- Opis: Przy ADR-0058 e6 migawka reference-m0 różniła się ok. 800 px tylko w polu ręki bohaterki (pistolet podniesiony albo opuszczony), bez zmian mapy w kadrze. Możliwa niestabilność animacji niezależna od zmian. Weryfikator ADR-0058 e6, 17.12.
- Status: zgłoszone
- Pakiet właściciela: QA (e2e)
- Test przyjęcia: dwa przebiegi npr-perf na tym samym commicie dają tę samą pozę ręki

### G-1389 Podgląd ?cover: skok yaw o ok. 12° przy zawinięciu pętli
- Ważność: S4 · Zasięg: tryb deweloperski
- Opis: cover-preview.ts: turn klipu wejścia i wyjścia się różnią (−2,488 → −2,274 rad). Weryfikator ADR-0129 e1, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Rendering / NPR (engine/src/renderer)
- Test przyjęcia: pętla podglądu bez skoku yaw > 2°

### G-1390 Załoga radiowozu nie widzi graczki w szeregu aut przy krawężniku
- Ważność: S3 · Zasięg: policja, świadek-radiowóz (ADR-0116 8a)
- Opis: crewSight celuje w klatkę piersiową graczki, więc przy włamaniu w środku szeregu zaparkowanych aut linię wzroku zasłaniają sąsiednie auta, a poniżej 27 m także auto, do którego się włamuje. Test 8a używa ostatniego auta w szeregu. Do decyzji: celować w głowę ponad dachem. Autor 8a, 17.12.
- Status: zgłoszone
- Pakiet właściciela: AI / NPC (sim/src/systems)
- Test przyjęcia: radiowóz 20 m od graczki włamującej się w środku szeregu aut widzi kradzież albo decyzja w ADR
- Decyzja użytkownika 22.12: Widzą głowę nad dachem auta, kucnięcie ją chowa. Złoty hash tylko za osobną zgodą.
- Zgoda użytkownika 23.12 na złoty hash dla przyjętych zmian i napraw (docs/decyzje.md).

### G-1392 Dwie reguły świadka: seenCommitting pomija załogi radiowozów, witness je liczy
- Ważność: S4 · Zasięg: przestępstwa, obezwładnienie (ADR-0065)
- Opis: Po ADR-0116 8a witness (crime-system) liczy załogę radiowozu, a seenCommitting (świadek obezwładnienia) nie. Weryfikator 8a, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: obezwładnienie na oczach załogi radiowozu ma świadka albo decyzja w ADR

### G-1393 Nieaktualny komentarz przy POLICE_CREW_HEAT
- Ważność: S4 · Zasięg: dokumentacja kodu
- Opis: core/src/crime/rules.ts:62-66 mówi, że patrol Tessenu inny niż załoga daje heat 1, a kod i ADR-0116 §6 dają 2. Weryfikator 8a, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Core Domain (core)
- Test przyjęcia: komentarz zgodny z kodem

### G-1394 Patrol widzi graczkę, ale bez drogi po grafie pasów nie dołącza do pościgu
- Ważność: S4 · Zasięg: policja, pościg (ADR-0116 8b)
- Opis: W pierwszym ustawieniu testu 8b (graczka na 1/3 trasy 7) A* z s=146 do s=54 nie znalazł drogi nawet bez limitu kosztu, więc patrol, który widzi graczkę, nie dołącza. Zastępstwo: pullUp (zatrzymanie, załoga pieszo). Autor 8b, 17.12.
- Status: zgłoszone
- Pakiet właściciela: AI / NPC (sim/src/systems)
- Test przyjęcia: patrol bez drogi do graczki zatrzymuje się i wysyła załogę albo graf pasów ma drogę z s=146 do s=54 na trasie 7

### G-1395 Balans ucieczki na poziomach 1–2 z dołączającymi radiowozami niezmierzony
- Ważność: S4 · Zasięg: policja, balans pościgu
- Opis: Po 8b na poziomach 1–2 mogą być 3 radiowozy (MAX_UNITS); cele ucieczki z ADR-0116 §5 nie były mierzone medianą ziaren. Autor 8b, 17.12.
- Status: zgłoszone
- Pakiet właściciela: AI / NPC (sim/src/systems)
- Test przyjęcia: pomiar medianą ziaren: czasy ucieczki na poziomach 1–2 w celach §5

### G-1402 test:related po zmianie w core nie wybiera testów iterujących po ACTIVITY_IDS
- Ważność: S4 · Zasięg: bramki, test:related
- Opis: Zmiana ActivityId w core nie wciągnęła engine/test/activities, model-figure-ume ani sim/test/routines (iterują po ACTIVITY_IDS). Weryfikator ADR-0128 e1 puścił je ręcznie, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: zmiana w core/src/.../activity wybiera te trzy pliki testów
- Ten sam problem dla testów zależnych od tablic mapy: building-duplicate, vivo-garage, landuse-bare-podzamcze nie weszły do test:related po zmianie generatora i tablic Podwala (weryfikator T-395, 17.12); padły dopiero w ręcznym biegu.

### G-1403 Podział budynku na szwie: building:part dostaje to samo id w obu kawałkach
- Ważność: S4 · Zasięg: budynki ze środkiem poza mapą, z częściami przez szew
- Opis: Po T-395 (Podwale) budynek dzielony per dzielnica (<id>/<k>); część building:part przechodząca przez szew dostałaby to samo id w obu kawałkach. VIVO takich części nie ma. Autor Podwala, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools, generator mapy)
- Test przyjęcia: część przez szew ma różne id w kawałkach

### G-1404 Podział budynku na szwie: passages nie trafiają do kawałka <id>/<k>
- Ważność: S4 · Zasięg: budynki dzielone per dzielnica z przejściami
- Opis: Po T-395 kod podziału nie dopisuje przejść przez budynek (passages) do kawałków <id>/<k>. Autor Podwala, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools, generator mapy)
- Test przyjęcia: przejście leżące w kawałku <id>/<k> jest w tym kawałku

### G-1405 Timeouty kontroli skanu pod obciążeniem bramek
- Ważność: S4 · Zasięg: bramki, test:related
- Opis: Przy load ok. 23 na 4 rdzeniach test:related padł na limitach czasu kontroli vehicle-closeup-off-body i paving-overlap-step; powtórka zielona. Bramki Podwala, 17.12. Pokrewne G-1398.
- Status: zgłoszone
- Pakiet właściciela: QA (testy przekrojowe)
- Test przyjęcia: obie kontrole mieszczą się w 75% limitu pod obciążeniem bramek

### G-1406 Strzał pieszo przy pieszym strażniku Tessen nie jest zgłaszany
- Ważność: S3 · Zasięg: przestępstwa pieszo, strażnicy Tessen
- Opis: Alarm strzału odbiera pieszemu strażnikowi rolę świadka, więc heat za strzał pieszo bierze się tylko z kamery, cywila albo radiowozu, który usłyszał strzał. Stara luka; ADR-0116 8c naprawił to tylko dla czynów zza kierownicy (atWheel). Autor 8c, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: strzał pieszo w polu widzenia strażnika daje heat jak przy świadku
- Potwierdzone w 8d2 (17.12): strzał alarmuje strażnika (alertNearbyGangers) przed oceną świadków, więc pieszy patrol nie zgłasza ani gunfire, ani vandalism ze strzału.

### G-1407 Pomocnik testowy takedown-scenes.patrol: strażnik poza zapisem
- Ważność: S4 · Zasięg: testy sim
- Opis: Strażnik dodany przez takedown-scenes.patrol (chunk "") nie trafia do zapisu, więc sonda zapis/wczytanie rozjeżdża się w 1. kroku; testy zapisu muszą go omijać. Autor ADR-0116 8c, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: sonda zapisu ze strażnikiem z pomocnika: firstDivergence null

### G-1408 VIVO (Tarasy Zamkowe): brak zielonego tarasu na dachu
- Ważność: S4 · Zasięg: Podzamcze/Podwale, VIVO x 1088–1116, z 147–239
- Opis: W grze płaska bryła 17,2/19,9 m; ścieżka w427417969 (lit=yes), schody w427417971 i 6 drzew n10664125139…144 zostają pod nią (import je pomija). NMPT: taras ok. 11,6–13,2 m nad NMT, korpus 15,8–19 m. Stąd klucze lit-street-dark, osm-furniture-missing, canopy-without-tree przy VIVO. Pokrewne G-676. Kurator, przegląd Podwala 17.12; wiersz topografii dopisany na gałęzi lublin-podwale.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools, generator mapy)
- Test przyjęcia: stopień dachu VIVO ok. 12–13 m nad gruntem ze ścieżką i drzewami; klucze skanu przy VIVO znikają

### G-1411 Śmierć potrąconego bez świadka, gdy graczka odjeżdża
- Ważność: S4 · Zasięg: policja, potrącenie ze skutkiem śmiertelnym
- Opis: murder z atWheel zgłaszany tylko, gdy auto stoi przy świadku; przy odjeździe (strażnik 29–48 m, załoga poza stożkiem) nikt nie widzi śmierci. Brak testu murder z atWheel przy załodze radiowozu. Autor i weryfikator ADR-0116 8c, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: potrącenie śmiertelne w polu widzenia świadka zgłoszone mimo odjazdu; test przy załodze

### G-1413 Krok ruchu ulicznego: drive i lookAhead ok. połowy czasu, world.with w każdym kroku
- Ważność: S4 · Zasięg: wydajność sim, ok. 40 aut przy high
- Opis: Pomiar w alchemia-ramp-traffic: ok. połowy czasu kroku to drive i lookAhead, ok. 9% zapytania miniplex world.with tworzone w każdym kroku. Kandydat do optymalizacji (zapytania raz, przestrzenny indeks w lookAhead). Fixer G-1398, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: pomiar przed/po: krok ruchu co najmniej 30% szybszy, hash bez zmian

### G-1414 Goły grunt w obrysie garażu VIVO w173070505 po stronie Podwala
- Ważność: S4 · Zasięg: Podwale, x 1083–1087, z 88–110
- Opis: 17 gołych próbek landuse w obrysie garażu w173070505 poza obrysem galerii, odsłonięte importem Podwala; test landuse-bare-podzamcze zawężony do Podzamcza (z ≥ 160). Poprawka gruntu wymaga ortofoto (kuracja). Autor Podwala, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools, generator mapy)
- Test przyjęcia: landuse-bare bez zawężenia: 0 gołych próbek w obrysie garażu

### G-1415 Margines mijania gracza 0,1 w ruchu ulicznym nie ma wpływu na otwartym pasie
- Ważność: S4 · Zasięg: ruch uliczny, ciasne przejazdy
- Opis: passing && b.player ? 0.1 widać tylko przy ruszaniu; na otwartym pasie krok w bok (ASIDE_RATE) dochodzi do PASS_ROOM, zanim auto dojedzie, więc wartości 0,1…-0,4 dają ten sam odstęp 0,5 m. Brak testu w ciasnym miejscu. Fixer G-1412, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: test mijania gracza w ciasnym przejeździe łapie margines 0

### G-1416 traffic.test „goes round” sprawdza tylko |aside| > 1
- Ważność: S4 · Zasięg: testy sim, ruch uliczny
- Opis: Asercja przechodzi także przy PASS_ROOM 0 (krok w bok 1,29 m); test nie mierzy odstępu od omijanej przeszkody. Fixer G-1412, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: mutacja PASS_ROOM 0 daje czerwony test

### G-1417 Radiowozu na wezwaniu nie da się staranować
- Ważność: S4 · Zasięg: policja, auta z fizyką
- Opis: Auta z fizyką nie zderzają się ze sobą, więc taranowanie (policeAssault) działa tylko na radiowozy patrolu z trasy. ADR-0116 8c2, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: wjazd w radiowóz na wezwaniu > 4 m/s daje policeAssault

### G-1418 Wjazd czołowy w radiowóz na jego pasie uruchamia zatrzymanie przed kontaktem
- Ważność: S4 · Zasięg: policja, niebezpieczna jazda
- Opis: Jazda pod prąd na radiowóz patrolu wykrywana jako recklessDriving, patrol rusza zatrzymać, zanim dojdzie do staranowania. ADR-0116 8c2, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: decyzja: priorytet taranowania przed zatrzymaniem przy czołowym wjeździe

### G-1420 Migawki npr-perf z niezapauzowaną grą zależą od RAF
- Ważność: S4 · Zasięg: e2e/npr-perf.spec.ts, sceny bez freeze
- Opis: Scena migawki bez pauzy gry daje inny kadr przy każdym przebiegu (4% różnicy przy progu 2%), bo symulacja idzie dalej między klatkami RAF. Weryfikator ADR-0128 e2, 17.12.
- Status: zgłoszone
- Pakiet właściciela: QA (e2e)
- Test przyjęcia: każda scena npr-perf pauzuje grę; dwa przebiegi dają identyczną migawkę

### G-1422 Daleki skan kluczy idzie przez sieć ulic całego miasta
- Ważność: S4 · Zasięg: skan per kafel, nowe dzielnice
- Opis: Dodanie dzielnicy (Niecała) zmienia klucze skanu daleko od niej, bo część kluczy liczona jest przez sieć ulic całego miasta. Agent Lublina, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: dodanie kafla zmienia klucze skanu tylko w nim i u sąsiadów

### G-1423 Ortofoto wysokiej rozdzielczości puste dla niecala-0-1 i niecala-1-1
- Ważność: S4 · Zasięg: dane mapy Niecałej
- Opis: Pobranie ortofoto high-res zwraca pusty kafel dla niecala-0-1 i niecala-1-1; landuse opiera się na niższej rozdzielczości. Agent Lublina, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: oba kafle mają niepuste ortofoto high-res albo udokumentowany powód

### G-1424 Każda nowa dzielnica przepisuje props w całym mieście
- Ważność: S4 · Zasięg: packages/app/public/map/*.props.json
- Opis: Import dzielnicy przelicza i zmienia pliki props w kaflach odległych od niej, co rodzi konflikty tablic między PR-ami mapy (Podwale vs decale #1805). Agent Lublina, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: import kafla zmienia props tylko w nim i u sąsiadów

### G-1425 Pas Al. Unii Lubelskiej schodzi z asfaltu przy (994.7, -157)
- Ważność: S3 · Zasięg: Podwale, ruch uliczny
- Opis: Pas ruchu Al. Unii Lubelskiej biegnie poza nawierzchnią w okolicy (994.7, -157). Autor Podwala, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: każdy punkt pasa Al. Unii Lubelskiej leży na asfalcie
- Dwa punkty pasa (994.7,-156.7) i (994.7,-157.0) dopisane w #1809 do KNOWN_OFF_ROAD (packages/sim/test/ground-readers.test.ts:27); po poprawce usunąć je z listy. Weryfikator r3, 17.12.

### G-1427 onCarsRoute bez wstępnego filtra bbox
- Ważność: S4 · Zasięg: policja, niebezpieczna jazda (ADR-0116 8c2)
- Opis: onCarsRoute sprawdza trasę każdego auta bez odrzucenia po prostokącie otaczającym; koszt rośnie z liczbą aut. Weryfikator 8c2, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: pomiar kroku sim z 60 autami nie gorszy niż bez reguły

### G-1431 Ścieżki pod wzgórzem zamkowym w grze jako trawa
- Ważność: S4 · Zasięg: podwale-0-1 x 790–978, z 94–142
- Opis: Ścieżki w515166975, w65351893, w234976434 (302 m) są w remoncie jak w T-050, ale od Podwala leżą w mapie i renderują się trawą. Poprawka: dopisać je do PATHS_UNDER_WORKS. Kurator, przegląd #1809, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: trzy ścieżki z T-050 traktowane jak PATHS_UNDER_WORKS

### G-1432 Przebudowa Al. Unii Lubelskiej weszła z OSM bez nawierzchni
- Ważność: S3 · Zasięg: x 989–1063, z -240…66
- Opis: Ścieżka rowerowo-piesza w1547199412 (305 m) to goły teren, chodnik w862213009 (59 m) bez nawierzchni. Kurator, przegląd #1809, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: obie drogi mają nawierzchnię w tablicach mapy

### G-1433 Wschodnia jezdnia Al. Unii Lubelskiej dwukierunkowa na czas robót
- Ważność: S4 · Zasięg: x 1001–1048, z -240…87
- Opis: OSM zdjął oneway=yes 30.06.2025 na czas robót, gra przejęła ruch dwukierunkowy. Do decyzji: stan docelowy jednokierunkowy jako odstępstwo T. Kurator, przegląd #1809, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: wschodnia jezdnia jednokierunkowa albo wpis T z uzasadnieniem

### G-1434 Czechówka w173070506 za przepustem ma wodę tylko na 5 m
- Ważność: S3 · Zasięg: x 1079–1120, z 39–57
- Opis: Za przepustem woda kończy się po ok. 5 m, dalej ok. 45 m trawy w korycie. Kurator, przegląd #1809, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: koryto Czechówki za przepustem wypełnione wodą na całej długości

### G-1435 Graf Podwala poszerza ulicę Podwale na Starym Mieście do 5 m
- Ważność: S3 · Zasięg: stare-miasto-1-0 x 735–760, z -185…-169; stare-miasto-1-1 x 725–760, z -3…111
- Opis: Nowszy podwale.json nadpisuje drogi stare-miasto.json; chodnik w179264852 (2,19 m od osi) wchodzi pod jezdnię, ubyło 87 m² chodnika i 28 m² ścieżki, 4 nowe klucze skanu. Klasa G-1350. Kurator, przegląd #1809, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: szerokość Podwala na Starym Mieście jak przed importem; chodnik w179264852 poza jezdnią

### G-1438 TerritoryWarned bez odbiorcy w app
- Ważność: S4 · Zasięg: core/events TerritoryWarned, app presenters
- Opis: Zdarzenie TerritoryWarned jest emitowane, ale żaden presenter w app go nie obsługuje; graczka nie widzi ostrzeżenia o terytorium. Autor 8d1, 17.12.
- Status: zgłoszone
- Pakiet właściciela: UI / HUD (ui)
- Test przyjęcia: TerritoryWarned daje toast w HUD w en i pl

### G-1439 Napisy, skyline i atmosfera liczą czas z zegara klatek mimo simClock
- Ważność: S4 · Zasięg: e2e npr-perf, migawki
- Opis: Po __seki.simClock(true) postacie, tłum i auta stoją, ale napisy, światła skyline i atmosfera dalej idą na zegarze klatek; ujęcie klatkę później różni się w 8–15 px. Autor ADR-0128 e2, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Rendering / NPR (engine)
- Test przyjęcia: dwa ujęcia przy simClock identyczne co do piksela

### G-1440 Scena market-shopper-bag startuje własną grę w CI (ok. 65 s)
- Ważność: S4 · Zasięg: e2e/npr-perf.spec.ts, czas CI
- Opis: beforeAll sceny zakupowiczki (startTpp) trwa ok. 65 s poza czasem testu; dokłada do czasu shardu e2e. Autor ADR-0128 e2, 17.12.
- Status: zgłoszone
- Pakiet właściciela: QA (e2e)
- Test przyjęcia: scena korzysta ze wspólnej gry shardu albo start poniżej 20 s

### G-1441 Ostrzeżenie o broni sortuje świadków Tessenu co krok
- Ważność: S4 · Zasięg: sim police-armed (ADR-0116 8d1), wydajność
- Opis: Przy broni w ręku i heat 0 (zwykła walka z gangiem) tessenEye sortuje wszystkich z ai, a crewWitness wszystkie radiowozy w każdym kroku. Koszt do zmierzenia. Weryfikator 8d1, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: pomiar kroku sim w walce z gangiem z bronią nie gorszy niż przed 8d1

### G-1443 pnpm gates usuwa dist, e2e zaraz potem pada na webServer
- Ważność: S4 · Zasięg: tools/e2e.sh, pnpm gates (build)
- Opis: Bramka build w pnpm gates usuwa dist, więc pnpm e2e --bg zaraz po bramkach pada z „dist does not exist”. Wystarczy build w tools/e2e.sh, gdy dist brak, albo czytelny komunikat. Weryfikator ADR-0128 e2, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: pnpm gates, potem pnpm e2e -g shopper przechodzi bez ręcznego buildu
- Przegląd 22.12 (naprawione częściowo): Opis załatwiony: bramka build nie rusza już packages/app/dist (#1855), a tools/e2e.sh:63 i 90 przy braku albo starym dist daje czytelny komunikat i kod 4 (#1917). Dosłowny test przyjęcia nadal nie przechodzi: po pnpm gates na zmienionym kodzie e2e odmawia bez ręcznego pnpm build albo --keep-dist; do zamknięcia wystarczy uznać komunikat za wariant z opisu.

### G-1444 Gołe próbki gruntu przy ścieżce na szwie Niecałej
- Ważność: S4 · Zasięg: niecala-0-0, z 160, x -67..-65
- Opis: Po załataniu G-1430 zostało kilka gołych próbek gruntu przy ścieżce na szwie z Krakowskim, po stronie Niecałej. Agent Lublina, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: brak gołych próbek przy z 160, x -67..-65

### G-1445 Przechodzień nie zmienia czynności, gdy kolejny przedział rutyny ma to samo miejsce
- Ważność: S4 · Zasięg: sim passerby-system, rutyny przechodniów
- Opis: Warunek p.goal === stop.spot.at w passerby-system.ts reaguje tylko na zmianę miejsca; gdy następny przedział rutyny daje to samo miejsce z inną czynnością (np. ściana: lean, potem smoke), czynność się nie zmienia. Autor ADR-0128 e3, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: przedział z tym samym miejscem i inną czynnością zmienia czynność przechodnia

### G-1446 Handel na targu (sell/browse) bez zrzutu ani migawki
- Ważność: S4 · Zasięg: Plac Litewski 12:00–18:00, ADR-0128 e3
- Opis: Gesty sprzedawcy i kupującego przy stoisku nie zostały obejrzane na zrzucie; brak sceny e2e handlu (np. 12:30). Tragarz o 12:00 idzie do stoiska z pustymi rękami. Weryfikator ADR-0128 e3, 17.12.
- Status: zgłoszone
- Pakiet właściciela: QA (e2e)
- Test przyjęcia: zrzut handlu o 12:30 obejrzany; gesty czytelne przy stoisku

### G-1448 Wierzchołki miasta zużywają 79% budżetu 2,5 mln
- Ważność: S4 · Zasięg: map-city, budżet wierzchołków, ADR-0114 rozrost
- Opis: Po Podwalu całe wygenerowane miasto ma 1,98 mln wierzchołków przy budżecie 2,5 mln (map-city.test.ts); kolejne dzielnice szybko go wyczerpią. Potrzebny plan (LOD dalekich bloków, budżet per kafel). Autor Podwala, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Rendering / NPR (engine)
- Test przyjęcia: budżet wierzchołków liczony per widoczny zasięg albo z zapasem ≥ 30% po kolejnej dzielnicy

### G-1449 ground() przy szeregu aut na Podzamczu zwraca poziom 18 m niżej
- Ważność: S3 · Zasięg: sim ground(x, z, y), Podzamcze
- Opis: W teście 8d2 ground(x, z, y) dla punktu przy szeregu zaparkowanych aut na Podzamczu zwrócił y ok. -41,8 przy aucie na -20,7. Do ustalenia: podziemie (garaż, przejście) czy błąd podpowiedzi y. Autor ADR-0116 8d2, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: ground przy aucie na -20,7 zwraca poziom jezdni

### G-1450 Zbieg jezdni 3 Maja w Niecałej: pasy przeciwnych kierunków bliżej niż szerokość auta
- Ważność: S3 · Zasięg: Niecała, 3 Maja (-97;193)…(-95;233), Żołnierzy Niepodległej, zakręt Cichej
- Opis: Dwie jednokierunkowe jezdnie 3 Maja zbiegają się do 4 m i łączą w dwukierunkową; G-1081 pada, traffic-bodies-beside 11/12 seedów (zderzenia przy 3 Maja i Żołnierzy Niepodległej), traffic-junction-drive 4 testy (G-075, G-744). Źródło: tablice Niecałej (31d0a34d). Agent Lublina, 17.12.
- Status: w naprawie
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: G-1081, traffic-bodies-beside, traffic-junction-drive zielone na mapie z Niecałą

### G-1451 Sceny testowe zdejmują auto graczki bez wysadzenia jej z fotela
- Ważność: S4 · Zasięg: sim/test: sceny z driving = null i world.remove(car)
- Opis: Graczka zostaje seated z carPose bez auta; w obstacles nie jest przeszkodą, a po wczytaniu stoi pieszo, więc gra i jej kopia z zapisu rozjeżdżają się. Pomocnik outOf w police-armed.test.ts (G-1436); inne testy z tym wzorcem do przejrzenia. Autor G-1436, 17.12.
- Status: zgłoszone
- Pakiet właściciela: QA (e2e)
- Test przyjęcia: żaden test nie zostawia graczki seated bez auta (wspólny pomocnik)

### G-1452 Obserwacja radiowozu (watch: seen, follow) poza zapisem
- Ważność: S4 · Zasięg: sim radiowozy, ADR-0050, ADR-0116 8b
- Opis: watch radiowozu nie trafia do zapisu i po wczytaniu startuje od zera; bez pościgu może dać inną chwilę dołączenia niż w grze granej dalej. Zgodne z ADR-0050, do oceny. Autor G-1436, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: zapis i wczytanie w trakcie obserwacji patrolu daje to samo dołączenie

### G-1453 Radiowóz opóźniony względem rozkładu, który dołącza do pościgu, rozjeżdża pełny skrót po wczytaniu
- Ważność: S4 · Zasięg: policja, ADR-0116 8b, zapis, ADR-0050
- Opis: Poprawka G-1436 (#1811) dosuwa do rozkładu tylko pojazd odległy o mniej niż 1e-6 m. Radiowóz, który stał w korku albo ustępował syrenom i potem dołącza do pościgu, po wczytaniu startuje z pozycji z rozkładu (ruch nie jest w zapisie), więc pełny skrót może się różnić. Weryfikator G-1436, 17.12; nie sprawdzone sondą.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: sonda: korek przed dołączeniem radiowozu, zapis i wczytanie dają ten sam pełny skrót

### G-1454 Dosuw do rozkładu (ON_TIME) nie działa przy zawinięciu pasa-pierścienia
- Ważność: S4 · Zasięg: ruch uliczny, traffic-system.ts:635
- Opis: Dosuw z G-1436 porównuje |tt.s − st.s| bez zawijania. Na pasie-pierścieniu przy przejściu przez 0 (st.s blisko length, tt.s blisko 0) dosuw nie zadziała i rozjazd rzędu 1e-12 m po wczytaniu jest nadal możliwy. Weryfikator G-1436, 17.12; nie testowane.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: pojazd na pierścieniu przy s≈0 po zapisie i wczytaniu ma tę samą pozycję co do bitu

### G-1459 drive() w testach ruchu liczy kolizje w całym mieście
- Ważność: S4 · Zasięg: packages/sim/test, testy ruchu
- Opis: Test przypisany do jednego skrzyżowania (np. 3 Maja przy Żołnierzy Niepodległej) łapie kolizje z węzła 210 m dalej, więc nazwa testu myli przy diagnozie. Agent Lublina, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: test skrzyżowania liczy tylko kolizje w swoim promieniu albo podaje miejsce kolizji

### G-1461 cannotStop uznaje wolno jadące auto za spóźnione, gdy miejsce spotkania jest bliżej niż 1 m
- Ważność: S4 · Zasięg: ruch uliczny, traffic-system.ts
- Opis: Przy 0,6 m/s i miejscu spotkania bliżej niż 1 m auto liczy się jako niezdolne do zatrzymania. Po G-1458 rozstrzyga to reguła „kto stoi w miejscu spotkania, jedzie pierwszy”, ale sama definicja jest do przeglądu. Agent Lublina, 17.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: auto 0,6 m/s 0,8 m przed miejscem spotkania zatrzymuje się

### G-1462 combat-pace.test.ts przekracza limit 20 s pod obciążeniem maszyny
- Ważność: S4 · Zasięg: packages/sim/test/combat-pace.test.ts, bramki lokalne
- Opis: W test:related cały plik trwał 153 s, a „w3, hebi_enforcer on normal” przekroczył 20 s, choć osobno trwa 4,5 s (load ok. 46–60). Test podatny na obciążenie; bez związku z ADR-0089 7a. Weryfikator 7a, 17.12.
- Status: zgłoszone
- Pakiet właściciela: QA (testy przekrojowe)
- Test przyjęcia: combat-pace mieści się w 75% limitu przy równoległym test:related

### G-1463 Brak testu: radiowóz ostrzega graczkę w przebraniu innej frakcji niż Tessen
- Ważność: S4 · Zasięg: packages/sim/test/police-armed.test.ts, G-1455
- Opis: Mutacja „dowolna frakcja przebrania” w tessenEye przeżywa: żaden test nie pilnuje, że przebranie Hebi albo innej frakcji nie chowa graczki przed załogą radiowozu. Kod jest poprawny. Weryfikator G-1455, 18.12.
- Status: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: mutacja dowolnej frakcji w tessenEye pada

### G-1466 Brak pasa ruchu na 39 m 3 Maja (w186145863)
- Ważność: S3 · Zasięg: Niecała: 3 Maja (−92,9; 243,1)…(−94; 257,2); Szeligowskiego × Północna (−108; 738)
- Opis: Trasa na północ kończy się lane-dead-end, trasa na południe zaczyna 14 m dalej. Auta z 3 Maja nie wjeżdżają na Dolną 3 Maja ani w Chmielną. Wzorzec G-022 (klasa G-723).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1468 Paski gołej ziemi na szwie z=160 przy SPSK1
- Ważność: S4 · Zasięg: szew z 160, x −69,6…−66,6 (podwórze SPSK1)
- Opis: Paski 0,2–0,6 m gołej ziemi między kaflami Niecałej i Krakowskiego.
- Status: zgłoszone
- Pakiet właściciela: dane mapy (Niecała)

### G-1469 Korek na Mełgiewskiej × Andersa
- Ważność: S3 · Zasięg: Mełgiewska × Andersa (2401; 282)
- Opis: Na main auta stoją 183–219 s z 240 s (sonda weryfikatora Niecałej, 5 ziaren). Test traffic-junction-drive (60 s, 60 m) tego nie łapie. Dane: scratchpad/v-niecala/probe-base.tsv.
- Status: zgłoszone
- Pakiet właściciela: sim
- 18.12 łańcuchy czekania kończą się na autach trzymanych na końcu tras 100, 101, 102 wewnątrz skrzyżowania (2395; 285), (2401; 284); kolizje tras 88 i 102 (ziarno 5) jak na main.
- Przegląd 22.12 (nierozstrzygnięte): Przyczynę z dopisku (auta trzymane na końcu tras w skrzyżowaniu) usuwa #1880: ontoLanes, standsForBody, poprawka lag; test w traffic-junction-drive.test.ts daje najdłuższy postój do 15 s w ziarnach 1, 3, 5, ale tylko przez 60 s. Zgłoszenie mówi o 240 s i o tym, że test 60 s tego nie łapie, a pomiaru 240 s po naprawie nie znalazłem; moja własna sonda 240 s wyszła niewiarygodna (prawie bez aut), więc trzeba powtórzyć pomiar.

### G-1470 determinism.test nie obejmuje ruchu miejskiego
- Ważność: S4 · Zasięg: packages/sim/test/determinism.test.ts
- Opis: Złoty hash liczy podłogę (FLOOR) bez ruchu aut w mieście, więc niezmieniony hash nie świadczy, że ruch jest ten sam. Luka w teście: brak skrótu stanu ruchu miejskiego.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1471 Test dojazdu do rewiru pomija węzły bez drogi
- Ważność: S4 · Zasięg: packages/sim/test/police-over-tiles.test.ts (dearest way to each beat)
- Opis: Węzły bez drogi do rewiru nie liczą się, więc ślepe zakończenia na brzegu mapy ukrywają złe połączenia grafu radiowozów; każda nowa dzielnica może je odsłonić (G-1429 przy Niecałej). Test powinien zgłaszać węzły głównej sieci bez drogi.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1473 seekCover: strzelec bez walki szuka osłony co krok
- Ważność: S4 · Zasięg: packages/sim/src/systems/ai/ganger-cover.ts seekCover (ADR-0089 7a, 05e45dd0)
- Opis: Strzelec, który jeszcze nie strzelał, z niepustym fit i nieudanymi covers() szuka znowu w każdym kroku zamiast po COVER_RETRY, więc może zabierać budżet COVER_DECISIONS innym. Twardy limit promieni się trzyma; w sondzie hali nie wystąpiło. Do obserwacji (weryfikator delty #1817).
- Status: później
- Pakiet właściciela: sim

### G-1475 Test straganu nie sprawdza obszaru sceny plac-litewski
- Ważność: S4 · Zasięg: packages/sim/test/plac-litewski-stall.test.ts; room-detail-scenery.ts:96 (site plac-litewski)
- Opis: Mutacja obszaru sceny z powrotem od x 96 przechodzi, choć stragan stoi na x 90,95–94,3. Brakuje asercji: każdy element PLAC_LITEWSKI_FURNITURE leży w streetSceneSite("plac-litewski") (weryfikator #1821).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1476 Odstęp linii tłumu i ławek nie widzi mebli scen
- Ważność: S4 · Zasięg: furniture-index (WORLD_STREET_PROPS) vs meble scen: stragan Placu Litewskiego, kiosk Lubartowskiej, lada deptaka
- Opis: Odstęp ławek i linii tłumu liczy się tylko z mebli mapy; przyszła scena może postawić bryłę na linii tłumu i żaden skan tego nie złapie. Dziś bez kolizji (weryfikator #1821).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1477 Kafle 0_1, 0_2, 1_1, 1_2: w grze 2-13 drzew, GUGiK 3D ma 63-125
- Ważność: S3 · Zasięg: kafle 0_1, 0_2, 1_1, 1_2 (Czechówka)
- Opis: Zwiad drzew 3D (arkusz GUGiK 0663, LoD1 2023, 18.12): w kaflach 0_1, 0_2, 1_1, 1_2 GUGiK ma 63-125 drzew, gra 2-13. NMPT pokrywa te kafle, przyczyna nieustalona (crown-trees.ts, możliwe pokrycie ortofoto). Wyciąg: /root/.cache/seki-gugik/drzewa/wyciag/<kafel>.json.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-1488 Narzut kroku sim bez potrzeby: territory, ganger-ai hearNoise bez gangerów, worldTimeScale, inCreationOrder
- Ważność: S4 · Zasięg: packages/sim, każdy krok gry i testów
- Opis: Profil G-1484 (18.12): po QueryWorld dalszy narzut kroku w systemach, które pracują bez celu (hearNoise bez gangerów, territory), oraz worldTimeScale i inCreationOrder liczone co krok. Kandydat do przyspieszenia (ADR-0083).
- Status: zgłoszone
- Pakiet właściciela: packages/sim

### G-1493 flight-walk nie testuje boku odcinka 3 strony −1 (płaski pomost)
- Ważność: S4 · Zasięg: packages/sim/test/flight-walk.test.ts, odcinek 3, strona −1, 0.3–0.9
- Opis: Fixer G-1489 (18.12): na odcinku 3 po stronie −1 przy 0.3–0.9 jest płaski pomost bez boku w zasięgu 4 m; pchnięcia przechodzą przez oś i spełniają kryterium odległości, ale ściany boku tam nie sprawdzają. Luka pokrycia testu, nie błąd gry.
- Status: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1496 Korony drzew szersze niż w GUGiK (promień 1,47 zasięgu w medianie)
- Ważność: S4 · Zasięg: tools/osm-import korony drzew, ok. 570 drzew z bliźniakiem GUGiK
- Opis: Kurator #1824 (18.12): promień narysowanej korony to w medianie 1,47 zasięgu korony bliźniaka GUGiK (1015 drzew z bliźniakiem); latarnie poza prawdziwą koroną wpadają w narysowaną (T-419, przed scaleniem T-404). Następczy G-267: szerokość korony z GUGiK zamiast 0,27 × wysokość. Proponowana kontrola skanu crown-wider-than-gugik (promień > 1,3 zasięgu bliźniaka w 3 m), baza 570.
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1497 Wczytanie osłony w hide w trakcie wchodzenia i w wait tuż po leave: przeskok obrazu
- Ważność: S4 · Zasięg: sim cover-system, ADR-0129 zapis
- Opis: Fixer G-1481 (18.12): (1) wczytanie w hide w trakcie wchodzenia daje t = kuc, a prawdziwe t jest mniejsze (kuc rośnie w 0,3 s, t w 0,5 s): przeskok do ok. 0,3 przez najwyżej 0,5 s; (2) wczytanie w wait tuż po leave() gubi gasnący komponent (do 0,4 s), tactic.cover.point usunięty, odtworzenie wymaga zmiany zapisu; (3) peek kroki 18–22 (kuc 0, t do 0,21) też wymagają zapisu t.
- Status: częściowo; wcześniej: w naprawie; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- Fixer G-1481 r2 (18.12): po poprawce zostają rozbieżności wymagające zapisu komponentu (SAVE_SCHEMA_VERSION): zapis w pierwszych 0,4 s ogłuszenia w peek (wczytany 0, zapisany 0,7 → 0) oraz zapis po krótkim ogłuszeniu dalej w peek (wczytany t z kucu 0,79, zapisany 0,25 albo 0).
- 18.12 fixer: część (1) zrobiona (b494377c, 4b0f26c3, gałąź worktree-agent-a884103938da50315), weryfikacja w toku. Zostają do zapisu t: końcówka (1) przy pełnym kucu (12 kroków, do 0,37), (2) wait po leave, (3) peek z kucem 0; decyzja jak G-1500 (wybór zalecany, tryb nocny).
- 18.12 weryfikator: część (1) PRZYJĘTE (b494377c, 4b0f26c3; rozbieżności ok. 10 razy mniejsze). Końcówka przy pełnym kucu występuje też po wstaniu z ziemi w hide w drodze (do 10 kroków, 0,33); obie wymagają zapisu t. PR po scaleniu #1835.
- 18.12: część (1) w PR #1840; reszta czeka na zapis t osłony (jak G-1500).
- 18.12 część 1 (t kucania po wczytaniu w ukryciu) scalona #1840 df936310; reszta i G-1500 przy podbiciu wersji zapisu.

### G-1500 Osłona wraca po wczytaniu w oknie po wstaniu z ziemi w peek
- Ważność: S4 · Zasięg: strzelcy W3 w osłonie
- Opis: Po wstaniu z ziemi w fazie peek kuc schodzi jeszcze ok. 0,3 s, a osłony już nie ma. Zapis w tym oknie po wczytaniu odtwarza osłonę, której oryginał nie ma (startAt z G-1481). Znalezisko poboczne G-1498.
- Status: później; wcześniej: w naprawie; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12 weryfikator G-1498: po zmianie G-1498 okno wczytania z osłoną po wstaniu w peek wydłuża się o ogłuszenie i zamach (peek, rising 0,5 s, krok, stagger 1,5 s, krok, zapis/wczytanie: 112 różnych kroków; baza 8c9dcd21 była tu równa). Poprawka G-1500 musi objąć oba przypadki.
- 18.12 fixer: bez zmiany zapisu nienaprawialne (peek po wstaniu i peek po ogłuszeniu są po wczytaniu nieodróżnialne). Rozwiązanie: zapis {pointId, t} przy encji, wersja zapisu 68 → 69, migracja bez danych, ok. 60 linii; usuwa formuły G-1481/G-1498/G-1497. Decyzja (wybór zalecany, tryb nocny): dołączyć do najbliższego podbicia wersji zapisu.

### G-1502 Krawędź posadzki rd-cw-bay poza płytą terenu T-051
- Ważność: S4 · Zasięg: myjnia
- Opis: Krawędź posadzki rd-cw-bay (z = -41,1) wychodzi poza płytę terenu T-051 (minZ -41, blend 3); teren rośnie tam o 12-15 cm ponad posadzkę. Propozycja: minZ płyty ok. -42 (map:przelicz, możliwa zmiana złotych hashy) albo podział posadzki w Blenderze. Znalezisko poboczne G-1494.
- Status: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1505 Al. Unii Lubelskiej przy Targu pod Zamkiem węższa i przesunięta względem ortofoto
- Ważność: S4 · Zasięg: Podwale, kafel 4_-1
- Opis: Jezdnia w grze ma 10,5 m, na ortofoto ok. 13 m, i jest przesunięta; słupek Targ Pod Zamkiem 02 stoi przez to ok. 1,2 m na prawdziwej jezdni (krawędź jezdni gry ok. 1,5 m na zachód od krawężnika z ortofoto). Do dopisania przy T-397 (surowy import Podwala). Kurator, BDOT etap 2.
- Status: później; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools
- 18.12 pomiar: szerokość i oś jezdni zgodne z asfaltem na ortofoto (10,4-10,5 m wobec ok. 10 m). Różnica to betonowa zatoka autobusowa ok. 2,9 m (z -145..-88), której nie ma w OSM; w grze pas jest kostką square. Ortofoto 2025-04 sprzed przebudowy (opening_date 2026-06-01). Propozycja: ręczny obszar zatoki (jak BAY_SZKOLNA) po scaleniu BDOT etap 2 i decyzji kuratora: road czy square, i czy rysować wg zdjęcia sprzed przebudowy. Raport: scratchpad g1505-raport.md.

### G-1508 Gabinet Tessenu w wieży W-3 bez własnej podłogi
- Ważność: S4 · Zasięg: tessen-office
- Opis: Pod gabinetem teren od -17,6 do 0 cm; niszczarka wisi 13,6 cm nad trawą, krzesło 4 cm w niej. W teście scene-models-paving gabinet wyłączony z komentarzem. Znalezisko poboczne G-1501 (por. notatka G-1492 o ławce i krześle).
- Status: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1510 Stopy postaci w hali W-3 do 7 cm w posadzce
- Ważność: S3 · Zasięg: hale W-3
- Opis: Sim daje w hali surfaceY = W3_Y + 4 cm (trawa), a posadzka jest rysowana na W3_Y + 11,2 cm (W3_FLOOR_TOP), więc stopy postaci mogą być ok. 7 cm w posadzce. Do sprawdzenia zrzutem. Znalezisko poboczne G-1501.
- Status: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1511 Stopień rysowanego bruku 7-9 cm w środku Placu Zamkowego
- Ważność: S4 · Zasięg: Plac Zamkowy (stragany 5, 7, 18)
- Opis: Pod kocami straganów 5, 7 i 18 kończy się rysowany bruk: stopień 7-9 cm w środku placu, koc leży nad krawędzią (do 7,6 cm). Dane mapy (pakiet tools). Znalezisko poboczne G-1503 r2.
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools
- 18.12 weryfikator G-1503 r2: koce przy 756,6; 291,0 (narożniki 5,6-6,6 cm nad brukiem), 752,4; 281,1 (środek 7,6 cm), 762,8; 239,3 (do 4,6 cm) wiszą nad stopniem; test pilnuje tylko środka. Zrzut nieudany (limit czasu przy obciążeniu); punkty kamery w scratchpad v-g1503b-spots2.json, e2e/glitch-shots.spec.ts z SHOT_HOUR=13.

### G-1513 Szew na rampie przesunięcia jezdni w216204918 po poszerzeniu z ortofoto
- Ważność: S4 · Zasięg: podwale-1-0
- Opis: Pomiar ortofoto w216204918 (9,75 -> 10,1 m) przesuwa jezdnię o 1,4 m; po przeliczeniu kafla 4_-1 skan daje 5 nowych kluczy: ground-strip-gap 990,-212 i 991,-205, sidewalk-gap 983,-214, ground-strip-overlap i kerb-gap-bare na przejściu 999,-148. Droga wstrzymana w HELD (tools/orto/src/widths-city.ts) do poprawki szwu; potem zwolnić. Znalezisko G-1512.
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1519 Chodnik na pasie dzielącym Al. Unii Lubelskiej zwęża się z 3,4 do 0,25 m po G-1514
- Ważność: S4 · Zasięg: podwale-1-1 (1038,5), wylot w177167032 (1041,26 i 1041,30)
- Opis: Po poszerzeniu w227651579 (KERBS_CHECKED 16 m): sidewalk-width-jump 1038,5 (chodnik na pasie dzielącym 3,38 -> 0,25 m; na ortofoto go nie ma, tam asfalt), sidewalk-width-jump 1041,26 i sidewalk-step 1041,30 przy wylocie, 2 x ground-strip-gap <0,1 m (1030,30 i 1050,30). Przyjęte do bazy przez autora G-1514. Do tego jedna szerokość na całej drodze: pierwsze ok. 20 m od południa o ok. 1,5 m szersze niż na zdjęciu.
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools/osm-import
- T-409 (przegląd kuratora 18.12): lewa krawędź do 2,4 m na trawniku pasa dzielącego przy z −23…+3, także rampa na w1411192100; chodnik 0,4–1,5 m na pasie dzielącym przy z +4…+40.

### G-1523 Al. Unii Lubelskiej w1411192100 przy szwie z w227651579 węższa niż na ortofoto
- Ważność: S4 · Zasięg: Podwale, w1411192100 przy szwie (z ok. −32…−20)
- Opis: Na ortofoto 11,6–13,6 m (prawy krawężnik 6,65–8,35 m od osi), w grze prawa krawędź 5,1 m od osi (dalej square); tablica orto daje 9,7 m na całe 337 m drogi. Opisane w T-409 (przegląd kuratora G-1514). OSM: lanes=3, construction=minor (przebudowa 2026).
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools/osm-import

### G-1524 Radziwiłłowska w914787972: BDOT10k zaniża jezdnię o ok. 3 m
- Ważność: S4 · Zasięg: Czechówka/Krakowskie, Radziwiłłowska
- Opis: OSM lanes=3 (2 na zachód, 1 na wschód); BDOT10k 7 m, ortofoto ok. 10 m (z ok. 111,3–121,3). Kandydat do KERBS_CHECKED jak T-365: szerokość ok. 10,0 m, offset ok. −1,3 m, do potwierdzenia sondą przekrojów. Przegląd kuratora G-1350. Kontrola skanu do rozważenia: lanes-narrow (lanes=N i jezdnia < N × 2,25 m).
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools/osm-import

### G-1536 Pole reference w camera-rig publiczne i zapisywalne z zewnątrz
- Ważność: S4 · Zasięg: engine/camera: camera-rig.ts:115
- Opis: Po G-1121 cz. 2 pole reference jest publiczne bez readonly, a Vector3 zmienny: z zewnątrz da się je nadpisać z pominięciem setReferenceView. Do tego warunek „stała kamera = tło tytułu” w cityBuild jest heurystyką bez nazwy w kontrakcie: nowe wywołanie setReferenceView (np. przerywnik) włączy ograniczenie budowy miasta po cichu. Zasięg liczony z maxZ łagodzi skutek. Znalezione przy weryfikacji G-1121 cz. 2.
- Status: zgłoszone (18.12)
- Pakiet właściciela: engine

### G-1541 Post patrolu Rynku (543; -60) przyklejany do ściany 6,9 m dalej
- Ważność: S4 · Zasięg: Kanał, kanal-patrols.ts:98, tablica ACTOR_SPOT_SHIFT
- Opis: Nominał posta leży 6,9 m od miejsca, gdzie againstWall go stawia (537,61; -64,36), 12 m od trasy patrolu. Przestawienie nominału zmniejsza wypiekany ACTOR_SPOT_SHIFT z 5,39 do 0,45 m (mniejsze zapytanie nearGame), ale wymaga map:bake; do tego czasu wyjątek maxShift 7 w G-1539. Znalezione przy naprawie G-1539.
- Status: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1817 Wroga ulica: pierścień nieruchomych przechodniów wokół gracza stojącego przy trasie tłumu
- Ważność: S4 · Zasięg: trasy tłumu przy graczu z reputacją cywilów ≤ −50; ok. 7 osób po 3 min
- Opis: Pozostałość ADR-0070 (do decyzji od 5.11): przechodzień w martwej strefie ucieczki (7–9 m) stoi i patrzy na gracza, a jego trasa prowadzi przez promień, więc zostaje w miejscu, dopóki gracz nie odejdzie; nie obchodzi go. Decyzja użytkownika 20.12: zgłoszenie S4, poprawka osobno, ADR-0070 do archiwum.
- Status: zgłoszone (20.12)
- Pakiet właściciela: packages/sim (systems/ai/civilian-ai-system.ts, crowd-walk.ts)
- Test przyjęcia: test sesji sim: gracz przy −60 stoi 3 min przy trasie tłumu; żaden przechodzień z trasy nie stoi w 7–9 m dłużej niż kilka sekund, obchodzi gracza poza 9 m; Ume i stali mieszkańcy bez zmian (flee-dead-zone)
### G-1548 Karłowicza 4 w67884909 o 26 m za niska po imporcie Chopiny
- Ważność: S3 · Zasięg: Chopina (surowy import): Karłowicza 4 i 10 innych budynków z T-415
- Opis: Bryła 11,8 m wobec 37,6 m z NMPT; razem 11 budynków niższych od NMPT o ponad 6 m (bloki Wieniawskiej, sąd przy Ewangelickiej 7,1 wobec 20,4 m, kościół św. Trójcy). Kurator proponuje kontrolę skanu default-height-under-nmpt (obrys od 200 m², NMPT p90 wyżej o ponad 6 m; baza: chopina 11, krakowskie 3, podwale 0). Gałąź lublin-chopina, T-415.
- Status: częściowo (etap 1 kontrola height-under-nmpt scalony #1865, 18.12); wcześniej: w PR (#1865, etap 1: kontrola skanu; poprawka wysokości osobno); wcześniej: w naprawie (18.12, etap: kontrola skanu); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12 kurator ZGODNE Z UWAGAMI: kontrola przemianowana na height-under-nmpt; Rybna 13 (T-269) sprzeczność NMPT z opisem T-269 do sprawdzenia; etap 2: IQR oczek do odróżnienia koron od dachów. Kandydaci: G-1560..G-1563.

### G-1549 lane-dead-end przed czterema skrzyżowaniami połączonymi w OSM w Chopinie
- Ważność: S3 · Zasięg: Chopina: Żołnierzy Niepodległej/Spokojna i Ewangelicka, Jasna/Ewangelicka, Karskiego/Spokojna, Karłowicza/Chopina
- Opis: Pasy kończą się ślepo tuż przed skrzyżowaniami, które w OSM są połączone. Może mieć wspólną przyczynę z G-1547 (lane-planner). Gałąź lublin-chopina, przegląd kuratora 18.12.
- Status: zablokowane (pkt 1 psuje traffic-bodies-beside seed 10, 18.12); wcześniej: w naprawie (18.12, gałąź chopina-fix); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: engine
- 18.12 diagnoza: pakiet właściciela sim (traffic-junctions.ts, ADR-0055), nie engine; 16a40705 tego nie usuwa. 1) Żołnierzy Niepodległej/Spokojna/Ewangelicka: łączenie zachłanne zajmuje wyjazdy (lepszy dobór Kuhn: ślepych końców 54 → 51, ale padają traffic-bodies-beside/shifted i traffic-junction-drive przy 3 Maja, G-075; propozycja w scratchpadzie g1549-*); 2) Jasna/Ewangelicka: 3 wjazdy na 2 wyjazdy, model nie zna scalania pasów; 3–4) Karskiego/Spokojna, Karłowicza/Chopina: ulica kończy się w środku przelotowej, trasy bez rozgałęzień (znana klasa, wymaga ADR). Pkt 1 ponownie po G-1546.
- 18.12 pkt 1 (dopasowanie Kuhna) ponownie po G-1546: traffic-bodies-beside 3 Maja przy ŻN seed 10 pada z 1 zderzeniem; nie wchodzi.

### G-1550 Kładki przy Karskiego i schody Chopiny niezgodne z terenem i OSM
- Ważność: S4 · Zasięg: Chopina: 4 kładki przy Karskiego, schody w73186543 i w802221654
- Opis: Pokład 4 kładek 4–6 cm pod gruntem na zboczu (T-417); schody w73186543 mają w OSM 5 stopni, w grze 0; w802221654 ma incline=up, a teren opada. Wygładzone uskoki NMT przy schodach w1306444444 (do 1,3 m) i na podwórzu Pałacu Morskich (do 2,1 m), T-418. Gałąź lublin-chopina.
- Status: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1553 Dostawczak: oko kierowcy na wysokości stopy szyby
- Ważność: S4 · Zasięg: veh-koziol-hi, nadwozie delivery
- Opis: Zbliżenie rozciągnięte 1,41 raza, oko wypada na wysokości dolnej krawędzi szyby; klucz zostaje w bazie skanu window. Znalezione w ADR-0131 etap 1.
- Status: zgłoszone (18.12)
- Pakiet właściciela: engine

### G-1554 Pasek drzwi przy krawędzi dachu Kozła bez źródła modelu
- Ważność: S4 · Zasięg: veh-koziol-hi, krawędź dachu (319 cm²)
- Opis: Pasek drzwi przy krawędzi dachu wymaga źródła w modelu; klucze bazy door zostają. Znalezione w ADR-0131 etap 1.
- Status: zgłoszone (18.12)
- Pakiet właściciela: engine

### G-1561 Bloki z wysokością default o ok. 10 m za niskie: Prusa 6, Probostwo 19a
- Ważność: S3 · Zasięg: Czechówka: Prusa 6 w1255384613 (272; 683), Probostwo 19a w444375206 (490; 608)
- Opis: Kontrola height-under-nmpt (G-1548): gra 15,6 i 7,0 m, NMPT p50 26,2 i 17,6 m, plateau na 96–100% obrysu (dach, nie drzewa). Przegląd kuratora 18.12.
- Status: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1562 Wysokości default i levels poniżej NMPT o 4–8 m (6 budynków)
- Ważność: S4 · Zasięg: Biblioteka Pedagogiczna w55897083 (−160; 72), w66335186 (599; −231), Olejna 7 w66293186 (504; 41), Wodopojna 11 w66324537 (505; 290), Staszica 20 w232656636 (329; 248), w402973275 (324; 188)
- Opis: Kontrola height-under-nmpt (G-1548): 13,3/21,6; 13,7/19,6; 10,9/16,6; 7,8/12,2; 10,2/14,8; 13,1/17,0 m (gra/NMPT). Biblioteka także w G-630. Przegląd kuratora 18.12.
- Status: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1563 Obrysy łączące niską i wysoką część budynku: Staszica 14, Hotel PZM
- Ważność: S4 · Zasięg: Czechówka: Staszica 14 w181310070 (164; 183), Hotel PZM w1593415717 (236; 605)
- Opis: Kontrola height-under-nmpt (G-1548): Staszica 14 LoD1 7,2 m, 70% oczek na 12–18 m; Hotel PZM 70% oczek na 6–10 m (niżej niż gra) i 23% na 18–24 m. Wymagają podziału na części. Przegląd kuratora 18.12.
- Status: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1564 Ogródki, potykacze i szyldy lokali zależą od kolejności i limitu na dzielnicę
- Ważność: S4 · Zasięg: rekwizyty lokali: ogródki, potykacze, szyldy (pierwszy szyld o danej nazwie)
- Opis: Przy naprawie G-1551: ogródki i potykacze mają limit na dzielnicę z planu, a „pierwszy szyld lokalu o danej nazwie” zależy od kolejności szyldów. Dopisanie dzielnicy do istniejącego district może przestawiać te rekwizyty daleko od niej. Niezmierzone (sonda G-1551 ich nie obejmuje, potrzebny module runner z renderera).
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1568 Tabela BUILDING_SURFACE skanu z nieaktualnego NMPT KRON86
- Ważność: S4 · Zasięg: tools/glitch-scan/test/surface-heights.ts, skan height-vs-nmpt
- Opis: Przy G-1565: wartości BUILDING_SURFACE pochodzą z pokrycia DSM_PL-KRON86-NH z przesunięciem 196,15 (gra: LUBLIN_ANCHOR.altitude 195,8). Rybna 13 była tam 0,1 zamiast 11,6 (EVRF). Pozostałe wpisy mogą być równie nieaktualne; przeliczyć z data/gugik/nmpt (EVRF) i ustalić jedno przesunięcie.
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools
- 18.12 kurator: właściwe przesunięcie dla wyciągu EVRF to 195,8 (NMT + wyciąg − 195,8 = y świata); 196,15 skalibrowano dla surowego NMPT KRON86 na 8 punktach jezdni.

### G-1569 Kratki ściekowe dzielą fazę na rozwidleniach ulic
- Ważność: S4 · Zasięg: 6 rozwidleń
- Opis: props-decals-street.ts bierze klucz kratki z nazwy ulicy i pierwszego punktu, więc kawałki jednej nazwy wychodzące z jednego punktu dostają tę samą fazę (to samo, co G-1551 poprawił dla włazów); znalezione przy G-1551.
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1570 Skan furniture-in-car-lane przedłuża ostatni odcinek trasy za ślepy koniec ulicy
- Ważność: S4 · Zasięg: skan glitchy
- Opis: Odległość od pasa aut liczona z przedłużeniem końcowego odcinka, więc element za ślepym końcem ulicy (szafka przy Słowikowskiego) wychodzi jako stojący na pasie; fałszywy alarm skanu, znaleziony przy G-1551.
- Status: odłożone (nie odtwarza się, błędna diagnoza, 18.12); wcześniej: w naprawie (18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools
- 18.12 nie odtwarza się: fromStreetLane → projectOn przycina segmentParam do [0,1], więc odległość już liczona do odcinka (sonda: [[0,0],[10,0]], (12,0) → 2). Szafka z G-1551 (890; 629,7) stała w środku odcinka powrotnego pasa Słowikowskiego, 1,21 m od osi pasa przy progu 1,34 m, obudowa 0,1–0,3 m w jezdni: prawdziwe trafienie, zniknęło w a90246df. Błędna diagnoza zgłoszenia.

### G-1574 detection-pace.test.ts (kucanie) 1,7 s w jobie Unit test time wobec 0,4 s na main
- Ważność: S4 · Zasięg: czas testów CI
- Opis: Job Unit test time na #1859 pokazał test kucania w detection-pace.test.ts na 1,7 s, na main 0,4 s; PR go nie dotyka, może to być rozrzut runnera, do sprawdzenia na kolejnych przebiegach (znalezione przy G-1504).
- Status: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1575 Reguła szafek dopuszcza obudowę wchodzącą w jezdnię przy wąskiej ulicy
- Ważność: S4 · Zasięg: rekwizyty z reguł (szafki)
- Opis: Na gałęzi G-1551 szafka stanęła 2,40 m od osi jezdni o połowie szerokości 2,15–2,3 m (Słowikowskiego, 890; 629,7); props-streets nie trzyma całego promienia obudowy poza krawężnikiem, wyłapał to dopiero skan furniture-in-car-lane; na main dziś brak przypadku.
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1576 test:related wybiera testy orkiestracji przy każdej zmianie rejestru
- Ważność: S4 · Zasięg: tools/orkiestracja/test, test:related
- Opis: Po G-1566 pomocnik tools/orkiestracja/test/repo.ts podaje docs/glitches.md jako ścieżkę w tymczasowym repo, więc test:related wybiera testy orkiestracji przy każdej zmianie rejestru, choć nie czytają prawdziwego pliku (fałszywe powiązanie, nieszkodliwe).
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1577 pnpm gates puszcza test:related przy zmianie tylko w dokumentacji
- Ważność: S4 · Zasięg: pnpm gates, zmiany docs/**
- Opis: Po G-1566 pliki .md są assetami, więc lokalne gates przy zmianie samej dokumentacji wybierają testy, których CI dla takiej zmiany nie uruchamia (CLAUDE.md, DoD); do rozważenia pominięcie test:related, gdy diff dotyczy tylko docs/**, changelog.d/** i *.md.
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1579 Ruch z 3 Maja w Kołłątaja zderza się z końcem pasa Krakowskiego
- Ważność: S3 · Zasięg: skrzyżowanie 3 Maja/Kołłątaja (-112; -59)
- Opis: W przeglądzie ziaren 1–30 zderzenie w ziarnie 25 po G-1546 (przed zmianą 14), także na bazie; dodatkowo 3 Maja przy ŻN (-110; 57) ziarno 29 (znalezione przy G-1546).
- Status: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1580 Zderzenia na Chopina > Ewangelicka > Spokojna przy przesuniętych pasach
- Ważność: S4 · Zasięg: Chopina (-343,5; -73,5)
- Opis: Przy przesuniętych pasach zderzenia w ziarnach 2 i 25, na bazie w 35 (znalezione przy G-1546).
- Status: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1581 Brak kontroli skanu street-end-jog dla uskoku na styku odcinków ulicy
- Ważność: S4 · Zasięg: skan glitchy, ulice
- Opis: Kurator proponuje kontrolę: dwa końce odcinków ulicy tej samej nazwy w odległości 0,05–1,5 m; baza na e0a610c3: 2 miejsca (Bolesława Prusa 100,6; 578,9 i Rynek 609,1; -50,9).
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1582 LoD1 dla building=construction to zdjęcie placu budowy
- Ważność: S3 · Zasięg: szeroki
- Opis: LoD1 może obniżyć budynek, który wg NMPT i OSM jest już skończony (Niecała w1248893204, 10 m niżej). Źródło: agent Niecała, PR #1843.
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools/osm-import

### G-1583 Budynek bez wysokości w większym obrysie LoD1 zostaje przy wysokości domyślnej dzielnicy
- Ważność: S3 · Zasięg: szeroki
- Opis: Przy IoU poniżej 0,7 i obrysie OSM w całości wewnątrz LoD1 import mógłby wziąć wysokość LoD1 (Cicha 10, Północna 5 poprawione ręcznie w #1843); prawdopodobnie część kluczy czechowka w bazie height-under-nmpt.
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools/osm-import

### G-1584 Komentarz corrections-surface.ts podaje kalibrację 196,15 (KRON86)
- Ważność: S4 · Zasięg: lokalny
- Opis: Nagłówek pliku opisuje złą stałą; poprawny wzór: y = NMT + ekstrakt EVRF − 195,8.
- Status: zgłoszone (18.12)
- Pakiet właściciela: tools/osm-import

### G-1585 Strażnik Tessenu z zasłoniętą linią ognia stoi i trzyma żeton zamiast zmienić pozycję
- Ważność: S4 · Zasięg: walka z Tessenem w tłumie (po G-1531)
- Opis: Po holdsFire (fix/g1530-g1531) strażnik Tessenu, któremu cywil albo swój zasłania linię, nie strzela, ale też nie obchodzi celu: stoi w miejscu i trzyma żeton ataku. Brak kroku AI „obejdź, gdy linia zasłonięta”. Zgłoszenie autora poprawki G-1530/G-1531.
- Status: zgłoszone
- Pakiet właściciela: sim (systems/ai)
- Weryfikator G-1530/G-1531 (18.12): trzymany żeton ataku może odbierać ogień innym strażnikom; krok AI: obejście linii albo oddanie żetonu (ganger-fight.ts:56, ADR-0116 6c3).

### G-1586 NPC fixers lub clinic z combatant nie liczy się dla Tessenu jako cywil
- Ważność: S4 · Zasięg: dyscyplina ognia Tessenu (po G-1531)
- Opis: holdsFire rozpoznaje cywila po braku broni, nie po frakcji. NPC z frakcją fixers albo clinic i ze składnikiem combatant (jeśli tacy są w scenach) nie wstrzymują ognia Tessenu. Do sprawdzenia, czy tacy NPC istnieją. Zgłoszenie autora poprawki G-1530/G-1531.
- Status: zgłoszone
- Pakiet właściciela: sim (systems/ai)

### G-1589 Zderzenie aut pętli przy Chopinie/Krakowskim (-343; -73), ziarno 27
- Ważność: S4 · Zasięg: Chopina, skrzyżowanie z Krakowskim Przedmieściem
- Opis: Po poprawce G-1578 (gałąź chopina-fix, 57b6e6c9) sonda ziaren 1-40 przy miejscu gracza z testu traffic-bodies-shifted: zderzenia w 10 ziarnach spadły do 3 (2, 27, 37); ziarno 27 to (-343; -73), ziarno 37 to G-1579.
- Status: zgłoszone
- Pakiet właściciela: sim
- Weryfikator G-1578 18.12: zderzenie w ziarnach 2 i 27 także na bazie i w wersji ze strażnikiem (03cdd21d), więc nie regres G-1578.

### G-1590 Sądowa kończy się w skrzyżowaniu ze Spokojną (-395; -244)
- Ważność: S4 · Zasięg: Sądowa / Spokojna
- Opis: Koniec Sądowej leży w obrębie skrzyżowania ze Spokojną. Ziarno 22 przy zakręcie: z poprawką G-1578 styk nadwozi przez 1 klatkę, bez niej mijanka o milimetry. Zgłoszenie autora chopina-fix 18.12.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-1592 Szczeliny nawierzchni przy końcach przedłużenia ulic po G-1546
- Ważność: S4 · Zasięg: Krakowskie x -260..-240, Chopina/Karłowicza, Podzamcze zach. jezdnia, Plac Zamkowy, Biernackiego, Al. Solidarności, Prusa, Al. Unii Lubelskiej, Turystyczna, Mełgiewska, Rondo Dmowskiego
- Opis: G-1546 przesunął oś ku BDOT10k (geometria celowa, np. Podzamcze 1081,7 → 1083,5 przy BDOT10k 1083,2). Na końcach przedłużeń zostają szczeliny nawierzchni, zwykle 0-3 m², Podzamcze 41 m², Krakowskie 10 m². Klucze idą do bazy skanu z tym ID (kurator chopina-fix 18.12).
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Kurator 18.12 (chopina-fix r4): do bazy z ID G-1592: ground-strip-gap chopina-1-0 -350,-120, -260,-80, -260,-60, -250,-60; landuse-bare -280,-80; sidewalk-gap -357,-111 i -362,-175.

### G-1596 Podgląd Lublina: napisy komórek w kadrze znikają po ruchu kamery do czasu przebudowy
- Ważność: S4 · Zasięg: narzędzie lublin-preview (i słabiej gra, #1349)
- Opis: letGoOfNames w CellQueue.nearest (#1349) zdejmuje siatki napisów komórkom czekającym w kolejce. Po skoku kamery podglądu o 300 m (z G-1538) brakuje napisów do 7 komórek przez 12 klatek; przy kamerze z góry widać to bardziej niż w grze. Koszt dzielenia na plastry, nie regres G-1538. Zgłoszenie weryfikatora G-1538 18.12.
- Status: zgłoszone
- Pakiet właściciela: engine (renderer)

### G-1598 e2e fpp-hands desktop przy limicie czasu już na main
- Ważność: S4 · Zasięg: e2e (CI), spec fpp-hands desktop
- Opis: Na main 5,9-7,0 min przy limicie 7,25 min (ok. 24 s na zrzut, kolejka GPU SwiftShadera). Każde zwolnienie sceny przy 1280x720 wywraca spec. Zgłoszenie agenta #1854 18.12, dane scratchpad g1121t-ci-*.txt.
- Status: zgłoszone
- Pakiet właściciela: e2e (QA)
- Weryfikator G-1599 18.12: rozrzut fpp desktop na runnerach CI 3,5-7,4 min dla podobnych zmian w jednej rundzie; limit 7,25 min słabo odróżnia regresję od szumu.

### G-1600 Ranna Seki cofając się prawie nie kuleje
- Ważność: S4 · Zasięg: postać gracza, ruch wstecz przy ranach
- Opis: Klipy runBackHurt (stosunek uniesienia kostek 0,89-0,96) i walkBackHurt (0,87 przy 1,2 m/s) są niemal symetryczne; przy biegu wstecz i hurt 0,29-0,4 mieszanka daje 0,77. Zgłoszenie weryfikatora G-1594 18.12.
- Status: zgłoszone
- Pakiet właściciela: engine (renderer)

### G-1601 Skok kolana ok. 17° na klatkę przy ruszaniu i zatrzymaniu
- Ważność: S4 · Zasięg: postać gracza, prędkość 0,3-0,4 m/s
- Opis: Maksymalny obrót kolana na klatkę przy 0,3-0,4 m/s (clipShare) ok. 17°, w ruchu ustalonym ok. 12°. Jest na main. Zgłoszenie weryfikatora G-1594 18.12, scratchpad v-g1594-probe-moving.txt.
- Status: zgłoszone
- Pakiet właściciela: engine (renderer)
- Agent G-1593 18.12: zwykły bieg przy ruszaniu z miejsca ma skok ud ok. 53° na klatkę (60 kl./s), bo klipy nóg przełączają się z idle na bieg w jednej klatce.
- Weryfikator G-1593 18.12: zwykły bieg przy ruszaniu pochyla tułów o ok. 14° w jednej klatce (60 kl./s), także na main.

### G-1602 Zmiana broni w biegu szarpie tułowiem o ok. 50° w jednej klatce
- Ważność: S4 · Zasięg: postać gracza, przełączenie walki wręcz w biegu
- Opis: Przełączenie rig.melee w biegu: obrót tułowia 49-53° w jednej klatce, tak samo na main. Sonda przełączała flagę od razu, bez animacji wyciągania broni; do sprawdzenia w grze. Zgłoszenie weryfikatora G-1593 18.12, scratchpad v-g1593r2/.
- Status: zgłoszone
- Pakiet właściciela: engine (renderer)

### G-1603 Tysiąclecia/Unii Lubelskiej: długie postoje i zderzenia aut
- Ważność: S4 · Zasięg: Tysiąclecia/Unii Lubelskiej (1051; 281)
- Opis: Na main stoi 150-400 pojazdo-s na minutę, do ok. 50 s jednym ciągiem, 1-4 zderzenia na ziarno przy (1047; 282). Może to zawyżać gracz postawiony 25 m na południe na jezdni w sondzie. Ognisko zderzeń także przy Świętoduskiej/Kowalskiej (440; -22) i (584; 368). Zgłoszenie weryfikatora chopina-fix r4 18.12, scratchpad v-r4-junc-*.tsv.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1604 Komórki czekają na siatki bliskie po szybkim ruchu kamery
- Ważność: S4 · Zasięg: renderer, jakość medium i high
- Opis: Po 40 klatkach szybkiego ruchu (4 m na klatkę) zostają 4 komórki czekające na siatki bliskie, także na main; do sprawdzenia, czy budowanie nie jest zablokowane. Zgłoszenie weryfikatora G-1599 18.12, scratchpad v-g1599-sonda.txt.
- Status: zgłoszone
- Pakiet właściciela: engine (renderer)

### G-1606 tools/animations --only kasuje listę źródeł w body-clips
- Ważność: S4 · Zasięg: narzędzie tools/animations
- Opis: Przy --only linia Sources pliku body-clips traci źródła, bo parser szuka kropki na końcu linii, której nie ma. Zgłoszenie fixera G-1594 18.12 (linia naprawiona ręcznie).
- Status: zgłoszone
- Pakiet właściciela: tools

### G-1611 Chodnik spoza wysepek leży na zieleni z nakładki ortofoto w ok. 270 miejscach
- Ważność: S4 · Zasięg: cała mapa, nawierzchnia chodników
- Opis: Ogólna wersja kontroli zieleni pod chodnikiem daje 288 miejsc przed G-1605 i 273 po. Część to zapewne trawniki przy chodnikach albo drzewa nad chodnikiem w ortofoto. Do triage próbką z kuratorem. Znalezione przy G-1605 (scratchpad g1605-raport.md).
- Status: zgłoszone
- Pakiet właściciela: tools (osm-import)

### G-1613 Mełgiewska na zachód: pasy kończą się na krawędzi mapy, auta stoją w widoku
- Ważność: S3 · Zasięg: Mełgiewska, krawędź mapy x = 2300, trasy 90-92
- Opis: Pasy Mełgiewskiej w stronę zachodu kończą się na krawędzi mapy (x = 2300); w widoku gracza stoi tam auto, kolejka ok. 100 m, trasa 91 stoi 50-87 s w 120 s. Naprawa wymaga decyzji, czy auto może zniknąć w widoku na krawędzi mapy. Znalezione przy G-1597.
- Status: zgłoszone
- Pakiet właściciela: sim
- 19.12 użytkownik: znika tylko poza kadrem gracza (decyzje.md).

### G-1615 Tysiąclecia (585,368): długie postoje aut także na main
- Ważność: S3 · Zasięg: al. Tysiąclecia ok. (585,368)
- Opis: Sonda weryfikatora G-1597 (3 ziarna, 120 s): 192-305 pojazdosekund postoju i najdłuższy postój 50-57 s na main i z poprawką G-1597 (wynik identyczny). Przyczyna nie zbadana. Dane: scratchpad v-g1597-ruch-base/v-g1597-ruch.json.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1616 Hovercar cyber: zbliżenie nie podmienia wersji bliskiej, z fotela widać odłamki
- Ważność: S4 · Zasięg: veh-cyber (hovercar), widok z fotela kierowcy
- Opis: W podglądzie z fotela cyber pokazuje odłamki wersji bliskiej, a jego zbliżenie (ADR-0131) się nie podmienia. Tak samo przed i po rundzie kabin. Niezbadane; znalezione przy G-1557. Możliwy związek z G-1612 (skan nie ładuje veh-cyber.glb).
- Status: zgłoszone
- Pakiet właściciela: engine (renderer)

### G-1618 removeCollinear w chunkGround usuwa wierzchołki w kolejności pierścienia: paski 1-2 cm gołej ziemi między jezdnią a chodnikiem
- Ważność: S4 · Zasięg: cała mapa, kerb-gap-bare (baza ok. 1058 kluczy)
- Opis: chunkGround usuwa wierzchołki prawie współliniowe (eps 0,02 m) po kolei w porządku pierścienia. Jezdnia i chodnik o wspólnym wierzchołku po zaokrągleniu do 0,1 m tracą go różnie (np. Probostwo w85577844: jezdnia 0,026 m od cięciwy zostaje, chodnik 0,018 usunięty) i zostaje pasek 0,01-0,02 m. Próba usuwania od najmniejszego odchylenia: kerb-gap-bare 1058 → 910, ale +5 nowych i po kilka w ground-strip-gap, sidewalk-width-jump, lawn-strip, paving-coplanar. Znalezione przy scalaniu #1847.
- Status: zgłoszone
- Pakiet właściciela: tools (osm-import)

### G-1620 Radiowóz jadący do wezwania zjeżdża na chodnik i trawę na skrzyżowaniu Grafy (2514, 221)
- Ważność: S4 · Zasięg: dojazd policji do wezwań, Grafy (2514, 221), ziarno 9
- Opis: Sonda weryfikatora G-1588 (wezwanie Grafy s=260, graczka s=275, ruch high, tłum medium, 70 s): na main środek radiowozu 41 kroków (0,7 s) poza jezdnią, 145 kroków ponad 3 m od linii. Ziarna 3 i 5 bez zjazdów; brak uderzeń. Dane: scratchpad v-g1588/traj-base3.txt.
- Status: zgłoszone
- Pakiet właściciela: sim (systems/ai)

### G-1621 Celowanie liczone od prawego barku, lufa obok: ok. 1° odchyłki bez klipów
- Ważność: S4 · Zasięg: postać gracza i NPC, celowanie (rig)
- Opis: Po G-1610 zostaje ok. 0,5-1° odchyłki lufy od celu 10 m także bez klipów (sam rig: Seki z pistoletem 0,95°), bo kierunek celowania liczony jest od prawego barku, a lufa jest przesunięta. Znalezione przy G-1610.
- Status: zgłoszone
- Pakiet właściciela: engine (renderer)

### G-1628 Trolejbusy Tysiąclecia (57) i Unii Lubelskiej (112) kończą trasę w środku mapy
- Ważność: S4 · Zasięg: al. Tysiąclecia, Al. Unii Lubelskiej
- Opis: Po G-1614 (97d3c330) w środku mapy bez pętli i kontynuacji kończą się jeszcze dwie trasy trolejbusów: 57 (Tysiąclecia) i 112 (Unii Lubelskiej). Trolejbus staje na końcu pasa. Znalezione przy G-1614. Pomiar: liczba tras kończących się w środku mapy 38 (2 trolejbusy, 36 aut).
- Status: zgłoszone
- Pakiet właściciela: tools (osm-import)

### G-1629 Trolejbus czeka do 30 s na pierwszeństwo przy wyjeździe z ronda Cybulskiego
- Ważność: S4 · Zasięg: rondo Cybulskiego, wylot na Andersa
- Opis: Po G-1614 (97d3c330) trolejbus jedzie przez rondo Cybulskiego; na wyjeździe czeka do 30 s na pierwszeństwo. Nie badane. Znalezione przy G-1614.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1632 Chopina po scaleniu main: nowe klucze height-under-nmpt i lamp-on-orto-carriageway
- Ważność: S4 · Zasięg: chopina-0-0, chopina-0-1, chopina-1-1 (Żołnierzy Niepodległej)
- Opis: Scalenie main do chopina-fix (0b2dc53e): kontrole z main po raz pierwszy na Chopinie. 10 height-under-nmpt (budynki T-415, np. w66325229 top 16,5 m przy NMPT p90 25,4 m), 2 lamp-on-orto-carriageway, reszta kluczy na Żołnierzy Niepodległej w chopina-1-1 (bay-strip-sparse, lane-dead-end). Klucze przyjęte do bazy z tym wpisem. Lista: scratchpad chopina-main-scan-nowe.txt.
- Status: zgłoszone
- Pakiet właściciela: tools (osm-import)

### G-1637 Spec vehicle-shots nie wczytuje zbliżenia veh-cyber-hi
- Ważność: S4 · Zasięg: e2e vehicle-shots
- Opis: G-1624 i G-1627 nie mają zrzutów cyber z bliska: spec pokazuje tylko wersję bliską z dystansu. Znalezione przez autora i weryfikatora G-1627.
- Status: zgłoszone
- Pakiet właściciela: e2e
- 19.12 G-1636: kabinę cyber z bliska spec wczytuje (cyber-wnetrze-dzien, cyber-wnetrze-bok-dzien), ujęć z zewnątrz nie (pokazuje wersję daleką).

### G-1641 Probostwo: ukośny pas chodnika 0,5 m przez jezdnię
- Ważność: S3 · Zasięg: Probostwo, czechowka-1-2 (ok. 360,688)
- Opis: Znalezione przy G-1633 (sonda nawierzchni na chopina-fix 8cc5e7c7): ukośny pas chodnika szerokości 0,5 m przecina jezdnię Probostwa; jest z przedłużeniami osi G-1546 i bez nich. Dane: scratchpad g1633-probe/.
- Status: zgłoszone
- Pakiet właściciela: tools (osm-import)

### G-1642 Mełgiewska południowa strona bez chodnika, jezdnia wprost do trawy
- Ważność: S4 · Zasięg: Mełgiewska, nabrzeze-0-1 (x 2344–2368)
- Opis: Znalezione przy G-1633: południowa strona Mełgiewskiej nie ma chodnika, jezdnia dochodzi do trawy; z przedłużeniami osi i bez; w HEAD chopina-fix gołe komórki przy krawędzi jezdni. Do sprawdzenia z OSM (sidewalk=*) i ortofoto.
- Status: zgłoszone
- Pakiet właściciela: tools (osm-import)

### G-1649 standsForBody: części !goesFirst i bodiesMeet bez testu
- Ważność: S4 · Zasięg: sim/traffic, QA
- Opis: Weryfikacja G-1646 (08b7f54f): traffic-leader.test.ts zabija tylko mutację v===0; usunięcie || bodiesMeet(self, reach, o, 0) i usunięcie !goesFirst przeżywają (pnpm mutate). Strażniki obronne, ich brak nie daje zderzenia (giveWayToBody zatrzymuje z ok. 1 m zamiast 2,2 m).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1650 test:related pomija 14 plików testów ruchu przy zmianie traffic-system.ts
- Ważność: S4 · Zasięg: tools/gates, QA
- Opis: Przy zmianie packages/sim/src/systems/traffic-system.ts (G-1647) pnpm gates test:related nie wybrał m.in. traffic.test, traffic-appear-bodies, traffic-panic, traffic-reach, kairos-traffic, które czytają admit/RESYNC; podobnie police-* przy zmianach ruchu. Wynik bramki autora jest przez to zbyt optymistyczny.
- Status: zgłoszone
- Pakiet właściciela: tools

### G-1652 Dwa radiowozy na wezwaniu klinczują się przy jednoczesnym dojeździe do skrzyżowania, po #1880 szarpią wokół 1 m/s
- Ważność: S4 · Zasięg: sim/policja
- Opis: Weryfikacja #1880: sonda samego kierowcy, starty (0,-40)→N i (-40,0)→E, 60 s: oba stoją poniżej 0,5 m/s ponad 48 s (klincz był już przed #1880); nowa reguła besideRoom przełącza odstęp 5 m na progu MOVING = 1 m/s (382 przejścia progu w 60 s, przedtem 26). Wyjście tylko STUCK_AFTER poza wzrokiem gracza. Brak pierwszeństwa między radiowozami (np. niższe id jak yieldAtCrossing); do zrobienia razem z ADR-0133 P4.
- Status: potwierdzone
- Pakiet właściciela: sim

### G-1653 Wywołanie closeUpWindow w closeUpChecks bez testu
- Ważność: S4 · Zasięg: tools/glitch-scan
- Opis: Weryfikacja G-1635: zamiana wywołania w tools/glitch-scan/test/vehicle-pieces.ts:240 z powrotem na windowHits(t, seat, kind) przechodzi wszystkie testy glitch-scan; funkcja pilnowana, miejsce wywołania nie. Potrzebny test przez vehicleFaults/closeUpChecks.
- Status: zgłoszone
- Pakiet właściciela: tools

### G-1654 Sonda okna nie łapie lakieru przed szybą
- Ważność: S4 · Zasięg: engine (test)
- Opis: Weryfikacja G-1635: w packages/engine/test/vehicle-probes.ts windowHits promień zatrzymuje się na lakierze przed szybą i nie daje znaleziska; stara sonda sedana sprawdza to tylko na 3 promieniach.
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1655 Hovercar cywilny na Low (veh-cyber-lite) bez okna bocznego i szyby przedniej
- Ważność: S4 · Zasięg: tools/city_vehicle, Low
- Opis: Weryfikacja G-1639: decyzja „okno widoczne z ulicy na każdym aucie” nie obejmuje jakości Low; w -lite okno nadal jest lakierem (bez skoku przy przełączaniu, Low nie ma zbliżeń).
- Status: zgłoszone
- Pakiet właściciela: tools

### G-1658 tiles-leave-session: testy it.each kompilują historię ink od nowa w każdym przypadku
- Ważność: S4 · Zasięg: packages/app/test tiles-leave-session
- Opis: Fixer G-1651 19.12: po vi.resetModules każdy przypadek it.each kompiluje historię ink; technika z sondy B3c8a (vi.doMock narracji na czas importu) skróci czas pliku.
- Status: potwierdzone
- Pakiet właściciela: packages/app

### G-1659 Wczytana gra bez radiowozu: jednostka na wezwaniu nie dostaje ciała od razu, gdy start jest w kadrze graczki
- Ważność: S3 · Zasięg: policja, zapis i wczytanie (ADR-0050, ADR-0116)
- Opis: Fixer G-1656 19.12: po poprawce jednostka dostaje ciało od razu tylko z radiowozem na ulicy albo poza wzrokiem graczki; gdy wczytana gra nie ma radiowozu, a punkt startu jest w kadrze, gra oryginalna i wczytana mogą się nadal rozjechać. Brak testu tego przypadku.
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- 19.12 weryfikator ADR-0130 E2: realne ryzyko także w scenach taranu (po wczytaniu brak radiowozu, graczka tuż za punktem startu); nie sprawdzone sondą.

### G-1660 world-car: przy aucie stojącym lub odjeżdżającym wzór według mas nigdy nie decyduje, komentarz mówi inaczej
- Ważność: S4 · Zasięg: ADR-0130 etap 2, packages/sim world-car.ts:254-256
- Opis: Weryfikator 19.12: dla theirs<=0 prędkość względna według mas to closing·((1+B)·mB/(mA+mB)−1) ≤ B·closing, więc podłoga jak od ściany wygrywa zawsze; fraza „według mas, gdy to więcej” w komentarzu i commicie nie zachodzi. Zachowanie zgodne z ADR-0130 pkt 8 (zaparkowane: odbicie jak od ściany), do poprawki komentarz i opis etapu 2.
- Status: potwierdzone
- Pakiet właściciela: packages/sim

### G-1661 vehicle-system: twarde lądowanie w styku z autem ruchu przypisuje uderzenie autu, choć niesie energię ściany
- Ważność: S4 · Zasięg: packages/sim vehicle-system.ts:390-391, zdarzenie uderzenia
- Opis: Weryfikator ADR-0130 E2 19.12: energia wybiera ruch przy traffic.speed >= hard, a pole other przy traffic.speed >= wall; hovercar lądujący twardo przy aucie ruchu dostaje zdarzenie z other=auto i energią ściany (dźwięk, obrażenia auta).
- Status: zgłoszone
- Pakiet właściciela: packages/sim

### G-1669 Płaskie znaki mapy w gzymsie własnego budynku (25 miejsc)
- Ważność: S4 · Zasięg: tablice lokali, tablice, banery z OSM na 25 budynkach (różne dzielnice)
- Opis: Kontrola sign-in-cornice (G-191, 19.12): tablica, baner albo tablica lokalu stoi na wysokości pasa gzymsu kordonowego lub wieńca swojego budynku i wchodzi w jego bryłę; reguła rozstawienia znaków nie zna wysokości pasów (trimBands). 25. miejsce poza komórkami mapy: sign-in-cornice poza 2699,59 (w151106621, blade).
- Status: potwierdzone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: sign-in-cornice krakowskie-1-0 172,-99; sign-in-cornice krakowskie-1-0 59,-202; sign-in-cornice krakowskie-1-0 54,-241; sign-in-cornice krakowskie-2-0 405,-130; sign-in-cornice krakowskie-0-1 -193,-4; sign-in-cornice krakowskie-1-1 205,143; sign-in-cornice krakowskie-1-1 196,157; sign-in-cornice podzamcze-0-0 644,261; sign-in-cornice podzamcze-0-0 586,258; sign-in-cornice podzamcze-1-0 851,367; sign-in-cornice podzamcze-2-0 1094,186; sign-in-cornice podzamcze-2-0 1120,165; sign-in-cornice podzamcze-1-1 815,471; sign-in-cornice podzamcze-1-1 818,376; sign-in-cornice czechowka-0-0 295,207; sign-in-cornice czechowka-0-0 210,162; sign-in-cornice czechowka-1-1 318,370; sign-in-cornice czechowka-1-0 493,190; sign-in-cornice czechowka-0-1 173,576; sign-in-cornice czechowka-0-2 164,743; sign-in-cornice czechowka-0-2 175,752; sign-in-cornice niecala-0-0 -85,242; sign-in-cornice niecala-1-2 80,697; sign-in-cornice niecala-1-2 63,705; sign-in-cornice chopina-0-1 -406,2
- 19.12 weryfikator G-191: tablice rodzaju 0 z planBuildingSigns na budynkach na zboczu (w181310063, w69915948, w181333434, w227202952) wchodzą górą w gzyms kordonowy; prawdopodobnie wspólna przyczyna: wysokość tablicy liczona od ulicy, gzymsu od base. Jedna poprawka może zamknąć kilkanaście kluczy (także z G-1670).
- 19.12: klucz chopina-0-1 -406,2 (w55896992) wyszedł po spotkaniu kontroli z #1889 z kaflami Chopiny w #1881; przyjęty do bazy

### G-1670 Płaskie znaki mapy w gzymsie sąsiedniego budynku (11 miejsc)
- Ważność: S4 · Zasięg: banery i tablice z OSM wchodzące w pas gzymsu sąsiada
- Opis: Kontrola sign-in-cornice (G-191, 19.12): znak przypisany do jednego budynku wchodzi w gzyms sąsiedniego, który wystaje poza obrys OSM; sign-neighbours.ts nadal bierze obrysy z importu, nie z gry.
- Status: potwierdzone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: sign-in-cornice krakowskie-0-0 -161,-140; sign-in-cornice krakowskie-1-0 225,-39; sign-in-cornice krakowskie-1-0 217,-108; sign-in-cornice krakowskie-1-0 155,-80; sign-in-cornice krakowskie-1-0 49,-264; sign-in-cornice stare-miasto-0-0 553,-231; sign-in-cornice podzamcze-1-0 721,309; sign-in-cornice podzamcze-0-0 623,271; sign-in-cornice podzamcze-0-2 669,746; sign-in-cornice podwale-0-1 855,16; sign-in-cornice niecala-0-0 -125,200; sign-in-cornice czechowka-1-2 446,620
- Klucz czechowka-1-2 446,620 (w227679344 w gzymsie w444375211) wyszedł w PR #1870 (G-1560) po scaleniu main; baza przyjęta w tym PR.

### G-1671 Pieszy przed autem: zasięg odczytu przeszkody nie obejmuje BODY_ROOM 2,5 m
- Ważność: S4 · Zasięg: packages/sim police-driver/gapAhead dla pieszych
- Opis: Fixer G-1663 19.12: ten sam za krótki zasięg co przy radiowozach Tessena: gapAhead czyta przeszkody do połowy auta + 6 m + drogi hamowania, bez odstępu BODY_ROOM 2,5 m od pieszego; hamujące auto może zgubić stojącego pieszego tuż przed sobą.
- Status: zgłoszone
- Pakiet właściciela: packages/sim

### G-1672 Skan widzi tylko znaki w gzymsach; inne rekwizyty fasady w bryłach balkonów, wykuszy, wieńców i futryn bez kontroli
- Ważność: S4 · Zasięg: tools/glitch-scan, wszystkie budynki mapcity
- Opis: Po G-191 (sign-in-cornice, #1889) użytkownik 19.12 zlecił uogólnienie: kontrola „rekwizyt fasady w bryle fasady”, wszystkie płaskie rzeczy na ścianie (szyldy, neony, banery, klimatyzatory, latarnie ścienne, kamery) wobec wszystkich wystających elementów (gzymsy, wieńce, balkony, wykusze, futryny drzwi), siatka 5 cm, rodzaj klucza na parę.
- Status: częściowo (etap 1 #1893, etap 2 #1896 scalone; etap 3: rekwizyty city-props.glb, wysięgniki, bryły zabytków, okap, podbitka); wcześniej: w PR; wcześniej: w naprawie
- Pakiet właściciela: tools/glitch-scan
- 19.12: #1889 scalony (71cb9085), PR G-1672 może iść po bramkach
- 19.12: etap 1 gotowy (feat/g1672-rekwizyt-fasady, scalony main 76f675cd); nowe rodzaje prop-in-door-frame, prop-in-balcony, prop-in-cornice; 4 klucze → G-1680, G-1681, przyjęcie do bazy zlecone; etap 2 w g1672-raport.md
- 19.12: PR #1893 (69731428), weryfikator w toku
- 19.12 weryfikator #1893 PRZYJĘTE Z UWAGAMI: geometria renderera identyczna (7 tablic MeshSink, 1135 ramek, 18 zabytków, drzwi 0..2999), G-1681 to prawdziwa kolizja. Do etapu 2: (a) mutacja offsetRing band.out - TOUCH.out → + przeżywa, brak testu poziomego marginesu pasa gzymsu w trimSolids; (b) doorwayFrameSolids pomija ramki z canopy, a renderer (cell-plan.ts:55) rysuje na nich obramowania; (c) G-1680 cctv potwierdzić na modelu z pliku.
- Etap 2 gotowy (feat/g1672-etap2, fc544424, e58af3b3): uwagi a, b, c weryfikatora, cokół jako bryła; nowe klucze → G-1687 (21 tabliczek) i G-1688 (neon SAKE). Etap 3 (rekwizyty city-props.glb, wysięgniki, bryły zabytków, okap, podbitka) w scratchpad g1672e2-raport.md.

### G-1673 Kozioł GT bez tylnych świateł w żadnej wersji
- Ważność: S4 · Zasięg: veh-koziol (bliska, -lite, -far): z tyłu tylko 3 trójkąty neon-red, bez roli taillight; Kozioł jeździ jako każde auto ulicy poza trolejbusem
- Opis: Znalezisko poboczne G-250 (19.12). Do etapu 2 ADR-0134 (stop, pozycyjne, cofanie).
- Status: zgłoszone
- Pakiet właściciela: tools (city_vehicles), packages/engine (vehicle-models)
- 19.12 weryfikator G-250: veh-koziol-hi ma reflektory tylko w teksturze emisji, bez roli headlight; etap 1 ADR-0134 musi wziąć pozycje lamp zbliżenia z innego źródła

### G-1674 Nieużywane modele aut w vehicle-props.glb
- Ważność: S4 · Zasięg: veh-dirty, veh-suv, veh-pickup, veh-garbage w packages/app/public/city/vehicle-props.glb, VEHICLE_VARIANTS ich nie losuje od 19.11
- Opis: Znalezisko poboczne G-250 (19.12): zbędne bajty w pliku pobieranym przez grę; usunąć osobnym zadaniem albo przywrócić do losowania.
- Status: zgłoszone
- Pakiet właściciela: tools (city_vehicles), packages/app

### G-1676 Przesunięte szczeliny krawężnika, chodnika i pasa gruntu po podziale dotykających się pierścieni (#1881)
- Ważność: S4 · Zasięg: 37 miejsc w 8 rodzajach skanu (kerb-gap-bare, ground-strip-gap, sidewalk-gap, sidewalk-width-jump, bare-on-cover, landuse-bare, kerb-jag, sidewalk-step) na Krakowskim, Podzamczu, Niecałej, Czechówce, Nabrzeżu, Podwalu i Chopinie; w tych samych rodzajach ubyło 49 miejsc
- Opis: Wprowadził commit 66f8eb2a gałęzi chopina-fix (pinTouches w bare-cover, touchesItself, podział dotykających się pierścieni, G-764/G-421); bisekcja rundy e: na tablicach c3513c0d tych kluczy nie ma. Większość to szczeliny krawężnika 0,00–0,05 m od jezdni i pojedyncze dziury pasa gruntu, czyli przesunięcie miejsc, nie nowa klasa. Przyjęte do bazy według zasady użytkownika „Przyjmij, nowe do rejestru”; zrzutów nie oglądano.
- Status: zgłoszone
- Pakiet właściciela: tools (osm-import), packages/sim (content/lublin)
- Klucze skanu: kerb-jag krakowskie-0-1 -100,120; landuse-bare chopina-1-0 -300,-220; landuse-bare krakowskie-2-0 290,-100; bare-on-cover chopina-1-0 -300,-220; bare-on-cover chopina-0-0 -370,-210; bare-on-cover krakowskie-0-1 -100,120; sidewalk-gap krakowskie-2-0 285,-89; sidewalk-gap krakowskie-2-1 313,108; sidewalk-gap podzamcze-1-2 862,733; sidewalk-gap niecala-0-2 -85,735; sidewalk-step krakowskie-1-0 121,-238; sidewalk-width-jump krakowskie-1-0 80,-266; sidewalk-width-jump krakowskie-2-1 314,107; sidewalk-width-jump czechowka-0-1 273,467; kerb-gap-bare krakowskie-1-0 80,-270; kerb-gap-bare krakowskie-0-1 -90,110; kerb-gap-bare niecala-0-0 -100,160; kerb-gap-bare podzamcze-0-1 590,460; kerb-gap-bare podzamcze-1-1 800,480; kerb-gap-bare nabrzeze-0-1 2340,420; kerb-gap-bare czechowka-0-2 270,760; kerb-gap-bare czechowka-1-2 490,710; kerb-gap-bare niecala-0-0 -100,280; kerb-gap-bare niecala-1-1 50,510; kerb-gap-bare chopina-1-0 -300,-220; kerb-gap-bare chopina-1-0 -300,-210; kerb-gap-bare chopina-1-0 -240,-60; ground-strip-gap krakowskie-2-0 290,-100; ground-strip-gap krakowskie-2-1 330,100; ground-strip-gap podzamcze-2-0 1050,260; ground-strip-gap nabrzeze-0-1 2350,420; ground-strip-gap czechowka-0-2 270,740; ground-strip-gap podwale-1-1 1010,150; ground-strip-gap chopina-0-0 -370,-210; ground-strip-gap chopina-1-0 -230,-60; ground-strip-gap chopina-0-1 -500,100; ground-strip-gap chopina-0-1 -430,100
- 19.12 weryfikator #1881: klucze w chopina-0-0 i chopina-1-0 układają się z kluczami starszymi w kolumny x=-370 i x=-300, prawdopodobnie szew chunka; do sprawdzenia, czy to jedna przyczyna zamiast 37 miejsc. Trzy skupiska wyglądają na przesunięcie; zrzutów brak.
- 19.12 kurator #1881: kolumny x=−370 i x=−300 to nie szew chunka (szew chopina-0-0/1-0 leży na x −350, a park i ulice przechodzą przez niego i przez x −200 bez przerwy). Kolumna x −300..−290 to zachodni brzeg parku Plac Lecha Kaczyńskiego (OSM w67884913, x −313..−151) przy gołych podwórzach kwartału Karłowicza i Krakowskiego Przedmieścia; kolumna x −370..−360 to wschodnia pierzeja Chopina (podwórza między chodnikiem a budynkami). Klucze idą wzdłuż granic użytków z surowego importu (T-414), a nowe klucze rundy e w chopina-0-0 i 1-0 leżą w wewnętrznych narożach tych samych podwórzy, więc to przesunięcie miejsc, nie jedna nowa przyczyna. Krakowskie-0-1 (−100,120): wschodni chodnik ulicy x ok. −105, jedno miejsce. Rzuty z kafli: scratchpad kuratora topo-1881/img.

### G-1677 Trawnik na bezlistnej nawierzchni na Nabrzeżu (2503,76)
- Ważność: S4 · Zasięg: nabrzeze-1-0, jedno miejsce
- Opis: Klucz starszy niż zmiany gałęzi chopina-fix (jest już na tablicach c3513c0d), wyszedł w skanie rundy e #1881. Przyjęty do bazy według zasady „Przyjmij, nowe do rejestru”.
- Status: zgłoszone
- Pakiet właściciela: tools (osm-import)
- Klucze skanu: lawn-on-leafoff-paving nabrzeze-1-0 2500,70

### G-1678 city_vehicles.py: y0 z gałęzi glass nadpisuje dolną granicę pudła headlamps
- Ważność: S4 · Zasięg: tools/city_vehicles.py:183 (tidy), dziś martwe: Kozioł ma settle, sedan nie ma glass
- Opis: Znalezisko weryfikatora G-250 (19.12): model z glass, bez settle i z headlamps dostałby pudło reflektorów przesunięte od pierwszego trójkąta szyby.
- Status: zgłoszone
- Pakiet właściciela: tools (city_vehicles)

### G-1679 car-sedan-lite: reflektory z tyłu albo w środku auta
- Ważność: S4 · Zasięg: car-sedan-lite: 8 trójkątów headlight, żaden przy z>0 (stan sprzed G-250)
- Opis: Znalezisko weryfikatora G-250 (19.12), before.txt autora. Do sprawdzenia przy etapie 1 ADR-0134 (reflektory biorą pozycję z roli headlight).
- Status: zgłoszone
- Pakiet właściciela: tools (city_vehicles), packages/engine (vehicle-models)

### G-1680 Meble ścienne mapy w pasie gzymsu (kamera, tabliczki numerów)
- Ważność: S4 · Zasięg: 3 miejsca: cctv w pasie budynku w55897069 (Krakowskie), tabliczki numerów w gzymsie w66324548 i w1097554230 (Podzamcze)
- Opis: Wynik nowej kontroli prop-in-cornice (G-1672 etap 1, 19.12). Kamerę skan liczy na modelu proceduralnym, gra rysuje ją z pliku, więc trafienie cctv może odbiegać od obrazu. Przyjęte do bazy według zasady „Przyjmij, nowe do rejestru”.
- Status: zgłoszone
- Pakiet właściciela: tools (osm-import), packages/engine (props)
- Klucze skanu: prop-in-cornice krakowskie-0-1 -123,59; prop-in-cornice podzamcze-1-2 873,723
- 19.12 weryfikator: klucz krakowskie-0-1 -123,59 (cctv) liczony na modelu proceduralnym, może być artefaktem skanu; potwierdzić w etapie 2 G-1672
- G-1672 etap 2 (fc544424): kolizja potwierdzona na modelu z street-props.glb: maszt kamery (-122.9, 59.0) w gzymsie kordonowym w55897069, y 2,44..2,59 (924 próbki). Skan piecze teraz model z pliku.
- PR #1900 (G-1687): klucz podzamcze-0-0 623,201 znika (tabliczka liczona jak w grze). Zostaje podzamcze-1-2 873,723: tabliczka na prawdziwej wysokości w gzymsie w1097554230, do sprawdzenia.
- Klucz podzamcze-0-0 623,201 zniknął po #1900 (wysokość tabliczki wg wariantu, fałszywy alarm skanu).

### G-1681 Tablica z nazwą budynku w ościeżu drzwi (Podzamcze 852,373)
- Ważność: S4 · Zasięg: tablica w458298770 w futrynie drzwi 853.4,372.3
- Opis: Wynik nowej kontroli prop-in-door-frame (G-1672 etap 1, 19.12). Przyjęte do bazy według zasady „Przyjmij, nowe do rejestru”.
- Status: zgłoszone
- Pakiet właściciela: tools (osm-import), packages/engine (props)
- Klucze skanu: prop-in-door-frame podzamcze-1-1 852,373

### G-1682 Pierścień policji ładuje rewir daleko od trasy (unitRoutes z LOAD_AHEAD)
- Ważność: S4 · Zasięg: packages/sim police-reach.ts unitRoutes: przy ahead=LOAD_AHEAD pierścień trzyma rewir Chopiny (trasa 124, jednostka 11) przy węźle (661,574), 1141 m od jego trasy
- Opis: Znalezisko weryfikatora #1881 (19.12). Pierścień ładuje więcej, niż potrzeba; test W2 opiera się na unitRoutes tylko przy ahead=0. Bez skutku dla gracza w sondzie (droga powrotna do 387 s tylko dla węzła nieosiągalnego w 400 m).
- Status: zgłoszone
- Pakiet właściciela: packages/sim (police)

### G-1685 Dach rysowany niezgodnie z roof:colour i roof:material z OSM (18 miejsc, importer pomija roof:colour)
- Ważność: S4 · Zasięg: 17 kluczy, 18 znalezisk: Stare Miasto (Trybunał, Wieża Trynitarska, Baszta, Bazylika św. Stanisława, Archikatedra), Krakowskie, Podzamcze (Donżon), Podwale
- Opis: Skan osm-colour-drawn (G-1675, CIEDE2000 próg 25, rodzina materiału próg 12) zgłasza wyłącznie dachy: importer bierze tylko building:colour i building:material, roof:colour nie trafia do gry. Przykłady: Archikatedra green w dachówce (53), Donżon beige w ciemnej blasze (69), Bazylika roof_tiles w patynie (40). Dodane części Archikatedry z corrections-katedra.ts nie są sprawdzane (ownTags nie widzi dodanych obszarów). Przed naprawą ustalić, czy OSM ma rację (kurator, ortofoto).
- Status: zgłoszone
- Pakiet właściciela: tools (osm-import), packages/sim content zabytków
- Klucze skanu: osm-colour-drawn krakowskie-2-0 415,-79; osm-colour-drawn krakowskie-2-0 416,-70; osm-colour-drawn podwale-0-0 898,-225; osm-colour-drawn podzamcze-1-0 893,215; osm-colour-drawn stare-miasto-0-0 586,-147; osm-colour-drawn stare-miasto-0-0 513,-143; osm-colour-drawn stare-miasto-0-0 473,-91; osm-colour-drawn stare-miasto-0-0 478,-89; osm-colour-drawn stare-miasto-0-0 582,-61; osm-colour-drawn stare-miasto-1-0 634,-184; osm-colour-drawn stare-miasto-1-0 631,-183; osm-colour-drawn stare-miasto-1-0 736,-61; osm-colour-drawn stare-miasto-1-0 716,-60; osm-colour-drawn stare-miasto-1-0 731,-56; osm-colour-drawn stare-miasto-1-0 735,-50; osm-colour-drawn stare-miasto-1-0 729,-46; osm-colour-drawn stare-miasto-1-0 752,-44

### G-1686 Nieczytelny roof:colour=ciemny w OSM (w375214403, Czechówka)
- Ważność: S4 · Zasięg: 1 klucz: czechowka-0-2 193,722
- Opis: Skan osm-colour-unreadable (G-1675): wartość roof:colour nie jest nazwą CSS ani hex. Do korekty danych (korekta lokalna albo zgłoszenie do OSM) z kolorem z ortofoto.
- Status: zgłoszone
- Pakiet właściciela: tools (osm-import)
- Klucze skanu: osm-colour-unreadable czechowka-0-2 193,722

### G-1688 Neon SAKE dolną krawędzią w cokole w66286362 (Stare Miasto)
- Ważność: S4 · Zasięg: 1 klucz: prop-in-cornice stare-miasto-0-0 559,-85, 8 próbek
- Opis: Skan G-1672 etap 2: dolna krawędź płaskiego neonu SAKE wchodzi w pas cokołu budynku w66286362.
- Status: zgłoszone
- Pakiet właściciela: packages/engine (renderer)
- Klucze skanu: prop-in-cornice stare-miasto-0-0 559,-85

### G-1692 Dwa radiowozy Tessenów podjeżdżające symetrycznie do krzyżówki czekają na siebie nawzajem
- Ważność: S3 · Zasięg: policja, węzły (G-1597 side room)
- Opis: Weryfikator #1881 (sonda kinematyczna gapAhead, 135 przypadków): przy pełnej symetrii (równe odległości i prędkości) oba radiowozy stają i czekają na siebie; jest już na main (G-1597). Przy FORESEE_ACROSS 4 s (G-1690) bliższy wóz czasem ustępuje dalszemu, przejazd węzła dłuższy o 1–5 s. Potrzebna reguła pierwszeństwa (np. prawa ręka albo id). W grze niesprawdzone. Sondy: $S/v-1881p-cross*.out.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1694 Długi postój na włączeniu Andersa w Mełgiewską (seed 15)
- Ważność: S3 · Zasięg: ruch uliczny, Mełgiewska/Andersa
- Opis: Na głowie #1881 (87467378) minuta porannego szczytu, ziarno 15: 346 pojazdo-sekund postoju, jeden pojazd stoi 44,7 s, z poprawką G-1578 i bez niej. Kłóci się z celem G-1597. Źródło: scratchpad g1578t-raport.md (agent czasu testów 19.12).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1695 Zderzenia na Mełgiewskiej/Andersa w minucie szczytu
- Ważność: S3 · Zasięg: ruch uliczny, Mełgiewska/Andersa
- Opis: Na głowie #1881 z poprawką G-1578: po 1 zderzeniu w minucie porannego szczytu w ziarnach 2, 3, 5, 8, 19, 20, 21. Źródło: scratchpad g1578t-raport.md (19.12).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1696 Ugięcie statyczne kół auta z jednej sprężyny (przód) dla wszystkich kół
- Ważność: S4 · Zasięg: auta na resorach (sedan, hatchback, taxi, van, delivery, datsun)
- Opis: packages/sim/src/world/vehicle/world-car.ts:285 carWheels liczy ugięcie statyczne z spring[0] dla każdego koła, a sprężyny przód/tył różnią się (np. 48 i 52 kN/m); poprawne ugięcie wymaga też rozkładu obciążenia osi (frontShare). Błąd ok. 4 mm, widoczny jako −0,009 m snopa reflektorów (ADR-0134). Zmiana w sim, kontrola złotego hasha. Źródło: weryfikator i autor ADR-0134 r7/r8, 19.12.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1697 Rozstrzygnięcie HOLD w lookAhead zależy od fazy siatki kroków nadwozia co 1 m
- Ważność: S4 · Zasięg: ruch uliczny, ustępowanie przy spotkaniu nadwozi (rodzina G-768)
- Opis: bodiesAhead kładzie kroki nadwozia na siatce 1 m długości trasy. Przesunięcie początku trasy (G-1630: trasa od Andersa, +116,495 m) zmienia fazę o 0,5 m: miejsce spotkania trolejbusa 3,26 → 2,84 m, różnica odległości 2,14 → 1,73 m spada pod HOLD (2 m), wygrywa niższe id, auto ustępuje wg G-1458 (1,18 m/s) zamiast G-1578 (3,86 m/s). Wynik ruchu zależy od tego, gdzie zaczyna się trasa. Źródło: scalenie main do #1881, 19.12.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1698 Przypadki 2 i 3 testu G-1578 zależą od fazy siatki kroków nadwozia
- Ważność: S4 · Zasięg: test traffic-bodies-bend (Turystyczna), przypadki 2 i 3
- Opis: Sonda przesuwająca kroki bodiesAhead obu tras o −0,5..+0,5 m co 0,1 m (121 kombinacji): przypadek 2 przechodzi w 110/121, przypadek 3 w 44/121. Dziś zielone, ale kruche przy każdej zmianie geometrii trasy (rodzina G-768, por. G-1697). Przypadek 1 ustawiony z zapasem w #1881 (37da90ad).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1700 Części modeli sceny car-wash wiszą w powietrzu (dług G-1517, 38 poz.)
- Ważność: S3 · Zasięg: scena car-wash, 38 części, zawis do 535.0 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-cw-machine ×1 do 535.0 cm (@260,543,18, 413.0,-34.0); rd-cw-tubes ×5 do 413.8 cm (@0,-2,160, 406.6,-38.5, bez bryły nad); rd-cw-gantry ×26 do 293.7 cm (@79,284,-150, 407.5,-38.5, bez bryły nad); rd-cw-pay ×1 do 50.0 cm (@-17,66,8, 401.8,-36.4); rd-cw-chem ×4 do 34.1 cm (@0,76,32, 410.0,-42.0); rd-cw-courier ×1 do 21.2 cm (@-35,30,-6, 396.3,-30.3). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1701 Części modeli sceny pavilion-roof wiszą w powietrzu (dług G-1517, 14 poz.)
- Ważność: S3 · Zasięg: scena pavilion-roof, 14 części, zawis do 521.5 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-pav-carabiner ×10 do 521.5 cm (@0,31,3, 424.4,-1.0); rd-ren-bucket ×4 do 160.0 cm (@0,161,0, 433.1,-3.1). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1702 Części modeli sceny grodzka wiszą w powietrzu (dług G-1517, 9 poz.)
- Ważność: S3 · Zasięg: scena grodzka, 9 części, zawis do 460.5 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-gr-downpipe ×9 do 460.5 cm (@0,467,15, 652.3,79.3). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1703 Części modeli sceny koi-back wiszą w powietrzu (dług G-1517, 16 poz.)
- Ważność: S3 · Zasięg: scena koi-back, 16 części, zawis do 268.2 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-kb-lantern ×1 do 268.2 cm (@0,272,40, 292.0,-97.0); rd-kb-canopy ×3 do 239.8 cm (@0,250,9, 309.4,-109.8); rd-w3b-bulb ×9 do 208.0 cm (@0,-36,0, 309.4,-106.6); rd-kb-crates ×1 do 62.0 cm (@85,63,-14, 313.7,-110.3); rd-kb-scooter ×1 do 31.2 cm (@0,36,-89, 300.9,-114.6); rd-kb-glass-bin ×1 do 13.0 cm (@0,174,0, 291.9,-113.3). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1704 Części modeli sceny hebi-bulbs wiszą w powietrzu (dług G-1517, 2 poz.)
- Ważność: S3 · Zasięg: scena hebi-bulbs, 2 części, zawis do 247.0 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-targ-bulb-pole ×2 do 247.0 cm (@-4,253,50, 656.8,381.4). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1705 Części modeli sceny po-farze wiszą w powietrzu (dług G-1517, 11 poz.)
- Ważność: S3 · Zasięg: scena po-farze, 11 części, zawis do 247.0 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-targ-bulb-pole ×2 do 247.0 cm (@-4,253,50, 694.6,47.4); rd-fara-telescope ×9 do 120.8 cm (@-8,129,33, 690.0,55.0). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1706 Części modeli sceny brama wiszą w powietrzu (dług G-1517, 18 poz.)
- Ważność: S3 · Zasięg: scena brama, 18 części, zawis do 225.0 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-bk-scanner ×15 do 225.0 cm (@170,240,-40, 472.9,-91.2); rd-bk-dumpster ×3 do 80.0 cm (@-92,99,63, 463.6,-97.5). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1707 Części modeli sceny rynek wiszą w powietrzu (dług G-1517, 21 poz.)
- Ważność: S3 · Zasięg: scena rynek, 21 części, zawis do 184.2 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-ry-sake ×2 do 184.2 cm (@-20,185,20, 558.4,-85.0); rd-ry-karaoke ×12 do 126.4 cm (@-34,140,0, 553.9,-33.7); rd-ry-denki ×5 do 40.0 cm (@-47,55,30, 567.3,-24.9); rd-ry-table ×2 do 33.8 cm (@-58,35,0, 572.3,-32.0). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1708 Części modeli sceny t1 wiszą w powietrzu (dług G-1517, 3 poz.)
- Ważność: S3 · Zasięg: scena t1, 3 części, zawis do 170.0 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-t1-hatch ×1 do 170.0 cm (@245,197,30, 403.3,58.0); rd-t1-cart ×2 do 74.2 cm (@-49,88,40, 429.3,66.0). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1709 Części modeli sceny plac-litewski wiszą w powietrzu (dług G-1517, 54 poz.)
- Ważność: S3 · Zasięg: scena plac-litewski, 54 części, zawis do 160.0 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-lit-bent-lamp ×11 do 160.0 cm (@-191,298,154, 155.1,-50.9); rd-lit-tape ×2 do 64.5 cm (@9,65,-9, 153.5,-53.9); rd-lit-wreck ×3 do 28.3 cm (@99,25,54, 152.6,-50.9); rd-lit-drone ×1 do 27.2 cm (@14,28,20, 156.6,-51.9); rd-lit-candles ×4 do 9.2 cm (@0,12,-8, 155.8,-50.1); rd-lit-skid ×33 do 8.1 cm (@87,1,122, 150.9,-54.3). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1710 Części modeli sceny capsule wiszą w powietrzu (dług G-1517, 2 poz.)
- Ważność: S3 · Zasięg: scena capsule, 2 części, zawis do 158.0 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-capsule-hooks ×2 do 158.0 cm (@22,163,12, 595.5,-133.5). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1711 Części modeli sceny katedralny wiszą w powietrzu (dług G-1517, 10 poz.)
- Ważność: S3 · Zasięg: scena katedralny, 10 części, zawis do 138.0 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-kat-terminal ×2 do 138.0 cm (@0,138,10, 583.7,-133.8); rd-kat-candles ×8 do 7.6 cm (@66,9,30#2, 655.6,-226.7). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1712 Części modeli sceny clinic wiszą w powietrzu (dług G-1517, 6 poz.)
- Ważność: S3 · Zasięg: scena clinic, 6 części, zawis do 105.5 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-k-washbasin ×6 do 105.5 cm (@7,106,10, 318.3,-63.1). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1713 Części modeli sceny koi wiszą w powietrzu (dług G-1517, 1 poz.)
- Ważność: S3 · Zasięg: scena koi, 1 części, zawis do 90.2 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-k-bar-sink ×1 do 90.2 cm (@0,97,7, 321.3,-104.0). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1714 Części modeli sceny dworzec wiszą w powietrzu (dług G-1517, 1 poz.)
- Ważność: S3 · Zasięg: scena dworzec, 1 części, zawis do 80.3 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-dw-kiku ×1 do 80.3 cm (@28,82,12, 744.3,376.0). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1715 Części modeli sceny deptak wiszą w powietrzu (dług G-1517, 3 poz.)
- Ważność: S3 · Zasięg: scena deptak, 3 części, zawis do 78.9 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-dp-koi-door ×2 do 78.9 cm (@28,80,23, 312.6,-93.9); rd-dp-ramen ×1 do 69.5 cm (@25,70,0, 314.0,-72.2). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1716 Części modeli sceny targ-market wiszą w powietrzu (dług G-1517, 2 poz.)
- Ważność: S3 · Zasięg: scena targ-market, 2 części, zawis do 71.0 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-targ-festoon ×2 do 71.0 cm (@12,180,72#2, 668.6,392.5). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1717 Części modeli sceny w3-outside wiszą w powietrzu (dług G-1517, 8 poz.)
- Ważność: S3 · Zasięg: scena w3-outside, 8 części, zawis do 58.8 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-w3-ladder-board ×8 do 58.8 cm (@35,60,20, 2445.2,438.3). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1718 Części modeli sceny t2 wiszą w powietrzu (dług G-1517, 1 poz.)
- Ważność: S4 · Zasięg: scena t2, 1 części, zawis do 4.9 cm
- Opis: Dług ogólnego testu części scene-models-parts.test.ts (#1903, G-1517 r5): stopa części (wierzchołki, krawędzie, ściany co 2 cm) wyżej niż podłoże pod nią. Modele: rd-t2-tribute ×1 do 4.9 cm (@32,38,55, 429.5,112.2). Część pozycji może być fałszywa (część na rysowanej strukturze bez bryły, por. zgłoszenie klasy). Po poprawce wpis znika z listy długu w teście.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1719 Test części liczy zawis nad strukturą rysowaną bez bryły (fałszywe pozycje długu G-1517)
- Ważność: S4 · Zasięg: scene-models-parts.test.ts; ok. 31 pozycji (rd-cw-gantry, rd-cw-tubes na suwnicy i daszku myjni)
- Opis: Test szuka podparcia w bryłach kolizyjnych i bruku; części stojące na rysowanych strukturach bez bryły (suwnica i daszek myjni) wychodzą jako zawis. Klasa narzędzia: test powinien widzieć podparcie od rysowanej geometrii innej części modelu albo struktura powinna dostać bryłę. Oznaczenie bez_bryly_nad w TSV jest przybliżeniem po modelu, nie pomiarem.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1720 Brak testu połączenia loading.stepped → MapCity.stepped → budowa detalu
- Ważność: S4 · Zasięg: packages/engine renderer, tryb krokowy (testy e2e z freeze/step, ?reference)
- Opis: Weryfikator #1894 (22449df0): stepped-detail.test.ts sprawdza same funkcje streamCells i StreetProps.update; usunięcie przepisania w babylon-renderer.ts:503 albo przekazania this.stepped w map-city.ts:313-314 nie wywraca testu. Połączenie z loop.paused widać tylko po czasie e2e. Przy okazji: w ?reference stepped jest true (loop.paused), więc kadr referencyjny buduje detal w jednej klatce; opis commita mówi „bez zmian”. Obraz chroni prepare/cityWaiting, potwierdzenie migawką reference-m0 w CI.
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1722 collideTraffic zwraca jedno uderzenie na krok: drugi pojazd w tym samym kroku bez uszkodzeń
- Ważność: S4 · Zasięg: sim vehicle-system, ruch, rzadkie (dwa auta w jednym kroku)
- Opis: Weryfikator ADR-0130 E3: collideTraffic oddaje najmocniejsze uderzenie w kroku, więc przy jednoczesnym styku z dwoma autami ruchu drugie nie dostaje udziału energii ani zdarzenia. Do etapu z wieloma uderzeniami albo osobny glitch.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1725 Szczeliny chodnika po regule parkingów G-1667
- Ważność: S4 · Zasięg: lokalny: 3 komórek, 3 próbek skanu w chunkach krakowskie-1-0, niecala-1-2, podzamcze-0-2
- Opis: Nowe klucze skanu rodzaju sidewalk-gap po poprawce G-1667 (parking-plac nie jest zarodkiem krawężnika; goły teren spadł o ok. 513 m², nowe szczeliny ok. 24 m² łącznie). Przyjęte do bazy skanu decyzją użytkownika 20.12 (docs/decyzje.md, G-1667), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: sidewalk-gap krakowskie-1-0 221,-181; sidewalk-gap podzamcze-0-2 596,666; sidewalk-gap niecala-1-2 72,756

### G-1726 Uskoki chodnika po regule parkingów G-1667
- Ważność: S4 · Zasięg: lokalny: 4 komórek, 4 próbek skanu w chunkach chopina-1-0, niecala-1-0, podzamcze-0-2
- Opis: Nowe klucze skanu rodzaju sidewalk-step po poprawce G-1667 (parking-plac nie jest zarodkiem krawężnika; goły teren spadł o ok. 513 m², nowe szczeliny ok. 24 m² łącznie). Przyjęte do bazy skanu decyzją użytkownika 20.12 (docs/decyzje.md, G-1667), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: sidewalk-step podzamcze-0-2 591,655; sidewalk-step podzamcze-0-2 596,665; sidewalk-step niecala-1-0 -37,337; sidewalk-step chopina-1-0 -308,-189

### G-1727 Wypełnienie bruku na zieleni po regule parkingów G-1667
- Ważność: S4 · Zasięg: lokalny: 1 komórek, 1 próbek skanu w chunkach podzamcze-1-2
- Opis: Nowe klucze skanu rodzaju fill-on-green po poprawce G-1667 (parking-plac nie jest zarodkiem krawężnika; goły teren spadł o ok. 513 m², nowe szczeliny ok. 24 m² łącznie). Przyjęte do bazy skanu decyzją użytkownika 20.12 (docs/decyzje.md, G-1667), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: fill-on-green podzamcze-1-2 810,680

### G-1728 Migotanie wypełnienia przy krawężniku po regule parkingów G-1667
- Ważność: S4 · Zasięg: lokalny: 3 komórek, 3 próbek skanu w chunkach krakowskie-1-0, niecala-1-0, niecala-1-2
- Opis: Nowe klucze skanu rodzaju kerb-fill-flicker po poprawce G-1667 (parking-plac nie jest zarodkiem krawężnika; goły teren spadł o ok. 513 m², nowe szczeliny ok. 24 m² łącznie). Przyjęte do bazy skanu decyzją użytkownika 20.12 (docs/decyzje.md, G-1667), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: kerb-fill-flicker krakowskie-1-0 220,-190; kerb-fill-flicker niecala-1-0 -50,260; kerb-fill-flicker niecala-1-2 70,740

### G-1729 Trawnik na bruku po regule parkingów G-1667
- Ważność: S4 · Zasięg: lokalny: 4 komórek, 20 próbek skanu w chunkach chopina-1-1, nabrzeze-1-0, podzamcze-0-2, podzamcze-1-2
- Opis: Nowe klucze skanu rodzaju lawn-on-leafoff-paving po poprawce G-1667 (parking-plac nie jest zarodkiem krawężnika; goły teren spadł o ok. 513 m², nowe szczeliny ok. 24 m² łącznie). Przyjęte do bazy skanu decyzją użytkownika 20.12 (docs/decyzje.md, G-1667), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: lawn-on-leafoff-paving podzamcze-0-2 590,650; lawn-on-leafoff-paving podzamcze-1-2 810,700; lawn-on-leafoff-paving nabrzeze-1-0 2510,90; lawn-on-leafoff-paving chopina-1-1 -230,-20

### G-1730 Goły teren przy krawężniku po regule parkingów G-1667
- Ważność: S4 · Zasięg: lokalny: 32 komórek, 573 próbek skanu w chunkach chopina-0-0, chopina-0-1, chopina-1-0, chopina-1-1, krakowskie-1-0, krakowskie-2-1, nabrzeze-0-1, nabrzeze-1-0, niecala-0-0, niecala-0-2, niecala-1-0, niecala-1-1, niecala-1-2, podzamcze-0-1, podzamcze-1-2
- Opis: Nowe klucze skanu rodzaju kerb-gap-bare po poprawce G-1667 (parking-plac nie jest zarodkiem krawężnika; goły teren spadł o ok. 513 m², nowe szczeliny ok. 24 m² łącznie). Przyjęte do bazy skanu decyzją użytkownika 20.12 (docs/decyzje.md, G-1667), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: kerb-gap-bare krakowskie-1-0 230,-200; kerb-gap-bare krakowskie-1-0 220,-190; kerb-gap-bare krakowskie-2-1 260,60; kerb-gap-bare podzamcze-0-1 600,550; kerb-gap-bare podzamcze-1-2 800,700; kerb-gap-bare podzamcze-1-2 780,700; kerb-gap-bare podzamcze-1-2 810,700; kerb-gap-bare podzamcze-1-2 790,740; kerb-gap-bare podzamcze-1-2 830,770; kerb-gap-bare podzamcze-1-2 820,780; kerb-gap-bare nabrzeze-1-0 2510,70; kerb-gap-bare nabrzeze-1-0 2510,90; kerb-gap-bare nabrzeze-1-0 2520,90; kerb-gap-bare nabrzeze-1-0 2520,160; kerb-gap-bare nabrzeze-0-1 2300,470; kerb-gap-bare niecala-0-0 -70,280; kerb-gap-bare niecala-0-0 -60,280; kerb-gap-bare niecala-1-0 10,170; kerb-gap-bare niecala-1-0 90,190; kerb-gap-bare niecala-1-0 -40,200; kerb-gap-bare niecala-1-0 -20,210; kerb-gap-bare niecala-1-1 80,420; kerb-gap-bare niecala-1-1 90,450; kerb-gap-bare niecala-0-2 -200,600; kerb-gap-bare niecala-1-2 60,740; kerb-gap-bare niecala-1-2 70,740; kerb-gap-bare chopina-0-0 -500,-210; kerb-gap-bare chopina-1-0 -230,-40; kerb-gap-bare chopina-1-0 -230,-30; kerb-gap-bare chopina-0-1 -360,90; kerb-gap-bare chopina-1-1 -210,-10; kerb-gap-bare chopina-1-1 -230,-10

### G-1731 Szczeliny pasów terenu po regule parkingów G-1667
- Ważność: S4 · Zasięg: lokalny: 54 komórek, 78 próbek skanu w chunkach chopina-0-0, chopina-0-1, chopina-1-0, chopina-1-1, krakowskie-1-0, krakowskie-2-0, krakowskie-2-1, nabrzeze-0-1, nabrzeze-1-0, nabrzeze-1-1, niecala-0-0, niecala-0-2, niecala-1-0, niecala-1-1, niecala-1-2, podwale-0-0, podwale-0-1, podzamcze-0-2, podzamcze-1-2, podzamcze-2-2
- Opis: Nowe klucze skanu rodzaju ground-strip-gap po poprawce G-1667 (parking-plac nie jest zarodkiem krawężnika; goły teren spadł o ok. 513 m², nowe szczeliny ok. 24 m² łącznie). Przyjęte do bazy skanu decyzją użytkownika 20.12 (docs/decyzje.md, G-1667), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: ground-strip-gap krakowskie-1-0 230,-200; ground-strip-gap krakowskie-2-0 380,-30; ground-strip-gap krakowskie-2-1 340,60; ground-strip-gap krakowskie-2-1 340,70; ground-strip-gap krakowskie-2-1 340,80; ground-strip-gap krakowskie-2-1 290,110; ground-strip-gap podzamcze-0-2 600,650; ground-strip-gap podzamcze-0-2 610,660; ground-strip-gap podzamcze-0-2 600,660; ground-strip-gap podzamcze-1-2 750,710; ground-strip-gap podzamcze-1-2 780,760; ground-strip-gap podzamcze-1-2 830,770; ground-strip-gap podzamcze-1-2 830,780; ground-strip-gap podzamcze-2-2 930,770; ground-strip-gap nabrzeze-1-0 2510,70; ground-strip-gap nabrzeze-1-0 2510,140; ground-strip-gap nabrzeze-1-0 2520,160; ground-strip-gap nabrzeze-0-1 2300,460; ground-strip-gap nabrzeze-0-1 2310,460; ground-strip-gap nabrzeze-0-1 2310,470; ground-strip-gap nabrzeze-0-1 2300,470; ground-strip-gap nabrzeze-1-1 2660,300; ground-strip-gap nabrzeze-1-1 2670,300; ground-strip-gap podwale-0-0 910,-210; ground-strip-gap podwale-0-1 800,0; ground-strip-gap niecala-0-0 -60,260; ground-strip-gap niecala-0-0 -70,290; ground-strip-gap niecala-1-0 10,170; ground-strip-gap niecala-1-0 -20,210; ground-strip-gap niecala-1-0 -40,270; ground-strip-gap niecala-1-0 -40,280; ground-strip-gap niecala-1-0 -40,320; ground-strip-gap niecala-1-0 -40,330; ground-strip-gap niecala-1-1 80,420; ground-strip-gap niecala-1-1 80,430; ground-strip-gap niecala-0-2 -180,590; ground-strip-gap niecala-0-2 -180,600; ground-strip-gap niecala-0-2 -190,600; ground-strip-gap niecala-0-2 -200,610; ground-strip-gap niecala-0-2 -200,640; ground-strip-gap niecala-1-2 60,740; ground-strip-gap chopina-0-0 -500,-210; ground-strip-gap chopina-1-0 -310,-180; ground-strip-gap chopina-1-0 -340,-170; ground-strip-gap chopina-1-0 -310,-130; ground-strip-gap chopina-1-0 -210,-50; ground-strip-gap chopina-1-0 -230,-50; ground-strip-gap chopina-1-0 -230,-40; ground-strip-gap chopina-1-0 -210,-30; ground-strip-gap chopina-0-1 -360,70; ground-strip-gap chopina-0-1 -360,90; ground-strip-gap chopina-1-1 -230,-10; ground-strip-gap chopina-1-1 -310,70; ground-strip-gap chopina-1-1 -310,80

### G-1734 Szczeliny między wypełnieniami po regule dojazdów G-1724
- Ważność: S4 · Zasięg: lokalny: 2 miejsc, 2 próbek skanu w chunkach niecala-1-0, podwale-0-0
- Opis: Nowe klucze skanu rodzaju fill-gap po poprawce G-1724 (dojazdy service=driveway i alejki parking_aisle nie są zarodkiem krawężnika; większość do 7 m od osi dojazdu: wąskie paski asfaltu między dojazdem a wypełnieniem w miejscu dawnego pasa 5 m). Przyjęte do bazy skanu decyzją orkiestratora w trybie nocnym 20.12 (docs/decyzje.md, G-1724), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: fill-gap niecala-1-0 -44,264; fill-gap podwale-0-0 868,-173

### G-1735 Wypełnienie bruku na zieleni po regule dojazdów G-1724
- Ważność: S4 · Zasięg: lokalny: 1 miejsc, 1 próbek skanu w chunkach niecala-1-0
- Opis: Nowe klucze skanu rodzaju fill-on-green po poprawce G-1724 (dojazdy service=driveway i alejki parking_aisle nie są zarodkiem krawężnika; większość do 7 m od osi dojazdu: wąskie paski asfaltu między dojazdem a wypełnieniem w miejscu dawnego pasa 5 m). Przyjęte do bazy skanu decyzją orkiestratora w trybie nocnym 20.12 (docs/decyzje.md, G-1724), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: fill-on-green niecala-1-0 -50,300

### G-1736 Szczeliny pasów terenu po regule dojazdów G-1724
- Ważność: S4 · Zasięg: lokalny: 112 miejsc, 112 próbek skanu w chunkach chopina-0-0, chopina-0-1, chopina-1-1, krakowskie-0-0, krakowskie-1-0, krakowskie-2-0, krakowskie-2-1, nabrzeze-1-0, nabrzeze-1-1, niecala-0-0, niecala-0-2, niecala-1-0, niecala-1-1, niecala-1-2, podwale-0-0, podwale-0-1, podwale-1-0, podwale-1-1, podzamcze-0-1, podzamcze-0-2, podzamcze-1-2, podzamcze-2-1, podzamcze-2-2, stare-miasto-0-0, stare-miasto-1-0
- Opis: Nowe klucze skanu rodzaju ground-strip-gap po poprawce G-1724 (dojazdy service=driveway i alejki parking_aisle nie są zarodkiem krawężnika; większość do 7 m od osi dojazdu: wąskie paski asfaltu między dojazdem a wypełnieniem w miejscu dawnego pasa 5 m). Przyjęte do bazy skanu decyzją orkiestratora w trybie nocnym 20.12 (docs/decyzje.md, G-1724), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: ground-strip-gap krakowskie-0-0 -80,-230; ground-strip-gap krakowskie-0-0 -70,-220; ground-strip-gap krakowskie-0-0 -80,-220; ground-strip-gap krakowskie-1-0 20,-220; ground-strip-gap krakowskie-1-0 30,-220; ground-strip-gap krakowskie-1-0 20,-210; ground-strip-gap krakowskie-2-0 310,-260; ground-strip-gap krakowskie-2-0 420,-230; ground-strip-gap krakowskie-2-0 390,-220; ground-strip-gap krakowskie-2-0 400,-220; ground-strip-gap krakowskie-2-0 300,-30; ground-strip-gap krakowskie-2-1 290,20; ground-strip-gap krakowskie-2-1 270,80; ground-strip-gap stare-miasto-0-0 520,-230; ground-strip-gap stare-miasto-1-0 730,-230; ground-strip-gap stare-miasto-1-0 620,-130; ground-strip-gap stare-miasto-1-0 620,-120; ground-strip-gap podzamcze-0-1 570,480; ground-strip-gap podzamcze-0-1 690,520; ground-strip-gap podzamcze-0-1 590,540; ground-strip-gap podzamcze-0-1 680,550; ground-strip-gap podzamcze-2-1 970,430; ground-strip-gap podzamcze-0-2 590,610; ground-strip-gap podzamcze-0-2 620,620; ground-strip-gap podzamcze-0-2 570,630; ground-strip-gap podzamcze-0-2 560,630; ground-strip-gap podzamcze-0-2 560,640; ground-strip-gap podzamcze-0-2 530,640; ground-strip-gap podzamcze-0-2 520,650; ground-strip-gap podzamcze-0-2 550,650; ground-strip-gap podzamcze-0-2 540,650; ground-strip-gap podzamcze-0-2 540,660; ground-strip-gap podzamcze-0-2 620,700; ground-strip-gap podzamcze-0-2 620,730; ground-strip-gap podzamcze-1-2 740,650; ground-strip-gap podzamcze-1-2 750,650; ground-strip-gap podzamcze-1-2 820,680; ground-strip-gap podzamcze-1-2 870,680; ground-strip-gap podzamcze-1-2 900,690; ground-strip-gap podzamcze-1-2 820,720; ground-strip-gap podzamcze-1-2 900,730; ground-strip-gap podzamcze-1-2 740,750; ground-strip-gap podzamcze-1-2 810,760; ground-strip-gap podzamcze-1-2 770,770; ground-strip-gap podzamcze-1-2 810,770; ground-strip-gap podzamcze-1-2 760,770; ground-strip-gap podzamcze-2-2 970,580; ground-strip-gap podzamcze-2-2 960,580; ground-strip-gap podzamcze-2-2 930,580; ground-strip-gap nabrzeze-1-0 2550,100; ground-strip-gap nabrzeze-1-1 2670,290; ground-strip-gap nabrzeze-1-1 2660,310; ground-strip-gap nabrzeze-1-1 2640,310; ground-strip-gap nabrzeze-1-1 2650,310; ground-strip-gap nabrzeze-1-1 2660,320; ground-strip-gap nabrzeze-1-1 2670,320; ground-strip-gap nabrzeze-1-1 2680,330; ground-strip-gap nabrzeze-1-1 2670,330; ground-strip-gap nabrzeze-1-1 2690,340; ground-strip-gap podwale-0-0 890,-110; ground-strip-gap podwale-0-0 890,-100; ground-strip-gap podwale-0-0 880,-100; ground-strip-gap podwale-0-0 870,-100; ground-strip-gap podwale-1-0 960,-160; ground-strip-gap podwale-0-1 850,20; ground-strip-gap podwale-0-1 790,110; ground-strip-gap podwale-1-1 1070,80; ground-strip-gap niecala-0-0 -70,210; ground-strip-gap niecala-0-0 -70,220; ground-strip-gap niecala-0-0 -60,220; ground-strip-gap niecala-0-0 -170,220; ground-strip-gap niecala-0-0 -180,220; ground-strip-gap niecala-0-0 -170,230; ground-strip-gap niecala-0-0 -70,230; ground-strip-gap niecala-0-0 -180,300; ground-strip-gap niecala-1-0 -40,220; ground-strip-gap niecala-1-0 80,250; ground-strip-gap niecala-1-0 -50,300; ground-strip-gap niecala-1-0 -40,300; ground-strip-gap niecala-1-0 20,340; ground-strip-gap niecala-1-0 30,350; ground-strip-gap niecala-1-0 40,360; ground-strip-gap niecala-1-1 70,430; ground-strip-gap niecala-0-2 -60,720; ground-strip-gap niecala-1-2 80,650; ground-strip-gap niecala-1-2 70,650; ground-strip-gap niecala-1-2 0,730; ground-strip-gap niecala-1-2 10,730; ground-strip-gap chopina-0-0 -440,-210; ground-strip-gap chopina-0-0 -430,-200; ground-strip-gap chopina-0-0 -500,-180; ground-strip-gap chopina-0-0 -400,-180; ground-strip-gap chopina-0-0 -470,-150; ground-strip-gap chopina-0-0 -440,-140; ground-strip-gap chopina-0-0 -480,-110; ground-strip-gap chopina-0-0 -470,-110; ground-strip-gap chopina-0-0 -400,-30; ground-strip-gap chopina-0-1 -390,70; ground-strip-gap chopina-0-1 -400,70; ground-strip-gap chopina-1-1 -260,-20; ground-strip-gap chopina-1-1 -240,-20; ground-strip-gap chopina-1-1 -260,-10; ground-strip-gap chopina-1-1 -250,-10; ground-strip-gap chopina-1-1 -260,0; ground-strip-gap chopina-1-1 -210,10; ground-strip-gap chopina-1-1 -250,10; ground-strip-gap chopina-1-1 -260,20; ground-strip-gap chopina-1-1 -260,30; ground-strip-gap chopina-1-1 -260,40; ground-strip-gap chopina-1-1 -220,40; ground-strip-gap chopina-1-1 -260,50; ground-strip-gap chopina-1-1 -300,100

### G-1737 Migotanie wypełnienia przy krawężniku po regule dojazdów G-1724
- Ważność: S4 · Zasięg: lokalny: 5 miejsc, 5 próbek skanu w chunkach nabrzeze-1-1, podwale-0-0, podzamcze-0-2
- Opis: Nowe klucze skanu rodzaju kerb-fill-flicker po poprawce G-1724 (dojazdy service=driveway i alejki parking_aisle nie są zarodkiem krawężnika; większość do 7 m od osi dojazdu: wąskie paski asfaltu między dojazdem a wypełnieniem w miejscu dawnego pasa 5 m). Przyjęte do bazy skanu decyzją orkiestratora w trybie nocnym 20.12 (docs/decyzje.md, G-1724), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: kerb-fill-flicker podzamcze-0-2 700,580; kerb-fill-flicker nabrzeze-1-1 2690,330; kerb-fill-flicker nabrzeze-1-1 2670,320; kerb-fill-flicker nabrzeze-1-1 2660,320; kerb-fill-flicker podwale-0-0 910,-110
- 20.12 kurator: przy targu w1561106064 migotanie bierze się z 44 komórek trawy (11 m²) na zielonych dachach straganów (klasa cover green); pod straganami w rzeczywistości utwardzenie.

### G-1738 Goły pasek asfaltu przy dojeździe po regule dojazdów G-1724
- Ważność: S4 · Zasięg: lokalny: 83 miejsc, 83 próbek skanu w chunkach chopina-0-0, chopina-0-1, chopina-1-0, chopina-1-1, krakowskie-0-0, krakowskie-1-1, krakowskie-2-0, krakowskie-2-1, nabrzeze-1-1, niecala-0-0, niecala-0-2, niecala-1-0, niecala-1-2, podwale-0-0, podwale-1-0, podzamcze-0-1, podzamcze-0-2, podzamcze-1-2, podzamcze-2-2, stare-miasto-0-0, stare-miasto-1-0
- Opis: Nowe klucze skanu rodzaju kerb-gap-bare po poprawce G-1724 (dojazdy service=driveway i alejki parking_aisle nie są zarodkiem krawężnika; większość do 7 m od osi dojazdu: wąskie paski asfaltu między dojazdem a wypełnieniem w miejscu dawnego pasa 5 m). Przyjęte do bazy skanu decyzją orkiestratora w trybie nocnym 20.12 (docs/decyzje.md, G-1724), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: kerb-gap-bare krakowskie-0-0 -70,-220; kerb-gap-bare krakowskie-2-0 260,-260; kerb-gap-bare krakowskie-2-0 420,-230; kerb-gap-bare krakowskie-2-0 430,-230; kerb-gap-bare krakowskie-2-0 430,-220; kerb-gap-bare krakowskie-2-0 390,-220; kerb-gap-bare krakowskie-2-0 400,-220; kerb-gap-bare krakowskie-2-0 400,-210; kerb-gap-bare krakowskie-1-1 130,120; kerb-gap-bare krakowskie-2-1 280,80; kerb-gap-bare stare-miasto-0-0 480,-180; kerb-gap-bare stare-miasto-0-0 480,-170; kerb-gap-bare stare-miasto-1-0 620,-120; kerb-gap-bare stare-miasto-1-0 620,-110; kerb-gap-bare podzamcze-0-1 550,420; kerb-gap-bare podzamcze-0-1 580,440; kerb-gap-bare podzamcze-0-1 580,450; kerb-gap-bare podzamcze-0-1 560,450; kerb-gap-bare podzamcze-0-1 690,520; kerb-gap-bare podzamcze-0-1 680,530; kerb-gap-bare podzamcze-0-2 600,590; kerb-gap-bare podzamcze-0-2 520,650; kerb-gap-bare podzamcze-0-2 610,670; kerb-gap-bare podzamcze-0-2 630,730; kerb-gap-bare podzamcze-0-2 630,740; kerb-gap-bare podzamcze-1-2 820,680; kerb-gap-bare podzamcze-1-2 760,770; kerb-gap-bare podzamcze-1-2 770,770; kerb-gap-bare podzamcze-1-2 810,770; kerb-gap-bare podzamcze-2-2 940,580; kerb-gap-bare nabrzeze-1-1 2670,290; kerb-gap-bare nabrzeze-1-1 2660,290; kerb-gap-bare nabrzeze-1-1 2660,300; kerb-gap-bare nabrzeze-1-1 2660,310; kerb-gap-bare nabrzeze-1-1 2650,310; kerb-gap-bare nabrzeze-1-1 2670,320; kerb-gap-bare nabrzeze-1-1 2660,320; kerb-gap-bare nabrzeze-1-1 2680,330; kerb-gap-bare podwale-0-0 820,-130; kerb-gap-bare podwale-0-0 870,-100; kerb-gap-bare podwale-0-0 860,-100; kerb-gap-bare podwale-1-0 960,-160; kerb-gap-bare niecala-0-0 -60,220; kerb-gap-bare niecala-0-0 -170,220; kerb-gap-bare niecala-0-0 -70,230; kerb-gap-bare niecala-0-0 -180,300; kerb-gap-bare niecala-0-0 -190,300; kerb-gap-bare niecala-1-0 -30,160; kerb-gap-bare niecala-1-0 -40,170; kerb-gap-bare niecala-1-0 -50,170; kerb-gap-bare niecala-1-0 -30,200; kerb-gap-bare niecala-1-0 -20,220; kerb-gap-bare niecala-1-0 -40,220; kerb-gap-bare niecala-1-0 -50,250; kerb-gap-bare niecala-1-0 -50,260; kerb-gap-bare niecala-1-0 -20,290; kerb-gap-bare niecala-1-0 -50,300; kerb-gap-bare niecala-1-0 -40,300; kerb-gap-bare niecala-1-0 -50,310; kerb-gap-bare niecala-1-0 30,350; kerb-gap-bare niecala-1-0 40,350; kerb-gap-bare niecala-0-2 -60,720; kerb-gap-bare niecala-1-2 10,730; kerb-gap-bare chopina-0-0 -440,-210; kerb-gap-bare chopina-0-0 -410,-190; kerb-gap-bare chopina-0-0 -440,-140; kerb-gap-bare chopina-0-0 -470,-140; kerb-gap-bare chopina-0-0 -470,-130; kerb-gap-bare chopina-0-0 -420,-120; kerb-gap-bare chopina-0-0 -470,-110; kerb-gap-bare chopina-0-0 -400,-40; kerb-gap-bare chopina-0-0 -400,-30; kerb-gap-bare chopina-1-0 -320,-120; kerb-gap-bare chopina-1-0 -220,-30; kerb-gap-bare chopina-0-1 -400,70; kerb-gap-bare chopina-0-1 -500,70; kerb-gap-bare chopina-0-1 -490,70; kerb-gap-bare chopina-1-1 -260,-20; kerb-gap-bare chopina-1-1 -260,-10; kerb-gap-bare chopina-1-1 -210,10; kerb-gap-bare chopina-1-1 -220,10; kerb-gap-bare chopina-1-1 -260,10; kerb-gap-bare chopina-1-1 -260,30

### G-1739 Trawnik na bruku po regule dojazdów G-1724
- Ważność: S4 · Zasięg: lokalny: 7 miejsc, 7 próbek skanu w chunkach krakowskie-2-0, niecala-1-0, podwale-0-0, podzamcze-0-2, podzamcze-1-2
- Opis: Nowe klucze skanu rodzaju lawn-on-leafoff-paving po poprawce G-1724 (dojazdy service=driveway i alejki parking_aisle nie są zarodkiem krawężnika; większość do 7 m od osi dojazdu: wąskie paski asfaltu między dojazdem a wypełnieniem w miejscu dawnego pasa 5 m). Przyjęte do bazy skanu decyzją orkiestratora w trybie nocnym 20.12 (docs/decyzje.md, G-1724), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: lawn-on-leafoff-paving krakowskie-2-0 260,-270; lawn-on-leafoff-paving podzamcze-0-2 590,610; lawn-on-leafoff-paving podzamcze-0-2 560,630; lawn-on-leafoff-paving podzamcze-0-2 630,730; lawn-on-leafoff-paving podzamcze-1-2 870,680; lawn-on-leafoff-paving podwale-0-0 910,-110; lawn-on-leafoff-paving niecala-1-0 -50,260

### G-1740 Szczeliny chodnika po regule dojazdów G-1724
- Ważność: S4 · Zasięg: lokalny: 8 miejsc, 8 próbek skanu w chunkach krakowskie-0-0, krakowskie-1-0, krakowskie-2-0, podzamcze-0-1, podzamcze-0-2, stare-miasto-0-0
- Opis: Nowe klucze skanu rodzaju sidewalk-gap po poprawce G-1724 (dojazdy service=driveway i alejki parking_aisle nie są zarodkiem krawężnika; większość do 7 m od osi dojazdu: wąskie paski asfaltu między dojazdem a wypełnieniem w miejscu dawnego pasa 5 m). Przyjęte do bazy skanu decyzją orkiestratora w trybie nocnym 20.12 (docs/decyzje.md, G-1724), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: sidewalk-gap krakowskie-1-0 28,-200; sidewalk-gap krakowskie-0-0 -80,-213; sidewalk-gap krakowskie-2-0 386,-217; sidewalk-gap stare-miasto-0-0 533,-206; sidewalk-gap stare-miasto-0-0 475,-173; sidewalk-gap podzamcze-0-1 539,430; sidewalk-gap podzamcze-0-1 686,565; sidewalk-gap podzamcze-0-2 612,612

### G-1741 Uskoki chodnika po regule dojazdów G-1724
- Ważność: S4 · Zasięg: lokalny: 7 miejsc, 8 próbek skanu w chunkach chopina-0-1, krakowskie-2-0, niecala-1-2, podzamcze-0-1, podzamcze-0-2
- Opis: Nowe klucze skanu rodzaju sidewalk-step po poprawce G-1724 (dojazdy service=driveway i alejki parking_aisle nie są zarodkiem krawężnika; większość do 7 m od osi dojazdu: wąskie paski asfaltu między dojazdem a wypełnieniem w miejscu dawnego pasa 5 m). Przyjęte do bazy skanu decyzją orkiestratora w trybie nocnym 20.12 (docs/decyzje.md, G-1724), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: sidewalk-step krakowskie-2-0 386,-217; sidewalk-step podzamcze-0-1 573,475; sidewalk-step podzamcze-0-2 602,679; sidewalk-step podzamcze-0-2 619,731; sidewalk-step niecala-1-2 82,757; sidewalk-step chopina-0-1 -380,83; sidewalk-step podzamcze-0-1 539,431

### G-1742 Skok szerokości chodnika po regule dojazdów G-1724
- Ważność: S4 · Zasięg: lokalny: 1 miejsc, 1 próbek skanu w chunkach stare-miasto-0-0
- Opis: Nowe klucze skanu rodzaju sidewalk-width-jump po poprawce G-1724 (dojazdy service=driveway i alejki parking_aisle nie są zarodkiem krawężnika; większość do 7 m od osi dojazdu: wąskie paski asfaltu między dojazdem a wypełnieniem w miejscu dawnego pasa 5 m). Przyjęte do bazy skanu decyzją orkiestratora w trybie nocnym 20.12 (docs/decyzje.md, G-1724), do naprawy osobno.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: sidewalk-width-jump stare-miasto-0-0 474,-172

### G-1745 wreckInWay liczy położenie wraku po prostej, na łuku myli pasy
- Ważność: S4 · Zasięg: sim traffic-wrecks.ts (ADR-0130 E4), łuki ulic
- Opis: Weryfikator ADR-0130 E4: na łuku wrak z sąsiedniego pasa może chwilowo przyhamować auto, a wrak z własnego pasa przez chwilę nie wyznacza allowed. Niesprawdzone sondą.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1746 Wrak na skrzyżowaniu blokuje ruch poprzeczny do zniknięcia
- Ważność: S4 · Zasięg: sim ruch, skrzyżowania (ADR-0130 E4)
- Opis: Weryfikator ADR-0130 E4: wrak na skrzyżowaniu idzie regułą „bliższy jedzie pierwszy”, więc auta z kierunku poprzecznego mogą stać, dopóki wrak nie zniknie poza wzrokiem graczki.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1747 Klinika na starcie rysuje całe miasto, także w pauzie
- Ważność: S3 · Zasięg: packages/engine renderer, wnętrza (pobudka w klinice 321,3; −65), menu pauzy; słabsze urządzenia i e2e
- Opis: Agent G-1723: na miejscu pobudki w klinice renderer rysuje ok. 10,9 mln aktywnych trójkątów w 179 wywołaniach (skyline, map-far, teren widoczne z wnętrza); w SwiftShaderze 0,6–0,8 s na klatkę. FixedStepLoop.render jest wołane także w pauzie, więc menu pauzy też płaci pełny render. Do wyboru: odcinanie świata zewnętrznego we wnętrzach albo pomijanie renderu 3D, gdy menu pauzy zasłania ekran (albo oba).
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-1748 Plama reflektorów auta za kamerą ma twardą, pociętą krawędź
- Ważność: S4 · Zasięg: packages/engine renderer (ADR-0134 E1), noc, auta blisko kamery
- Opis: Migawka noc-reflektory z #1894 (r3): punktowe światło auta najbliższego kamerze (6 m przed nim, zasięg 9 m), które stoi za kamerą, kładzie na jezdni twardo obrysowany krąg i podłużny owal; cieniowanie toon tnie je na pasma, a źródła nie widać w kadrze. Do oceny: miękki brzeg plamy (zanik zasięgu przed progiem toon) albo pomijanie plamy auta poza kadrem.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-1751 Radiowozy i auta bez graczki uszkadzają zaparkowane auta
- Ważność: S4 · Zasięg: sim, vehicle-system (ADR-0130 E5, decyzja przy etapie 6)
- Opis: Weryfikator ADR-0130 E5: skan zaparkowanych w vehicle-system.ts:397 działa dla każdego auta z fizyką (radiowóz, auto bez graczki), a komentarz w context.ts:209 mówi o uderzeniu graczki. Rozstrzygnąć przy etapie 6 (czyny): czy uszkodzenie od radiowozu ma być, i czy jest czynem; potem poprawić komentarz albo zawęzić.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1752 Import południa Krakowskiego: najdroższa droga patrolu do rewiru 389 s przy limicie 300 s
- Ważność: S3 · Zasięg: sim (police-over-tiles), dzielnica narutowicza (gałąź lublin-poludnie-krakowskiego)
- Opis: Po surowym imporcie narutowicza-0..2-0 (ed741e2f) packages/sim/test/police-over-tiles.test.ts (dearest way … under the way back's cut) daje 389 s przy limicie 300,25 s: nowa sieć ulic wydłuża drogę powrotu patrolu. Do naprawy przed scaleniem importu.
- Status: odłożone (20.12, decyzja użytkownika: rozrost Lublina wstrzymany na rzecz ADR-ów); stan na gałęzi origin/lublin-wschod @ 390aa46e; wcześniej: zablokowane (20.12): wariant V4 (auta w strefach zamieszkania) sprowadza pod limit tylko rewir 6; zgodnie z decyzją użytkownika następny krok to rozszerzenie mapy na wschód od x=460 w pasie z -520..-270; wcześniej: w naprawie; wcześniej: w naprawie (20.12, decyzja użytkownika: auta w strefach zamieszkania i na Królewskiej, wariant V4); wcześniej: zgłoszone
- Pakiet właściciela: sim
- 20.12 fixer: brak błędu importu; 4 rewiry ponad limit: 13 Mościckiego 389,4 s (z Al. Unii Lubelskiej przez korytarz 3 Maja), 1 Kapucyńska 385,9 s (na main 63,8 s jako ślepa wyspa G-1471, teraz połączony), 0 Bajkowskiego 350,2 s (main 281,1), 6 Szewska 314,2 s (main 246,2). Południe ma jeden wjazd (korytarz 3 Maja/Kołłątaja/Zesłańców), na wschód sieć urywa się na x=460 (Bernardyńska, Kozia living_street). Warianty: V1 skręty Okopowa×Zesłańców (13 → ok. 379 s, nie wystarcza), V3 zawracanie na x=460 (0 i 6 pod limit, 1 i 13 nie), V4 auta na living_street/Królewskiej, V5 siatka x>460, V6 WAY_BACK ≥1558 m (ok. 1870 m z zapasem), V7 inna miara. Czeka na decyzję użytkownika (limity zostają, decyzja 17.12).
- 20.12 V4 na gałęzi fix/g1752-living-street (worktree agent-a70799a29386d3903, 0e102d27..748aa963, wstrzymana): rewiry import/import+V4: 13 Mościckiego 389,4/363,0; 1 Kapucyńska 385,9/385,6; 0 Bajkowskiego 350,2/413,4; 6 Szewska 314,2/294,7 (limit 300,25). Na samym main V4 łamie police-over-tiles 2/16 (rewir Bajkowskiego 281,1→374,2 s przez ślepą Wróblewskiego). Uwagi z gałęzi: Zamkowa 3,1 m przy płocie w73811517 (pas przecina płot); props-lit-spot.ts kopiuje regułę pasa Starego Miasta z sim; test dearest way sprawdza tylko węzły grafu. Raport $S/g1752-raport.md.
- 20.12: krok 2 (wschód, 2 komórki x 460..760, gałąź lublin-wschod d6e1c020) bez drugiego wyjazdu; rewir na Wyszyńskiego 478,9 s, police-over-tiles 2/16. Wybór nocny: strefy zamieszkania + Wyszyńskiego razem z komórkami (decyzje.md). Dług skanu nowych komórek (+292 kluczy) do rejestru przy PR-ze importu.
- 20.12: krok 2a (strefy zamieszkania + Wyszyńskiego, lublin-wschod 736576e8) bez skutku: Bajkowskiego 413,8→nie rewir, Kapucyńska 385,6, Szewska 295,0, Kościuszki 345,7, Żmigród 434,5; police-over-tiles 2/16. Węzeł Królewska × Podwale ślepy (G-1812). Dalej krok (b): G-1807, potem komórki do Zamojskiej. Do przeglądu przed PR-em: usunięty test pojazdu w pierścieniu (pierścień zniknął) i nowe liczby w sections.test i living-streets.
- 20.12: G-1812 nie jest przyczyną (szew nie przerywa ruchu). Gromada Królewska–Lubartowska–Bajkowskiego–Wyszyńskiego–Misjonarska bez wyjazdu: zachodni koniec Królewskiej (443;-94,5) ślepy, Lubartowska deptak (T-324), Wyszyńskiego kończy się na brzegu z=-470. Dalej krok (b) etapami: G-1807, potem komórki do Zamojskiej.
- 20.12, krok b (komórki zamojska-0-0..1-1 i unii-0-0, szew Bernardyńskiej przesunięty na z -450, graf patroli bez zawracania e70ee983): rewiry po imporcie Kapucyńska 377,2 s, Kościuszki 391,4, Szewska 426,4, Plac Zamkowy 275,3, Stolarska 268,8 przy limicie 300,25; police-over-tiles 2/16 pada. Gromada ma wyjazd (sonda reach), ale nowe połączenia dały dalekim węzłom (Al. Unii, Kąpielowa, Al. Tysiąclecia) długie drogi powrotu. Sondy pojedynczych łączników: Al. Unii na północ 645 s, Podwale dla aut 768 s, przejazd z Kąpielowej −2 s; żaden nie wystarcza. Dalej potrzebna decyzja o limicie albo zasięgu rewiru (rewir Al. Unii ma 1,1 km). Bramki 7/7 zielone na gałęzi, złoty hash bez zmian; skan +1926 kluczy (1903 w siatce). Czerwone poza bramkami: traffic-junctions, lane-planner, tile-registry-parked, tile-registry-scenes. Przed PR: przegląd kuratora, e2e, grid:verify.
- 31.12, decyzja użytkownika: po wznowieniu rozrostu mapy skrócić rewiry patroli, limit 300,25 s zostaje.

### G-1753 Narutowicza: luki i goły teren w nawierzchni po surowym imporcie
- Ważność: S4 · Zasięg: dzielnica narutowicza (x −200..460, z −520..−270)
- Opis: Surowy import południa Krakowskiego (dzielnica narutowicza, gałąź lublin-poludnie-krakowskiego, przegląd kuratora 20.12 PRZYJĘTE Z UWAGAMI). dług generatora tej samej gęstości co w Chopinie i Niecałej (ground-strip-gap 194, kerb-gap-bare 96, landuse-bare 95, bare-on-cover 66 i inne).
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: kerb-jag narutowicza-2-0 300,-340; kerb-jag narutowicza-0-0 -80,-410; kerb-jag narutowicza-0-0 -80,-400; kerb-jag narutowicza-0-0 -100,-420; kerb-jag narutowicza-0-0 -110,-390; kerb-jag narutowicza-2-0 410,-290; kerb-jag narutowicza-2-0 310,-340; landuse-bare narutowicza-0-0 -60,-520; landuse-bare narutowicza-0-0 -50,-520; landuse-bare narutowicza-0-0 -40,-520; landuse-bare narutowicza-0-0 -10,-520; landuse-bare narutowicza-0-0 -70,-520; landuse-bare narutowicza-0-0 -70,-510; landuse-bare narutowicza-0-0 -10,-510; landuse-bare narutowicza-0-0 -60,-510; landuse-bare narutowicza-0-0 -20,-510; landuse-bare narutowicza-0-0 -60,-500; landuse-bare narutowicza-0-0 -20,-500; landuse-bare narutowicza-0-0 -30,-500; landuse-bare narutowicza-0-0 -50,-500; landuse-bare narutowicza-0-0 -60,-490; landuse-bare narutowicza-0-0 -50,-490; landuse-bare narutowicza-0-0 -30,-490; landuse-bare narutowicza-0-0 -40,-490; landuse-bare narutowicza-0-0 -160,-400; landuse-bare narutowicza-0-0 -170,-400; landuse-bare narutowicza-0-0 -180,-400; landuse-bare narutowicza-0-0 -190,-390; landuse-bare narutowicza-0-0 -180,-390; landuse-bare narutowicza-0-0 -170,-390; landuse-bare narutowicza-0-0 -160,-390; landuse-bare narutowicza-0-0 -150,-390; landuse-bare narutowicza-0-0 -160,-380; landuse-bare narutowicza-0-0 -150,-380; landuse-bare narutowicza-0-0 -170,-360; landuse-bare narutowicza-0-0 -190,-350; landuse-bare narutowicza-0-0 -150,-350; landuse-bare narutowicza-0-0 -200,-350; landuse-bare narutowicza-0-0 -200,-340; landuse-bare narutowicza-0-0 -130,-340; landuse-bare narutowicza-0-0 -130,-330; landuse-bare narutowicza-0-0 -140,-330; landuse-bare narutowicza-0-0 -200,-330; landuse-bare narutowicza-0-0 -130,-320; landuse-bare narutowicza-0-0 -140,-320; landuse-bare narutowicza-1-0 190,-320; landuse-bare narutowicza-0-0 -150,-320; landuse-bare narutowicza-0-0 -150,-310; landuse-bare narutowicza-0-0 -140,-310; landuse-bare narutowicza-0-0 -130,-310; landuse-bare narutowicza-1-0 180,-310; landuse-bare narutowicza-0-0 -190,-310; landuse-bare narutowicza-1-0 170,-310; landuse-bare narutowicza-0-0 -180,-310; landuse-bare narutowicza-0-0 -120,-310; landuse-bare narutowicza-1-0 150,-310; landuse-bare narutowicza-1-0 160,-310; landuse-bare narutowicza-1-0 230,-310; landuse-bare narutowicza-2-0 240,-310; landuse-bare narutowicza-0-0 -130,-300; landuse-bare narutowicza-1-0 160,-300; landuse-bare narutowicza-1-0 230,-300; landuse-bare narutowicza-2-0 240,-300; landuse-bare narutowicza-2-0 450,-300; landuse-bare narutowicza-0-0 -120,-300; landuse-bare narutowicza-0-0 -190,-300; landuse-bare narutowicza-0-0 -180,-300; landuse-bare narutowicza-1-0 140,-300; landuse-bare narutowicza-1-0 150,-300; landuse-bare narutowicza-1-0 220,-300; landuse-bare narutowicza-2-0 440,-300; landuse-bare narutowicza-0-0 -170,-300; landuse-bare narutowicza-0-0 -200,-300; landuse-bare narutowicza-1-0 150,-290; landuse-bare narutowicza-1-0 230,-290; landuse-bare narutowicza-2-0 240,-290; landuse-bare narutowicza-1-0 140,-290; landuse-bare narutowicza-2-0 440,-290; landuse-bare narutowicza-0-0 -200,-290; landuse-bare narutowicza-0-0 -120,-290; landuse-bare narutowicza-0-0 -160,-290; landuse-bare narutowicza-0-0 -180,-290; landuse-bare narutowicza-0-0 -140,-290; landuse-bare narutowicza-0-0 -130,-290; landuse-bare narutowicza-1-0 220,-290; landuse-bare narutowicza-0-0 -150,-290; landuse-bare narutowicza-1-0 210,-290; landuse-bare narutowicza-2-0 250,-290; landuse-bare narutowicza-0-0 -150,-280; landuse-bare narutowicza-1-0 150,-280; landuse-bare narutowicza-1-0 220,-280; landuse-bare narutowicza-2-0 240,-280; landuse-bare narutowicza-2-0 250,-280; landuse-bare narutowicza-0-0 -140,-280; landuse-bare narutowicza-0-0 -160,-280; landuse-bare narutowicza-1-0 230,-280; landuse-bare narutowicza-0-0 -120,-280; landuse-bare narutowicza-2-0 450,-280; landuse-bare narutowicza-1-0 160,-280; landuse-bare narutowicza-0-0 -200,-280; landuse-bare narutowicza-0-0 -190,-280; landuse-bare narutowicza-2-0 430,-280; bare-on-cover narutowicza-0-0 -60,-520; bare-on-cover narutowicza-0-0 -50,-520; bare-on-cover narutowicza-0-0 -10,-520; bare-on-cover narutowicza-0-0 -40,-520; bare-on-cover narutowicza-0-0 -60,-500; bare-on-cover narutowicza-0-0 -60,-490; bare-on-cover narutowicza-0-0 -50,-490; bare-on-cover narutowicza-0-0 -40,-490; bare-on-cover narutowicza-0-0 -160,-400; bare-on-cover narutowicza-0-0 -170,-400; bare-on-cover narutowicza-0-0 -180,-400; bare-on-cover narutowicza-0-0 -170,-390; bare-on-cover narutowicza-0-0 -180,-390; bare-on-cover narutowicza-0-0 -190,-390; bare-on-cover narutowicza-0-0 -170,-360; bare-on-cover narutowicza-0-0 -190,-350; bare-on-cover narutowicza-0-0 -150,-350; bare-on-cover narutowicza-0-0 -200,-350; bare-on-cover narutowicza-0-0 -200,-340; bare-on-cover narutowicza-0-0 -130,-340; bare-on-cover narutowicza-0-0 -130,-330; bare-on-cover narutowicza-0-0 -140,-330; bare-on-cover narutowicza-0-0 -200,-330; bare-on-cover narutowicza-0-0 -130,-320; bare-on-cover narutowicza-0-0 -140,-320; bare-on-cover narutowicza-1-0 190,-320; bare-on-cover narutowicza-0-0 -150,-320; bare-on-cover narutowicza-1-0 180,-310; bare-on-cover narutowicza-0-0 -130,-310; bare-on-cover narutowicza-0-0 -190,-310; bare-on-cover narutowicza-1-0 170,-310; bare-on-cover narutowicza-0-0 -180,-310; bare-on-cover narutowicza-0-0 -120,-310; bare-on-cover narutowicza-2-0 240,-310; bare-on-cover narutowicza-1-0 230,-310; bare-on-cover narutowicza-0-0 -130,-300; bare-on-cover narutowicza-1-0 230,-300; bare-on-cover narutowicza-2-0 240,-300; bare-on-cover narutowicza-0-0 -120,-300; bare-on-cover narutowicza-2-0 450,-300; bare-on-cover narutowicza-0-0 -190,-300; bare-on-cover narutowicza-0-0 -180,-300; bare-on-cover narutowicza-1-0 220,-300; bare-on-cover narutowicza-1-0 140,-300; bare-on-cover narutowicza-1-0 150,-300; bare-on-cover narutowicza-0-0 -170,-300; bare-on-cover narutowicza-0-0 -200,-300; bare-on-cover narutowicza-1-0 150,-290; bare-on-cover narutowicza-2-0 240,-290; bare-on-cover narutowicza-1-0 140,-290; bare-on-cover narutowicza-1-0 230,-290; bare-on-cover narutowicza-0-0 -200,-290; bare-on-cover narutowicza-0-0 -120,-290; bare-on-cover narutowicza-0-0 -180,-290; bare-on-cover narutowicza-0-0 -130,-290; bare-on-cover narutowicza-1-0 220,-290; bare-on-cover narutowicza-1-0 210,-290; bare-on-cover narutowicza-2-0 250,-290; bare-on-cover narutowicza-2-0 250,-280; bare-on-cover narutowicza-0-0 -150,-280; bare-on-cover narutowicza-0-0 -160,-280; bare-on-cover narutowicza-0-0 -120,-280; bare-on-cover narutowicza-2-0 450,-280; bare-on-cover narutowicza-0-0 -140,-280; bare-on-cover narutowicza-0-0 -190,-280; bare-on-cover narutowicza-2-0 430,-280; fill-on-green narutowicza-1-0 100,-350; fill-on-green narutowicza-1-0 120,-520; fill-on-green narutowicza-1-0 130,-510; fill-on-green narutowicza-1-0 160,-500; fill-on-green narutowicza-2-0 280,-360; kerb-fill-flicker narutowicza-0-0 -190,-390; kerb-fill-flicker narutowicza-0-0 -180,-460; kerb-fill-flicker narutowicza-0-0 0,-520; kerb-fill-flicker narutowicza-0-0 -10,-520; kerb-fill-flicker narutowicza-0-0 -10,-510; kerb-fill-flicker narutowicza-2-0 430,-440; lawn-on-leafoff-paving narutowicza-0-0 -180,-520; lawn-on-leafoff-paving narutowicza-0-0 -50,-520; lawn-on-leafoff-paving narutowicza-0-0 -10,-520; lawn-on-leafoff-paving narutowicza-0-0 -70,-470; lawn-on-leafoff-paving narutowicza-0-0 -120,-290; lawn-on-leafoff-paving narutowicza-1-0 20,-420; lawn-on-leafoff-paving narutowicza-1-0 30,-420; lawn-on-leafoff-paving narutowicza-1-0 30,-440; lawn-on-leafoff-paving narutowicza-1-0 160,-310; lawn-on-leafoff-paving narutowicza-1-0 180,-500; lawn-on-leafoff-paving narutowicza-2-0 280,-430; lawn-on-leafoff-paving narutowicza-2-0 280,-440; lawn-on-leafoff-paving narutowicza-2-0 420,-410; lawn-on-leafoff-paving narutowicza-2-0 290,-300; kerb-gap-bare narutowicza-0-0 -170,-500; kerb-gap-bare narutowicza-0-0 -160,-500; kerb-gap-bare narutowicza-0-0 -20,-490; kerb-gap-bare narutowicza-0-0 -50,-490; kerb-gap-bare narutowicza-0-0 -60,-490; kerb-gap-bare narutowicza-0-0 -40,-490; kerb-gap-bare narutowicza-0-0 -50,-480; kerb-gap-bare narutowicza-0-0 -40,-480; kerb-gap-bare narutowicza-0-0 -80,-480; kerb-gap-bare narutowicza-0-0 -60,-480; kerb-gap-bare narutowicza-0-0 -60,-470; kerb-gap-bare narutowicza-0-0 10,-470; kerb-gap-bare narutowicza-0-0 -130,-470; kerb-gap-bare narutowicza-0-0 -50,-470; kerb-gap-bare narutowicza-0-0 -120,-470; kerb-gap-bare narutowicza-0-0 -140,-470; kerb-gap-bare narutowicza-0-0 -50,-460; kerb-gap-bare narutowicza-0-0 -130,-450; kerb-gap-bare narutowicza-0-0 -10,-450; kerb-gap-bare narutowicza-0-0 -20,-440; kerb-gap-bare narutowicza-0-0 -10,-440; kerb-gap-bare narutowicza-0-0 -40,-400; kerb-gap-bare narutowicza-0-0 -50,-400; kerb-gap-bare narutowicza-0-0 -110,-390; kerb-gap-bare narutowicza-0-0 -160,-380; kerb-gap-bare narutowicza-0-0 -110,-380; kerb-gap-bare narutowicza-0-0 -200,-370; kerb-gap-bare narutowicza-0-0 -30,-360; kerb-gap-bare narutowicza-0-0 -20,-360; kerb-gap-bare narutowicza-0-0 -190,-360; kerb-gap-bare narutowicza-0-0 -40,-360; kerb-gap-bare narutowicza-0-0 -40,-350; kerb-gap-bare narutowicza-0-0 -120,-350; kerb-gap-bare narutowicza-0-0 -110,-350; kerb-gap-bare narutowicza-0-0 -30,-350; kerb-gap-bare narutowicza-0-0 -200,-340; kerb-gap-bare narutowicza-0-0 -200,-330; kerb-gap-bare narutowicza-0-0 0,-320; kerb-gap-bare narutowicza-0-0 -130,-320; kerb-gap-bare narutowicza-0-0 -140,-320; kerb-gap-bare narutowicza-0-0 -200,-310; kerb-gap-bare narutowicza-0-0 10,-310; kerb-gap-bare narutowicza-0-0 -190,-310; kerb-gap-bare narutowicza-0-0 -120,-310; kerb-gap-bare narutowicza-0-0 -90,-310; kerb-gap-bare narutowicza-0-0 -100,-300; kerb-gap-bare narutowicza-0-0 -140,-300; kerb-gap-bare narutowicza-0-0 -120,-300; kerb-gap-bare narutowicza-0-0 -130,-300; kerb-gap-bare narutowicza-0-0 -160,-290; kerb-gap-bare narutowicza-0-0 -140,-280; kerb-gap-bare narutowicza-0-0 -180,-280; kerb-gap-bare narutowicza-0-0 -160,-280; kerb-gap-bare narutowicza-0-0 -170,-280; kerb-gap-bare narutowicza-1-0 60,-510; kerb-gap-bare narutowicza-1-0 50,-510; kerb-gap-bare narutowicza-1-0 50,-500; kerb-gap-bare narutowicza-1-0 50,-490; kerb-gap-bare narutowicza-1-0 20,-480; kerb-gap-bare narutowicza-1-0 20,-470; kerb-gap-bare narutowicza-1-0 200,-330; kerb-gap-bare narutowicza-1-0 190,-320; kerb-gap-bare narutowicza-1-0 180,-320; kerb-gap-bare narutowicza-1-0 30,-300; kerb-gap-bare narutowicza-1-0 220,-300; kerb-gap-bare narutowicza-1-0 140,-300; kerb-gap-bare narutowicza-1-0 140,-290; kerb-gap-bare narutowicza-1-0 50,-290; kerb-gap-bare narutowicza-1-0 50,-280; kerb-gap-bare narutowicza-1-0 140,-280; kerb-gap-bare narutowicza-1-0 60,-280; kerb-gap-bare narutowicza-2-0 270,-470; kerb-gap-bare narutowicza-2-0 240,-440; kerb-gap-bare narutowicza-2-0 270,-440; kerb-gap-bare narutowicza-2-0 290,-420; kerb-gap-bare narutowicza-2-0 280,-410; kerb-gap-bare narutowicza-2-0 290,-410; kerb-gap-bare narutowicza-2-0 270,-410; kerb-gap-bare narutowicza-2-0 370,-330; kerb-gap-bare narutowicza-2-0 330,-320; kerb-gap-bare narutowicza-2-0 450,-320; kerb-gap-bare narutowicza-2-0 360,-320; kerb-gap-bare narutowicza-2-0 440,-320; kerb-gap-bare narutowicza-2-0 360,-310; kerb-gap-bare narutowicza-2-0 330,-310; kerb-gap-bare narutowicza-2-0 440,-310; kerb-gap-bare narutowicza-2-0 430,-310; kerb-gap-bare narutowicza-2-0 430,-300; kerb-gap-bare narutowicza-2-0 260,-300; kerb-gap-bare narutowicza-2-0 420,-290; kerb-gap-bare narutowicza-2-0 330,-290; kerb-gap-bare narutowicza-2-0 410,-290; kerb-gap-bare narutowicza-2-0 340,-290; kerb-gap-bare narutowicza-2-0 420,-280; kerb-gap-bare narutowicza-2-0 320,-280; kerb-gap-bare narutowicza-2-0 410,-280; ground-strip-overlap narutowicza-2-0 310,-430; ground-strip-overlap narutowicza-2-0 320,-430; ground-strip-gap narutowicza-0-0 10,-520; ground-strip-gap narutowicza-0-0 -40,-520; ground-strip-gap narutowicza-0-0 0,-520; ground-strip-gap narutowicza-0-0 -10,-520; ground-strip-gap narutowicza-0-0 -70,-520; ground-strip-gap narutowicza-0-0 -10,-510; ground-strip-gap narutowicza-0-0 -20,-510; ground-strip-gap narutowicza-0-0 -20,-500; ground-strip-gap narutowicza-0-0 -10,-500; ground-strip-gap narutowicza-0-0 -170,-500; ground-strip-gap narutowicza-0-0 -70,-500; ground-strip-gap narutowicza-0-0 -30,-500; ground-strip-gap narutowicza-0-0 -30,-490; ground-strip-gap narutowicza-0-0 -20,-490; ground-strip-gap narutowicza-0-0 -80,-490; ground-strip-gap narutowicza-0-0 -70,-490; ground-strip-gap narutowicza-0-0 -40,-490; ground-strip-gap narutowicza-0-0 -60,-490; ground-strip-gap narutowicza-0-0 -50,-490; ground-strip-gap narutowicza-0-0 -60,-480; ground-strip-gap narutowicza-0-0 -30,-480; ground-strip-gap narutowicza-0-0 -50,-480; ground-strip-gap narutowicza-0-0 -40,-480; ground-strip-gap narutowicza-0-0 -60,-470; ground-strip-gap narutowicza-0-0 -40,-470; ground-strip-gap narutowicza-0-0 -20,-470; ground-strip-gap narutowicza-0-0 10,-470; ground-strip-gap narutowicza-0-0 -120,-470; ground-strip-gap narutowicza-0-0 -90,-460; ground-strip-gap narutowicza-0-0 -180,-460; ground-strip-gap narutowicza-0-0 -140,-460; ground-strip-gap narutowicza-0-0 -130,-460; ground-strip-gap narutowicza-0-0 -30,-460; ground-strip-gap narutowicza-0-0 -130,-450; ground-strip-gap narutowicza-0-0 -20,-440; ground-strip-gap narutowicza-0-0 -20,-430; ground-strip-gap narutowicza-0-0 -30,-430; ground-strip-gap narutowicza-0-0 -30,-420; ground-strip-gap narutowicza-0-0 -40,-420; ground-strip-gap narutowicza-0-0 -170,-410; ground-strip-gap narutowicza-0-0 -180,-410; ground-strip-gap narutowicza-0-0 -50,-410; ground-strip-gap narutowicza-0-0 -110,-410; ground-strip-gap narutowicza-0-0 -120,-410; ground-strip-gap narutowicza-0-0 -110,-400; ground-strip-gap narutowicza-0-0 -200,-400; ground-strip-gap narutowicza-0-0 -130,-400; ground-strip-gap narutowicza-0-0 -50,-400; ground-strip-gap narutowicza-0-0 -100,-390; ground-strip-gap narutowicza-0-0 -110,-380; ground-strip-gap narutowicza-0-0 -70,-380; ground-strip-gap narutowicza-0-0 -140,-360; ground-strip-gap narutowicza-0-0 -120,-360; ground-strip-gap narutowicza-0-0 -130,-360; ground-strip-gap narutowicza-0-0 -170,-360; ground-strip-gap narutowicza-0-0 -130,-350; ground-strip-gap narutowicza-0-0 -120,-350; ground-strip-gap narutowicza-0-0 -190,-350; ground-strip-gap narutowicza-0-0 -110,-350; ground-strip-gap narutowicza-0-0 -110,-340; ground-strip-gap narutowicza-0-0 -130,-340; ground-strip-gap narutowicza-0-0 -200,-340; ground-strip-gap narutowicza-0-0 -130,-330; ground-strip-gap narutowicza-0-0 -140,-330; ground-strip-gap narutowicza-0-0 -120,-330; ground-strip-gap narutowicza-0-0 -130,-320; ground-strip-gap narutowicza-0-0 -140,-320; ground-strip-gap narutowicza-0-0 -130,-310; ground-strip-gap narutowicza-0-0 -120,-310; ground-strip-gap narutowicza-0-0 -150,-310; ground-strip-gap narutowicza-0-0 -190,-310; ground-strip-gap narutowicza-0-0 -140,-310; ground-strip-gap narutowicza-0-0 -150,-300; ground-strip-gap narutowicza-0-0 -130,-300; ground-strip-gap narutowicza-0-0 -190,-300; ground-strip-gap narutowicza-0-0 -100,-300; ground-strip-gap narutowicza-0-0 -200,-300; ground-strip-gap narutowicza-0-0 -170,-300; ground-strip-gap narutowicza-0-0 -120,-300; ground-strip-gap narutowicza-0-0 -120,-290; ground-strip-gap narutowicza-0-0 -150,-290; ground-strip-gap narutowicza-0-0 -160,-290; ground-strip-gap narutowicza-0-0 -170,-290; ground-strip-gap narutowicza-0-0 -130,-290; ground-strip-gap narutowicza-0-0 -140,-290; ground-strip-gap narutowicza-0-0 -150,-280; ground-strip-gap narutowicza-0-0 -140,-280; ground-strip-gap narutowicza-0-0 10,-280; ground-strip-gap narutowicza-1-0 50,-510; ground-strip-gap narutowicza-1-0 20,-510; ground-strip-gap narutowicza-1-0 50,-500; ground-strip-gap narutowicza-1-0 160,-490; ground-strip-gap narutowicza-1-0 20,-480; ground-strip-gap narutowicza-1-0 20,-470; ground-strip-gap narutowicza-1-0 180,-440; ground-strip-gap narutowicza-1-0 190,-440; ground-strip-gap narutowicza-1-0 60,-440; ground-strip-gap narutowicza-1-0 200,-440; ground-strip-gap narutowicza-1-0 50,-440; ground-strip-gap narutowicza-1-0 200,-430; ground-strip-gap narutowicza-1-0 40,-430; ground-strip-gap narutowicza-1-0 210,-430; ground-strip-gap narutowicza-1-0 210,-420; ground-strip-gap narutowicza-1-0 220,-420; ground-strip-gap narutowicza-1-0 230,-420; ground-strip-gap narutowicza-1-0 230,-410; ground-strip-gap narutowicza-1-0 190,-350; ground-strip-gap narutowicza-1-0 120,-340; ground-strip-gap narutowicza-1-0 110,-340; ground-strip-gap narutowicza-1-0 130,-340; ground-strip-gap narutowicza-1-0 210,-340; ground-strip-gap narutowicza-1-0 230,-330; ground-strip-gap narutowicza-1-0 200,-330; ground-strip-gap narutowicza-1-0 130,-330; ground-strip-gap narutowicza-1-0 210,-330; ground-strip-gap narutowicza-1-0 220,-330; ground-strip-gap narutowicza-1-0 120,-330; ground-strip-gap narutowicza-1-0 130,-320; ground-strip-gap narutowicza-1-0 210,-310; ground-strip-gap narutowicza-1-0 230,-310; ground-strip-gap narutowicza-1-0 160,-310; ground-strip-gap narutowicza-1-0 220,-310; ground-strip-gap narutowicza-1-0 220,-300; ground-strip-gap narutowicza-1-0 140,-300; ground-strip-gap narutowicza-1-0 140,-290; ground-strip-gap narutowicza-1-0 210,-290; ground-strip-gap narutowicza-2-0 330,-520; ground-strip-gap narutowicza-2-0 240,-520; ground-strip-gap narutowicza-2-0 250,-520; ground-strip-gap narutowicza-2-0 250,-510; ground-strip-gap narutowicza-2-0 330,-510; ground-strip-gap narutowicza-2-0 260,-510; ground-strip-gap narutowicza-2-0 320,-510; ground-strip-gap narutowicza-2-0 260,-500; ground-strip-gap narutowicza-2-0 320,-500; ground-strip-gap narutowicza-2-0 270,-500; ground-strip-gap narutowicza-2-0 310,-500; ground-strip-gap narutowicza-2-0 310,-490; ground-strip-gap narutowicza-2-0 300,-490; ground-strip-gap narutowicza-2-0 280,-490; ground-strip-gap narutowicza-2-0 290,-490; ground-strip-gap narutowicza-2-0 280,-470; ground-strip-gap narutowicza-2-0 420,-420; ground-strip-gap narutowicza-2-0 290,-410; ground-strip-gap narutowicza-2-0 430,-410; ground-strip-gap narutowicza-2-0 420,-410; ground-strip-gap narutowicza-2-0 240,-410; ground-strip-gap narutowicza-2-0 280,-410; ground-strip-gap narutowicza-2-0 440,-400; ground-strip-gap narutowicza-2-0 300,-400; ground-strip-gap narutowicza-2-0 250,-400; ground-strip-gap narutowicza-2-0 280,-400; ground-strip-gap narutowicza-2-0 250,-390; ground-strip-gap narutowicza-2-0 310,-390; ground-strip-gap narutowicza-2-0 430,-380; ground-strip-gap narutowicza-2-0 310,-380; ground-strip-gap narutowicza-2-0 320,-370; ground-strip-gap narutowicza-2-0 390,-360; ground-strip-gap narutowicza-2-0 390,-350; ground-strip-gap narutowicza-2-0 290,-350; ground-strip-gap narutowicza-2-0 380,-350; ground-strip-gap narutowicza-2-0 310,-340; ground-strip-gap narutowicza-2-0 450,-340; ground-strip-gap narutowicza-2-0 300,-330; ground-strip-gap narutowicza-2-0 370,-330; ground-strip-gap narutowicza-2-0 440,-330; ground-strip-gap narutowicza-2-0 440,-320; ground-strip-gap narutowicza-2-0 360,-320; ground-strip-gap narutowicza-2-0 430,-320; ground-strip-gap narutowicza-2-0 310,-320; ground-strip-gap narutowicza-2-0 360,-310; ground-strip-gap narutowicza-2-0 320,-310; ground-strip-gap narutowicza-2-0 440,-310; ground-strip-gap narutowicza-2-0 350,-310; ground-strip-gap narutowicza-2-0 430,-310; ground-strip-gap narutowicza-2-0 350,-300; ground-strip-gap narutowicza-2-0 370,-300; ground-strip-gap narutowicza-2-0 450,-300; ground-strip-gap narutowicza-2-0 430,-300; ground-strip-gap narutowicza-2-0 420,-300; ground-strip-gap narutowicza-2-0 320,-300; ground-strip-gap narutowicza-2-0 270,-300; ground-strip-gap narutowicza-2-0 290,-300; ground-strip-gap narutowicza-2-0 440,-300; ground-strip-gap narutowicza-2-0 280,-300; ground-strip-gap narutowicza-2-0 400,-300; ground-strip-gap narutowicza-2-0 390,-300; ground-strip-gap narutowicza-2-0 430,-290; ground-strip-gap narutowicza-2-0 440,-290; ground-strip-gap narutowicza-2-0 410,-290; ground-strip-gap narutowicza-2-0 420,-290; ground-strip-gap narutowicza-2-0 250,-290; ground-strip-gap narutowicza-2-0 400,-280; ground-strip-gap narutowicza-2-0 410,-280

### G-1754 Narutowicza: przerwy, uskoki i skoki szerokości chodników
- Ważność: S4 · Zasięg: dzielnica narutowicza (x −200..460, z −520..−270)
- Opis: Surowy import południa Krakowskiego (dzielnica narutowicza, gałąź lublin-poludnie-krakowskiego, przegląd kuratora 20.12 PRZYJĘTE Z UWAGAMI). sidewalk-gap, sidewalk-step, sidewalk-width-jump.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: sidewalk-gap narutowicza-0-0 -110,-309; sidewalk-gap narutowicza-0-0 -105,-293; sidewalk-gap narutowicza-0-0 -103,-287; sidewalk-gap narutowicza-0-0 -102,-284; sidewalk-gap narutowicza-0-0 -101,-280; sidewalk-gap narutowicza-0-0 -100,-277; sidewalk-gap narutowicza-0-0 -109,-305; sidewalk-gap narutowicza-0-0 -106,-296; sidewalk-gap narutowicza-0-0 -105,-292; sidewalk-gap narutowicza-0-0 -107,-297; sidewalk-gap narutowicza-0-0 -104,-435; sidewalk-gap narutowicza-0-0 -162,-505; sidewalk-gap narutowicza-0-0 -156,-498; sidewalk-gap narutowicza-0-0 -130,-466; sidewalk-gap narutowicza-0-0 -114,-448; sidewalk-gap narutowicza-1-0 32,-303; sidewalk-gap narutowicza-0-0 -123,-459; sidewalk-gap narutowicza-0-0 -139,-477; sidewalk-gap narutowicza-0-0 -126,-462; sidewalk-gap narutowicza-0-0 -29,-352; sidewalk-gap narutowicza-2-0 441,-297; sidewalk-gap narutowicza-2-0 447,-305; sidewalk-gap narutowicza-2-0 431,-283; sidewalk-gap narutowicza-2-0 443,-299; sidewalk-gap narutowicza-2-0 451,-311; sidewalk-gap narutowicza-2-0 453,-314; sidewalk-gap narutowicza-2-0 424,-272; sidewalk-gap narutowicza-2-0 327,-305; sidewalk-gap narutowicza-2-0 326,-312; sidewalk-gap narutowicza-2-0 330,-278; sidewalk-gap narutowicza-0-0 -38,-452; sidewalk-gap narutowicza-1-0 30,-463; sidewalk-gap narutowicza-1-0 24,-459; sidewalk-gap narutowicza-1-0 65,-500; sidewalk-gap narutowicza-1-0 33,-466; sidewalk-gap narutowicza-0-0 18,-454; sidewalk-gap narutowicza-0-0 -15,-425; sidewalk-gap narutowicza-0-0 -40,-402; sidewalk-gap narutowicza-0-0 -4,-434; sidewalk-gap narutowicza-0-0 -45,-397; sidewalk-gap narutowicza-1-0 27,-461; sidewalk-gap narutowicza-2-0 300,-335; sidewalk-step narutowicza-0-0 -108,-303; sidewalk-step narutowicza-0-0 -101,-280; sidewalk-step narutowicza-0-0 -99,-273; sidewalk-step narutowicza-0-0 -117,-336; sidewalk-step narutowicza-0-0 -64,-387; sidewalk-step narutowicza-0-0 -62,-385; sidewalk-step narutowicza-0-0 -59,-382; sidewalk-step narutowicza-0-0 -59,-383; sidewalk-step narutowicza-2-0 427,-276; sidewalk-step narutowicza-2-0 438,-293; sidewalk-step narutowicza-2-0 447,-306; sidewalk-step narutowicza-2-0 429,-279; sidewalk-step narutowicza-2-0 434,-287; sidewalk-step narutowicza-2-0 436,-289; sidewalk-step narutowicza-2-0 442,-297; sidewalk-step narutowicza-2-0 452,-312; sidewalk-step narutowicza-2-0 454,-315; sidewalk-step narutowicza-2-0 327,-307; sidewalk-step narutowicza-2-0 330,-275; sidewalk-step narutowicza-0-0 -41,-449; sidewalk-step narutowicza-0-0 14,-507; sidewalk-step narutowicza-0-0 -17,-471; sidewalk-step narutowicza-1-0 66,-501; sidewalk-step narutowicza-1-0 25,-459; sidewalk-step narutowicza-0-0 19,-454; sidewalk-step narutowicza-0-0 9,-446; sidewalk-step narutowicza-0-0 -35,-407; sidewalk-step narutowicza-0-0 -167,-363; sidewalk-step narutowicza-1-0 187,-439; sidewalk-step narutowicza-2-0 241,-401; sidewalk-step narutowicza-2-0 298,-337; sidewalk-step narutowicza-2-0 301,-335; sidewalk-width-jump narutowicza-0-0 -108,-303; sidewalk-width-jump narutowicza-0-0 -105,-293; sidewalk-width-jump narutowicza-0-0 -99,-273; sidewalk-width-jump narutowicza-0-0 -117,-336; sidewalk-width-jump narutowicza-0-0 -113,-318; sidewalk-width-jump narutowicza-0-0 -105,-292; sidewalk-width-jump narutowicza-0-0 -64,-387; sidewalk-width-jump narutowicza-0-0 -171,-518; sidewalk-width-jump narutowicza-0-0 -131,-468; sidewalk-width-jump narutowicza-0-0 -59,-383; sidewalk-width-jump narutowicza-2-0 441,-297; sidewalk-width-jump narutowicza-2-0 456,-318; sidewalk-width-jump narutowicza-2-0 427,-276; sidewalk-width-jump narutowicza-2-0 452,-312; sidewalk-width-jump narutowicza-2-0 315,-332; sidewalk-width-jump narutowicza-0-0 -18,-470; sidewalk-width-jump narutowicza-0-0 -56,-435; sidewalk-width-jump narutowicza-1-0 29,-463; sidewalk-width-jump narutowicza-0-0 18,-454; sidewalk-width-jump narutowicza-0-0 -11,-428; sidewalk-width-jump narutowicza-0-0 -35,-407; sidewalk-width-jump narutowicza-1-0 24,-458; sidewalk-width-jump narutowicza-0-0 -192,-359

### G-1755 Narutowicza: staw w954849236 i woda w1073383327 przykryte trawą, rekwizyty w wodzie
- Ważność: S3 · Zasięg: dzielnica narutowicza (x −200..460, z −520..−270)
- Opis: Surowy import południa Krakowskiego (dzielnica narutowicza, gałąź lublin-poludnie-krakowskiego, przegląd kuratora 20.12 PRZYJĘTE Z UWAGAMI). błąd importu: water-under-grass 12, prop-in-water 3 (3 drzewa w wodzie).
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: prop-in-water narutowicza-2-0 384,-434; prop-in-water narutowicza-2-0 366,-434; prop-in-water narutowicza-2-0 456,-496; water-under-grass narutowicza-2-0 360,-440; water-under-grass narutowicza-2-0 360,-430; water-under-grass narutowicza-2-0 370,-440; water-under-grass narutowicza-2-0 370,-430; water-under-grass narutowicza-2-0 380,-440; water-under-grass narutowicza-2-0 380,-430; water-under-grass narutowicza-2-0 440,-510; water-under-grass narutowicza-2-0 440,-500; water-under-grass narutowicza-2-0 440,-520; water-under-grass narutowicza-2-0 450,-520; water-under-grass narutowicza-2-0 450,-510; water-under-grass narutowicza-2-0 450,-500
- 20.12 także 3 klucze water-under-grass za brzegiem mapy x 460, z −520..−500 (poza chunkami, bez klucza w formacie bazy)

### G-1756 Narutowicza: wysokości budynków niezgodne z NMPT i LoD1 (wieża ciśnień, Narutowicza 31, kaplica)
- Ważność: S3 · Zasięg: dzielnica narutowicza (x −200..460, z −520..−270)
- Opis: Surowy import południa Krakowskiego (dzielnica narutowicza, gałąź lublin-poludnie-krakowskiego, przegląd kuratora 20.12 PRZYJĘTE Z UWAGAMI). błąd importu: wieża ciśnień w589458084 jako dom 15,6 m (NMPT ≤10,6 m); w62732810 15 m wobec LoD1 35,1 m (część w1306448257 nierysowana wyłącza LoD1); kaplica w720933780 17,8 m wobec NMPT p90 11,4 m; domyślną wysokość ma 48% budynków (Chopina 19%).
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: church-over-nmpt narutowicza-2-0 417,-346; height-under-nmpt narutowicza-0-0 -129,-439; height-under-nmpt narutowicza-0-0 -136,-405; height-under-nmpt narutowicza-0-0 15,-387; height-under-nmpt narutowicza-0-0 -31,-380; height-under-nmpt narutowicza-1-0 62,-400; height-under-nmpt narutowicza-1-0 43,-407; height-vs-lod1 narutowicza-0-0 -136,-405; height-vs-lod1 narutowicza-1-0 232,-432; height-vs-lod1 narutowicza-2-0 297,-320; height-vs-lod1 narutowicza-2-0 277,-328; levels-tag-lost narutowicza-2-0 442,-456

### G-1757 Narutowicza: drzewa na pasie jazdy, Siostry Bożeny Szerwentke dwukierunkowa 3,4 m
- Ważność: S3 · Zasięg: dzielnica narutowicza (x −200..460, z −520..−270)
- Opis: Surowy import południa Krakowskiego (dzielnica narutowicza, gałąź lublin-poludnie-krakowskiego, przegląd kuratora 20.12 PRZYJĘTE Z UWAGAMI). błąd importu: furniture-in-car-lane 4, two-way-fit-narrow 1.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: furniture-in-car-lane narutowicza-1-0 188,-438; furniture-in-car-lane narutowicza-1-0 200,-432; furniture-in-car-lane narutowicza-2-0 253,-390; furniture-in-car-lane narutowicza-2-0 264,-376; two-way-fit-narrow narutowicza-1-0 187,-439

### G-1758 Narutowicza: korony bez pnia (canopy-without-tree)
- Ważność: S4 · Zasięg: dzielnica narutowicza (x −200..460, z −520..−270)
- Opis: Surowy import południa Krakowskiego (dzielnica narutowicza, gałąź lublin-poludnie-krakowskiego, przegląd kuratora 20.12 PRZYJĘTE Z UWAGAMI). dług generatora: 42 komórki koron bez drzewa.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: canopy-without-tree narutowicza-0-0 -110,-410; canopy-without-tree narutowicza-0-0 -150,-480; canopy-without-tree narutowicza-0-0 -170,-460; canopy-without-tree narutowicza-0-0 -180,-440; canopy-without-tree narutowicza-0-0 -180,-450; canopy-without-tree narutowicza-0-0 -40,-310; canopy-without-tree narutowicza-0-0 -80,-320; canopy-without-tree narutowicza-0-0 0,-440; canopy-without-tree narutowicza-1-0 100,-310; canopy-without-tree narutowicza-1-0 100,-440; canopy-without-tree narutowicza-1-0 110,-430; canopy-without-tree narutowicza-1-0 120,-310; canopy-without-tree narutowicza-1-0 130,-310; canopy-without-tree narutowicza-1-0 170,-420; canopy-without-tree narutowicza-1-0 170,-440; canopy-without-tree narutowicza-1-0 180,-510; canopy-without-tree narutowicza-1-0 180,-520; canopy-without-tree narutowicza-1-0 210,-480; canopy-without-tree narutowicza-1-0 230,-320; canopy-without-tree narutowicza-2-0 260,-330; canopy-without-tree narutowicza-2-0 270,-300; canopy-without-tree narutowicza-2-0 270,-420; canopy-without-tree narutowicza-2-0 270,-490; canopy-without-tree narutowicza-2-0 320,-330; canopy-without-tree narutowicza-2-0 320,-480; canopy-without-tree narutowicza-2-0 330,-480; canopy-without-tree narutowicza-2-0 330,-490; canopy-without-tree narutowicza-2-0 340,-480; canopy-without-tree narutowicza-2-0 340,-490; canopy-without-tree narutowicza-2-0 340,-500; canopy-without-tree narutowicza-2-0 340,-510; canopy-without-tree narutowicza-2-0 340,-520; canopy-without-tree narutowicza-2-0 360,-390; canopy-without-tree narutowicza-1-0 40,-420; canopy-without-tree narutowicza-2-0 430,-430; canopy-without-tree narutowicza-2-0 440,-510; canopy-without-tree narutowicza-2-0 450,-510; canopy-without-tree narutowicza-1-0 50,-430; canopy-without-tree narutowicza-1-0 60,-420; canopy-without-tree narutowicza-1-0 80,-350; canopy-without-tree narutowicza-1-0 80,-430; canopy-without-tree narutowicza-1-0 90,-310

### G-1759 Narutowicza: latarnie na jezdni z ortofoto i w koronie
- Ważność: S4 · Zasięg: dzielnica narutowicza (x −200..460, z −520..−270)
- Opis: Surowy import południa Krakowskiego (dzielnica narutowicza, gałąź lublin-poludnie-krakowskiego, przegląd kuratora 20.12 PRZYJĘTE Z UWAGAMI). lamp-on-orto-carriageway 7, lamp-in-crown 1.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: lamp-on-orto-carriageway narutowicza-0-0 -125,-397; lamp-on-orto-carriageway narutowicza-0-0 -131,-385; lamp-on-orto-carriageway narutowicza-0-0 -62,-436; lamp-on-orto-carriageway narutowicza-0-0 -39,-355; lamp-on-orto-carriageway narutowicza-0-0 -16,-336; lamp-on-orto-carriageway narutowicza-0-0 -66,-383; lamp-on-orto-carriageway narutowicza-1-0 34,-462; lamp-in-crown narutowicza-0-0 -39,-355

### G-1760 Narutowicza: parkingi puste, auto w alejce, rzadki pas zatok
- Ważność: S4 · Zasięg: dzielnica narutowicza (x −200..460, z −520..−270)
- Opis: Surowy import południa Krakowskiego (dzielnica narutowicza, gałąź lublin-poludnie-krakowskiego, przegląd kuratora 20.12 PRZYJĘTE Z UWAGAMI). surface-park-empty 4, parked-car-in-aisle 1, bay-strip-sparse 1.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: parked-car-in-aisle narutowicza-0-0 -72,-484; bay-strip-sparse narutowicza-2-0 427,-284; surface-park-empty narutowicza-1-0 232,-359; surface-park-empty narutowicza-2-0 357,-318; surface-park-empty narutowicza-2-0 383,-305; surface-park-empty narutowicza-2-0 433,-413

### G-1761 Narutowicza: wejścia bez drzwi i rekwizyty fasad
- Ważność: S4 · Zasięg: dzielnica narutowicza (x −200..460, z −520..−270)
- Opis: Surowy import południa Krakowskiego (dzielnica narutowicza, gałąź lublin-poludnie-krakowskiego, przegląd kuratora 20.12 PRZYJĘTE Z UWAGAMI). entrance-no-door 5, sign-in-cornice, prop-in-cornice, osm-colour-drawn; Górna 14 w180101506 nazwany „Jezus” od kapliczki n12811582984 (proponowana kontrola building-named-by-shrine).
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: osm-colour-drawn narutowicza-0-0 -88,-368; sign-in-cornice narutowicza-0-0 -192,-520; prop-in-cornice narutowicza-1-0 221,-464; entrance-no-door narutowicza-2-0 432,-314; entrance-no-door narutowicza-2-0 438,-322; entrance-no-door narutowicza-1-0 220,-279; entrance-no-door narutowicza-1-0 166,-301; entrance-no-door narutowicza-2-0 400,-299

### G-1762 Narutowicza: kształt przejść, schody 9 zamiast 6 z OSM, ścieżka na jezdni
- Ważność: S4 · Zasięg: dzielnica narutowicza (x −200..460, z −520..−270)
- Opis: Surowy import południa Krakowskiego (dzielnica narutowicza, gałąź lublin-poludnie-krakowskiego, przegląd kuratora 20.12 PRZYJĘTE Z UWAGAMI). crossing-shape-kerb 2, crossing-shape-overhang 1, steps-count-osm 1, footway-on-carriageway 1, bus-stop-on-fill 1, barrier-parallel-cut 1.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: steps-count-osm narutowicza-0-0 -50,-387; footway-on-carriageway narutowicza-0-0 -90,-310; crossing-shape-overhang narutowicza-0-0 -98,-271; crossing-shape-kerb narutowicza-0-0 -120,-356; crossing-shape-kerb narutowicza-0-0 -97,-426; bus-stop-on-fill narutowicza-0-0 -13,-349; barrier-parallel-cut narutowicza-2-0 280,-354

### G-1763 Szew Krakowskie/Narutowicza na z −270: usterki przy brzegu do scalenia
- Ważność: S4 · Zasięg: dzielnica narutowicza i szew krakowskie-0..2-0 (z −270), brzeg x 460
- Opis: Surowy import południa Krakowskiego (dzielnica narutowicza, gałąź lublin-poludnie-krakowskiego, przegląd kuratora 20.12 PRZYJĘTE Z UWAGAMI). Skutek surowego szwu (decyzja 4.12): 25 kluczy to te same usterki co w bazie Krakowskiego przesunięte o 1–10 m (wydłużone łańcuchy ulic; w bazie przenieść jako zmianę nazwy), reszta nowe przy szwie; 5 kluczy za brzegiem mapy x 460..470, z −280..−270 (landuse-bare, bare-on-cover; poza chunkami, bez klucza w formacie bazy); osm-furniture-missing przy szwie, zgubione drzwi w66264105, XVI LO w66330436 przecięte na dwa dachy. Ok. 90 kluczy narutowicza przy z ≥ −290 w innych wpisach ma tę samą przyczynę.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: bare-on-cover krakowskie-1-0 150,-270; bare-on-cover krakowskie-1-0 190,-260; sidewalk-surface-patch krakowskie-1-0 138,-227; sidewalk-gap krakowskie-0-0 -82,-203; sidewalk-gap krakowskie-0-0 -91,-183; sidewalk-gap krakowskie-0-0 -87,-191; sidewalk-gap krakowskie-1-0 198,-192; sidewalk-gap krakowskie-1-0 193,-195; sidewalk-gap krakowskie-1-0 216,-183; sidewalk-gap krakowskie-2-0 330,-269; sidewalk-gap krakowskie-2-0 330,-265; sidewalk-gap krakowskie-2-0 330,-252; sidewalk-gap krakowskie-2-0 330,-250; sidewalk-step krakowskie-0-0 -80,-212; sidewalk-step krakowskie-0-0 -87,-192; sidewalk-step krakowskie-0-0 -91,-183; sidewalk-step krakowskie-1-0 177,-204; sidewalk-step krakowskie-1-0 197,-193; sidewalk-step krakowskie-1-0 220,-181; sidewalk-step krakowskie-1-0 228,-177; sidewalk-step krakowskie-2-0 256,-163; sidewalk-step krakowskie-2-0 272,-150; sidewalk-step krakowskie-2-0 332,-195; sidewalk-step krakowskie-2-0 330,-268; sidewalk-width-jump krakowskie-1-0 105,-235; sidewalk-width-jump krakowskie-0-0 -82,-202; sidewalk-width-jump krakowskie-0-0 -85,-195; sidewalk-width-jump krakowskie-1-0 138,-227; sidewalk-width-jump krakowskie-1-0 173,-206; sidewalk-width-jump krakowskie-1-0 229,-176; sidewalk-width-jump krakowskie-2-0 330,-252; kerb-gap-bare krakowskie-1-0 60,-270; lamp-in-crown krakowskie-2-0 422,-261; ground-strip-gap krakowskie-1-0 110,-250; ground-strip-gap krakowskie-1-0 120,-240; osm-furniture-missing narutowicza-1-0 185,-275; osm-furniture-missing narutowicza-1-0 198,-280; osm-furniture-missing narutowicza-1-0 180,-282; osm-furniture-missing narutowicza-1-0 194,-288

### G-1765 Węzeł Okopowa × Zesłańców Sybiru: brak skrętów r25→r125 i r127→r6 w grafie pasów
- Ważność: S3 · Zasięg: sim (lane-graph-make.ts, meetings), dzielnica narutowicza (−124; −371)
- Opis: Fixer G-1752: meetings w lane-graph-make.ts usuwa duplikaty przed filtrem kierunku; na węźle Okopowa × Zesłańców (−124,−371) przecięcie pasów z cos −0,79 wypiera właściwe spotkanie, więc brak skrętów dopuszczonych przez OSM: 3 Maja na południe w prawo w Okopową (r25→r125) i Okopowa w lewo w Zesłańców (r127→r6). Próba filtra przed usuwaniem duplikatów dodaje w mieście 109 węzłów (793→902), ryzyko zmiany złotego hasha. Po scaleniu importu Narutowicza.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1766 Rewir 12 Górna (r126): pętla odcięta od sieci ulic po imporcie Narutowicza
- Ważność: S3 · Zasięg: sim (rewiry policji), dzielnica narutowicza
- Opis: Fixer G-1752: w OSM Górna kończy się 27 m przed Narutowicza; rewir 12 ma dojazd tylko z własnej pętli (45,5 s), ślepa wyspa jak G-1471 i G-1428: jednostka nie wróci na rewir z miasta.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1767 r25 (3 Maja) ma link końca w koniec r127 na brzegu (21; −520)
- Ważność: S4 · Zasięg: sim/import, brzeg z −520 dzielnicy narutowicza
- Opis: Fixer G-1752: nieszkodliwy, ale bez sensu link końca pasa w koniec innego pasa na brzegu mapy.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-1768 Poświata (GlowLayer) pomija alfę wierzchołka: zgaszone tylne lampy świecą aureolą
- Ważność: S4 · Zasięg: engine (renderer, światła aut ADR-0134 E2)
- Opis: Weryfikator ADR-0134 E2: poziom szkła taillight idzie w alfie koloru wierzchołka, ale mesh nie ma hasVertexAlpha, a Babylon (thinEffectLayer.js:443) wymaga jej do VERTEXALPHA w warstwie poświaty. Zgaszone szkło w dzień nadal daje czerwoną poświatę, nocą pozycyjne mają poświatę jak stop. Po scaleniu E2.
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1769 Zaparkowane auta świecą tylnymi lampami na pełnym poziomie w dzień i w nocy
- Ważność: S4 · Zasięg: engine (zaparkowane, REAR_AS_BUILT), ADR-0134 E2
- Opis: Weryfikator ADR-0134 E2: szkło tylne zaparkowanych ma poziom 1 (REAR_AS_BUILT), więc wyglądają jak hamujące obok jadących (nocą 0,35, w dzień 0). Reflektory zaparkowanych są wyłączone od etapu 1; tylne powinny być zgaszone. Po scaleniu E2.
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1770 Skok transformacji auta (RESYNC, wait) zapala stop albo cofanie na ok. 1 s
- Ważność: S4 · Zasięg: engine (tail-lights, ADR-0134 E2)
- Opis: Weryfikator ADR-0134 E2: skok transformacji o ponad 40 m daje ok. 1,2 s stopu, skok do tyłu ok. 0,4 s cofania; reguła powinna zerować historię prędkości przy skoku. Zwykle poza wzrokiem graczki. Po scaleniu E2.
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1774 Furgonetka miejsca zbrodni ma stały pełny stop w dzień i w nocy
- Ważność: S4 · Zasięg: lokalny
- Opis: crime-scenes.ts:85: widok vehicle bez parked i bez velocity; reguła ADR-0134 E2 „widziany stojący trzyma stop” zapala jej stop na stałe. Powinna być zaparkowana (parked) albo bez stopu. Znalazł weryfikator ADR-0134 E2 r2.
- Status: zgłoszone (20.12)
- Pakiet właściciela: sim

### G-1775 Migawki reference-m0 i market-shopper-bag zmieniają się bez zmiany w kadrze
- Ważność: S4 · Zasięg: lokalny
- Opis: Przy odświeżaniu migawki noc-reflektory (ADR-0134 E2) zmieniły się też reference-m0 i market-shopper-bag, w których nie ma aut; autor przywrócił je do wersji z main. Możliwa niestabilność migawek. Do sprawdzenia: dwa przebiegi na tym samym commicie.
- Status: zgłoszone (20.12)
- Pakiet właściciela: e2e

### G-1777 Dwa auta ruchu czekają na siebie nawzajem 1–2 s na skrzyżowaniu przy Grafie
- Ważność: S4 · Zasięg: lokalny
- Opis: Seed 3 testu police-siren: auta 3002786 i 3002884 (s≈212 i 227 na Grafie) stoją w impasie ok. 1–2 s, zanim któreś ruszy. Kandydat do etapu P3 ADR-0133 (pierwszeństwo). Znalazł naprawiacz G-1771/G-1776.
- Status: zgłoszone (20.12)
- Pakiet właściciela: sim

### G-1779 Tylny kierunkowskaz Kozła GT na wysokości reflektora, niżej niż tylne światła
- Ważność: S4 · Zasięg: lokalny
- Opis: ADR-0134 E3: tylna lampa kierunkowskazu stoi w narożniku tyłu na wysokości reflektora z headlampsOf; na Koźle GT tylne światła (rola taillight) są wyżej. Poprawka: wysokość z środków roli taillight albo rola indicator w wypieku po scaleniu #1923. Zgłosił autor etapu 3.
- Status: zgłoszone (20.12)
- Pakiet właściciela: engine

### G-1780 Kierunkowskaz bez wyprzedzenia przy wjeździe gościa na pierścień i przy zawinięciu pierścienia
- Ważność: S4 · Zasięg: szeroki
- Opis: ADR-0134 E3: routeSignal nie patrzy za koniec pasa, więc gość na pasie then wjeżdżający na pierścień (Bajkowskiego ×2, alchemia-p1:out) zapala sygnał dopiero na łuku w s=0; tak samo przy zawinięciu pierścienia i w 3 miejscach, gdzie łuk na wprost krótszy niż 30 m zasłania skręt za nim. Sygnał spóźniony, nie mylny. Znalazł weryfikator E3.
- Status: zgłoszone (20.12)
- Pakiet właściciela: sim

### G-1781 Dwa łuki trasy ruchu o skręcie 0,49 rad tuż pod progiem kierunkowskazu
- Ważność: S4 · Zasięg: lokalny
- Opis: ADR-0134 E3: SIGNAL_TURN 0,5 rad; dwa łuki w danych Lublina mają 0,49 rad i nie dają sygnału. Sprawdzić, czy to skręty w przecznicę (wtedy sygnał powinien być). Znalazł weryfikator E3.
- Status: zgłoszone (20.12)
- Pakiet właściciela: sim

### G-1784 Kontrola fill-removed-on-green: 293 klucze długu (trawniki przecięte gołym paskiem)
- Ważność: S4 · Zasięg: szeroki
- Opis: Nowa kontrola skanu z G-1743 (goła próbka na zieleni z ortofoto w szczelinie do 3 m między dwoma trawnikami mapy) przyjęta na main z 297 kluczami (1544 próbki), po poprawce G-1743 zostaje 293; najwięcej w stare-miasto-1-1. Przyczyny inne niż brzeg strefy miejsca: pas krawężnika, inne cięcia reguły. Do triage po grupach jak G-1753..G-1763.
- Status: częściowo (20.12, rozbity na G-1796, G-1797, G-1798); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: tools/osm-import
- Triage 20.12 (glitch-hunter, 293 klucze, 1485 próbek, main 344d8722): wszystkie grupy to błąd mapy, bez fałszywych trafień: G-1796 rysy (137), G-1797 kliny krawężnika (42), G-1798 pasy i kieszenie (114). Najwięcej kluczy niecala-1-2 (22) i nabrzeze-1-0 (20). Dane: $S/g1784-dom.json, g1784-feat3.json.

### G-1791 Tabela szerokości z ortofoto nie ma w CI strażnika przeliczenia po dodaniu dzielnicy
- Ważność: S4 · Zasięg: każdy import dzielnicy
- Opis: Przyczyna G-1785: ORTHO_WIDTHS zmierzona przed Niecałą (#1843) i Chopiną (#1881), test widths.test.ts w CI pomijany bez ortofoto (skipIf), checklist grid-verify i umiejętność nowa-siatka nie wspominają orto. Propozycja naprawiacza G-1785: (1) generator zapisuje w nagłówku tabeli odcisk kandydatów (hash id, osi, szacunków, skrzyżowań, HELD, PINNED), test CI liczy candidateWays z data/osm bez ortofoto i porównuje; (2) punkt orto-szerokosci (pnpm orto:widths --check) w tools/grid-verify/src/checklist.ts i w kroku 3 nowa-siatka.
- Status: potwierdzone (20.12)
- Pakiet właściciela: tools/orto
- Kurator G-1785 proponuje kontrole skanu: (1) spór BDOT10k z ortofoto ponad 1 m bez KERBS_CHECKED i bez wpisu T (stan 15 z logu osm:build plus w351479482); (2) świeżość tablicy bez ortofoto: nagłówek ORTHO_WIDTHS z dzielnicami i datą danych OSM porównany w CI z data/osm (stan 0); (3) wiersz HELD na drodze BDOT odsyła do glitcha (stan 15). Uwaga do ADR-0080/0104: 15 z 20 dróg w HELD to drogi BDOT, na których wiersz ortofoto i tak zmienia mapę.

### G-1792 Ogrodowa i Al. Solidarności w40049900 wstrzymane w HELD do naprawy szwów
- Ważność: S4 · Zasięg: lokalny
- Opis: Po G-1785. Ogrodowa w176562951: pomiar ortofoto 5 m zamiast 3,25 m; zwolnienie z HELD daje luki krawężnika i chodnika i 3 latarnie na jezdni (-246, 135..152). Al. Solidarności w40049900: 10,4 m zamiast 9,75 m, luki pasów gruntu, krawężnika i chodnika przy obszarach Niecałej (-200..-120). Naprawić szwy i zwolnić obie drogi z HELD (tools/orto/src/widths-city.ts). Kurator G-1785.
- Status: potwierdzone (20.12)
- Pakiet właściciela: tools/osm-import

### G-1793 Al. Solidarności w351479482 węższa w grze niż na ortofoto (10,7 a ok. 13,5 m)
- Ważność: S4 · Zasięg: lokalny
- Opis: Na mapie wygrywa BDOT10k 10,7 m (4 pasy po 2,7 m), ortofoto pokazuje ok. 13,5 m (z 522,2..535,7 przy x -60), skrajny południowy pas ze strzałkami leży poza jezdnią gry. Wiersz w HELD ukrywa ten spór w logu konfliktów osm:build. Naprawa: KERBS_CHECKED ok. 13,5 m z przekrojów jak przy G-1514/T-407. Kurator G-1785.
- Status: potwierdzone (20.12)
- Pakiet właściciela: tools/osm-import

### G-1794 Kontrola lane-place-on-green czyta ORTHO_OFFSETS zamiast pasów withBdot
- Ważność: S4 · Zasięg: drogi z BDOT10k
- Opis: lane-place-on-green bierze pasy z correctedLine i ORTHO_OFFSETS, a mapa (generate.ts) z withBdot. Na drogach, gdzie wygrywa BDOT10k, kontrola liczy inną szerokość i położenie niż mapa: fałszywe trafienia (50..60, 540..550 przy w507406952) i możliwe przepuszczone prawdziwe. Blokuje przeliczanie tablicy orto (w507406952 w HELD tylko z tego powodu). Po naprawie zwolnić w507406952 z HELD. Kurator G-1785.
- Status: potwierdzone (20.12)
- Pakiet właściciela: tools/osm-import

### G-1795 Szeligowskiego i Spokojna: spór BDOT10k z ortofoto ponad 3 m
- Ważność: S4 · Zasięg: lokalny
- Opis: Szeligowskiego w174002742: BDOT10k 7 m, ortofoto ok. 10 m (lanes=3, tablica 11 m), ok. 2,5 m wschodniego asfaltu jest w grze chodnikiem (-100,5..-98 przy z 775), sprawdzone na zdjęciu. Spokojna: BDOT 10,1 m a ortofoto 6 m, niesprawdzona. Weryfikacja przekrojów i decyzja źródła. Kurator G-1785.
- Status: zgłoszone (20.12)
- Pakiet właściciela: tools/osm-import

### G-1796 Rysy do 0,6 m gołego terenu między dwoma kawałkami trawnika
- Ważność: S4 · Zasięg: szeroki (podzamcze, nabrzeże, Niecała)
- Opis: Grupa z triage G-1784, 137 kluczy fill-removed-on-green (A1 ≤0,3 m: 92, A2 0,3–0,6 m: 45). cutByPieces (bare-cover.ts ok. 301) i uproszczenie FILL.simplify 0,1 m zostawiają szczelinę 0,05–0,6 m między kawałkami trawy (schodki na ukośnych brzegach). Przykłady: krakowskie-0-0 -160,-210; krakowskie-2-1 330,110; stare-miasto-1-1 710,40. Naprawa: dociąganie brzegów jak snapLawns (FILL.lawnSnap 1 m) także dla pary trawnik–trawnik, przeliczenie ground-plan. Plany 2D: $S/g1784-grp-A2.png, g1784-mont-*.png.
- Status: potwierdzone (20.12)
- Pakiet właściciela: tools/osm-import
- 20.12 (z G-1798): kawałki szerokości jednej komórki na granicy kafli 36 m wypadają przez FILL.minArea i zostawiają szczeliny A1.

### G-1797 Gołe kliny na końcach trawników w paśmie krawężnika
- Ważność: S4 · Zasięg: średni (Niecała 17, nabrzeże 7)
- Opis: Grupa z triage G-1784, 42 klucze. keepKerbs (bare-kerbs.ts:208, bare-cover.ts:452, FILL.kerbBand) zdejmuje wypełnienie za gołym krawężnikiem i zostawia trójkąty zieleni bez trawy przy jezdni ≤5 m. Przykłady: krakowskie-2-0 320,-240; niecala-1-2 20,650; stare-miasto-1-1 720,120. Naprawa: cięcie wzdłuż krawędzi pasma albo doklejenie klina do sąsiedniego trawnika; ryzyko kontroli kerb-strip-bare. Plan: $S/g1784-grp-B.png.
- Status: potwierdzone (20.12)
- Pakiet właściciela: tools/osm-import

### G-1798 Wąskie pasy i kieszenie zieleni między trawnikami odrzucane przez dropLoose
- Ważność: S4 · Zasięg: szeroki (podzamcze 34, podwale 22, Niecała 22)
- Opis: Grupa z triage G-1784, 114 kluczy (C1 kieszenie i pasy 105, C2 przy chodniku lub schodach 6, C3 przy ścianie 3). dropLoose (bare-cover.ts:451, FILL.looseWidth 6, looseArea 20) odrzuca region zieleni węższy niż 6 m albo mniejszy niż 20 m², choć to szczelina ≤3 m między trawnikami mapy, a ortofoto pokazuje trawę; lawnStrips (bare-strips.ts:105) łata tylko pasy przy chodniku i jezdni. Przykłady: krakowskie-0-0 -150,-160; podzamcze-1-1 870,530; podwale-0-1 830,40. Naprawa: lawnStrips o przypadek trawnik–trawnik ≤3 m z zielenią po obu stronach (zdejmie też część A2). Plany: $S/g1784-grp-pocket.png, g1784-grp-walk.png.
- Status: częściowo (#1940 scalony 20.12: lawnGaps zdjął 3 ze 114 kluczy grupy C; reszta otwarta); wcześniej: w PR (#1940, 20.12, częściowo: 3 ze 114 kluczy); wcześniej: częściowo (20.12): lawnGaps w snapLawns kładzie trawnik w szczelinach do 3 m, z 114 kluczy grupy C zeszły 3 (fill-removed-on-green 293→285, ground-strip-gap 2212→2209); gałąź worktree-agent-a9bd6b9860072271a do przeglądu kuratora; wcześniej: w naprawie; wcześniej: potwierdzone (20.12)
- Pakiet właściciela: tools/osm-import
- 20.12: reszta grupy C to kieszenie zieleni przy gołym asfalcie lub bruku; ich zamknięcie daje węższe gołe pasy (ground-strip-gap) albo plamki (fill-gap): potrzebna decyzja, co z takim pasem. Klin niecala-0-2 -130,730 to grupa B (keepKerbs, nie dropLoose). Przykłady krakowskie-0-0 -150,-160, podzamcze-1-1 870,530, podwale-0-1 830,40 stykają się z asfaltem, brukiem albo ścianą. Raport $S/g1798-raport.md.
- 20.12: kurator PRZYJĘTE (topo-g1798-raport.md, 9 miejsc ok. 14,7 m² zgodnych z ortofoto); czeka na PR.

### G-1800 Obława rozpoznawana po seconds === CHASE_SECONDS zamiast jawnego rodzaju wezwania
- Ważność: S4 · Zasięg: policja, wczytany zapis
- Opis: oneCall (G-1778, police-row.ts) uznaje dwa wezwania za jedną obławę, gdy oba mają seconds === CHASE_SECONDS (10). Gdy wezwanie przestępstwa dostanie 10 s albo CHASE_SECONDS się zmieni, rozpoznanie się rozjedzie, także dla wezwań wczytanych ze starego zapisu. Naprawa: jawne pole rodzaju w PoliceCall (zmiana zapisu: SAVE_SCHEMA_VERSION i migracja). Weryfikator G-1778.
- Status: zgłoszone (20.12)
- Pakiet właściciela: sim

### G-1801 Radiowóz innego wezwania skręcony o ponad 45° na pasie wypada z rzędu
- Ważność: S4 · Zasięg: lokalny
- Opis: Po G-1778 radiowóz innego wezwania liczy się w rzędzie tylko w kierunku drogi (ROW_ALONG, cos 0,7). Zaparkowany na pasie A, ale skręcony o 60°, 90° albo 180° (po staranowaniu, pod prąd) daje rowPlace Infinity: A dojeżdża i staje przed nim zamiast za nim (na main parkował za). Sonda weryfikatora bez ciał; rzadkie. Też: jadący radiowóz innego wezwania skierowany w stronę A przesuwa miejsce A (było na main).
- Status: zgłoszone (20.12)
- Pakiet właściciela: sim

### G-1803 Radiowóz na Grafa uderza w auta ruchu (ok. 2 zderzenia na przejazd, do 3,7 kJ)
- Ważność: S3 · Zasięg: radiowóz na wezwaniu przez Grafa z ruchem ulicznym
- Opis: Znalezisko G-1799: sonda bez zaparkowanego radiowozu, ziarno 4: 2 zderzenia radiowozu z autami ruchu na przejazd; ziarno 1 z B: 3,7 kJ przy aucie zjeżdżającym przed syreną. Do tego ziarno 4 z B: po objeździe radiowóz i auto wyjeżdżające z Turystycznej czekają na siebie 64 s (klasa G-1690). Raport $S/g1799-raport.md.
- Status: częściowo (27.12, #2139); wcześniej: w naprawie (27.12); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: sim
- 27.12: kontrola G-1802 widziała na Grafa S 228-234 zderzenia radiowozu ze stojącymi autami ruchu przed przeszkodą, do 4,7 kJ na przejazd; tak samo na main.
- 27.12, kontrola: pościg pieszo na Lubartowskiej S 500 daje zderzenie 73 kJ, tak samo na main; w pościgu radiowóz nadal może pojawić się w aucie. Auta zaparkowane z kafli: G-2150. Turystyczna: G-2151.

### G-1804 Goła ziemia między trawnikami przy chodniku Pączka po przesunięciu jezdni (niecala-1-2, -25,75 760,25)
- Ważność: S4 · Zasięg: jedno miejsce na Niecałej, zachodni chodnik ulicy Pączka
- Opis: Skan fill-removed-on-green na #1935 (G-1785): +1 klucz niecala-1-2 -30..-20,760..770 „bare on green between lawns -25.75,760.25”. Jezdnia przesunięta o 0,5 m na wschód, chodnik zachodni za nią, a trawnik za chodnikiem pocięty na trzy trójkąty (0_2.map.json) zamiast jednego kawałka do -26,12. Ta sama klasa co G-1798 (dropLoose, pasy zieleni); klucz przyjęty do bazy w #1935 (tryb nocny, wariant zalecany jak przy G-1667), znika przy naprawie G-1798 albo osobno.
- Status: zgłoszone (20.12)
- Pakiet właściciela: osm-import

### G-1806 Generator mapy na main daje 2 klucze fill-removed-on-green spoza bazy (niecala-0-2 -180,630 i -190,630)
- Ważność: S3 · Zasięg: mapa Niecałej, zgodność tablic z generatorem
- Opis: Znalezisko G-1798: przeliczenie generatorem z origin/main daje 2 klucze fill-removed-on-green (niecala-0-2 -180,630 i -190,630), których nie ma w zatwierdzonej bazie: tablice mapy i generator się rozjechały. Sprawdzić map:przelicz na czystym main i która zmiana (G-1743, #1929?) to wprowadziła.
- Status: zgłoszone (20.12)
- Pakiet właściciela: osm-import

### G-1807 Para jednokierunkowa Bernardyńskiej sklejona w zawracającą pętlę
- Ważność: S3 · Zasięg: Bernardyńska (komórki bernardynska-0-0, -1-0, gałąź lublin-wschod)
- Opis: Po imporcie wschodu od x=460 łańcuch dróg (road-chains) skleja dwie jezdnie jednokierunkowe Bernardyńskiej w jedną trasę, która zawraca. Ruch i patrole jadą pod prąd albo w pętli. Znalazł agent rozrostu Lublina (raport 20.12).
- Status: w naprawie (20.12, lublin-wschod 93b04afe: pas nie wjeżdża w pas tej samej ulicy ponad progiem łańcucha 100°; graf patroli linksBetween jeszcze zawraca, etap 2 G-1752); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1808 traffic-junctions i traffic-route-memories padają na gałęzi importu południa Krakowskiego
- Ważność: S3 · Zasięg: gałąź lublin-poludnie-krakowskiego (i lublin-wschod)
- Opis: Testy traffic-junctions i traffic-route-memories (po 2 przypadki) padają już na gałęzi bazowej importu południa Krakowskiego, przed komórkami wschodu. Do rozstrzygnięcia przed PR-em importu: przyczyna w danych mapy czy w sim.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1811 G-024 wraca po strefach zamieszkania: Staszica przy końcu Świętoduskiej
- Ważność: S3 · Zasięg: gałąź lublin-wschod (scalenie fix/g1752-living-street)
- Opis: Po scaleniu wariantu stref zamieszkania pada trzeci przypadek traffic-junctions (G-024: Staszica przy końcu Świętoduskiej). Przed scaleniem padały 2 (G-1808). Do naprawy przed PR-em importu.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1812 Łańcuch Królewskiej urywa się na szwie x=460 między Starym Miastem a resztą miasta
- Ważność: S3 · Zasięg: Królewska, szew x 460
- Opis: chain-seam-end: łańcuch drogi Królewskiej kończy się na szwie siatki x=460, więc węzeł Królewska × Podwale jest w grze ślepym zaułkiem (trasa Podwala w podwale-0-0 bez powiązań, links null). Znalazł agent rozrostu Lublina (G-1752 krok 2, 20.12).
- Status: potwierdzone (20.12, fałszywy alarm skanu chain-seam-end: klucz łańcucha w piecesOf zawiera town, ruch łączy oba łańcuchy; do zawężenia kontroli do końców bez dalszej trasy ruchu); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1813 Trasa trolejbusu na Wyszyńskiego kończy się 7 m przed węzłem
- Ważność: S4 · Zasięg: Wyszyńskiego (617,-227)
- Opis: lane-dead-end: po dopuszczeniu aut na Wyszyńskiego trasa trolejbusu kończy się w (617,-227), 7 m przed węzłem Królewska × Podwale. Gałąź lublin-wschod 0d9bc301.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1821 Skręt Al. Tysiąclecia w Al. Unii (1051; 281) ucięty na ROUTE_VEHICLES_MAX po imporcie Zamojskiej
- Ważność: S3 · Zasięg: jedno skrzyżowanie i 2 ślepe pasy w podzamcze-2-0 na gałęzi lublin-wschod
- Opis: Po imporcie komórek Zamojskiej (gałąź lublin-wschod @ 390aa46e) traffic-junctions pada: skręt przy (1051; 281) jest odcinany limitem ROUTE_VEHICLES_MAX; z tej samej przyczyny 2 lane-dead-end w podzamcze-2-0 trafiły do bazy skanu. Zgłoszenie agenta Lublina 20.12.
- Status: odłożone (20.12, rozrost Lublina wstrzymany)
- Pakiet właściciela: packages/sim

### G-1818 Łącznik Al. Unii na północ (897,-858 → 922,-827) bez pasów, krótszy niż MIN_ROUTE
- Ważność: S3 · Zasięg: jeden łącznik 40 m na gałęzi lublin-wschod
- Opis: Odcinek 40 m jest poniżej MIN_ROUTE (45 m), więc nie dostaje pasów ruchu; sonda: z nim najgorszy rewir patrolu 645 s. Gałąź lublin-wschod @ 390aa46e, zgłoszenie agenta Lublina 20.12.
- Status: odłożone (20.12, rozrost Lublina wstrzymany)
- Pakiet właściciela: tools/osm-import

### G-1819 Droga w94239557 z access=no trafia do ruchu
- Ważność: S4 · Zasięg: jedna droga przy Zamojskiej
- Opis: Import bierze w94239557 mimo access=no w OSM. Gałąź lublin-wschod @ 390aa46e, zgłoszenie agenta Lublina 20.12.
- Status: odłożone (20.12, rozrost Lublina wstrzymany)
- Pakiet właściciela: tools/osm-import

### G-1820 Cztery testy czerwone po imporcie Zamojskiej (lane-planner, tile-registry-parked, tile-registry-scenes, traffic-junctions)
- Ważność: S3 · Zasięg: gałąź lublin-wschod, poza bramkami
- Opis: lane-planner: inne pasy po przejeździe metrem; tile-registry-parked: kafel 2_-2 czyta zamojska-1-1, 3_-3 czyta bernardynska-1-0; tile-registry-scenes: 9,9 przy progu 6; traffic-junctions jak G-1821. Do naprawy przed PR-em gałęzi lublin-wschod @ 390aa46e.
- Status: odłożone (20.12, rozrost Lublina wstrzymany)
- Pakiet właściciela: packages/sim

### G-1825 Kierunkowskaz auta graczki: zmiana pasa poniżej 20 km/h gasi sygnał, prawy po rondzie w lewo nie gaśnie
- Ważność: S4 · Zasięg: auto graczki, jazda z klawiatury bardzo wolno i krążenie po rondzie z przeciwnym sygnałem
- Opis: Weryfikacja ADR-0134 E4 (20.12, sonda driveCar z HandSignal): (a) przy ≤20 km/h zmiana pasa z klawiatury na 3,5–4,5 m obraca kurs o 37–45°, ponad CANCEL_TURN 0,6 rad, i gasi sygnał w połowie manewru; (b) prawy włączony w trakcie krążenia w lewo nie gaśnie po zjeździe z ronda, a po ponad 326° krążenia gaśnie od razu (kąt przez ±π). Kierunek: próg kursu zależny od prędkości albo uzbrojenie tylko skrętem w stronę sygnału. Przy okazji spec e2e own-car-lamps nie sprawdza, że cofanie jest wyłączone przed hamowaniem.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-1836 Dwa auta na skrzyżowaniu hamują prawie do zera, gdy reguły skrzyżowania i ciał wskazują różne auta
- Ważność: S4 · Zasięg: ruch, skrzyżowania
- Opis: Fixer G-1657 (20.12): Al. Solidarności × Prusy, auto z Prusy 0,3 s później. yieldAtCrossing puszcza bliższe, giveWayToBody to, które nie zdąży stanąć; oba hamują (0 i 1,4 m/s) ok. 2,5 s, bez kolizji.
- Status: zgłoszone (20.12)
- Pakiet właściciela: packages/sim

### G-1839 Radiowóz staje przy aucie mijającym go z naprzeciwka i gubi graczkę
- Ważność: S3 · Zasięg: pościg Tessen, poziomy 2 i 3
- Opis: Weryfikacja 6f r2 (20.12): po minięciu auta z naprzeciwka radiowóz staje (0 m/s), potem jedzie 11,1 m/s wobec jej 12,8 m/s i ją gubi (D 150, 8 m/s; także poziom 2). Sondy: v-pit6f2-trace3/4.txt.
- Status: później: nie odtwarza się jako błąd gry (20.12, fixer): radiowóz staje przez gapAhead przed sedanem sondy 2,2–2,7 m od linii (próg 2,47 m), sedan zjeżdża z pasa (G-1858); do zamknięcia razem z G-1858; wcześniej: zgłoszone (20.12)
- Pakiet właściciela: packages/sim
- Poboczne fixera: 11,1 m/s, przy których radiowóz gubi graczkę jadącą 12,8 m/s, nie zależy od auta z naprzeciwka: limit 8 m/s pasa × SIREN_SPEED 1,4 (ADR-0116 §4); to decyzja projektowa, do pokazania użytkownikowi.
- Fixer G-1858 (21.12): poziom 3, ona i sedan 9 m/s, 140 m: radiowóz wyjechany 3,1 m na przeciwny pas hamuje do 0 m/s po 4,75 s przy sedanie 64 m przed nim, potem wraca 2,4 m na prawo od jej linii, nie gubi jej (19 m za nią); poziom 2: min. 8,25 m/s przy niej 9 m/s, 10,6 m/s przy 13 m/s (SIREN_SPEED). Kod policji, decyzja projektowa nadal otwarta
- Przegląd 22.12 (naprawione częściowo): #1988 naprawił tylko scenę testu (sedan trzyma pas). Notatka fixera z 21.12 już po tej poprawce: na poziomie 3 radiowóz nadal hamuje do 0 m/s przy sedanie z naprzeciwka 64 m przed nim (graczki wtedy nie gubi), a police-driver.ts i police-pursuit.ts od tamtej pory bez zmian (ostatni #1960). Limit 8 m/s x SIREN_SPEED 1,4 = 11,1 m/s (world/police-siren.ts:13) wobec jej 12,8 m/s też zostaje; to otwarta decyzja projektowa.
- Decyzja użytkownika 22.12: Szybciej zawsze: radiowóz trzyma tempo Seki już od poziomu 1, zwalnia w zakrętach i przy pieszych. Złoty hash tylko za osobną zgodą.

### G-1851 Skrytka Hebi przy blokadzie i celu z cechą paranoid nie ma okna drogi cichej
- Ważność: S4 · Zasięg: zlecenie skrytki Hebi, blokada, cecha paranoid
- Opis: G-1848 (g1848-raport): 4 z 20 seedów bez okna to cel paranoid (strażnik g0 omiata co 3 s, wzrok ×1,25); w 2 z nich g0 alarmuje przy skrzyni. Do decyzji: czy ADR-0110 §4 (droga cicha z oknami do wyczekania) obejmuje wariant paranoid.
- Status: zgłoszone (20.12)
- Pakiet właściciela: packages/sim
- Decyzja użytkownika 22.12: Cicha droga ma okno w każdym układzie, także przy celu paranoid. Złoty hash tylko za osobną zgodą.

### G-1852 Po upuszczeniu całego stosu fokus może spaść na body, gdy przycisk Upuść znika
- Ważność: S4 · Zasięg: ekwipunek, pad
- Opis: Poboczne G-1834 (g1834-raport): fokus wraca na Upuść po zamknięciu arkusza, ale po upuszczeniu całego stosu symulacja odświeża ekwipunek i przycisk może zniknąć; fokus znów na body, A nic nie robi. Niesprawdzone.
- Status: zgłoszone (20.12)
- Pakiet właściciela: packages/ui

### G-1853 Radiowóz: ciemny pas nad deską widoczny z fotela
- Ważność: S4 · Zasięg: radiowóz, widok z fotela, ADR-0131
- Opis: Z fotela kierowcy radiowozu widać duży ciemny pas nad deską rozdzielczą; był przed etapem 3b (zrzuty vehicle-shots). Znalezisko weryfikatora ADR-0131 3b (20.12).
- Status: zgłoszone (20.12)
- Pakiet właściciela: tools

### G-1855 Ziarna 1, 3 i 7 dają ten sam przebieg sceny blokady
- Ważność: S4 · Zasięg: testy sim, police-block-crew
- Opis: W blockScene (packages/sim/test/police-block-crew.test.ts) ziarna 1, 3 i 7 dają bit w bit ten sam przebieg, więc mediana z ziaren niczego nie uśrednia. Znalezisko weryfikatora G-1837 (20.12).
- Status: zgłoszone (20.12)
- Pakiet właściciela: sim

### G-1856 Auto graczki potrąca załogę blokady na Solidarności i Biernackiego
- Ważność: S3 · Zasięg: obława, blokada drogowa
- Opis: W scenie blokady na Solidarności i Biernackiego auto graczki przy przejeździe potrąca załogę radiowozu (fender, thrown). Tak samo na bazie origin/main, niezależne od G-1837. Sonda weryfikatora: scratchpad v-g1837-struck-base.txt (20.12).
- Status: zgłoszone (20.12)
- Pakiet właściciela: sim

### G-1859 Kierunkowskaz auta graczki gaśnie w trakcie długiego łagodnego łuku w stronę sygnału
- Ważność: S4 · Zasięg: auto graczki, kierunkowskazy (ADR-0134)
- Opis: Weryfikacja G-1841..43 (20.12): przy długim łuku w stronę sygnału z kołami poniżej 0,04 rad sygnał gaśnie po 34° łuku, jeszcze w trakcie. Tak samo przed zmianą (nie regres).
- Status: zgłoszone (20.12)
- Pakiet właściciela: engine

### G-1860 Kierunkowskaz gaśnie przy łuku i zmianie pasa w tę samą stronę albo dwóch zmianach pasa z rzędu
- Ważność: S4 · Zasięg: auto graczki, kierunkowskazy (ADR-0134)
- Opis: Weryfikacja G-1842 r2 (21.12): łuk w stronę sygnału (10..55°), potem zmiana pasa w tę samą stronę przy 15..20 km/h gasi sygnał w 8 z 16 przypadków (na main 14 z 16, nie regres); dwie zmiany pasa z rzędu (25 km/h, tap 0,9 s, przerwa 0,7 s, 9,6 m w bok) gaszą w 1 z 27.
- Status: zgłoszone (21.12)
- Pakiet właściciela: engine

### G-1861 Kosz na Krakowskim (−66,4; 61) przesunięty o 3 m wzdłuż ścieżki na rabatę (ADR-0094 E5)
- Ważność: S4 · Zasięg: jeden mebel
- Opis: Ruch ZoneRule z E5 wziął kierunek od ściany kiosku zamiast w poprzek ścieżki; kosz stoi na ciemnym podłużnym pasie ortofoto (rabata albo donica). Kurator 0094 E5 (k-0094-e5.md, wiersz T). Kontrola skanu do rozważenia: prop-move-along-way (ruch pod kątem < 45° do osi drogi lub ścieżki), baza 1.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (props, osm-import)
- ADR-0094 E5 w PR #1984

### G-1865 E2E_PORT 4173 wspólny dla agentów, reuseExistingServer może trafić na cudzy podgląd
- Ważność: S4 · Zasięg: lokalne e2e agentów równolegle
- Opis: playwright config: domyślny port 4173 z reuseExistingServer; dwa worktree z lokalnym e2e naraz mogą testować cudzy build. Fixer G-1864 mierzył na 4864. Do rozważenia port z worktree albo bez reuse poza CI.
- Status: zgłoszone
- Pakiet właściciela: e2e (QA), Infra

### G-1866 Spód Datsuna i radiowozu ma dziury: promienie z dołu przechodzą na wylot
- Ważność: S3 · Zasięg: auta Datsun i radiowóz, widok z dołu, auto na boku lub dachu
- Opis: Sonda underRays autora ADR-0131 3b r3: Datsun 258, radiowóz 854 promieni na wylot przez spód; stan sprzed 3b (Porsche po 3b: 0). Naprawa jak w 3b dla Porsche (oczy pod autem, podszycia).
- Status: zgłoszone
- Pakiet właściciela: packages/engine (vehicles), tools/city_vehicle_*
- 21.12 weryfikator 0131 3b r3 potwierdza: przestrzały spodu Datsuna i radiowozu sprzed 3b

### G-1867 Porsche: odłamek ciemnej listwy na oparciu fotela widoczny przez szybę z boku
- Ważność: S4 · Zasięg: jedno auto (Porsche), widok wnetrze-bok
- Opis: Po ADR-0131 3b (PR #1991) podszycie ciemnej listwy (trójkąty 3910 i 3919, własny teksel listwy) daje odłamek na oparciu, widoczny tylko z kamery testowej wnetrze-bok; z ulicy (bok, drzwi) niewidoczny, widoku z fotela w grze jeszcze nie ma. Poprawka wymaga decyzji o barwie wnętrza listwy. Zrzut: scratchpad/v-0131r3-seat.png
- Status: zgłoszone
- Pakiet właściciela: tools

### G-1869 Obława W-3: graczka za kierownicą bez heat odjeżdża, a załoga obławy wysiada
- Ważność: S3 · Zasięg: obława W-3, graczka w aucie
- Opis: Gdy graczka jest za kierownicą, a heat nie ma, załoga radiowozu obławy wysiada i idzie tropem, a graczka odjeżdża. Pościg autem obławy (np. heat 1 przy wzroku, jak przy patrolu) wymaga decyzji użytkownika. Zgłosił autor ADR-0116 6h.
- Status: zgłoszone
- Pakiet właściciela: sim
- Decyzja użytkownika 22.12: Pościg, gdy ją widzą: załoga widząca Seki w aucie zostaje w radiowozie i zaczyna pościg na poziomie 1, reszta szuka pieszo. Złoty hash tylko za osobną zgodą.
- Zgoda użytkownika 23.12 na złoty hash dla przyjętych zmian i napraw (docs/decyzje.md).

### G-1871 test:related: resolveImport nie rozwiązuje podścieżek eksportów pakietu (@seki/sim/lublin)
- Ważność: S3 · Zasięg: bramki autora, tools/test-related
- Opis: Zmiana chunks.json nie wybiera skyline-landmarks.test.ts, bo import przez podścieżkę eksportu pakietu (@seki/sim/lublin) nie jest rozwiązywany. Znalazł autor G-1862 (#1994). Pokrewne: wskazówka map:bake pojawia się też przy zmianie leg-clips/body-clips.generated.ts (nadmiar bezpieczny, S4).
- Status: zgłoszone
- Pakiet właściciela: tools

### G-1879 iOS: po rozmowie lub Siri gra zostaje bez dźwięku (AudioContext „interrupted”)
- Ważność: S3 · Zasięg: iPhone i iPad; do potwierdzenia na telefonie
- Opis: audio-context-host.ts resume() wznawia tylko stan suspended. Źródło: audyt kodu 22.12 (Z7, docs/plany/audyt-kodu-22-12.md).
- Status: zgłoszone
- Pakiet właściciela: engine (audio)

### G-1880 Wyciek nasłuchu Disturbance systemu ruchu przy każdym wczytaniu
- Ważność: S4 · Zasięg: sesja z wieloma wczytaniami; 6 nasłuchów po 5 wczytaniach
- Opis: traffic-system.ts:464 robi bus.on na wspólnym busie i go nie zdejmuje; każdy trzyma encje starego ruchu i rosnącą tablicę strzałów. Źródło: audyt kodu 22.12 (Z5, docs/plany/audyt-kodu-22-12.md).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1882 Komunikat „wczytano” ginie, gdy kafle mapy dochodzą asynchronicznie
- Ważność: S4 · Zasięg: wczytanie zapisu z innego miejsca mapy
- Opis: session-flow.ts:151 pokazuje toast przed replaceSimulation, które kasuje toasty. Źródło: audyt kodu 22.12 (D2, docs/plany/audyt-kodu-22-12.md).
- Status: zgłoszone
- Pakiet właściciela: app

### G-1885 Przytrzymanie F5 lub F9 zapisuje albo wczytuje w kółko
- Ważność: S4 · Zasięg: klawiatura
- Opis: main.tsx:327 nie sprawdza e.repeat. Źródło: audyt kodu 22.12 (D5, docs/plany/audyt-kodu-22-12.md).
- Status: zgłoszone
- Pakiet właściciela: app

### G-1886 Eksport zapisu może się urwać w Safari (revokeObjectURL po 0 ms)
- Ważność: S4 · Zasięg: Safari; do potwierdzenia
- Opis: main.tsx:147 zwalnia adres pliku od razu po kliknięciu. Źródło: audyt kodu 22.12 (D6, docs/plany/audyt-kodu-22-12.md).
- Status: zgłoszone
- Pakiet właściciela: app

### G-1887 Wczytanie w aucie zmienia obrót gracza, a w trakcie wsiadania pozycję o 1–3 m
- Ważność: S4 · Zasięg: zapis w aucie i w trakcie wsiadania; do rozstrzygnięcia, czy celowe
- Opis: Fuzz audytu: stan po wczytaniu różni się od zapisanego. Audyt wskazał też 33 eksporty bez użycia i nieaktualne komentarze „Transient, not saved” w sim/src/world/context.ts. Źródło: audyt kodu 22.12 (fuzz, docs/plany/audyt-kodu-22-12.md).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1894 Przy trzymanym skanerze pościg wygasa w czasie rzeczywistym, a ścigający zwalniają
- Ważność: S4 · Zasięg: poszukiwanie przez policję ze skanerem; szukanie mija ok. 1,7 raza szybciej
- Opis: crime-system.ts: tickHeat i runReinforcements dostają ctx.dt, reszta czas świata. Ta sama rozbieżność w routePose (ganger-ai), window-gunner, police-armed, police-stop. Klasa G-1863. Źródło: audyt kodu 22.12 (A6, docs/plany/audyt-kodu-22-12-ai-policja.md).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1897 Patrol bez drogi do graczki szuka jej od nowa w każdym kroku
- Ważność: S4 · Zasięg: patrol, który ją widzi, bez trasy; obok G-1394; koszt niezmierzony
- Opis: joinHunt i watchRoad (police-patrol-system.ts:91) wołają nearestPatrol 60 razy na sekundę bez odstępu ponowienia. Źródło: audyt kodu 22.12 (A9, docs/plany/audyt-kodu-22-12-ai-policja.md).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1899 Cały atlas nazw 1024×2048 idzie do karty graficznej przy każdej nowej nazwie
- Ważność: S4 · Zasięg: wejście w nową okolicę, do 19 nazw na jedno przejście w Starym Mieście; czas klatki niezmierzony, na telefonie możliwe S3
- Opis: map-signs.ts slotFor woła names.update() po każdym wierszu. Poprawka: jedna wysyłka na klatkę. Źródło: audyt kodu 22.12 (M2, docs/plany/audyt-kodu-22-12-miasto-npr.md).
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1900 Deszcz wznowiony w ok. 0,8 s po zatrzymaniu nie rusza
- Ważność: S4 · Zasięg: skok pogody albo bardzo krótkie wejście do wagonu
- Opis: rain-weather.ts:35: isStarted() jest prawdą po stop(), dopóki żyją krople; atrapa w teście działa inaczej niż Babylon. Źródło: audyt kodu 22.12 (M3, docs/plany/audyt-kodu-22-12-miasto-npr.md).
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1901 Lista passów kamery rośnie o pusty wpis przy każdym włączeniu efektu
- Ważność: S4 · Zasięg: trafienia, skan, zryw, hakowanie; 1 → 101 po 100 włączeniach
- Opis: gameplay-post.ts:140: attachPostProcess dopisuje na koniec, detach tylko zeruje wpis. Źródło: audyt kodu 22.12 (M4, docs/plany/audyt-kodu-22-12-miasto-npr.md).
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1902 Po zniknięciu budynku zostają przęsła prowadzące do niego
- Ważność: S4 · Zasięg: krawędź wczytanego obszaru
- Opis: map-city.ts:216: despawn odświeża komórki w 1 m, spawn w 34 m (SPAN_MAX). Źródło: audyt kodu 22.12 (M5, docs/plany/audyt-kodu-22-12-miasto-npr.md).
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1903 Shadery szyldów i poświat liczą pow z możliwej ujemnej podstawy i odwrócony smoothstep
- Ważność: S4 · Zasięg: ryzyko na części kart graficznych, nie widziane na urządzeniu
- Opis: pow bez max(x, 0.0) i smoothstep z pierwszym progiem większym od drugiego są w GLSL ES niezdefiniowane; możliwy NaN rozlewany przez poświatę. Źródło: audyt kodu 22.12 (M6, docs/plany/audyt-kodu-22-12-miasto-npr.md).
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1912 grid:verify daje „bez nowych”, gdy skan albo scan:diff padł
- Ważność: S3 · Zasięg: weryfikacja nowej siatki mapy; literówka w polu baza wystarczy
- Opis: verify.ts scan() nie sprawdza kodów wyjścia, przyjmuje stary raport i pomija klucze, które urosły (evaluate.ts:50). Źródło: audyt kodu 22.12 (N5, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/grid-verify

### G-1914 apk-fetch kasuje cudze podkatalogi, gdy dostanie wspólny katalog
- Ważność: S3 · Zasięg: podanie scratchpada zamiast <scratchpad>/apk-dl; dziś wołany bezpiecznie
- Opis: apk-fetch.sh:34 usuwa wszystkie starsze podkatalogi bez sprawdzenia nazwy. Poprawka: tylko katalogi o nazwie ze skrótu sha. Źródło: audyt kodu 22.12 (N7, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools

### G-1917 osm:fetch zapamiętuje odpowiedź 200 z błędem usługi w treści
- Ważność: S4 · Zasięg: do czasu --refresh
- Opis: fetch.ts:59 zapisuje do pamięci i manifestu przed odczytem. Źródło: audyt kodu 22.12 (N10, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-1918 Przerwane rozpakowanie danych GUGiK zostaje przyjęte jako pełne
- Ważność: S4 · Zasięg: gugik:fetch; --refresh zostawia lokalnie budynki usunięte w źródle
- Opis: gugik/src/fetch.ts:62. Poprawka: rozpakować obok i zamienić katalog. Źródło: audyt kodu 22.12 (N11, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/gugik

### G-1919 ci-wait i merge-pr mogą uznać CI za zielone, zanim powstaną zadania zależne
- Ważność: S4 · Zasięg: chwila po „What changed”; prawdopodobne, nie widziane
- Opis: Zielone znaczy: wszystkie istniejące sprawdzenia zakończone. Poprawka: wymagać znanych nazw zadań. Źródło: audyt kodu 22.12 (N12, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/orkiestracja

### G-1920 main-check: zielone przy 0 testów, pominięcie przy samych usunięciach, brak blokady wspólnego worktree
- Ważność: S4 · Zasięg: kontrola main po scaleniu
- Opis: main-check.sh:67–124. Poprawka: flock, 0 testów i usunięcia opisane wprost. Źródło: audyt kodu 22.12 (N13, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/orkiestracja

### G-1921 handoff po błędzie przeliczenia mapy wypycha przy ponowieniu mapę nieprzeliczoną
- Ważność: S4 · Zasięg: PR-y z mapą; też konflikt „zmieniony i usunięty” bez komunikatu
- Opis: handoff.sh:141 i 124. Poprawka: znacznik nieprzeliczonej mapy. Źródło: audyt kodu 22.12 (N14, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/orkiestracja

### G-1922 Tablica: confirm zapisuje wszystkie partie jako wysłane już po pierwszej
- Ważność: S4 · Zasięg: aktualizacja tablicy w kilku partiach; błąd status.sh lub gh daje pustą paczkę PR-ów
- Opis: refresh-board.py:257 i 159. Źródło: audyt kodu 22.12 (N15, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/orkiestracja

### G-1923 night.sh ucina plik stanu, gdy brakuje znacznika końca trybu nocnego
- Ważność: S4 · Zasięg: ręczna edycja pliku stanu
- Opis: night.sh:46. Poprawka: ciąć tylko przy obu znacznikach. Źródło: audyt kodu 22.12 (N16, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/orkiestracja

### G-1924 test:related pomija pliki nieśledzone i przyjmuje literówkę w ścieżce jako sukces
- Ważność: S4 · Zasięg: pnpm gates przed commitem
- Opis: related.ts:47: brak testu daje kod 0, --max bez liczby daje NaN. Źródło: audyt kodu 22.12 (N17, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/test-related

### G-1925 ci-scope nie uruchamia testów po zmianie samych skryptów, które te testy czytają
- Ważność: S4 · Zasięg: e2e.sh, merge-main.sh, bake-fixpoint.sh, .claude/settings.json; regresja wychodzi na main
- Opis: scope.ts:67. Poprawka: wpisy w READ_BY. Źródło: audyt kodu 22.12 (N18, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/ci-scope

### G-1926 ci.yml gubi kod wyjścia przy podziale testów, a pusta lista przechodzi
- Ważność: S4 · Zasięg: podział testów na zadania
- Opis: ci.yml:240: mapfile z podstawieniem procesu i --passWithNoTests; test-time compare kończy 0 bez artefaktów. Źródło: audyt kodu 22.12 (N19, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools, .github

### G-1927 hashes:check uznaje plik z samymi pominiętymi testami za zgodny
- Ważność: S4 · Zasięg: złote hashe
- Opis: hashes/src/check.ts:129. Poprawka: co najmniej jeden zaliczony test na plik. Źródło: audyt kodu 22.12 (N20, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/hashes

### G-1928 Skan kafli po padnięciu łączy klucze ze starym raportem, a log merge:main ma wspólną nazwę w /tmp
- Ważność: S4 · Zasięg: scan-tiles --changed i równoległe scalenia
- Opis: scan-tiles-cli.ts:88, merge-main.sh:99. Źródło: audyt kodu 22.12 (N21, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/glitch-scan

### G-1929 rej.py zapisuje rejestr wprost, bez blokady
- Ważność: S4 · Zasięg: przerwanie ucina plik, dwa procesy gubią wpis
- Opis: rej.py:58. Poprawka: plik tymczasowy z podmianą i flock. Źródło: audyt kodu 22.12 (N22, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: tools/rejestry

### G-1930 Budżet npr-perf przechodzi przy pustej klatce
- Ważność: S4 · Zasięg: e2e/npr-perf.spec.ts; prawdopodobne
- Opis: Budżet ma tylko górne progi. Poprawka: warunek drawCalls > 0. Źródło: audyt kodu 22.12 (N23, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: e2e

### G-1931 Test poprawki G-049 (reklama nad niższym budynkiem) niczego nie sprawdza
- Ważność: S4 · Zasięg: building-parts-plan.test.ts:62; przechodzi także po cofnięciu poprawki (mutacja)
- Opis: Dla use historic nie powstaje żadna reklama, więc asercja w pętli się nie wykonuje. Źródło: audyt kodu 22.12 (N24, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1932 Test neonów i hologramów w signage.test zawsze przechodzi
- Ważność: S4 · Zasięg: signage.test.ts:80; też asercja sekundy ≥ 0 w tools/czekaj/test/e2e.test.ts:28
- Opis: Porównuje z hologramami miasta, których jest zero. Źródło: audyt kodu 22.12 (N25, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: zgłoszone
- Pakiet właściciela: engine, tools

### G-1935 Kierowca wyrzucony przy kradzieży biegnie w powietrzu albo pod jezdnią
- Ważność: S3 · Zasięg: kradzież auta z ruchu na pochyłości; mediana największej różnicy 0,51 m, w 9 z 40 miejsc ponad 1 m, najwięcej 5,3 m
- Opis: ejected-driver.ts:156 trzyma stałą wysokość. Poprawka: wysokość z podłoża w każdym kroku. Źródło: audyt kodu 22.12 (R3, docs/plany/audyt-kodu-22-12-ruch-swiat.md).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1936 Przy limicie własnych aut znika to o najniższym numerze, a nie najdawniej zostawione
- Ważność: S4 · Zasięg: czwarte auto; może zniknąć właśnie opuszczone, na oczach gracza, z ciałem w bagażniku
- Opis: retireOldest sortuje po id. Poprawka: krok opuszczenia auta (także w zapisie). Źródło: audyt kodu 22.12 (R4, docs/plany/audyt-kodu-22-12-ruch-swiat.md).
- Status: zgłoszone
- Pakiet właściciela: sim, persistence

### G-1937 Włamanie do auta z ukrytym ciałem daje pusty bagażnik
- Ważność: S4 · Zasięg: zaparkowane auto z ciałem w bagażniku; mieści się drugie
- Opis: breakIn nie czyta flagi stowedTrunkFlag. Źródło: audyt kodu 22.12 (R5, docs/plany/audyt-kodu-22-12-ruch-swiat.md).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1938 Spłoszony kierowca nie zwalnia na zawrotce
- Ważność: S4 · Zasięg: strzał obok auta na zawrotce
- Opis: ADR-0133 P2b2, traffic-system: ograniczenie TURN_SPEED (l. 718) jest nadpisywane przez plan.speed * FLEE (l. 725). Przekazane autorowi gałęzi. Źródło: audyt kodu 22.12 (R6, docs/plany/audyt-kodu-22-12-ruch-swiat.md).
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1939 Deszcz nie zmienia przyczepności auta: parametr grip nie jest podawany
- Ważność: S4 · Zasięg: prowadzenie w deszczu; do decyzji użytkownika: podłączyć do pogody czy usunąć
- Opis: driveCar ma grip = 1, którego vehicle-system nie ustawia. Przy okazji: komentarz takeCar błędnie mówi o przenoszeniu prędkości (R8). Źródło: audyt kodu 22.12 (R7, docs/plany/audyt-kodu-22-12-ruch-swiat.md).
- Status: zgłoszone
- Pakiet właściciela: sim
- Decyzja użytkownika 22.12: Lekko śliska jezdnia: 10–20% mniej przyczepności w deszczu, tylko auto Seki, wartość z pomiaru. Złoty hash tylko za osobną zgodą.

### G-1942 Przycisk „Użyj” na dotyku zostaje wciśnięty, gdy zniknie pod palcem
- Ważność: S4 · Zasięg: telefon; następne stuknięcie nic nie daje
- Opis: UseButton jest odmontowany przed pointerup, więc VirtualPad trzyma interact. Źródło: audyt kodu 22.12 (K4, docs/plany/audyt-kodu-22-12-postacie-kamera.md).
- Status: zgłoszone
- Pakiet właściciela: ui

### G-1943 Przycisk kucania na dotyku świeci po wysiadce z auta
- Ważność: S4 · Zasięg: telefon
- Opis: pad.reset() przy zmianie driving nie zeruje crouchOn. Źródło: audyt kodu 22.12 (K5, docs/plany/audyt-kodu-22-12-postacie-kamera.md).
- Status: zgłoszone
- Pakiet właściciela: ui

### G-1944 Krople i syk aut słychać z pełną głośnością w metrze i pokojach
- Ważność: S4 · Zasięg: resztka po G-1048; syk po mokrym asfalcie gra też przy suchej pogodzie
- Opis: Ambience.schedule wysyła je do g.buses.ambience zamiast ambience.out. Źródło: audyt kodu 22.12 (K6, docs/plany/audyt-kodu-22-12-postacie-kamera.md).
- Status: zgłoszone
- Pakiet właściciela: engine (audio)

### G-1945 Trafienie w bezruchu przechyla kamerę bez wstrząsu
- Ważność: S4 · Zasięg: kamera po trafieniu stojącej bohaterki
- Opis: Wstrząs liczy sinusy z bobPhase, która rośnie tylko w ruchu. Źródło: audyt kodu 22.12 (K7, docs/plany/audyt-kodu-22-12-postacie-kamera.md).
- Status: zgłoszone
- Pakiet właściciela: engine (camera)

### G-1947 Jedna odmowa blokady kursora wyłącza ją do przeładowania strony
- Ważność: S4 · Zasięg: szybkie Esc i Wznów w Chromium; prawdopodobne, niesprawdzone w przeglądarce
- Opis: Odmowa inna niż brak gestu ustawia lockUnavailable na stałe. Źródło: audyt kodu 22.12 (K9, docs/plany/audyt-kodu-22-12-postacie-kamera.md).
- Status: zgłoszone
- Pakiet właściciela: engine (input)

### G-1948 Kąt widzenia skacze na ok. 1 s po wczytaniu w aucie
- Ważność: S4 · Zasięg: wczytanie zapisu w aucie
- Opis: Prędkość kamery pościgowej liczona z różnicy położeń, bez reset() w clear(). Źródło: audyt kodu 22.12 (K10, docs/plany/audyt-kodu-22-12-postacie-kamera.md).
- Status: zgłoszone
- Pakiet właściciela: engine (camera)

### G-1949 Za kierownicą kamera liczy te same promienie dwa razy
- Ważność: S4 · Zasięg: jazda; koszt niezmierzony
- Opis: CameraRig.update, a potem CarChase liczą promień do sceny i zasłonę ramienia. Źródło: audyt kodu 22.12 (K11, docs/plany/audyt-kodu-22-12-postacie-kamera.md).
- Status: zgłoszone
- Pakiet właściciela: engine (camera)

### G-1950 Szablony wyglądu tłumu nigdy nie są zwalniane
- Ważność: S4 · Zasięg: długa sesja; rozmiar niezmierzony
- Opis: templates w widokach tłumu rosną z każdym nowym wyglądem, także po clear(). Źródło: audyt kodu 22.12 (K12, docs/plany/audyt-kodu-22-12-postacie-kamera.md).
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1954 Mapa miasta: punkt GPS i śledzenie przestępstwa tylko myszą albo palcem
- Ważność: S4 · Zasięg: gra na padzie albo klawiaturze
- Opis: setWaypoint i karta przestępstwa mają tylko stuknięcie w SVG (packages/ui/src/citymap/city-map-panel.tsx:77, crime-layer.tsx:25), bez fokusu i klawisza. Źródło: audyt kodu 22.12 (U4, docs/plany/audyt-kodu-22-12-app-ui.md).
- Status: zgłoszone
- Pakiet właściciela: ui

### G-1957 Ekwipunek: klawisze działają na siatkę pod arkuszem wyrzucenia rzadkiego przedmiotu
- Ważność: S4 · Zasięg: obsługa ekwipunku z klawiatury
- Opis: ConfirmSheet nie bierze fokusu (packages/ui/src/inventory/actions.tsx:135), więc Enter zakłada broń pod arkuszem. Sonda potwierdza. Pokrewne G-1834 i G-1835. Źródło: audyt kodu 22.12 (U7, docs/plany/audyt-kodu-22-12-app-ui.md).
- Status: zgłoszone
- Pakiet właściciela: ui

### G-1958 Podgląd leczenia pomija perk Polowy medyk
- Ważność: S4 · Zasięg: gracz z perkiem
- Opis: healPreview (packages/ui/src/inventory/health-bar.tsx:7) liczy bez healScale: podgląd +30, leczy 45. Sonda potwierdza. Źródło: audyt kodu 22.12 (U8, docs/plany/audyt-kodu-22-12-app-ui.md).
- Status: zgłoszone
- Pakiet właściciela: ui

### G-1959 Przytrzymane E zamyka świeży sklep i kiosk albo bierze cały łup
- Ważność: S4 · Zasięg: E trzymane ponad pół sekundy
- Opis: Trzy nasłuchy nie sprawdzają e.repeat (packages/ui/src/metro/use-metro-kiosk.ts:48, shop/shop-panel.tsx:46, loot/loot-panel.tsx:23). Sonda potwierdza. Pokrewne G-1885. Źródło: audyt kodu 22.12 (U9, docs/plany/audyt-kodu-22-12-app-ui.md).
- Status: zgłoszone
- Pakiet właściciela: ui

### G-1960 Ponowny import tego samego pliku zapisu nic nie robi
- Ważność: S4 · Zasięg: powtórzony import po błędzie
- Opis: onChange nie zeruje wartości pola (packages/ui/src/menus/save-slots.tsx:70), więc przeglądarka nie wysyła zdarzenia dla tej samej ścieżki. Ślad w kodzie, bez próby w przeglądarce. Źródło: audyt kodu 22.12 (U10, docs/plany/audyt-kodu-22-12-app-ui.md).
- Status: zgłoszone
- Pakiet właściciela: ui

### G-1961 Pusta strona, gdy nie dojdzie główny moduł gry
- Ważność: S4 · Zasięg: zerwana sieć albo stara strona po wdrożeniu
- Opis: import głównego modułu w packages/app/src/boot.ts:37 nie obsługuje odrzucenia, brak ekranu ponowienia. Prawdopodobne, niesprawdzone w przeglądarce. Źródło: audyt kodu 22.12 (U11, docs/plany/audyt-kodu-22-12-app-ui.md).
- Status: zgłoszone
- Pakiet właściciela: app

### G-1963 Kamera po wczytaniu trzyma przeładowanie, odrzut i drgania z poprzedniej gry
- Ważność: S4 · Zasięg: wczytanie albo F9 w trakcie przeładowania, strzału lub wstrząsu
- Opis: CameraRig nie jest zerowany przez clear() renderera: po wczytaniu ruch kamery przeładowania trwa jeszcze do 2,9 s, zostają też odrzut i drgania. Ta sama klasa co G-1875 i G-1898. Znalezione przy ich naprawie (sonda autora).
- Status: zgłoszone
- Pakiet właściciela: engine

### G-1970 Radiowóz na końcu trasy patrolu obraca się w miejscu, gdy Seki patrzy
- Ważność: S3 · Zasięg: średni
- Opis: Weryfikator G-1873 (22.12): jednostka na końcu trasy patrolu, widziana, obraca się w miejscu o ok. 125 stopni w 5 s. Błąd starszy niż ta zmiana. Notatka: scratchpad v-g1873.md. Test przyjęcia: obrót widzianej jednostki tylko w ruchu, po łuku o promieniu skrętu auta.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1971 Wzorzec police-lanes-main bierze denser z kodu, który sprawdza
- Ważność: S4 · Zasięg: mały
- Opis: packages/sim/test/fixtures/police-lanes-main.ts importuje denser z src, więc porównanie z wzorcem nie widzi zmiany WAY_PIECE (mutacja na 60 przechodzi; weryfikator G-1873, 22.12). Propozycja: wzorzec z własną kopią stałej. Test przyjęcia: mutacja WAY_PIECE pada.
- Status: zgłoszone
- Pakiet właściciela: sim

### G-1986 Odświeżenie mapy kończy się na zielono, choć żadne źródło nie dało świeżych danych
- Ważność: S3 · Zasięg: .github/workflows/map-refresh.yml, tools/osm-import/src/fetch.ts (cotygodniowy przebieg)
- Opis: Ręczny przebieg 51044778891 po #2007 (22.12): mapy.geoportal.gov.pl nie przyjmuje połączeń z maszyny GitHuba (ConnectTimeout po 10 s), więc padły osm-fetch, nmpt-fetch i orto-fetch, a zadanie jest zielone z „No change of the map's data”. Raport mówi prawdę, ale nikt go nie czyta przy zieleni. Dwa braki: (1) nieświeże źródło nie daje czerwieni ani zgłoszenia, więc mapa może tygodniami stać w miejscu; (2) dane OSM nie zależą od geoportalu, a przepadają razem z nim, bo osm-fetch pobiera też rzeźbę terenu. Podobne zerwania były 21.12 (50783935623), 14.12 pobranie działało. Czas: 7 min pracy z limitu 60, bez pobrań. Otwieranie PR-a (przełącznik w ustawieniach) dalej niesprawdzone, bo nie było zmian.
- Status: potwierdzone
- Pakiet właściciela: tools, .github

### G-1995 Kolory skanera zostają na ekranie tytułowym po wyjściu z gry z włączonym skanerem
- Ważność: S4 · Zasięg: wczytanie, nowa gra, wyjście do tytułu
- Opis: Pole scanning zapisuje tylko krok gry (packages/app/src/session-loop.ts:39, 51), który na tytule nie idzie; main.tsx:272 wysyła je do renderera co klatkę. quitToTitle (session-flow.ts:92-98) go nie zeruje. Nieodtworzone. Osobne zlecenie obok H1 (plan, tabela C).
- Status: zgłoszone
- Pakiet właściciela: app

### G-1996 Czerwona winieta i znacznik trafienia migają po każdym zamontowaniu HUD-u, także po menu postaci
- Ważność: S4 · Zasięg: HUD
- Opis: Crosshair i HurtVignette reagują na samą wartość licznika przy montażu (packages/ui/src/hud/hud.tsx:56-69, 95-98), a liczniki hitMarker i hurtFlash tylko rosną. HUD odmontowuje menu postaci, tytuł i ładowanie (game-ui.tsx:62). Wystarczy wcześniejsze trafienie. Nieodtworzone. Osobne zlecenie obok H1 (plan, tabela C).
- Status: zgłoszone
- Pakiet właściciela: ui

### G-1997 Toasty z pierwszej klatki po wczytaniu gasną pod ekranem ładowania
- Ważność: S4 · Zasięg: wczytanie, nowa gra, wyjście do tytułu
- Opis: Zegar 4,5 s rusza przy wystawieniu (packages/app/src/controllers/shared.ts:6, 39), a pierwsza klatka idzie przed ekranem ładowania (session-flow.ts:151-152), na którym HUD nie jest rysowany (game-ui.tsx:62). Przy dłuższym ładowaniu gracz ich nie zobaczy. Osobna przyczyna obok G-1882. Osobne zlecenie obok H1 (plan, tabela C).
- Status: zgłoszone
- Pakiet właściciela: app

### G-1998 Muzyka walki z poprzedniej gry gra do 7 s po wczytaniu
- Ważność: S4 · Zasięg: wczytanie, nowa gra, wyjście do tytułu
- Opis: combatUntil i overdriveUntil w packages/engine/src/audio/music.ts:18, 29-30 zależą tylko od czasu, a replaceSimulation (packages/app/src/session-flow.ts:140-153) nie wywołuje niczego z dźwięku, co by je skasowało. Nieodtworzone. Osobne zlecenie obok H1 (plan, tabela C).
- Status: zgłoszone
- Pakiet właściciela: engine, audio

### G-1999 Raster postaci przed kamerą TPP nie wraca po wczytaniu w to samo miejsce
- Ważność: S4 · Zasięg: wczytanie, nowa gra, wyjście do tytułu
- Opis: Hipoteza z kodu. despawn ustawia figurę na pełną (packages/engine/src/renderer/character-views.ts:302), a BodyFade.amount zostaje i woła onChange tylko przy zmianie (packages/engine/src/camera/body-fade.ts:58), więc przy tym samym celu nowa figura jest pełna. Nieodtworzone. Plan H1: etap P2.
- Status: zgłoszone
- Pakiet właściciela: engine, camera

### G-2000 e2e models.spec: test VRoid blisko limitu 150 s, a shard 2 blisko limitu 25 min
- Ważność: S3 · Zasięg: CI e2e shard 2, każdy PR z e2e
- Opis: Na wolnej maszynie w #2014 (22.12, job 157592508087) test przekroczył 150 s w sampleNow (e2e/helpers.ts:93), ponowienie wydłużyło shard ponad 25 min i GitHub przerwał zadanie, choć 10 testów przeszło. Na main ten sam test trwa 84–126 s (do 84% limitu przy zasadzie 75%), shard 810–1181 s (do 79%). Kierunek: krótsza scena i start gry w models.spec albo równiejszy podział shardów, bez wyższych limitów.
- Status: częściowo (28.12, #2143); wcześniej: w naprawie (27.12); wcześniej: potwierdzone
- Pakiet właściciela: e2e (QA)
- 28.12, #2143: start gry w beforeAll z własnym limitem 90 s, w pierwszym CI kroki 0,05 i 13,1 s. Zostaje drugi test pliku (Rynek, 1,6 min z 5) i najdłuższa część e2e: 17 z 25 min.

### G-2001 Alchemia, dach pawilonu: torba Hebi obok Rena jest poza zasięgiem gracza
- Ważność: S3 · Zasięg: jedno miejsce, akt II
- Opis: Według pomiaru z karty lokacji alchemia-pawilon-dach (przesmyk 0,97 m między dachem zaplecza a dachem trójkąta) gracz nie dojdzie do torby stash:targ-roof w (431,3; -2,7). Osiągalność Rena sprawdza alchemia-pavilion.test.ts. Znalezione w przeglądzie ADR 22.12 (ADR-0102), z odczytu karty; naprawa zaczyna od testu dojścia do torby, a gdy test przejdzie, poprawia się tylko kartę.
- Status: zgłoszone
- Pakiet właściciela: sim (content)

### G-2002 CI: Unit tests (2) dobija do 20 minut limitu zadania
- Ważność: S3 · Zasięg: PR-y szeroko dotykające sim
- Opis: W #2010 zadanie Unit tests (2) trwało 19,1 min, a w #2015 wszystkie 330 plików przeszło (1172 s) i GitHub przerwał je po 20 min 2 s, już po wysłaniu wyników. Pozostałe części trwały 9-17 min, więc podział jest nierówny. Do zrobienia: wyrównać podział według czasów (ADR-0109) i skrócić najdłuższe pliki; limitu zadania nie podnosić. Pokrewne: G-1981, G-2000.
- Status: częściowo (28.12, #2143); wcześniej: w naprawie (27.12); wcześniej: potwierdzone
- Pakiet właściciela: tools, .github
- 28.12, #2143: pierwszy przebieg z nowym podziałem: części 13, 14, 17, 11, 10 i 10 min z 20. Część 3 nadal sięga 85% limitu; sprawdzić po kilku przebiegach main i odświeżyć file-times.
- 28.12: arm-clip (492 s, bez zapisanego czasu) przerywał część 1 w #2166 po 20 minutach; podzielony na trzy pliki, czasy nowych plików dopisane ręcznie z przebiegu #2165. Po kilku pełnych przebiegach main odświeżyć test-time:refresh; traffic-junction-drive (460-661 s) to następny kandydat do podziału.
- 29.12 (#2179): osiem części testów jednostkowych, bo z siedmiu na wolnych maszynach trwały 18,4-19,1 z 20 min.

### G-2004 „Spróbuj ponownie” przy liście zapisów: za niski przycisk na telefonie i brak śladu po kolejnej porażce
- Ważność: S4 · Zasięg: telefon; nieodczytana lista zapisów
- Opis: Znalezisko weryfikatora G-1878 (pomiar w Chromium 667 × 375): przycisk ma 32 px wysokości, cel dotyku to 44 px. Gdy ponowienie też się nie uda, ekran się nie zmienia, więc gracz nie wie, że coś się wydarzyło. Dodatkowo Firefox starszy niż 115 w trybie prywatnym pokaże „nie odczytano” zamiast pustych miejsc (z kodu).
- Status: potwierdzone
- Pakiet właściciela: ui, app

### G-2008 Po braku kafli ekran ładowania ma tylko Przeładuj
- Ważność: S4 · Zasięg: wczytanie po aktualizacji mapy, gdy kafle nie przyjdą
- Opis: Ekran ładowania nie daje wtedy powrotu do tytułu; pilnuje tego test do decyzji B3c8d4. Druga część: uszkodzony stan ink przy gotowych kaflach pokazuje toast z surowym angielskim błędem (loadAsync w save-controller.ts). Znalezione przy H1 P1 (22.12).
- Status: częściowo (28.12, #2163; zostaje powrót do tytułu z ekranu ładowania, czeka na decyzję); wcześniej: zgłoszone (22.12, autor H1 P1)
- Pakiet właściciela: packages/app (controllers)
- 22.12, weryfikator H1 P1: to samo przy uszkodzonym zapisie z dociąganymi kaflami: ekran błędu daje ponowienie i tytuł, bez powrotu do trwającej gry.
- 28.12: druga część (surowy angielski błąd) w naprawie na fix/okna-strzalki.

### G-2021 Drobiazgi po zmianie klawisza radia i Entera w oknach
- Ważność: S4 · Zasięg: radio, lista sterowania, okno czekania z klawiatury
- Opis: Uwagi weryfikatora paczki G-1982 (22.12): przytrzymany Enter zamyka okno czekania, a powtórzenie klawisza kartę pod nim (contract-card.tsx:109, brak e.repeat); lista sterowania nie ma klaksonu; telefon pokazuje N, choć pod otwartym telefonem N nie działa; stare B w komentarzach radio-controller.ts:27, ui/src/intents.ts:216, wave2.test.ts:226; akcja, której klawisz domyślny jest zajęty, zostaje pusta bez komunikatu; brak testu karty pojawiającej się już pod oknem.
- Status: zgłoszone
- Pakiet właściciela: ui

### G-2039 Tekstury postaci migoczą z 10 m, bo modele nie mają mipmap
- Ważność: S3 · Zasięg: wszystkie postacie z plików VRoid
- Opis: Próba KTX2: próbniki w plikach VRM mają filtr LINEAR, więc gra nie tworzy mipmap. Miara migotania przy ruchu kamery z 10 m: 5,22 w dzień, 3,41 w nocy, tak samo dla PNG, ASTC i BC7. Mipmapy to ok. 1/3 pamięci więcej (z KTX2 ok. 19 MiB na obsadę). Do obejrzenia w grze.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2040 Test pamięci tekstur i limity ADR-0076 liczą mipmapy, których gra nie tworzy
- Ważność: S4 · Zasięg: packages/engine/test/model-textures.test.ts, ADR-0076
- Opis: 299,0 MiB z testu to w karcie 224,25 MiB. Limit 300 MiB jest przez to ostrzejszy, niż zakładano. Rozstrzygnąć razem z włączeniem KTX2 i decyzją o mipmapach.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2042 Zacięcie 850 ms przy pierwszym obrocie na Rynku (telefon)
- Ważność: S2 · Zasięg: telefon użytkownika, jakość high, Rynek 20:00: obrót postaci od Trybunału w stronę Bramy Krakowskiej
- Opis: Pomiar użytkownika 23.12 (?quality=high&tlum=panel&tekstury=ktx2): najdłuższa klatka 850 ms w oknie 952 klatek o średniej 31,5 ms. Kawałki miasta wczytują się według odległości od kamery (cell-stream.ts), a kierunek patrzenia nie ma na nie wpływu, więc podejrzenie pada na pierwsze rysowanie siatek i materiałów, których kamera na starcie nie widziała: ładowanie do karty graficznej albo kompilacja. Rozgrzewka startu (start-prep.ts) rysuje klatki tylko z jednego kierunku. Przyczyna niepotwierdzona. Pokrewne: G-793 (zmiana dzielnicy). Test przyjęcia: pełny obrót na Rynku zaraz po starcie bez klatki ponad 100 ms na telefonie, a w teście silnika brak nowych kompilacji i buforów przy obrocie.
- Status: częściowo (29.12, #2189): miasto trzyma mniej danych i bufory aut mają tylko auta w zasięgu; najdłuższa praca w klatce w marszu 693 → 201 ms bez karty graficznej. Zostają: kilka nowych postaci w jednej klatce (G-2249), pierwszy obrót na Rynku i pomiar na telefonie
- Pakiet właściciela: packages/engine (renderer)
- Próba ?tlum= przenosi postać na Rynek dopiero po starcie gry (crowd-trial.ts), więc rozgrzewka startu odbyła się w innym miejscu; w zwykłej grze zacięcie może być mniejsze albo wypaść gdzie indziej. Do sprawdzenia także dojście na Rynek pieszo i szybka podróż.
- Pomiar 23.12 ze 128 osobami próby: klatka 468 ms przy nieruchomej kamerze (użytkownik potwierdza), więc sam obrót nie tłumaczy wszystkich zacięć. W wariantach bez tłumu, z 46 osobami i z KTX2 najdłuższa klatka w oknie to 52, 65 i 54 ms, z dzisiejszym tłumem 141 ms.
- Telefon 24.12: trzy klatki 144-219 ms bez nowych programów, buforów i tekstur; w dwóch dłuższych ponad 120 ms leży poza krokiem i rysowaniem (ADR-0079).
- Analiza 24.12: na maszynie pełne odśmiecanie sterty (1,2-1,8 GB) daje parę długich klatek bez obiektów GL; kierunek: mniej alokacji (sprężyny) i mniejsza sterta (geometria miasta w zwykłych tablicach). Zacięcia przy pierwszym obrocie to nie wyjaśnia.

### G-2053 Test traffic-bodies-beside przekracza próg czasu na wolnej maszynie CI
- Ważność: S4 · Zasięg: bramka „Unit test time”, packages/sim
- Opis: Ziarna 2, 3, 6 i 1 idą jako pierwsze i trwają ok. 9 s, następne ok. 6 s; na wolnym runnerze 15-18 s z limitu 20 s (#2053, 23.12), a bramka liczy tempo shardu 1,11 zamiast ok. 1,5. Do sprawdzenia: skąd 3 s nadwyżki pierwszych ziaren (profil) i czy tempo shardu ma się liczyć z mediany plików zamiast obecnego odniesienia. Bez podnoszenia limitu.
- Status: częściowo (28.12, #2143); wcześniej: w naprawie (27.12); wcześniej: zgłoszone
- Pakiet właściciela: tools/test-time, packages/sim (testy)
- 28.12, #2143: test podzielony na dwie części minuty, lokalnie 3,9 s. Nadwyżka pierwszego przypadku w pliku znika na wielu rdzeniach (7,6 wobec 6,9 s), a na jednym wraca (8,1–8,3 wobec 6,4–7,4 s); przyczyna (kompilacja kodu na początku pliku) nieudowodniona.

### G-2054 Klip postoju idleM3 zgina postać i odwraca głowę
- Ważność: S3 · Zasięg: co piąty mężczyzna w mieście
- Opis: Zdrowy w postoju pochyla się o 31° i patrzy w ziemię, głowa skręca do 98° w bok. Ciężko ranny bez broni skręca klatkę do 126° i pochyla się do 115°. Zmierzone sondą na klipie przy weryfikacji postaw walki (23.12), tak samo w bazie. Do sprawdzenia: zamiana klipu albo wycinek bez oglądania się.
- Status: zgłoszone
- Pakiet właściciela: packages/engine/src/renderer/clips

### G-2055 Ogłuszenie bez ciosu w toku szarpie stawami
- Ważność: S3 · Zasięg: każdy ogłuszany z wolnymi rękami i seria ogłuszeń
- Opis: Ogłuszony z wolnymi rękami, bez trwającego ciosu: nadgarstek skacze o 22-32 cm na klatkę (ranny 40 cm). Drugie ogłuszenie w trakcie pierwszego, 9 klatek po nim, przesuwa staw o ok. 46 cm (w bazie 27-40). G-2052 naprawia tylko cios ucięty ogłuszeniem. Miara: skok stawu najwyżej 15 cm na klatkę, jak w G-2052.
- Status: zgłoszone
- Pakiet właściciela: packages/engine/src/renderer/clips

### G-2073 Przechodnie w czynnościach mają buty 2-6 cm w podłodze
- Ważność: S3 · Zasięg: palenie, telefon, rozmowa, picie, sprzedaż
- Opis: Na main 5-7 cm, na gałęzi paczki G-2057 2-6 cm: poziomowanie stóp (levelToes) jest w czynnościach wyłączone. Pomiar kontroli paczki, 24.12.
- Status: potwierdzone
- Pakiet właściciela: Rendering / NPR

### G-2076 W chwycie i w scenie pobudki stopa trzyma skręt ze stania
- Ważność: S4 · Zasięg: chwyt i pobudka Seki
- Opis: poseWake i animateGrab nie zwalniają palców stopy (looseToes): skręt do 26 stopni w chwycie i do 13 w pobudce. Pomiar kontroli paczki G-2057, 24.12, na jej gałęzi.
- Status: potwierdzone
- Pakiet właściciela: Rendering / NPR

### G-2077 But wisi 5-9 cm nad ziemią, gdy w chodzie obie stopy powinny stać
- Ważność: S3 · Zasięg: chód wszystkich postaci
- Opis: Pomiar autora paczki G-2057, 24.12; tylny but ok. 6 cm nad ziemią także w klęku z karabinem. Miejsce: ground.ts i klipy nóg.
- Status: potwierdzone
- Pakiet właściciela: Rendering / NPR

### G-2080 W chodzie w kucki kostka zgina się do 61 stopni
- Ważność: S4 · Zasięg: wszyscy w chodzie w kucki
- Opis: Po paczce G-2057 kostka dochodzi do 59-61 stopni, wcześniej ok. 3, ale but tonął w podłodze. Na zrzutach kontroli wygląda naturalnie. Kontrola 2 paczki, 24.12.
- Status: potwierdzone
- Pakiet właściciela: Rendering / NPR

### G-2081 W klęku z karabinem goleń Kaito odchodzi 18 cm w bok, but wskazuje w bok
- Ważność: S4 · Zasięg: klęk z karabinem, postój 2, Kaito
- Opis: Na main but też był skręcony, goleń nie. Kontrola 2 paczki G-2057, 24.12.
- Status: potwierdzone
- Pakiet właściciela: Rendering / NPR

### G-2082 Kolano klęczącego Kaito wisi ok. 20 cm nad ziemią
- Ważność: S4 · Zasięg: klęk wysokich postaci
- Opis: Wysokość kucania wynika z wysokości oczu w symulacji, więc u wysokich postaci tylne kolano nie sięga ziemi. Tak samo przed paczką G-2057. Pomiar autora i kontroli, 24.12.
- Status: potwierdzone
- Pakiet właściciela: Rendering / NPR

### G-2083 Klęk mężczyzny i Seki droższy o 6-8% po paczce butów
- Ważność: S4 · Zasięg: pozowanie klęku
- Opis: Cel zlecenia +2%, kontrola 2 zmierzyła +7,9% u mężczyzny i +6,1% u Seki (ok. 3 µs na postać); suma wszystkich póz -5,4%. Luki testów niskiej wagi: brak looseToes przy wstawaniu z ragdolla, opuszczanie bioder w turnOverFeet, pełne ściąganie buta w przejściu. 24.12.
- Status: potwierdzone
- Pakiet właściciela: Rendering / NPR

### G-2084 Brama Krakowska za niska o 27% i z przejazdem obok osi łuku
- Ważność: S2 · Zasięg: Stare Miasto, Brama Krakowska r7224409, główna trasa
- Opis: Wysokości wieży i ośmioboku pochodzą z levels (3,2 m na piętro), nie z pomiaru: szczyt 29,5 m zamiast 40,3, okap wieży 16,7 zamiast 21,2, gzyms ośmioboku 22,5 zamiast 29,9, blanki 10,0 zamiast 11,6 (NMPT GUGiK i zdjęcia użytkownika 24.12, sprawdzone niezależnie). Przejazd 3,6 × 4,2 m skośnie, do 2 m obok osi łuku 4,15 × 3,9 m. Wymiary i elementy: docs/plany/brama-krakowska-odczyt.md, etapy: docs/plany/brama-krakowska-dziedziniec.md.
- Status: potwierdzone (zdjęcia użytkownika i NMPT, 24.12)
- Pakiet właściciela: engine (mapcity/landmarks), sim (content/lublin), tools/osm-import
- Test przyjęcia: wysokości z odczytu ±0,5 m; przejazd na osi łuku ±0,2 m; kontrola skanu landmark-height: szczyt zabytku różny od NMPT o najwyżej 15%

### G-2085 Wróg bez warty zostaje obrócony tam, gdzie ostatnio patrzył, po tropie dalej od swojego miejsca albo po samym widoku Seki
- Ważność: S4 · Zasięg: wrogowie bez warty, tropy dalej niż 0,3 m od posterunku i przyjazny wróg, który widzi Seki bez szukania
- Opis: Kontrola G-2078/G-2079, 24.12: po powrocie od tropu odchylenie 0,37-1,42 rad; przyjazny, który zobaczy Seki na posterunku, zostaje 0,64 rad obok; na wpół zobaczona w ostatnim kroku szukania 0,70 rad (HoldPosition). Tak samo przed poprawką. Luka testu: mutacja w track (ganger-perception.ts), w której widok Seki kończy tylko szukanie w miejscu, przechodzi; brakuje testu przyjaznego przy tropie poza posterunkiem.
- Status: potwierdzone
- Pakiet właściciela: AI / NPC

### G-2087 Drobne wady nadbudów 2077 przy klinice po drugiej ocenie
- Ważność: S4 · Zasięg: Hotel Vanilla, Jarzmo, Gołębnik, tylko za ?look=elewacje
- Opis: Oceny P3b, 24.12 (#2072): pomarańczowa kapsuła świeci zza wazonu attyki (kapsuly.ts, lodger); kratownica Jarzma ginie na tle nieba, brak rąbka; lampa pod Jarzmem czyta się jak kostka w powietrzu, wysięgnik kończy się 25 cm pod blokiem (jarzmo.ts:203); szyby serc brązowe w dzień (shader, P3a-3); skarpa i drabina Gołębnika przecinają bryłę sąsiada; w Kapsułach z 2 piętrami zbiornik nad pustą komórką wisi (poza dzisiejszą mapą). Nad dachami za mało tablic wobec wzoru. Testy: 6 z 27 mutacji kontroli przechodzi (jasność i kierunek ścian Akweduktu, plama lampy, kolory prętów, szyb Jarzma).
- Status: częściowo (#2204: szyby serc w dzień, kolory i płyty ścian; zostają bryły: skarpa i drabina Gołębnika, zbiornik nad pustą komórką Kapsuł); wcześniej: częściowo (P3b-2: kapsuła zza wazonu, lampa pod Jarzmem, rąbek kratownicy i sześć mutacji testów zrobione; reszta w P3a-3); wcześniej: potwierdzone
- Pakiet właściciela: Rendering / NPR

### G-2099 Blokada policji liczy w zwolnieniu dojazd bez skali czasu
- Ważność: S4 · Zasięg: pościg 3+ gwiazdek przy skanerze i przyspieszeniu
- Opis: police-block.ts, beforeHer porównuje czas dojazdu radiowozu z jej czasem bez worldTimeScale, więc blokada może zostać wybrana, choć jednostka nie zdąży. Kontrola ADR-0136 4a, z kodu, 25.12. Naprawa razem z tempem pościgu (ADR-0116 6i).
- Status: później
- Pakiet właściciela: packages/sim
- Test przyjęcia: wybór blokady przy skali 0,6 i 0,3: jednostka dojeżdża przed nią

### G-2100 Opadanie płachty (cel nauki fartucha) wchodzi w spodnie pod paskiem
- Ważność: S4 · Zasięg: drape.hung: klęk 23 i 108 cm2, siad 7; plik postaci 0
- Opis: Płótno rozciąga się też o 4,9 cm w staniu; uwzględnić w ADR-0132 E3f PR 2. Przy okazji: luz dżinsu stoi w dwóch miejscach (materials/dzins.json luz_mm i basewear.THIGH), test wiąże tylko bawełnę
- Status: zgłoszone
- Pakiet właściciela: tools/blender/garments
- Test przyjęcia: test_wzor.py Kneel

### G-2102 Auto rzucone zderzeniem w zwolnieniu jedzie dalej i mocniej rani leżącego niż bez zwolnienia
- Ważność: S4 · Zasięg: radiowóz albo auto uderzone autem Seki w skanerze lub przyspieszeniu (ADR-0136 etap 4b)
- Opis: Skutek przyjętej reguły: auto trzyma prędkość widoczną, więc wolniej ją traci. Bok 25 m/s, 3 s przyspieszenia: 44 zamiast 10 m drogi. Leżący 1,2 m przed sedanem uderzonym z 10 m/s ginie, bez zwolnienia zostaje mu 46 HP (na main było 19 HP w skanerze i śmierć w przyspieszeniu). Wyrównanie wymagałoby nagłego hamowania na oczach gracza. Do etapu 5, razem z lotem pieszego w czasie gracza. Tam też luki w testach z kontroli: vehicle-system.ts counts w kroku uderzenia pary, world-car.ts contactOf przy pieszym w ruchu, strike.ts carVel.x i uszkodzenie auta, run-over.ts droga koła, saved-cars.ts pionowa składowa vel.
- Status: później
- Pakiet właściciela: sim

### G-2103 Na telefonie co najmniej co dwudziesta klatka trwa trzy odświeżenia (p95 52 ms), choć procesor ma zapas
- Ważność: S3 · Zasięg: Rynek 20:00, high, telefon użytkownika (Mali-G925), pomiar 25.12
- Opis: Po odchudzaniu procesor zajmuje 19,9 ms, a klatka 30,6 ms i p95 52 ms (przed: 26,5, 29,5 i 41). Średnia pasuje do dwóch odświeżeń po 16,2 ms, p95 do trzech. Podejrzani: karta albo GpuPacer, który opuszcza całe odświeżenie. Bez kreski i bufora geometrii p95 37 ms. Rozstrzyga etap 0b planu docs/plany/odchudzanie-miasta.md.
- Status: potwierdzone
- Pakiet właściciela: engine
- Przyczyna znana (26.12, ?koszt=karta na telefonie): klatkę trzyma karta graficzna, 35,5-48,4 ms pracy na klatkę 31,5 ms; GpuPacer jej nie blokuje. Połowa pikseli -6,5 ms, bez kreski i bufora geometrii -6,4 ms. Naprawa: K1-K3 w docs/plany/odchudzanie-miasta.md, potem równe 30 kl./s.
- 26.12 (#2109, B1): zaparkowane i jadące auta wysyłają na kartę tylko to, co widać: Krakowskie 11,41 do 6,29 mln trójkątów na klatkę, dach 11,13 do 6,02, Rynek bez zmian. Czeka na pomiar użytkownika na telefonie: ?quality=high&crowd=off&koszt=karta i &koszt=karta,ulica.
- Piąty pomiar (26.12, Rynek): klatka 29,0 ms, p95 50-54; kosztują przebiegi kreski i cienia kontaktowego, a drugie rysowanie miasta mieści się w szumie; równe 30 kl./s bez zgubionej klatki; meble spoza kadru 1,1 ms. Tabela w ADR-0079.
- Szósty pomiar (26.12, Krakowskie, ciepły telefon): klatka 37,5 ms, p95 56-63; trzyma ją GpuPacer, 3 klatki w locie dają 30,8 ms i p95 49; równe 30 kl./s nie trzyma się (50% klatek na 3 odświeżenia). Naprawa C1 w docs/plany/odchudzanie-miasta.md: trzecia klatka w locie i puste odświeżenia bez przygotowania klatki.
- C1 w grze (27.12, #2113): trzecia klatka w locie po 60 klatkach w czasie. Czeka na pomiar użytkownika na telefonie w obu miejscach i na ocenę, czy sterowanie nie reaguje wolniej.

### G-2108 Pręty kurtyn neonów wiszą w bryle budynku
- Ważność: S4 · Zasięg: 27 kurtyn, 378 z 8878 prętów w mapie; z ?look=elewacje, tak samo przed P3b-2
- Opis: Pomiar z kontroli P3b-2 (25.12): 378 prętów kurtyn neonów leży wewnątrz brył budynków, więc świecą zza ściany albo przez nią przechodzą. Przy okazji: w canyon-plan.ts szukanie drugiej ściany przez połowienie i próg SPAN_MIN nie mają testu (obie mutacje przeszły).
- Status: potwierdzone
- Pakiet właściciela: engine

### G-2109 Oranżeria i opaski nadbudów: drobiazgi po przyjęciu P3b-2
- Ważność: S4 · Zasięg: oranżeria przy klinice i nadbudowy, tylko za ?look=elewacje
- Opis: Kontrola domknięcia #2094 (26.12): opaski dniem nadal za liliowe (nadmiar błękitu spadł o jedną trzecią, cel połowa); cienkie pionowe smugi żeber tylnej ściany w skrajnych szybach oranżerii z 9 i 12 m; warunki lz < hit.x (lampa) i z0 > rows[0] (bliższa osoba) w greenRoom, packages/engine/src/npr/toon-panes.ts, bez testu. Bliższa osoba widziana stromo z góry może zniknąć w połowie szyby (z kodu, nie obejrzane). Do P3a-3.
- Status: zgłoszone
- Pakiet właściciela: Rendering / NPR

### G-2111 Testy generatora fartucha (test_chains.py, test_garments.py) nie są w bramkach ani w CI
- Ważność: S3 · Zasięg: tools/blender/garments/test
- Opis: Puszcza je tylko autor zmiany ręcznie, razem ok. 20 minut. Zmiana w generatorze może zepsuć plik postaci bez czerwonej bramki.
- Status: zgłoszone
- Pakiet właściciela: tools

### G-2112 Maszt lampionów przy kościele nie ma kolizji
- Ważność: S4 · Zasięg: deptak, x 394,8, z -89,9, tylko ?look=elewacje
- Opis: Stoi 0,66 m od muru; gracz i przechodnie przejdą przez niego. Zmiana P3b-3 nie rusza symulacji, więc kolizję trzeba dodać w danych mapy, gdy elewacje staną się domyślne.
- Status: potwierdzone
- Pakiet właściciela: sim

### G-2113 Fartuch Moriego w kucaniu ma mały rożek przy pasku nad podniesionym udem
- Ważność: S4 · Zasięg: Mori na nowym ciele (E7), tylko kucanie
- Opis: Brzeg płachty stoi 4,6-4,9 cm ponad pasem (wzór najwyżej 0,4), z boku widać spód. Cieńsze udo obniża go do 3,9 cm, ale w siadzie pokazuje do 3,7 cm2 spodni. Użytkownik zgodził się na to 26.12; wraca przy okazji zmian w płachcie (płaszcz próbny, E3d).
- Status: potwierdzone
- Pakiet właściciela: engine

### G-2114 Przekazanie startu gry i adresu plików do opcji renderera bez testu w Node
- Ważność: S4 · Zasięg: packages/app/src/main.tsx, gameRendererOptions(boot, document.baseURI)
- Opis: Atrapa BabylonRenderer w character-textures.test.ts pomija argumenty, więc pomyłkę w main.tsx łapie dopiero e2e. Tak samo było przed krokiem 1 areny (ADR-0144).
- Status: potwierdzone
- Pakiet właściciela: app

### G-2115 Farba: brak testów kolejności malunku i zakresu sterczyn zamku
- Ważność: S4 · Zasięg: packages/engine/src/renderer/mapcity/landmarks/castle.ts (pinnacles, const from), npr/toon-shader.ts (WALL_COAT_GLSL przed PANES_PAINT_GLSL)
- Opis: Kod jest dobry, ale mutacje przechodzą: from = 0 nadpisałoby znak elewacji wszystkiego, co leży w siatce przed sterczynami, także bez ?look=; zamiana kolejności dwóch wstawek zmieniłaby odcień ram okien nadbudów. Znalezione w kontroli P1d-1.
- Status: potwierdzone
- Pakiet właściciela: engine

### G-2116 Ciosy wręcz trafiają, choć pięść albo pałka zatrzymuje się w powietrzu przed celem
- Ważność: S3 · Zasięg: ciosy pięścią Seki i pałką osiłka Hebi, widoczne z boku i z przodu; pozostałe bronie białe i kopnięcia nie sprawdzone
- Opis: Arena mechanik, sytuacja cios (26.12, polecenie użytkownika, żeby dopisać): pierwsza pięść Seki kończy ok. 30 cm przed tułowiem Hebi, druga ok. 80 cm (Hebi już się cofnął), pałka Hebi ok. 40 cm od jej głowy; błysk trafienia i odchylenie są, więc trafienie liczy symulacja. Odległości to szacunek z klatek, przed poprawką zmierzyć na wierzchołkach. Trafienie rozstrzyga meleeReach (packages/core/src/combat/melee.ts): odległość środków minus promień celu wobec zasięgu broni, a klip ciosu o odległości do celu nie wie. Kierunek: przy ciosie dosunąć obraz atakującego albo ramię do celu, bez zmiany zasięgu i obrażeń; zmiana zasięgu należy do decyzji użytkownika. Powtórzenie po wejściu kroku 2 areny: pnpm podglad --arena cios --out <katalog>.
- Status: potwierdzone
- Pakiet właściciela: Rendering / NPR
- Zasięgi w symulacji (packages/core/src/items/catalog.ts): pięści 1,5 m, pałka 2,2 m, liczone od środka atakującego do brzegu ciała celu, więc cios trafia dalej, niż sięga ramię z klipu.

### G-2117 Przedramię Hiny i Nao w biegu oraz ręce rannej Hany idącej bokiem wchodzą w ubranie
- Ważność: S4 · Zasięg: Hina i Nao (dzieci) w biegu, najwięcej przy 4,2 m/s i w biegu tyłem; Hana ranna w kroku w lewo
- Opis: Trzecia kontrola paczki rąk (26.12), pomiar na wierzchołkach: Hina i Nao przedramię 5-11 mm w ubraniu (main 0-1); Hana lewa dłoń 12 mm i prawe przedramię 16 mm w spódnicy (main dłoń 45, przedramię 10). Test autora przy 3,5 m/s tego nie zgłasza. Miejsce: packages/engine/src/renderer/arm-clear.ts i arm-room.ts.
- Status: potwierdzone
- Pakiet właściciela: Rendering / NPR

### G-2121 Kucający za murkiem wystaje głową nad jego górę
- Ważność: S4 · Zasięg: strzelcy Hebi i Tessen za niską osłoną 1,2 m; arena oslona 2,30 s, oslona-ranny 1,95 s
- Opis: 27.12, paczka G-2120: staw głowy kucającego jest na 1,20 m, a skulone ciało w symulacji ma 1,26 m, więc czubek głowy widać nad murkiem i da się go trafić. Kierunek: niższy kuc za osłoną w pozie i w ciele symulacji razem; zmienia trudność, więc z pomiarem trafień przed i po.
- Status: potwierdzone
- Pakiet właściciela: engine, sim

### G-2122 Seki kuca w symulacji cztery razy szybciej niż na obrazie
- Ważność: S4 · Zasięg: chowanie się Seki za niską osłoną; arena oslona
- Opis: 27.12, paczka G-2120: w symulacji jest na dole po 0,22 s, na obrazie po ok. 0,9 s, bo klęknięcie gra własnym tempem (ADR-0090 pkt 15). Przez ok. 0,7 s widać ją nad murkiem, choć już jest osłonięta. Kierunek: szybszy klip, gdy chowa się pod ostrzałem.
- Status: potwierdzone
- Pakiet właściciela: engine

### G-2123 Podgląd postaci: po arkuszu kilku postaci następne dostają obce tekstury
- Ważność: S4 · Zasięg: tools/character-preview, gdy po Seki wczyta się Hana; w grze nie sprawdzane
- Opis: 27.12, kontrola G-2104: Kaito i Tetsu w koszulce z X i ze skórą na nogawkach, Mei i Hina z cudzymi rękami. Tak samo przed poprawką rąk. Arkusz jednej postaci jest dobry. Najpierw sprawdzić, czy to samo zdarza się w grze przy wymianie obsady w tłumie.
- Status: w naprawie (27.12); wcześniej: potwierdzone
- Pakiet właściciela: tools, engine
- 27.12: arkusz ciala z sześcioma postaciami naraz (Seki, Hana, Kaito, Tetsu, Mei, Hina) ma dobre tekstury przed poprawką #2140 i po niej, więc błędu nie odtwarza; pilnuje go test model-textures. Zamknąć po obejrzeniu kolejnych wczytań w jednej otwartej stronie podglądu.

### G-2132 Start gry ma zadanie głównego wątku trwające ponad 2 s
- Ważność: S3 · Zasięg: każde wejście do gry; na telefonie niezmierzone
- Opis: Profil z G-622 (Chromium bez GPU, start 13,4 s): najdłuższe zadanie 2,1 s, w tym wypiek rekwizytów ulicy 0,76 s i programy karty ok. 0,5 s; dalej klik Start 1,2 s oraz grunt i bufory aut 0,8 s. Kierunek: podzielić wypiek rekwizytów na klatki albo wypiec go wcześniej.
- Status: częściowo (27.12, 2128 scalony: etap ulic ok. 1 s, kurtki przed pokazaniem gry; najdłuższe zadanie, pierwsze rysowanie, nadal ponad 3 s w SwiftShaderze); wcześniej: w naprawie (27.12); wcześniej: zgłoszone (27.12)
- Pakiet właściciela: engine
- Kontrola 27.12 (runda 2) nie przyjęła: bez ok. 3 s etapu ulic kurtki dwóch gangsterów Hebi ubierają się już w trakcie gry; start jest krótszy w 4 z 6 par, wolniejszy w 2. Runda 3, wąska: start czeka na ubrania w drodze.

### G-2133 Teren wczytany po świetle neonów zostawia bruk bez światła
- Ważność: S4 · Zasięg: ?look=neony, tylko gdy kawałek terenu przyjdzie po policzeniu światła
- Opis: spawn i despawn terenu w map-city.ts nie wołają neon.touch, więc blok bruku zostaje ciemny do następnego odświeżenia (sonda: 0,000 zamiast 0,357). W marszu, dwóch jazdach i dwóch skokach z ponad 2,5 km z kolejnością wczytywania z gry nie wystąpiło.
- Status: zgłoszone (27.12)
- Pakiet właściciela: engine

### G-2134 Światło neonów na pomostach mostów bierze wysokość terenu
- Ważność: S4 · Zasięg: ?look=neony, 23 z 163008 naroży bruku, najwyżej 2,0 m przy (2421, 323)
- Opis: neon.heightAt czyta teren, a nie pomost mostu, więc światło na moście liczy się z niższego miejsca.
- Status: zgłoszone (27.12)
- Pakiet właściciela: engine

### G-2142 Próbny płaszcz: kreska w kucaniu, koszt i wrażliwość pół na chwilę startu, do zamknięcia przed wejściem do gry
- Ważność: S3 · Zasięg: postacie w płaszczu (Kurosawa, Ume, część mieszkańców), dopiero po ich wejściu do gry
- Opis: Płaszcz (ADR-0132 E3f, PR #2130) zamknięty jako narzędzie na zlecenie użytkownika z 27.12. Zostaje: (1) czarna kreska przy pasie w kucaniu u kobiety, ponad 1 cm w 20 z 84 klatek, do 2,5 cm; (2) koszt 0,50-0,87 ms na płaszcz i 18-27 ms raz przy przyjściu postaci, cel 0,5 ms; (3) przesunięcie startu o jedną klatkę 1/60 s zmienia położenie pół do 561 mm w szybkim zwrocie; kroki spoza 1/30 s do 73 mm; (4) packages/engine/src/renderer/sheet-net.ts advance(): opór liczy się z nowego kroku zamiast poprzedniego (skutek ok. 0,1 mm); (5) sheet-chains.ts show(): zanik światła w zagięciu bez testu. Obraz i koszt pokazać użytkownikowi przed wejściem do gry.
- Status: odłożone (27.12, do etapu E8b)
- Pakiet właściciela: engine

### G-2143 Radiowóz na wezwaniu stoi za przeszkodą na Grafa przy dużym ruchu, choć objazd wolno
- Ważność: S4 · Zasięg: Grafa S 258-290, porzucone auto na pasie, duży ruch
- Opis: Kontrola G-1802, ziarna 202-204: w 3 z 4 przejazdów radiowóz stał do końca pomiaru (S 258-278), na main tak samo; w prześledzonym obok stały na prawym pasie dwa auta ruchu, przyczyna nieustalona. U autora 5 z 6 długich postojów na Biernackiego jest 36-44 m za zaparkowanym radiowozem, też bez przyczyny. Dane: v3-rad-*.out w kopii roboczej (gałąź proby/generator-22-12).
- Status: częściowo (27.12, #2139); wcześniej: w naprawie (27.12); wcześniej: zgłoszone (27.12)
- Pakiet właściciela: sim
- 27.12, dwie kontrole paczki radiowozu: postoje zostają na Biernackiego S 488 (za zaparkowanym radiowozem) i S 1045 (koniec pasa tras 111 i 112), al. Tysiąclecia S 467-469 (kolejka trasy 70), 3 Maja S 142 (117 s), Ruska S 258 (106 s), Lubartowska S 616 (102 s), Narutowicza S 103 (trasa 8, za autem trasy 9, 99 s). Radiowóz i auto ruchu potrafią stać naprzeciw siebie, dopóki gracz patrzy. Droga na Lubartowskiej S 600-630 biegnie ok. 17 s poza jezdnią.
- 27.12: także Biernackiego S 449 (trasa 70, wezwanie S 480), 108-110 s w 5 z 8 scen, przed zmianą 103-112 s.

### G-2147 Ślizg buta i resztki przeskoków przy puszczaniu gałki i ciosie w klatce zatrzymania
- Ważność: S4 · Zasięg: Seki na padzie albo dotyku, szybkie zatrzymaj-ruszaj; cios zaczęty w klatce zatrzymania
- Opis: Zostaje po #2136 (tabele w opisie PR, sekcja Znane): but, który stoi, sunie przy szybkim zatrzymaj-ruszaj do 121 cm bez broni (main 88), średnio z biegu 35 cm; cios w klatce zatrzymania: kostka 15-25 cm (main 67-77); prosty klatkę po ruszeniu do 18,6 cm (main 37); prędkość drgająca do 25 cm (main 33). Bez testu: drugie puszczenie w tym samym przejściu (offAgain), feet > 0.99 przy throughTo, gait w strikes.
- Status: zgłoszone (27.12)
- Pakiet właściciela: packages/engine/src/renderer/clips

### G-2152 Odbicia lampionów i kurtyn w mokrym bruku gasną przy kamerze pochylonej o 14-22°, a z lewej strony widać jasne strzępy
- Ważność: S3 · Zasięg: ?look=full, noc, deszcz, deptak; high i medium
- Opis: Ocena obrazu P1c (27.12), najważniejsza wada przyjętego obrazu: między 14° a 22° pochylenia kamery odbicia kurtyn i większości lampionów gasną do gładkiego fioletu, zostają pojedyncze ostre różowe pręty, a z lewej strony kadru białawe skośne strzępy. Druga kontrola kodu: linia leaves.x w npr/wet-mirror.ts (front ucięty górą kadru) nie ma testu i przy ścianie 3 m od oka, kamera 0,5 rad w dół, daje 7 fałszywych próbek z 1101, do 11° od lustra. Propozycja oceny: siła odbicia do 0 na ostatnich 15 % wysokości kadru źródła, w to miejsce smuga w barwie źródła o sile co najmniej 0,4.
- Status: w PR; wcześniej: zgłoszone
- Pakiet właściciela: engine (npr/wet-mirror)

### G-2153 Mokra ulica w pełnej mocy: brak różu przed NEON KOI, mało odbić na Rynku, odbicia witryn mocniejsze od szyb
- Ważność: S4 · Zasięg: ?look=full, noc, deszcz; NEON KOI, Rynek, klinika, OBRĄCZKI
- Opis: Różnice wobec wizji po przyjętym P1c (27.12): próg NEON KOI L 0,12 h286 zamiast h325-335; cztery turkusowe szyby zlewają się w jedną taflę; p90 bruku przed kliniką 0,62 wobec 0,36 we wzorze; Rynek nas. 0,14 (cel 0,25); środek deptaka od strony KOI L 0,20 (cel 0,16); lila plama przed OBRĄCZKAMI; zielonkawy ślad przed SIECIĄ PLASTER; czarna kropkowana linia 1 px przez odbicia; mgła na low L 0,37 (cel 0,30). Zmierzyć ponownie w ocenie wzorcowego fragmentu klinika-Neon Koi.
- Status: później
- Pakiet właściciela: engine (npr/wet-*, neon-field, neon-air)

### G-2156 Przechodzień po ciosie bez pozycji pięści trzyma dłoń w spodniach
- Ważność: S4 · Zasięg: przechodnie po uderzeniu, do 37 mm (ganger 20 mm)
- Opis: Zgłosił autor E4 28.12, z testu pozycji rąk; w kontroli niepowtórzone. Przed poprawką sprawdzić miernikiem, który czyta wszystkie osiem wag punktu.
- Status: zgłoszone
- Pakiet właściciela: packages/engine/src/renderer

### G-2157 Testy ciał generatora test_body_poses.py i test_body_end_poses.py są czerwone na main, a CI ich nie puszcza
- Ważność: S3 · Zasięg: tools/blender, ciała tlum-tega i najtęższe kobiece, ręka Nobu
- Opis: Na czystym main 164f458eb: skóra przez ubranie 1,07 cm (tlum-tega) i 1,34 cm (najtęższe ciało kobiece) przy progu 0,9; ręka Nobu 3,28 cm w ciele przy progu 0,1. Ustalić, od której zmiany padają (podejrzenie: poprawki rąk #2114), i czy widać to w grze. Pokrewne: G-2111.
- Status: potwierdzone
- Pakiet właściciela: tools/blender
- 28.12 (kontrola E3d): w tych samych testach są jeszcze dwie porażki, 0,92 i 1,05 cm przy progu 0,9; liczby takie same na main i na gałęzi E3d.

### G-2158 Skan vehicle-skin-remnant bierze skórkę auta z pamięci po samej nazwie
- Ważność: S4 · Zasięg: tools/glitch-scan/test/vehicle-pieces.ts, gałąź fix/szybsze-testy
- Opis: Dwa pliki GLB z różną skórką o tej samej nazwie dałyby wynik zależny od kolejności kontroli. Dziś wynik skanu jest bez zmian. Kontrola paczki wolnych testów 28.12.
- Status: zgłoszone
- Pakiet właściciela: tools

### G-2161 Lampa, pod którą później pojawi się pomost mostu, zostawia plamę światła na terenie
- Ważność: S4 · Zasięg: 3 z 1337 lamp stoją przy pomoście z innego kawałka mapy; dziś bez widocznego skutku
- Opis: halo-parts.ts (packages/engine/src/renderer/mapcity) liczy lampę od nowa tylko tam, gdzie wcześniej nie było żadnego gruntu. Pomost, który dojdzie po terenie, jej nie odświeży: w sondzie plama została na 1,24 m zamiast na 2,24 m. Sprawdzić przed dodaniem nowych mostów. Niezależna kontrola #2146 (28.12).
- Status: potwierdzone
- Pakiet właściciela: packages/engine

### G-2162 Stok może ucinać plamy reflektorów aut prostą linią
- Ważność: S4 · Zasięg: auta na ulicach ze spadkiem, noc
- Opis: Plamy z vehicle-headlight-plan.ts leżą na płaszczyźnie kół, tak jak plamy latarni przed G-2101. Z kodu, bez pomiaru i zrzutu (autor #2146, 28.12). Wzór naprawy: arkusz na gruncie z lamp-pool.ts, ale auto jedzie, więc najpierw zmierzyć, czy to widać.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2169 Drugi radiowóz pojawia się tuż przy autobusie trasy 13 i w niego uderza
- Ważność: S4 · Zasięg: wezwanie na trasie 70, ziarno 11, mały ruch; S 1627
- Opis: Kontrola #2149 (28.12): jedna scena z 93, 13,2 kJ, na bazie jej nie ma.
- Status: zgłoszone
- Pakiet właściciela: packages/sim

### G-2173 Ruch tkanek dorosłych ciał z generatora szarpie przy przestawieniu postaci o mniej niż 0,4 m
- Ważność: S4 · Zasięg: postacie z generatora, jeszcze nie w grze
- Opis: isCut w packages/engine/src/renderer/tissue-bones.ts (JUMP 25 m/s na klatkę) nie łapie małych przestawień: jednorazowo 10,9 mm na brzuchu zamiast 6,3, także po powrocie z ukrycia (character-models.ts pomija update). Potrzebny nowy start po ukryciu. Luki testów: obrót kości modelu oddanego do puli w biegu (model-library.ts resetPose), zerowanie pictures, zasięg wag w tkanka.py. Z kontroli kodu E3d.
- Status: później
- Pakiet właściciela: packages/engine, tools/blender (ADR-0132 E7)

### G-2174 W rozmowie telefonicznej telefon wchodzi w głowę postaci
- Ważność: S3 · Zasięg: wszystkie postacie rozmawiające przez telefon, najgorzej Hana, Hina i Kurosawa
- Opis: W klipach phoneTalk i phonePace dłoń podchodzi do policzka bliżej, niż gruby jest telefon: skóra głowy jest w telefonie w 902 z 3360 chwil (35 postaci), u Hiny do 47 mm. Próba z 28.12 (chwyt za przedni brzeg, commit f6727859e w fix/postacie-drobne) wyjmuje telefon z głowy, ale wkłada go w bark i ubranie w 611 z 910 chwil (main 28), więc została odrzucona. Potrzebna drobna zmiana pozy ręki albo inny klip; test musi mierzyć głowę, szyję, bark, klatkę i ubranie. Sondy: v-pd3-sonda-bark w plikach roboczych sesji. Zmiana ruchu ręki wymaga zgody użytkownika (decyzja 27.12).
- Status: potwierdzone
- Pakiet właściciela: engine

### G-2175 Okulary z wariantu wyglądu stoją daleko przed twarzą, a zauszniki wystają poza głowę
- Ważność: S4 · Zasięg: Sachiko, Mika, Kurosawa
- Opis: Widać z bliska na zdjęciach z kontroli G-2032 (28.12), tak samo na main. Pokrewne: G-2034 (rozmiar dodatku z czaszki zamiast ze wzrostu).
- Status: zgłoszone
- Pakiet właściciela: engine

### G-2176 Światło neonów na postaciach (?look=postacie): do sprawdzenia i poprawy przed włączeniem dla gracza
- Ważność: S4 · Zasięg: wszystkie postacie nocą przy szyldach, tylko z przełącznikiem postacie
- Opis: Z kontroli #2156: (1) po zgaszeniu szyldu barwa blednie do bieli przy sile 0,15 i mniejszej; (2) ludzie siedzący w siatce mebli nie dostają światła; (3) z 30 m kontrast sylwetki z tłem spadł o 5% (0,170 na 0,162, jedno zdjęcie na wersję), do powtórzenia z szumem kadru; (4) brak filmu 60 kl./s i miary migotania kropek na spódnicy i linii na włosach; (5) dłonie w widoku z pierwszej osoby najpewniej bez światła (z kodu).
- Status: później
- Pakiet właściciela: engine

### G-2177 Obrys skanera zalewa wskazaną postać jednym kolorem i pomija dodatki ubrania (kamizelka)
- Ważność: S4 · Zasięg: postać wskazana skanerem
- Opis: Zauważone przy pracy nad światłem na postaciach, na zdjęciu z gry; tak samo na main.
- Status: zgłoszone
- Pakiet właściciela: engine

### G-2178 Radiowóz na Rondzie Mohyły zwalnia do ok. 1,5 m/s na ciasnych łukach
- Ważność: S4 · Zasięg: Rondo Mohyły, trasy 79 i 80, wezwanie
- Opis: Po #2158 kierowca na pustym pasie przejeżdża rondo o 2,7-3,7 s wolniej (11,4 na 14,1 s i 10,9 na 14,6 s), bo trzyma linię na łukach 3-5 m. W grze na trasie 80 mediana 21,0 na 22,3 s, bez uderzeń. Znalazła druga kontrola #2158.
- Status: później
- Pakiet właściciela: sim

### G-2179 Dłoń wroga Hebi, fixera i felczera wchodzi w chodzie do 6 mm w udo
- Ważność: S4 · Zasięg: ganger, fixer i ripperdoc w chodzie po wejściu tułowia z klipów; w biegu 0
- Opis: Kontrola G-2110 (28.12): 3,3-5,8 mm w 2-7 klatkach na 60-70. To samo u wszystkich 12 zmierzonych wrogów z męskim rigiem (Hebi z puli, Tessen), do 5,9 mm; przechodnie 0. Przyczyna sprawdzona próbą: rig tej grupy jest męski już przy budowie, więc fitUpper dopasowuje ręce na klipie mężczyzn, a resztę obsady na klipie kobiet, gdzie wychodzi 0 mm. Pod spodniami raczej niewidoczne. Poprawka zmienia kąty rąk o ok. 1,5 stopnia, więc potrzebuje zgody użytkownika na ruch.
- Status: zgłoszone
- Pakiet właściciela: engine

### G-2184 Jezdnia Cichej i Dolnej Panny Marii szersza niż w Lublinie: ściana i słupki stoją w asfalcie
- Ważność: S4 · Zasięg: Cicha (x −184…−175, z 203…230), Dolna Panny Marii (z −199…−194); T-447
- Opis: Cicha: gra rysuje 6,0 m (po 3,0 m od osi OSM), a ściana w55897112 stoi 2,1-2,2 m od osi, więc budynek zachodzi na jezdnię o ok. 0,8 m. BDOT10k ma tu 3 m z osią ok. 0,5-0,9 m na zachód od osi OSM, a asfalt w klasach ortofoto przy z 211-227 kończy się ok. 0,2-1,2 m na wschód od osi. OSM ma lanes=2 bez szerokości, a pomiar w300663409 jest wstrzymany (HELD w tools/orto/src/widths-city.ts, G-802), więc 6 m nie pochodzi z pomiaru. Dolna Panny Marii: gra rysuje 7,2 m jak BDOT10k, do 3,6 m od osi, a słupki OSM n12997741709 i n12997741710 stoją 2,6 i 2,5 m od osi, ok. 1 m w asfalcie. Na ortofoto 2025-04 asfalt kończy się ok. 2,3 m na wschód od osi, zgodnie ze słupkami. Tak było przed G-2163; pasy ruchu omijają te bryły od G-2163 (T-446).
- Status: zgłoszone (28.12, kontrola G-2163)
- Pakiet właściciela: tools/osm-import, tools/orto (szerokości ulic), z kuratorem
- Test przyjęcia: przekrój jezdni gry przy z 205, 217 i 226 (Cicha) nie wchodzi w obrys w55897112, a przy z −197,5 i −194,6 (Dolna Panny Marii) oba słupki stoją poza jezdnią

### G-2187 Zwykły ruch zahacza nadwoziem o bryły na Dolnej Panny Marii i Cichej
- Ważność: S4 · Zasięg: Dolna Panny Marii przy (327,0; -171,2) i (329,0; -171,7); Cicha przy ścianie w55897112
- Opis: Dolna: 0,08-0,15 m w bryle, tak samo przed G-2163 i po nim. Cicha: hatchback 0,43-0,51 m w ścianie (przed G-2163 0,98-0,99). Przyczyna na Cichej pokrewna G-2184 (za szeroka jezdnia).
- Status: zgłoszone
- Pakiet właściciela: packages/sim

### G-2189 Figury z oplotem ubrań wczytują się dłużej: pomiar ubrania przy każdym pliku
- Ważność: S4 · Zasięg: cloth-room.ts, skin-under.ts; pierwsze pojawienie się postaci
- Opis: Po G-2110 każde wczytanie pliku postaci mierzy ubranie 0,1-0,25 s (bez GPU). Kandydat: zapamiętać wynik na plik albo policzyć go w narzędziu.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2192 Seki przesunięta obok końca cienkiej ściany, gdy środek mija go o 2,5 cm
- Ważność: S4 · Zasięg: slides w beside-car.ts, 1 z 238 układów
- Opis: Reszta po G-2181 (28.12). Ta sama reguła przepuszcza ją obok słupka, więc poprawka wymaga nowego progu w regułach ruchu.
- Status: zgłoszone
- Pakiet właściciela: packages/sim

### G-2193 Skóra leżącego po upadku na twarz do 8,8 cm w ziemi
- Ważność: S3 · Zasięg: zabici i ogłuszeni po upadku do przodu
- Opis: Pomiar kontroli paczki ciał (28.12): Mori i Tetsu po ruchu 8,5–8,8 cm, Kurosawa 10,8, spódnica Hany 15 cm. Przed paczką ciał było 14–20 cm. Golenie i buty są już na ziemi (G-2155).
- Status: częściowo (29.12, #2196): ogłuszony (#2190), zabity w chwycie i osuwający się jak ogłuszony mają dłonie na ziemi; zostaje G-2257 i leżący na plecach G-2251, oba za zgodą; wcześniej: częściowo (29.12, #2190): ogłuszony padający na brzuch ma dłonie najwyżej 0,3 cm w ziemi w leżeniu i wstawaniu, 1,2 cm po drugim powaleniu. W naprawie: zabity osuwający się jak ogłuszony i zabity w chwycie. Bez zgody: prawa dłoń przy zwykłym wstawaniu po powaleniu, do 4,5 cm; wcześniej: zgłoszone
- Pakiet właściciela: packages/engine
- 29.12 (#2177): skóra leżących 39 postaci z nazwą -3 do +2 cm. Zostają: dłonie ogłuszonych (12 postaci lewa, Goro i Sabu prawa, wymaga zgody użytkownika), przechodnie bez własnego podniesienia (do 11 cm po powaleniu), spódnice i włosy, plecak leżącego na plecach (Hina, do 12 cm), but Kiku i Sachiko 4 cm nad ziemią.
- 29.12: użytkownik zgodził się unieść rękę w leżeniu po ogłuszeniu i na początku wstawania („Tak unieś rękę”); film przed scaleniem.

### G-2196 Skóra Moriego przebija spodnie na kolanie leżącego
- Ważność: S4 · Zasięg: Mori po upadku
- Opis: Widać na klatkach paczki ciał (28.12). Nowe ciało Moriego (ADR-0132 E7) może to usunąć; sprawdzić po nim.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2198 Plecak grafitowy Nao w słońcu wygląda na jasnoszary
- Ważność: S4 · Zasięg: Nao w dzień, z 4–8 m
- Opis: Ocena obrazu plecaka (29.12): na plecaku ok. (105, 111, 131) wobec (60, 64, 84) na przyjętym arkuszu; to światło sceny. Propozycja: ciemniejszy grafit o 15–20%.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2199 Włosy w biegu chowają się pod plecak
- Ważność: S4 · Zasięg: Hina, Nao, kobiety z długimi włosami i plecakiem
- Opis: Ocena obrazu plecaka (29.12): w chodzie końce włosów leżą na klapie, w biegu wchodzą pod plecak, kolejność się odwraca.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2201 Bufory nienoszonych wersji plecaka zostają do końca sceny
- Ważność: S4 · Zasięg: packages/engine/src/renderer/backpack.ts
- Opis: Wersje kroju i odległości, których nikt już nie nosi, zostają w scenie. Liczba jest ograniczona (w sondzie 12 geometrii, 20,9 tys. wierzchołków) i nie rośnie w kolejnych rundach, więc to nie wyciek.
- Status: zgłoszone
- Pakiet właściciela: engine

### G-2205 Długość upadku stojącego po strzale z tyłu skacze o 0,8 s przy milimetrach różnicy
- Ważność: S4 · Zasięg: stojąca Mei i postacie podobnego wzrostu
- Opis: Próg downTo w death-clips.ts: przy różnicy wysokości bioder rzędu milimetrów upadek trwa 0,4 albo 1,2 s. Tak samo przed #2172. Znalezione w kontroli #2172.
- Status: potwierdzone
- Pakiet właściciela: packages/engine

### G-2207 Okno, które pada przy otwieraniu z przechwyconą myszą, zostawia menu pauzy zamiast gry
- Ważność: S4 · Zasięg: komputer, tylko gdy okno zgłosi błąd już przy otwarciu
- Opis: Okno po błędzie się zamyka (G-2190), ale przeglądarka zwalnia mysz i gra pokazuje pauzę. Znalezione w kontroli #2171.
- Status: zgłoszone
- Pakiet właściciela: packages/app

### G-2208 Stale padające menu pauzy jest nieosiągalne
- Ważność: S4 · Zasięg: tylko przy powtarzalnym błędzie samego menu pauzy
- Opis: Po błędzie menu się zamyka i przy każdej próbie pada znowu, więc nie da się wejść do ustawień ani zapisu z menu; gra i autozapis działają. Znalezione w kontroli #2171.
- Status: zgłoszone
- Pakiet właściciela: packages/ui

### G-2209 Karta zlecenia w oknie 1024 x 501 pokazuje mniej treści niż w oknie o wysokości 500
- Ważność: S4 · Zasięg: komputer z niskim oknem
- Opis: Próg układu przy 500 px: tuż nad nim karta dostaje mniej miejsca. Znalezione w kontroli #2171.
- Status: zgłoszone
- Pakiet właściciela: packages/ui

### G-2210 Granice błędu metra i komunikatu o mapie nie mają własnego testu
- Ważność: S4 · Zasięg: MetroRide, MapUpdatedNotice
- Opis: Część Part wokół tych dwóch elementów można wyjąć i testy tego nie zauważą. Znalezione w kontroli #2171.
- Status: zgłoszone
- Pakiet właściciela: packages/ui

### G-2212 Głowa zabitego od tyłu leży głębiej po powrocie kafla niż przed zniknięciem widoku
- Ważność: S4 · Zasięg: Kiku 1,3 do 7,4 cm, Sachiko 2,1 do 6,3 cm
- Opis: Widok odtworzony po powrocie kafla układa ciało inaczej niż upadek. Tak samo przed #2177.
- Status: potwierdzone
- Pakiet właściciela: packages/engine

### G-2213 Luki w testach leżącego ciała
- Ważność: S4 · Zasięg: lying-lift.generated.ts, character-deaths.ts, death-clips.ts
- Opis: Bez testu: każdy klucz manifest.cast ma wiersz w LYING_LIFTS (dziś komplet jest pełny), Math.max(0, …) w place.drop, sposób leżenia „head” w wayOf. Znalezione w kontroli #2177.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2214 Koniec kabla z lampionami zaczepia o róg szyldu NEON KOI
- Ważność: S4 · Zasięg: zwykły wygląd i look=full bez elewacji, high; x 318,0-318,5, y od 5,04
- Opis: Napisu nie zasłania; pod elewacje i na low kabel szyldu nie dotyka. Znalezione w kontroli #2173.
- Status: w PR; wcześniej: potwierdzone
- Pakiet właściciela: packages/engine

### G-2215 Migawka przechodnia z torbą przekracza czasem 90 s w CI
- Ważność: S4 · Zasięg: e2e npr-perf, „a shopper with her bag matches the approved snapshot”
- Opis: Dwa razy pierwsza próba nie zdążyła, ponowienie zielone (ostatnio #2173, ba2e4d285).
- Status: zgłoszone
- Pakiet właściciela: e2e
- 02.01 w #2277 (82842ca90) obie próby przekroczyły 90 s, więc wpis blokuje już scalenia. Limitu nie podnosić: skrócić scenę (ok. 65 s idzie na własny start gry, G-1440) albo zrobić zdjęcie w grze innego przypadku.
- Ślad biegu z 02.01: test nie wisi, pojedyncze klatki trwają 9-24 s (ostatnia w 88. sekundzie), a sąsiednie testy szły zwykłym tempem; zwykle całość trwa 46-54 s. Przyczyna długich klatek nieznana, zlecenie gotowe.

### G-2216 Szczelina między ościeżnicą a drzwiami Neon Koi widoczna z boku
- Ważność: S4 · Zasięg: z ok. 2 m
- Opis: Starsza niż #2173, znaleziona przy jego kontroli.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2217 Znacznik akwarium blisko progu precyzji
- Ważność: S4 · Zasięg: uv2.y 1673,03, cztery kroki float32 od progu; Neon Koi, telefon
- Opis: Na telefonie z niższą precyzją okno może migotać między akwarium a zwykłą szybą. Sprawdzić na urządzeniu, w razie potrzeby odsunąć próg.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2218 Plecak odstaje od talii w szybkim biegu mężczyzn
- Ważność: S4 · Zasięg: pojedyncze klatki 26-42 mm przy 5,2-7 m/s
- Opis: Znalezione w kontroli #2174. Razem z luką w testach: osobna półka plików przy wczytywaniu z wyprzedzeniem i wersje dalekie L1-L3.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2223 Kabel lampionów przechodzi przez szyję i dłoń muralu z 15 m od wschodu
- Ważność: S4 · Zasięg: look=full,elewacje; oko 333,5; 0,95; -84,3
- Opis: Twarz zostaje czysta. Z 10 m, z chodnika i z 40 m czysto. Znane z opisu #2180.
- Status: w PR; wcześniej: potwierdzone
- Pakiet właściciela: packages/engine

### G-2226 Seki potrącona w biegu ma tułów skręcony ok. 0,5 s
- Ważność: S4 · Zasięg: wejście w klip potrącenia z biegu
- Opis: Zauważone przy kontroli tułowia z klipów (#2162); bez osobnego pomiaru na innych postaciach.
- Status: zgłoszone
- Pakiet właściciela: packages/engine/src/renderer/clips

### G-2227 Włosy Tomo wystają pod daszkiem czapki
- Ważność: S4 · Zasięg: postać Tomo, czapka z daszkiem
- Opis: Zauważone na arkuszach przy paczce plecaka i ubrań 28.12.
- Status: zgłoszone
- Pakiet właściciela: packages/engine/src/renderer

### G-2228 Dłoń w kurtce wchodzi do 57 mm w ubranie na low i dalej niż 16 m
- Ważność: S4 · Zasięg: postacie w kurtkach bez oplotu ubrań
- Opis: Oplot (G-2110) działa blisko i na wyższej jakości; dalej zostaje sam arkusz. Zmiana ruchu rąk wymaga zgody użytkownika, ubranie nie.
- Status: zgłoszone
- Pakiet właściciela: packages/engine/src/renderer

### G-2229 Podgląd postaci w menu nie odsuwa rąk od ciała
- Ważność: S4 · Zasięg: menu, podgląd postaci
- Opis: clearArms woła tylko character-views.ts; podgląd w menu rysuje pozę z klipu bez tej poprawki.
- Status: potwierdzone
- Pakiet właściciela: packages/engine/src/renderer

### G-2230 Luki w testach po paczkach tułowia, ciał i pasów: mutacje bez testu
- Ważność: S4 · Zasięg: upper-fit.ts, spine-bend.ts, model-apron.ts, arms-free.ts, death-reach.ts, vehicle-fleet.ts
- Opis: Przeżywają: zerowanie wgniecenia po zatrzymaniu, odepchnięcie dłoni bez wagi w, pamięć kości, zapas brzegu fartucha, progi WAYS/FROM/FRAMES, powtórny spawn z tym samym id, !inBuilding w roomBeside, zakres LINE_ROOM w cornersOffLanes. hasBag w arms-free.ts prawdopodobnie zbędne.
- Status: potwierdzone
- Pakiet właściciela: packages/engine, packages/sim

### G-2231 Tablica NEON KOI w zwykłym wyglądzie to prawie pusta czarna płyta
- Ważność: S4 · Zasięg: wygląd bez ?look=full, front Neon Koi
- Opis: Zauważone przy #2173; nowy szyld „fala” i karpie są tylko pod look=full. Zniknie, gdy nowy wygląd stanie się domyślny.
- Status: potwierdzone
- Pakiet właściciela: packages/engine

### G-2239 Duszenie: ciało 5-6 cm nad ziemią, przy upadku na twarz dłoń 20-33 cm w ziemi
- Ważność: S4 · Zasięg: chwyt i duszenie z tyłu
- Opis: Kontrola #2183; istniało przed zmianą (7,8 cm u Hebi). Poza dłoni wymaga zgody użytkownika.
- Status: potwierdzone
- Pakiet właściciela: packages/engine/src/renderer/clips

### G-2240 Płoza: brak testu kucania i wstania z ziemi, LYING_LIFTS Goro 7 mm obok
- Ważność: S4 · Zasięg: treadGround w body-pose.ts, lying-lift.generated.ts
- Opis: Kontrola #2183: usunięcie (1 - crouchShown) i s.onFeet z wagi nie psuje testów; dopisać, zanim płoza wejdzie do gry. Generator podniesień dodaje poprawkę do poprzedniej wartości i u Goro (woken) nie dochodzi do końca: 65 zamiast 72 mm.
- Status: potwierdzone
- Pakiet właściciela: packages/engine/src/renderer/clips

### G-2241 Hologram karpia przyspiesza skokiem przy oderwaniu od rzeźby
- Ważność: S4 · Zasięg: goneBy w renderer/koi-carp/carp-flight.ts, 2,6 s przelotu
- Opis: Prędkość zmienia się z 1,65 na 3,3 m/s w jednej chwili. q*q/2 zamiast q*q*(1-q/2) usuwa skok przy tej samej drodze, ale zmienia przelot, który użytkownik przyjął 29.12, więc tylko z filmem.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2242 Koszule i spodnie trzech postaci z generatora przenikają w biegu ponad limit
- Ważność: S4 · Zasięg: Oyaji 0,94 cm, przechodzień tlum-tega 1,0 cm i 6,84 cm2, Sachiko 4,05 cm2 widocznej skóry; ubrania z generatora, jeszcze nie w grze
- Opis: Cztery porażki tools/blender/garments/test/test_garments.py na main (831e46873), odtworzone przez kontrolę #2185. Test nie działa w CI, bo wymaga scipy (G-2111). Od kiedy pada, nie ustalono.
- Status: potwierdzone
- Pakiet właściciela: tools/blender
- Test przyjęcia: test_garments.py zielony na main

### G-2243 Test budowy ubrań trwa minutę i psuje bazę mutacji
- Ważność: S4 · Zasięg: tools/blender/garments/test/test_built.py, whole-figure.test.ts z SEKI_GLOWA, listy adr0132-e4-kroje i adr0132-e6-kroje
- Opis: Po E6 trwa 54-64 s zamiast 8-10 s, więc przez vitest przekracza limit 20 s, a lokalne mutacje kończą bazę wynikiem limit. Rozbić test albo podać mu gotowy plik. Przy okazji testy cząstkowe dla: ROUNDS, LEAST, FINE, barwy odblasku okularów, ahead w apron.py, dopisywania barwy drzazg w atlas.py, przesunięcia kieszeni w chains.py i pustej miny w whole.py (Out.moved).
- Status: potwierdzone
- Pakiet właściciela: tools/blender

### G-2247 Ogłuszony znowu tuż po obudzeniu przeskakuje przy drugim obudzeniu
- Ważność: S4 · Zasięg: ogłuszony ok. 1 s po obudzeniu i obudzony po 0,4-0,5 s, rzadkie
- Opis: Biodra 33-51 cm w jednej klatce: poseRise w takedown-clips.ts liczy czas wstawania od pierwszego obudzenia, a zegar biegnie dalej, gdy postać leży. Zmierzone przez obie kontrole #2187; w symulacji wstającego nie da się obezwładnić, więc droga w grze nieznaleziona. Zlecone razem z G-2193.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- 29.12, #2190: biodra po ponownym obudzeniu do 70 cm w klatce przed zmianą, do 7,8 cm po niej (pomiar autora); test lying-jump pilnuje 7,5 cm na swojej obsadzie.

### G-2249 Zapas miejsc floty aut i kilka nowych postaci w jednej klatce
- Ważność: S3 · Zasięg: marsz i jazda po Krakowskim, najdłuższe klatki po #2189 (201 ms pracy na maszynie bez karty)
- Opis: Po #2189 najdłuższą klatkę daje tworzenie kilku postaci naraz (buildCivilian, buildGanger, skinCharacter): rozłożyć na klatki. Zostają też bufory mebli ulic 381 MB. Bez testu: zapas miejsc w FleetBuffers liczony z największego auta (z średniego tylko częstszy układ od nowa).
- Status: częściowo (29.12, #2201): postacie po jednej na klatkę, mniejsze bufory mebli; zostaje jazda (wnętrze Alchemii, G-2265) i odśmiecanie; wcześniej: w PR #2201; wcześniej: potwierdzone
- Pakiet właściciela: packages/engine
- #2201 to część: postacie nowego kawałka po jednej na klatkę, UV mebli w dwóch bajtach; marsz 176 -> 100 ms. Zostaje jazda (wnętrze Alchemii, osobny wpis, i odśmiecanie).

### G-2250 Długa spódnica i laska Ume wracają, gdy wstająca jest jeszcze na czworakach
- Ważność: S4 · Zasięg: Ume wstaje po ogłuszeniu, ok. 1 s
- Opis: Spódnica sterczy wtedy poziomo za nią, a laska stoi obok ręki (offFeet w model-dress.ts). Widać w filmie do G-2193, tak samo przed poprawką ręki.
- Status: potwierdzone
- Pakiet właściciela: packages/engine

### G-2251 Ogłuszony po powaleniu leży na plecach z dłońmi wysoko nad ziemią
- Ważność: S4 · Zasięg: ogłuszenie osoby już powalonej na plecy
- Opis: Dłonie wiszą 21-51 cm nad ziemią (Goro 51 i 39, Seki 40 i 31, Hina 29 i 23). Znalezione w kontroli #2190, sprzed tej zmiany. Zmiana pozy rąk wymaga zgody użytkownika.
- Status: potwierdzone
- Pakiet właściciela: packages/engine

### G-2254 Mori ma łokieć zgięty w spoczynku o 26°, więc jego ręce są źle ułożone, gdy leży
- Ważność: S3 · Zasięg: Doktor Mori z modelem z generatora: ogłuszony, martwy, trafiony od tyłu
- Opis: Plik ripperdoc.vrm ma łokieć zgięty w spoczynku o ok. 26° (inni mężczyźni ok. 3°), a gra dodaje ten kąt do każdej pozy. Ogłuszony: dłoń 5 cm nad ziemią (próg 2,5). Martwy na plecach: lewa do 7 cm w ziemi (próg 3). Trafiony od tyłu: prawa 7 mm w fartuchu przez dwie klatki (próg 5 mm). Telefon: 22,4 cm od głowy (próg 22), w grze nie dzwoni. Cztery testy (lying-hands, lying-skin, death-hands-model, idle-hands-model) mają za zgodą użytkownika z 29.12 tymczasowy wyjątek tylko dla Moriego. Naprawa po próbie pełnego ruchu (G-2252): jeśli nowe przenoszenie klipu usuwa przyczynę, wyjątki znikają razem z nim; inaczej prosty łokieć w pliku generatora i nowe zdjęcia. Próba tylko w model-rig.ts: ogłuszony 1,8 cm nad ziemią, ale 12 innych testów pada (S/0132-e7/lokiec-proba.patch).
- Status: potwierdzone; nowy Mori jest w grze (#2195) z pięcioma wyjątkami testów dłoni, zdjąć je z poprawką łokcia po pełnym ruchu; wcześniej: zgłoszone
- Pakiet właściciela: engine + tools/blender
- 29.12: piąty test, dead-hands (z #2196): Mori zabity po obezwładnieniu ma dłoń 4,8 cm nad ziemią (próg 2,5), zabity w chwycie 3,2 cm w ziemi (próg 1,5). W grze nieosiągalne: Mori prowadzi sklep (interactable), a takedownDistance pomija takie osoby. Wyjątek czeka na zgodę użytkownika.
- 29.12: zgoda użytkownika na piąty wyjątek (dead-hands), wszedł do #2195.
- 31.12: pełny ruch obsady w main (#2232); pięć wyjątków nadal potrzebnych (leżenie, śmierć, telefon), przyczyną jest prosty łokieć w pliku generatora.

### G-2255 Klękająca kobieta z bronią ma but 14 mm w ziemi przy niektórych chwytach broni
- Ważność: S4 · Zasięg: mieszkańcy na base-female.vrm, wzrost 0,87
- Opis: Test boots-ground (G-2061) przechodził, bo numer postaci w obsadzie testu dawał jej inny chwyt. Kontrola #2195 dodała plik i wyszło 14 mm przy progu 10, tak samo ze źródłami silnika z main. Naprawa: klęk liczony dla każdego chwytu broni, test niezależny od kolejności obsady.
- Status: zgłoszone
- Pakiet właściciela: engine

### G-2256 Siedzący, który traci przytomność, leżałby ze stopami 25 cm nad ziemią
- Ważność: S4 · Zasięg: dziś nieosiągalne: siedzących z imieniem nie da się obezwładnić
- Opis: Symulacja zostawia zajęcie sit po obezwładnieniu, bo interrupted w packages/sim/src/world/activity.ts nie sprawdza unconscious. Z groundFeet z #2195 stopy leżącego są ok. 25 cm nad ziemią, w upadku do 52 cm (na main 0-5 cm). Naprawa: interrupted uwzględnia nieprzytomność albo groundFeet nie działa przy rig.knockout > 0.
- Status: zgłoszone
- Pakiet właściciela: sim + engine

### G-2257 Zabity na stojąco, podniesiony i odłożony, ma dłonie do 8,5 cm w ziemi
- Ważność: S4 · Zasięg: każde ciało zabite na stojąco, potem przeniesione; także wczytane i przeniesione
- Opis: Zmierzone w #2196 na 39 postaciach. Zgody z 29.12 objęły tylko osuwającego się jak ogłuszony i zabitego w chwycie. Naprawa tą samą regułą hands-over-ground po odłożeniu ciała.
- Status: zablokowane: wymaga zgody użytkownika na zmianę rąk
- Pakiet właściciela: engine

### G-2260 Brak pliku postaci z własnym wpisem: figura z brył zamiast postaci zapasowej
- Ważność: S4 · Zasięg: każda postać z wpisem cast.<imię>, np. Mori; tylko przy błędzie wczytania pliku
- Opis: Kontrola #2195: przy 404 albo zerwanym połączeniu resolveModel (model-cast.ts:82) zostaje przy cast.mori, a dress() w character-models.ts tylko ponawia prośbę. Zapas roli działa jedynie, gdy manifest nie ma wpisu. Tak samo na main. Naprawa: po drugim błędzie weź wpis roli.
- Status: potwierdzone
- Pakiet właściciela: packages/engine/src/renderer

### G-2261 Stopy przeskakują 2-3 cm przy przejściu z siadu do innego zajęcia
- Ważność: S4 · Zasięg: np. Ren: siad, potem papieros; ok. 0,3 s po zmianie; od #2195
- Opis: Kontrola #2195: groundFeet przełącza się z seatFeet na standOn w jednej klatce, przeskok nie maleje przy 240 kl./s (Mori 3,2 cm, na main 0,8). Mutacja seatedShare(b) > 0 na > 0.5 przeżywa. Obok: przy wstawaniu do rozmowy albo papierosa stopy Kaito, Rena i Hideo idą ok. 3 razy szybciej niż na main, do 10 cm na klatkę przy 60 kl./s.
- Status: potwierdzone
- Pakiet właściciela: packages/engine/src/renderer/character-activities.ts

### G-2262 Mutacja podniesienia Moriego przy leżeniu przeżywa
- Ważność: S4 · Zasięg: lying-lift.generated.ts, wiersze woken i knocked Moriego
- Opis: Z #2195: zmiana tych liczb nie psuje żadnego testu. Razem z G-2213 i G-2240.
- Status: zgłoszone
- Pakiet właściciela: packages/engine/src/renderer/clips

### G-2263 Blask neonów słabo prześwituje przez koronę drzewa
- Ważność: S4 · Zasięg: deptak przed Neon Koi, oko (317, 1,6, -78); karp przy look=full, szyld także bez
- Opis: Raport autora #2200: ocena zasłonięcia blasku zna tylko domy i teren, więc liście go nie zasłaniają. Tak było przed zmianą.
- Status: zgłoszone
- Pakiet właściciela: packages/engine/src/renderer

### G-2268 Superstruktura na Koi i Akwedukcie: cienka czarna obwódka tarczy i ukośna rysa z 5 m
- Ważność: S4 · Zasięg: ?look=full,elewacje, nadbudowy p3a3-b
- Opis: Ocena obrazu p3a3-b 29.12: ośmiokątna czarna kreska wokół tarczy Koi, ukośna rysa na Akwedukcie z 5 m, kanciaste obręcze zbiorników. Do porządków przy zdobieniach (p3a3-c).
- Status: częściowo (31.12: portal i zdobienia w main z #2219; obwódka tarczy, rysa na Akwedukcie i obręcze zbiorników do porcji F4); wcześniej: w naprawie (29.12, p3a3-c); wcześniej: zgłoszone
- Pakiet właściciela: packages/engine (npr)

### G-2269 Prawa dłoń do 2,4 cm w ubraniu na początku wstawania po powaleniu
- Ważność: S4 · Zasięg: Kurosawa, archiwista
- Opis: Zmierzone 29.12 przy pracy nad dłońmi. Czeka na wynik pełnego ruchu szkieletu (G-2252).
- Status: zgłoszone
- Pakiet właściciela: packages/engine (clips)

### G-2271 Radiowóz po cofnięciu i zawróceniu ociera auto z naprzeciwka
- Ważność: S4 · Zasięg: Karłowicza (-304;-226) ziarno 57, (996;591) ziarno 908 kąt 290
- Opis: Kontrola #2209: przy 1-2 m/s, do 0,6 kJ, potem wóz jedzie dalej; zderzenia z ruchem 2 → 5 z 36 ustawień.
- Status: częściowo (31.12, #2230: Karłowicza ziarno 57 zostało 0,26 kJ; powrót przy (896; 625) ok. 0,5 kJ, wada terenu); wcześniej: potwierdzone
- Pakiet właściciela: packages/sim

### G-2274 Trafienie w przewrocie obraca szyję Seki o 57-63 stopnie w jednej klatce
- Ważność: S4 · Zasięg: Seki, trafienie w 0,55 s przewrotu, pełny ruch kości
- Opis: Kontrola #2211: dawniej 31-36 stopni. W tej samej rodzinie: śmierć w podparciu (dłoń ok. 91 stopni), wyjęcie broni w podparciu (dłoń 6-10 cm na klatkę, dawniej 2-6), puszczenie sprintu (but 21,5 cm zamiast 14,9). Sprawdzić, które da się zobaczyć w grze.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2275 Trzy miejsca pełnego ruchu Seki bez testu
- Ważność: S4 · Zasięg: packages/engine/src/renderer/clips
- Opis: Kontrola #2211, kod poprawny: full-feet.ts, warunek rig.dying !== null; leg-pose.ts:211, limpOf(rig.hurt), brak rannej w tabeli REST w full-motion.test.ts; full-clip.ts, mnożenie holds przez (wa + wb).
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2281 Cokoły portalu kliniki zatrzymują postać tam, gdzie kolumn nie widać, a na telefonie są płytami bez boków
- Ważność: S4 · Zasięg: wejście do kliniki, x 319,7 i 323,1
- Opis: Bez elewacji 2077 przeszkoda działa (28 cm od lica, 50 cm szerokości), a widać tylko ościeże 10 cm. Kto napiera na ścianę pod kątem 30-60 stopni, staje przed drzwiami, na main ześlizgiwał się w otwór. Zniknie, gdy elewacje staną się domyślne. Na low cokoły to płaskie płyty: boki dolnego klocka to ok. 8 trójkątów (3194 z 3200).
- Status: później
- Pakiet właściciela: packages/sim (interiors.ts), packages/engine (facade2077)

### G-2284 Auto dostawcze wygląda jak sportowe coupe
- Ważność: S4 · Zasięg: ulice piesze w porze dostaw 6-11
- Opis: Widać na zdjęciach z #2226, tak samo przed zmianą. Sprawdzić, skąd dostawa bierze model auta, i dać jej furgon.
- Status: później; wcześniej: zgłoszone
- Pakiet właściciela: packages/engine
- Decyzja użytkownika z 31.12: Kozioł GT zostaje na dostawach, aż furgon z zestawu miasta dostanie kabinę i otwierane drzwi.

### G-2286 Podgląd pokazuje stary wzór ścian po zmianie kodu wzoru
- Ważność: S4 · Zasięg: pnpm podglad, zdjęcia robione lokalnie, wygląd elewacje i farba
- Opis: Kontrola #2222: wzory są w plikach, więc zmiana kodu wzoru nie jest widoczna, dopóki ktoś nie zapisze plików przez WALL_FILES=write. Pilnuje tego dopiero test bajtów. Kierunek: podgląd porównuje skrót kodu wzorów z plikiem i pisze ostrzeżenie.
- Status: zgłoszone
- Pakiet właściciela: tools

### G-2287 Przechodnie z otwartym parasolem przy bezchmurnej pogodzie, a w deszczu bez parasoli
- Ważność: S4 · Zasięg: deptak przy klinice, dzień 13:00 z weather=clear i noc z weather=rain
- Opis: Ocena wzorcowej ulicy 31.12 (S/fragment/zdj1): na dzien-prog i dzien-ulica jedna osoba niesie otwarty parasol przy weather=clear, a w nocnych kadrach w deszczu parasoli nie widać. Do ustalenia, czy parasol od słońca jest zamierzony i czy ludzie reagują na deszcz.
- Status: zgłoszone
- Pakiet właściciela: packages/sim, packages/engine (renderer)
- 31.12, ustalone w kodzie: parasol zależy tylko od tego, czy ktoś jest pod dachem, pogoda nie ma wpływu. Widać go na prostej figurze zastępczej, zanim wczyta się model; modele parasola nie pokazują, więc w deszczu parasoli nie ma. Złożony parasol przy suchej jezdni to poprawka, parasole u modeli w deszczu to nowa poza ręki i wymagają zgody użytkownika.

### G-2289 Radiowóz przy zawracaniu na końcu Słowikowskiego lekko ociera się o ścianę
- Ważność: S4 · Zasięg: (878; 630,4), 3,8 m/s, 6 z 72 ustawień sondy
- Opis: Kontrola #2230 (31.12): 0,52-0,82 kJ, także w „slow low 6203” i „turn b staje 1.5 180”; przed #2230 w tych biegach otarcia nie było, za to były mocniejsze uderzenia gdzie indziej.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (world/police-turn)
- Po rundzie 2 #2230 objazd po 10 s na końcu Słowikowskiego: 0,78 i 1,45 kJ, poniżej progu 2 kJ. Do tego zawracanie przy (143; -98) z Seki 3,2 m od punktu: 1,9 i 1,3 kJ.
- Po #2244 otarć w sondzie jest 10 zamiast 12, wszystkie poniżej progu 2 kJ.

### G-2290 Radiowóz na wezwaniu stoi bez końca, gdy Seki stoi 2 m od punktu zawracania
- Ważność: S3 · Zasięg: trasy 29, 30 i 82 oraz p304 240 3.2 (177 s bez ruchu)
- Opis: Druga kontrola #2230 (31.12): wóz staje przed Seki przy zawracaniu i nie rusza, dopóki ona stoi. Tak samo przed #2230. Objazd po 10 s z #2230 działa tylko przy omijaniu na drodze, nie przy samym zawracaniu.
- Status: częściowo (#2244): załoga wysiada i idzie pieszo, gdy do wezwania jest najwyżej 60 m; dalej wóz nadal stoi; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (world/police-turn, police-round)
- Po #2244 w sondzie zostaje 35 postojów dłuższych niż 20 s, m.in. p304 240, oraz 15 postojów za autem z ruchu bez udziału Seki.

### G-2292 Długa spódnica wydyma się w biegu jak balon (Sachiko, Kiku)
- Ważność: S4 · Zasięg: Sachiko i Kiku w biegu z pełnym ruchem, do 18 m od kamery
- Opis: Po #2232 udo nie wychodzi już przodem spódnicy, ale tkanina odsuwa się od nóg na całym obwodzie i w połowie kroku wygląda jak napompowana. Przy okazji: przez 2 klatki goleń wstającej Ume i Sachiko przecina przód spódnicy, a długa spódnica pojawia się nagle ok. 40. klatki wstawania. Kierunek: tył i boki bliżej nóg, przód zostaje. Film: S/ruch/obsada-kontrola/film-dla-uzytkownika.mp4.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: obwód spódnicy w biegu Sachiko i Kiku najwyżej o próg z testu skirt-legs szerszy niż w chodzie, udo nadal zakryte

### G-2293 Pojedyncze szarpnięcia dłoni i kolana przy wstawaniu i zatrzymaniu obsady
- Ważność: S4 · Zasięg: 1-3 klatki: Ume wstająca po powaleniu (prawa dłoń na laskę, 12 cm więcej niż w sąsiednich klatkach, ok. 3,4 s; main 1,7 cm), Sachiko w tym samym miejscu 5 cm, Kaito i ganger po ogłuszeniu 6 cm, kolano Sachiko przy zatrzymaniu z biegu 10 cm
- Opis: Zmierzone w kontroli #2232 porównaniem kość po kości z main. Do złagodzenia razem z wyjątkami dłoni Moriego (G-2254).
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2294 Zatrzymanie Seki ze sprintu nie ma testu głowy
- Ważność: S4 · Zasięg: packages/engine, zatrzymanie Seki ze sprintu
- Opis: Mutacja głowy Seki przy nagłym zatrzymaniu zmienia ruch o 134 mm i przechodzi przez testy ruchu (kontrola #2232). Dziś ruch jest poprawny.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: mutacja głowy przy zatrzymaniu pada

### G-2295 Ogrodzenie nad zygzakiem na zboczu wisi nad wykopem
- Ważność: S4 · Zasięg: w232362989 nad górnym biegiem w888479969, x 755..763, z -148..-143,8
- Opis: Pięć przęseł ma dobrą linię i wysokość, ale ich stopa wisi 0,5-2,6 m nad gruntem, a krawędź tarasu jest 0,2-0,9 m za nimi. Widać to z dołu. Skutek wykopu pod pasem schodów 3 m zamiast ok. 1,5 m (T-132, G-237), kurator #2231.
- Status: zablokowane (dopiero po scaleniu #2231)
- Pakiet właściciela: packages/sim

### G-2296 Planista dronów nie zna kurtyn świateł wzorcowej ulicy pod samym look=full
- Ważność: S4 · Zasięg: tory patroli i dostaw przy wzorcowej ulicy, wygląd z ?look=full bez elewacje
- Opis: Kurtyny z #2234 wiszą także przy włączonych dusk i neons, a LanePlanner w renderer/babylon-renderer.ts dostaje tylko cityLook.facades. Dziś kolizji nie ma: jeden z 11 torów przechodzi pod kurtyną (rząd x 404, z -97,5) na 5,46 m, pręty kończą się od ok. 7,7 m. Zgodność jest przypadkowa i bez testu. Kierunek: planista dostaje ten sam warunek co CellBuilder.street(). Innych dzielnic nie sprawdzono.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: tor drona nie przecina kurtyny przy look=full bez elewacje

### G-2297 Mała ciemna szczelina w podstopnicy na zakręcie schodów w294098693
- Ważność: S4 · Zasięg: (737,5; 144,1), wewnętrzny róg górnego stopnia, widok z dołu w dzień
- Opis: Kontrola #2231 (31.12): szczelina i linia grubości piksela na łączeniu pasów. Przed #2231 w tym miejscu były duże uskoki i dziury, więc jest lepiej niż było. Do poprawy razem ze zwężeniem schodów (G-237).
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2298 Żywopłot i murek oporowy stoją w tym samym miejscu, murek przebija przez żywopłot
- Ważność: S4 · Zasięg: Narutowicza, przy (212; −216), żywopłot z linii 225,−235 do 208,−207
- Opis: Na zdjęciach z 31.12 (w main i po generatorze flory) szara ściana murku wychodzi z boku żywopłotu na kilku metrach. Do sprawdzenia inne żywopłoty (83, razem 1745 m) na murkach: skan pary bariera–bariera bliżej niż pół grubości.
- Status: zgłoszone
- Pakiet właściciela: map

### G-2299 Z bronią w dłoni ręka Seki wchodzi w ciało do 4 cm przy przerwanym przewrocie
- Ważność: S4 · Zasięg: przerwany przewrót z pistoletem albo karabinem
- Opis: Kontrola #2240 (31.12), 60 kl./s: ranna z karabinem 3,5 cm, z pistoletem 3,9; skok po lądowaniu z karabinem 3,7; zachwianie z karabinem 3,9. Na main zwykle do 1 cm, do 4,2 cm w innych przejściach (lądowanie, drabina). Trwa ułamek sekundy. Tabele: v-osr-c.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2311 Pasek kamizelki Seki odstaje od ciała na krawędzi
- Ważność: S4 · Zasięg: model Seki, kamizelka
- Opis: Pomiar z rundy postaci: prześwit do 21 mm na krawędzi paska. Do sprawdzenia przy wejściu nowej Seki do gry, bo strój się zmienia.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2312 Narzędzie filmowe czeka stały czas zamiast na klatkę
- Ważność: S4 · Zasięg: tools/character-preview, nap(50)
- Opis: Film z podglądu postaci zależy od obciążenia maszyny, bo między klatkami jest stałe 50 ms. Powinien czekać na narysowaną klatkę.
- Status: zgłoszone
- Pakiet właściciela: tools

### G-2313 Przejście bramy z pokojami w oknach nie ma testu szprosów i lampy
- Ważność: S4 · Zasięg: packages/engine, npr/toon-city.ts, gałąź ROOMS
- Opis: Kontrola #2245 (31.12): usunięcie warunku gate < 0.5 z linii szprosów albo z linii lampy przechodzi przez testy. Skutek byłby mały: szprosy albo światło lampy w ciemnym przejściu bramy. Dziś obraz jest poprawny.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: w środku przejścia bramy kolor równy dark, bez szprosów; obie mutacje padają

### G-2314 Przechodzień ruszający ze stopni tuż przy krawędzi pomostu Zamkowej czasem staje na dobre
- Ważność: S4 · Zasięg: schody w56965515 przy (733,4; 161,2)
- Opis: Kontrola #2247 (31.12): z 780 przejść ze stopni tuż przy pomoście nie dochodzi 7 (przed poprawką 32), głównie z celem po drugiej stronie pomostu, np. (731,4; 162,6) do (734,5; 146). Trzy z nich na main dochodziły. Idący z dołu przechodzą.
- Status: zgłoszone
- Pakiet właściciela: packages/sim

### G-2315 Schody do Sądu Okręgowego kończą się przy ścianie bez narysowanego wejścia
- Ważność: S4 · Zasięg: w745330762, sąd w55897038, (−288,7; −6,5)
- Opis: Kontrola #2247: bieg dochodzi w OSM do obrysu budynku, a w grze na szczycie jest ściana z oknami. Do dorysowania drzwi albo portal, wygląd bez zmiany bryły. Wyszło przy G-2308.
- Status: zgłoszone
- Pakiet właściciela: packages/engine

### G-2316 Tłum staje na ponad 2 s w siedmiu miejscach torów
- Ważność: S4 · Zasięg: stare-miasto-1-1-0 (624; 30), krakowskie-2-1-square-2 i targ-stalls przy murku (414,5; 81–95), targ-square (436; 80)
- Opis: Pomiar autora #2247, tak samo na main; przyczyna nieustalona. Pomiary: S/przejscia.
- Status: częściowo (#2253); wcześniej: w PR (#2253), częściowo; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-2318 Strażnicy z radiowozu grzęzną przy ścianie i przy własnym wozie
- Ważność: S4 · Zasięg: (−313; −204) przy wezwaniu na trasie 118 i (86,5; 308)
- Opis: Kontrola #2244: idą z pełną prędkością, a przesuwają się coraz wolniej wzdłuż ściany i nie dochodzą na miejsce. Nawigacja pieszych, poza zmianą z #2244.
- Status: częściowo (#2253); wcześniej: w PR (#2253); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-2319 Radiowóz ociera się na łuku trasy 126 bez ruchu ulicznego
- Ważność: S4 · Zasięg: trasa 126, (439,5; −22,4)
- Opis: Kontrola #2244: 0,63–0,71 kJ w 6 z 8 przejazdów, tak samo na main.
- Status: zgłoszone
- Pakiet właściciela: packages/sim

### G-2321 Radiowóz pcha Seki mocniej przy końcu trasy 30
- Ważność: S4 · Zasięg: obrót przy (293; 121), Seki 1,5-2,5 m od punktu
- Opis: Kontrola 2 #2244: łączna liczba pchnięć bez zmian (35), ale tu wóz przesuwa ją o 2,2-3,3 m zamiast 0,8-1,3. Gdzie indziej pchnięcia zniknęły.
- Status: zgłoszone
- Pakiet właściciela: packages/sim

### G-2322 Pierwsze szukanie drogi pieszo dla załogi radiowozu trwa do 180 ms w jednym kroku
- Ważność: S4 · Zasięg: world/police-crew.ts, trasa 118
- Opis: Pomiar autora #2244 (koszt3.txt): jednorazowo w nowym miejscu, kolejne poniżej 1 ms. Możliwe widoczne przycięcie. Kierunek: rozłożyć szukanie na kroki.
- Status: częściowo (#2253); wcześniej: w PR (#2253); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-2324 Przygotowanie testu police-over-tiles przekracza na GitHubie 10 s
- Ważność: S4 · Zasięg: packages/sim/test/police-over-tiles.test.ts:87, limit hooka 10 s
- Opis: CI #2244 (1.01): budowa grafu pasów całego miasta w beforeAll; lokalnie 3,3 s, na obciążonej maszynie GitHuba ponad 10 s. Limitu nie podnosić: podzielić test na dwa pliki albo przyspieszyć makeLaneGraph (test clearOfParked na każdy węzeł).
- Status: częściowo (#2253: szybszy graf ulic; do potwierdzenia czasem testów w CI); wcześniej: w PR (#2253); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- 1.01: ta sama przyczyna zatrzymała CI #2256: beforeAll w police-over-tiles.test.ts (mainGraph) przekroczył 10 s na wolnej maszynie GitHuba; lokalnie graf z main 3,3 s. Szybszy graf jest w #2253.

### G-2328 Radiowóz na wezwaniu zderza się na Cerkiewnej ze skręcającym autem i stoi z nim, dopóki Seki patrzy
- Ważność: S3 · Zasięg: Cerkiewna przy al. Tysiąclecia, trasa 64, (912; 346); Seki 14 m przed rogiem po prawej: 4 z 8 ziaren
- Opis: Kontrola #2250 (1.01): auto zjeżdża przed syreną 2,8 m w prawo i blokuje róg. Bilans zmiany jest dodatni (radiowóz nie przejeżdżał w 16 z 37 rogów, teraz w 2), drugi róg to Targowa przy Ruskiej, trasa 71, zablokowana też wcześniej.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (systems/traffic-yield, police)

### G-2329 Auto spóźnione na Browarnej wraca na rozkład kilka metrów od Seki
- Ważność: S4 · Zasięg: Browarna, trasa 69, skraj pola widzenia, ok. 4 m od Seki stojącej przy pasie
- Opis: Kontrola #2250 (1.01): auto spóźnione o ponad 40 m przeskakuje (RESYNC w traffic-drive.ts); w 2 minutach sondy 1 raz przed zmianą, 8 razy po. Mechanizm stary.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (systems/traffic-drive)

### G-2330 Siedem końców pasów bez dalszej jazdy, choć droga biegnie dalej
- Ważność: S3 · Zasięg: Żołnierzy Niepodległej (-123; 49), Kościuszki (12; -189), Niecała (84; 309), Kalinowszczyzna (2361; 431), Plac Zamkowy (740; 281), Świętoduska (349; -47) i (353; -48), 3 Maja (-94; 230)
- Opis: Kurator, przegląd #2250 (1.01), wiersz T-457: OSM pozwala jechać dalej, gra kończy tam pas. Przy naprawie poprawić też komentarz o Placu Zamkowym w traffic-turns-on.test.ts: pas do al. Tysiąclecia biegnie 5 m obok. Kowalska i Podwale: T-394, T-049.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (content/traffic-net, traffic-merges)

### G-2331 Brak wyspy na wylocie Cerkiewnej, auta jadą przez jej miejsce
- Ważność: S4 · Zasięg: (910..918; 340..343), wyspa w821985787
- Opis: Kurator, przegląd #2250 (1.01), wiersz T-458: import pomija area:highway=traffic_island; od #2250 auta ścinają zachodni koniec wyspy o ok. 1,5 m. Wyjazd na zachód prowadzi łącznikiem w422659195.
- Status: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-2332 Skręt ze Słowikowskiego prowadzi auto krawędzią jezdni
- Ważność: S4 · Zasięg: (878; 635), w40049369: oś 5 cm od krawędzi, ok. 0,9 m auta po nawierzchni square przez ok. 3 m; obrys do 0,4 m na chodniku: Dolna Panny Marii (338; -183), Niecała (40; 115), Żołnierzy Niepodległej (-360; 67)
- Opis: Kurator, przegląd #2250 (1.01): łuk warto poszerzyć.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (content/traffic-merges)

### G-2333 Hebi z Grodzkiej po pościgu nie wraca na miejsce i znów zatrzymuje dostawę
- Ważność: S4 · Zasięg: hebi-grodzka-bridge-2, 0,9-2,1 m obok miejsca po 150 s; dostawa stoi ok. 57 s na s 105-108
- Opis: Kontrola #2249 (1.01), tak samo na main: HoldPosition uznaje powrót już 0,3 m od miejsca (POST_ARRIVE), a zapas po G-2305 ma 0,2 m. Propozycja: miejsce ok. 0,5 m bliżej środka i test z okręgiem 0,3 m.
- Status: zgłoszone
- Pakiet właściciela: packages/sim (content/territory-groups, systems/ai)

### G-2334 Cios zaczęty w środku przewrotu przerzuca głowę Seki do 1,9 m w jednej klatce
- Ważność: S4 · Zasięg: Seki, klawisz ciosu w trakcie przewrotu
- Opis: Autor #2252 (1.01): handlePlayer w melee-system.ts pozwala zacząć cios w trakcie przewrotu, ciało przechodzi z przewrotu do ciosu bez przejścia. #2252 naprawia tylko cios zaczęty w klatce, w której przewrót się urywa. Rozstrzygnąć: cios po przewrocie albo przejście jak w cut-blow.ts.
- Status: zgłoszone
- Pakiet właściciela: sim/engine
- Test przyjęcia: cios wciśnięty w każdej ćwiartce przewrotu: głowa najwyżej 0,25 m na klatkę przy 30 kl./s

### G-2335 Lądowanie od razu w przewrót przesuwa ciało Seki o 0,27-0,36 m w jednej klatce
- Ważność: S4 · Zasięg: Seki, skok i lądowanie z przewrotem bez zwolnienia
- Opis: Autor #2252 (1.01): największy ruch głowy i bioder w klatce lądowania 0,27-0,36 m, tak samo na main sprzed #2252.
- Status: zgłoszone
- Pakiet właściciela: engine
- Test przyjęcia: lądowanie z przewrotem: głowa i biodra najwyżej 0,15 m na klatkę przy 60 kl./s

### G-2336 W trakcie przewrotu można podnieść ciało
- Ważność: S4 · Zasięg: przewrót obok leżącego i klawisz noszenia
- Opis: Autor #2252 (1.01), z czytania kodu, nie odtworzone: freeHands w on-foot.ts nie sprawdza przewrotu. Ta sama rodzina co G-2302 (chwyt w przewrocie).
- Status: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: w przewrocie nie ma podniesienia ciała ani jego podpowiedzi, wracają po nim

### G-2337 Potrącona na zjeździe Seki skacze o 0,26-0,32 m po 0,30 s lotu
- Ważność: S4 · Zasięg: potrącenie na zjeździe 10% przy 14 m/s, także na stojąco
- Opis: Kontrola #2252 (1.01): ciało jest trzymane nie niżej niż w chwili uderzenia i puszczane naraz po CAUGHT (ragdolls.ts, show). Na main 0,20 m. Na płaskim i na zjeździe 5% skoku nie ma. Propozycja: wygaszać trzymanie razem z przejściem.
- Status: potwierdzone
- Pakiet właściciela: engine
- Test przyjęcia: potrącenie na zjeździe 10% przy 14 m/s: głowa i biodra najwyżej 0,15 m na klatkę ponad ruch lotu

### G-2338 W przewrocie na schodach palce stopy wchodzą w stopień do 0,36 m
- Ważność: S4 · Zasięg: Seki, przewrót na schodach; po lądowaniu na schodach w górę do 0,26 m
- Opis: Kontrola #2252 (1.01), symulacja areny: zwykły przewrót tak samo na main, po lądowaniu na main 0,13 m (ciało wisiało wyżej), po #2252 0,26 m.
- Status: potwierdzone
- Pakiet właściciela: engine
- Test przyjęcia: przewrót na schodach w górę i w dół: stopa najwyżej 0,05 m w stopniu

### G-2339 Lądowanie w kucnięciu wkłada palce stóp do 9 cm w ziemię na 2-3 klatki
- Ważność: S4 · Zasięg: Seki, twarde lądowanie z przytrzymanym kucnięciem
- Opis: Autor #2252 (1.01), tak samo na main.
- Status: zgłoszone
- Pakiet właściciela: engine
- Test przyjęcia: lądowanie w kucnięciu: żaden staw głębiej niż 0,03 m

### G-2340 W locie za krawędź podestu stopa Seki przechodzi przez podest do 0,6 m
- Ważność: S4 · Zasięg: Seki, przewrót albo skok za krawędź
- Opis: Kontrola #2252 (1.01), symulacja areny, tak samo na main (0,51-0,64 m pod podłogą podestu).
- Status: potwierdzone
- Pakiet właściciela: engine
- Test przyjęcia: lot za krawędź: stopa najwyżej 0,05 m w bryle podestu

### G-2347 Jazda na wschód ku nabrzeżu na wolnym łączu: gra staje bez słowa, aż przyjdą kafle mapy
- Ważność: S3 · Zasięg: ok. x = 739, kafle 9_0, 9_1, 10_0, 10_1
- Opis: Kontrola #2257, tak samo przed zmianą: ekran z nazwami kafli i ponowieniem pojawia się dopiero po 4 nieudanych próbach; połączenie bez bajtu odpada po 30 s, więc ok. 2 minut obraz stoi bez komunikatu. Naprawa: napis o wczytywaniu mapy po ok. 1 s stania i wcześniejsze pobieranie w kierunku jazdy.
- Status: zgłoszone
- Pakiet właściciela: packages/app

### G-2348 Kiosk metra na wolnym łączu nie mówi, że bilet czeka na mapę stacji
- Ważność: S4 · Zasięg: kiosk metra
- Opis: Kontrola #2257: po kupnie biletu okno znika i do przyjścia kafli nic się nie pokazuje; przejazd rusza po ich przyjściu. Przy okazji test polskiego komunikatu metro.refusal.map, kierunku W3_SLICE_SPOT.yaw oraz teleportu testowego, po którym Seki spada, gdy kafle przyjdą dopiero z ponowienia.
- Status: zgłoszone
- Pakiet właściciela: packages/app

### G-2349 Łatki na rękawie kurtki Hebi: żółte pola rozpadają się na kilka drobnych
- Ważność: S4 · Zasięg: rysunek
- Opis: Kontrola nowej Seki (#2254): na rękawie kurtki Hebi jedna większa żółta łata jest w kilku małych kawałkach. Na main wada w innym układzie. Do obejrzenia przy warstwach ubrań (ADR-0132 E14).
- Status: zgłoszone (1.01), do naprawy
- Pakiet właściciela: engine

### G-2350 Kurtka Hebi w sprincie ma czarne kropki i kreskę pod pachą
- Ważność: S4 · Zasięg: rysunek
- Opis: Kontrola nowej Seki (#2254): w biegu pod ramieniem kurtki Hebi linia rysunku rozpada się na kropki i krótką kreskę.
- Status: zgłoszone (1.01), do naprawy
- Pakiet właściciela: engine

### G-2351 Mori przy budzeniu zagłębia się 67,7 mm w ziemi
- Ważność: S4 · Zasięg: rysunek
- Opis: Zmierzone w kontroli #2254, tak samo na main. Test rise-skin dopuszcza 50 mm i nie obejmuje tej sceny.
- Status: zgłoszone (1.01), do naprawy
- Pakiet właściciela: engine

### G-2352 Testy nowej Seki: luki po wejściu modelu
- Ważność: S4 · Zasięg: testy
- Opis: Kontrola #2254: WORN_ROWS bez testu, GARMENT_LIFT 9,5 wobec 8 bez różnicy w testach, zapas GIVES.still bez testu, model-holes.ts:16 ma wzorce materiałów dawnej Seki (w nowym pliku jest Eye_Mech).
- Status: zgłoszone (1.01), do naprawy
- Pakiet właściciela: engine

### G-2354 Opuszczenie gołych pięści gra nagranie chowania noża
- Ważność: S4 · Zasięg: każde wyjście z gardy bez broni
- Opis: WeaponToggled z drawn=false w packages/app/src/presenters/combat.ts nie patrzy na broń i gra holster-000/001.ogg (knife-sheathe). Podniesienie pięści gra weapon-switch (lekka blacha). Znalezione przy kontroli #2258 z kodu, bez odsłuchu. Naturalne miejsce: ADR-0146 etap 12.
- Status: zgłoszone
- Pakiet właściciela: packages/app

### G-2355 Strzelający strażnicy Tessenu zmieniają kierunek marszu setki razy w kilkanaście sekund
- Ważność: S3 · Zasięg: każda strzelanina ze strażnikiem (tessen_guard)
- Opis: Kontrola #2261 (1.01): w 18 scenach po 15 s naliczono ok. 21,5 tys. zmian kierunku o ponad 120°, tyle samo na main i po zmianie. Strażnik w walce strzeleckiej drepcze w miejscu. Sonda: S/v-obch-out.
- Status: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai

### G-2356 Zapis i wczytanie w trakcie dojścia załogi radiowozu rozjeżdża jej drogę
- Ważność: S4 · Zasięg: 3 z 89 porównań, trasy 9, 60 i 82
- Opis: Kontrola #2261 (1.01): po 4 s od wczytania członek załogi stoi 0,4-2,9 m od miejsca z przebiegu bez zapisu, tak samo na main. Część stanu dojścia nie trafia do zapisu.
- Status: zgłoszone
- Pakiet właściciela: packages/sim

### G-2357 Śmierć tuż po twardym lądowaniu przenosi ciało o 1,9-3,0 m w jednej klatce
- Ważność: S3 · Zasięg: ganger i policjant na main, ok. 0,3 s po lądowaniu; Seki po #2260
- Opis: Kontrola #2260 (1.01), jedna chwila i jedna sonda, więc możliwy błąd pomiaru: odtworzyć przed naprawą. Dla Seki w pełnym ruchu main 0,17 m, z przewrotem z #2260 1,92 m.
- Status: zgłoszone
- Pakiet właściciela: packages/engine/src/renderer

### G-2358 Trafienie w przewrocie po lądowaniu wkłada palce stóp do 0,23 m w ziemię
- Ważność: S4 · Zasięg: 1-9 klatek, trafienie 0,20-0,43 s po lądowaniu z zatrzymaniem
- Opis: Kontrola #2260 (1.01): main 0,18-0,22 m przy trafieniu po 0,20 s, po zmianie do 0,23 m także później; zwykły unik do 0,27 m (Seki) i 0,30 m (ganger).
- Status: zgłoszone
- Pakiet właściciela: packages/engine/src/renderer

### G-2359 Zabicie pięścią albo obaleniem gra uderzenie w blachę
- Ważność: S4 · Zasięg: każde zabicie bez broni
- Opis: Zdarzenie EntityKilled nie mówi, czym zabito, więc gra kill-plate-000 albo kill-metal-000. Z kodu, przy kontroli #2258. Naturalne miejsce: ADR-0146 etap 12.
- Status: zgłoszone
- Pakiet właściciela: packages/app

### G-2360 Strzał w głowę od tyłu przewraca postać na plecy
- Ważność: S3 · Zasięg: każda śmierć od strzału w głowę od tyłu i z boku, całe miasto
- Opis: deathClipOf (packages/engine/src/renderer/clips/death-clips.ts) dla trafienia w głowę zawsze wybiera deathHead, bez sprawdzenia kierunku. Znalezione w kodzie przy przeglądzie klipów 01.01, nieobejrzane w grze. Kierunek: klip death from back headshot z Pro Rifle Pack (docs/animacje-mixamo.md), biodra skrócone do DEATH_CARRY razem z G-1153.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: trafienie w głowę od tyłu: klatka piersiowa leżącego w dół, od przodu w górę
- 01.01: w kolejce, etap ADR-0145 5b; film do zgody użytkownika przed wejściem.

### G-2361 Obrót w miejscu w kucki bez kroków
- Ważność: S4 · Zasięg: Seki i strzelcy kucający, obrót na miejscu
- Opis: turnFrame dostaje wagę postoju, która w kucki spada do zera (idleTarget w body-pose.ts), więc postać obraca się bez kroków. Znalezione w kodzie 01.01, nieobejrzane w grze. Kierunek: klipy crouching turn 90 left/right z Pro Rifle Pack.
- Status: w PR; wcześniej: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: obrót o 90 stopni w kucki: stopa na ziemi przesuwa się najwyżej o kilka centymetrów
- 01.01: w kolejce, etap ADR-0145 5a; film do zgody użytkownika przed wejściem.

### G-2362 Mgła neonów gasi kolory dalekich ulic poza deptakiem
- Ważność: S3 · Zasięg: ?look=full na komputerze, noc, długie ulice, najmocniej Podzamcze (795, 339)
- Opis: Zasłona od 48 m i bursztyn mgły od 32 m (neon-air.ts, NEON_AIR_LOOK.veil i end) nie mają warunku miejsca ani deszczu, więc dalekie różowe i zielone plamy neonów brązowieją, a okna domów w głębi giną. Kontrola #2256. Kierunek: bursztyn ważony barwą światła w tym miejscu albo ograniczony do deptaka; obejrzeć na czterech ulicach.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: na kadrze Podzamcza nasycenie dalekich neonów nie spada o więcej niż 10% wobec main, a kadr deptaka zostaje bez zmian

### G-2363 Po dalekim przeniesieniu na Nabrzeże błąd „tile is not loaded” przy odczycie punktów
- Ważność: S3 · Zasięg: raz na cztery biegi zdjęć z teleportem na Nabrzeże
- Opis: Błąd strony „chunk nabrzeze-0-0: its tile is not loaded, pois read (map tile 9_0)”. Kontrola #2256, która nie rusza packages/sim; przyczyna nieustalona, prawdopodobnie kolejność ładowania kafli. Nieodtworzone drugi raz.
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: test przeniesienia na Nabrzeże przy opóźnionym kaflu 9_0: bez wyjątku, punkty pojawiają się po wczytaniu

### G-2364 Mokry bruk z pełnym wyglądem: drobne plamy i nieodbite światła przy Neon Koi
- Ważność: S4 · Zasięg: ?look=full, deptak nocą w deszczu
- Opis: Zostało po F2 (#2256): fioletowa łata na koronie drzewa przy Koi, mleczna plama przy latarni (prawdopodobnie różowe światło szyldu), ochra latarni zakrywa odbicie stawu, pas chodnika przy ścianie bez odbicia, druga turkusowa witryna pod samym look=full, 6,6% kadru prog ciemniejsze niż L 0,05.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: kadry deptaka i Neon Koi obejrzane przez niezależną ocenę bez tych uwag

### G-2367 Kopnięcie i trafienie tuż po twardym lądowaniu w przewrocie dalej szarpią ciałem
- Ważność: S4 · Zasięg: twarde lądowanie z wysokości w biegu (przewrót), Seki, ganger i policjant
- Opis: Dalszy ciąg G-2303 (#2260). Największy skok głowy albo bioder na klatkę: kopnięcie do 0,37 m przy 60 kl./s i 0,64 m przy 30 (main 1,83 i 1,80); w 16 ze 164 pomiarów gorzej niż na main, o 3-5 cm przy 60 i 4-15 cm przy 30, np. kopnięcie 0,03 s po lądowaniu (zgoda użytkownika 1.01). Kopnięcie zaczęte tuż przed lądowaniem 0,26-0,37 m. Drugie twarde lądowanie w trakcie przewrotu: policjant 0,45 m (main 0,30), Seki 0,28. Trafienie albo pałka 0,23-0,47 s po lądowaniu: najniższy staw do 0,24 m pod ziemią. Ganger i policjant w zwykłym lądowaniu przy 30 kl./s do 0,29 m. Dawny ruch: palce stóp w uniku do 0,76 m pod ziemią. Bez testu: quick, calmLeft i gałąź on w cut-blow.ts, kolejność w rollAt.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: w podanych scenach skok głowy i bioder do 0,20 m na klatkę przy 60 kl./s i 0,35 m przy 30, staw najwyżej 3 cm pod ziemią
- 1.01, 19:00: kopnięcie i mocny cios kończą przewrót jak unik (c11963c74): 304 kopnięcia i 128 kopnięć z trafieniem najwyżej 0,2 cm gorzej niż main. Zostaje mocny cios: stopa w pojedynczych chwilach do 15 cm w ziemi (main do 10), oraz kopnięcie zaczęte jeszcze w locie (0,30 m na klatkę przy 60 kl./s, main do 1,95).
- Trzecia kontrola #2260 (01.01): kopnięcie zaczęte w locie ok. 0,26 s przed ziemią, z dalszym biegiem, rzuca ciałem 0,69 i 0,77 m przy 60 kl./s (main 0,57 i 0,63). Próba bez warunku rig.swing.air w strikeOutOfLanding: 0,69 na 0,27 m. Mocny cios w pierwszych 0,07 s po lądowaniu: do 0,19 m na klatkę przy 60 kl./s, w sondzie klipów do 10 cm gorzej niż main. W symulacji występuje przy trzymanym przycisku ataku (start 0 i 0,03 s po lądowaniu) i jest tam najwyżej 0,2 cm gorszy niż main. Mocny cios zaczęty w locie tuż przed lądowaniem (trzymany przycisk) z puszczeniem biegu zastępuje przewrót: do 0,17 m na klatkę (main 0,49), stopa chwilami do 15 cm w ziemi (main 14).
- 01.01, 22:10: f29d2a434 (#2260): cios i kopnięcie zaczęte w locie zastępują przewrót. Kopnięcie 0,03-0,27 s przed ziemią do 0,25 m na klatkę (main 1,94), przy 30 kl./s 0,31 m (1,80). Kontrola w toku.
- Kontrola #2260: brak testu, że zwykły cios pięścią (bez rig.swing.move) nie kończy przewrotu po lądowaniu; mutacja „każdy cios” w strikeOutOfLanding przechodzi roll-landing.test.ts. Mocny cios z lotu wpuszcza stopę w ziemię do 13 cm w symulacji (main 5).
- Kontrola #2268 (01.01): lądowanie z zatrzymaniem po 0,2 s i kopnięciem opuszcza stopę 26 cm zamiast 22 przy 60 kl./s, 45 zamiast 34 przy 30.

### G-2369 Ostrzeżenie: krojenie kamizelki ma pętle while bez limitu (plate-geometry.ts:409 i 450)
- Ważność: S3 · Zasięg: kamizelka kuloodporna na postaciach
- Opis: Mutacja postaci pochylonej o 1 rad dwa razy zawiesiła test do 900 s. W grze kamizelka kroi się teraz zawsze na wyprostowanej postaci, więc dziś się nie zdarza; brak limitu może kiedyś zawiesić wczytanie. Przy okazji: kamizelka różni się do 3,8 mm zależnie od kierunku, w którym stała postać przy wczytaniu.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: pętle mają limit obrotów i przy jego przekroczeniu oddają ostatni kształt, a wynik nie zależy od kierunku postaci

### G-2370 Kabury i paski: resztki po E14i (pałka Hebi 30-59 mm od kurtki, strzelba w kucaniu 53 mm, pas Seki chowa się w fałdzie uda)
- Ważność: S4 · Zasięg: schowana broń na postaciach, kucanie i bieg
- Opis: Pomiary autora z domknięcia E14i (#2264). Pas biodrowy Seki w kucaniu i w 2 z 6 faz biegu znika pod fałdą uda. Dobycie: dłoń 12 cm od osi kabury w staniu, 39 w kucaniu, ok. 50 od pałki, to zakres E14j (ruch rąk).
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: rękojeść pałki do 15 mm od kurtki, strzelba w kucaniu do 50 mm, pas widoczny na całym obwodzie w kucaniu i biegu

### G-2372 Kurtka Hebi z dwoma lub trzema pasami na broń ma do 1196 trójkątów na pasach
- Ważność: S4 · Zasięg: członkowie gangu w kurtce z kilkoma sztukami broni, Seki w kurtce Hebi
- Opis: Po E14i (#2264): Seki i kaito do 1196 trójkątów na high i 342 na low, ganger do 824 na high (cel 600 i 250). Przyczyna: 60 kawałków na pas ułożony na kurtce. Liczba siatek w kadrze nie rośnie. Kierunek: mniej kawałków tam, gdzie pas biegnie prosto, z nowym obejrzeniem obrazu.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: każdy zestaw z kurtką: do 600 trójkątów na high i 250 na low, odstęp pasa od kurtki co najmniej 1 mm

### G-2373 Pierwsze ułożenie pasów na broń zajmuje 50-150 ms w jednej klatce, a ich siatki nie są zwalniane
- Ważność: S4 · Zasięg: pierwsze pojawienie się zestawu broni i pierwsze wsiadanie z bronią białą
- Opis: Kontrola E14i (#2264), Node na obciążonej maszynie: 50 ms bez kurtki, 120-150 ms w kurtce, wsiadanie 68-250 ms; potem wynik jest z pamięci. Siatka -carry zostaje po zwolnieniu pliku postaci (carry-gear.ts, makeFor i takeOff), 0,13-0,16 MB na wczytanie. Kierunek: liczyć przy wczytywaniu albo w częściach, zwalniać razem z plikiem. Zmierzyć na telefonie.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: ułożenie pasów nie zajmuje w jednej klatce więcej niż 8 ms w Node, a po zwolnieniu pliku nie zostaje geometria -carry

### G-2374 Koszula gangera przebija rękawy kurtki Hebi jako różowe plamki
- Ważność: S4 · Zasięg: ganger.vrm w kurtce Hebi, celowanie, bieg i kucanie
- Opis: Błąd sprzed E14i, na main w tych samych miejscach (kontrola #2264, 5 par kadrów).
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: kadry gangera w kurtce w celowaniu, biegu i kucaniu bez pikseli koszuli na rękawach

### G-2376 Przewrót po lądowaniu rozpoznaje koniec ciosu po równej stałej, a trzy warunki nie mają testu
- Ważność: S4 · Zasięg: air-clips.ts, cut-blow.ts, move-clips.ts
- Opis: KICK_IN i ROLL_IN mają tę samą wartość 7,2, a stepCut rozpoznaje przewrót po cut.calm === ROLL_IN, więc zmiana jednej stałej po cichu wyłącza gałąź dla kopnięcia. Usunięcie rig.swing.air i move w strikeOutOfLanding oraz outOfLanding.has(sw) przechodzi testy (kontrola #2260, 01.01).
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: rozpoznanie przewrotu po rodzaju, nie po liczbie; usunięcie każdego z trzech warunków kładzie test
- Kontrola #2260 (01.01): bez testu też rig.swing?.move i outOfLanding.has(sw) oraz kopiąca stopa (obie stopy, od razu cała, w połowie). Gałąź held w cut-blow.ts trafia w KICK_IN tylko przez równą wartość 7,2 z ROLL_IN.

### G-2377 Plac Zamkowy: auto trasy 60 stoi na końcu pasa, a trasa 61 w nie wjeżdża
- Ważność: S3 · Zasięg: (740; 281), trasy 60 i 61
- Opis: Auto trasy 60 stoi na końcu pasa 41-50 s, a auto trasy 61 w nie wjeżdża (ziarno 1). Tak samo na main; znalezione przy G-2375 (01.01). Może dotyczyć tego samego miejsca co zderzenie (742; 343) zgłoszone przy rondach.
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: Plac Zamkowy na 12 ziarnach bez najechania przy końcu pasa trasy 60

### G-2380 Kafle mgły neonów: zmiana rozmiaru okna bez testu
- Ważność: S4 · Zasięg: npr/mist-tiles-pass.ts
- Opis: Mutacja liczenia piksela obrazu raz przechodzi testy, bo żaden nie rysuje kafli po zmianie rozmiaru; w grze działa (kontrola #2265). Przy okazji komentarz w mist-tiles.ts: inne cele sceny, jak sonda mokrej ulicy, dostają w = 0.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: po zmianie rozmiaru silnika i drugim rysowaniu neonPixel jest nowy

### G-2381 Lądowanie z wybicia po kopnięciu w sprincie ma szarpnięcie w jednej klatce
- Ważność: S4 · Zasięg: renderer/clips/{move-clips,full-feet}.ts, 0,52-0,57 s kopnięcia
- Opis: W 2-3 fazach biegu na 20 biodra spadają o 10-12 cm między klatkami po ok. 4 cm (5,95 m/s: 12 cm, 6,6 m/s: 14 cm); zwykłe lądowanie ze skoku ma 27 cm. Trafienie w trakcie przy 30 kl./s 25 -> 30 cm. Kontrola kopnięcia 01.01.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: 20 faz biegu przy trzech prędkościach: biodra do 8 cm na klatkę przy lądowaniu z kopnięcia

### G-2382 Generator dźwięków: liczba wirników i promień wydechu z karty działają nie jak w fizyce
- Ważność: S4 · Zasięg: packages/engine/src/audio/gen, tools/dzwieki; gra tego nie ładuje
- Opis: Podwojenie liczby wirników ścisza o 3 dB zamiast dodać ok. 3 dB. Pole tail nic nie robi, granica 600 Hz jest na sztywno. Pętla silnika w próbie ma zamkniętą przepustnicę w czasie zmiany biegu (jazda.ts), czego gra nie robi. Brak testu przy częstotliwości innej niż 48 kHz; strażnik importu siedzi w teście ze skrótami i liczy się przy każdej zmianie packages/*/src (kontrola #2263, 01.01).
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: podwojenie wirników głośniej o 2-4 dB, tail zmienia widmo, test przy 44,1 kHz; przed następną próbą i przed etapem na żywo

### G-2383 Kto stoi w szparze między autami do 0,8 m, nie wychodzi z niej i pcha auto
- Ważność: S3 · Zasięg: walka i wezwanie patrolu przy zaparkowanych autach
- Opis: Dalszy ciąg G-2365 i G-2366 (#2269). roundCars (round-cars.ts) nie liczy wylotów dla miejsca, w którym ktoś stoi: wróg albo strażnik w szparze 0,7-0,8 m, gdy cel jest z boku, pcha auto przez 600 z 600 kroków. Radiowóz odjeżdża wtedy po CREW_WAIT (30 s) bez tego strażnika. Pomiar autora: S/obejscie/wyj.
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: w szparze 0,7-0,8 m z celem z boku postać wychodzi najbliższym wylotem i nie pcha auta dłużej niż 200 kroków; radiowóz nie zostawia żywego strażnika
- Kontrola #2269 (440 nowych scen): pchanie ponad 200 kroków zostało w 10 (main 52), np. trasa/auta/ziarno 44/2/101, 60/6/101, 12/6/307. Przy szparze 0,65-0,75 m między skręconymi autami wróg czeka 2,8-3,3 m od Seki, dawniej czasem się wcisnął (ciosy 256, main 260). Pościg przy obu stronach radiowozu zastawionych na 0,7 m: po 32 s załoga zostaje na ulicy, na main wsiadała po 32-39 s. Korek ruszający co 1,5 s: komplet wsiada w 12 z 24 scen.

### G-2384 Drugi strażnik drży w miejscu, czekając za pierwszym przy drzwiach radiowozu
- Ważność: S4 · Zasięg: wsiadanie załogi radiowozu jedną stroną
- Opis: Gdy obaj wsiadają tą samą stroną, bo drugą zastawia wóz, drugi przez ok. 1 s drobi w miejscu. Zauważone przez autora #2269.
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: czekający strażnik stoi: przesuw i obrót w tym czasie do 2 cm i 5 stopni

### G-2385 Na Probostwie ruch gęstszy niż dzisiejszy zakleszcza się na pięciu wąskich miejscach
- Ważność: S4 · Zasięg: Probostwo, trasy 109 i 110, dopiero przy aucie co 5 s i częściej z obu stron
- Opis: Kontrola #2267: sztuczny strumień z obu stron, zatory gałąź / main: auto co 3 s 12/5 z 15 prób, co 4 s 9/3 z 25, co 5 s 4/0 z 25, co 6 s 0/0; najechań za to 1 wobec 42. W grze auta jadą co ok. 7 s: 276 przejazdów, 0 najechań, postój do 3 s. Wyjdzie przy zagęszczeniu ruchu.
- Status: później
- Pakiet właściciela: packages/sim
- Test przyjęcia: strumień co 4 s z obu stron przez 4 minuty na 25 ziarnach: nie więcej zatorów niż przed #2267 i najwyżej 2 najechania

### G-2386 Próg kierunku b.most w traffic-narrows bez testu z drugiej strony
- Ważność: S4 · Zasięg: wąskie miejsca dróg, sam test
- Opis: Kontrola #2267: zmiana progu b.most z 0 na 0,5 w narrowsOf (traffic-narrows.ts) przechodzi testy, a dokłada wąskie miejsca ośmiu parom tras (10:16, 10:17, 13:34, 13:35, 13:36, 74:83, 127:128). Obecna wartość działa dobrze.
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: przypadek z pasem skręcającym do cosinusa ok. 0,3 pada po zmianie progu

### G-2387 Pierwsze otwarcie ekwipunku zatrzymuje obraz na ok. 0,1 s w nowym cieniowaniu
- Ważność: S4 · Zasięg: lalka w ekwipunku, pierwsze otwarcie po starcie gry, cieniowanie z ADR-0142 C4
- Opis: Lalka liczy kształt głowy i linie całego pliku postaci w jednym ciągu (renderer/preview-stage.ts), 72-126 ms w pomiarze autora #2271. Na ulicy ta sama praca idzie krokami po ok. 4 ms na klatkę (FrameWork).
- Status: w PR; wcześniej: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: przy pierwszym otwarciu ekwipunku żadna klatka nie liczy pliku postaci dłużej niż 8 ms, a lalka wygląda jak dziś

### G-2388 Żaden test nie pilnuje, że praca nad plikiem postaci idzie małymi krokami
- Ważność: S4 · Zasięg: wczytanie nowej postaci w trakcie gry, nowe cieniowanie (ADR-0142 C4)
- Opis: Kontrola #2271: PER_STEP.takes i PER_STEP.casts (renderer/fringe-shade.ts) oraz PER_STEP (renderer/head-form.ts) podniesione do 1e7 przechodzą testy, więc zacięcie 72-126 ms mogłoby wrócić niezauważone. Dziś podział działa: 475 i 801 kroków na plik.
- Status: w PR; wcześniej: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: test liczy pracę jednego kroku (wierzchołki albo promienie) i pada przy podanych mutacjach

### G-2389 Kontur postaci przy 1440 i 2160 liniach sięga 2-3 razy dalej niż przy 720 i dokłada wywołań w tłumie
- Ważność: S4 · Zasięg: komputer z dużym ekranem, jakość medium i high
- Opis: Próg gaśnięcia konturu (LINE_PX w npr/outline.ts) liczy się w pikselach obrazu, a każda linia to dwa wywołania. Budżet wywołań na Rynku (364 z 378) sprawdzono tylko przy 720 liniach. Kontrola #2271: odczyt kodu, liczby wywołań przy 1440 i 2160 nikt nie zmierzył. Bez testu są też: okulary gasnące razem z postacią na low i kamera aktywna zamiast pierwszej w scenie.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: liczba wywołań na Rynku w tłumie przy 2160 liniach najwyżej 10 % większa niż przy 720

### G-2390 Auta na zakręcie przy (742; 343) zderzają się, bo styk widać dopiero 0,8 m przed nim
- Ważność: S3 · Zasięg: al. Tysiąclecia i Lubartowska, skręt przy (742; 343), ziarno 22, 8:00
- Opis: Autor ronda (fix/rondo-pierwszenstwo, runda 2): dwie jadące z ruchu ocierają się o siebie przy (742; 343). Ta sama para postawiona na main też się zderza (S/rondo, para58b-main.txt). bodiesMeet (packages/sim/src/systems/traffic-bodies.ts) rozpoznaje przecięcie obrysów ok. 0,8 m przed stykiem, za późno na hamowanie.
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: para z ziarna 22 mija (742; 343) bez styku na main i na gałęzi, a 6 zestawów al. Tysiąclecia nie ma więcej najechań niż przed zmianą

### G-2391 Auto i trolejbus wjeżdżające obok siebie na rondo Cybulskiego od Mełgiewskiej stają dla siebie nawzajem na stałe
- Ważność: S3 · Zasięg: rondo Cybulskiego, trasy 85 i 86 z trolejbusem trasy 87
- Opis: Kontrola #2272, także na main. Para postawiona sama: trasa 86 zakleszcza się w 22 z 192 startów na main i na gałęzi, trasa 85 w 64-75 na main i 64-69 na gałęzi. W ruchu, 6 ziaren po 180 s: main 2 zakleszczenia, gałąź 0. Z autem gracza przy wjeździe trasy 88, ziarno 102, gałąź stała ponad 100 s, main nie.
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: 192 starty pary (trasa 85 i 86 z 87): żadne nie stoi dla drugiego dłużej niż 20 s, bez najechań

### G-2392 Trolejbus po skręcie w Lubartowską bywa na ostatnim przystanku do 87 s zamiast 12 s
- Ważność: S4 · Zasięg: Lubartowska, przystanek s 655, trolejbus zatrzymany po drodze dłużej niż ok. 15 s
- Opis: Kontrola #2272: rozkład zawija się na początek pasa (paceToStop w packages/sim/src/systems/traffic-drive.ts). Gdy Seki patrzy, trolejbus na main i tak staje 22 m dalej, na końcu pasa.
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: trolejbus zatrzymany przed skrętem na 20 s stoi na ostatnim przystanku najwyżej 20 s

### G-2393 Auto lądujące na rondzie nie liczy drogi, którą przejedzie zaraz po lądowaniu, i zdarza się najechanie
- Ważność: S4 · Zasięg: rondo Cybulskiego, ziarno 103, ok. 89 s, trasy 94 i 90, poza wzrokiem gracza
- Opis: Kontrola #2272: clearBehind (packages/sim/src/systems/traffic-spawn.ts) sprawdza miejsce z tyłu, nie przód. Main nie sprawdza tego wcale. Bez testu: lądowanie z odsunięciem od osi (aside) i odstęp drugiego auta z boku (inItsWay w traffic-rounds.ts).
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: ziarno 103, 180 s na Cybulskiego bez najechania; liczba aut przy rondzie nie spada

### G-2394 Jadący po rondzie stoi ok. 80 s dla auta, które nie może ruszyć, bo przed nim stoi auto gracza
- Ważność: S4 · Zasięg: rondo Cybulskiego, auto gracza przy wjeździe Mełgiewskiej
- Opis: Kontrola #2272: paceLettingIn (packages/sim/src/systems/traffic-rounds.ts) nie sprawdza, czy wpuszczany może ruszyć. Na main w tym miejscu stoi tyle samo (83 s). Krok symulacji przy rondach ok. 5-20 % dłuższy, pomiar orientacyjny na obciążonej maszynie.
- Status: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: auto gracza przy wjeździe, 8 ustawień po 2 ziarna: nikt na rondzie nie stoi dla wpuszczanego dłużej niż 10 s

### G-2395 Powiększanie obrazu przy ?piksele=: dwa miejsca bez testu i pomiar części post
- Ważność: S4 · Zasięg: tylko z parametrem ?piksele= (ADR-0079 K2)
- Opis: Kontrola #2273. Bez testu: kierunek zapasowy przy zerowym gradiencie (packages/engine/src/npr/fewer-pixels.ts, size < 1.0 / 32768.0), bez niego dzielenie 0/0 w środku cienkiej linii, oraz powrót ostatniego przebiegu na koniec łańcucha w pierwszej klatce po włączeniu skanera. Z odczytu kodu: ?koszt= z wyłączoną częścią post nie zdejmuje z parametrem wszystkich przebiegów; ?koszt=moc tego nie używa.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: linia 1 piksela i szachownica dają skończony wynik; w pierwszej klatce skanera jedno rysowanie na płótno; przed włączeniem 0,85 domyślnie

### G-2396 Poświata neonów miasta prześwituje przez głowę i szyję postaci
- Ważność: S3 · Zasięg: postacie stojące przed jasnym neonem, tylko wygląd pełna moc (look=full)
- Opis: Kontrola obrazu cieniowania (#2278): Mori z profilu z 1,3 m na Rynku, look=full i look=full,elewacje, ma zieloną plamę na szyi i żuchwie. To poświata miasta (GlowLayer) liczona bez postaci, więc szyld za głową świeci na skórze. Naprawa wymaga, żeby postacie zasłaniały poświatę w jej przebiegu, czyli połączenia dwóch przebiegów rysowania; razem z pełną mocą, przed włączeniem jej dla gracza (P2).
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: ten sam kadr Moriego z neonem i bez: jasność skóry rośnie najwyżej o 5/255

### G-2397 Testy kroju ubrań i modelu Seki w Pythonie nigdy nie działają w CI
- Ważność: S3 · Zasięg: tools/blender/test/wardrobe.test.ts, część base-layer.test.ts, mutacje plików Pythona
- Opis: Kontrola #2277: maszyny CI nie mają numpy, scipy i Pillow, więc testy kroju są tam pomijane, a wynik CI jest zielony. Wyższy krój warstwy podstawowej (e8f00e775) zepsuł test dołu bluzki i CI tego nie pokazało. Dziś liczy je tylko maszyna orkiestratora.
- Status: zgłoszone
- Pakiet właściciela: tools
- Test przyjęcia: praca CI z zależnościami Pythona (wersje przypięte) uruchamia te pliki, gdy zmienia się tools/blender albo seki.vrm, i pada na e8f00e775

### G-2398 Cienka końcówka włosów traci linię ekranu na tle nieba
- Ważność: S4 · Zasięg: postacie na tle nieba, nowe cieniowanie
- Opis: Kontrola #2278: figure-line.ts uznaje niebo za postać, bo bufor normalnych jest czyszczony kolorem (0,0,0,0), a alfa 0 znaczy „postać”. Końcówka szerokości 1-2 px ma linię na tle ściany (1, 1, 1 dla 1, 2, 3 px), a na tle nieba nie (0, 0, 1). Obrys z siatki zostaje.
- Status: zgłoszone
- Pakiet właściciela: packages/engine
- Test przyjęcia: końcówka 1 i 2 px przed niebem zachowuje linię tak jak przed ścianą (piksel z depthAt <= 0 liczony jako miasto)
- Z tej samej kontroli, też drobne: pale * (1.0 - hair) w figure-neon.ts bez testu (jasne włosy w neonie), próg 0,5 długości normalnych brył tłumu bez testu (0,544), krótki biały brzeg na czubku głowy bryły jak dotąd.

### G-2399 Pięć miejsc kroju pełnych części stroju Seki bez testu
- Ważność: S4 · Zasięg: części stroju z E14b, których gra jeszcze nie rysuje (ADR-0132)
- Opis: Kontrola #2277: przechodzą mutacje: fork() bez działania, pas z klamrą wciągnięty do kurtki (próg 1.1 w made), dół kurtki low - .003 zamiast + .003, wnętrze w lined z odwróconymi trójkątami, podeszwa z wnętrzem (próg .05 w boots). Do zrobienia przed E14c, gdy części trafią do gry.
- Status: zgłoszone
- Pakiet właściciela: tools/blender
- Test przyjęcia: każda z pięciu mutacji pada w test_wardrobe.py
- Kontrola 2 (#2277) dodała dwa miejsca: kieszeń uda nie odsuwa się ze spodniami (legwear, pętla po pouch i pads) i wnętrze cholewki 10 mm zamiast 50 mm. Do tego test_waist_keeps_its_distance ma tylko 0,04 mm zapasu (9,76 przy granicy 9,80 mm).

### G-132 Smoke „quicksave/quickload” flaky pod obciążeniem (także na main)
- Status: zgłoszone (weryfikator ADR-0057, 1.11)
- Ważność: S3 (test, nie gra); priorytet średni, bo czerwony CI kosztuje cykl
- Gdzie: `e2e/smoke.spec.ts`, test quicksave/quickload; przy load ponad 15 F5 albo F9 trafia na stronę zablokowaną długim zadaniem (Press F5 8,8 s, poll 30 s na „Game saved”)
- Pomiar: na `feat/loading-screen` 2/5 czerwone przy load 20–26, 4/4 zielone przy 7–15; na origin/main 1/4 czerwone (F9)
- Pakiet właściciela: e2e (QA), możliwa przyczyna w app (synchroniczne zadania po klawiszu)
- Test przyjęcia: ślad z długimi zadaniami przed i po; bez podnoszenia limitu czasu (ADR-0046)

## Mapa pokrycia
| Obszar / rodzaj | Ostatnio | Czym |
|---|---|---|
| Trasy aut: nawierzchnia, budynki, mosty | 2026-10-30 | skan |
| Trasy pieszych na pasach aut | 2026-10-30 | skan |
| Meble: pasy, ściany, woda, tory | 2026-10-30 | skan, pomiar |
| Auta zaparkowane: meble, trasy pieszych | 2026-10-30 | skan, pomiar |
| Rekwizyty gry i NPC: wysokość | 2026-10-30 | skan, pomiar |
| Budynki: nakładanie | 2026-10-30 | pomiar |
| Zrzuty: 3 Maja, Lubartowska, Dmowskiego, Plac Zamkowy, Mełgiewska, Plac Litewski, Rynek, Grodzka, Plac Wolności, Łokietka, Królewska, Bazar, mosty Bystrzycy | 2026-10-30 | zrzuty |
| Podzamcze i Nabrzeże (łowca): trasy przez bloki scen, pomosty, wysokości aktorów, Nowy Plac Targowy, latarnie nad Bystrzycą | 2026-10-30 | pomiar, zrzuty |
| Krakowskie i Stare Miasto (łowca): 15 bram przechodnich w obie strony, tłum względem budynków i mebli, kable kanionu, podstawy budynków, Narutowicza, Radziwiłłowska, Plac po Farze, Plac Katedralny | 2026-10-30 | pomiar, zrzuty |
| Sieć pasów aut: ślepe końce, szwy chunków, krótkie łańcuchy, łącznice bez nazwy (łowca) | 2026-10-30 | pomiar, skan `lane-dead-end`, `street-seam-gap`, `car-road-hole` |
| Ruch w czasie: korki, skoki pozycji, kolizje przy skrzyżowaniach (weryfikatorzy G-006) | 2026-10-30 | symulacja-sonda, test `traffic-junction-drive` |
| Słupki i łańcuchy w całym mieście (G-032) | 2026-10-30 | skan `bollard-chain-*`, zrzuty |
| Postacie wątku i wskaźniki zadań (G-035) | 2026-10-30 | test sesji |
| Wnętrza (klinika, Neon Koi, Tessen, Trasa Podziemna): spójność pomieszczeń, NPC w środku 240 s, obszary na progu, zrzuty FPP (łowca) | 2026-10-31 | pomiar kolizji, symulacja, zrzuty |
| Zamek i Podzamcze wokół (Plac Zamkowy, brama, Dziedziniec, Donżon, Kaplica): dostępność pieszo, szew chunków x = 920 (zapas ok. 5 m przy `loadRadius` 30), nakładanie brył (łowca) | 2026-10-31 | pomiar, zrzuty |
| Ekran ładowania (ADR-0057, weryfikator): etapy i postęp, wiszące pobranie, zapis w trakcie, układ na telefonie, smoke pod obciążeniem | 2026-11-01 | testy sesji, sondy, e2e |
| Nieoglądane: wnętrza w TPP w ciasnym pokoju, zapis i wczytanie w środku, 60 s przerwy autozapisu, schody na wzgórze zamkowe, latarnie i AI na zboczu, Ruska (zrzuty), Kalinowszczyzna, noc i deszcz z bliska, telefon, ekran tytułowy | - | - |
