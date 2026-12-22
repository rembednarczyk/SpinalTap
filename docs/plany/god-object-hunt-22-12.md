# God object i god hook hunt per obszar gry

Kod: `22a34287479a554ed4711ed78d48935c3683c06f` (origin/main), 1540 plików TS/TSX, 292 klasy, 835 funkcji powyżej progu pomiaru. Historia: 30 dni, 1808 commitów. Skrypty: `pomiary/`. Repozytorium bez zmian, bez testów i bez przeglądarki.

## 1. Podsumowanie

1. Znalazłem 15 kandydatów po próbie obalenia; god hooka w React nie ma (największy komponent `Hud` 19 hooków, wszystkie selektory wąskie).
2. Zapadka z ADR-0031 działa na rozmiar, a odpowiedzialności przeniosły się tam, gdzie nie mierzy: do pól klas (`CameraRig` 40, `BabylonRenderer` 37, `ScreenFx` 32), do pól interfejsów (`Entity` 78, `CharacterRig` 68), do kodu na poziomie modułu (`main.tsx` 323 linie) i do ciągów znaków (`domain.flags`).
3. 13 klas stoi dokładnie na limicie 20 metod, a `traffic-system.ts` ma 499 z 500 linii; kolejna reguła ruchu wymusza nowy plik satelitarny.
4. Najdroższy wzorzec to ręczne listy resetu po wczytaniu gry: 11 powiązanych wpisów G-…, z tego 10 otwartych.
5. Drugi to `domain.flags` jako baza danych w napisach: 31 plików pisze, 55 czyta, kilkanaście ręcznych parserów.
6. Trzeci to zadawanie obrażeń skopiowane w 9 miejscach, z niezgodnymi kopiami (otwarte G-1172 i drugi, niezgłoszony przypadek w potrąceniu).
7. 23 z 43 commitów w `main.tsx` zmieniały tylko jedną linię z listą plików `.glb` (głównie 22 i 23.11): to najtańsza poprawka w raporcie.
8. Zacząć od czterech prac, które nie dotykają otwartych gałęzi: lista assetów z `main.tsx`, rejestr paneli, `dealDamage`, właściciel fokusu rozmowy.
9. Podziały `traffic-system`, resetów i renderera czekają na scalenie `feat/adr0133-p2b2`, `fix/g1875-stan-po-wczytaniu` i PR #1991.

## 2. Kandydaci od najpoważniejszego

Praca: mały = 1 PR, średni = 2 do 3 PR-y, duży = więcej.

