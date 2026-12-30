test: luki po pełnej mocy, Alchemia, torby, plan dnia i kadr pełnej mocy w przeglądarce (G-2270, G-2266, G-2264, G-2258, G-2159, G-2259)

Dla gracza nic się nie zmienia: same testy, kod gry bez zmian.

- **G-2270 Alchemia:** próg skoku 30 m z obu stron, neony lokali i nawierzchnia dachu w siatkach całości.
- **G-2266:** skok gracza także wzdłuż osi x.
- **G-2264:** torba za ścianą traci blask i odzyskuje go po odsłonięciu, a szyld i lampa są sądzone w środku świecącej części.
- **G-2258:** wszystkie pięć miejsc ścian dzielnic.
- **G-2159:** z listy przeżywały już tylko cztery (wyjście do baru, chód celu, powrót na plan dnia, doganianie trasy) i te mają test. „Grunt schodów P-2 na opak” też przeżywa, ale `p2StairY` woła tylko kod testów, więc go pomijam. Reszta pada na main.
- **G-2259:** kadr nadbudów na deptaku idzie pod `?look=full,elewacje`, bez nowego startu gry. Zepsuty shader test podaje po nazwie.

Dowód: `docs/mutacje/luki-po-pelnej-mocy.json`, 22 z 22 padają (GitHub, przebieg 52648919627); @@GLSL@@

@@CZAS@@

Nie sprawdzono: kadru na najwolniejszych maszynach GitHuba.
