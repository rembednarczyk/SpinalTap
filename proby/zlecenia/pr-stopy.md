Naprawia: G-2056, G-2211

Wstający po ogłuszeniu i po powaleniu opiera się o ziemię dłońmi i butami, zamiast zapadać się w nią.

**G-2211.** Biodra klipu były liczone od stałej długości nóg i od stawu rigu, a nie od nóg postaci i jej modelu. Teraz idą z reguły `hipsOver`, którą miały już klipy śmierci, liczonej od stawu modelu. Nogi podnosi z ziemi ta sama `legsOnGround`, a gdy nogi niosą postać, niższy but stoi na ziemi. Reszta dla szerokich postaci jest w tabeli `LYING_LIFTS` (dwie nowe kolumny, z pomiaru wszystkich 39 postaci).
Najgłębsza skóra przed: Tomo 34,0 cm, Goro 23,7, Kurosawa 16,7, Hina 24,1 (po powaleniu). Po: najwyżej 5 cm na 12 postaciach w obu wstawaniach (`rise-skin.test.ts`; bez poprawki pada 24 z 24). Biodra najwyżej 6 cm na klatkę. Ta sama zmiana podnosi trzymanego w chwycie i leżącego po powaleniu.

**G-2056.** Na main już się nie odtwarza: naprawił to #2136 (G-2072). Dochodzi test na 27 plikach modeli, który bez tamtej poprawki pada (but wisi 5,6-6,5 cm).

**Płoza, bez widocznej zmiany.** Noga z płozą schodzi do podłogi (`treadGround`). Postać z dwoma butami rusza się bajt w bajt jak przedtem (stanie, chód, bieg, skręt, kucanie, siad; trzy postacie).

Czas wstawania i symulacja bez zmian.

Nie sprawdzono: lewa dłoń leżącego ogłuszonego Goro wchodzi w ziemię 8 cm, zanim zacznie wstawać (poza rąk bez zmian, bo wymaga zgody). Spódnice i rękawy nie są w pomiarze.