| ID | Obszar | Miejsce | Liczby | Łączy | Konkretny koszt | Propozycja | Praca | Ryzyko | Właściciel |
|---|---|---|---|---|---|---|---|---|---|
| H1 | sesja, render | `app/src/session-flow.ts:140` (`replaceSimulation`), `app/src/controllers/hud-sync.ts:127`, `engine/src/renderer/babylon-renderer.ts:533`, `engine/src/renderer/screen-fx.ts:495` | 4 ręczne listy resetu w 2 pakietach; ok. 60 wpisów „po wczytaniu” w rejestrach | sprzątanie po każdym podsystemie znane z zewnątrz; stan zbudowany ze zdarzeń nie jest odtwarzany | otwarte w rejestrze: G-1875 (S2), G-1118, G-1877, G-1898, G-1951 (S3), G-1520, G-1882, G-1883, G-1948, G-1955 (S4); zamknięte G-1515 | `SessionPart.reset(sim)` i `ScenePart.clear()` w jednym rejestrze; test: część po resecie równa świeżej | średni | NPR | Infra, Rendering |
| H2 | misje, policja, AI, auta | `core/src/state/flags.ts:1`, `sim/src/world/domain-ops.ts:40` | 31 plików pisze, 55 czyta (140 odczytów), ok. 45 rodzin flag, 14+ parserów | trwałe fakty fabuły oraz bieżący stan maszyn: `police-block.ts:46` (`id@route@s`), `police-pit.ts:67`, `police-chase.ts:45`, `scout-drones.ts:48` (`rank@since/hits`), `ganger-tokens.ts:58`, `break-in.ts:81`, `contract-plan.ts:25` | G-978 (indeks auta we fladze opróżnia cudze stanowisko), G-923; stan radiowozu rozdarty między `session.police.units` a flagi, które `release()` zdejmuje ręcznie; walidator zapisu nie widzi treści | krok A: rejestr rodzin flag z kodekiem (`encode`, `parse`, `validate`), format bez zmian; krok B: typowane rekordy z migracją, policja pierwsza | duży (A średni) | zapis, złoty hash (krok B) | Core Domain, Simulation |
| H3 | walka | `combat-system.ts:226`, `melee-system.ts:145`, `deflect.ts:55`, `vehicle/strike.ts:176`, `sabotage-loud.ts:151`, `scanner-system.ts:273`, `takedown-system.ts:182`, `carry-system.ts:81`, `movement-system.ts:339` | 9 kopii; `lastHitBy` i `lastHitCause` pisze po 9 plików, `lastHitStyle` 7 | zdrowie, sprawca, styl, alarm celu, przemoc, zdarzenie `DamageDealt` | otwarte G-1172 (wybuch bez sprawcy zostawia `lastHitBy`); w `strike.ts` ta sama luka plus nieczyszczony `lastHitStyle` (opis w sekcji 3, obszar 1); od tych pól zależą morderstwo, XP, reputacja i styl w `death-system.ts:165` | `dealDamage(ctx, cel, {amount, source, style, cause, zone, at, dir})` z obowiązkowym `source: Entity \| null` | średni | złoty hash | Simulation |
| H4 | policja | `sim/src/systems/police-call-system.ts` | 300 linii, 36 zależności, 25 commitów, 22 tematy | dyspozytornia, ciało radiowozu, maszyna etapów na napisach ze strażnikiem `left=-1`, jazda, pościg, blokada, PIT, syrena | G-1211, G-1295, G-1436, G-1453, G-1659, G-1892 (stan jednostki po wczytaniu i przy drzwiach); G-1873 (S1) dotyczy tej samej jednostki, ale poprawka leży w `police-lanes.ts`; pola jednostki piszą też `police-block`, `police-pit`, `police-pit-approach`, `police-pursuit` | `police-dispatch.ts`, `police-unit-body.ts` (wejście i zejście z planszy), `police-stages.ts` (tabela etapów), system jako kolejność kroków | duży | złoty hash, zapis | Simulation |
| H5 | ruch uliczny | `sim/src/systems/traffic-system.ts` | 499/500 linii, 30 commitów, 36 tematów (najwięcej w grze), 8 satelitów `traffic-*.ts` | pierwszeństwo i patrzenie w przód, pojawianie i znikanie aut, zegar ruchu, prowadzenie, wypychanie, słuch strzałów | G-1008, G-1849, G-1850, G-1880; kolejne wpisy o ruchu (m.in. G-999, 1578, 1597, 1640, 1647) mają źródło głównie w trasach i mapie, ale też kończyły się regułami tutaj; satelity dzielą zmienny parametr wyjściowy `Ahead` | `traffic-yield.ts`, `traffic-spawn.ts`, `traffic-drive.ts`; `Ahead` jako wynik funkcji | średni | złoty hash | Simulation |
| H6 | render | `engine/src/renderer/babylon-renderer.ts` | 59 zależności (najwięcej w grze), 37 pól, konstruktor 120/120, `frame()` ok. 65 linii, 38 commitów, 16 tematów | fasada portu oraz logika pojedynczych miejsc: W-3, Alchemia, kapsuła, ck-stage, perony, hologram (497–525, 389–403) | każde wnętrze to pole, konstrukcja, aktualizacja i gałąź „w środku”; G-1875; konstruktor nie przyjmie kolejnej linii | lista `ScenePart {update, clear, setDaylight, setReduceFlashes}` i rejestr `InteriorView` | średni | NPR | Rendering |
| H7 | miasto | `sim/src/content/world-map.ts`, `sim/src/content/index.ts`, `core/src/world/room-detail.ts` | `world-map.ts` 56 zależności, 49 commitów, 17 tematów; `index.ts` 30 commitów; `room-detail.ts` 35 | granice chunków oraz ręczna lista każdej sceny w 4 miejscach pliku: import, `STREET_SCENES` (173), `SCENE_CARDS` (185), `streetOf` (279) | sceny #966, #975, #980 dopisują po linii w tych samych 5 plikach (`world-map`, `index`, `room-detail`, `main.tsx`, `preview-main.ts`): stałe miejsce konfliktów | scena opisuje się sama (`PlaceScene {name, site, solids, furniture, scenery}`); `world-map.ts` iteruje jedną listę | średni | złoty hash (kolejność propsów i id) | Simulation |
| H8 | aplikacja | `app/src/main.tsx` | 323 linie na poziomie modułu, 50 zależności, 7 zmiennych `let`, 43 commity, 15 tematów | parametry URL, konfiguracja, pętla klatki, klawisze, tryb referencyjny, debug (366–391), 7 subskrypcji efektów gry (395–405) | 23 z 43 commitów to wyłącznie linia 94 z listą `.glb` (większość z 22 i 23.11, gdy szły karty scen), powtórzoną w `lublin-preview/preview-main.ts:116`; G-1520 siedzi w linii 400; niczego stąd nie da się przetestować bez startu gry | `city-prop-files.ts`, `presenters/gameplay-fx.ts`, `hotkeys.ts`, `reference-mode.ts`, `boot-params.ts`, `debug-wiring.ts` | mały na krok | NPR przy trybie referencyjnym | Infra |
| H9 | interakcje, sesja | `interaction-system.ts:59` i 9 dalszych plików; `sim/src/world/context.ts:12` | `focusId` i `focusPrompt` pisze 9 plików, `dialogueActive` 8, `talkingTo` 4; `SessionState` 27 pól, 25 plików pisze | wykrycie celu, podpowiedź, rozmowa; `vehicle-system.ts:358` rozpoznaje zamiar po treści podpowiedzi (`TAKE_CAR_PROMPT`) i szuka celu drugi raz | G-1092, G-1083; aplikacja pisze te pola sama (`wake-controller.ts:59`, `session-loop.ts:116` bez czyszczenia fokusu) | `focus.ts`: `setFocus`, `clearFocus`, `openTalk`, `endTalk`; cel typowany (rodzaj i id); potem tabela obsługi rodzajów | mały, potem średni | złoty hash niski | Simulation |
| H10 | UI, sesja | `app/src/session-screen.ts:22,32,67`; `app/src/controllers/compose.ts:185,195,208,216,231,242` | 9 ręcznych list po 3 do 10 paneli | kto ma sterowanie, czy płynie czas, czy wolno zapisać, co zamknąć | otwarte G-1877: `closePanels` pomija `endScreen`; nowy panel wymaga przejrzenia 9 list | rejestr paneli z cechami `blocksControl`, `stopsTime`, `blocksSave`, `closesOnLoad` | mały | brak | Infra |
| H11 | postacie | `engine/src/renderer/character-rig.ts`, `character-views.ts:334` | `CharacterRig` 68 pól (47 zapisywalnych), 21 plików pisze, 56 używa; do tego 26 map `WeakMap<CharacterRig, …>`; `Transform` 27 pól, 23 opcjonalne | szkielet, broń, walka wręcz, śmierć, osłona, drabina, etapy pozy | ok. 15 kroków pozy, których kolejność jest regułą tylko w komentarzach; stan w mapach modułów nie ma wspólnego resetu; G-1169, G-1324, G-1593, G-1594 | szkielet tylko do odczytu, `RigState` z częściami, lista etapów pozy z nazwami | duży | NPR | Rendering |
| H12 | render | `engine/src/renderer/screen-fx.ts` | 20 metod, 32 pola, 41 zależności | efekty ekranu, paleta i światło miasta, animacje aktorów, podświetlenie skanera, deszcz i para | G-1898, G-1520 | `LookDirector`, `ActorCues`, `ScanView` | średni | NPR | Rendering |
| H13 | jazda | `sim/src/systems/vehicle-system.ts` | `run` 108 linii, fabryka 118/120, 39 zależności, 25 commitów, 17 tematów | wsiadanie, wysiadanie, kradzież, drzwi, fotel i wzrok, klakson, zderzenia, skutki prawne | G-1084, G-1887; stan domknięcia (`look`, `seatTime`, `hornTime`, `hornHeld`) poza zapisem | `car-boarding.ts`, `car-seat.ts`; w systemie zostaje pętla aut | średni | złoty hash | Simulation |
| H14 | kamera | `engine/src/camera/camera-rig.ts` | 40 pól (najwięcej w grze), 25 zmiennych, 20 metod, `update()` ok. 110 linii | ustawienie kamery w 4 trybach oraz broń w widoku: poza, przeładowanie, cios, ręce | G-1948; zmiana broni i zmiana kamery to ten sam plik i ta sama funkcja | `ViewmodelRig` osobno od położenia i kąta kamery | średni | NPR | Physics & Controller |
| H15 | zapis | `sim/src/world/factory.ts:429,471`, `stance-snapshot.ts`, `core/src/save/save-snapshot.ts`, `persistence/src/validate-entities.ts` | `EntitySnapshot` 25 pól, schemat zapisu w wersji 69, migracje 17 commitów | tworzenie encji oraz zapis i odtwarzanie wszystkich systemów w jednym pliku | nowe pole trzeba dopisać w 4 do 5 miejscach, pominięcie widać dopiero po wczytaniu: G-1169, G-1370, G-1497, G-1500 | krok 1: `entity-snapshot.ts` obok fabryki; krok 2: kodek na komponent (`save`, `load`) w rejestrze | mały, potem średni | zapis | Simulation, Persistence |

