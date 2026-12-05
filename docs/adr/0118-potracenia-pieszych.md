# ADR-0118: Potrącenia pieszych: klasa toru, rzut, ryzyko śmierci z ziarna i ragdoll po torze z symulacji

Status: Przyjęty (5.12, decyzja użytkownika „Potrącenia pieszych z fizyką” w `docs/decyzje.md`: krzywa ryzyka z ziarna, wszyscy piesi łącznie z przechodniami tła, ragdoll po torze z symulacji). Zastępuje punkt „Potrąceni piesi” ADR-0097 (21.11). Dotyczy ADR-0029 i ADR-0091 (przestępstwa, świadkowie), ADR-0040 (przechodnie tła), ADR-0041 (tłum), ADR-0046 (testy), ADR-0065 (ciała), ADR-0075 §4 (ragdoll, `settle-body`, `DamageDealt.dir`), ADR-0097 (auto, kolizje nadwozia, pasek wytrzymałości), ADR-0116 (hovercar). Stan kodu: `origin/main` ccacac90.

## Kontekst

Polecenie użytkownika (5.12): „Dorzucisz deterministyczny moduł kolizji z przechodniami podczas prowadzenia samochodu. Potrącenie, przejechanie, potencjalna śmierć, fizyka uderzenia i odrzucenia lub wpadnięcia pod samochód”.

Do dziś (`world-car.ts`, `collideBodies`, ADR-0097 „Potrąceni piesi”):
- auto wypycha pieszego z obrysu; powyżej 4 m/s zdarzenie `VehicleRanOver`, napaść (`offend`) i obrażenia `runOverDamage` (14 pkt za m/s ponad 4, więc 50 km/h zabija zawsze);
- żywy dostaje klip „Hit By Car” (`struck.ts`): rzut zawsze ok. 1,6 m, leży 0,8 s, wstaje; zabity pada jak po ciosie;
- uzbrojony wróg dostaje tylko pchnięcie, przechodnie tła schodzą z drogi bez skutków, leżący nie jest uderzany drugi raz;
- auto nie traci prędkości i nie podskakuje na ciele;
- śmierć z auta nie jest morderstwem: `offend` bez `wronged`, więc system śmierci nie widzi ofiary, która nie walczyła (znalezisko poboczne, poprawione tu przez zwykłą ścieżkę ciosu).

Ragdoll z ADR-0075 (etapy 4–5: werlety, `DamageDealt.dir`, `settle-body`) nie jest zbudowany.

## Wzorce i różnice

- **Klasy toru pieszego (Ravani, Brougham, Mason 1981, SAE 811024):** owinięcie (wrap), rzut do przodu (forward projection), zsunięcie przez błotnik (fender vault), przerzut przez dach (roof vault), salto (somersault). Wybór z wysokości krawędzi maski wobec środka masy pieszego, prędkości, miejsca styku w poprzek przodu i hamowania.
  - Różnica: progi są stałe gry (tabela niżej), a nie rozkład z rekonstrukcji wypadków. Dziecka nie ma (dorosły 1,75 m, 75 kg, środek masy 0,97 m, 55% wzrostu wg antropometrii Wintera).
- **Odległość rzutu (Searle 1983 i 1993, Wood 1988):** lot balistyczny środka ciała, lądowanie z utratą prędkości pionowej i impulsem tarcia (pozioma maleje o μ·|v_y|), poślizg z opóźnieniem μg. Wzór Searle'a `s = μh + v²(cos θ + μ sin θ)²/(2μg)` jest testem poprawności toru (pasmo dla μ 0,45–0,7), a nie jedyną formułą: tor liczymy krokami 1/240 s z bryłami miasta po drodze.
  - Różnica: prędkość wyrzutu bierzemy ze sprawności rzutu (projection efficiency): wrap 0,75–0,9 prędkości auta, rzut do przodu udział pędu M/(M+m), przerzut 0,3–0,4, salto 0,6–0,7. Searle wiąże odległość z prędkością wyrzutu, więc test sprawdza pasmo dla niej.
