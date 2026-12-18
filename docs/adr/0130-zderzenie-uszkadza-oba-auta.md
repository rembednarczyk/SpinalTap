# ADR-0130: Zderzenie uszkadza oba auta

Status: Proponowany (18.12, szkic; prośba użytkownika z 6.12 w `docs/backlog.md`, pozycja „Zderzenie uszkadza oba auta”: „Uderzenie w inny samochód powinno uszkodzić również i jego”, przypomniana 18.12: „inne samochody również powinny otrzymywać obrażenia”). Dotyczy ADR-0097 (prowadzenie aut, „Uszkodzenia” z 21.11, dym `car-smoke`, zapis v53 `CarSnapshot.damage`), ADR-0050 (ruch uliczny bez fizyki), ADR-0116 (radiowóz Tessenu: §5 „zniszczony radiowóz −5 i `assault`”, §3 pkt 11 zderzenia brył z fizyką, etapy 8c2 i 8d2), ADR-0118 (potrącenia, wzór masy zredukowanej w `strike.ts`), ADR-0119 (śmierć i ciała), ADR-0002 (kolejność systemów). Stan kodu: `origin/main` d634e953.

Wzorzec: **zderzenie niesprężyste dwóch ciał z masą zredukowaną** (energia odkształcenia ΔE = ½ μ (1 − e²) v², μ = m₁m₂/(m₁+m₂), v to prędkość zbliżania wzdłuż normalnej; Brach, „Mechanical Impact Dynamics”, i rekonstrukcja wypadków drogowych, gdzie miarą ciężkości dla każdego auta jest jego zmiana prędkości Δvᵢ = (1+e) μ v / mᵢ, np. metoda CRASH3 NHTSA) oraz **pasek wytrzymałości pojazdu z gier akcji** (GTA: osobne „zdrowie” nadwozia i silnika każdego auta na ulicy, auto ruchu staje jako wrak i dymi), już przyjęty dla auta gracza w ADR-0097. Różnice opisuje „Decyzja”.

