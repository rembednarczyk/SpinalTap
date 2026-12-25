# ADR-0086: Ubrania jako osobne assety na postaciach VRoid

Status: Zaakceptowany (15.11, decyzje użytkownika w sekcji „Decyzje użytkownika”). Wynika z G-870 (kamizelka kuloodporna wcina się w biust) i prośby użytkownika o research ubrań jako assetów. Dotyczy ADR-0076 (obsada VRoid, warianty, powłoki), ADR-0063 i ADR-0058 (licencje), ADR-0036 i ADR-0015 (przebrania, `GarmentMeshId`), ADR-0031 (podział renderera), ADR-0046 i ADR-0079 (budżety). Etapy 0–3 w main (kamizelka z powłoki, kurtka Hebi jako osobny plik), reszta w sekcji „Dane do budowy (22.12)”.

## Kontekst

**Jak jest dziś.**
- Przebranie z ekwipunku (`AppearanceDescriptor.garments`, sloty `head`, `torso`, `legs`) na modelu VRoid robi dwie rzeczy: barwi materiały `Tops` i `Bottoms` odcieniem z `GARMENT_TINT` (`loadout.ts`) i wiesza doczepki `GarmentMeshId` (`visor`, `helmet`, `vest-plate`) na kotwicy kości głowy albo klatki (`garment-addons.ts`). Doczepki to bryły z `MeshBuilder` w stałym miejscu względem kości: nie znają kształtu ciała, nie gną się i wchodzą w ciało (G-870: dwie płytki kamizelki w biuście modeli F00).
- Warianty obsady (ADR-0076 §3) mają już drugą drogę: powłokę z ubrania modelu (`buildShell` w `model-apron.ts`). Kopiuje trójkąty góry i spodni z wycinka wysokości i szerokości, odsuwa je o 1,2 cm wzdłuż normalnych i zostawia na szkielecie ubrania. Leży na ciele i gnie się z nim. Ograniczenia: tnie całymi trójkątami (schodkowe brzegi, G-wpis w rejestrze przy `model-apron.ts`), nie ma grubości ani własnego kształtu (kołnierz, ładownice, poły płaszcza poniżej bioder, kaptur), a kształt zawsze powtarza ubranie pod spodem.
- Szkielet: wszystkie pliki obsady to VRoid VRM 0.x z kośćmi `J_Bip_*` na dwóch bazach (F00, M00). Retarget (`model-rig.ts`) zna też nazwy Mixamo i Blendera, ale tylko dla kości sterowanych z riga.
- Instancje: `instantiateModelsToScene(..., { doNotInstantiate: true })`, każda postać ma własny szkielet. Materiały toon są w pamięci podręcznej po kolorze i teksturze.
- Budżet `models` w `tools/perf-budgets.json`: 651 wywołań i 222 aktywne siatki od ADR-0079 (wcześniej 465 / 158, a zanim pojawił się wpis w pliku, stała 495 w specu). Ostatni pomiar 446–448 / 152 przy 12 ubranych postaciach, więc zapas to ok. 200 wywołań i 70 siatek.
- Pamięć: plik VRoid to 39–47 MiB tekstur w GPU (ADR-0076 §4), telefon `low` trzyma 5 plików naraz.

**Pytanie użytkownika.** Czy kamizelka, kurtki, płaszcze, hełmy i spodnie taktyczne mogą być osobnymi assetami zakładanymi na postacie, zamiast proceduralnych brył.

## Źródła (stan 15.11)

Sprawdzone przez strony źródeł i API wyszukiwarki Sketchfaba (`license=by`, `license=cc0`, `downloadable=true`); nic nie pobrano do repo. Strona MakeHuman (`static.makehumancommunity.org`) jest poza siecią tej sesji, więc jej warunków nie potwierdziłem.

**Dozwolone (CC0, CC-BY 4.0, własna praca):**

