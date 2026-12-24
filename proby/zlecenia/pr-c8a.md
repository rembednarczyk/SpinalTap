## ADR-0115 commit 8, część A: katalog liczy chunk przy wejściu

Wzorce: Lazy Load / Virtual Proxy (Fowler, PoEAA), indeks pomocniczy niezależny od treści i Unreal World Partition. Różnice opisuje ADR-0115 w sekcji „Wykonanie (commit 8, część A)”.

### Zmiana
- `StreamCatalog` liczy chunk przy pierwszym pytaniu, razem z wcześniejszymi chunkami jego kafla, bo id w kaflu idą po kolei. Chunki spoza kafli liczą się od razu, jak dotąd. Policzony chunk zostaje w pamięci.
- Klucze postaci całego miasta są w osobnym indeksie (`stream-keys.ts`). Zapis i G-901 dostają te same odpowiedzi co przed zmianą.
- `syncPresence` przy zmianie flag nie liczy już chunków spoza strumienia.
- `osm:props` i `tables:check` padają, gdy figura wypada poza wszystkie chunki. Baza to 0; kontrolę zaproponował kurator w #1365.
- Poprawiony nieaktualny komentarz w `alchemia-pavilion.test.ts`. Usunięty cykl importów.

### Liczby (`bench:ab`)
| Pomiar | Przed | Po |
|---|---|---|
| `Simulation.create` Lublina | 1468–1630 ms | 876–1351 ms |
| Heap symulacji | 132,0 MB | 113,9 MB |
| `setup` sesji z nową grą | bez zmian (−0,3%) | |
| Heap sesji | 235,6 MB | 230,4 MB |

W aplikacji czas `setup` się nie zmienia, bo `city-map` i `walk-grid` nadal czytają treść wszystkich chunków. To jest zaplanowane na następne części.

### Dowody
- Nowy `stream-catalog-lazy.test.ts`: 8 przypadków, ok. 3 s; bez zmiany padają 3. Sprawdza trzy kolejności liczenia oraz wyjście i powrót: ten sam `snapshot()` i te same id.
- Przebieg Lublina: sześć sond daje te same pliki co na main.
- Złoty hash podłogi bez zmian, `hashes:check` czysty.
- Skan glitchy: 4801 → 4801.
- Sondy kuratora z #1355: 30 z 30 równe.

### Następne części (kolejność w ADR)
1. B1: etap `city` czeka na pierścienie.
2. A2: `WORLD_SCENERY` per chunk.
3. C: patrole i drony per chunk.
4. B2: `city-map` i `walk-grid` per chunk.
5. B3: kafle w `MAP_TILE_DRAW_RADIUS`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