## Kontekst (stan kodu)
- **Licznik uszkodzeń ma tylko auto z fizyką.** `CarState.damage` (0 całe .. 1 wrak) rośnie w `takeHit` (`packages/sim/src/world/vehicle/damage.ts:18`) o energię przez `DAMAGE_ENERGY` = 400 kJ (`damage.ts:12`); `enginePower` (`damage.ts:28`) osłabia silnik od `WEAK_FROM` 0,4, wrak ma silnik martwy. Używa go napęd (`drivetrain.ts:72`) i zawis (`hover.ts:114`).
- **Kto bierze uderzenie.** Pętla aut z fizyką w `vehicle-system.ts:368–395`: `collideSolids` (`:378`), `collideTraffic` (`:380`), `collideBodies` (`:383`), potem jedna prędkość `max(ściana, ruch, twarde lądowanie)` (`:386`), `VehicleHit` z energią ½ m v² auta (`:389`) i `takeHit` z tą samą energią (`:394`). Bierze ją tylko encja `car` z pętli: auto gracza, auta, które zostawiła, i radiowóz Tessenu na wezwaniu.
- **Auto z ruchu** (encja `vehicle`, `VehicleState` w `world/components/vehicle.ts`) nie ma pola uszkodzeń. Jest kinematyczne (ADR-0050): `collideTraffic` (`world-car.ts:208`) odpycha tylko auto z fizyką, a pojazd ruchu jedzie dalej po pasie bez zmiany prędkości.
- **Prędkość zbliżania z autem ruchu jest dziś prędkością samego auta gracza.** `collideTraffic` liczy `into = dot(car.vel, n)` (`world-car.ts:231`) bez prędkości pojazdu ruchu, więc najechanie 50 km/h na auto jadące 45 km/h liczy się jak uderzenie w ścianę przy 50 km/h. `rammedPolice` (`police-ram.ts:19–30`) i potrącenia (`contactOf`, `world-car.ts:284`) liczą już prędkość względną.
- **Auto zaparkowane** to nie `collideBodies` (ta funkcja, `world-car.ts:296`, obsługuje pieszych), tylko bryła sceny (`parkedCar`, `world/factory.ts:100`, ADR-0050), w którą auto gracza uderza przez `collideSolids` (`world-car.ts:174`) jak w ścianę: całe ½ m v² idzie w auto gracza, `VehicleHit.other` = `null`, zaparkowane nic nie traci. `Collider` (`world/solids.ts:11`) nie zna encji, do której należy bryła. Zaparkowane rysuje `scenery-sync.ts` (elementy sceny), nie `Transform` z `render-sync.ts`.
- **Wzór masy zredukowanej już jest:** potrącenie w `strike.ts:220–224` daje autu energię ½ μ v² z μ pieszego i auta.
- **Masy modeli są jedne.** Każdy model na kołach dziedziczy masę `KOZIOL_SPEC` 1350 kg (`core/src/world/vehicle-spec.ts:76`, `vehicleSpec` w `:123` zmienia tylko wymiary), także dostawczak 5,8 m i trolejbus 12 m (`VEHICLE_SIZE`, `core/src/ports/types.ts:383–385`). Inne masy mają tylko radiowóz (1600 kg, `hover-spec.ts:86`) i cywilny hovercar (1350 kg). **Podział energii według mas nie ma dziś na czym działać**: wymaga tabeli mas, której nie ma (pytanie 1).
- **Obraz:** `render-sync.ts:160` wysyła `Transform.damage` tylko dla encji z `car`; `car-smoke.ts` dymi od połowy uszkodzeń dla najbliższych `MAX_CARS` = 4 aut (`car-smoke.ts:15`), z dowolnego `Transform` z `damage`, więc auto ruchu z `damage` zadymi bez zmiany w `engine`. Zaparkowane tej drogi nie ma.
- **Ruch za stojącą przeszkodą:** auta z fizyką na pasie ruch widzi jak pojazd przed sobą (`roomBeforePlayerCars`, `traffic-player-cars.ts:21`; w `lookAhead` `out.player = null`, `traffic-system.ts:355–358`), więc staje za nim w kolejce i nie objeżdża. Objazd (`blocked`, klakson po `HORN_AFTER` 1 s, zjazd w bok `aside` po `PASS_AFTER` 2,5 s, `traffic-system.ts:668–688`) działa tylko za stojącą graczką pieszo. `traffic-system.ts` ma 723 linie (ponad 500, zapadka ADR-0031), więc nowy kod ruchu idzie do osobnego pliku.
- **Zdarzenia:** `VehicleHit { vehicleId, other, energy, at }` i `VehicleWrecked { vehicleId, at }` (`core/src/events/domain-events.ts:282–284`) opisane jako zdarzenia „auta gracza”, choć emituje je każda encja `car`. Aplikacja gra dźwięk uderzenia z `energy` (`app/src/presenters/world.ts:74`) i dźwięk zgaszenia przy wraku (`:80`).
- **Przestępstwa i policja (ADR-0116 etap 8):** taranowanie patrolu na trasie (`vehicle` z `patrol`) to `policeAssault`, heat 2, raz na auto (`rammedPolice`, `street.rammedCars`); cios i strzał w zaparkowane to `vandalism`, heat 1, raz na auto (`systems/vandalism.ts`, `street.smashed`, `context.ts:207`). Uderzenie autem w zaparkowane albo w cywilne auto ruchu nie jest dziś żadnym czynem. „Zniszczony radiowóz −5 u Tessen i `assault`” z ADR-0116 §5 (`0116:168`) jest na liście „zostaje” (`0116:636`) i nie ma go w kodzie: `ReputationCause` zna tylko `police-car-taken` (`core/src/reputation/reputation.ts:95`).
- **Auta z fizyką nie zderzają się ze sobą** (`police-ram.ts:6–9`, ADR-0116 §3 pkt 11 czeka na etap 6). Radiowozu na wezwaniu, aut, które graczka zostawiła, ani hovercara na wezwaniu nie da się dziś staranować.
- **Zapis:** `SAVE_SCHEMA_VERSION` = 68 (`core/src/save/save-snapshot.ts:145`). Ruch nie jest zapisywany (`world/components/vehicle.ts:32`, ADR-0050), zaparkowane to treść mapy z flagą `parked-taken:<x,z>` dla wziętych (v58), uszkodzenia aut graczki są w `CarSnapshot.damage` od v53.
- **Złoty hash:** przebieg na podłodze testowej nie ma aut ani ruchu (`sim/test/determinism.test.ts:8–14`, wpisy v52–v57 to „zmiana tylko wersji”).