- **Ryzyko śmierci z prędkości zderzenia (Tefft 2011, AAA Foundation for Traffic Safety):** 10% przy 37 km/h, 25% przy 51, 50% przy 68, 75% przy 80, 90% przy 93 km/h. Między punktami krzywa liniowa w logitach, za końcami z nachyleniem skrajnych odcinków.
  - Drugie źródło: Rosén i Sander (2009, Accident Analysis and Prevention 41) na danych GIDAS dają niższe ryzyko (ok. 8% przy 50 km/h) przy tym samym kształcie: ryzyko przy 50 km/h ponad dwa razy wyższe niż przy 40 i ponad pięć razy wyższe niż przy 30 km/h. Bierzemy Tefta (wybór użytkownika), bo koryguje dobór próby i obejmuje starszych pieszych.
  - Ściana po locie i koło po ciele to drugie, niezależne ciosy: `p = 1 − (1 − p₁)(1 − p₂)`. Ściana: krzywa Tefta przy prędkości wejścia w ścianę razy 1,3 (sztywna przeszkoda zamiast podatnej maski i szyby). Koło: 0,2 na koło niezależnie od prędkości (nacisk ćwiartki auta na klatkę piersiową albo miednicę). Obie liczby to założenia gry, bez krzywej z badań w tej postaci; zmieniamy je jedną stałą w `strike-risk.ts`.
- **Deterministyczne losowanie z ziarna (jak łupy ADR-0015):** każdy cios ma własny strumień `deriveRandom(ziarno, "strike:<id>:<tick>:<co>")` (mulberry32 za `RandomPort`), pierwszy rzut to los śmierci, dalsze to parametry toru. Stały krok, bez `Math.random` i zegara. Ten sam przebieg i ziarno dają ten sam wynik.
- **Ragdoll prowadzony torem (powered ragdoll, active ragdoll):** jak NaturalMotion Euphoria w GTA IV i Red Dead Redemption albo Physical Animation w Unreal: korzeń szkieletu kinematyczny po zadanym torze, kończyny swobodne na więzach.
  - Różnica: symulacja rozstrzyga rodzaj, tor, ciosy, miejsce spoczynku i skutek. Renderer odpowiada tylko za wygląd, więc ragdoll nie zmienia przebiegu, zapisu ani złotych hashy.

## Decyzja

### 1. Klasa toru (`strike-front.ts`)

Przód auta to tabela danych: krawędź maski, długość maski do podstawy szyby, wysokość podstawy szyby, dach. Wszystkie auta ulicy do prowadzenia rysujemy jako sportowe auto (decyzja z 19.11, Countach 1,07 m), więc dostają jego przód bez względu na bryłę kolizji:

| Przód | krawędź | maska | szyba | dach |
|---|---|---|---|---|
| auto sportowe (sedan, hatchback, taxi, van, delivery) | 0,62 m | 1,35 m | 0,85 m | 1,07 m |
| Datsun 240K | 0,75 | 1,30 | 0,95 | 1,375 |
| trolejbus (płaskie czoło) | 2,9 | 0 | 2,9 | 3,4 |
| hovercar Tessenu (nos przy zawisie 0,6 m) | 1,0 | 1,2 | 1,25 | 1,88 |

Auto z własnym wyglądem (np. van) dostanie własny wiersz. Reguła wyboru (kolejno):
1. styk tyłem (cofanie): rzut do przodu;
2. styk bokiem: zsunięcie przez błotnik;
3. krawędź ≥ 0,9 środka masy pieszego: rzut do przodu (trolejbus, hovercar);
4. styk dalej niż 0,7 połowy szerokości od osi: zsunięcie przez błotnik;
5. od 15 m/s (ok. 54 km/h): salto przy hamowaniu (hamulec > 0,3 albo ręczny), bez niego przerzut przez dach;
6. w pozostałych przypadkach owinięcie.

### 2. Uderzenie i tor (`strike.ts`, `strike-track.ts`)

- **Styk:** obrys auta jak dotąd (`collideBodies`), z prędkością zbliżania wzdłuż normalnej wypchnięcia (prędkość auta minus pieszego). Poniżej 4 m/s tylko wypchnięcie. Bok przy przejeździe obok nie zbliża się do pieszego, więc go tylko odsuwa.
- **Fazy:**
  - `carried`: owinięcie, przerzut i salto niosą ciało z prędkością auta przez 0,06–0,35 s, z ciosami w zderzak, maskę, szybę i dach w chwilach i punktach planu;
  - `flight`: lot balistyczny środka ciała;
  - `slide`: lądowanie (cios „ground”) i poślizg z μ losowanym z 0,5–0,7;
  - `down`: leży;
  - `getup`: wstaje.
