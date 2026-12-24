Zadanie: ADR-0115, krok B2 (app). `city-map` (mapa miasta, przy `setup`) i `gps/walk-grid` (siatka marszu GPS, przy nowej grze) przestają czytać bryły, ulicę i pokoje wszystkich chunków. Po B2 rozruch i nowa gra nie liczą treści całego miasta, co otwiera B3 (kafle tylko w `MAP_TILE_DRAW_RADIUS`). Do tego uwagi weryfikatora C2.

Stan na main (6df1172b): 8A (#1371), B1 (#1376), A2 (#1377), C1 (#1379), C2 (#1383): sim i engine czytają tylko chunki w pierścieniach; całe miasto czytają już tylko `city-map`, `walk-grid`, narzędzia, skan glitchy i auta zaparkowane (punkt 8).

Przeczytaj:
- ADR-0115 w całości, zwłaszcza „Wykonanie (commit 8, część A)” (punkt „Gdzie zysk się kończy” i „Do części B i C”), „Wykonanie (B1)”, „Wykonanie (A2)”, „Wykonanie (C1, 5.12)”, „Wykonanie (C2)” z długiem dla B2;
- raport weryfikatora C2: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1383-raport.md (uwagi 1–3, znaleziska poboczne);
- ADR-0114 (kafle, E1a: rejestr kafli w sim przed importem), ADR-0046, ADR-0031, ADR-0057 (ekran ładowania);
- ADR o nawigacji GPS i mapie miasta (znajdź w `docs/adr` po `walk-grid`, `city-map`, „GPS”), żeby wiedzieć, czego gracz oczekuje od mapy i trasy w całym mieście;
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-b2-mapa-gps` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b2-mapa-gps origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami. Maszynę dzieli drugi agent. Nie pushuj.

## Zakres
1. **Najpierw zmierz i opisz**, co dokładnie `city-map` i `walk-grid` biorą z chunków (bryły, ulica, pokoje), kiedy (konstruktor `GameSession`, pierwsza trasa GPS, nowa gra, wczytanie) i ile to kosztuje w node i w przeglądarce (B1 i C2 mierzyły: `city-map` 25 ms, `walk-grid` 53–176 ms). Ustal, czego gracz potrzebuje z całego miasta: mapa pokazuje całe miasto, a trasa GPS może prowadzić do celu daleko poza pierścieniami.
2. **Rozwiązanie.** Mapa i trasa GPS z indeksu lżejszego niż treść chunków albo z chunków policzonych na żądanie:
   - mapa: dane do rysowania mapy (zarysy budynków, ulice, woda) per kafel albo per chunk, liczone leniwie przy pierwszym otwarciu mapy albo dla widocznego wycinka;
   - GPS: wzorzec nawigacji hierarchicznej (np. HPA*, Botea i in. 2004, albo graf ulic z OSM jako warstwa zgrubna i siatka marszu tylko w chunkach przy starcie, przy celu i wzdłuż trasy). Siatka marszu per chunk liczona leniwie, z pamięcią;
   - wynik dla gracza bez zmian: ta sama trasa GPS (albo równoważna długością, z uzasadnieniem) do celów z testów i misji; mapa ta sama.
   Jeśli któraś funkcja naprawdę potrzebuje całego miasta (np. widok całej mapy), zostaw jawną, leniwą funkcję „całe miasto”, liczoną dopiero przy użyciu (np. otwarcie mapy), nie przy rozruchu, i wypisz ją w raporcie jako dług dla B3.
3. **Uwagi weryfikatora C2 (osobny mały commit, engine i ADR):**
   - `packages/engine/test/dressing.test.ts:166-167` sprawdza odczyty tylko dla pierwszego rekwizytu pierwszego chunka; dołóż przypadek dla rekwizytu z ostatniego chunka tabeli, tak żeby mutacja „`chunkOf` bez sprawdzenia granic” (`packages/engine/src/renderer/dressing.ts:90`) była czerwona;
   - w ADR-0115 „Wykonanie (C2)” popraw opis kosztu radia: pierwsza aktualizacja słuchacza liczy się w konstruktorze `SoundscapeClock` (`new SynthAudio` w `main.tsx`, przed pierwszą klatką), nie w klatce ekranu tytułowego; i zdanie „0 kroków ponad 8 ms”: przy obciążeniu 0–5 takich kroków na scenę, głównie pauzy GC, kroków samej pracy ponad 8 ms 0–2, najdłuższy ok. 12 ms;
   - dopisz, że po B2 leniwe bryły nowych chunków policzą się w klatce także w `Signage.show` (sąsiedzi w 100 m), i oceń, czy to wymaga budżetu klatki.
   Poza zakresem: B3 (kafle w `MAP_TILE_DRAW_RADIUS`, rejestr kafli), auta per kafel.

## Testy i wzorce
- Test sesji bez renderera (fałszywy `RenderPort`, ADR-0046): po `setup` i nowej grze nie policzono treści chunków spoza pierścieni (wzór: `lazyFilled`, testy z A2 i C2); mapa otwarta i trasa GPS do celów daleko (Nabrzeże, Podzamcze, róg mapy) działają i są równe main (albo równoważne z uzasadnieniem). Testy padają bez zmiany tam, gdzie to możliwe; sondy mutacyjne.
- Trasy GPS: porównanie z main dla wszystkich celów misji i kilku losowych punktów (długość, przebieg).
- Pomiar `pnpm bench:ab` origin/main i gałąź, pary przeplatane: `setup`, nowa gra, pierwsza trasa GPS, otwarcie mapy, heap; ekran ładowania i rozruch strony w przeglądarce, jak w B1.
- Wzorce: HPA* (Botea, Müller, Schaeffer 2004) albo inny wzorzec nawigacji hierarchicznej, Lazy Load (Fowler), Spatial Partition (Nystrom), Unreal World Partition. Różnice opisz w ADR-0115, nowa sekcja „Wykonanie (B2)”, z długiem dla B3.

## Bramki
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy sim, engine, app, ui; `pnpm exec vitest run tools/code-health`.
- `hashes:check`, złoty hash podłogi bez zmian, dwa równe przebiegi Lublina; sonda `skala-e2t-digest`.
- Skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`).
- e2e lokalnie najwyżej jeden spec zmiany (np. spec GPS albo mapy, jeśli jest); pełne e2e w CI.
- Każdy nowy test poniżej ok. 5 s.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, każdy kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Repo nie ma konfiguracji formatera: formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b2-raport.md:
- co i kiedy czytało całe miasto (przed), z kosztem;
- wybrane rozwiązanie i odrzucone;
- liczby przed i po;
- trasy GPS i mapa wobec main;
- testy i sondy;
- dług dla B3;
- czego nie sprawdzono;
- gałąź i SHA.
