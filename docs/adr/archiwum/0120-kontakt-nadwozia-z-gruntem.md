# ADR-0120: Kontakt nadwozia auta z gruntem: maksimum pola w prostokącie, para źle uwarunkowana, limit korekcji i miękki kontakt

Status: Przyjęty (12.12, odpowiedź użytkownika „Punkty 1-8 zgodnie z rekomendacją”). Kierunek z decyzji użytkownika 12.12 („Fizyka potrąceń i aut: G-1223, G-1225, G-1235” w `docs/decyzje.md`): G-1254 przed G-1225, przez ADR kontaktu nadwozia wspólny z miękkim kontaktem G-1235, port `CarGround` z zapytaniem o maksimum pola. Dotyczy ADR-0097 (prowadzenie aut, §2.1 zawieszenie, §2.6 podkrok). Kod bez zmian w tym ADR-ze; etapy niżej idą osobnymi PR-ami.

## Kontekst

### Podkrok auta dziś (main 459cf8d3)

Każdy krok 60 Hz `vehicle-system.ts:368` woła `driveCar(e.car, …, bumpyGround(worldGround(ctx), lying), dt)`. `driveCar` (`step.ts:105`) dzieli krok na `SUBSTEPS = 4` (h = 1/240 s) i w każdym woła `substep` (`step.ts:79`):

