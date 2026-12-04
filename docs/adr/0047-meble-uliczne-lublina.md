# ADR-0047: Meble uliczne Lublina 2077: dane z planu, modele NPR, instancje cienkie, bloki LOD i halo latarń

## Kontekst
Renderer miasta z danych mapowych (ADR-0044) rysuje budynki, teren i nawierzchnie, ale ulice są puste. Plan `docs/world/lublin-street-plan.md` i jego maszynowa wersja `docs/world/lublin-props.todo.json` (480 pozycji, 4052 sztuki) opisują, co tam stoi: pięć typów latarń ze zdjęć, ławki, słupki, drzewa, kosze, pomniki i resztę. Kontrakt jest już w `core`: `StreetPropKind`, `StreetPropItem` i widok `street-props` (rodzaj, x, y, z, yaw, variant).

Ograniczenia:
- dane offline, bez losowości (hash zamiast `Math.random`);
- `WORLD_CHUNKS` i reszta treści gry bez zmian (przenosiny gry do Lublina idą osobno);
- Babylon tylko przez `engine/src/babylon.ts`, części za fasadą `BabylonRenderer`, limity ADR-0031;
- budżety scen gry z `tools/perf-budgets.json` bez zmian, telefon (`low`) ma działać;
- bez dynamicznych świateł per latarnia.

## Decyzja

### Dane: `pnpm osm:props`
- Narzędzie w `tools/osm-import` (`props*.ts`) czyta plan i wygenerowane chunki (teren, nawierzchnie, obrysy budynków, ulice) i pisze `packages/sim/src/content/lublin/props.generated.ts`.
- Format: tabela per id chunka, per rodzaj, płaskie wiersze `x, y, z, yaw, variant` (103 KiB na 3391 sztuk). `content/lublin` dekoduje ją do `LUBLIN_STREET_PROPS: Record<chunkId, StreetPropItem[]>` i daje `streetPropsView(chunkId)`. Widok stoi w początku świata, więc pozycje są światowe, jak przy `ground`.
- `y` to `terrainHeightAt` terenu chunka. Chunk wybiera pozycja sztuki (prostokąt półotwarty), nie podpowiedź z planu; to, co wypada poza chunki, odpada.
- Reguły rozstawiania:
  - `points` i `position` dokładnie;
  - linie z `spacing` co rozstaw; latarnie stają na chodniku tuż za krawędzią jezdni (szukanie wzdłuż normalnej po nawierzchniach chunka), na deptaku w stałym odsunięciu od osi, przed fasadą, jeśli bliżej; ramię latarni patrzy na oś ulicy;
  - „po obu stronach” daje dwa rzędy, drugi przesunięty o pół rozstawu; latarenki stają na fasadzie (pierwszy budynek wzdłuż normalnej), ogródki i potykacze przed fasadą na zmianę stronami;
  - latarnia z linii przesuwa się o 2,5 albo 5 m wzdłuż linii, jeśli stoi w koronie drzewa (3,4 m) albo przy ławce, kiosku, pomniku;
  - linie bez rozstawu: szpalery co 9 m, krzewy i żywopłoty co 6 m, a `count` rozłożony równo po długości;
  - obszary: ciąg Haltona z przesunięciem z hasha id, z minimalnym odstępem, tylko poza budynkami; kiosk i wiata stają w środku swojego obrysu, frontem do najbliższej ulicy;
  - grupy bez geometrii idą za danymi chunków: włazy na jezdni wzdłuż ulic, szafki przy krawężniku, tabliczki z nazwami na rogach skrzyżowań różnie nazwanych ulic, kosze przy przystankach i ławkach bez kosza w promieniu 30 m, kosze z kwiatami na co drugiej latarni pastorałowej i kandelabrze;
  - Plac Litewski: plan prosi o latarnie „po obrysie placu i wzdłuż alejek”, więc poza osiami dochodzi 18 słupów na płytach placu, z dala od drzew.
