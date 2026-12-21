# ADR-0116: Hovercar Tessenu: lewitujący radiowóz z pościgiem

Status: Przyjęty (4.12, decyzja użytkownika: „Przyjmuję całość” z wszystkimi dziewięcioma rekomendacjami z sekcji pytań). Wynika z decyzji użytkownika z 4.12 (`docs/decyzje.md`, wpis „Hovercar jako radiowóz Tessenu, lewitujący, z pościgiem”, PR #1369). Dotyczy ADR-0029 (heat, świadkowie, wsparcie), ADR-0058 (wyglądy aut, zbliżenia), ADR-0063 (CC-BY-SA dla modeli), ADR-0082 (pościg Tessen po W-3), ADR-0089 (AI walki), ADR-0091 (§3a Tessen jako policja, etap 8), ADR-0097 (prowadzenie aut), ADR-0113 (pure pursuit), ADR-0114 i ADR-0115 (kafle i pierścienie). Stan kodu: `origin/main` c849700b.

## Kontekst

### Polecenie i odpowiedzi użytkownika (4.12)
„Zrób hovercara lewitującym - fizykę możesz pobrać z naszego repo PodRcr i dopasować. Hovercar będzie samochodem policyjnym w naszej grze, a jednostkami policji będą tessen tak jak kiedyś ustalaliśmy.” Odpowiedzi na pytania:
1. Zawis nisko nad jezdnią, ok. 0,5–1 m, jazda pasami ruchu, kolizje jak auto. Odrzucone: podskok nad przeszkodą i lot nad ruchem.
2. Pościg od razu: patrol, reakcja na przestępstwa z tablicy (ADR-0091) i pościg przy heat i wrogości Tessenu. To etap 8 ADR-0091, który wymaga dopisku do ADR-0029.
3. Gracz może przejąć radiowóz, z karą u Tessen. Jak każde auto z Dysku (decyzja 4.12, „opcja 3”) radiowóz ma własne zbliżenie `-hi`, a gracz prowadzi go z fizyką zawisu.

### Co jest w grze dziś
- **Pojazdy:** `VehicleModel` w `core/src/ports/types.ts` to sześć brył ulicy (`sedan`, `hatchback`, `taxi`, `van`, `delivery`, `trolleybus`) z wymiarami w `VEHICLE_SIZE`. Wygląd wybiera renderer (`VEHICLE_VARIANTS`, wpisy `LOOKS` w `tools/city_vehicle_look_table.py`). Ruch uliczny jest kinematyczny: pozycja to czysta funkcja ziarna i zegara po trasach pasów (`world/traffic.ts`), bez zapisu.
- **Auto gracza (ADR-0097):** `VehicleSpec` w `core` (koło, opona Pacejki, napęd), w `sim` bryła sztywna (`frame.ts`), cztery promienie zawieszenia (`suspension.ts`, `groundHit` po `driveHeightAt`), 4 podkroki 240 Hz w kroku 60 Hz, kolizje nadwozia szeregiem kół przeciw `SolidIndex` (bryły niższe niż 0,25 m przejeżdża), auta ruchu jako przeszkody kinematyczne, zapis `cars` (`CarSnapshot`, v52–v53, dziś schemat v54). Auta z fizyką nie zderzają się dziś z innymi autami z fizyką, bo jest tylko jedno prowadzone.
- **Heat (ADR-0029):** poziomy 0–3, frakcja ścigająca z pierwszego zgłoszenia, szukanie z `lastKnown` i licznikiem 20/30/40 s, wsparcie pieszo `HEAT_REINFORCEMENTS` 0/1/2/4 z punktów `SECURITY_ENTRIES`, zapisywane od v23 (G-179). Ochrona dzielnic (`securityAt`): Tessen tylko na Nabrzeżu, Hebi w trzech pozostałych.
- **Tessen:** pościg po drodze głośnej W-3 (ADR-0082 §3.7, `tessen-hunt-system.ts`) to oddziały 2–3 `tessen_guard` pieszo przez 3 dni gry. Tablica przestępstw (ADR-0091 §3, §3a) płaci za udaremnienie w imieniu Tessenu, przy Tessen ≤ −50 nie płaci. Barwy: granat `#2f4a6b` (`FACTION_COLORS.tessen`, `engine/renderer/faction-colors.ts`, #1366), czerwony neon „TESSEN” `#ff3030` i `#ff5a3c` na W-3, cyjan ekranów biura `#45e8ff`.

### Fizyka PodRcr (repo użytkownika, odczyt `src/physics/`)
- `HoverModel`: ruch w pionie jako regulator z kompensacją ciężaru, `a = g − k·(h − h₀) − c·(ḣ − ḣ_gruntu)`, przycięty do 0..60 m/s² (repulsor tylko pcha). Stałe: `GRAVITY` 22 (mocniejsza od ziemskiej dla krótkich skoków), `STIFFNESS` 45 (ok. 1,07 Hz), `DAMPING` 9 (ok. 0,67 krytycznego), zasięg repulsorów 4,5 m, powyżej lot po paraboli, najniższy prześwit 0,5 m, twarde lądowanie od 26 m/s, kołysanie sinusem z czasu.
- `PodDynamics`: ruch płaski. Ciąg i hamowanie jako przyspieszenia, opór liniowy i kwadratowy, poślizg boczny gaszony wykładniczo (`lateralGrip` 2,6/s, w locie 25%), odchylenie z dźwigni (`yawAccel` 9 rad/s², tłumienie 4,6/s, skuteczność od 30% na postoju do pełnej przy 28 m/s), przechył wizualny do środka łuku do 80°.
- `PodCollisionSolver` i `ImpulseResponse`: bryły z kół, rozsunięcie odwrotnie do masy, impuls w punkcie styku ze sprężystością 0,35 i tarciem Coulomba 0,3, obrót z ramienia siły.
- `EngineGround` (silniki na linkach sunące po gruncie), `Shove` (odbicie i skok), `Turbulence` (zawirowania za podem): mechanika wyścigu podów.
- Fizyka nie używa `Math.random` ani zegara: `Math.random` jest w warstwie sesji i dźwięku (`RaceSession`, `Game`, `Roster`), a krok 1/120 s podaje pętla. W `sim` czas i tak bierze się z ticku.

### Modele z Dysku (pomiar plików, oba w `tools/assets/sources.json` z sha256, CC-BY-SA 4.0, Karol Miklas)

| | Merc Hovercar | Cyberpunk Hovercar |
|---|---|---|
| Trójkąty | 34 539 (lakier 30 921, światła 3 616) | 86 943 |
| Siatki, materiały, obrazy | jedna siatka nadwozia w 2 częściach (lakier, światła) i grunt sceny, 3 materiały, 6 obrazów 1024²–2048² | 126 części, 7 materiałów, 11 obrazów do 4096² |
| Wymiary w pliku | 1,6825 × 0,655 (z gondolami 0,819) × 0,469 jednostki, skala dowolna | 6,15 × 2,80 m, dach 2,07 m nad gruntem sceny, płetwa 2,38 m |
| Napęd w bryle | cztery gondole w miejscu kół, ze świecącymi pierścieniami, wiszą 0,084 jednostki nad gruntem sceny | trzy pierścienie na wspornikach (przód, dwa z tyłu), stoją na gruncie sceny jak koła bez piasty |
| Proporcje | coupé GT, długość : szerokość : wysokość jak Mercedes-AMG GT (4,54 × 1,94 × 1,29 m, rozstaw osi 2,63 m) | trójkołowiec koncepcyjny, szerszy od trolejbusu przy skali metrowej |
| Tekstura | żółty, zniszczony lakier, gwiazdy marki na masce, grillu i klapie, tablica „ROCK ON”, dwa fotele i deska w mapie | kilka materiałów bez jednej skóry |

Merc w skali 4,60 m (k = 2,734): nadwozie 1,79 m szerokości, z gondolami 2,24 m, 1,28 m od spodu gondoli do dachu, środki spodów gondoli 1,36 m przed i 1,27 m za środkiem bryły, rozstaw gondol wzdłuż 2,64 m (AMG GT: 2,63 m) i w poprzek 1,54 m, pierścień gondoli ok. 0,42 × 0,48 m. Skrypty i wyniki: scratchpad sesji (`hovercar-adr-skrypty/`, `hovercar-adr-pomiary.txt`).

## Wzorce i różnice

- **Pojazd promieniowy (raycast vehicle, Bullet `btRaycastVehicle`, Coumans), jak w ADR-0097.** Bryła sztywna nadwozia i cztery promienie w dół. Różnica: na końcu promienia nie ma koła ani opony. Promień mierzy prześwit gondoli, a siłę daje repulsor. Ciąg, siła boczna i odchylenie działają na bryłę, nie przez styk opony. Dzięki temu cała reszta auta zostaje wspólna: `frame.ts`, `groundHit`, podkroki, kolizje, zapis bryły.
- **Regulator zawisu PD z kompensacją ciężaru (hover controller).** To `HoverModel` z PodRcr i zwykła praktyka „hover car physics” w Unity (promień na róg, sprężyna z tłumieniem), a w odczuciu hover racery WipEout i F-Zero. Różnice wobec PodRcr: siła na każdą z czterech gondol zamiast jednej osi pionowej (przechył i pochylenie wychodzą same z różnicy sił, jak w aucie), grawitacja 9,81 zamiast 22 (spadki w mieście są prawdziwe), sztywność z częstości własnej 1,2 Hz zamiast stałej przyspieszenia, bez kołysania w `sim` (kołysanie tylko w rendererze).
- **Siła boczna jako tarcie anizotropowe, nie Pacejka.** Tłumienie lepkie prędkości bocznej nasycone granicą przyspieszenia (model Coulomba z lepkim zakresem), słabsze dalej od gruntu: `lateralGrip` z `PodDynamics` z dodanym nasyceniem i zależnością od zawisu. Pacejka opisuje oponę (kąt znoszenia i szczyt siły przy 6–10°), a hover opony nie ma. Przy okazji odpada niestabilność modelu opony przy prędkości bliskiej zeru (ADR-0097 pkt 3).
- **Stały krok z podkrokami (Fiedler, „Fix Your Timestep!”).** Te same 4 podkroki 240 Hz co auto, w tym samym systemie.
- **Steering Behaviors (Craig Reynolds, GDC 1999).** Pursuit z przewidywaniem, offset pursuit (obstawienie), path following, obstacle avoidance, separation i arrival dla radiowozów. Evade wobec ruchu ulicznego robi już `traffic-system` (zjazd na bok). Różnica: kierowca AI nie przesuwa radiowozu, tylko wystawia `DriveInput` jak gracz (wzorzec Command, jak AI w PodRcr, które steruje tym samym `PodDynamics` przez `EngineCommand`).
- **Pure pursuit (Coulter 1992) i A\*** na grafie pasów do jazdy po trasie, jak ADR-0113 dla pieszych. **Model jazdy za poprzednikiem Gippsa (1981)** zostaje z ruchu ulicznego.
- **Poziomy poszukiwania:** gwiazdki GTA (1–5, w GTA V stożki wzroku radiowozów i faza szukania z migającymi gwiazdkami), heat NCPD w Cyberpunk 2077 po łatce 2.0 (5 poziomów, pościgi radiowozami, MaxTac na 5, szukanie po utracie wzroku), Watch Dogs (krąg szukania, ucieczka poza krąg). Różnica opisana w §5.
- **PIT maneuver** (Precision Immobilization Technique): zderzak radiowozu w tylny narożnik uciekającego auta, które obraca się wokół osi pionowej. W praktyce policji USA do ok. 35–40 mph, czyli ok. 55–65 km/h.
- **Game Programming Patterns (Nystrom):** Component (napęd jako komponent bryły: koła albo repulsory), Type Object (`HoverSpec` jako dane), Update Method (krok w `vehicle-system`), State (stany jednostki: patrol, dojazd, postój, pościg, blokada, powrót), Command (AI i gracz przez `DriveInput`).
- **LOD symulacji (dummy vehicles z gier z otwartym światem):** pełna fizyka blisko gracza, kinematyka po pasach dalej i poza wzrokiem. Tak samo pracuje dziś przejęcie auta z ruchu: kinematyczne auto zamienia się w auto z fizyką z jego prędkością.

Czego z PodRcr nie przenosimy: `EngineGround` (silniki na linkach), `Shove` i skok (użytkownik odrzucił podskok nad przeszkodą), `Turbulence` (w mieście nie ma toru za podem), przechyłu do 80° i wahadła kokpitu.

## Decyzja

### 1. Który model zostaje radiowozem
- **Radiowóz: Merc Hovercar.** Ma cztery gondole repulsorów dokładnie tam, gdzie fizyka ma cztery promienie, więc rysunek i bryła mają ten sam układ (zasada lokacji „rysunek i bryła o tym samym kształcie”). Proporcje coupé GT pasują do auta miejskiego (komiksowy realizm). Jedna skóra z mapą i 34,5 tys. trójkątów ułatwiają wypiek `-hi` do 12 tys. Fotele i deska są w mapie.
- Wypiek usuwa gwiazdy marki i tablicę „ROCK ON” (bez marek, jak przy innych wyglądach), a żółty lakier zastępuje komórka lakieru barwiona granatem Tessenu (kod alfy 128, ADR-0022).
- **Cyberpunk Hovercar nie zostaje radiowozem:** 6,15 × 2,80 m przy skali metrowej (szerszy od trolejbusu 2,55 m), 87 tys. trójkątów, 126 części, 7 materiałów, 11 obrazów, a jego pierścienie stoją na gruncie jak koła, więc nie wygląda na lewitujący. Propozycja: później rzadki cywilny hovercar na własnej bryle (pytanie 1).
- **Bryła `tessen-hover`:** 4,60 × 2,24 × 1,88 m (długość, szerokość z gondolami, dach nad jezdnią przy zawisie 0,6 m). Szerokość kolizji równa szerokości rysunku, jak w decyzji o Datsunie.

### 2. Kontrakty w `core`
- **`VehicleModel` dostaje `"tessen-hover"`** z wpisem w `VEHICLE_SIZE`. To zmiana w `core/src/ports/types.ts`, czyli obszarze architekta: ten ADR o nią prosi. Bryła nie wchodzi do losowania ruchu (`CAR_MODELS`), radiowozy stawia system policji. `VEHICLE_VARIANTS` w engine dostaje wpis `veh-tessen`.
- **Wspólna bryła, osobny napęd.** `BodySpec` (masa, pół-wymiary, środek masy, fotel kierowcy) jest częścią wspólną. `VehicleSpec` rozszerza ją o koła, oponę i napęd, bez zmian w liczbach. Nowy `HoverSpec` (`core/world/hover-spec.ts`) rozszerza ją o:
  - repulsory: cztery punkty spodów gondol, zawis `h₀`, zasięg ponad zawis, najniższy prześwit, częstość, tłumienie, największą siłę;
  - ciąg: przyspieszenie, moc, hamowanie ciągiem wstecznym, bieg wsteczny;
  - opory: `Cd·A`, opór liniowy;
  - siłę boczną: tłumienie, granicę przyspieszenia, udział w locie i nad wodą;
  - odchylenie: największą prędkość odchylenia, wzmocnienie, prędkość pełnej skuteczności;
  - ramię przechyłu i hamulec powietrzny.

  `propulsionOf(model): "wheels" | "hover"` wybiera napęd. Funkcje, które pytają dziś `vehicleSpec(model)` o bryłę (kolizje, fotel, pół-wymiary), przechodzą na `bodySpec(model)`.
- **`DriveInput` bez zmian.** Gaz to ciąg, hamulec to ciąg wsteczny (na postoju wsteczny, jak w aucie), skręt to odchylenie, ręczny to hamulec powietrzny. Zmiana biegu nic nie robi. `InputFrame`, wygładzanie klawiatury w `sim`, pad i dotyk zostają jak w ADR-0097.
- **Zdarzenia bez nowych typów.** Przejęcie radiowozu to `VehicleEntered` z modelem `tessen-hover`, a karę liczy reguła reputacji w `core` (nowa przyczyna `police-car-taken`). Pościg zmienia heat zwykłym `HeatChanged`. Jeśli HUD będzie potrzebował poziomu pościgu albo blokady osobno, nowe pole dojdzie w etapie 6 z osobną zgodą.
- **Zapis:**
  - **v55** (etap 3, przejęcie): `CarSnapshot.model` przyjmuje `tessen-hover`, a radiowóz ma opcjonalne `repulsors` (cztery ugięcia) i `airBrake`, przy pustym `wheels`, `rpm` 0 i `gear` 0. Migracja tylko podbija wersję, bo starszy zapis nie ma radiowozu.
  - **v56** (etap 5, wezwania): lista jednostek w akcji (`police`): stan bryły jak `CarSnapshot`, stan maszyny, cel, postęp trasy, liczniki i klucze załogi z kluczy wsparcia (`security:<n>@<tick>`, G-202). Patrol na rozkładzie nie wchodzi do zapisu, bo jest czystą funkcją ziarna, zegara i flag (`police-out:<jednostka>`). Migracja daje pustą listę.

### 3. Fizyka zawisu w `sim`
Nowy moduł `world/vehicle/hover.ts` obok `suspension.ts`, `tyre.ts` i `drivetrain.ts`. `substep` wybiera napęd po `propulsionOf`, bryła i całkowanie zostają wspólne (półniejawny Euler z członem żyroskopowym). Stan radiowozu to `CarState` z komponentem napędu: `{ kind: "wheels", wheels, rpm, gear, shift }` albo `{ kind: "hover", repulsors, airBrake }`.

1. **Repulsor** (cztery, w spodach gondol): promień wzdłuż osi nadwozia w dół, długość `h₀ + zasięg`. Siła wzdłuż osi nadwozia w górę:
   `F = m·g/4 + k·(h₀ − t) + c·ẋ`, przycięta do `0..m·g·maxG/4`.
   To regulator z PodRcr (kompensacja ciężaru, sprężyna, tłumienie, tylko pcha) rozłożony na cztery punkty. Przy `m` = 1600 kg, 1,2 Hz i 0,6 krytycznego: `k` = 22,7 kN/m i `c` = 3,6 kN·s/m na gondolę (koło auta: 48–52 kN/m, 1,3–2 Hz). Kompensacja ciężaru trzyma zawis dokładnie na `h₀` bez ugięcia statycznego.
2. **Zawis i zasięg:** `h₀` = 0,6 m od spodu gondoli (spód nadwozia 0,73 m nad jezdnią), zasięg 1,8 m ponad zawis. Poza zasięgiem nie ma siły i radiowóz leci po paraboli, jak pod nad uskokiem. Siła boczna spada wtedy do 25%, a skuteczność odchylenia do 40% (PodRcr: 25% i 50%).
3. **Twarde dobicie:** spód gondoli nie schodzi niżej niż 0,12 m nad grunt. Prędkość zbliżenia idzie do `VehicleHit` jak uderzenie auta (zdarzenie od 0,8 m/s, szkoda od 2,5 m/s, ADR-0097). Zastępuje to próg 26 m/s z PodRcr liczony dla grawitacji 22.
4. **Ciąg:** wzdłuż nadwozia, `a = gaz·min(a_max, P/(m·v))`, czyli z ograniczeniem mocy zamiast krzywej silnika i biegów. Hamowanie odwraca ciąg. Opór powietrza `½ρ·Cd·A·v²` i opór liniowy jak `linearDrag` z PodRcr.
5. **Siła boczna:** `F_bok = −m·sign(v_bok)·min(k_bok·|v_bok|, a_bok)·s(h)`, gdzie `s(h)` = 0,25 + 0,75·bliskość gruntu (1 przy zawisie, 0 na końcu zasięgu). Przyłożona 0,45 m nad środkiem masy, więc radiowóz pochyla się w łuku lekko do środka, jak pod, tylko o kilka stopni. Nad wodą `s` × 0,6 (pytanie 7).
6. **Odchylenie:** moment z dźwigni, ze skutecznością od 35% na postoju do pełnej przy 12 m/s. Radiowóz obraca się w miejscu wolno, czego auto nie umie. Wspomaganie `full` zadaje prędkość odchylenia najwyżej `0,85·a_bok/v` i dochodzi do niej regulatorem P, jak `steerLimit` auta. Ustawienie „Wspomaganie jazdy” (ADR-0097) zostaje wspólne:
   - `full`: ogranicznik odchylenia i wspomaganie hamulca powietrznego;
   - `abs`: sam ogranicznik;
   - `off`: moment wprost z dźwigni.
7. **Hamulec powietrzny** (ręczny): opór × 3 i siła boczna tyłu × 0,4, więc tył ucieka do poślizgu kontrolowanego, jak hamulce powietrzne w WipEout.
8. **Postój:** zahamowany radiowóz, który prawie stoi, trzyma kotwica postoju z auta (`holdStill`), bo samo tłumienie boczne nie utrzyma go na pochyłości. Radiowóz bez kierowcy schodzi do zawisu jałowego 0,23 m (tyle gondole wiszą nad gruntem sceny w modelu źródłowym, w skali 4,6 m) i zasypia jak auto po sekundzie bez ruchu.
9. **Grunt, krawężniki, schody, rampy i piętra:** promień pyta `driveHeightAt(x, z, from)` z wysokości spodu gondoli, więc taras nad P-1, P-1, wiadukt Zamkowej i rampy działają jak dla auta (`STEP` 0,5 m). Sieć pod mapą (`catchFallen`) zostaje.
10. **Kolizje:** jak auto (ADR-0097 §2.7). Nadwozie to szereg kół przeciw `SolidIndex`, a bryły niższe niż 0,25 m nad jezdnią przejeżdża. Pole repulsorów pod nadwoziem liczy się do bryły aż do jezdni, więc ławka 0,45 m i słupek zatrzymują radiowóz jak auto, choć spód nadwozia jest wyżej. Tego chce odpowiedź „kolizje jak auto”, a słupki deptaków (G-032) dalej zamykają przejazd. Ruch uliczny widzi radiowóz jak auto gracza (`traffic-player-cars.ts`). Piesi są potrącani jak przez auto.
11. **Zderzenia brył z fizyką** (gracz z radiowozem, radiowóz z radiowozem; etap 6, potrzebne do PIT): port `PodCollisionSolver` i `applyPairImpulse` z PodRcr. Bryły z kół, rozsunięcie odwrotnie do masy, impuls ze sprężystością 0,35 i tarciem Coulomba 0,3. Różnica: impuls działa w punkcie styku na wysokości środka masy z pełnym tensorem bezwładności bryły, a nie jako obrót wokół samej osi pionowej.
12. **Determinizm:** bez `Math.random` i zegara. Kołysanie z PodRcr (`sin(time)`) przechodzi do renderera (±3 cm, faza z id), więc nie dotyka kolizji ani hasha. Decyzje AI biorą `deriveRandom(seed, flaga)` jak pościg W-3. Auta liczą się w kolejności id w `vehicle-system`. Złoty hash podłogi testowej zmienia się tylko przez numer wersji zapisu (etapy 3 i 5), bo na podłodze nie ma radiowozu.
13. **Budżet procesora:** prototyp w scratchpadzie (pkt „Prototyp”) liczy krok 60 Hz zawisu w 6,1–9,1 µs wobec 25,5–34,0 µs auta z ADR-0097 na płaskiej podłodze (trzy przebiegi, obciążenie maszyny 2,9–9 na 4 rdzeniach). Zawis jest ok. 4 razy tańszy, bo nie ma opon, kół, napędu ani normalnych gruntu.
    - Limit: najwyżej 3 radiowozy z pełną fizyką i auto gracza, czyli ok. 40 µs na krok na komputerze, a na telefonie przy 3–5 razy wolniejszym procesorze ok. 0,1–0,2 ms z 16,7 ms klatki.
    - Pytania o grunt Lublina (`driveHeightAt` z siatką i podniesieniem nawierzchni) są droższe niż na podłodze testowej. Bramka etapu 1 sprawdza na podłodze Lublina, że krok zawisu nie jest droższy od kroku auta.
    - Reszta radiowozów jedzie kinematycznie (LOD symulacji, §4).

#### Prototyp (scratchpad, 4.12)
`hovercar-adr-proto/hover-proto.test.ts`: bryła z `frame.ts` i `groundHit` z `sim`, pkt 1–6 powyżej, masa 1600 kg, `a_max` 7 m/s², 200 kW, `Cd·A` 0,75, `k_bok` 3,2/s, `a_bok` 8,5 m/s². Wyniki:
- zawis po 3 s: 0,600 m, bez ruchu i przechyłu;
- 0–100 km/h w 5,17 s, 161 km/h po 60 s pełnego ciągu, hamowanie ze 100 km/h na 38,5 m (testy auta: 4–7 s i 33–45 m);
- pełny skręt przy 54 km/h ze wspomaganiem: do 0,75 g poprzecznie, poślizg do 7,4°, przechył 2,8° do środka łuku (znak sprawdzony: skręt w lewo obniża kurs, przechył ujemny); przy 90 km/h 0,74 g i 5,0°;
- bez wspomagania: 0,95 g, a poślizg 61° przy 54 km/h i obrót przy 90 km/h, czyli wspomaganie jest potrzebne domyślnie na klawiaturze i dotyku, jak w aucie;
- krawężnik 0,15 m przy 29 km/h: spód gondoli 0,48–0,62 m, pochylenie do 2,8°;
- schody 12 × 0,17/0,30 m przy 11 km/h: wjeżdża, pochylenie do 32° (nachylenie biegu), spód gondoli najniżej 0,15 m, bez dobicia;
- rampa 12%: 0,55–0,64 m, pochylenie do 8,4°;
- zjazd z uskoku 3 m przy 54 km/h: lot po paraboli, dobicie 1,92 m/s (poniżej progu szkody 2,5 m/s);
- dwa przebiegi bajt w bajt równe.

Prototyp nie ma kolizji, hamulca powietrznego, AI ani gruntu Lublina. Prędkość maksymalna jest za niska: radiowóz ma mieć 190–220 km/h (pytanie 9), co daje ok. 260 kW. To strojenie etapu 1.

### 4. Ruch NPC
- **Stany jednostki (wzorzec State):** `patrol` (rozkład, kinematycznie) → `respond` (fizyka, kierowca AI) → `arrive` (postój przy krawężniku najbliżej celu, światła awaryjne) → `dismount` (załoga wysiada) → `engage` (AI walki ADR-0089) → `remount` → `return` (do najbliższego punktu swojej trasy, poza wzrokiem wraca na rozkład jak `RESYNC` ruchu) → `patrol`. Pościg dokłada `pursue`, `block` i `pit` (§5).
- **Patrol:** po dwie trasy w dzielnicy (8 na cztery dzisiejsze dzielnice), po jednym radiowozie na trasie, z trasami z `TRAFFIC_ROUTES` (pętle albo zawroty). Rozkład jak `vehiclePlan` (czysta funkcja ziarna i zegara, bez zapisu), o każdej porze, z prędkością pasa. Id w osobnym zakresie nad `VEHICLE_ID_BASE`.
- **Załoga:** dwóch `tessen_guard` (coupé ma dwa fotele). Wysiadanie i wsiadanie z klipów aut (ADR-0097). Załoga w akcji to wsparcie ochrony ADR-0029: zapisuje się z nim i liczy do `HEAT_REINFORCEMENTS`.
- **Tablica przestępstw (ADR-0091):** radiowóz nigdy nie rozwiązuje przestępstwa za gracza i nie zabiera nagrody (pytanie 6). Przyjeżdża:
  - po udaremnieniu: zabezpiecza miejsce przez ok. 60 s, załoga stoi przy ofierze, potem odjeżdża;
  - przy pomocy gangowi, gdy świadek zgłosi przestępstwo: przez heat, jak każde zgłoszenie.
- **Dojazd:**
  - A\* po grafie pasów: węzły to końce pasów i łuki skrzyżowań z `traffic-junctions.ts`, krawędzie to pasy z kierunkiem i długością; heurystyka to odległość przez największą prędkość, remis rozstrzyga id;
  - jazda po trasie: pure pursuit (ADR-0113) z modelem Gippsa za poprzednikiem;
  - omijanie przeszkód: trzy promienie na 12 m przeciw `SolidIndex` i ruchowi;
  - z syreną prędkość pasa × 1,4, a ruch zjeżdża na bok istniejącym `aside` (`MAX_ASIDE`).
- **Deptaki i Stare Miasto:** radiowóz staje na najbliższym punkcie jezdni dla aut, a załoga idzie dalej pieszo po polu nawigacji. Rynek zostaje bez aut.
- **Ile i gdzie:**
  - najbliższy patrol z grafu pasów, jeśli jest w 400 m, inaczej nowa jednostka na pasie 120–260 m od gracza (`TRAFFIC_RANGE`), nigdy w kadrze (`SEEN_SHARE`, jak ruch) i nie bliżej niż 60 m od kliniki (ADR-0082);
  - naraz najwyżej 3 jednostki w akcji.
- **Kafle i pierścienie (ADR-0114, ADR-0115):**
  - rozkład patrolu nie zależy od kafli, więc nie potrzebuje slotów id;
  - jednostki w akcji nie mają klucza ani chunka, jak wsparcie (G-219);
  - pełna fizyka tylko na wczytanych kaflach w zasięgu ruchu ulicznego wokół gracza (do 260 m, wewnątrz pierścienia bliskiego 650 m);
  - dalej i poza kadrem jednostka jedzie kinematycznie po grafie pasów i przechodzi na fizykę przy wejściu w zasięg, z prędkością pasa (jak przejęcie auta z ruchu).

### 5. Pościg (dopisek do ADR-0029, etap 8 ADR-0091)
Po przyjęciu ten punkt trafia jako dopisek do ADR-0029, a etap 8 ADR-0091 dostaje odnośnik.
- **Kto jest ochroną:** rekomendacja to Tessen jako ochrona przy heat we wszystkich dzielnicach (`securityAt` → `tessen`). Hebi zostają gangiem z terytoriami, urazą i prowokacją (ADR-0091 §1–2), ale nie przychodzą na zgłoszenie świadka. Zmienia to charakter pościgu na Starym Mieście, o czym ostrzegał ADR-0091 §3a, więc to pytanie 3.
- **Co uruchamia pościg:**
  1. zgłoszenie przestępstwa z frakcją Tessen (heat ≥ 1, jak dziś);
  2. Tessen „wrogo” (≤ −50, `reputationTier` „hostile”) i patrol widzi gracza (linia wzroku, 40 m, stożek strażnika): heat 1 Tessen bez przestępstwa. Nowa reguła `wantedSighting` w `core/crime`, bez nowego zdarzenia;
  3. pościg po drodze głośnej W-3: oddział przyjeżdża radiowozem, z tymi samymi losowaniami, zwłoką 20–40 s i odległościami 45–140 m (ADR-0082 §3.7), i wysiada przy wejściu;
  4. kradzież radiowozu (§6).
  5. strzał do radiowozu albo w jego pobliżu (decyzja użytkownika 13.12): trafienie gracza w radiowóz albo strzał gracza z broni palnej w promieniu 30 m od radiowozu (propozycja, strojenie w etapie 6) uruchamia pościg, niezależnie od reputacji u Tessen i od świadków, bo załoga słyszy strzał albo radiowóz go rejestruje. Dotyczy radiowozów na patrolu, na wezwaniu i w pościgu, z ciałem i bez ciała (LOD); nie dotyczy pustego radiowozu na parkingu przy W-3 (§6). Poziom co najmniej 1 Tessen, a trafienie radiowozu z załogą to dodatkowo przestępstwo `assault`.

  Tessen „ostrożnie” (−11..−49) nie ściga: patrol zwalnia i jedzie za graczem ok. 10 s, bez heat.
- **Poziomy = heat 1–3**, z dzisiejszymi licznikami szukania i liczbą wsparcia:
  - **1:** jeden radiowóz z najbliższego patrolu jedzie do `lastKnown` z syreną, jedna jednostka wysiada (wsparcie 1, jak dziś). Bez taranowania i strzałów z okna.
  - **2:** dwa radiowozy. Gracz w aucie: pościg i obstawienie (offset pursuit). Pasażer strzela z okna bronią jednoręczną (drive-by ADR-0097) w ramach żetonów ataku ADR-0089, tylko gdy gracz strzelał. Gracz pieszo: dwie jednostki wysiadają.
  - **3:** trzy radiowozy: dwa w pościgu z PIT, jeden w blokadzie. Pieszo cztery jednostki (wsparcie 4).

  Różnice wobec wzorów: trzy poziomy zamiast pięciu gwiazdek GTA i CP2077, bez śmigłowca i odpowiednika MaxTac (drony Tessen mogą przyjść później), szukanie to dzisiejsze `searching` z `lastKnown` i licznikiem 20/30/40 s zamiast osobnego systemu. Jak w Watch Dogs minimapa pokazuje krąg szukania 150 m wokół `lastKnown`.
- **Sterowanie pościgiem:**
  - pursuit Reynoldsa z przewidywaniem: cel `p + v·T`, `T = min(3 s, d/(v_własna + 1))`;
  - path following po grafie pasów, gdy nie ma wzroku albo cel jest dalej niż 60 m;
  - obstacle avoidance i separacja 6 m między radiowozami;
  - wszystko przez `DriveInput`, na tej samej fizyce co gracz.
- **Blokada (poziom 3):** jedna jednostka jedzie A\* do skrzyżowania na przewidywanej trasie gracza, 120–250 m przed nim i poza kadrem. Staje w poprzek pasa, a załoga stoi za radiowozem jak za osłoną. Tylko na jezdni z miejscem. Ruch staje przed nią istniejącą regułą.
- **PIT (poziom 3, gracz w aucie):** gdy gracz jedzie 8–18 m/s (30–65 km/h), radiowóz jest obok zderzakiem przy tylnym narożniku (0,5–1,5 m w bok, ±0,5 m od tylnej osi), a przed nimi jest co najmniej 30 m prostej bez pieszych, radiowóz skręca w auto przez 0,6 s. Skutek liczą zderzenia brył z §3 pkt 11. Najwyżej raz na 20 s na jednostkę. Pieszego gracza radiowozy nie taranują: hamują przed nim i wysiadają.
- **Ucieczka i zgubienie:**
  - utrata wzroku włącza `searching`, a licznik 20/30/40 s obniża heat o poziom jak dziś;
  - radiowozy jadą do `lastKnown`, potem przeczesują pasy w 150 m (kolejność z `deriveRandom`);
  - wnętrza, metro i przejścia dla pieszych zrywają pościg radiowozów, a załogi szukają pieszo przy wejściu.
- **Koniec:** heat 0, jednostki wracają na trasy (`return`), załogi wsiadają. Aresztowania nie ma (gra go nie ma), śmierć działa jak dziś. Zniszczony radiowóz to −5 u Tessen i przestępstwo `assault`, jeśli ktoś widzi. Zabicie jednostki to `murder` jak dziś.
- **Droga głośna W-3 i „Tessen wrogo”:** flagi, czasy i liczności pościgu z ADR-0082 bez zmian, zmienia się tylko dojazd radiowozem. Przy Tessen ≤ −50 tablica dalej nie płaci (ADR-0091 §3a), a każdy patrol, który zobaczy gracza, podnosi heat 1 (pkt 2).
- **Balans pieszo i w aucie (strojenie w etapie 6, mediana co najmniej trzech ziaren):**
  - pieszo radiowóz jest osłoną i dowozem jednostek, walka zostaje w paśmie ADR-0089;
  - w aucie sportowym (230–310 km/h) gracz ucieka na prostych przed radiowozem (190–220 km/h, pytanie 9), a radiowóz dogania w ciasnych zakrętach, bo obraca się w miejscu;
  - cele do pomiaru: poziom 1 zgubiony autem w ≤ 60 s od startu na prostej, poziom 3 w 90–240 s, poziom 2 pieszo z kryjówką w ≤ 90 s.

- **Wsparcie pojazdem (decyzja użytkownika 13.12, `docs/decyzje.md`):** strzał przy radiowozie nie przywołuje nowego pieszego Tessen. Akcję zaczyna załoga tego radiowozu: wysiada, walczy i wzywa wsparcie. Każde wsparcie Tessen przyjeżdża pojazdem (radiowozy pościgu według poziomu), a pobliski patrol pieszy dołącza pieszo (dzisiejsze `sendSecurity`). Pieszy Tessen z wejść ochrony (ADR-0029) zostaje tylko tam, gdzie radiowóz nie dojedzie, do czasu wdrożenia dojazdu radiowozem do najbliższego pasa z marszem załogi (6b2), także przy W-3.

### 6. Przejęcie radiowozu
- **Kiedy:** pusty radiowóz, czyli załoga wysiadła albo zginęła, a radiowóz stoi wolniej niż 6 m/s w zasięgu 2,4 m. Podpowiedź `prompt.car.takePolice` („Take the patrol car” / „Przejmij radiowóz”). Bez wybijania szyby: radiowóz jest otwarty, a drzwi kierowcy otwierają się w górę jak w aucie sportowym (ADR-0097, drzwi nożycowe), więc klipy wsiadania zostają. Radiowozu z załogą w środku nie da się przejąć: załoga wysiada i walczy (pytanie 5).
- **Miejsce (etap 3):** najbliższy parking z OSM przy W-3, czyli McDonald's przy Turystycznej 1A (w1561106061). Do bramy pojazdów W-3 nie prowadzi żadna droga, ani w OSM, ani w grze. Radiowóz stojący na stałe na jezdni zablokowałby pas, bo ruch nie wymija aut z fizyką.
- **Kara:**
  - zawsze −5 u Tessen w chwili przejęcia, bo radiowóz ma lokalizator;
  - świadkowie zgłaszają `theft` (heat 1) zwykłą drogą ADR-0029;
  - gdy patrzy załoga, od razu heat 2;
  - przez 30 s po przejęciu lokalizator daje Tessenowi kontakt (`heatContact` z pozycją radiowozu), więc kradzież przy heat od razu prowadzi radiowozy do gracza;
  - trzy kradzieże od zera to −15, czyli postawa „ostrożnie”;
  - wartości do potwierdzenia (pytanie 4).
- **Zbliżenie i fotel:** własne `-hi` (do 12 tys. trójkątów, skóra 2048, decyzje 4.12), fotel kierowcy z mapy modelu na bryle `tessen-hover` (`driverSeat` per bryła, jak przy Datsunie), drzwi kierowcy wycięte `city_vehicle_doors`. Kabina z mapy źródła, a gdy fotel się nie zgadza z postacią, budowana `city_vehicle_cabin` jak w Porsche.
- **Prowadzenie:** te same wejścia co auto:
  - klawiatura: W/S ciąg i wsteczny, A/D odchylenie, spacja hamulec powietrzny;
  - pad: spusty, gałka, A;
  - dotyk: suwak skrętu, pedały, ręczny jako hamulec powietrzny;
  - klakson to syrena, przy której ruch zjeżdża na bok (bez przestępstwa);
  - HUD: prędkość, zamiast biegu „H”, zamiast obrotomierza pasek ciągu (prezenter `VehicleHud`, bez nowej intencji w UI).
- **Zapis:** w `cars` jak każde auto gracza (v55).

### 7. Wygląd, efekty i dźwięk
- **LOD-y:** `veh-tessen` blisko, `-lite` na telefon, `-far` i `-hi`, wypiekane `city_vehicle_looks` z budżetami wersji bliskich jak Porsche i Datsun. Flota dalej jest jedną wspólną siatką ruchu (ADR-0050), więc radiowóz w ruchu nie dodaje wywołań rysowania. Zbliżenie dodaje jedno, gdy jest pokazane, jak każdy wygląd (ADR-0097). Budżety telefonu (`phone-low`) i P-2 bez zmian, a bramka to wywołania i aktywne siatki (ADR-0046).
- **Barwy (pytanie 8):**
  - lakier w granacie Tessenu `#2f4a6b`;
  - pas LED w progach w czerwieni neonu „TESSEN” `#ff3030`;
  - napis TESSEN na drzwiach;
  - belka świateł na dachu czerwono-cyjanowa (`#ff3030` i `#45e8ff`);
  - pierścienie gondol świecą jak w źródle (komórki poświaty skóry, warstwa poświaty, bez nowego przebiegu).
- **Efekty:**
  - kołysanie ±3 cm w rendererze;
  - cień jak auta, który przy 0,6 m odrywa się od nadwozia i sam pokazuje zawis;
  - kurz i bryzgi spod gondoli jako jeden system cząstek na radiowóz najbliżej gracza, tylko w High (jak para na W-3), nad wodą bryzgi;
  - miganie belki w wersji bliskiej i w zbliżeniu, z daleka belka świeci stale.
- **Dźwięk ze źródła** (dźwięk przestrzenny w miejscu radiowozu, ADR-0111), z nagrań CC0 bez dźwięków zastępczych (decyzja 22.11: brak nagrania to cisza):
  - buczenie repulsorów, z wysokością od ciągu i głośnością od obciążenia gondol;
  - syrena dwutonowa;
  - drzwi i uderzenia z dźwięków auta;
  - zgrzyt gondoli przy dobiciu jak otarcie karoserii.

  Nagrań szuka etap 2 (buczenie) i etap 4 (syrena).
- **Licencja:** wiersz w README zestawu z CC-BY-SA 4.0, autorem i opisem zmian, wpis na ekranie „Autorzy” (ADR-0063, zmiana 4.12).

### 8. Testy (ADR-0046)
- **`sim`, podłoga testowa:**
  - zawis ±2 cm, postój zahamowany na zboczu 10%;
  - 0–100 w 4,5–6 s, prędkość maksymalna 190–220 km/h, hamowanie ze 100 km/h 33–45 m;
  - zakręt ze wspomaganiem: 0,6–0,85 g i poślizg ≤ 10°;
  - znaki (skręt w lewo obniża kurs, przechył do środka łuku);
  - krawężnik, schody, rampa i uskok z liczbami z prototypu jako dolnymi granicami;
  - piętra jak w teście G-1016 auta;
  - ściana przy 150 km/h bez tunelowania;
  - determinizm bajt w bajt;
  - koszt kroku wobec auta.
- **`sim`, Lublin:** przejęcie, kara i lokalizator, zapis i wczytanie w trakcie jazdy (v55), patrol na rozkładzie po wczytaniu, wezwanie do udaremnienia, wysiadanie i powrót, zapis w trakcie dojazdu (v56), poziomy pościgu, blokada poza kadrem, PIT tylko w warunkach, ucieczka, koniec. Testy z progami liczą medianę trzech ziaren.
- **`app` i `ui`:** HUD radiowozu, podpowiedź, syrena w dźwięku, dotyk jazdy.
- **Przeglądarka tylko do rysowania:** migawka radiowozu, scena z radiowozem w `npr-perf` z budżetami i telefon.

## Etapy (osobne PR-y; symulacja, ruch i zapis zawsze osobno)
Kolejność z briefu zmieniona w jednym miejscu: przejęcie idzie przed patrol. Gracz może wtedy jeździć radiowozem i stroić fizykę, zanim AI zacznie na niej polegać. Przejęcie potrzebuje tylko stojącego radiowozu.
1. **Kontrakty i fizyka zawisu** (`core`, `sim`): `VehicleModel` `tessen-hover`, `BodySpec` i `HoverSpec`, komponent napędu, `hover.ts`, testy z §8 na podłodze testowej, pomiar kosztu na podłodze Lublina. Bramka: testy, złote hashe bez zmian, koszt kroku zawisu nie wyższy od auta.
2. **Wygląd i zbliżenie** (`tools`, `engine`): wypiek Merc do `veh-tessen` z LOD-ami i `-hi`, barwy, poświata, kołysanie, fotel i drzwi, źródło w README i „Autorach”, buczenie repulsorów. Bramka: migawka obejrzana, budżety telefonu bez zmian, skan `vehicle-pieces` z kontrolą zbliżeń (luka z backlogu przy PR B).
3. **Przejęcie z karą i zapis v55** (`sim`, `app`, `ui`): jeden pusty radiowóz w stałym miejscu na najbliższym parkingu z OSM przy W-3 (McDonald's, Turystyczna 1A, w1561106061; do bramy pojazdów W-3 nie prowadzi żadna droga, przegląd `topography-curator`), kara, lokalizator, HUD, wejścia, migracja z testem. Bramka: test sesji przejęcia i jazdy, zapis w trakcie jazdy, test migracji.
4. **Patrol kinematyczny** (`sim`): trasy patroli, rozkład, ruch widzi radiowóz, reguła „Tessen wrogo” przy wzroku patrolu. Bez zmiany zapisu.
5. **Wezwania** (`sim`): graf pasów i A\*, kierowca AI przez `DriveInput`, stany od `respond` do `return`, załoga, syrena i ustępowanie ruchu, zapis v56. Bramka: zapis w trakcie dojazdu daje ten sam przebieg. Podzielone na 5a, 5b i 5c (zob. „Wykonanie (etap 5a)”).
6. **Pościg** (`sim`, `core`, dopisek ADR-0029): `securityAt` według pytania 3, poziomy, pursuit, zderzenia brył z PodRcr, PIT, blokada, szukanie z kręgiem na minimapie, pościg W-3 radiowozem, balans z medianą ziaren.
7. **Po etapie 6 (decyzja użytkownika 13.12, `docs/decyzje.md`), osobne PR-y:**
   - **7a cywilny Cyberpunk Hovercar:** rzadki pojazd w ruchu ulicznym, własna bryła kolizji i fizyka zawisu jak radiowóz, przejęcie jak każde auto. Najpierw pomiar skali pliku, zmniejszenie i LOD-y (87 tys. trójkątów), budżety telefonu bez zmian.
   - **7b drony zwiadowcze Tessenu:** na najwyższym poziomie pościgu 1–2 drony nad graczem utrzymują kontakt (`heatContact`) i podają pozycję radiowozom; nie strzelają; można je zestrzelić albo zhakować.
   - **7d quickhack na lokalizator** (wcześniej opisany jako 7c; numer 7c zajęły w PR-ze dronów quickhacki na drony): tylko w skradzionym radiowozie, za RAM kasuje resztę czasu lokalizatora, Tessen przechodzi do szukania, kara −5 zostaje. Nowy cel `vehicle` w `HackTargetKind` (`core`) wymaga dopisku do ADR przed budową (dopisek „Etap 7d (plan, 17.12)” niżej).

8. **Czyny nielegalne przy policji (polecenie użytkownika 16.12, `docs/decyzje.md`), osobne PR-y po 6b2 i 6c.** Patrol widzi czyn, gdy graczka jest w jego polu widzenia w zasięgu wzroku patrolu, tak jak przy dzisiejszym świadku-patrolu. Kamera Tessen widzi tak samo i podaje pozycję. Reakcja to zgłoszenie z heat Tessen i wsparcie według 6b: pojazdem, a pobliski patrol pieszy dołącza.
   - **8a kradzież auta przy policji:** kradzież auta z ulicy albo z parkingu, którą widzi patrol (pieszy albo radiowóz), daje heat 1 i od razu pościg. Najpierw ustalić, co dziś robi `offend(…, "theft")` w `vehicle-system.ts` i jakie ma świadki.
   - **8b radiowóz dołącza do pościgu:** gdy trwa pościg, a patrolujący radiowóz zobaczy graczkę albo jej auto, zgłasza się do bazy (zdarzenie i komunikat radia) i przechodzi do pościgu. Odświeża `lastKnown` i kontakt. Dołącza ponad `CHASE_UNITS` danego poziomu, do limitu `MAX_UNITS`.
   - **8c czyny w ruchu drogowym:**
     - strzelanie z jadącego auta: heat 2, pościg od razu radiowozami;
     - potrącenie pieszego i ucieczka: heat 1, a przy śmierci jak zabójstwo, heat 2;
     - taranowanie radiowozu albo policjanta autem: napaść na policję, heat 2;
     - niebezpieczna jazda przy patrolu (po chodniku, pod prąd, na czerwonym): heat 1, patrol próbuje zatrzymać.
   - **8d czyny pieszo:**
     - broń w ręku w zasięgu wzroku patrolu: najpierw ostrzeżenie, a po kilku sekundach bez schowania broni heat 1;
     - ucieczka przed kontrolą: patrol każe się zatrzymać (pieszo albo autem), graczka ucieka, więc heat 1 i pościg;
     - niszczenie mienia (rozbijanie aut, witryn, kamer miejskich): heat 1, a kamera Tessen podaje też pozycję;
     - włamanie do zaparkowanego auta albo bagażnika bez kradzieży auta: heat 1 przy świadku.
   - Nowe rodzaje w `CrimeKind` i `CRIME_HEAT` (`core`) to zmiana kontraktu, więc najpierw dopisek do tego ADR z listą rodzajów, potem budowa. Wartości heat to propozycje do strojenia z medianą ziaren, jak w etapie 6. Teksty dla gracza (ostrzeżenie, radio) w `i18n/{en,pl}`.

## Pytania do użytkownika (z rekomendacją)
1. **Drugi model.** Cyberpunk Hovercar jako rzadki cywilny hovercar na własnej bryle po etapie 6, czy pominąć? Rekomendacja: później, jako cywilny, bo jako radiowóz jest za duży i nie wygląda na lewitujący.
2. **Wysokość zawisu.** 0,6 m od spodu gondoli (spód nadwozia 0,73 m, dach 1,88 m), czy wyżej, 0,8–1,0 m? Rekomendacja: 0,6 m. Zawis jest wyraźny, a radiowóz zostaje w skali auta i mieści się pod wiaduktami.
3. **Kto ściga przy heat w mieście.** (A) Tessen we wszystkich dzielnicach, Hebi tylko jako gang, czy (B) Tessen na Nabrzeżu i radiowozy na głównych ulicach, a na Starym Mieście dalej Hebi? Rekomendacja: A, bo Tessen jest policją w całym mieście. **Rozstrzygnięte 13.12: A** (decyzja użytkownika „Tessen we wszystkich dzielnicach”, `docs/decyzje.md`). Wdrożenie to osobny PR po 6b (zob. „Wykonanie (etap 6b)”), bo zmienia złoty hash.
4. **Kara za przejęcie.** −5 u Tessen zawsze (lokalizator) i zwykłe zgłoszenie kradzieży przez świadków, z 30 s lokalizatora, czy kara tylko przy świadkach? Rekomendacja: zawsze −5, bo radiowóz ma lokalizator, a kradzież radiowozu ma kosztować.
5. **Radiowóz z załogą w środku.** Tylko pusty, czy też porwanie z wyciągnięciem załogi? Rekomendacja: tylko pusty. Załoga to uzbrojeni Tessen, więc wysiadają i walczą.
6. **Radiowóz a tablica przestępstw.** Przyjeżdża po udaremnieniu i na zgłoszenie, nie zabiera nagrody, czy czasem dociera pierwszy i rozwiązuje przestępstwo sam? Rekomendacja: nie zabiera nagrody (ADR-0091 płaci graczowi).
7. **Bystrzyca.** Radiowóz unosi się nad wodą z mniejszą przyczepnością, a NPC nie planują tras przez wodę, czy woda działa jak ściana? Rekomendacja: unosi się. Repulsory pchają od każdej powierzchni, a zjazd do rzeki i tak jest rzadki.
8. **Barwy.** Granat Tessenu z czerwonym LED i belką czerwono-cyjanową, czy biało-granatowe jak polska policja albo NCPD? Rekomendacja: granat Tessenu. To korporacyjna policja, a jej kolory już są w grze.
9. **Osiągi wobec auta gracza.** Radiowóz 190–220 km/h, wolniejszy od auta sportowego (230–310 km/h), ale zwrotniejszy, czy równie szybki? Rekomendacja: wolniejszy. Ucieczka autem na prostej daje grze sens, a zakręty i blokady wyrównują pościg.

## Złoty hash (decyzja użytkownika 13.12)
Dla całego tego ADR (etapy 6b, 6b2, 6c, 7, 8 i `securityAt`) zmianę złotego hasha `sim/test/determinism` i skrótów testów policji zatwierdza orkiestrator, gdy:
- weryfikator przyjął zmianę;
- commit podaje regułę, która zmienia hash;
- nową wartość wpisuje się ręcznie (`vitest -u`).

Autor podaje nową wartość z przyczyną, a wpisuje ją orkiestrator.

## Konsekwencje
- Nowa wartość `VehicleModel` wymaga wpisów wszędzie, gdzie jest `Record<VehicleModel, …>` (`VEHICLE_SIZE`, `VEHICLE_VARIANTS`, walidacja zapisu). TypeScript je wskaże.
- `traffic-system.ts` ma 667 linii, ponad limit 500. Logika patroli i wezwań idzie do własnych plików (`police-*.ts`), a do ruchu trafia najwyżej jedno wywołanie. `BabylonRenderer` ma 20 metod: efekty radiowozu wchodzą jako części floty i zbliżeń, bez nowej metody fasady.
- Gra dostaje pierwsze zderzenia dwóch brył z fizyką (port z PodRcr). To nowe miejsce na glitche (zakleszczenie, wystrzelenie), więc testy etapu 6 obejmują zderzenia czołowe, boczne i PIT przy 150 km/h.
- Kierowca AI na fizyce jest droższy i mniej przewidywalny niż ruch po rozkładzie. Stąd limit 3 jednostek i LOD symulacji.
- Zmiana ochrony przy heat (pytanie 3, A) zmienia testy dzielnic z Hebi jako ochroną. Ich asercje przechodzą na Tessen bez osłabiania.

## Czego nie sprawdzono
- Kosztu pytań o grunt Lublina w kroku zawisu (prototyp liczył na płaskiej podłodze) i czasu na prawdziwym telefonie.
- Wysokości gruntu nad Bystrzycą w `driveHeightAt` (czy to lustro wody z NMT, czy dno pod nim).
- Wymiarów kabiny Merca z bliska (fotel i dach wobec postaci 1,68 m) i jakości jego mapy po przeskalowaniu do skóry 2048.
- Prawdziwej skali Cyberpunk Hovercar (plik może nie być w metrach).
- Prototyp nie ma kolizji, hamulca powietrznego, AI ani pościgu. Liczby PIT, blokady i balansu są propozycją do pomiaru w etapie 6.
- Nagrań CC0 buczenia i syreny jeszcze nie wyszukano.

## Wykonanie (etap 1, 4.12)
Kontrakty w `core` i fizyka zawisu w `sim`, bez wyglądu, NPC, przejęcia i zapisu. Kod:
- `core/src/world/hover-spec.ts`: `HoverSpec`, `TESSEN_HOVER`, `propulsionOf`, `hoverSpec`, `bodySpec`, `hoverRest`; `BodySpec` w `vehicle-spec.ts`, `VehicleSpec` go rozszerza bez zmian w liczbach, a `driverSeat` bierze `BodySpec`;
- `sim/src/world/vehicle/body.ts`: wspólna bryła (bezwładność, `integrateBody`, `restOf`, `roofOf`), do której przeszło całkowanie z `substep` auta bez zmiany kolejności działań;
- `sim/src/world/vehicle/hover.ts` i `hover-state.ts`: repulsory, dobicie, ciąg i opory, siła boczna, odchylenie, trym w locie, hamulec powietrzny; `driveCar` wybiera napęd;
- kolizje, fotel, drzwi, czujnik cofania i ruch uliczny pytają `bodySpec` i `restOf` zamiast `vehicleSpec`;
- `worldGround.waterAt` (`overWater` w `drive-surface.ts`, `waterSurfaceAt` w `lublin/roads.ts`).

Odstępstwa od decyzji i doprecyzowania:
- **Stan napędu jako opcjonalny komponent, nie unia.** `CarState` ma pole `hover?: HoverState` (`repulsors`, `airBrake`, `water`, `hard`), a radiowóz ma puste `wheels`, `rpm` 0 i bieg 0. Unia `{ kind: "wheels" … } | { kind: "hover" … }` przeniosłaby ok. 60 odczytów `wheels`, `rpm` i `gear` w `sim`, `app` (dźwięk silnika, HUD), mapowaniu zapisu i testach do zawężeń typu, w etapie, który nie dotyka zapisu ani UI. Ten kształt jest dokładnie kształtem `CarSnapshot` z §2 dla v55 (puste koła, `rpm` 0, bieg 0, opcjonalne `repulsors` i `airBrake`), więc etap 3 dopisze tylko dwa pola. Napęd wybiera `propulsionOf(model)`.
- **`VEHICLE_MODELS` bez radiowozu.** Lista służy losowaniu wyglądów, testom brył i walidacji zapisu (`validate-cars`). Radiowóz wejdzie do niej z wyglądem `veh-tessen` (etap 2) i zapisem v55 (etap 3). Do tego czasu `VEHICLE_VARIANTS["tessen-hover"]` jest puste, a zapis z radiowozem nie przejdzie walidacji.
- **Ciężar wg dźwigni osi.** Środek masy leży 1,36 m za przednimi i 1,27 m przed tylnymi gondolami (pomiar modelu), więc kompensacja `m·g/4` na gondolę przechylała bryłę o 0,26° i radiowóz dryfował po pochyłości własnej siły (0,13 m/s po 3 s). Każda gondola niesie udział swojej osi z reguły dźwigni (przód 0,483, tył 0,517), jak `frontShare` auta.
- **Trym w locie (nowy, bez odpowiednika w prototypie).** Za krawędzią przód traci grunt pierwszy, a tył jeszcze pcha, więc z uskoku 3 m nos schodził o 20,7° i przednie gondole uderzały w grunt z prędkością 3,44 m/s, ponad próg szkody 2,5 m/s. Gondole poza zasięgiem obracają bryłę do poziomu (sprężyna 9/s² i tłumienie 6/s na przechyle i pochyleniu, w udziale gondol poza zasięgiem). Ruch środka masy dalej jest parabolą. PodRcr trzyma pod w locie poziomo tak samo (jego pochylenie tylko się rysuje). Sonda bez trymu: test uskoku pada.
- **Dobicie liczone na każdej gondoli**, z promienia (prototyp liczył je pod środkiem bryły, poziomo), więc jest ostrzejsze: uskok daje 0,75 m/s zamiast 1,92 m/s prototypu, a bez trymu 3,44 m/s.
- **Hamulec i postój.** Hamulec przy prędkości do 0,5 m/s to ciąg wsteczny do 12 m/s (ok. 38 km/h po oporach), ale nie na ręcznym, więc `HELD` przy wsiadaniu trzyma radiowóz w miejscu. Kotwica postoju (`holdStill`) trzyma go na ręcznym bez gazu, także przy wciśniętym hamulcu (`HELD`), bo na ręcznym hamulec nie daje ciągu wstecznego. Bez ręcznego go nie trzyma, bo hamulec przy postoju cofa. Weryfikator #1373 złapał wcześniejszy warunek („ręczny i bez hamulca”), przy którym radiowóz pod `HELD` zjeżdżał ze zbocza 10% o 6,9 m w 4 s; test postoju pod `HELD` pilnuje tego teraz. Sama kotwica nie wystarczała: łapie poniżej 0,2 m/s, a hamulec powietrzny był tylko oporem (0,09/s), słabszym od składowej ciężaru na zboczu. Pusty radiowóz pchnięty 0,3 m/s w dół zbocza 10% zjeżdżał 38 m, a postawiony na zboczu 15% ruszał przy osiadaniu (druga runda weryfikatora #1373). Dlatego hamulec powietrzny przy ziemi hamuje też poślizg po gruncie, jak hamulec koła: 16/s razy prędkość, najwyżej 4 m/s² (`airBrake.hold`), więcej niż ściąga zbocze 30%, a przy 16/s siła zrównuje się ze spadkiem 30% poniżej 0,2 m/s, więc kotwica łapie. Pusty radiowóz (nikt przy sterze) i trzymany (`HELD`, hamulec wciśnięty z ręcznym) hamuje tak przy każdej prędkości, jak zablokowane koła zaparkowanego auta. Kierowca na samym ręcznym dostaje tę siłę tylko poniżej 4 m/s, wygaszaną do 8 m/s, więc łuk na ręcznym zachowuje poślizg. Droga do tego: pierwsza wersja (do 1 m/s, wygaszana do 2 m/s, 8/s) puszczała radiowóz pchnięty od 2 m/s na 31–85 m (runda 3 weryfikacji #1373); druga (wygaszana do 8 m/s dla wszystkich, 12/s) od 7–8 m/s na ponad 100 m i pełzała na zboczu 25% (runda 4). Przyczyną było wygaszanie, potrzebne tylko kierowcy w łuku. Testy: pchnięcie 0,3–8 m/s w dół, w poprzek i w górę zboczy 5–30%, pusty i pod `HELD` (do 1 m/s staje w 0,5 m, szybciej w 30 m, potem stoi), postawienie na zboczu 15%, 20% i 30% (na ręcznym do 5 cm, pusty do 15 cm przy opadaniu do zawisu jałowego, potem stoi). Na kodzie z rundy 4 test pchnięcia pada (69 m). Do etapu 3 (prowadzenie): ręczny przy 6–10 m/s hamuje teraz mocno (z 10 m/s w łuku bez gazu 2 m/s po 3 s, wcześniej 5,3 m/s); łuki od 15 m/s bez zmian.
- **„Wspomaganie hamulca powietrznego” w `full`:** tył traci przy wysuniętym hamulcu 30% siły bocznej zamiast 60% (`assisted` 0,7 wobec `rearGrip` 0,4). Hamulec wysuwa się w ok. 0,17 s (6/s).
- **Uszkodzenia** osłabiają ciąg do przodu i do tyłu jak moment silnika (`enginePower`), a hamowanie ciągiem wstecznym zostaje pełne, jak hamulce auta. Repulsory wraku dalej pracują.

Stałe, w kolejności PodRcr → prototyp → etap 1:
- grawitacja 22 → 9,81 → 9,81 m/s²;
- sztywność zawisu 45 1/s² (ok. 1,07 Hz) → 1,2 Hz → 1,2 Hz (22,7 kN/m na gondolę); tłumienie 9 1/s (ok. 0,67 krytycznego) → 0,6 → 0,6 (3,6 kN·s/m na gondolę);
- zasięg 4,5 m → 1,8 m ponad zawis → 1,8 m; najniższy prześwit 0,5 m → 0,12 m → 0,12 m na każdej gondoli; największa siła 60 m/s² → 2,5 g na gondolę → 2,5 g;
- gondole: brak (jedna oś) → ±1,03 m w bok, 0,2 m pod środkiem masy, ±1,36 m wzdłuż → ±0,77 m w bok (rozstaw 1,54 m z pomiaru modelu), 0,45 m pod środkiem masy, +1,36 i −1,27 m wzdłuż;
- bryła 0,94 × 0,6 × 2,4 m pół-wymiarów → 1,12 × 0,64 × 2,30 m (szerokość z gondolami, wysokość od spodu gondoli do dachu, długość z `VEHICLE_SIZE`);
- ciąg 7 m/s² i 200 kW → 6,5 m/s² i 260 kW; opór liniowy 0,05 → 0,03 1/s; `Cd·A` 0,75 m² bez zmian; hamowanie 9 m/s² bez zmian;
- siła boczna: `lateralGrip` 2,6 1/s bez nasycenia → 3,2 1/s do 8,5 m/s² → bez zmian, w locie 25% (jak PodRcr), nad wodą 60%;
- odchylenie: `yawAccel` 9 rad/s², tłumienie 4,6 1/s, pełna skuteczność od 28 m/s, od 30% → 4,5 rad/s², 3 1/s, 12 m/s, od 35% → bez zmian, w locie 40% (PodRcr 50%), ze wspomaganiem regulator P 6 1/s do najwyżej 1,5 rad/s i 0,85 granicy siły bocznej;
- przechył 80° → ramię 0,45 m → 0,45 m;
- nowe: trym 9/s² i 6/s, hamulec powietrzny (opór × 3, tył × 0,4 albo × 0,7, 6/s), wsteczny 4 m/s² do 12 m/s.

Wyniki testów (`hover-physics`, `hover-lublin`, `hover-world`, `core/test/hover-spec`):
- zawis 0,600 m po spadku z 1,55 m, poziomo (pochylenie i przechył poniżej 0,002 rad); bez kierowcy 0,230 m i sen po sekundzie bez ruchu;
- 0–100 km/h w 4,67 s, prędkość maksymalna 212,6 km/h, hamowanie ze 100 km/h 41,6 m; obrót w miejscu 0,96 rad w 2 s;
- pełny skręt ze wspomaganiem: 0,75 g przy 54 i 90 km/h, poślizg 7,0° i 4,4°, przechył 4,8° do środka łuku (skręt w lewo obniża kurs, przechył ujemny); bez wspomagania 1,0 g, poślizg 60° przy 54 km/h i obrót przy 90 km/h;
- hamulec powietrzny w łuku z 72 km/h: po sekundzie 63,7 km/h i 8,1° poślizgu wobec 68,4 km/h i 5,6° bez niego; nad wodą poślizg boczny 4 m/s gaśnie wolniej (test);
- krawężnik 0,15 m przy 29 km/h: spód gondoli 0,48–0,63 m, pochylenie 2,8°; schody 12 × 0,17/0,30 m przy 11 km/h: wjeżdża, 0,20–0,86 m, pochylenie 32,9°, bez dobicia; rampa 12%: 0,55–0,65 m, 8,5°; uskok 3 m przy 54 km/h: lot, pochylenie do 5,3°, dobicie 0,75 m/s;
- ściana 0,25 m przy 150 km/h: przód bryły nie przechodzi za lico ściany, prędkość w ścianę 41,7 m/s; zrzut na dobicie z 8 m/s daje `VehicleHit` i szkodę;
- determinizm: dwa przebiegi bajt w bajt na schodach i na gruncie Lublina; złote hashe bez zmian.

**Koszt kroku (bramka etapu):** pytania o grunt na krok 60 Hz: radiowóz 81 (4 podkroki × 4 promienie × 5 wysokości i jedno pytanie o wodę), auto 143,9 (promienie i normalne gruntu). Czas kroku, mediana 7 serii (Krakowskie Przedmieście, 1800 kroków przy ok. 45 km/h, load 1,7–2,1 na 4 rdzeniach): Lublin auto 105,8 µs, radiowóz 54,0 µs; podłoga testowa auto 28,6 µs, radiowóz 9,8 µs. Test sprawdza liczbę pytań (deterministyczną), nie czas.

**Bystrzyca (pytanie 7):** `driveHeightAt` nad rzeką to teren NMT z podniesieniem nawierzchni wody (3 cm), czyli lustro wody tak, jak je rysujemy (rzeka położona na terenie): przy W-3 −30,57 m wobec `W3_WATER_Y` −30,6 m, a nie dno. Radiowóz wisi 0,6 m nad lustrem z siłą boczną × 0,6, a na moście nad rzeką jest na pomoście (`waterAt` fałsz). Wyjątek: basen W-3 to blok wody (`kind: "water"` na −30,6 m) nad dnem wykopanym do −31,6 m, więc tam `driveHeightAt` daje dno (−31,56 m), gondole wisiałyby ok. 0,36 m pod lustrem, a `waterAt` nie widzi wody. Basen leży za ogrodzeniem W-3; zgłoszenie dla etapu 3 i NPC.

Czego etap 1 nie sprawdził: czasu kroku na telefonie, kolizji radiowozu z prawdziwymi bryłami Lublina (kolizje są wspólne z autem i sprawdzone na ścianie testowej), wysokości dachu wobec stropów (P-1 ma 2,7 m, rampa 2,2 m, radiowóz 1,88 m; kolizji ze stropem nie ma ani auto, ani radiowóz), zachowania z wejściem z dotyku i pada.

## Wykonanie (etap 2, 5.12)
Wygląd, zbliżenie i buczenie radiowozu (`tools`, `engine`, `app`), bez zmian w `core`, `sim` i zapisie. Żaden radiowóz nie wyjeżdża jeszcze na ulicę, więc gracz widzi tylko nowy wpis na ekranie „Autorzy”.

Wzorce:
- **dyskretny LOD z budżetem trójkątów na poziom** (Luebke i in., „Level of Detail for 3D Graphics”, 2002), jak Porsche i Datsun. Różnica: telefon nie jest samą kwadryką (stawała na ok. 430 trójkątach przy otwartym, poszatkowanym nadwoziu źródła). Najpierw odpadają drobne części, potem gondole i lampy idą osobno, a reszta jest grupowana (`simplifySloppy`) i zwijana kwadryką do budżetu;
- **Type Object** (Nystrom, „Game Programming Patterns”): `VEHICLE_VARIANTS["tessen-hover"]` z jednym wyglądem `veh-tessen` i lakierem w `livery.paint`. Nie ma nowej klasy pojazdu w rendererze. Bryły nie ma w `VEHICLE_MODELS`, więc nie trafi do losowania aut cywilnych;
- **flota Flyweight** (ADR-0050): radiowóz jest kolejnym szablonem wspólnej siatki ruchu. Miganie belki to zakresy wierzchołków składane do punktu w `placeTemplate`, więc nie dodaje wywołania rysowania.

Wynik:
- **Wypiek** `tools/city_vehicle_hover.py` (z `_lods`, `_skin`, `_table`; `city_kit.py --hover` albo `--looks`):
  - Merc Hovercar wpasowany jedną skalą w 2,24 × 4,6 × 1,88 m, spody gondoli na zawisie 0,6 m;
  - stopy gondoli w zbliżeniu 0,5–1,6 cm od punktów repulsorów `TESSEN_HOVER`;
  - wypiek deterministyczny (dwa przebiegi, te same bajty), pliki Porsche i Datsuna bez zmian.
- **Trójkąty** (radiowóz wobec Porsche i Datsuna):
  - blisko 2498 (2461 i 2083);
  - telefon 337 (349 i 347);
  - daleko 120 (122 i 100);
  - zbliżenie 11 096 (11,7 i 11,8 tys.).

  Pliki: `veh-tessen.glb` 189 KB, `veh-tessen-hi.glb` 2,5 MB (skóra 2048 powiększona Lanczosem ze źródłowej 1024, większej nie ma).
- **Barwy** z `faction-colors.ts`:
  - lakier `#2f4a6b` w konwencji aut ulicy: kolor widziany, jak `PAINTS`, a pliki trzymają zapas na światło i kontur (szarość karoserii 0,6 w skórze zbliżenia, jak `city_vehicle_skin.BODY` Porsche i Datsuna, i próbka `paint` palety `#c8ccd4` w wersjach bliskich). Pierwsza wersja wyliczała tint tak, żeby albedo wyszło dokładnie `#2f4a6b`, i oświetlony bok wychodził 1,3–1,7 raza jaśniejszy od granatowego auta obok (#1378);
  - gwiazdy marki zamalowane, a wyblakłe refleksy żółtego lakieru dołączone do lakieru rozrostem obszaru od lakieru (seeded region growing, Adams i Bischof 1994) z maską ograniczającą (`PALE` w `city_vehicle_hover_table.py`). Bez tego na klapie zostawała gwiazda i krem źródła, oświetlony wprost i niebarwiony (#1378). Różnice wobec wzorca:
    - ziarnem jest cały lakier źródła (`is_paint`), a nie punkty ziarna; kryterium dołączenia to stała klasa barwy (jasny, ciepły albo szary, nasycenie do 0,35), a nie odległość od średniej obszaru;
    - maska dopuszcza tylko małe wyspy tej klasy (poniżej 200 tekseli źródła, sąsiedztwo 8), czyli refleksy i paski przy krawędziach paneli. Białe części źródła są tak samo blade, ale to duże wyspy: progi (ok. 3100 tekseli) i narożniki przedniego zderzaka (ok. 800) zostają białe;
    - region przedniego zderzaka (`keep`, ten sam prostokąt co w `REGIONS`) jest z rozrostu wyłączony w całości, bo biała warga i obwódki jego wlotów rozpadają się na wyspy różnej wielkości, po lewej i prawej stronie inaczej;
    - pierwsza poprawka (1c5832c7) rozrastała lakier bez maski. Zjadła wtedy połowę wargi, narożniki i progi: warga była w połowie granatowa, z prostym cięciem i białymi plamkami (białych tekseli w lakierze 940, przed nią 1). Z maską warga, narożniki i progi są jak w źródle, a klapa zostaje bez gwiazdy i kremu;
  - pilnują tego dwa testy:
    - rodzaj `vehicle-skin-remnant` skanu glitchy liczy jasne teksele oświetlone wprost (krem, żółć, biel, szarość), których otoczenie jest w co najmniej 70% lakierem. Plamka albo pasek wśród lakieru ma 0,7 i więcej, a brzeg i narożnik białej części 0,5–0,65. Wynik: skóra sprzed poprawek 169 tekseli, 1c5832c7 215, obecna 0, a Porsche, Datsun i cyber też 0;
    - `vehicle-hover-look` sprawdza udział białych tekseli w wardze, narożnikach i progach i ich symetrię lewa-prawa;
  - LED-y progów, napis TESSEN (zbliżenie), belka czerwona po stronie kierowcy i cyjanowa po drugiej, szczyt 1,88 m;
  - świecące pierścienie gondoli;
  - bez nowego materiału.
- **Kołysanie i belka** (`vehicle-hover-fx.ts`, tylko renderer, złote hashe bez zmian): ±3 cm co 1,6 s z fazą z id; połowy belki na zmianę po 0,45 s; z daleka belka świeci stale.
- **Fotel i drzwi:** kabina z narzędzia, drzwi kierowcy (skrzydło mewy) wycięte po linii, fotel w `extras.seat` pliku zbliżenia (biodra 1,01 m nad gruntem w zawisie, x −0,47, z −0,299 jak `driverSeat`).
- **Buczenie:** `hover-hum-loop.ogg` z Kenney Sci-fi Sounds (`spaceEngineLow_001`, CC0), pętla 4,6 s, 27 KB. Ton od ciągu, głośność od ugięcia gondoli, dźwięk przestrzenny (`emitterMix`, ADR-0111), jeden głos dla najbliższego radiowozu (`HoverHum`, `hoversHeard`).
- **Skan `vehicle-pieces`** obejmuje `tessen-hover` we wszystkich wersjach i w `-hi`: najniższy punkt mierzony od zawisu, fotel z pliku. Radiowóz jest czysty, a pełny skan bez nowych miejsc w bazie.
- **Budżety:** wywołania rysowania i aktywne siatki `phone-low` i P-2 bez zmian, bo nic nie wystawia bryły. Radiowóz w ruchu nie doda wywołań (wspólna siatka floty), a zbliżenie doda jedno, gdy jest pokazane, jak każdy wygląd (ADR-0097).

Odstępstwa od §7:
- **Kurz i bryzgi odłożone.** Osobny system cząstek to nowe wywołanie rysowania i nowa aktywna siatka przy radiowozie najbliżej gracza. Etap 2 nie wystawia radiowozu, więc nie da się zmierzyć ich kosztu w budżetach. Wracają z etapem 3 (przejęcie), z pomiarem `phone-low` i P-2.
- **Cień.** Auta floty nie rzucają cienia księżyca (`VehicleViews`, jak budynki zestawu), więc radiowóz też nie. Zawis pokazuje widoczna szczelina 0,6 m pod nadwoziem i świecące gondole. Plama cienia pod gondolami to osobna siatka i idzie razem z kurzem.
- **Wersja daleka** nie ma łat LED na progach (120 trójkątów), a telefon ma małą szczelinę w przednim nadkolu, widoczną tylko z bliska.

Dla etapu 3 (bez zmian w `sim` na tym etapie):
- `DRIVER_HIPS` symulacji daje biodra auta 0,33 m, pod podłogą kabiny radiowozu (0,8 m); radiowóz potrzebuje 1,01 m z `extras.seat`;
- pusty radiowóz rysuje się poprawnie: gondole 0,23 m nad gruntem, na zawisie jałowym. Przesunięcie `restOf` o 0,37 m wobec zawisu z kierowcą dotyczy tylko podłogi i fotela w `sim` (`world-car.ts`, `car-act.ts`);
- `hover-audio.ts` liczy obciążenie gondoli od zawisu z kierowcą, więc pusty radiowóz na 0,23 m ma ugięcie 0,77 i buczy prawie najgłośniej. Dla pustego trzeba liczyć od zawisu jałowego;
- górna krawędź szyby jest tylko 3–6° nad okiem kierowcy (oko 1,68 m, dach od środka 1,73 m przy z 0,2), co jest ryzykiem dla widoku z kabiny;
- `EngineSound` nie ma pól radiowozu; buczenie jest osobnym głosem, więc etap 3 ustala, co w radiowozie gracza gra dźwięk silnika auta (rpm 0, bieg 0);
- radiowozu nie ma w `VEHICLE_MODELS` ani w zapisie v55;
- kurz, bryzgi i plama cienia z pomiarem budżetów.

Czego etap 2 nie sprawdził: wyglądu na prawdziwym telefonie (tylko `VEHICLE_QUALITY=low` pod SwiftShaderem), buczenia na słuch w grze (testy na fałszywym `AudioContext`), radiowozu w ruchu w mieście (żaden nie jeździ).

## Wykonanie (etap 3, 6.12)
Przejęcie pustego radiowozu z karą, prowadzenie i zapis v55 (`core`, `sim`, `persistence`, `app`, katalogi tekstów). Bez zmian w rendererze i kontraktach `ports`, `events`, `commands`.

Wzorce:
- **State** (GoF; Nystrom, „Game Programming Patterns”) dla trybu jazdy: `drive-mode.ts` ma dwa obiekty trybu, koła i repulsory. Auto przekazuje im wszystko, co zależy od napędu:
  - podkroki;
  - kotwicę postoju (`braked`);
  - grunt pod nadwoziem (`groundUnder`);
  - postój na czterech (`stands`);
  - bieg i pasek na desce.

  Wcześniej `step.ts` i `world-car.ts` pytały `car.hover` w kilku miejscach. Różnica wobec wzorca: auto nie zmienia trybu w trakcie życia. Tryb wynika z typu (`propulsionOf`), więc w praktyce to Strategy wybierana przez Type Object. Zmienia się tylko stan trybu (`HoverState`). Gdy go brak (auto zbudowane albo wczytane bez niego), powstaje w pierwszym kroku. Dzięki temu `driveCar` nie liczy już po cichu kołami, których radiowóz nie ma.
- **Type Object** (Nystrom) dla wariantu pojazdu: `HoverSpec` i `BodySpec` jako dane. Biodra kierowcy (`BodySpec.hips`, 1,01 m z `extras.seat` zbliżenia) to pole bryły, a nie stała `DRIVER_HIPS`. Różnica: pole jest opcjonalne, a auta na kołach zostają przy 0,33 m, bo ich kabiny są skrojone pod tę stałą.
- **Migracja zapisu jako łańcuch wersji** (Memento z wersjonowaniem schematu, jak `MIGRATIONS` od v1): v54 → v55 zmienia tylko numer. Starszy zapis nie ma radiowozu, a nowe pola `CarSnapshot` są opcjonalne:
  - `repulsors`: ugięcie każdej gondoli, null poza zasięgiem;
  - `airBrake`: stan hamulca powietrznego;
  - `locator`: sekundy lokalizatora.

  Różnica wobec Memento: migawka nie zapisuje `manned`. Przy wczytaniu wynika ono z `driving`, bo radiowóz wczytany w trakcie jazdy jest prowadzony, a każdy inny stoi pusty.

Wynik:
- **Miejsce:** najbliższy parking z OSM przy W-3, czyli McDonald's przy Turystycznej 1A (w1561106061, w grze `carParks` kafla 10_1). Punkt (2680,5; 321,0), yaw 2,52, chunk `nabrzeze-1-1`:
  - stanowisko w poprzek pasa parkingu wzdłuż północno-zachodniej ściany baru, przodem do ściany: środek 4,6 m od niej, nos 2,3 m;
  - cały obrys radiowozu leży w obrysie parkingu;
  - grunt płaski (0,13 m na 5 m);
  - w promieniu 0,5 m od obrysu nie ma żadnej bryły i żadnego zaparkowanego auta;
  - 114 m od bramy pojazdów W-3, 43 m od pasów Turystycznej.

  Powód: do bramy pojazdów W-3 nie prowadzi żadna droga, ani w OSM, ani w grze. Biuro leży za ogrodzeniem i szlabanem 1,1 m, więc radiowóz w strefie byłby uwięziony. Radiowóz stojący na stałe na jezdni blokuje pas, bo ruch nie wymija aut z fizyką.

  Pierwsze miejsce, (2584,9; 308,2), odrzucił przegląd kuratora #1440. Wypadało na środku jedynego pasa bezimiennej łącznicy w40052407 (BDOT10k: droga wewnętrzna 6,2 m), a nie przy krawężniku Turystycznej. Po poprawce T-047 zrobiłby tam trwały korek.

  Asfalt alejki w1561106063 i pętli w1561106064 wokół baru jest w grze, ale bez danych alejek, a ich połączenie z drogami Leclerca leży za wschodnią krawędzią mapy (x 2700). Radiowóz wyjeżdża więc tyłem na alejkę i dalej przez trawnik w826241765 (trawa także w OSM) na jezdnię Turystycznej, co sprawdza test sesji (przegląd kuratora k1440 r2). Na etap 5: graf pasów i A\* nie mają tu alejki, więc powrót radiowozu prowadzonego przez AI na to miejsce wymaga wiersza T o celowym przejeździe przez trawnik albo innego stanowiska.
- **Obecność:** radiowóz jest w świecie, gdy jego chunk jest wczytany i nie ma flagi `police-car-taken:turystyczna`. Ma stały id 3 979 000, spoza zakresu aut gracza, więc nie trafia do zapisu, a po wczytaniu stoi na nowo. Stoi na zawisie jałowym i po osiadaniu zasypia.
- **Przejęcie** (`takePolice` w `vehicle-system`):
  - warunki: radiowóz pusty, wolniej niż 6 m/s, gracz najwyżej 2,4 m od jego boku;
  - podpowiedź `prompt.car.takePolice`, w kolejności po aucie własnym i aucie z ulicy, przed zaparkowanym;
  - klipy wsiadania aut, drzwi kierowcy w górę;
  - `VehicleEntered.from` = `"parked"`, bez zmiany unii zdarzeń.
- **Kara:**
  - zawsze −5 u Tessenu, przyczyna reputacji `police-car-taken`;
  - `theft` przez świadków zwykłą drogą ADR-0029;
  - patrol Tessenu, który widzi przejęcie, od razu podnosi heat do 2 (`Offence.seenBySecurity`, `heatAtLeast`);
  - przez 30 s lokalizator daje Tessenowi kontakt z pozycją radiowozu (`heatContact` w miejsce `heatLost`), potem zaczyna się szukanie.
- **Długi etapu 2:**
  - biodra 1,01 m;
  - grunt pod pustym radiowozem: zawis minus średnie ugięcie gondoli, 0,000 m od jezdni zamiast 0,370 m pod nią. Używają go podejście do drzwi, wysiadanie, kolizje i `carPose.floor`. Pochodzenie modelu dla renderera bez zmian;
  - `hover-audio` liczy ugięcie od zawisu, który radiowóz trzyma. Pusty osiadły ma 0, wcześniej 0,77;
  - `EngineSound` w radiowozie: brak pętli silnika auta (`engineOf` = null) i brak „engine-stop” przy wysiadaniu. Jazdę słychać jako buczenie repulsorów;
  - skok siły postojowej przy hamulcu 0,5 wygładzony, udział rośnie z pedałem od 0,5 do 1. Z 10 m/s na ręcznym po 0,4 s: hamulec 0,49 daje 7,845 m/s, a 0,51 daje 7,744 m/s. Wcześniej 0,51 dawało 6,430;
  - mocny ręczny przy 6–10 m/s: pomiar bez poprawki, opisany niżej.
- **Ręczny przy 6–10 m/s** (pełny skręt, bez gazu, prędkość po 1 s): radiowóz z 6/8/10 m/s ma 2,4/6,4/8,7 m/s, sedan i Datsun 1,4/2,9/4,7 m/s. Prosto do zatrzymania radiowóz z 10 m/s jedzie 35,5 m, sedan 10,4 m. Hamulec powietrzny traci więc mniej prędkości niż ręczny auta, a prowadzenie gracza nie potrzebuje poprawki. Test pilnuje tej kolejności.
- **HUD** przez `VehicleHud` bez nowej intencji w UI: prędkość, „H” zamiast biegu, pasek ciągu (|gaz| albo hamulec) zamiast obrotomierza.

Odstępstwa:
- **Syrena odłożona.** Klakson zostaje klaksonem. Brak nagrania syreny na licencji ADR-u (decyzja 22.11: bez nagrania cisza). Do tego `aside` ruchu ulicznego reaguje tylko na ciało gracza (`roomBeforePlayerCars`), więc zjazd na bok przed radiowozem wymaga zmiany w ruchu. Wraca z etapem 5 (wezwania), razem z ustępowaniem ruchu.
- **Kurz, bryzgi i plama cienia zostają w długu.** Żadna scena budżetów nie ma radiowozu w kadrze:
  - `phone-low` (239 wywołań, 151 siatek, 1,4 mln trójkątów) stoi na deptaku;
  - `alchemia-p2` (216, 80) jest pod ziemią w Alchemii;
  - `w3-zewnatrz` (188, 82, wykorzystany do końca) wczytuje tylko `nabrzeze-0-1` i `nabrzeze-w3`, bez chunka radiowozu.

  Pomiar w tych scenach dałby zero i nie pokazałby kosztu. Koszt z etapu 2: system cząstek to co najmniej jedno wywołanie i jedna aktywna siatka, plama cienia to druga siatka. Najpierw scena budżetu z radiowozem w kadrze (np. parking przy McDonald's), potem efekty z pomiarem. Scena `w3-hala` wczytuje chunk radiowozu (radiowóz ok. 130 m od kamery, za ścianami hali), a lokalny pomiar `npr-perf` mieści się w budżecie.
- **Każdy patrol Tessenu, który widzi przejęcie, liczy się jako załoga.** Załóg jeszcze nie ma (etapy 4–6), a sztuczny strażnik Tessenu w teście pokazuje regułę. Na Nabrzeżu ochroną jest Tessen (`securityAt`).
- **Tylko jeden radiowóz w świecie.** Stoi w stałym miejscu, bez patroli i załogi. Radiowozu z załogą nie da się przejąć (pytanie 5), ale takiego jeszcze nie ma.

Testy:
- `sim/test/hover-stage3`: biodra, grunt pod pustym, auto bez stanu zawisu, deska, hamulec przy 0,5, ręczny wobec sedana;
- `sim/test/police-car`: stanowisko w obrysie parkingu, z dala od pasów, brył i zaparkowanych aut, płaski grunt, sen, wyładowanie chunka, kara, flaga, droga do drzwi po gruncie, strażnik Tessenu i heat 2;
- `persistence/test/police-car-save`: migracja v54 → v55, kodek i walidacja;
- `app/test/police-car-session`: podpowiedź, kara, lokalizator przez 30 s i potem szukanie, HUD „H”, brak silnika auta, wyjazd z parkingu na jezdnię Turystycznej bez zakleszczenia, zapis i wczytanie w trakcie jazdy z tym samym przebiegiem bit w bit;
- `app/test/hover-audio`: pusty radiowóz.

Każdy test pada bez swojej poprawki. Złoty hash podłogi testowej zmienił się z c5a73c8e na 3e2e2aaf tylko przez numer wersji zapisu.

Czego etap 3 nie sprawdził:
- wsiadania na 1,01 m w przeglądarce: klip i kabina pod tę wysokość fotela mogą wymagać pracy w rendererze;
- telefonu;
- buczenia na słuch;
- zrzutu z gry na parkingu i porównania z ortofoto (kurator #1440 przejrzał miejsce na danych OSM, BDOT10k i kaflu).

## Wykonanie (etap 4, 6.12)
Patrol kinematyczny radiowozów Tessenu (`core`, `sim`, buczenie w `app`), bez zmian w zapisie, rendererze i kontraktach `ports`, `events`, `commands`.

Wzorce:
- **Rozkład jako czysta funkcja czasu** (deterministic schedule, jak `vehiclePlan` ruchu, ADR-0050; Update Method z pominięciem stanu, Nystrom, „Game Programming Patterns”): gdzie jest patrol, to funkcja ziarna i zegara (`patrolAt`, `patrolPlan` w `world/police-patrol.ts`). Różnica wobec Update Method: nikt nie krokuje patrolu poza zasięgiem ruchu wokół gracza, więc nie ma stanu do zapisu. Po wczytaniu patrol wraca tam, gdzie stawia go rozkład.
- **Patrol po punktach drogi** (waypoint patrol, Millington, „AI for Games”, ścieżki patrolowe): punktami są pasy `TRAFFIC_ROUTES`. Różnica: patrol nie wybiera następnego punktu ani nie przerywa trasy na szukanie. Jedzie pasem jak auto ruchu, a przy gracza robi tylko to, co mówi reguła z `core`. Wezwania (stan `respond`) to etap 5.
- **Wzrok strażnika** (ADR-0069, strażnik ADR-0089): stożek, `near` i kucanie strażnika Tessenu (`sightOf("tessen_guard")`), czysta linia z oczu załogi (1,6 m nad jezdnią) do klatki piersiowej gracza, podejrzliwość, która rośnie szybciej z bliska i opada poza wzrokiem. Różnice: zasięg 40 m zamiast 18 m strażnika pieszo, przebranie Tessenu (ADR-0033) chowa gracza tak jak przed strażnikiem, a przy pościgu Tessenu załoga widzi gracza od razu, jak zaalarmowany strażnik.

Wynik:
- **Trasy patroli** (`patrolBeats`): w każdej dzielnicy z pasami aut dwa pasy z `TRAFFIC_ROUTES`, które wracają do swojego początku (pętla albo zawrót przy ślepym końcu), potem najdłuższe, nigdy dwa na jednej ulicy. Pasy tylko `cars`, bez własnej jezdni (`ownWay`, rampa Alchemii) i bez przejścia na inny pas (`then`), co najmniej 150 m. Czas okrążenia dla ziarna 3 (prędkość pasa zależy od ziarna, 0,88–1 prędkości ulicy):
  - Śródmieście (`shinsekai-7`): Staszica, zawrót przy ślepym końcu, 300 m, 7,1 m/s, 42 s; pętla Bajkowskiego na południe od deptaka (T-324), 277 m, 6,7 m/s, 41 s;
  - Podzamcze (`targ`): Plac Zamkowy, zawrót, 325 m, 7,1 m/s, 46 s; Słowikowskiego, zawrót, 252 m, 7,1 m/s, 35 s;
  - Nabrzeże (`doki`): Turystyczna, 609 m, 11,3 m/s, 54 s; Grafa, 480 m, 11,7 m/s, 41 s. Na Nabrzeżu żaden pas nie wraca do początku, więc są to dwa najdłuższe. Na końcu pasu radiowóz znika poza wzrokiem i wraca na początek, jak każde auto ruchu.
- **Rozkład** (`patrolPlan`): prędkość pasa (ta sama, którą jeżdżą wszystkie auta pasa) i start w połowie najszerszej luki między autami pasa przy pełnym ruchu. Radiowóz nigdy nie pojawia się na aucie swojego pasa i nie dogania go. Patrol jeździ o każdej porze, niezależnie od liczby aut z `TRAFFIC_BY_HOUR`.
- **Id:** `PATROL_ID_BASE` 3 978 000 + numer trasy: nad blokami pasów ruchu (3 000 000 + 32 na pas, dziś 108 pasów), pod radiowozem z parkingu (3 979 000) i przechodniami (3 980 000), poza slotami kafli (od 100 000 000). Nie ma zapisu, więc numer trasy może się zmienić razem z siecią pasów.
- **Ruch widzi radiowóz:** w zasięgu ruchu wokół gracza (`TRAFFIC_RANGE`) patrol jest jednym z aut `traffic-system`, z tym samym przyjściem poza wzrokiem (`SEEN_SHARE`), kolejką za poprzednikiem (Gipps), pierwszeństwem na skrzyżowaniach, wymijaniem gracza na pasie i `RESYNC`. Auta ruchu stają za nim jak za każdym autem: w teście najmniejsza luka nadwozi za radiowozem, który stoi za graczem, to mediana 3,5 m z trzech ziaren (3, 5 i 9: 3,9; 3,5; 17,4 m; przy ziarnie 7 radiowóz wjeżdża na ulicę dopiero po 16 s, bo trzyma go auto sąsiedniego pasa). Do ruchu doszły: plan patrolu w miejsce `vehiclePlan` (`planOf`), przyjście patroli w `comeAndGo` (wspólne `admit` dla aut i patroli, bez zmiany kolejności dla aut ruchu), patrol nie znika z pasa po godzinie, nie panikuje po strzale (reakcja przyjdzie z wezwaniami) i jedzie najwyżej tak szybko, jak pozwala mu straż (`cap`). Radiowozu z patrolu nie da się przejąć (`carToTake`, pytanie 5).
- **Reguła w `core`** (`core/src/crime/patrol.ts`): `patrolReaction(tessen)` daje „wanted” przy ≤ −50, „follow” przy −11..−49 i „none” poza tym. `wantedSighting(heat, tessen, at)` daje heat 1 z Tessenem, kontaktem i licznikiem jak zgłoszenie, ale bez przestępstwa i bez nowego zdarzenia (`HeatChanged` jak dziś). Przy heat już podniesionym nic nie zmienia. Stałe: `PATROL_SIGHT` 40 m, `PATROL_FOLLOW_SECONDS` 10 s, `PATROL_FOLLOW_REST` 60 s, `WANTED_SIGHTING_HEAT` 1. To pakiet `core` poza `ports`, `events` i `commands`, więc granice się nie zmieniają. Reguła jest w `core`, bo tam są liczby pętli przestępstw ADR-0029 (`reportCrime`, `heatAtLeast`), a symulacja decyduje tylko, kto co widzi.
- **Straż patrolu** (`patrolWatchSystem`, zaraz po ruchu, przed systemem przestępstw): podejrzliwość załogi, „wanted” podnosi heat przez `wantedSighting`, „follow” przez 10 s ogranicza prędkość radiowozu (12 m za graczem, gdy jest przed nim na jego drodze, inaczej pełzanie 2 m/s), a potem przez 60 s nie powtarza. W tym czasie patrol nie ma rozkładu, więc nie skacze na niego za plecami gracza. Po końcu wraca na rozkład: poza wzrokiem od razu (`RESYNC`), na oczach gracza doganiając. Przy pościgu Tessenu załoga, która widzi gracza, daje kontakt w `hunterContact`. Bez tego heat z widoku patrolu przechodziłby w następnym kroku w szukanie, a patrol podnosiłby go co krok.
- **Buczenie** (`hoversHeard` w `app`): patrol brzmi jak radiowóz na zawisie bez obciążenia gondoli, a ciąg to jego prędkość przez 30 m/s. Wcześniej `HoverHum` słyszał tylko auta z fizyką.
- **Renderer bez zmian:** patrol ma `view` `tessen-hover` z wyglądem `veh-tessen` floty (etap 2), więc nie dodaje wywołań rysowania. `e2e/npr-perf` przechodzi bez zmian budżetów i migawki (14 testów, w tym W-3 z mostu i telefon na deptaku, najbliżej tras Nabrzeża i pętli Bajkowskiego).
- **Koszt kroku:** w trzech miejscach na trasach patroli (x, z: 2581, 338; 205, 120; 735, 286; ziarno 3, ruch „high”, 3 × 1200 kroków) jeździ 1–1,8 radiowozu obok 17–72 aut ruchu. Pomiar w jednym procesie, patrole włączone i wyłączone przez podmianę `patrolBeats` (pary przeplatane): mediana 3925 ms z patrolami wobec 4085 ms bez (5 par) i 4527 ms wobec 4460 ms (4 pary), czyli różnica w szumie. Sam `patrolWatchSystem` kosztuje 2,5 µs na krok przy dwóch patrolach (0,2% kroku). `pnpm bench:ab origin/main` dawał najpierw +11,0% i +7,6% (weryfikator: +8,6%). Przyczyna (weryfikacja PR #1444): pole `patrol` doklejane spreadem tylko radiowozom dawało stanowi pojazdu dwie mapy V8, a `lookAhead` (każde auto razy każde) czytał oba kształty. Pomiar w procesie tego nie widział, bo podmiana `patrolBeats` zostawiała jeden kształt. Teraz `patrol: PatrolWatch | null` jest w każdym literale (`null` u aut pasa): `bench:ab origin/main HEAD` −2,2% (4374 → 4359 ms, 8 par przeplatanych, obciążenie 1,1–1,9; rozrzut −14…+20%, połowa par −5,3…+2,6%), czyli w granicach kosztu 1–1,8 auta więcej na trasach patroli (weryfikator z polem zawsze obecnym: +2,8%).

Odstępstwa:
- **Sześć patroli zamiast ośmiu.** Stare Miasto (`kanal`) nie ma pasów aut (ADR-0050: tylko dostawy), a trasy przez Rynek i deptaki odpadają. Jego skraj obsługują pętla Bajkowskiego i Plac Zamkowy. Zasada „Deptaki i Stare Miasto” z §4 (radiowóz staje na jezdni, a załoga idzie pieszo) przychodzi z wezwaniami w etapie 5.
- **Nieufny patrol nie zjeżdża z pasa za graczem.** Jedzie kinematycznie swoim pasem, więc „jedzie za graczem” znaczy: zwalnia i trzyma się 12 m za nią, gdy jest na jego drodze. Gdy gracz stoi na pasie, radiowóz stoi za nią 10 s i nie wymija jej, choć auto ruchu wymija po 2,5 s. Jazda za graczem poza pasem wymaga kierowcy AI (etap 5).
- **Podejrzliwość jak u strażnika.** §5 mówi tylko „patrol widzi gracza”. Natychmiastowy heat od mignięcia z jadącego auta byłby niesprawiedliwy, więc załoga potrzebuje od ok. 2,4 s (10 m) do 4,7 s (40 m) wzroku, jak strażnik pieszo (ADR-0069).

Testy:
- `core/test/patrol-sighting`: reakcje według reputacji, heat 1 przy wrogości, brak heat przy nieufności i neutralności, heat już podniesiony bez zmian;
- `sim/test/police-patrol`: trasy (po dwie w trzech dzielnicach, żadna na Starym Mieście, ponad 100 m od Rynku i deptaka, wzdłuż pasa dostaw najwyżej 8 m, czyli tylko skrzyżowanie), id, rozkład (radiowóz na rozkładzie, zapis bajt w bajt równy zapisowi tej samej gry bez ruchu, po wczytaniu ta sama pozycja), wrogo (heat 1 Tessen, jedno `HeatChanged`, bez `CrimeReported`, kontakt utrzymany), poza wzrokiem (nic), w nocy (o 3:00 pas Staszicy nie ma swoich aut, radiowóz zostaje tą samą encją), nieufnie (10 s za graczem bez heat, potem `RESYNC` poza wzrokiem), neutralnie (nic, bez promieni wzroku), odstęp ruchu za patrolem i brak przejęcia (mediana trzech ziaren);
- `app/test/hover-audio`: buczenie patroli.

Złote hashe bez zmian: podłoga testowa nie ma pasów ruchu, a testy bez ruchu (`traffic: "off"`) nie mają patroli.

### Dopisek: patrole przy ruchu „off” (G-1147, decyzja użytkownika 6.12)
Patrol jeździł tylko w zasięgu ruchu (`TRAFFIC_RANGE[gęstość].radius`), więc przy gęstości „off” (promień 0) nie było go wcale, a heat od widoku patrolu zależał od ustawienia wydajności. Teraz ruch prowadzi patrol w stałym promieniu `PATROL_RADIUS` (260 m, zasięg pełnego ruchu, pierścień pełnej fizyki z §4) przy każdej gęstości. Gęstość ustala już tylko liczbę i zasięg zwykłych aut. Ten sam promień patrolu obowiązuje we wszystkich regułach „poza wzrokiem” (przyjście, odejście daleko, `RESYNC`, koniec pasa), więc przy „off” patrol też nie znika ani nie skacze na oczach gracza.

Wzorzec: **LOD symulacji (AI LOD)** z osobnym zasięgiem dla aktorów ważnych dla rozgrywki (Brockington, „Level of Detail AI for a Large Role-Playing Game”, AI Game Programming Wisdom, 2002; Sunshine-Hill, „Alibi Generation: Fooling All the Players All the Time”, Game AI Pro, 2013). W grach z ruchem ulicznym gęstość populacji (ustawienie grafiki) zmniejsza tylko ruch tła, a jednostki misji i policja nie podlegają jej odcinaniu. Różnice: poza promieniem patrol nie ma tańszego poziomu symulacji, bo jego miejsce wynika z rozkładu (czysta funkcja ziarna i zegara), więc LOD ma dwa poziomy: pełny ruch w promieniu albo sam rozkład. Promień jest jeden i stały, bez stopni odległości.

Wynik (`sim/test/police-patrol`, ziarna 3, 5 i 9): przy „off” radiowóz Turystycznej wjeżdża na ulicę i jedzie dalej pasem (przed poprawką 0 m na sekundę we wszystkich trzech ziarnach). Heat 1 przy wrogim Tessenie przychodzi po tylu samych krokach co przy pełnym ruchu (161–197 kroków, gdy patrol wjeżdża w tym samym kroku), a przed poprawką nie przychodził wcale. Testy z ruchem „off” w Lublinie mają teraz patrole w promieniu 260 m od gracza.

## Wykonanie (etap 5a, 6.12)
Etap 5 jest podzielony na trzy PR-y (symulacja, ruch i zapis osobno, jak w „Etapach”):
- **5a (ten):** graf pasów, A\*, kierowca AI przez `DriveInput`, stany od `respond` do `return`, LOD jednostki. Bez zmiany zapisu, kontraktów `ports`, `events`, `commands` i renderera.
- **5b:** zapis jednostek w akcji, następna wolna wersja schematu (dziś 56, chyba że wcześniej zajmie ją ADR-0119 E1), migracja z testem i bramka „zapis w trakcie dojazdu daje ten sam przebieg”. Do tego załoga (dwóch `tessen_guard` przy `dismount` i `engage`), bo to ciała, które trzeba zapisać.
- **5c:** syrena jako zdarzenie, prędkość pasa × 1,4 i ustępowanie ruchu (`aside`).

Wzorce i różnice:
- **A\*** (Hart, Nilsson, Raphael, „A Formal Basis for the Heuristic Determination of Minimum Cost Paths”, 1968; Millington, „AI for Games”, rozdz. 4) po grafie pasów (`world/police-lanes.ts`). Koszt to czas: długość pasa przez jego prędkość, łuki 4 m/s. Heurystyka to odległość w linii prostej przez największą prędkość w sieci (12,98 m/s), więc jest dopuszczalna. Remis rozstrzyga mniejsze id węzła, kopiec binarny. Różnica wobec §4: pasy `TRAFFIC_ROUTES` nigdy się nie rozgałęziają, a `traffic-junctions.ts` zna tylko łuki w obrębie jednej trasy. Węzłami są więc punkty na pasach, w których jeden pas spotyka drugi. Szukanie idzie z próbkami co 2 m po obu pasach: najwyżej 10 m odstępu, przy końcu pasa A albo początku pasa B do 30 m. Spotkania leżą najmniej 40 m od siebie, kierunki muszą się różnić (nie przeciwne, nie równoległe w środku pasa). Krawędziami są odcinki pasów między węzłami oraz łuki Béziera między pasami: przycięte do 14 m w tył i w przód, o promieniu co najmniej 3 m, w całości na jezdni (`onCarriageway`). Graf budowany leniwie przy pierwszym wezwaniu: 78 pasów aut (bez `ownWay`), 563 węzły, 773 krawędzie, w tym 285 łuków. Budowa trwa 0,65–1,6 s, zależnie od obciążenia maszyny. Zapytanie A\* zajmuje mediana 0,19 ms, najwyżej 8,9 ms (36 par tras patroli).
- **Wyszukiwanie wstecz** (Dijkstra po odwróconym grafie, `startsToward`): skąd może przyjść nowa jednostka, 120–260 m drogi przed celem. Liczy długość, a A\* czas, więc droga A\* jest nie krótsza od tej liczby (test).
- **Kierowca:** pure pursuit (Coulter, „Implementation of the Pure Pursuit Path Tracking Algorithm”, CMU 1992; u nas jak ADR-0113) z punktem 6 + 0,6·v m przed autem, najwyżej 16 m. Prędkość kątowa idzie na skręt przez wspomaganie zawisu (odwrotność `hover.ts`). Prędkość wynika z modelu Gippsa (Gipps, 1981): najmniejsza z prędkości pasa, limitu zakrętu (3,5 m/s² w bok, hamowanie 4 m/s²), zatrzymania na końcu drogi i zatrzymania 2,5 m przed przeszkodą. Różnica: przeszkody (auta ruchu z prędkością z ich kierunku i `v`, auta z fizyką, postacie na nogach poza pojazdami) są przewidywane wzdłuż ich prędkości na 0; 0,5; 1; 1,5 i 2 s (`FORESEE`). Te za środkiem radiowozu się pomija. Auta ruchu ustępują sobie tylko na skrzyżowaniach znanych ruchowi, a radiowóz przecina pasy łukami spoza nich, więc sam Gipps za poprzednikiem nie wystarczał (ziarno 9: 12 401 J bez przewidywania). Hamulec działa tylko przy v > 1 m/s, bo przy małej prędkości hamulec zawisu cofa. Przy celu poniżej 0,3 m/s i v < 2 m/s trzyma ręczny.
- **Command:** kierowca nie przesuwa auta, tylko co krok daje `DriveInput` (gaz, hamulec, skręt, ręczny). `vehicle-system` podaje go do `driveCar` tak samo jak wejścia gracza (`e.police?.input`), więc radiowóz jedzie na tej samej fizyce zawisu co gracz.
- **State** (Nystrom, „Game Programming Patterns”, rozdz. State): `respond` → `arrive` (1 s) → `dismount` (2 s) → `engage` (`seconds`, 60 s po udaremnieniu) → `remount` (2 s) → `return`. Stan to pole `stage` z licznikiem `left`, a przejścia są w jednej funkcji `next`, bez klas stanów. `return` jedzie do najbliższego punktu swojej trasy. Drogę powrotną zaczyna z najbliższego pasa w promieniu 6 m, który biegnie w jej kierunku i ma drogę do trasy patrolu. Pas najbliższy krawężnika bywa pasem innej trasy, bez takiej drogi. Gdy drogi nie ma wcale, radiowóz stoi przy krawężniku, aż gracz przestanie na niego patrzeć. Radiowóz nigdy nie znika na oczach gracza (reguła `SEEN_SHARE` ruchu). Na swojej trasie oddaje się ruchowi w pierwszym kroku poza wzrokiem. Póki gracz patrzy, jedzie trasą dalej, najwyżej do jej końca, i tam stoi. Wcześniej (runda 1, PR #1477) oddawał się po 200 m trasy także na oczach gracza, a bez drogi powrotnej znikał przy krawężniku: weryfikator widział to 18 i 22 m od gracza, w kadrze.
- **LOD symulacji** (jak dopisek G-1147): w `PATROL_RADIUS` (260 m) od gracza jednostka jest autem z fizyką (`car` i `police`), dalej jedzie kinematycznie po drodze A\*. Ciało pojawia się i znika tylko poza wzrokiem gracza (bliżej niż 0,6 × 260 m i w kadrze to „na oczach”). Różnica wobec §4: bez warunku wczytanego chunka, bo rezydencja chunków w symulacji ma 30 m, a teren to i tak mapa (jak pod autami ruchu). Jednostka, która przez 6 s stoi (|v| < 0,5 m/s) przed końcem swojej drogi poza wzrokiem, traci ciało na 5 s i jedzie dalej bez niego. Liczy się samo stanie, bez warunku gazu. Przed przeszkodą (np. ciałem leżącym na pasie, ADR-0119 E0) kierowca nie daje gazu, więc z warunkiem gazu radiowóz stałby tam na zawsze.
- **Kto jedzie:** najbliższy wolny patrol według kosztu A\*, jeśli jego droga ma ≤ 400 m. Patrol z ciałem w ruchu ulicznym zamienia się w miejscu na auto z fizyką o tym samym id (`patrolId`) i tej samej prędkości. Inaczej radiowóz trasy najbliższej wezwaniu przychodzi spoza wzroku ze startu `startsToward`, najbliżej 200 m przed celem, a jego encja ruchu znika. Naraz najwyżej 3 jednostki. Patrol na wezwaniu nie wchodzi do ruchu (`onCall` w `comeAndGo`) i nie da się go przejąć (`isPoliceCar`).
- **Postój przy krawężniku** (`pullOver`): ostatnie 14 m drogi przesunięte w prawo, z najazdem na 8 m, o tyle, o ile prawy bok auta zostaje na jezdni (najwyżej 2,4 m, krok 0,2 m).

Wynik:
- Udaremnione przestępstwo z tablicy (`closeCrime` z `won`) wzywa Tessen na swoje miejsce: `{ at, kind: "secure", seconds: 60 }`.
- Dojazd 70 m po Grafie w pełnym ruchu (ziarna 3, 5, 9): przez całą drogę auto z fizyką, bez uderzenia od 5000 J, postój najwyżej 6 m od miejsca, mediana dojazdu ok. 4–5 s. Próby na drodze 300 m: dojazd 12–48 s, 1,1–2,2 m od miejsca, po `FORESEE` najwyżej muśnięcie 976 J.
- Pełny cykl stanów do oddania ruchowi. W `engage` radiowóz stoi w miejscu (przesunięcie < 5 cm w 2 s). Ten sam przebieg co do bitu przy tym samym ziarnie.
- Gracz 15 m za miejscem wezwania patrzy na radiowóz przez cały czas (ziarno 3 przy 60 m, ziarno 5 przy 120 m). Radiowóz nie znika w kadrze, wraca na trasę, a odchodzi, gdy gracz odwróci wzrok. Przed poprawką znikał po `remount` 22 i 18 m od gracza.
- Gracz stoi na pasie 40 m przed radiowozem, tyłem do niego. Radiowóz staje przed nim, po 6 s poza wzrokiem przejeżdża bez ciała i dojeżdża na miejsce. Przed poprawką stał w `respond` do końca testu (30 s).
- 2 km od gracza (ruch „off”) jednostka dojeżdża bez ciała, a gdy gracz podejdzie tyłem, stoi tam jako auto, najwyżej 6 m od miejsca.
- Koszt kroku bez wezwania (`bench:ab` baza wobec gałęzi, Grafa, ziarno 3, 1200 kroków, 6 par przy load 7–8): ruch „high” −7,7% (5268 → 5196 ms), „off” −4,9% (2251 → 2019 ms), czyli szum. Przy pierwszym wezwaniu dochodzi jednorazowo budowa grafu.
- Złote hashe bez zmian: podłoga testowa nie ma tablicy przestępstw ani pasów, a bez wezwania system kończy pracę od razu (`calls` i `units` puste).

Odstępstwa (do 5b, 5c albo zgłoszone):
- bez załogi i walki w `engage`: radiowóz stoi z czasem `seconds` (5b);
- bez zapisu: po wczytaniu jednostki w akcji nie ma, a patrol wraca na rozkład (5b);
- bez syreny, prędkości × 1,4 i zjeżdżania ruchu (5c);
- bez trzech promieni przeciw `SolidIndex`: droga leży na pasach i łukach na jezdni, a przy krawężniku sprawdza ją `pullOver`;
- bez reguły 60 m od kliniki i bez zasady „Deptaki i Stare Miasto” (radiowóz staje na najbliższym punkcie pasa aut, załoga pieszo w 5b);
- sieć ulic dla aut leży w kilku osobnych obszarach (ADR-0050): obie trasy Śródmieścia (Staszica, pętla Bajkowskiego) nie dojeżdżają do siebie, a wezwanie poza zasięgiem grafu obsługuje jednostka z `startsToward`;
- straż patrolu (heat od wzroku) nie działa dla radiowozu na wezwaniu.

Testy: `sim/test/police-lanes` (łuki na jezdni, każda trasa patrolu ma wyjazdy i wjazdy, A\* równe Dijkstrze, Podzamcze i Nabrzeże w obie strony, wyszukiwanie wstecz) i `sim/test/police-call` (wezwanie z tablicy, dojazd z medianą trzech ziaren, ustępowanie na skrzyżowaniach przy ziarnie 9, pełny cykl, nie znika na oczach gracza, nie stoi na zawsze przed przeszkodą, brak przejęcia i postój, determinizm, LOD).

**Dopisek G-1164 (10.12): objazd ciała i histereza trybu bez ciała.** Radiowóz zablokowany przez gracza na pasie stał przed nim, a licznik „stoi” rósł także na oczach gracza. W pierwszym kroku bez wzroku jednostka traciła ciało, przez 5 s przejeżdżała bez niego przez miejsce gracza i wracała ok. 40 m dalej, więc przy pierwszym spojrzeniu w bok pas przed graczem był pusty. Zmiany:
- **Objazd** jak w ruchu (`PASS_AFTER` w `traffic-system.ts`): po 2,5 s stania przed ciałem (gracz albo inna postać, także leżąca), gdy nic innego nie stoi bliżej na drodze, droga radiowozu przesuwa się w bok od ciała (`aside`, najwyżej 2,8 m, 1,2 m/s w bok, 0,6 m/s z powrotem) i zostaje tam, aż ciało będzie za jego środkiem. Różnice wobec ruchu: objeżdża każde ciało, nie tylko gracza; jedzie autem z fizyką, które skręca przez `DriveInput`, nie jak kinematyczne auto ruchu, więc przed ciałem staje 2,5 m dalej niż przed autem (żeby z postoju zmieścić skręt), zostawia 0,9 m zamiast 0,5 m, a mijając jedzie najwyżej 2 m/s z celem pościgu 3 m przed sobą (`police-driver.ts`, `goRound`). Ziarna 3, 5, 9: radiowóz mija gracza w odległości 1,2–1,3 m od nadwozia, bez uderzenia, i dojeżdża po 17–19 s (gracz 40 m przed nim, wezwanie 90 m).
- **Histereza** (LOD symulacji z czasem poza kadrem): zablokowana jednostka (np. przez auto w poprzek pasa) traci ciało dopiero po 1,5 s bez przerwy poza wzrokiem gracza (`UNSEEN_AFTER`), a nie w pierwszym kroku. Jedno spojrzenie w bok nie zmienia już niczego.

Testy w `sim/test/police-call` (oba z medianą ziaren 3, 5, 9, oba padają na kodzie sprzed zmiany): objazd gracza na pasie z jednym krokiem spojrzenia w bok po 12 s oraz auto w poprzek pasa, gdzie radiowóz zostaje po jednym kroku poza wzrokiem i traci ciało po 2 s poza nim.

**Dopisek G-1656 (19.12, decyzja nocna): jednostka przejmująca radiowóz z ulicy nie zależy od stanu ruchu.** Ruch nie wchodzi do zapisu (ADR-0050), więc gra wczytana może nie mieć radiowozu na ulicy (np. gdy auto graczki jedzie tuż za miejscem, gdzie miałby wrócić, G-1187) i odpowiada na wezwanie z rozkładu patrolu. Dlatego radiowóz na czas (od rozkładu najwyżej `ON_TIME`, nie w `following`) odpowiada z punktu i z prędkością rozkładu (`plan.speed`), a nie z zaokrągleń swoich kroków. Jednostka dostaje ciało od razu z tą prędkością: z radiowozem na ulicy zawsze, bez niego tam, gdzie dałby je `stepUnit` (blisko graczki, poza jej wzrokiem). Radiowóz spóźniony albo jadący za graczką odpowiada z miejsca, gdzie jest, z własną prędkością. Tak samo `pullUp` i `afterHer`, które wywołuje sam radiowóz na ulicy. Przejęcie nie robi skoku: w testach police-ram, police-chase, police-call, police-join, police-pursuit, police-shots i police-patrol (64 przejęcia, część w kadrze graczki z 4 do 40 m) położenie zmienia się najwyżej o 3e-12 m, prędkość wcale. Testy: `sim/test/police-takeover` i `police-ram` (zapis tuż po taranie, przed poprawką rozjazd w kroku 49).

## Wykonanie (etap 5b, 13.12)
Zapis jednostek w akcji i załoga radiowozu, jeden PR.

- **Zapis v59** (zamiast v56 z §2, bo v56–v58 zajęły ADR-0119 E1, G-1158 i G-978). Opcjonalne pole `police`: wezwania jeszcze bez odpowiedzi i jednostki na wezwaniach. Jednostka zapisuje etap, `left`, drogę taką, jaką znalazł A\* (punkty, prędkości, koszt; po wczytaniu A\* nie szuka jej ponownie, bo patrole już się przesunęły), postęp `along`, liczniki `stuck`, `ghost`, `unseen`, `aside`, `blocked`, sterowanie kierowcy, bryłę jak `CarSnapshot` (bez ciała pola nie ma) i klucze załogi `security:<n>@<tick>` (G-202). Patrol na rozkładzie zostaje poza zapisem. Migracja 58→59 zmienia tylko wersję: pusta lista to brak pola, tak jak zapisuje gra (v1709; wcześniej jawne puste listy różniły się od zapisu gry). Walidator wymaga rewiru poniżej `MOST_POLICE_BEATS` i drogi o niezerowej długości, a wczytanie pomija rewir nieznany mapie. Bez jednostek pola nie ma, więc złote hashe się nie zmieniają.
- **Załoga:** dwóch `tessen_guard` wysiada w `dismount` przy drzwiach (kierowca z lewej, 1,62 m od środka auta) z radiowozu z ciałem i idzie pieszo po polu nawigacji na stanowiska 0,8 m po bokach miejsca wezwania. Dzięki temu deptaki działają bez osobnej reguły: auto staje na najbliższej jezdni (`pullOver`), a załoga idzie dalej. Załoga to posiłki ADR-0029 (`reinforcementEntity`, `watch.sent`), więc liczy się do `HEAT_REINFORCEMENTS` i zapisuje się z posiłkami. Walczy istniejącym AI ADR-0089. W `remount` każdy idzie do drzwi po swojej stronie auta (droga omija ściany, ale nie auto) i wsiada, gdy podejdzie na 0,6 m. Radiowóz czeka najwyżej `CREW_WAIT` (30 s) ponad 2 s etapu, a kto nie wrócił, zostaje zwykłym posiłkiem.
- **Różnice:**
  - bez heatu Tessen załoga tylko obserwuje graczkę (`watchesOnly` w `ganger-perception.ts`, jak przy przyjaznej frakcji). Bez tej reguły strażnicy wszczynali walkę z niewinną graczką i kończyli grę w `remount`;
  - przy heat 0 system przestępstw nie odsyła załogi do domu (wcześniej znikała 12 m od graczki, poza jej wzrokiem);
  - załoga liczy się do limitu posiłków i dostaje trop tylko przy heacie Tessen. Przy heacie innej frakcji (np. Hebi) nie wypełnia jego limitu i zostaje przy miejscu (v1709);
  - jednostka bez ciała (daleko od graczki) nie wysadza załogi, a etapy idą wtedy samym czasem, jak w 5a.
- **Odstępstwa:** bez klipów wsiadania ADR-0097, bo w sim jest tylko klip graczki (`session.carAct`). Załoga pojawia się przy drzwiach na początku 2 s `dismount` i znika przy drzwiach w `remount`, a drzwi auta się nie otwierają. Liczenie do `HEAT_REINFORCEMENTS` przy heat > 0 i walka załogi nie mają osobnego testu. Ruch uliczny nadal jest poza zapisem (ADR-0050).

Testy:
- `sim/test/police-save` (G-1211): wezwanie daleko od gracza (bez ciała) i 20 m od niego (z ciałem, w `engage` z załogą), zapis po 1 s `respond` i w `engage`. Po 120 i 600 krokach `police` i stany załogi są równe grze ciągłej (ziarna 3, 404, 17, ruch wyłączony).
- `sim/test/police-crew` (ziarna 9, 17, 404): załoga 1,62 m od auta; mediana 1,05 m od miejsca po 5 s; 0 alarmów i 0 obrażeń graczki; wsiadanie 0,62–0,64 m od drzwi (krok przed zniknięciem), `remount` 2,0 s; maruder 200 m dalej zostaje po 32,0 s; graczka 4 m przed strażnikiem bez heatu: 0 alarmów i podejrzeń w 4 s.
- Mutacje (`docs/mutacje/feat-adr0116-5b-zapis-zaloga.json`): po v1709 14/14 padają, w tym załoga przy heacie innej frakcji, rewir bez granicy, droga bez długości i nieznany rewir przy wczytaniu. Bez `along`, bez bryły i bez kluczy załogi w zapisie, bez migracji 58→59, `AT_DOOR` 0,8, `IN_REACH` 1,0, `BESIDE` 1,6, `CREW_WAIT` bez końca, heat 0 odsyła załogę, załoga bez tolerancji.
- `persistence/test/police-save`: migracja, kodek i walidator.
- Złoty hash `sim/test/determinism` zmienia się tylko przez numer wersji zapisu: 8bf0ead5 → 1d4e735c, a przy `SAVE_SCHEMA_VERSION` 58 na tej gałęzi wychodzi 8bf0ead5. Na podłodze testowej nie ma wezwań. Hash zmieniony ręcznie (`vitest -u`) decyzją użytkownika z 13.12 (`docs/decyzje.md`).

## Wykonanie (etap 5b2, 13.12)
Prośba użytkownika z 13.12: załoga radiowozu nie miała animacji wsiadania i wysiadania, a drzwi się nie otwierały (odstępstwo 5b).

- **Klipy graczki dla załogi** (wzorzec: punkt wejścia przy drzwiach i klip, jak zadanie „enter vehicle” w GTA, ADR-0097). Akt strażnika to ten sam `CarActState` co graczki (`CAR_ACT`, `startAct`, `stepAct`, `doorTarget`), trzymany w jednostce (`PoliceUnit.acts`: klucz, strona, akt). W `dismount` obaj wysiadają klipem wysiadania, kierowca lewymi drzwiami, drugi prawymi. W klipie strażnik stoi tam, gdzie klip go stawia, a jego AI czeka (`atCarDoor`). W `remount` każdy idzie do swoich drzwi, robi ostatnie kroki na miejsce startu klipu (`stepApproach`, jak graczka), obraca się do auta i wsiada klipem wsiadania. Znika dopiero po klipie. Gdy auto nie ma bryły (daleko od graczki), klip kończy się od razu.
- **Wspólne funkcje zamiast kopii:** `seatInWorld`, `exitSpot`, `doorSpot`, `doorFacing`, `stepApproach` i `stepDoor` dostały stronę (`right`, lustro w osi auta). Dojście do drzwi omija bryłę auta po rogach jednej funkcją (`wayRound`) dla graczki (`approachPath`, wynik bez zmian) i dla strażnika (`nextRound`: pierwszy punkt drogi dalej niż 0,6 m).
- **Drzwi:** `CarState.doorR` (prawe, jak `door` tylko do obrazu, bez zapisu, przy wczytaniu ustawiane z aktów). Drzwi strony unoszą się tylko w czasie jej klipu. Przy wsiadaniu opadają 0,9 s klipu przed końcem, więc w `return` oba są zamknięte.
- **Kontrakt `core/ports` (granica bez zmian, tylko opcjonalne pola):** `Transform.doorRight` oraz `CarPose.side: "right"`. Renderer odbija klatkę klipu w płaszczyźnie środka ciała (`mirrorFrame`) i obraca korzeń o `yaw − turn`.
- **Zbliżenie `veh-tessen-hi`:** drzwi pasażera wycięte po linii drzwi kierowcy w odbiciu (bryła odbita, `cut_door`, odbita z powrotem, więc napis na skórze czyta się dobrze). Bez boczka, jako ostatni zakres modelu, a silnik zamyka je od środka (`solidDoor`). Plik ma 11 351 trójkątów zamiast 11 096.
- **Zapis v60:** `acts` jednostki (klucz, strona, klip, czas i punkt, na który strażnik jeszcze idzie przed wsiadaniem). Migracja 59→60 zmienia tylko wersję.
- **Różnice:**
  - strażnik, który widzi graczkę (`WatchPlayer`), idzie dalej na stanowisko albo do drzwi. Wcześniej stawał tam, gdzie ją zobaczył. W 5b ziarno 17 stało 3,9 m od miejsca, a z klipem także ziarno 9, i nie wracało do auta (radiowóz czekał 32 s);
  - jeden strażnik, który został po stracie drugiego, wsiada drzwiami kierowcy;
  - drzwi pasażera nie mają boczka: od środka widać skórę drzwi, a nie tapicerkę.

Testy:
- `sim/test/police-crew` (ziarno 9): każdy strażnik przechodzi exit → walk → enter → in, po jednym przy każdych drzwiach. W klipie stoi (poniżej 1 mm, bo auto lekko dryfuje), poza klipem nie ma pozy auta. Oba skrzydła dochodzą do 1, a w `return` oba są zamknięte.
- Ziarna 9, 17, 404: mediana 0,99–1,08 m od miejsca po 7 s marszu (wezwanie 8 s zamiast 6 s, bo klip wysiadania trwa 2,29 s). Wsiadanie w miejscu startu klipu (< 1 cm), `remount` 6,8–7,0 s.
- `sim/test/police-save` (ziarno 3): zapis w klipie wysiadania, na ostatnich krokach do drzwi i w połowie wsiadania. Po 120 i 600 krokach stan jest równy grze ciągłej co do bitu.
- `persistence/test/police-save`: migracja 59→60, kodek, walidator `acts`.
- `engine/test/car-right-door`: postać przy prawych drzwiach to odbita postać przy lewych (biodra w 1 cm, 8 chwil). `engine/test/vehicle-hover-doors`: prawe drzwi są lustrem lewych (zawias w 2 cm), zamknięte od środka, a każde unosi się przez swoje pole.
- Złoty hash `sim/test/determinism` zmienia się przez sam numer wersji zapisu (jak w 5b), więc czeka na decyzję użytkownika.

## Wykonanie (etap 5c, 13.12)
Syrena, prędkość pasa × 1,4 i ustępowanie ruchu, jeden PR. Bez zmiany zapisu (v60) i złotych hashy: stan syreny wynika z etapu jednostki (`respond`), a rytm wycia z numeru kroku.

- **Syrena** (`world/police-siren.ts`): włączona w `respond`, wyłączona od postoju przy krawężniku i w drodze powrotnej. Co `SIREN_PERIOD` (2,4 s, rytm każdej jednostki z `tick + id`) jednostka z ciałem w promieniu `SIREN_HEARD` (150 m) od graczki daje zdarzenie `PoliceSiren { vehicleId, at }` (tylko prezentacja, jak `VehicleHorned`). App gra jedno wycie nagrania `alarm-siren` (aquinn, CC0, to samo co syrena W-3), bez miejsca w przestrzeni, bo `AudioPort.play` go nie ma.
- **Prędkość:** z syreną `cruise` kierowcy i jazda bez ciała to 1,4 × prędkość pasa (`paceOf`). Koszt A\* zostaje czasem przy prędkości pasa: mnożnik jest wspólny dla całej drogi, więc kolejność dróg się nie zmienia.
- **Ustępowanie** (`systems/traffic-siren.ts`, wzorzec: kierowcy zjeżdżają w prawo przed pojazdem uprzywilejowanym; reguła skrzyżowania jak `yieldAtCrossing`, ale zawsze na korzyść radiowozu):
  - pojazd ruchu z radiowozem z syreną najwyżej 40 m za sobą w swoim pasie (do 1,6 m od jego osi, w jego kierunku) zjeżdża w prawo tym samym `aside` co przy objeździe graczki (`MAX_ASIDE` 2,8 m), o tyle, o ile jego prawy bok zostaje na jezdni (`onRoad`, poza budynkiem, przód, środek i tył). Gdy to robi radiowozowi miejsce (połowy szerokości i 0,6 m), pełznie 2 m/s, aż radiowóz go minie; na wąskiej ulicy jedzie dalej przy krawężniku, a radiowóz za nim;
  - pojazd, przez którego drogę na 25 m przed nim przejedzie radiowóz (jego droga na 40 m, od tyłu auta), staje przed nią jak przy ustępowaniu na skrzyżowaniu. Liczy się przecięcie i włączenie się w pas radiowozu, nie pas obok w przeciwnym kierunku. Pojazd, który już stoi na przecięciu, jedzie dalej i je zwalnia.
- **Różnice:** zdarzenie syreny to nowy typ w `core/events` (§2 zakładał „zdarzenia bez nowych typów”; etap 5c wprost prosi o syrenę jako zdarzenie). Belka świateł nie miga jeszcze w rytm syreny (renderer, §7). Klakson gracza w przejętym radiowozie dalej jest klaksonem (§6, poza etapem).

Wynik (Grafa, pełny ruch, wezwanie 200 m przed patrolem, ziarna 3, 5, 9): dojazd 29,3/28,6/25,7 s przed zmianą i 24,5/22,4/25,5 s po niej, prędkość najwyższa 12,0 → 16,3 m/s, bez uderzenia od 5000 J. Większość czasu radiowóz traci na skrzyżowaniach za Grafą: hamuje przed pojazdami, które jeszcze zwalniają (`FORESEE` przewiduje ich drogę, a nie wie, że ustąpią).

Testy:
- `sim/test/police-siren` (wszystkie padają bez zmiany): wycie co 2,4 s w drodze i żadnego po postoju, prędkość ponad 1,25 × pas (ziarno 9); ruch w pasie zjeżdża ponad 2 m, radiowóz go mija, nikt nie przecina drogi tuż przed nim, bez uderzenia (ziarna 3 i 9; bez reguły przecięcia pada ziarno 9); bez ciała daleko od graczki `along` rośnie o 1,4 × pas na krok i bez wycia.
- `app/test/audio-cues`: `PoliceSiren` gra `alarm-siren`.
- `sim/test/police-save` (zapis w trakcie dojazdu daje ten sam przebieg) bez zmian zielony.

## Wykonanie (etap 6, 13.12)
Etap 6 z „Etapów” to kilka PR-ów: pościg z poziomami, pursuit, zderzenia brył z PodRcr, PIT, blokada, krąg szukania na minimapie, pościg W-3 radiowozem i balans z medianą ziaren. Ten PR (6a) to najmniejszy grywalny kawałek: wyzwalacz z §5 pkt 5. Reszta to 6b i dalej (lista na końcu).

- **Reguła** (`core/crime/patrol.ts`, `policeShot`): strzał usłyszany albo trafienie radiowozu przy heat 0 daje heat 1 z Tessen (`POLICE_SHOT_HEAT`), kontakt w miejscu graczki i zegar szukania poziomu, jak zgłoszenie. Przy pościgu Tessen to sam kontakt. Pościgu innej ochrony (Hebi poza Nabrzeżem) reguła nie zmienia, bo heat ma jedną frakcję naraz (ADR-0029). Tessen we wszystkich dzielnicach (pytanie 3) to 6b.
- **Kto słyszy** (`sim/systems/police-shots.ts`): patrole na rozkładzie w ruchu (`vehicle.patrol`), jednostki na wezwaniu z ciałem (`car` i `police`) oraz bez ciała (punkt drogi `poseOn`). Pusty radiowóz z parkingu przy W-3 (`POLICE_CAR_ID`) i radiowóz przejęty przez graczkę nie są radiowozami w służbie, więc nie słyszą.
- **Promień:** 30 m w poziomie od miejsca strzału do radiowozu (`POLICE_SHOT_RADIUS`), ale nie więcej niż `alertRadius` broni. Strojenie z etapu 6: broń z tłumikiem (10 m, z modem 8 m) słychać tylko z bliska, jak strażnika (ADR-0029). Bez tego tłumik nie miałby przy radiowozie znaczenia.
- **Trafienie:** każda linia śrutu od lufy do miejsca, w którym kulę zatrzymał teren, bryła albo postać, przecina prostopadłościan radiowozu (`VEHICLE_SIZE`: 2,24 × 4,6 × 1,88 m od stóp encji, w osi `yaw`, bez przechyłu). Wzorzec: promień i AABB w układzie bryły (`rayAabb`), jak trafienie w hitbox. Różnica: kula leci przez radiowóz dalej, jak przez każde auto w grze, bo `hitscan` zna tylko bryły statyczne i ciała postaci. Radiowóz bez ciała nie jest rysowany, więc liczy się tylko promień.
- **Napaść:** trafienie radiowozu z załogą w środku (patrol; jednostka, której nikt nie wysiadł, poza `engage`) zgłasza `assault` sama załoga (`report`, kanał `patrol`, świadkiem radiowóz), raz na radiowóz w grze (`street.shotCars`, bez zapisu jak `charged`). Kolejne trafienia to sam kontakt. Zgłoszenie idzie po heat Tessen, więc nie przełącza pościgu na ochronę dzielnicy.
- **Kiedy:** w `fireShot`, zaraz po strzale, przed świadkami kroku. Kamera, która zobaczy ten sam strzał (`gunfire`), zastaje już pościg Tessen.
- **Bez zmiany zapisu** (v60) **i złotych hashy:** na podłodze testowej nie ma radiowozów, a reguła nie losuje.

Testy:
- `sim/test/police-shots` (Turystyczna, ziarno 3; Grafa, ziarno 9): strzał w powietrze 20 m przed patrolem, tyłem do niego, przy Tessen „neutralnie”: heat 1 Tessen, `lastKnown` przy graczce, bez zgłoszenia; ten sam strzał 50 m od patrolu: nic; strzał w patrol z 50 m: heat 1 i jeden `assault` od załogi, a kolejne strzały przez 20 kroków bez drugiego; jednostka w `engage` (załoga na zewnątrz) trafiona z 40 m: heat 1 Tessen bez `assault`; strzał 4 m od pustego radiowozu przy W-3: nic; geometria (dach, przód, linia zatrzymana przed bryłą, radiowóz bez ciała) i promień tłumika. Bez wywołania w `fireShot` padają 3 testy, bez trafienia przez bryłę 3, bez warunku załogi 1, bez „raz na radiowóz” 1, bez ograniczenia `alertRadius` 1.
- `core/test/police-shot`: heat 0 → 1 Tessen, kontakt przy pościgu Tessen, cudzy pościg bez zmian.

Zostaje na 6b i dalej:
- `securityAt` → Tessen we wszystkich dzielnicach (pytanie 3, A) i przejście testów dzielnic z Hebi na Tessen;
- poziomy 1–3 radiowozami: wezwanie do `lastKnown` z syreną, liczba radiowozów, pursuit z przewidywaniem, separacja 6 m, wysiadanie przy pieszej graczce;
- zderzenia brył z PodRcr, PIT, blokada poza kadrem, przeczesywanie pasów w 150 m i krąg szukania na minimapie;
- pościg W-3 radiowozem, zniszczony radiowóz (−5 i `assault`), strzały z okna (drive-by) na poziomie 2;
- balans pieszo i w aucie z medianą trzech ziaren, a z nim promień 30 m, jeśli gra pokaże, że jest za duży albo za mały.

## Wykonanie (etap 6b, 13.12)
Najmniejszy grywalny kawałek poziomów z §5: wezwanie radiowozów do `lastKnown` z liczbą według poziomu, pogoń przez ponowne wezwanie, wysiadanie przy pieszej graczce. Wzorzec: dyspozytor policji w GTA i Cyberpunku 2077, który wysyła do miejsca ostatniego widzenia tyle jednostek, ile mówi poziom poszukiwania.

- **Liczba** (`sim/world/police-chase.ts`, `CHASE_UNITS`): przy heat Tessen poziom 1, 2 i 3 chce 1, 2 i 3 radiowozów na pościgu (wszystkie jednostki na wezwaniach poza `return` i wezwania bez odpowiedzi). Brakujące dostają wezwanie do `lastKnown` (`callPolice`, 10 s, `CHASE_SECONDS`), a dyspozytor 5a wybiera najbliższy patrol albo dojazd spoza wzroku. Syrena jest z 5c (`respond`). Brak sprawdzany co `CHASE_RETRY` (1 s) po numerze kroku, więc zapis w trakcie dojazdu daje ten sam przebieg.
- **Gdzie jedzie** (`chaseGoal`): do pasa najbliższego miejsca wezwania, jeśli leży w `CHASE_LANE` (30 m) od niego. Miejscem jest `lastKnown`, a gdy leży dalej niż `CALL_REACH` (80 m) od graczki, punkt 80 m od niej na linii do `lastKnown` (`callPlace`, v1742c). To pierścień pasów, który czytają wyszukiwania 5a. Załoga idzie stamtąd pieszo do `lastKnown`. Bez pasa w zasięgu (dach, podwórze, W-3 bez drogi) ściga piesze wsparcie jak dotąd.
- **Miejsce i pogoń:** w `engage` jednostka trzyma miejsce bez odliczania, dopóki graczkę widziano w `CHASE_NEAR` (60 m) od miejsca wezwania. Widziana dalej: koniec `engage`, `remount` (załoga wsiada albo po `CREW_WAIT` zostaje), potem nowe wezwanie z miejsca postoju do nowego `lastKnown` (`recall`, droga jak `wayBack`). Po końcu pościgu jednostka stoi jeszcze 10 s i wraca na trasę.
- **Załoga:** wysiada tylko przy pieszej graczce. Gdy graczka jedzie autem, załoga zostaje w radiowozie. Piesze wsparcie Tessen z wejść ochrony nie przychodzi tam, gdzie radiowóz dojedzie (zob. „Wsparcie pojazdem” niżej; pierwsza wersja, `crewsComing`, czekała tylko na załogi w drodze).
- **Wzrok:** jednostka z ciałem i załogą w środku widzi graczkę jak patrol (`systems/police-sight.ts`, wspólny `crewSight`). Bez tego patrol, który zamienił się w jednostkę pościgu, przestawał być oczami Tessen i pościg od razu przechodził w szukanie.
- **Różnice wobec §5:** bez osobnego rodzaju wezwania (`kind` zostaje `"secure"`), bo to, co jednostka robi w pościgu, wynika z heatu w domenie. Dzięki temu zapis (v61) i złote hashe się nie zmieniają. Bez pursuit z przewidywaniem, separacji 6 m i offsetu przy graczce w aucie: radiowóz jedzie do miejsca, nie za autem. Załoga ma zawsze 2 osoby, także na poziomie 1 (§5: „jedna jednostka wysiada”).
- **Poprawka 6a (uwaga weryfikatora):** trafienie radiowozu z załogą zgłasza `assault` tylko przy pościgu Tessen. Przy pościgu Hebi podnosiło go z 1 na 2.

Testy: `sim/test/police-chase` (poziomy 1–3 dają 1–3 radiowozów w `respond` do `lastKnown`; brak radiowozu 32 m od pasów i 85 m od graczki; ziarna 3 i 9: postój najwyżej 10 m od miejsca, 2 osoby załogi, 0 pieszych Tessen przed nią, miejsce trzymane 15 s; pogoń po przesunięciu `lastKnown` o 80 m, trzymanie przy 40 m, powrót 10 s po końcu pościgu; załoga zostaje przy graczce w aucie; przy wejściu ochrony obok W-3 0 pieszych w drodze radiowozu; zapis w `respond` przy heat 2 równy grze ciągłej po 600 krokach; reguły czyste), `sim/test/police-shots` (pościg Hebi bez zmiany). Mutacje: `docs/mutacje/feat-adr0116-6b-poscig.json`.

**Poprawka po weryfikacji (v1742):** 2–3 wezwania pościgu w jednym kroku brały ten sam wjazd spoza wzroku (`comingIn`, `starts[0]`), więc ciała stawały w jednym punkcie (0,00 m). Auta były dla siebie przeszkodą i stały w `respond` bez końca: poziom 3 w 8 z 10 ziaren, poziom 2 przy ziarnach 1 i 4. Zajmowały `MAX_UNITS`, blokowały piesze wsparcie i zostawały po końcu heat. Ten sam mechanizm był na main przy trzech `callPolice` w jednym kroku. Zmiany:
- wjazd spoza wzroku co najmniej 30 m od każdej innej jednostki (`START_GAP`);
- postój w rzędzie w kolejności przyjazdu (runda 2, `lineUp`). Pierwsza wersja przydzielała miejsca przy wezwaniu (`parkingFor`). Gdy auto z tylnego miejsca przyjechało pierwsze, zamykało pas temu, którego miejsce leżało dalej: na końcu Grafy (s 477, ziarna 2 i 3) jednostka stała w `respond` 207 s z 240, a bryły nachodziły na siebie o 0,59 m. Teraz wszystkie jadą do jednego celu. Pierwsza staje na miejscu, a każda następna 11 m (`PARK_GAP`: 4,6 m auta i 6 m odstępu z §5) za ostatnią zaparkowaną na swojej drodze. Liczy się auto najwyżej 5,5 m od linii drogi (`LINE_SIDE`: krawężnik 2,4 m i objazd załogi 2,8 m) i w ostatnich 33 m drogi. Jednostka bez ciała ustawia się tak samo, po swojej drodze. Wzorzec: kolejka pojazdów do jednego celu, w której każdy staje za poprzednikiem;
- auto z fizyką jest dla kierowcy radiowozu prostokątem w swoim kursie, a nie kołem (`meets` w `gapAhead`). Przy włączaniu się pod kątem róg stojącego radiowozu sięgał poza koło (ziarno 3: 0,44 m nachodzenia przez 0,5 s). Dla auta w osi drogi odstęp zostaje jak dotąd;
- miejsce trzyma i jedzie za graczką tylko `CHASE_UNITS[poziom]` jednostek o najniższych id (`keptOnHunt`). Pozostałe po spadku poziomu albo z wezwania tablicy kończą swój czas i wracają.

Dwa strażniki z pierwszej wersji poprawki wypadły, bo mutacje pokazały, że żaden test ich nie wymaga: `CLEAR` (ciało tylko bez innego radiowozu w 6 m) i `HELD_UP` (radiowóz zatrzymany przy celu parkuje w miejscu). Same `START_GAP` i `PARK_GAP` usuwają nałożenie i stanie.

Wynik (sonda v1742b po rundzie 2, graczka pieszo): Grafa przy s 240, ziarna 1–8, heat 2 i 3, oraz koniec Grafy (s 477), ziarna 1–3, heat 3. Wszystkie jednostki są w `engage` po 15–35 s, a najmniejsza szczelina między bryłami to 1,28 m. Nachodzenie: 0 kroków (wcześniej 12 454 i 33 kroki przy końcu Grafy, 261 przy s 240). Po końcu heat wszystkie jednostki są zwolnione. W testach graczka siedzi w aucie (ziarno 1 przy heat 2, ziarna 2 i 3 przy heat 3; szczelina ponad 2 m, `remount` 11 s po końcu heat, przy ziarnie 2 zwolnione, gdy graczka odejdzie 2 km) albo idzie pieszo na końcu Grafy (ziarna 2 i 3, szczelina ponad 0,5 m). Przy spadku z 3 do 1 miejsce trzyma i jedzie za graczką tylko jednostka o najniższym id. Odstępstwo: załoga radiowozu, która nie wysiadła, bo graczka jechała autem, nie wysiada, gdy graczka wysiądzie przy nim (do 6c).

**Wsparcie pojazdem (decyzja użytkownika 13.12, §5):** miejsca, w których Tessen pojawiał się pieszo bez pojazdu:
- `sim/systems/crime-system.ts:447` (`runReinforcements`, piesi z wejść ochrony ADR-0029): przy heat Tessen, gdy `chaseGoal` daje cel na pasie, wsparcie nie przychodzi pieszo i czeka `ENTRY_RETRY` (linia 434). Wsparciem są radiowozy pościgu według poziomu z załogami;
- `sim/systems/police-shots.ts:86`: patrol na trasie, który usłyszał strzał przy pościgu Tessen, staje (`pullUp`, `police-call-system.ts:228`): tnie własną trasę do drogi hamowania v²/8 plus `PULL_UP` (8 m), najwyżej do 8 m przed graczką na swoim pasie (`SHORT_OF_HER`), i dostaje wezwanie w miejscu strzału. Załoga wysiada przy pieszej graczce i zaczyna akcję, a brakujące radiowozy dowołuje pościg;
- `sim/systems/tessen-hunt-system.ts:145` (obława W-3, ADR-0082): bez zmiany, zostaje na 6b2.

Testy: `sim/test/police-shots` (patrol 20 m przed graczką: 2 osoby załogi w 6 s, radiowóz bliżej niż 30 m, 0 innych pieszych Tessen po 4 s; patrol 15 m za graczką staje w drodze hamowania plus 8 m), `sim/test/police-chase` („żaden pieszy Tessen nie przychodzi” przy wejściu obok W-3). Złoty hash bez zmiany.

**Poprawka po weryfikacji (v1742c):**
- *Rząd poza skrzyżowaniem.* Miejsce `PARK_GAP` za ostatnim zaparkowanym wypadało na Grafie s 240 na skrzyżowaniu z Mełgiewską (drugie auto na s 232–233, jej pasy 0,8–1,6 m od środka auta, zakręt 84°). Ruch stał przed nim przez cały pościg, i tak było w 14 z 14 scenariuszy. Teraz `rowSpot` (`sim/world/police-row.ts`) cofa miejsce do najbliższego metra, przy którym w promieniu 4,5 m od środka auta nie ma pasa w poprzek (`CROSS_ROOM`: 2,3 m połowy auta, 1 m połowy auta ruchu i 1,2 m na miejsce postoju), a droga nie skręca pod autem o więcej niż 20° (`PARK_BEND`). Za pas w poprzek uchodzi pas odchylony od drogi o ponad 30°. Wzorzec: przepis drogowy, czyli bez postoju na skrzyżowaniu i na łuku. Auto, które jeszcze jedzie, ale ma przed sobą mniej drogi, stoi w rzędzie przed następnym już w drodze. Dzięki temu następne hamuje na czas, bo wcześniej wjeżdżało 4 m za swoje miejsce. Pierwsze auto staje na miejscu jak dotąd.
- *Wsparcie autem za zasięgiem wezwania.* Gdy `lastKnown` leżał dalej niż 80 m od graczki, `chaseGoal` nie dawał celu. Przy W-3 (93 i 124 m) od razu pojawiało się 4 pieszych i ani jedno auto. Teraz wezwanie idzie do `callPlace` (punkt opisany wyżej w „Gdzie jedzie”). Wezwania pościgu idą do `dispatch` z celem `chaseGoal`, po wezwaniach tablicy.
- *`pullUp` przed graczką.* Gdy graczka stała na pasie patrolu bliżej niż jego droga hamowania plus 9 m, koniec drogi wypadał za nią i bryła wjeżdżała na jej środek (ziarno 3, 12 i 16 m). Teraz koniec drogi jest 8 m przed nią, a najbliżej metr od patrolu. Kierowca hamuje wtedy mocniej niż 4 m/s², do 9 m/s² auta. Przy graczce bliżej niż droga hamowania przy 9 m/s² zderzenie zostaje, tak jak przed zmianą przy ruchu ulicznym.

Testy: `sim/test/police-row` (pas w poprzek 4,4 i 4,6 m, zakręt 15°, 25° i 90°, cofnięcie miejsca), `sim/test/police-chase` (żadne auto rzędu nie stoi w 4 m od pasa w poprzek: ziarna 1–3 przy s 240 i ziarna 2–3 na końcu Grafy; W-3 przy 93 i 124 m, ziarna 2 i 3: 0 pieszych, auta z drogą kończącą się najwyżej 83 m od graczki), `sim/test/police-shots` (12 i 16 m, także 3 m z boku: szczelina między bryłą a graczką powyżej 0). Sonda (scratchpad `6b-r10-probe.txt`): Grafa s 240, ziarna 1–8, heat 2 i 3, oraz s 477, ziarna 1–3, heat 3. Wszystkie jednostki są w `engage` po 16–37 s, 0 aut na skrzyżowaniu, szczelina co najmniej 1,28 m, a wszystkie jednostki zwolnione po odejściu graczki. Mutacje 7/7. Złoty hash bez zmiany.

Do rejestru (bez poprawki w 6b): Grafa s 12 i s 30 przy heat 3 przez 40 s bez radiowozu; kolejność ciał w świecie po wczytaniu zmienia jazdę kierowcy (rozjazd w milimetrach); `pullUp` nic nie robi przy `MAX_UNITS` jednostek na wezwaniach.

**Etap 6b2 (opis, poza tym PR):** obława W-3 i miejsca, do których radiowóz nie dojedzie (dach, podwórze, `lastKnown` dalej niż `CHASE_LANE` od pasa): radiowóz dojeżdża do najbliższego punktu pasa (`nearestLanePoint`), a załoga idzie pieszo do `lastKnown`. Wtedy znika ostatni pieszy Tessen z wejść ochrony i z `tessen-hunt-system.ts:145`. Ryzyko na dziś: gdy żaden radiowóz nie jest wolny (`MAX_UNITS`), w zasięgu pasa nie ma wsparcia Tessen; `HEAT_REINFORCEMENTS` liczy pieszych, a nie załogi.

Zostaje na 6c i dalej:
- (zrobione 14.12, „Wykonanie (`securityAt`)”) `securityAt` → Tessen we wszystkich dzielnicach (pytanie 3, rozstrzygnięte 13.12): sonda na tej gałęzi zmienia złoty hash `sim/test/determinism` (65883eba → 13822d7c), a ok. 21 plików testów z heat Hebi przechodzi na Tessen. Osobny PR z decyzją użytkownika o hashu;
- pursuit z przewidywaniem, separacja 6 m, offset przy graczce w aucie, strzały z okna (poziom 2);
- zderzenia brył z PodRcr, PIT, blokada, przeczesywanie pasów w 150 m, krąg na minimapie, pościg W-3 radiowozem, balans z medianą ziaren.

## Wykonanie (`securityAt`, 14.12)
Pytanie 3, odpowiedź A (decyzja użytkownika 13.12 „Tessen we wszystkich dzielnicach”, Hebi tylko jako gang). Wzorzec: jedna policja miasta w GTA i Cyberpunku 2077, a gangi mają swoje terytoria i z policją nie współpracują.

- **Reguła** (`sim/systems/crime-system.ts`, `securityAt`): ochroną każdego miejsca jest Tessen. Wcześniej Tessen pilnował tylko Nabrzeża, a w trzech pozostałych dzielnicach ochroną byli Hebi. Zgłoszenie świadka, kamery albo patrolu daje heat Tessen. Patrolem-świadkiem jest tylko Tessen (`patrolWitness`), więc ganger Hebi na swoim terenie nie zgłasza przestępstwa. Terytoria, uraza i prowokacja Hebi (ADR-0091) zostają bez zmian. Przy heat Tessen działa wsparcie z 6b: radiowozy tam, gdzie dojadą, i piesi Tessen z wejść ochrony tam, gdzie radiowóz nie dojedzie.
- **Heat Hebi** zostaje poprawnym stanem z zapisów sprzed zmiany (heat ma frakcję w zapisie, ADR-0029). Testy gałęzi „pościg innej ochrony” (`sim/test/police-shots`, `police-crew`, `kanal-patrols`) i reguły czyste w `core` z frakcją jako parametrem zostają z Hebi.
- **Testy** przeszły z Hebi na Tessen bez zmiany asercji poza frakcją: pomocnik `patrol` (`sim/test/takedown-scenes.ts`) i patrol w `app/test/takedown-witness-session` to strażnik Tessen, a heat ustawiany ręcznie w testach wsparcia, zapisu, metra i trudności to heat Tessen (wsparcie `tessen_guard`). 18 testów w 6 plikach pada bez zmiany reguły. Nowy test w `sim/test/takedown-witness`: ganger Hebi z terenem Rynku w miejscu patrolu nie jest świadkiem obezwładnienia ani zabójstwa (0 zgłoszeń, heat 0).
- **Złoty hash** `sim/test/determinism`: b66202aa → 7685856c, do wpisania przez orkiestratora („Złoty hash” wyżej). Przyczyna: strzał na podłodze testowej zgłoszony przez cywila (krok 572) daje heat 1 Tessen zamiast Hebi, a na podłodze nie ma oczu Tessen, więc szukanie rusza od razu (na końcu `searching`, 7,37 s z 20). Skróty `sim/test/reinforcement-sidestep` bez zmiany, bo ich heat to od dawna Tessen na W-3. Sonda z 6b (65883eba → 13822d7c) liczyła na hashu sprzed ADR-0119 E3 cz. 2.
- **Nie sprawdzono:** gra w przeglądarce (pościg Tessen na Starym Mieście i w Shinsekai-7 na żywo) ani balans wsparcia Tessen poza Nabrzeżem. Pełny zestaw testów i e2e puszcza CI.

## Wykonanie (etap 6b2, 14.12)
Obława Tessenu po głośnej drodze W-3 (ADR-0082 §3.7, etap 3b) przechodzi na zasady 6b: wsparcie przyjeżdża radiowozem, a załoga idzie pieszo.

**Stan przed zmianą** (`sim/systems/tessen-hunt-system.ts`, odczyt kodu 14.12): obława trwa 3 dni gry. Przy wejściu do dzielnicy i co 6 godzin gry w niej losowanie stawia oddział w drodze (flaga `tessen-hunt-squad:<liczba>@<krok>`, 2–3 osoby, 20–40 s, ostrzeżenie w HUD, G-911). W kroku oddziału `sendSquad` tworzy 2–3 **nowych pieszych** `tessen_guard` (`reinforcementEntity`, jak wsparcie ochrony ADR-0029) na wejściu ochrony z `SECURITY_ENTRIES`: 45–140 m od graczki, poza jej wzrokiem, co najmniej 60 m od kliniki, w załadowanym chunku i z drogą pieszą do niej (G-922). Stoją 1,4 m od siebie, są czujni (`alerted`), mają `lastKnown` w miejscu graczki i `lost` równe łasce śledzenia (na jej tropie, nie na piętach). Gdy wyliczona droga z wejścia nigdzie nie prowadzi, `reroute` przenosi oddział na inne wejście poza jej wzrokiem albo go usuwa z flagą „wrócił” (`tessen-hunt-back:`) i flagami wejść bez drogi (`tessen-hunt-wayless:`). Wtedy oddział wraca bez nowego ostrzeżenia, gdy graczka stanie tam, gdzie droga prowadzi. `keepTrail` trzyma świeży trop, dopóki idą do niej. Po zgubieniu graczki idą do domu jak wsparcie przy heat 0. W tym czasie nie przyjeżdża żaden radiowóz. Pieszy Tessen pojawia się znikąd, czego decyzja użytkownika z 13.12 zakazuje.

**Zmiana** (wzorzec: dyspozytor 6b, który wysyła radiowozy do miejsca, a załoga idzie pieszo):
- **Gdzie** (`huntGoals`): najbliższy punkt pasa (od 16.12 także ulicy dostawczej, 45–140 m od niej, niżej) w 140 m od graczki, z którego załoga ma drogę do niej w oknie planowania marszu (`mayWalk`: to samo piętro, okno 96 m albo prosta droga, jak dawny warunek wejścia G-922). Graczka bliżej niż 60 m od kliniki: żaden radiowóz nie przyjeżdża, jak dawniej żaden oddział (klinika to schronienie). Warunek „pas co najmniej 60 m od kliniki” wypadł po mutacji: sonda wokół kliniki (64 miejsca w 62–110 m) nie znalazła pasa bliżej niż 60 m od niej, z którego prowadzi marsz. Chunk pasa nie musi być załadowany, tak jak przy postoju radiowozów 6b.
- **Ile:** jeden radiowóz na każde dwie osoby oddziału (`CREW_SIZE`, dwa fotele). Oddział 2 to jeden radiowóz, oddział 3 to dwa (4 osoby zamiast 3). Losowanie liczby i opóźnienia zostaje bez zmian.
- **Jak** (`huntCar`, `police-call-system.ts`): wezwanie przez dyspozytora 5a (najbliższy wolny patrol albo dojazd spoza wzroku) do tego punktu. Radiowóz obławy ma flagę domeny `tessen-hunt-car:<id>`, więc zapis ją trzyma bez nowej wersji schematu. Przy `dismount` załoga wysiada także przy graczce w aucie, jeśli heat Tessen nie trwa, i dostaje trop jak dawny oddział: `alerted`, `lastKnown` w miejscu graczki, `lost` równe łasce śledzenia. Czujna załoga idzie za graczką jak każdy pościg, także przy heat 0, choć `onCallCrew` każe załodze na wezwaniu tylko patrzeć (pierwsza wersja wyłączała z niego załogę obławy; mutacja pokazała, że żaden test tego nie wymaga, więc zmiana w `ganger-perception` wypadła). `keepTrail` liczy marsz od miejsca postoju. Radiowóz czeka w `engage`, dopóki ktoś z załogi jest na tropie, potem 10 s (`CHASE_SECONDS`), a załoga wsiada. Flaga spada przy `return`.
- **Oddział w drodze** (`tessenSquadOut`, `tessenSquadAfterHer`) to także radiowóz obławy z flagą: drugi oddział nie przychodzi, czekanie jest zablokowane.
- **Usunięte:** `sendSquad`, wejścia (`entriesFor`, `huntEntry`), `reroute` i flagi `tessen-hunt-wayless:`. Flagi „wrócił” i „bez drogi” zostają tylko z zapisów sprzed zmiany: „bez drogi” spada od razu, a oddział „wrócił” przyjeżdża radiowozem bez nowego ostrzeżenia. Pieszy Tessen pojawia się teraz tylko jako wsparcie heat z wejść ochrony tam, gdzie radiowóz nie dojedzie (`crime-system`, poza tym etapem).

**Stare Miasto (prośba użytkownika 16.12, obszar AI/NPC uzgodniony z nim):** „dostawcze samochody tam wjeżdżają, to może i policja, najbliżej gdzie mogą, potem wysiadają i pogoń pieszo”. W pierwszej wersji w sercu Starego Miasta nie było pasa w oknie marszu (Rynek 575, −38: najbliższy pas 131 m dalej; deptak 240, −66: 97–114 m), więc radiowóz tam nie przyjeżdżał, a oddział w drodze przepadał. Teraz:
- **Ulice dostawcze** (`world/police-deliveries.ts`): trasy `use: "deliveries"` (ADR-0050) z deptaka i Starego Miasta (Rynek, Grodzka, Rybna, Krakowskie Przedmieście) są celami obok pasów. Nie należą do grafu, więc radiowóz wjeżdża na nie jak furgonetka: 60 m przed celem wzdłuż trasy (koniec trasy, gdy bliżej, ale nie bliżej niż 15 m), z miejsca poza jej wzrokiem i z dala od innych radiowozów, w tempie trasy. Wjeżdża od tej strony postoju, która jest dalej od niej: cała droga od startu do postoju trzyma się co najmniej 45 m od graczki (uwaga weryfikatora 16.12: na deptaku start wypadał 15 m za jej plecami, a wóz mijał ją o 2,9 m). Bez takiej drogi dyspozytor próbuje następnego celu. Powrót z ulicy dostawczej: gdy obok nie ma pasa grafu, radiowóz znika, kiedy graczka na niego nie patrzy (jak wcześniej przy braku drogi powrotnej).
- **Postój 45 m od niej** (`TESSEN_HUNT.minDistance`, uwaga weryfikatora 16.12: przy Trybunale radiowóz stawał 4 m od graczki, a załoga wysiadała jej przed nosem): na trasie, która przechodzi bliżej, punkt postoju przesuwa się wzdłuż niej w obie strony, aż będzie 45 m od graczki. Najbliższy taki punkt wygrywa, w polu widzenia albo poza nim. Wariant „poza jej wzrokiem” sprawdzony sondą: na deptaku wybierał przecznicę za blokiem, z której załoga nie doszła (64/56 m po 60 s), więc wybrałem najbliższy punkt z progiem.
- **Kolejne próby:** cel to do 3 najbliższych punktów z marszem w oknie (`GOAL_TRIES`). Radiowóz jedzie do pierwszego, do którego dyspozytor znajdzie wjazd. Przy Trybunale (450, −96) pierwszy punkt 45 m dalej nie miał wjazdu poza jej wzrokiem.
- **Dalej niż okno: bez zmiany.** Cel dalej niż okno marszu (najbliższy punkt na jej piętrze do 300 m) i marsz odcinkami (punkty pośrednie co 60 m) sprawdziłem i odrzuciłem, bo nie zmieniały wyniku. Przy pięciu miejscach poza oknem (Rynek, (560, −170), (330, −170), (350, 10), (560, 60)) wynik był ten sam z odcinkami i bez nich: 2 razy załoga ją znalazła, 3 razy wróciła. Na krawędziach mapy (100, 250), (50, 275), (0, −350), (175, −325), (225, −300) i (125, 250) z celem do 300 m też nie przyjechał żaden radiowóz. Mutacja celu do 300 m przeżyła wszystkie testy, więc kod bez wpływu nie wszedł. Po dodaniu ulic dostawczych punkt w oknie marszu ma każde z mierzonych miejsc Starego Miasta i deptaka. Gdzie go nie ma (dach, klinika), oddział przepada po spóźnieniu i próbuje znowu (G-937).

Pomiar po zmianie (ziarno 3, Tessen −60): Rynek trasa 34 m, postój 46 m od niej, załoga wysiada po 8 s, widzi ją po 20 s; deptak (240, −66) postój 45 m, załoga po 18 s, widzi po 26 s; (568, −42), (450, −96), (520, −60), (520, 0): postój 44–46 m, załoga po 10–13 s, widzi ją po 23–30 s. Testy, w których graczka ma Tessen −60 przy drodze z patrolem, łapią heat od patrolu (6a), więc testy flag obławy mają Tessen 0. Drugi radiowóz oddziału 3 dojeżdża 10–25 s po pierwszym, a przy ziarnie 2 weryfikator widział tylko jeden (odnotowane, bez zmiany).

**Złoty hash:** `sim/test/determinism` bez zmiany (7685856c na main po `securityAt`), bo na podłodze testowej nie ma obławy. Zapis bez zmiany schematu.

Testy: `sim/test/tessen-hunt-trail` (radiowóz 45–140 m od niej i 2 osoby załogi przy aucie, czujne, 0 pieszych przed nimi, przy (520, −60), (520, 0) i Trybunale (450, −96); Rynek (575, −38) i deptak (240, −66): radiowóz staje 45–60 m od niej, załoga wysiada i ją znajduje w 15 s, a wjeżdża na ulicę dostawczą poza jej wzrokiem przy każdym z 4 kierunków patrzenia; na dachu W-3 radiowóz nie przyjeżdża; przy Podzamczu załoga znajduje graczkę szybciej niż marsz/2 + 5 s, a radiowóz czeka w `engage`; oddział 3 w dwóch radiowozach, sami członkowie załóg; okaleczony gubi trop, drugi go trzyma; przy heat Tessen trop nie jest trzymany; załoga, która zgubiła graczkę, wsiada, a flaga spada; zapis w `respond` i w marszu daje ten sam stan), `tessen-hunt-wait`, `tessen-hunt-retry`, `tessen-hunt-stretch`, `w3-sabotage-loud`, `app/test/w3-sabotage-loud-session` (klinika, Krakowskie Przedmieście, oddział „wrócił” z zapisu). Mutacje: `docs/mutacje/feat-adr0116-6b2-oblawa.json`.

Do rejestru: patrol na trasie nie jest zapisywany (5b), więc po wczytaniu stoi kilka milimetrów obok, a droga wezwania, które bierze, zaczyna się o tyle dalej (test zapisu w `tessen-hunt-retry` porównuje stan do kroku przed wezwaniem i samo wezwanie).

## Wykonanie (skutki `securityAt`: kamera i tolerancja gangu, 16.12)
Decyzje użytkownika 1A i 2A z 16.12 (`docs/decyzje.md`). Wzorzec: gangi z GTA i Cyberpunka 2077 same odpowiadają na przestępstwo na swoim terenie i nie dzwonią na policję.

- **Kamera gangu (1A)** (`sim/systems/gang-witness.ts`, `gangCamera`): kamera frakcji innej niż ochrona miejsca (`securityAt`, dziś każda kamera nie-Tessen; w treści gry skrytka Hebi `dev:targ-stash-cam`) nie wywołuje `report`, więc nie daje `CrimeReported` ani heat. Dotyczy trzech miejsc: wykrycia w strefie zakazanej (`runCameras`: alarm i trop dla ludzi jej frakcji w `CAMERA_ALARM_RADIUS` zostają), przestępstwa w widoku (`witness`: ludzie jej frakcji w 20 m od kamery dostają trop do miejsca czynu, a świadkiem może być dalej kamera ochrony, patrol albo cywil) i ciała (`body-watch-system`: kamera gangu go nie zgłasza). `seenCommitting` nie liczy kamery gangu, więc obezwładnienie w jej widoku ma `witnessed: false`. Kamery Tessen bez zmian. Trop dla ludzi kamery i dla ochrony przy zgłoszeniu idzie przez jedną funkcję `tipOff`.
- **Tolerancja gangu (2A)** (`gangWitnesses`, wołane na początku `witness`): członek terenu (ADR-0091), przytomny, którego gang toleruje graczkę i który ją widzi (`glimpses`) przy strzale, napaści albo zabójstwie, prowokuje swój gang w dzielnicy (`provoke` z `territory-system`, przyczyna `alarm`, bo nowa przyczyna to zmiana kontraktu `TerritoryProvocation`). Kradzież, wtargnięcie i włamanie nie prowokują. Gang już nietolerancyjny nie jest prowokowany drugi raz. Policji nikt nie zgłasza.
- **Różnica wobec heat Hebi sprzed `securityAt`:** prowokacja trwa `provokedHours` (6 godzin gry, ok. 6 min) i dodaje 5 urazy, a heat Hebi trwał do końca szukania. Ludzie gangu w pobliżu nie dostają tropu do miejsca czynu (dawne `sendSecurity` w 50 m); widzący gangster sam ją widzi i po prowokacji zaczyna walkę jak przy heat.
- **Testy:** `sim/test/gang-camera` (strefa: kamera Hebi 0 zgłoszeń, heat 0, trop gangstera 15 m od graczki, kamera Tessen zgłasza `trespass`; obezwładnienie w widoku kamery Hebi: 0 zgłoszeń, `witnessed: false`, trop do miejsca; ciało w widoku: 0 zgłoszeń), `sim/test/takedown-witness` (członek Rynku widzi obezwładnienie i zabójstwo: 1 `TerritoryProvoked` rynek, gang Kanału sprowokowany, 0 zgłoszeń; strzał, napaść, zabójstwo po 1, wtargnięcie, kradzież, włamanie 0, dwa czyny naraz 1; tyłem do czynu: gang spokojny). Pomocnik `camera` w `sim/test/takedown-scenes` to kamera Tessen (wcześniej Hebi), z frakcją jako parametrem. Dowód `pnpm dowod`: 5 z 14 testów pada z plikami z bazy. Mutacje `docs/mutacje/adr0116-kamera-gangu.json`: 9/9.
- **Złoty hash** `sim/test/determinism` bez zmiany (7685856c): na podłodze testowej nie ma kamery gangu ani członka terenu.
- **Nie sprawdzono:** gra w przeglądarce (skrytka Hebi w Alchemii przy zleceniu `retrieve`, prowokacja Rynku po strzale na żywo). Pełny zestaw testów i e2e puszcza CI.

## Etap 6c (plan, 16.12): pościg z przewidywaniem
Pierwsza spójna część punktu „pursuit z przewidywaniem…” z „Zostaje na 6c i dalej” (wyżej, 6b). Zderzenia brył z PodRcr, PIT, blokada, przeczesywanie pasów, krąg na minimapie i pościg W-3 radiowozem to następny etap. Wzorzec: pursuit i offset pursuit Reynoldsa („Steering Behaviors For Autonomous Characters”, 1999) na grafie pasów, jak radiowozy GTA, które jadą za autem gracza po drogach, a nie na przełaj.

Plan (kod w nowym `sim/world/police-pursuit.ts` z czystymi regułami i w `sim/systems/police-pursuit.ts` z krokiem jednostki, bo `police-call-system.ts` ma 483 linie; obszar AI/NPC `systems/ai` bez zmian):
1. **Przewidywanie** (`lead`): cel `p + v·T`, `T = min(3 s, d / (v_własna + 1))`, `p` i `v` graczki (jej auta, gdy jedzie), `d` od radiowozu do niej. Tylko przy kontakcie (heat Tessen bez `searching`): w szukaniu cel to `lastKnown`, jak w 6b.
2. **Pogoń za autem:** jednostka pościgu (`keptOnHunt`) bez załogi na zewnątrz, gdy graczka jedzie autem, co `REPLAN` (1 s, po numerze kroku, więc zapis daje ten sam przebieg) bierze punkt pasa najbliższy celu (w `CHASE_LANE`) i, gdy różni się od końca jej drogi o więcej niż `REAIM`, jedzie tam nową drogą od miejsca, w którym jest (`respond`, bez postoju i bez `remount`). Dotyczy też jednostki stojącej w `engage` z załogą w środku. Różnica wobec §5: tylko po pasach, bez jazdy na przełaj w 60 m od niej (pasy są wolne od brył, jazda poza nimi wymaga omijania przeszkód, które przyjdzie z blokadą).
3. **Offset przy graczce w aucie:** jednostka o randze `k` (kolejność id wśród `keptOnHunt`) celuje w punkt `BEHIND + k·PARK_GAP` za przewidywanym miejscem graczki w osi jej ruchu. Kolumna za nią zamiast obstawienia z boków, bo punkt z boku trafia na pas przeciwny i daje objazd.
4. **Separacja 6 m:** kierowca radiowozu staje 6 m (`SEPARATION`) za innym radiowozem Tessen zamiast 2,5 m (`STOP_GAP`) za każdym autem.
5. **Załoga przy wysiadającej graczce** (odstępstwo z 6b): jednostka stojąca z załogą w środku wypuszcza ją, gdy graczka idzie pieszo w `CHASE_NEAR` od radiowozu przy pościgu Tessen.
6. **Strzały z okna (poziom 2):** pasażer radiowozu, który ją widzi, strzela bronią jednoręczną w ramach żetonów ataku, tylko gdy graczka strzelała. Wymaga strzelca bez ciała (pasażer nie jest encją w aucie) i żetonu poza encją: robię na końcu, jeśli zostanie miejsce w przebiegu, inaczej osobny PR (6c2).

Kryteria przyjęcia: każde zachowanie ma test, który pada bez zmiany (`pnpm dowod`), a mutacje są w `docs/mutacje/feat-adr0116-6c.json`; graczka jadąca Grafą 12 m/s ma radiowóz z celem przed sobą (przewidywanie) i radiowóz w ruchu za sobą w ciągu 20 s; dwa radiowozy pościgu celują w różne punkty co najmniej 10 m od siebie; dwa radiowozy nie zbliżają się na mniej niż 5 m; po wyjściu z auta przy stojącym radiowozie załoga (2 osoby) wysiada w 3 s; zapis w trakcie pogoni daje ten sam przebieg; nowy test do ok. 3 s; złoty hash `sim/test/determinism` bez zmiany (na podłodze testowej nie ma radiowozów), schemat zapisu bez zmiany.

## Wykonanie (etap 6c, 16.12)
Punkty 1–5 planu 6c. Kod w `sim/world/police-pursuit.ts` (reguły i krok jednostki) i dwa wywołania w `police-call-system.ts` (`afterHerCar` przed jazdą, `crewToHer` przy postoju). `wayFrom` przeszło do nowego pliku (483 → 472 linie).

- **Przewidywanie i pogoń** (`aimAt`, `afterHerCar`): przy pościgu Tessen z kontaktem (bez `searching`) i graczce za kierownicą jednostka poziomu (`keptOnHunt`) bez załogi na zewnątrz co `REPLAN` (1 s, po numerze kroku) celuje w `lastKnown + v·T` (`v` jej auta, `T = min(3 s, d/(v_własna + 1))`), cofnięte o `BEHIND` (9 m) plus `PARK_GAP` (11 m) na rangę. Punkt pasa w `CHASE_LANE` biegnącego w jej kierunku (`aimLane`); gdy różni się od końca drogi albo od miejsca postoju o więcej niż `REAIM` (6 m), jednostka jedzie tam nową drogą od miejsca, w którym jest (`respond`, bez `remount`). Miejscem graczki jest `lastKnown`, a nie jej pozycja: przy kontakcie to to samo, a testy 6b z `lastKnown` z dala od auta zostają bez zmiany.
- **Stojące auto graczki** (poniżej `STILL`, 1 m/s): kolumna za autem w osi jego kursu. Nową drogę dostaje tylko jednostka w drodze, której koniec leży w `BEHIND + REAIM` od jej auta (bez tego radiowóz jechał pod jej auto i stał w `respond`). Jednostka w drodze do miejsca 6b i jednostka zaparkowana zostają przy regułach 6b (rząd, `seenAway`).
- **Separacja** (`SEPARATION`, `room` w `Obstacle`): kierowca staje 6 m za innym radiowozem Tessen, za każdą inną przeszkodą 2,5 m jak dotąd.
- **Załoga przy pieszej graczce** (`crewToHer`): jednostka w `engage` z załogą w środku wypuszcza ją (`crewOut`, miejsce wezwania przy graczce), gdy graczka idzie pieszo w `CHASE_NEAR` (60 m) od radiowozu przy pościgu Tessen. Koniec odstępstwa z 6b.
- **Różnice wobec planu:** strzały z okna (pkt 6) idą do 6c2. Pasażer w aucie nie jest encją, a `fireShot` i żetony ataku (ADR-0089) wymagają strzelca z ciałem i walką. Potrzebny jest strzelec bez ciała z bronią jednoręczną i żeton poza encją, co jest osobną zmianą w AI. Dwa strażniki z pierwszej wersji wypadły po mutacjach: pierwszeństwo pasa, na którym jest graczka, w `aimLane` oraz cięcie drogi jednostki bliższej graczce niż jej miejsce w kolumnie. Po kolumnie za kursem auta cel leży na jej pasie, więc oba strażniki nie zmieniały przebiegu.

Pomiar (Grafa, ziarno 3, heat 2, graczka 6 m/s od s 200 przez 12 s, potem stoi): po 10 s droga pierwszej jednostki kończy się przed graczką, a drugiej 11 m dalej z tyłu. Bez zmiany obie kończyły się na s 206, 54 m za nią. Po zatrzymaniu radiowóz stoi 20 m za nią, a bez zmiany 61–71 m. Szczelina między radiowozami w `police-chase` (ziarna 1, 2 i 3) wynosi 5,85, 6,56 i 5,85 m, a bez separacji 3,26, 5,67 i 3,26 m. Przy 12 m/s na Grafie radiowozy nie doganiają graczki: łuki ograniczają je do ok. 10 m/s średnio (`LATERAL` 3,5 m/s²). To strojenie zostaje na balans.

**Poprawka po weryfikacji:** nowa droga co sekundę zerowała `stuck`, `blocked` i `aside`. Radiowóz zatrzymany przez auto na pasie stał więc do końca pościgu (`stuck` najwyżej 0,98 s), bo nie dochodził do `STUCK_AFTER` (utrata bryły poza wzrokiem, v1742). Z tego samego powodu nie dochodził do `PASS_AFTER`, czyli nie omijał pieszego. Teraz jednostka już w drodze zachowuje te liczniki, a zeruje je tylko ta, która rusza z postoju. Ranga w kolumnie liczy jednostki poza `return` według id, tak jak `keptOnHunt`. Jednostki poziomu są pierwsze w tej kolejności, więc dziura zostaje tylko wtedy, gdy jednostka poziomu ma załogę na zewnątrz. Zostaje bez zmiany.

Testy: `sim/test/police-pursuit` (reguły `leadTime` i `aimAt`; pas w jej kierunku; pogoń, kolumna i postój za nią z załogą w środku; zapis w trakcie pogoni; załoga wysiada przy graczce 20 m od radiowozu, a nie wysiada 80 m dalej ani po końcu pościgu; sedan 18 m przed radiowozem w pościgu: radiowóz traci bryłę poza jej wzrokiem), `sim/test/police-chase` (próg szczeliny 2 → 5 m). Mutacje: `docs/mutacje/feat-adr0116-6c.json`. Złoty hash bez zmiany, bo na podłodze testowej nie ma radiowozów. Zapis bez zmiany schematu: droga jednostki jest już zapisywana (v59).

Zostaje: strzały z okna (6c2), potem zderzenia brył z PodRcr, PIT, blokada, przeczesywanie pasów, krąg na minimapie, pościg W-3 radiowozem i balans z prędkością pościgu.

## Wykonanie (etap 7a, 17.12)
Cywilny Cyberpunk Hovercar w ruchu ulicznym: wypiek (`tools`), bryła i fizyka (`core`, `sim`), wygląd (`engine`, `app`), wpis w „Autorach” (`ui`). Bez zbliżenia `-hi` i bez zmiany wersji zapisu.

Pomiar źródła (`free_cyberpunk_hovercar.glb`, sha256 z `tools/assets/sources.json`): 86 943 trójkąty w 126 częściach (7 węzłów o skali zero, 28 trójkątów, i grunt sceny pominięte: 86 913), 7 materiałów (`cdp_metal` 44 736, `cdp_plastic` 15 224, `cdp_body` 14 220, `gloss` 10 626, `thruster` 1155, `white_light` 952), 11 obrazów. W skali pliku 6,26 × 2,84 m, 2,38 m od spodu pierścieni do płetwy. Pierścienie (`Torus.000`–`002`: opona z plastiku i obręcz z metalu) stoją na gruncie sceny: jeden pod nosem, dwa z tyłu.

Wzorce jak w etapie 2: dyskretny LOD z budżetem na poziom (Luebke i in., 2002), Type Object (`VEHICLE_VARIANTS["cyber-hover"]` z jednym wyglądem `veh-cyber`), flota Flyweight (ADR-0050). Udział w ruchu jak Datsun (`bodyOf`, 4.12), z własną solą.

Wynik:
- **Skala i bryła:** jedna skala 0,75 (4,7 m długości), 2,14 m szerokości, płetwa 2,13 m nad drogą przy zawisie 0,35 m. `VEHICLE_SIZE["cyber-hover"]`, pudło kolizji 2,14 × 1,78 × 4,7 m (od spodu pierścieni do płetwy), środek masy 0,6 m nad spodem pierścieni. Bryły nie ma w `VEHICLE_MODELS` (to udział losowania, nie losowanie).
- **Wypiek** `tools/city_vehicle_cyber.py` (`city_kit.py --cyber`, też z `--looks`), Blender bez okna (`decimate.py`, jeden wątek, `setarch -R`). Role z materiałów: lakier w barwach ulicy, chrom `metal`, plastik `dark`, szkło, opony pierścieni `tyre`, obręcze `neon-violet`, dysza `neon-amber`, lampy po miejscu (przód `headlight`, tył `taillight`, reszta `neon-cyan`). Trójkąty:
  - bliska 2492 (budżet 2500), Blender rola po roli, każdy pierścień osobno. Chrom stawał na ok. 1200 (ok. 300 zamkniętych części), więc rola, która nie mieści się w udziale, traci kolejno drobniejsze części (`STEPS`);
  - telefon 350 (350): obręcze (3 × 35) i lampy Blenderem, nadwozie grupowane (`simplifySloppy`) i zwijane jak telefon radiowozu. Sam Blender zostawiał przy ok. 300 trójkątach strzępy otwartych paneli i dziury (zrzut z Cycles, 17.12). Bez chromu (jego podwozie to samo 170 trójkątów) i bez opon pierścieni;
  - daleka 110 (`far_lod`);
  - plik 191 KB; dwa przebiegi naraz dają te same bajty (crc `16da71e8`).
- **Fizyka** (`CYBER_HOVER`): zawis radiowozu na trzech repulsorach w spodach pierścieni z wypieku (nos 1,585 m przed środkiem, tył 0,585 m za nim, rozstaw 1,65 m), zawis 0,35 m, jałowy 0,15 m, 1350 kg, 6 m/s², 220 kW, `Cd·A` 0,8 m²; reszta stałych jak radiowóz. `hover.ts`: ciężar gondoli z reguły dźwigni dzieli się między gondole jej strony środka masy (nos 0,27 ciężaru, każda z tyłu 0,365), sztywność, tłumienie i siła największa na liczbę gondol zamiast stałego 4. Radiowóz liczy to samo bit w bit. Na starym kodzie trójkołowiec wisiał 0,257 m zamiast 0,35 m.
- **Ruch:** `trafficBodyOf` (core) daje hovercara co trzydziestemu wylosowanemu sedanowi i hatchbackowi pasa (sól 23). Udział Datsunów i każde inne losowanie zostają, zaparkowane auta też. Pasy z własnym losowaniem (rampa P-1 Alchemii do kabin wydawania) zostają przy `bodyOf`, bo do kabin wjeżdżają tylko auta do taksówki (`traffic-ramp.test.ts`). W ziarnie 7 to ok. 1,8% aut ruchu. Ruch kinematyczny rysuje go na zawisie, bo plik ma spody pierścieni na 0,35 m.
- **Przejęcie:** bez nowego kodu, bo `takeCar` i `carOn` znały zawis z etapu 3. `strike-front` ma wiersz nosa (krawędź 1,0 m, szyba 1,5 m 1,4 m za nią, szczyt 1,9 m). Zapis przyjmuje `cyber-hover` jako wartość więcej, bez pola (jak Datsun 4.12), więc bez v66.
- **Testy:** `sim/test/cyber-hover.test.ts` (zawis poziomo, 0–100 km/h w 4–7 s, prędkość maksymalna 170–220 km/h, postój na zboczu 15%, udział w ruchu, przejęcie z ruchu i jazda), `core/test/vehicle-bodies.test.ts` (udział 1/30, reszta bez zmian), `engine/test/vehicle-cyber-look.test.ts` (budżety, wymiary, pierścienie na zawisie). Złote hashe bez zmian. Bramki zielone (typecheck, lint, depcheck, code-health, test:related, hashes:check, build).

Czego etap 7a nie zrobił i nie sprawdził:
- zbliżenia `veh-cyber-hi` z kabiną, fotelem i drzwiami. Silnik zostaje przy wersji bliskiej (`CloseUpFiles`), więc sondy fotela (`vehicle-probes.ts`) nie mają czego mierzyć, a `hips` 1,0 m to szacunek;
- kołysania (`hoverFx` idzie za belką radiowozu) i buczenia hovercara w ruchu kinematycznym;
- wyglądu w grze, na telefonie i w migawce e2e (tylko zrzuty pliku z Cycles w Blenderze);
- test przejęcia podmienia ciało auta na drodze. Hovercar z samego ziarna na Alei Tysiąclecia trafia się rzadko (ok. 1 na 55 aut).

## Etap 7b (plan, 17.12): drony zwiadowcze Tessenu
Pkt 7b z „Etapów”. Wzorzec: śmigłowiec policji w GTA V i dron zwiadowczy w Watch Dogs 2, które przy najwyższym poziomie poszukiwania wiszą nad graczem, podają jego pozycję jednostkom na ziemi i nie strzelają, a gracz może je zestrzelić albo zhakować.

- **Kiedy:** pościg Tessen na poziomie 3. Dwa drony (`DRONE_COUNT`) przylatują z 250 m (poza zasięgiem rysowania patroli dronów, `PATROL_LOD`: najwyżej 220 m) na wysokości przelotowej, a nad graczką wiszą 10 m nad nią i 5 m w bok, jeden z każdej strony. Zestrzelony albo zhakowany dron wraca po 60 s, dopóki trwa poziom 3. Gdy poziom spada albo pościg się kończy, drony odlatują i znikają 250 m od niej.
- **Kontakt:** dron widzi graczkę w 50 m, gdy nic stałego nie zasłania linii od drona do jej piersi (`clearSight`, jak kamera). Wtedy `hunterContact` daje kontakt, więc `heatContact` odświeża `lastKnown`, a radiowozy 6b i 6c jadą tam, gdzie ona jest. Wnętrza i metro zrywają kontakt, bo dach zasłania linię.
- **Nie strzela:** dron nie ma broni ani żetonu ataku.
- **Zestrzelenie:** strzał graczki, którego linia przechodzi w promieniu 0,7 m od środka drona, to trafienie (wzorzec: promień i bryła z 6a, `police-shots`). Po trzech trafieniach dron spada.
- **Hakowanie:** dron jest urządzeniem (`device`, rodzaj symulacji `drone`), więc skaner daje mu istniejący rodzaj celu `device` z `HackTargetKind` (ping, odwrócenie uwagi, zwarcie). Zwarcie (`short_circuit`) strąca drona. Bez nowego rodzaju celu w `core`.
- **Kontrakt (zmiana w `core/ports`):** nowy wariant `ViewDescriptor` `{ kind: "drone" }`. Renderer rysuje go modelem niskiego patrolu Tessen, który już jest w grze (`drone-props.glb`, `patrol-models.ts`), w dwóch własnych miejscach wspólnej siatki dronów, na każdej jakości grafiki, także na telefonie. Wygląd modelu bez zmian.
- **Zapis i hash:** drony nie są zapisywane. Po wczytaniu przy poziomie 3 przylatują znowu. Na podłodze testowej nie ma poziomu 3, więc złoty hash się nie zmienia.

## Wykonanie (etap 7b, 17.12)
Plan 7b wyżej bez odstępstw w zasadach. Kod: reguły w `sim/world/scout-drones.ts`, krok dronów w `sim/systems/scout-drone-system.ts` (w `createSystems()` po `patrolWatchSystem`, przed walką i przed `crime`), kontakt jednym warunkiem w `hunterContact` (`crime-system.ts`), trafienie jednym wywołaniem `shootDrones` w `fireShot` (`combat-system.ts`), obok `policeHearShot`.

- **Encja drona:** `device` rodzaju `drone` (typ symulacji `DeviceKind`, nie kontrakt `core`), frakcja Tessen, widok `{ kind: "drone" }`, komponent `scoutDrone` (ranga, trafienia, czas spadania, odlot), bez `chunk`, więc strumieniowanie go nie usuwa. `velocity` tylko dla interpolacji: bez `body` ruch i kolizje go nie dotyczą. Kamery (`cameraSeesPoint`, strefy, świadkowie, ciała) liczą tylko rodzaj `camera`, więc dron nie zgłasza przestępstw ani ciał; jego jedynym skutkiem jest kontakt.
- **Lot:** prosto do celu z prędkością 25 m/s (`DRONE_SPEED`): na wysokości przelotowej 35 m nad jej stopami, gdy jest dalej niż 30 m, potem 10 m nad nią i 5 m w bok wzdłuż osi x (ranga 0 po lewej, 1 po prawej). Przodem do niej. Bez omijania budynków: 35 m to ponad dachami Starego Miasta i Nabrzeża, a nad nią 10 m.
- **Zastępstwo:** strącony dron znika po 1,5 s spadania (`DRONE_FALL`, grawitacja). Jego ranga wraca po 60 s (`DRONE_REPLACE`), licznik w zamknięciu systemu jak `aware` w `crime`, bez zapisu. Przy odlocie licznik się zeruje.
- **Hakowanie:** `hackTargetKind` daje dla każdego `device` poza kamerą rodzaj `device`, więc skaner listuje ping, odwrócenie uwagi i zwarcie bez zmiany w `core`. Zwarcie ustawia `broken`, a dron z `broken > 0` spada. Nazwa w skanerze: `scan.name.drone` („Dron Tessenu”).
- **Renderer** (`engine/renderer/drones/drone-views.ts`, `babylon-renderer.ts`): `DroneViews.scout(id, t, spawn)` trzyma transformacje dronów symulacji. Rysuje je w dwóch miejscach rodzaju `scout` z bliskim modelem niskiego patrolu (`patrolTemplates(...).near`, z paskiem świateł i plamą reflektora na bruku tam, gdzie jest plan patroli). Na telefonie (`low`) drony miasta nie latają, a siatka włącza się tylko dla dronów Tessen. Wygląd modelu bez zmian.
- **Złoty hash** `sim/test/determinism` bez zmiany (10/10 testów): na podłodze testowej nie ma poziomu 3. **Zapis** bez zmiany schematu (v65 na main): drony nie są zapisywane, a po wczytaniu przy poziomie 3 przylatują znowu z 250 m.

Testy: `sim/test/scout-drones` (reguły celu, lotu i trafienia; poziom 3: dwa drony 250 m od niej, po 12 s 5 m w bok i 10 m nad nią, przy poziomie 2 żadnego; kontakt: szukanie przy starcie, kontakt po 12 s, a po przejściu 30 m `lastKnown` przy niej, bez dronów szukanie trwa; trzy trafienia z broni graczki strącają drona, drugi zostaje, a przez 8 s nie przychodzi nowy; dron jest celem `device` ze zwarciem, a `broken` go strąca; spadek poziomu: odlatują w 12 s; gra wczytana przy poziomie 3 nie ma dronów, a po kroku przylatują dwa z 250 m), `engine/test/drone-flight` (dron Tessen na jakości `low` pojawia się, idzie za transformacją i znika). Dowód: bez warunku w `hunterContact` pada test kontaktu, bez `shootDrones` w `fireShot` test strzałów, bez systemu w `createSystems()` 5 z 6 testów, bez `broken` test zwarcia.

Sonda (Grafa s 60 i s 400, ziarno 3, graczka przesuwana o 12 m co sekundę przez 10 s): oba drony 5,0 m od niej, kontakt bez przerwy. Przy s 400 załogi zabijają ją po 7 s, a drony znikają z końcem gry.

Nie sprawdzono: gra w przeglądarce (wygląd dronów nad nią, plama reflektora, zestrzelenie myszą i dotykiem), kontakt pod dachem i w metrze (zakłada `clearSight`), pościg autem sportowym szybszym niż 25 m/s, balans poziomu 3 z dronami. Zostaje: strzały z okna (6c2) i dalsze punkty 6c.

**Poprawki po weryfikacji (17.12):**
- *Poza encjami zapisu.* Dron nie ma klucza, więc `Simulation.snapshot` nie bierze go do `entities` (wcześniej `scout-drone:0` i `:1`). Hak drona nie daje XP, bo nie ma go po czym zapamiętać.
- *Wczytanie bez rozjazdu* (CI: `sim/test/save-load-stuck-walk`, seed 5, 3 gwiazdki, rozjazd w 1. kroku). Lecący dron to flaga domeny `scout-drone:<ranga>@<krok>/<trafienia>`, a czas do powrotu strąconego to `scout-drone-back:<ranga>@<krok>`. Flagi idą z domeną, więc schemat zostaje v65 (wzorzec `tessen-hunt-car:` z 6b2). Miejsce drona to funkcja jej miejsca i kroku startu (`droneAt`): przylot 25 m/s z 250 m względem niej, potem 10 m nad nią i 5 m w bok. Wczytana gra stawia go więc tam samo. Spadający i odlatujący dron nic nie widzi i nie ma flagi, a wczytanie go pomija (tylko wygląd). Różnica wobec pierwszej wersji: dron nie zostaje za szybkim autem, a graczka gubi go tylko zasłoną albo strąceniem.
- *Odwrócenie uwagi na dronie zostaje.* Listę hacków liczy z rodzaju celu `core` (`quickhacksFor`, `hackInSlot`) w UI i w sim. Zdjęcie go z drona wymaga nowego rodzaju `drone` w `HackTargetKind`, czyli dopisku do ADR.
- *Złote hashe* `sim/test/reinforcement-sidestep` (seed 5, 3 gwiazdki na W-3) zmieniają się przez flagi w domenie. Wpisuje je orkiestrator. `sim/test/determinism` bez zmiany.

## Etap 7c (plan, 17.12): quickhack na drony zwiadowcze
Domknięcie hakowania dronów z 7b (uwagi weryfikatora). Quickhack na lokalizator skradzionego radiowozu z listy „Etapy” (dawny pkt 7c, cel `vehicle`) przechodzi do osobnego PR-u 7d. Wzorzec: dron w Watch Dogs 2, który da się zhakować i strącić, ale nie da się go użyć jak przynęty.

- **Kontrakt (zmiana w `core/hacking`, dopisek Architekta):** `HackTargetKind` dostaje rodzaj `drone`. W tabeli `QUICKHACKS` dron jest celem pingu i zwarcia, a nie odwrócenia uwagi (dziś hałas drona 10 m nad graczką ściąga strażników prosto do niej), oślepienia ani paraliżu. Lista skanera dla drona: 1 ping, 2 zwarcie. Inne rodzaje celu bez zmian, więc klawisze kamer, urządzeń i osób zostają.
- **Cel skanera:** `hackTargetKind` daje `drone` tylko lecącemu dronowi. Spadający (1,5 s) i odlatujący dron nie jest celem skanera ani łańcucha (Chain), a wgrywanie na niego się urywa (`lost-target`, połowa RAM wraca).
- **Zapis wgrywania:** cel wgrywania na drona zapisuje się jako `scout:<ranga>` (jak `security:<n>`), nie `#id`, które po wczytaniu nie wskazuje niczego. `findTarget` szuka lecącego drona tej rangi.
- **Wczytanie:** `Simulation.fromSnapshot` stawia lecące drony z flag `scout-drone:` od razu, w miejscu z `droneAt` dla kroku zapisu. Skaner idzie w kroku przed systemem dronów, więc bez tego pierwszy krok po wczytaniu nie widzi drona i urywa wgrywanie. Bez zmiany schematu zapisu (v65).
- **Aplikacja i UI:** karta skanera rozpoznaje drona po komponencie `scoutDrone`: rodzaj „Dron”, nazwa „Dron Tessenu”, wrogi. Podświetlenie wrogie (czerwone), bo dron na nią poluje. Teksty w `i18n/{en,pl}`.
- **Testy:** reguły listy hacków dla drona; dron spadający i odlatujący poza skanerem; zapis i wczytanie w trakcie wgrywania zwarcia na drona daje ten sam przebieg (`firstDivergence` bez rozjazdu, dron strącony w obu); karta skanera w aplikacji.
- **Hash:** `sim/test/determinism` bez zmiany (na podłodze testowej nie ma poziomu 3). Skróty `sim/test/reinforcement-sidestep` sprawdzane ręcznie, nowe wartości wpisuje orkiestrator.

## Wykonanie (etap 7c, 17.12)
Plan 7c wyżej bez odstępstw. Kontrakt: `HackTargetKind` z `drone` (`core/hacking/quickhacks.ts`), ping i zwarcie mają w `targets` rodzaj `drone`. Kod: `hackTargetKind`, `targetRef` i `findTarget` (`sim/systems/scanner-system.ts`), `restoreScoutDrones` (`sim/systems/scout-drone-system.ts`, wołane w `Simulation.fromSnapshot` po `restorePolice`), `scanKind` i `scanTargetVm` (`app/scan-view.ts`), `scanClassOfTarget` (`engine/renderer/scan-highlight.ts`), klucz `scan.kind.drone`.

- **Wczytanie:** lecący dron z flagi staje w `droneAt(ranga, jej miejsce, (krok zapisu − 1 − start) · dt)`, czyli tam, gdzie zostawił go ostatni krok zapisanej gry. Spadający i odlatujący dalej nie wracają (tylko wygląd). Efekt pingu na samym dronie (`hackFx.pinged`, obrys) po wczytaniu znika, bo dron nie jest encją zapisu; strażnicy Tessen oznaczeni pingiem go zachowują.
- **XP:** hak drona dalej nie daje XP (bez klucza w `xpKey`).
- **Złoty hash** `sim/test/determinism` bez zmiany, skróty `sim/test/reinforcement-sidestep` bez zmiany względem 7b (oba sprawdzone ręcznie). Schemat zapisu bez zmiany (v65).

Testy: `sim/test/scout-drone-hacks` (listy hacków czterech rodzajów; spadający i odlatujący dron nie jest celem; klawisz 2 na dronie to zwarcie z celem `scout:0`, klawisz 3 nic nie zaczyna, dron spada; zapis w 20. kroku zwarcia i wczytanie: `firstDivergence` bez rozjazdu przez 180 kroków, dron strącony w obu), `sim/test/scout-drones` (dron celem `drone`), `app/test/wave1-hud` (karta drona po angielsku i polsku), `engine/test/scan-highlight`. Dowód: bez `restoreScoutDrones` rozjazd w 1. kroku po wczytaniu; przed zmianą `core` klawisz 2 na dronie był odwróceniem uwagi, a 3 zwarciem (4 z 4 testów padały).

Sonda (ziarna 3, 5 i 11, Grafa s 120, 200 i 400, ping i zwarcie, zapis po 1, 30 i 70 krokach wgrywania): 18 z 18 przebiegów bez rozjazdu przez 180 kroków, zwarcie strąca drona w obu grach.

Nie sprawdzono: skaner na dronie w przeglądarce (karta, obrys na modelu w siatce dronów, dotyk), Chain (łańcuch) z drona na drugiego drona w grze (reguła `chainTarget` po rodzaju celu go dopuszcza). Zostaje 7d: quickhack na lokalizator skradzionego radiowozu (cel `vehicle`).

## Etap 7d (plan, 17.12): quickhack na lokalizator
Numer: w „Etapach” ten krok był opisany jako 7c, ale etap 7c zajęły w PR-ze dronów (#1798 i następny) quickhacki na drony, więc quickhack na lokalizator to 7d.

Wzorzec: tabela quickhacków jako Type Object (ADR-0028), czyli nowy wiersz i nowy rodzaj celu zamiast osobnego mechanizmu. Wzór z gier: w Cyberpunku 2077 quickhacki na pojazdy działają przez skaner, a w Watch Dogs 2 graczka kasuje namiar policji z telefonu. Różnica: tu celem jest wyłącznie radiowóz, którym graczka jedzie, a nie dowolne auto w stożku skanera.

Kontrakt (`core/src/hacking/quickhacks.ts`, rodzaj celu trafia też do zdarzenia `ScanFocusChanged.kind`, więc ten dopisek jest zgodą na poszerzenie):
- **`HackTargetKind` dostaje `"vehicle"`**, dopisany w osobnej linii unii, bez przestawiania istniejących rodzajów (PR dronów dopisuje swój rodzaj obok).
- **Nowy quickhack `wipe_locator`** („Wipe Locator” / „Kasuj lokalizator”): cel tylko `vehicle`, kategoria `covert`, 4 RAM, wysyłanie 2 s, efekt natychmiastowy. Listy pozostałych rodzajów celu się nie zmieniają, więc klawisze 1–5 przy kamerach, urządzeniach i ludziach znaczą to samo co wcześniej.

Reguły w `sim` (`scanner-system`):
- **Cel:** gdy graczka prowadzi auto z działającym lokalizatorem (`car.locator` > 0, ma go tylko przejęty radiowóz), fokusem skanera jest to auto, przed wszystkim w stożku. Cyberdek jest wpięty w sieć radiowozu. Gdy lokalizator zgaśnie albo graczka wysiądzie, auto przestaje być celem i stożek działa jak wcześniej. Pustego radiowozu z zewnątrz zhakować się nie da („tylko w skradzionym radiowozie”).
- **Efekt:** kasuje resztę czasu lokalizatora (`car.locator` znika). Na końcu tego samego kroku `locatorContact` w `crime-system` daje `heatLost`, jeśli nikt z Tessenu jej nie widzi, więc zaczyna się szukanie. Kara −5 u Tessenu zostaje, bo reputacji efekt nie rusza. Ślad (`QuickhackTraced`) działa jak przy każdym quickhacku.
- **Bez XP i bez łańcucha:** auto nie ma klucza wroga, więc `grantQuickhackXp` nic nie daje, a `Chain` nie znajduje drugiego celu tego rodzaju.
- **Zapis bez nowej wersji:** cel wysyłania w zapisie to `vehicle:driven`, czyli auto z `session.driving`. Gra zapisana w trakcie wysyłania kończy je po wczytaniu, inaczej niż cel `#<id>` (G-194). `Upload.hackId` przyjmuje jedną wartość więcej, bez nowego pola, jak Datsun 4.12. Stan lokalizatora jest w zapisie od v55.
- **HUD:** karta skanera z rodzajem `scan.kind.vehicle` i nazwą radiowozu; renderer nie podświetla auta, w którym graczka siedzi (`scanClassOfTarget` daje null dla `vehicle`).


## Wykonanie (etap 7d, 17.12)
Quickhack na lokalizator według planu wyżej (`core`, `sim`, `app`, katalogi tekstów). Bez zmian w rendererze, w `ports`, `events` i `commands` poza poszerzeniem rodzaju celu, bez nowej wersji zapisu.

Wynik:
- `HackTargetKind` z `"vehicle"` w osobnej linii unii; `wipe_locator` (4 RAM, 2 s, `covert`) jako jedyny hack tego rodzaju. Listy kamer, urządzeń i ludzi bez zmian (test).
- `scanner-system`: fokus to radiowóz z działającym lokalizatorem, którym graczka jedzie (`drivenLocatedCar` w `police-car.ts`), przed stożkiem. Efekt `wipeLocator` usuwa `car.locator`. Cel w zapisie `vehicle:driven`.
- `app/scan-view`: karta „Radiowóz” / „Patrol car”, frakcja Tessenu, bez profilu.
- Złote hashe `sim/test/determinism` i `sim/test/reinforcement-sidestep` bez zmian (sprawdzone ręcznie).

Testy:
- `sim/test/police-locator-hack`: tabela; za kierownicą fokus na radiowozie, upload 4 RAM, przez wysyłanie kontakt trwa, po nim brak lokalizatora, szukanie Tessenu w tym samym kroku, reputacja bez zmiany; z zewnątrz pusty radiowóz nie jest celem; zapis w trakcie wysyłania i po nim bez rozjazdu (`firstDivergence` null). Bez zmian w `sim` padają 2 z 4; z celem `#<id>` zamiast `vehicle:driven` zapis w trakcie wysyłania rozjeżdża się w 1. kroku.
- `app/test/wave1-hud`: karta radiowozu w en i pl, auto bez lokalizatora nie jest celem.

Czego etap 7d nie sprawdził:
- przeglądarki i telefonu: czy skaner w aucie jest dostępny z dotyku (przycisk skanera w HUD jazdy) i jak karta wygląda nad deską;
- czasu świata przy skanerze w czasie jazdy (`SCAN_TIME_SCALE` spowalnia świat, a wysyłanie idzie w czasie graczki), czyli balansu 2 s w pościgu.
- po scaleniu z 7c: póki lokalizator działa, radiowóz zajmuje fokus skanera także przed dronami zwiadowczymi, więc w tym czasie (do 30 s po przejęciu) drona z radiowozu zhakować się nie da. Drony przylatują dopiero na poziomie 3, więc oba stany spotkają się rzadko; do oceny w grze.

## Etap 8a (plan, 17.12): kradzież auta przy policji
Stan na dziś (grep `offend(…, "theft")`, `sim/systems/vehicle-system.ts`): włamanie do zaparkowanego auta (`breakIn`) i przejęcie pustego radiowozu (`takePolice`) zgłaszają `theft`, a przejęcie auta z ruchu (`takeCar`) zgłasza `assault`, bo kierowca zostaje wyciągnięty. Każde trafia do `witness` w `crime-system.ts`. Świadkami są kamera, pieszy patrol Tessen (`patrolWitness`: pole widzenia i zasięg strażnika, `patrolSees`) i cywil z telefonem. Patrol pieszy daje już dziś zgłoszenie, heat 1 (`CRIME_HEAT.theft`, `assault`) i wsparcie z 6b. Załoga radiowozu nie jest świadkiem żadnego czynu: radiowóz na trasie widzi graczkę tylko przez `patrolWatchSystem` (heat bez czynu przy wrogim Tessenie), a jednostka na wezwaniu tylko przy trwającym pościgu (`unitSees`).

Plan:
- **Świadek-radiowóz:** czyn z nowym polem `carTheft` w `Offence` (typ `sim`, nie kontrakt) widzi też załoga radiowozu Tessen: patrolu na trasie (`vehicle.patrol`) albo jednostki na wezwaniu z załogą w środku. Reguła wzroku to `crewSight` (`police-sight.ts`), ta sama co u patrolu na trasie: stożek strażnika Tessen przed autem, dookoła w jego `near`, 40 m, czysta linia z oczu załogi, przykucnięta graczka z połowy zasięgu. Zgłoszenie idzie kanałem `patrol` (`report`), więc heat Tessen 1 i od razu wsparcie według 6b (`chaseLacks` co `CHASE_RETRY`). Kolejność świadków: kamera, pieszy patrol, radiowóz, cywil.
- **Które czyny:** `carTheft` dostają włamanie (`breakIn`), przejęcie z ruchu (`takeCar`) i przejęcie radiowozu (`takePolice`, z jego `seenBySecurity`). Bez nowych rodzajów w `CrimeKind` i `CRIME_HEAT`: kradzież to `theft` (heat 1), a przejęcie z ruchu zostaje `assault` (heat 1).
- **Teksty:** zgłoszenie patrolu ma już toast „Patrol widział: kradzież auta” (`heat.channel.patrol`, `heat.crime.theft`), więc bez nowych kluczy i bez zmiany `WitnessChannel`.
- **Zapis:** bez zmiany schematu. Heat i wezwania są już w zapisie (v56, v61).

## Wykonanie (etap 8a, 17.12)
Zgodnie z planem wyżej, bez zmiany kontraktów `core` i schematu zapisu. Wzorzec: świadek policji w GTA, który zgłasza kradzież auta widzianą z radiowozu, i obserwator z jednym stożkiem wzroku dla każdego oka (ADR-0069).

- **Reguła** (`sim/systems/crime-system.ts`, `witness`): świadkiem czynu z `carTheft` jest po kamerze i pieszym patrolu załoga radiowozu Tessen, czyli patrol na trasie albo jednostka na wezwaniu z załogą w środku, o najniższym id (`crewWitness`, `sim/systems/police-sight.ts`, wzrok `crewSight`). Zgłoszenie idzie kanałem `patrol`, więc daje heat Tessen 1 (`theft`, `assault`) albo 2 przy kradzieży pustego radiowozu (`seenBySecurity`), a 6b dowołuje radiowóz pościgu przy najbliższym `CHASE_RETRY`. Załoga widzi kradzież bez względu na stosunek Tessenu do graczki, bo `patrolReaction` dotyczy samego widoku graczki, a nie czynu.
- **Czyny z `carTheft`:** `breakIn` (zaparkowane), `takeCar` (z ruchu, `assault`) i `takePolice`.
- **Teksty:** istniejący toast „Patrol widział: kradzież auta” (przejęcie z ruchu: „napaść”). Bez nowych kluczy.

Testy: `sim/test/police-car-theft` (Kapucyńska, ziarno 3, południe; ziarna 5 i 9 sprawdzone sondą): włamanie, gdy radiowóz jedzie na graczkę z 36 m, daje heat Tessen 1 i 1 jednostkę na pościgu po 61 krokach (przed zmianą heat 0); z 42–48 m heat 0 i nikt nie jedzie; pieszy strażnik Tessen 5 m przed graczką daje heat 1 (tak było już przed zmianą); zapis w pierwszym kroku za kierownicą po kradzieży i wczytanie dają ten sam przebieg przez 360 kroków. Złote hashe `sim/test/determinism` i `reinforcement-sidestep` bez zmiany.

Czego etap 8a nie sprawdził i co zostaje:
- przejęcia auta z ruchu i pustego radiowozu przy załodze innego radiowozu: reguła ta sama, ale bez testu;
- zapisu w trakcie aktu wsiadania tuż po kradzieży, bo gubi drogę do drzwi i rozjeżdża się także bez świadka (G-1087). Test zapisuje dopiero za kierownicą;
- graczka stojąca za szeregiem zaparkowanych aut jest dla załogi zasłonięta, bo `crewSight` celuje w klatkę piersiową, a karoseria ją zasłania. Na Kapucyńskiej, w środku szeregu, linię z radiowozu przesłaniały sąsiednie auta, a z odległości poniżej 27 m także samo auto, do którego się włamuje. Rzadsze świadectwo przy krawężniku to skutek tej samej reguły, a nie błąd. Do decyzji: czy załoga ma widzieć głowę ponad dachem;
- mgła tnie wzrok załogi (`weatherSightShare`, o 8:00 przy ziarnie 3 zasięg 24 m), więc test działa w południe.

## Etap 8b (plan, 17.12): radiowóz dołącza do pościgu
Stan na dziś: przy pościgu Tessenu załoga patrolu na trasie widzi graczkę od razu (`patrolWatchSystem`, `hunted`), a `hunterContact` w `crime-system.ts` liczy to jako kontakt (`patrolSighted`), więc `lastKnown` i kontakt już się odświeżają. Sam patrol jedzie jednak dalej swoją trasą: do pościgu wchodzi tylko radiowóz wysłany przez poziom (`chaseLacks`, `CHASE_UNITS`) albo ten, który usłyszał strzał (`pullUp`). Wzorzec: radiowóz w GTA, który mija graczkę w pościgu i włącza się do niego z komunikatem radia dyspozytora.

Plan:
- **Reguła** (`sim`): gdy Tessen ściga graczkę (`tessenHunts`), a patrol na trasie ją widzi (`sees`, wzrok załogi `crewSight` z etapu 4, ten sam co świadka z 8a), patrol zgłasza się do bazy i staje się jednostką pościgu: wolna droga po grafie pasów do punktu pasa przy niej (`chaseGoal`), wezwanie na jej pozycję z `CHASE_SECONDS`, jak jednostka poziomu. Bez drogi (graczka dalej niż `CHASE_LANE` od pasa) albo przy `MAX_UNITS` jednostek na wezwaniach nie dołącza, a kontakt zostaje jak dziś.
- **Ponad poziom:** dołączona jednostka nie liczy się do `CHASE_UNITS` poziomu (`chaseLacks` dalej wysyła radiowozy poziomu) i zostaje w pościgu (`keptOnHunt`), dopóki pościg trwa. Wszystkie razem do `MAX_UNITS` (3). Dołączenie trzyma flaga domeny `tessen-joined:<id>` (jak `tessen-hunt-car:` z 6b2), więc zapis i wczytanie ją zachowują bez zmiany schematu; flaga znika, gdy jednostka wraca na trasę.
- **Kontrakt (`core/events`):** nowe zdarzenie `PoliceJoined { vehicleId, at }`, tylko do prezentacji: komunikat radia w HUD (`heat.radioJoined`, `heat.radioJoinedText` w `ui/i18n/{en,pl}`), wzorem `PoliceSiren`. Bez nowej komendy i bez zmian `CrimeKind`.
- **Zapis:** bez zmiany schematu (jednostki od v59, flagi domeny w zapisie).

## Wykonanie (etap 8b, 17.12)
Zgodnie z planem wyżej. Zmiana kontraktu: zdarzenie `PoliceJoined` w `core/events` (prezentacja). Schemat zapisu bez zmiany.

- **Reguła** (`sim/systems/police-call-system.ts`, `joinHunt`, wołane z `patrolWatchSystem`): przy `tessenHunts` patrol, którego załoga widzi graczkę (`sees`), staje się jednostką na wezwaniu na jej pozycję (`CHASE_SECONDS`), z drogą A\* od swojego miejsca na pasie do `chaseGoal` (`nearestPatrol` tylko dla niego). Bez drogi albo przy `MAX_UNITS` nie dołącza.
- **Ponad poziom** (`world/police-chase.ts`): flaga `tessen-joined:<id>` (`joinedFlag`, `joinedUnits`); `chaseLacks` nie liczy dołączonych do `CHASE_UNITS`, `keptOnHunt` trzyma je w pościgu. Flagę zdejmuje `release`, gdy jednostka wraca na trasę poza wzrokiem graczki.
- **Kontakt:** bez zmian w `crime-system.ts`: dołączona jednostka z załogą w środku jest okiem Tessenu przez `unitSees`, jak wcześniej patrol przez `patrolSighted`, więc `lastKnown` i kontakt odświeżają się w tym samym kroku.
- **Radio:** `HeatHud` daje toast `heat.radioJoined` („Radio Tessenu: radiowóz dołącza do pościgu”).

Testy: `sim/test/police-join` (Kapucyńska, ziarno 3, południe, graczka 4 m od pasa, patrol 20–36 m przed nią): przy poziomie 1 patrol dołącza w pierwszym kroku pościgu, `lastKnown` przesuwa się z 80 m na jej miejsce, a po 2 s na wezwaniach są 2 jednostki (przed zmianą 0 dołączonych); przy poziomie 3 dołącza i razem jest 3 (`MAX_UNITS`); bez pościgu nikt; zapis tuż po dołączeniu i wczytanie dają ten sam przebieg przez 360 kroków. Ziarno 9 przechodzi tak samo; przy ziarnie 5 rozkład nie stawia patrolu na tym odcinku w oknie testu. `sim/test/police-chase` „on foot, seed 9”: patrol z trasy na Grafie teraz dołącza, więc test czyta jednostkę poziomu i liczy pieszych Tessenu bez załóg radiowozów. Złote hashe `determinism` i `reinforcement-sidestep` bez zmiany.

Czego etap 8b nie sprawdził:
- graczki za kierownicą widzianej przez patrol: reguła ta sama (`crewSight` celuje w jej klatkę piersiową, jak kontakt w pościgu 6c), ale bez osobnego testu;
- patrolu, który widzi graczkę, ale nie ma drogi do niej po grafie (koniec trasy bez łącznika): nie dołącza, kontakt zostaje; przy pierwszym ustawieniu testu (graczka na 1/3 trasy) patrol był za nią na pętli trasy i drogi nie było;
- balansu: dołączenie podnosi liczbę radiowozów na poziomach 1–2 do 3, cele ucieczki z §5 nie były mierzone medianą ziaren.

## Etap 8c (plan, 17.12): czyny w ruchu drogowym
Stan na dziś: strzał graczki poza walką zgłasza `gunfire` (`combat-system.ts`, heat 1) także zza kierownicy (`drive-by.ts`, broń jednoręczna z okna). Potrącenie pieszego (`world/vehicle/strike.ts`, `blow`) liczy się jak każdy jej cios (`noteViolence`): `assault` (heat 1), a śmierć potrąconego to `murder` (heat 2, `death-system.ts`). Świadkami są kamera, pieszy patrol i cywil. Załoga radiowozu widzi od 8a tylko kradzież auta (`carTheft`). Wzorzec: GTA, w którym strzelanie z auta i potrącenie przy policji dają od razu gwiazdki, a strzelanie z auta więcej niż ze strzelaniny pieszo.

Całość 8c to cztery czyny. Ten etap buduje dwa pierwsze (strzelanie z auta i potrącenie), a taranowanie i niebezpieczną jazdę przenosi do 8c2 (niżej), bo wymagają nowych wykryć: kontaktu auta z radiowozem i jazdy po chodniku, pod prąd i na czerwonym, oraz nowego zachowania patrolu (próba zatrzymania).

Plan 8c:
- **Kontrakt (`core/crime`):** dwa nowe rodzaje w `CrimeKind` i `CRIME_HEAT`: `driveBy` (strzelanie zza kierownicy, heat 2) i `hitAndRun` (potrącenie pieszego, heat 1). Śmierć potrąconego zostaje `murder` (heat 2). `CRIME_REPORTED_COST` dostaje `hitAndRun: -1`, jak napaść, więc koszt ulicy się nie zmienia. Bez nowego zdarzenia i komendy, bez zmiany `WitnessChannel`.
- **Reguła (`sim`):** czyn zza kierownicy niesie pole `atWheel` w `Offence` (typ `sim`), i wtedy, jak kradzież auta z 8a, świadkiem jest też załoga radiowozu Tessen (`crewWitness`, wzrok `crewSight`). Kolejność świadków bez zmian: kamera, pieszy patrol (`patrolWitness`), radiowóz, cywil. Zgłoszenie kanałem `patrol` daje heat i od razu wsparcie według 6b (`chaseLacks` co `CHASE_RETRY`), czyli pościg radiowozami.
  - strzał poza walką zza kierownicy: `driveBy` zamiast `gunfire` (także dla kamery i cywila: strzelanie z auta jest cięższe bez względu na świadka);
  - potrącenie: `hitAndRun` zamiast `assault`, gdy cios zadaje auto prowadzone przez graczkę; śmierć z potrącenia (`lastHitCause` `struck`) to `murder` z `atWheel`, więc załoga radiowozu też ją widzi;
  - gangi traktują oba czyny jak strzał i napaść (`AFFRONTS`).
- **Ucieczka:** gra nie ma dziś zatrzymania się na miejscu potrącenia, więc każde widziane potrącenie zza kierownicy jest zgłaszane od razu jako `hitAndRun`. Zatrzymanie przez patrol (i jego ucieczka) przychodzi z 8c2.
- **Teksty:** `heat.crime.driveBy` („strzelanie z auta”) i `heat.crime.hitAndRun` („potrącenie”) w `ui/i18n/{en,pl}`, do istniejącego toastu „Patrol widział: …”.
- **Zapis:** bez zmiany schematu. Rodzaj czynu nie jest zapisywany (rozmowy świadków i `Offence` są przejściowe), heat i wezwania są w zapisie od v56 i v61.

Plan 8c2 (osobny PR, po 8c):
- **Taranowanie radiowozu albo policjanta autem:** nowy rodzaj `policeAssault` (heat 2). Policjant Tessen potrącony autem prowadzonym przez graczkę to `policeAssault` zamiast `hitAndRun`; radiowóz trafiony przez jej auto ponad próg prędkości zbliżania (kontakt brył aut, do ustalenia w pliku kontaktu nadwozi) też. Świadkiem jest sama załoga trafionego radiowozu.
- **Niebezpieczna jazda przy patrolu:** nowy rodzaj `recklessDriving` (heat 1): jazda po chodniku (koła poza jezdnią z grafu pasów), pod prąd (kierunek pasa) albo na czerwonym (stan świateł skrzyżowania), widziana przez załogę radiowozu albo pieszy patrol przez ciągłą chwilę. Patrol najpierw próbuje zatrzymać graczkę (radio i jazda za nią), a dopiero ucieczka daje heat i pościg; to samo zatrzymanie domyka „ucieczkę” po potrąceniu. Wymaga nowego stanu patrolu w `police-call-system` (plik na limicie, więc osobny moduł) i może wymagać zapisu stanu zatrzymania.

## Wykonanie (etap 8c, 17.12)
Zgodnie z planem 8c wyżej: strzelanie z auta i potrącenie. Zmiana kontraktu: `driveBy` (heat 2) i `hitAndRun` (heat 1) w `CrimeKind` i `CRIME_HEAT`, `hitAndRun: -1` w `CRIME_REPORTED_COST`. Schemat zapisu bez zmiany. Taranowanie i niebezpieczna jazda zostają na 8c2.

- **Reguła** (`sim`): czyn zza kierownicy niesie `atWheel` w `Offence` (`world/street.ts`, `offend`). Strzał poza walką przy `session.driving` to `driveBy` (`combat-system.ts`), cios auta prowadzonego przez graczkę to `hitAndRun` (`noteViolence` z `atWheel`, `world/vehicle/strike.ts`), a śmierć z potrącenia (`lastHitCause` `struck`) to `murder` z `atWheel` (`death-system.ts`). W `witness` (`crime-system.ts`) czyn z `atWheel` widzi też załoga radiowozu (`crewWitness`), jak kradzież z 8a.
- **Pieszy strażnik a strzał z auta:** strzał alarmuje strażników w zasięgu słuchu (`alertNearbyGangers`) jeszcze w tym samym kroku, a `patrolWitness` pomijał zaalarmowanych („kto walczy, nie dzwoni”). Strażnik, który widział strzał z auta, nie zgłaszał go więc nigdy. Dla czynów z `atWheel` zaalarmowany strażnik też jest świadkiem (strzał z auta liczy się jako czyn tylko poza walką, `playerEngaged`, więc alarm pochodzi od niego samego). To samo dotyczy strzału pieszo (`gunfire`) i zostaje bez zmiany, zob. „Czego etap 8c nie sprawdził”.
- **Gangi:** `driveBy` i `hitAndRun` odbierają tolerancję jak strzał i napaść (`AFFRONTS`, `gang-witness.ts`).
- **Teksty:** toast „Patrol widział: strzelanie z auta” i „…: potrącenie” (`heat.crime.driveBy`, `heat.crime.hitAndRun`).

Testy: `sim/test/police-traffic-crime` (Aleja Tysiąclecia ze strażnikiem Tessen 10 m z boku, ziarno 3; Kapucyńska z radiowozem patrolu 15–30 m za autem graczki, ziarno 3, południe): strzał z auta daje `driveBy` kanałem `patrol`, heat 2 i co najmniej 1 jednostkę pościgu po 61 krokach (przed zmianą: przy strażniku heat 0 i brak zgłoszenia, przy radiowozie heat 1 i zgłoszenie `assault` od załogi z `police-shots`, bo strzał przecina bryłę radiowozu; po zmianie ten sam strzał daje `assault` i `driveBy`, dwa toasty, G-1409); potrącenie przy strażniku i przy załodze daje `hitAndRun` i heat 1 (przed zmianą załoga nie zgłaszała, a strażnik zgłaszał `assault`); bez strażnika i z radiowozem 44–55 m heat 0; zapis tuż po zgłoszeniu załogi i wczytanie dają ten sam przebieg przez 360 kroków. Dowód: z `sim/src` sprzed zmiany 5 testów pozytywnych pada, 3 kontrolne przechodzą. `vehicle-strike` czyta `hitAndRun` zamiast `assault`, `takedown-witness` sprawdza tolerancję gangu dla obu nowych rodzajów. Złote hashe `determinism` i `reinforcement-sidestep` bez zmiany.

Czego etap 8c nie sprawdził:
- śmierci potrąconego przy załodze radiowozu: reguła ta sama (`murder` z `atWheel`), ale w próbie (Kapucyńska, 70–90 km/h, hamowanie) potrącony umierał dopiero, gdy graczka była ok. 30 m dalej, a radiowóz jako jednostka pościgu nie miał jej w stożku, więc test tego nie obejmuje;
- strzału pieszo przy strażniku Tessen: dawna luka zostaje (alarm strzału odbiera strażnikowi rolę świadka, heat tylko z kamery, cywila albo usłyszenia przez radiowóz). Kandydat do rejestru;
- strzału z auta stojącego: liczy się jak z jadącego (`session.driving`), bez progu prędkości;
- balansu heat 2 za strzał z auta widziany przez kamerę i cywila (rodzaj czynu nie zależy od świadka).

## Wykonanie (etap 8c2, 17.12)
Zgodnie z planem 8c2 wyżej, z rozstrzygnięciami poniżej. Zmiana kontraktu: `policeAssault` (heat 2, koszt ulicy -1 jak napaść) i `recklessDriving` (heat 1, bez kosztu) w `CrimeKind`, `CRIME_HEAT` i `CRIME_REPORTED_COST`. Schemat zapisu bez zmiany. Przed dopisaniem podział plików na limicie (G-1397): zgłoszenie czynu, koszt ulicy i telefony cywilów z `crime-system.ts` do `crime-report.ts` (478 → 345 i 153 linie), wybór patrolu na wezwanie z `police-call-system.ts` do `police-answer.ts` (491 → 397 i 111; po 8c2 416).

- **Taranowanie** (`world/vehicle/police-ram.ts`): strażnik Tessen potrącony autem graczki to `policeAssault` zamiast `hitAndRun` (`noteViolence`). Kontakt aut: jej nadwozie z autami ruchu (`collideTraffic`), czyli z patrolem na trasie, przy prędkości zbliżania ponad `RAM_SPEED` 4 m/s (ok. 15 km/h: jej prędkość minus prędkość patrolu wzdłuż linii między nimi; stuknięcie przy parkowaniu i patrol, który wjeżdża w nią, nie są taranowaniem). Wjazd czołowy w radiowóz na jego pasie jest najpierw jazdą pod prąd, więc załoga zwykle rusza ją zatrzymać, zanim dojdzie do kontaktu. Świadkiem jest załoga trafionego radiowozu, widzi graczkę czy nie (`Offence.crew`, w `witness` przed `crewWitness`). Radiowozy na wezwaniach to auta z fizyką, a te jeszcze się ze sobą nie zderzają (§3, etap 6), więc ich staranować się nie da.
- **G-1410, decyzja:** ofiara nie zgłasza napaści na siebie, pieszo i autem tak samo: walczy, jak od ADR-0029 („kto walczy, nie dzwoni”, `patrolWitness` pomija `o.victim`). Potrącony strażnik daje heat 2, gdy widzi to inny strażnik, załoga radiowozu, kamera albo cywil; sam nic (przed zmianą zgłaszał sam `hitAndRun`, heat 1). Załoga staranowanego radiowozu zgłasza, bo z auta nie walczy (jak w 8a i 8c). Odwrotna reguła (ofiara zgłasza zawsze) dałaby heat 2 za każdy pierwszy cios strażnikowi Tessen w kontraktach, więc odrzucona.
- **G-1409:** strzał zza kierownicy przez obsadzony radiowóz daje jedno zgłoszenie: `driveBy` od jego załogi (`policeHearShot` z `driveBy` zwraca trafione auto zamiast zgłaszać `assault`). Strzał pieszo przez radiowóz zostaje `assault`, jak od 6c.
- **Niebezpieczna jazda** (`world/reckless.ts`, `systems/police-stop.ts`): auto szybsze niż 4 m/s na chodniku (poza jezdnią, na powierzchni `sidewalk`, `footway`, `square` albo `steps`) albo pod prąd pasa z grafu (w 1,75 m od jego linii, cosinus z kierunkiem pasa najwyżej -0,7). „Ciągła chwila” to odcinek drogi: warunek spełniony tu i 5 m wstecz wzdłuż prędkości, bez stanu. Czerwonego światła nie ma, bo miasto nie ma sygnalizacji (ruch ustępuje na skrzyżowaniach, ADR-0050). Pas tras ruchu `cars` (2,5 m od linii) nigdy nie jest chodnikiem, także trasy z własną drogą poza jezdnią mapy (Bajkowskiego, `alchemia-p1:in/out`), za to trasy dostawcze (`deliveries`) na deptaku (Krakowskie Przedmieście, Plac Litewski, Rybna; 488 próbek) liczą się dla graczki jako chodnik, celowo. Taranowanie zgłasza się raz na radiowóz (`street.rammedCars`, jak `shotCars`, bez zapisu), a gangi traktują `policeAssault` jak napaść (`AFFRONTS`).
- **Zatrzymanie:** załoga patrolu z trasy, która widzi taką jazdę (`crewSight`), przy heat 0 zjeżdża z trasy i jedzie za autem z syreną (`stopHer`, `afterHerCar` bez pościgu). Graczka stoi (auto wolniejsze niż 1 m/s albo poza nim) w 30 m od radiowozu: koniec, radiowóz staje przy niej, załoga wysiada na chwilę i wraca na trasę. Nie stanie w 8 s: załoga zgłasza `recklessDriving` (heat 1), radiowóz zostaje w pościgu jako dołączony (`joinedFlag`, 8b). Jedno zatrzymanie naraz, żadne przy heat. Stan to flaga domeny `tessen-stop:<id>@<krok>`, jak flagi oddziału Tessen, więc zapis go trzyma bez nowego pola.

Testy: `sim/test/police-ram` (Aleja Tysiąclecia, ziarno 3; Kapucyńska, ziarno 3, południe): potrącony strażnik przy drugim strażniku daje `policeAssault` i heat 2 (przed: `hitAndRun`, heat 1), sam nic (przed: heat 1), wjazd w tył radiowozu 8 m/s szybciej niż on daje `policeAssault` od załogi i heat 2 (przed: 0), 2 m/s szybciej nic, zapis tuż po zgłoszeniu bez rozjazdu przez 360 kroków. `sim/test/police-stop`: jazda pod prąd i po chodniku przy patrolu daje zatrzymanie z syreną bez heat, dalsza jazda po 8 s `recklessDriving` i heat 1, zatrzymanie się nic, jazda zgodnie z pasem nic, zapis w trakcie zatrzymania bez rozjazdu przez 600 kroków. `police-traffic-crime` sprawdza jedno zgłoszenie strzału przez radiowóz (G-1409). Dowód: z `sim/src` sprzed zmiany 5 testów pozytywnych taranowania pada, 8 przechodzi; bez wywołania w `patrol-watch` 5 testów zatrzymania pada, 1 kontrolny przechodzi.

Czego etap 8c2 nie sprawdził:
- pieszego patrolu przy niebezpiecznej jeździe: plan wymieniał też pieszy patrol, ale pieszy nie pojedzie za autem; widzi tylko załoga radiowozu;
- komunikatu radia przy zatrzymaniu: sygnałem jest syrena; toast wymaga nowego zdarzenia w `core/events` (zgoda orkiestratora);
- „ucieczki” po potrąceniu: `hitAndRun` dalej zgłaszany od razu, zatrzymanie domyka tylko niebezpieczną jazdę;
- taranowania radiowozu na wezwaniu (brak zderzeń aut z fizyką) i balansu progów (4 m/s, 8 s, 30 m) medianą ziaren.

## Etap 8d (plan, 17.12): czyny pieszo
Stan na dziś: broń w ręku przy patrolu Tessen nie daje nic (strażnik Tessen reaguje na nią tylko przez przebranie, `disguise.ts`; ostrzeżenie za broń mają gangi, `territory-system.ts`, `TerritoryWarned`). Zatrzymanie istnieje od 8c2 tylko za niebezpieczną jazdę (`police-stop.ts`, flaga `tessen-stop:<id>@<krok>`), bez komunikatu dla graczki. Niszczenie mienia i włamanie do auta bez kradzieży nie są czynami. Wzorzec: GTA i Cyberpunk 2077 2.0 (policja przy broni w ręku najpierw krzyczy, potem reaguje) oraz ostrzeżenie gangu z ADR-0091 etap 3 (licznik od pierwszego spojrzenia, schowanie broni kończy).

Całość 8d to cztery czyny. Etap 8d1 buduje dwa pierwsze (broń w ręku i ucieczka przed kontrolą), 8d2 dwa pozostałe (niszczenie mienia, włamanie), bo wymagają nowych wykryć (trafienie w szybę, auto, kamerę miejską; otwarcie bagażnika).

**Kontrakt (`core/crime`), lista rodzajów dla całego 8d** (heat to propozycje do strojenia medianą ziaren, jak w etapie 6):

| rodzaj `CrimeKind` | czyn | `CRIME_HEAT` | koszt ulicy | świadkowie | kto zgłasza | etap |
|---|---|---|---|---|---|---|
| `brandishing` | broń w ręku (nie pięści) pieszo w polu i zasięgu wzroku patrolu Tessen, nieschowana mimo ostrzeżenia | 1 | brak | pieszy strażnik Tessen (`patrolSees`), załoga radiowozu (`crewSight`) | patrol, który widzi ją z bronią po upływie ostrzeżenia, kanał `patrol` | 8d1 |
| `evadingStop` | ucieczka przed kontrolą: patrol kazał się zatrzymać, a ona nie stanęła przy nim | 1 | brak | ten, kto kontroluje (strażnik albo załoga radiowozu) | ten sam patrol, kanał `patrol`; radiowóz zostaje w pościgu (`joinedFlag`) | 8d1 |
| `vandalism` | niszczenie mienia: rozbite auto, witryna, kamera miejska | 1 | brak | kamera (podaje pozycję), pieszy patrol, załoga radiowozu, cywil | jak dziś w `witness` (kamera, patrol, załoga, cywil telefonem) | 8d2 |
| `carBreakIn` | włamanie do zaparkowanego auta albo bagażnika bez kradzieży auta | 1 | brak | kamera, pieszy patrol, załoga radiowozu, cywil | jak dziś w `witness` | 8d2 |

Kradzież auta zostaje `theft` (8a), a ucieczka przed zatrzymaniem za niebezpieczną jazdę zostaje `recklessDriving` (8c2). Rodzaje 8d2 wchodzą do `CrimeKind` dopiero z budową 8d2.

Plan 8d1:
- **Kontrakt (`core/events`):** nowe zdarzenie `PoliceWarning { by, warning: "weapon" | "stop", at }`, tylko do prezentacji: komunikat patrolu w HUD wzorem `PoliceJoined` (8b). `stop` wysyła każde zatrzymanie, także za niebezpieczną jazdę z 8c2 (zamyka lukę „komunikatu radia przy zatrzymaniu”). Bez nowej komendy.
- **Broń w ręku** (`sim/systems/police-armed.ts`, system po `patrolWatchSystem`): przy heat 0 graczka pieszo z bronią w ręku (`weaponShown`, bez pięści) w polu widzenia strażnika Tessen (`patrolSees`, niezaalarmowany, przytomny) albo załogi radiowozu (`crewWitness`): ostrzeżenie (`PoliceWarning` `weapon`, flaga domeny `tessen-warn:<id>@<krok>`). Schowa broń w `WARN_SECONDS` (4 s): ostrzeżenie się kończy, a patrol, który ostrzegł, każe jej stanąć (kontrola niżej). Nie schowa: po 4 s zgłoszenie `brandishing` od tego, kto ją wtedy widzi z bronią (heat 1, wsparcie według 6b); nikt jej wtedy nie widzi: koniec ostrzeżenia bez zgłoszenia.
- **Ucieczka przed kontrolą** (`police-stop.ts`): kontrola to zatrzymanie z 8c2 z powodem w fladze (`tessen-stop:<id>@<krok>#check`). Załoga radiowozu z trasy jedzie do niej jak w 8c2 (`stopHer`), pieszy strażnik kontroluje z miejsca. Po `STOP_SECONDS` (8 s) graczka jest w `STOP_NEAR` (30 m) od patrolu: koniec kontroli. Dalej, pieszo albo autem: `evadingStop` (heat 1) i pościg (radiowóz dołącza, `joinedFlag`; przy strażniku wsparcie według 6b). Zatrzymanie za jazdę z 8c2 bez zmiany reguły.
- **Teksty:** `heat.warnWeapon`, `heat.warnWeaponText`, `heat.warnStop`, `heat.warnStopText`, `heat.crime.brandishing`, `heat.crime.evadingStop` w `ui/i18n/{en,pl}`.
- **Zapis:** bez zmiany schematu. Ostrzeżenie i kontrola to flagi domeny, jak zatrzymanie z 8c2; flaga z 8c2 bez powodu czyta się jak niebezpieczna jazda.

## Wykonanie (etap 8d1, 17.12)
Zgodnie z planem 8d1 wyżej. Zmiana kontraktu: `brandishing` i `evadingStop` (heat 1, bez kosztu ulicy) w `CrimeKind` i `CRIME_HEAT`, typ `PoliceWarningKind` i zdarzenie `PoliceWarning` w `core/events` (prezentacja). Schemat zapisu bez zmiany.

- **Broń w ręku** (`sim/systems/police-armed.ts`, system `police-armed` w `createSystems()` po dronach zwiadowczych, przed `weaponSystem`): ostrzeżenie daje pierwszy widzący strażnik Tessen (`patrolSees`, wyeksportowany z `crime-system.ts`), a bez niego załoga radiowozu (`crewWitness`). Jedno ostrzeżenie albo zatrzymanie naraz, żadne przy heat. Zgłoszenie po 4 s daje ten z Tessen, kto ją wtedy widzi z bronią, kanałem `patrol` (`report`: heat 1, wsparcie 6b). Ostrzega i kontroluje tylko strażnik, który ją jedynie obserwuje (`lenientTo`: Tessen przyjazny, załoga na wezwaniu; strażnik zwiedziony przebraniem Tessenu ostrzega dopiero, gdy miernik przejrzy przebranie, G-1442); strażnik, który i tak ją zaatakuje (np. przy reputacji Tessen 0), alarmuje się sam w ok. 3 s i walczy, więc nie ostrzega („kto walczy, nie dzwoni”; poprawka po weryfikacji: wcześniej ostrzegał, kazał stanąć do kontroli i strzelał). Załoga radiowozu ostrzega przy każdej reputacji. Załoga nie ma własnego miernika podejrzeń, więc przebranie Tessenu chowa przed nią graczkę z bronią tak jak przed patrolem na trasie: dopóki przebranie trzyma, `crewWitness` nie daje ostrzeżenia ani kontroli, a po przejrzeniu przez kogokolwiek z Tessenu działa zwykły przebieg (G-1455). Ostrzeżenie już wydane trwa po założeniu munduru Tessenu: patrol, który ostrzegł, widział ją z bronią, więc do końca ostrzeżenia zgłasza `brandishing` i kontroluje jak bez przebrania; „nikt jej nie widzi” w mundurze dotyczy tylko nowych spotkań (decyzja 18.12, G-1464).
- **Kontrola** (`police-stop.ts`, `world/police-chase.ts`): `stopFlag` i `stopsOf` niosą powód (`reckless`, `check`; flaga bez `#check` to 8c2, więc stare zapisy czytają się bez zmian). `settleStops` zna zatrzymującego strażnika (`stopperAt`: jednostka na wezwaniu albo strażnik przytomny i niezaalarmowany). Kontrola kończy się po 8 s: w 30 m od patrolu nic, dalej `evadingStop`. `stopHer` wysyła `PoliceWarning` `stop` przy każdym zatrzymaniu, także z 8c2.
- **HUD** (`app/presenters/heat-hud.ts`): toast „Tessen: schowaj broń!” i „Tessen: stój, kontrola!” z podpisem (`heat.warnWeapon*`, `heat.warnStop*`), toast zgłoszenia „Patrol widział: broń w ręku” i „…: ucieczka przed kontrolą”.

Testy: `sim/test/police-armed` (Aleja Tysiąclecia, ziarno 3, strażnik Tessen 10 m przed nią, Tessen przyjazny; Kapucyńska, ziarno 3, południe, radiowóz patrolu 15–30 m od niej, ona pieszo): ostrzeżenie bez heat, po 4 s `brandishing` od strażnika i heat 1; bez strażnika nic; schowana broń i postój przy strażniku: kontrola bez zgłoszenia; schowana broń i odejście 45 m: `evadingStop` od strażnika, heat 1; to samo przy radiowozie: ostrzeżenie i kontrola od jego załogi, `evadingStop`, heat 1; zapis w trakcie ostrzeżenia daje to samo zgłoszenie w tym samym kroku i tę samą domenę. Dowód: bez systemu w `createSystems()` 5 testów pada, kontrolny przechodzi; z `police-stop.ts` sprzed zmiany 2 testy ucieczki padają. Złoty hash `determinism` bez zmiany; `police-stop`, `police-traffic-crime`, `police-ram`, `police-join`, `police-car-theft`, `police-patrol`, `police-save` zielone.

Czego etap 8d1 nie sprawdził:
- pełnej rozbieżności po wczytaniu, gdy radiowóz z trasy dołącza do pościgu po wczytaniu: punkt startu drogi jednostki różni się na ostatnich cyfrach (pozycja patrolu na trasie liczona od nowa, 8b), więc test zapisu porównuje zgłoszenia i domenę, a nie pełny skrót;
- strażnika Tessen przy reputacji neutralnej: alarmuje się sam w ok. 3 s (ADR-0069) i walczy, więc ostrzeżenie zwykle przechodzi w walkę, a nie w zgłoszenie;
- balansu progów (4 s, 8 s, 30 m) medianą ziaren i ostrzeżenia w budynkach Tessenu w kontraktach (reguła ta sama co na ulicy).

## Etap 8d2 (plan, 17.12): niszczenie mienia i włamanie bez kradzieży
Stan na dziś (grep `offend(`, `takeHit`, `device.broken`, `parkedCar`, `stowedTrunkFlag`): zniszczenia mienia nikt nie zgłasza. Auto traci `damage` tylko w zderzeniu (`vehicle-system`, `strike.ts`), a zaparkowane auto mapy (`parkedCar`, bryła sceny) nie ma ani zdrowia, ani uszkodzeń, więc cios i strzał zatrzymują się na nim bez skutku. Kamera miejska (`device` `camera`) nie ma bryły ani zdrowia: strzał przez nią leci dalej, psuje ją tylko zwarcie skanera (`device.broken` na 15 s, `hacking`). Witryn jako obiektów nie ma: szyby sklepów to część sceny bez encji. Jedyny strzał, który coś niszczy, to dron zwiadowczy (`shootDrones`, 7b). Włamanie do zaparkowanego auta (`breakIn`) od razu oddaje je graczce i zgłasza `theft` (8a), bez względu na to, czy odjedzie. Bagażnik zaparkowanego auta mapy otwiera dziś tylko ukrycie ciała (`stowBody`, ADR-0119 E4, flaga `stowed:trunk:<miejsce>`), bez czynu. Wzorzec: GTA (rozbite auto i włamanie bez odjazdu to osobne czyny od kradzieży) i Watch Dogs (strzał w kamerę ją wyłącza).

Plan (rodzaje i heat z tabeli 8d wyżej, bez kosztu ulicy, bez nowych zdarzeń i komend):
- **Kontrakt (`core/crime`):** `vandalism` i `carBreakIn` w `CrimeKind`, `CRIME_HEAT` 1 dla obu. `CRIME_REPORTED_COST` bez wpisu (bez kosztu ulicy).
- **Niszczenie mienia** (`sim/systems/vandalism.ts`): `vandalism` daje (a) jej cios wręcz (każda broń, także pięści), który sięga zaparkowanego auta mapy (zasięg broni od najbliższego punktu bryły, w łuku ciosu, czysta linia), (b) jej strzał kończący się na bryle zaparkowanego auta. Jedno zgłoszenie na auto w sesji (`street.smashed`). Strzał poza walką zostaje też `gunfire`, jak dziś (dwa czyny, heat i tak rośnie raz na `HEAT_REPORT_COOLDOWN`). Kamery miejskie i witryny zostają poza etapem, bo żadnych nie ma jako obiektów: wszystkie kamery gry (`content/devices.ts`) to kamery miejsc kontraktów (W-3, skrytka Hebi), a ich rozbijanie strzałem zmienia skradanie w kontraktach (do decyzji użytkownika); szyby sklepów to scena bez encji (kandydaci do backlogu z treścią i wyglądem). Wpis „kamera podaje pozycję” z tabeli 8d działa jak dziś: kamera, która widzi czyn, zgłasza go z jego pozycją (`o.at`).
- **Włamanie bez kradzieży** (`breakIn`, `stowBody`): rozbicie szyby przy zaparkowanym aucie to `carBreakIn` od razu (świadkowie jak przy kradzieży z 8a, także załoga). Kradzież (`theft` z `carTheft`, jak w 8a) zgłasza dopiero odjazd: auto, do którego się włamała, oddala się o `DRIVE_OFF` (5 m) od swojego miejsca. Pamięć włamania to flaga domeny `car-broken:<id>@<x>,<z>` (zapis bez zmiany schematu); nowe auto o tym samym id zdejmuje starą flagę. Ukrycie ciała w bagażniku zaparkowanego auta mapy to też `carBreakIn` (bagażnik jej auta nie). Przejęcie z ruchu (`assault`) i radiowozu (`theft`, `seenBySecurity`) bez zmiany.
- **Świadkowie:** `witness` w `crime-system` daje załodze radiowozu (`crewWitness`) też `vandalism` i `carBreakIn`. Kamera, pieszy patrol i cywil jak dziś; kamera zgłasza z pozycją czynu (`o.at`). Patrol, który z nią walczy, nie dzwoni (`patrolWitness` pomija zaalarmowanych, lekcja 8d1).
- **Gangi:** `vandalism` i `carBreakIn` nie odbierają tolerancji (`AFFRONTS` bez zmiany): decyzja 2A z 16.12 dotyczy przemocy (strzał, napaść, zabójstwo), a kradzież i wtargnięcie też jej nie odbierają. Strzał w auto albo kamerę poza walką zostaje `gunfire`, więc gang i tak go widzi.
- **Teksty:** `heat.crime.vandalism` i `heat.crime.carBreakIn` w `ui/i18n/{en,pl}` (toast „Patrol widział: …”).
- **Zapis:** bez zmiany schematu.

## Wykonanie (etap 8d2, 17.12)
Zgodnie z planem 8d2 wyżej (po poprawce: bez kamer i witryn). Zmiana kontraktu: `vandalism` i `carBreakIn` (heat 1, bez kosztu ulicy) w `CrimeKind` i `CRIME_HEAT`. Schemat zapisu bez zmiany.

- **Niszczenie mienia** (`sim/systems/vandalism.ts`): cios wręcz graczki (`melee-system`, `land`, poza sparowanym), którego zasięg i łuk sięgają najbliższego punktu obrysu zaparkowanego auta przy czystej linii z oczu, oraz jej strzał, którego linia kończy się na bryle auta (`combat-system`, `fireShot`, obok `shootDrones`), dają `vandalism` w miejscu auta, raz na auto w sesji (`street.smashed`, bez zapisu jak `shotCars`). Strzał poza walką daje też `gunfire`, jak dotąd.
- **Włamanie bez kradzieży** (`world/vehicle/break-in.ts`): `breakIn` zgłasza `carBreakIn` i podnosi flagę `car-broken:<id>@<x>,<z>`; `droveOff` (w `vehicle-system` za kierownicą) zgłasza `theft` z `carTheft`, gdy auto jest 5 m od swojego miejsca, i zdejmuje flagę. Nowe auto o tym samym id i auto zdjęte przez `retireOldest` zdejmują starą flagę (`forgetBreakIn`). Bagażnik zaparkowanego auta wzięty na ciało (`stowage.ts`, `parkedTrunks`) zgłasza `carBreakIn` w miejscu auta.
- **Świadkowie** (`crime-system`, `witness`): `CREW_SEES` (`vandalism`, `carBreakIn`) dokłada załogę radiowozu (`crewWitness`) jak przy kradzieży z 8a. Kamera, patrol (bez zaalarmowanych) i cywil jak dotąd.
- **Gangi:** `AFFRONTS` bez zmiany (uzasadnienie w planie).
- **Teksty:** „Patrol widział: niszczenie mienia” i „…: włamanie do auta” (`heat.crime.vandalism`, `heat.crime.carBreakIn`).

Testy: `sim/test/police-vandalism` (szereg aut na skos od krawężnika przy Alei Tysiąclecia, ziarno 3, hatchback (763,2; 410,9), ok. 120 m od tras patroli; ziarno 9 sprawdzone sondą): włamanie przy strażniku Tessen 6 m z boku: `carBreakIn`, heat 1, po 5 s bez ruchu żadnej kradzieży; włamanie bez świadka i odjazd 5 m wstecz przy strażniku przed autem: `theft`, heat 1; trzy ciosy pałką przy strażniku: jedno `vandalism`, heat 1; te same ciosy bez świadka: nic; strażnik zaalarmowany (walczy) nie zgłasza ciosu; strzał w auto przy kamerze Tessenu: `gunfire` i `vandalism`, heat 1 (strażnik słyszy strzał i walczy, więc nie dzwoni). `sim/test/body-stowage`: bagażnik zaparkowanego auta na ciało przy kamerze: `carBreakIn` obok zabójstwa. Dowód: z `melee-system`, `combat-system`, `vehicle-system` i `stowage.ts` sprzed zmiany 5 testów pada, 2 kontrolne przechodzą; z `crime-system` sprzed zmiany padają 2 testy 8a (`police-car-theft`: załoga nie widzi `carBreakIn`). Test 8a z kodem 8d2 zielony (4/4), bo załoga widzi włamanie, a heat to nadal 1.

Czego etap 8d2 nie sprawdził i co zostaje:
- kamer miejskich i witryn: nie ma ich jako obiektów (kamery gry to kamery miejsc kontraktów, ich rozbijanie strzałem do decyzji użytkownika);
- widoku zniszczenia: zaparkowane auto po ciosie i strzale wygląda tak samo (scena bez uszkodzeń), a gracz widzi tylko toast zgłoszenia;
- aut z ruchu i jej własnych: cios i strzał w nie nie są `vandalism` (z ruchu strzał to `gunfire` albo napaść na kierowcę, jej auta nie);
- włamania z zapisem między rozbiciem szyby a odjazdem: flaga jest w domenie, ale bez testu wczytania;
- załogi radiowozu jako świadka `vandalism`: ta sama reguła co przy `carBreakIn` (sprawdzona testem 8a), bez osobnego testu.

### Poprawki 8d2 po weryfikacji (17.12)
- **Zapis:** flaga `car-broken:<id>@…` zapisuje się pod id, które auto dostanie po wczytaniu (`savedBreakIns` w `snapshot`; `restoreCars` numeruje auta po kolei, więc po `retireOldest` id w grze i po wczytaniu się różnią). Wcześniej luka w numerach gubiła kradzież albo zgłaszała fałszywą innym autem.
- **Heat (decyzja orkiestratora):** kradzież auta po jego zgłoszonym włamaniu to ten sam czyn dalej: zgłoszenie `theft` (`followsBreakIn`) nie podnosi heat ponad poziom samej kradzieży, więc włamanie i odjazd przy świadku dają heat 1 jak w 8a, także po `HEAT_REPORT_COOLDOWN`. Zgłoszenie `carBreakIn` znaczy flagę (`#seen`); niezgłoszone włamanie nie trzyma heat, więc widziana kradzież przy heat 1 z innego czynu po cooldownie podnosi go do 2, jak w 8a (poprawka r2).
- **Odjazd:** 5 m liczy się od postoju, przesuniętego o to, o ile auto ruszyło bez niej: flaga pamięta miejsce przy wysiadaniu (`leftCar`), a `satDown` na końcu aktu wsiadania przesuwa punkt odniesienia tylko, gdy auto stoi ponad 0,3 m dalej. Odcinki jazdy z wysiadaniem się sumują (poprawka r2: wcześniej każde wsiadanie zerowało odległość). `droveOff` nie działa w trakcie aktu.
- **Strzał:** `vandalism` daje tylko linia zakończona na geometrii, a nie na postaci stojącej przy aucie.
Testy w `sim/test/police-vandalism`, każdy pada bez swojej poprawki. Test strażnika, który walczy i nie dzwoni, jest kontrolny: przechodzi też przed 8d2.

## Etap 6c2 (plan, 18.12): strzały z okna radiowozu
Punkt 6 planu 6c i poziom 2 z §5: „pasażer strzela z okna bronią jednoręczną (drive-by ADR-0097) w ramach żetonów ataku ADR-0089, tylko gdy gracz strzelał”. Wzorzec: policja GTA, która od drugiej gwiazdki strzela z aut do uciekającego kierowcy, a do tego czasu tylko goni; jak w GTA i CP2077 strzelec w aucie to pasażer, a kierowca prowadzi. Kod w obszarze AI (`sim/systems/ai/window-gunner.ts`, żetony w `ai/ganger-tokens.ts`), bez zmian kontraktów `core`.

- **Strzelec bez ciała:** pasażer nie jest encją. Na czas jednego strzału system składa strzelca przejściowego (poza światem): id radiowozu, broń `unity9` w statystykach NPC (`npcWeapon`), stopa w oknie. Okno to prawe drzwi pasażera: 1,0 m w prawo od osi bryły i 1,3 m nad jej stopą (bark siedzącego; oczy załogi `crewSight` są na 1,6 m). `fireShot` dostaje go jak każdego strzelca: ten sam promień, pancerz, `damageTaken`, `ShotFired`, alarm strzału i `threaten`. Strzały przechodzą przez auta (§5 pkt 5, 8d2), więc bryła własnego radiowozu ani auta graczki nie zasłania.
- **Kto strzela:** jednostka z bryłą (LOD: bez bryły nikt jej nie widzi), z całą załogą w środku (`crew` i `acts` puste), poza `return`, jedna z poziomu albo dołączona (`keptOnHunt`). Załoga widzi graczkę (`crewSight`: stożek strażnika, 40 m, `clearSight` od oczu) i linia z okna do jej klatki jest czysta (`clearShot`). Do 40 m (zasięg NPC pistoletu).
- **Żeton poza encją:** pula ADR-0089 jest jedna: posiadacze to strzelcy z `tactic.token` i radiowozy z flagą domeny `tessen-window:<id>@<krok>` (krok, od którego trzyma). Strzelec pieszy liczy radiowozy do limitu `attackTokensFor(npcPressure)`, a radiowóz pieszych. Przejęcie bez zmian: bliższy o `TAKEOVER_NEARER` po `TOKEN_HOLD` bierze żeton najdalszemu, także radiowozowi i od radiowozu. Radiowóz traci żeton w kroku, w którym przestaje móc strzelać (warunki wyżej), czyli bez osobnej łaski `TOKEN_GRACE`. Rozchodzenie się pieszych na boki (`spreadOut`) liczy tylko pieszych: radiowóz jedzie i nie stoi w jej namiarze.
- **„Graczka strzelała”:** flaga domeny `tessen-fired`. Podnosi ją jej strzał (`fireShot`) w czasie pościgu Tessenu, także strzał, który pościg zaczął (`policeShot` stawia heat od razu), oraz zgłoszenie `gunfire` albo `driveBy`, które daje heat Tessenu (świadek dzwoni z opóźnieniem `WITNESS_CALL_SECONDS`). Trwa do końca pościgu Tessenu (heat 0 albo inna frakcja). Spadek z 2 na 1 jej nie zdejmuje: przy powrocie na 2 w tym samym pościgu radiowozy znowu strzelają. Cios i taran to nie strzał.
- **Poziom i graczka:** heat Tessenu co najmniej 2 (poziom 3 strzela jak 2) i graczka za kierownicą (`session.driving`). Pieszo okno milczy: załoga wysiada i walczy jak ochrona (6b, `crewToHer`), z żetonami jak każdy pieszy.
- **Częstość:** jeden strzał co `WINDOW_INTERVAL` 1,5 s na radiowóz (pieszy NPC z `unity9` strzela co 1,1 s), w fazie id radiowozu (`(tick + id) mod 90 = 0`), więc zapis i wczytanie dają ten sam przebieg. Stożek NPC (`npcSpreadOf`, z `npcAccuracy` trudności) razy `WINDOW_SPREAD` 1,5: strzał z jadącego auta jest mniej celny. Obrażenia `unity9` NPC (14 przed pancerzem).
- **Determinizm:** każdy strzał ma własny strumień `deriveRandom(seed, "window:<id>:<tick>")`, więc główny `ctx.rng` się nie przesuwa. Bez radiowozów system nic nie czyta: złoty hash `determinism` bez zmiany (na podłodze testowej nie ma radiowozów); jeśli zmieni go flaga `tessen-fired` w scenariuszu z Tessenem, zmiana idzie z regułą w commicie (zgoda użytkownika 17.12).
- **Zapis:** bez zmiany schematu. Obie flagi są w domenie (zapisywane), jednostki z drogą od v59, a faza strzału liczy się z kroku. Strzelec przejściowy nie ma stanu: magazynek, rozrzut i odrzut zaczynają się od zera przy każdym strzale.
- **Dźwięk i efekt:** istniejące `ShotFired` (smuga i błysk z `from`, bo radiowóz nie ma szkieletu z ręką; dźwięk `enemy-shot`) i `DamageDealt` (błysk obrażeń). Bez nowych zdarzeń i bez nowego tekstu dla graczki.

Kryteria przyjęcia: test pada bez zmiany (`pnpm dowod`), mutacje w `docs/mutacje/feat-adr0116-6c2.json`; na Grafie (ziarno 3, heat 2) graczka za kierownicą, która strzelała, dostaje strzały z okna radiowozu, który ją widzi; bez jej strzału, przy heat 1 i pieszo nie dostaje; przy wyczerpanym limicie żetonów radiowóz nie strzela, a pieszy liczy żeton radiowozu; zapis w trakcie daje ten sam przebieg; nowy test do ok. 3 s.

## Wykonanie (etap 6c2, 18.12)
Zgodnie z planem 6c2. Kod w `sim/systems/ai/window-gunner.ts` (system `police-window` po `combat` w `createSystems`, przed śmiercią), pula żetonów w `ai/ganger-tokens.ts`, flaga `tessen-fired` w `world/police-chase.ts`, podnoszona w `fireShot` i w `report`. Bez zmian kontraktów `core`, bez nowych zdarzeń, schemat zapisu bez zmiany.

- **Strzelec bez ciała** (`windowGunner`, `windowOf`): składany na każdy strzał z id radiowozu, `unity9` NPC (14 obrażeń, zasięg 40 m) i pełnym magazynkiem; okno 1,0 m w prawo i 1,3 m w górę od stopy bryły. Strażnik zasięgu broni wypadł: `crewSight` ma już 40 m (`PATROL_SIGHT`), tyle samo co zasięg broni, więc warunek był równoważny.
- **Pula żetonów** (`pool`, `freeToken`, `takeWindowToken`, `dropWindowToken`): jedna dla pieszych i radiowozów. `takeToken` pieszego liczy flagi `tessen-window:` do limitu i może przejąć żeton radiowozu (jego miejsce to bryła; radiowóz bez bryły nie oddaje żetonu przez przejęcie, a i tak traci go w tym samym kroku). Rozchodzenie się na boki liczy tylko pieszych, jak w planie.
- **Kolejność w kroku:** system zdejmuje `tessen-fired` po końcu pościgu Tessenu, potem oddaje żetony radiowozów, które nie mogą strzelać, a dopiero potem bierze żetony i strzela. Strzał graczki w tym kroku (`combat` przed nim) już się liczy.

Pomiar (Grafa, ziarno 3, 10:00, graczka w sedanie 150 m od początku pasa, heat 2 Tessenu w jej miejscu): pierwszy strzał z okna po 7,4 s, potem co 90 kroków; w 30 s 16 strzałów jednego radiowozu, 5 trafień po 6–11 punktów (pancerz startowy). Przy 350 m strzelają oba radiowozy, na zmianę w fazie id (co 1,5 s każdy, 1 krok przesunięcia). Przed zmianą 0 strzałów.

Testy: `sim/test/police-window` (7 przypadków, ok. 7 s razem, najdłuższy 2,5 s z budową bazy): strzały z prawego okna co 90 kroków i trafienia; żeton wraca przy spadku na poziom 1; bez jej strzału, przy heat 1 i pieszo przy aucie 0 strzałów i 0 żetonów; zapis między strzałami daje te same strzały, zdrowie i flagi; flaga po jej strzale w pościgu i po zgłoszeniu `gunfire`, zdjęta po końcu pościgu; pula: z żetonem radiowozu strzela 1 z 2 strażników (przed zmianą 2), radiowóz 30 m od niej nie bierze żetonu z pełnej puli, a 5 m od niej przejmuje żeton dalszego strażnika. Dowód (`pnpm dowod`, `systems/index.ts`, `combat-system.ts`, `crime-report.ts` z bazy): pada bez zmiany, przechodzi z nią. Mutacje `docs/mutacje/feat-adr0116-6c2.json`: 11/11 zgodne.

**Złoty hash** `determinism`: `bc23334b` → `602de1b2`. Strzał na podłodze testowej zgłoszony Tessenowi zostawia flagę `tessen-fired` w domenie do końca biegu; bez podnoszenia flagi bieg daje `bc23334b`. Zmiana ręczna na zgodę użytkownika z 17.12.

Czego etap 6c2 nie sprawdził:
- wyglądu i dźwięku strzału z okna w przeglądarce: smuga i błysk idą z `from` (radiowóz nie ma szkieletu), dźwięk `enemy-shot`, bez zrzutu i bez e2e;
- graczki jadącej szybko: test stawia jej auto na postoju, radiowozy dojeżdżają i stoją za nią; przy 12 m/s radiowozy jej nie doganiają (pomiar 6c), więc strzały w ruchu zależą od balansu prędkości pościgu;
- strzału przez auto graczki z lewej strony radiowozu: pasażer siedzi po prawej, a strzały przechodzą przez auta, więc strzela także na lewo, przez bryłę własnego radiowozu;
- balansu obrażeń i celności z okna (`WINDOW_SPREAD`, `WINDOW_INTERVAL`) na trzech ziarnach: strojenie zostaje na balans pościgu.

## Etap 6c3 (plan, 18.12): okno po stronie graczki i dyscyplina ognia (G-1530, G-1531)
Poprawki po weryfikacji 6c2, nad jego gałęzią, osobny PR po scaleniu #1850 (decyzje użytkownika 18.12: „Kolejność dokończenia policji” i „Ogień przez postacie na linii strzału”). Wzorzec: policja GTA, której pasażer wychyla się z okna po stronie celu, i różnica wyszkolonych i chaotycznych z decyzji użytkownika: „Tessen nie strzela przez swoich i unika cywili; gangi walą po wszystkim”.

- **Okno (G-1530):** `windowOf(car, toward)` bierze okno po stronie celu (znak rzutu na prawą oś auta; na wprost prawe), dłoń 0,3 m za burtą (połowa szerokości `tessen-hover` 1,12 m; dawne 1,0 m leżało w bryle). Radiowóz nie strzela, gdy odcinek okno–pierś przecina jego bryłę (pudło na repulsorach bez przechyłu), czyli przy graczce tuż przed nim albo za nim w jego szerokości; wtedy oddaje żeton jak przy braku linii. Strzały dalej przechodzą przez cudze auta (§5 pkt 5).
- **Dyscyplina ognia (G-1531):** `holdsFire` w `sim/systems/ai/fire-discipline.ts`. Strzelec Tessenu (strażnik pieszo w `attack`, snajper przed strzałem, okno radiowozu w warunku linii) nie strzela, gdy na odcinku od lufy do piersi celu, w pasie 0,3 m od pudła ciała, stoi ktoś z Tessenu albo ktoś bez broni (`combatant`: mieszkańcy, przechodnie, ludzie baru), żywy i nie leżący. Graczka nigdy nie jest cywilem dla Tessenu. Gangi i strzelcy bez frakcji strzelają jak dotąd. Strażnik stoi i celuje dalej (bez obejścia, to osobny krok AI), snajper trzyma laser do czystej linii.
- **Bez zmian:** kontrakty `core`, zdarzenia, schemat zapisu, teksty.
- **Dogonienie przy 12 m/s (G-1588):** kierowca czytał łuki co 3 m (`BEND_STEP`), więc narożnik linii pasa był dla niego zakrętem o promieniu kilku metrów: narożnik Grafy (84°) ograniczał go do 2,7 m/s, a łuki średnio do 10 m/s (pomiar 6c). Graczka jadąca 12 m/s zostawiała radiowozy 47–57 m za sobą, poza wzrokiem załogi (40 m), i okno nie strzelało ani razu. Teraz jednostka na pościgu Tessenu za graczką za kierownicą, dalej niż `PATROL_SIGHT` od niej, czyta skręt łuku na cięciwie `CHASE_CHORD` (12 m, wyprzedzenie pure pursuit przy ok. 10 m/s), czyli po łuku, którym naprawdę jedzie. Przyspieszenie boczne (3,5 m/s²) i tempo (pas × 1,4) bez zmian. Bliżej jedzie jak w 6c, więc kolumna i jej testy zostają. Do wezwań czyta łuki co 3 m jak dotąd: z cięciwą (weryfikacja G-1588) radiowóz wezwany na Grafę (s 260, ziarno 9) ścinał skrzyżowanie przy (2514, 221) przez chodnik i trawę, 154 kroki poza jezdnią zamiast 47, dojazd 18 s zamiast 13; pilnuje tego test `police-call`. Pomiar (Grafa od s 150, poziom 2, 20 s, ziarno 3): o 13:00 (czyste powietrze) 0 → 5 strzałów, najbliżej 47 → 29 m; przy 6 m/s 12 → 13 strzałów. O 10:00 ziarna 3 mgła tnie wzrok załogi do 20–25 m (ADR-0112), a bliższy radiowóz ma rangę 1 (miejsce 20 m za przewidywanym miejscem graczki, nowa droga co 1 s), więc przy 12 m/s trzyma się ok. 26 m za nią i dalej nie strzela; radiowóz rangi 0 startuje 160 m za nią i przy tempie pasa × 1,4 nie dogania jej w 20 s. To zostaje na balans pościgu (tempo pościgu, kolejność kolumny).

Kryteria przyjęcia: smuga z okna nie przecina bryły własnego auta przy graczce po lewej i po prawej; z cywilem i strażnikiem Tessenu na linii okna 0 strzałów, przy czystej linii strzały jak w 6c2; strażnik pieszo i snajper Tessenu wstrzymują ogień przy cywilu i swoim, strzelają przy czystej linii; ganger Hebi strzela mimo cywila i go trafia; testy padają bez zmiany (`pnpm dowod`).

## Etap 6d (plan, 18.12): krąg szukania na minimapie
Jeden z punktów „Zostaje” po 6c: §5 mówi, że jak w Watch Dogs minimapa pokazuje krąg szukania 150 m wokół `lastKnown`. Wzorzec: Watch Dogs (krąg poszukiwań, z którego graczka ucieka, by zgubić pościg) i szukanie w GTA V, gdzie minimapa pokazuje obszar przeczesywany przez policję.

**Stan przed zmianą** (odczyt kodu 18.12): minimapa pokazuje przy szukaniu tylko sylwetkę w `lastKnown` (`HeatHud.lastKnownVm`, z ostatniego `HeatChanged`). `HeatChanged` niesie `searching`, `lastKnown` i `faction`, a stan heat (`domain.heat`: `level`, `faction`, `searching`, `lastKnown`) jest w zapisie (v23, G-179). Presenter czyta jednak tylko zdarzenie, więc po wczytaniu gry w trakcie szukania nic nie wie do następnej zmiany poziomu.

**Plan:**
1. Stała `HEAT_SEARCH_RADIUS = 150` w `core/crime/rules.ts` obok `HEAT_SEARCH_SECONDS`, żeby przyszłe przeczesywanie pasów w `sim` brało ten sam promień. Kontrakty (`core/src/{ports,events,commands}`) bez zmian: UI dostaje dane przez presenter `app`, który czyta `domain.heat` (`Wave1Hooks.domain`).
2. Widok: nowe pole sklepu UI `searchArea` (`{ x, z, radius } | null`, typ `SearchAreaVm` w `hud-vm.ts`), liczone w `HeatHud` z `domain.heat`: jest tylko przy `level > 0`, `searching`, `faction === "tessen"` i `lastKnown`; środek przyciągnięty do 0,5 m jak sylwetka.
3. Minimapa rysuje krąg w przestrzeni świata (jak trasa GPS) pod markerami: wypełnienie i przerywany obrys w kolorze `--tok-threat` istniejącej palety (z wariantami dla daltonistów), grubość obrysu stała na ekranie przy zoomie. Bez nowych tekstów dla gracza (tytuł `<title>` z istniejącym kluczem `map.lastKnown` nie jest potrzebny; krąg nie ma podpisu).

**Kryteria przyjęcia:**
- test sesji bez renderera: heat Tessen w szukaniu daje `searchArea` 150 m w `lastKnown`; kontakt (`searching: false`), koniec pościgu (heat 0) i heat innej frakcji dają `null`; stan wczytany z `domain.heat` bez żadnego `HeatChanged` też daje krąg;
- test komponentu: minimapa z `searchArea` rysuje okrąg o promieniu `150 · k` w środku `lastKnown` względem widoku, bez niego nie rysuje;
- zapis bez zmiany schematu, `sim` bez zmian, złote hashe bez zmian;
- zrzut minimapy z kręgiem, jeśli e2e pozwala go zrobić; inaczej wpis w „Czego nie sprawdzono”.

## Wykonanie (etap 6d, 18.12)
Według planu 6d, bez odstępstw. `HEAT_SEARCH_RADIUS` (150) w `core/crime/rules.ts`; `HeatHud.searchAreaVm` (`app/presenters/heat-hud.ts`) czyta `domain.heat` i daje pole sklepu `searchArea` (`SearchAreaVm` w `ui/store/hud-vm.ts`); `Minimap` rysuje `minimap__search` w przestrzeni świata pod markerami (`--tok-threat`, wypełnienie 0,1, obrys przerywany 0,6 jednostki ekranu przy każdym zoomie). Kontrakty, `sim`, zapis i złote hashe bez zmian.

Testy: `app/test/search-area-session` (gra wczytana z szukaniem Tessenu: krąg 150 m w `lastKnown` przyciągniętym do 0,5 m; brak przy kontakcie, heat 0, frakcji Hebi i bez `lastKnown`; szukanie poziomu 1 z 0,5 s do końca znika po kroku symulacji; nowa gra czyści), `ui/test/minimap-search` (środek i promień w metrach świata, obrys przy zoomie 1,6, znika z `searchArea: null`; bez szukania tylko sylwetka). Dowód: bez zmian w `heat-hud.ts` i `minimap.tsx` padają 3 z 5 testów (2 kontrolne przechodzą); bez warunku frakcji albo `searching` pada 1 z 3 testów sesji.

Zrzut (Playwright, `models=off`, ziarno 7, graczka w (321,4; −80), `lastKnown` 140 m na wschód): obrys przechodzi przez minimapę 10 m na wschód od graczki, wnętrze lekko zabarwione. Zrzutu z graczką w środku kręgu nie zrobiono (drugi kadr tymczasowego specu przekroczył czas na SwiftShaderze).

Czego nie sprawdzono i co zostaje:
- gwiazdki i sylwetka po wczytaniu gry w trakcie szukania: `HeatHud` bierze je tylko z `HeatChanged`, więc do następnej zmiany poziomu pokazują heat 0, a krąg już jest (sonda: po 30 krokach `heat.level` 0 w HUD przy heat 2 w domenie). Luka sprzed 6d, do osobnej poprawki;
- krąg na mapie miasta (zakładka mapy) i przeczesywanie pasów w 150 m przez radiowozy;
- wygląd na telefonie i w trybach kolorów dla daltonistów (kolor z tokenu, bez zrzutu).

## Etap 6e (plan, 20.12): PIT
Punkt „PIT” z §5. Wzorzec: PIT maneuver policji USA (zderzak radiowozu w tylny narożnik uciekającego auta, do ok. 55–65 km/h) i pościgi GTA V, w których radiowóz spycha tył auta graczki. Różnica: skutku nie odgrywa animacja, tylko zderzenie brył z §3 pkt 11.

**Stan przed zmianą** (odczyt kodu 20.12): zderzeń dwóch aut z fizyką nie ma. `collideTraffic` (`world-car.ts`) widzi tylko kinematyczne auta ruchu (`vehicle`), a radiowóz na wezwaniu i w pościgu jest encją `car` jak auto graczki, więc oba przenikają się bez impulsu. ADR-0130 („Poza zakresem”) odsyła je tu. Najpierw więc krok 0.

**Plan:**
0. **Zderzenia brył** (`sim/world/vehicle/car-pair.ts`, §3 pkt 11): każda para encji `car` (auto graczki, auta, które zostawiła, radiowozy z bryłą) w kolejności id, raz na krok przed jazdą aut (`vehicle-system`), z położeń poprzedniego kroku. Bryły z kół `bodyCircles`, rozsunięcie odwrotnie do masy, impuls w punkcie styku na wysokości środka masy z pełnym tensorem bezwładności (`inertia` bryły w jej układzie), sprężystość 0,35, tarcie Coulomba 0,3, jak `applyPairImpulse` z PodRcr. Masy z `CRASH_SPEC` (ADR-0130 §2, tensor skalowany do tej masy), energia uderzenia każdego auta z `crashShares` przy prędkości zbliżania w punkcie styku. Uderzenie wchodzi do `VehicleHit` i `takeHit` auta jak uderzenie w auto ruchu. Uderzone auto się budzi. Bez czynów: zderzenie z radiowozem pościgu nie jest taranowaniem patrolu (`rammedPolice` czyta tylko auta ruchu).
1. **Warunek wejścia** (`sim/world/police-pit.ts`, czysta funkcja `pitReady`): pościg Tessenu poziomu 3 z kontaktem (bez `searching`), graczka za kierownicą, jednostka z `keptOnHunt` z bryłą i całą załogą w środku, w `respond`. Prędkość auta graczki w poziomie 8–18 m/s (`PIT_SPEED`). Środek przedniego zderzaka radiowozu w układzie jej auta: szczelina między burtami 0,5–1,5 m (`PIT_SIDE`, `|lat| − pół szerokości jej − pół szerokości radiowozu`) i ±0,5 m od jej tylnej osi wzdłuż (`PIT_AXLE`; oś kół albo tylnych gondoli). Radiowóz jedzie w jej stronę (dodatni iloczyn kierunków). Przed nią 30 m prostej (`PIT_CLEAR`): w pasie od jej przedniego zderzaka, szerokim na jej długość (tyle zamiata obrócone auto), nie ma ściany w wysokości jej bryły (`solidIn` jak przy stawianiu auta na koła) ani nikogo pieszo.
2. **Skręt przez 0,6 s** (`PIT_STEER`): pełny skręt w stronę jej auta, gaz 0,5, bez hamulca; kierowca radiowozu w tym czasie nie słucha `pursue`. Potem wraca do pogoni (`REPLAN`).
3. **Skutek z fizyki:** obrót jej auta daje tylko krok 0, bez dopisanego momentu ani skryptu.
4. **Odstęp 20 s na jednostkę** (`PIT_EVERY`): flaga domeny `tessen-pit:<id>@<krok>`, więc zapis i wczytanie zachowują zarówno trwający skręt, jak i odstęp, bez zmiany schematu. Flaga znika z nowym PIT-em, po 20 s i przy zwolnieniu jednostki.

**Czego nie robi:** podjazdu na pozycję PIT (radiowozy dalej jadą kolumną `BEHIND` za nią z 6c, więc PIT rusza, gdy ona zwolni albo radiowóz znajdzie się obok przy wyprzedzaniu; podjazd z offsetem przy jej tylnym narożniku to osobny etap), blokady, PIT-u radiowozem bez bryły (LOD), czynu graczki za zderzenie z radiowozem pościgu, taranowania pieszej graczki (dalej hamują i wysiadają, 6b).

**Kryteria przyjęcia:** każdy próg (8 i 18 m/s, 0,5 i 1,5 m, ±0,5 m, 30 m, szerokość pasa, 0,6 s, 20 s) z testem z obu stron i dwiema mutacjami; test na Grafie: radiowóz pościgu poziomu 3 przy jej tylnym narożniku wykonuje PIT i jej auto obraca się o więcej niż próg z „Wykonania”, a bez PIT-u (poziom 2) nie; PIT nie rusza przy pieszej graczce, przy pieszym na prostej, poza zakresem prędkości i drugi raz przed 20 s; zderzenie brył: równe auta czołowo, boczne uderzenie w tył obraca, pęd zachowany, cięższy odskakuje mniej. Test pada bez zmiany (`pnpm dowod`).

## Wykonanie (etap 6e, 20.12)
Według planu 6e z jednym odstępstwem w sterowaniu (niżej, z pomiarem).

- **Krok 0, zderzenia brył** (`sim/world/vehicle/car-pair.ts`, `collideCars`): każda para encji `car` w kolejności id, raz na krok na początku pętli aut w `vehicle-system`, z położeń poprzedniego kroku, więc ściany (`collideSolids`) mają ostatnie słowo. Koła `bodyCircles`, szybkie odrzucenie pary dalej niż suma pół-długości i pół-szerokości, bryły jedna nad drugą (różnica wysokości ponad sumę pół-wysokości) się mijają. Rozsunięcie odwrotnie do mas (`pushAside`, teraz eksportowane z `world-car.ts`, przesuwa też kotwicę postoju po obrocie na koła). Impuls w punkcie styku na wysokości środka masy: masa efektywna `1/m + n·((I⁻¹(r×n))×r)` z tensorem `inertia` w układzie bryły, przeskalowanym do masy z `CRASH_SPEC`; sprężystość `PAIR_BOUNCE` 0,35, tarcie Coulomba `PAIR_FRICTION` 0,3. Uderzone auto się budzi (`wake`). Każde auto bierze najmocniejsze uderzenie kroku: prędkość zbliżania w punkcie styku i swój udział `crashShares`. W pętli wchodzi ono do `VehicleHit` (`other` to drugie auto) i `takeHit`, gdy jest mocniejsze niż ściana, twarde lądowanie i auto ruchu, z progami `TAP_SPEED` 0,8 i `HIT_SPEED` 2,5 m/s jak przy ścianie. Czynu nie ma: `rammedPolice` i `trafficCrashDeed` czytają tylko auta ruchu.
- **PIT** (`sim/world/police-pit.ts`): `stepPit` po `stepUnit` każdej jednostki w `police-call-system`. Warunki jak w planie (`pitSpeed`, `atHerCorner` przez `bumperBy`, `rearAxleOf`, `walkerAhead` i `pitLane` z `solidIn` z `worldGround`). Faza z flagi (`pitPhase`): `steer` do 0,6 s, `wait` do 20 s, potem flaga znika i jednostka może zacząć następny. `release` zdejmuje flagę (`forgetPit`). Kierowca w `steer`: `pitInput` (pełny skręt w jej stronę, pełny gaz, bez hamulca) i `PoliceUnit.assist = "off"`, które `vehicle-system` daje bryle radiowozu zamiast `full` (pole bez zapisu, odtwarza je flaga w następnym kroku).
- **Odstępstwo: pełny gaz i skręt bez asystenta zamiast gazu 0,5.** Pomiar na Grafie (`police-pit-scene.ts`, ziarno 3, 10:00), 27 układów: jej prędkość 8,5, 12 i 17,5 m/s, szczelina 0,55, 1 i 1,45 m, zderzak −0,45, 0 i 0,45 m od tylnej osi, największy obrót jej auta w 3 s (bez jej sterowania):

  | radiowóz | min | mediana | max |
  |---|---|---|---|
  | asystent `full`, gaz 0,5 (plan) | 5° | 12° | 123° |
  | asystent `full`, gaz 1 | 1° | 3° | 54° |
  | bez asystenta, gaz 0,5 | 5° | 44° | 158° |
  | bez asystenta, gaz 1 (wybrane) | 4° | 97° | 160° |

  Asystent skrętu radiowozu trzyma skręt przy sile bocznej (0,6 rad/s przy 12 m/s), więc przez 0,6 s radiowóz ledwie dochodzi do jej burty, a jedno uderzenie jej opony tłumią. Bez niego skręca jak kierowca, który w PIT-cie ostro kręci kierownicą i dodaje gazu (wzorzec z planu). Przy 8,5 m/s obrót jest słabszy (4–56°), jak w praktyce, gdzie PIT działa od ok. 30 km/h.
- **Próg obrotu w teście: 60°.** Bez PIT-u (poziom 2, ten sam układ) jej auto zostaje na kursie (0,0°), a samo otarcie radiowozu obracało je o 5–25°. Przy 60° jej prędkość w poprzek drogi to ponad 85% jej prędkości, czyli auto wypada z pasa, a nie zmienia go. Test bierze medianę trzech miejsc zderzaka (−0,3, 0 i 0,3 m od osi).
- **Zapis:** bez zmiany schematu; flaga `tessen-pit:<id>@<krok>` jest w `domain.flags`.

Testy: `sim/test/car-pair` (czołowe równych aut: pęd zachowany, rozjazd 0,35 prędkości zbliżania, energia z `crashShares`; cięższy radiowóz zmienia prędkość mniej w stosunku 1600/1350; uderzenie w bok przy tyle obraca bardziej niż przy środku; tarcie 0,3 przy poślizgu i mniej przy prawie bez poślizgu; rozjeżdżające się bez impulsu; wysokość 1,19 i 1,21 m), `sim/test/car-pair-world` (jej auto 10 m/s w auto zostawione 8 m dalej na Grafie: `VehicleHit` obu, drugie pchnięte, jej zwolnione, bez przenikania; 0,75/0,85 m/s słychać, 2,45/2,55 m/s uszkadza), `sim/test/police-pit-rules` (każdy próg z obu stron: 7,9/8,1 i 17,9/18,1 m/s, szczelina 0,45/0,55 i 1,45/1,55 m po obu stronach, oś ±0,45/±0,55 m, radiowóz pod prąd, pieszy 29,9/30,1 m za przednim zderzakiem i ±(pół długości ∓0,05) m w bok, tył jej auta, fazy 0,59/0,61 s i 19,9/20,1 s, flaga, kierunek skrętu), `sim/test/police-pit` (Grafa: poziom 3 daje jeden PIT, skręt przez 36 kroków, obrót ponad 60° i żadnego zgłoszenia przestępstwa; poziom 2 i graczka pieszo bez PIT-u; 7,5 i 18,5 m/s bez; pieszy 20 m przed nią bez; słupek 29,8 m za przednim zderzakiem bez, 30,2 m z PIT-em; flaga sprzed 19,9 s blokuje, sprzed 20,1 s daje nowy PIT). Dowód (`pnpm dowod`, baza `origin/main`): bez zmiany `car-pair-world` pada (`VehicleHit` z drugim autem nie przychodzi), pozostałe trzy pliki nie ładują się bez nowych modułów. Mutacje (`docs/mutacje/feat-adr-0116-6e-pit.json` i `--auto-progi`, każdy próg ×0,5 i ×3, także poziom 3 jako 2 i 4, `TAP_SPEED`, `HIT_SPEED` i `PIT_THROTTLE`): 32/32 padają. W pierwszym biegu `PIT_CLEAR` ×3 i obie mutacje `PAIR_BOUNCE` i `PAIR_FRICTION` przechodziły, bo testy brały stałe z modułu; teraz mają liczby. Złote hashe bez zmian (`hashes:check`).

Czego nie sprawdzono i co zostaje:
- **podjazd na pozycję PIT:** jednostki dalej jadą kolumną `BEHIND` za nią (6c), więc w grze PIT rusza tylko, gdy radiowóz znajdzie się obok jej tylnego narożnika sam (ona zwalnia, skręca na pas radiowozu, radiowóz omija przeszkodę). Offset pursuit do jej narożnika na poziomie 3 to następny etap, bez niego PIT jest w rozgrywce rzadki;
- PIT na jej aucie na repulsorach (oś z tylnych gondoli, bez pomiaru obrotu) i na pochyłości;
- koszt `collideCars` na telefonie (do 7 aut, 21 par, koła tylko w zasięgu pary; bez pomiaru `bench`);
- zachowanie załogi po PIT-cie (radiowóz po 0,6 s wraca do `pursue`, nie zatrzymuje się przy obróconym aucie).

## Etap 6f (plan, 20.12): podjazd na pozycję PIT
Pierwszy punkt z „Czego nie sprawdzono” 6e. Wzorzec: offset pursuit Reynoldsa (cel przesunięty względem ściganego, jak w 6c) i PIT policji USA, w którym radiowóz najpierw zrównuje się zderzakiem z tylnym narożnikiem auta po stronie wolnego pasa, a dopiero potem skręca. Różnica wobec 6c: punkt jest obok niej, a nie za nią, i tylko dla jednej jednostki, a kierowca jedzie wtedy poza drogą z grafu pasów, bo wolny pas obok niej sprawdza wprost.

**Plan** (nowy moduł `sim/world/police-pit-approach.ts`, wywołany z `stepPit` w fazie `free`, gdy PIT jeszcze nie może ruszyć; `vehicle-system` bez zmian):
1. **Kto:** poziom 3 z kontaktem, graczka za kierownicą, jej prędkość w `PIT_SPEED` (8–18 m/s) i pierwsza po id jednostka z `keptOnHunt` w `respond` z bryłą i załogą w środku (ta, która ma prawo do PIT). Druga zostaje w kolumnie `BEHIND` z 6c; blokada to osobny etap.
2. **Strona:** po każdej stronie jej auta sprawdzam pas z grafu w miejscu PIT-u (środek radiowozu w szczelinie 1 m, połowa `PIT_SIDE`, przy jej tylnej osi i przy jej przednim zderzaku) oraz pas wolny od ścian (`solidIn`), pieszych i innych aut od radiowozu do jej przedniego zderzaka, szeroki od jej burty na szczelinę `PIT_SIDE.most` i szerokość radiowozu. Kolejność bez losowania: pas w jej kierunku przed pasem przeciwnym, przy remisie lewa strona (strona wyprzedzania w Polsce).
3. **Sterowanie** (czyste funkcje, bez stanu): cel to środek radiowozu ze zderzakiem przy jej tylnej osi w szczelinie 1 m; kierownica jak w `pursue` na punkt tej linii przed radiowozem; prędkość to jej prędkość plus poprawka proporcjonalna do odległości wzdłuż niej, ograniczona z obu stron. Dopóki radiowóz nie jest obok niej w poprzek, zostaje za jej tylnym zderzakiem (`STOP_GAP`), żeby nie wjechać w jej tył.
4. **Rezygnacja:** gdy którykolwiek warunek z pkt 1 i 2 przestaje być spełniony (poziom, kontakt, jej prędkość, pas zajęty albo brak pasa po obu stronach, radiowóz dalej niż `APPROACH_REACH` od niej albo jedzie w drugą stronę), jednostka w tym samym kroku wraca do kolumny z 6c (wejście z `pursue`). Bez stanu, więc zapis i wczytanie dają ten sam przebieg bez zmiany schematu.
5. **Przekazanie:** gdy `atHerCorner` i reszta `pitReady` są spełnione, `stepPit` zaczyna PIT jak w 6e.

**Kryteria przyjęcia:** na trzech prostych ulicach Lublina (Al. Tysiąclecia w obie strony wolnego pasa, Turystyczna) z jej autem 12–15 m/s i jednostką w kolumnie za nią jednostka poziomu 3 wchodzi w okno PIT w ≤ 20 s w medianie i wykonuje PIT z obrotem ponad 60° (próg 6e); na poziomie 2 i przy drugiej jednostce nie podjeżdża; zapis i wczytanie w trakcie podjazdu dają ten sam przebieg; każdy nowy próg (`APPROACH_REACH`, promień pasa, granice pasa wolnego, ograniczenie poprawki prędkości) z testem z obu stron i dwiema mutacjami w `docs/mutacje/feat-adr-0116-6f-pit-podjazd.json`; test pada bez zmiany (`pnpm dowod`); nowy test najwyżej połowa limitu czasu.

## Wykonanie (etap 6f, 20.12)
Według planu 6f, bez odstępstw w zachowaniu. Kod w `sim/world/police-pit-approach.ts` (193 linie); `police-call-system.ts` woła `stepApproach`, gdy `stepPit` zwraca fazę `free` (PIT nie ruszył), +1 linia; `vehicle-system.ts` bez zmian (482 linie).

- **Kto** (`mayApproach`): `pitHunt` (warunki z `pitReady` 6e wydzielone: poziom 3, kontakt, graczka za kierownicą, `respond`, załoga w środku, `keptOnHunt`), `pitSpeed`, środek radiowozu w `APPROACH_REACH` (40 m) od niej, kurs w ćwierć obrotu od jej kursu (`herWay`) i pierwsza po id jednostka pościgu z bryłą w tym zasięgu. Różnica wobec planu: „pierwsza po id” liczy tylko jednostki w zasięgu, bo dosłana jednostka z niższym id daleko od niej blokowałaby podjazd tej, która jest za nią. Po weryfikacji liczy też tylko jednostki jadące w jej stronę (`onHerTail`: zasięg i `herWay`), bo obrócona po PIT-cie albo w poprzek ulicy nie podjedzie, a blokowała wszystkie wyższe po id.
- **Strona** (`laneBeside`, `stripOf`, `stripTaken`, `pickSide`): pas z grafu w `LANE_ROOM` (1,5 m) od miejsca radiowozu przy jej tylnej osi i przy jej przednim zderzaku; pas wolny od jego tyłu do jej przedniego zderzaka, w poprzek od `PIT_SIDE.least` do `PIT_SIDE.most` i szerokości radiowozu od jej burty (wnętrze o 0,5 m od jej burty, więc auto za nią na jej pasie go nie zajmuje), bez aut ruchu, innych aut, pieszych i ścian w wysokości radiowozu (`solidIn`). Ranga: pas w jej kierunku 2, przeciwny 1, remis po lewej.
- **Sterowanie** (`approachInput`): kierownica jak w `pursue` (wydzielone `steerAt`, `speedTo`, `lookAhead` w `police-driver.ts`, bez zmiany zachowania) na punkt linii obok niej `lookAhead` przed radiowozem; prędkość to jej prędkość wzdłuż jej kursu plus `closing` = 0,8/s × odległość do miejsca, najwyżej ±6 m/s (`CLOSING`). Dopóki środek radiowozu jest dalej od linii obok niej niż jego pół szerokości, miejscem wzdłuż jest `STOP_GAP` (2,5 m) za jej tylnym zderzakiem.
- **Rezygnacja i zapis:** bez stanu, więc warunek, który odpada, oddaje w tym samym kroku wejście kolumnie 6c (`pursue`), a zapis i wczytanie dają ten sam przebieg (test: zapis po 1,5 s podjazdu, 3 s dalej te same położenia i ta sama flaga PIT). Schemat bez zmiany.

**Pomiar** (ziarno 3, 10:00, ruch i tłum wyłączone, jej sedan trzymany na pasie, jednostka 12 m za nią w kolumnie):

| prosta | jej prędkość | strona | okno PIT | obrót jej auta |
|---|---|---|---|---|
| Al. Tysiąclecia (pas w jej kierunku po lewej) | 12 m/s | lewa | 3,78 s | 139° |
| Ruska do Al. Tysiąclecia (po prawej) | 13,5 m/s | prawa | 3,72 s | 159° |
| Turystyczna (po lewej) | 15 m/s | lewa | 3,77 s | 151° |

Bez zmiany (baza 6e) PIT-u w 20 s nie ma (mediana okna `Infinity`), a na poziomie 2 radiowóz zostaje w kolumnie ok. 30 m za nią (|bok| < 1 m przez 8 s). Sondy: ziarna 1, 7 i 42 dają te same czasy co ziarno 3 (ruch i tłum wyłączone); start 25 i 35 m za nią: okno po 5,4 i 7,1 s, obrót 59–120°; jej 17,5 m/s: 3,6–3,7 s, 151–160°; jej 8,5 m/s: 3,9–4,0 s, ale obrót 14–66°, słabszy jak w pomiarze 6e; start 5 m za nią: 3,7–4,0 s bez uderzenia w jej tył.

Testy: `sim/test/police-pit-approach-rules` (miejsce obok z szczeliną 1 m po obu stronach; pas 1,45/1,55 m i kierunek; krawędzie pasa wolnego ±0,05 m w poprzek, przy jej przednim zderzaku i przy jego tyle; kierunek 89/91°; `closing` 5, 7,4/7,6 i 40 m; odstęp 2,2/2,8 m za jej tyłem; obok niej 0,9/1,1 pół szerokości; wybór strony), `sim/test/police-pit-approach` (trzy proste z tabeli: mediana okna ≤ 20 s, strony, mediana obrotu > 60°; poziom 2 bez podjazdu i bez PIT-u; dwie jednostki: druga w kolumnie, PIT pierwszej; 39,5/40,5 m i 7,9/8,1, 17,9/18,1 m/s po kierownicy w pierwszym kroku; zapis w trakcie podjazdu). Scena w `police-pit-approach-scene.ts`. Dowód (`pnpm dowod`, baza `origin/feat/adr-0116-6e-pit`): bez zmiany padają cztery z pięciu testów sceny (przyjęcie z medianą okna `Infinity`, dwie jednostki, zasięg i prędkości, zapis), przechodzi tylko poziom 2 (test negatywny); plik reguł nie ładuje się bez modułu. Mutacje (`docs/mutacje/feat-adr-0116-6f-pit-podjazd.json`, każdy próg ×0,5 i ×3, także `PIT_SPEED` i poziom 3 z nowym wejściem, strażnik prędkości i kolejność po id): 28/28 padają. `pnpm mutate --auto-progi` (baza 6e): 12/14 padały; `BEND_STEP` ×3 i `PASS_LOOK` ×0,5 z przeniesionego `pursue` przechodziły także na 20 testach powiązanych, więc dostały czysty test `sim/test/police-pursue-look` (zakręt 90° 20 m przed radiowozem: 12,28 m/s; punkt 3 m przed nim przy omijaniu ciała), po nim 4/4 padają.

Czego nie sprawdzono i co zostaje:
- podjazd przy ruchu: pas przeciwny poprawiony po weryfikacji (niżej); pas w jej stronę nadal czyta tylko do jej przedniego zderzaka, a pomiaru z ruchem `on` nie ma;
- podjazd na łukach i skrzyżowaniach (test tylko na prostych), na jej aucie na repulsorach i przy telefonie (koszt `pitSide`: `lanePointsNear` dwa razy na stronę i `solidIn` na krok jednej jednostki);
- blokada (poziom 3, druga jednostka) to następny etap.

### Poprawka 6f po weryfikacji (20.12)
Werdykt: NIE PRZYJĘTE. Na Lubartowskiej (jeden pas w każdą stronę, ziarno 3, ona 8 i 13 m/s) radiowóz wjeżdżał na pas przeciwny i zderzał się czołowo z sedanem z naprzeciwka 50, 70 i 90 m przed nią: `stripOf` sięgał tylko do jej przedniego zderzaka, a `pickSide` brał pas przeciwny bez patrzenia w przód.

- **Ruch z naprzeciwka** (`otherWayBeside`, `ONCOMING_TIME`, `stripTaken(…, ahead)`): gdy w miejscu radiowozu obok niej (te same dwa punkty i `LANE_ROOM` co `laneBeside`) biegnie pas w przeciwną stronę, pas wolny czyta ruch na 4 s naprzód: każdy uczestnik przesunięty o swoją prędkość wzdłuż jej kursu minus jej prędkość razy 4 s (z naprzeciwka suma obu prędkości, przy 13 m/s każde 104 m za jej zderzakiem; stojący jej prędkość; w jej stronę różnica, także auto szybsze od tyłu). 4 s to reszta podjazdu, skręt PIT-u (`PIT_STEER`, 0,6 s) i powrót za nią z zapasem. Dwa punkty, bo u wlotu Lubartowskiej przy jej tylnej osi zaczyna się też pas w jej stronę i `laneBeside` daje tam „same”; pas tylko w jej stronę (Al. Tysiąclecia, Ruska, Turystyczna) bez zmian. Prędkość uczestnika: `velocity` aut ruchu i ciał, `car.vel` aut.
- **Pierwszeństwo:** jak wyżej w „Kto”.

Pomiar (Lubartowska#podzamcze-0-1.8:b, s = 50, radiowóz 12 m za nią, sedan na pasie przeciwnym D m przed nią, obie prędkości równe; przed poprawką zderzenie przy 50, 70 i 90 m):

| D | prędkość | zderzenie | bok radiowozu przy mijaniu (w lewo) | PIT |
|---|---|---|---|---|
| 50 m | 13 m/s | nie | 0,1 m | 9,4 s (po minięciu) |
| 90 m | 13 m/s | nie | 0,0 m | brak w 12 s |
| 90 m | 9 m/s | nie | –1,4 m | 10,6 s |
| 150 m | 13 m/s | nie | –1,6 m (wrócił za nią) | brak w 12 s |
| 200 m | 13 m/s | nie | –1,8 m (wrócił za nią) | brak w 12 s |
| 215 i 230 m | 13 m/s | nie | – | 3,72 s, jak bez sedana |

Próg w scenie przy 13 m/s leży między 200 a 215 m (sedan w zasięgu 4 s po 3,6 s, przed PIT-em po 3,72 s). Testy: `sim/test/police-pit-oncoming` (90 m przy 13 i 9 m/s: zostaje na jej pasie, aż sedan minie; 200 m: wychodzi obok niej, wraca bez dotyku, PIT najwcześniej po minięciu; 230 m: PIT po 3,7 s bez dotyku; Al. Tysiąclecia z autem stojącym 30 m przed nią na pasie w jej stronę: kierownica w lewo jak w 6f), scena `police-pit-oncoming-scene.ts`; `police-pit-approach-rules` (4 s naprzód z obu stron granicy ±0,1 m: z naprzeciwka 96 m, stojący 48 m, w jej stronę z jej prędkością, szybszy z tyłu 32 m; pas przeciwny obok niej 1,45/1,55 m i tylko przy jej przednim zderzaku); `police-pit-approach` (pierwsza jednostka obrócona o ±80° blokuje drugą, o ±100° nie). Dowód (`pnpm dowod`, baza 0f91c945): bez poprawki padają 90 m, 200 m i test pierwszeństwa. Mutacje dopisane w `docs/mutacje/feat-adr-0116-6f-pit-podjazd.json`: `ONCOMING_TIME` ×0,5 i ×3, czytanie naprzód wyłączone i zawsze włączone, pierwszeństwo z obróconą; cały plik 33/33 pada („zawsze włączone” przechodziło przed testem pasa w jej stronę). `pnpm mutate --auto-progi` (baza 0f91c945): `LANE_ROOM` i `ONCOMING_TIME` ×0,5 i ×3, 4/4 padają.

Czego nie sprawdzono: sedan w scenie nie hamuje (kierowca testu trzyma prędkość), więc przy 150 m i 9 m/s uderza ok. 6,7 s po PIT-cie w radiowóz stojący na pasie przeciwnym, gdy oba auta już stoją; to faza `wait` po PIT-cie (kolumna 6c), poza podjazdem. Ruch `on` z hamowaniem aut ruchu przed przeszkodą niezmierzony. Pas w jej stronę nadal czyta tylko do jej zderzaka (wolniejsze auto przed nią na tym pasie).

## Wykonanie (etap 6g, 20.12): blokada
Punkt „Blokada (poziom 3)” z §5. Wzorzec: blokady drogowe GTA, ustawiane na drodze gracza przed nim, poza kadrem kamery. Kod w `sim/world/police-block.ts` (reguły i krok jednostki); `police-call-system.ts` woła `stepBlock` przed `afterHerCar` i `turnAcross` po PIT-cie, +5 linii (438); `police-pit.ts` wyklucza jednostkę blokady z PIT-u (`pitHunt`).

- **Kto** (`blockRank`): pościg Tessenu poziomu 3 (`BLOCK_LEVEL`) z kontaktem, graczka za kierownicą, jednostka o randze 2 (`BLOCK_RANK`, trzecia po id) wśród jednostek poziomu w kolejności `keptOnHunt` (bez dołączonych i wracających). Ta jednostka nigdy nie robi PIT-u ani podjazdu 6f, więc na poziomie 3 dwie jednostki są w pościgu z PIT-em, a jedna w blokadzie.
- **Gdzie** (`junctionsAhead`, `wayToBlock`): jej przewidywana trasa to jej pas (pas w jej kierunku w `CHASE_LANE`, jak `aimLane`) dalej wzdłuż jego trasy. Skrzyżowanie to węzeł grafu pasów na tej trasie, z którego wychodzi łącznik albo do którego wchodzi inna trasa, 120–250 m przed nią (`BLOCK_AHEAD`). Pierwsze, które jest poza kadrem (`watched`, to samo kryterium co pojawianie się i znikanie bryły), ma miejsce w poprzek pasa (`roomAcross`: cztery narożniki radiowozu w poprzek na jezdni i poza budynkiem, test `pullOver`) i do którego droga A* (`wayFrom`) zajmie z syreną mniej niż jej dojazd (`beforeHer`: koszt drogi / `SIREN_SPEED` < metry / jej prędkość, co najmniej 1 m/s).
- **Stan** to flaga domeny `tessen-block:<id>@<trasa>@<s>`, czytana co `REPLAN` (1 s): znika, gdy żaden jej pas nie jest trasą blokady przed blokadą (minęła ją, zawróciła, skręciła), gdy jednostka w drodze już nie zdąży, przy poziomie niższym niż 3, szukaniu albo graczce pieszo, i przy zwolnieniu jednostki. Bez flagi jednostka w tym samym kroku wraca do kolumny 6c (`afterHerCar`). Zapis bez zmiany schematu: flaga i droga są już zapisywane.
- **Staje w poprzek:** na końcu drogi (bez `pullOver`, na środku pasa) kierowca obraca radiowóz w miejscu (`turnAcross`: hamulec powietrzny, kierownica `TURN_GAIN` 4 na radian, do `SQUARE` 0,1 rad od prostopadłej), a postój `arrive` trwa, dopóki się obraca, i jeszcze 1 s (`ARRIVE_AFTER`). Odstępstwo od pierwszej wersji, która przestawiała auto poza kadrem: przy Biernackiego jednostka dojechała, gdy graczka była 148 m od niej, w kadrze, więc auto stało wzdłuż pasa. Hamulec 1 bez hamulca powietrznego cofał radiowóz w czasie obrotu o 15 m.
- **Załoga:** przy blokadzie wysiada mimo graczki w aucie (`next`, `blocking`), miejsce wezwania to punkt 1 m za dalszą burtą radiowozu wzdłuż jej pasa (`coverOf`, `COVER_GAP`), więc posterunki `postOf` są za radiowozem od jej strony. Jednostka trzyma miejsce (`engage` bez `seenAway`), dopóki stoi flaga.
- **Ruch** staje przed radiowozem w poprzek istniejącą regułą aut z fizyką (`roomBeforePlayerCars`, bryła obrócona do pasa); test: staje przed radiowozem w poprzek, mija radiowóz wzdłuż krawężnika 2,6 m obok.

**Pomiar** (ziarna 1, 3 i 7, 10:00, ruch i tłum wyłączone, jej sedan 13 m/s trzymany na pasie, dwie jednostki 200 i 211 m za nią, trzecia 30 m przed skrzyżowaniem na pasie, który do niego wchodzi; ziarna dają ten sam przebieg):

| ulica | blokada wybrana przed nią | odległość od niej | stoi w poprzek, załoga wysiadła, ona przed blokadą | od prostopadłej, gdy ona 30 m przed |
|---|---|---|---|---|
| Al. Tysiąclecia | 194 m | 191 m | 85 m | 0,04 rad |
| Aleja Solidarności | 196 m | 196 m | 91 m | 0,04 rad |
| Biernackiego | 190 m | 190 m | 79 m | 0,04 rad |

Poziom 2: bez blokady (trzecia jednostka nie jest jednostką poziomu). Graczka zawraca w drodze jednostki: flaga znika w 1 s, a droga jednostki kończy się ponad 50 m od blokady. Graczka 5 m przed blokadą, zanim jednostka dojedzie: flaga znika. Graczka 80 m za blokadą: jednostka wraca do pościgu po 32,5 s, bo załoga nie wraca do drzwi (niżej) i czeka `CREW_WAIT`.

Testy: `sim/test/police-block-rules` (ranga przy poziomie 3 i 2, dołączone i wracające; okno 119,9/120,1 i 249,9/250,1 m; miejsce w poprzek ±0,1 m i budynek ±0,05 m; osłona; `beforeHer` ±0,1 s i prędkość 0,5/1,1 m/s; obrót 0,09/0,11 rad i kierownica; flaga; ruch przed radiowozem w poprzek ±0,1 m od odstępu i obok radiowozu wzdłuż), `sim/test/police-block` (trzy ulice z tabeli, mediana trzech ziaren: 120–250 m, poza zasięgiem kadru 156 m, stoi przed jej dojazdem, posterunki załogi za radiowozem, prostopadle; załoga wysiada 1 s po obrocie; poziom 2; minięcie; zawrócenie; wyprzedzenie przez graczkę; zapis w drodze i w blokadzie; jednostka blokady pierwsza przy jej narożniku bez PIT-u). Scena w `police-block-scene.ts`. Dowód (`pnpm dowod`, baza gałąź 6f): bez zmiany oba pliki testów się nie ładują (nowy moduł), więc czerwień pokazują mutacje. Mutacje (`docs/mutacje/feat-adr-0116-6g-blokada.json`, każdy próg ×0,5 i ×3 oraz strażniki): 28/28 padają; w pierwszym biegu 23/28, bo kadr i miejsce w poprzek nie miały testu (na scenach skrzyżowanie jest poza zasięgiem kadru i ma miejsce), a strażnik minięcia był zbędny i wypadł. `--auto-progi`: 7 kandydatów, wszystkie w pliku mutacji. Złote hashe bez zmian.

Czego nie sprawdzono i co zostaje:
- **załoga schodzi z jezdni:** po wyjściu obaj idą w bok, ok. 3 m/s, 18 m od pasa (stan `suspicious` AI strażnika, nawigacja pieszych), zamiast stać za radiowozem; przy `remount` nie wracają do drzwi, więc jednostka czeka 30 s (`CREW_WAIT`) i odjeżdża bez nich. To zachowanie AI z 5b, poza zakresem tego etapu (obszar AI/NPC);
- przewidywana trasa to tylko dalszy ciąg jej trasy pasa: skręt na skrzyżowaniu przed blokadą ją zdejmuje, ale blokada nie przewiduje skrętu;
- obrót w miejscu trwa ok. 3 s i jest widoczny, gdy graczka jest bliżej niż 156 m; blokada przy ruchu `on` i z jednostką przysłaną z dalszego patrolu (bez pomiaru);
- poprawka 6f (pas przeciwny) scalona do tej gałęzi; blokada nie zmienia `police-pit-approach.ts`.

## Etap 6h (plan, 21.12): pościg W-3 radiowozem
Punkt „pościg W-3 radiowozem” z listy „Zostaje” (6b, 6c) i §5 pkt 3: oddział obławy po drodze głośnej W-3 przyjeżdża radiowozem, z tymi samymi losowaniami, zwłoką 20–40 s i odległościami 45–140 m, i wysiada przy wejściu. Flagi, czasy i liczności z ADR-0082 bez zmian (§5, „Droga głośna W-3”).

**Stan przed zmianą** (odczyt kodu 21.12, `sim/systems/tessen-hunt-system.ts`, `police-call-system.ts`, `world/police-crew.ts`): dojazd radiowozem zbudował etap 6b2 (14.12 i 16.12). Losowanie liczności (2–3) i zwłoki (20–40 s) jest to samo (`tessenSquadSize`, `tessenSquadDelaySeconds`, `deriveRandom` z flagi), radiowóz staje 45–140 m od graczki (`huntGoals`, `parkingOn`), załoga wysiada i idzie jej tropem, a pieszych Tessen z wejść obława już nie tworzy. Jedna różnica wobec §5: liczność. `sendCars` wysyła radiowóz na każde dwie osoby (`ceil(n / CREW_SIZE)`), a każda załoga liczy zawsze `CREW_SIZE` (2), więc oddział 3 to 4 osoby (6b2: „4 osoby zamiast 3”). Sonda 21.12 (ziarna 1–3, oddział 3, Trybunał (450, −96), (520, −60), (520, 0), Rynek (575, −38), deptak (240, −66), doki (2600, 300)): 18 z 18 przebiegów daje dwa radiowozy, a w 40 s 4 osoby w 17 z nich (w jednym druga załoga jeszcze nie wysiadła).

**Zmiana** (wzorzec: dyspozytor 6b2 bez zmian; liczba załogi w samochodzie jak w GTA, gdzie radiowóz wezwania wiezie jednego albo dwóch policjantów):
- **Liczność** (`squadSeats`): oddział `n` jedzie `ceil(n / CREW_SIZE)` radiowozami, a ostatni wiezie resztę: oddział 2 to jeden radiowóz z dwiema osobami, oddział 3 to radiowozy z dwiema i jedną osobą, razem 3 jak w ADR-0082.
- **Zapis:** liczba miejsc jedzie w fladze radiowozu obławy: `tessen-hunt-car:<id>` to pełna załoga (także z zapisów sprzed zmiany), `tessen-hunt-car:<id>@<n>` mniejsza. Schemat zapisu bez zmiany, bo flagi domeny już są zapisywane.
- **Wysiadanie** (`crewOut`, `world/police-crew.ts`): liczba osób z flagi radiowozu obławy, inaczej `CREW_SIZE`. `police-call-system.ts` bez zmian (nakładałby się z #1986).

**Rozstrzygnięcia bez ADR-u (tryb nocny, rekomendacja wybrana):**
- *Drugi radiowóz się nie znalazł* (`MAX_UNITS`, brak wjazdu): (a) oddział jedzie tym, co się znalazło, jak dziś (rekomendacja: w sondzie 0 z 18 przypadków, a kod zostaje prosty); (b) oddział czeka, aż znajdą się wszystkie radiowozy (opóźnia pierwszy radiowóz i wymaga sprawdzenia wolnych jednostek przed wezwaniem); (c) reszta oddziału dojeżdża później osobną flagą (nowy stan obławy).
- *Radiowóz nie dojedzie albo nie ma drogi do niej*: bez zmiany wobec 6b2 (do 3 celów, `GOAL_TRIES`; bez celu oddział czeka i przepada po spóźnieniu, G-934, G-937).
- *Graczka za kierownicą*: bez zmiany wobec 6b2, załoga wysiada (§5 pkt 3: „wysiada przy wejściu”); pościg autem obławy bez heat to osobna decyzja (raport).

## Wykonanie (etap 6h, 21.12)
Plan wyżej bez odstępstw. Kod: `world/police-crew.ts` (`seatsFor`, `crewOut` czyta liczbę z flagi), `world/tessen-squad.ts` (flaga `tessen-hunt-car:<id>@<n>`, `tessenHuntCrew`, `tessenHuntCarFlags`), `systems/tessen-hunt-system.ts` (`sendCars` z załogami z `seatsFor`, `dropCars` zdejmuje flagę z liczbą). `police-call-system.ts` bez zmian.

**Pomiar** (sonda z planu, oddział 3, 60 s, ziarna 1–3, sześć miejsc): przed 4 osoby w 17 z 18 przebiegów (w jednym druga załoga po 40 s jeszcze w radiowozie), po 3 osoby w 18 z 18, zawsze dwa radiowozy. Oddział 2 bez zmiany: jeden radiowóz, 2 osoby.

**Złoty hash** `sim/test/determinism` bez zmiany (na podłodze testowej nie ma obławy). Zapis bez zmiany schematu: liczba jedzie we fladze domeny, a flaga bez liczby z zapisu sprzed zmiany to pełna załoga.

Testy: `sim/test/tessen-hunt-seats` (`seatsFor` dla 1–5; flaga z liczbą tylko poniżej pełnej załogi, odczyt flagi ze starego zapisu; flaga radiowozu z jedną osobą spada jak pełna; oddział 2 to jeden radiowóz z 2 osobami; oddział 3 zapisany w drodze wczytuje się jako załogi 2 i 1, razem 3), `sim/test/tessen-hunt-trail` (oddział 3: najwięcej 3 osoby, załogi [2, 1], zamiast 4). Mutacje: `docs/mutacje/0116-6h.json`.

Czego nie sprawdzono i co zostaje:
- gra w przeglądarce (drugi radiowóz z jedną osobą: wysiada kierowca lewymi drzwiami, wraca nimi);
- radiowóz z jedną osobą w pościgu heat (`police-pursuit`, PIT, okno): `crewOut` czyta tę samą flagę, więc w pościgu też wysiada jedna, a strzały z okna liczą załogę w środku bez zmiany (bez pomiaru);
- graczka za kierownicą przy obławie bez heat: załoga wysiada i idzie pieszo, a ona odjeżdża. Pościg autem obławy (np. radiowóz obławy, który ją widzi za kierownicą, podnosi heat 1 jak patrol przy Tessen „wrogo”, §5 pkt 2) to osobna decyzja.
