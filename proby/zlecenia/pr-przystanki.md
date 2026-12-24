## Przystanki z BDOT10k w imporcie mapy (ADR-0077, etap 1 klas BDOT10k)

Decyzja użytkownika 17.12 („Tak, zleć import wszystkich tak i może”).

- `pnpm gugik:stops` (`tools/gugik/src/extract-stops.ts`): OT_OIKM_P z GeoPackage w cache → `data/gugik/przystanki.json` (40 przystanków w 50 m od chunków); `gpkg.ts` czyta punkty WKB 1 i 4.
- `tools/osm-import/src/bus-stops.ts` (`stopPosts`, `withBdotStops`) zamiast `busStopPosts` w `generate.ts`: para BDOT–OSM w 15 m albo po nazwie w 60 m (pozycja z OSM; z BDOT, gdy słupek OSM na jezdni); przystanek bez pary dochodzi, jeśli nie stoi na jezdni ani w budynku.
- Wynik: 30 par, 9 dodanych (6 w chunkach: Biernackiego 01 i 02, Lublin, Ruska Cerkiew, ul. Ruska, Komunikacja Kubuś), 1 odrzucony (Dworzec Główny, na jezdni). `map:przelicz` zmienia tylko `busStops` w kaflach 1_2, 2_2, 3_-1, 3_1, 4_-1.
- Atrybucja CC BY 4.0 w `data/osm/ATTRIBUTION.md`, mapa kodu, ściąga narzędzi.

Testy: `tools/osm-import/test/bus-stops.test.ts` (6, 1,4 s). Bramki 7/7, `scan:tiles` dotkniętych kafli 347 zielonych, złoty hash bez zmian.
Nie sprawdzono: wygląd w grze (słupków z planu mebli to nie dodaje; strefa bez parkowania przy przystanku), pełny skan i e2e (CI). Przegląd kuratora topografii w toku.
