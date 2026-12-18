# ADR-0131: Przezroczyste szyby samochodów

Status: Proponowany (18.12, prośba użytkownika „dorobić przezroczyste szyby samochodów”; szkic do decyzji, pytania na końcu). Właściciel: Rendering / NPR (`packages/engine/src/{renderer,npr}`) i narzędzia modeli aut (`tools/city_vehicle_*.py`). Dotyczy ADR-0058 (pojazdy z paczek, zbliżenia `-hi`, kabiny), ADR-0071 (szklane pawilony metra, decyzja 24.11), ADR-0097 (prowadzenie aut, kierowcy), ADR-0116 (radiowóz Tessenu), ADR-0050 (flota jako jedna siatka), ADR-0001 (Babylon tylko przez `babylon.ts`). Bez zmian w `core`, `sim`, zapisie i złotym hashu.

## Wzorzec
- **Szkło jako warstwa przezroczysta w osobnym przebiegu po bryłach nieprzezroczystych** (forward pass dla transparentów po przebiegu nieprzezroczystym; Akenine-Möller i in., „Real-Time Rendering”, 4. wyd., rozdz. 5.5). Tak rysuje szyby aut m.in. GTA V (szyby w przebiegu forward po oświetleniu odroczonym, analiza A. Courrègesa „GTA V Graphics Study”, 2015) i silniki z materiałem „translucent” (Unreal, Unity). W repo ten sam wzorzec mają szyby pawilonów metra (ADR-0071, „Szklane pawilony”).
- **Odbicie Fresnela w przybliżeniu Schlicka** (1994): szkło prawie przezroczyste na wprost, lustro pod kątem.
- **Dyskretny LOD z uproszczeniem materiału** (Luebke i in., „Level of Detail for 3D Graphics”, 2002): przezroczyste szkło ma tylko najwyższy poziom (zbliżenie z kabiną), niższe zostają z szybą nieprzezroczystą.
- **Różnice wobec wzorca:** szkło wszystkich aut puli jest jedną podsiatką (jedno wywołanie rysowania na pulę), bez sortowania aut między sobą. Pozwala na to odrzucanie tylnych ścian: z zewnątrz widać tylko szyby zwrócone do kamery, więc na piksel przypada najwyżej jedna warstwa szkła danego auta, a mała nieprzezroczystość (alfa premultiplikowana) czyni błąd kolejności między autami niewidocznym. W pawilonach szkło jest addytywne; tu musi też przyciemniać wnętrze, więc mieszanie jest premultiplikowane, nie addytywne.

## Kontekst: stan szyb dziś (18.12)
| Pojazd (wygląd, bryły) | Wersje | Jak wygląda szyba | Wnętrze |
|---|---|---|---|
| Kozioł GT `veh-koziol` (sedan i hatchback z Porsche po połowie, van, dostawczy, taksówka; `vehicle-variants.ts:54-70`) | blisko ok. 4 tys. tr., `-lite` 350, `-far` 100, zbliżenie `veh-koziol-hi` 12 tys. w `vehicle-props.glb` | rola `glass-dark` z reguły wysokości nad linią pasa (`tools/city_vehicles.py:74`, `:168-172`, `city_vehicle_roles.py:60-75`); w zbliżeniu komórka skóry przyciemniona `GLASS = 0.55` (`city_vehicle_skin.py:21-22`); nieprzezroczysta | kabina ze źródła, otwarta: z oka kierowcy 34–39 z 48 promieni wychodzi z kabiny, czarna płyta przy słupku A (G-1104, G-1106, `docs/glitches.md:2587`, `:2601`, „czeka na źródło”) |
| Porsche 930 `veh-porsche` (sedan, hatchback) | blisko, `-lite`, `-far`, zbliżenie `veh-porsche-hi.glb` (ok. 12 tys.) | materiał źródła `glass` → rola `glass-dark`, komórka skóry `((0, 768, 256, 256), 'lit', 0.55)` (`city_vehicle_look_table.py:135`, `:155`); nieprzezroczysta | kabina budowana w narzędziu (`city_vehicle_cabin.py`, `PORSCHE_CABIN`): fotele przód i tył, deska, zegary, kierownica, ekran nawigacji, wyłożone drzwi, listwy słupka A (ADR-0058 „Słupek A z fotela”, „Kozioł GT i drzwi … 6.12”) |
| Datsun 240K `veh-datsun` (bryła `datsun`) | jak Porsche, `veh-datsun-hi.glb` | `glass` → `glass-dark`, komórka `((320, 256, 64, 64), 'lit', 0.55)` (`city_vehicle_look_table.py:203`, `:240`); nieprzezroczysta | kabina z narzędzia (`DATSUN_CABIN`), jak Porsche |
| Radiowóz Tessenu `veh-tessen` (Merc Hovercar, `tessen-hover`, ADR-0116) | blisko, `-lite`, `-far`, `veh-tessen-hi.glb` | regiony `glass` skóry źródła z **namalowaną kabiną na szybie** (`city_vehicle_hover_table.py:44-55`); nieprzezroczysta | kabina z narzędzia (`CABIN`, `:126-135`, `city_vehicle_hover.py:262-268`), dwa fotele i półka; załoga powstaje dopiero przy wysiadaniu (`sim/src/world/police-crew.ts:89`), w jadącym radiowozie nikogo nie ma |
| Hovercar cywilny `veh-cyber` (`cyber-hover`) | blisko, `-lite`, `-far`, **bez zbliżenia** (`tools/city_vehicle_cyber.py:1-4`) | nieprzezroczysta z palety | brak geometrii kabiny w wersji bliskiej |
| Trolejbus `veh-trolleybus` (РоАЗ-5236) | blisko 2 tys., `-lite`, `-far`, bez zbliżenia | szyby `glass-blue` między czarnymi słupkami z układu `spans` (`city_vehicle_livery.py:57-69`); wnętrze źródła `Roaz5236_Interior` pominięte w wypieku (`:34-36`) | brak |
| Trolejbus proceduralny (bez pliku) i każda wersja daleka | – | prostopadłościany `glass-dark` i `glass-blue` (`vehicle-models.ts:200-201`, `:222`; `tools/city_vehicles.py:217`) | brak |

