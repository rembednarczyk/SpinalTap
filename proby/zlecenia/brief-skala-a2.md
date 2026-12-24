Zadanie: ADR-0115, krok A2. `WORLD_SCENERY` per chunk: `SceneryCatalog.itemsOf` liczy listę chunka, a nie bierze jej z całej listy miasta.

Stan na main (2596cc25):
- commit 8A (#1371): katalog strumieniowania liczy chunk dopiero przy wejściu;
- B1 (#1376): etap `city` czeka tylko na komórki w 700 m.

Przeczytaj:
- ADR-0115 w całości, zwłaszcza:
  - §5;
  - „Wykonanie (commit 6)”: id widoków nie zależą od listy;
  - „Wykonanie (commit 8, część A)”, a w niej punkty „Gdzie zysk się kończy” i „Do części B i C”;
  - „Wykonanie (B1)”;
- ADR-0114;
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-a2-sceneria-per-chunk` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-a2-sceneria-per-chunk origin/main && pnpm install --offline`
Ciężkie komendy puszczaj przez /home/user/bin/seki-heavy, sondy miasta partiami. Maszynę dzieli agent budujący wygląd radiowozu. Nie pushuj.

## Zakres
- Ustal, kto dziś czyta całe `WORLD_SCENERY`:
  - sim: `SceneryCatalog`;
  - pierwsza synchronizacja `RenderSync` (commit 6);
  - engine: `patrol-world`, `drone-world`, `far-city`, `signage-plan`, `dressing`, `radio-speakers`;
  - testy i narzędzia.

  Zmierz koszt każdego odczytu.
- `SceneryCatalog.itemsOf(chunk)` liczy elementy chunka przy pierwszym pytaniu, z pamięcią podręczną, jak `StreamCatalog` w 8A. Id widoków się nie zmieniają: test porównuje id i treść każdego elementu z obecną listą, dla całego miasta i w trzech kolejnościach liczenia.
- Czytelnicy całej listy w sim przechodzą na per chunk. Czytelnicy w engine to krok C. Jeśli któryś wymaga całego miasta, zostaw mu jawną funkcję „całe miasto”, na przykład `allScenery()` liczone leniwie. Wypisz go w raporcie jako dług dla C.
- Symulacja się nie zmienia: przebieg Lublina, złoty hash podłogi, `snapshot()` i id bytów są te same co na main.
- Przy okazji, uwagi weryfikatora #1376, osobny mały commit:
  - komentarz przy `START_REACH` mówi „w rogach ok. 500 m”, a w aucie z poszerzeniem kadru rogi sięgają ok. 593 m. Popraw komentarz i podaj zapas;
  - test `letGoOfNames` w `CellQueue.within`;
  - test 2 w `start-city.test.ts` buduje same budynki. Dołóż grunt i wodę, żeby sprawdzał wygląd jak po przebudowie całości.
  - Zmiany w engine ogranicz do tych trzech punktów.

## Testy i wzorce
- Testy padają bez zmiany tam, gdzie to możliwe. Przy zmianie czysto wydajnościowej dowodem jest pomiar przed i po, a testy pilnują, że zachowanie się nie zmieniło. Sondy mutacyjne.
- Pomiar `pnpm bench:ab` origin/main i gałąź, pary przeplatane: `Simulation.create` Lublina, `setup` w sesji aplikacji, heap.
- Wzorce:
  - Lazy Load / Virtual Proxy (Fowler PoEAA);
  - Spatial Partition (Nystrom);
  - Unreal World Partition.

  Różnice opisz w ADR-0115, w nowej sekcji „Wykonanie (A2)”.

## Bramki
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy sim, engine i app.
- `pnpm exec vitest run tools/code-health`.
- `hashes:check`, złoty hash podłogi bez zmian, test dwóch równych przebiegów Lublina.
- Skróty struktur liczy sonda `skala-e2t-digest.test.ts`, nie `skala-e1b-digest`, bo ta hashuje `LazyMap` jako pusty obiekt.
- Skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`).
- Każdy nowy test lokalnie poniżej ok. 5 s.

## Commity i raport
Commity w Conventional Commits po polsku, bez prefiksu `wip`. Każdy commit kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Raport po polsku zapisz do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-a2-raport.md:
- kto czyta całe `WORLD_SCENERY`, z kosztem;
- liczby przed i po;
- testy i sondy;
- czy przebieg się zmienił;
- dług dla C;
- czego nie sprawdzono;
- gałąź i SHA.
