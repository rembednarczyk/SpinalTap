# Paczki zależnych glitchy (22.12)

Podział 643 otwartych glitchy (bez importu mapy: 234) według zasady użytkownika z 22.12: wspólna przyczyna, te same pliki albo jedna poprawka zmienia test przyjęcia drugiej. Siedmiu czytelników, jeden sprawdzający; tylko odczyt kodu, nic nie uruchomiono. Przed zleceniem sprawdź numery w rejestrze i otwarte gałęzie. Kolejność od najważniejszej.

## 1. Strażnik bez wyjścia ze stanu
- Glitche: G-1889, G-1890, G-1895 · S3 · koszt mały · packages/sim (systems/ai)
- Zależność: Jeden stan śledzenia: track() w ganger-perception.ts nie puszcza tropu, dopóki jest ai.victim, a gałąź z lastKnown kończy się dopiero po dojściu (LEAD_ARRIVE), bez limitu czasu. tend() w body-watch-system.ts oddaje trop znalazcy zwłok, gdy lastKnown jest puste, więc sam limit z G-1890 bez G-1895 zapętli strażnika. street.ts:57 isEngaged liczy victim bez sprawdzenia, czy żyje, a failContract w domain-ops.ts go nie czyści.
- Dla gracza: Strażnicy wracają na posterunek, a pościg i walka na ulicy kończą się, zamiast trwać bez powodu.
- Czeka na: nic
- Pliki: packages/sim/src/systems/ai/ganger-perception.ts, packages/sim/src/systems/body-watch-system.ts, packages/sim/src/world/street.ts, packages/sim/src/world/domain-ops.ts

## 2. Zwłoki: poza śmierci, ściany, stopy, broń, wysokość
- Glitche: G-1169, G-1152, G-1153, G-481, G-1301 · S3 · koszt duży · packages/engine
- Zależność: character-views.ts: spawn() martwego układa ciało przez settleKnockout i layBody, setAppearance (445) woła letGo i dropped.lay, a move() wychodzi wcześniej, gdy deaths.holds, więc ciało zabite w powietrzu zostaje na wysokości śmierci. layBody (body-lay.ts) szuka ściany tylko dla nieprzytomnych, a broń układa dropped-weapons.ts od pozycji tego samego ciała. Kolejność: 1169, 1152, 1153, 481, 1301. Połączone z dwóch obszarów silnika.
- Dla gracza: Ciała leżą na ziemi i poza ścianami, w tej samej pozie po wczytaniu, z bronią obok.
- Czeka na: nic
- Pliki: packages/engine/src/renderer/character-views.ts, packages/engine/src/renderer/body-lay.ts, packages/engine/src/renderer/clips/death-clips.ts, packages/engine/src/renderer/character-deaths.ts, packages/engine/src/renderer/dropped-weapons.ts, packages/engine/src/renderer/loadout.ts

## 3. Załoga radiowozu: kto siedzi w środku
- Glitche: G-1391, G-1893, G-1896, G-1868, G-1294, G-1892, G-1295 · S3 · koszt duży · packages/sim (migracja w packages/persistence)
- Zależność: Puste u.crew znaczy dwie rzeczy naraz: nikt nie wysiadł albo nikogo nie ma. crewIn w police-crew.ts przebudowuje listę i przesuwa indeksy (goalOf i doorSpot zależą od i), crewOut zawsze wystawia pełną załogę, a crewedUnits (police-sight.ts:37-41), police-shots.ts:43 i window-gunner.ts:95 czytają pustą listę jako pełną obsadę. Kolejność: najpierw stan załogi (1391, 1893, 1896, 1868), potem 1294, 1892, 1295.
- Dla gracza: Zabici policjanci nie wracają do radiowozu ani nie strzelają z pustego auta, także po wczytaniu.
- Czeka na: scalenie fix/g1873-zapis-policja (ten sam zapis policji)
- Pliki: packages/sim/src/world/police-crew.ts, packages/sim/src/world/police-sight.ts, packages/sim/src/world/police-shots.ts, packages/sim/src/world/window-gunner.ts, packages/sim/src/world/police-save.ts, packages/persistence/src/migrations.ts