- **Rysowanie.** Flota (jadące i zaparkowane, `vehicle-views.ts:40-41`) to jedna siatka na flotę z jednym materiałem kitu (`vehicle-fleet.ts:405-408`); zbliżenia to pula na wygląd z materiałem skóry (`vehicle-fleet-looks.ts:82`, `vehicle-closeups.ts:119-142`). Szyba jest więc trójkątami tej samej siatki i tego samego materiału co lakier: próbka palety `glass-dark` #121a24 albo `glass-blue` #1d3346 typu `lit` (`tools/city_kit_palette.py:18-19`, `city-kit.ts:109`) lub przyciemniona komórka skóry. Osobnego materiału ani przezroczystości nie ma.
- **Zbliżenia** (`VEHICLE_LOD`, `vehicle-fleet.ts:36-40`): `high` 12 zaparkowanych do 45 m i 2 jadące (pierwsze to auto gracza), `medium` 8 do 35 m i 1 jadące, `low` (telefon z jakością Low) żadnych. Wersje bliska, telefoniczna i daleka nie mają kabiny: za przezroczystą szybą byłaby pusta skorupa.
- **Kierowcy.** Auta ruchu jeżdżą bez postaci w środku; kierowca powstaje dopiero przy porwaniu (`sim/src/world/vehicle/ejected-driver.ts`, model z puli niskich kierowców 1,59 m, decyzja 3.12). Za kierownicą widać tylko bohaterkę (`camera-rig.ts:427-430`).
- **Widok z auta.** W grze za kierownicą jest zawsze kamera pościgu 6,2 m za autem i 2,3 m nad nim (`camera-rig.ts:336-338`, `car-chase.ts:16-18`): gracz patrzy na tylną szybę własnego auta, dziś czarną. Widok z fotela istnieje tylko w zrzutach (`e2e/vehicle-shots.spec.ts`) i w backlogu („Kamera z wnętrza auta”, `docs/backlog.md:71`). Od środka szyby są „przezroczyste” już dziś: mają ściany tylko na zewnątrz, a renderer odrzuca tylne ściany (sonda `seesFace`, `packages/engine/test/vehicle-probes.ts:31-35`, `windowHits` `:113-127`), więc z fotela widać ulicę bez odcienia i odbić.
- **NPR.** Kontur to przebieg `line-art.ts` z głębi i normalnych G-bufora; transparenty do G-bufora nie wchodzą (`babylon-renderer.ts:241`, `renderTransparentMeshes = false`). Szkło bez zapisu głębi nie zasłoni więc konturów wnętrza, a krawędź otworu okna dostanie kontur ze skoku głębi między ramą a kabiną.
- **Gotowe wzorce w repo.** Szkło pawilonów: tafla addytywna, obie strony, Fresnel `0,035 + 0,22·(1 − cos)²` i smuga nieba, bez zapisu głębi (`mapcity/map-signs.ts:93-98`, `:429-430`), na telefonie szyba nieprzezroczysta (`metro/pavilion-signs.ts:80-81`, decyzja 24.11). Fałszywe wnętrze w shaderze: `facadeGlass` (`npr/toon-city.ts:109`) i `shopGlass` (`npr/toon-shader.ts:242-251`). Przezroczystość rastrem: `npr/body-dither.ts`.

