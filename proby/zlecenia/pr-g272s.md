Strażnik skanu glitchy `green-wall-plastered` (G-272, decyzja użytkownika 19.12: „Wdróż kontrolę green-wall-plastered jako strażnika”).

- Kontrola: budynek albo część z OSM z zielonym `building:colour` i zielonym `roof:colour`, bez `building:material`, to blacha miedziana z patyną (hełm Wieży Trynitarskiej, szczyt wieży ratusza). Kontrola zgłasza takie miejsce, gdy gra maluje jego ściany tynkiem z palety fasad albo zestawu zabytków.
- Zielony: nazwa CSS zieleni albo hex, w którym kanał zielony przewyższa czerwony o ponad 24 i niebieski.
- Na main 0 miejsc (wieża ratusza bierze piasek #d9c08c z przepisu `nowy-ratusz`), więc baseline jest pusty i każde nowe trafienie oblewa skan.
- `wall-materials.test.ts` trzyma przypadki, w których strażnik się odpala (zielone nazwy i hexy, miedź w tynku) i milknie (piasek, szarość, cegła, sam zielony dach).
- Ograniczenie: czyta tylko `frame.style.plaster`, nie widzi stref `upper` ani hełmów z przepisów zabytków.

Dowód: `vitest -t "green-wall-plastered|brick-plastered"` na main z łatką: 2 zielone; nowy test 3/3; `pnpm gates` 7/7 (g272s-gates). Tylko `tools/`, bez weryfikatora.
