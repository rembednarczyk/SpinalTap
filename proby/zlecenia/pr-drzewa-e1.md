## Drzewa 3D GUGiK, etap 1: wysokość drzew z GUGiK

Decyzja 18.12 (wariant a, tryb nocny): GUGiK daje wysokość drzewom już postawionym, bez nowych drzew.

- `pnpm gugik:drzewa`: arkusz LoD1 2023 czytany strumieniem (8 ze 153 GML), wyciąg `data/gugik/drzewa/<dzielnica>.json` (2366 drzew, 72 KB, w gicie jak inne wyciągi do 10 km², decyzja 13.12; surowe 1,9 GB poza gitem).
- Wysokość drzewa gry: OSM, potem drzewo GUGiK w promieniu 3 m, potem NMPT; działa tylko w ostatnim rozmieszczeniu (`PropsPlan.sizedBy`), żeby reguła koron nie gubiła drzew.
- Wynik: 2337 drzew przed i po w tych samych miejscach, 812 z nową wysokością (mediana +0,5 m, p95 +1,6 m); przesunięty jeden rząd 3 słupków w `krakowskie-0-0` (ok. 0,3 m).
- Promień korony z GUGiK nie stosowany: w danych wynosi stale 0,27–0,29 wysokości (wyliczony, nie zmierzony).
- Atrybucja GUGiK w `data/osm/ATTRIBUTION.md`; nagłówki warstw odsyłają do tego pliku (wybór zalecany, tryb nocny: bez przepisywania wszystkich warstw).
- `props-gen.ts` poniżej limitu linii (wydzielony `furnitureTreeVariant`).

Dowód: testy `tools/gugik/test/trees.test.ts`, `tools/osm-import/test/props-crowns.test.ts`, `tree-heights.test.ts` padają na starym kodzie. Złote hashe bez zmian; zmieniły się skróty warstw props 23 kafli (przeliczone `osm:props`). `pnpm gates` zielone u autora.

Nie sprawdzono: zrzutów wyglądu, e2e (renderer bez zmian), pełnego skanu glitchy (CI). Przegląd kuratora topografii w toku.


Po przeglądzie kuratora (G-1487): strażnik `GUGIK_BY_NMPT = 0.6` w `tree-heights.ts`: wysokość z GUGiK tylko gdy maksimum NMPT−NMT w 3 m to co najmniej 0,6 jej wartości (albo brak NMPT). 14 drzew wraca do NMPT (np. 18,1 → 9,4 m na trawniku), 1001 zostaje przy GUGiK; 2337 drzew w tych samych miejscach. Dane testu `props-crowns` dostały koronę pod drzewem, warunek zaostrzony do 14 m. Mutacje progu i strażnika padają.

## Latarnie w koronach (CI: lamp-in-crown +3), T-404 i T-405
- Nowy `tools/osm-import/src/tree-lanterns.ts` (+ `tree-crowns.json`, sylwetki koron zgodne z rendererem): `furnitureTreeVariant` bierze wysokość z NMPT tylko wtedy, gdy przy GUGiK skan widzi oprawę w koronie, a przy NMPT już nie (miara skanu: 0,85 zasięgu, bez pnia).
- Do NMPT wracają 3 drzewa (T-404): Krakowskie 89;23,6, Podzamcze 692,5;670,5 i 1075,5;530,5. Skan `lamp-in-crown` = 12, baza bez zmian.
- Kurator: pierwsza wersja cofała 11 drzew (UWAGI, T-405); poprawione. Mutacje 5/5, `pnpm gates` zielone. G-1496 (korony szersze niż GUGiK) w rejestrze jako następny krok.
