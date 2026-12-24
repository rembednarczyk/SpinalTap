Zadanie: ADR-0115, krok C2 (engine). Czytelnicy `props` wszystkich chunków w engine (`far-city`, `signage-plan`, `dressing`, `radio-speakers`) biorą tylko chunki w pierścieniach. Do tego dług po C1: test okablowania dronów w rendererze i podział kroku `LanePlanner`.

Stan na main (225377d3):
- 8A (#1371), B1 (#1376), A2 (#1377);
- C1 (#1379): trasy dronów i patroli (`LanePlanner`, `HeldScenery`, `DroneViews`), meble barier i emitery pokoi z chunków w pierścieniach.

Przeczytaj:
- ADR-0115 w całości, zwłaszcza §1, §2, §5, „Wykonanie (commit 5, część pierwsza)” (punkt o `far-city` i `skyline.ts`), „Wykonanie (B1)”, „Wykonanie (A2)” i „Wykonanie (C1, 5.12)” z długiem dla C2;
- raport weryfikatora C1: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1379-raport.md (uwagi 1 i 2), raport autora C1: scratchpad/skala-c1-raport.md;
- ADR-0114, ADR-0031, ADR-0046, ADR-0057 (ekran ładowania);
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-c2-engine-props` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-c2-engine-props origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami. Maszynę dzieli drugi agent. Nie pushuj.

## Zakres
1. **Dług C1, osobne commity, najpierw:**
   - test okablowania (NullEngine albo sesja z prawdziwym rendererem): synchronizacja na starcie daje trasy dronów i patroli (> 0); po `clear` i ponownej synchronizacji wraca ten sam plan; teleport na Nabrzeże zdejmuje chunki startu z `HeldScenery`. Dwie mutacje weryfikatora mają być czerwone: brak zdejmowania chunka w `MapCitySlot.despawn` oraz `DroneViews` z pominięciem planera (w grze bez dronów);
   - krok `LanePlanner` przekracza budżet 8 ms 2–4× przy zmianie pierścienia bliskiego (17–36 ms przy obciążeniu ok. 4, `steps.jsonl` autora). Podziel krok tak, żeby żaden nie trwał wyraźnie ponad budżet (kandydaci z raportu: początek świata patroli przed pierwszym `yield`, `new PatrolAir`, liny słupów). Jeśli któregoś kawałka nie da się podzielić, zmierz go, opisz w ADR z liczbami i popraw zdanie „najdłuższy na ciepło 16 ms”. Nie podnoś budżetu.
2. **C2:** zmierz najpierw, kiedy i za ile każdy czytelnik czyta `props` wszystkich chunków (rozruch, budowa renderera, nowa gra; node i przeglądarka pod SwiftShaderem; B1 zmierzył `signage-plan` 70 ms w przeglądarce, A2 `far-city` 51–56 ms w node). Potem:
   - `far-city`: zastępniki tylko dla chunków w pierścieniu dalekim, a poza nim pierścienie wież jak dziś (§5). `planFarCity` przestaje czytać `chunk.props` chunków spoza pierścienia. Sprawdź `skyline.ts` i `skyline-landmarks` (szukanie zamku po id w `LUBLIN_CHUNKS`: chunk pod punktem zamiast wszystkich);
   - `signage-plan`, `dressing`, `radio-speakers`: z chunków w pierścieniach, dodawane i zdejmowane przy wejściu i wyjściu, wzór jak w C1 (`HeldScenery`), przeplanowanie w budżecie klatki tam, gdzie koszt tego wymaga;
   - kto naprawdę potrzebuje całego miasta (np. panorama z daleka), dostaje jawną funkcję „całe miasto” liczoną leniwie, z powodem w raporcie.
   Poza zakresem: B2 (`city-map`, `walk-grid` w app), auta per kafel.

## Testy i wzorce
- Dwie kolejności wejść chunków oraz wejście, wyjście i ponowne wejście dają ten sam plan (zastępniki, znaki, wystrój, głośniki) co plan z całego miasta ograniczony do pierścieni. Na starcie wynik jak na main. Testy padają bez zmiany, gdzie to możliwe; przy części czysto wydajnościowej dowodem jest pomiar przed i po. Sondy mutacyjne, w tym brak zdejmowania przy wyjściu.
- Test, że engine po starcie nie czyta `props` chunków spoza pierścieni.
- Wygląd: panorama i znaki widziane ze startu jak na main. Migawka NPR (`pnpm build && pnpm exec playwright test e2e/npr-perf.spec.ts`) ma zostać bez zmian; jeśli się zmieni, ustal dlaczego, obejrzyj i opisz, migawkę aktualizuj tylko świadomie. Zrzuty panoramy ze startu i z Nabrzeża (main i gałąź) do scratchpad/skala-c2-shots/; obejrzyj je sam.
- Pomiar `pnpm bench:ab` origin/main i gałąź, pary przeplatane, plus ekran ładowania i rozruch strony w przeglądarce, jak w B1 i C1.
- Wzorce: Unreal World Partition i HLOD (zastępniki dalekich komórek), LOD (Luebke i in.), Spatial Partition i Update Method (Nystrom), Lazy Load (Fowler). Różnice opisz w ADR-0115, nowa sekcja „Wykonanie (C2)”, z długiem dla B2.

## Bramki
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy sim, engine i app; `pnpm exec vitest run tools/code-health` (nowa część za fasadą `BabylonRenderer`, klasa do 20 metod, plik do 500 linii, funkcja do 120).
- `hashes:check`, złoty hash podłogi bez zmian, dwa równe przebiegi Lublina; sonda `skala-e2t-digest` (nie `skala-e1b-digest`).
- Skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`).
- `e2e/npr-perf.spec.ts` lokalnie (migawka, P-2, budżety telefonu); znany niestabilny beforeAll „one game” przy obciążeniu: powtórz raz, a jeśli nadal pada, zapisz to i zostaw CI.
- Każdy nowy test poniżej ok. 5 s.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, każdy commit kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Repo nie ma konfiguracji formatera: nie puszczaj prettiera z domyślną szerokością, formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-c2-raport.md:
- kiedy i za ile każdy czytelnik czytał całe miasto (przed);
- kroki `LanePlanner` przed i po (najdłuższy, rozkład);
- liczby przed i po;
- testy i sondy;
- czy przebieg i wygląd się zmieniły (migawka, zrzuty);
- dług dla B2;
- czego nie sprawdzono;
- gałąź i SHA.
