Pierwszy krok areny mechanik (ADR-0144): wspólne części, z których za chwilę skorzysta osobna strona areny. Gra się nie zmienia, gracz nic nie zauważy. Samej strony tu jeszcze nie ma.

## Po co
Ruch postaci ocenia się dziś w pełnej grze: tytuł z nową grą zajmuje w CI, bez karty graficznej, 52–63 s (pomiar z #2094, komentarz w `e2e/npr-perf.spec.ts`) i trudno powtórzyć tę samą chwilę. Arena będzie małym placem na tej samej symulacji i tym samym rysowaniu. Żeby nie rozjechała się z grą, obie muszą brać te same części z jednego miejsca.

## Co się zmienia
- **`world-view.ts`**: rysowanie świata symulacji (`RenderSync.sync` ze wszystkimi argumentami), dotąd w `session-loop.ts`.
- **`presenters/time-of-day.ts`**: światło pory dnia, dotąd w `hud-sync.ts`.
- **`game-renderer.ts`**: opcje renderera (pliki miasta, tekstury, próby z adresu), dotąd w `main.tsx`.
- **`boot.ts`**: strona to wiersz tabeli `PAGES`; gra i podgląd miasta otwierają to samo co dotąd.
- **ADR-0144**: czym jest arena, dlaczego osobna strona i czego nie rozstrzyga (ostateczna ocena zawsze z pełnej gry).

## Dowód
- **Te same wywołania renderera:** nowy test `world-calls-session.test.ts` porównuje klatka po klatce to, co gra oddaje rendererowi, ze zwykłym narysowaniem tej samej symulacji: start, 5 s ruchu, świt i zmierzch co minutę, wczytanie zapisu, zostawione chunki, uszkodzone zaparkowane auto, chwyt i metro. Dodany przed wydzieleniami, przeszedł na starym kodzie i przechodzi na nowym. Pada bez pory dnia, z porą dnia tylko w jedną stronę, bez każdego z argumentów `sync` i z alfą stałą albo liczoną od końca.
- **Porównanie przed i po:** jeden zapisany przebieg, 52 381 wywołań `RenderPort` razem z pogodą, kamerą i efektami, ma ten sam skrót SHA-256 przed zmianą i po wydzieleniach.
- **Strony:** test `boot.test.ts` sprawdza, która paczka kodu się otwiera i na jakich kaflach. Przechodzi też na poprzednim `boot.ts`.
- **Mutacje:** `docs/mutacje/adr0144-arena-1.json`, 24 z 24 padają zgodnie z oczekiwaniem (na maszynach GitHuba).
- **Bramki lokalnie:** typy, lint, zależności, testy powiązane, hashe (bez zmian) i build zielone. `code-health` najpierw padł, bo `main.tsx` zmalał ze 154 do 147 linii; po obniżeniu progu jest zielony.

## Próba w Node, zanim powstanie strona
Plac poza miastem ze schodami, pochylnią, Seki i dwoma Hebi, 60 s symulacji:

| | wynik |
|---|---|
| kafle mapy potrzebne symulacji | 0 z 28 |
| kafle potrzebne rendererowi | 10; kafle startu gry (24) wystarczają bez zmian |
| budowa świata | 12 ms pierwsza, ok. 2 ms następna |
| krok symulacji | średnio 0,2–0,5 ms, najdłuższy 34–54 ms |
| dwa przebiegi z tym samym ziarnem | te same pozycje w każdym kroku, także w osobnych procesach |

Próba w tabeli co krok przywracała Seki pełne zdrowie, żeby 60 s nie skończyło się jej śmiercią. Bez tego też działa i jest powtarzalna, a Seki ginie między 35. a 40. sekundą. W każdej wersji ruszał się tylko `hebi_brawler`; strzelec `hebi_ganger` nie zauważył Seki i stał w miejscu. Sytuacja `cios` w kroku 2 nie może więc zakładać, że samo postawienie wroga na placu uruchomi walkę.

## Czego nie sprawdzono
- Przeglądarki: rozruch gry i podglądu miasta sprawdza e2e w CI.
- W Node nie ma testu na to, że `main.tsx` podaje `gameRendererOptions` właściwy adres i adres strony (atrapa renderera pomija argumenty); pokrywa to tylko e2e, tak samo jak przed zmianą.
- Czasu startu przyszłej strony areny; zmierzy go następny krok.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