## 3. Obszary

### 1. Walka i broń
Mierzone: `combat-system` 254 linie i 34 zależności, `melee-system`, `deflect`, `death-system`, `weapon-system`. Kandydat **H3**.
- Ślad w kodzie, nie odtworzone sondą i nie znalezione w rejestrze (szukane po nazwach pól): `blow` i `kill` w `vehicle/strike.ts:176-204` ustawiają `lastHitBy` tylko, gdy za kierownicą jest graczka, a `lastHitStyle` nie zmieniają nigdy. Skutki w `death-system.ts:165-188`: cel trafiony wcześniej przez Seki i zabity przez cudze auto liczy się jako jej zabójstwo; cel postrzelony, a potem przejechany przez nią, liczy się do stylu broni.
- W porządku: `combat-system` (duży, ale jeden temat: strzał od lufy do skutku), `death-system` (świadome miejsce skutków śmierci).

### 2. AI i skradanie
Mierzone: `ganger-ai-system`, `civilian-ai-system` (493 linie), `ganger-perception`, `GangerAi` (21 pól, 21 plików pisze). Kandydatów brak.
- `GangerAgent` i `CivilianAgent`: krótkie metody drzewa zachowań, chód, walka i postrzeganie wydzielone. Duże, ale w porządku. W pliku cywilów geometria ucieczki (112–191) mogłaby stać osobno.
- Drobne: `ai.alerted` ustawia 12 miejsc, większość to zadane obrażenia, więc załatwi to H3. Uspokojenie jest w 3 wersjach: `chunk-unload.ts:86` zeruje 5 pól, `takedown-system.ts:163` 6 pól i wysyła zdarzenie, `bodies.ts:133` tylko 2. Wystarczy jedna funkcja `calmAi`.

