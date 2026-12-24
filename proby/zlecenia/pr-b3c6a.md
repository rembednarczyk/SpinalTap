## B3c6a (ADR-0115): czytelnicy całego miasta przy pierwszym użyciu nad częścią kafli

Pierwszy z czterech kroków B3c6 (a: czytelnicy przy imporcie i pierwszym użyciu, b: systemy ruchu, c: auta przy krawężniku, d: rozruch z częścią miasta). Gra dalej wczytuje całe miasto; wynik równy main.

**Zmiany**
- Sylwetka zamku (W7) bierze dane z tablicy pieczonej przez `pnpm map:bake`, pod testem równości tekstu (engine, tylko źródło danych).
- Teren pod 6 wejściami metra pieczony do `metro-ground.generated.ts`: wejścia, perony i narożniki grafu poziomów nie czytają terenu.
- Fasada Trybunału przy Trasie Podziemnej jako liczba `TRASA_FACADE`, porównywana testem z obrysem mapy.
- `emitterMix` (audio) pomija źródło dalsze niż `max` przed odczytem wysokości (wynik ten sam, `falloff` daje tam 0).
- Komentarz w `parked-taken-places.ts` poprawiony (flaga miejsca bez auta zostaje i nic nie robi).
- ADR-0115: „Wykonanie (B3c6a)” i wiersze B3c6a–d w tabeli planu.

**Dowód**
- `first-use-over-ring.test.ts` (ok. 0,9 s): nad pierścieniami startu, Nabrzeża i QUAY metro, `INTERIORS`, `interiorAt`, `kioskAt`, lampy pokoi i Alchemii oraz sylwetka są równe miastu bez odczytu ducha. 8/8 sond mutacyjnych czerwonych.
- Zrzut tych list (z 3388 miksami dźwięku) identyczny z main co do bajtu (391 581 B).
- Sonda modułów: importy 0 duchów; pierwsze użycie z błędem 166/616/618 → 136/571/571 eksportów (reszta to listy scen dzielnic, do B3c6d).

**Wzorce:** World Partition (warstwa zawsze wczytana, pieczone dane dalekiego planu jak HLOD dla sylwetki), Virtual Proxy i duch (PoEAA, Lazy Load), Lazy Initialization; różnice w ADR.

**Bramki:** typecheck, lint, depcheck, code-health, `test:related`, `hashes:check`, złoty hash bez zmian, dwa równe przebiegi Lublina, `tables:check` (67), `orto:diff` 0, skan 4809 → 4809 bez nowych miejsc, `test:rerun sim core app persistence engine` (7167 testów), build. e2e i migawka NPR nieuruchamiane (rozruch i rysunek bez zmian), pełne e2e w CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