- **Bryły miasta:** ciało (koło 0,25 m na wysokości od leżenia do 0,3 m nad środkiem) zatrzymuje się na bryłach `SolidIndex` i ślizga się wzdłuż nich. Wejście w ścianę szybciej niż 0,5 m/s to cios „wall” z prędkością. Podłoga to ta, po której jeżdżą auta (`driveHeightAt`).
- **Plan:** cały tor liczony jest raz, w chwili styku: punkty co 1/30 s i na początku każdej fazy. Figura idzie po nim w kolejnych krokach (`strike-run.ts`).
- **Wymiana pędu:** auto traci wzdłuż normalnej pęd, który dostał pieszy (`75 kg × prędkość wyrzutu / masa auta`), co przy 30 km/h daje ok. 0,37 m/s. Pasek nadwozia dostaje energię zderzenia o masie zredukowanej `½·μ_r·v²` (przy 50 km/h ok. 6,8 kJ, czyli 1,7% paska).
- **Wpadnięcie pod auto:** przy rzucie do przodu i bez hamowania auto dogania ślizgające się ciało i wjeżdża na nie kołami (pkt 3). Nie ma tu osobnej reguły: wynika to z toru i kół.

### 3. Przejechanie leżącego (`run-over.ts`)

- **Kto leży:** potrącony po wylądowaniu, ogłuszony i zwłoki (ADR-0065), poza niesionymi i schowanymi. Nadwozie ich nie wypycha ani nie uderza.
- **Podskok:** leżący to garb w gruncie widzianym przez koła, podniesiony cosinus o wysokości 0,2 m i promieniu 0,22 m w poprzek osi ciała o długości 1,7 m. Sprężyny same podnoszą auto, bez impulsu z zewnątrz i bez wywrotki (test: 3–30 cm).
- **Cios koła:** koło wjeżdżające na ciało (odcinek przejazdu w kroku wobec osi ciała) uderza raz na przejazd. Zjeżdża z ciała dopiero 0,3 m dalej (histereza). Pamięć jest w aucie po id ciała, bo zabity pod kołem staje się zwłokami o tym samym id.
- **Skutek:** zdarzenie `VehicleRanOverBody`, a żywy dostaje cios ryzyka 0,2. Zabity potrącony zostaje na torze i umiera tam, gdzie się zatrzyma. Ogłuszony umiera od razu, a system śmierci zostawia zwłoki (`downed`), jak każdą śmierć ogłuszonego.
- **Miejsce ciała:** koła nie przesuwają ciał, więc miejsce zwłok w zapisie (`BodySnapshot`) zgadza się z obrazem.
- **Hovercar nie ma kół:** jego dno przy zawisie jest 0,41 m nad jezdnią, więc przelatuje nad leżącym. Garb lekko unosi tylko jego repulsory.

### 4. Śmierć i obrażenia

- **Los:** jeden na cios, ze strumienia ciosu. Śmiertelny, gdy wypadnie poniżej ryzyka albo gdy obrażenia przekraczają zdrowie, które zostało.
- **Żywy:** traci `max × (0,15 + 0,6·p)` (przy 30 km/h ok. 18%, przy 50 ok. 29%, przy 70 ok. 48%), najwyżej do 1 punktu. Leży `0,8 + 0,08·(v − 4)` s (najwyżej 4 s), potem wstaje klipem.
- **Zabity:** dostaje resztę zdrowia w chwili spoczynku, w miejscu końca toru, więc system śmierci (morderstwo, świadkowie, hałas „body”) działa tam, gdzie ciało leży.
- **Zwłoki:** według ADR-0075 (decyzja 3 z 7.11) zwłoki w symulacji zostają tylko po ogłuszonym. Potrącony zabity to obraz (ragdoll etapu 2 leży na końcu toru), bez zmiany zapisu.
- **Zwykła ścieżka ciosu:** `applyDamage`, `lastHitBy` kierującej, `DamageDealt` z `dir` (kierunek pchnięcia; koło: w dół), `noteViolence`. Napaść na każdego, kto z nią nie walczył, i `wronged`, więc śmierć takiej ofiary to morderstwo. Wróg w walce nie jest napaścią, tak jak przy strzale.
- **Auto bez kierowcy** (staczające się) potrąca tak samo, ale bez przestępstwa.
- **Uzbrojony wróg też jest potrącany.** W trakcie (`struck`) jest wyłączony z gry jak ogłuszony (`incapacitated`): nie widzi i nie strzela. Po wstaniu ma `ai.alerted` i wraca do walki swoim drzewem (test: strzela w ciągu 4 s).

