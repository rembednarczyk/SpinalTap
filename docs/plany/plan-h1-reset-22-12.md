# H1: jedno miejsce, które sprząta po starej grze

Status: przyjęty przez użytkownika 22.12 w całości (`docs/decyzje.md`). Odpowiedź na pytanie z sekcji 8: (a) bez zmian. Pliki sond i spisów, o których mowa niżej, zostały w katalogu roboczym sesji i nie ma ich w repozytorium.

Numery luk oznaczonych niżej jako nowe (etap planu w nawiasie, C to osobne zlecenie):
- G-1987 (P1): Nowa gra po śmierci zaczyna się z otwartym telefonem albo włamaniem z poprzedniej gry
- G-1988 (P1): Ekran ładowania bez żadnego przycisku, gdy wczytanie padnie z innego powodu niż brak kafla
- G-1989 (C): Błąd wczytania i importu zapisu z ekranu tytułowego bez komunikatu
- G-1990 (P4): Spóźniony odczyt slotu podmienia grę po wyjściu do tytułu albo po starcie nowej gry
- G-1991 (P1): Uszkodzony stan ink w zapisie: symulacja już podmieniona, narracja stara, komunikat o nieudanym wczytaniu
- G-1992 (P1): Wyjątek w Simulation.fromSnapshot zamyka panele starej gry, która zostaje na ekranie
- G-1993 (P4): Bilet metra kupiony przy braku kafli stacji trafia do gry wczytanej w międzyczasie
- G-1994 (P4): Komunikat „Autozapis” ze starej gry pojawia się w nowej
- G-1995 (C): Kolory skanera zostają na ekranie tytułowym po wyjściu z gry z włączonym skanerem
- G-1996 (C): Czerwona winieta i znacznik trafienia migają po każdym zamontowaniu HUD-u, także po menu postaci
- G-1997 (C): Toasty z pierwszej klatki po wczytaniu gasną pod ekranem ładowania
- G-1998 (C): Muzyka walki z poprzedniej gry gra do 7 s po wczytaniu
- G-1999 (P2): Raster postaci przed kamerą TPP nie wraca po wczytaniu w to samo miejsce

Podstawa: spisy i warianty z tego katalogu, sprawdzone w kodzie gałęzi `fix/g1951-okna-hud` (HEAD 2319b1a8). Ścieżki względem `packages/`; `app/`, `engine/`, `sim/`, `ui/` to ich katalogi `src/`, testy podane jako `app/test/`, `engine/test/`. Gry ani testów nie uruchamiano: skutki dla gracza to wnioski z kodu, chyba że podano numer G z sondą. „Nowe” znaczy: brak w rejestrze (grep).

## 1. Po co i co to daje graczowi

Po wczytaniu i po nowej grze część starej rozgrywki zostaje na ekranie albo w kamerze, a część wczytanej nie wraca. Gracz widzi ruch przeładowania z poprzedniej gry, pościg bez czerwonej poświaty albo nową grę z telefonem otwartym przy śmierci. H1 daje jedno miejsce podmiany gry w aplikacji i testy, które wskazują zapomniany stan. Samo przeniesienie kodu nic w grze nie zmienia; różnicę widać po poprawkach P1 do P4.

**Dwie gwarancje, każda łapie co innego:**

| Pytanie | Kto pilnuje | Czego nie łapie |
|---|---|---|
| Czy nowy kontroler ma odpowiedź „co robię, gdy gra się zmienia”? | kompilator, tabela `SESSION_PARTS` (K2), tylko aplikacja | nowego pola w starej klasie i sprzątania niepełnego |
| Czy po podmianie nic nie zostało i wszystko wróciło? | testy K3 (aplikacja) i K4 (silnik), z tabelami typowanymi na `UiState` i porty | stanu, którego nie widać w store, w portach, w obrazie ani po id widoku |

W silniku kompilator nie pilnuje niczego: widoki są polami prywatnymi `BabylonRenderer`, a `keyof` ich nie obejmuje. Za wykrycie odpowiada tam test.

