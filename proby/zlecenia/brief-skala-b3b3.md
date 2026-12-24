Zadanie: ADR-0115, krok B3b3 (sim, miejsca, klucze i sceny per chunk i leniwie). Plan: ADR-0115, sekcje „Wykonanie (B3b1)” (punkt B3b3) i „Wykonanie (B3b2b)” (dług): `places` (budynki wszystkich chunków przy imporcie), miejsca postaci per chunk i klucze zapisu bez treści kafli, `landmarksNear` per chunk, `GAME_PROPS` per chunk, sceny z `groundY`/`surfaceY` na najwyższym poziomie modułu (`alchemia/arkady`, `alchemia/plaza`, `car-wash-detail`, `tessen-w3/quay`, `metro`, `brama-detail`, `plac-zamkowy-detail`, `crowd-seats` i inne) oraz sceny czytające meble przez dwa pierścienie (`plac-zamkowy-detail` 15 chunków, `crowd-seats`, `activity-spots`, `katedralny-detail`); `district-targ` dalej czyta `places` dla żarówek Hebi i teren pod radiami.

Stan na main: B3b1 (#1403), B3b2a (#1406), B3b2b (#1409, b1b5727a) scalone. Import nadal czyta treść wszystkich 23 chunków przez `places`, sceny, sieć ruchu i teren pod scenami. Sieć ruchu (`traffic.ts`) i auta per kafel nie wchodzą w ten krok.

Przeczytaj:
- ADR-0115 w całości od „Wykonanie (B3b1)” do „Wykonanie (B3b2b)” z długiem; ADR-0114 (E1b, E1c), ADR-0023 (obecność postaci), ADR-0046, ADR-0031; zasady zapisu (`packages/persistence`, `SAVE_SCHEMA_VERSION`, klucze postaci, G-901);
- raporty w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad: skala-b3b-raport.md (pomiar czytelników, klucze 29 postaci odsuwanych od muru), skala-b3b2b-raport.md, v1409-raport.md, k1409-raport.md (K2b), k1403-raport.md (punkt 3: sceny i zabytki przy Bramie Krakowskiej, Placu Zamkowym, nad Bystrzycą);
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-b3b3` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b3b3 origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami. Maszynę dzieli agent ogólny (G-1122: latarnie na murkach, `tools/osm-import`, `barrier-room.ts`, model latarni w engine; jeśli trafisz na jego zmiany na main, scal `git merge -m` ze stopką). Nie pushuj.

## Zakres
1. **Najpierw zmierz i opisz:** kto przy imporcie `@seki/sim` i przy `Simulation.create` nadal czyta treść chunków (sonda z getterami jak w B3b1), zasięg zależności każdego czytelnika, koszt. Jeśli całość się nie mieści, podziel (np. B3b3a `places` i klucze, B3b3b sceny) i zrób pierwszą część, plan reszty w ADR.
2. Miejsca postaci per chunk; klucz chunka postaci bez treści kafli. Zapis zgodny: bez zmiany `SAVE_SCHEMA_VERSION`, chyba że konieczna (wtedy migracja z testem i linia w ADR-0116, bo etap 3 planuje v55). Test zapisu i wczytania postaci z kluczami jak na main.
3. Sceny stawiane na terenie przy imporcie liczą się przy pierwszej potrzebie (leniwie), z zasięgiem pod testem; wysokość scen i zabytków równa main (orto:diff w ramce tych miejsc: Brama Krakowska, Plac Zamkowy, nabrzeże Bystrzycy). Zabytki z `landmarksNear` znajdują swój budynek z OSM także przy części kafli w pamięci.
4. Kontrola skanu K2b (z przeglądu #1409): kawałki ulic każdego chunka wobec `chainsOf(c)`, baza 0; i K1 (`chain-seam-end` także na szwach chunków, baza 0 dla aut), jeśli są tanie.

## Testy i wzorce
- Wynik dla gracza bez zmian: złoty hash podłogi, dwa równe przebiegi Lublina, `hashes:check`, `tables:check`, skan bez nowych miejsc (`pnpm scan:diff origin/main report`), postacie w tych samych miejscach, zapis zgodny.
- Test z chunkami-duchami: każdy moduł z częścią miasta w zasięgu daje ten sam wynik co z całym miastem, a brak zależności kończy się jawnym błędem.
- Sonda z getterami: import `@seki/sim` nie czyta treści chunków spoza zasięgu scen i miejsc (pada na main).
- Sondy mutacyjne; `pnpm bench:ab origin/main HEAD` w parach przeplatanych (import sim, `setup`, nowa gra, sterta, teleport na Nabrzeże); czas istniejących testów sim i app w parach z main (ADR-0083), gorące pętle po leniwych listach.
- Wzorce jak w B3b1–B3b2b (Lazy Load, Spatial Partition, World Partition, memoizacja z grafem zależności). Różnice w ADR-0115, nowa sekcja „Wykonanie (B3b3)”, z długiem dla sieci ruchu, aut per kafel i B3c.

## Bramki
`pnpm typecheck`, `pnpm lint` (kod 0), `pnpm depcheck`, `pnpm build`; testy core, sim, engine, app, persistence; `pnpm exec vitest run tools/code-health`; `tables:check`, `hashes:check`, złoty hash bez zmian, skan bez nowych miejsc. Każdy nowy test poniżej ok. 5 s.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity; każdy, także commit scalenia (`git merge -m`, nie `pnpm merge:main`), kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3b3-raport.md: pomiar czytelników, podział, rozwiązanie, klucze i zapis, liczby przed i po, wynik wobec main, testy i sondy, dług, czego nie sprawdzono, gałąź, ścieżka worktree i SHA.
