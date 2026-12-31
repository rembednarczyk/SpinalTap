# ADR-0031: Rozbicie god objectów przed falą 2

Status: Przyjęty, reguła stała. Pierwszy podział i zapadka metod zamknięte; od 22.12 trwa drugi, według kandydatów H1–H15 („Dane do budowy (22.12)”).

## Kontekst
Po fali 1 kod urósł do ok. 34 tys. linii (bez testów). Przed kolejnymi funkcjami sprawdziłem, które moduły skupiają za dużo odpowiedzialności. Metoda:
- rozmiary plików;
- liczba metod i pól w klasach;
- długość funkcji, ze skanu AST przez kompilator TypeScript;
- liczba subskrypcji szyny i zapisów do store'u;
- sposób, w jaki komponenty React korzystają ze store'u i intencji.

### Wyniki (od najpoważniejszego)

| Miejsce | Liczby | Problem |
|---|---|---|
| `app/src/game-session.ts`, `GameSession` | 76 metod, 31 pól, 685 linii klasy, 30 z 49 wywołań `patchUi` w app | Klasyczny god object. W jednej klasie siedzą pętla kroku i renderu, dialog, sklep, łup, menu postaci z podglądem 3D, ekwipunek, ustawienia i klawisze, telefon, skaner i breach, zapis, odczyt i odtworzenie stanu, podpowiedzi i synchronizacja HUD. Każda nowa funkcja dopisuje pole i metody tutaj. |
| `ui/src/intents.ts`, `UiIntents` | 41 metod w jednym interfejsie | God interface (łamie ISP). `useIntents()` zwraca cały obiekt, więc każdy komponent zależy od wszystkich 41 intencji. To jedyny „god hook” w kodzie. Selektor `useUi` jest wąski i poprawny. |
| `ui/src/store/ui-store.ts`, `UiState` | 75 pól w jednym płaskim typie | God store. Jeden store Zustand jest w porządku, ale płaski typ bez podziału na obszary nie mówi, kto co zapisuje. App zapisuje go z trzech miejsc. |
| `engine/src/renderer/babylon-renderer.ts`, `BabylonRenderer` | 33 metody, 42 pola, 690 linii | God object po stronie widoku: spawn propów i postaci, ubieranie modeli i loadouty, efekty, lasery, deszcz, city kit, dressing, paleta dystryktu, post-process zdarzeń, podświetlenie skanera i kamera. |
| `app/src/event-presenter.ts`, `bindEventPresenter` | jedna funkcja, 175 linii, 45 subskrypcji | God function: wszystkie zdarzenia domeny na UI, dźwięk i efekty w jednym ciele. |
| `engine/src/audio/synth-audio.ts`, `SynthAudio` | 33 metody, 29 pól, 983 linie pliku | Spójna dziedzina (dźwięk), ale jeden plik łączy syntezę głosów, ambient, muzykę warstwową i mikser. |
| `engine/src/renderer/characters.ts` | 1048 linii, `humanoid` 126, `animateRig` 100 linii | Budowa rigu, animacja i skinning w jednym pliku. |
| `ui/src/inventory/inventory-tab.tsx`, `InventoryTab` | 169 linii jednego komponentu | God component: siatka, przeciąganie, filtry i akcje. |
| `sim/src/simulation.ts`, `apply` | 110 linii, 12 gałęzi | Rozdzielnik komend jako jeden `switch`. Czytelny, ale rośnie z każdą komendą. Handlery przedmiotów i handlu są już osobno. |

### Co jest w porządku
- **`Entity` w sim** (41 opcjonalnych komponentów) to normalny worek komponentów ECS. Systemy biorą tylko swoje komponenty (`world.with(...)`), więc nie jest to god object.
- **`Simulation`** (19 metod) jest fasadą: logika siedzi w systemach z `createSystems()`.
- **Selektory w komponentach** są wąskie (po jednym polu), więc nie ma zbędnych przerysowań. `Hud` składa się z małych podkomponentów.
- **Granice pakietów** pilnuje depcheck i są czyste.

## Decyzja
Docelowy podział, w kolejności:

