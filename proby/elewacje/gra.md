# Elewacje i dachy w grze: rozpoznanie pod ADR-0143 P3

Stan kodu: `/home/user/SpinalTap` main `719382dc`, 22.12. Skróty: `MC` = `packages/engine/src/renderer/mapcity`, `NPR` = `packages/engine/src/npr`, `LUB` = `packages/sim/src/content/lublin`. Liczby oznaczone (pomiar) policzyły skrypty z `gra-pomiar/` (`pomiar.ts`, `gra.ts`, `budzet.ts`, `dodatki.ts`; wyniki `wynik.json`, `gra.json`) w node, bez GPU, na maszynie z obciążeniem 10-13 przy 4 rdzeniach.

## 1. Najważniejsze wnioski

1. **Budżet wierzchołków miasta jest prawie pełny.** Odtworzona suma z testu `packages/engine/test/map-city.test.ts:217-252`: **2 467 170 z 2 500 000, zapas 32 830** (pomiar). Komentarz w teście (1 995 112 z 17.12) jest nieaktualny: doszły Niecała i Chopina. 79% sumy to grunt (1 943 082), bliskie elewacje 118 429, dalekie 67 280. Test buduje bliskie siatki w 170 m od punktu (0, 0): 12 komórek, ok. 9,8 tys. okien, więc zapas daje ok. 3,3 wierzchołka na okno. Jedno pudełko (`MeshSink.box` bez spodu) to 20 wierzchołków i 10 trójkątów. Bogatsza geometria bez decyzji o budżecie nie przejdzie.
2. **Telefon ma sufit trójkątów** 1 470 000 (`tools/perf-budgets.json`, `phone-low`), ostatni zapis w komentarzu 1,429 mln, zapas ok. 41 tys. W 80 m od miejsca tego testu (270, -81) jest ok. 3,3 tys. okien, więc dwa pudełka na okno to do 65 tys. trójkątów przed odcięciem komórek poza kadrem. Telefon musi dostać wersję oszczędną (`lite`).
3. **Wywołań rysowania nowy detal nie doda**, jeśli wejdzie w istniejącą siatkę `near` komórki. Kolor, cień i G-buffer kreski rysują tę samą siatkę, więc rosną wierzchołki w trzech przebiegach.
4. **Okna liczy shader z UV zaokrąglonych** (kondygnacja do 0,1 m, przęsło do 1 cm). Geometria liczona z surowego `f.storey` rozjeżdża się z oknem do **0,39 m**, a na 445 z 821 budynków z piętrami ponad 5 cm (pomiar). Trzeba liczyć z wartości odkodowanych.
5. **Drzwi gry przesuwają siatkę okien.** Ściana z otworem jest cięta na kawałki i każdy ma UV od zera (`MC/facade-plan.ts:102-113`, `MC/facade-parts.ts:12-32`). Dotyczy 74 budynków poza zabytkami, 147 ścian, ok. 2,3 tys. okien, w tym kliniki i Neon Koi (pomiar).
6. **Epoki budynku nie ma w danych**, a renderer nie zna dzielnicy. 989 z 1195 budynków bez przepisu ma jeden styl okien: `tenement`.

## 2. Skąd biorą się cechy budynku

Dane: `LublinBuildingData` w `LUB/types.ts:10-69`. Renderer dostaje je przez `buildingView` (`LUB/index.ts:81`) jako `MapBuilding` (`MC/facade-frame.ts:17-69`).

