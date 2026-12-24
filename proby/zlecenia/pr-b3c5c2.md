## ADR-0115 B3c5c2: tabela tras przez port, warstwa traffic w grze, TRAFFIC_ROUTES z kafli

Drugi krok B3c5c. Gra przestaje liczyć sieć ruchu przy imporcie i czyta ją z kafli; wynik gry równy main (złoty hash, `hashes:check`, `tables:check` 67 tablic bez zmian, bajty kafli i tabeli tras te same).

**Zmiana**
- Core: `MapTilePort` i `MapTileSyncPort` dostają wąskie `routes()`; port gry sprawdza rozmiar i SHA-256 tabeli z indeksem (SHA-256 w czystym JS, `packages/app/src/sha256.ts`, FIPS 180-4, na każdej stronie, z `crypto.subtle` czy bez).
- Sim: slot ruchu (`net`/`tiles`/`own`), warstwa `traffic` jako trzecia warstwa kafla z ponawianiem po błędzie, w pierścieniu szerszym niż treść; `TRAFFIC_ROUTES` z kafli; `byLane`, `onCarLane`, `nearCarLane` nad kawałkami tras (brak kafla daje błąd z nazwą); `piecesMeet` sprawdza koniec trasy; `TrafficTiles.enter` w całości albo wcale.
- Narzędzia: `tools/osm-import` (tile-files, tiles-install, props-build, traffic-bake).

**Wzorce:** Ports and Adapters (wąski port tabeli), Repository/Virtual Proxy (czytnik i duch trasy), Linear Referencing ISO 19148 (kawałki), transakcja „wszystko albo nic” przy wejściu kafla.

**Dowody:** W1 (id, kolejność, dzielnice, trasy jezdne nad rejestrem wokół startu równe main), W2 (16 kafli, każdy z samym swoim pierścieniem, ponad 50 000 punktów, trzech czytelników równych main), trzy procesy z różną kolejnością dają jeden skrót, 19 sond mutacyjnych czerwonych. Import `@seki/sim` 770 → 143 ms.

**Przegląd:** kurator topografii ZGODNE Z UWAGAMI (warunki W5a przed c3, W5b/W4 w c3, W3/W1-rewiry w c4); weryfikator: po pierwszej rundzie NIE PRZYJĘTE (nieatomowe `TrafficTiles.enter`, dwie luki testów), poprawione w e8d75d71, 53de1f19, a5173194; ponowna weryfikacja w toku.

**Bramki u autora:** typecheck, lint, depcheck, code-health, `test:related`, `tables:check`, build, `hashes:check`, `test:rerun sim core app persistence` (4754 testy), `smoke-play` 3/3.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
