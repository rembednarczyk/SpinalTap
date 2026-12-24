Zadanie: ADR-0115, krok B3b (sim). Czytelnicy treści całego miasta przy imporcie `@seki/sim` przechodzą na per kafel i leniwie, tak żeby w B3c rejestr kafli mógł trzymać tylko część miasta. Plan i lista czytelników: ADR-0115 „Wykonanie (B3a, 5.12)” („Kto czyta kafle spoza promienia”, „Dług dalej”, punkt B3b) i §6 („Teren per chunk, szwy parami”).

Stan na main (2c92f4b0): B3a scalony (#1391: warstwa `map` kafli, mapa bez treści chunków, trasa GPS w plasterkach klatki). Import `@seki/sim` czyta surowe pola wszystkich 23 chunków w 16 modułach: teren (`terrain.ts`, `chunk-terrain.ts`, `shape.ts`, `abutments.ts`, `decks.ts`), drogi i miejsca (`roads.ts`, `places.ts`, `district-targ.ts`, `remembrance.ts`), auta i tłum (`parked-cars.ts`, `parked-room.ts`, `traffic-parking.ts`, `crowd-kerb-parks.ts`, `crowd-barriers.ts`, `fara-holo-plan.ts`), meble (`props.ts`, `LUBLIN_STREET_PROPS`). Do tego `landmarksNear` w `lublin/index.ts` przy `setup`, miejsca postaci z `places.ts` (klucze zapisu, G-901) i `GAME_PROPS`.

Przeczytaj:
- ADR-0115 w całości (zwłaszcza §1, §6, „Wykonanie (commit 8, część A)”, B1, A2, C1, C2, B2, B3a z długiem);
- ADR-0114 (E1a rejestr kafli, E1b i E1c: `lazyRecord`, `SpatialHash`, wzór leniwych tablic per chunk), ADR-0046, ADR-0031;
- raport weryfikatora B3a: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1391-raport.md i kuratora k1391-raport.md;
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-b3b-sim` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b3b-sim origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami. Maszynę dzieli drugi agent. Nie pushuj.

## Zakres
1. **Najpierw zmierz i opisz** (raport, zanim zmienisz kod): dla każdego z 16 modułów i dla `landmarksNear`, `places.ts` (miejsca postaci) i `GAME_PROPS`: co czyta, czy wynik dla chunka zależy od sąsiadów i jak daleko (zasięg zależności: szwy terenu, meble ulicy, znaki 100 m, przejścia GPS 64 m, pomosty, rampy dróg), ile kosztuje dziś przy imporcie (czas, sterta). Jeśli całość nie mieści się w jednym PR-ze, zaproponuj podział (np. B3b1 teren i drogi, B3b2 auta, tłum i meble, B3b3 miejsca postaci i klucze) i zrób tylko pierwszą część, z planem reszty w ADR.
2. **Per kafel i leniwie:** każdy moduł liczy treść chunka przy pierwszej potrzebie (wzór E1b/E1c: `lazyRecord` per chunk albo `SpatialHash` z kafli w pamięci), bez czytania treści chunków spoza zasięgu swojej zależności. Kolejność wyniku i wynik bitowo te same co na main (deterministycznie, bez zegara i losowości).
3. **Miejsca postaci i klucze zapisu:** miejsca liczone per kafel, klucz chunka postaci bez treści kafli. Zmierz, ile postaci zmienia chunk klucza, jeśli brać go z położenia przed odsunięciem od muru. Jeśli którakolwiek zmienia, zapis musi zostać zgodny: bez zmiany `SAVE_SCHEMA_VERSION`, chyba że konieczna (wtedy migracja z testem i linia w ADR-0116, bo etap 3 planuje v55).
4. **Warunek poprawności w teście:** treść chunka liczy się tylko, gdy w rejestrze są wszystkie kafle w zasięgu jej zależności. Test: rejestr z częścią kafli (np. tylko wokół startu albo Nabrzeża) daje dla chunków wewnątrz zasięgu ten sam wynik co z całym miastem, a próba policzenia chunka z brakującą zależnością kończy się jawnym błędem, nie cichym innym wynikiem.

## Testy i wzorce
- Wynik dla gracza bez zmian: złoty hash podłogi bez zmian (B3b nie zmienia reguł), dwa równe przebiegi Lublina, `hashes:check` zgodny, `tables:check`, skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`), mapa i trasy GPS jak main.
- Test z getterami na polach treści chunków (jak sonda z B3a): import `@seki/sim` i `Simulation.create` Lublina nie czytają treści chunków spoza wymaganego zasięgu; pada bez zmiany.
- Sondy mutacyjne: brak zależności od sąsiada (np. szew bez sąsiada), zły zasięg, kolejność per kafel zamiast miasta.
- Pomiar `pnpm bench:ab origin/main HEAD`, pary przeplatane: import sim, `setup`, nowa gra, sterta, teleport na Nabrzeże.
- Wzorce: Lazy Load (Fowler, PoEAA), Spatial Partition (Nystrom), Unreal World Partition (komórki i zależności między nimi, „data layers”), memoizacja z grafem zależności (jak system budowania: Make/Bazel, zależność wyniku od wejść). Różnice w ADR-0115, nowa sekcja „Wykonanie (B3b)”, z długiem dla B3c.

## Bramki
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy core, sim, engine, app, persistence; `pnpm exec vitest run tools/code-health`.
- `tables:check`, `hashes:check`, złoty hash bez zmian, dwa równe przebiegi Lublina, skan glitchy bez nowych miejsc.
- Każdy nowy test poniżej ok. 5 s. Uwaga na kontrolę czasu testów w CI (ADR-0083): zmiana nie może spowolnić istniejących testów sim; jeśli coś zwalnia, profil i przyczyna w raporcie.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity; każdy kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków), bez prettiera z domyślną szerokością.

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3b-raport.md: pomiar czytelników i zasięgów zależności, wybrany podział i rozwiązanie, liczby przed i po, wynik wobec main, testy i sondy, dług dla B3c, czego nie sprawdzono, gałąź i SHA.