| Cecha | Dostępna w rendererze | Uwaga |
|---|---|---|
| funkcja `use` | tak | 8 wartości, `tools/osm-import/src/building-tags.ts:100-115`; samo `building=yes` staje się `residential` |
| wysokość, kondygnacje | tak | 337 budynków ma wysokość domyślną, reszta: LoD1 639, LoD2 107, `height` 36, `levels` 76 (pomiar) |
| obrys, spadek terenu | tak | `ring`, `base`, `foot` |
| ziarno | tak | `look` = FNV-1a z id OSM, stałe |
| sklep w parterze | tak | `shopfront` (234 budynki) |
| kształt i wysokość dachu | tak | `roof`, `roofShape` |
| kolor i materiał z OSM | tak | tylko 10 budynków z kolorem i 3 z materiałem |
| sąsiedzi | tak | `blind`, `coveredTo`, `hiddenTo` na ścianie (`facade-frame.ts:99-120`) |
| nadbudowa `rise`, `clutter` | tak | z dzielnicy, `LUB/vertical.ts:32-45` |
| dzielnica | **nie** | jest w danych kafla, do widoku trafia tylko `vertical` i `signs` |
| `heritage` | **nie wprost** | przekłada się na brak nadbudowy poza Starym Miastem |
| nazwa, id OSM | nazwa tak, id nie | zabytki dopasowuje pozycja i liczba narożników, `MC/landmarks/match.ts:67-93` |
| epoka | **brak w danych** | import nie czyta `start_date` ani `building:architecture` (grep po `tools/osm-import/src`) |

Dzielnicę bez zmiany `core` można odczytać po pozycji w rendererze, wzorem `match.ts` (`wallAt`, `towerAt`). Epokę da się tylko przybliżyć z funkcji, liczby kondygnacji, `heritage`, kształtu dachu i dzielnicy.

### Style okien (pomiar: 1213 budynków z danych, w tym 18 części zabytków z przepisu; poniżej 1195)

Reguła wyboru: `windowFor`, `MC/facade-style.ts:166-185`; stałe `WINDOW_STYLE` w wierszach 14-29.

| Styl | Budynków | Okien na piętrach | Prostokąt okna w polu (u, fy) |
|---|---|---|---|
| tenement | 989 (83%) | 41 211 | 0,30-0,70 · 0,24-0,80 |
| civic | 61 | 4 195 | 0,28-0,72 · 0,20-0,86 |
| none (garaże) | 53 | 0 | brak |
| modern | 45 | 2 545 | 0,10-0,90 · 0,25-0,84 |
| church | 20 | jeden lancet na przęsło, przez wysokość ściany | szer. 0,28 przęsła, ostrołuk |
| block | 17 | 2 857 | 0,20-0,80 · 0,30-0,76 |
| industrial | 10 | 88 | 0,04-0,96 · 0,56-0,80 |

Dzielnice (wszystkie / tenement): Krakowskie `shinsekai-7` 284/227, `targ` 277/231, `kanal` 191/172, `czechowka` 173/144, `niecala` 108/84, `chopina` 96/74, `podwale` 38/33, `doki` 28/24.

Funkcje: residential 891 (874 tenement, 17 block), commercial 97 (60 tenement, 37 modern), garage 53, civic 51, historic 49, church 24, other 20, industrial 10.

Kondygnacje: 1: 288, 2: 145, 3: 367, 4: 262, 5: 94, 6: 30, 7 i więcej: 9. Wysokość bez dachu: poniżej 6 m 327, 6-10 m 301, 10-14 m 385, 14-18 m 148, 18-25 m 40, od 25 m 10.

Attyka: parapet 1019, crenel 14, brak 162. Gzyms główny ma 1125 budynków, gzyms międzypiętrowy 1050, neon pod gzymsem 144. Dachy: płaski 959, czterospadowy 113, dwuspadowy 86, mansardowy 14, naczółkowy 13, kopuła 6, namiotowy 3, pulpitowy 1. Ściana: tynk 1106, beton 89, cegła 10, metal 6 (razem z 16 budynkami dołożonymi przez grę). Nadbudowę ma 501 budynków: targ 162, Krakowskie 142, Czechówka 69, Niecała 44, Chopina 38, Stare Miasto 29, Podwale 12, doki 5.

Wniosek dla wariantów: różnorodność trzeba zrobić wewnątrz stylu `tenement`. Losowania w `facadeStyle` (`facade-style.ts:251-291`) mają stałą kolejność z `prng(look ^ 0x51ab1e)`. Nowe losowanie musi iść na koniec (wzór `surfaces`, 293-316) albo z osobnym xorem, inaczej zmienią się kolory i układ całego miasta.

### Klinika i Neon Koi (pomiar)

