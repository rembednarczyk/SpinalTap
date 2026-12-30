test: luki po pełnej mocy, Alchemia, torby, plan dnia i kadr pełnej mocy w przeglądarce (G-2270, G-2266, G-2264, G-2258, G-2159, G-2259)

Dla gracza nic się nie zmienia: same testy.

- **G-2270 Alchemia:** próg skoku 30 m z obu stron, neony lokali i nawierzchnia dachu w siatkach całości.
- **G-2266:** skok gracza także wzdłuż osi x.
- **G-2264:** torba za ścianą traci blask i odzyskuje go po odsłonięciu, szyld i lampa są sądzone w środku świecącej części.
- **G-2258:** wszystkie pięć miejsc ścian dzielnic.
- **G-2159:** test mają cztery mutacje, które nadal przechodziły (wyjście do baru, chód celu, powrót na plan dnia i na trasę). Grunt schodów do P-2 na opak też przechodzi, ale `p2StairY` wołają tylko testy, więc pominięty. Reszta już pada na main.
- **G-2259:** kadr nadbudów na deptaku ładuje `?look=full,elewacje` zamiast samych `elewacje`, bez nowego startu gry. Zmniejszony do 640 × 360, żeby zmieścił się w limicie na wolnych maszynach. Nowa migawka obejrzana.

Dowód:
- `docs/mutacje/luki-po-pelnej-mocy.json`: 22 z 22 padają (GitHub, przebieg 52648919627);
- dwa zepsute shadery (neony na ścianie, hologram karpia) zatrzymują test od razu, z błędem kompilatora w treści;
- czas na GitHubie (przebieg 52652220182, cztery pary): start 50,8-56,0 s (było 59,7-71,1), zdjęcie 31,5-34,4 s (było 43,5-44,1). Migawka zgadza się tam z naszą: różni się do 0,45% pikseli przy limicie 2%.

Nie sprawdzono: pełnego e2e (robi je CI) i najwolniejszych maszyn GitHuba.
