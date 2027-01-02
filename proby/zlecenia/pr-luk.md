# fix(sim): wąski przejazd na łuku Chmielnej, jedno auto jedzie, drugie czeka przed nim (G-2375)

**Dla gracza.** Na ciasnym łuku Chmielnej (-93; 325) auta z naprzeciwka nie wjeżdżają już w siebie. Jedno przejeżdża wąskie miejsce, drugie czeka przed nim. Auto gracza zostawione na łuku zatrzymuje tylko swój pas.

**Przyczyna.** Ustępujący czytał tylko najbliższe miejsce styku, a ono przesuwało się w trakcie jazdy.

**Zmiana.** `traffic-narrows.ts` liczy z pasów i rozmiarów aut odcinki, na których dwa auta z naprzeciwka się nie mieszczą. Kto jest na odcinku, jedzie. Kto na nim stoi i zostawia miejsce, przepuszcza drugiego. Wraki, skręty z końca pasa i tory jazdy bez zmian.

**Dowód** (main → gałąź, te same ziarna; `S/luk2/`, main w `S/luk/`)
- Cicha 1-24: najechania 3 → 0, przejazdy 134 → 134 (`H-cicha24.txt`).
- Łuk, 12 ziaren: 3 → 0, 153 → 152, najdłuższy postój 2 → 10 s (`G-luk.txt`).
- 17 miejsc, ziarna 1-4: 2 → 2, 1332 → 1331, ziarna z postojem ponad 40 s 4 → 4 (`H-miejsca*.txt`).
- Auto gracza w 4 miejscach łuku, 5 ziaren: 2 → 0, 253 → 259, żadnego nowego postoju ponad 40 s (`H-auto*.txt`).
- Gęste kolumny na Chmielnej, 200 prób: 71 → 0, zatory 31 → 0 (`G-zewn.txt`).
- `traffic-narrows-drive.test.ts` pada bez zmiany.

**Przed scaleniem.** Jeden złoty ślad do wpisania (`S/luk/slady.txt`, runda 2), do tego czasu `traffic-golden.test.ts` jest czerwony.

**Nie sprawdzono:** e2e, koszt klatki, radiowóz na sygnale.
