Naprawia: G-2225

**Dla gracza**
- Auta Tessena w pościgu widzą zaparkowane auta: odsuwają się w pasie, hamują i zwalniają przy tych, które by otarły.
- Radiowóz, przy którego punkcie zawracania staje Seki, cofa do 6 m i zawraca obok; obrotu, który by ją zgarnął, nie zaczyna.

**G-2225** (13 miejsc, 3 ziarna, autem i pieszo; S/poscig/{baza,po2}, poscig-htab.py)
- Autem: uderzenia w zaparkowane 31 → 7, energia 536 → 18 kJ; dojście średnio 42,2 → 42,3 s, dociera 32 → 30 z 39.
- Pieszo (38 par): 25 → 7, 437 → 59 kJ; dojście 19,3 → 19,2 s.
- Gorzej: auta Tessena uderzają w siebie 3 → 8 razy, na 3 Maja 2 razy po 26 kJ.

**Część G-2235** (104 ustawienia z #2181; S/poscig/{baza,po4}, poscig-tab.py)
- Pchnięcie ponad 0,3 m: 55 → 21, dojazdy 88 → 99. Celu 10 nie ma.
- W 22 ustawieniach sonda stawia Seki w bryle wozu albo do 0,3 m od niej: 20 → 18. W pozostałych 82: 35 → 3.

**Testy zmienione:** `police-turn-short` (wóz może cofnąć, gdy już nie wyhamuje), `police-parked-cars` (wymagał, by pościg nie widział zaparkowanych). Złote ślady i hash bez zmian.

**Czas kroku na wezwaniu** (20 prób na zmianę, S/poscig/czas2.txt): najmniejszy 554,9 → 557,8 µs, mediana 696 → 665 µs.

**Zostaje:** w pościgu wozy dalej wychodzą szeroko z zakrętów i biją w ściany (112 → 106 uderzeń).

Nie sprawdzono: gry w przeglądarce, e2e.
