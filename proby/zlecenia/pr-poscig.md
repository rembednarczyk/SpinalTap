Naprawia: G-2225

**Dla gracza**
- Auta Tessena w pościgu widzą zaparkowane auta: odsuwają się w pasie, hamują i zwalniają przy tych, które by otarły.
- Radiowóz, przy którego punkcie zawracania staje Seki, cofa do 6 m i zawraca obok; obrotu, który by ją zgarnął, nie zaczyna.

**G-2225** (13 miejsc, 3 ziarna; S/poscig/{baza,po2})
- Autem: uderzenia w zaparkowane 31 → 7, dojście 42,2 → 42,3 s, dociera 32 → 30 z 39. Pieszo: 25 → 7, 19,2 → 19,1 s. Pomiar sprzed ostatniej poprawki skrętu przy autach; kontrola na wersji końcowej (13 ulic, 3 ziarna, Seki stoi): energia uderzeń w zaparkowane 430 → 45 kJ, dociera 39 z 39.
- Gorzej: auta Tessena uderzają w siebie 3 → 8 razy. Gdy Seki stoi między rzędami zaparkowanych, pierwszy wóz dochodzi 4-7 s później w 4 z 6 biegów (S/v-poscig-{baza,wt}-H.txt), a w kontroli 13 ulic 7-10 s później w 6 z 39 (3 Maja, Biernackiego, Kapucyńska; S/v2-poscig-{c,b}-K*.txt).

**Część G-2235** (104 ustawienia z #2181; S/poscig/{baza,po4})
- Pchnięcie ponad 0,3 m: 55 → 21 (cel 10), dojazdy 88 → 99.
- Z ruchem ulicznym (36 ustawień kontroli): 27 → 14, najwięcej 4,17 → 2,5 m. W 3 wóz, który dojeżdżał, teraz czeka do końca 60 s. Zderzenia z ruchem 2 → 5: po zawróceniu ociera się przy 1-2 m/s o auto z naprzeciwka.

**Testy**
- Zmienione oczekiwania: `police-turn-short` (wóz może cofnąć), `police-parked-cars` (wymagał, by pościg nie widział zaparkowanych).
- Po kontroli doszły testy podłączeń i siły skrętu przy cofaniu: bez ludzi na liście przeszkód przechodzień za wozem na Szewskiej był pchany 1,0 m.
- Złote ślady i hash bez zmian. Czas kroku, mediana: 696 → 665 µs (S/poscig/czas2.txt).

Nie sprawdzono: gry w przeglądarce, e2e.
