fix(sim): auta dostawcze i ludzie na ulicach pieszych nie blokują się nawzajem (G-2283, G-2285)

SZKIC: brakuje części z G-2288, G-2284, podłączenia vanWay (G-2285), mutacji i pomiaru kosztu.

Dla gracza: rano na ulicach pieszych auto dostawcze nie staje już na dobre przed przechodniem ani przed ludźmi na ławce. Przechodzień schodzi mu z drogi, przepuszcza je i wraca na trasę. Gdy Seki stoi na linii auta, omija ją tylko tam, gdzie nie ma słupków i donic; bez miejsca czeka.

- Przechodzień, który dotyka auta, odchodzi w bok (`systems/ai/van-way.ts`).
- Siedzących przy linii auto mija powoli, licząc obrys na własnym łuku.
- Cztery miejsca ludzi zeszły z linii dostaw. Trzy pary przed ogródkami stoją teraz przy końcu tego samego ogródka, ok. 3 m dalej (bliżej nie ma miejsca), jedno miejsce przy ścianie Olejnej jest o 1 m dalej. Liczba ludzi bez zmian.
- Objazd Seki czyta bryły ulicy (`systems/traffic-solids.ts`).

Pomiar, 18 przejazdów (Krakowskie, Jezuicka, Archidiakońska, ziarna 1-6): korki ponad 40 s 6 → 0 (`S/dostawy-piesi/przed2.txt`), po zmianie żaden ponad 20 s, uderzeń człowieka 0 (`po.txt`). Objazd Seki: z 221 dróg w 1905 ustawieniach 6 (Podwale) prowadziło w bryłę albo bliżej niż 10 cm od niej, dziś żadna.
Dowód: `van-people` i `van-round-player` padają bez zmiany (`S/dostawy-piesi/dowod`).

Złoty ślad do wpisania ręcznie, CI będzie na nim czerwone: „she on Alchemia's ramp, then the end of the deptak's ring” w traffic-golden (`S/dostawy-piesi/slady.txt`). determinism bez zmian.

Nie sprawdzono: gry w przeglądarce, e2e, kosztu kroku.