### 5. Przechodnie tła i tłum (ADR-0040, ADR-0041)

- Przy uderzeniu przechodzień albo mieszkaniec tłumu traci `passerby`, dostaje 100 punktów zdrowia i staje się pełną postacią: ofiarą napaści i świadkiem (crime-system pomija tylko `passerby`). Ginie, jak każdy.
- Jego id trafia do `session.runDown`, więc system przechodniów i system tłumu nie tworzą go znowu w tej sesji. Postać zostaje w świecie do rozładowania chunku i odchodzi z nim jak inni.
- **Zapis bez zmiany schematu:** tło nie wchodzi do zapisu, a `runDown` jest w sesji. Po wczytaniu potrącony wraca na swoje miejsce z rutyny, tak jak dziś wraca każdy przechodzień. Przestępstwo, poszukiwanie i reputacja zapisują się jak dotąd. Dlatego `SAVE_SCHEMA_VERSION` się nie zmienia i nie wchodzimy w drogę v55 i v56 z ADR-0116.
- **Odrzucone:** klucz i migawka dla potrąconego przechodnia, czyli nowy rodzaj bytu w zapisie tylko po to, żeby jedna osoba tła nie wróciła po wczytaniu.

### 6. Kontrakt dla renderera i zdarzenia (zmiana portu i zdarzeń)

- `Transform.struck?: StruckPose` (`core/src/ports/struck.ts`):
  - `kind` i `phase`;
  - `t`: sekundy od styku;
  - `track`: punkty środka ciała (biodra) od styku do spoczynku;
  - `hits`: ciosy z chwilą, częścią (`bumper`, `bonnet`, `windscreen`, `roof`, `wing`, `ground`, `wall`, `wheel`), punktem, kierunkiem i prędkością; koła dopisują się, gdy wjadą;
  - `rest`: miejsce, chwila i kierunek głowy;
  - `up`: chwila wstawania;
  - `spin`: obrót w locie wokół osi lewo-prawo;
  - `fatal`.
- `Transform.car` zostaje zapasem: dotychczasowy klip „thrown” jest położony wzdłuż toru (biodra klipu w środku ciała), a „getup” startuje w miejscu spoczynku. Renderer może więc ignorować `struck` do etapu 2.
- **Zdarzenia:**
  - `VehicleRanOver` dostaje `kind` i `at` (prędkość jak dotąd: zbliżania);
  - nowe `VehicleRanOverBody { vehicleId, body, wheel, speed, at }` dla dźwięku i HUD-u;
  - `DamageDealt.dir?` (opcjonalne; ADR-0075 §4 go przewidywał).
- **Ruch uliczny (kinematyczny, ADR-0050) nie potrąca:** staje przed pieszym na pasie, jak dziś. Potrąca tylko auto z fizyką (gracza, porzucone, radiowóz Tessenu prowadzony przez nią), przez ten sam moduł.

### 7. Złote hashe

Podłoga testowa `determinism.test.ts` nie ma aut z fizyką, więc jej hash się nie zmienia. Lublin sprawdza test dwóch równych przebiegów.

## Wyniki modelu (sedan 1350 kg, styk w osi, płasko, 101 ziaren; zabici: odsetek z 1000 ziaren losu uderzenia)

| km/h | klasa (hamuje / gaz) | rzut od styku, mediana (p10–p90), hamuje | gaz | ryzyko Tefta | zabici z 1000 |
|---|---|---|---|---|---|
| 20 | wrap / wrap | 4,3 m (4,0–4,7) | to samo | 2,8% | 2,8% |
| 30 | wrap / wrap | 6,9 m (6,2–8,0) | to samo | 6,0% | 5,7% |
| 37 | wrap / wrap | 9,4 m (8,3–11,1) | to samo | 10% | 9,3% |
| 50 | wrap / wrap | 15,4 m (13,3–18,5) | to samo | 23,6% | 23,4% |
| 51 | wrap / wrap | 16,0 m (13,7–19,1) | to samo | 25% | 24,5% |
| 68 | somersault / roof | 21,6 m (19,5–24,4) | 9,7 m (8,8–11,4) | 50% | 50,0% |
| 70 | somersault / roof | 22,8 m (20,5–25,8) | 10,1 m (9,2–11,9) | 54,6% | 55,5% |
| 93 | somersault / roof | 39,4 m (35,2–44,7) | 15,7 m (14,0–18,9) | 90% | 92,0% |

