# ADR-0075: Chwyt z wyborem, animacje obezwładnienia, ragdoll i zwłoki

Status: Zaakceptowany (7.11, decyzje użytkownika w sekcji „Decyzje użytkownika”). Etap 1 (#359), etap 2 (#371) i G-457 (#370) w main. Został jeden mały PR: krótsze zabicie w chwycie („Dane do budowy (22.12)”), po porcji obsady z ADR-0145; po nim ADR idzie do archiwum. Etapy z bezwładnym ciałem przy strzale, broni białej i upadku skreślone: ciała bezwładne są tylko przy potrąceniach (decyzja użytkownika 22.12, ADR-0118). Rozszerza ADR-0065 (obezwładnienie) i zastępuje jego regułę „przytrzymanie ataku zabija”.

Zmiana 6.12: decyzję 3 i §5 (zwłoki tylko po obezwładnieniu, polityka zwłok w rendererze) zastępuje [ADR-0119](archiwum/0119-smierc-postaci-i-ciala.md): zwłoki w symulacji po każdej śmierci, usuwane przez symulację.

## Kontekst
Użytkownik (7.11):
1. udane skradanie ma się kończyć chwytem postaci, a w chwycie gracz wybiera: ogłuszyć albo zabić, jak w Cyberpunku 2077. Dziś zabija tylko atak przytrzymany przez ponad połowę obezwładnienia (`run.held * 2 > run.steps` w `takedown-system.ts`), a podpowiedź mówi o tym małym drugim napisem. Gracz tego nie odkrył;
2. animacje chwytu, duszenia, zabicia i odłożenia ciała;
3. ragdoll dla każdej śmierci postaci (strzał, broń biała, obezwładnienie, upadek z wysokości, eksplozja), z impulsem z kierunku i siły trafienia. Tylko postacie, bez przedmiotów i otoczenia. Działa w rendererze, bez wpływu na symulację i złote hashe. Po upadku symulacja przyjmuje miejsce ciała, żeby niesienie i znalezienie zgadzało się z obrazem. Na telefonie liczy się kilka świeżych ciał naraz;
4. zwłoki zostają dłużej: dziś renderer chowa je pod ziemię po `DEATH_FALL` 0,65 s i `DEATH_LINGER` 5,5 s (`character-animation.ts`).

**Jak jest dziś:**
- obezwładnienie (ADR-0065) to jedna faza `TAKEDOWN_TIME` = 1,2 s (Quick Takedown skraca ją do 0,72 s). Komenda `takedown { lethal }` przychodzi z `TakedownController` zawsze z `lethal: false`, więc wariant zabicia daje tylko przytrzymany atak;
- świadków ocenia koniec obezwładnienia (`noteViolence` i `seenCommitting` w kroku, w którym cel pada); trzymany w chwycie świadek nie dzwoni (`incapacitated`);
- zwłoki w symulacji zostają tylko po zabiciu w obezwładnieniu i po zastrzeleniu ogłuszonego (`corpseOf`, ADR-0065 etap 3). Zwykła śmierć usuwa byt (`death-system`), a renderer odgrywa upadek na odłączonym rigu (`CharacterDeaths`) i po 0,65 + 5,5 + 1,2 s go zwalnia;
- renderer nie rysuje chwytu: obie postacie stoją. PR #356 dodaje pozy ogłuszenia, leżenia i niesienia (`knockout-pose.ts`) jako cele stawów riga, z myślą o ragdollu. Niesionego rozpoznaje po miejscu postaci śledzonej, bo widok nie mówi, kto niesie;
- glitche do objęcia: G-457 (zwłoki na podniesionym terenie skaczą na y≈0, bo `animateDeath` ustawia wysokość w układzie świata), G-458 (leżące ciało rysowane na 1,7 m wchodzi głową w ścianę, a kolizja to małe koło), G-459 (pistolet w dłoni przy niesieniu).

## Decyzja

### 1. Kontrakt
- Komenda `takedown { lethal?: boolean }`: bez `lethal` chwyta cel i czeka na wybór; z `lethal` wybór jest od razu (testy, debug, przyszłe ustawienie domyślnego wariantu).
- Nowa komenda `takedown-choose { lethal: boolean }`: wybór w chwycie. Odrzucana bez chwytu czekającego na wybór.
- `TakedownStarted { target, duration, window }`: `window` to czas na wybór (0, gdy komenda już wybrała), `duration` to długość zakończenia po wyborze.
- Nowe zdarzenie `TakedownChosen { target, lethal, timedOut }`: początek zakończenia; renderer i dźwięk wybierają po nim animację duszenia albo zabicia.
- `TakedownDone` i `TakedownBroken` bez zmian.
- Etap 2: `Transform` widoku dostaje `grab?: GrabPhase` (`"hold" | "choke" | "kill"`, port renderera, `packages/core/src/ports/types.ts`) u gracza i u celu: `hold` w chwycie czekającym na wybór, `choke` w zakończeniu ogłuszeniem, `kill` w zakończeniu zabiciem; bez pola poza chwytem. Wypełnia je `RenderSync` z przebiegu obezwładnienia w sesji (pkt 3).
- `DamageDealt.dir?` (kierunek uderzenia) powstał w ADR-0118 i wysyła go tylko auto.

### 2. Chwyt w symulacji (etap 1)
- **Wejście:** te same warunki co w ADR-0065 (zasięg 1,6 m, stożek za plecami, ogłuszony parowaniem albo nieświadomy, linia wzroku). Klawisz interakcji na podpowiedzi „Chwyć” (`prompt.takedown`) wysyła `takedown` bez `lethal`.
- **Czas na decyzję:** `GRAB_TIME` = 3 s. Gracz i cel stoją jak dziś (`playerHeld`, `hold`). Podpowiedź w chwycie (`prompt.grab`) ma dwie akcje: klawisz interakcji „Ogłusz” i atak „Zabij” (`prompt.grab.kill`). Zakończenie trwa `TAKEDOWN_TIME` × Quick Takedown, czyli perk skraca zakończenie, a okno wyboru zostaje.
- **Brak wyboru:** po 3 s chwyt kończy się ogłuszeniem (`TakedownChosen { timedOut: true }`), zgodnie z domyślnym wariantem bez zabijania z ADR-0065. Przytrzymany atak nic już nie wybiera; zabija tylko świeże naciśnięcie w chwycie.
- **Przerwanie:** obrażenie gracza w chwycie albo w zakończeniu przerywa jak dziś (`TakedownBroken { damage }`, cel zaalarmowany ze znaną pozycją gracza); zniknięcie celu to `gone`.
- **Alarm i świadkowie:** bez zmian względem ADR-0065 etap 2: przestępstwo i `witnessed` ocenia koniec zakończenia, gdy cel pada, tymi samymi predykatami (kamera, patrol ochrony, cywil, który zadzwoni). Zabicie dokłada zabójstwo przy śmierci. Trzymany w chwycie nie dzwoni i nie widzi. Uzbrojony NPC, który zobaczy gracza w chwycie, reaguje zwykłą percepcją (ADR-0029), a jego strzał przerywa chwyt. Dłuższy chwyt zwiększa więc szansę, że ktoś nadejdzie, i to jest koszt namysłu.
- **Klawiatura i pad:** wybór wysyła aplikacja (`TakedownController`) z klatki wejścia: `interact` (krawędź) w chwycie to ogłuszenie, krawędź `fire` (mysz, spust pada) to zabicie. Pad nie potrzebuje zmian w `engine/input`, bo jego przyciski już dają `interact` i `fire`; mysz, klawisze i dotyk dostały krawędź `fire` w klatce (zob. „Z budowy etapu 1”).
- **Dotyk:** przycisk „Użyj” w chwycie nazywa ogłuszenie, a przycisk strzału dostaje pod kropką napis akcji („Zabij”, etykieta dostępności „Atak: Zabij”). Bez nowego przycisku na ekranie.
- **Zapis:** chwyt jest przejściowy jak obezwładnienie dziś; zapis i autozapis czekają na jego koniec (G-253). Schemat bez zmian.
- **Determinizm:** bez losowania; złote hashe bez zmian, bo scenariusz determinizmu nie obezwładnia.

### 3. Animacje (etap 2, renderer)
- Klipy proceduralne na rigu postaci jak w `knockout-pose.ts` (cele stawów, bez nowych plików modeli): chwyt (ramię na szyi od tyłu, cel przyciągnięty do 0,45 m przed graczem), duszenie (1,2 s, cel osuwa się na kolana), zabicie (krótkie pchnięcie albo skręt, cel wiotczeje), odłożenie ciała (z ramienia na ziemię przed graczem, z kierunkiem od ściany, G-458).
- Renderer czyta fazę z widoku: `Transform` dostaje `grab?: "hold" | "choke" | "kill"` u celu i u gracza (etap 2, zmiana portu). Zdarzenia służą tylko dźwiękowi.
- Pistolet chowa się na czas chwytu i niesienia (G-459). W FPP widać ręce na szyi celu w pierwszej osobie.

### 4. Ragdoll (zbudowany w ADR-0118, tylko dla potrąconych)
- Własny lekki ragdoll na verletach w `packages/engine/src/renderer/ragdoll/`: 14 cząstek w stawach riga, więzy odległości, ziemia z terenu, ściany z prostokątów chunku. Silniki fizyki (Havok ok. 2 MB, Ammo.js ok. 1,5 MB) odrzucone przez koszt pobrania na telefonie.
- Budżet: 3 aktywne ciała na telefonie, 6 na komputerze, zasypianie poniżej 2 cm/s przez 0,5 s albo po 3 s (`npr/quality.ts`, `ragdoll/drive.ts`).
- Strzał, broń biała, upadek i chwyt grają klipy śmierci. Komenda `settle-body` odpadła, bo ciało jest w symulacji (ADR-0119).

### 5. Zwłoki
Zastąpione przez [ADR-0119](archiwum/0119-smierc-postaci-i-ciala.md). G-457 zamknięte w #370, G-458 w etapie 2.

### 6. Zapis
Chwyt jest przejściowy i nie trafia do zapisu, a zapis czeka na jego koniec (G-253). Złote hashe bez zmian.

## Etapy (osobne PR-y)
1. **Chwyt z wyborem w symulacji i UI** (ten PR): kontrakt (`takedown { lethal? }`, `takedown-choose`, `TakedownStarted.window`, `TakedownChosen`), faza chwytu i zakończenia w `takedown-system`, podpowiedź z dwiema akcjami (klawiatura, pad, dotyk), teksty en/pl, testy symulacji i sesji bez renderera. Renderer bez zmian: postacie stoją w chwycie jak dotąd.
2. **Animacje chwytu, duszenia, zabicia i odłożenia** (renderer, pole `grab` w widoku), chowanie broni (G-459), kierunek odłożenia (G-458), migawka NPR.
3. **Krótsze zabicie w chwycie**, zob. „Dane do budowy (22.12)”. Dawne etapy 3–5 przejęły ADR-0119 i ADR-0118 albo skreślono 22.12.

## Decyzje użytkownika (7.11, 19.12, 22.12)
1. Brak wyboru w 3 s kończy chwyt ogłuszeniem (wariant a).
2. Świadek ocenia koniec obezwładnienia, jak w ADR-0065; sam chwyt nie jest jeszcze napaścią (wariant a).
3. W symulacji zwłoki zostają tylko po obezwładnieniu i po zastrzeleniu ogłuszonego. Zmienione 6.12 (ADR-0119): zwłoki po każdej śmierci.
5. Zwłoki leżą w promieniu 40 m od gracza, najwyżej 12 (6 na telefonie), i znikają tylko poza kadrem (wariant a). Zmienione 6.12 (ADR-0119).
6. Zabicie w chwycie trwa 0,8 s, duszenie 1,2 s (19.12).
7. Bezwładne ciała tylko przy potrąceniach (22.12).

## Konsekwencje
- Wybór jest jawny i widoczny w podpowiedzi, a przytrzymanie ataku przestaje cokolwiek znaczyć. Obezwładnienie trwa dłużej o czas decyzji, więc skradanie ma więcej napięcia, a ochrona więcej czasu na nadejście.
- Testy ADR-0065, które zabijały przytrzymaniem ataku, przechodzą na `takedown-choose`; testy sesji wciskają klawisz interakcji drugi raz albo czekają na koniec okna.

## Wdrożenie
- **Etap 1** (gałąź `feat/chwyt-etap1`):
  - `core`: `takedown { lethal? }`, `takedown-choose { lethal }`, `TakedownStarted { target, duration, window }`, `TakedownChosen { target, lethal, timedOut }`;
  - `sim`: `TakedownRun` z fazą `grab | finish`, `GRAB_TIME` = 3 s, `chooseTakedown`; reguła przytrzymanego ataku usunięta; podpowiedź w chwycie `prompt.grab` (`GRAB_PROMPT`), w zakończeniu pusta, a klawisz należy dalej do obezwładnienia;
  - `app`: `TakedownController` wysyła `takedown` bez `lethal`, a w chwycie `takedown-choose` z interakcji albo ze świeżego naciśnięcia ataku; prezenter podpowiedzi daje drugą akcję tylko dla `prompt.grab`;
  - `ui`: przycisk strzału na dotyku nazywa drugą akcję podpowiedzi (`FireButton`); teksty `prompt.takedown` („Grab” / „Chwyć”), `prompt.grab` („Knock out” / „Ogłusz”), `prompt.grab.kill` („Kill” / „Zabij”), `touch.fireAction`; klucz `prompt.takedown.kill` usunięty;
  - zapis i złote hashe bez zmian.
- **Etap 2** (gałąź `feat/chwyt-etap2`):
  - `core`: `Transform.grab?: GrabPhase` (`"hold" | "choke" | "kill"`) w porcie renderera;
  - `sim`: `RenderSync.sync(…, takedown)` wpisuje fazę graczowi i celowi z `session.takedown` (`grab` → `hold`, `finish` → `choke` albo `kill`); nieruchomy cel dostaje widok przy zmianie fazy; `app` podaje `simulation.session.takedown`;
  - `engine`: `joint-pose.ts` (pozy stawów wspólne z ogłuszeniem), `grab-pose.ts` (klipy jako czyste funkcje), `grab-clip.ts` (stan klipu w WeakMap riga, przyciągnięcie celu, IK dłoni na szyi), `choke-arms.ts` (przedramiona w FPP), `body-lay.ts` i `wall-probe.ts` (G-458), `handsBusy` riga i kamery (G-459); `CharacterViews` bez nowych metod;
  - zapis, złote hashe i migawka NPR bez zmian.

## Z budowy etapu 1
- **Krawędź `fire` w wejściu.** `fire` w `InputFrame` był samym stanem trzymania. Stuknięcie albo kliknięcie, które zaczęło się i skończyło między dwoma odczytami wejścia, nie dawało klatki z `fire`, więc przy 15–20 kl./s na telefonie przepadały naciśnięcia krótsze niż 50–66 ms: „Zabij” w chwycie nie działało (po 3 s ogłuszenie), a zwykły krótki strzał znikał (błąd sprzed ADR-0075). Poprawka w `engine/input`, jak dla `aim` w ADR-0072: `fire` to trzymanie albo naciśnięcie od ostatniego odczytu (`VirtualPad.poll`: `held || edge("fire")`, `mapKeyboardMouse`: `held || pressed`). Bez osobnego pola krawędzi: kontrakt `InputFrame` zostaje, `TakedownController` dalej liczy świeże naciśnięcie jako `fire && !fireWas`, a symulacja widzi w stuknięciu jedną klatkę z `fire`, czyli jeden strzał albo jeden zamach. Trzymanie daje te same klatki co przedtem, więc półautomat, auto i broń biała przy trzymaniu się nie zmieniają.
- Ograniczenia krawędzi: zejście i ponowne naciśnięcie w trakcie trzymania w obrębie jednego odczytu dalej wygląda jak ciągłe trzymanie; pad z Gamepad API jest odpytywany, nie ma zdarzeń, więc jego naciśnięć krótszych niż odczyt nie widać. Krótkie stuknięcie przy „strzał celuje” (ADR-0072) strzela z biodra, bo celowanie idzie za trzymaniem.
- **Podpowiedź na komputerze.** „Zabij” było cichszą drugą akcją (mniejsza czcionka, krycie 0,8) i gracz go nie odkrywał. Obie akcje stoją teraz jako dwie równe części: „[E] Ogłusz · [LPM] Zabij”.
- **Opis perka Quick Takedown** mówi, że skraca ogłuszenie albo zabicie, a czas na wybór zostaje.

## Z budowy etapu 2
- **Kontrakt.** `Transform.grab?: GrabPhase` u gracza i u celu. `RenderSync.sync` dostał piąty, opcjonalny argument: przebieg obezwładnienia z sesji (`GrabView`: cel, faza, wybór). Pole czyta tylko obraz, więc złoty hash `determinism.test.ts` zostaje (testy `sim` zielone bez `-u`). Nieruchomy cel (bez prędkości, np. snajper na stanowisku) dostaje transformację przy każdej zmianie fazy, inaczej nie wiedziałby o końcu chwytu.
- **Klipy.** Cele stawów riga jak pozy ogłuszenia (G-449), wspólny typ i nakładanie w `joint-pose.ts` (poza dostała skręt ramion `armLY`/`armRY`). Czyste funkcje budowy, fazy i sekund w fazie (`heldPose`, `holderPose`), po jednym miejscu na każdą fazę:
  - chwyt: cel przyciągnięty do 0,45 m przed gracza i obrócony jak ona, odchylony na nią, dłonie przy przedramieniu na gardle, kopie; gracz wstaje z kucania, prawe przedramię na gardle, lewa dłoń na potylicy. Dłonie stawia IK dwóch kości z chwytu broni długiej (`solveArm`), więc trafiają w szyję każdej budowy i modelu;
  - duszenie: 1,2 s, szarpanina gaśnie w 0,84 s, cel osuwa się na kolana wyprostowany w jej ramionach, z opuszczoną głową; gracz schodzi z nim na jedno kolano;
  - zabicie: 0,4 s szarpaniny, skręt karku (głowa o 0,9 rad w 0,12 s, dłonie celu puszczają, barki gracza szarpią w lewo), potem cel wiotczeje na kolana;
  - koniec: ogłuszenie przejmuje ciało od kolan (`KNOCKOUT_HANDOFF` = 0,5 drogi upadku), klip celu gaśnie w 0,7 s nad upadkiem, a przyciągnięcie w 1 s wraca na miejsce z symulacji. Zabity leży jako zwłoki tą samą drogą, bo zwłoki z obezwładnienia mają ten sam identyfikator widoku.
- **Czas klipów** liczy renderer od zmiany fazy, bo widok nie mówi, ile fazy zostało. Quick Takedown skraca zakończenie do 0,72 s: klip duszenia urywa się wtedy w 60 % i upadek idzie od tego miejsca. Pole z czasem fazy w widoku byłoby osobną zmianą portu.
- **Ciało po chwycie ląduje tam, gdzie jest w symulacji**, czyli do 1,6 m dalej niż obraz przy graczu: obraz przesuwa je w 1 s upadku.
- **FPP.** Widok z pierwszej osoby pokazywał dotąd jedno przedramię z bronią (viewmodel kamery), bez dłoni postaci. W chwycie broń wypada z kadru, a dwa przedramiona (`choke-arms.ts`, te same kształty co viewmodel) wchodzą od dołu: prawe w poprzek gardła, lewe do niego; ściskają w dół przy duszeniu i szarpią przy zabiciu. Oko wstaje z kucania, odsuwa się 0,16 m w lewo obok głowy celu i schodzi do klęku z duszeniem, jak postać w TPP. Gracz w chwycie nie strzela (`playerHeld`), więc oko może na ten czas odejść od punktu celowania symulacji.
- **G-459.** Rig ma `handsBusy`: w chwycie i z ciałem na ramieniu broń (pistolet, długa i biała) idzie do kabury jak na drabinie i wraca po wszystkim; kamera chowa viewmodel. Niesienie renderer dalej rozpoznaje po miejscu ciała.
- **G-458.** Leżące ciało sięga od stóp 1 m za korzeniem do głowy przed nim i ręki wyrzuconej w prawo (ok. 2 × 1,3 m), a symulacja trzyma je z dala od ścian kołem. Gdy ciało idzie na ziemię, renderer pyta o ściany wzdłuż i w poprzek: blokery kamery i promień symulacji przez wszystkie bryły (`BabylonRenderer.wallRay` od aplikacji; okluder kamery TPP nie wystarcza, bo patrzy przez meble ulicy, a pierwszy zrzut pokazał ciało nogami w kontenerze). Zostaje kierunek upadku, potem pół obrotu, potem ćwierć w obie strony; gdy nic nie mieści się całe, ciało odsuwa się od najbliższej ściany o brak, najwyżej 0,5 m. Ruch tylko w obrazie, a podniesione ciało wraca do niosącej. Ogranicza się to do czterech kierunków i jednej wysokości (0,3 m), więc ściana pod skosem albo niski murek mogą jeszcze przeciąć dłoń.
- **Budżety.** Bez nowych siatek postaci; viewmodel FPP ma sześć małych siatek przedramion, włączanych tylko w chwycie. Migawka NPR bez zmian: scena referencyjna nie ma chwytu.
- **Znalezisko ze zrzutów (symulacja, poza etapem):** gracz niosący ciało, zatrzymany przez kontener na ulicy (bryła bez `seeThrough`, 1,6 × 1,2 m), odkłada je środkiem w bryle: `dropBody` stawia ciało 0,6 m przed graczem bez sprawdzenia brył, a wypychanie go nie wyciąga (po 30 krokach dalej w środku). Sonda renderera patrzy wtedy od środka bryły i niczego nie widzi. Do rejestru glitchy jako osobna sprawa symulacji (miejsce odłożenia).

## Dane do budowy (22.12)

### Stan na main
- Zakończenie ma jeden czas dla obu wyborów: `TAKEDOWN_TIME` = 1,2 s, z perkiem Quick Takedown ×0,6, czyli 0,72 s (`sim/src/systems/takedown-system.ts:21,120`). Decyzja o 0,8 s czeka od 19.12.
- Renderer nie zna długości fazy. Liczy ją sam ze stałych w trzech miejscach: `renderer/grab-pose.ts:23-27` (`CHOKE_TIME` i `KILL_TIME` 1,2 s, `SNAP` 0,4 s, `SNAP_TURN` 0,12 s), `renderer/clips/takedown-clips.ts:45` (duszenie i zabicie dzielą `CHOKE_TIME`) i kopie w `camera/choke-arms.ts`. Stąd G-482: z perkiem klip duszenia urywa się w 60%.
- `TakedownStarted.duration` idzie przed wyborem, więc przy oknie wyboru nie może mówić, ile potrwa koniec.

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| 3 | zabicie 0,8 s, czas fazy w zdarzeniu i w widoku, klipy skalowane do fazy (zamyka G-482) | M | ADR-0145 etap 2 (rusza te same dłonie); nie równolegle z P2 planu H1 (`choke-arms.ts`) | `core/src/{events/domain-events,ports/types}.ts`, `sim/src/systems/takedown-system.ts`, `sim/src/presentation/render-sync.ts`, `engine/src/renderer/{grab-pose,grab-clip}.ts`, `clips/takedown-clips.ts`, `engine/src/camera/choke-arms.ts`, testy |
| archiwum | ADR do `docs/adr/archiwum` | S | 3 | `docs/` |

### Wartości
| Wartość | Liczba | Źródło |
|---|---|---|
| zabicie | 0,8 s, z perkiem 0,48 s | decyzja użytkownika 19.12; perk ×0,6 z `perk-effects.ts:100` |
| duszenie | 1,2 s, z perkiem 0,72 s | jak wyżej |
| okno wyboru | 3 s, bez perka | decyzja 7.11, `GRAB_TIME` |
| czas fazy w widoku | `Transform.grabSpan?`, sekundy, obok `grab` | propozycja: renderer przestaje zgadywać |
| czas w zdarzeniach | `TakedownChosen.duration`; w `TakedownStarted` czas wybranego końca, a przy oknie wyboru czas duszenia | propozycja: po oknie domyślnie jest duszenie |
| skręt karku | początek w 1/3 fazy, obrót w 1/10 fazy: 0,27 i 0,08 s, z perkiem 0,16 i 0,05 s | propozycja: te same udziały co dziś (0,4 i 0,12 z 1,2 s), reszta na zwiotczenie |

### Test przyjęcia
- **Symulacja** (`takedown-grab.test.ts`): od `TakedownChosen` do `TakedownDone` mija 0,8, 0,48, 1,2 i 0,72 s, każde ±1 krok; zdarzenie niesie tę samą liczbę. Zabicie pada dziś przy 1,2 s.
- **Renderer** (`grab-pose.test.ts`, `takedown-clips.test.ts`): dla każdej z czterech długości cel jest na kolanach w ostatniej klatce fazy, a skręt kończy się co najmniej 0,2 s przed końcem. Mutacja: stały `SNAP` 0,4 s pada przy 0,48 s.
- **Dłonie** (`dead-hands.test.ts`, #2196): po skróceniu klipu dłonie zabitego w chwycie dalej leżą na ziemi, jeśli reguła zostanie po ADR-0145 etap 3.
- **Obraz:** zrzuty zabicia w FPP i TPP w 0,27 i 0,8 s.
- `TAKEDOWN_TIME` występuje w 20 plikach testów, w ośmiu z nich chodzi o zabicie. Testy zabicia biorą nową stałą `KILL_TIME` z `sim`, bez wpisanych liczb.

### Przypadki brzegowe
- Trafienie graczki w trakcie krótszego zabicia przerywa je jak dziś; krótsza faza daje mniej czasu na przerwanie i to jest cel decyzji.
- Świadkowie: koniec fazy ocenia się tak samo, więc świadek ma o 0,4 s mniej, żeby spojrzeć.
- Zapis i pauza: zapis czeka na koniec chwytu (G-253), pauza zatrzymuje zegar fazy.
- Dotyk i pad bez zmian, bo zmienia się tylko czas po wyborze.
- Słaby telefon: przy 15 kl./s skręt z perkiem trwa krócej niż klatka; poza końcowa zależy od czasu fazy, więc klatka po skręcie jest poprawna.

### Zapis i złoty hash
Zapis bez zmian. Złoty hash bez zmian, bo skrypt podłogi nikogo nie obezwładnia. Jeśli się ruszy, autor wyjaśnia przyczynę; hash wolno zmienić ręcznie, gdy wynika z przyjętego zabicia 0,8 s, po PRZYJĘTE weryfikatora i z opisem w commicie (użytkownik, 23.12).

### Czego nie wiadomo
- Czy 0,48 s z perkiem jest jeszcze czytelne w FPP: zrzuty i gra użytkownika. Zapas: perk skraca tylko duszenie.