## 2. Stan dziś

| Mechanizm | Gdzie | Czego nie zna |
|---|---|---|
| Lista ręczna `replaceSimulation` | app/session-flow.ts:140-153 | paneli, `scanning`, efektów całej klatki |
| Rejestr paneli `closesOnLoad` | app/panels.ts:31-44 | woła go wczytanie (session-flow.ts:111) i tytuł (95), nowa gra nie (62-72) |
| `HudPart.reset` przez `HudSync.reset` | app/controllers/hud-sync.ts:129-139 | stanu spoza 10 części HUD |
| `BabylonRenderer.clear` i `ScreenFx.clear` | engine/renderer/babylon-renderer.ts:533-546, screen-fx.ts:499-516 | kamery (`CameraRig` nie ma metody czyszczącej) |

**Kolejność, której nie wolno zgubić:** `wake.reset` czyta starą graczkę (app/controllers/wake-controller.ts:38-43), więc idzie przed podmianą. `clear()` gasi dopalacz (screen-fx.ts:513) i wagon (babylon-renderer.ts:534), więc `hud` i `metro` oddają je po nim z nowej domeny (hud-sync.ts:138, metro-controller.ts:164-165). `render(0)` jest ostatni (session-flow.ts:152).

**Co łapie trzy znane glitche.** Tabela nie wykryłaby żadnego z nich: klasa dronów nie miała metody czyszczącej, a `ScreenFx.clear` i `HackingHud.reset` istniały, tylko były niepełne. Robią to testy, które już są:

| Glitch | Cofnięta poprawka | Test, który ma paść |
|---|---|---|
| G-1875 drony | `drones.clear()`, babylon-renderer.ts:544 | engine/test/renderer-clear-state.test.ts:76 (szuka id po całym grafie, 58-73) |
| G-1898 dopalacz | gaszenie w screen-fx.ts:513-515; oddanie w hud-sync.ts:138 | tamże:175 (przypadek `overdrive`); app/test/overdrive-load-session.test.ts:32 |
| G-1951 RAM | `ram` w app/presenters/hacking-hud.ts:81 | app/test/ram-load-session.test.ts:25, 36; app/test/hud-parts-load.test.ts:163, 174 |

To wniosek z lektury; autorzy K3 i K4 potwierdzają go cofnięciem każdej poprawki.

**Luki, które zamyka H1:**

| Luka | Dowód | Rejestr | Etap |
|---|---|---|---|
| Śmierć z otwartym telefonem albo włamaniem, potem „od nowa”: panel zostaje i trzyma sterowanie do zamknięcia | session-flow.ts:62-72; panels.ts:41-42; session-screen.ts:38; ui/menus/death-screen.tsx:17 | nowe | P1 |
| Wyjątek przy wczytaniu. Kafle gotowe: stara gra zostaje z zamkniętymi panelami | session-flow.ts:111-112 | nowe | P1 |
| Wyjątek przy wczytaniu. Kafle dociągane: ekran ładowania bez żadnego przycisku, bo pokazuje je tylko lista kafli, a inny błąd daje listę pustą | app/controllers/loading-controller.ts:6, 107-109; ui/menus/loading-screen.tsx:35 | nowe | P1 |
| Stan ink wczytuje się po podmianie: wyjątek zostawia nową symulację ze starą narracją. Walidacja sprawdza tylko, że to napis | session-flow.ts:112-115; persistence/src/validate.ts:112; biblioteka rzuca (sonda/ink-load.mjs) | nowe | P1 |
| Odrzut, drgania, przeładowanie i przejście kamery ze starej gry | engine/camera/camera-rig.ts:79-85, 281; tytuł je zamraża (323-335) | G-1963 | P2 |
| Kąt widzenia skacze po wczytaniu z auta do auta | engine/camera/car-chase.ts:54; reset tylko poza fotelem (camera-rig.ts:399-400) | G-1948 | P2 |
| Figura gracza pełna zamiast rastra tuż przed kamerą TPP | engine/camera/body-fade.ts:58; engine/renderer/character-views.ts:302 | nowe, hipoteza | P2 |
| Poświata pościgu nie wraca | app/main.tsx:400 (na main: app/presenters/gameplay-fx.ts:18); engine/effects/gameplay-fx.ts:120-121 | G-1520 | P3 |
| Spóźnione wczytanie: po wyjściu do tytułu albo po „od nowa” odczyt slotu i tak podmienia grę | app/controllers/save-controller.ts:170-188; start-save-controller.ts:37-48; session-flow.ts:92-98 | nowe | P4 |
| Bilet metra kupiony w starej grze trafia do nowej | metro-controller.ts:114, 124; `reset` nie unieważnia obietnicy (156-168) | nowe | P4 |
| „Autozapis” starej gry ogłoszony w nowej | autosave-controller.ts:133-148 | nowe | P4 |

