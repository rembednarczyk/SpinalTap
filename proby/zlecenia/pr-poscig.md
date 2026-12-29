Naprawia: G-2225

**Dla gracza**
- Auta Tessena w pościgu widzą zaparkowane auta: odsuwają się w pasie, hamują i zwalniają przy tych, które by otarły.
- Radiowóz, przy którego punkcie zawracania staje Seki, cofa do 6 m i zawraca obok, a obrotu, który by ją zgarnął, nie zaczyna.

**G-2225, pomiar** (13 miejsc, 3 ziarna, autem i pieszo; S/poscig/{baza,po2}/hunt*.txt, tabela: poscig-htab.py baza po2)
- Autem: uderzenia w zaparkowane 31 → 7, energia 535,8 → 17,7 kJ; dojście średnio 42,2 → 42,3 s, przy niej jest 32 → 30 z 39 pościgów.
- Pieszo (38 par): 25 → 7, 437,3 → 58,9 kJ; dojście 19,3 → 19,2 s.
- Auta Tessena uderzają w siebie 3 → 8 razy, zwykle do 1,5 kJ, na 3 Maja 2 razy po 26 kJ.

**Część G-2235** (104 ustawienia kontroli #2181; S/poscig/{baza,po3})
- Pchnięcie ponad 0,3 m: 55 → 20, dojazdy 88 → 96. Celu 10 ze 104 nie ma.
- W 22 ustawieniach sonda stawia Seki w bryle wozu albo tuż przy niej (18 z 20 pozostałych pchnięć). W pozostałych 82: 35 → 2.

**Testy zmienione:** `police-turn-short` (wóz może cofnąć do miejsca, w którym już nie wyhamuje), `police-parked-cars` (sprawdzał, że pościg nie widzi zaparkowanych). Złote ślady i hash bez zmian.

**Zostaje:** w pościgu wozy dalej wychodzą szeroko z zakrętów i biją w ściany (112 → 106 uderzeń).

Nie sprawdzono: gry w przeglądarce.
