ADR-0115, krok B3a (core, sim, app, osm-import): lekki indeks mapy całego miasta i trasa GPS liczona w plasterkach klatki. B3 podzielony na B3a (ten PR), B3b i B3c (plan w ADR-0115 „Wykonanie (B3a)”).

- Trasa GPS liczy się krokami w ułamku klatki (`routeSteps`, zegar przez `GameSessionDeps.workClock`); poprzednia trasa zostaje na ekranie do końca nowej. Wzorzec: Time Slicing / Update Method (Nystrom), jak `LanePlanner` z C1.
- Test linii wygładzania przypina `need` w `clearLine` (uwaga weryfikatora #1387).
- Nowa warstwa kafli `map` (kontrakt `MAP_TILE_LAYERS` w core, generowana w osm-import, 16 plików): `buildCityMap` nie czyta treści chunków. Pliki `chunks` bez zmian.
- ADR-0115 „Wykonanie (B3a)” z pomiarem czytelników kafli, dług B2 uzupełniony liczbami z #1387, ADR-0106 punkt 3.

Liczby (6 par, mediany, main → gałąź): pierwsza daleka trasa 1 klatka 251 ms → 28,5 klatki, najdłuższa 38,5 ms; teleport 192 → 116 ms; setup 1567 → 1371 ms; sterta bez wyraźnej zmiany. Przeglądarka: kafle 792 → 1260 KB przesłane (+460 KB gzip za warstwę `map`).

Dla gracza bez zmian: mapa ten sam SHA-1 co w weryfikacji #1387, trasy jak na main (z poprzednią trasą widoczną do końca liczenia nowej), złoty hash podłogi bez zmian, dwa przebiegi Lublina równe, `hashes:check` i `tables:check` zgodne, skan 4801 → 4801. Sondy mutacyjne 11/12 czerwonych.

Nie sprawdzono: telefon; lokalny e2e smoke przekroczył 90 s w `beforeAll` (gra doszła do HUD), pełne e2e w CI. Do decyzji: LOD mapy dla całego Lublina (warstwa w pełnej rozdzielczości ok. 230 MB tekstu).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