## Decyzja
1. **Energia zderzenia i jej podział** (czysta funkcja `crashShares(mA, mB, v)` w `world/vehicle/damage.ts` albo nowym `crash.ts`, bez losowania):
   - energia ΔE = ½ μ v², μ = mA·mB/(mA+mB), v to prędkość zbliżania wzdłuż normalnej styku **względem drugiego auta** (dla auta ruchu jego prędkość to `vehicle.v` wzdłuż `yaw`). Bez członu (1 − e²): dzisiejsza energia ściany też go nie ma, a odbicie `BOUNCE` zostaje tylko w ruchu;
   - udział auta A to mB/(mA+mB), auta B to mA/(mA+mB), czyli proporcjonalnie do Δv każdego z nich (lżejsze bierze więcej);
   - granice zgodne z dzisiejszymi: ściana (mB → ∞) daje A całe ½ mA v², jak `vehicle-system.ts:394`; czołowe zderzenie dwóch równych aut przy 50 km/h każde (v = 100 km/h) daje każdemu po 130 kJ, czyli tyle, ile ściana przy 50 km/h (ADR-0097: trzy takie zostawiają auto sprawne, czwarte robi wrak);
   - przykład z masami z pytania 1, wariant A: osobówka 1350 kg w trolejbus 18 t przy 50 km/h (13,9 m/s): ΔE ≈ 121 kJ, osobówka ≈ 113 kJ, trolejbus ≈ 8,5 kJ.
   - Różnica od fizyki: w prawdziwym zderzeniu energię odkształcenia dzielą sztywności nadwozi (przy równych po połowie, bez względu na masę). Dzielimy według Δv, bo to miara ciężkości z rekonstrukcji wypadków, daje intuicję gry „cięższy mniej cierpi” i zgadza się z granicą ściany. Pojazd ruchu po zderzeniu **nie zmienia prędkości z pędu** (zostaje kinematyczny, ADR-0050): dostaje tylko uszkodzenia i reakcję z pkt 3; pęd wymieni dopiero fizyka brył (ADR-0116 §3 pkt 11), która ma użyć tej samej funkcji.
   - Próg bez zmian: uszkodzenia od `HIT_SPEED` 2,5 m/s, dźwięk od `TAP_SPEED` 0,8 m/s, liczone od prędkości względnej.
