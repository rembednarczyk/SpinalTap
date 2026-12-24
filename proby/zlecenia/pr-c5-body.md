ADR-0115, commit 5, część pierwsza (engine). Wzorce: Unreal World Partition (komórki i źródła strumieniowania), budżet pracy na klatkę (time-slicing; Update Method i kolejka zdarzeń z „Game Programming Patterns”), indeks przestrzenny (spatial hash) w `MapCells.touch`. Różnice opisuje ADR-0115 w sekcji „Wykonanie (commit 5, część pierwsza)”.

## Zmiany
- `MapCells.touch` korzysta z indeksu gruntów (`BinIndex`) zamiast przeglądać wszystkie komórki. Uwaga: opis commita b6ce2644 podaje skrócenie sondy ze 111 do 14 s. Pomiar A/B tego nie potwierdził, a poprawka jest w b7a9dc97 i w ADR-ze.
- `MapCity.flush(slice, from)` przebudowuje komórki od najbliższej graczowi; w czasie jazdy metrem liczy od peronu celu. Budżet `frameSlice` (8 ms albo 10% klatki, najwyżej 200 ms) jest wspólny ze `StreetProps`. Ekran ładowania, klatka referencyjna i reset budują całość jak dotąd.
- Czysta funkcja `frameFocus` wyznacza fokus światła i miejsce nazw dla klatki i ma własny test.
- `despawn` mebli przebudowuje stojące przy nich fasady (ADR-0115 §5, `map-city`).

## Pomiary przed → po (NullEngine)
| Moment | Przed | Po |
|---|---|---|
| Skok start → Nabrzeże, synchronizacja | 460 ms | 39 ms |
| Skok, najdłuższy flush | 484–641 ms | 116 ms (79 komórek w 14 klatkach) |
| Pierwsze klatki jazdy metrem, najdłuższy flush | 563 ms | 182 ms |
| Przyjazd metrem | 0 ms | 0 ms |
| Start: synchronizacja / flush | 1,7–1,9 s / 7,0–7,8 s | 1,6–2,2 s / 6,9–7,1 s |

Jedna komórka kosztuje 10–190 ms, więc budżetu 8 ms nie da się dotrzymać w każdej klatce. Kolejny krok to budowa komórki wznawiana po kawałkach gruntu.

## Testy, które padają bez zmiany
- `map-cells-touch`: 3999 odczytów gruntów zamiast mniej niż 40.
- `map-city-slice`: 71 komórek w jednej klatce zamiast 1.
- `map-city-furniture-order`: 6 innych siatek fasad po wyjściu mebli.

## Bramki
- Zielone: typecheck, lint, depcheck, build.
- Testy engine, sim i app: 5620 testów, w tym dwa przebiegi Lublina.
- `hashes:check` zgodny, skan glitchy 329/329 bez nowych miejsc.
- Migawka npr-perf zgodna. Grupa TPP lokalnie przekracza czas `beforeAll` 90 s, tak samo jak na main.
- Sondy przyjęcia z #1349 (r3, v1349 5/5) zgodne.

## Poza zakresem (plan w ADR-0115)
- Fokus cieni i slotów świateł na pasażerze metra: wnętrze wagonu dostałoby światło księżyca, a lampy sufitu straciłyby sloty.
- Fokus po wczytaniu zapisu w wagonie (G-1048).
- `patrol-world` i `drone-world` razem z commitem 6; dalej `room-sound-map`, `far-city`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