## 3. Rozwiązanie

```ts
// app/src/session-parts.ts (Infra)
export interface LeavesGame { leave(): void }                 // przed podmianą; drugie wywołanie nic nie robi
export interface TakesGame { reset(next: Simulation): void }  // po clear() renderera, z nową domeną
export type Keeps = { readonly keeps: "nothing" | "setting" | "frame"; readonly why: string };
export type SessionVerdict<T> =
  T extends LeavesGame | TakesGame ? "part" : T extends { closeSilently(): void } ? "panel" : Keeps;
export const SESSION_PARTS = { /* … */ } as const satisfies { readonly [K in keyof Controllers]: SessionVerdict<Controllers[K]> };
```

- **Podmiana:** `leave()` części, `renderSync.reset()`, nowa symulacja, `reset(next)` części, tryb kamery, toasty, `render(0)`. Kolejność kluczy jest kolejnością wykonania: `wake`, `wave1`, `wave2`, `gps`, `hud`, `hack`, `metro`, `autosave`, `difficulty`. Tabela ma wpis dla każdego z 29 kluczy `Controllers` (app/controllers/compose.ts:59-99); próba typów z wariantu odrzuca brak wpisu, zły rodzaj i wpis po usuniętym kontrolerze.
- **Narracja** jest poza tabelą. W K2 zostaje po `render(0)`, jak dziś. P1 ustala kolejność końcową: zbuduj symulację, wczytaj ink, dopiero potem `leave()` i reszta. Wyjątek w dwóch pierwszych krokach zostawia starą grę w całości. Klatka `render(0)` nie czyta tego inka: teksty HUD mają własny (app/phone.ts:157-167).
- **Efekty całej klatki.** Poświata pościgu to trwały stan, który idzie z main.tsx prosto do renderera, wyłącznie przy zdarzeniu, więc testy sesji go nie widzą (skaner main.tsx wysyła co klatkę, a jego cel symulacja zgłasza od nowa). P3 robi z niej rodzaj `heat` w `EffectDescriptor`, co zapowiada komentarz w screen-fx.ts:38-42. Zdarzenie i wczytanie idą wtedy przez `RenderPort.playEffect`, wymagany port każdej sesji, a po wczytaniu wysyła go `HudSync.reset`, tak jak dopalacz. Test silnika wymaga, żeby każdy pozostały `GameplayFxEvent` gasł sam; następny trwały efekt poza portem da czerwony wynik. Dodatkowe pole z częściami spoza `Controllers` odpada: nieobowiązkowe dałoby się pominąć, obowiązkowe oznacza zmianę w 66 plikach testów.
- **Umowa `clear()`:** tabela `AFTER_CLEAR` w `core/src/ports` mówi dla każdego rodzaju efektu i trwałej metody `set*` portów renderu i dźwięku, czy `clear()` to gasi (dopalacz, poświata, wagon), czy trzyma (pogoda, pora dnia, światła W-3, hologram). Silnik sprawdza ją na prawdziwym rendererze, aplikacja buduje według niej atrapę. Kto każe `clear()` skasować deszcz, dostanie czerwony test, bo `WeatherController` wysyła pogodę tylko przy zmianie (app/controllers/weather.ts:51).
- **Praca po czasie, dwa numery.** Numer gry rośnie przy podmianie i przy wyjściu do tytułu; pytają o niego bilet metra i autozapis. Numer startu bierze każde żądanie (nowa gra, wczytanie, zapis startowy) i wyjście do tytułu, a wygrywa ostatnie. Jeden wspólny numer unieważniłby bilet w trwającej grze, gdy wczytywany slot okaże się pusty.
- **Odrzucone:** tworzenie kontrolerów i HUD-u od nowa przy każdym wczytaniu (przebudowa `compose.ts`, `intents.ts` i store, a brakującej poświaty i tak by nie odtworzyło).

