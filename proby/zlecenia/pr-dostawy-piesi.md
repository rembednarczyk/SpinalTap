fix(sim): auta dostawcze i ludzie na ulicach pieszych nie blokują się nawzajem (G-2283, G-2285)

Dla gracza: rano na ulicach pieszych auto dostawcze nie staje już na dobre przed przechodniem ani przed ludźmi na ławce. Przechodzień schodzi mu z drogi, przepuszcza je i wraca na trasę. Gdy Seki stoi na linii auta, omija ją tylko tam, gdzie nie ma słupków i donic; bez miejsca czeka.

- Przechodzień, który dotyka auta, odchodzi w bok (`systems/ai/van-way.ts`). Siedzących auto mija powoli, własnym łukiem.
- Cztery miejsca ludzi zeszły z linii dostaw. Trzy pary przed ogródkami stoją ok. 3 m dalej (bliżej nie ma miejsca), miejsce przy Olejnej 1 m dalej.
- Objazd Seki czyta bryły ulicy (`systems/traffic-solids.ts`). `vanWay` ma test, że bierze każdy odcinek swojej ulicy.

Pomiar, 18 przejazdów: korki ponad 40 s 6 → 0, żaden ponad 20 s, uderzeń człowieka 0 (`S/dostawy-piesi/przed2.txt`, `po.txt`). Koszt: nowy kod dla przechodniów 6 µs na krok, który trwa ok. 2750 µs (`koszt-funkcji.txt`).
Dowód: `van-people` i `van-round-player` padają bez zmiany (`dowod`). Mutacje: 75 z 79 wykryte (`S/dostawy-piesi-mut3`), pozostałe 4 to gęstość próbkowania linii (2) i warunki, które dublują inny (2).

CI będzie czerwone na jednym złotym śladzie do ręcznego wpisania: traffic-golden „she on Alchemia's ramp, then the end of the deptak's ring” (`slady.txt`). determinism i ślady policji stoją.

Poza tym PR, do decyzji: G-2288 (naprawa zmienia kafle mapy, `g2288-opis.txt`) i G-2284 (wygląd dostaw wynika z decyzji użytkownika z 19.11, `g2284-opis.txt`, `arkusz/arkusz.png`).

Nie sprawdzono: gry w przeglądarce, e2e.
