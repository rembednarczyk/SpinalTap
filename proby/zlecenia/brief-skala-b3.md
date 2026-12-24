Zadanie: ADR-0115, krok B3 (app i sim). Rejestr kafli z częścią miasta i kafle ładowane tylko w `MAP_TILE_DRAW_RADIUS`, z ekranem błędu i ponowieniem (ADR-0115 punkt 8 planu, „Do części B i C”: „B3 (app i sim): rejestr kafli z częścią miasta, kafle ładowane w `MAP_TILE_DRAW_RADIUS` z ekranem błędu i ponowieniem”). Plus dług z „Wykonanie (B2, 5.12)”.

Stan na main (65924e61): 8A (#1371), B1 (#1376), A2 (#1377), C1 (#1379), C2 (#1383), B2 (#1387: mapa z `gamePropsOf`, siatka GPS stronami 128 m przy pierwszej potrzebie). Sim, engine i app czytają treść chunków tylko w pierścieniach albo leniwie, ale wszystkie kafle są w pamięci od startu (rejestr kafli w sim przed importem, ADR-0114 E1a).

Przeczytaj:
- ADR-0115 w całości, zwłaszcza §1, „Wykonanie (commit 8, część A)” („Gdzie zysk się kończy”, „Do części B i C”), B1, A2, C1, C2 i „Wykonanie (B2, 5.12)” z długiem dla B3;
- raport weryfikatora B2: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1387-raport.md i raport autora scratchpad/skala-b2-raport.md;
- ADR-0114 (kafle, E1a rejestr kafli, dane poza gitem), ADR-0057 (ekran ładowania), ADR-0046, ADR-0031, ADR-0106 (GPS);
- G-1117 w `docs/glitches.md` (cel bez drogi pieszo liczony co 4 m marszu);
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-b3-rejestr` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b3-rejestr origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami. Maszynę dzieli drugi agent. Nie pushuj.

## Zakres
1. **Najpierw zmierz i opisz** (raport, zanim zmienisz kod): kto jeszcze czyta kafle spoza `MAP_TILE_DRAW_RADIUS` (rejestr w sim, `MAP_CHUNKS` w mapie, `gamePropsOf` i całe `GAME_PROPS`, strony siatki GPS, `KeyIndex` i klucze postaci dla zapisu i G-901, auta zaparkowane, narzędzia, skan); ile pamięci i czasu kosztuje kafel; jak kafle trafiają dziś do gry (import, `MapTilePort`) i co się stanie przy błędzie wczytania. Jeśli B3 okaże się za duży na jeden PR, zaproponuj podział (np. B3a: lekkie indeksy całego miasta, mapa i klucze; B3b: ładowanie kafli w promieniu z błędem i ponowieniem) i zrób tylko pierwszą część, z planem reszty w ADR.
2. **Lekkie indeksy całego miasta tam, gdzie gracz ich potrzebuje:** mapa (karta pokazuje całe miasto) z indeksu per kafel w tablicach generowanych, nie z treści kafli; klucze postaci i miejsc dla zapisu; `gamePropsOf` per kafel. Strona siatki GPS poza promieniem: wczytaj kafel jako źródło strony albo trasa zgrubna do granicy wczytanych kafli; wybierz i uzasadnij (trasa dla gracza ta sama co na main tam, gdzie się da).
3. **Kafle w `MAP_TILE_DRAW_RADIUS`:** rejestr kafli zna część miasta, kafle wchodzą i wychodzą z promieniem (z histerezą), ładowanie z ekranem błędu i ponowieniem (ADR-0057), deterministycznie (sim bez zegara i losowości).
4. **Dług B2 (osobne, małe commity):** klatka pierwszej trasy w nowy rejon (Time Slicing wyszukiwania i malowania stron w budżecie klatki, wzór `LanePlanner` z C1; poprzednia trasa widoczna do końca nowej); test, który wywraca mutację „`clearLine` bez `need`” (uwaga weryfikatora v1387 punkt 2); w ADR liczby najgorszego przypadku z v1387 (doki 66 stron 291–349 ms, całe miasto stronami 217–300 ms wobec 130–175 ms na main) i wzmianka, że `gamePropsOf` jest w obszarze Simulation. G-1117 naprawiasz tu tylko, jeśli wychodzi naturalnie z Time Slicing albo etykiet spójnych obszarów; wtedy osobny commit z testem, który pada bez poprawki, i `rej.py g-status`.

## Testy i wzorce
- Test sesji bez renderera (fałszywy `RenderPort`, ADR-0046): po `setup` i nowej grze w pamięci są tylko kafle w promieniu (`lazyFilled` albo licznik rejestru); teleport na Nabrzeże wczytuje kafle celu i zwalnia stare; błąd wczytania kafla daje ekran błędu, a ponowienie kończy wejście; zapis i wczytanie z kaflami spoza promienia działają (klucze postaci, G-901). Testy padają bez zmiany tam, gdzie to możliwe; sondy mutacyjne (brak zwalniania, brak ponowienia, mapa z treści kafli).
- Wynik dla gracza bez zmian: mapa ta sama co main (skrót całej mapy jak w v1387), trasy GPS równe main dla celów z testów i misji (155 tras z B2), złoty hash podłogi bez zmian, dwa równe przebiegi Lublina, sonda `skala-e2t-digest`.
- Pomiar `pnpm bench:ab` origin/main i gałąź, pary przeplatane: `setup`, nowa gra, heap, pierwsza daleka trasa (klatka), teleport; ekran ładowania i rozruch strony w przeglądarce jak w B1.
- Wzorce: Unreal World Partition (komórki i źródła strumieniowania), Lazy Load (Fowler), Spatial Partition (Nystrom), Time Slicing (Update Method, Nystrom), etykiety spójnych składowych (connected component labeling) jako indeks importu, Retry z ekranem błędu (Release It!, Nygard). Różnice w ADR-0115, nowa sekcja „Wykonanie (B3)”, z długiem dalej.

## Bramki
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy core, sim, engine, app, ui, persistence; `pnpm exec vitest run tools/code-health`.
- `tables:check`, `hashes:check`, złoty hash bez zmian, dwa równe przebiegi Lublina.
- Skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`).
- e2e lokalnie najwyżej jeden spec zmiany (ekran ładowania albo teleport); pełne e2e w CI.
- Każdy nowy test poniżej ok. 5 s.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, każdy kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków), bez prettiera z domyślną szerokością.

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3-raport.md: kto czytał kafle spoza promienia (przed), wybrany podział i rozwiązanie, liczby przed i po, mapa i trasy wobec main, testy i sondy, dług dalej, czego nie sprawdzono, gałąź i SHA.