## 4. Etapy

Każdy wiersz to osobny PR po scaleniu `fix/g1951-okna-hud`. Koszt: S do ok. 150 linii, M do ok. 400 (szacunek).

**A. Przeniesienie kodu i testy. Gracz nie widzi różnicy.**

| Nr | Co | Pliki | Właściciel | Warunek odbioru | Koszt | Po |
|---|---|---|---|---|---|---|
| K1 | Zapis dzisiejszej kolejności: nowa gra, wczytanie, wyjście do tytułu | `app/test/session-order.test.ts` | QA, Infra | zamiana `clear` z `hud.reset` daje czerwony test | S | gałąź g1951 |
| K2 | `SESSION_PARTS` i podmiana w fazach; `wave1`, `wave2`, `gps` poza `HudSync.reset` (133-135); `wake.reset` jako `leave`; `difficulty.reset`; bez podwójnego `inbox.clear()` (session-flow.ts:113, to samo w presenters/phone-hud.ts:25-28) | `session-parts.ts`, `session-flow.ts`, `hud-sync.ts`, `wake-controller.ts`, `difficulty-controller.ts` | Infra | K1 z jedną opisaną zmianą kolejności; typy z `@ts-expect-error`; w `leave` widać starą grę, w `reset` nową | M | K1 |
| K3 | Test całości w aplikacji (sekcja 5) | `app/test/hud-parts-load.test.ts`, nowy `app/test/port-after-load.test.ts` | QA, Infra | cofnięcie poprawek G-1898 (hud-sync.ts:138) i G-1951 | M | K2, K4 |
| K4 | Test całości w silniku: `picture()` mierzy też kamerę i broń w widoku; efekty `figure` grane na Seki w FPP; tabela `AFTER_CLEAR` | `engine/test/renderer-clear-state.test.ts`, `core/src/ports` | QA, Rendering, Architekt | cofnięcie poprawek G-1875 i G-1898; G-1963 na liście znanych, którą P2 opróżnia | M | gałąź g1951 |

**B. Poprawki zachowania.** Dla luk „nowych” najpierw test, który pada; gdy nie padnie, poprawka odpada.