1. **Zawieszenie** `suspensionForces` (`suspension.ts:190`): promienie z mocowań kół (`wheelRays`, `groundHit`, `keptContact`), siła sprężyny, tłumika, odboju i stabilizatora wzdłuż `groundNormal`.
2. **Odbój** `bottomOut` (`suspension.ts:145`), wołany z `suspensionForces` przed siłami: koło za odbojem to sztywny kontakt koła z nadkolem. Przesuwa samą pozycję nadwozia, oś po osi (przód, potem tył), oba koła osi naraz przez `solve` (blok 2x2, G-1255, #1644). Potem promienie liczone są od nowa.
3. **Opony, aerodynamika, całkowanie** `tyreForces`, `aeroForces`, `integrateBody` (`body.ts:36`, półjawny Euler).
4. **Nadwozie i grunt** `groundContacts` (`body-ground.ts:326`). Poziom podłogi (`DRIVE_OVER` 0,25 m nad podłogą w spoczynku) zawsze, poziom dachu przy `up.y < UPRIGHT` (0,7; od G-1266 też zawsze, „Wykonanie E4”). Grupy punktów daje `meeting` (`body-ground.ts:265`, tu z `whole = true`):
   - końce rzędów (przód, środek, tył; lewy i prawy) zawsze;
   - punkty rzędów w poprzek między końcami zawsze (`whole`);
   - punkty boków między rzędami (co `SPACING` 0,3 m) tylko wtedy, gdy grunt przy jednym końcu odcinka sięga `NEAR` (0,1 m) od niższego końca (`near`);
   - wnętrza podłogi wcale.

   Sedan (połowy 0,91 x 2,25 m) ma 6 końców, 24 punkty rzędów, 28 punktów boków i 136 punktów całej podłogi; te ostatnie czyta tylko `floorUnder` (`body-ground.ts:309`, obrót na koła i testy). Punkt pod gruntem dostaje drogę wyjścia `wayOut` (`body-ground.ts:106`): bokiem przez lico stopnia (`AROUND`, do `FACE.reach` 0,5 m), w górę wzdłuż normalnej gruntu z minmod (`contactNormal`) albo wzdłuż normalnej twarzy bryły (`edgeNormal`), a głębiej niż `WALL` 0,5 m bez lica w pobliżu wcale. Lustro punktu (druga strona bryły) dołącza, gdy jest w `SLOP` 5 mm nad gruntem (G-1227).
5. **Wypchnięcie** `pushOut` (`contact.ts:92`):
   - pseudo-impulsy z `solve` na pełną głębokość, ruch i obrót bryły bez prędkości (`body.move`, Catto, solver pozycji NGS);
   - impulsy prędkości zabierające ruch w grunt, dla pary z odbiciem `BOUNCE` (e 0,1 od 1 m/s);
   - tarcie Coulomba `scrape` (`SCRAPE` 0,5).

   `solve` (`contact.ts:67`) rozwiązuje jeden punkt albo parę blokowo przez `block` (`contact.ts:52`, LCP 2x2, Box2D). Przy `det/(k11·k22) ≤ 1e-6` blok przechodzi do przypadków po kolei i daje całość pierwszemu, lewemu punktowi.

Po `driveCar` idą `catchFallen`, `collideSolids`, `collideTraffic` i `collideBodies` (`vehicle-system.ts:369-372`). Obrót na koła (`righting.ts`: `highCentred`, przeszukiwanie póz) czyta `bodyUnder` przez to samo `meeting` (z `whole = false`) i `floorUnder`.

`CarGround` leży w `packages/sim/src/world/vehicle/suspension.ts:10` (jedna metoda obowiązkowa `heightAt(x, z, from?)`, opcjonalne `waterAt`, `solidIn`, `wallBy`). Implementacje: `driveGround` i `worldGround` (`world-car.ts:25, 32`), `bumpyGround` (`run-over.ts:124`, ciała leżące jako garby, nakładka przez `...g`) i grunty testowe w `packages/sim/test`. Spoza `sim` nikt go nie implementuje ani nie czyta.

### Cztery glitche, jeden model

- **G-1254 (S4, blokuje G-1225).** `meeting` czyta boki podłogi tylko przy gruncie blisko końców odcinka, a wnętrza wcale. Bloczek 0,3 m między rzędami (rozstaw 2,25 m) wchodzi w podłogę na 0,12-0,32 m. Kiedy koniec rzędu go dotknie, `groundContacts` wypycha nadwozie o 0,07-0,3 m w jednym podkroku i koła tracą ziemię. Na polu bloczków (9 przesunięć, 18 s, gaz 0,3) skoki pozycji ponad 5 cm: main 28, z G-1225 40. Granica zachowawcza z G-1198 jest prawdziwa tylko dla stopnia i rampy: zakłada, że grunt między końcami odcinka nie wznosi się wyżej niż przy wyższym końcu.
- **G-1256 (S3).** Auto stojące środkiem między dwoma rzędami bloków ma dwa punkty podłogi (∓0,91; -0,6; 1,91) w przeciwległych licach. Normalne to ∓x, głębokości 0,036 i 0,045. Żaden ruch bryły nie rozsuwa tej pary: przesunięcie w x i obrót wokół y i z przesuwają oba punkty w x tak samo. `block` ma det/(k11·k22) = 6,5e-6, tuż nad progiem 1e-6, więc odwraca prawie osobliwą macierz. Pseudo-impulsy są rzędu 1e4 razy głębokość, `pushOut` przesuwa auto o 3,7 m i kładzie je na dach. Hatchback 2 cm od ziarna testu G-1209 r2 skacze 24 m, więc ten test jest kruchy, dopóki G-1256 jest otwarte. Podział na połowy (runda 1 G-1255) dał zero netto dla zaklinowanego auta i skok 17,7 m (v1644), więc odpadł.
- **G-1225 (S4, gałąź `fix/g1225-kolo-na-krawezniku` czeka, wariant a).** Normalna koła z kształtu bieżnika (`wheelNormal`) usuwa pełzanie z krawężnika (mediana 0,070-0,078 m w 5 s spada do 0,002-0,008 m). Koła wjeżdżają wtedy na bloczki prosto, a podłoga trafia na G-1254. Wypchnięcie podrzuca auto, ono siada podłogą na bloczkach i `highCentred` daje kolejny obrót: G-1209 r2 pada (1, 3, 3 obroty przy granicy 2).
- **G-1235 (S3).** Po wyskoku narożnik zderzaka uderza w przeciwległy brzeg niecki sam, a jego lustro jest ok. 1 cm nad gruntem (ponad `SLOP`). Sztywny impuls jednego punktu zatrzymuje narożnik w jednym podkroku i zmienia prędkość przechyłu o 1,0-1,9 rad/s (26 z 26 przypadków). Sonda 1440 x 9: niecka 26 przewrotek na bok, rów 134 na bok i 16 przez maskę. `SLOP` 0,05 m daje w niecce 0, ale w rowie przez maskę 40 (odrzucone).

Wspólny model to sztywny kontakt punktowy z czterema słabościami:

1. odczyt gruntu w rzadkich punktach z heurystyką bliskości końców (G-1254);
2. korekcja pozycji na pełną głębokość w jednym podkroku, bez limitu (G-1254: 0,07-0,3 m; G-1256: 3,7 m);
3. blokowy LCP także na poziomie pozycji, z progiem uwarunkowania o trzy rzędy luźniejszym niż w Box2D (G-1256);
4. sztywny impuls prędkości samotnego punktu (G-1235).

Do tego `bottomOut` zakłada k12 > 0 dla dwóch kół osi bez testu. Tylna oś trolejbusa ma zapas 1,38e-5, ok. 0,5% k11 (v1644b).

## Wzorce i różnice

### 1. Granica zachowawcza przed testem dokładnym, maximum mipmaps

- **Źródła.** Ericson, „Real-Time Collision Detection” (2005), rozdz. 4: tani test bryły ograniczającej przed testem dokładnym. Tevs, Ihrke, Seidel, „Maximum Mipmaps for Fast, Accurate, and Scalable Dynamic Height Field Rendering”, I3D 2008: piramida maksimów pola wysokości; promień schodzi do węzła potomnego tylko tam, gdzie maksimum węzła sięga promienia.
- **Dopasowanie.** Promień zastępuje prostokąt poziomu bryły (podłogi albo dachu). Węzeł piramidy to prostokąt w świecie (AABB części poziomu). Zejście w dół to podział prostokąta poziomu na połowy aż do `SPACING` 0,3 m. Liście dają punkty próbne jak dziś, a dalej `wayOut` i `pushOut`.
- **Różnice.**
  - Nasz grunt to złożenie: siatka terenu z liniami załamania (`terrainHeightAt`, `brokenHeight` w `core/world/city-geo.ts`), pomosty i schody (`groundOver`), piwnice, własne jezdnie scen (P-1, `p1DriveFloor`), woda W-3, podniesienie nawierzchni `SURFACE_LIFT` (do 0,16 m) i garby leżących (`bumpyGround`). Do tego wybór piętra przez `from`. Piramidę ma tylko siatka terenu, resztę ograniczają pudła z najwyższą wysokością. Granica może być luźna, nigdy za niska.
  - Przechodzimy prostokąt bryły zamiast promienia. Węzeł porównujemy z najniższym punktem poziomu nad nim, więc na pochyłości (podłoga równoległa do stoku) przejście schodzi kilka poziomów, zanim różnica wysokości narożników węzła spadnie poniżej odstępu podłogi.
  - Piramida powstaje w `sim` przy pierwszym zapytaniu chunka, bez GPU.
- **Dokładność dla terenu.** `terrainHeightAt` interpoluje dwuliniowo, a `brokenHeight` liczy średnią ważoną narożników po jednej stronie linii załamania. Obie dają wartość nie wyższą niż maksimum czterech narożników komórki, więc piramida maksimów wierzchołków jest dokładną granicą górną.
- **Alternatywa: punkty próbne wnętrza zawsze** (siatka `floorUnder`, 136 punktów sedana na poziom i podkrok, ok. 2,6 raza więcej niż dziś przy bliskim gruncie). Jest prosta, ale kosztuje i zostaje ślepa na cechy węższe niż 0,3 m. W rundzie 2 G-1225 czytanie boków zawsze przestawiało wynik G-1202 i G-1209 r2 w obie strony. Zostaje jako zachowanie domyślne gruntu bez zapytania o maksimum (grunty testowe).

### 2. Miękki kontakt

- **Źródła.** Catto, „Soft Constraints” (GDC 2011) i „Solver2D” (blog Box2D, 2024): soft step w Box2D v3. ODE: ERP i CFM (ERP = hk/(hk + c), CFM = 1/(hk + c)), matematycznie ten sam sprężynowo-tłumiony więz.
- **Box2D v3.** `b2MakeSoft(hertz, ζ, h)`: ω = 2πf, a1 = 2ζ + hω, a2 = hω·a1, a3 = 1/(1 + a2), skąd `biasRate` = ω/a1, `massScale` = a2·a3, `impulseScale` = a3. Domyślnie `contactHertz` 30 Hz, `contactDampingRatio` 10, `contactPushMaxVelocity` 3 m/s. Dla styku z ciałem statycznym bierze dwa razy wyższą częstość, ograniczoną do 1/4 częstości podkroku. Przy naszym h = 1/240 s:
  - 30 Hz, ζ 10: `massScale` 0,94, `biasRate` 9,1/s;
  - 60 Hz (statyczne), ζ 10: 0,97 i 17,5/s;
  - 10 Hz, ζ 1: 0,37 i 27,8/s;
  - 5 Hz, ζ 1: 0,22 i 14,7/s.

  Domyślne Box2D są więc w prędkości prawie sztywne (94-97% impulsu sztywnego). Na G-1235 potrzeba niższej częstości nadwozia (podatność blachy): wtedy impuls narożnika rozkłada się na kilka podkroków, a lustro dochodzi po ok. 1 cm, czyli w ok. 1 podkrok przy 3 m/s.
- **Dopasowanie.** Dzisiejszy `pushOut` to projekcja pozycji NGS na pełną głębokość plus impuls prędkości. Miękki kontakt mnoży impuls prędkości przez `massScale`, a projekcję pozycji zastępuje ruchem o min(`biasRate`·głębokość, `PUSH`)·h wzdłuż normalnej. Ruch idzie przez pseudo-prędkość bez zysku energii, jak split impulse w Bullecie (`m_splitImpulse`) i jak dziś `body.move`. Człon `impulseScale` mnoży w Box2D impuls nagromadzony; bez warm startu i iteracji ten impuls jest zerem, więc u nas zostają `massScale` i `biasRate`.
- **Różnice.**
  - Box2D v3 rozwiązuje kontakty z biasem przed całkowaniem pozycji i rozluźnia po nim (relax). My wykrywamy kontakt po `integrateBody` i zostawiamy tę kolejność, bez przebudowy podkroku.
  - Jeden przebieg, bez warm startu i bez iteracji relax, więc stan kontaktu nie trafia do zapisu.
  - Miękki jest tylko kontakt nadwozia z gruntem. `bottomOut` zostaje twardym ogranicznikiem zawieszenia (PhysX, `PxVehiclePhysXSuspensionLimitConstraintParams`, G-1203).
  - Częstość i tłumienie wybiera sonda zamiast stałych biblioteki.
- **Kontakt spekulacyjny** (Box2D v3, `b2_speculativeDistance` = 4 x `b2_linearSlop`, czyli 2 cm; Catto, „Continuous Collision”, GDC 2013): lustro w marginesie zbliżenia wchodzi do pary z warunkiem prędkości gap/h. Przybliżony pomiar g1235: niecka 26 -> 18. Według decyzji 12.12 idzie jako sonda porównawcza obok miękkiego kontaktu.

### 3. Złe uwarunkowanie pary

- **Box2D v2.4** (`b2ContactSolver::InitializeVelocityConstraints`, stała warunku 1000, `k_maxConditionNumber`): blok, gdy `k11² < 1000·(k11·k22 - k12²)`. W przeciwnym razie punkty są redundantne i solver bierze jeden (`pointCount = 1`). Nasz próg `det > 1e-6·k11·k22` odpowiada liczbie warunku ok. 1e6. Przypadek G-1256 (6,5e-6) Box2D rozwiązałby jednym punktem.
- **Pozycje w Box2D v2.4** (`SolvePositionConstraints`) idą punkt po punkcie, bez bloku, w 3 iteracjach. Każdy punkt ma korekcję `C = clamp(β·(s + slop), -b2_maxLinearCorrection, 0)`. Nasz `pushOut` używa bloku także dla pozycji. Prawie osobliwa macierz odwrócona na głębokościach daje wtedy pseudo-impulsy rzędu 1e4 razy głębokość.
- **Regularyzacja CFM** (ODE; w soft step to samo robi `massScale`): K + εI, więc wyznacznik nie spada poniżej ε·(k11 + k22) i impulsy są ograniczone.
- **Odrzucenie pary o przeciwnych normalnych.** Dla n1·n2 < 0 i punktów po dwóch stronach bryły żaden ruch nie rozdziela pary, więc normalne są złe. Najmniejsze wspólne nachodzenie podłogi na dwa bloki daje twarz bryły (oś rozdzielająca SAT; Ericson 5.2.1; Box2D `b2CollidePolygons`, twarz odniesienia), czyli to, co już liczy `edgeNormal` dla pojedynczego punktu.

### 4. Limit korekcji pozycji

- **Box2D v2.4:** `b2_linearSlop` 0,005 m, `b2_baumgarte` 0,2, `b2_maxLinearCorrection` 0,2 m. **Box2D v3:** `contactPushMaxVelocity` 3 m/s, czyli 1,25 cm na podkrok przy 240 Hz.
- **Dziś u nas:** `SLOP` 5 mm służy tylko do dołączenia lustra. Współczynnik Baumgarte'a to 1 (pełna głębokość), limitu nie ma, slop nie jest odejmowany od głębokości.
- **Różnica w decyzji.** Slopu nie odejmujemy, bo zmieniłby wysokość leżenia auta na dachu i boku o 5 mm bez zysku. Limit wchodzi jako siatka bezpieczeństwa (etap 2), a w etapie 4 zastępuje go `PUSH`.

## Decyzja

### D1. Kontrakt `CarGround`

- Zostaje w `packages/sim`, w osobnym pliku `packages/sim/src/world/vehicle/car-ground.ts` (przeniesiony z `suspension.ts`, eksport bez zmiany nazwy). Nie trafia do `core/ports`: tam leżą porty implementowane poza pakietem (renderer, audio, zapis, kafle), a `CarGround` implementuje i czyta tylko `sim`. Reguła „sim importuje tylko core” zostaje bez zmian.
- Nowa metoda opcjonalna:

  ```ts
  /**
   * The highest ground in the world box [x0, x1] x [z0, z1] seen from up to `from`: at least
   * heightAt(x, z, f) for every (x, z) in the box and every f <= from. May be loose, never low.
   * Absent: no bound (every point sampled).
   */
  highestIn?(x0: number, z0: number, x1: number, z1: number, from: number): number;
  ```

- `driveGround` dostaje `GroundField.highestIn` (`packages/sim/src/world/ground.ts`). Składniki:
  - piramida maksimów siatki terenu per chunk, liczona leniwie przy pierwszym zapytaniu, poza zapisem;
  - pudła pomostów i schodów z najwyższą wysokością, tylko te, które `heightAt` przy tym `from` może wybrać;
  - pudło własnej jezdni P-1 (`ownFloorAt`) i wody W-3;
  - największe `SURFACE_LIFT` w prostokącie albo stałe 0,16 m.
- `bumpyGround` musi nadpisać `highestIn`: dokłada `BUMP.height`, gdy prostokąt sięga promienia garbu leżącego. Nakładka przez `...g` przeniosłaby granicę bez garbów, za niską.
- Własności testowane dla każdej implementacji (`driveGround` na chunkach Lublina, `bumpyGround`, grunty testowe z bloczkami):
  - `highestIn` nie niższe niż maksimum próbek `heightAt` co 5 cm w prostokątach z ziarna;
  - `heightAt` nie maleje z `from`. Na tym opiera się granica liczona z najwyższym `from` węzła.

### D2. Odczyt poziomu bryły (`meeting`)

- Heurystyka `near` znika. Prostokąt poziomu (podłogi albo dachu) idzie w dół jak węzły piramidy:
  - węzeł to prostokąt lokalny bryły;
  - jego AABB w świecie trafia do `highestIn` z najwyższym y narożników węzła jako `from`;
  - gdy wynik nie sięga najniższego y narożników, węzeł odpada;
  - w przeciwnym razie dzielimy dłuższy bok na pół, aż bok spadnie do `SPACING`.
- Liście dają punkty siatki `floorUnder` (te same 0,3 m). Dzięki temu miara z testu przyjęcia i zbiór kontaktów są jednym zbiorem.
- Kolejność przejścia jest stała. Aktywny liść wnosi swoje punkty z lustrami przez oś bryły jako pary (G-1227), więc zbiór zostaje zamknięty na lustro także na niesymetrycznym gruncie.
- Grunt bez `highestIn`: wszystkie punkty siatki, jak `floorUnder`.
- `bodyUnder` (obrót na koła) używa tego samego przejścia, czyli jednego modelu dla kontaktu i oceny póz. Warunek twardy: G-1202 (obrót przez płot) zostaje zielony.

### D3. Para źle uwarunkowana (`block` w `contact.ts`)

- Próg jak w Box2D: blok, gdy `det > 1e-3·k11·k22` (liczba warunku ok. 1000).
- Poniżej progu:
  - **normalne przeciwne** (n1·n2 < 0): oba punkty wychodzą wzdłuż twarzy poziomu (`up` bryły, jak `edgeNormal`), z głębokością do wierzchu gruntu nad punktem. Tak ustawiona para jest dobrze uwarunkowana i wraca do bloku;
    - oś wyjścia to ta z najmniejszym nachodzeniem spośród `up` bryły i obu kierunków wzdłuż auta (G-1265, 13.12): w przejściu węższym od auta końce ścian zatrzymują je jak lico stopnia, zamiast wypychać przód 0,3-0,9 m w górę. Zasięg wzdłuż auta do `FACE.reach`, głębokość bisekcją jak w `wayOut`;
  - **normalne zgodne** (jedno miejsce): jeden kontakt w środku pary z większą z dwóch głębokości. Zastępuje „pierwszy, lewy bierze całość”, więc nie łamie lustra.
- Ten sam próg obowiązuje w `scrape`. `bottomOut` zostaje bez zmian kodu i dostaje test k12 > 0 (etap 2).

### D4. Limit korekcji pozycji

- W `pushOut` ruch z pseudo-impulsów jest skalowany wspólnie (pęd i moment, kierunek zachowany) tak, żeby żaden narożnik bryły nie przesunął się o więcej niż `MAX_CORRECTION` 0,2 m (`b2_maxLinearCorrection`). Reszta głębokości zostaje na następny podkrok.
- Impulsy prędkości bez zmian.
- W etapie 4 limit zastępuje `PUSH`·h (3 m/s, czyli 1,25 cm na podkrok), a `MAX_CORRECTION` zostaje jako górna granica.

### D5. Miękkość

- Tylko kontakt nadwozia z gruntem (`pushOut` z `groundContacts`). Impuls prędkości jest mnożony przez `massScale(f, ζ, h)`, ruch pozycji to min(`biasRate`·głębokość, `PUSH`)·h. Odbicie `BOUNCE` i tarcie `scrape` liczone są po nim, jak restitution Box2D v3 po relax.
- Bez warm startu, bez iteracji relax, bez nowego stanu auta.
- Częstość i tłumienie wybiera sonda: start od Box2D (30 Hz, ζ 10), potem w dół do najniższej sztywności, która spełnia test G-1235 i limit widocznego wejścia w grunt (pytanie P5).
- Kontakt spekulacyjny liczony tą samą sondą do porównania (decyzja 12.12). Do kodu wchodzi miękki kontakt. Jeśli sam nie spełni testu, wracamy do użytkownika z liczbami obu wariantów.

## Etapy

Kolejność (decyzja użytkownika 12.12 po raporcie E1): E4 (G-1235) przed E1. E1 (gałąź `fix/g1254-highestin`) czeka na E4 i na osobny glitch obrotu, który stawia auto drugi raz w tym samym miejscu (test G-1209 r2); w teście hatchbacka z szerszym bloczkiem oczekiwanie zmienia się na 0 obrotów, bo auto zjeżdża samo. Test rowu G-1227 sprawdzamy ponownie po E4.

Każdy etap to osobna gałąź i PR (decyzja 12.12, pkt 3): test przyjęcia, który pada bez zmiany, mutacja każdego nowego progu w stronę przepuszczania więcej i usunięcie strażnika, `pnpm car:probe` przed commitem.

### E1. G-1254: `highestIn` i przejście poziomu (D1, D2)

- **Pliki:** `car-ground.ts` (nowy), `ground.ts` (piramida, `highestIn`), `world-car.ts`, `run-over.ts` (nadpisanie w `bumpyGround`), `body-ground.ts` (`meeting`).
- **Test przyjęcia (G-1254):** auto przejeżdżające kołami po parze bloczków 0,3 m przy gazie 0,3 i 0,6, trzy ziarna. Podłoga (`floorUnder`) najwyżej 0,03 m w bloczku (przy miękkim kontakcie E4, decyzja użytkownika 12.12; wcześniej 0,02 m przy sztywnym), żaden skok pozycji ponad 5 cm w kroku. Skok liczony z najgorszego ziarna (zepsuty krok, jak w v1644b), głębokość z mediany. G-1209 r2 zielony na main bez G-1225.
- **Test właściwości `highestIn`:** jak w D1, dla wszystkich implementacji.
- **Mutacje:**
  - `SPACING` 0,3 -> 0,6 (pada test przyjęcia);
  - `highestIn` bez `SURFACE_LIFT` albo `bumpyGround` bez nadpisania (pada test właściwości);
  - przejście zatrzymane na korzeniu, czyli same końce (pada test przyjęcia);
  - porównanie węzła z najwyższym zamiast najniższego y (pada test przyjęcia).
- **Koszt:** `pnpm bench:ab origin/main HEAD` na `driveCar` na jezdni, na stoku 10%, przez krawędzie Krakowskiego i na polu bloczków.

### E2. G-1256, warunek bloku, limit korekcji i test k12 (D3, D4)

- **Pliki:** `contact.ts` (`block`, `pushOut`), `vehicle-high-centred.test.ts` (komentarz G-1209 r2 o G-1256), nowy test k12.
- **Test przyjęcia (G-1256):**
  - sonda: pole bloków 0,3 m, 6 modeli x 64 przesunięcia, gaz 0,3, 18 s, żaden krok ponad 0,5 m i żadne auto na dachu;
  - test jednostkowy z ziarnami ze śladów: sedan (0; 0,375), hatchback (0; 0,375) i (0; 0,02), taxi (0; 0,5625). Pełna sonda nie zmieści się w limicie czasu testu jednostkowego (ok. 5 s lokalnie);
  - test `block`: para przeciwna z G-1256 (k z pomiaru) daje ruch nie większy niż głębokość pary.
- **Test k12:** wszystkie modele `VehicleSpec` (7, z trolejbusem), pochylenie x przechył od -80° do 80° co 5°: k12 > 0 dla kół każdej osi. Pada, gdy nowy model albo zmiana rozstawu łamie założenie `bottomOut`.
- **Mutacje:**
  - próg 1e-3 -> 1e-6 (pada test bloku w `vehicle-block-pair`; ziarna pola nie padają, bo skok trzyma `MAX_CORRECTION`, v1665);
  - bez reguły pary przeciwnej (pada);
  - `MAX_CORRECTION` 0,2 -> 5 m (pada test ruchu `block`);
  - para zgodna z powrotem jako „pierwszy bierze całość” (pada test lustra `car:probe mirror` i nowy test symetrii pary).

### E3. G-1225 (wariant a)

- `git merge origin/main` (z treścią i stopką) na `fix/g1225-kolo-na-krawezniku` po scaleniu E1 i E2. Test przyjęcia G-1225 (mediana trzech ziaren ≤ 0,05 m w 5 s) i G-1209 r2 zielone razem.
- Kod poza scaleniem tylko wtedy, gdy G-1209 r2 nadal pada. Wtedy zatrzymanie i raport do użytkownika; zmiana ziaren testu jest odrzucona (decyzja 12.12).
- **Wykonanie (po E2 i E4):** podłoga przy najeździe na bloczek 2,1-2,9 cm (miękki kontakt, utrzymane 0,1 s najwyżej 1 mm), skok do 3,7 cm; odczyt z main 4,5-7,7 cm. Mutacja `SPACING` 0,6 pada przez skok 6,1 cm. G-1209 r2 czerwony (4 obroty) przez G-1263, naprawiony na tej gałęzi: auto już na kołach obracane tylko na miejsce, gdzie stoi cała podłoga, bez takiego miejsca od razu się poddaje (`STAYS` w `righting.ts`); na polu bloczków 0 obrotów, auto na dachu 1. `pnpm car:probe` wobec main bd4a5157 (E4): dip 0/0, hump 0/0, ledge i save bez zmian wyniku, field obroty 84 -> 0, podłoga w bloku najgłębiej 0,293 -> 0,026 m; rów (ditch) bez zmian wyniku, 16/1. Runda 2 (decyzja 12.12): wszystkie punkty podłogi w kontaktach dawały w rowie 88 przewrotek na bok i 16 przez maskę, bo rząd leżący w poprzek brzegu dostawał osobne impulsy każdej pary punktów wnętrza. Punkt między bokami w rzędach pośrednich wchodzi do kontaktów tylko wtedy, gdy grunt pod nim jest wyżej niż pod niższym końcem rzędu o więcej niż `INSIDE` 0,05 m (P5); test `vehicle-floor-inside` (rów pada bez strażnika i przy 0, bryłka 0,12 m pod podłogą przy zrzucie pada przy 0,15). Odrzucony wariant z wyższym końcem rzędu: rów 16/1, ale hatchback z szerszym bloczkiem znów obracany. Runda 3 (v1681): `standsAt` liczył pozę spoczynku z płaszczyzny pod środkiem, więc na polu bloczków co 1,2 m auto stawiane środkiem nad bloczkiem, kołami w szczelinach, siadało podłogą na bloczek i było obracane w miejscu co 4,2 s; poza jest teraz obniżana o grunt pod najniższym kołem (nigdy podnoszona), obroty w miejscu 46 -> 0 (test `vehicle-high-centred`, 1,2 m). Strażnik przodu, środka i tyłu w `INSIDE` ma test zrzutu przodem (bez niego nos 1,7-2,1 cm w gruncie). Auto z kierowcą na polu bez wolnego miejsca stoi (`STAYS`); na main ruszało się tylko przez podłogę w bloczkach (G-1254) i obroty w miejscu.

### E4. G-1235: miękki kontakt (D5)

- **Pliki:** `contact.ts` (`pushOut`, stałe miękkości), sonda spekulacyjna poza kodem gry.
- **Test przyjęcia (G-1235, decyzja 12.12):**
  - `pnpm car:probe dips`: niecka 0 przewrotek na bok i 0 przez maskę, rów najwyżej 134 na bok i 16 przez maskę (main 215316bb);
  - w `vehicle-bank`: sedan, taxi, datsun w niecce 0,6x6@20 oraz delivery i taxi 0,6x7@25, ziarna ±(0,013; 0,02) i ±(0,021; 0,011), mediana trzech minUp ≥ 0,5;
  - nowy test widocznej miękkości: zrzut z 3 m i zjazd z uskoku 3 m przy 15 m/s, najgłębszy punkt bryły w gruncie najwyżej 5 cm (pytanie P5).
- **Mutacje:**
  - częstość x2 (sztywniej, pada test przewrotek);
  - częstość /4 (miękcej, pada test zanurzenia);
  - `PUSH` 3 -> 30 m/s (pada test ruchu w podkroku z E2).
- `car:probe ledge, save, mirror, field` bez nowych przewrotek, zapis równy co do bitu.

#### Wykonanie E4 (gałąź `fix/g1235-miekki-kontakt-r2`, na E2)

- **Parametry z sondy** (przegląd w rundzie 1, `dips` dla 5-30 Hz i ζ 0,1-10): 12 Hz, ζ 0,5, przy h = 1/240 s `massScale` 0,292 i `biasRate` 57/s. Ruch pozycji min(`biasRate`·głębokość, `PUSH` 3 m/s)·h, `MAX_CORRECTION` z E2 jako górna granica (D4).
- **Odstępstwo od D5: `REST` 0,05 m/s.** Punkt wchodzący w grunt wolniej niż `REST` zatrzymuje się w całości, jak przy sztywnym kontakcie. Box2D v3 robi to relaksem po podkroku, którego D5 nie ma. Bez niego auto leżące na dachu co podkrok zachowuje (1 − `massScale`)/`massScale` prędkości grawitacji z podkroku, czyli 2,42 · 0,041 = 0,10 m/s w grunt. To więcej niż próg uśpienia `STILL` 0,05 m/s w `step.ts`, więc auto nigdy nie zasypia: test `vehicle-righting` „tipped off a ledge (nose first, 2 m drop, edge 1.6 m off)” pada (`asleep` false). Mutacja `REST` 0 łapie odstępstwo tym testem (i G-1209 r2 hatchbacka). W drugą stronę `REST` 0,5 (sztywniej) pada `vehicle-high-centred` G-1204 (hatchback na krawędzi uskoku 1,5 m opiera się na podłodze z kołami w powietrzu).
- **Odstępstwo od D5: lico stopnia sztywne (`FACE_UP` 0,5, runda 3, v1668).** Kontakt o normalnej bardziej płaskiej niż 60° (lico z `wayOut`) jest sztywny w prędkości i pozycji, jak przed E4. Miękki, przy czołowym uderzeniu w stopień terenu bez gazu: koła obracały się dalej i pchały auto w lico szybciej, niż miękki impuls zabierał prędkość (0,3-0,6 m/s przez 0,3-1,5 s), para się nie odbijała, a dach, który w stojącym aucie nie jest poziomem kontaktu, pochylał się w lico. Sonda v1668 (4 modele, stopień 0,6 i 2 m, 8-30 m/s, skos 0-0,3 rad, 120 przebiegów): najgłębszy narożnik ponad main 0,561 m -> 0,000 m, klatki > 5 cm 1740 -> 602 (main 609). Niecki i rowy sondy to stoki (najwyżej 48°), więc G-1235 zostaje miękki. Test: `vehicle-soft-contact`, cztery przypadki lica, najwyżej 5 cm (main 0-0,038 m, przed poprawką 0,10-0,60 m).
- **Punkt pary już wychodzący z gruntu nie jest zmiękczany (runda 3).** Jak w Box2D, gdzie impuls kontaktu odchodzącego jest przycięty do 0: para tylko nie pozwala mu wrócić w grunt (prędkość wyjścia najwyżej do 0). Zmiękczony (`massScale`·v przy v < 0) blok wypychał go z 0,71 jego prędkości, czyli dodawał energię. Test: `vehicle-soft-contact`, para progów przy przechyle (przed poprawką 0,071 m/s w górę).
- **Dach jest poziomem kontaktu w każdej pozie (G-1266).** Pytany tylko przy `up.y < UPRIGHT`, u auta na kołach pochylonego nosem w dół przy czołowym albo skośnym uderzeniu w stopień 2 m wchodził w lico na 0,09-0,31 m (sonda lica: 7 modeli, 15-35 m/s, skos do 0,3 rad, gaz 0 i 1, 420 przebiegów; narożniki dachu > 5 cm 309 -> 0, najgłębiej 0,310 -> 0,001 m). Dach auta na kołach czyta grunt z wysokości podłogi pod nim (`seenLower`, `from` niższe o (dach − podłoga)·up.y), bo grunt mapy liczy piętro do 0,5 m nad punktem pytania jako podłogę (`STEP` w `driveHeightAt`): z własnej wysokości dach brał pokład 0,2 m nad autem za grunt i auto stawało na jego krawędzi. Stopień terenu widać z każdej wysokości. Auto na boku i dachu pyta jak wcześniej. Testy: `vehicle-soft-contact`, sześć przypadków lica 2 m (na main 0,09-0,23 m) i pokład 0,2 m nad dachem (sedan, van). Mutacje `docs/mutacje/g1266.json`. Nie objęte: przód nadwozia między podłogą a dachem przy stopniu niższym od dachu (1-1,5 m) wchodzi w lico do 0,17-0,23 m, jak na main (osobne zgłoszenie). `pnpm car:probe all` wobec main c9386b8f: 13 768 przebiegów, zmienionych co do bitu 0, regresji 0 (żadna rodzina nie ma auta na kołach z dachem przy gruncie). Koszt (`pnpm bench:ab`): dach podwajał koszt `groundContacts` na jezdni, bo przejście tworzyło w każdym podkroku nową tablicę znaczników i sześć tablic iloczynów; znaczniki są teraz raz na poziom (`Level.near`), iloczyny bez tablic. Jezdnia z granicą (równo i stok 10%, sedan, van, trolejbus) −11,3% wobec main, pole bloczków +2,5%; grunt testowy bez `highestIn` (uskok 3 m) +26,4%, bo dach czytał tam wszystkie punkty. Na gruncie z granicą zwracającą Infinity (`vehicle-righting-solids`) plik wydłużył się o 34% i w CI (#1729) pięć testów przekroczyło 20 s. Dlatego dach auta na kołach jest czytany tylko w pasie wystającym przy pochyleniu poza obrys podłogi (`over`, tolerancja `SLOP`), a przy wysięgu do `SLOP` wcale: nad obrysem grunt spotyka najpierw podłoga. Plik `vehicle-righting-solids` 15,3-16,8 s wobec main 16,3-17,6 s; dach w licu 2 m najgłębiej 0,026 m (bez filtra 0,001). Mutacja progu `SLOP` -> `INSIDE` przechodzi: dach dochodzi wtedy do 5,0 cm, na granicy testu.
- **Mutacje** (testy `vehicle-*`):
  - częstość ×2 (24 Hz): pada `vehicle-bank` G-1235 (niecka 0,6×6@20);
  - częstość /4 (3 Hz): padają `vehicle-bank` G-1198 (uskok 1,5 m, grzbiet 0,4 i 0,6 m). Test zanurzenia nie pada, bo głębokość nasyca się przy ok. 5 cm (2,5 Hz: 4,96 cm), więc zanurzenie przy miękkim kontakcie pilnują testy grzbietu;
  - `PUSH` 3 -> 30 m/s: pada test ruchu w podkroku (`vehicle-soft-contact`, punkt 0,3 m w gruncie: 1,25 cm, z mutacją 7,1 cm). Test ruchu pary z E2 tej mutacji nie łapie, bo miękki ruch jest zawsze mniejszy od głębokości;
  - bez miękkości (`massScale` 1): padają G-1235 (dwa przypadki) i rów G-1227;
  - `FACE_UP` 0 (lico miękkie): padają cztery przypadki lica; `FACE_UP` 1,01 (wszystko sztywne): padają G-1235 (dwa) i ruch w podkroku; samo lico miękkie w prędkości: trzy przypadki lica i G-1209 r2 vana; samo lico miękkie w pozycji: sedan w stopień 2 m przy 30 m/s;
  - punkt odchodzący zmiękczony: pada test pary.
- **`pnpm car:probe` wobec main 3b08a3e0 (E2), HEAD d7281fcc:**
  - przewrotki na bok i przez maskę: dip 26 -> 0 i 0 -> 0, ditch 134 -> 16 i 16 -> 1, hump 0 -> 0;
  - pary lustrzane > 1e-9: 0 -> 0. Zapis: 1554 cięć, rozjazd 0. Ledge: wywrotki 0 -> 0;
  - field: skok 0,124 -> 0,107 m, obroty 93 -> 84, leżące 0 -> 0, wypchnięcia > 5 cm 66 -> 46. Podłoga w bloku sięga głębiej: najgłębiej 0,261 -> 0,293 m, kroki > 2 cm 307 -> 719 (miękkość, sprawa progu E1).

### Złote hashe

- **`determinism`:** żaden etap go nie zmienia. Podłoga testowa nie ma żadnego auta (komentarze v52-v58 w `packages/sim/test/determinism.test.ts`). Zmiany fizyki aut G-1232 (#1641) i G-1255 (#1644) go nie ruszyły, a G-1158 (#1492) zmienił go tylko przez wersję zapisu v57. Zmiana hasha w którymkolwiek etapie oznacza wyciek poza auta: stop i raport.
- **`map-ground-golden`, `ground-cut`:** bez zmian. `heightAt` zostaje, piramida to dane pochodne.
- **Zmieni się:** stałe liczby testu `tools/car-probes` (z PR #1648, jeśli wejdzie przed etapem), aktualizowane w tym samym commicie z uzasadnieniem, oraz liczby w raportach sond.

### `pnpm car:probe`

Narzędzie jest w PR #1648 (gałąź `chore/car-probe`, otwarty) i nie ma go w main 459cf8d3. Rodziny:

- `dip`, `ditch`, `hump`: 480 układów x 9 ziaren na rodzaj, przewrotki na bok i przez maskę, pary lustrzane;
- `mirror`: różnica pełnego stanu pary lustrzanej po 2 s i pierwszy podkrok ponad 1e-12;
- `save`: zapis i wczytanie co 5 kroków, rozjazd co do bitu;
- `field`: pole bloczków G-1209 r2, 9 przesunięć x 6 modeli, obroty, skok w kroku, wypchnięcia, podłoga w bloku;
- `ledge`: zrzuty i uskoki 1,5 i 3 m.

Liczy HEAD i ref (`--ref origin/main`) tą samą sondą. Dwa braki wobec tego ADR-u:

1. `field` mierzy podłogę przez `bodyUnder` bez wnętrza, więc nie widzi głębokości G-1254. E1 potrzebuje miary `floorUnder`.
2. `field` ma 9 przesunięć, a test G-1256 64.

Bez #1648 w main etapy liczą sondy własne. Przy obu brakach to rozszerzenie rodziny `field` (pytanie P8).

## Konsekwencje i ryzyka

- **Determinizm.**
  - Maksimum jest dokładne, a kolejność przejścia stała.
  - Współczynniki miękkości to sama arytmetyka (bez `sin` i `exp`), liczona raz ze stałych.
  - Bez `Math.random` i zegara.
  - Ryzyko: kolejność grup w `groundContacts` (Gauss-Seidel w jednym przebiegu) przy większej liczbie aktywnych punktów na polu bloczków daje stronniczość. Pilnuje tego `car:probe mirror`: różnica lustra najwyżej 1e-9.
- **Koszt na klatkę.**
  - Na równej jezdni przejście kończy się na korzeniu: jedno zapytanie na poziom zamiast 6 końców i 24 punktów rzędów.
  - Na stoku schodzi kilka poziomów.
  - Przy bloczkach i krawężnikach czyta do 136 punktów sedana na poziom i podkrok. Trolejbus i delivery mają ich kilka razy więcej.
  - Piramida to ok. 1/3 siatki terenu chunka w pamięci, liczona raz.
  - Kryterium proponowane w P7, pomiar `pnpm bench:ab`.
- **Granica za niska.** Cichy powrót G-1254 w jednym miejscu miasta. Pilnuje tego test właściwości dla każdej implementacji, zwłaszcza nakładek przez `...g`. Nowa implementacja `CarGround` bez `highestIn` jest bezpieczna (próbki wszędzie).
- **Zapis.** Żaden etap nie rusza `SAVE_SCHEMA_VERSION`: stan auta (`saved-cars.ts`) zostaje ten sam, piramida i kontakty nie trafiają do zapisu, nie ma warm startu. Rodzina `save` musi dać zapis równy co do bitu. Warm start wymagałby nowego stanu, migracji i osobnej decyzji.
- **Telefon.** Symulacja na telefonie to ten sam kod, więc koszt rośnie tam proporcjonalnie do aktywnych aut (auto gracza, radiowozy w akcji, auta nieuśpione). Pomiar tylko przez `bench:ab` na komputerze. Prawdziwego telefonu nie sprawdzamy, a e2e nie jest potrzebne (renderer bez zmian).
- **Obrót na koła.** Wspólne `meeting` zmienia ocenę póz (`bodyUnder`). G-1202 i testy `vehicle-righting*` są warunkami twardymi E1.
- **Kruchość G-1209 r2** do zamknięcia E2: test leży w rzędzie przesunięć x = 0, gdzie żyje G-1256. Czerwień między E1 a E2 sprawdzamy najpierw śladem G-1256.
- **Widoczna miękkość (E4).** Zderzak chwilowo wchodzi w grunt przy twardym uderzeniu. Auto leżące na dachu albo boku siada w grunt o kilka mm (równowaga `biasRate` z grawitacją w podkroku).

## Pytania do użytkownika

Odpowiedź użytkownika 12.12: „Punkty 1-8 zgodnie z rekomendacją”. Przyjęte: 1 (b), 2 (a), 3 (a), 4 (a), 5 (a), 6 (a), 7 (a), 8 (a).

1. **Kształt zapytania.**
   - (a) maksimum na odcinku (kierunek 12.12);
   - (b) maksimum w prostokącie AABB;
   - (c) bez zapytania, punkty wnętrza zawsze.

   Rekomendacja: (b). Odcinek nie obejmuje wnętrza podłogi, które G-1254 też pomija, a prostokąt zawiera odcinek jako przypadek szczególny. (c) zostaje jako zachowanie gruntu bez zapytania.
2. **Miejsce portu.** (a) `packages/sim` (osobny plik `car-ground.ts`); (b) `packages/core/src/ports`. Rekomendacja: (a). Wszyscy implementujący i czytający są w `sim`.
3. **Para źle uwarunkowana.**
   - (a) próg Box2D (1000) z regułą pary przeciwnej (twarz bryły) i jednym symetrycznym punktem dla pary zgodnej;
   - (b) sama regularyzacja CFM;
   - (c) sam próg Box2D z dzisiejszym „pierwszy bierze całość”.

   Rekomendacja: (a). (c) łamie lustro (G-1227), a (b) bez reguły pary przeciwnej daje małe pchnięcie w złym kierunku i zaklinowanie jak w v1644.
4. **Limit korekcji.** (a) 0,2 m na narożnik (Box2D); (b) 0,1 m (ruch w podkroku przy 20 m/s z zapasem); (c) bez limitu. Rekomendacja: (a). Granica łapie błędy rzędu metrów i nie dotyka zwykłego lądowania (do ok. 0,08 m w podkroku).
5. **Widoczne wejście nadwozia w grunt przy miękkim kontakcie.** (a) do 5 cm przy zrzucie z 3 m, częstość z sondy; (b) do 2 cm; (c) częstości Box2D bez sondy. Rekomendacja: (a). (c) jest w prędkości prawie sztywne (94-97%) i najpewniej nie naprawi G-1235, a (b) może nie zostawić miejsca na rozłożenie uderzenia narożnika.
6. **Kontakt spekulacyjny.** (a) tylko sonda porównawcza, do kodu idzie miękki kontakt; (b) do kodu ten, który wypadnie lepiej. Rekomendacja: (a), zgodnie z decyzją 12.12. (b) tylko po powrocie z liczbami, gdy miękki nie spełni testu.
7. **Budżet kosztu.** (a) mediana czasu `driveCar` na jezdni najwyżej 10% ponad main, na polu bloczków do 2x (raport); (b) bez progu, sam raport. Rekomendacja: (a).
8. **Sonda `field`.** (a) rozszerzenie rodziny o miarę `floorUnder` i 64 przesunięcia jako osobny commit w `tools/car-probes` w E1 (albo w #1648 przed scaleniem); (b) sondy własne w każdym etapie. Rekomendacja: (a). Ten sam brak wraca w E1, E2 i E3.

## Zamknięcie 20.12

Etapy E1 (G-1254), E2 (G-1256 z testem k12) i E4 (G-1235, miękki kontakt) są w main (#1648 … #1754). E3 (G-1225, normalna koła na krawężniku) odłożony decyzją 13.12 („Fizyka auta: ogólne zasady zamiast przypadków brzegowych”, `docs/decyzje.md`): G-1225 ma status „odłożone”, a zasad zachowania auta pilnuje jeden test z losowym kierowcą. Archiwum według przeglądu otwartych ADR-ów 20.12.