## Decyzja
1. **Przezroczyste szkło tylko w zbliżeniach z pełną kabiną.** Szyby zbliżenia są osobną podsiatką (`SubMesh`) tej samej siatki puli z drugim materiałem (`MultiMaterial`), na tych samych wierzchołkach: drzwi z szybą otwierają się jak dziś, a wpasowanie w bryłę i `foldVertices` się nie zmieniają. Wersje bliska, `-lite` i daleka zostają z szybą nieprzezroczystą. Wygląd dostaje flagę `clearGlass` w `VEHICLE_VARIANTS` dopiero wtedy, gdy przechodzi sondę kabiny z pkt 5; na start Porsche, Datsun i radiowóz Tessenu.
2. **Zakres szyb w pliku.** Narzędzie wypieku zapisuje szyby zbliżenia jako własny zakres indeksów (`glass: [first, count]`, jak dziś `door`), z roli `glass-dark` po upraszczaniu; parser kitu daje `KitModel.glass`, a `toTemplate` niesie go do `VehicleTemplate`. Szablony bez zakresu rysują się jak dziś. Pliki zbliżeń wypiekane od nowa deterministycznie (te same bajty z dwóch przebiegów).
3. **Materiał `vehicle-glass`** (jeden na scenę, `renderer/vehicle-glass.ts`): wzór pawilonów z przyciemnieniem. Alfa premultiplikowana (`ALPHA_PREMULTIPLIED`), bez zapisu głębi, z testem głębi; kolor to odcień szkła (chłodna szarość) razy `a = 0,25 + 0,6·(1 − cos)²` z odbiciem nieba z uniformów sceny (pora dnia, mgła jak w materiale kitu) i jedną smugą. Na odległości od 60% do 100% `highReach` alfa rośnie do 1, a kolor do koloru szyby wersji bliskiej, więc zamiana zbliżenia na wersję bliską nie skacze. Szkło nie rzuca cienia (domyślne `transparencyShadow = false`, potwierdzone testem), nie idzie do G-bufora, sondy mokrego odbicia ani warstwy poświaty. Odcień skóry Merca z namalowaną kabiną przestaje być widoczny, bo materiał szkła nie czyta tekstury.
4. **Kto ma przezroczyste szyby.** Zaparkowane zbliżenia i auto gracza (jadące miejsce 0). Pozostałe jadące zbliżenia (auto ruchu, radiowóz w akcji) dostają do czasu kierowców (pytanie 2) szkło z alfą 0,85, czyli przyciemniane prawie do dzisiejszej czerni, żeby nie jeździły puste. Auto porwane przechodzi na miejsce gracza i jego szyby jaśnieją razem z wyciągnięciem kierowcy.
5. **Wnętrze.** Kabina zbliżenia jest jedynym wnętrzem; nie dokładamy foteli ani pasażerów do wersji bliskich. Bramka wyglądu: sonda `throughGlass` (`vehicle-probes.ts`): promienie z 8 punktów wokół auta (4 m, oczy 1,2–1,7 m) przez środki trójkątów szyb muszą trafić ścianę kabiny zwróconą do nich albo wyjść przez inną szybę na ulicę; trafienie w nic wewnątrz obrysu nadwozia (odrzucona ściana lakieru od środka, dziura w kabinie) to znalezisko. Kozioł GT jej dziś nie przejdzie (G-1106), więc zostaje z szybą nieprzezroczystą do czasu odpowiedzi na pytanie 1.
6. **Telefon.** Jakość `low` nie ma zbliżeń, więc nie ma też szkła: koszt zero, jak przy pawilonach (decyzja 24.11). `medium` ma zbliżenia i szkło.
7. **Kontur.** Etap 2 zostawia kontur wnętrza przez szybę w pełnej sile (zero kosztu, jak w pawilonach); przygaszenie konturu za szybą tylko po odpowiedzi na pytanie 3.

