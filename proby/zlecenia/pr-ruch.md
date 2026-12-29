feat: Seki rusza całym ciałem w chodzie, biegu, ciosach, przewrocie i wstawaniu (ADR-0145)

**Co widać:** barki, plecy, dłonie i stopy Seki idą jak w oryginalnych animacjach. Głębiej ugina kolana, więc głowa jest średnio o 11,5 cm niżej w biegu i 6 cm niżej w chodzie (`ruch/seki/obsada-seki.json`). Wstając, opiera się na płaskiej dłoni. `?ruch=dawny` pokazuje stary ruch.

**Bez zmian:** reszta ruchów Seki bit w bit (`full-motion.test.ts`); Kaito i Mei do 2 mm, ten sam test przechodzi na plikach z main (`ruch/seki/dowod-reszta2.log`).

**Poprawki po ocenie obrazu:** jedno wzniesienie głowy na krok biegu; po powaleniu głowa najwyżej ok. 10 cm niżej niż w oryginale zamiast 21; po ogłuszeniu dłonie szerzej.

**Naprawione w domknięciu:** dłoń po powaleniu odrywała się od razu przy 45 kl./s i więcej; po ogłuszeniu miednica skakała o 6,3 cm na klatkę; dwa cykle importów.

**Migawka:** `rynek-marsz.png` podmieniona i obejrzana, zmieniła się tylko Seki.

**Koszt** na Seki, mediana, obciążona maszyna: bieg 345 na 550 µs, chód 466 na 647 µs (`ruch/seki/koszt.json`). Klipy 51,5 kB.

**Sprawdzone:** @@

**Nie sprawdzono:** telefon; pozostałe migawki (sprawdzi je CI). Zasięg ciosu bez zmian (G-2116).

Zrzuty: `ruch/seki/ark-koniec.png`, film: `ruch/seki/film-koniec.mp4`.
