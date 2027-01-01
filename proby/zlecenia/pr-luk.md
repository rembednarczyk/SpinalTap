# fix(sim): wąski przejazd na łuku Chmielnej, jedno auto jedzie, drugie czeka przed nim (G-2375)

**Dla gracza.** Na ciasnym łuku Chmielnej (-93; 325) auta z naprzeciwka nie wjeżdżają już w siebie. Jedno przejeżdża całe wąskie miejsce, drugie staje metr przed nim.

**Przyczyna.** Ustępujący czytał tylko najbliższe miejsce styku w zasięgu hamowania. Na łuku to miejsce przesuwało się w trakcie jazdy i auto stawało w torze drugiego.

**Zmiana.** `traffic-narrows.ts` liczy z geometrii pasów i rozmiarów aut odcinki, na których dwa auta z naprzeciwka się nie mieszczą. Kto jest na odcinku, jedzie. Gdy dojeżdżają razem, decyduje istniejące `goesFirst`. Wraki, omijanie Seki, skręty z końca pasa i tory jazdy bez zmian.

**Dowód** (main → gałąź, te same ziarna; pliki w `S/luk/`)
- Cicha, ziarna 1-24: najechania 3 → 0, przejazdy 134 → 134 (`m-cicha12.txt`, `m-cicha24.txt`, `r-cicha24.txt`).
- Łuk, 12 ziaren: 3 → 0, przejazdy 153 → 153, najdłuższy postój 2 → 9 s (`[mr]-zakr.txt`).
- 17 miejsc z wąskimi odcinkami, ziarna 1-4: najechania 2 → 2 (oba na pl. Zamkowym), przejazdy 1332 → 1332, postoje ponad 40 s 4 → 4 (`[mr]-miejsca*.txt`).
- Sztuczne kolumny do 6 aut z obu stron, 3000 prób: najechania 24 → 0, zatory 5 → 0 (`[mr]-sonda100.txt`).
- `traffic-narrows-drive.test.ts` pada bez zmiany, przechodzi z nią.

**Przed scaleniem.** Jeden złoty ślad do wpisania (`S/luk/slady.txt`), do tego czasu `traffic-golden.test.ts` jest czerwony.

**Nie sprawdzono:** e2e, koszt klatki, miejsca bez wąskich odcinków.
