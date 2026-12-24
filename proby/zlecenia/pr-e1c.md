ADR-0114 E1c, część 1: odsiew kosztów startu sesji. Wynik symulacji bez zmian.

## Zmiany
- Indeks mebli trzyma pryzmaty każdego kawałka. Dzięki temu `furnitureClearance` i `clearOfFurniture` przy parkowaniu ich nie przeliczają.
- Siatki 16 m (wzorzec Spatial Partition z Game Programming Patterns, `SpatialHash` z core):
  - nowy `ParkedClash` (`parked-clash.ts`) w `kerbCars`, `stripCars` i końcowym odsianiu `parkedCars`. Dotąd każde nowe auto porównywano z każdym poprzednim, a próby kopiowały całe tablice;
  - `endsOffLanes` przez `byLane`;
  - `bySpot` w barierach;
  - `nearCrowdBlock` w tłumie.
- ADR-0114: sekcja „E1c, część 1”, w tym analiza, co blokuje katalog scenerii per chunk.

## Dowód równości
- Skróty 12 struktur miasta są identyczne po każdym commicie. Złoty hash bez zmian.
- Test `content-culling-e1c.test.ts` porównuje każdą siatkę z pełnym przeglądem:
  - sondy na 0,5, 0,95 i 1,05 zasięgu;
  - te same sondy na krawędziach komórek 16 m;
  - trzy losowe zestawy aut.
- Sondy mutacyjne (zasięg zapytania podzielony przez 3) dla aut, miejsc i bloków dają czerwony test.

## Pomiar
Node, test sesji. Przebiegi naprzemiennie, maszyna obciążona przez innych agentów (load 8–18), więc szum jest duży.

| | przed | po |
|---|---|---|
| `setup` | 2,09–2,30 s | 1,75–2,08 s |
| pamięć po nowej grze | 232,3 MB | 239,4 MB |

Pamięć rośnie o 7 MB, bo pryzmaty mebli są teraz trzymane w indeksie. Do ponownego sprawdzenia przy całym Lublinie.

## Bramki u autora
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck` i `pnpm build` zielone.
- Testy sim, engine, glitch-scan i code-health: 5631 testów, wszystkie zielone.
- Testy app: 700 testów, wszystkie zielone.

## Czego nie sprawdzono
- Pomiaru w przeglądarce.
- Niezależnej weryfikacji: change-verifier jest w kolejce po weryfikacji #1338.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
