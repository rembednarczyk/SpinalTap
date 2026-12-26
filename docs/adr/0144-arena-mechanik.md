# ADR-0144: Arena mechanik

Status: Przyjęty (26.12; decyzja użytkownika w `docs/decyzje.md`, „Szybsze etapy: pięć zmian”, pkt 6: „arena mechanik (plac z przeciwnikami, osłoną, schodami i autem, gotowe sytuacje, także pod linkiem na telefon), przed paczką nóg”). Krok 1 w kodzie (wspólne części, bez strony); strona w kroku 2.

## Kontekst
- Ruch (nogi, ręce, tułów, osłona, cios) ocenia się w pełnej grze: tytuł z nową grą zajmuje w CI, bez karty graficznej, 52–63 s (pomiar z #2094, komentarz w `e2e/npr-perf.spec.ts`) i trudno powtórzyć tę samą chwilę.
- Symulacja przyjmuje własny świat (`SimulationOptions.chunks`), ale to, co gra oddaje rendererowi, było rozsiane po `main.tsx`, `session-loop.ts` i `hud-sync.ts`. Osobna strona pisana obok rozjechałaby się z grą po pierwszej zmianie.

## Wzorzec
- **Sale prób w grach** (gym level, test map): mały poziom z miarami, schodami i przeciwnikami w tym samym silniku. Różnica: u nas sytuacja jest zapisem wejść gracza na stałym ziarnie, więc wraca krok po kroku ta sama.
- **Humble Object** (Meszaros, „xUnit Test Patterns”): strona tylko składa części, a części mają testy w Node.

## Decyzja
1. **Arena to osobna strona tej samej gry** (`?arena`): płaski plac poza miastem, ta sama symulacja, ten sam renderer i te same pliki. Sytuacja to ziarno, świat, stan startu i lista wejść gracza.
2. **Osobna strona, a nie tryb gry**: wiersz tabeli `PAGES` w `app/src/boot.ts` z własną paczką kodu. Zwykła gra jej nie pobiera, nie ma jej w menu i start gry nic za nią nie płaci. Bez tytułu, zapisów, fabuły i strumienia miasta strona ma mniej do zrobienia przy starcie (czas zmierzy krok 2) i nie ruszy zapisu gracza.
3. **Wspólne części mają jedno miejsce**, z którego biorą i gra, i arena:
   - `game-renderer.ts`: opcje renderera (pliki miasta, tekstury, próby z adresu);
   - `world-view.ts`: `RenderSync.sync` ze wszystkimi argumentami;
   - `presenters/time-of-day.ts`: światło pory dnia;
   - `boot.ts`: kafle startu i wybór strony.
   Reszta (`HudSync`, sesja, zapisy, dźwięk) zostaje w grze, dopóki arena jej naprawdę nie potrzebuje.
4. **Zgodności pilnuje test** `app/test/world-calls-session.test.ts`: nagrywający `RenderPort` dostaje od gry te same wywołania, w tej samej kolejności, co zwykłe narysowanie tej samej symulacji (`PlainWorld`) wypisane w teście osobno. Pada bez pory dnia, z porą dnia tylko w jedną stronę (świt albo zmierzch), bez każdego argumentu `sync` i z alfą stałą albo liczoną od końca: klatki idą na przemian w 1/4 i 3/4 drogi między krokami. Strona areny dostaje w kroku 2 ten sam test na placu. Rozjazd naprawia się przeniesieniem wywołania do wspólnej części, nigdy wyjątkiem w teście bez powodu na jego liście.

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

## Konsekwencje
- Strona areny otwiera te same kafle co gra. `sim` i `engine` nie wymagają dla niej zmian.
- Nowy argument `RenderSync.sync` albo nowy stan świata dla renderera dopisuje się w `world-view.ts` i w `PlainWorld`.
- Krok 2: strona, sytuacje `stop`, `chod`, `cios` i pasek klatek. Potem osłona, auto, panel i link na telefon.