- `yaw`: z planu, z linii albo w stronę otwartego chodnika (ławki, automaty, kosze), albo do ulicy (wiaty, sygnalizatory, pomniki), w ostateczności z hasha.
- `variant`: 16 bitów FNV-1a id OSM albo klucza pozycji. Niskie bity wybierają kształt (`PROP_SHAPES` w engine, `SHAPES` w narzędziu): pomnik i rzeźba 0 obelisk, 1 postać na cokole, 2 Koziołek, 3 abstrakcja, 4 stela z tablicą, 5 kapliczka; maszt 0 zwykły, 1 Maszt Niepodległości; drzewo 0 lipa, 1 klon, 2 kasztanowiec; ławka z oparciem albo bez; słup ogłoszeniowy grafitowy albo żółty z kopułą. Narzędzie wymusza kształty, które plan nazywa (wysoki maszt, żółty słup Placu Zamkowego). Pomnik i rzeźba nigdy nie biorą kształtu z hasha (G-149): kształt daje ręczna tabela znanych pomników Lublina, a bez wpisu tagi OSM (`memorial`, `artwork_type`, `historic`, `name`); bez dopasowania neutralna stela, abstrakcja tylko dla `artwork_type=sculpture`. Tablice, potykacze, murale i mozaiki nie są wolnostojące i zostają pominięte z powodem (`SKIPPED_ART` w `props-kinds.ts`). Bity 4 do 7 skalują drzewa i krzewy.
- Rodzaje spoza `StreetPropKind`: 21 zmapowanych na najbliższy (np. `trolley-wire` na `trolley-pole`, `tree-row` na `tree`, `hedge` na `shrubs`, `fountain` i `fountain-multimedia` na dysze, `shrine` na pomnik z postacią, `phone-booth` i `parcel-locker` na automat), 42 pominięte z powodem w `props-kinds.ts` (przejścia to dekale, płoty, mury i schody potrzebują własnej geometrii wzdłuż linii, mosty i budynki są strukturami, obiekty w fasadach, tymczasowe, pojazdy). Test pilnuje, że każdy rodzaj planu jest w jednej z tych grup.

### Modele
- `engine/src/renderer/mapcity/prop-*.ts`: czyste plany na `MeshSink` (bez Babylona), we własnym układzie: front +z, stopa w początku. Kolor na wierzchołek, flagi w alfie jak dressing (ADR-0027): szkło latarń, neon i ekrany świecą same.
- Latarnie ze zdjęć: pastorał (żeliwny słup, ramię jak pastorał, wisząca czterościenna latarenka), latarenka na kutym wysięgniku z fasady (ciepła albo zimny LED), kandelabr Placu Zamkowego (żłobkowana kolumna, cztery zawinięte ramiona z kulami), smukły grafitowy słup Placu Litewskiego (poprzeczka i płaskie oprawy LED), latarnia drogowa (wysięgnik, sód, baner, kamera ANPR), latarnia parkowa i reflektor iluminacji.
- Reszta: ławy z listew Placu Litewskiego, granitowe słupki z łańcuchem, trzy sylwetki drzew (korony z gładkimi normalnymi, więc tusz rysuje tylko obrys), krzewy, donice, podwójne kosze z kwiatami, kosze, stojaki, totem roweru miejskiego, słupy ogłoszeniowe, potykacze, tabliczki, szafki, włazy, granitowe kostki, maszty z czerwonym banerem, sygnalizatory, wiaty, przystanki, biletomaty, automaty, kiosk, ogródek (podest, płotek, stoliki, parasol), stragan, słup trakcji z wieszakiem i przewodami, dysze fontann, obelisk Unii, postać na cokole, Koziołek, rzeźba, kamera.
- 2077 oszczędnie: holo-pierścień pod latarenką pastorału, pasek LED na słupie Placu Litewskiego, kolorowe kule kandelabrów, pierścień ekranu na słupie ogłoszeniowym, neon pod ławką, panel w kostce granitowej, opaski czujników na klonach, ekrany automatów, holo-pierścienie obelisku.
- Ten sam kształt daje zawsze tę samą geometrię (test).
- Preset `streetProp`; `selfLit` idzie za porą dnia (1 w nocy, 0,6 w dzień), więc szkło latarń w dzień nie świeci jak w nocy.

