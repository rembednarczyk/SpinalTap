**Gracz widzi:** nic nowego. Ten PR zmienia tylko plan: etap 5 zmierzony, kod zostaje bez zmian.

**Dlaczego bez kodu.** Pominięcie dalekich siatek w buforze geometrii oszczędza rysowanie, ale zmienia obraz. Warunek etapu to 0 pikseli ponad próg 0,2.

| Kadr (806x271, High) | Wywołania przed | Po | Piksele ponad próg 0,2 | Dwa kadry bez zmiany |
|---|---|---|---|---|
| Rynek, noc, deszcz (`rynek-modele`) | 363 | 339 | 0 | 1 |
| Rynek, dzień | 337 | 313 | 0 | 0 |
| Rynek, dzień, zbliżenie | 270 | 251 | 0 | 0 |
| Krakowskie w dal, noc, deszcz | 534 | 498 | 43 | 0 |
| Krakowskie, zbliżenie, noc | 482 | 457 | 92 | 0 |
| Krakowskie w dal, dzień | 495 | 459 | 104 | 0 |
| dach, noc, deszcz | 222 | 190 | 24 | 0 |
| dach, dzień | 224 | 191 | 232 | 0 |
| widok z góry, noc, deszcz | 380 | 367 | 1 | 0 |
| widok z góry, dzień | 340 | 326 | 0 | 0 |
| Krakowskie, szerokie pole widzenia, noc | 609 | 559 | 29 | 25 |
| Krakowskie 1920x1080, noc | 519 | 488 | 626 | 271–352 |

Dwa ostatnie kadry mają za duży szum, żeby rozstrzygały.

**Skąd różnica.** Pominięta siatka zostawia w buforze głębokość 0, jak niebo. Kreska czyta bufor z filtrem dwuliniowym, więc na maszynie bez karty domieszka sąsiada daje dalekiemu pikselowi głębokość tuż przy oku, a z nią tusz. Z próbkowaniem najbliższym w kadrach 806x271 (bez szerokiego pola widzenia) różnic jest 0. Telefonu nie sprawdzono.

**Kto czyta bufor i jak daleko**
- Kreska: gaśnie na 70 m, ale porównuje piksel z sąsiadem dalszym o 7%, więc próg wychodzi 74,9 m, nie 70. Na Rynku i Krakowskim oba progi pomijają te same siatki.
- Cień kontaktowy: gaśnie na 70 m.
- Mokre odbicia, mgła, efekty rozgrywki: nie czytają bufora.
- Kreska próbna (`?look=kreska`, `full`): sięga dalej, w próbie pominięta.

**Koszt sprawdzania** (Node, mediana): 2,4 µs na klatkę przy 173 siatkach, 4,1 µs przy 282. Oszczędność z przelicznika 14 µs na wywołanie: ok. 0,2–0,5 ms.

**Do decyzji.** Etap może wrócić, jeśli wolno raz zmienić kontury na tle nieba. Bufor czyszczony na 1000 m zamiast 0 daje pominięcie bez różnic: 0 pikseli na dachu w nocy i w dzień oraz na Krakowskim w dzień, 1 na Krakowskim w deszczu (tyle co szum). Sama zmiana czyszczenia przestawia 34–593 pikseli (0,02–0,27%).

**Bez zmian:** kod, budżety, migawki NPR, liczba ludzi, aut i dronów, zapis, złote hashe, kontrakty.

**Testy:** bramki zielone (typecheck, lint, depcheck, code-health, testy powiązane, hashe, build). Nowych testów i mutacji nie ma, bo nie ma nowego kodu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
