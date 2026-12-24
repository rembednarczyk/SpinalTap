Krok B3c6d1b z ADR-0115: kolejne części startu symulacji nie czytają treści kafli, które nie są wczytane.

Zmiana:
- katalog strumienia bierze id W-3 i Trasy Podziemnej z pieczonej liczby rzeczy, a szablony robi przy pierwszym pytaniu; nieudane liczenie chunka kafla niczego nie zapamiętuje (k1498);
- graf poziomów (nawigacja Alchemii i W-3) ma pieczoną wysokość terenu pod 27 węzłami;
- `nearGame` układa postaci gry po kotwicy z pieczonym przesunięciem 5,39 m (trzy tablice przez `pnpm map:bake`);
- `StreamCatalog`: szablony, postaci, urządzenia i metro jako funkcje modułu (ADR-0031, 25 → 20 członków);
- test `tile-registry-parked` (B3c6c) sam liczy miejsca postaci gry przed uzbrojeniem ducha, bo `clearOfGame` już ich nie liczy; asercje bez zmian.

Wzorce: World Partition (Unreal), Virtual Proxy i Lazy Load (GoF, PoEAA), Spatial Partition („Game Programming Patterns”), pieczenie z testem równości. Szczegóły i różnice w ADR-0115.

Wyniki:
- odczyty duchów przy `setup` nad startem, Nabrzeżem i QUAY: 141 / 431 / 305 → 141 / 431 / 0; streamer nad trzema punktami 0, W-3 w katalogu 121 → 0, graf poziomów 121/293/305 → 0, `clearOfGame` 0/398/551 → 0/292/0;
- czas `setup` (jeden przebieg sondy): start 1,88 → 1,02 s, Nabrzeże 1,26 → 0,68 s, QUAY 0,45 s → 2 ms;
- wynik gry równy main: złoty hash bez zmian, tablice 67/67, orto 0, skan 4809 → 4809, sonda równości grafu, katalogu, `nearGame` i świata po 60 krokach identyczna;
- paczka +2,2 KB min, +0,7 KB gzip.

Zostaje B3c6d1c (ADR-0115): miejsca tłumu per chunk, `CROWD_BLOCKS`, zasięg szwów i mebli przy krawędzi pierścienia, `bridges` per most, test zera odczytów nad startem i Nabrzeżem.

Bramki: typecheck, lint, depcheck, code-health, test:related (40 plików), test:rerun sim core app persistence (702 pliki, 4873 testy), hashes:check, tables:check, build zielone.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