1. **Intencje UI (ui, kontrakt).**
   - `UiIntents` zostaje jako suma wąskich interfejsów: `SessionIntents` (nowa gra, pauza, wyjście, zapis i odczyt), `DialogueIntents`, `ShopIntents`, `LootIntents`, `CharacterIntents` (menu, podgląd, ekwipunek, mody), `SettingsIntents` (ustawienia i klawisze), `PhoneIntents`, `HackIntents` (skaner, quickhack, breach).
   - Komponenty biorą intencje przez wąskie hooki (`useDialogueIntents()` itd.).
   - `useIntents()` zostaje tylko dla kompozycji w `GameUi`.
2. **Stan UI (ui).** `UiState` dostaje nazwane, osobno typowane obszary: sesja i ekran, HUD gracza, walka, zlecenia, dialog, handel, łup, postać, mapa, telefon, hacking, ustawienia. Na razie to typy składowe i funkcje zapisu per obszar w jednym store, bez zmiany kształtu w czasie działania. Komponenty i testy działają dalej.
3. **`GameSession` (app)** zostaje kompozycją i pętlą (krok, render, ekran, `inControl`). Reszta przechodzi do kontrolerów, każdy implementuje swój interfejs intencji i ma własny stan:
   - `DialogueController`, `ShopController`, `LootController`;
   - `CharacterMenuController` (menu, podgląd, ekwipunek);
   - `SettingsController`, `PhoneController`, `HackController` (skaner, touch scan, breach);
   - `SaveController` (zapis, odczyt, snapshot, restore);
   - `HudSync`, czyli dzisiejsze `syncHud` i trackery.
   - Kontrolery dostają wąskie zależności (szyna, store, symulacja przez funkcję), a nie `GameSession`.
4. **Prezenter zdarzeń (app):** osobne prezentery per obszar (walka, handel, zlecenia i fabuła, łup, świat), rejestrowane z jednej listy. `Wave1Hud` też rozbity tak samo.
5. **`BabylonRenderer` (engine)** zostaje fasadą `RenderPort`. Wydzielone są:
   - `CharacterViews`: spawn i despawn postaci, modele, loadouty, śmierć;
   - `PropViews`: bloki, neony, lampy, łup, dekoracje;
   - `ScreenFx`: efekty, lasery, post-process zdarzeń, paleta, podświetlenie skanera;
   - `CityKitLoader` z oczekującymi skórkami.
6. **Pozostałe pliki z tabeli:**
   - `SynthAudio`: głosy, ambient, muzyka i mikser w osobnych modułach;
   - `characters.ts`: budowa rigu, animacja i skinning osobno;
   - `InventoryTab`: podkomponenty i własny hook przeciągania;
   - `Simulation.apply`: tabela handlerów komend, jeden handler na grupę komend, z tym samym porządkiem i deterministycznym wynikiem.
7. **Strażnik przed nawrotem.** ESLint `max-lines` (500 na plik źródłowy) i `max-lines-per-function` (120). Wyjątki dla plików z danymi treści (dystrykty, katalog przedmiotów, dane city kitu) są wypisane w konfiguracji z komentarzem. Reguła z liczbą metod klasy trafia do `CLAUDE.md`.

## Ograniczenia refaktoru
- Zachowanie się nie zmienia: te same testy przechodzą, złote hashe bez zmian, migawka NPR bez zmian, e2e zielone.
- Bez zmian w zapisie i w zdarzeniach domeny. Kontrakt `UiIntents` zmienia tylko kształt typów (suma wąskich interfejsów), metody i nazwy zostają.

## Konsekwencje
- Nowa funkcja z fali 2 (metro, radio, przebrania) dostaje własny kontroler, prezenter i obszar stanu, zamiast dopisywać się do `GameSession`, `UiIntents` i `BabylonRenderer`.
- Testy app mogą tworzyć pojedynczy kontroler bez całej sesji.

