Zadanie: ADR-0115, krok C1 (engine). Czytelnicy całego `WORLD_SCENERY` w engine przechodzą na widoki chunków w pierścieniach. Po tej zmianie engine w grze nie czyta całej listy scenerii ani `worldSceneryId` dla całego miasta.

Stan na main (3151d853):
- 8A (#1371): katalog strumieniowania liczy chunk przy wejściu;
- B1 (#1376): etap `city` czeka na komórki w 700 m;
- A2 (#1377): `WORLD_SCENERY_CATALOG.itemsOf(chunk)` liczy chunk bez całej listy (`worldSceneryOf(chunk)`, `chunkedSceneryCatalog`). Start czyta 19 z 23 chunków.

Przeczytaj:
- ADR-0115 w całości, zwłaszcza:
  - §1 (pierścienie), §2 (kontrakt `RenderSync` i `RenderPort`), §5 (odpowiedniki per chunk w engine);
  - „Wykonanie (commit 5, część pierwsza)”, „Wykonanie (commit 8, część A)” (punkt „Do części B i C”), „Wykonanie (B1)”;
  - „Wykonanie (A2)”, punkt „Dług dla C (engine) i dalej”;
- ADR-0114, ADR-0031 (god objecty), ADR-0046 (testy);
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-c1-engine-per-chunk` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-c1-engine-per-chunk origin/main && pnpm install --offline`
Ciężkie komendy puszczaj przez /home/user/bin/seki-heavy, sondy miasta partiami. Maszynę może dzielić drugi agent. Nie pushuj.

## Zakres (C1: czytelnicy `WORLD_SCENERY`)
Według długu z „Wykonanie (A2)”. Koszty z main 2596cc25 (node, gotowa lista): `patrol-world` 306–311 ms, `drone-world` 31–32 ms, `fixed-furniture` (`WORLD_FURNITURE` z `worldSceneryId`) 5 ms, `room-sound-map` (`roomEmitters`) 3 ms; do tego `worldSceneryId` liczy katalog wszystkich chunków (1,3–1,4 s na zimno).
- **Najpierw zmierz**, kiedy każdy z nich czyta całe miasto (budowa renderera, nowa gra, pierwsza klatka) i ile to kosztuje w przeglądarce pod SwiftShaderem i w node. Ustal, czy któryś blokuje ekran ładowania albo pierwszą klatkę.
- `patrol-world` i `drone-world`: części per chunk (drogi, place, powietrze nad budynkami i meblami) składane z widoków chunków, które renderer trzyma, jak w §5. Plan tras tylko w zasięgu patroli, przeplanowanie po wejściu i wyjściu chunka w budżecie klatki (`frameSlice`, wzór: `MapCity.flush` i `StreetProps.continueNear`). Id budynków z `viewId` katalogu per chunk.
- `fixed-furniture` i `room-sound-map`: wpisy per chunk, dodawane i zdejmowane przy wejściu i wyjściu chunka z pierścienia (`room-scape` dla emiterów).
- Jeśli któryś z nich naprawdę potrzebuje całego miasta (np. dron leci nad chunkami spoza pierścienia), zostaw mu jawną funkcję „całe miasto” liczoną leniwie i wypisz go w raporcie z powodem.
- Poza zakresem (krok C2, osobny PR): `far-city`, `signage-plan`, `dressing`, `radio-speakers` (czytelnicy `props` wszystkich chunków). Poza zakresem są też B2 (`city-map`, `walk-grid` w app) i auta per kafel.
- Uwagi weryfikatora #1377, osobny mały commit (w sim, jedyny wyjątek od engine):
  - test niezmiennika kolejności źródeł w slocie chunka w `sceneryParts` (meble przed autami `parked`, przed P-1, przed barierami itd.). Mutacja zamiany części mebli z autami ma być czerwona;
  - widok, który nazywa chunk spoza katalogu: na main wychodził błędem w grze, po A2 cicho nie wchodzi, a `worldSceneryId` daje null. Przywróć głośny błąd w konsoli w grze (bez zmiany przebiegu), z testem;
  - w ADR „Wykonanie (A2)” liczba 7619 to wszystkie spawny z bytami, samej scenerii jest 7543. Popraw opis.

## Testy i wzorce
- Test sesji bez renderera albo NullEngine: dwie kolejności wejść chunków oraz wejście, wyjście i ponowne wejście dają te same plany patroli, dronów, mebli i emiterów co plan z całego miasta ograniczony do pierścieni. Testy padają bez zmiany tam, gdzie to możliwe. Przy części czysto wydajnościowej dowodem jest pomiar przed i po. Sondy mutacyjne.
- Test, że engine po starcie nie czyta całego `WORLD_SCENERY` (`lazyFilled` jak w `scenery-chunked.test.ts`), ani `worldSceneryId` całego miasta.
- Zachowanie patroli i dronów w grze: te same trasy w zasięgu gracza na starcie (porównanie z main), migawka NPR bez zmian (`npr-perf` tylko jeśli patrol lub dron jest w kadrze; jeśli migawka się zmieni, ustal dlaczego).
- Pomiar `pnpm bench:ab` origin/main i gałąź, pary przeplatane: sesja aplikacji (`setup`, nowa gra, pierwsza klatka), heap; do tego ekran ładowania w przeglądarce (etapy `city` i `shaders`), jak w B1.
- Wzorce:
  - Unreal World Partition (komórki od źródła strumieniowania, limit czasu na klatkę);
  - Spatial Partition i Update Method z „Game Programming Patterns” (Nystrom);
  - Lazy Load (Fowler, PoEAA).

  Różnice opisz w ADR-0115, w nowej sekcji „Wykonanie (C1)”, razem z długiem dla C2 i B2.

## Bramki
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy sim, engine i app.
- `pnpm exec vitest run tools/code-health` (god objecty: nowa część za fasadą `BabylonRenderer`, klasa do 20 metod).
- `hashes:check`, złoty hash podłogi bez zmian, test dwóch równych przebiegów Lublina (symulacja się nie zmienia).
- Skróty struktur liczy sonda `skala-e2t-digest.test.ts`, nie `skala-e1b-digest`.
- Skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`).
- Budżety telefonu (`phone-low`) i P-2 bez zmian: wywołania rysowania i aktywne siatki.
- e2e lokalnie najwyżej jeden spec zmiany.
- Każdy nowy test lokalnie poniżej ok. 5 s.

## Commity i raport
Commity w Conventional Commits po polsku, bez prefiksu `wip`. Każdy commit kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Repo nie ma konfiguracji formatera: nie puszczaj prettiera z domyślną szerokością, formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku zapisz do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-c1-raport.md:
- kiedy i za ile każdy czytelnik czytał całe miasto (przed);
- liczby przed i po;
- testy i sondy;
- czy przebieg i wygląd się zmieniły;
- dług dla C2 i B2;
- czego nie sprawdzono;
- gałąź i SHA.
