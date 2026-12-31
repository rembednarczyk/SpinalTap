fix(sim): radiowóz przy przeszkodzie, domknięcie rodziny (G-2203, G-2232, G-2233, G-2234, G-2235, G-2272, część G-2271)

SZKIC: liczby do wpisania z `S/radiowoz/dom/licz.py przed po5` i `licz.py przed6 po6`.

Dla gracza: radiowóz na wezwaniu trzyma się pasa między łukami, mija czekające auto bez ocierania, nie wjeżdża w słupki, gdy omija stojącą Seki, i cofa najwyżej 8 m na dojazd. Pościg bez zmian.

- G-2232, G-2203: goBy liczy z położenia wozu, po obu stronach.
- G-2272: jedna granica cofania na dojazd, mapa czytana po torze, po którym wóz cofa.
- G-2234: omija osobę tylko tam, gdzie mapa ma miejsce; nie rusza, póki obok jest słupek.
- G-2233, G-2235: skręca z wyprzedzeniem o czas uślizgu i liczy, jak daleko go jeszcze znosi.

Zostaje:
- G-2271, Karłowicza ziarno 57: 0,26 kJ, auto z naprzeciwka, gdy wóz po zawróceniu jest 0,8 m obok linii.
- Powrót przy (896;625): ok. 0,5 kJ, teren 24-34 % w poprzek jezdni (wada mapy).
- Dojazdy, które przedtem kończyły się po otarciu o ścianę (0,8-1,9 kJ) i pchnięciu Seki, a teraz wóz czeka: „turn b staje” 0.3/180 i 1.5/225, p177 180 3.2.

Złote ślady do wpisania ręcznie: police-unit-golden (10), traffic-golden „a siren coming through”.
