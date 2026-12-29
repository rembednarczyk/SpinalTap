Przy dojeździe do Alchemii gra nie staje już na chwilę. Budynek, wnętrze i towar sklepów powstają po kawałku, zanim je widać. Na telefonie nie zmierzono.

Naprawia: G-2265

**Zmiana**
- Praca idzie w kawałku klatki (8 ms): bryła, piętra i wnętrze od 120 m przed miejscem, w którym widać bryłę, potem towar od 80 m przed wnętrzem.
- Od razu w całości jak dotąd: pierwsza klatka, skok ponad 30 m (metro) i gra krokowana ręcznie. Wejście przed końcem budowy dokańcza resztę w tej klatce.
- Po odejściu budowa staje, po powrocie idzie dalej.

**Pomiar** (bez karty, `full,elewacje`, na #2201, mediana z 3 par na przemian, procesor; `S/alchemia/w`, `tabela.mjs`)

| jazda | przed | po |
|---|---|---|
| najdłuższa klatka | 505 ms | 215 ms |
| bez odśmiecania | 328 ms | 147 ms |
| mediana | 25,4 ms | 25,0 ms |
| klatek ponad 50 ms | 80 | 89 |

Zapas wnętrza na wprost z południa: 125 m przy 14 m/s, 98 przy 40, 40 przy 80. Towar: 69, 38 i 0 m (przy 80 m/s reszta w jednej klatce, 118 ms).

**Dowód.** Test pracy na klatkę pada na main. Siatki co do wartości jak z main. Mutacje: 8 przeżywa w kodzie tylko przeniesionym, 2 zawieszają test. Cztery kadry obejrzane: różnią się ruchome szyldy i pojedyncze piksele.

**Ryzyko.** Krok z towarem raz trwał 298 ms (odśmiecanie w tle). Pamięć wnętrza i towaru zajęta z większej odległości niż dotąd.
