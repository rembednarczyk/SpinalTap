fix(sim): radiowóz nie wypada z ciasnych zawrotek i rzadziej stoi bez końca przy zawracaniu (G-2291, część G-2290 i G-2289)

**Dla gracza**
- G-2291: na końcu ulicy przy (293; 121) wóz obraca się w miejscu, do 1 m od szczytu łuku, zamiast wyjechać na ścianę.
- G-2290: gdy wóz stoi 16 s w miejscu zawracania, a obaj strażnicy mają stamtąd do 60 m pieszo tam i z powrotem, wysiadają i idą na miejsce. Wóz, który ruszyłby sam (na main po najwyżej 13,8 s), dojeżdża jak dotąd.
- Strażnik wraca do drzwi wozu także na zboczu; dotąd szedł prosto w ścianę.

**Pomiar**, 471 ustawień (`S/radiowoz-zawracanie/porownanie.txt`): dojazdy 400 → 423, postoje ponad 20 s 51 → 35, pchnięcia 45 → 45, średni czas 31,53 → 31,52 s, żaden wspólny bieg dłuższy o ponad 3 s. W 22 dojazdach załoga idzie pieszo z 19-38 m; na main te wezwania nie dochodziły do skutku.

**Zostaje**
- 35 postojów ponad 20 s, m.in. p304 240 (ponad 60 m pieszo), p996, p670, „turn a”.
- calls 27 186 2503: dojazd 53,1 → 57,0 s przy limicie sondy 55 s. To skutek tej zmiany: wóz kończy obrót później i przepuszcza jeszcze dwa auta z naprzeciwka.
- Jeden z dwóch strażników bywa zatrzymany przez auto stojące na jego drodze (3 z 19 przebiegów); część wozów po powrocie załogi stoi, dopóki Seki na nie patrzy, i znika z ulicy po jej odejściu.
- G-2289: biegi z otarciem od 0,5 kJ 12 → 10.

**Koszt:** pierwsze szukanie drogi pieszo w nowym miejscu to jednorazowo do ok. 180 ms, kolejne zwykle poniżej 1 ms (`koszt3.txt`).

**Złoty ślad** „a call with no way back from it”: hash 0b8f482cad7d4264 → 9c0ae0047977a5dd, etapy i liczba kroków bez zmian. Przyczyna: `crewWalk` liczy poziom drzwi strażnika na zboczu; po cofnięciu tej jednej linii wraca stary hash (sprawdziła niezależna kontrola).

Nie sprawdzono: gry w przeglądarce, e2e, pościgu Tessena poza testami.