## Wynik
| Miejsce | Przed | Po |
|---|---|---|
| `GameSession` | 808 linii, 76 metod | 239 linii; kontrolery w `app/src/controllers/` (dialog, sklep, łup, menu postaci, ustawienia, telefon, hacking, zapis, `HudSync`, `HintSync`), każdy poniżej 190 linii |
| `UiIntents` | 41 metod w jednym interfejsie | suma 9 wąskich interfejsów (dodatkowo `ContractIntents`), wąskie hooki `use*Intents()`; żaden komponent nie wywołuje `useIntents()` |
| `UiState` | 75 pól płasko | 12 nazwanych obszarów, typy VM w `ui-vm.ts` |
| `bindEventPresenter` | 175 linii, 45 subskrypcji | 28 linii i lista prezenterów per obszar w `app/src/presenters/` |
| `Wave1Hud` | 386 linii | 115 linii, fasada nad częściami |
| `BabylonRenderer` | 798 linii, 33 metody | 249 linii; `CharacterViews`, `PropViews`, `ScreenFx`, `CityKitLoader` |
| `SynthAudio` | 983 linie | 219 linii; `cues`, `audio-graph`, `synth-voices`, `ambience`, `layered-music` |
| `characters.ts` | 1048 linii | reeksport; 7 plików, `animateRig` 16 linii |
| `InventoryTab` | 194 linie | 138 linii i hook `useInventorySelection` |
| `Simulation.apply` | 110 linii, `switch` | tabela handlerów z typem wymuszającym komplet, `simulation.ts` 175 linii |

Złote hashe, migawka NPR i zapis bez zmian. ESLint pilnuje limitów (`max-lines` 500, `max-lines-per-function` 120); wyjątek `max-lines` mają tabele treści dystryktów, katalog przedmiotów i dane city kitu.

## Zapadka klas (1.11)
Limit „ok. 20 metod na klasę” nie miał strażnika i dziewięć klas go przekroczyło. Od 1.11 pilnuje go test `tools/code-health/test/god-objects.test.ts`: liczy metody, akcesory i właściwości z funkcją (parser TypeScript), a klasy ponad 20 trzyma w `god-objects-baseline.json`. Baza tylko spada; nowa klasa ponad limit albo wzrost klasy z listy to czerwony test. Stan na wejściu: `BabylonRenderer` 42, `GameSession` 33, `MapCity` 33, `CharacterViews` 24, `ToonMaterials` 23, `StreetProps` 22, `GangerAgent` 22, `SynthAudio` 21, `WorldStreamer` 21. Podział każdej z nich to osobny PR bez zmiany zachowania (złote hashe, migawka NPR, budżety bez zmian).

Postęp (1.11, każdy podział osobnym PR-em, zachowanie potwierdzone sondą porównującą stary i nowy kod):

| Klasa | Przed | Po | PR | Części |
|---|---|---|---|---|
| `MapCity` | 33 | 19 | #140 | `MapEntries` (wpisy i zapytania), `MapCells`, `CellBuilder`, `streamCells`, `MapLook`, `map-city-stats` |
| `WorldStreamer` | 21 | 13 | #141 | `StreamCatalog`, `contract-templates`, `ActorSpawner`, `chunk-unload`, `presence-sync`, `dormant-restore` |
| `BabylonRenderer` | 42 | 17 | #146 | `MapCitySlot`, `WetAsphalt`, `RendererLoading`, `RendererStats`, typ `ScreenEffects` |
| `GameSession` | 33 | 14 | #157 | `SessionFlow`, `SessionLoop`, `SessionScreen`, `composeIntents`; zapis pod `session.saves`, debug pod `session.debug` |
| `CharacterViews` | 24 | 20 | #163 | `CharacterModels`, `CharacterKit`, `CharacterDeaths`, funkcja `disposeRig` |
| `ToonMaterials` | 23 | 19 | #171 | `createToonMaterial` (fabryka), `ToonPointLights`, `ToonSceneUniforms`, `ToonEnvironment` (sonda mokrego asfaltu); zrzut 67 materiałów identyczny bajt w bajt |
| `GangerAgent` | 22 | 14 | #177 | `GangerWalk` (pościg przez poziomy, obchodzenie, utknięcie), `ganger-fight` (`attack`, `faceTowards`) nad wąskim `GangerBinding`; agent to sam blackboard drzewa |
| `SynthAudio` | 21 | 18 | #180 | `AudioContextHost` (kontekst i wznowienie), `SoundscapeClock` (krok harmonogramu, poza słuchacza, kroki), `TickTimer`; `sampleBank` jako pole; ślad fałszywego kontekstu Web Audio (węzły, połączenia, automatyka, timer, getery) identyczny w 5 scenariuszach |
| `StreetProps` | 22 | 14 | #199 | `prop-block` (blok, budowa siatki bliskiej i dalekiej, psy), `PropPoles` (rekwizyty CC-BY, słupy, pies), `LampHalos` (aureole latarni), `prop-obstacles` (meble pod markizami); ślad NullEngine (siatki, kolejność i uniqueId, wierzchołki, włączenie, uniformy aureoli i materiału, przeszkody, statystyki) identyczny w 9 scenariuszach (high/medium/low × trzy chwile wczytania rekwizytów) |

