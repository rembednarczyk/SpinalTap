ADR-0115 B3c8b1: pamięci treści w sim puszczają to, co zrobiły z kafla, gdy kafel wychodzi. Gra dalej nie włącza `release` (B3c8d). B3c8b podzielone na b1–b3 w ADR-0115 (pamięci w ponad 40 plikach).

## Zmiana
- `tilesLeftCheck`: licznik `left` czytany z bieżących tablic przy każdym użyciu (warunek v1663); `keptSince` w rejestrze: kafel, który wyszedł i wrócił między dwoma użyciami pamięci, nie zostawia starej treści.
- `TileMemo` (wartość z chunkami, z których powstała), `lazyHeld` i `byChunk` w leniwych mapach i rekordach.
- Puszczane z kaflem: teren, pomosty (`AROUND`), `LUBLIN_STREET_PROPS`, komórki (nawierzchnie, paski przy krawężniku, drogi zostawione, `ROADS`), `LOT_STAGES`, `LOT_CARS`, `CHUNK_CARS`, pola `WORLD_CHUNKS`, budynki mapy i widoki per chunk.
- app `hud-sync.ts`: minimapa nad kaflem spoza pamięci nie pokazuje poziomu zamiast czytać grunt (z `release` odczyt rzucał).
- Test `tile-memories.test.ts`: każda pamięć b1, sonda `carParks: []`, warunek v1663, `ghostChunk.empty`.

## Sprawdzone
- Mutacje M1–M6 (test sim) i minimapa bez strażnika (test sesji): każda czerwona.
- Sterta w node (start -> wschód nabrzeża, ze zwalnianiem): zysk wobec gry bez zwalniania 9,0 MB na main, 12,3 MB w b1; bez zwalniania bez zmian (243,5 / 243,6 MB).
- `reach:equal` równe, `ring:edge` 0 braków, skan 4809 -> 4809, złoty hash bez zmian, `tiles:measure` 0 odczytów duchów (czas w szumie).

## Nie sprawdzone
- Przeglądarka (gra bez `release`), czas A/B przeplatany, skok klatki przy przeglądzie pamięci po wyjściu kafla.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
