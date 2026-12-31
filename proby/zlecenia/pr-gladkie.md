## Co się zmienia
Decyzja użytkownika z 31.12: „zamień też gładkie drzewa” i „zrób (…) dalekie drzewa” (ADR-0143, wiersz P3g-2, punkt trzeci). Tylko w pełnym wyglądzie (`?look=full`) i poza jakością `low`.

- Gładka jedna trzecia drzew z 20.11 staje się drzewami z generatora flory, tego samego gatunku i rozmiaru (`prop-batch.ts`, `treeStyle`).
- Trzeci poziom drzewa od 170 m (`farGrownTree`): pień, sześć ciemnych brył tam, gdzie zbierają się kępy, i 44 duże liście, 224 trójkąty zamiast 2,2-3,2 tys. To samo drzewo stoi w dalekich blokach zamiast gładkiej kuli z 30 trójkątów.
- Kafel ma trzy zakresy indeksów: pełny, rzadszy i daleki. Rzadszy i daleki dzielą resztę mebli kafla, więc nic nie jest zapisane dwa razy. Próg z zapasem 10 m jak dotąd.
- Bez pełnego wyglądu i na `low` zakresy i modele są te same co na main.

## Koszt
Trójkąty zieleni i ogrodzeń w bliskich blokach, przed generatorem flory → z #2238 → teraz:

| miejsce | przed | #2238 | teraz |
|---|---|---|---|
| najgęstsze (968; 637) | 1,39 mln | 1,63 mln | 1,90 mln |
| klinika | 0,87 mln | 1,02 mln | 0,83 mln |
| (558; 126) | 0,98 mln | 1,22 mln | 0,76 mln |

Dalekie bloki: do 194 trójkątów więcej na drzewo (przy 577–1302 drzewach w zasięgu 650 m do 0,25 mln, zanim odpadną bloki poza kadrem).

Pamięć: bliski blok z 197 drzewami ma 3,31 mln wierzchołków zamiast 2,26 mln (ok. 146 zamiast 99 MB), prawie w całości przez zamianę gładkich drzew.

## Sprawdzone
Testy drzew, kafli, kliniki, krzewów, mebli ulicy i code-health, typy i lint. Pokrycie sylwetki dalekiej wersji z bliższą 68–79 % (gładka kula zwykle 50–69 %), jasność 85–96 %. Bryły korony i pień są jednym kawałkiem z każdej sprawdzonej strony.

## Niesprawdzone
Czas klatki na telefonie i na karcie graficznej, skok przy 110 i 170 m w ruchu (płynne przejście to następny punkt P3g-2).