| | Klinika `w67499277` | Neon Koi `w66330644` |
|---|---|---|
| komórka | `2:-1` | `2:-1` |
| styl | tenement, tynk `#bcb2a0`, attyka 1,10 m, dach płaski | tenement, tynk `#e0a96d`, bez attyki, dach czterospadowy 6,8 m, neon `#00e5ff` |
| kondygnacje, wysokość | 4; 14 m domyślna | 3; 12,7 m z LoD2 |
| kondygnacja surowa / w shaderze | 2,777 / 2,8 m | 3,354 / 3,4 m |
| parter (kondygnacja × 1,25) | 3,47 m | 4,19 m |
| okap (świat) | 12,20 m | 12,20 m |
| nadbudowa | 9 m | 18 m |
| ściany z oknami | **jedna: południowa 9,3 m, 3 przęsła po 3,10 m** | południowe 5,4 m, 13,9 m i uskok 1,6 m, północna 21,3 m (8 przęseł) |
| drzwi gry | 1,6 × 2,6 m, u 2,9-4,5 m | 1,0 × 2,3 m (u 0,4-1,4) i 2,2 × 2,6 m (u 9,7-11,9) |

Klinika ma trzy ściany ślepe, więc cały kosztowny detal siedzi na fasadzie szerokości 9,3 m. Drzwi leżą na granicy przęseł, nie w osi. Koi z `rise` 18 m traci dach skośny, gdy nadbudowa się mieści (`stacked`, `facade-plan.ts:160`).

## 3. Jak liczone są okna i jak w nie trafić

Rama: `facadeFrame`, `MC/facade-frame.ts:206-242`.
- `eave = top - attyka`, `storey = clamp((eave - base - (gzyms ? 0,7 : 0,25)) / (levels + 0,25), 2,4..7,5)`, `ground = storey × 1,25`.
- Przęsło = długość ściany / round(długość / `style.bay`), 0 na ścianie ślepej.
- UV: x = metry od początku kawałka ściany, y = metry nad `base` (`facade-parts.ts:12-32`).
- UV2 (`wallMeta`, `facade-frame.ts:155-158`): kondygnacja do 0,1 m, przęsło do 0,01 m, materiał, styl + 8 dla sklepu, ziarno w 256 koszykach. Odczyt w shaderze: `facadeDecode`, `NPR/toon-city.ts:23-31`.

Okno piętra r (od 1) w przęśle c:

```
storey', bay' = wartości odkodowane (metaStorey w facade-frame.ts:160, decoded w door-slots.ts:49-52)
u0..u1 = (c + [u0s, u1s]) · bay'
y0..y1 = base + 1,25·storey' + (r − 1 + [fy0, fy1]) · storey'
punkt  = wallPoint(w, uKawałka + u, y) + normalna · wysunięcie     (facade-props.ts:38)
rzędów = floor((eave − base − 1,25·storey') / storey')
```

Pułapki:
1. **Zaokrąglenie.** Użyć `decoded`, nie `f.storey`. Klimatyzatory i talerze używają dziś surowego `f.storey` (`wall-clutter.ts:78-84`, `facade-props.ts:168-180`), więc już są lekko przesunięte względem okien.
2. **Drzwi gry.** Po cięciu kawałek ściany zaczyna UV od 0. Klinika: okna kawałków stoją od u 0, 2,9 i 4,5 m, więc część jest ucięta krawędzią kawałka. `groundGlass` (`door-slots.ts:59-76`) liczy od początku całej ściany, więc nie zna tego przesunięcia. Najprostsza naprawa: przekazać początek `u` do `wallQuad` w `walls()`; wtedy malunek, maska i nowa geometria mają jedną siatkę. Zmienia to wygląd 74 budynków (migawka NPR).
3. **Ucięty ostatni rząd.** Na 38 budynkach pod okapem zostaje ponad 0,4 kondygnacji i shader maluje tam kawałek okna. Nie stawiać tam ościeża.
4. **Parter** ma inne reguły: witryna sklepu o szerokości 1 lub 2 przęseł, od 0,45 m do `ground - 0,85` (`toon-city.ts:118-140`); kamienica ma w przęśle 1 bramę, gdy wypadnie hash.
5. Shader pomija ściany z `storey < 0,05` (`trimMeta`) i powierzchnie poziome. Dodana geometria ma używać `trimMeta`, inaczej dostanie własne okna.
6. Szyba jest malowana na płaszczyźnie ściany. Prawdziwa głębokość wymaga wycięcia ściany albo wystającej ramy; wycięta szyba musi zachować UV, uv2 i `normal` ściany.
7. Dach attyki: w siatce bliskiej ściana kończy się na `eave`, w dalekiej na `top`.

