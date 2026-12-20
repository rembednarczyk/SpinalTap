# ADR-0111: Plac przed Centrum Kultury: program artystów według pory dnia i drobne gesty gracza

Status: Przyjęty (29.11, decyzje użytkownika z 29.11 wieczorem). Rozszerza ADR-0040 (rutyny, aktywności, miejsca aktywności), korzysta z ADR-0013 (dźwięk ze źródła), ADR-0056 (teksty) i `docs/zasady-lokacji.md`.

## Kontekst

Prośba użytkownika z 29.11: „urozmaicić budynek Centrum Kultury w Lublinie: przed nim zawsze dzieje się coś ciekawego i jest artystycznie”. W prawdziwym Lublinie Centrum Kultury (Peowiaków 12, późnobarokowy klasztor wizytek, OSM r1071050) i jego okolica są sceną Carnavalu Sztukmistrzów (nowy cyrk, linoskoczkowie), Nocy Kultury i festiwali muzycznych.

Stan gry (main 29.11): bryła z OSM, nawierzchnia dorobiona wokół (T-243, `tools/osm-import/src/corrections-ck.ts`), pomnik Matki Sybiraczki przed zachodnim skrzydłem, obok Plac Lecha Kaczyńskiego i biblioteka. Brak karty lokacji, detalu i życia. Słownik czynności (`ActivityId`, `core/world/wave2.ts`) nie ma nic artystycznego, a miejsca aktywności z ADR-0040 są tylko w pięciu chunkach fikcyjnych dzielnic.

Decyzje użytkownika z pytań: zakres „Program dnia” (stała scena i program według pory dnia, nowe czynności statystów, detal, dźwięk ze źródła) i interakcja „Drobne gesty” (datek dla grajka albo sztukmistrza z małą reputacją u mieszkańców, bilet na seans; bez nowych zadań).

## Wzorce

- **Smart objects** (The Sims, Maxis; już podstawa ADR-0040): miejsce mówi postaci, co tam robić. Tu: punkty sceny z rodzajem i dozwolonymi czynnościami.
- **Scenario points** (GTA V, Rockstar: punkty, w których statyści grają scenkę według godzin, np. grajek z publicznością, malarz przy ścianie): punkt z rozkładem godzin i rolą (artysta, widz). Różnica: u nas program jest czystą funkcją zegara gry i ziarna, jak sloty przechodniów w ADR-0040, więc wczytana gra odtwarza go bez zapisu.
- **Dźwięk ze źródła** (ADR-0013, `zasady-lokacji.md` §17): muzyka grajka gra z jego pozycji, z tłumieniem odległością.

## Decyzja

1. **Karta lokacji `centrum-kultury`** w `docs/lokacje/` według `zasady-lokacji.md` (historia, klimat, przeznaczenie, topografia, inwentarz docelowy), z przeglądem `topography-curator`: gdzie jest wejście i plac przed nim w prawdziwym Lublinie (OSM, ortofoto PZGiK), co tam stoi naprawdę, co dokładamy jako warstwę 2077.
2. **Nowe czynności statystów** w `ActivityId`: `perform_music` (instrument), `perform_circus` (żonglerka, lina), `paint` (mural), `dance`, `watch` (widz zwrócony ku scenie). Renderer gra je jak pozostałe (`RenderPort.setActivity`); brakująca animacja ma zastępczą pozę do czasu modelu, zgłoszoną w rejestrze.
3. **Program według pory dnia** (scenario points): punkty sceny przed CK z rolą i godzinami, liczone z zegara gry i strumienia `deriveRandom(seed, "ck-program:<dzień>")`:
   - rano (ok. 8–12): malarz przy muralu w toku na rusztowaniu, próba tancerzy;
   - po południu (ok. 12–19): grajkowie i sztukmistrz (żonglerka, lina między słupami) z widzami;
   - wieczorem (ok. 19–24): kino plenerowe na ścianie budynku (projektor, widownia na leżakach) i holo-wystawa;
   - nocą: pusto, ślady (plakaty, kreda, puszki farby).
   Widzowie to przechodnie tła z ADR-0040 (limit na chunk), którzy na czas występu dostają miejsca `watch` przy scenie.
