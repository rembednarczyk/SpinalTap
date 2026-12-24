# Brief B3c5c2 (ADR-0115): wczytanie tabeli tras i warstwy `traffic` w grze, czytelnicy odcinków nad kaflami

Polecenie użytkownika 10.12: łańcuch Lublina B3c5b → B3c5c (c1–c4) → migracja zapisu v58 → B3c6. To jest krok c2 z planu B3c5c w ADR-0115 (tabela „Plan B3c5c (10.12)” i „Uwagi do kolejnych kroków”).

## Start
- Gałąź `feat/mapa-kafle-b3c5c2` od `origin/feat/mapa-kafle-b3c5c` (c1, HEAD c94c6d2a: weryfikator PRZYJĘTE `vb3c5c1-raport.md`, kurator ZGODNE `kb3c5c1-raport.md`). Pod spodem czekają na merge #1513 (B3c5a) i #1528 (B3c5b); orkiestrator poprosi o dołączenie main, gdy wejdą.
- Przeczytaj: ADR-0115 (plan B3c5c, wykonanie c1, uwagi), raporty `skala-b3c5c-raport.md`, `vb3c5c1-raport.md`, `kb3c5c1-raport.md`, `k1528-raport.md`, `v1528-raport.md` w scratchpadzie.
- Nie pushuj. Małe commity, Conventional Commits po polsku, stopka:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, bez amend, `rm` z pełną ścieżką.

## Zakres c2 (ADR)
- Port w core (obszar Architekta, decyzja w ADR-0115 z uzasadnieniem): `MapTilePort` dostaje odczyt tabeli tras. Decyzja orkiestratora: wąska, typowana metoda `routes()` (Interface Segregation; jak istniejące metody warstw), z kontrolą skrótu i rozmiaru z `index.routes`, a nie ogólne `file(name)`. Jeśli znajdziesz mocny powód przeciw, opisz go w ADR i wybierz inaczej.
- Warstwa `traffic` jako trzecia warstwa wejścia kafla (`enterMapTiles` z ponowieniem po błędzie jak treść), slot ruchu jak `tile-slot`.
- `TRAFFIC_ROUTES` z czytnika `TrafficTiles` (import gry przestaje liczyć sieć), przy wczytanym całym mieście wynik co do bitu jak dziś.
- Czytelnicy odcinków przy punkcie (`parked-cars` `byLane`, `crowd` `carSegments`, `barrier-room`) nad kawałkami kafli.
- Zasięg wczytania warstwy `traffic`: domknięcie tras w `TRAFFIC_RANGE.high.radius` od gracza (pierścień warstwy `traffic` szerszy niż treści; warstwa mała).

Wzorce: Ports and Adapters (Cockburn) dla portu, Repository dla tabeli tras, streaming poziomu z pierścieniami (World Partition), Virtual Proxy/duch (PoEAA). Opisz różnice w ADR.

## Warunki (kurator kb3c5c1, weryfikator vb3c5c1, k1528)
- W1: test id, indeksu i dzielnicy z tabeli na ścieżce gry (rejestr z kaflami wokół startu, czytelnicy ruchu) nad podzbiorem kafli; mutacja „z wczytanych chunków” daje czerwony test. Test nie szuka nazw funkcji.
- W2: `byLane`, `carSegments` i `barrier-room` liczą się dopiero z warstwami `traffic` sąsiednich kafli w zasięgu ok. 5 m (wystawanie kawałków do 2,03 m plus zasięg odczytu). Test: równość z main dla każdego kafla, nie dla jednego przykładu.
- `piecesMeet` sprawdza też, że ostatni kawałek kończy się na `row.length` (dane przychodzą teraz przez sieć).
- `TrafficTiles` ma 20 członów (granica zapadki god objectów, ADR-0031): nowe pola i metody idą do osobnej klasy (np. slot ruchu), nie do niej.
- Duch rzuca przy `toJSON`/`console.log`: nie loguj duchów w systemach.
- Kolejność wejścia kafli w trzech procesach (trzy kolejności, ten sam skrót) – z planu c2.
- Pomiar startu (czas do pierwszej klatki albo etap ładowania przed i po, na fałszywym porcie w teście sesji; przeglądarka tylko gdy konieczne).

## Bramki
typecheck, lint, depcheck, `tools/code-health`, `pnpm test:related`, `pnpm hashes:check`, złoty hash podłogi bez zmian (nie aktualizuj go; jeśli się zmienia, opisz i zatrzymaj się), test dwóch równych przebiegów Lublina, `pnpm tables:check`, `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2 przez seki-heavy), build. e2e: tylko spec rozruchu (`pnpm e2e e2e/smoke-play.spec.ts`), jeśli zmienia się ładowanie w app. Nowe testy krótkie (Unit test time: test > 75% z 20 s w tempie maina pada). Limitów nie podnosimy.

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c5c2-raport.md`: decyzja o porcie, zmiany, warunki W1/W2 i reszta z dowodem (mutacje), pomiary, bramki z logami (`scratchpad/b3c5c2/`), czego nie sprawdzono, obszary cudze, uwagi do c3 i c4 (W3: topologia grafu trzymana stale, nie A* ograniczony; W4: w zasięgu gracza żadna trasa jezdna nie prowadzi `then` do ducha). Odpowiedz krótko z commitami i nazwą gałęzi.