Porty maski szkła, które trzeba trzymać zgodnie: `groundGlass` i `WINDOW_RECT` (`MC/door-slots.ts:39-76`, tylko parter), `packages/engine/test/facade-glass-mask.ts`, `glassFree` w `tools/osm-import/src/decal-walls.ts`. `packages/engine/test/facade-glass-pin.test.ts:33-36` przypina skróty trzech funkcji GLSL, więc praca nad pokojami za oknami go ruszy. Prostokąty okien (`facadeWindow`) powinny zostać bez zmian albo zmienić się we wszystkich portach naraz. Okna łukowe z wizji wymagają nowego kształtu w `facadeWindow` albo pełnego nadłucza z geometrii nad prostokątem.

Dziś malowane przez shader (`facadePaint`, `toon-city.ts:34-91`): cokół do 0,55 m, bonie parteru co 0,42 m, pilastry (gdy ziarno > 0,45), nadproże i parapet okna. Realna geometria tych elementów zdubluje malunek, więc trzeba go wyłączyć bitem albo przykryć.

## 4. Poziomy odległości i budowa komórek

- Komórka 128 m (`MAP_CELL`), siatki `near`, `far`, `signs`, `ground`, `water`. Zasięgi `MC/map-city.ts:35-39`: high near 170 / far 1400, medium 130 / 900, low 80 / 550 m.
- `near` i `far` wykluczają się, bez przenikania (`cell-stream.ts`). Detal pojawia się skokiem na 80-170 m, więc obrys wyższy lub szerszy niż w `far` będzie widać. Nadbudowy są w obu (`planFarVertical`).
- Najwyżej 2 bliskie komórki na klatkę (`cell-stream.ts:14`), bez krojenia wewnątrz komórki. Bliska siatka jest zwalniana dopiero powyżej 2 × zasięg.
- Kolejka dalekich siatek i gruntu: 8 ms albo 10% klatki, co najmniej jedna komórka (`cell-queue.ts`, `frame-slice.ts`).
- Wpięcie: `planNearFrames` i `planFarSolids` w `MC/cell-plan.ts:19-62`. Zabytki idą osobną gałęzią. `lite` = jakość low.
- Siatka `near` rzuca cień księżyca (`cell-builder.ts:203`) i powstaje ponownie po załadowaniu rekwizytów oraz po zmianie mebli obok (`touchNear`).

Rozmiar i czas (pomiar, 122 komórki, budynki jak w grze, po rozgrzaniu):

| | mediana | p90 | maks. | miasto |
|---|---|---|---|---|
| near: czas planu, high (ms) | 18,6 | 84 | 186 | 4 111 |
| near: wierzchołki, high | 25 179 | 91 942 | 167 982 | 4 576 279 |
| near: trójkąty, high | 17 463 | 67 855 | 126 348 | 3 502 615 |
| near: trójkąty, low | 3 100 | 10 488 | 19 410 | 517 523 |
| w tym same elewacje (trójkąty) | 2 003 | 6 955 | 12 013 | 353 376 |
| okna na piętrach | 309 | 955 | 1 582 | 50 896 |

- Ok. 68% wierzchołków `near` w jakości high to rekwizyty z GLB, elewacje ok. 15%.
- Komórka kliniki `2:-1`: 38 budynków, 900 okien, 159 424 wierzchołki, 123 596 trójkątów, 186 ms; low 15 508 trójkątów. Sama klinika 3 276 trójkątów (low 298), Koi 13 309 (low 832).
- Zasięg 170 m od kliniki: 9 komórek, 6 477 okien, 731 tys. wierzchołków, 555 tys. trójkątów. Zasięg 80 m (telefon): 5 komórek, 3 611 okien, 62 tys. trójkątów.
- 20 000 pudełek `MeshSink.box` to ok. 390 ms, czyli ok. 0,02 ms sztuka pod obciążeniem.

