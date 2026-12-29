feat: Seki rusza całym ciałem w chodzie, biegu, ciosach, przewrocie i wstawaniu (ADR-0145)

**Co widać:** barki, plecy, dłonie i stopy Seki idą tak jak w oryginalnych animacjach. Wstając, opiera się na płaskiej dłoni, a nie na czubkach palców. Pozostałe ruchy Seki bez zmian, bit w bit (`packages/engine/test/full-motion.test.ts`). `?ruch=dawny` pokazuje stary ruch.

**Po ocenie obrazu:**
- bieg: głowa wznosi się raz na krok; miednica najwyżej 1,8 cm na klatkę zamiast 2,6 (`ruch/seki/k1.json`, `k5.json`, 60 kl./s);
- wstawanie po powaleniu: głowa najwyżej ok. 10 cm niżej niż w oryginale zamiast 21 (`k0.json`, `k4.json`);
- wstawanie po ogłuszeniu: dłonie szerzej, palce mniej rozłożone;
- wyjście z przewrotu bez zmiany: niższa stopa jest do 2 cm nad ziemią w 8 fazach kroku (`u0.json`), wrażenie podskoku daje cień.

**Domknięcie znalazło i poprawiło:** przy 45 kl./s i więcej dłoń po powaleniu odrywała się od razu (testy grały 30 kl./s); po ogłuszeniu miednica skakała 6,3 cm na klatkę przy progu 6; scena pierwszego wybudzenia brała pełny ruch, choć nikt jej z nim nie oglądał, więc wraca do dawnego.

**Dowód:** test reszty obsady (Kaito, Mei: chód, bieg, cios, powalenie) przechodzi tak samo na plikach z main (`ruch/seki/dowod-reszta.log`). Koszt `views.update` na jedną Seki, mediana: bieg 345 na 550 µs, chód 466 na 647 µs (`ruch/seki/koszt.json`, maszyna obciążona). Klipy: 51,5 kB. Mutacje i bramki: DO UZUPEŁNIENIA z `ruch/seki/mut2` i `ruch-gates2`.

**Nie sprawdzono:** telefon; powalenie w zwykłej grze (gracz nie jest powalany ciosem). Zasięg ciosu bez zmian (G-2116).

Zrzuty: `ruch/seki/ark-koniec.png`, film: `ruch/seki/film-koniec.mp4`.