### Rysowanie
- `StreetProps` za `MapCity` (widok `street-props` trafia przez `isMapView`), tworzony przy pierwszym takim widoku: scena bez mebli jest taka jak dotąd.
- Sztuki trafiają do komórek 128 m mapy, komórki do bloków 256 m.
- Bliskie bloki: pełne modele jako instancje cienkie, jedna siatka na rodzaj i kształt dla wszystkich bliskich komórek. Komórki wybierają, co trafia do bufora macierzy, a bufor przebudowuje się tylko przy zmianie pasma którejś komórki. Dzięki temu wywołania rysowania rosną z liczbą rodzajów w zasięgu (około 40), a nie z liczbą komórek razy rodzajów (wersja per komórka dawała ponad 100 siatek na Placu Litewskim).
- Dalekie bloki: jedna wypieczona siatka na blok z uproszczonymi drzewami (pień i jedna korona), latarniami (słup i świecące bloki w miejscach świateł), pomnikami i masztami. Drobiazgi znikają.
- Halo: jedna addytywna siatka na blok. Przy każdym świetle sprite zwrócony do kamery (wierzchołki rozciąga shader z UV, przysunięty do oka, żeby szkło go nie zasłaniało) i miękka plama na chodniku pod latarniami ulicznymi. Gaśnie w dzień i we mgle. Poza G-buforem, cieniem i glow. Bez dynamicznych świateł.
- Meble nie rzucają cienia księżyca (instancje nie idą do `MoonShadow`).

### LOD (`PROP_LOD`, histereza 10 m)
| Jakość | drobiazgi | szczegóły | daleko |
|---|---|---|---|
| `high` | 80 m | 170 m | 650 m |
| `medium` | 60 m | 130 m | 480 m |
| `low` | 40 m | 80 m | 320 m |

Blok bliżej niż „szczegóły” rysuje swoje komórki w szczegółach (każda co najmniej wysokie i średnie rzeczy, drobiazgi tylko komórki bliżej niż „drobiazgi”), dalej do „daleko” swoją siatkę daleką, potem nic.

### Podgląd
- `?lublin-preview` spawnuje widok `street-props` każdego chunka, `props=0` je wyłącza (do porównań). Nowe ujęcia: `litewski`, `pastoraly`, `latarenki`, `kandelabry`.
- `?props-gallery` (także z `?lublin-preview`): wszystkie rodzaje i kształty w czterech rzędach (latarnie, zieleń, drobne, większe i pomniki) na granitowym placu, ujęcia `galeria`, `galeria-noc`, `latarnie`, `latarnie-dzien`, `zielen`, `drobne`, `drobne-noc`, `stoiska`, `rzezby`.

## Konsekwencje
- Dane: 3391 sztuk w 20 chunkach (Krakowskie 1566, Stare Miasto 586, Podzamcze 772, Nabrzeże 467). Najwięcej: drzewa 611, krzewy 433, latarnie drogowe 363, słupki 356, ławki 337, włazy 187, latarenki 171. Odpadło 116 sztuk poza chunkami, 77 w obrysach budynków (dziedzińce wypełnione przez importer, drzewa w nich przebiłyby dach), 41 za blisko tego samego rodzaju. Latarenek jest 171 z 236 z planu: na szerokim Rynku i przy placach fasada bywa dalej niż 16 m od osi.
- Wierzchołki modeli: od 44 (kostka) do 953 (kandelabr); pastorał 836, drzewa 210 do 344, słupek z łańcuchem 128; dalekie latarnie i drzewa 44 do 236.
- Podgląd całego centrum, SwiftShader 1280 × 720, wywołania rysowania bez mebli i z meblami:
  - `high`: plac 138 → 204, krakowskie 148 → 233, rynek 171 → 259, zamek 107 → 179, stare (z góry) 172 → 196;
  - `low`: plac 56 → 88, krakowskie 67 → 101, rynek 68 → 98, zamek 53 → 82, stare 54 → 58.
  - Gra nie spawnuje widoku `street-props`, więc budżety scen gry są bez zmian (reference, market-tpp i docks jak w ADR-0044). `street-tpp` na `d9c030d` i na tej gałęzi daje raz 301, raz 306, raz 331 wywołań przy tym samym kroku: niestabilność istniała przed tą zmianą, do zbadania osobno.