Szacunek dokładki (z tych liczb, nie z prototypu): dwa pudełka na okno (nadproże i parapet) w komórce kliniki to 36 tys. wierzchołków, 18 tys. trójkątów i ok. 35 ms; w zasięgu 170 m 259 tys. wierzchołków i 130 tys. trójkątów (+23% trójkątów `near`). Wierzchołek to 14 liczb float, 56 B, więc 259 tys. to ok. 14,5 MB na GPU. Tańszy od pudełka jest zestaw 4 ścianek ościeża: 16 wierzchołków i 8 trójkątów.

Zestaw z wizji (`KIT-ORNAMENT.md`: balkon 30 tys. trójkątów, portal 106 tys., attyka 12 m 159 tys.) jest za ciężki do wpieczenia wprost: jedna attyka przekracza całą dzisiejszą komórkę kliniki. Trzeba własnych brył w `MeshSink` albo mocno odchudzonych modeli jako rekwizytów (limit testu: 6 000 trójkątów na model, `city-props.glb` poniżej 768 KiB; dziś ok. 656 KiB; `packages/engine/test/city-props.test.ts:61-66`).

## 5. Budżety i testy

| Budżet | Gdzie | Limit | Stan | Zapas |
|---|---|---|---|---|
| wierzchołki miasta | `packages/engine/test/map-city.test.ts:251`, ADR-0079 pkt 2 | 2 500 000 | 2 467 170 (pomiar) | 32 830 (1,3%) |
| trójkąty `phone-low` | `tools/perf-budgets.json`, `e2e/npr-perf.spec.ts:328` | 1 470 000 | 1,429 mln (komentarz) | ok. 41 tys. (2,8%) |
| trójkąty high | brak sufitu | | | |
| wywołania / siatki `krakowskie-tpp` | jw. | 541 / 231 | starszy zapis 377 / 165 | ok. 30% limitu |
| `reference` | jw. | 279 / 119 | bez pomiaru | |
| `phone-low` wywołania / siatki | jw. | 239 / 151 | bez pomiaru | |
| near musi być ≥ 4 × far | `map-city.test.ts:104` | | dotyczy przykładu | |
| wysokość near ≤ top + 0,15, far ≤ top + 0,01 | `map-city.test.ts:118-119` | | dla domu z nadbudową | attyka ponad `top` zapali test |
| modele rekwizytów | `city-props.test.ts:61-66` | 6 000 trójkątów, 768 KiB | 671 496 B | ok. 115 KB |
| pamięć | `e2e/tiles-memory.spec.ts` | powrót na start w granicy wycieku | brak budżetu samych siatek | |
| czas budowy jednej komórki | **brak testu** | | p90 84 ms, maks. 186 ms | |

Test sumy buduje miasto bez rekwizytów i bez drzwi gry, więc rekwizyty GLB nie wchodzą do 2,5 mln, a geometria dodana w `planNearBuilding` wchodzi. Test sumuje wszystkie komórki, choć w grze kafle dalekie są zwalniane.

Reguły kodu: plik do 500 linii, funkcja do 120; Babylon tylko przez `packages/engine/src/babylon.ts`; zmiana wyglądu NPR wymaga nowej migawki `e2e/npr-perf.spec.ts`.

## 6. Co już wisi na elewacji i z czym się zderzy