### 3. Policja i przestępstwa
Kandydat **H4**, przyczyna części kosztów w **H2**.
- `crime-system` (273 linie, 36 zależności) broni się: `run` to czytelna kolejność kroków, zgłoszenia są w `crime-report.ts`, 12 commitów na 4 tematy. Posiłki (275–323) można wydzielić przy okazji.

### 4. Jazda i ruch uliczny
Kandydaci **H5** i **H13**. W porządku mimo rozmiaru: `body-ground`, `righting`, `strike-track` (po jednym algorytmie), `CarState` (26 pól fizyki jednego auta).

### 5. Ruch postaci
Mierzone: `movement-system` (555 linii pliku), `player-control-system` (232), drabiny, przewrót, unik, winda. Kandydatów brak.
- Ruch: jedna odpowiedzialność (kolizje i grunt), funkcje krótkie. Sterowanie: `run` 40 linii, akcje w osobnych plikach. Duże, ale w porządku.
- Uwaga: pole `fall` pisze 8 plików, a `velocity` 33. To wynik ECS i ustalonej kolejności systemów (ADR-0002).
- Drobne: `playerStatsOf` z pamięcią modułu w `player-control-system.ts:44` jest używane w całym `sim`; lepsze miejsce to `world/player-stats.ts`.
- Pływania jako osobnego systemu nie znalazłem.