| Nr | Co widzi gracz | Pliki | Właściciel | Test | Koszt | Po |
|---|---|---|---|---|---|---|
| P1 | Nowa gra po śmierci zaczyna się bez starego telefonu. Zapis, którego nie da się wczytać, zostawia starą grę nietkniętą, a ekran ładowania zawsze ma wyjście | `panels.ts` (`leave`), `session-parts.ts`, `session-flow.ts`; `loading-screen.tsx` i nowy tekst w `i18n/{en,pl}` | Infra, UI | nowa gra z ekranu śmierci z każdym panelem; zapis z `narrative: "{}"`, osobno przy kaflach gotowych i dociąganych: ta sama symulacja, ink i panele, przy kaflach dociąganych przycisk ponowienia i tytułu | M | K2 |
| P2 | Kamera po wczytaniu stoi od razu na miejscu, bez resztki przeładowania, wstrząsu i skoku kąta w aucie | `camera-rig.ts` (`clear()` w miejsce nieużywanego `getMode`, 249), `view-melee.ts`, `choke-arms.ts`, `body-fade.ts`, wywołanie w `babylon-renderer.ts` po `characters.clear()` (541) | Physics & Controller, Rendering | K4 bez listy znanych: pierwsza klatka po `clear` równa klatce świeżego renderera w FPP, TPP i w aucie; pole widzenia z ustawień zostaje; migawka NPR | M | K4 |
| P3 | Wczytany pościg ma czerwoną poświatę na brzegach ekranu | rodzaj `heat` w `core/src/ports/types.ts`, `screen-fx.ts`, `presenters/gameplay-fx.ts`, `hud-sync.ts` | Architekt, Rendering, Infra | wzór `overdrive-load-session.test.ts`; każdy pozostały moment gaśnie sam bez `clear()` | S | K2 |
| P4 | Wyjście do tytułu i nowa gra są ostateczne: spóźniony odczyt, bilet i „autozapis” nic już nie robią | `session-flow.ts`, `compose.ts`, `save-controller.ts`, `start-save-controller.ts`, `metro-controller.ts`, `autosave-controller.ts` | Infra | wolny port zapisu: wczytaj, wyjdź, dokończ odczyt, ekran zostaje na tytule; dwa szybkie wczytania dają jedną podmianę; zapis startowy, a w jego trakcie nowa gra; nieudany autozapis starej gry podaje powód, a następny działa | M | K2 |