- Na później:
  - kolizje mebli w symulacji (to treść sim) i dekale (przejścia, odwodnienia);
  - płoty, mury, schody i balustrady jako geometria wzdłuż linii, mosty;
  - fontanna multimedialna z niecką i pokazem, Latarnia Pamięci i pomnik konny jako własne modele;
  - kilka najbliższych latarń jako światła punktowe toon, jeśli scena gry w Lublinie tego potrzebuje;
  - kolor per instancja (atrybut instancji w shaderze toon), żeby warianty kolorów nie były osobnymi siatkami;
  - budżety scen Lublina przy przenosinach gry.

## Dopisek 20.11: komiksowy realizm
Decyzja użytkownika z 20.11 (`docs/zasady-lokacji.md` §9) zmienia zasadę modeli zieleni. Korony drzew jako kilka gładkich brył („żeby tusz rysował tylko obrys”) i krzewy jako trzy kule to bryły zastępcze. Wolno je zostawić tylko jako LOD z daleka (bloki 256 m, telefon `low`). Wersja bliska ma pień, konary, gałęzie i korony z kęp liści o nierównym obrysie, dla każdego z pięciu gatunków osobno (lipa, klon, kasztanowiec, dąb, topola). Krzew ma gałązki i liście. Instancje i bloki LOD zostają, więc wywołań rysowania nie przybywa.
Zrobione 20.11 (`tree-plan.ts`): drzewo z pniem zwężanym ku górze, 5–6 konarami, po cztery gałęzie z każdego i koroną z kęp kart liści w obrysie elipsoid gatunku, z normalnymi przeniesionymi z obrysu korony; 6–9 tys. trójkątów. Wyjątek z decyzji użytkownika z 20.11: oryginalne drzewa z koronami z brył zostają w mieście obok nowych, bo mają dobry styl. Ok. 35% drzew wybiera je hash miejsca (`treeStyleAt`), a model to `gatunek + 5 * styl`. Na telefonie (`low`) wszystkie drzewa w pobliżu to oryginalne: drzewo z liśćmi przekraczało sufit trójkątów scen telefonu (W-3 515 tys. przy 270 tys., deptak 1,66 mln przy 1,2 mln).

## Dopisek 4.12: światła bez zapalania przy graczu
Prośba użytkownika z 4.12: oświetlenie nie może sprawiać wrażenia, że zapala się dopiero, gdy gracz się zbliża.

Przyczyny:
- shader toon ma 8 miejsc na światła punktowe (`MAX_POINT_LIGHTS`); dostawały je światła w promieniu 50 m od kamery w kolejności rejestracji, każde od razu z pełną jasnością, więc światło wskakiwało na miejsce i okolica rozjaśniała się skokowo, a w targu świeciły pierwsze zarejestrowane stragany, nie te przy graczu;
- lampy scen (ADR-0102 punkt 5) włączały się grupą, gdy oko weszło w `near` grupy (40–90 m od środka), i tylko 5 najbliższych naraz;
- odbicia latarń na mokrej ulicy (ADR-0084) pojawiały się w pełni na 45 m i przy zmianie ósemki najbliższych;
- girlandy, żarówki i lampy metra nie miały atrapy światła z daleka, więc targ z daleka był ciemny.