### Porównanie z alternatywami
- **B. Szkło rastrem w przebiegu nieprzezroczystym** (screen-door, Mulder i in. 1998; zaniki postaci w wielu grach, u nas `body-dither.ts`). Zero wywołań rysowania i sortowania, ale dziury rastra trafiają do głębi G-bufora i przebieg konturu rysuje je jako szum tuszu; bez TAA raster widać z bliska, a przyciemnienia wnętrza nie da się zrobić. Odrzucone.
- **C. Fałszywe wnętrze w shaderze szyby** (interior mapping, van Dongen 2008; okna budynków w Marvel's Spider-Man; u nas `facadeGlass`, `shopGlass` i namalowana kabina Merca). Zero kosztu i działa też na wersjach bliskich i telefonie, ale nie pokaże bohaterki za kierownicą ani ulicy za autem, a paralaksa płaskiej kabiny z 3 m się rozjeżdża. Odrzucone jako główne; może wrócić dla wersji bliskich (poza tym ADR).
- **D. Przezroczystość niezależna od kolejności** (Weighted Blended OIT, McGuire i Bavoil 2013). Poprawna przy wielu warstwach, ale wymaga dwóch dodatkowych celów renderowania i przebiegu złożenia na całą klatkę, a odrzucanie tylnych ścian daje nam i tak jedną warstwę na auto. Odrzucone.

## Etapy (każdy osobny PR, z testem i zrzutami przed i po)
0. **Pomiar bez zmian w grze:** sonda `throughGlass` w testach silnika dla każdego zbliżenia na każdej bryle, lista wyglądów gotowych i znalezisk; zrzuty `vehicle-shots` przed (3/4 przód i tył, dzień i noc, kamera pościgu z bohaterką za kierownicą). Test: sonda pada na Koźle GT (G-1106), przechodzi na Porsche, Datsunie i radiowozie.
1. **Narzędzia:** zakres `glass` w plikach zbliżeń (Porsche, Datsun, Tessen, Kozioł w `vehicle-props.glb`), parser i `VehicleTemplate.glass`. Obraz bez zmian. Testy: samotest narzędzia (zakres obejmuje wszystkie trójkąty roli `glass-dark` i nic poza nią, te same bajty z dwóch wypieków), test silnika (zakres w szablonie po wpasowaniu w bryłę, drzwi z szybą w zakresie drzwi).
2. **Silnik:** `vehicle-glass.ts`, eksport `MultiMaterial` i `SubMesh` w `babylon.ts`, podsiatki w `CloseUpPool.layout` (odbudowa po każdym `setIndices`), zanik z odległością, reguła z pkt 4, `clearGlass` dla Porsche, Datsuna i radiowozu. Testy bez przeglądarki: podsiatki dzielą indeksy bez reszty, materiał szkła z alfą i bez zapisu głębi, `low` bez podsiatki szkła, jadące auto ruchu z alfą 0,85. Zrzuty po, obejrzane; pomiar `npr-perf` w scenach z autami (P-1, P-2, Krakowskie Przedmieście).
3. **Kozioł GT** według odpowiedzi na pytanie 1.
4. **Kierowcy w jadących autach** według odpowiedzi na pytanie 2.

## Test przyjęcia
- Sonda `throughGlass` bez znalezisk dla każdego wyglądu z `clearGlass` na każdej bryle, która go nosi; skan glitchy dostaje rodzaj `vehicle-glass-hole` z bazą znanych miejsc Kozła.
- Zrzuty `e2e/vehicle-shots.spec.ts` przed i po: wnętrze widać przez boczne i tylne szyby z bliska, pod kątem dominuje odbicie, w 40–45 m szyba ciemnieje do wersji bliskiej bez skoku; z fotela bez zmian. Migawka referencyjna `npr-perf` (wnętrze Neon Koi) nie ma aut, więc się nie zmienia; jeśli się zmieni, nowa migawka obejrzana przed commitem.
- `phone-low` w `tools/perf-budgets.json` bez zmiany wywołań i trójkątów.
- Złoty hash i `SAVE_SCHEMA_VERSION` bez zmian (tylko renderer i narzędzia).

## Wpływ na wydajność
- Wywołania rysowania: +1 na pulę zbliżeń w kadrze z wyglądem `clearGlass`, czyli najwyżej +2 na klatkę (flota jadąca i zaparkowana noszą po jednym wyglądzie naraz, `chooseLook`). G-bufor, mapy cieni, sonda odbić i poświata bez zmian.
- Trójkąty: zero nowych (szyby przechodzą z podsiatki lakieru do podsiatki szkła). Wypełnienie: szyby to mała część ekranu poza ujęciem z bliska.
- Telefon `low`: zero. `medium`: +2 wywołania jak `high`.
- Jeśli sceny z autami nie mają zapasu w `tools/perf-budgets.json`, PR etapu 2 pokazuje pomiar przed i po, a podniesienie budżetu o 2 w tych scenach jest decyzją w PR, nie po cichu.

## Ryzyka
- **Kabiny z dziurami** stają się widoczne z ulicy: bramka z pkt 5 i flaga per wygląd.
- **Puste auta w ruchu**: reguła z pkt 4 do czasu kierowców.
- **Kolejność z innymi transparentami** (szyldy i szkło pawilonów addytywne, dym z auta `car-smoke.ts`, deszcz): Babylon sortuje podsiatki po środku sfery granicznej, a pula ma jedną dużą sferę. Szyld za autem narysowany po szybie wyjdzie o kilkanaście procent jaśniejszy. Do oceny na zrzutach nocą; środek zaradczy to `alphaIndex` szkła.
- **Pop przy przejściu zbliżenia na wersję bliską** poza zasięgiem zaniku (13. najbliższe auto traci miejsce w puli w 20 m): do oceny na zrzutach; mitygacja to histereza puli, nie nowy poziom LOD.
- **Kontur wnętrza za mocny przez szybę**: pytanie 3.
- **`setIndices` kasuje podsiatki** w Babylonie: test z pkt 2 łapie brak odbudowy.
- **Poświata**: siatka floty jest w `addIncludedOnlyMesh`; podsiatka szkła w warstwie poświaty może zasłaniać lampy za szybą. Do sprawdzenia testem i zrzutem nocą.

## Konsekwencje
- Przygotowuje dwa wpisy backlogu: „Kamera z wnętrza auta” (`docs/backlog.md:71`, szkło od środka może dostać słabe odbicie) i wybite szyby (`:217`, podsiatka szkła daje miejsce na pękniętą albo brakującą szybę).
- Kabina zbliżenia staje się częścią wyglądu z zewnątrz: każda zmiana kabiny przechodzi sondę `throughGlass`.

## Pytania do użytkownika
1. **Które pojazdy w pierwszej kolejności?**
   - A (rekomendacja): Porsche, Datsun i radiowóz Tessenu od razu; Kozioł GT po naprawie kabiny (G-1104, G-1106) kabiną budowaną narzędziem jak w Porsche, dopisaną do obecnego zbliżenia bez źródła; trolejbus i hovercar cywilny zostają z ciemną szybą.
   - B: wszystkie zbliżenia od razu, Kozioł z obecną kabiną (z bliska widać jej dziury i czarną płytę).
   - C: jak A, a do tego trolejbus z wnętrzem ze źródła (`Roaz5236_Interior`: fotele, poręcze) w wersji bliskiej; osobny etap z budżetem trójkątów i telefonem.
2. **Kierowcy w jadących autach** (dziś nikt nie siedzi w autach ruchu ani w radiowozie):
   - A (rekomendacja na etapy 0–2): jadące auta ruchu i radiowozy z szybą mocno przyciemnianą (alfa 0,85), przezroczyste tylko zaparkowane i auto gracza.
   - B (rekomendacja jako etap 4): kierowca-manekin w pozie z klipu „Driving”, model z puli niskich kierowców (1,59 m, ten sam co przy porwaniu), wypieczony do zbliżenia jadącego auta: bez animacji i bez nowych wywołań rysowania; znika, gdy auto zostaje porwane. Radiowóz dostaje dwóch strażników Tessenu.
   - C: pełne postacie z tłumu ze szkieletem w każdym jadącym zbliżeniu: ruch rąk, ale wywołania rysowania na postać i koszt animacji.
3. **Kontur wnętrza przez szybę:**
   - A (rekomendacja): pełny tusz jak za szkłem pawilonów, zero kosztu, ocena na zrzutach.
   - B: tusz przygaszony za szybą (maska szyb w G-buforze): dodatkowy cel albo kanał i przebieg szkła do maski.
4. **Jak mocno przyciemnione?**
   - A (rekomendacja): lekko, jak w seryjnym aucie (ok. 25% na wprost), pod kątem lustro nieba.
   - B: przód jasny, tylne szyby mocno przyciemniane (ok. 65%, „privacy glass”), jak w wielu współczesnych autach; z kamery pościgu bohaterka mniej widoczna.
   - C: prawie czyste (ok. 10%), tylko odbicie pod kątem.