- P2: pól `CameraRig` nie może przybyć (baza 40 w PR #2013). `currentDistance = Infinity` skacze do celu samo (camera-rig.ts:367), a `blend` potrzebuje wartości „nieustalony”, bo cel zależy od trybu i fotela (338-340). `horizontalFov` i `cameraMotion` (90-92) zostają: aplikacja wysyła je tylko przy zmianie ustawień (app/main.tsx:194-205).
- P4: w autozapisie po podmianie milknie tylko `saved()` i ponowna prośba o zapis (autosave-controller.ts:140, 144). `failed()` i `inFlight = false` zostają bezwarunkowe, bo porażka ma podać powód (app/presenters/autosave.ts:7-10). Tak samo `busy: false` w `loadAsync`.

Z weryfikacji K1 i K2 (22.12, PR #2021), do P1: część `hack` ma w tabeli `reset`, który nie zamyka włamania, więc naprawa G-1987 obejmuje też część `breach`, a nie tylko wpisy z `panel`. Powód przy `radio` pomija, że do nowej gry przechodzi także kolejność wstawek (`turn` w `createKnotPool`, `phone.ts:189`): dopisać przy najbliższej zmianie tabeli.

**H1 jest skończone po K1 do K4 i P1 do P4.**

**C. Osobne zlecenia, żadne nie blokuje H1.** Nowe wpisy trafiają do rejestru.

| Temat | Rejestr | Co trzeba wiedzieć |
|---|---|---|
| Jazda metrem i kolory skanera trwają na tytule (session-flow.ts:92-98; session-loop.ts:39, 51; main.tsx:272) | G-1108; skaner nowy, S4 | `leave()` części przed `screen.set("title")` (96). Po nim `MetroRide.stop` zdjąłby stałą kamerę (engine/renderer/metro-ride.ts:177), a kadr tytułu ustawia się tylko przy zmianie ekranu (main.tsx:307-318). Test: ostatnie `setReferenceView` to kadr tytułu |
| Błąd wczytania i importu z ekranu tytułowego bez komunikatu, bo toasty rysuje tylko HUD (ui/hud/hud.tsx:236; ui/game-ui.tsx:62) | nowy, S3 | dotyczy też komunikatu o udanym imporcie |
| „Wczytano” ginie, gdy kafle dochodzą później; toasty z pierwszej klatki liczą 4,5 s pod ekranem ładowania (save-controller.ts:178-179; controllers/shared.ts:6, 39) | G-1882; druga część nowa, S4 | toast w `play`, jak w nowej grze (session-flow.ts:68-69) |
| Czerwona winieta i znacznik trafienia migają po każdym zamontowaniu HUD-u, także po menu postaci (ui/hud/hud.tsx:56-69, 95-98) | nowy, S4 | wzór: ui/hud/use-recent-change.ts:7-18 |
| Muzyka walki starej gry gra do 7 s (engine/audio/music.ts:18, 29-30) | nowy, S4 | potrzebna metoda portu dźwięku, bo `stopAll` gasi też ulicę |
| Nasłuch strzałów dawnej symulacji (sim/systems/traffic-system.ts:462-467) | G-1880 | zachować funkcję, którą zwraca `bus.on`, i wołać ją przy podmianie; bez osobnej szyny na grę |
| Strażnik nowych pól w `tools/code-health` | brak | cały `app/src` bez `lublin-preview`: na start 68 pól i 60 zmiennych w domknięciach (sonda/teraz.txt), więc osobna decyzja |
| `ScenePart` w rendererze, `CameraState` w kamerze | brak | robią je H6 i H14, które dzielą te klasy |

**Pominięte świadomie, z powodem w tabelach K3 i K4:**
- Pasek wgrywania i ikona zrywu: bez celu w skanerze wgrywanie kończy się w pierwszym kroku ze zwrotem połowy RAM (sim/systems/scanner-system.ts:393-402), a zryw trwa 1,5 s (sim/systems/perk-system.ts:12). Komentarz „What a save does not hold” (app/test/hud-parts-load.test.ts:20) wymaga poprawki, bo zapis oba stany ma.
- Światła aut po `EntityId` (engine/renderer/vehicle-headlights.ts:122, 191-208), światło wnętrza (engine/renderer/indoor-fade.ts:4) i błysk pioruna (engine/renderer/atmosphere.ts:309-310): dochodzą do celu w ułamku sekundy, zwykle pod ekranem ładowania, bo renderer liczy wtedy klatki (main.tsx:277 przed 291).
- Kto przejrzał przebranie: zapis tego nie trzyma. Przerwa między toastami reakcji i udziały zderzeń (app/presenters/world.ts:26, 37), czas do wstawki radia, zoom minimapy: skutek najwyżej jednorazowy.
- G-1950 (szablony tłumu) to pamięć podręczna plików; G-1169, G-1301 i G-186 mają własne zlecenia.

## 5. Testy pilnujące całości

„Po resecie jak świeża gra” nie wystarcza: świeża sesja po tym samym wczytaniu jest tak samo błędna (klasa G-1515, G-1520, G-1955). Dlatego K3 porównuje też grę wczytaną z graną dalej.

1. **HUD.** Tabela `satisfies Record<keyof UiState, …>`: „z zapisu”, „puste po wczytaniu”, „z klatki” albo „ustawienie”, dwa ostatnie z powodem. Zastępuje listę `NOT_OF_PARTS` (hud-parts-load.test.ts:98). Nowe pole nie skompiluje się bez wpisu.
2. **Porty.** `AFTER_CLEAR satisfies Record<…>` po `EffectDescriptor["kind"]` i metodach `set*` z `RenderPort`, `AudioPort` i `AudioScenePort`. Ostatnia wartość każdego trwałego stanu ma być równa w grze granej dalej i wczytanej do cudzej sesji.
3. **Scena musi dotknąć wszystkiego.** Pole „z zapisu” albo „puste”, którego stara gra nie zmieniła, i trwały efekt, którego scena nie włączyła, dają czerwony test z nazwą. Bez tego nowe pole przeszłoby po cichu, jak `ram` w G-1951. Rozszerza to kontrolę, którą dziś mają tylko pola części (hud-parts-load.test.ts:144).
4. **Trzy przejścia:** wczytanie, nowa gra, wyjście do tytułu i nowa gra. Zapis przez `saves.snapshot()`; scena omija stany z otwartych błędów zapisu (wsiadanie, osłona, powalenie).
5. **Silnik (K4).** `picture()` (renderer-clear-state.test.ts:146-158) nie mierzy kamery, a przeładowanie i cios uznaje za znikające z postacią (124-128); w FPP ich część żyje w `CameraRig`. Efekty `world` dostają próbę, że `clear()` ich nie rusza.

## 6. Kolizje i kolejność

| Gałąź lub PR | Zderzenie | Co robimy |
|---|---|---|
| `fix/g1951-okna-hud` (bez PR-a 22.12) | `hud-sync.ts`, `panels.ts`, `compose.ts` | wchodzi pierwsza |
| #2014 (H8c, H8d) | brak: H1 nie rusza `main.tsx`, a `gameplay-fx.ts` jest już na main (#2011) | dowolnie |
| #2013 (code-health) | baza pól: `Controllers` 29, `CameraRig` 40, `BabylonRenderer` 37 | H1 nie dodaje tam pól |
| #2010 (H3) | brak | dowolnie |
| H9, dalsze kroki | `moriSpeaks` w `wake-controller.ts` | K2 zmienia tam tylko nazwę metody |
| H6, H12, H14 | `babylon-renderer.ts`, `screen-fx.ts`, `camera-rig.ts` | ruszają po P2 i P3 |

Kolejność: K1, K2, potem P1, P3 i P4. Równolegle K4, potem P2. K3 na końcu, bo po P3 ma krótszą listę wyjątków.

## 7. Ryzyka

- **Fałszywy spokój.** Autor może wpisać błędny powód w tabeli. Weryfikator czyta każdy nowy wpis, a K3 i K4 należą do definicji ukończenia.
- **Czas wczytania.** Miasto, modele i trasy dronów zostają. P2 porównuje czas `clear` z pierwszą klatką przed i po (po G-1121: 7-17 ms, rejestr).
- **NPR i złoty hash.** Obraz zmieniają P2 i P3; P2 z nową migawką obejrzaną przed commitem. Żaden etap H1 nie zmienia `sim`, więc zmiana hasha oznacza błąd.
- **Leniwa pierwsza symulacja:** `leave` nie może jej zbudować tylko po to, żeby ją porzucić (session-flow.ts:41, 48). `wake.reset` kończy się przed odczytem gry, gdy nic nie trwa.

## 8. Pytanie do użytkownika (nie blokuje prac)

**Czy po wczytaniu gry coś ma działać inaczej niż dziś?** Teraz skrzynka telefonu jest wtedy pusta, a niedokończone podpowiedzi samouczka przechodzą z gry, którą właśnie opuszczasz. (a) Bez zmian; (b) podpowiedzi starej gry znikają (mała zmiana); (c) wiadomości w telefonie zapisują się razem z grą (większa praca i nowa wersja zapisu). Bez odpowiedzi zostaje (a).

## 9. Czego nie sprawdzono

- Żadnej luki nie odtworzono w grze ani testem. Dotyczy to zwłaszcza P1, P4 i zanikania postaci w P2. Jedyna próba: `LoadJson` z inkjs rzuca dla `{}`, pustego napisu i starej wersji, a stary stan zostaje cały w pięciu przypadkach.
- Jak często wyjątek przy wczytaniu trafi się graczowi. Zapis jest sprawdzany przed odłożeniem do slotu (persistence/src/storage.ts:23-27), więc zostają import z pliku i zmiana biblioteki ink.
- `AFTER_CLEAR`, rodzaj `heat` i dwa numery istnieją tylko w planie, bez próby kompilacji.
- Liczby pól i domknięć pochodzą z sondy wariantu; policzono tylko sumy z jej wyniku.
- Grep w `docs/adr` i `docs/decyzje.md` nie znalazł decyzji o skrzynce telefonu i podpowiedziach; całych dokumentów nie czytano.