Baza god objectów jest pusta: każda klasa mieści się w limicie 20.

## Dane do budowy (22.12)

Źródła: [polowanie na god objecty](../plany/god-object-hunt-22-12.md) i [plan H1](../plany/plan-h1-reset-22-12.md). Tabela trzyma stan i kolejność; szczegóły dowodów są w tamtych plikach.

### 1. Stan na main (352110a1)
- Podział z „Decyzji” i zapadka metod zrobione, baza metod pusta. ADR zostaje regułą, a nowe kandydatury idą tabelą niżej.
- Od #2013 test `tools/code-health/test/god-measures.test.ts` pilnuje też pól klas (20), pól interfejsów (25), linii kodu modułu (120) i importów (40). Baza `god-measures-baseline.json` tylko spada; wzrost z 29.12 (#2178) to dokładniejszy miernik, który liczy też pola typów bazowych, kod się nie zmienił.
- `main.tsx` ma 131 linii kodu modułu zamiast 323.
- Zrobione od 22.12: H3, H4, H5, H8, H9a, H9b, H10, H13 i pięć z ośmiu kroków H1.

### 2. Etapy: kandydaci H1–H15

| Etap | Miejsce | Zakres | Rozmiar | Zależy od | Stan |
|---|---|---|---|---|---|
| H1 K1, K2, P1, P3, P4 (zrobione 22.–23.12, #2021, #2025, #2049) | reset po wczytaniu, aplikacja | `SESSION_PARTS`, kolejność resetu, numer gry i startu | | | G-1987, G-1988, G-1520, G-1990–G-1994 |
| H1 K4 | reset po wczytaniu, silnik | tabela `AFTER_CLEAR`, `renderer-clear-state.test.ts` dla każdego pola | M | nic | następny; pole bez wpisu w tabeli ma dać czerwony |
| H1 P2 | `camera-rig.ts` | `CameraRig.clear()` | M | H1 K4 | G-1963, G-1948, G-1999 |
| H1 K3 | cała aplikacja | test całości: stary ślad w każdej części, po wczytaniu ani jednego | M | H1 K4 i P2 | nowa część bez wpisu ma dać czerwony |
| H2 | flagi domeny jako baza w napisach: 31 plików pisze, 55 czyta | A: rejestr rodzin z kodekiem, bez zmiany formatu; B: typowane rekordy z migracją, policja pierwsza | A: M, B: L | osobny ADR | zgoda 23.12, gdy blokuje pracę; B wymaga osobnej zgody na zapis |
| H3 (zrobione 22.–23.12, #2010, #2034) | obrażenia zadawane osobno w każdym systemie | `sim/src/world/deal-damage.ts` | M | | |
| H4 (zrobione 23.12, #2038) | `police-call-system.ts` | `police-dispatch.ts`, `police-unit-body.ts`, `police-stages.ts` | L | | |
| H5 (zrobione 23.12, #2044) | `traffic-system.ts` | `traffic-yield.ts`, `traffic-spawn.ts`, `traffic-drive.ts` | M | | |
| H6 | `babylon-renderer.ts`, 37 pól | lista `ScenePart`, `InteriorView` | M | H1 K4 i P2 | decyzja: po H1 |
| H7 | `world-map.ts`, `content/index.ts`, `room-detail.ts` | scena opisuje się sama (`PlaceScene`) | M | nic | zgoda 23.12; przed ADR-0099 W8 |
| H8 (zrobione, #2005, #2011, #2014) | `main.tsx` | pliki miasta, efekty, klawisze, parametry adresu | M | | |
| H9a, H9b (zrobione, #2012 i 27.12) | wskazany cel i rozmowa | `world/focus.ts`, zapisy z aplikacji komendą, strażnik `focus-writers` | S każdy | | |
| H9c | wskazany cel | typowany cel zamiast porównania z `TAKE_CAR_PROMPT` | S | nic | wolne |
| H10 (zrobione, #2003) | panele w 9 listach | `app/src/panels.ts` | S | | |
| H11 | `CharacterRig`, 70 pól i 26 map `WeakMap` | `RigState`, lista etapów pozy | L | H6 | zgoda 23.12; przed modelami z generatora |
| H12 | `screen-fx.ts`, 32 pola | `LookDirector`, `ActorCues`, `ScanView` | M | H1 P2 | zgoda 23.12, gdy blokuje pracę |
| H13 (zrobione 25.12, #2079) | `vehicle-system.ts` | `car-boarding.ts`, `car-seat.ts` | M | | G-1084, G-1887 osobno |
| H14 | `camera-rig.ts`, 40 pól | `ViewmodelRig` | M | H1 P2 | decyzja: po H1 |
| H15 | `factory.ts`, `EntitySnapshot` | 1: `entity-snapshot.ts` obok fabryki; 2: kodek na komponent | S, potem M | krok 2: osobna zgoda na zapis | krok 1: zgoda 23.12, gdy blokuje pracę |

Kolejność: H1 K4, P2, K3, równolegle H9c, dalej H6 i H14. H2, H7, H11, H12 i H15 dzielimy, gdy klasa blokuje zaplanowaną pracę (użytkownik 23.12, `docs/decyzje.md`, „Zgody na zmiany zachowania gry”, pkt 6: „Tak, gdy przeszkadzają”). Każdy krok H1 to jeden mały PR (`docs/plany/plan-h1-reset-22-12.md`).

Poza H1 zostają G-1108, G-1995, G-1882, G-1997, G-1996, G-1998, G-1880.

### 3. Wartości
Progi: plik 500 linii, funkcja 120, klasa 20 metod (`eslint`, `god-objects.test.ts`); pola klasy 20, interfejsu 25, kod modułu 120, importy 40 (`god-measures.test.ts`). Stan bazy: `Entity` 78, `CharacterRig` 70, `SettingsVm` 48, `CameraRig` 40, `BabylonRenderer` 37, `ScreenFx` 32, `Controllers` 29, importy `systems/index.ts` 51 i `world-map.ts` 46. `Entity` zostaje na liście tylko po to, żeby nie rosło bez zauważenia.

### 4. Test przyjęcia
- Każdy podział: najpierw test zachowania na starym kodzie, potem ten sam test na nowym, bez zmiany oczekiwań.
- Hash na podłodze testowej (ziarno 1234, `determinism.test.ts`) i aut (ziarno 3, `determinism-cars.test.ts`) bez zmian, migawka NPR bez różnic.
- Baza `god-measures` spada w pliku, którego dotyczy PR (`CameraRig` po H1 P2 nadal najwyżej 40).

### 5. Przypadki brzegowe
H1 sprawdza wczytanie w połowie: rozmowy, jazdy metrem, kryjówki, osłony, celowania, okna czekania i ekranu śmierci. Po wczytaniu skrzynka telefonu jest pusta, a podpowiedzi samouczka zostają odhaczone (decyzja 22.12 „Bez zmian”).

### 6. Zapis i złoty hash
H1, H6, H9b, H12, H14: bez zmian; różnica hasha w H1 oznacza błąd. H7 i H9c dotykają `sim`, mają zachować hash, a gdy drgnie, PR wraca do użytkownika. Schemat zapisu zmieniają H2 B i H15 krok 2 (osobna zgoda). Nową migawkę NPR przewiduje tylko H1 P2.

### 7. Czego nie wiadomo
- Zgoda na zmianę zapisu w H2 B i H15 krok 2: użytkownik, gdy przyjdzie ich kolej.