| Element | Plik | Miejsce | Kolizja z nowym detalem |
|---|---|---|---|
| klimatyzator pod oknem | `wall-clutter.ts:28-33, 76-85` | środek przęsła, 0,35 m nad stropem, 0,85 × 0,55 × 0,45 m; 5 076 miejsc na 50 896 okien (10%) | balkon, parapet, konsola pod oknem |
| rura spustowa | `wall-clutter.ts:86-89` | 0,25 m od końca ściany, wysunięta 0,12 m, do okapu | pilaster narożny, gzyms, boniowanie |
| talerz | `facade-props.ts:168-180` | filar między oknami, 0,6 m nad stropem; 563 szt. | pilaster, sieć stiukowa, balkon szerszy niż przęsło |
| markiza | `facade-props.ts:182-206` | pod szyldem, głęb. 1,0-1,3 m; 1 160 szt. | portal, konsole balkonu nad parterem; na budynkach z drzwiami gry brak |
| szyld-ostrze | `blade-housings.ts:28-68` | 0,9 m od końca ściany, wysięg 0,8-1,29 m, do 4,34 m wysokości; 59 szt. | balkon, gzyms międzypiętrowy |
| szyld sklepu | `sign-plan.ts:165-169` | `ground - 0,45`, wysunięty 0,1 m, szer. do 7 m | gzyms parteru, kartusz portalu |
| tablica nazwy | `sign-plan.ts:113` | `eave - 0,9`, 0,12 m | fryz i konsole gzymsu |
| neon pod gzymsem | `sign-plan.ts:246-267` | `eave - 0,66`, 0,22 m; 144 budynki, w tym Koi | każdy grubszy fryz go zakryje |
| tablice lokali | `venue-plan.ts` | od 2,3 m, 0,1-0,13 m | portal, opaski parteru |
| szyldy na wysięgnikach | `bracket-plan.ts` | Stare Miasto (205 budynków), wysięg do 1,5 m, do 5,2 m wysokości | balkon pierwszego piętra |
| neony gry (KLINIKA, NEON KOI, KARAOKE) | `wall-plates.ts`, `facade-frame.ts:274-288` | pasy gzymsów przerywają się wokół nich (`bandGaps`) | nowe pasy muszą brać te same przerwy |
| drzwi | `door-slots.ts`, `prop-door.ts`, `doorway-frame.ts` | na filarach albo w oknach parteru | portal ma czytać te same miejsca |
| bramy przejazdowe | `passage-plan.ts` | 68 budynków poza zabytkami, 2,4-4,8 m szerokości | portal, cokół, oś balkonu |
| kable, lampiony | `canyon-plan.ts:222-242` | zaczep w połowie, 0,2 albo 0,8 ściany ±3 m, od `base + 4,5` do `top - 1` | balkon, konsola; kable czytają też trasy dronów |
| kładki, billboardy | `canyon-plan.ts:301-333` | kładka 2,6 m, `base + 6..11` | balkon, gzyms |
| rusztowania, rury | `wall-clutter.ts:36-66` | ściany ślepe, do 1,4 m | dekor ślepych ścian |
| sprzęt i nadbudowy na dachu | `vertical-plan.ts:138-202` | bryły ≥ 0,9 m od obrysu, taras 0,4 m | attyka ażurowa, szczyt, lukarny |
| dekale, latarnie ścienne | `decal-models.ts` (odstęp 0,003-0,026 m), rekwizyt `lamp-wall-lantern` | na płaszczyźnie ściany | bonie i cokół wystające ponad 3 cm je przykryją |

Osłony i drabiny: mapcity nie rysuje drabin. Drabiny są treścią symulacji (`packages/sim/src/content/builders.ts:269-277`, Alchemia, targ, W-3). Bryła kolizji budynku pochodzi z obrysu (`LUB/city.ts:155-202`) i nie obejmuje gzymsów ani balkonów, więc element nad głową nie zmienia rozgrywki. Element poniżej ok. 2,5 m i wysunięty dalej niż kilkanaście centymetrów łamie zgodność obrazu z bryłą.

Kontrole skanu, które zapali nowa geometria: `sign-in-cornice`, `prop-in-cornice`, `prop-in-door-frame`, `prop-in-balcony` (`tools/glitch-scan/test/facade-solids.ts`, `sign-cornice.ts`; G-1672, decyzja użytkownika 19.12 obejmuje balkony i wykusze). Skan bierze bryły z funkcji renderera, dziś balkony tylko z `porticoBalconies` zabytków. Nowe balkony i gzymsy powinny eksportować swoje pudełka jak `doorwayFrameBoxes` (`doorway-frame.ts:33-60`). Rekwizyty z GLB i kable nie są jeszcze objęte (etap 3 G-1672 otwarty), więc kolizję balkonu z klimatyzatorem albo kablem musi wykluczyć sam plan elewacji.

Proponowana kolejność rezerwacji miejsca na ścianie: drzwi i bramy, neony gry, szyldy i tablice, zaczepy kabli, potem balkony i portal, na końcu klimatyzatory i talerze w wolnych polach. Losowania klimatyzatorów zostawić w tej samej kolejności i pomijać tylko zajęte pola.

