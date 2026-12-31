# ADR-0057: Ekran ładowania z paskiem postępu przy nowej grze i wczytaniu

Status: Przyjęty (31.10). Etap 1 (#102) i tytuł bez pełnego miasta w tle (#1853, #1854) w main; zostają ekran przed budową symulacji, shadery podglądu postaci, raport czasu startu i „Poprzednio” (użytkownik, 23.12).

## Kontekst
Dziś po kliknięciu „New Game” gra od razu przechodzi do rozgrywki. Wiele rzeczy ładuje się dopiero w jej trakcie:
- modele postaci z `models/manifest.json` i ich tekstury VRoid;
- broń;
- city kit;
- chunki miasta wokół gracza;
- shadery kompilowane przy pierwszym użyciu materiału.

Każde z tych ładowań blokuje klatki albo wątek strony. Gracz widzi przez to szarpanie i postacie ubierane na jego oczach. Na CI ten sam koszt dawał zawieszone kliknięcie (G-029). Użytkownik zaproponował, żeby nowa gra przy okazji doładowała grę z paskiem postępu.

## Decyzja
- **Ekran ładowania.**
  - Nowa gra i wczytanie zapisu przechodzą przez nowy ekran `loading` (`Screen` w UI) z paskiem postępu i nazwą bieżącego etapu.
  - Symulacja jest w tym czasie zamrożona.
  - Gra startuje dopiero, gdy wszystkie etapy się skończą.
- **Kontrakt w `RenderPort`:** opcjonalna metoda `prepare(at: Vec3, onProgress: (done: number, label: PrepareStage) => void): Promise<void>`. `PrepareStage` to stała lista etapów, którą UI tłumaczy (ADR-0056).
- **Etapy i ich waga w pasku:**
  1. Modele postaci z manifestu i broń. Pobieranie i parsowanie, bez ubierania.
  2. City kit.
  3. Chunki w promieniu startowym wokół `at` i ustalenie miasta (`citySettled`).
  4. Kompilacja shaderów wszystkich materiałów sceny: `scene.whenReadyAsync` i rozgrzewające klatki poza ekranem, odmierzane przez `GpuPacer` z G-029. Shadery podglądu postaci są w etapie 2 wdrożenia.
- **Zakres.** Ekran ładuje to, czego potrzeba na start, i wszystko, co jest wspólne dla całego miasta: modele, materiały i shadery. Pozostałe chunki miasta dalej strumieniują się w trakcie gry, w tle i bez blokowania. Ładowanie całego miasta naraz wydłużyłoby start i zajęło pamięć, której telefon nie ma (budżety ADR-0036). Pełne doładowanie można włączyć później jako opcję ustawień.
- **Ekran tytułowy bez pełnego miasta w tle** (zob. G-029): zrobione (#1853, #1854).
- **Postęp jest monotoniczny.** Etap bez pracy, np. przy `?models=off`, kończy się od razu. Błąd pobrania modelu nie blokuje startu: gra przechodzi wtedy na model proceduralny, jak dziś. Pobranie bez odpowiedzi też go nie blokuje: po limicie etap idzie dalej jak po błędzie.
- **Bez zmian:** symulacja, zapis gry i złote hashe. Tryb `?reference` z G-001 korzysta z tego samego `prepare`, zamiast osobnego warunku.

## Konsekwencje
- Ładowanie modeli, city kitu, miasta i shaderów idzie za ekranem ładowania, który przeglądarka maluje przed pierwszą ciężką klatką. Testy e2e czekają na koniec ekranu ładowania, a nie na samo kliknięcie.
- **Znane ograniczenie:** samo kliknięcie „New Game” nie wraca od razu. `newGame` buduje symulację synchronicznie, więc strona stoi przed pokazaniem ekranu ładowania: 0,2–0,3 s pod SwiftShaderem przy load 5, 2–5 s w e2e pod obciążeniem (load ok. 15). Przeniesienie `newGame` za pierwszą klatkę ekranu ładowania zmienia kolejność w sesji i jest w etapie 2.
- Pierwsze minuty gry mają mniej szarpnięć, bo nie ma pierwszego użycia shaderów i ubierania na oczach gracza.
- Start trwa dłużej o czas, który dotąd rozkładał się na grę. Mierzy go e2e w raporcie, a budżet czasu startu ustalamy z pomiaru.

## Wdrożenie
- **Kontrakt** (zgoda orkiestratora, 31.10): `RenderPort.prepare?(at, onProgress)` oraz `PrepareStage` ze stałą listą `PREPARE_STAGES` w `packages/core/src/ports/render-port.ts`. Port bez `prepare` (fałszywe porty testów, renderer bez tej metody) startuje grę od razu, jak dotąd.
- **Etapy w kolejności, z wagą w pasku:**
  1. `models` (0,3): manifest modeli, potem każdy plik postaci i broni wczytany do kontenera, bez ubierania. Plik z błędem liczy się jako skończony, a postać zostaje proceduralna.
  2. `cityKit` (0,2): city kit i rekwizyty fasad (ADR-0058), wczytane albo odrzucone.
  3. `city` (0,3): miasto wokół kamery, która stoi przy graczu w `at`. Etap trwa, aż `citySettled` utrzyma się przez dwie kolejne klatki.
  4. `shaders` (0,2): `scene.whenReadyAsync`, potem rozgrzewające klatki pod ekranem ładowania. Każda klatka rysuje się tylko wtedy, gdy pozwala na to `GpuPacer` (G-029). Etap kończy się, gdy scena zostaje gotowa po narysowanej klatce.
- **App.** Ekran `loading` prowadzi `LoadingController`. Postęp jest monotoniczny. Symulacja stoi, bo krokuje tylko na ekranie `playing`. Nowy start w trakcie ładowania, np. szybkie wczytanie, unieważnia poprzedni.
- **Rysowanie.** Na ekranie `loading` pętla gry aktualizuje scenę, ale jej nie rysuje: klatki rysuje sam etap `shaders`. Tryb `?reference` rysuje klatkę wzorcową dopiero po końcu ładowania.
- **Wypiek szczegółu (G-2132, 27.12).** Bliskie komórki i bloki rekwizytów czekają na pliki rekwizytów, najdłużej do etapu `city`, bo wypiek bez nich szedł do kosza; potem bloki potrzebne pierwszej klatce dostają do 100 ms z klatki (`bakeSlice`), a modele drzew i słupków trafiają prosto do buforów siatki (`placeModel`), z tymi samymi bajtami. Po etapie `city`, a przed programami karty start czeka na ubrania (ADR-0086) postaci, które są w scenie na jego początku, i na modele, na które idą: najdłużej 1800 klatek i tylko na pierwszą próbę pliku, nie na ponowienia (`garmentComing`). Ubranie założone w trakcie klatek rozgrzewających najpewniej dokładało ich kolejne (wniosek z dziennika, bez pomiaru wprost).
- **Limit pobrań.** Etapy `models` i `cityKit` czekają na pliki najwyżej `MAX_FILE_FRAMES` (1800) klatek renderera, potem idą dalej jak po błędzie. Pliki ładują się dalej i pojawiają się w grze, gdy dotrą. Limit liczy klatki, nie czas ścienny, jak pozostałe etapy (`MAX_STAGE_FRAMES`, 900), więc testy są deterministyczne.
- **Powrót do tytułu.** `RenderPort.cancelPrepare?()` (opcjonalna, obok `prepare`) kończy przygotowanie w toku: renderer nie rysuje już klatek rozgrzewki pod ekranem tytułowym. `LoadingController.cancel` woła ją tylko wtedy, gdy start jest w toku.
- **Pointer lock.** Po wyjściu z `loading` do `playing` bez gestu gracza blokada czeka na następne kliknięcie, bo prośba bez gestu jest odrzucana na stałe (`BrowserInput.lockUnavailable`). W pozostałych przypadkach, np. po zamknięciu panelu klawiszem Esc, blokada wraca od razu (`packages/app/src/pointer-focus.ts`).

## Dane do budowy (22.12)

### 1. Stan na main (352110a1)
- Etap 1 (#102): etapy `models`, `cityKit`, `city`, `shaders` (`core/src/ports/render-port.ts:11`). Od ADR-0115 przed nimi stoi `tiles`, pobranie tablic mapy z ponowieniem (`loading-controller.ts`).
- Tytuł bez pełnego miasta w tle: zrobione (#1853, #1854). Czas od Start do gry spadł z 22,7 do 13,1 s pod SwiftShaderem.
- Podgląd postaci: `preview.warm()` w `app/src/boot-cast.ts` buduje scenę i ubiera Seki, ale etap `shaders` jej nie zna. Shadery podglądu kompilują się przy pierwszym otwarciu menu postaci.
- `startNewGame` i `restoreNow` (`app/src/session-flow.ts`) budują symulację synchronicznie, zanim pokaże się ekran ładowania. Wyjątek: gdy brakuje tablic mapy, ekran wchodzi pierwszy, bo czeka na nie `bringTiles`.

### 2. Etapy, które zostały

| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| E2a | Ekran ładowania przed budową symulacji: najpierw klatka ekranu, potem `Simulation.create` albo `fromSnapshot` | M | nic: H1 P1 i P4 są w main (#2025, #2049) | `session-flow.ts`, `loading-controller.ts`, `session-order.test.ts` |
| E2b | Shadery podglądu postaci w etapie `shaders` | S | nic | `preview-stage.ts`, `boot-cast.ts`, `renderer-loading.ts` |
| E2c | Raport czasu startu w CI z progiem ostrzeżenia; `smoke` zapisuje już czas od kliknięcia | S | E2a | `e2e/helpers.ts`, `reports/perf.json` |
| E3 | „Poprzednio” w UI: teksty, pole `recap`, ekran; projekt `docs/plany/pomysly-23-12/poprzednio.md` | S | po rzeczach umówionych | `ui`, `i18n/{en,pl}` |
| E4 | „Poprzednio” w aplikacji: `recap.ts` i wczytanie z tytułu | M | E3; nie równolegle z E2a | `loading-controller.ts`, `session-flow.ts`, `changelog.d/` |

### 3. Wartości

| Wartość | Liczba | Źródło |
|---|---|---|
| Kliknięcie → ekran ładowania dziś | 0,2–0,3 s, pod obciążeniem 2–5 s | pomiar w tym ADR (SwiftShader, e2e) |
| Kliknięcie → ekran ładowania, cel | do 100 ms | propozycja bez pomiaru: poniżej tej granicy reakcja wydaje się natychmiastowa (Nielsen, 1993) |
| Start gry na telefonie | do 10 s | robocza liczba przyjęta 22.12, niezmierzona; mierzy ją ADR-0079 E3g |
| Start gry w CI | 14,1–24,7 s, mediana 15,3 s | G-1864, sprzed #2123 i #2128, które skróciły start |
| Próg ostrzeżenia w CI | 25 s | propozycja: tuż nad dzisiejszym maksimum, ostrzega i nie zatrzymuje PR-a; do sprawdzenia przy budowie E2c na nowych czasach |
| Limit pobrania plików | 1800 klatek | `MAX_FILE_FRAMES`, `start-prep.ts:46` |
| Limit pozostałych etapów | 900 klatek | `MAX_STAGE_FRAMES`, `start-prep.ts:40` |
| Pierwsze otwarcie menu postaci | najdłuższa klatka do 100 ms w raporcie | propozycja bez pomiaru; dzisiejszą wartość mierzy autor E2b przed zmianą |

### 4. Test przyjęcia
- **E2a:** test sesji: po `newGame()` i po `restore()` ekran ma stan `loading`, zanim fałszywa fabryka symulacji zostanie wywołana. Dziś kolejność jest odwrotna, więc test pada. Podwójne kliknięcie Start buduje jedną symulację. Złoty hash bez zmian (ziarno 1234).
- **E2b:** test silnika na `NullEngine`: po etapie `shaders` każdy materiał sceny podglądu jest gotowy. `hitch-report` przed i po: liczba shaderów łączonych przy pierwszym otwarciu menu spada do 0.
- **E2c:** raport ma czas od kliknięcia do pierwszej klatki gry, a test na podstawionym czasie 26 s daje ostrzeżenie.

### 5. Przypadki brzegowe
- Błąd budowy symulacji albo uszkodzony zapis: gracz wraca do poprzedniego ekranu z komunikatem, a stara gra stoi nietknięta. Działa od #2025 (G-1988, G-1991, G-1992); E2a ma tego nie zepsuć.
- Wyjście do tytułu między pierwszą klatką a budową: spóźniony start odpada po numerze przebiegu (`run` w `LoadingController`).
- Wczytanie po śmierci i szybkie wczytanie F9 w walce idą tą samą drogą.
- Skok debugowy (`prepare = false`) i `?reference` budują od razu, jak dziś.
- Telefon: blokada kursora nie dotyczy dotyku, pasek postępu nie cofa się przy przejściu z `tiles` do `models`.

### 6. Zapis i złoty hash
Bez zmian. Kolejność w aplikacji się zmienia, symulacja dostaje to samo ziarno i ten sam zapis.

### 7. Czego nie wiadomo
- Czas startu na telefonie: ADR-0079 E3g.
- Czy podgląd rozgrzewać przy jakości `low`: pomiar pamięci w E2b. Rekomendacja: tak, jeśli koszt startu nie przekroczy 0,5 s.
