Zadanie: ADR-0115, krok B3b3b (sim): sceny i treść, które przy imporcie stawiają się na terenie albo czytają meble, liczone przy pierwszej potrzebie, z leniwymi miejscami postaci. Plan: ADR-0115, sekcja „Wykonanie (B3b3a, 5.12)”, akapit „Plan B3b3b”.

Stan na main: B3b1 (#1403), B3b2a (#1406), B3b2b (#1409), G-1122 (#1408) i B3b3a (#1412: mury i `landmarksNear` per chunk, kotwica klucza postaci, K1 i K2b) scalone. Import nadal czyta budynki w zasięgu punktów treści (dziś wszystkie 23 chunki), teren pod scenami i meble scen. Sieć ruchu (`traffic.ts`) i auta per kafel nie wchodzą w ten krok.

Przeczytaj:
- ADR-0115 od „Wykonanie (B3b1)” do „Wykonanie (B3b3a)” z długiem; ADR-0114 (E1b, E1c), ADR-0014 (kolejność id), ADR-0023, ADR-0046, ADR-0031, ADR-0083; zasady zapisu (`packages/persistence`, `SAVE_SCHEMA_VERSION`);
- raporty w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad: skala-b3b3-raport.md (pomiar czytelników, sondy w skala-b3b3/ jeśli są), v1412-raport.md i k1412-raport.md (uwagi nieblokujące niżej), k1403-raport.md (punkt 3);
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-b3b3b` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b3b3b origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami. Maszynę dzieli agent ogólny (generator scen w metrze: `packages/core/src/world/metro-scene.ts`, `packages/narrative`, `packages/app/src/controllers/metro-*`; nie ruszaj tych plików; jeśli trafisz na jego zmiany na main, scal `git merge -m` ze stopką, nie `pnpm merge:main`). Nie pushuj.

## Zakres
1. **Najpierw zmierz:** sonda z getterami na HEAD main (jak w B3b3a): które moduły przy imporcie `@seki/sim` i przy `Simulation.create` czytają teren, budynki i meble których chunków, koszt. Jeśli całość się nie mieści, podziel (np. B3b3b1 leniwe miejsca postaci i `GAME_ACTORS`/`GAME_PROPS`, B3b3b2 sceny z terenem i meblami) i zrób pierwszą część, plan reszty w ADR.
2. **Leniwe miejsce (Virtual Proxy, GoF):** `spotNear`, `againstWall` i miejsca na terenie dają punkt z kotwicą, liczony przy pierwszym odczycie; `KeyIndex` (klucz, warunek, chunk z kotwicy) nie czyta murów ani terenu. Sprawdź kształty obiektów w gorących pętlach (kopie pozycji przy spawnie) i zapis (gettery a JSON i `structuredClone`). Zapis zgodny bez zmiany `SAVE_SCHEMA_VERSION`, chyba że konieczna (wtedy migracja z testem i linia w ADR-0116, bo etap 3 planuje v55).
3. **Sceny przy pierwszej potrzebie:** moduły z listy planu (`alchemia/arkady`, `alchemia/plaza`, `car-wash-detail`, `tessen-w3/quay`, `metro` (treść sim, nie metro-scene z core), `brama-detail`, `plac-zamkowy-detail`, `crowd-seats`, `activity-spots`, `katedralny-detail` i dalsze) oraz sceny czytające meble przez dwa pierścienie, z zasięgiem pod testem. Engine czyta część scen przy starcie (`SCENE_RADIOS`, `ROOM_DETAIL_SCENERY`, `SCENE_LAMP_GROUPS`): zostaw im wynik jak dziś i opisz w długu B3c.
4. **Uwagi z przeglądów #1412 (tanie, w tym PR-ze):**
   - test `places-tiles`: zabytki z `LANDMARK_BUILDINGS` (import) zamiast 9 wpisanych na sztywno (k1412);
   - wzór zasięgu murów w teście i opisie ADR z `max(d, d_facing)` (k1412: w 6 z 7855 punktów obecny wzór za mały);
   - asercja w `load` z `places.ts`: obrys budynku poza granicami chunka + `BUILDING_OVERHANG` daje jawny błąd z id budynku i chunka (v1412), z testem, który pada bez niej (sonda z wydłużonym budynkiem);
   - ręczny przypadek klocka sceny nad ziemią w teście (mutacja C1 z B3b3a, v1412).
5. **Dług B3c w ADR-0115 (dopisz w nowej sekcji):** kontrola skanu „obrys zabytku w chunku sąsiada” z bazą 0, gdy chunk właściciela nie wczytuje się z sąsiadem (Archikatedra 8,2 m, św. Stanisław 15,7 m, Zamek 27,5 m; k1412); punkty testowe B3c z y miejsc `spotNear`/`againstWall` przy pomostach Mełgiewskiej i wiaduktu Zamkowej (cichy brak sąsiada do 3,1 m i 1,47 m), kładka (1073,8; 161,6), Fara (676; 42,3), wylot Bramy Krakowskiej (487; −87,2); `nearestWall` ok. 1,5 raza wolniejszy daleko od budynków (pamięć pustych komórek albo `ensure` raz na pierścień, v1412).

## Testy i wzorce
- Wynik dla gracza bez zmian: złoty hash podłogi, dwa równe przebiegi Lublina, `hashes:check`, `tables:check`, skan bez nowych miejsc (`pnpm scan:diff origin/main report`), postacie i sceny w tych samych miejscach (skróty scen i miejsc równe main w dwóch kolejnościach pierwszych zapytań), `orto:diff --box` w ramkach Bramy Krakowskiej, Placu Zamkowego i nabrzeża Bystrzycy z 0 zmian, zapis zgodny (test zapisu i wczytania postaci z kluczami jak na main).
- Test z chunkami-duchami dla każdej leniwej sceny w zasięgu jej terenu: wynik jak z całym miastem, brak zależności daje jawny błąd.
- Sonda z getterami: import `@seki/sim` nie czyta treści chunków poza miejscami gry z B3b1 (pada na main).
- Sondy mutacyjne; `pnpm bench:ab origin/main HEAD` w parach przeplatanych (import sim, `setup`, nowa gra, sterta, teleport na Nabrzeże); czas istniejących testów sim i app w parach z main (ADR-0083), gorące pętle po leniwych punktach i listach.
- Wzorce: Lazy Load (Fowler), Virtual Proxy (GoF), Spatial Partition (Nystrom), World Partition (Unreal), memoizacja z grafem zależności; różnice w ADR-0115, nowa sekcja „Wykonanie (B3b3b)”.

## Bramki
`pnpm typecheck`, `pnpm lint` (kod 0), `pnpm depcheck`, `pnpm build`; testy core, sim, engine, app, persistence; `pnpm exec vitest run tools/code-health`; `tables:check`, `hashes:check`, złoty hash bez zmian, skan bez nowych miejsc. Każdy nowy test poniżej ok. 5 s.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity; każdy, także commit scalenia, kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3b3b-raport.md: pomiar czytelników, podział, rozwiązanie, klucze i zapis, liczby przed i po, wynik wobec main, testy i sondy, dług, czego nie sprawdzono, gałąź, ścieżka worktree i SHA.
