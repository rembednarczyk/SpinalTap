feat: Seki rusza całym ciałem w chodzie, biegu, ciosach, przewrocie i wstawaniu (ADR-0145)

**Co widać:** barki, plecy, dłonie i stopy Seki idą tak jak w oryginalnych animacjach. Wstając, opiera się na płaskiej dłoni, a nie na czubkach palców. Inne postacie i pozostałe ruchy Seki bez zmian, bit w bit (`packages/engine/test/full-motion.test.ts`). `?ruch=dawny` pokazuje stary ruch.

**Po ocenie obrazu:**
- bieg: głowa wznosi się raz na krok; miednica najwyżej 1,8 cm na klatkę zamiast 2,6 (`ruch/seki/k1.json`, `k5.json`, 60 kl./s);
- wstawanie po powaleniu: głowa najwyżej ok. 10 cm niżej niż w oryginale zamiast 21 (`k0.json`, `k4.json`);
- wstawanie po ogłuszeniu: dłonie szerzej, palce mniej rozłożone;
- wyjście z przewrotu bez zmiany: niższa stopa jest do 2 cm nad ziemią w 8 fazach kroku (`u0.json`), wrażenie podskoku daje cień.

**Dowód:** DO UZUPEŁNIENIA (testy, mutacje, bramki, koszt z `r6.json`).

**Nie sprawdzono:** telefon; powalenie w zwykłej grze (gracz nie jest powalany ciosem). Zasięg ciosu bez zmian (G-2116).

Zrzuty: `ruch/seki/ark-koniec.png`, film: `ruch/seki/film-koniec.mp4`.
