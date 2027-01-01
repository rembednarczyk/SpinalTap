**Dla gracza.** Strażnik obchodzi kolejkę stojących aut bez zawracania w pół drogi. Wróg walczący wręcz podchodzi do Seki, gdy obok niej stanęło auto. Strażnik, którego drzwi radiowozu wypadają w płocie, wysiada i wsiada po drugiej stronie.

**Co się zmienia.**
- G-2344: droga wokół aut sprawdza tylko odcinki, które mogą ją skrócić, a ściany odrzuca najpierw po pudełku. Narożniki leżą na gruncie; na pochyłej ulicy strażnik gubił drogę i chodził tam i z powrotem. Nic nie jest pamiętane między krokami, więc zapis się nie zmienia.
- G-2343: narożnik zastępuje tylko cel w bryle auta.
- G-2345: `police-doors.ts` wybiera drzwi z tego, co stoi przy wozie.

**Dowód** (S = scratchpad, katalog S/obchodzenie).
- 6 aut, 10 scen: najwyższa średnia sceny 0,47 ms, najgorszy krok 5,0 ms (korek-kon2); w innym przebiegu jeden krok 11,7 ms (korek-kon).
- Szpara 0,7 m: cios po 1,6-2,7 s, przed zmianą żadnego w 5 s.
- Trasa 30: drugi strażnik 0,77 m od wezwania zamiast 12,26 m (plot-0, plot-1).
- Testy: `round-cars`, `strike-between-cars`, `police-crew-fence`, `vehicle-exit-prompt`. Złote ślady bez zmian.

**Cel spełniony częściowo.** Pościg poziomu 3 na trasie 27 jest nadal trochę droższy niż na b66f8247f: suma kroków o 5% i 7%, czas procesora o 1% i 4% (jam-e-*). Przed zmianą różnica wynosiła 46%.

**Nie sprawdzono.** Podglądu w grze. Gdy obie strony wozu są zastawione, strażnik wysiada po swojej, jak dotąd.
