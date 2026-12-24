## Co

ADR-0114 E4 cz.3, lokalność generatora: woda.

- Generator ocenia, czy rzekę kryje już poligon wody (`coveredByWater`), po całym jej biegu. Do tej pory dostawał jednak tylko wody przy budowanych chunkach. Dlatego Podzamcze budowane samo kładło pas Bystrzycy (w1222609708), którego całe miasto nie kładzie.
- `generate.ts`, nowe `waterRings`: do `coveredByWater` trafiają wody wszystkich obszarów z danych.
- ADR-0114 dostaje sekcję cz. 3 z przyczynami obu zależności dalekiego zasięgu: wody i sieci ulic. Sieć ulic per dzielnica zmienia grunt całego miasta, więc idzie osobnym krokiem po decyzji użytkownika.

## Sprawdzone

- Dowód: test na małej mapie w `generate.test.ts` pada bez zmiany i przechodzi z nią.
- `pnpm osm:build --check` zgodny z tablicami. Całe miasto, hashe i migawki bez zmian.
- `pnpm gates`: 7/7.
- Kurator topografii: zgodne. Bystrzyca leży w poligonach wody w 64% przebiegu, a w Podzamczu nie ma ani linii rzeki, ani wody.

## Czego nie sprawdzono

- `scan:tiles --changed`, bo całe miasto się nie zmienia.
