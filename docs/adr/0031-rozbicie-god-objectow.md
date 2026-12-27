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
- Od #2013 test `tools/code-health/test/god-measures.test.ts` pilnuje też pól klas (20), pól interfejsów (25), linii kodu modułu (120) i importów (40). Baza `god-measures-baseline.json` tylko spada.
- `main.tsx` ma 164 linie kodu modułu zamiast 323.
- Paczka okien i HUD (#2017) jest scalona, więc H1 może ruszyć. `hud-parts-load.test.ts` z tej paczki sprawdza już pola `Wave1Hud` i `Wave2Hud`.

### 2. Kandydaci H1–H15

| Nr | Miejsce | Zakres | Rozmiar | Zależy od | Stan |
|---|---|---|---|---|---|
| H1 | reset po wczytaniu: `session-flow.ts`, `hud-sync.ts`, `babylon-renderer.ts`, `screen-fx.ts` | jedna lista części sesji i czyszczenia sceny | 8 PR-ów (niżej) | nic | decyzja 22.12 „Ruszaj całość”, następny |
| H2 | flagi domeny jako baza w napisach: 31 plików pisze, 55 czyta | A: rejestr rodzin z kodekiem, bez zmiany formatu; B: typowane rekordy z migracją, policja pierwsza | A: M, B: L | osobny ADR | bez decyzji |
| H3 | obrażenia zadawane osobno w każdym systemie | `sim/src/world/deal-damage.ts` | M | nic | zrobione #2010; zostały G-1172, G-1964 i cztery rozstrzygnięcia z 22.12, po małym PR-ze |
| H4 | `police-call-system.ts`, 22 tematy | `police-dispatch.ts`, `police-unit-body.ts`, `police-stages.ts` | L | gałęzie policji | kolejność przyjęta; przed startem osobna rozmowa z użytkownikiem |
| H5 | `traffic-system.ts`, 499 z 500 linii | `traffic-yield.ts`, `traffic-spawn.ts`, `traffic-drive.ts`, `Ahead` jako wynik | M | ADR-0136 etap 1 | jak H4; przed pierwszeństwem z ADR-0133 |
| H6 | `babylon-renderer.ts`, 37 pól | lista `ScenePart`, `InteriorView` | M | H1 K4 i P2 | decyzja: po H1 |
| H7 | `world-map.ts`, `content/index.ts`, `room-detail.ts` | scena opisuje się sama (`PlaceScene`) | M | zgoda na hash | bez decyzji |
| H8 | `main.tsx` | pliki miasta, efekty, klawisze, parametry adresu | M | nic | zrobione #2005, #2011, #2014 |
| H9 | wskazany cel i rozmowa | a: `world/focus.ts`; b: zapisy z aplikacji komendą; c: typowany cel zamiast porównania z `TAKE_CAR_PROMPT` | S każdy | nic | a zrobione #2012; b zrobione 27.12: `wake-controller` i `session-loop` otwierają rozmowę publicznym `openTalk`, strażnik `focus-writers` obejmuje aplikację; c zostało |
| H10 | panele w 9 listach | `app/src/panels.ts` | S | nic | zrobione #2003 |
| H11 | `CharacterRig`, 68 pól i 26 map `WeakMap` | `RigState`, lista etapów pozy | L | H6 | bez decyzji |
| H12 | `screen-fx.ts`, 32 pola | `LookDirector`, `ActorCues`, `ScanView` | M | H1 P2 i P3 | bez decyzji |
| H13 | `vehicle-system.ts` | `car-boarding.ts`, `car-seat.ts` | M | H9c, zgoda na hash | zrobione 25.12 razem z ADR-0136 etapem 3, hashe bez zmian; G-1084, G-1887 osobno |
| H14 | `camera-rig.ts`, 40 pól | `ViewmodelRig` | M | H1 P2 | decyzja: po H1 |
| H15 | `factory.ts`, `EntitySnapshot` | 1: `entity-snapshot.ts` obok fabryki; 2: kodek na komponent | S, potem M | krok 2: osobna zgoda na zapis | bez decyzji |

Kolejność: H1, równolegle H9c i poprawki po H3, potem H5 i H4 po swoich gałęziach, dalej H6 i H14. Bez decyzji użytkownika czekają H2, H7, H11, H12, H13, H15.

**Plan H1**, każdy wiersz to jeden mały PR:

| Krok | Zakres | Rozmiar | Zależy od | Test, który dziś pada |
|---|---|---|---|---|
| K1 | Test kolejności resetu | S | nic | `app/test/session-order.test.ts`: zamiana dwóch kroków w `replaceSimulation` ma dać czerwony |
| K2 | `SESSION_PARTS` w `app/src/session-parts.ts`: 29 kluczy `Controllers`, fazy „opuść” i „zacznij” | M | K1 | kontroler bez wpisu nie przechodzi typecheck |
| P1 | Nowa gra bez starego telefonu, nieudane wczytanie nie rusza starej gry, z ładowania zawsze jest wyjście | M | K2 | G-1987, G-1988, G-1991, G-1992 |
| P3 | Rodzaj `heat` w `EffectDescriptor` | S | K2 | G-1520 |
| P4 | Numer gry i startu; spóźnione odczyty, bilet i autozapis odpadają | M | K2 | G-1990, G-1993, G-1994 |
| K4 | Silnik: tabela `AFTER_CLEAR`, `renderer-clear-state.test.ts` dla każdego pola | M | nic | pole bez wpisu w tabeli pada |
| P2 | `CameraRig.clear()` | M | K4 | G-1963, G-1948, G-1999 |
| K3 | Test całości: stary ślad w każdej części, po wczytaniu ani jednego | M | K2, K4, na końcu | nowa część bez wpisu pada |

Tor aplikacji (K1, K2, P1, P3, P4) i tor silnika (K4, P2) mogą iść równolegle. K3 zamyka oba. Poza H1 zostają G-1108, G-1995, G-1989, G-1882, G-1997, G-1996, G-1998, G-1880.

### 3. Wartości
Progi: plik 500 linii, funkcja 120, klasa 20 metod (`eslint`, `god-objects.test.ts`); pola klasy 20, interfejsu 25, kod modułu 120, importy 40 (`god-measures.test.ts`). Stan bazy: `Entity` 78, `CharacterRig` 68, `SettingsVm` 47, `CameraRig` 40, `BabylonRenderer` 37, `ScreenFx` 32, `Controllers` 29, importy `systems/index.ts` 51 i `world-map.ts` 46. `Entity` zostaje na liście tylko po to, żeby nie rosło bez zauważenia.

### 4. Test przyjęcia
- Każdy podział: najpierw test zachowania na starym kodzie, potem ten sam test na nowym, bez zmiany oczekiwań.
- Hash na podłodze testowej (ziarno 1234, `determinism.test.ts`) i aut (ziarno 3, `determinism-cars.test.ts`) bez zmian, migawka NPR bez różnic.
- Baza `god-measures` spada w pliku, którego dotyczy PR (`CameraRig` po H1 P2 nadal najwyżej 40).

### 5. Przypadki brzegowe
H1 sprawdza wczytanie w połowie: rozmowy, jazdy metrem, kryjówki, osłony, celowania, okna czekania i ekranu śmierci. Po wczytaniu skrzynka telefonu jest pusta, a podpowiedzi samouczka zostają odhaczone (decyzja 22.12 „Bez zmian”).

### 6. Zapis i złoty hash
H1, H6, H9b, H12, H14: bez zmian; różnica hasha w H1 oznacza błąd. H4, H5, H7, H9c, H13 dotykają `sim`, mają zachować hash, a gdy drgnie, PR wraca do użytkownika. Schemat zapisu zmieniają H2 B i H15 krok 2 (osobna zgoda). Nową migawkę NPR przewiduje tylko H1 P2.

### 7. Czego nie wiadomo
- Kolejność i zgoda na H2, H7, H11, H12, H13, H15: użytkownik, po zamknięciu H1. Rekomendacja: H15 krok 1 od razu po H1 (mały, bez zmiany formatu), reszta po H5.
- Czy H4 da się zrobić bez zmiany hasha: pomiar na gałęzi przed rozmową o H4.
