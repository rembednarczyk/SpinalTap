Zadanie: ADR-0115, krok B1. Etap `city` w `prepare` czeka tylko na pierścienie wokół startu, nie na całe miasto.

Stan na main: commit 8A (#1371, dc30d353) jest scalony. Katalog strumieniowania liczy chunk dopiero przy jego wejściu.

Przeczytaj:
- ADR-0115 w całości, zwłaszcza sekcje „Wykonanie (commit 5, …)” (budżet przebudowy `MapCity.flush`, `RendererLoading.preparing`) i „Wykonanie (commit 8, część A)”, a w niej punkty „Gdzie zysk się kończy” i „Do części B i C”;
- ADR-0114;
- ADR-0046 (testy);
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-b1-etap-city` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b1-etap-city origin/main && pnpm install --offline`
Ciężkie komendy puszczaj przez /home/user/bin/seki-heavy, sondy miasta partiami. Nie pushuj.

## Zakres
- Ustal, co dziś w `prepare` (packages/app) blokuje etap `city`. Zmierz każdą część z osobna, zanim cokolwiek zmienisz:
  - `MapCity.flush` bez budżetu, wszystkie komórki;
  - pierwsza synchronizacja `RenderSync` z całym `WORLD_SCENERY`;
  - `city-map` i `walk-grid`;
  - engine: `far-city`, `signage-plan`, `dressing`, `radio-speakers`.
- Etap `city` kończy się, gdy gotowe są pierścienie wokół punktu startu (bliski i środkowy, według stałych strumieniowania). Resztę miasta dociąga gra w budżecie klatki, tak jak `MapCity.flush(slice, from)` już robi dla komórek.
- Zmiana nie może dać dziur ani pustej klatki przy starcie:
  - pierwsza klatka po ekranie ładowania wygląda w zasięgu wzroku tak jak dziś;
  - klatka referencyjna i migawka NPR bez zmian.
- Wczytanie zapisu daleko od startu (np. Nabrzeże) czeka na pierścienie wokół miejsca z zapisu, nie wokół startu nowej gry.
- `city-map`, `walk-grid`, `WORLD_SCENERY` i części engine dalej czytają całe miasto. To kroki A2, C i B2. Jeśli któraś z nich blokuje etap `city` tak, że B1 nic nie daje, zatrzymaj się i opisz to w raporcie z pomiarem. Nie przerabiaj ich w tym PR.
- Symulacja się nie zmienia: przebieg Lublina i złoty hash podłogi bez zmian.

## Testy i wzorce
- Testy sesji bez renderera (`packages/app/test`, fałszywy `RenderPort`):
  - `prepare` kończy etap `city`, zanim przebuduje komórki spoza pierścieni;
  - komórki spoza pierścieni dochodzą w kolejnych klatkach;
  - wczytanie zapisu daleko od startu czeka na pierścienie z zapisu.

  Testy padają bez zmiany.
- e2e: weryfikator #1371 zastrzegł, że przy B trzeba je puścić. Lokalnie uruchom spec rozruchu i spec migawki NPR i budżetów, przez `pnpm e2e e2e/<spec>.spec.ts` (najpierw `pnpm build`). Pełny zestaw puści CI.
- Pomiar: `pnpm bench:ab` origin/main i gałąź, pary przeplatane. Mierz czas etapu `city`, czas do pierwszej klatki gry i heap. To główny cel, więc podaj liczby.
- Wzorce:
  - Unreal World Partition: blokujące wczytanie komórek wokół źródła strumieniowania przed startem, a reszta strumieniowana w tle;
  - Time Slicing / budżet klatki (Game Programming Patterns, Update Method);
  - ekran ładowania z postępem.

  Różnice opisz w ADR-0115, w nowej sekcji „Wykonanie (B1)”.

## Bramki
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy app, engine i sim.
- `pnpm exec vitest run tools/code-health`.
- `hashes:check`, test dwóch równych przebiegów Lublina.
- Skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`).
- Każdy nowy test lokalnie poniżej ok. 5 s.

## Commity i raport
Commity w Conventional Commits po polsku, bez prefiksu `wip`. Każdy commit kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Zmiana widoczna dla gracza (krótsze ładowanie) dostaje plik w `changelog.d/`.

Raport po polsku zapisz w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b1-raport.md:
- pomiar każdej części `prepare` przed zmianą;
- liczby przed i po;
- testy i e2e;
- czy przebieg się zmienił;
- czego nie sprawdzono;
- gałąź i SHA.
