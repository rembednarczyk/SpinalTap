# ADR-0132: Generator postaci i NPC z sześciu widoków w Blenderze

Status: Przyjęty (19.12, odpowiedzi użytkownika w sekcji „Decyzje użytkownika (19.12)”; poza T jako decyzja orkiestratora, pkt 3). E1 (#1879) i E2 (#1883) w main, w grze nie ma jeszcze postaci z generatora. Od 22.12 obowiązuje skrócona droga Moriego (decyzja użytkownika), plan w sekcji „Dane do budowy (22.12)”. Polecenie użytkownika 19.12: „Nowe zadanie: stworzenie generatora postaci i npców w grze. Opiera się na skillu. Tworzy 6 widoków postaci i nakłada je na viewport. Chcesz, żeby tworzyło jeden obraz na każdy widok, czyli 6 obrazów rozmieszczonych na sześcianie wokół modelowanego obiektu w blenderze. Procentowo porównujesz dopasowanie każdego widoku. Ma całą listę części ciała. Dla ułatwienia twojej pracy zgodnie z listą tworzy każdą część ciała oddzielnie jako pustą formę bez koloru, a na końcu składa całość i riguje, daje fizykę elementom - najlepiej w sposób deterministyczny.” Właściciele: Infra / Build (`tools/blender/characters/`, umiejętność w `.claude/skills/generator-postaci/`), Rendering / NPR (`packages/engine/src/renderer`: wczytanie pliku, sprężyste kości, ragdoll z pliku postaci, tekstura z rzutu), Architekt (manifest obsady). Dotyczy ADR-0076 (obsada VRoid, kości `J_Bip_*`, manifest `cast` i `pools`, warianty z `look`, decyzja 7.11 o spójnym stylu), ADR-0086 (ubrania na szkielecie VRoid), ADR-0075 §4 i ADR-0118 (ragdoll na werletach w rendererze), ADR-0098 (Blender bez okna, `tools/blender/shapes.py`, te same bajty z dwóch przebiegów), ADR-0096 i ADR-0099 (generatory deterministyczne z `hashf`), ADR-0063 (licencje i ekran „Autorzy”). Bez zmian w `core`, `sim`, zapisie i złotym hashu.

## Decyzje użytkownika (19.12)
Odpowiedzi na pytania pierwszej wersji ADR-u, dosłownie:
1. Skąd obrazy referencyjne: „Czerpiesz inspiracje z internetu, przełączniki stylu stwórz na cyberpunk i wampiry”.
2. Poza T czy A: „Co jest dla Ciebie lepsze, żeby później dodać to do gry”.
3. Próg 90% IoU w każdym widoku: „Tak”.
4. Tylko tło czy też postacie nazwane: „Tło i postacie nazwane”.
5. Kolor: „Rzutowany z obrazów wzmacnia paletę ról”.
6. Fizyka z ragdollem: „Tak”.
7. Pierwsza postać: „Zaczynamy od Moriego”.
8. Przełącznik stylu w grze (pytanie 1 tej wersji): „Styl tylko w generatorze”.
9. Wampiry w świecie gry (pytanie 2 tej wersji): „wampiry to wygląd”.

Odczytanie (orkiestrator, 19.12):
- Pkt 1: obrazy z sieci są tylko inspiracją. Sześć widoków referencji rysujemy sami ze źródła, które da się przebudować. Przełącznik stylu ma dwa ustawienia, `cyberpunk` i `wampiry` (pkt 4 Decyzji).
- Pkt 2: wybór należy do nas; poza T z uzasadnieniem z kodu (pkt 3 Decyzji).
- Pkt 4: generator obsługuje postacie nazwane i tło, więc musi trzymać styl obsady VRoid (pkt 11 Decyzji).
- Pkt 5: kolor to rzut obrazów widoków na model na wierzchu palety ról (pkt 10 Decyzji).
- Pkt 6: postać z generatora ma ragdoll (pkt 8 Decyzji).
- Pkt 7: pierwszy etap docelowy to Mori z generatora w miejsce obecnego modelu, z drogą powrotu (pkt 12 Decyzji, etapy).
- Pkt 8: przełącznik `cyberpunk`/`wampiry` działa tylko w generatorze; gra dostaje gotowy plik, bez przełączania stylu w grze (pkt 4 Decyzji).
- Pkt 9: `wampiry` to tylko wygląd, bez frakcji i bez wątku fabularnego, więc bez ADR-u narracji.

## Wzorzec
- **Arkusz modelu z rzutami (model sheet, turnaround) i obrazy referencyjne w programie 3D.** Modelarz postaci ustawia rysunki przodu, boku i góry na płaszczyznach w osiach sceny i modeluje w widokach ortograficznych, aż bryła pokryje rysunek (praktyka animacji i gier, w Blenderze obiekty „Reference” i „Background” przypięte do widoku). Tu sześć rzutów leży na wewnętrznych ścianach sześcianu, który jest zarazem ramką kamer.
- **Analiza przez syntezę (render and compare, inverse graphics):** model z parametrów, render, porównanie z obserwacją, poprawka parametrów, kolejny obieg. Kształt z sylwetek to **powłoka wizualna** (visual hull, A. Laurentini, „The Visual Hull Concept for Silhouette-Based Image Understanding”, IEEE PAMI 1994): sześć sylwetek ogranicza bryłę od zewnątrz i nie widzi wklęsłości.
- **Miary dopasowania:** indeks Jaccarda (IoU) masek sylwetek, standard oceny segmentacji (np. PASCAL VOC); odległość konturów w milimetrach jako odległość chamferowa (H. G. Barrow i in., „Parametric Correspondence and Chamfer Matching”, IJCAI 1977).
- **Parametryczny model ciała z części** (jak MakeHuman albo kreatory postaci w grach: części na kościach, suwaki proporcji) oraz kitbashing z gotowych brył.
- **Skinning liniowy (linear blend skinning)** z wagami ze wzoru: część sztywno na swojej kości, płynne przejście w stawie. Odchodzimy od wag automatycznych Blendera (dyfuzja ciepła, I. Baran i J. Popović, „Automatic Rigging and Animation of 3D Characters”, SIGGRAPH 2007), bo solver potrafi zawieść na niezamkniętych częściach i nie mamy dowodu, że daje te same liczby w każdym przebiegu.
- **Sprężyste kości VRM (springBone, całkowanie Verleta)** ze stałym krokiem i akumulatorem (G. Fiedler, „Fix Your Timestep!”, 2004).
- **Powtarzalne budowanie (reproducible builds, reproducible-builds.org):** te same wejścia dają te same bajty pliku; w repo ten sam wymóg mają `tools/city_blender.py` i wypiek aut (ADR-0098, `tools/blender/README.md`).
- **Ragdoll na cząstkach Verleta z więzami odległości** (T. Jakobsen, „Advanced Character Physics”, GDC 2001; ragdolle „Hitman: Codename 47”), w repo od ADR-0075 §4 i ADR-0118: stały krok 1/60 s, wynik w rendererze.
- **Rzutowanie tekstury z kamer** (projective texture mapping, M. Segal i in., „Fast Shadows and Lighting Effects Using Texture Mapping”, SIGGRAPH 1992; w praktyce camera projection z matte paintingu i „Project from View” Blendera): każdy punkt powierzchni bierze kolor z widoku, do którego jest najbardziej zwrócony i w którym jest widoczny.
- **Preset jako dane (Type Object, R. Nystrom, „Game Programming Patterns”):** styl to plik z proporcjami, sylwetką, częściami i paletą, a kod generatora jest jeden; tak działają szablony kreatorów postaci (np. „presety” ras i frakcji).
- **Różnice wobec wzorców:** model składa się z brył o parametrach z pliku, a „modelarzem” jest agent prowadzony umiejętnością; porównanie liczy narzędzie. Obrazy na sześcianie służą człowiekowi w oknie Blendera; agent widzi ten sam układ jako arkusz nakładek z renderu, bo Blender bez okna nie ma viewportu.

## Kontekst
- **Obsada dziś** (ADR-0076): siedem plików VRoid VRM w `packages/app/public/models` (5,4–7,7 MB, 15–40 tys. trójkątów, ok. 45 MiB tekstur na plik w GPU), postacie nazwane i tło jako warianty tych plików (`manifest.json`: `cast` z `variant`, `dress`, `figure`). Nowy wygląd wymaga nowego pliku VRoid albo kombinacji odcieni i akcesoriów; starszych i nietypowych sylwetek brakuje.
- **Retarget** (`packages/engine/src/renderer/model-rig.ts`): `normaliseBoneName` zdejmuje przedrostki `J_Bip`, `mixamorig`, `DEF`, więc `J_Bip_L_UpperLeg` daje `lupperleg`; `HumanoidRetarget` prowadzi głowę, ramiona i nogi z riga gry, a klipy Mixamo (`renderer/clips/`) działają na rigu gry i trafiają na model przez retarget. Szkielet z nazwami `J_Bip_*` działa więc bez zmian w kodzie.
- **Sprężyste kości już są** (`spring-bones.ts`, 265 linii): kości wtórne rozpoznane po nazwie (`/(^|-)(j_sec_|hairjoint)/i`), parametry grup z rozszerzenia `VRM.secondaryAnimation` albo `VRMC_springBone` czytane z JSON pliku `.glb` (`vrm-meta.ts`, `model-library.ts:410`), zderzacze z kości humanoidalnych (`humanoidColliders`). Krok jest zmienny: `update(dt)` liczy `Math.min(dt, 1 / 30)`, więc ruch włosów zależy od liczby klatek na sekundę. `isVrm` patrzy tylko na `VRM` i `VRMC_vrm`, więc plik z samym `VRMC_springBone` zachowuje się jak zwykły glTF z fizyką kości.
- **Blender w repo** (ADR-0098): `tools/blender/shapes.py` buduje bryły w układzie gry (x w bok, y w górę, z przód, metry, stopa na y = 0; gra lewoskrętna, `Model` odbija x), role materiałów jako nazwy, `hashf` (FNV-1a) jako ziarno wariantu. Blender 4.0.2 w `/usr/bin/blender`, numpy z apt.
- **Kolor z ról:** ADR-0076 pkt 3 planował dla plików Quaterniusa tabelę „nazwa materiału → rola (skóra, włosy, góra, dół, buty) → paleta”; ten sam mechanizm pasuje do brył bez koloru z nazwą roli.
- **Ragdoll już jest** (ADR-0075 §4, ADR-0118 etap 2): `packages/engine/src/renderer/ragdoll/`, 14 cząstek w stawach riga gry (głowa, szyja, biodra, barki, łokcie, dłonie, kolana, stopy) i 27 więzów, masy i promienie stałe w `skeleton.ts` (`MASS`, `RADIUS`), długości z riga (`particlesOfRig`), stały krok `STEP = 1 / 60` w `drive.ts`, bez losowości („the same input gives the same pose”, `verlet.ts`). Symulacja planuje tor potrącenia (`Transform.struck`, `sim/src/world/vehicle/strike-run.ts`), a ragdoll go tylko pokazuje; ADR-0075 decyzja 3 (7.11): „Działa w rendererze, bez wpływu na symulację i złote hashe”. Ragdoll czyta rig gry, więc działa z każdym modelem, który przechodzi retarget.
- **Mori dziś** (`packages/app/public/models/manifest.json`): `cast.mori` i zapasowy klucz `ripperdoc` to ten sam wpis: `ganger.vrm` (Base_Male, M00), `scale` 1,06, `variant` 101, `dress` (skóra #d9ad8a, włosy #4a3326, góra #c9c2b0, dół #23262d, okulary, fartuch #e8e4da z `model-apron.ts`). Plik `mori.vrm` nosi dziś Hana. Spawn `MORI_SPAWN` w klinice (`sim/src/content/interiors.ts:320`), klucz obsady `mori` w `sim/src/content/cast.ts`.
- **Poza spoczynkowa obsady** (sprawdzone importem `ganger.vrm` do Blendera 19.12): poza T, ramiona poziomo (bark, łokieć i nadgarstek na wysokości 1,39–1,41 m), wzrost 1,757 m w jednostkach modelu, rozpiętość 1,56 m, stopy na z = 0, 67 kości, bez kości `J_Sec_*`. Postać mieści się w sześcianie 2,0 m z zapasem.


## Decyzja
1. **Narzędzie offline i umiejętność.** Kod w `tools/blender/characters/` (skrypty Blendera bez okna, uruchamiane jak `tools/city_blender.py`), prowadzenie w umiejętności `.claude/skills/generator-postaci/SKILL.md` z listą kroków i warunkiem wyjścia każdego kroku: (1) inspiracje i karta postaci, (2) sześć widoków referencji w SVG dla wybranego stylu, (3) budowa części z listy, (4) porównanie widoków, (5) poprawka parametrów według raportu i powrót do (4) do progu albo limitu obiegów, (6) złożenie i rig, (7) fizyka: sprężyste kości i dane ragdolla, (8) kolor z rzutu, (9) eksport i test bajtów, (10) raport z arkuszem nakładek. Gra niczego z narzędzia nie importuje; dostaje zatwierdzony plik `.glb`.
2. **Sześcian widoków.** Sześć rzutów ortograficznych: przód, tył, lewy, prawy, góra, dół. Sześcian o boku S = 2,0 m stoi środkiem na wysokości 0,95 m (podłoga 5 cm nad dolną ścianą), jego ściana jest ramką kamery danego widoku, więc piksel ma stały wymiar w metrach (1024 px: 1,95 mm), a stopa leży w stałym wierszu obrazu. Obraz referencyjny leży na płaszczyźnie na przeciwległej ścianie, zwrócony do środka, z odrzucaniem tylnych ścian: z każdej strony widać za modelem właściwy rysunek, a bliższa ściana znika. Płaszczyzny są niewidoczne dla kamer renderu (`visible_camera = False`). Narzędzie zapisuje `scene.blend` z sześcianem, kamerami i modelem do obejrzenia w Blenderze. Góra obrazu: głowa w widokach bocznych, tył postaci w widoku z góry, przód w widoku z dołu.
3. **Poza T** (decyzja orkiestratora 19.12 na odpowiedź 2: „Co jest dla Ciebie lepsze, żeby później dodać to do gry”). Postać, jej szkielet spoczynkowy i referencje są w pozie T: ramiona poziomo, łokcie i kolana proste, dłonie w dół, palce proste. Uzasadnienie z kodu:
   - VRM 0.x i 1.0 wymagają pozy T w spoczynku, a cała obsada ją ma (pomiar `ganger.vrm`, Kontekst).
   - `HumanoidRetarget` (`model-rig.ts:127-146`) obraca kość górną kończyny z jej kierunku spoczynkowego do pionu w dół, a dolną trzyma względem górnej tak, jak stoi w spoczynku. To działa dla T i A, ale wymaga prostego łokcia i kolana w spoczynku; poza T daje je wprost.
   - Ubrania jako osobne skinned meshe na szkielecie VRoid (ADR-0086) i doczepki `garment-addons.ts` są dopasowane do szkieletu w T: ta sama poza spoczynkowa pozwala je nosić bez przeliczania.
   - Klipy Mixamo działają przez rig gry, więc poza pliku ich nie dotyczy; plik w T da się też wgrać do Mixamo po nowe klipy.
   - W porównaniu widoków ramiona w T nie zasłaniają tułowia z przodu i z boku, a widok z góry pokazuje całą rozpiętość.
   - Koszt: poza A lepiej układa bark przy ramionach w dół, więc wagi barku ze wzoru (pkt 7) stroimy pod ramiona w dół, bo tak gra pokazuje postać prawie zawsze; sprawdza to sonda stawów w E4.
4. **Referencje i przełącznik stylu** (odpowiedź 1).
   - **Inspiracje z sieci.** Agent szuka obrazów i opisów (moda, stroje, sylwetki, postacie z gier i filmów) i zapisuje w karcie postaci `tools/blender/characters/chars/<id>/inspiracje.md` link, autora, licencję i co z niego bierze (sylwetka, element stroju, kolor). Obrazy z sieci nie trafiają do repo ani do wejścia narzędzia, chyba że są CC0 albo CC-BY z wpisem w `models/README.md` i na ekranie „Autorzy” (ADR-0063). Zapytania bez danych użytkownika.
   - **Sześć widoków rysujemy sami** w pliku `chars/<id>/<styl>/views.svg`: sześć grup o `id` `front`, `back`, `left`, `right`, `top`, `bottom`, każda w kwadracie 2000 × 2000 jednostek (1 jednostka = 1 mm ramki sześcianu, podłoga w stałym wierszu), kształty wypełnione kolorem i z `id` roli (`skin`, `hair`, `top`, `bottom`, `shoes`, `accessory`, `eye`, `brow`). SVG jest źródłem w repo; PNG z kanałem alfa robi z niego Blender (import SVG jako krzywe i render tą samą kamerą ortograficzną; sprawdzone 19.12: obiekty dostają nazwy z `id`, materiały kolor wypełnienia). Projekt w SVG jest osobnym dziełem agenta, a model dopasowuje się do niego, więc porównanie sprawdza model względem niezależnego projektu.
   - **Przełącznik stylu: `cyberpunk` i `wampiry`.** Preset to dane w `tools/blender/characters/styles/<styl>.json`: proporcje (mnożniki parametrów części w granicach ±15% wokół szablonu VRoid, np. wampiry smuklejsze, z dłuższymi kończynami i palcami), sylwetka (części stylu: w `cyberpunk` wizjer, implant ramienia, kurtka z kołnierzem, ciężkie buty; w `wampiry` płaszcz z wysokim kołnierzem i połami, peleryna, kły w części głowy, długie włosy), lista części włączonych z `parts.json` z wariantami i paleta ról (`cyberpunk`: ciemne bazy z neonowymi akcentami; `wampiry`: czerń, burgund, blada skóra). Karta postaci `chars/<id>/character.json` wskazuje styl i nadpisania. Każdy styl daje własne referencje i własny plik `gen-<id>-<styl>.glb`; w grze manifest wskazuje jeden z nich, `cyberpunk` (świat gry), decyzja rekomendowana; przełącznik działa tylko w generatorze, gra stylu nie przełącza (odpowiedź 8).
5. **Dopasowanie w procentach dla każdego widoku.** Maska sylwetki modelu renderowana Cycles na CPU tą samą kamerą i w tej samej rozdzielczości co referencja (1 próbka na piksel, filtr pudełkowy o szerokości 0,01 piksela, bez odbić, tło przezroczyste, maska z alfy). Raport `report.json`: dla każdego widoku IoU w procentach i średnia odległość konturów w milimetrach (chamferowa, symetryczna), plus przypisanie pikseli niezgodnych do najbliższej części (render indeksu obiektu), np. „przedramię L za szerokie w widoku przód, ok. 6 mm”. **Próg przyjęcia: IoU ≥ 90% w każdym widoku** (odpowiedź 3: „Tak”), a drugim warunkiem jest średnia odległość konturów ≤ 10 mm (decyzja rekomendowana, do kalibracji w E1). Tolerancje są w milimetrach, bo tolerancja w pikselach zmienia sens z rozdzielczością (prototyp). Arkusz nakładek `views.png`: sześć paneli, referencja szara, sylwetka modelu konturem, różnica kolorem.
6. **Lista części ciała** `tools/blender/characters/parts.json` (plik danych): id części, kość, kształt (`lathe` z profilem, `obox`, `tube`, kula z jawnej siatki), parametry domyślne, symetria L/P, styl (wspólna albo tylko w jednym presecie). Zakres: miednica (`J_Bip_C_Hips`), brzuch (`Spine`), klatka (`Chest`), górna klatka (`UpperChest`), szyja, głowa, oczy (gałki jako wgłębione kule, `J_Adj_*_FaceEye`), uszy, nos, włosy (pasma z łańcuchami `J_Sec_Hair*`), bark, ramię, przedramię, dłoń, palce (kciuk, wskazujący, środkowy, serdeczny, mały po trzy człony, `Thumb1–3` … `Little1–3`), udo, goleń, stopa, palce stopy (`ToeBase`), elementy z fizyką (poły, spódnica, peleryna, torba, `J_Sec_*`) i części stylów (pkt 4). Każda część to osobny obiekt bez koloru i tekstury, nazwany kością, z materiałem roli jako nazwą, w jednym neutralnym szarym. Warianty i asymetrie z `hashf(ziarno, część)`, bez innych źródeł losowości. Geometria tylko przez `shapes.Model` albo jawne listy wierzchołków i ścian; `bmesh.ops.create_uvsphere` zakazany (prototyp: zmienna kolejność ścian między procesami).
7. **Składanie i rig.** Części łączą się w jedną siatkę (jeden prymityw na rolę), szkielet `J_Bip_*` w hierarchii VRoid (Hips → Spine → Chest → UpperChest → Neck → Head; Shoulder → UpperArm → LowerArm → Hand → palce; UpperLeg → LowerLeg → Foot → ToeBase), stawy w punktach styku części wyliczonych z parametrów, poza T. Wagi ze wzoru w numpy: wierzchołek części dostaje wagę 1 swojej kości; w strefie stawu (odległość od stawu wzdłuż osi kości mniejsza niż 0,5 promienia części) waga przechodzi do kości rodzica krzywą smoothstep; najwyżej 4 kości na wierzchołek, wagi kwantowane do 1/255 i normalizowane przed eksportem.
8. **Fizyka: sprężyste kości i ragdoll** (odpowiedź 6: „Tak”).
   - **Sprężyste kości:** łańcuchy `J_Sec_*` (włosy, poły, peleryna, torba) z parametrami (sztywność, opór, grawitacja, zderzacze) z karty postaci i presetu stylu, zapisane w `.glb` jako `VRMC_springBone` przez dopisanie do JSON po eksporcie (jak `extras` w `tools/city_blender.py`); silnik czyta je bez zmian (`readVrmSprings`). `SpringBones.update` przechodzi na stały krok 1/60 s z akumulatorem, jak ragdoll (`drive.ts`): ten sam czas gry daje tę samą pozę przy 30 i 60 kl./s.
   - **Ragdoll: istniejący z ADR-0075 §4 i ADR-0118, w rendererze** (decyzja rekomendowana, zgodna z decyzją użytkownika 7.11 w ADR-0075: „Działa w rendererze, bez wpływu na symulację i złote hashe”). Postać z generatora dostaje go bez zmian w kodzie, bo ragdoll czyta rig gry. Nowe: generator liczy masy i promienie 14 cząstek z objętości części przypisanych do każdej cząstki (gęstość 1000 kg/m³) i zapisuje je w `extras.ragdoll` węzła głównego; `ragdoll/skeleton.ts` bierze je zamiast stałych `MASS` i `RADIUS`, gdy plik je ma, więc chudy wampir i krępy cyberpunk upadają inaczej.
   - **Determinizm ragdolla:** stały krok `STEP = 1 / 60`, bez `Math.random`. Zmienność upadku pochodzi tylko z planu symulacji (tor `Transform.struck`, kierunek i siła trafienia, ryzyko z ziarna przez `RandomPort` w `sim`, ADR-0118), a renderer jest deterministyczną funkcją tego planu i danych pliku. Ragdoll w `sim` (z wpływem na złoty hash i zapis) odrzucony: symulacja już ustala miejsce spoczynku ciała (`settle-body`, ADR-0075), a 14 cząstek na każde ciało w kroku symulacji to koszt bez zmiany rozgrywki.
9. **Determinizm narzędzia.** Dwa przebiegi z tych samych wejść dają te same bajty `.glb` (sha256), sprawdzane testem w `tools/blender/characters/test/` jak w ADR-0098; Blender jednowątkowo przy kroku, który ma remisy, i przez `setarch -R` jak wypiek aut. Raport, arkusz porównań i `scene.blend` są wynikiem roboczym, bez wymogu bajtów (`scene.blend` zawiera ścieżki i znaczniki czasu).
10. **Kolor: rzut z obrazów wzmacnia paletę ról** (odpowiedź 5).
    - Narzędzie układa UV deterministycznie (każda część własna wyspa w atlasie, kolejność z listy części) i piecze jedną teksturę koloru na postać: 1024 px dla postaci nazwanych, 512 px dla tła (jak tło w ADR-0076 §4).
    - Rzut w numpy: dla każdego teksela pozycja i normalna z UV, wybór widoków, w których punkt jest widoczny (test głębi z renderu głębi tego widoku), waga `max(0, n · d)^4` dla kierunku d do kamery widoku, kolor jako średnia ważona z obrazów referencji. Bez próbkowania losowego, więc te same bajty.
    - Wzmocnienie palety: kolorem bazowym jest kolor roli z palety (`dress` w manifeście albo paleta stylu). Z rzutu bierzemy detal względem średniego koloru tej roli w obrazie (iloraz, przycięty do 0,6–1,4), mnożony przez kolor roli. `dress` i warianty `look` dalej przemalowują postać, a rzut dokłada wzór, szwy, cienie stroju oraz oczy, brwi i usta z widoku przód.
11. **Postacie nazwane i tło w spójnym stylu VRoid** (odpowiedź 4 wobec decyzji 7.11 pkt 1 w ADR-0076: „Postacie nazwane: spójny styl VRoid. Bez mieszania z low-poly w jednej scenie”). Generator trzyma styl obsady:
    - **Proporcje z VRoid:** szablony `vroid-m` i `vroid-f` zmierzone z `ganger.vrm` i `base-female.vrm` (wzrost, wysokość i szerokość głowy, położenie oczu, barki, biodra, długości kończyn); preset stylu zmienia je najwyżej o ±15%.
    - **Ten sam łańcuch obrazu:** szkielet `J_Bip_*`, poza T, materiał toon i kontur NPR gry, paleta `dress`, warianty `look` i doczepki z ADR-0076.
    - **Twarz w stylu anime:** duże oczy, brwi i usta rysowane w SVG widoku przód i rzutowane na głowę; mruganie i samogłoski jako kształty siatki `blink` i `aa` w minimalnym `VRMC_vrm.expressions` (silnik czyta je w `readVrmExpressions`; `isVrm` zdejmuje wtedy kolory wierzchołków, których plik nie ma).
    - **Gęstość siatki** zbliżona do VRoid (10–20 tys. trójkątów dla postaci nazwanych), żeby kontur NPR rysował się tak samo gładko.
    - **Bramka stylu:** przed podmianą postaci nazwanej zrzut obok obsady VRoid w tej samej scenie NPR (klinika z Seki) i akceptacja użytkownika; tło przechodzi tę samą bramkę raz na preset.
12. **Mori pierwszy, z drogą powrotu** (odpowiedź 7: „Zaczynamy od Moriego”).
    - Pliki `gen-mori-cyberpunk.glb` i `gen-mori-wampiry.glb` w `packages/app/public/models/`. Manifest: `cast.mori` dostaje `url` pliku w stylu `cyberpunk`, `scale` 1 (wzrost jest w pliku), bez `variant`; kolory `dress` zostają jako paleta ról, a okulary i fartuch stają się częściami generatora i wychodzą z `dress.accessories`, żeby się nie dublowały.
    - Droga powrotu: klucz `ripperdoc` zostaje bez zmian (`ganger.vrm`, `variant` 101 z obecnym `dress`), a obecny wpis `cast.mori` jest zapisany tutaj: `{ "url": "ganger.vrm", "scale": 1.06, "variant": 101, "dress": { "skin": "#d9ad8a", "hair": "#4a3326", "top": "#c9c2b0", "bottom": "#23262d", "topFrom": null, "bottomFrom": null, "accessories": ["glasses", { "id": "apron", "color": "#e8e4da" }] } }`. Cofnięcie to przywrócenie tej jednej linii manifestu. Do czasu wczytania pliku i przy błędzie wczytania Mori stoi w modelu zapasowym roli (ADR-0076 §4); test w E7 sprawdza oba przypadki.

## Prototyp (19.12)
Skrypt w scratchpadzie sesji (`proto.py`, Blender 4.0.2 bez okna, `--factory-startup`, Cycles CPU na 2 wątkach): 11 części jak bryły bez materiału nazwane kośćmi `J_Bip_*`, sześcian S = 2,0 m z sześcioma kamerami ortograficznymi i sześcioma płaszczyznami z obrazami referencji, maski referencji z renderu bryły, maski kandydata z tej samej bryły przesuniętej, IoU i miara konturu (F1 krawędzi z tolerancją 2 px), złożenie w jedną siatkę, szkielet z rodzicami, wagi sztywne z grup wierzchołków, eksport GLB ze skórą.

| Przesunięcie kandydata | Rozdzielczość | przód / tył | lewy / prawy | góra / dół |
|---|---|---|---|---|
| 0 | 1024 px | 100% | 100% | 100% |
| 1 cm w bok | 1024 px | 87,3% | 100% | 92,1% |
| 3 cm w bok, 2 cm w przód | 256 px | 66,3% | 77,9% | 65,6% |
| 3 cm w bok, 2 cm w przód | 1024 px | 66,2% | 77,2% | 65,5% |

- **IoU reaguje zgodnie z geometrią:** przy 3 cm suma pionowych krawędzi sylwetki frontu (ok. 7,6 m) razy przesunięcie daje ok. 0,23 m², czyli 3730 px przy 256 px; zmierzona różnica sumy i części wspólnej to 3661 px. Przesunięcie w bok nie zmienia widoków z boku (100%), zgodnie z rzutem ortograficznym. Wynik prawie nie zależy od rozdzielczości (66,3 przy 256 i 66,2 przy 1024). Wąskie kończyny są czułe: 1 cm błędu zbija przód do 87%, stąd próg 90% i miara w milimetrach obok IoU.
- **Tolerancja konturu w pikselach nie działa:** F1 krawędzi przy 2 px spada z 21,7% (256 px) do 9,8% (1024 px) dla tego samego błędu. Decyzja pkt 4: odległość w milimetrach.
- **Czasy:** 256 px: 12 renderów (6 referencji i 6 kandydata) 0,7 s, cały proces 1,6 s, szczyt pamięci 254 MB. 1024 px: 6 widoków 2,9–4,2 s, cały proces 7,5–7,9 s, szczyt 386–403 MB. Eksport GLB 0,03–0,11 s. Obieg pętli dopasowania w 1024 px kosztuje więc kilka sekund; 50 obiegów to kilka minut i jeden proces Blendera.
- **Bajty GLB:** z `bmesh.ops.create_uvsphere` na głowie eksport **nie był powtarzalny**: 6 przebiegów tej samej postaci dało 4 różne sha256 (z `setarch -R` i bez), 7 przebiegów z triangulacją w narzędziu 6 różnych. JSON i bufory wierzchołków były identyczne, różnił się bufor indeksów (672 z 1806 indeksów, ta sama kolejność po posortowaniu): `create_uvsphere` daje w różnych procesach różną kolejność ścian (sprawdzone osobno w 6 procesach: 5 różnych kolejności), a eksporter sortuje wierzchołki, ale zachowuje kolejność trójkątów. Po zamianie na kulę z jawną listą wierzchołków i ścian 9 przebiegów (256 i 1024 px po trzy razy, bez `setarch -R`, dwa końcowe) dało ten sam plik: 56 008 B, sha256 `e0d4de814049b6b1fc17968e3bbff7cd6eb76545d57a195b2e6d56ce98441900`. `bmesh.ops.remove_doubles` (używany w `shapes.Model.to_object`) był stabilny w 6 procesach. `scene.blend` różni się między przebiegami (pkt 8).
- **Nie sprawdzone w prototypie:** wagi z przejściem w stawach, wczytanie pliku w grze i retarget, rozszerzenie `VRMC_springBone`, okno Blendera z sześcianem (tylko plik `scene.blend`, bez GUI w kontenerze), referencje rysowane zamiast renderu.
- **Szybkie sprawdzenia po odpowiedziach (19.12):** import `ganger.vrm` (obecny Mori) do Blendera 4.0.2 trwa 0,3 s, 67 kości `J_Bip_*`, poza T, wzrost 1,757 m, rozpiętość 1,56 m: render Moriego do kalibracji E1 nie wymaga konwersji. Import SVG jako krzywe działa bez okna: obiekty dostają nazwy z `id`, materiały kolor wypełnienia (skala 90 DPI, narzędzie przelicza ją na milimetry ramki).


## Z budowy E1 (19.12)
Narzędzie: `tools/blender/characters/` (`views.py` uruchamia `cube.py` w Blenderze bez okna przez `setarch -R`; `metrics.py`, `svgviews.py`, `pngio.py`, `calibrate.py`; opis w `README.md` katalogu), umiejętność `.claude/skills/generator-postaci/SKILL.md` z krokami 2 i 4. Rozstrzygnięcia tam, gdzie ADR był niejasny (wybrane najprostsze):
- **Osie i strony:** w Blenderze przód postaci w −y, jej lewa strona w +x. VRM po imporcie glTF patrzy w +y, narzędzie obraca go o 180° (rozpoznaje po `J_Bip_L_ToeBase` przed `J_Bip_L_Foot`). Widok `left` patrzy z lewej strony postaci.
- **Kontur:** wewnętrzny brzeg maski (piksel z sąsiadem z 4 poza maską), średnia odległość każdego piksela brzegu do najbliższego piksela drugiego brzegu w obie strony (dokładnie, bez transformaty odległości: Blender nie ma scipy), raport podaje oba kierunki, średnią i maksimum.
- **Maska modelu:** jeden materiał na wszystkich obiektach (nadpisanie warstwy widoku), więc przezroczyste karty włosów i rzęsy liczą się jak pełne; kość wyświetlania z importu glTF (ikosfera w scenie) jest usuwana.
- **SVG:** każda grupa trafia do osobnego pliku i osobnego importu, kształty w kolejności dokumentu (kolekcja importu, bo `bpy.data.objects` sortuje po nazwie; bez tego kwadrat skóry znikał pod prostokątem stroju, test tego pilnuje) i po 0,1 mm wyżej każdy. Kolor wypełnienia wraca w PNG z błędem najwyżej 1 na kanał (sRGB → liniowy → sRGB).
- **Próbkowanie:** maska bierze piksel po jego środku. Podłoga (1950 mm) wypada w wierszu 998,4 przy 1024 px, więc dół stóp w raporcie to 1949,2 mm; prostokąt 500 × 1000 mm z SVG daje przy 256 px dokładnie 64 × 128 pikseli.
- **Pliki:** PNG zapisuje własny koder (Blender wpisuje datę i czas renderu), zlib 6: poziom 9 kosztował 15 s z 20 s przebiegu 1024 px, poziom 6 daje 0,9 s. Raport nie zawiera ścieżek, tylko nazwy plików. Czasy w osobnym `times.json`.
- **Testy:** `tools/blender/test/characters.test.ts`, bo projekt vitest czyta `tools/<x>/test/`; pliki testowe (`figure.py`, `rect.svg`, `test_metrics.py`) w `tools/blender/characters/test/`. CI nie ma Blendera ani numpy, więc tam testy są pomijane; pilnują narzędzia na maszynie, która buduje postacie. Cztery testy po 0,4–1,9 s (limit 20 s).

**Kalibracja** (`calibrate.py`, 1024 px, referencja: obecny Mori, `ganger.vrm` w skali manifestu 1,06, sama bryła bez okularów i fartucha; IoU / kontur):

| Model względem Moriego | przód | tył | lewy | prawy | góra | dół | wszystkie |
|---|---|---|---|---|---|---|---|
| Mori sam ze sobą | 100,0% / 0,0 mm | 100,0% / 0,0 mm | 100,0% / 0,0 mm | 100,0% / 0,0 mm | 100,0% / 0,0 mm | 100,0% / 0,0 mm | tak |
| Mori przesunięty 1 cm w bok | 90,28% / 6,12 mm | 90,28% / 6,12 mm | 100,0% / 0,0 mm | 100,0% / 0,0 mm | 93,7% / 2,45 mm | 93,69% / 2,45 mm | tak |
| Mori przesunięty 1 cm w głąb | 100,0% / 0,0 mm | 100,0% / 0,0 mm | 89,43% / 8,28 mm | 89,43% / 8,28 mm | 81,62% / 7,41 mm | 81,62% / 7,41 mm | nie |
| Mori w skali 1,03 zamiast 1,06 | 77,02% / 14,17 mm | 77,03% / 14,17 mm | 90,77% / 6,75 mm | 90,77% / 6,74 mm | 91,35% / 3,64 mm | 91,35% / 3,64 mm | nie |
| Mori w skali 1,00 | 65,56% / 26,66 mm | 65,56% / 26,66 mm | 84,0% / 12,38 mm | 84,0% / 12,38 mm | 84,42% / 8,14 mm | 84,42% / 8,14 mm | nie |
| Kaito (skala 1,03) | 65,31% / 34,17 mm | 65,31% / 34,17 mm | 82,39% / 14,65 mm | 82,39% / 14,65 mm | 87,02% / 5,86 mm | 87,02% / 5,86 mm | nie |
| Kaito (skala 1,00) | 74,43% / 21,15 mm | 74,43% / 21,15 mm | 87,56% / 9,56 mm | 87,56% / 9,56 mm | 81,91% / 9,29 mm | 81,9% / 9,29 mm | nie |
| Kurosawa (skala 1,05) | 78,69% / 16,38 mm | 78,68% / 16,38 mm | 82,74% / 14,08 mm | 82,74% / 14,08 mm | 69,73% / 17,62 mm | 69,73% / 17,62 mm | nie |
| Kurosawa (skala 1,00) | 62,09% / 27,99 mm | 62,09% / 27,99 mm | 77,55% / 19,24 mm | 77,55% / 19,24 mm | 69,5% / 18,8 mm | 69,5% / 18,8 mm | nie |

- **Ten sam model daje 100 % i 0 mm** w każdym widoku; inny mężczyzna obsady najwyżej 87,56 % w jednym widoku (Kaito w skali 1,00, widoki boczne) i 87,02 % (Kaito w skali gry 1,03, góra), a w najsłabszym widoku 65–70 %. **Próg 90 % leży powyżej IoU między różnymi postaciami**, korekta progu konturu nie jest potrzebna. Kontur ≤ 10 mm zostaje drugim warunkiem: sam przepuściłby Kaito w widoku góra (5,86 mm) i boku (9,56 mm), więc rozstrzyga IoU, a kontur łapie odstające cienkie części, które mało ważą w IoU. Jedyny widok powyżej progu wśród zmierzonych par: Kaito i Mori oba w skali pliku 1,00, góra 90,02 % / 4,17 mm (pozostałe widoki tej pary 60,24–77,87 %); przyjęcie wymaga wszystkich sześciu widoków.
- **Trzy niezależne sylwetki:** przód i tył, lewy i prawy, góra i dół to te same maski w lustrze (różnice do 0,01 pp z próbkowania). Sześć widoków ma znaczenie dla koloru (E6) i dla człowieka w Blenderze; dopasowanie kształtu prowadzą trzy pary.
- **Czułość:** 1 cm przesunięcia całego Moriego w głąb zbija widoki boczne do 89,43 %, a w bok przód do 90,28 %; skala 3 % mniejsza daje 77 % z przodu. Cienkie części (palce, pasma włosów, ramiona w T) ważą najwięcej. Pętla E2 musi więc trafiać z dokładnością poniżej 1 cm, co jest ryzykiem tego etapu; przypisanie pikseli do części (render indeksu obiektu) zostaje w E2.
- **Czasy:** przebieg 1024 px 5,7–6,1 s (referencja z importem VRM 1,9–2,2 s, sześć masek modelu 2,0 s, PNG 0,9 s, porównanie 0,7–0,8 s, `scene.blend` 0,02 s); bryła testowa przy 256 px 1,35 s; cała tabela 63 s.
- **Determinizm:** trzy przebiegi Kurosawy (2 i 4 wątki, różne katalogi wyjścia) dały ten sam sha256 wszystkich plików poza `scene.blend` i `times.json`; test sprawdza to samo dla bryły testowej.

## Z budowy E2 (19.12)
Narzędzie: `parts.json` (47 części: 30 zmierzonych `loft`, oczy, uszy, nos, kły, części z fizyką `J_Sec_*`: spódnica, torba, poły, peleryna, długie włosy, części stylów), `templates/vroid-m.json` i `vroid-f.json`, `styles/cyberpunk.json` i `wampiry.json`, karta `chars/mori/character.json`, `build.py` (części w `parts.glb` i `build.json`), `fit.py` (pętla), `attrib.py` (przypisanie błędu); opis w `README.md` katalogu, umiejętność z krokami 3 i 5. Rozstrzygnięcia tam, gdzie ADR był niejasny (wybrane najprostsze):
- **Szablon to profil, nie tylko proporcje.** `measure.py` przypisuje każdy trójkąt modelu VRoid kości o największej sumie wag (kość bez części do rodzica, włosy po materiale) i tnie trójkąty każdej części płaszczyznami w poprzek jej osi co 3–10 mm; promień pierścienia na 12–32 kątach to najdalsze trafienie promienia ze środka przekroju. Promień bez trafienia kończy się na cięciwie między trafieniami sąsiadów (sam promień sąsiadów rysował kolce bioder pod kręgosłupem: góra 96,22 % zamiast 97,94 %). Para L/P uśredniona w lewą, więc postać jest symetryczna. Szablon ma stawy i rodziców kości, 97–102 KB, jedna część w wierszu. Preset mnoży długość i obwód grup (tułów, szyja, głowa, ramię, dłoń, palce, noga, stopa) najwyżej o ±15 % (narzędzie odrzuca więcej); stopy zostają na podłodze.
- **Mori z części to szablon `vroid-m` w skali 1,06** (decyzja orkiestratora), goły, bez stylu: referencja to goła bryła `ganger.vrm`. Style dokładają części: `cyberpunk` wizjer, implant prawego przedramienia, kurtkę z kołnierzem, buty z cholewą, torbę (Mori 67 części, 69 124 trójkąty); `wampiry` płaszcz z wysokim kołnierzem, poły, pelerynę, kły, długie włosy (66 części, 64 336 trójkątów). Goły Mori: 58 części, 50 680 trójkątów, więcej niż VRoid (15–40 tys.) i cel 10–20 tys. z pkt 11: do zmniejszenia w E4 albo K7.
- **Włosy, dłonie, ubranie i buty to bryły zastępcze** (decyzja użytkownika 19.12): włosy jedna powłoka na głowie, palce po trzy człony bez riga, ubranie jako obwód części z rolą stroju. Szczegóły w K1–K7.
- **Przypisanie błędu:** części renderowane kolorem indeksu (16 poziomów na kanał, odczyt do najbliższego), etykiety rosną po 4 sąsiadach do wszystkich pikseli referencji i modelu, więc każda część i grupa (`ciało`, `włosy`, `dłonie`, `ubranie`, `buty`) ma swój obszar; w nim IoU, piksele brakujące i nadmiarowe oraz milimetry (piksele przez długość konturu części). Raport podaje też zdania (`hints`), np. „lower_leg_R: za wąska w widoku right, ok. 1,33 mm”.
- **Pętla:** agent poprawia kartę (`grow_mm`, `shift_mm`) według raportu; `fit.py` robi to samo spadkiem po `grow_mm` części `loft` ze stałym krokiem 0,5 mm i kolejnością `parts.json`, wynik to suma IoU widoków przód, lewy i góra przy 512 px. Dwa obiegi, 34 przebiegi, 3 min 2 s, 13 przyjętych zmian (wszystkie +0,5–1,0 mm: przekrój z cięciwami leży lekko wewnątrz siatki).
- **Awaria Cycles:** ściany z powtórzonym punktem (stacja bez przekroju, promień 0; 3891 z 27 368 ścian) wywracały Blendera 4.0.2 w `rtcSetSharedGeometryBuffer` (Embree) w 2 z 12 przebiegów przy 512 px. Stacja bez przekroju wypada, promień ma co najmniej 0,5 mm: 0 ścian zdegenerowanych, 0 awarii w 20 przebiegach; test części tego pilnuje.

**Mori z części względem obecnego Moriego** (`ganger.vrm`, skala 1,06, 1024 px; IoU / kontur; ostatni wiersz: IoU grup części w ich obszarach, wejście etapów K):

| Model | przód | tył | lewy | prawy | góra | dół | wszystkie |
|---|---|---|---|---|---|---|---|
| szablon `vroid-m` bez poprawek | 98,45% / 1,77 mm | 98,45% / 1,77 mm | 98,25% / 1,98 mm | 98,25% / 1,98 mm | 97,79% / 1,32 mm | 97,79% / 1,32 mm | tak |
| karta po `fit.py` | 98,62% / 1,64 mm | 98,62% / 1,64 mm | 98,6% / 1,71 mm | 98,6% / 1,71 mm | 97,97% / 1,25 mm | 97,97% / 1,25 mm | tak |
| grupy karty: `dłonie` / `ciało` / `ubranie` / `buty` / `włosy` | 96,49 / 97,56 / 98,83 / 98,62 / 98,38 % | 96,43 / 96,05 / 98,84 / 98,33 / 99,45 % | 99,62 / 96,38 / 98,76 / 97,56 / 99,7 % | 99,62 / 96,39 / 98,76 / 97,55 / 99,7 % | 95,44 / 98,67 / 97,51 / 97,44 / 100 % | 95,41 / 98,68 / 97,45 / 99,44 / – | |

- Próg przechodzi z zapasem ok. 8 pp: E1 pokazał, że 1 cm przesunięcia całej postaci zbija widok do 89–90 %, a części leżą w swoich stawach z szablonu. Największy błąd zostaje w głowie (kąty między promieniami ścinają owal o ok. 4–5 mm w widoku przód) i w goleniach (1,3 mm). Maksimum konturu (do 98 mm w przodzie) to pojedyncze piksele szczelin referencji, średnia go nie czuje. Dopasowanie do niezależnego projektu SVG sprawdzi E3.
- Szablon `vroid-f` z `base-female.vrm` przy 512 px bez poprawek: przód 94,46 % z włączoną spódnicą zastępczą; spódnicę VRoid (`J_Sec_*Skirt*`) liczy część uda, więc widoki boczne i góra (73 %, 85 %) różnią się kształtem spódnicy, nie ciała. Kryterium E2 dotyczy tylko Moriego.
- **Czasy:** pomiar szablonu 1,3 s na model; `build.py` 1,6–2,2 s (budowa 0,3 s, eksport 0,3 s); porównanie karty z `ganger.vrm` przy 1024 px 9–12 s (referencja 3,2–4,5 s, sześć renderów części 2,0–3,3 s, PNG 0,8–1,2 s, porównanie z przypisaniem 2,3–2,9 s); przy 256 px 3,3 s. Testy: części bez Blendera 5,2 s, każdy preset dwa razy 4,4–4,7 s, Mori przy 256 px 2,5 s (limit 20 s).
- **Determinizm:** dwa przebiegi `build.py` karty Moriego dały te same bajty `parts.glb` i `build.json` w trzech wariantach (sha256 `parts.glb`: goły `8bbc98fb…`, `cyberpunk` `2192d85b…`, `wampiry` `cdcdf800…`); dwa pomiary szablonów te same bajty; dwa przebiegi `views.py` karty te same `report.json` (`79bfdcf0…`), `views.png` i maski.

## Dane do budowy (22.12)

**Skrócona droga Moriego** (decyzja użytkownika 22.12): Mori jest pierwszy, w jednym stylu (`cyberpunk`), z włosami i dłońmi z szablonu. O przyjęciu decyduje użytkownik na zrzutach z gry, a próg 90% z pkt 5 zostaje w raporcie tylko jako informacja. Styl wampirów, własne włosy i dłonie oraz reszta elementów czekają na tę ocenę. Tam, gdzie „Decyzja” mówi inaczej (dwa style, K1–K3 przed E7), obowiązuje ta sekcja.

### Stan na main
- E1 i E2 działają: `tools/blender/characters/` buduje części, porównuje sześć widoków i dopasowuje obwody. Mori z części ma IoU 97,97–98,62% względem dzisiejszego Moriego.
- Brakuje szkieletu i wag w pliku, koloru, ust oraz samej postaci w grze. `cast.mori` to `ganger.vrm` w skali 1,06 z okularami i fartuchem z silnika.
- Za dużo trójkątów (budowa sprawdzona 22.12): goły Mori 50 680, w stylu `cyberpunk` 69 124. Włosy i dłonie zastępcze to 13 648 z nich (2752 i 10 896). W `ganger.vrm` te same części mają 408 i 2126.

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| E3 | projekt: `views.svg` jednego stylu, `inspiracje.md`, wybór części stylu dla Moriego | M | nic | `tools/blender/characters/chars/mori/`, `styles/cyberpunk.json` |
| E4 | szkielet `J_Bip_*`, wagi, eksport `.glb`; dłonie i włosy wycięte z `ganger.vrm` razem z wagami; rzadsze przekroje części | L | E3 | `tools/blender/characters/{template,build,body,dress}.py`, nowy test w `packages/engine/test` |
| E6 | kolor z rzutu na paletę ról, twarz, kształty `blink` i `aa` | L | E4 | `tools/blender/characters`, plik `gen-mori-cyberpunk.glb` |
| E7 | Mori w grze, zrzuty z kliniki i z rozmowy, ocena użytkownika | S | E6 | `app/public/models/{manifest.json,README.md}`, `credits.ts` |
| E5 | stały krok 1/60 s sprężystych kości, masy ragdolla z `extras.ragdoll` | M | nic, nie blokuje E7 | `engine/src/renderer/spring-bones.ts`, `ragdoll/skeleton.ts` |

**Po ocenie użytkownika** (bez terminu): K1 fryzury, K2 dłonie z chwytami, K3 ubranie warstwami, K4 mimika, K5 akcesoria, K6 buty, K7 wersje dla tła (512 px, mniej trójkątów), styl `wampiry`, E8 kolejne postacie po jednej na PR. Kryteria K1–K7 z 19.12 są w historii tego pliku. Pierwszy kandydat do E8 to Kurosawa w garniturze (G-546), potem starsi (G-515).

### Wartości
| Wartość | Liczba | Źródło |
|---|---|---|
| trójkąty postaci nazwanej | do 20 000 | pkt 11 (10–20 tys.); obecna obsada ma od 14 804 do 39 548 (pomiar plików 22.12) |
| podział: ciało i głowa / ubranie / dłonie / włosy | 11 000 / 5000 / 2126 / 408 | dłonie i włosy z pomiaru `ganger.vrm`, reszta propozycja bez pomiaru |
| przekroje części | co 10–15 mm, 12–16 kątów (dziś 3–10 mm, 12–32) | propozycja bez pomiaru: potrzebna redukcja do ok. 1/3 |
| części stylu u Moriego | implant prawego przedramienia, buty, okulary, fartuch; bez wizjera, kurtki i torby | propozycja: wizjer zasłania okulary, kurtka leży pod fartuchem; oszczędza 8576 trójkątów |
| materiały | 5: `_SKIN`, `_HAIR`, `Tops`, `Bottoms` i jeden bez roli (implant, okulary) | nazwy czyta `partOf` w `model-library.ts:144`; dziś `ganger.vrm` ma 15 |
| tekstura | jedna, 1024 × 1024 px, 5,3 MiB w GPU | pkt 10; pamięć policzona z wymiarów |
| plik | do 4 MiB | propozycja bez pomiaru: dziś 5,4–7,9 MB, a tekstur jest mniej |
| przenikanie w ruchu | do 1 cm | propozycja bez pomiaru: poniżej tego nie widać z kamery rozmowy |

### Test przyjęcia
- **E3:** SVG przechodzi walidację (podłoga, sześć grup, role), dwa przebiegi dają te same bajty, arkusz nakładek w PR-ze.
- **E4:** test silnika na pliku z repo, więc działa w CI bez Blendera: kości prowadzone i dłonie znalezione, najwyżej 4 wagi na wierzchołek o sumie 1, ≤ 20 000 trójkątów, w klipach stania, chodu, biegu, prostego i upadku dłoń, fartuch i udo nie wchodzą w siebie głębiej niż 1 cm. Dziś pada, bo pliku nie ma.
- **E6:** `readVrmExpressions` oddaje `blink` i `a`; zmiana `dress.top` zmienia kolor fartucha, skóra zostaje; kolor bazowy żadnego materiału nie jest czarny (G-474).
- **E7:** manifest z plikiem generatora i z `ganger.vrm` daje postać, brak pliku daje zapas `ripperdoc`; `credits.test.ts`; `models.spec` do 651 wywołań i 222 siatek bez podnoszenia. Ostatnia bramka: użytkownik porównuje zrzuty „dziś” i „nowy” z kliniki obok Seki i ze zbliżenia rozmowy. Odrzucenie zostawia dzisiejszy wpis manifestu.
- **E5:** końcówki włosów po 1 s w tej samej pozie przy 30 i 60 kl./s (różnica do 1 mm); plik bez `extras` daje ragdoll jak dziś.

### Przypadki brzegowe
- Plik się nie wczyta albo jeszcze idzie: figura riga, potem model zapasowy roli (ADR-0076 §4). Rozmowa działa w obu.
- Wczytanie zapisu w trakcie rozmowy z Morim: usta zaczynają od zamkniętych.
- Bezwładne ciało tylko przy potrąceniach (decyzja użytkownika 22.12, ADR-0075). Mori stoi w klinice, więc E5 mu niepotrzebne.
- Mori nie ma długich włosów ani pół, więc jego plik nie potrzebuje `VRMC_springBone`.
- Słaby telefon: ta sama tekstura 1024 px waży mniej niż dowolny plik VRoid przy 512 px (11,7–14,0 MiB).

### Zapis i złoty hash
Bez zmian: narzędzie działa poza grą, a wygląd jest polem widoku. Migawka NPR zmienia się w E5 i wymaga obejrzenia.

### Czego nie wiadomo
- Czy ciemna plama włosów z szablonu (408 trójkątów, prawie sama tekstura) wystarczy na zbliżeniu. Zapas: włosy z `kurosawa.vrm` (9196 trójkątów) po redukcji. Rozstrzyga użytkownik na zrzucie z E6.
- Czy twarz rzutowana z rysunku dorówna obsadzie VRoid. Zapas: głowa z szablonu, tak jak dłonie. Rozstrzyga ta sama ocena.
- Pamięć: `ganger.vrm` zostaje wczytany jako dawca ubrań, więc Mori na razie dokłada 5,3 MiB. Zysk przyjdzie dopiero z większą liczbą postaci z generatora.

## Decyzje orkiestratora i rekomendowane (19.12)
1. Narzędzie w `tools/blender/characters/` i umiejętność `generator-postaci` (pkt 1).
2. Obraz referencyjny na przeciwległej wewnętrznej ścianie sześcianu, z odrzucaniem tylnych ścian; sześcian 2,0 m, 1024 px na widok (pkt 2).
3. Poza T, decyzja orkiestratora na odpowiedź 2 (pkt 3).
4. Referencje jako SVG rysowane przez agenta, inspiracje tylko jako linki; w grze styl `cyberpunk`, przełącznik tylko w generatorze (pkt 4, odpowiedź 8).
5. Drugi warunek dopasowania: kontur ≤ 10 mm, do kalibracji w E1 (pkt 5).
6. Wagi ze wzoru zamiast wag automatycznych Blendera (pkt 7).
7. Ragdoll w rendererze, masy z części, bez wpływu na `sim` i złoty hash (pkt 8).
8. Tekstura 1024 px dla nazwanych, 512 px dla tła; rzut przycięty do 0,6–1,4 wokół koloru roli (pkt 10).
9. Szablony proporcji z modeli VRoid i bramka stylu przed podmianą postaci nazwanej (pkt 11).

## Konsekwencje
- Nowe postacie nazwane i tło bez szukania plików VRoid: projekt w SVG, sylwetka dopasowana w sześciu widokach, szkielet zgodny z obsadą, animacje, sprężyste kości i ragdoll gry bez zmian w logice.
- Plik z generatora jest lżejszy od VRoid (jedna tekstura 512–1024 px zamiast ok. 45 MiB tekstur). Obsada tanieje dopiero wtedy, gdy znikają kolejne pliki VRoid.
- Zgodność z sześcioma sylwetkami nie gwarantuje kształtu wklęsłości (powłoka wizualna); kształt twarzy i dłoni pochodzi z parametrów części, a ich rysunek z rzutu widoku przód.
- E5 zmienia ruch włosów wszystkich postaci VRoid (stały krok zamiast zmiennego): migawka NPR do obejrzenia.
- Determinizm wymaga dyscypliny w narzędziu: tylko jawne siatki lub `shapes.Model`, bez generatorów brył Blendera o nieustalonej kolejności ścian; test bajtów pilnuje tego w każdym PR-ze.
- Mori ma drogę powrotu jedną linią manifestu, a klucz `ripperdoc` zostaje zapasem.