2. **Masy modeli** (pytanie 1): tabela `CRASH_MASS` w `core/src/world` (obszar Core Domain, poza kontraktami), wartości do strojenia: `sedan` 1350, `hatchback` 1150, `taxi` 1400, `datsun` 1050, `van` 2100, `delivery` 3500, `trolleybus` 18 000 kg; `tessen-hover` i `cyber-hover` z `bodySpec`. W wariancie A tylko do zderzeń auto–auto; ściana i jazda dalej z `bodySpec`.
3. **Licznik uszkodzeń aut ruchu.** `VehicleState.damage` (0..1, w każdym literale, jak `patrol`, żeby stan ruchu miał jeden kształt; lekcja PR #1444 z ADR-0116), ta sama skala i `DAMAGE_ENERGY` co auto gracza. Skutki:
   - **dym:** `render-sync` wysyła `Transform.damage` także dla `vehicle` (od połowy dymi, bez zmiany w `engine`); nadal najwyżej 4 dymiące auta, najbliższe wygrywają;
   - **utrata mocy:** prędkość docelowa pojazdu razy `enginePower(damage)` (przy 0,4 i niżej bez zmian, tuż przed wrakiem 35%);
   - **wrak:** `v` = 0, bez klaksonu i ucieczki (`panic`), kierowca zostaje w środku (pojazd ruchu nie ma postaci kierowcy; wysiadanie przez `ejectDriver` to osobny krok, poza tym ADR-em), zdarzenie `VehicleWrecked`;
   - **ruch za wrakiem** (pytanie 2, wariant A): wrak liczy się jak stojąca graczka w `blocked`, więc auta za nim trąbią i po `PASS_AFTER` objeżdżają go zjazdem `aside`, gdy jest miejsce; gdy nie ma, czekają. Wrak znika jak każdy pojazd ruchu poza wzrokiem (`comeAndGo`), a jego miejsce w rozkładzie wraca później całe. Nowy pojazd nie pojawia się w wraku (warunek jak `clearOfCars`). Kod w nowym pliku `systems/traffic-wrecks.ts`.
4. **Auto zaparkowane.** Po `collideSolids` z prędkością ponad `HIT_SPEED` sprawdzamy obrys najbliższych encji `parkedCar` (jak `onBody` w `vandalism.ts`); trafione dostaje udział z pkt 1 (prędkość drugiego auta 0, masa z pkt 2), auto gracza swój udział zamiast całej energii ściany. Licznik w sesji `street.parkedDamage: Map<miejsce, number>` po kluczu `parkedPlace` (przeżywa przeładowanie chunku). Włamanie do uszkodzonego przenosi licznik do `CarState.damage` (`addCar`), wrak się nie odpali. Bez zmiany położenia zaparkowanego (zostaje bryłą sceny). Zapis według pytania 4. **Dym zaparkowanych nie ma drogi do rysunku** (scena, nie `Transform`): osobny etap obszaru Rendering z polem uszkodzeń w elemencie sceny; do tego czasu zaparkowane uszkadza się bez obrazu.
5. **Zdarzenia (zmiana kontraktu `core/events`, opis pól):**
   - `VehicleHit` dla obu stron, każda ze swoim udziałem w `energy` i drugą stroną w `other` (auto z fizyką, pojazd ruchu albo zaparkowane po id encji). Opis zmienia się z „auta gracza” na „pojazdu”. Nowe pole opcjonalne `struck?: true` na zdarzeniu strony uderzonej, żeby aplikacja grała jeden dźwięk na zderzenie (z sumy energii, a nie dwa ciche);
   - `VehicleWrecked` także dla pojazdu ruchu i zaparkowanego; aplikacja gra zgaszenie tylko dla auta, którym graczka jedzie (dziś gra dla każdego).
6. **Czyny** (pytanie 3, wariant B), tylko gdy kierowcą auta z fizyką jest graczka (`mine`) i prędkość zbliżania jest jej (jak `rammedPolice`: pojazd wjeżdżający w nią to nie jej czyn), od `RAM_SPEED` 4 m/s:
   - cywilne auto ruchu i zaparkowane: `vandalism` (heat 1, ADR-0116 8d2) raz na auto w sesji (`street.smashed`), świadkowie jak w 8d2 (cywil, kamera, patrol, załoga radiowozu);
   - patrol Tessenu na trasie: `policeAssault` jak dziś (8c2, bez zmiany); gdy ten patrol stanie się wrakiem, nowa przyczyna reputacji `police-car-wrecked`: −5 u Tessen raz na radiowóz, bo radiowóz ma lokalizator (jak `police-car-taken`). Przestępstwo `assault` z §5 ADR-0116 nie dochodzi drugi raz, bo taranowanie już zgłosiło `policeAssault` (heat 2). To uzupełnia „zniszczony radiowóz” z listy ADR-0116 dla patroli na trasie.
   - Radiowóz na wezwaniu (encja `car`) bierze dziś uszkodzenia tylko od ścian i ruchu; **jego taranowanie zależy od zderzeń brył z fizyką (ADR-0116 §3 pkt 11), których w kodzie nie ma**, więc ten ADR go nie obiecuje.
7. **Kolejność systemów** bez zmiany (ADR-0002): wszystko dzieje się w kroku `vehicle-system` (strona auta z fizyką) i w `traffic-system` (reakcja pojazdu ruchu w następnym kroku, z pola `damage`).

## Zapis
- Ruch: bez zapisu, jak dziś (ADR-0050): uszkodzenia i wraki ruchu znikają przy wczytaniu razem z ruchem.
- Auta graczki: bez zmian (v53).
- Zaparkowane: według pytania 4. Wariant A bez zmiany schematu (jak `street.smashed` i `rammedCars`). Wariant B: pole `parkedDamage?: Record<string, number>` w `DomainSnapshot`, `SAVE_SCHEMA_VERSION` 69 (albo najbliższy wolny w chwili budowy), migracja 68 → 69 z testem w `packages/persistence/src/migrations.ts` (starszy zapis: wszystkie całe) i walidacja 0..1 jak `validate-cars.ts:68`.

## Złoty hash
Przebieg podłogi nie ma aut ani ruchu, więc etapy 1–6 według odczytu go nie ruszają. Przesuwa się tylko w wariancie B pytania 4 (wersja 69, „zmiana tylko wersji” jak wpisy v52–v57). Każda zmiana złotego hasha wymaga zgody użytkownika i idzie ręcznie (`vitest -u`) z regułą w commicie; jeśli etap mimo odczytu go ruszy, PR podaje przyczynę i wartości przed i po, bez aktualizacji.

## Wydajność
- `collideTraffic` już przechodzi przez wszystkie pojazdy dla każdego auta z fizyką w każdym kroku; dochodzą: prędkość pojazdu w iloczynie skalarnym i wywołanie `crashShares` tylko przy uderzeniu ponad `HIT_SPEED` (rzadkie).
- Zaparkowane: przegląd `parkedCar` tylko po uderzeniu w bryłę ponad `HIT_SPEED`, ograniczony prostokątem obrysu auta (bez stałego kosztu na krok).
- Ruch: pole `damage` w każdym literale (bez drugiego kształtu obiektu w V8); test wraku w `lookAhead` to jedno porównanie na pojazd przed sobą. Bramka: `pnpm bench:ab origin/main` w etapie 2 i 3, różnica w szumie (ADR-0116 PR #1444: kształt literału dał +8–11%).
- Rysunek: dym bez nowych wywołań (jedno na cały dym, 4 auta); więcej dymiących aut na ulicy nie podnosi kosztu, tylko konkuruje o 4 miejsca.

## Etapy (każdy osobny PR, z testem, który pada bez zmiany)
1. **Prędkość względna, masy i podział** (`core/world`, `sim`): `collideTraffic` odejmuje prędkość pojazdu, `CRASH_MASS` i `crashShares`, auto graczki bierze swój udział przy uderzeniu w ruch. Razem, bo sama prędkość względna bez podziału przejściowo liczyłaby czołowe 30 + 30 km/h jak ścianę przy 60. Test `core`: granica ściany, równe auta, trolejbus, suma udziałów = ΔE. Test `sim`: najechanie 50 km/h na auto jadące 45 km/h nie uszkadza (5 km/h poniżej `HIT_SPEED`), czołowe 50 + 50 km/h daje autu graczki tyle co ściana przy 50. Zmienia dzisiejsze uszkodzenia auta graczki od ruchu (mniej przy najechaniu, tyle samo przy czołowym równych aut).
2. **Licznik aut ruchu** (`sim`, kontrakt `core/events`, `app`): `VehicleState.damage`, dym przez `render-sync`, utrata mocy, wrak staje, `VehicleHit` i `VehicleWrecked` dla obu stron, jeden dźwięk. Test `sim`: zderzenie z autem ruchu daje dwa `VehicleHit` z udziałami, auto ruchu traci prędkość od 0,4, wrak stoi; test prezentera dźwięku. `bench:ab`.
3. **Ruch za wrakiem** (`sim`, `traffic-wrecks.ts`): klakson i objazd według pytania 2, brak pojawienia się w wraku, zniknięcie poza wzrokiem. Test na ulicy dwupasmowej i jednopasmowej (objazd albo czekanie), mediana trzech ziaren.
4. **Zaparkowane** (`sim`): rozpoznanie auta w bryle, `street.parkedDamage`, przeniesienie do auta przy włamaniu, zapis według pytania 4 (w B migracja z testem). Test: uderzenie w zaparkowane dzieli energię, włamanie do wraku daje auto, które nie odpala.
5. **Czyny i radiowóz** (`sim`, `core/reputation`): `vandalism` przy uderzeniu w cywilne auto i zaparkowane, `police-car-wrecked` −5 dla patrolu na trasie. Test jak `police-vandalism` i `police-ram`: świadek widzi, bez świadka nic, pojazd wjeżdżający w nią nie jest jej czynem, wrak patrolu daje −5 raz.
6. **Dym zaparkowanych** (Rendering, `scenery-sync` i element sceny z uszkodzeniami): migawka NPR obejrzana. Osobny brief po etapie 4.

## Test przyjęcia
- Testy z etapów 1–5 w `sim/test` (`vehicle-damage`, nowe `traffic-wreck`, `parked-crash`, `police-vandalism`) i `core/test` (`crash-shares`), każdy pada bez swojej zmiany (`pnpm dowod`).
- Test sesji: graczka uderza autem w auto ruchu 3 razy przy 50 km/h, auto ruchu dymi i zostaje wrakiem, ruch za nim go objeżdża, po zapisie i wczytaniu ruchu nie ma, uszkodzenia jej auta są.
- Złoty hash bez zmian w etapach 1–6 (w wariancie B pytania 4 tylko wersja, za zgodą użytkownika).

## Ryzyka
- **Dwa razy dźwięk albo dwa razy czyn:** pole `struck` i `street.smashed` po id; id pojazdu ruchu wraca z rozkładu (`vehicleId(route, index)`), więc auto, które wróciło całe, nie zgłosi `vandalism` drugi raz w tej sesji. Do przyjęcia albo do klucza z licznikiem pojawień.
- **Korki za wrakiem** na wąskich ulicach i rondach: bez miejsca na objazd kolejka czeka, aż graczka odjedzie i wrak zniknie poza wzrokiem. Test etapu 3 na ulicy jednopasmowej.
- **Wyczucie jazdy:** etap 1 zmienia dzisiejsze uszkodzenia auta gracza od ruchu; zgłoszenia „za mało szkód przy najechaniu” albo „za dużo przy czołowym” stroi `DAMAGE_ENERGY`, nie wzór.
- **Masy tylko do zderzeń** (wariant A pytania 1): auto gracza o wyglądzie dostawczaka jeździ jak 1350 kg, a w zderzeniu waży 3500 kg. Spójność przyjdzie z wariantem C albo z własnymi `VehicleSpec` (backlog: trolejbus).
- **Glitche obrazu:** wrak ruchu stoi na pasie z kołami bez ruchu (koła ruchu i tak dziś nie skręcają, backlog „fizyka i skręt kół innych uczestników ruchu”); dym na autach, które zjechały w bok do `aside`, jest w miejscu `Transform`.

## Poza zakresem
- Zderzenia dwóch aut z fizyką (graczka z radiowozem na wezwaniu, z autami, które zostawiła): ADR-0116 §3 pkt 11 i etap 6, kod nie istnieje. `crashShares` ma być tam użyte.
- Fizyka aut ruchu blisko gracza (LOD symulacji, backlog z 6.12, wariant b): dopiero ona da pęd, poślizg i obrót uderzonego auta ruchu.
- Kierowca wraku ruchu wysiadający i uciekający (`ejectDriver`), deformacja paneli, ogień i wybuch wraku.

## Pytania do użytkownika
1. **Masy aut w zderzeniu.**
   - A (rekomendacja): tabela mas tylko do zderzeń auto–auto (osobówka 1350, hatchback 1150, dostawczak 3500, trolejbus 18 000 kg itd.), podział energii według mas; jazda bez zmian.
   - B: bez tabeli, wszystkie auta po 1350 kg, czyli każde zderzenie dzieli energię po połowie (najprostsze; trolejbus cierpi jak osobówka).
   - C: masy także w `VehicleSpec`, czyli cięższe auta graczki jeżdżą wolniej i dłużej hamują (zmiana prowadzenia, osobne strojenie z ADR-0097).
2. **Wrak auta ruchu na pasie.**
   - A (rekomendacja): stoi na pasie, auta za nim trąbią i objeżdżają go, jeśli jest miejsce, a znika, gdy graczka go nie widzi.
   - B: zamienia się w auto z fizyką (jak przy porwaniu), które można pchać i przejąć; ruch za nim stoi w kolejce bez objazdu, a wrak liczy się do limitu 3 jej aut.
   - C: staje na kilka sekund i znika poza wzrokiem albo zjeżdża do krawężnika (najmniej korków, najmniej widoczny skutek).
3. **Czyn przy uderzeniu auta z kierowcą NPC.**
   - A: każde uszkodzenie cywilnego auta to `vandalism`, a wrak auta z kierowcą w środku to `assault`; kierowca uderzonego auta jest świadkiem i dzwoni (nowy świadek, więcej kodu).
   - B (rekomendacja): `vandalism` (heat 1) raz na auto przy świadkach z etapu 8d2; patrol Tessenu jak dziś `policeAssault`, a jego wrak dodatkowo −5 u Tessen.
   - C: bez czynu za cywilne auta, tylko szkody; radiowóz jak w B.
4. **Uszkodzenia zaparkowanych aut w zapisie.**
   - A (rekomendacja): pamiętane do końca sesji (także po odjechaniu i powrocie), bez zapisu, jak dziś rozbite szyby (`smashed`); złoty hash bez zmian.
   - B: w zapisie, wersja 69 z migracją; złoty hash zmienia się tylko o wersję, za Twoją zgodą.