4. **Drobne gesty gracza.** Przy artyście w trakcie występu klawisz interakcji daje „Wrzuć kredyty” (mała kwota, mała reputacja u mieszkańców, raz na występ). Przy projektorze wieczorem „Kup bilet”: gracz siada na widowni. Teksty w `i18n/{en,pl}`, w `core` i `sim` tylko klucze. Bez nowych zadań i bez zmian zapisu poza tym, co już zapisuje portfel i reputacja.
5. **Detal i światło** według `zasady-lokacji.md`: scena, plakaty i holo-afisze, rusztowanie z muralem w toku, leżaki, projektor; ostre sztuczne światło sceny wieczorem; dźwięk ze źródła (grajek, projektor). Modele gry przed własnymi pudełkami, nowe skryptami Blendera z `tools/blender/`.
   **Stan 3.12 (etap 2b2, decyzje użytkownika 3.12):** kasą jest kinooperator, pierwszy przechodzień placu w programie kina, przy projektorze za ostatnim rzędem widowni; widzów kina jest przez to dwóch zamiast trzech, a czwarty leżak (`ck-cinema-4`) jest zarezerwowany dla gracza. „Kup bilet” idzie tą samą drogą co datek (interakcja `ticket` na przechodniu). Siedzenie to stan gracza w sesji (klucz seansu i miejsce, bez zapisu): gracz stoi w miejscu jak w aucie z czynnością `sit`, wstaje krokiem, skokiem albo klawiszem, koniec seansu go zwalnia, bilet jest ważny na cały seans. Wzorzec: smart object (The Sims) i stan gracza (State, „Game Programming Patterns”); różnica: stan to dane w sesji czytane przez systemy, jak fotel auta (ADR-0097), nie obiekt z metodami. Poza siedzenia bohaterki na leżaku, leżak, projektor i widok FPP to etap 3. Usiądnięcie zeruje postawę (sprint, kucanie, celowanie, gardę), bo sterowanie w siedzeniu jej nie odświeża (weryfikacja #1310). Drobiazgi z weryfikacji do etapu 3 albo rejestru: w rozmowie siedzenie nadal pozwala się rozglądać i wstać krokiem (`holdSeated` przed `playerHeld`); po śmierci na leżaku czynność `sit` zostaje do pierwszego ruchu; przycisk „Wstań” (jak „Wysiądź” z auta) znika po zamknięciu panelu z `prompt: null` i nie wraca, bo interakcja wysyła go tylko przy zmianie klucza (błąd sprzed tej zmiany, dotyczy też auta).
6. **Kolejność.** Etap 1: karta lokacji z przeglądem kuratora (dokumentacja). Etap 2: czynności, punkty sceny i program w sim z testami bez renderera (program z zegara, widzowie przy scenie, datek i bilet). Etap 3: animacje, detal, światło i dźwięk w engine. Każdy etap osobnym PR-em.

## Etap 3 (plan, 20.12)

Stan po etapie 2: sim gra program (`stageShow`, `stageStop`), czynności mają pozy zastępcze w `activity-poses.ts` (`perform_music`, `perform_circus`, `paint`, `dance`, `watch`), datek i bilet działają; engine nie pokazuje placu poza postaciami. Etap 3 jest duży (detal z Blendera, klipy dźwięku), więc dzieli się na 3a i 3b.

**3a (ten PR), bez nowych modeli, klipów i kontraktów.** Aplikacja co klatkę podaje widokowi akty programu (`feedCkStage`: `stageShow(seed, zegar)`, jak telemetria auta), widok `renderer/ck-stage` rysuje:
- leżaki na czterech miejscach widowni kina (`STAGE_SPOTS` `ck-cinema-*`, z leżakiem gracza `CINEMA_SEAT`); widzowie kina siedzą na nich (`stageStop` daje `sit` zamiast `watch` w programie `cinema`), a kto siada przy leżaku (do 0,5 m), siada bez własnego stołka (także bohaterka z biletem: `sit` z `cinema-seat.ts`); kto usiadł, zanim siatki placu powstały (chunk ładuje się z ok. 257 m, siatki od 200 m, także po wczytaniu gry), dostaje siedzisko sceny przy ich budowie;
- projektor na wózku przed kinooperatorem (`ck-projectionist`);
- snop światła i obraz na fasadzie północnej (`SCREEN`) z lampą odbitego światła tylko w czasie seansu (`acts` zawiera `cinema`, 19–24 w dni kina);
- ciepłe białe światło sceny przy jej aktach (`rehearsal`, `buskers`, `circus`, `holo`) po zmroku (`daylight` < 0,5 z `time-of-day`).
Lampy przez materiały toon tylko w zasięgu oka (60 m), siatki od 200 m; żadna scena `e2e/npr-perf.spec.ts` nie ma placu w zasięgu (najbliższa ok. 380 m), więc migawki i budżety bez zmian. Wzorzec: smart object (The Sims) dla leżaka, który oferuje miejsce siadającemu; różnica: siedzisko rozpoznaje renderer po miejscu, sim go nie zna.

**3b (następny PR):**
- dźwięk ze źródła (ADR-0013, wzorzec `RoomScape` i `room-sound-map.ts`): muzyka grajka z jego pozycji (`perform_music`), szum projektora w czasie seansu, oklaski widowni na koniec aktu, puszki farby przy malarzu; nowe klipy na licencji z README katalogu;
- detal z Blendera (`tools/blender/rooms/centrum_kultury.py`): podest sceny z ramą reflektorów, rusztowanie z muralem w toku, linka sztukmistrza między słupami (po południu), futerał grajka, plakaty i holo-afisze, ślady nocą; leżaki i projektor zastąpione modelami;
- holo-wystawa wieczorem (obraz nad placem, do G-079 nie nad wirydarzem);
- animacje zamiast póz zastępczych, widok FPP bohaterki na leżaku i drobiazgi z weryfikacji 2b2 (rozglądanie i wstawanie w rozmowie, `sit` po śmierci, przycisk „Wstań”).
- obraz filmu na fasadzie (uwaga z weryfikacji 3a): pada na pas podświetlonych witryn, więc addytywny obraz robi się prawie biały i czyta się jak jasne okno, a nie film; do rozwiązania w 3b (inne miejsce albo wysokość obrazu, mieszanie, które nie sumuje się z witryną).

## Skutki

- Złoty hash podłogi testowej bez zmian (mały świat bez CK); nowy test programu jak w ADR-0040 (sloty z zegara, deterministycznie).
- Budżet rysowania na Krakowskim rośnie o detal sceny: bramką są wywołania rysowania i aktywne siatki (ADR-0046).
- Nowe czynności wymagają animacji; do ich zrobienia statyści grają pozy zastępcze.