## 7. Zabytki

**Z przepisu (18 brył, `MC/landmarks/recipes.ts:380-387`), poza P3:** Nowy Ratusz (`w66264120`, `w619138853`, `w619138854`), Brama Krakowska (`r7224409`, `w617597407`, `w617878341`), Brama Grodzka (`w232362876`), Zamek (`w48500136`), Archikatedra (`w66286341`, `w617763433`, `w617763434`, `w617763435` i 5 części `T-349/katedra-*`), Wieża Trynitarska (`w66286371`). `landmarkFrame` zeruje im okna, attykę, gzymsy i szyldy. Kolejność w planie: `isLandmarkFrame` sprawdzić przed wariantami.

**Bez przepisu, ale zabytkowe według danych (84 budynki):** 49 z `use=historic` i 35 z `heritage`. Dostają dziś zwykłe style proceduralne. Przykłady: Pałac Potockich, Lubomirskich, Czartoryskich i Parysów, Biblioteka Łopacińskiego, Klasztor Kapucynów, kamienice Rynku (Konopniców, Klonowica, Chociszewska, pod lwami, Rynek 4, 10 i 11), Klasztor Dominikanów, Teatr Stary, Baszta Gotycka, Donżon, Ruiny Baszty Żydowskiej, Brama Rybna, Muzeum Czechowicza. Pełna lista: wynik `gra-pomiar/dodatki.ts`. ADR-0143 chroni wprost tylko zabytki z `landmarks`, więc los tych 84 wymaga decyzji. `use=historic` renderer widzi, `heritage` nie.

Kościoły (24) i `civic` (51) też omijają nadbudowę (`isLandmark`, `LUB/vertical.ts:53`).

Gotowe elementy do ponownego użycia z zabytków: `landmarks/kit.ts` (łuk, pilaster, gzyms, hełm), `elevation.ts` (blanki, galeria, przypora, wolny gzyms), `classicist.ts` (bonie, szczyt nad oknem, rzędy okien), `palace.ts` (balkon), `portico.ts`.

## 8. Punkty zaczepienia dla wariantów

1. `facadeStyle` / nowy plik obok: wybór wariantu z `look`, `use`, `levels`, `shopfront`, wysokości i szerokości ściany.
2. `door-slots.ts`: dopisać `upperGlass(f, w)` obok `groundGlass` i użyć jej w ościeżach, balkonach i klimatyzatorach.
3. `facade-plan.ts` `walls()`: początek `u` kawałka przy drzwiach.
4. `cell-plan.ts` `planNearFrames`: plan zdobień po `planNearBuilding`, przed `planWallClutter`, z listą zajętych pól; `lite` z krótką listą elementów.
5. `facade-frame.ts` `trimBands` i `bandGaps`: nowe profile gzymsów.
6. `planFarBuilding`: tylko to, co zmienia sylwetkę (szczyt, attyka, mansarda).
7. `facade-solids.ts` w skanie: bryły nowych elementów.

## 9. Niesprawdzone

- Klatki na sekundę i czas GPU na prawdziwej karcie i telefonie; pamięć GPU.
- Aktualne wywołania rysowania i trójkąty `phone-low` w przeglądarce (liczby z komentarza budżetu). Oryginalny test budżetu nie był uruchomiony: suma pochodzi z własnego skryptu z tymi samymi krokami.
- Czas budowy komórek na wolnej maszynie; podane czasy są zawyżone obciążeniem i nie obejmują tworzenia siatki Babylona ani wysłania na GPU.
- Wpływ kreski (G-buffer) na drobną geometrię: migotanie i grubość linii z daleka.
- Wszystkie zaczepy kabli i trasy dronów wobec konkretnych balkonów; liczba latarni ściennych i dekali na fasadach.
- Czy drabina lub osłona ze zleceń dotyka ściany kamienicy z mapy.
- Dane źródłowe OSM pod kątem samego `start_date` (sprawdzony kod importu, nie surowe pliki).
- Prototyp nowej geometrii nie powstał: dokładki kosztu to szacunki.