## 4. Zapis podnosi się po błędzie bazy
- Glitche: G-1878, G-1881 · S3 · koszt mały · packages/persistence (test w packages/app)
- Zależność: indexed-db-store.ts trzyma w this.db ??= openDB(...) także odrzuconą obietnicę, a flush w autosave-controller.ts czyści pending i przesuwa sinceTick przed wynikiem. Ponowienie z G-1881 trafi w tę samą odrzuconą obietnicę, więc jego test przejdzie dopiero po G-1878.
- Dla gracza: Po chwilowym błędzie bazy autozapis działa dalej i postęp nie przepada.
- Czeka na: scalenie fix/g1873-zapis-policja (ponowienie zapisu przy ukryciu karty, czyli część G-1881, już tam jest)
- Pliki: packages/persistence/src/indexed-db-store.ts, packages/app/src/autosave-controller.ts

## 5. Schody: jasny granit i policzki
- Glitche: G-850, G-847 · S3 · koszt średni · packages/engine
- Zależność: Obie zmieniają budowę schodów w steps-plan.ts: G-850 kolory TREAD i RISER ze STEP_LOOK (toon-city.ts, #77736c i #4f4b46), G-847 brakujące boki (dziś są tylko stopnie, podstopnice i krawężniki końców). Obie ruszają ten sam wzorzec w map-ground-golden.test.ts.
- Dla gracza: Zgłoszenie użytkownika z 15.11: schody w całym mieście przestają być ciemne i puste z boku.
- Czeka na: nic; nowa migawka NPR do obejrzenia
- Pliki: packages/engine/src/renderer/mapcity/steps-plan.ts, packages/engine/src/npr/toon-city.ts, packages/engine/test/map-ground-golden.test.ts

## 6. Kierowca radiowozu: przeszkody na pasie
- Glitche: G-1805, G-1802, G-1803 · S3 · koszt średni · packages/sim
- Zależność: gapAhead w police-driver.ts (204-229, linia 223) odejmuje pół długości albo szerokości przeszkody według tego, czy ma yaw. goRound (381) liczy held z tego samego gapAhead i omija tylko obiekty z polem pass, które obstacles() w police-call-system.ts:226-248 daje wyłącznie zaparkowanym jednostkom i ciałom. Trzech agentów zmieniałoby te same dwie funkcje.
- Dla gracza: Radiowozy dojeżdżają na wezwanie, zamiast stać za przeszkodą albo w nią wjeżdżać.
- Czeka na: nic; G-1692 i G-1652 (pierwszeństwo między jednostkami) to drugie zlecenie po ADR-0133 P4
- Pliki: packages/sim/src/world/police-driver.ts, packages/sim/src/systems/police-call-system.ts

## 7. Breach na padzie i liczby w języku gracza
- Glitche: G-1953, G-1884, G-1962 · S3 · koszt mały · packages/ui (toasty w packages/app)
- Zależność: breach-panel.tsx:67 nie ma nawigacji padem ani klawisza wstecz (G-1953), a linia 74 w tym samym JSX pisze left.toFixed(1) z kropką (G-1884). G-1962 to ta sama poprawka przez formatNumber w reszcie HUD i w toastach.
- Dla gracza: Włamanie da się rozegrać padem, a liczby są zapisane po polsku.
- Czeka na: nic
- Pliki: packages/ui/src/breach-panel.tsx, packages/ui/src/hud.tsx, packages/ui/src/minimap.tsx, packages/ui/src/body-hud.tsx, packages/ui/src/ability-widget.tsx, packages/app/src/presenters/trade.ts, packages/app/src/loot-view.ts

## 8. Niska osłona bez skoku
- Glitche: G-1387, G-1388 · S3 · koszt mały · packages/engine
- Zależność: Jeden automat w clips/cover-clips.ts: stepState przy zawróceniu ustawia [s.out, s.t] = [out, 0], a stepCover bez osłony kasuje stan, gdy !s.out. W obu miejscach faza zaczyna się od nowa, więc poza przeskakuje.
- Dla gracza: Wychylanie i chowanie się za niską osłoną jest płynne.
- Czeka na: nic
- Pliki: packages/engine/src/renderer/clips/cover-clips.ts

## 9. Modele po zerwanym pobraniu
- Glitche: G-1940, G-576, G-591 · S3 · koszt mały · packages/engine
- Zależność: character-models.ts: donorsOf trzyma w this.donors także odrzuconą obietnicę i retry pyta o nią ponownie, a dress gubi utworzony już model, gdy Promise.all odrzuca. Limit pamięci i ponowienie dotyczą tych samych funkcji.
- Dla gracza: Po chwilowym braku sieci postacie dostają modele bez przeładowania strony.
- Czeka na: nic
- Pliki: packages/engine/src/renderer/character-models.ts, packages/engine/src/renderer/model-memory.ts

## 10. Auta gracza jako bryły
- Glitche: G-1088, G-1085, G-1086 · S3 · koszt średni · packages/sim
- Zależność: Wspólne jest miejsce przy drzwiach i droga do nich. roomFor (vehicle-system.ts:238) sprawdza bryły i encje vehicle, nie car; wayRound w door-approach.ts zna tylko pudło własnego auta; movement-system.ts nie pyta o car, a collideBodies (world-car.ts:326) pomija bohaterkę. Sprostowanie: w G-1085 i G-1086 sąsiadem jest auto zaparkowane, w G-1088 encja car.
- Dla gracza: Bohaterka nie przechodzi przez auta ani nie wysiada w sąsiednie.
- Czeka na: scalenie fix/g1933-wsiadanie (te same pliki)
- Pliki: packages/sim/src/systems/vehicle-system.ts, packages/sim/src/systems/movement-system.ts, packages/sim/src/world/vehicle/door-approach.ts, packages/sim/src/world/vehicle/world-car.ts

## 11. Pauza i zegar klatki
- Glitche: G-1941, G-1747, G-1439 · S3 · koszt średni · packages/app i packages/engine
- Zależność: Jedno wywołanie renderer.frame(dt, figures) w main.tsx (ok. 275): FixedStepLoop.render w pauzie dalej podaje zmienną alpha (G-1941), rysuje pełny świat (G-1747), a kamera, metro, miasto i efekty dostają dt klatek mimo simClock (G-1439). Pominięcie rysowania w pauzie zmienia też test drżenia z G-1941.
- Dla gracza: Za menu pauzy obraz stoi, kroki cichną, a słabszy telefon odpoczywa.
- Czeka na: scalenie refactor/h8-efekty-gry, H10 i fix/g1875-stan-po-wczytaniu
- Pliki: packages/app/src/main.tsx, packages/app/src/session-loop.ts, packages/sim/src/loop/fixed-step-loop.ts, packages/engine/src/renderer/babylon-renderer.ts

## 12. Ruch omija auto zostawione na pasie
- Glitche: G-1142, G-1160 · S3 · koszt średni · packages/sim
- Zależność: roomBeforePlayerCars (traffic-player-cars.ts:22) traktuje każde auto z fizyką jak pojazd jadący przed nim (safeSpeed) i nie zna wymijania, więc kolumna stoi za nim bez końca. Wraki idą tą samą drogą.
- Dla gracza: Porzucone auto albo wrak nie korkuje ulicy na stałe.
- Czeka na: scalenie feat/adr0133-p2b2 (headway, player-cars, wrecks)
- Pliki: packages/sim/src/world/traffic-player-cars.ts, packages/sim/src/world/traffic-wrecks.ts, packages/sim/src/systems/traffic-system.ts

## 13. Rastry pościgu w budżecie
- Glitche: G-688, G-645, G-950, G-927 · S3 · koszt duży · packages/sim (systems/ai)
- Zależność: chaseDetour (chase-detour.ts) bez wpisu w pamięci albo z innym kluczem floor|reach liczy całe fieldFor w jednym kroku. Kolejne nowe klucze mnożą ten sam koszt, więc budżet trzeba ustawić raz dla wszystkich.
- Dla gracza: Gra nie przycina się, gdy kilku wrogów rusza w pościg.
- Czeka na: nic
- Pliki: packages/sim/src/systems/ai/chase-detour.ts, packages/sim/src/systems/ai/chase-plan.ts, packages/sim/src/systems/ai/nav-field.ts

## 14. Budynki za niskie wobec NMPT
- Glitche: G-1561, G-1548, G-1562, G-1563 · S3 · koszt średni · tools/osm-import
- Zależność: Wspólne źródło wysokości: tabela SURFACE_TOPS w corrections-surface.ts i jedna baza height-under-nmpt.txt (28 wpisów, w tym te z G-1561, G-1562, G-1563). Każda poprawka zmienia tę samą tabelę, bazę i kafle.
- Dla gracza: Sylwetki budynków w mieście mają właściwą wysokość.
- Czeka na: zgodność z G-630 (ten sam obrys w55897083), ponowny import i zgoda kuratora
- Pliki: tools/osm-import/src/corrections-surface.ts, tools/glitch-scan (baza height-under-nmpt.txt), packages/sim/src/content/lublin (kafle mapy)

## 15. Siedzenie na stołku
- Glitche: G-1125, G-1193 · S3 · koszt mały · packages/engine
- Zależność: activity-props.ts update skaluje stołek box(1,1,1) od rig.legL.position.y, a plantedOffset w activity-rig.ts sadza postać według tego samego szkieletu. Zmiana jednego przesuwa drugie. Połączone z dwóch obszarów silnika.
- Dla gracza: Siedzący ludzie nie wiszą nad stołkiem ani się w nim nie zapadają.
- Czeka na: nic
- Pliki: packages/engine/src/renderer/activity-props.ts, packages/engine/src/renderer/activity-rig.ts

## 16. Meble bez bryły: ogródki i drobny detal
- Glitche: G-1028, G-1036, G-1037 · S3 · koszt średni · packages/sim (content)
- Zależność: Jedna kontrola skanu solid-missing z bazą, która tylko spada, jest testem przyjęcia całego audytu G-1028. Zostało: 38 ogródków kawiarni (G-1036), 124 krzewy przy balustradach dachów frontu, reflektory, tablice, kosze metra i detal pomieszczeń (G-1037). Krzewy mapy i figury są zrobione, zob. alreadyFixed.
- Dla gracza: Zgłoszenie użytkownika z 29.11: nie przechodzi się przez stoliki, kosze i sprzęt.
- Czeka na: nic
- Pliki: packages/sim/src/content/lublin/furniture.ts, packages/sim/src/content (pliki *-detail.ts), tools/glitch-scan (solid-missing i baza)

## 17. Wsiadanie i wyciąganie w niskim aucie
- Glitche: G-1096, G-1094 · S3 · koszt duży · packages/engine (klipy)
- Zależność: poseAtCar w car-clips.ts:56-120 ma jeden wzór (RISE, outOfDoor, stand, hipsY) dla wsiadania, wysiadania i wyciągania, także pod dachem. Poprawka jednego klipu zmienia drugi.
- Dla gracza: Głowa i nogi nie przechodzą przez dach i próg niskich aut.
- Czeka na: nic
- Pliki: packages/engine/src/renderer/clips/car-clips.ts, packages/engine/src/renderer/clips/car-seat-pose.ts, packages/engine/test/car-seat-model.test.ts

## 18. Świadkowie Tessenu
- Glitche: G-1406, G-1392, G-1390, G-1441 · S3 · koszt średni · packages/sim
- Zależność: crime-system.ts:120-142: patrolWitness odrzuca zaalarmowanego strażnika, seenCommitting nie pyta crewWitness, a witness (170) pyta. crewWitness (police-sight.ts:49) sortuje przy tym wszystkie auta przy każdym wywołaniu, więc nowe wywołanie podnosi koszt z tej samej funkcji.
- Dla gracza: Policja reaguje na to, co naprawdę widzi, także z radiowozu.
- Czeka na: paczka „Załoga radiowozu” (crewedUnits); G-1390 wymaga decyzji o celowaniu w głowę
- Pliki: packages/sim/src/systems/crime-system.ts, packages/sim/src/world/police-sight.ts, packages/sim/src/world/police-armed.ts

## 19. Ścieżki pod robotami: Unii Lubelskiej i Zamek
- Glitche: G-1432, G-1431 · S3 · koszt mały · tools/osm-import
- Zależność: highway=construction bez construction=* nie kładzie pasa. Oba miejsca idą do tej samej tabeli PATHS_UNDER_WORKS (corrections-paths.ts:8-12), która ma dziś trzy ścieżki pod Zamkiem.
- Dla gracza: Chodniki nie urywają się w miejscach dzisiejszych remontów.
- Czeka na: ponowny import i zgoda kuratora
- Pliki: tools/osm-import/src/corrections-paths.ts, packages/sim/src/content/lublin (kafle mapy)

## 20. Dociąganie miasta bez przycięć
- Glitche: G-1720, G-1604, G-793, G-1596 · S3 · koszt duży · packages/engine (mapcity)
- Zależność: Wspólna kolejka budowy: cell-queue.ts nearest i all dzielą pracę na klatki, streamCells i StreetProps.update(eye, stepped) mają własne plastry czasu (map-city.ts:313-314). Zmiana budżetu w jednym miejscu przesuwa koszt do drugiego. Przyczyny poszczególnych wpisów wziąłem z rejestru.
- Dla gracza: Szybka jazda przez miasto bez przycięć i dziur w obrazie.
- Czeka na: nic; najpierw pomiar klatek
- Pliki: packages/engine/src/renderer/mapcity/cell-queue.ts, packages/engine/src/renderer/mapcity/cell-stream.ts, packages/engine/src/renderer/mapcity/map-city.ts, packages/engine/src/renderer/mapcity/street-props.ts

## 21. Ganger przy barierze
- Glitche: G-925, G-687, G-700, G-701, G-666 · S3 · koszt średni · packages/sim (systems/ai)
- Zależność: ganger-walk.ts: pursueTo, seek (jeden czujnik FEELER), chase (CHASE_DRIFT) i backToPost tylko na własnym piętrze. G-925 to outsideWindow w chase-detour.ts, które daje null i chaseWork 0. Pięć zmian w tych samych funkcjach ruchu.
- Dla gracza: Wrogowie obchodzą barierki i wracają na posterunek, zamiast iść w miejscu.
- Czeka na: paczka „Rastry pościgu w budżecie” (chase-detour.ts)
- Pliki: packages/sim/src/systems/ai/ganger-walk.ts, packages/sim/src/systems/ai/steering.ts, packages/sim/src/systems/ai/chase-detour.ts

## 22. Broń biała bez szarpnięć
- Glitche: G-1337, G-1338, G-1602 · S3 · koszt średni · packages/engine (klipy)
- Zależność: Te same wagi mieszania: melee-clips.ts EASE_IN 0,08 i EASE_OUT 0,2, a fightWeight w fist-clips.ts skacze razem z rig.melee.
- Dla gracza: Ciosy i wyjście z walki wręcz są płynne.
- Czeka na: nic
- Pliki: packages/engine/src/renderer/clips/melee-clips.ts, packages/engine/src/renderer/clips/fist-clips.ts

## 23. Skan padł, a raport jest stary
- Glitche: G-1912, G-1928 · S3 · koszt mały · tools
- Zależność: Raport reports/glitch-scan.json zostaje po nieudanym przebiegu: scan() w grid-verify/src/verify.ts:80-82 uruchamia skan i zaraz czyta scan:diff z pliku, a changedScan w scan-tiles-cli.ts wczytuje istniejący raport, gdy tylko plik jest na dysku.
- Dla gracza: Pośrednia: popsuta mapa nie przejdzie na starym zielonym raporcie.
- Czeka na: nic
- Pliki: tools/grid-verify/src/verify.ts, tools/grid-verify/src/evaluate.ts, tools/glitch-scan/src/scan-tiles-cli.ts, tools/orkiestracja/merge-main.sh

## 24. test:related: testy powiązane przez dane i ścieżki
- Glitche: G-1888, G-1871, G-1347, G-1402, G-1357, G-1576 · S3 · koszt średni · tools/test-related
- Zależność: Wybór testów robią tylko importsOf i relatedTests w graph.ts, select.ts oraz lista far.json. Test, który czyta plik po ścieżce albo zależy od danych, nie ma krawędzi w grafie.
- Dla gracza: Pośrednia: błąd wychodzi u autora, a nie na main.
- Czeka na: nic
- Pliki: tools/test-related/src/graph.ts, tools/test-related/src/select.ts, tools/test-related/data/far.json

## 25. Jedno podbicie zapisu 69 na 70
- Glitche: G-1500, G-1497, G-1936, G-1800, G-1003, G-487 · S4 · koszt średni · packages/sim i packages/persistence
- Zależność: Każdy wpis podnosi SAVE_SCHEMA_VERSION i dopisuje migrację w migrations.ts, więc dwóch agentów dostałoby ten sam numer. G-1500 i G-1497 to dodatkowo jedno pole osłony w save-snapshot.ts:149. Decyzja z 18.12 (docs/decyzje.md:273) każe dołączyć G-1500 do następnego podbicia.
- Dla gracza: Po wczytaniu zostaje osłona i drobny stan świata; jedna migracja zamiast sześciu.
- Czeka na: scalenie fix/g1873-zapis-policja; nie równolegle z paczką „Załoga radiowozu”
- Pliki: packages/sim/src/world/save-snapshot.ts, packages/persistence/src/migrations.ts

## Odrzucone albo podzielone
- Paczki już zlecone (G-1964 i G-1172, G-1966 do G-1969, G-1951/1952/1955/1876/1877, G-1933/1934, G-1904/1906/1907/1916, G-1873/1874/1875/1898) pominięte.
- G-1883 dołącza do zlecenia G-1876: ten sam CarAudio.frame w car-audio.ts czyta wczytanie na pieszo jako wysiadanie.
- G-1520 dołącza do zlecenia G-1875 i G-1898: clear() gasi heat, a HudSync.reset to miejsce, w którym trzeba go odtworzyć, tak jak overdrive.
- G-1885 i G-1886 łączy tylko plik main.tsx: dwa pojedyncze zlecenia.
- G-1108 i G-1882 mają osobne przyczyny w session-flow.ts: pojedyncze, po H10.
- G-1035 wyjęty z paczki mebli: krzewy, siedziska i figury są w main, a reszta krzewów Alchemii należy do G-1037. Decyzja o balansie W-3 już zapadła (30.11), paczka na nic nie czeka.
- G-172 wyjęty z paczki zapisu: wymaga zmiany portu.
- G-1318 wyjęty z paczki pasa radiowozu: jego test przyjęcia to Cybulskiego, ziarno 404.
- G-1692 i G-1652 (pierwszeństwo między jednostkami): drugie zlecenie po paczce kierowcy, czeka na ADR-0133 P4.
- G-1957 i G-1852 to prawdziwa mała para S4; G-1958 łączył z nimi tylko temat.
- Pad i dotyk: zostaje G-1942, G-1943, G-408; G-407 i G-403 osobno.
- G-1389 wyjęty z osłony: dotyczy podglądu dewelopera.
- G-1138 wyjęty ze zwłok: to budżet ragdolli.
- G-706 wyjęty ze schodów: onItsSide już poprawia krawędź stopni, reszta to groundNormal w ground-plan.ts, więc idzie do bruku (G-324, G-404, G-041).
- Szyldy: G-1899, G-1903, G-142 razem (map-signs.ts; G-142 czeka na decyzję), G-1902 osobno.
- Modele: G-590 i G-585 to osobne zlecenie (limit pamięci bez dawców).
- Siedzenie: G-1399 wyjęty (holdLoad to inna funkcja), G-516 i G-1100 to osobna para.
- Wypieki aut podzielone według pliku GLB: Porsche G-1110, G-1105, G-1867, G-1107, G-1352; po nim Datsun i radiowóz G-1866, G-1114, G-1371, G-1175 oraz osobno G-1655; G-1174 z resztą Kozła (G-1106, G-1554, G-1673), czeka na model źródłowy.
- Kamera: G-1963, G-1948, G-1945, G-1949 po fix/g1875; G-1536 wyjęty.
- Strzelec G-415 i G-385 rozbity: przyczyna G-385 nie jest wykazana, G-415 to decyzja projektowa.
- G-702 wyjęty z rastrów pościgu do czasu sondy.
- Przejścia: G-1082, G-1836, G-1777, G-1461 połączyć z G-1697, G-1698, G-1649 (goesFirst i bodiesAhead w traffic-bodies.ts), najpierw pomiar. G-1746 (wrak) wyjęty.
- Rondo Dmowskiego: G-1638 wyjęty, reszta po przejściach.
- Graf pasów: G-1811 wyjęty; G-1766 istnieje tylko na gałęzi importu; G-1765 i G-1471 mogą iść na main.
- Al. Unii: G-1433, G-1505, G-1513 to drugie zlecenie, po decyzjach.
- Sceny 1 (G-1719, G-1700, G-1701, G-1703) i Sceny 3 (G-1704, G-1705, G-1716) się trzymają. Sceny 2 trzeba przeliczyć po regule z G-1719, bo część pozycji długu jest fałszywa. Sceny 4 rozbite: łączy je tylko wspólna lista długu.
- test:related, część druga: G-1312 i G-1650, bez G-1924 i G-1577.
- Poza 25 zostają paczki z potwierdzonym albo prawdopodobnym związkiem: czynność przy aucie w zapisie G-1087, G-1887, G-1091 (saved-cars.ts zapisuje tylko rodzaj i czas); ucieczka G-932, G-369, G-981, G-329, G-328; poziomy G-935, G-653, G-378; kontrakty G-1014, G-1026; patrol G-1394, G-1897; nogi G-1335, G-1601; main-check G-1965, G-1920. G-1246 zrobić jako pojedynczy pilot przed paczkami mapy.

## Prawdopodobnie już naprawione (do sprawdzenia, zanim trafią do archiwum)
- G-1035: BODY_PARTS w furniture.ts ma bryły dla granite-block, shrubs i figure; #1221, #1227, #1247, #1303. 160 krzewów Alchemii bez bryły rejestr przeniósł do G-1037 (część zrobił #1248).
- G-1144: mayLand w traffic-system.ts:669-674 sprawdza watched w miejscu lądowania, #1514.
- G-1823: endAct zeruje pedały i daje bieg 1, a automat pomija wsteczny przy ręcznym, #1983.
- G-1839: Rejestr: nie odtwarza się.
- G-1858: Scalone w #1988.
- G-1588: #1897 i decyzja o mgle z 19.12.
- G-1545: #1881 (sprawdzony tylko commit).
- G-1555: barriers.ts:338 z testem, #1881.
- G-1547: Pętla sprawdzająca w lane-planner.test.ts.
- G-534: admit woła clearOfBodies, traffic-system.ts:562 i 636.
- G-1397: Plik ma 441 linii, poniżej limitu 500.
- G-1307: rowSpot(path, at) jest czystą funkcją.
- G-1306: pullUp liczy v²/(2·4) + PULL_UP; krótszy dojazd jest celowy, gdy bohaterka stoi na pasie.
- G-364: flee-pursuit.ts:131.
- G-640: LEDGE i ON_LEDGE w kodzie, zrobione przy G-741.
- G-641: SAME_STEP w ganger-walk.ts:402, #647.
- G-957: #1248.
- G-1111: OPEN_WATER w drive-surface.ts:41, #1470.
- G-1469: #1880 (bez ponownego pomiaru).
- G-1693: rd-pz-butts i buttsOf, #1903.
- G-379: liftParts występuje już tylko w builders.ts i w danych testu.
- G-468: #1060 (bez zrzutu).
- G-1118: syncHolster w render-sync.ts:227, #1764.
- G-1552: ca435203, #1991.
- G-1192: ckStage.seatAt w babylon-renderer.ts:553, #1954.
- G-515: Główna część w character-models.ts:324.
- G-1314: move() woła letFall tylko przy !was.unconscious. Do sprawdzenia przy zamykaniu: gałąź despawn z ragdolls.keep nie ma tego warunku.
- G-1046: metro-controller: reset woła resume, #1359.
- G-1315: isWeaponDrop w hints.ts, #1744.
- G-1345: Podzielone na pliki 264 i 295 linii.
- G-1396: sameToast i pushToast w kodzie.
- G-475: zones.css: toasts--talk.
- G-1380: PLANNED_CHUNKS w scan-tiles.ts:40, #1902.
- G-1426: PLANNED_CHUNKS w scan-tiles.ts:40, #1902.
- G-1472: PLANNED_CHUNKS w scan-tiles.ts:40, #1902.
- G-1346: #1985.
- G-1617: #1935.
- G-1833: nose: 2.0 i vehicle-glass-range.test.ts.
- G-1443: tools/e2e.sh kończy kodem 4, #1917.

## Granice
Tylko czytanie kodu, rejestru i gita: żadnych testów, sond, buildów ani zrzutów, więc „naprawione” znaczy „kod i commit na to wskazują”. Wpisy z alreadyFixed przed zamknięciem trzeba sprawdzić ich testem przyjęcia.

Związków nie sprawdziłem do końca w kodzie i opieram je na rejestrze lub opisach czytelników: pakiet zapisu 69 na 70 (G-1936, G-1800, G-1497, G-1500, G-1003, G-487), dociąganie miasta (G-793, G-1604, G-1596, G-1720), test:related i skan z raportem, a poza 25 przejścia i traffic-bodies, kontrakty, main-check, lampy tylne i sceny.

Prawdopodobnie naprawione, ale nie potwierdzone: G-1007 i G-751 (#1299), G-1031 (groundContacts w step.ts:94), G-1616 (#1885, jest veh-cyber-hi.glb, bez zrzutu), G-1434 (#1841, wskazanego testu nie znalazłem). G-1420 i G-1106 nie sprawdzone.

G-1963 i G-1965 nie mają wpisu w rejestrze tego checkoutu; znam je tylko z opisu czytelników. Koszty to ocena z lektury, nie pomiar. Katalogi części plików testów i narzędzi podałem według nazw pakietów, przed zleceniem warto je potwierdzić.

Raz uruchomiłem git fetch, czyli więcej niż dozwolone grep, sed i git log. Mógł przesunąć zdalne referencje; plików w repozytorium nie zmieniałem.