1. **VRoid Studio, ubrania robione w programie przez użytkownika.** Wytyczne VRoid Studio (https://vroid.com/en/studio/guidelines) mówią, że autorowi należą „textures and hair meshes you created from scratch” i że „Any individual or corporation may sell or use for commercial purposes any mesh, texture, or preset item provided by VRoid Studio” oraz „You can sell the data created by modifying preset items”, o ile przedmiot nie ma osobnej klauzuli. Zakaz, który nas dotyczy pośrednio: „You cannot create an application that can generate or output 3D models, avatars, or items”. Gra, która ubiera postacie w czasie gry i nie zapisuje plików modeli, tego nie robi; edytor postaci z eksportem VRM by to robił. Format: VRM 0.x albo 1.0, szkielet `J_Bip_*` identyczny z obsadą, ubrania jako osobne prymitywy z materiałami `Tops`, `Bottoms`, `Onepiece`, `Shoes`, `Accessory`, tekstury w stylu anime. Trójkąty: ubranie VRoid to zwykle kilka tysięcy; cały model 15–40 tys. Styl: dokładnie jak obsada. Ograniczenie: kategorie VRoid Studio to góra, dół, jednoczęściowe, buty i dodatki z presetów (kurtki, bluzy z kapturem, płaszcze są wśród presetów; twardej kamizelki z płytami i hełmu nie ma, buduje się je z narzędzia włosów albo jako sztywną bryłę poza programem).
2. **Próbki „VRoid Studio CC0 models”** (https://opengameart.org/content/vroid-studio-cc0-models, strona: CC0, w metadanych VRM `licenseName` CC0, redystrybucja i modyfikacja dozwolone). W grze jest sześć z jedenastu. Ich ubrania (kurtka Seki, bluza z kapturem HairSample_Male, sukienki AvatarSample_E i G, garnitur Sakurady) to gotowe skinned meshe na `J_Bip_*` i na tej samej bazie co reszta obsady. Wycięte z pliku jako osobny asset dają ubrania CC0 w stylu obsady bez pracy w programie. Dziś wymiana jest tylko teksturą i tylko przy tym samym kroju (`lends`), bo geometria zostaje u właściciela.
3. **Quaternius Modular Character Outfits – Fantasy** (https://quaternius.com/packs/modularcharacteroutfitsfantasy.html, https://quaternius.itch.io/modular-character-outfits-fantasy): „Free to use in personal, educational and commercial projects. (CC0 License)”. 12 strojów z 62 części, 3 warianty tekstur, FBX, OBJ, glTF i Blend, „Humanoid rig allowing easy retargeting”, zgodne z **Universal Base Characters** (CC0, ok. 13 tys. trójkątów na postać, glTF). Za darmo tylko Ranger i Peasant, cała paczka od 20 USD (licencja CC0 bez względu na cenę). Liczby trójkątów strojów strona nie podaje. Styl: stylizowane low-poly, fantasy (płaszcze, kaptury, skórzane zbroje, pasy, buty). Szkielet i proporcje Quaterniusa, nie VRoid: część wymaga dopasowania do ciała VRoid w Blenderze i przeniesienia wag.
4. **Sketchfab, CC-BY 4.0** (filtr licencji i pobierania w API, 15.11). Wersji CC0 z riggiem dla kurtek, kamizelek, płaszczy i hełmów wyszukiwarka nie zwróciła wcale. Z CC-BY najlepsze:
   - „Cyberpunk Jacket Concept 001 - Rigged” (agung.ihackstuff, https://sketchfab.com/3d-models/a213525b02f34413ad01f1d79416371e): CC Attribution, 9,7 tys. trójkątów, rig Mixamo, autor pisze, że zrobił ją dla swoich postaci VRoid (link do testu na VRoid Hub) i że „It's free for your game”. Najbliżej stylu i ciała obsady z tego, co znalazłem.
   - „"Spade" M1 Vietnam Helmet” (zuda, https://sketchfab.com/3d-models/d99ac1f10a6346a5a7912ed012d0ee5f): CC Attribution, 3,2 tys. trójkątów; hełm jest sztywny, więc rig nie jest potrzebny.
   - „Vest Armor Holster LowPoly GameReady Pack” (00amza, https://sketchfab.com/3d-models/7c41d35e505c4057abe60f89537408bd, 26.04.2026): CC Attribution, 18,2 tys. trójkątów, kamizelka z kaburą, opisana jako „Rigged Character Accessory”; realistyczna, do uproszczenia.
   - Odpadają mimo CC-BY: modele postaci z cudzych marek (Wolverine, Disco Elysium, League of Legends i podobne) oraz „Low Poly Jacket”, „Low Poly Military Jacket Tactical Top” i „Jumpsuit” od 1799danly, bo autor pisze „I downloaded the model from sketchfab and did retopology”, bez źródła i jego licencji. „Basic Vest” i „Chest Rig” (x3dv3s) mają w opisie „[NOT RIGGED]”, ale jako kształt kamizelki do dopasowania są dozwolone.
   - Każdy model z Sketchfaba przed użyciem: sprawdzenie licencji na stronie, pochodzenia (czy nie jest przeróbką cudzego modelu) i braku marek, wiersz w README i „Autorach” jak w ADR-0063.
5. **MakeHuman, ubrania społeczności** (do potwierdzenia): według opisów na OpenGameArt wynik MakeHuman i zasoby systemowe są CC0, a zasoby społeczności mają licencję wpisaną przy każdym (CC0 albo CC-BY). Styl realistyczny, szkielet MakeHuman. Wymaga sieci do `makehumancommunity.org`.

**Tylko tekstury, nie ubrania:** Poly Haven i ambientCG (CC0) mają tkaniny, skórę i kamuflaże, przydatne jako tekstury ubrań albo do uśrednienia na kolor wierzchołka. Kenney (CC0) nie ma ubrań na szkielecie humanoidalnym; jego postacie są blokowe (ADR-0076).

**Wykluczone:**
- **BOOTH.** Każdy twórca ma własne warunki, a typowe dla ubrań VRoid zabraniają dokładnie tego, co robi gra w przeglądarce, czyli udostępnienia pliku do pobrania. Przykłady: „Cyber Jacket 4Colors” (https://booth.pm/en/items/4210894): „Redistribution is prohibited regardless of whether it has been modified, paid or free of charge” i „It is prohibited to use it for model data when DL is possible”; „Tactical dress” i „Cyber Cheongsam” podobnie; presety włosów pozwalają na gry, ale zabraniają formy, z której dane „can be easily extracted”, a pliki z `public/` są do wyciągnięcia z każdej przeglądarki. Darmowy „Strawberry Summer” ma tylko „Do not resell”, bez słowa o grach i redystrybucji, czyli nie jest CC0 ani CC-BY. Reguła: BOOTH odpada, chyba że twórca da pisemnie zgodę na redystrybucję w grze, a wtedy to osobna decyzja użytkownika z wpisem w ADR-0063.
- **VRoid Hub:** każdy model ma własną licencję, zwykle bez redystrybucji (ADR-0076).
- **Mixamo** jako źródło modeli (licencja Adobe), CC-BY-SA, NC, płatne „royalty free” z CGTrader, RenderHub i Fab (poza listą ADR-0063).
- **Darmowe ubrania z itch.io z warunkiem „just credit me”** (np. kitekki): licencja nie jest CC-BY 4.0; tylko po pisemnym potwierdzeniu CC-BY 4.0 albo CC0 przez autora.

## Warianty techniczne

### A. Osobne skinned meshe ubrań na szkielecie VRoid
- **Format assetu:** `packages/app/public/garments/<klucz>.glb`, siatka w pozie spoczynkowej bazy (F00 albo M00), wagi do kości o nazwach `J_Bip_*`, bez ciała, z małą teksturą (512 px) albo kolorami wierzchołków. Manifest ubrań: klucz, baza, slot, które części modelu chowa, przesunięcie głębi.
- **Przypięcie do instancji:** kontener ubrania wczytany raz; na postać kopia siatki (`doNotInstantiate`, wspólna geometria), której indeksy kości są przemapowane po nazwie na szkielet instancji. Mapę liczy się raz na parę (ubranie, plik obsady) i trzyma w pamięci podręcznej. Szkielet i tekstura kości są wspólne z ciałem, więc koszt skinningu to tylko wierzchołki ubrania.
- **Dopasowanie do pliku:** modele tej samej bazy różnią się suwakami sylwetki (wzrost, biust, ramiona), więc ubranie zrobione na jednym pliku wejdzie w ciało innego. Rozwiązanie przy wczytaniu, raz na parę (ubranie, plik): każdy wierzchołek ubrania, który leży bliżej ciała albo ubrania pod spodem niż o próg (ok. 1 cm), wypychamy wzdłuż normalnej najbliższego punktu ciała; siatka przestrzenna, przy 3–10 tys. wierzchołków to kilka milisekund. Ta sama procedura może przenieść wagi z najbliższych wierzchołków ciała (jak robi `buildShell`), wtedy asset nie musi mieć wag ani nazw `J_Bip_*`, tylko pozę spoczynkową bazy.
- **Przeciw przebijaniu:** trzy warstwy, od najtańszej:
  1. ukrycie prymitywów, które ubranie zakrywa w całości (np. `Tops` pod płaszczem, włosy pod hełmem): `setEnabled(false)` na prymitywie, czyli mniej wywołań, nie więcej;
  2. przesunięcie głębi materiału ubrania (`zOffset`), które wygrywa z ciałem przy przebiciach rzędu milimetrów w ruchu;
  3. maska ciała: dla skóry pod ubraniem osobny bufor indeksów bez trójkątów z zakrytego obszaru UV ciała. UV ciała jest wspólne dla bazy (ADR-0076 §3), więc jedna maska na ubranie i bazę działa na wszystkich plikach. Do sprawdzenia w etapie 1: czy eksport VRoid próbek już usunął ciało pod ubraniem (opcja eksportu „usuń przezroczyste siatki”); jeśli tak, ukrycie `Tops` odsłoni dziurę i ubranie musi zakryć cały obszar góry.
- **Źródła dla A:** ubrania wycięte z próbek CC0 i z plików VRoid Studio (narzędzie w `tools`, np. `garment_extract.py` obok `shrink_glb.py`: zostawia prymitywy ubrań i ich tekstury, wycina ciało, twarz, włosy i spring bones), a ubrania spoza VRoid (Quaternius, Sketchfab) po dopasowaniu w Blenderze (shrinkwrap do ciała bazy w jej pozie, przeniesienie wag „Data Transfer”, zmiana nazw kości, eksport GLB) albo przez dopasowanie przy wczytaniu.
- **Koszt rysowania:** siatka to wywołanie w przebiegu koloru i w G-buforze linii, plus cień, jeśli postacie go rzucają; czyli ok. 2–3 wywołania na siatkę. Wszystkie ubrania jednej postaci scalone w jedną siatkę na wspólnym materiale (`charVertexColor` albo atlas ubrań) to +1 siatka i +2–3 wywołania na postać, minus ukryte prymitywy. Przy 12 postaciach: +12 siatek i +24–36 wywołań, w zapasie budżetu `models` (ok. 200 / 70).
- **Pamięć i paczka:** ubranie 3–10 tys. trójkątów to ok. 100–300 KB GLB; tekstura 512 px to ok. 1,3 MiB w GPU z mipmapami, kolory wierzchołków nic. Dwadzieścia ubrań to kilka MB paczki i kilkanaście MiB GPU, mniej niż jeden dodatkowy plik VRoid.
- **Praca ręczna:** narzędzie wycinające i manifest raz; każde ubranie spoza VRoid to dopasowanie w Blenderze (godzina do kilku); ubrania z VRoid Studio to praca w programie.
- **Ryzyka:** pozy skrajne (siad, sen, ogłuszenie) mogą przebić płaszcz udami; poły płaszcza poniżej bioder bez fizyki wyglądają sztywno (spring bones VRoid dla pół płaszcza da się przenieść tylko z ubrań VRoid). Broń i chwyt oburęczny (G-282) nie zmieniają się, bo ubranie nie rusza kości.

### B. Powłoki z ubrania modelu (`buildShell`, dziś fartuch i kamizelka)
- **Co daje:** zero assetów i licencji, idealne dopasowanie do każdego pliku, gięcie z ciałem, jedna siatka na materiale kolorów wierzchołków.
- **Co trzeba poprawić, żeby nadawała się na kamizelkę kuloodporną (G-870):** przycięcie trójkątów na granicy wycinka (zamiast całych trójkątów), większe odsunięcie dla płyt (2–3 cm) i grubość: brzeg powłoki zszyty z kopią na ciele, żeby kamizelka miała krawędź, a nie tylko kolor. Szelki i pasy jako druga, wąska powłoka.
- **Czego nie da:** kształtu innego niż ubranie pod spodem. Kołnierz, kaptur, ładownice, poły płaszcza poniżej bioder, rękaw szerszy niż koszula i hełm są poza zasięgiem powłoki.
- **Koszt:** +1 siatka na powłokę (2–3 wywołania), pamięć pomijalna, paczka bez zmian.

### C. Ubrania z VRoid Studio jako warianty całych modeli
- **Co daje:** najlepszy wygląd i spójność, fizyka pół i włosów z VRM, bez nowego kodu (manifest obsady przyjmuje pliki, ADR-0076 decyzja 1).
- **Koszt:** każdy strój to cały plik: 5–8 MB paczki i 39–47 MiB tekstur GPU. Przebrania z ekwipunku to kombinacje (głowa × tułów × nogi) na każdej postaci, więc pliki rosną iloczynem; limit 80 MiB obsady i 5 plików na telefonie `low` pozwalają na kilka strojów, nie na garderobę. Przebranie Seki w czasie gry to podmiana całego modelu (ponowne wczytanie, przeniesienie broni i dodatków, ADR-0076 etap 4a o podmianie model→model).
- **Kiedy ma sens:** dla postaci nazwanych ze stałym strojem (Kurosawa w garniturze, Mori w kitlu), nie dla ubrań z ekwipunku.

## Rekomendacja
1. **Teraz, G-870:** kamizelka kuloodporna jako powłoka B (decyzja użytkownika z rejestru), z przycięciem trójkątów na brzegu i większym odsunięciem płyt. To zamyka wcinanie się w biust bez nowych assetów.
2. **Potem: A jako docelowa droga dla ubrań z ekwipunku**, z ubraniami robionymi na szkielecie i bazach VRoid. Najpierw z tego, co już mamy na CC0: geometria ubrań z próbek VRoid (kurtka Seki, bluza z kapturem, garnitur Sakurady, płaszcze i sukienki AvatarSample) jako osobne assety, potem ubrania z VRoid Studio od użytkownika (kurtka Hebi, płaszcz Tessen, spodnie taktyczne), na końcu pojedyncze CC-BY ze Sketchfaba po dopasowaniu w Blenderze (Cyberpunk Jacket Concept 001, hełm M1).
3. **Hełmy i wizjery zostają sztywne** na kotwicy głowy, ale z prawdziwego modelu zamiast `dome`, i chowają prymitywy włosów pod sobą (albo przełączają je na krótką fryzurę).
4. **C tylko dla postaci nazwanych** ze stałym strojem, jak w ADR-0076.
5. Quaternius Fantasy i MakeHuman jako zapas na części, których nie ma w VRoid (płaszcze z kapturem, pasy, buty), po pomiarze, czy styl low-poly i realistyczny nie odstaje od anime w jednym kadrze.

## Dane do budowy (22.12)

### Stan na main
- **Kurtka Hebi** (`jacket-techwear`): osobny plik `app/public/garments/jacket-techwear.glb`, wczytywany przez `engine/src/renderer/garment-assets.ts`, przycięty na biodrach narzędziem `tools/garments/garment_extract.py`. Jest na liście licencji niekomercyjnych (`docs/assety-nc.md`).
- **Kamizelka** (`vest-plate`): powłoka z ubrania modelu (`buildPlate`), G-870 zamknięte, test `vest-plate-model.test.ts`.
- **Hełm i wizjer**: proste bryły z `garment-addons.ts`. Hełm to kopuła nałożona na włosy.
- **Kolory rzadkości** są w dwóch tabelach o tych samych wartościach: `LOOT_STRIP` (`engine/src/renderer/props.ts:72`) i `RARITY_INK` (`ui/src/icons/rarity-ink.ts:9`).
- **Kombinezon Tessen** (`tessen_overalls`) ma odcień `cargo`, a ten w `GARMENT_TINT` jest pusty, więc po założeniu nic nie widać.
- Z [ADR-0073](archiwum/0073-ikony-przedmiotow-i-wyglad-ubran.md) przeszły tu lamówka, wspólne kolory i kombinezon.

### Etapy, które zostały
**22.12:** U1, U2 i U6 przejmuje generator z ADR-0132 (etapy E10 i E11), warunki przyjęcia zostają te same. Tu zostają U3–U5.

| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| U1 | hełm z własnego skryptu Blendera, chowa włosy | M | nic | nowe `tools/blender/garments/`, `app/public/garments/helmet.glb`, `garment-addons.ts`, `garment-dress.ts` |
| U2 | kamizelka z płytami jako plik na szkielecie `J_Bip_*` | M | U1 (wspólny skrypt i eksport) | `tools/blender/garments/`, `garment-assets.ts`, `core/src/items/types.ts` tylko przy nowym kluczu |
| U3 | jedna tabela kolorów rzadkości w `core/src/items/rarity.ts` | S | nic | `rarity.ts`, `props.ts`, `rarity-ink.ts` |
| U4 | lamówka rzadkości na kurtce Seki i w podglądzie menu | M | U3; zmiana kontraktu (Architekt) | `AppearanceDescriptor` w `core/src/ports/types.ts:594`, `core/src/items/appearance.ts`, `loadout.ts`, `preview-stage.ts` |
| U5 | własny kolor kombinezonu Tessen | S | nic | `PaletteKey` w `core/src/items/types.ts`, `catalog.ts`, `loadout.ts` |
| U6 | drugi krój kurtki z próbki CC0 z obsady | M | U2 | `tools/garments/garments.json`, `garment-assets.ts`, `catalog.ts` |

Po U6 lista się kończy. Dalsze ubrania powstają tylko razem z nowymi przedmiotami.

### Wartości
| Wartość | Liczba | Źródło |
|---|---|---|
| hełm / kamizelka | do 1500 / do 2500 trójkątów | przyjęte 22.12, bez pomiaru |
| tekstura | 512 × 512 px, 1,3 MiB w GPU, 1 materiał na ubranie | przyjęte 22.12; pamięć policzona z wymiarów |
| dolny brzeg ubrania | najniżej 15 cm pod kością bioder; dłuższy tylko z łańcuszkami kości z ADR-0132 E3f | decyzje użytkownika 20.11 i 24.12 |
| odstęp kamizelki od ciała | 1 cm, płyty 2–3 cm | kod dopasowania i wariant B wyżej |
| lamówka | od „niezwykłej” w górę, pasek 8 mm na krawędzi kurtki | próg: decyzja z 6.11; szerokość to propozycja bez pomiaru: ok. 1 piksel z kamery TPP, wyraźna w podglądzie |
| kto nosi lamówkę | tylko Seki i podgląd menu | decyzja użytkownika 6.11 |
| kolor kombinezonu | `#b5652b`, rdzawy pomarańcz | propozycja bez pomiaru: strój roboczy, odróżnia się od munduru `jacket-tessen` |
| koszt rysowania | hełm 0 dodatkowych siatek, kamizelka 0 (zastępuje powłokę) | wynika z zamiany 1:1; budżet `models` 651 wywołań i 222 siatki |

### Test przyjęcia
- **U1:** na każdym z 7 plików obsady żaden rysowany wierzchołek włosów ani głowy nie leży na zewnątrz hełmu w chodzie, siadzie i celowaniu; po zdjęciu włosy wracają. Dziś pada, bo włosy zostają widoczne.
- **U2:** żaden wierzchołek ciała z wycinka nie leży przed kamizelką w tych samych trzech pozach (jak etap 0), trójkąty ≤ 2500.
- **U3:** test: kolor paska torby i ramki ikony pochodzą z tej samej stałej dla 6 rzadkości; test kontrastu ikon dalej przechodzi.
- **U4:** kurtka „rzadka” na Seki ma pasek w kolorze rzadkości, „zwykła” nie ma, ganger w tej samej kurtce nie ma. Nowa migawka NPR obejrzana przed commitem.
- **U5:** `rigTintOf` i odcień modelu dla `tessen_overalls` dają kolor różny od spodni i od munduru. Dziś pada, bo daje brak odcienia.
- **U6:** testy z `garment-assets.test.ts` na nowym pliku.
- Skrypty Blendera: dwa przebiegi dają te same bajty (`tools/blender/test`, pomijane w CI, bo nie ma tam Blendera). Testy gry czytają gotowe pliki.

### Przypadki brzegowe
- Plik ubrania się nie wczytał: zostaje dzisiejsza bryła albo sam odcień.
- Zmiana stroju w ekwipunku podczas pauzy: podgląd i postać w świecie pokazują to samo.
- Hełm i wizjer naraz nie wystąpią, bo dzielą slot `head`.
- Celowanie z oczu (FPP): hełm Seki nie może zasłaniać kamery, tak jak dziś kopuła.
- Postacie proceduralne (słaby telefon przed wczytaniem modelu) zostają przy odcieniach.

### Zapis i złoty hash
Bez zmian: strój i rzadkość już są w zapisie, a reszta to wygląd. Zmiana `AppearanceDescriptor` w U4 dotyczy widoku.

### Czego nie wiadomo
- Czy własny hełm trzyma styl obsady. Rozstrzyga użytkownik na zrzucie Seki i siłacza Hebi w U1.
- Która próbka da drugi krój (kandydat: bluza z kapturem z `kurosawa.vrm`). Rozstrzyga autor U6 po sprawdzeniu, czy krój trzyma się reguły 15 cm.
- Czy zastąpić kurtkę Kimi, jedyny plik ubrania z licencją niekomercyjną. Potrzebne dopiero przy komercjalizacji, rozstrzyga użytkownik.

## Źródła NC i NC-SA (15.11)

Dopisek do tego ADR-u po decyzji użytkownika z 15.11 (ADR-0063, sekcja „Zmiana 15.11”). Sprawdzone przez API wyszukiwarki Sketchfaba (`license=by-nc` i `by-nc-sa`, `downloadable=true`, część zapytań z `rigged=true` i `max_face_count`) oraz publiczne API wyszukiwarki VRoid Hub (pola licencji modelu). Nic nie pobrano do repo; w scratchpadzie są tylko odpowiedzi API i miniatury (`scratchpad/nc/`).

### Warunki VRoid Hub, które przyjmujemy
VRoid Hub nie ma licencji CC, tylko pola warunków przy każdym modelu. Strona warunków (`hub.vroid.com/license?...`, wersja 1) opisuje je tak (cytat po japońsku, tłumaczenie robocze):
- **再配布 (redystrybucja) OK:** „このモデルのモデルデータを誰でもVRoid Hubや他のサービス上でダウンロード可能にすることができます” (każdy może udostępnić dane modelu do pobrania w VRoid Hub i w innych serwisach). Tego potrzebuje gra w przeglądarce.
- **改変 (modyfikacja) OK:** „このモデルのデータを改変、翻案、編集することや、二次的なモデルを作成することができます” (można zmieniać, przerabiać i edytować dane oraz tworzyć modele pochodne). Wycięcie ubrania z modelu i dopasowanie go do innego ciała to model pochodny, więc wymagamy tego pola.
- **暴力表現での利用 (przemoc) OK:** model może atakować i być atakowany w treści typu bijatyka. Gra ma walkę, więc wymagamy i tego.
- **個人の商用利用 (komercja osób prywatnych):** „非営利のみ” (nonprofit) wystarcza, „営利” (profit) też. **法人利用** (komercja firm) bez znaczenia, dopóki gra nie jest komercyjna.
- **クレジット表記 (podpis):** „必要” albo „不要”; podpisujemy zawsze, jak w ADR-0063.

Filtr: `modification=allow`, `redistribution=allow`, `violent_expression=allow`, `personal_commercial_use` nonprofit albo profit, `characterization_allowed_user=everyone`, brak powiązanych przedmiotów BOOTH (`character_model_booth_items` puste). Ze 1700 trafień przeszło ok. 430, z czego pasujących ubraniem kilkanaście.

Zastrzeżenia VRoid Hub:
- Plik pobiera się tylko po zalogowaniu (pixiv), a API pobierania wymaga aplikacji OAuth. `tools/assets/fetch.mjs` tego nie zrobi: surowy VRM pobiera człowiek, a `sources.json` trzyma URL strony, sha256 pliku i zrzut pól warunków z datą (autor może je zmienić; liczy się wersja z dnia pobrania).
- Ubrania w modelach z VRoid Studio to zwykle presety programu, które wytyczne VRoid pozwalają przerabiać i rozpowszechniać. Ryzyko: tekstura albo element kupiony na BOOTH i nieoznaczony na stronie. Przed importem: przegląd tekstur i nazw materiałów; ślad BOOTH (nazwa sklepu, znak wodny) oznacza odrzucenie.
- Modele eksportowane z Blendera albo Unity (`icyp_blender_vrm_exporter`, `UniVRM`) mogą mieć siatki spoza VRoid. Pochodzenie takiej siatki potwierdzamy u autora albo w pliku (nazwy, UV, brak znaków towarowych).

### Kandydaci (według przydatności)

| # | Co | Tytuł, autor, URL | Licencja | Trójkąty | Rig, format | Styl | Dopasowanie do VRoid | Uwagi |
|---|---|---|---|---|---|---|---|---|
| 1 | **kamizelka (plate carrier)**, czarny mundur, rękawice, buty | „hanuman unit-lowpoly_armor”, piyachato, https://hub.vroid.com/en/characters/5071270598576945703/models/7687267761482174423 | VRoid Hub: modyfikacja OK, redystrybucja OK, przemoc OK, komercja osób i firm OK, podpis niepotrzebny (seks „NG”) | 20,5 tys. cały model | VRM 0.x, `J_Bip_*`, eksport z Blendera | anime VRoid, czarny taktyczny | łatwo do średnio | Pancerz dodany w Blenderze („with low poly armor”); potwierdzić, że to własna siatka autora. Wersja bez pancerza: https://hub.vroid.com/en/characters/5071270598576945703/models/3990104736803302775 (10,5 tys., VRoid Studio 0.12, te same warunki) jako spodnie taktyczne z nakolannikami. |
| 2 | **hełm taktyczny** (high cut z paskiem) | „helmet”, piyachato, https://hub.vroid.com/en/characters/780571745241337076/models/1882248010442901174 | jak wyżej; opis: „it's free” | 6,4 tys. | VRM 0.x (UniVRM 0.45), jedna siatka | prosty, czarny, bez tekstury marki | łatwo (sztywny, kość głowy) | Ten sam autor i postać co #1. Do uproszczenia do ok. 1,5 tys. |
| 3 | **kurtka techwear** (długa, oversize) | „Kimi ‖ Tactical ‖ Desktop Mate”, Toriss, https://hub.vroid.com/en/characters/7972506988434619525/models/2687543789787584553 | VRoid Hub: wszystko OK, podpis niepotrzebny | 53,6 tys. cały model, 20 prymitywów | VRM 0.x, `J_Bip_*`, VRoid Studio 2.1 | anime, czarno-szary, cyberpunk | łatwo | Postać autorska; „Desktop Mate” to tylko program, w którym jej używa. Kurtka to osobny prymityw materiału. |
| 4 | **kurtka techwear** z klamrami i kieszenią | „Therm”, Bro Isac, https://hub.vroid.com/en/characters/6740505622221521283/models/8180696119922075627 | VRoid Hub: wszystko OK, podpis niepotrzebny | 45,3 tys., 9 prymitywów | VRM 0.x, VRoid Studio 1.21 | anime, cyberpunk | średnio | Tylko 9 prymitywów: materiały scalone przy eksporcie, kurtka może dzielić materiał z resztą (cięcie po UV). Autor w VRM („ninity”) inny niż nazwa konta; do wyjaśnienia. |
| 5 | **płaszcz taktyczny** z połami, kabury udowe, glany | „Battle-ready” (Seri), Will Howard, https://hub.vroid.com/en/characters/924043246503904789/models/7551314836635189509 | VRoid Hub: modyfikacja OK, redystrybucja OK, przemoc OK, komercja osób tylko non-profit, firm NG, podpis wymagany | 56,3 tys., 22 prymitywy | VRM 0.x, VRoid Studio 2.14 | anime, szaro-czarny | łatwo | Poły mają spring bones VRoid, więc ruch pół da się przenieść. |
| 6 | **bluza z kapturem** | „Test Avatar” (Basic black hoodie), RipplyFuture, https://hub.vroid.com/en/characters/9179985646915894613/models/337749794093218266 | VRoid Hub: wszystko OK, podpis niepotrzebny | 25,2 tys., 130 prymitywów | VRM 0.x, VRoid Studio 0.11 | anime, czarna bluza | łatwo | Stary eksport (dużo prymitywów); wyciąć i scalić. |
| 7 | **płaszcz** (trencz, beż) | „Brown coat”, count_zero, https://hub.vroid.com/en/characters/7949912868212886706/models/564297674633652409 | VRoid Hub: modyfikacja OK, redystrybucja OK, przemoc OK, komercja osób non-profit, firm OK, podpis niepotrzebny | 43,7 tys., 15 prymitywów | VRM 0.x, VRoid Studio 1.7 | anime, klasyczny | łatwo | Płaszcz do kolan, preset VRoid. |
| 8 | **mundur moro** (spodnie i bluza polowa) | „chinese soldier base model”, piyachato, https://hub.vroid.com/en/characters/7015305245232781155/models/8916315981730557325 | VRoid Hub: wszystko OK; opis: „feel free to use whatever you want” | 16,4 tys., 6 prymitywów | VRM 0.x, VRoid Studio 0.14 | anime, kamuflaż cyfrowy | łatwo | Spodnie jako `cargo-tac` po zmianie tekstury na paletę Lublina. |
| 9 | **kurtka** (krótka, dżins albo skóra po przebarwieniu) | „VIE jacket”, Vie, https://hub.vroid.com/en/characters/7183666321505305711/models/3696276357636823913 | VRoid Hub: wszystko OK, podpis niepotrzebny | 29,1 tys., 13 prymitywów | VRM 0.x, VRoid Studio 1.6 | anime, casual | łatwo | Zamiennik bomberki po zmianie koloru. |
| 10 | hełm (zapas, realistyczny) | „High Cut Helmet LowPoly”, Xill, https://sketchfab.com/3d-models/e33cfd54333049ad977a9d784227d3b0 | CC BY-NC 4.0 (Sketchfab „CC Attribution-NonCommercial”) | 1,4 tys. | brak riga (niepotrzebny), glTF z Sketchfaba | realistyczny, gotowy budżet | łatwo (sztywny) | Własny model autora, bez marki. Podobny: „Military Helmet”, iptestcs, https://sketchfab.com/3d-models/d660ba7bab304bb996c636bc9a345e2c (NC, 3,7 tys., ćwiczenie XYZ School, kamuflaż). |
| 11 | kamizelka i hełm ochroniarza (zapas) | „Mall Security Guard”, travp333, https://sketchfab.com/3d-models/1f0d2aea94aa4e1082887c51b37c7b40 | CC BY-NC 4.0 | 7,0 tys. cała postać | rig humanoidalny (filtr `rigged`, typ do sprawdzenia), 3 animacje | stylizowany, kreskówkowy | średnio do trudno | Własny projekt autora. Kamizelka i hełm do wycięcia, dopasowanie w Blenderze. Pasuje do ochrony galerii handlowej. |
| 12 | trencz z kapturem, maska gazowa (zapas) | „Apocalypse: Geared Survivor [Female]”, K3NMA, https://sketchfab.com/3d-models/d1c1e02a06aa40978d9e9d27ba0c6157 | CC BY-NC 4.0 | 13,8 tys. cała postać | rig Mixamo (autor pisze o animacjach z Mixamo), FBX | półrealistyczny | trudno | Autor pisze o przebiciach w animacjach. Szkielet Mixamo i ciało innych proporcji. |

Poza tabelą, jako zapas na buty i rękawice (modele VRoid z tabeli mają już buty i rękawice): „Boots”, Xill, https://sketchfab.com/3d-models/3f244e65bff74f7e9c42655b41fee7b5 (NC, 4,6 tys., damski but); „Old boots”, kifir, https://sketchfab.com/3d-models/af0cebf5399e4770a36472e5072805e6 (NC, 4,6 tys.); „Military gloves half-finger”, deep3dstudio, https://sketchfab.com/3d-models/ff8d8e5b38d64226af0abf1f8eb8ebce (NC, 2,4 tys., skan, realistyczne). Wszystkie bez riga i w stylu realistycznym; pod anime odstają bardziej niż ubrania z VRoid.

Ready Player Me, konto oficjalne, „Full-body military male character”, https://sketchfab.com/3d-models/30a7695805fe400482d45924112c9066 (CC BY-NC-SA 4.0, 17,5 tys., rig zgodny z Mixamo, ubrania jako osobne siatki): licencja czysta, ale styl półrealistyczny i obowiązek SA na przerobionym ubraniu. Tylko jeśli VRoid nie da czegoś potrzebnego.

### Co z wyszukiwania wynika
- **VRoid Hub jest najlepszym nowym źródłem:** ubrania są już na szkielecie `J_Bip_*` i w stylu obsady, więc wycięcie prymitywów (droga A, narzędzie `garment_extract.py` ze szkicu) wystarcza bez Blendera. Warunek „改変 OK” pozwala na rozbiór na części; „再配布 OK” na udostępnienie w `public/`.
- **Sketchfab NC i NC-SA** dokłada głównie hełmy, buty, rękawice i całe postacie. Kamizelek kuloodpornych z riggiem na NC nie ma; jedyne trafienia z plate carrierem to wyciągi z cudzych gier (niżej).
- **OpenGameArt** nie dopuszcza licencji NC (lista licencji serwisu to CC0, CC-BY, CC-BY-SA, GPL, LGPL, OGA-BY), więc NC niczego tam nie zmienia.
- **itch.io:** paczek ubrań 3D z jawną licencją CC-BY-NC nie znalazłem; nie przeszukałem tego systematycznie, bo serwis nie filtruje po licencji.
- Na marginesie: na VRoid Hub konto yomox9 ma kilkanaście modeli z tagiem `cc0` i polami „wszystko OK” (stroje cywilne). Warte osobnego sprawdzenia jako źródło CC0.

### Odrzucone
- **Wyciągi z cudzych gier:** „USEC operator | Contract Wars” i cała seria xlisov74 (opis: „Contract Wars (c) AbsolutSoft. Fan extraction for non-commercial use.”), seria „Bulletstorm - Final Echo …” (Barcelo, postacie z gry), „Dead by Daylight - Glitchtrap” (OutGameRips), „CS:Source Guerilla” (VRoid Hub).
- **Fan arty marek:** hełmy Halo, Mandalorian i Star Wars, „Sci-Fi Marine Helmet” (Doom i Fallout według opisu), Batman, Supergirl, „REO Meatwagon EMT jacket/David's Jacket” (Cyberpunk 2077), na VRoid Hub „David Martinez” i „Rebecca Cat” (Cyberpunk 2077), Operator214 (Far Cry 2, Armored Core), Deka SWAT i Kamen Rider (T-T), Guts, Danganronpa, Hololive, postacie z anime.
- **Ready Player Me „Cyberpunk …”** (kilka awatarów z 2020–2021): opis odsyła do `readyplayer.me/cyberpunk`, czyli akcji z premierą Cyberpunk 2077; traktuję jak motyw marki.
- **Niejasny łańcuch licencji:** „Pants (Artemis)” (continuumreed, remiks modelu z CGTrader na licencji royalty free); seria SCP Rulebreaker (Pixeleur; świat SCP jest na CC BY-SA 3.0, którego NC nie spełnia); „Motorcycle Jacket” (ssorpeg, „Generated with AI”, źródło nieznane); „Gingermercenary” (zrobiony w kreatorze Ready Player Me przez użytkownika, warunki kreatora); „Anime Tuxedo Guy” (w potoku Daz3D).
- **VRoid Hub z BOOTH:** każdy model z powiązanym przedmiotem BOOTH („Universal Camoflage Uniform”, „army_girl”, „Full GEARモデル”, „【Free】combat uniform” i podobne). „military ranger” (IspVitamin) ma pola „wszystko OK”, ale w opisie tylko link do tego samego modelu na BOOTH, styl realistyczny i jedna siatka; bez pisemnego potwierdzenia odpada. „apocalypse dude” (jin): autor w metadanych VRM („OBJ121”) inny niż konto, a to samo konto wrzuca modele NFT i „paid”; odpada.

Propozycja importu trzech ubrań z VRoid Hub (15.11) odpadła 22.12: hełm i kamizelkę budujemy własnymi skryptami Blendera, więc nikt nie musi pobierać plików z konta pixiv.

## Decyzje użytkownika (15.11)
1. Docelowa droga to A: osobne ubrania jako skinned meshe na szkielecie VRoid `J_Bip_*`. B (powłoki) zostaje dla G-870 i drobnych rzeczy.
2. Ubrań z VRoid Studio na razie nie robimy. Zaczynamy od ubrań wyciętych z próbek VRoid CC0. Pliki z VRoid Studio dojdą później bez zmian w kodzie.
3. Blender w `tools`, uruchamiany bez okna, do dopasowania ubrań spoza VRoid i przeniesienia wag przy imporcie.
4. Szczegóły, zatwierdzone 22.12: tekstury 512 px jak w VRoid tylko tam, gdzie ubranie pochodzi z próbki; hełm chowa włosy; kolejność kamizelka, hełm, kurtka; z Quaterniusa tylko darmowa część; BOOTH zamknięty.
5. Licencje NC i NC-SA dopuszczone (ADR-0063, zmiana 15.11): źródła ubrań poszerzają się o CC-BY-NC(-SA) ze Sketchfaba i OpenGameArt oraz modele VRoid Hub z warunkami zezwalającymi na redystrybucję niekomercyjną. Kolejny research źródeł uwzględnia te licencje.

## Decyzje pod nieobecność użytkownika (16.11 noc, opcje rekomendowane)
- Etap 1 (kurtka Kimi jako `jacket-techwear` w przebraniu Hebi): kurtka rozpięta, więc znika tylko przykryta część góry; przód między połami zostaje.
- Kurtka na wszystkich postaciach z `hebi_jacket` (Seki i gangerzy Hebi), koszt +3 wywołania i +1 siatka na postać, w budżecie.
- Modele VRoid Hub z polem komercji „OK” i tak na liście NC (`VRoid-Hub-NC`), do czasu decyzji o komercjalizacji.
- Battle-ready: autor w metadanych MageKing17, na stronie Will Howard; przed użyciem wyjaśnić. Plik bez tytułu (145305444370359863.vrm) czeka na stronę źródłową od użytkownika.

## Konsekwencje
- Zmiana kontraktu przebrań w `core` (Architekt) i nowy katalog assetów z manifestem; symulacja, zapis i złote hashe bez zmian (wygląd to pole widoku).
- Postać w przebraniu kosztuje jedną siatkę więcej (2–3 wywołania), w zapasie budżetu `models`; pomiar w każdym etapie.
- Każde ubranie z zewnątrz przechodzi ścieżkę licencji z ADR-0063 (README, `sources.json` z sha256, „Autorzy”, test `credits.test.ts`).
- Migawka NPR nie widzi modeli (`models=off`), więc wygląd ubrań sprawdzają zrzuty w PR-ach i testy przebijania.

## Dopisek 20.11: bez płaszczy
Decyzja użytkownika z 20.11 (`docs/decyzje.md`): w grze nie ma płaszczy. Płaszcz Tessen i płaszcz taktyczny z tabeli kandydatów odpadają; kurtka Hebi (`jacket-techwear.glb`) kończy się na biodrach (przepis `hem` w `garment_extract.py`). Nowe ubrania z ekwipunku kończą się najniżej 15 cm pod kością bioder.

## Dopisek 24.12: płaszcze mogą wrócić
Użytkownik: „Wydaje mi się, że z nowymi modelami i fizyką płaszcze mogą wrócić”. Zakaz z 20.11 przestaje obowiązywać dla ubrań z generatora (ADR-0132), które mają ruchome poły z etapu E3f. Płaszcze z tabeli kandydatów wyżej nadal odpadają: mają stałe wagi.
