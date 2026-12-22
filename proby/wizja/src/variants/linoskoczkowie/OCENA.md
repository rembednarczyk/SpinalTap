# Ocena drugiego dyrektora: Linoskoczkowie

## Stan zastany (zrzuty z 14:02–14:14, teraz w shots/przed/)
Baza techniczna jest dobra: mokry granit, objętość światła lamp, wnętrza okien. Obraz zawodzi w pięciu miejscach.

1. **Żyrandol jest karuzelą, a nie dzielnicą.** Płomienie świec mają po 40 m, kamienice pod obręczą są czarnymi pudełkami, całość to złota kratka z białymi kropkami. Nic nie mówi, że to 500 m. Megabudowla jest duża w kadrze, ale nie wielka.
2. **Brązowa zupa.** Setki lamp zalewają elewacje równym bursztynem. BIBLIA każe trzymać ciepło tylko w szkle lamp, a resztę oddać srebru i cieniowi. W `prog` cały kadr to jeden ton.
3. **Bliski plan nie istnieje.** W `mega` najbliższa fasada stoi kilkanaście metrów od kamery i jest ucięta po prawej razem z szyldem. W pionie zdobienia znikają zupełnie.
4. **Karp jest clipartem.** Płaski rysunek z jednego drutu na środku fasady Koi. Pomysł wariantu to wiszenie, a najważniejszy znak ulicy jest przyklejony do ściany.
5. **Zdobienia szumią.** Sieć w polach ma oczka po 40 cm, z ulicy wygląda jak zmięta folia. Sgraffito z plamistą maską robi z tynku kamuflaż. Biała winorośl wygląda jak bazgroł kredą.

Mniejsze: plansza za trolejbusem nieczytelna; wspornik zasłania RAMEN, listki zasłaniają KLINIKA; w `dachy` linoskoczka tonie za szklarnią, prawy maszt ucięty; `dal` w miniaturze czyta się tylko jako jasna plama z czerwonym autobusem. Polskie znaki w napisach poprawne. Konturu, magenty, kanji i szachownicy okien nie ma.

Miniatura 200 px: `mega` rozpoznawalne (żyrandol), `dachy` rozpoznawalne, `prog` i `zdobienia` mogłyby być z dowolnej gry noir.

## Co zmieniono i dlaczego
- **Światło.** Lampy słabsze o jedną trzecią i rzadsze nad środkiem deptaka, księżyc oświetla elewacje bardziej z boku (kierunek światła 47°, tarcza na niebie 21°, świadome oszustwo). Cienie w obróbce filmowej idą w srebro. Zostaje ciepło w szkle i zimny kamień.
- **Żyrandol.** 11 wiszących kwartałów na platformach z siecią stiukową na krawędzi, wieżami z hełmem i gruszką pod spodem. Kamienice mają okna, kondygnacje i kolor. Płomienie zamieniły się w szklane kopuły ze szprosami. Za nim lekka łuna, pod nim ławice chmur. Bliżej o 60 m.
- **Karp.** 13-metrowy lampion z mlecznego szkła i mosiądzu wisi na trzech linach nad deptakiem: łuski na zakładkę, płetwy na promieniach, karminowe łaty. Płaski rysunek usunięty z fasady.
- **Mega, nowa kamera.** Bliżej południowej pierzei. Bliski plan: balkon od spodu, kamienna linoskoczka ze złotą tyczką na kroksztynie, maszkarony z kołami i grubą liną, płyciny z sieci na filarach. Żywy linoskoczek na tle księżyca powtarza pozę posągu.
- **Zdobienia, nowa kamera.** Portal kliniki w środku, chromowane dłonie niosą lampy, żyrandol wypełnia prawy górny róg. Sieć w polach ma dwa razy większe oczka i głębszy relief, tynk bez kamuflażu, winorośl z patynowanego brązu. Szyldy RAMEN, KLINIKA i CHLEB POWSZEDNI odsłonięte.
- **Dachy.** Cały żyrandol w kadrze, linoskoczka na tle nieba.

## Co dalej kuleje
- `prog`: fasada Koi jest spokojnym tłem w jednym brązowym tonie; bohaterem kadru jest karp, a nie sztukateria.
- Megabudowli nie widać w kadrze `prog`.
- Linoskoczkowie balansują w miejscu, nie idą.
- Dalekie okna i lampki będą prawdopodobnie migotać w ruchu; nie ma wygładzania w czasie.
- `mega`: kamienna linoskoczka przy bliskim planie ma uproszczoną, gładką anatomię, a prawa pierzeja w głębi jest ciemna i mało czytelna.

## Koszt klatki (pomiar `renderer.info`, bez karty graficznej, więc bez czasu w ms)
| kadr | high, trójkąty / wywołania | phone, trójkąty / wywołania |
|---|---|---|
| mega | 3,80 mln / 218 | 2,10 mln / 195 |
| zdobienia | 3,94 mln / 207 | 1,88 mln / 169 |
| prog | 3,58 mln / 198 | 2,03 mln / 186 |
| dachy | 4,59 mln / 281 | 2,68 mln / 280 |

- Liczby obejmują całą klatkę z obróbką. 19 przebiegów: scena i 18 pełnoekranowych (AO i rozmycie, objętość i rozmycie, złożenie z odbiciami, głębia ostrości, 6 w dół i 5 w górę poświaty, film). Na phone te same przebiegi.
- Klatka z odświeżeniem mapy cieni: high 7,3-8,6 mln trójkątów i 405-531 wywołań, phone do 5,0 mln i 487. Zdarza się, gdy kamera przejdzie do nowej komórki.
- Budowa sceny blokuje kartę: 11-28 s na obciążonej maszynie testowej.
