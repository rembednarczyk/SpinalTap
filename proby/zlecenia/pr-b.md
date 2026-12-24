ADR-0115, commit 6: widoki scenerii chunków z kafli mapy mają id ze slotu kafla: `TILE_VIEW_BASE = 1_000_000_000 + slot × 10_000 + lokalny`. Dodanie kafla nie przesuwa więc id widoków innych kafli. Chunki spoza kafli, w tym podłoga testu determinizmu, zostają przy starych id, więc złoty hash się nie zmienia.

Wzorzec: Hi/Lo (Fowler, PoEAA). Różnica: część „hi” wynika ze współrzędnych kafla. Opis jest w ADR-0115, w sekcji „Wykonanie (commit 6)”.

- Kolejność mebli w `fixed-furniture` i powietrze patroli liczą się po tabeli miasta, nie po id. Skan glitchy bierze id gry.
- Bez zmiany pada 6 z 7 nowych testów sim, test barier całego miasta (5 przesuniętych barier) i nowy test kolejności.
- Sondy kuratora z #1355 (whole, back, ratusz): 0 różnic z 30. Przęsła: 788/788 bez różnic.
- Bramki:
  - typecheck, lint, depcheck: zielone;
  - testy sim, engine i app: 5637 zielonych;
  - skan glitchy: 4802 → 4802;
  - `hashes:check` czysty, złoty hash bez zmian, dwa przebiegi Lublina zielone;
  - build zielony, e2e npr-perf 14/14, migawka bez zmian.
- Pomiar (main / PR):

  | | main | PR |
  |---|---|---|
  | import sim | 1250 ms | 1428 ms |
  | `setup` | 1576 ms | 1562 ms |
  | heap | 235,8 MB | 236,1 MB |
  | etap `city` | 8475 ms | 8581 ms |

- Zostaje na kolejne PR-y (ADR-0115 §10): sloty bytów (commit 7), `patrol-world` i `drone-world` per chunk, auta i tłum.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
