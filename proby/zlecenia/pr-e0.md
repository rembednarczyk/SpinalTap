ADR-0114 E0: pomiar i kontrakt kafla mapy (decyzja użytkownika 4.12: najpierw skalowanie). Bez zmiany zachowania gry: nowy port jeszcze nic nie używa.

- `tools/bundle-size` (`pnpm bundle:size`): rozmiar paczki JS według obszarów kodu z map źródeł, z testem.
- `MapTilePort` i `MapTileSyncPort` w `packages/core/src/ports/map-tile-port.ts`: kafel 256 m z całymi chunkami ADR-0014, warstwy `chunks` i `props` jako osobne pliki (jak warstwy danych Unreal World Partition), indeks z granicami chunków i SHA-256 plików, `MAP_TILE_FORMAT = 1`, promień ładowania 172 m i zwalniania 236 m. Wzorce: World Partition, Unity Addressables, kafle z/x/y OSM.
- ADR-0114: sekcje „E0: kontrakt” i „E1: podział” (E1a treść poza paczką, E1b struktury liczone leniwie per chunk, E1c strumieniowanie kafli), poprawiona tabela pomiarów.

Pomiary (main 1b89f675):
- paczka JS 10,83 MB min / 3,02 MB gzip; tablice miasta 2,84 / 0,76 MB, potwierdzone buildem z pustymi tablicami (poprzednia liczba 5,5 MB w ADR była błędna, na 147 km² wychodzi ok. 440 MB, nie 850 MB);
- pamięć w node po GC: treść `lublin` +76,5 MB z ok. 300 MB;
- format: JSON z gzipem 748 KB na 16 kafli i parsowanie 18 ms, binarny po gzipie 827 KB i 62 ms, więc JSON.

Bramki lokalnie: typecheck, lint, depcheck, build, testy core i bundle-size (566 testów).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
