**Dla gracza.** Strażnik obchodzi kolejkę stojących aut i rzadziej zawraca w pół drogi. Wróg walczący wręcz zwykle wchodzi do Seki w szparę między autami od ok. 0,7 m, a przy węższej zwykle czeka przy jej wylocie. Wyjątek: gdy auta stoją skośnie i wejść da się tylko wylotem, do którego nie ma drogi, wróg nadal napiera na auto. Strażnik, którego drzwi radiowozu wypadają w płocie, wysiada i wsiada po drugiej stronie.

**Co się zmienia.**
- G-2344: droga wokół aut sprawdza tylko odcinki, które mogą ją skrócić, a narożniki leżą na gruncie. Sama droga wokół aut nie jest pamiętana między krokami. Załoga radiowozu pamięta tylko, kiedy znów szukać dróg naprzód (co 15 kroków); to nie trafia do zapisu, więc zapis się nie zmienia.
- G-2343: o wejściu w szparę decyduje miejsce Seki. Wróg idzie środkiem od wylotu, gdy auta nie wypchną go z powrotem.
- G-2345: `police-doors.ts` wybiera drzwi z tego, co stoi przy wozie.

**Dowód** (S = scratchpad).
- Szpary 0,5-1,0 m, 1-8 aut, 135 scen kontroli z wypychaniem ciał: ciosy w 108 (main 96), zawrotki 49 (main 35, poprzednia runda 1981). Wynik: S/obchodzenie/r2/w9-a, main: S/v-obch-out/szpara2-v-obch-b.
- Korek 4 i 6 aut, 6 wrogów: krok średnio 1,6 ms, main 7,1 ms (r2/korek-a, korek1-a).
- Trasa 30: drugi strażnik 0,77 m od wezwania zamiast 12,26 m (plot-0, plot-1).
- Testy: `round-cars`, `strike-between-cars`, `police-crew-fence`, `vehicle-exit-prompt`.

**Cel spełniony częściowo.** Pościg poziomu 3 na trasie 27 był w poprzedniej rundzie o 5-7% droższy niż na b66f8247f (jam-e-*).

**Nie sprawdzono.** Podglądu w grze i ponownego pomiaru trasy 27 po ostatniej rundzie. W 192 scenach kontroli ze szparą 0,65-0,75 m i autami skręconymi do 0,03 rad ciosy padły w 141 (main 93), a wróg napierał na auto dłużej niż 200 kroków w 10 (main 18); wynik: S/v-obch2-out/n-h i n-b. Do szpary węższej niż 0,7 m wróg nie wchodzi: uderza dopiero, gdy auta przesuną Seki w jego stronę.
