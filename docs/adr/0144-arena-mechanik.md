# ADR-0144: Arena mechanik

Status: Przyjęty (26.12; decyzja użytkownika w `docs/decyzje.md`, „Szybsze etapy: pięć zmian”, pkt 6: „arena mechanik (plac z przeciwnikami, osłoną, schodami i autem, gotowe sytuacje, także pod linkiem na telefon), przed paczką nóg”). Krok 1 (wspólne części), krok 2 (strona, trzy sytuacje, pasek klatek) i krok 3 (osłona, auto, panel, link na telefon) w kodzie.

## Kontekst
- Ruch (nogi, ręce, tułów, osłona, cios) ocenia się w pełnej grze: tytuł z nową grą zajmuje w CI, bez karty graficznej, 52–63 s (pomiar z #2094, komentarz w `e2e/npr-perf.spec.ts`) i trudno powtórzyć tę samą chwilę.
- Symulacja przyjmuje własny świat (`SimulationOptions.chunks`), ale to, co gra oddaje rendererowi, było rozsiane po `main.tsx`, `session-loop.ts` i `hud-sync.ts`. Osobna strona pisana obok rozjechałaby się z grą po pierwszej zmianie.

## Wzorzec
- **Sale prób w grach** (gym level, test map): mały poziom z miarami, schodami i przeciwnikami w tym samym silniku. Różnica: u nas sytuacja jest zapisem wejść gracza na stałym ziarnie, więc wraca krok po kroku ta sama.
- **Humble Object** (Meszaros, „xUnit Test Patterns”): strona tylko składa części, a części mają testy w Node.

## Decyzja
1. **Arena to osobna strona tej samej gry** (`?arena`): płaski plac poza miastem, ta sama symulacja, ten sam renderer i te same pliki. Sytuacja to ziarno, świat, stan startu i lista wejść gracza.
2. **Osobna strona, a nie tryb gry**: wiersz tabeli `PAGES` w `app/src/boot.ts` z własną paczką kodu. Zwykła gra jej nie pobiera, nie ma jej w menu i start gry nic za nią nie płaci. Bez tytułu, zapisów, fabuły i strumienia miasta strona ma mniej do zrobienia przy starcie (pomiar niżej) i nie ruszy zapisu gracza.
3. **Wspólne części mają jedno miejsce**, z którego biorą i gra, i arena:
   - `game-renderer.ts`: opcje renderera (pliki miasta, tekstury, próby z adresu);
   - `world-view.ts`: `RenderSync.sync` ze wszystkimi argumentami;
   - `presenters/time-of-day.ts`: światło pory dnia;
   - `boot.ts`: kafle startu i wybór strony.
   Reszta (`HudSync`, sesja, zapisy, dźwięk) zostaje w grze, dopóki arena jej naprawdę nie potrzebuje.
4. **Zgodności pilnuje test** `app/test/world-calls-session.test.ts`: nagrywający `RenderPort` dostaje od gry te same wywołania, w tej samej kolejności, co zwykłe narysowanie tej samej symulacji (`PlainWorld`) wypisane w teście osobno. Pada bez pory dnia, z porą dnia tylko w jedną stronę (świt albo zmierzch), bez każdego argumentu `sync` i z alfą stałą albo liczoną od końca: klatki idą na przemian w 1/4 i 3/4 drogi między krokami. Strony areny pilnuje `app/test/arena-calls-session.test.ts`: sesja gry i arena na tym samym świecie, wszystkie wywołania `RenderPort` porównane krok po kroku. Lista wyjątków ma dwa wpisy, oba o miejscach miasta: sala W-3 Tessena i hologram na ruinach fary. Rozjazd naprawia się przeniesieniem wywołania do wspólnej części, nigdy wyjątkiem w teście bez powodu na jego liście.

## Czego arena nie rozstrzyga
- **Ostateczna ocena zawsze z pełnej gry.** Na placu nie ma świateł, nawierzchni i krawężników miasta, tłumu, ruchu ulicznego ani pościgu. Arena służy do pracy nad ruchem i do powtarzania tej samej chwili.
- Wydajności: plac jest prawie pusty, więc liczba klatek z areny nic nie mówi o grze.
- Balansu walki: sytuacje mają stały stan startu i stałe wejścia.

## Pomiar (26.12, Node, 60 s gry = 3600 kroków, Seki i dwóch Hebi, schody i pochylnia na 3 m)
| | wynik |
|---|---|
| kafle mapy potrzebne symulacji | 0 z 28 |
| kafle potrzebne rendererowi (`NullEngine`) | 10: para z włazów (`steam-vents.ts`) czyta wysokość ulicy przy budowie |
| kafle startu gry (`openMapTiles(port, MAP_BOOT_AT)`) | 24, wystarczają bez zmian |
| budowa świata | 12 ms pierwsza, ok. 2 ms następna |
| krok (maszyna wspólna z innymi zadaniami) | 0,2–0,5 ms średnio, najdłuższy w przebiegu 34–54 ms |
| dwa przebiegi z ziarnem 7 | te same pozycje w każdym kroku, także w osobnych procesach i na 0, 24 i 28 kaflach |
| ziarno 8 | inne pozycje |

Próba w tabeli co krok przywracała Seki pełne zdrowie, żeby 60 s nie skończyło się jej śmiercią. Bez tego też działa i jest powtarzalna, a Seki ginie ok. 40. sekundy (zależnie od ziarna między 35. a 45.). W każdej wersji ruszał się tylko `hebi_brawler`; strzelec `hebi_ganger` nie zauważył Seki i stał w miejscu. Sytuacja `cios` w kroku 2 nie może więc zakładać, że samo postawienie wroga na placu uruchomi walkę.

## Strona i pasek (krok 2)
- `app/src/arena/`: `place.ts` plac 80×80 m poza miastem z miarą co metr, schodami i pochylnią na 3 m; `situations.ts` sytuacje jako dane; `arena-run.ts` symulacja z rysowaniem, bez przeglądarki; `arena-main.ts` strona.
- Klatka powstaje na żądanie: krok symulacji, stały czas `SIM_DT`, dwa rysowania. Gra rysuje między krokami, a pasek zawsze na końcu kroku, więc ta sama chwila jest w grze o jeden krok dalej. Panel (krok 3) rysuje jak gra, także między krokami.
- Powtarzalna jest symulacja, a nie każdy piksel: oczy, sylwetka Hebi i pasy w błysku różnią się między otwarciami (`docs/agenci-kroki/zdjecia.md`). Twarz trzyma licznik mrugnięć w modelu, który wraca z puli silnika; strona nie ma jak go wyzerować bez zmiany w `engine`.
- Strona czeka na pliki strojów (`quiet.ts`). `modelsLoading` ich nie liczy: w pierwszej próbie kurtka Hebi pojawiała się dopiero w 0,9 s.
- Pasek robi `pnpm podglad --arena`, w tym samym procesie co podgląd miasta (`docs/agenci-kroki/zdjecia.md`).

| pomiar (26.12) | wynik |
|---|---|
| od polecenia do pierwszego paska, zimny start | 29 s (cel: 60 s) |
| następna sytuacja na otwartej stronie | 14–16 s, przy obciążeniu maszyny 11: 14,5–18,8 s |
| strona areny w pamięci | ok. 1,8 GB (gra: 4,6 GB) |
| kod, który pobiera zwykła gra | 7 006 488 → 7 007 591 B (+1,1 kB, po gzip też +1,1 kB), dwa pliki więcej, bo wspólne części są osobno |
| paczka samej areny | 6,6 kB, tylko pod `?arena` |

## Osłona, auto i panel (krok 3)
- **Trzy sytuacje**: `oslona`, `oslona-ranny`, `auto`. Dane sytuacji mają teraz także murki, auto, zdrowie wroga i miejsce w fabule (flagi, poziom, broń).
- **Strzelec walczy regułami gry**, a nie skryptem areny: przed flagą `met_fixer` Hebi oszczędzają nową, która nie ma żadnej broni palnej, i dlatego w kroku 1 strzelec stał. W obu sytuacjach Seki ma pistolet, więc walka ruszyłaby i bez flagi; flaga jest w danych, żeby stan zgadzał się z fabułą. Osłony szuka dopiero od 5. poziomu Seki (niżej to nowicjusze).
- **`sim`, dwie rzeczy, których świat spoza miasta nie miał**: `ChunkDef.cover` (punkty osłony kafla, obok miejskich `COVER_POINTS`) i `standingCar` (auto stojące w stanie startu). Miasto ma te same punkty co przedtem, złoty hash bez zmian.
- **`engine`, jedna liczba do odczytu**: `stats.garmentsLoading`. Plik kurtki był już pobrany, a kurtki jeszcze nie było na postaci, i w pierwszej klatce `oslona` Hebi stał bez niej. Strona czeka teraz, aż liczba spadnie do zera.
- **Kadr z danych**: sytuacja mówi, ile razy szerszy niż wyższy ma być obraz, żeby zmieścić wszystkich. W węższym oknie kamera poszerza kąt, więc postacie są mniejsze, ale całe. Test liczy to dla każdej klatki i obu kamer.
- **Kamera idzie za obrazem, a nie za symulacją**: celuje w miejsce, w którym postać jest narysowana między krokami. Celowana w koniec kroku szarpała postacią na każdym kroku, co w zwolnionym tempie wyglądało jak błąd ruchu. W `auto` idzie za autem, bo przy drzwiach Seki zmienia miejsce o 1,7 m w jednym kroku.
- **Światła stop jej auta**: gra podaje je rendererowi wprost z pętli (`feedOwnCarLamps` w `main.tsx`), poza `RenderPort`, i tak samo robi arena w `arena-run.ts`. Test zgodności z sesją gry porównuje tylko `RenderPort`, więc światła mają własny test. Tak samo poza nim są rzeczy, których arena nie woła: dźwięk, skaner, scena przed Centrum Kultury i ramię, znad którego patrzy kamera gry.
- **Panel** (`arena-panel.ts`) to zwykłe elementy strony, a zegar sytuacji (`arena-play.ts`) nie zna przeglądarki. Zwolnione tempo robi gra: pełne kroki symulacji i obraz między nimi. Teksty PL i EN są w `packages/ui/src/i18n`, poza katalogiem gry, więc gra ich nie pobiera.
- **Pliki miasta**: strona bierze tylko dwa, z autem `sedan`. Inny model auta w sytuacji wymaga dopisania jego pliku w `arena-main.ts`.
- **Adres**: `https://seki-senshi.onrender.com/?arena=<sytuacja>&godzina=<0–23>`, ta sama strona co gra. Działa po wejściu zmiany na main.

| pomiar (26.12) | wynik |
|---|---|
| kod, który pobiera zwykła gra | 7 040 983 → 7 041 632 B (+0,6 kB, po gzip +0,4 kB) |
| paczka samej areny | 6,6 → 15,2 kB, tylko pod `?arena` |
| pasek na otwartej stronie | `cios` 11 s, `oslona-ranny` 15 s, `oslona` 20 s, `auto` 22 s |
| start strony (ta maszyna, bez karty graficznej) | 8–13 s |

## Konsekwencje
- Strona areny otwiera te same kafle co gra. Zmian w `sim` i `engine` wymagało tylko to, co wymienia krok 3.
- Nowy argument `RenderSync.sync` albo nowy stan świata dla renderera dopisuje się w `world-view.ts` i w `PlainWorld`.
- Nowa sytuacja to nowy wiersz `SITUATIONS`: panel, pasek i test zgodności z sesją gry biorą ją same.
