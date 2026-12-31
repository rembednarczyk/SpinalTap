# ADR-0111: Plac przed Centrum Kultury: program artystów według pory dnia i drobne gesty gracza

Status: Przyjęty (29.11, decyzje użytkownika z 29.11 wieczorem). Etapy 1, 2 i 3a są w main (#1192, #1250, #1261, #1310, #1954), zostały 3b–3d, holo-wystawa (3e) i datek w zapisie (3f). Rozszerza ADR-0040 (rutyny, aktywności, miejsca aktywności), korzysta z ADR-0013 (dźwięk ze źródła), ADR-0056 (teksty) i `docs/zasady-lokacji.md`.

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
4. **Drobne gesty gracza.** Przy artyście w trakcie występu klawisz interakcji daje „Wrzuć parę złotych” (mała kwota, mała reputacja u mieszkańców, raz na występ, zapamiętane w zapisie: użytkownik, 23.12). Przy projektorze wieczorem „Kup bilet”: gracz siada na widowni. Teksty w `i18n/{en,pl}`, w `core` i `sim` tylko klucze. Bez nowych zadań. Zapis trzyma portfel, reputację i klucz występu z datkiem (3f).
5. **Detal i światło** według `zasady-lokacji.md`: scena, plakaty i holo-afisze, rusztowanie z muralem w toku, leżaki, projektor; ostre sztuczne światło sceny wieczorem; dźwięk ze źródła (grajek, projektor). Modele gry przed własnymi pudełkami, nowe skryptami Blendera z `tools/blender/`.
   **Stan 3.12 (etap 2b2, decyzje użytkownika 3.12):** kasą jest kinooperator, pierwszy przechodzień placu w programie kina, przy projektorze za ostatnim rzędem widowni; widzów kina jest przez to dwóch zamiast trzech, a czwarty leżak (`ck-cinema-4`) jest zarezerwowany dla gracza. „Kup bilet” idzie tą samą drogą co datek (interakcja `ticket` na przechodniu). Siedzenie to stan gracza w sesji (klucz seansu i miejsce, bez zapisu): gracz stoi w miejscu jak w aucie z czynnością `sit`, wstaje krokiem, skokiem albo klawiszem, koniec seansu go zwalnia, bilet jest ważny na cały seans. Wzorzec: smart object (The Sims) i stan gracza (State, „Game Programming Patterns”); różnica: stan to dane w sesji czytane przez systemy, jak fotel auta (ADR-0097), nie obiekt z metodami. Poza siedzenia bohaterki na leżaku, leżak, projektor i widok FPP to etap 3. Usiądnięcie zeruje postawę (sprint, kucanie, celowanie, gardę), bo sterowanie w siedzeniu jej nie odświeża (weryfikacja #1310). Drobiazgi z weryfikacji do etapu 3 albo rejestru: w rozmowie siedzenie nadal pozwala się rozglądać i wstać krokiem (`holdSeated` przed `playerHeld`); po śmierci na leżaku czynność `sit` zostaje do pierwszego ruchu; przycisk „Wstań” (jak „Wysiądź” z auta) znika po zamknięciu panelu z `prompt: null` i nie wraca, bo interakcja wysyła go tylko przy zmianie klucza (błąd sprzed tej zmiany, dotyczy też auta).
6. **Kolejność.** Etap 1: karta lokacji z przeglądem kuratora (dokumentacja). Etap 2: czynności, punkty sceny i program w sim z testami bez renderera (program z zegara, widzowie przy scenie, datek i bilet). Etap 3: animacje, detal, światło i dźwięk w engine. Każdy etap osobnym PR-em.

## Dane do budowy (22.12)

### Stan na main
- **Program:** `stageShow` i `stageStop` z miejscami i godzinami w `packages/sim/src/content/ck-stage.ts`. Wczytana gra odtwarza go z zegara.
- **Gesty:** datek 5 zł i 1 reputacji, bilet 10 zł (waluta to złote, użytkownik 22.12), gracz siada na wolnym leżaku.
- **Obraz (3a, #1954):** leżaki, projektor, snop, film 6,4 × 3,6 m na fasadzie i światło sceny w `packages/engine/src/renderer/ck-stage/`. Poprawki #1965 i #1971: leżaki i projektor stoją tylko w czasie seansu.
- **Brak:** dźwięku, podestu, rusztowania, liny i animacji. Film pada na jasne witryny i czyta się jak okno.

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| 3b | Sześć klipów ze źródła, nowe miejsce i mieszanie filmu, plansze z czynów gracza, drobiazgi siedzenia | M | nic (potrzebna część H1, `SESSION_PARTS`, jest w main, #2021) | `public/audio`, `audio-manifest.ts`, `ck-stage-{plan,view,lights}.ts`, `ck-stage-feed.ts`, nowy `packages/core/src/world/ck-reel.ts`, `i18n` |
| 3c | Najpierw kadr `ck-plac-tpp` w `npr-perf`; potem detal z Blendera: podest z ramą, rusztowanie z muralem, dwa słupy z liną, futerał, afisze, ślady nocą | M | ADR-0094 etap 4b-1 (figura i lina) | nowy `tools/blender/rooms/centrum_kultury.py`, `ck-stage/`, `e2e/npr-perf.spec.ts` |
| 3d | Animacje pięciu czynności zamiast póz i widok z leżaka z pierwszej osoby | M | 3c | `activity-poses.ts`, klipy ruchu, kamera |
| 3e | Holo-wystawa nad wirydarzem | S | G-079 (otwarty wirydarz w67884879, 615 m²) | `ck-stage/` |
| 3f | Datek raz na występ, zapamiętany w zapisie (G-1067): klucz występu, wyższa wersja zapisu z migracją; można połączyć z 3b | S | nic | `stage-tips.ts`, `context.ts`, `packages/persistence/src/migrations.ts` |

### Wartości
| Co | Wartość | Źródło |
|---|---|---|
| Klipy | grajek, żongler z oklaskami, próba tańca, projektor, puszka farby, szmer widowni | przyjęte 22.12 z przeglądu: sześć klipów |
| Słyszalność | do 25 m, pełna głośność do 4 m | 25 m przyjęte 22.12 z przeglądu, bez pomiaru; 4 m propozycja, bo to pierwszy rząd widzów |
| Długość i format | 20–40 s w pętli, mono, razem do 1,2 MB | propozycja: cały katalog audio ma dziś 2,2 MB |
| Licencja | CC0 albo CC-BY 4.0 z wpisem w README katalogu | zasada katalogu |
| Oklaski | raz, na koniec aktu, 4–6 s | propozycja bez pomiaru |
| Film | spód obrazu 3,6 m nad ziemią, wymiar bez zmian | propozycja bez pomiaru: nad pasem witryn; sprawdza ją test kontrastu |
| Plansze | 4–6 w seansie, 12 s każda | liczba: przyjęta 22.12 z przeglądu; czas: propozycja, tyle trwa przeczytanie dwóch linijek |
| Detal | do 25 tys. trójkątów na `high`, 8 tys. na `low`, najwyżej 2 nowe wywołania | propozycja, do sprawdzenia kadrem z 3c |
| Lina | między słupami 8 m od siebie, wysokość 2,6 m | propozycja bez pomiaru: poza zasięgiem ręki, sztukmistrz w kadrze |

**Plansze z ostatnich czynów** liczy czysta funkcja `ckReel(state, dzień)`. Źródła są już w zapisie (`DomainState`): spotkania w kolejności (`encounters.used`), wspomnienia (`character.memories`), wybory wątku (`story`), zadania (`quests`), liczba zamkniętych zleceń (`contracts.completed`) i przestępstwa z dzisiejszej tablicy (`streetCrimes.done`). Zapis nie pamięta, które zlecenie było ostatnie, więc plansza o zleceniach podaje ich liczbę, bez miejsca. Kolejność: przestępstwo z dziś, ostatnie spotkanie, ostatnie wspomnienie, zadanie, wybór, zlecenia. Brakujące miejsca wypełniają stałe plansze o mieście. Teksty to klucze i18n.

### Test przyjęcia
- **3b dźwięk:** źródło gra z miejsca swojego artysty tylko w jego akcie, w 25 m jest ciszej niż 5% pełnej głośności, a po akcie milknie do 1 s. Dziś pada, bo źródeł nie ma.
- **3b film:** kontrast jasnych i ciemnych pól obrazu na fasadzie co najmniej 3:1 na zrzucie o 21:00 (dziś pole obrazu jest prawie białe).
- **3b plansze:** nowa gra daje 4 stałe plansze; po spotkaniu na ulicy pojawia się plansza o nim; ten sam stan i dzień dają tę samą kolejność; plansza nie zdradza zakończeń, których gracz nie widział.
- **3b siedzenie:** rozmowa na leżaku nie obraca postaci, śmierć kończy siedzenie, „Wstań” wraca po rozmowie (trzy testy, dziś padają).
- **3c:** pierwszy commit dodaje kadr i zapisuje budżet sprzed detalu, drugi mieści się w +2 wywołaniach.
- **3f:** zapis i wczytanie w trakcie tego samego występu nie przywraca datku; stary zapis wczytuje się przez migrację. Dziś pada.
- **3d:** każda z pięciu czynności ma klip, stopy nie ślizgają się ponad 3 cm; z leżaka widać cały obraz filmu.

### Przypadki brzegowe
- **Wczytanie w czasie seansu:** gracz stoi obok leżaka, bilet przepada jak dziś, film i dźwięk wracają z zegara.
- **Czekanie i sen:** przeskok przez koniec aktu nie odtwarza oklasków.
- **Pauza i menu:** klipy milkną razem z głośnością efektów.
- **Pościg:** widzowie uciekają, dźwięk grajka urywa się bez oklasków.
- **Telefon:** najwyżej trzy źródła placu naraz, bez snopa kurzu; **pad i dotyk:** „Wstań” na tym samym przycisku co interakcja.

### Zapis i złoty hash
Bez zmian w 3b–3e: plansze czytają stan, który już jest w zapisie. Złoty hash podłogi testowej nie widzi placu. 3f podnosi `SAVE_SCHEMA_VERSION` i dodaje migrację.

### Czego nie wiadomo
- Które klipy da się znaleźć na czystej licencji: zwiad na początku 3b, brakujące trafiają na listę do nagrania.
- Gdzie jest główne wejście do budynku (OSM go nie ma): kurator, przed detalem 3c.

## Skutki

- Złoty hash podłogi testowej bez zmian (mały świat bez CK); nowy test programu jak w ADR-0040 (sloty z zegara, deterministycznie).
- Budżet rysowania na Krakowskim rośnie o detal sceny: bramką są wywołania rysowania i aktywne siatki (ADR-0046).
- Nowe czynności wymagają animacji; do ich zrobienia statyści grają pozy zastępcze.