### 6. Hacking i wszczepy
`scanner-system` (342 linie, 26 zależności, 5 commitów, 3 tematy): skan, wgrywanie i efekty hacków w krótkich funkcjach. Jeden temat, mało zmian. Duże, ale w porządku; zwarcie wejdzie do H3. `HackController` (89 linii) w porządku. Wszczepy: tylko pomiar i pobieżny odczyt.

### 7. Misje, kontrakty, dialog, fabuła
`contract-system` (115 linii) to dyspozytor po rodzaju, `DialogueController` (180) ma jeden temat. Oba w porządku. Koszt siedzi w **H2** i **H9**. `narrative/content.ts` (42 importy) to lista treści, w porządku.

### 8. Ekwipunek, sklep, łup, rozwój
Kandydatów brak. `trade-tabs.tsx` (369 linii) to kilka małych komponentów z wąskimi selektorami, `ShopController` jest cienki, `loot-system` krótki. `core/items/catalog.ts` to dane.
- Drobne: `lootSystem.placeStashes` i `placeChest` powtarzają 8 linii.

### 9. Miasto, mapa, GPS, metro
Kandydat **H7**. W porządku: `MetroController` (238 linii, jeden przebieg podróży), `createGpsTracker` (10 zmiennych domknięcia, jeden automat wyszukiwania, własny `reset`), `MapCity` (20 metod, 23 pola, praca oddana do `CellBuilder`, `MapCells`, `MapFurniture`), `WorldStreamer`, `StreamCatalog`, `GroundField`, `MapTileRegistry`.

### 10. Render, NPR, pogoda, efekty
Kandydaci **H6** i **H12**. W porządku: `ToonMaterials`, `toon-shader`, `far-city`, `city-kit-data` (dane), `cell-builder` (37 zależności, jeden cel).

### 11. Postacie i animacje
Kandydat **H11**. `RenderSync.sync` (`sim/src/presentation/render-sync.ts:114`, ok. 90 linii, 20 commitów) składa `Transform` z ok. 20 warunków; to mapowanie, ale każda nowa poza zmienia `Transform`, `RenderSync`, `CharacterRig` i `character-views`. `CharacterModels` i `CharacterViews` jako klasy w porządku.

### 12. Kamera, wejście, audio
Kandydat **H14**. `BrowserInput` (27 pól, 20 metod) łączy zdarzenia DOM, blokadę kursora i pada, ale przeliczenia oddaje do `mapKeyboardMouse`, `mapGamepad`, `VirtualPad`, `InputLatches`, `AimAssist`. Broni się; przy następnej zmianie wydzielić `PointerLock` (4 pola, 3 metody). `SynthAudio` to fasada, w porządku.

