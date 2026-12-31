fix(sim): radiowóz przy przeszkodzie, domknięcie rodziny (G-2203, G-2232, G-2233, G-2234, G-2235, G-2272, część G-2271)

Dla gracza: radiowóz na wezwaniu trzyma się pasa w zakrętach, mija czekające auto bez ocierania, nie wjeżdża w słupki, gdy omija stojącą Seki, i cofa najwyżej 8 m na dojazd. Pościg bez zmian (65 z 65 biegów takich samych).

- G-2203, G-2232: odstęp liczony z położenia wozu, po obu stronach.
- G-2272: jedna granica cofania na dojazd, mapa czytana po torze cofania.
- G-2234: omija osobę tylko tam, gdzie mapa ma miejsce.
- G-2233, G-2235: skręca z wyprzedzeniem o czas uślizgu i liczy, jak daleko go jeszcze znosi.

Pomiar bez pościgu, 359 biegów (`S/radiowoz/przed.json`, `po.json`): uderzenia ponad 2 kJ 11 → 0, biegi z uderzeniem 43 → 14, Słowikowskiego 6 → 8 z 8, czas wspólnych dojazdów 32,4 → 32,4 s. Dowód: 7 plików testów pada bez zmiany.

Zostaje:
- Dojazdy w limicie 299 → 296. Utracone: „turn b staje” 0.3/180 i 1.5/225 (wóz czeka na Seki, przedtem ocierał się o ścianę), trzy z Seki w bryle wozu, calls 74 143 2417 (auto ruchu stoi na drodze), calls 27 186 2417 (56,9 s przy limicie 55 s). Zyskane cztery.
- G-2271, Karłowicza ziarno 57: 0,26 kJ. Powrót przy (896;625): ok. 0,5 kJ, wada terenu.

Złote ślady do wpisania ręcznie, CI będzie na nich czerwone: 10 w police-unit-golden i „a siren coming through” w traffic-golden (`S/radiowoz/slady-po.txt`).

Nie sprawdzono: gry w przeglądarce, e2e.
