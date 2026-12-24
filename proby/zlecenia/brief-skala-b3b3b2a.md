Zadanie: ADR-0115, krok B3b3b2a (sim): sceny w grafie importów modułów miejsc liczone przy pierwszej potrzebie, z testem chunków-duchów dla każdego modułu miejsc. Plan: ADR-0115, sekcja „Wykonanie (B3b3b1, 5.12)”, akapit „Plan B3b3b2”, punkt B3b3b2a.

Stan na main (ccacac90): B3b1–B3b3a i B3b3b1 (#1415: leniwe miejsca postaci, `lazyPoint`, `placesOn`, leniwe `ground()`) scalone. Moduły miejsc nie wczytają się nad chunkami-duchami, bo przez graf importów ciągną sceny liczone przy imporcie: `car-wash-detail` (przez `cleared-buildings` i `district-car-wash`), `brama-detail` (`BRAMOWA_POST`, `HIDEO_DOORWAY`, `GATE_STASH`, przez `kanal-patrols`), `tessen-w3/quay` i reszta W-3 (przez `devices`), `alchemia/parking` i `foodhall` (przez `activity-spots`). Sceny z meblami i terenem poza tym grafem (B3b3b2b), sieć ruchu i auta per kafel nie wchodzą w ten krok.

Przeczytaj:
- ADR-0115 od „Wykonanie (B3b1)” do „Wykonanie (B3b3b1)” z długiem; ADR-0114 (E1b, E1c), ADR-0046, ADR-0031, ADR-0083;
- raporty w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad: skala-b3b3b-raport.md (sondy wywołań, lista modułów miejsc), v1415-raport.md i k1415-raport.md (uwagi niżej), v1412-raport.md, k1412-raport.md;
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-b3b3b2a` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b3b3b2a origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami (poprzedni agent raz trafił na zabicie procesu z braku pamięci). Maszynę dzieli agent ogólny (metro etap 2: `packages/core/src/world/metro-scene.ts`, `packages/narrative`, `packages/app/src/controllers/metro-*`, `packages/engine/src/renderer/metro-*`; potem potrącenia w `packages/sim/src/world/vehicle`; nie ruszaj tych plików; jeśli trafisz na jego zmiany na main, scal `git merge -m` ze stopką, nie `pnpm merge:main`). Nie pushuj.

## Zakres
1. **Najpierw zmierz** (sonda z getterami jak w B3b3b1): które sceny wymusza każdy moduł miejsc przez graf importów, które chunki i jaki koszt. Jeśli zakres się nie mieści, podziel i zrób pierwszą część, plan reszty w ADR.
2. **Sceny z grafu importów miejsc przy pierwszej potrzebie** (`lazyArray`, `lazy`, `lazyPoint` jak w B3b3b1): `car-wash-detail`, `brama-detail`, `tessen-w3/quay` i reszta W-3 pod `devices`, `alchemia/parking`, `foodhall`; ich czytelnicy na pierwsze użycie. Wynik bitowo równy main.
3. **Test chunków-duchów dla każdego modułu miejsc** (lista z B3b3b1): moduł wczytuje się nad samymi chunkami miejsc gry z B3b1, a odczyt jego miejsc daje wynik całego miasta; brak zależności daje jawny błąd z nazwą chunka.
4. **Uwagi z przeglądów #1415 (tanie):**
   - v1415: `CROWD_SPOTS` liczone od razu dają przy imporcie 98 punktów zamiast 64; test `places-lazy` ma to łapać (`lazyFilled(CROWD_SPOTS)` po imporcie albo wallSpot w liście punktów), a zdanie w ADR-0115 („Sondy mutacyjne, Zielone”) poprawić;
   - k1415: ADR-0115 ok. linii 999 (sekcja B3b3a) podaje zasięg z samego `d`: dopisać `d_facing` dla `againstWall`; komentarz nad `PLACES` w `places-tiles.test.ts` wrócić na miejsce; punkty pomostów Mełgiewskiej i Zamkowej dopisać do `PLACES`;
   - k1415: zapas nawisu 4,4 m (w67499325 w krakowskie-1-0: 35,6 m przy `BUILDING_OVERHANG` 40 m) opisać w długu B3c jako rzecz do pilnowania przy imporcie nowych dzielnic.

## Testy i wzorce
- Wynik dla gracza bez zmian: złoty hash podłogi, dwa równe przebiegi Lublina, `hashes:check`, `tables:check`, skan bez nowych miejsc (`pnpm scan:diff origin/main report`), skróty scen, miejsc i postaci równe main w dwóch kolejnościach pierwszych odczytów, zapis bajt w bajt jak main.
- Sonda z getterami: import modułu miejsc nie czyta treści chunków spoza zasięgu jego miejsc (pada na main).
- Sondy mutacyjne; `pnpm bench:ab origin/main HEAD` w parach przeplatanych; czas istniejących testów sim i app w parach z main (ADR-0083); gorące pętle po leniwych listach.
- Wzorce: Lazy Load (Fowler), Virtual Proxy (GoF), Spatial Partition (Nystrom), World Partition (Unreal), memoizacja z grafem zależności; różnice w ADR-0115, nowa sekcja „Wykonanie (B3b3b2a)”, plan B3b3b2b i dług B3c.

## Bramki
`pnpm typecheck`, `pnpm lint` (kod 0), `pnpm depcheck`, `pnpm build`; testy core, sim, engine, app, persistence; `pnpm exec vitest run tools/code-health`; `tables:check`, `hashes:check`, złoty hash bez zmian, skan bez nowych miejsc. Każdy nowy test poniżej ok. 5 s.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity; każdy, także commit scalenia, kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3b3b2a-raport.md: pomiar, podział, rozwiązanie, liczby przed i po, wynik wobec main, testy i sondy, dług, czego nie sprawdzono, gałąź, ścieżka worktree i SHA.