### 13. UI, HUD i ich hooki
God hooka brak. Hooki na komponent: `Hud` 19 (16 `useUi`), `CityMapPanel` 17, `CharacterScreen` 16, `Minimap` 14, `Crosshair` 14. Żaden nie zwraca całego obiektu ani nie skupia intencji wielu obszarów; `useUi` zwracającego cały stan albo nowy obiekt nie ma (grep). `ui-store` to suma 17 nazwanych części. `HudSync` (215 linii, 33 zależności) to mapowanie, bronią go `HudPart` i kontrolery; jego lista resetu należy do H1. Kandydat **H10** dotyczy logiki paneli poza React.

### 14. Sesja, zapis, wczytanie, rdzeń aplikacji
Kandydaci **H1**, **H8**, **H10**, **H15**. W porządku: `Simulation` i `Entity` (rozstrzygnięte w ADR-0031), `GameSession`, `systems/index.ts`, `compose.ts` jako miejsce składania (poza listami paneli), `SaveController`, `DomainState`.
- `Entity` urosło z 41 komponentów (ADR-0031) do 78 pól. Dalej worek ECS, ale trzeba mu zapadki.
- `createDebugApi`: 120/120 linii, 10 parametrów pozycyjnych i 7 pól dopinanych później w `main.tsx`. Tylko debug, więc nisko; parametry zamienić na obiekt przy H8.

### Narzędzia (tools/)
Duże pliki to generatory i dane importu OSM (`corrections.ts` 697 linii, `props-gen.ts` 688, `generate.ts` 523) oraz skrypty Blendera. Wyróżnia się `glitch-scan/test/glitch-scan.test.ts`: 3436 linii i 53 commity w 30 dni, bo każda reguła i poprawka mapy dopisuje się do jednego pliku. Podział na plik per rodzina reguł zmniejszy konflikty. Oceniałem tu tylko rozmiary i historię.

## 4. Kolejność podziału

Każdy punkt listy to osobny PR bez zmiany zachowania. Poprawki błędów (G-1172, G-1520, G-1877) idą osobno, po podziale.

1. **H8, lista assetów i efekty (można od razu).** (a) `city-prop-files.ts` wspólny dla `main.tsx` i `preview-main.ts`; (b) subskrypcje 395–405 do `presenters/gameplay-fx.ts` z testem; (c) `hotkeys.ts`; (d) tryb referencyjny i debug.
2. **H10, rejestr paneli (można od razu).** (a) test spisujący obecne 9 list jako tabelę panel × cecha; (b) rejestr i zamiana list po jednej; (c) osobno G-1877.
3. **H3, `dealDamage` (można od razu).** (a) funkcja i strzał, cios, odbicie; (b) hack, obalenie, upadek, noszenie; (c) potrącenie i wybuch z zachowaniem dzisiejszych różnic; (d) osobno poprawka G-1172 i potrącenia. Złoty hash w (a) do (c) bez zmian.
4. **H9, `focus.ts` (można od razu).** (a) cztery funkcje i zamiana zapisów w `sim`; (b) zapisy z aplikacji przez komendy; (c) typowany cel zamiast podpowiedzi. Potem H2 krok A, zaczynając od flag policji.
5. **H1, reset (po scaleniu `fix/g1875-stan-po-wczytaniu`).** (a) `SessionPart` w aplikacji; (b) `ScenePart.clear` w rendererze, wspólny pierwszy krok H6; (c) test „po resecie jak świeże”.