Hovercar (rzut do przodu): 30 km/h 6,1 m, 50 km/h 16,1 m, 70 km/h 31,2 m. Przerzut przez dach ląduje za autem, więc jego rzut od styku jest krótszy. Każdy rzut od wyrzutu do spoczynku mieści się w paśmie Searle'a dla prędkości wyrzutu i μ 0,45–0,7 (test `strike-model`).

## Etap 2 (engine, osobny PR): ragdoll po torze

- Ragdoll na werletach z ADR-0075 §4 (14 cząstek, ok. 26 więzów, ziemia z NMT, ściany z prostokątów chunku) w `engine/src/renderer/ragdoll/` za fasadą `BabylonRenderer`.
- Prowadzenie:
  - w fazach `carried`, `flight` i `slide` miednica jest kinematyczna, prowadzona interpolacją `track` w czasie `t`;
  - kończyny są swobodne;
  - w chwilach `hits` cząstka najbliższa części auta dostaje impuls `dir × speed`;
  - `spin` obraca klatkę i miednicę w locie;
  - po `rest.t` ciało jest swobodne i zasypia, a pozycję leżenia daje `rest.yaw`.
- Potem przejście do klipu wstawania (`up`, mieszanie pozy z ragdolla do pierwszej klatki „getup” w 0,3 s) albo leżenie (`fatal`). Zabity zostaje w obrazie po `despawn("removed")` jak dziś upadek po ciosie.
- Budżety ADR-0075: 3 aktywne ragdolle na telefonie i 6 na komputerze, najstarszy zamarza; bez nowych siatek i wywołań rysowania. `npr-perf` jako raport.
- `settle-body` (ADR-0075 etap 4) dotyczy tylko zwłok w symulacji (ogłuszony przejechany). Dla potrąconych symulacja zna miejsce sama.
- Tłum rysowany hurtem (`crowd`, bez riga) zostaje przy przesunięciu figury po torze.

## Konsekwencje

- Śmierć z potrącenia zależy od prędkości i losu, a nie od progu. Wolne potrącenie rzadko zabija, przy 90 km/h prawie zawsze.
- Potrącenie wroga przestaje być bezpiecznym pchnięciem: wróg leży 1–4 s.
- **Koszt:** plan toru to do ok. 2000 podkroków 1/240 s, liczonych raz na potrącenie, z zapytaniami do `SolidIndex` o koło 0,25 m. Garb w gruncie przegląda tylko leżących w promieniu 6 m od auta.
- **Ryzyka:**
  - zapis w trakcie lotu (do ok. 3 s) gubi śmierć, która ma nastąpić przy spoczynku: po wczytaniu postać stoi w miejscu z lotu;
  - wysokości przodu są szacunkiem z obrazu, a nie z modelu;
  - ryzyko ściany i koła to założenia gry.
- **Odłożone:**
  - pogoda (mokra jezdnia, niższe μ, ADR-0112);
  - dzieci i niski środek masy;
  - kolizja lecącego ciała z innymi autami;
  - dźwięk ciosów w części auta (zdarzenia już są).

## Wdrożenie (etap 1, ten PR)

- `core`: `ports/struck.ts`, `Transform.struck`, `VehicleRanOver.kind/at`, `VehicleRanOverBody`, `DamageDealt.dir`.
- `sim`: `strike-front.ts`, `strike-risk.ts`, `strike-track.ts`, `strike.ts`, `strike-run.ts`, `run-over.ts`; `collideBodies` wywołuje moduł; `incapacitated` obejmuje `struck`; `session.runDown` w systemach przechodniów i tłumu; `RenderSync` wysyła `struck`.
- Testy: `strike-model.test.ts` (klasy, pasmo Searle'a, ściana, Tefft na 1000 ziarnach) i `vehicle-strike.test.ts` (tor i pęd, przejechanie leżącego, przechodzień tła, uzbrojony wróg, dwa równe przebiegi); `vehicle-carjack.test.ts` dostosowany.
