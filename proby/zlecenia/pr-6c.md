ADR-0116 etap 6c (część 1): pościg radiowozów za autem graczki.

- Nowy `packages/sim/src/world/police-pursuit.ts`: co 1 s jednostka bez załogi na zewnątrz celuje w przewidywane położenie graczki (`lastKnown + v·T`, `T = min(3 s, d/(v+1))`), kolumną (9 m za graczką, każda następna ranga o 11 m dalej), pasem w jej kierunku.
- Gdy auto graczki stoi, kolumna ustawia się za nim w osi kursu.
- `police-driver.ts`: radiowóz trzyma 6 m za innym radiowozem (inne przeszkody 2,5 m jak dotąd).
- Załoga radiowozu w `engage` wysiada, gdy graczka jest pieszo w 60 m od niego w trakcie pościgu Tessen.
- `wayFrom` przeniesione z `police-call-system.ts` (472 linie).
- Strzały z okna przeniesione do 6c2 (pasażer w aucie nie jest encją z ciałem).

Dowód: `pnpm dowod` na `police-chase` (pada bez zmiany, przechodzi z nią); 13/13 mutacji pada (`docs/mutacje/feat-adr0116-6c.json`). Pomiar na Grafie: po 10 s droga pierwszej jednostki kończy się przed graczką (bez zmiany 54 m za nią); po zatrzymaniu radiowóz 20 m za graczką (bez zmiany 61–71 m).

Hash determinizmu bez zmiany (7685856c), schemat zapisu bez zmiany. Bramki sim, core, app zielone u autora.

Nie sprawdzono w przeglądarce. Przy 12 m/s radiowozy nie doganiają graczki (łuki ok. 10 m/s), do strojenia balansu.