| Otwarta praca | Zderza się z | Sprawdzone na |
|---|---|---|
| `feat/adr0133-p2b2` | H5: gałąź zmienia ok. 70 linii `traffic-system.ts` oraz satelity | diff gałęzi |
| `fix/g1875-stan-po-wczytaniu` | H1, H6, H12: `hud-sync.ts`, `babylon-renderer.ts`, `screen-fx.ts`, `gameplay-fx.ts` | diff gałęzi |
| `fix/g1873-zapis-policja` | H4 słabo: gałąź zmienia `police-lanes.ts` i walidację, nie `police-call-system.ts`; dotyka też `save-controller.ts` | diff gałęzi |
| PR #1991 | H6: `babylon-renderer.ts`, `vehicle-views.ts`, `vehicle-fleet.ts` | lista plików z API |

## 5. Strażnik w `tools/code-health`

Dziś `src/classes.ts` liczy tylko metody klas (limit 20), a ESLint linie pliku i funkcji. Zapadka ze stanem początkowym, wartości tylko w dół:

| Miara | Próg | Baza początkowa |
|---|---|---|
| pola klasy | 20 | `CameraRig` 40, `BabylonRenderer` 37, `ScreenFx` 32, `BrowserInput` 27, `DroneViews`, `MapCity`, `Fleet`, `PreviewStage` po 23 |
| pola własne interfejsu | 25, bez `DomainEvents` i tabel danych | `Entity` 78, `CharacterRig` 68, `SettingsVm` 47, `DebugApi` 36, `Controllers` 28, `SessionState` 27, `Transform` 27, `CarState` 26 |
| linie instrukcji na poziomie modułu (bez deklaracji i danych) | 120 | `main.tsx` 323; resztę policzyć przy wdrożeniu |
| zależności pliku | 40 | `babylon-renderer` 59, `world-map` 56, `systems/index` 55, `main` 50, `alchemia/index` 46, `simulation` 46, `compose` 45, `narrative/content` 42, `room-detail-scenery` 41, `screen-fx` 41 |
| pliki zapisujące wskazane pole | baza | `lastHitBy` 9, `lastHitCause` 9, `lastHitStyle` 7, `focusId` 9, `focusPrompt` 9, `dialogueActive` 8, `talkingTo` 4 |
| `new WeakMap<CharacterRig` | baza | 26 |
| parsowanie flag (`startsWith`, `exec` na `flags`) poza rejestrem kodeków | baza | ok. 14, policzyć dokładnie przy H2 |
| parametry pozycyjne funkcji | 6 | `createDebugApi` 10; resztę policzyć przy wdrożeniu |

Próg pliku i funkcji liczy linie, więc 1000-znakowa lista w jednej linii (`main.tsx:94`) go omija. Wystarczy reguła `max-len` dla `main.tsx` albo zakaz literałów `.glb` poza plikiem listy.

## 6. Nieprzejrzane i niepewne

- Liczby pól, linii, zapisujących i commitów pochodzą ze skryptu AST i z `git log`. „Temat” to przybliżenie z zakresu i numeru w tytule commita. Zapis pola przez alias albo `Object.assign` może być niedoliczony.
- Powiązanie G-… z kandydatem wynika z opisu wpisu i miejsca w kodzie. Nie odtwarzałem żadnego glitcha. Statusy wpisów mogły się zmienić po tym commicie.
- Znalezisko o potrąceniu (obszar 1) to ślad w kodzie, bez sondy.
- Twierdzenia „bez zmiany hasha” i „bez zmiany NPR” to ocena, nie wynik testu.
- Przeczytane w całości: pliki kandydatów z tabeli oprócz `session-loop.ts`, `room-detail.ts`, `content/index.ts` i `validate-entities.ts` (fragmenty lub same liczby) oraz klipów w `renderer/clips/` (tylko `body-pose.ts`, początek).
- Tylko pomiar, bez pełnej lektury: `DroneViews`, `Fleet`, `PreviewStage`, `gps/route.ts`, `gps/walk-*.ts`, `quest-system`, `tessen-hunt-system`, `perk-system`, `ladder-system`, `elevator-system`, `synth-audio`, pogoda, większość komponentów `ui`, `narrative`, `persistence` poza listą plików, `tools`.
- Nie sprawdzałem gałęzi innych niż cztery z briefu.
