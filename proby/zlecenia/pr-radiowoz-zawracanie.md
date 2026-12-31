fix(sim): radiowóz nie wypada z ciasnych zawrotek i nie stoi bez końca przy zawracaniu (G-2291, część G-2290 i G-2289)

**Dla gracza**
- G-2291: na końcu ulicy przy (293; 121) wóz obraca się w miejscu, zamiast wyjechać na ścianę. Potrzebował 2,66 m wolnego dokładnie w szczycie łuku, było 2,4 m, więc jechał łukiem ciaśniejszym, niż skręca. Teraz obraca się do 1 m od szczytu. Reguła obejmuje też koniec trasy 27.
- G-2290: gdy wóz stoi 10 s w miejscu zawracania, a wezwanie jest do 70 m, załoga wysiada i idzie pieszo. Na trasach 29, 30 i 82 wóz czekał na auto, które podjechało za nim, a ono na niego.

**Pomiar**, 471 ustawień bez pościgu (`S/radiowoz-zawracanie/przed.json`, `po.json`): dojazdy 400 → 427, postoje ponad 20 s 51 → 26, pchnięcia ponad 0,3 m 45 → 44, średni czas wspólnych dojazdów 31,5 → 31,1 s. Wezwania calls 30 20: 62,2 → 40,8 s i 71,5 → 53,9 s, bez uderzeń.

**Zostaje**
- Seki przy zawracaniu, wezwanie 107-128 m dalej: wóz stoi jak dotąd (m.in. p996, p670, „turn a”).
- Postoje za autem ruchu przed zawrotką, bez udziału Seki: 12 ustawień „stay” i 3 „calls”.
- calls 27 186 2503: 53,1 → 57,0 s, ponad limit sondy (55 s).
- G-2289: biegi z otarciem od 0,5 kJ 12 → 8, najwyżej 1,9 kJ przy (143; -98).

Złote ślady bez zmian. Pościgu Tessena nie mierzono: obie zmiany są w nim wyłączone. Nie sprawdzono: gry w przeglądarce, e2e.
