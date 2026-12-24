ADR-0115, etap B3c5b: sieć ruchu pieczona przy imporcie do warstwy kafla `traffic` i tabeli tras `traffic-routes.json`. Gra jeszcze jej nie czyta (to etap B3c5c), więc wynik gry jest równy main: złoty hash, skróty i warstwy `chunks`, `props`, `map` się nie zmieniają.

**Zależność:** gałąź wychodzi z B3c5a (#1513) i zawiera jego commity. Scalam po #1513, z dołączonym main. Zmiany własne B3c5b to diff względem `feat/mapa-kafle-b3c5`.

**Wzorzec:** linear referencing (ISO 19148). Kawałek trasy w kaflu to przedział [s0, s1] na łańcuchu o stałym id, a trasy są w stałej tabeli w kolejności miasta. To etap kafelkowania danych świata (streaming po kaflach, jak w World Partition z Unreal), z warstwą danych zamiast siatki.

**Zmiany**
- `tools/osm-import`:
  - `traffic-bake.ts`: sieć liczona kodem gry w module runnerze;
  - `traffic-layer.ts`: właściciel kafla, cięcie w punktach trasy, emisja i porównanie;
  - `props.ts`: kontrola równości przed zapisem, więc `tables:check` pada przy różnicy;
  - `build.ts`, `tile-files.ts`.
- Kontrakt w core (`map-tile-port.ts`):
  - warstwa `"traffic"` w `MAP_TILE_LAYERS`;
  - `MapTileIndex.routes`;
  - stała `MAP_TRAFFIC_ROUTES_FILE`;
  - `MAP_TILE_FORMAT` zostaje 1.
  Opisane w ADR-0115.
- `sim`: tylko wystawienie `routeDistrict` z `police-patrol.ts`, bez zmiany reguły.
- Narzędzia: `table-inputs`, `test-related`. Skill `nowa-siatka`.

**Warunki kuratora k1513** (`tools/osm-import/test/traffic-layer.test.ts`)
1. Równość kafli z siecią całego miasta, bajt w bajt. Mutacja `LANE_REACH` czerwieni `--check` i test.
2. Kawałki pokrywają [0, długość] bez luk i nakładek.
3. Odniesienia łańcuchów biorą się z treści, a gra ich nie przelicza.
4. Węzły grafu policji leżą na pasach (≤ 0,01 m).
5. Opis w ADR i skillu.
Sondy mutacyjne: 10/10 czerwonych.

**Pomiary** (16 kafli; Lublin ekstrapolacja ×155)
- Warstwa `traffic`: 172 KB gzip, w Lublinie ok. 27 MB. Gra wczytuje ją tylko z kaflami wokół gracza.
- Tabela tras: 5,7 KB gzip, w Lublinie ok. 0,9 MB trzymane stale.
- Pieczenie trwa ok. 4,6 s z 31 s `osm:props`.

**Bramki lokalne**
- typecheck, lint, depcheck, code-health zielone;
- `test:related` 628 testów, w tym skan glitchy;
- `hashes:check`, `tables:check` (67 tablic), build zielone.
- `test:rerun sim core persistence app` przerwał restart kontenera, więc pełne testy daje CI.

**Do decyzji później:** siatka przestrzenna dla przejść parami w sieci (`isCarriageway`, `junctionJoins` i inne są kwadratowe). Na cały Lublin import liczyłby się godzinami. To zmiana kodu symulacji, więc pójdzie osobnym PR przed kolejną dzielnicą.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
