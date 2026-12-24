## Lublin: dzielnica Podwale (ADR-0114, W3/W4) i podział budynków na szwie (T-395)

- Surowy import Podwala: 4 nowe kafle (0,55 MB), mapa 1,21 → 1,36 km²; tablice mapy zatwierdzone przez użytkownika („Zgadzam się”, 17.12).
- T-395: budynek ze środkiem poza mapą dzielony na kawałki per dzielnica (`edgeOutlines`, `withEdgeCuts`); największy zachowuje id, reszta `<id>/<k>`; wygląd i lokale z budynku źródłowego, lokal tylko w kawałku ze swoim punktem; `BUILDING_OVERHANG` bez zmian. VIVO: r5601275 (Podwale, 19,9 m) i r5601275/1 (Podzamcze, 17,2 m), dach −6,5 jak LoD1; `building-cut-loss` VIVO 0.
- W4 `ring:edge`: 0 braków z Podwalem.
- Testy zależne od tablic dopasowane do nowej dzielnicy (building-duplicate, vivo-garage, landuse-bare-podzamcze zawężony do Podzamcza, import-over-ring, tile-registry, orto sections stare-miasto-1-0).
- Topografia: T-395 poprawione, T-399 (taras dachowy VIVO, G-1408), T-400 (klucze celowe).

## Poprawki po weryfikacji r2 i CI
- Testy zależne od tablic dopasowane do Podwala na wszystkich 4 shardach (tiles-hold-session v1706 z nowym kaflem, lane-planner bez zmiany budżetu pętli, tile-entity-ids, generate, props, city-map-squares, ground-readers, street-furniture, traffic-asked, journal-map-settings, tile-registry-parked, traffic-junctions).
- perf(engine): teren jedną siatką na kafel mapy (`terrain-tiles.ts`): Zielona 5A lokalnie 183 → 179 draw calli (budżet 184 bez zmian).

## Sprawdzone
- Kurator topografii r2: PRZYJĘTE (uwagi nieblokujące).
- Dowód podziału (`pnpm dowod`, 9 testów) pada bez zmiany; `pnpm gates` 7/7 (559 s).
- Pomiary: sterta 255,8 → 261,9 MB, skan 6286 → 7026 kluczy (Podwale 739).

## Nie sprawdzone
- Zrzuty Podwala i e2e (CI).
- Pełna lista testów zależnych od tablic: lokalnie wyszukane po id VIVO i podzamcze-2-0; resztę łapie CI.
- Kandydaci w rejestrze: G-1382–G-1385, G-1403–G-1405, G-1408; goły grunt w obrysie garażu w173070505 (G-1414).