Wzorce:
- wygaszanie świateł z odległością zamiast odcięcia: „Max Draw Distance” z „Max Distance Fade Range” świateł w Unreal Engine, „Fade Distance” świateł w Unity HDRP;
- przy stałej liczbie miejsc kolejność według ważności, nie samej bliskości: forward renderer Unity (built-in) sortuje światła obiektu po „importance” (jasność i odległość) i daje miejsca na piksel najważniejszym; u nas k najważniejszych;
- wymiana światła w miejscu przez przenikanie w czasie z histerezą, jak przenikanie poziomów LOD (Unity LOD Group, „Animate Cross-fading”): światło, które straciło miejsce, gaśnie i trzyma je, aż zgaśnie, a nowe wchodzi od zera; światło w miejscu oddaje je dopiero, gdy inne jest od niego wyraźnie ważniejsze;
- dalekie lampy jako tania, zawsze obecna atrapa (aureola i plama), jak latarnie w tym ADR-ze.

Decyzja:
- `ToonPointLights`: miejsca dla świateł z priorytetem, potem najważniejszych w fokusie (równe w kolejności rejestracji). Ważność `lightImportance` = intensywność × (1 − d/zasięg)², czyli zanik shadera toon rozciągnięty do zasięgu `2 × range + 15 m` (`lightReach`; 15 m to otoczenie fokusu widoczne w kadrze), d to odległość od fokusu. Fokus to to, za czym idzie kamera (gracz, wagon metra, postać klatki referencyjnej), a bez tego sama kamera, jak dla cienia (`npr/light-focus.ts`). Unity liczy ważność dla każdego oświetlanego obiektu; nasze miejsca są wspólne dla wszystkich materiałów, więc liczymy ją dla obiektu, o którym jest kadr. Waga światła w miejscu to przenikanie w czasie (`SLOT_FADE_RATE` = 4 na sekundę zegara renderera, czyli 0,25 s) razy zanik na ostatnich 4 m zasięgu (`reachWeight`). Światło, które wypadło z ośmiu najważniejszych, gaśnie w swoim miejscu i oddaje je dopiero zgaszone; nowe wchodzi w zwolnione miejsce od zera. Światło w miejscu trzyma je, aż inne będzie 1,25 raza ważniejsze (`SLOT_HOLD`), tak samo przy rejestracji lamp scen. Światło wyrejestrowane w miejscu też gaśnie, zamiast zniknąć. Cięcie ustawia miejsca od razu, bez przenikania: pierwszy fokus, skok fokusu o ponad 10 m (odrodzenie), zmiana zakresu wnętrza i klatka referencyjna (`reference`), żeby migawka nie zależała od czasu ładowania (G-030). Światło z priorytetem (reflektor drona) wchodzi od razu, w razie potrzeby w miejsce najsłabszego. W klatce referencyjnej (sonda uniformów w przeglądarce i test `toon-light-slots` z tym samym układem) wszystkie osiem świateł ma wagę 1, w tym lampa końca deptaka oświetlająca ścianę i drzwi Neon Koi (w pierwszej wersji z kolejnością po odległości 0,53) i szyld Neon Koi przy Seki. Sama latarnia przy drzwiach Neon Koi to rekwizyt ulicy z aureolą, bez światła punktowego. Odrzucone po przeglądzie 4.12: waga liczona wobec ważności pierwszego światła bez miejsca (pas proporcjonalny do niej) gasiła całe skupisko równych świateł, bo każde było tak ważne jak krawędź (pierścień 12 równych lamp: osiem wag 0, ziemia w środku ciemna); fokus 8 m przed kamerą obiegał gracza z prędkością 24 m/s przy obrocie widoku (3 rad/s) i zamieniał miejsca na każdej klatce (skok udziału 0,22 na klatkę w targu Ruskiej). Różnica wobec Unity: tam światło spoza miejsc znika od razu (albo trafia do harmonicznych sferycznych), u nas przenika w czasie; histereza i przenikanie są jak w LOD, nie w samych światłach Unity.
- `SceneLamps`: 12 lamp wszystkich scen najważniejszych w fokusie (ta sama `lightImportance`, zarejestrowana lampa z premią `SLOT_HOLD`), spośród tych w promieniu 60 m od oka (`LIGHT_REGISTER_REACH`, więcej niż zasięg najdłuższej lampy sceny, 43 m, z fokusem najwyżej 8 m od kamery), bez progu `near` grupy (pole zostaje w treści). 12 > 8 trzyma światła bliskie krawędzi wyboru wśród zarejestrowanych. Lampy dachu pawilonu Alchemii włączają się z tej samej odległości zamiast 30 m.
- Odbicia: własna waga po odległości, 0 przy krawędzi wyboru (odległość 9. latarni, najwyżej zasięg 45 m) w pasie `min(15 m, krawędź/2)`; latarnia za okiem jest „dalej” w sposób ciągły (8 m na metr po 2 m zapasu), zamiast skoku o 1000 m.
- Lampy scen z widoczną żarówką dostają sprite i plamę w tej samej siatce aureoli (`scene-lamp-halos.ts`, tabela `GLOWS`); reflektory katedry i ekran teleskopu celowo bez (`NO_GLOW`). Test wymaga decyzji dla każdej nowej lampy sceny.

