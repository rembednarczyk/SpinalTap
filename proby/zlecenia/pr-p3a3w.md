Pod `?look=elewacje` (najlepiej `?look=full,elewacje`) zwykłe kamienice i bloki poza 14 frontami centrum mają ubytki tynku do cegły, spękania, wilgoć i rdzę. Im mniej zadbana dzielnica, tym więcej: Stare Miasto 0,5, Podwale 1, Podzamcze 1,3, Dolina Czechówki 1,5, Nabrzeże Bystrzycy 1,75, ±0,25 między domami; granica dzielnic przechodzi łagodnie na 60 m. Sam malunek, bez brył. ADR-0143 P3a-3.

**Zabytki bez śladów:** kościoły, budynki publiczne, domy ze znacznikiem zabytku, miejsca pamięci oraz Rynek 8 i Archidiakońska 3 z rejestru NID (A/267, A/526).

**Dowód:** `facade2077-inserts.test.ts` pada z `cell-plan.ts` z main, przechodzi ze zmianą (S/p3a3w-dowod). Mutacje 306/306 zgodne (S/p3a3w-mut4; automat pominął 48 linii ponad swój limit 40). `pnpm gates` zielone (S/p3a3w-gates2). Pod samym `?look=full` ściany w dwóch kadrach bez różnic; zmieniają się tylko ruchome neony i jedno okno.

**Koszt klatki** (mediana; Podzamcze, Nabrzeże, Rynek; bez karty graficznej; S/p3a3w-koszt, S/p3a3w-koszt2): `high` +3, +5, +9%; `medium` +5, +4, +5%; `low` +4, +3, +3%. Trójkąty, wywołania i pamięć tekstur bez zmian. Podzamcze na `high` mierzone drugi raz, bo w pierwszym biegu jeden przebieg odstawał o 49%.

**Nie sprawdzono:** telefonu i prawdziwej karty graficznej. Ok. 70 domów z adresem w rejestrze zabytków, których mapa nie oznacza (głównie Grodzka, Rynek, Rybna, Krakowskie Przedmieście), ma ślady jak ich dzielnica; to wymaga decyzji.