Konsekwencje:
- Testy ciągłości bez przeglądarki, klatka 1/60 s: przy biegu 0,1 m na klatkę największa zmiana udziału jednego światła w targu 1,0 → 0,067, światła na ziemi pod okiem 0,013 (`toon-light-slots`), wejście do targu Ruskiej z 150 m 0,9 → 0,060 i do targu na placu Zamkowym 0,9 → 0,034 (`scene-lamps`), smugi odbić 1,0 → 0,096 (`lamp-streaks`). Obrót widoku 0,05 rad na klatkę: przy fokusie na graczu w targach 0 (w 67fb59e7: 0,22 w targu Ruskiej), a nawet z fokusem 8 m przed kamerą samo przenikanie trzyma zmianę poniżej 0,07 (targ testowy, targi Ruskiej i placu Zamkowego, miejsce klatki referencyjnej; w 67fb59e7 0,18, 0,22 i 0,13). Pierścień 12 równych lamp: suma wag 8 z 8 w środku i 2 m od środka (w 67fb59e7: 0; 0,71; 0,91). Stojąc w targu (sonda na 88 miejscach targu Ruskiej, kamera 2,2 m za graczem, średnie światło na ziemi w kole 8 m wokół gracza): main 0,078, 67fb59e7 0,050 przy średniej wadze miejsca 0,49, teraz 0,118 przy wadze 1,00; plac Zamkowy 0,034 we wszystkich trzech.
- Bez nowych wywołań rysowania: aureole lamp scen są w tej samej siatce (+8 wierzchołków na lampę, ok. 240 lamp). Uniformy świateł liczone raz na zmianę dla wszystkich materiałów, wypychane przy zmianie wagi o więcej niż 0,01.
- Nadal skokowo: lampy encji `lamp` z chunków (`district-m0`, `district-kanal`) wchodzą z chunkiem, a lampy W-3 i wnętrz wybierają swoje najbliższe po pokojach. Światło dalej niż `2 × range + 15 m` od fokusu nie świeci (dawniej świeciło, gdy były wolne miejsca); tam i tak nie sięga jego zasięg.
- Opóźnienie przenikania: wymiana w miejscu idzie po kolei (stare gaśnie 0,25 s, nowe wchodzi 0,25 s). Przy biegu 6 m/s najbliższa lampa przed graczem ma wagę poniżej 0,5 przez 6–23% czasu w targu i dochodzi do 0,5 w medianie 3 m przed graczem; autem 25 m/s przez targ Ruskiej lampy dochodzą do 0,5 dopiero przy aucie (56–69% czasu najbliższa lampa przed autem poniżej 0,5; światło na ziemi pod autem 0,075 wobec ok. 0,086 na main). Teleport poniżej progu cięcia 10 m ustala miejsca po ok. 0,5 s. Do poprawy jako glitch (wchodzenie równolegle albo tempo zależne od prędkości fokusu).
- Dalszy krok: klastrowane cieniowanie (Olsson, Billeter, Assarsson, „Clustered Deferred and Forward Shading”, HPG 2012; Persson, „Practical Clustered Shading”, SIGGRAPH 2013) bez limitu 8 świateł na materiał. Za duże na tę zmianę: wymaga tekstury świateł i podziału widoku na klastry w shaderze toon.
