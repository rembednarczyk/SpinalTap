Naprawia: G-1802, G-2135. G-1803 zostaje otwarty.

## Co się zmienia
- **G-1802:** wrak ruchu i stojące auto bez kierowcy radiowóz na wezwaniu objeżdża z lewej po 2,5 s postoju, zamiast stać za nimi do końca. Robi to tylko wtedy, gdy:
  - na jezdni obok nikt nie jeździ z przeciwka: wszystkie ulice wzdłuż pasa, do 7 m od drogi objazdu, są na mapie jednokierunkowe w tę samą stronę (`police-one-way.ts`), od miejsca, w którym staje, do 30 m za przeszkodą;
  - lewy pas jest wolny aż do pełnego powrotu na swój (`wayBack`: `BACK_RATE`, `PASS_SPEED`). Liczą się auta stojące, dojeżdżające do kolejki i jadące z tyłu lewym pasem.
- Gdy ktoś stanie na drodze powrotu, radiowóz zwalnia, staje ok. 2,5 m przed nim i rusza, gdy tamten odjedzie. Przyspiesza dopiero ustawiony prosto na swoim pasie.
- **G-2135:** ta sama reguła dla zaparkowanego radiowozu (G-1799). Na ulicy dwukierunkowej radiowóz czeka za nim.
- Na ulicach dwukierunkowych przy wraku i porzuconym aucie zostaje zachowanie z main.
- Zostają wcześniejsze warunki: ostry zakręt i kolejka do 30 m za przeszkodą, auto w poprzek pasa, auto Seki w pościgu.
- Omijanie jest przeniesione z `police-driver.ts` do `police-round.ts`.

## Gdzie wolno
Źródłem jest kierunek ulic z mapy, sprawdzony na wszystkich 129 trasach ruchu. W miejscach, gdzie mapa pozwala, żadna trasa z przeciwka nie leży na drodze objazdu, poza skrętami na dwóch skrzyżowaniach: trasa 95 (Turystyczna) skręca tam przez miejsce objazdu na 1-3 m (trasa 94 S 333-334, trasa 100 S 289-291). Test czyta co 2 m i tego nie widzi; w 20 przejazdach kontroli z ruchem w tych miejscach radiowóz ani razu nie wyjechał na lewy pas. Szerokość jezdni kierowca sprawdza osobno.
- **Nigdy:** Prusa, Chmielna, 3 Maja, Biernackiego i pozostałe ulice dwukierunkowe, m.in. Krakowskie Przedmieście, Narutowicza, Lubartowska (trasa 12), Królewska, Zesłańców Sybiru.
- **Wolno, w całości albo na odcinku:** Grafa, al. Tysiąclecia, al. Solidarności, al. Unii Lubelskiej, al. Andersa, Mełgiewska, Turystyczna, Lubartowska (trasy 13, 34–36, 47), Ruska, Lwowska, Podzamcze, Wodopojna, ronda Mohyły i Cybulskiego, Świętoduska, Bajkowskiego, Nadstawna, Furmańska, Kowalska, Hipoteczna, Sądowa, Jasna, Karskiego, Ogrodowa, Peowiaków, Probostwo (trasa 109), Czwartek, Nowy Plac Targowy, Sieroca, Podwale (trasy 44 i 63), Zielona, Jezuicka, Olejna, Archidiakońska, Rybna, Cyrulicza (trasa 56), Targowa (71), Kalinowszczyzna (97), rondo Dmowskiego (58, 59, 66, 70, 78).
- Trasa 70 zaczyna się na Biernackiego; wolno na niej dopiero od 813 m, już na Ruskiej, Lwowskiej i dalej.

## Pomiar z ruchem (do 150 s, main → po, ziarna od 101)

| Scena | Przejazdy | Dojechało | Średni czas dojazdu po | Najdłuższy postój | Energia zderzeń |
|---|---|---|---|---|---|
| Grafa, bez przeszkody | 16 | 16 → 16 | 34,8 s (main 34,8) | 3,3 → 3,3 s | 5,5 → 5,5 kJ |
| Grafa S 290, wrak | 8 | 0 → 6 | 66,2 s | 137,1 → 137,1 s | 6,4 → 6,4 kJ |
| Grafa S 290, porzucony sedan | 8 | 0 → 8 | 56,7 s | 130,1 → 27,5 s | 13,0 → 13,0 kJ |
| Grafa S 192, wrak | 6 | 0 → 3 | 51,3 s | 139,1 → 135,1 s | 0 → 0 kJ |
| Grafa S 192, porzucony sedan | 6 | 0 → 4 | 58,7 s | 140,6 → 140,6 s | 0 → 0,7 kJ |
| Prusa S 130, wrak | 4 | 4 → 4 (duchem) | 36,9 s | wynik identyczny | 0 → 0 kJ |
| Prusa S 130, porzucony sedan | 4 | 4 → 4 (duchem) | 38,9 s | wynik identyczny | 0 → 0 kJ |
| Biernackiego S 400, wrak | 4 | 0 → 0 | – | wynik identyczny | 0 → 0 kJ |
| Biernackiego S 400, porzucony sedan | 4 | 0 → 0 | – | wynik identyczny | 0 → 0 kJ |

W objeździe zderzeń 0, a środek auta ani razu nie zszedł z jezdni. „Duchem”: gra odebrała radiowozowi ciało na 5–6 s, tak samo na main. Dojazd za przeszkodą w S 290 jest o 8–9 s dłuższy niż w poprzedniej rundzie tej zmiany (57,3 i 48,9 s), bo lewy pas musi być wolny na dłuższym odcinku, a powrót jest wolny.

### G-2135: wezwania na ulicach dwukierunkowych
Radiowóz jedzie za zaparkowanym, który po minucie wezwania znika z drogi. 8 ziaren na wiersz, main → po.

| Ulica, ruch | Dojechało w 150 s | Postój ponad 60 s | Średni czas dojazdu (tylko ci, co dojechali) | Przejazdy ze zderzeniem | Energia |
|---|---|---|---|---|---|
| Prusa, duży | 8 → 8 | 0 → 0 | 84,2 → 84,2 s | 0 → 0 | 0 → 0 kJ |
| Prusa, mały | 8 → 8 | 0 → 0 | 77,8 → 81,0 s | 4 → 0 | 43,9 → 0 kJ |
| Biernackiego, duży | 6 → 4 | 2 → 4 | 71,9 → 71,6 s | 5 → 0 | 57,6 → 0 kJ |
| Biernackiego, mały | 6 → 6 | 2 → 2 | 56,2 → 71,6 s | 2 → 0 | 18,3 → 0 kJ |
| razem (32) | 28 → 26 | 4 → 6 | | 11 → 0 | 119,8 → 0 kJ |

Reguła zostaje: kosztuje 2 dojazdy na 32, a znika 11 przejazdów ze zderzeniem i 10 postojów nos w nos na lewym pasie (28–128 s). Z 6 długich postojów po zmianie 5 jest 36–44 m za miejscem zaparkowanego radiowozu; ich przyczyny nie sprawdziłem.

Niezależna kontrola powtórzyła 32 wezwania na innych ziarnach: dojazdy 24 → 24, postoje ponad 60 s 8 → 8, przejazdy ze zderzeniem 7 → 0 (81 → 0 kJ), długie postoje na lewym pasie 6 → 0, średni dojazd na Prusa przy małym ruchu 62,9 → 78,5 s. Sprawdziła też 216 scen z autem na lewym pasie na Grafa, Lubartowskiej i al. Tysiąclecia: zderzeń 0, najmniejszy odstęp 1,1 m.

Znikanie zaparkowanego radiowozu to uproszczenie sondy. Z tego miejsca nie ma on drogi do swojego rejonu, więc w grze stałby, dopóki Seki patrzy, a radiowóz za nim czekałby razem z nim. W takiej wersji pomiaru na Prusa i Biernackiego dojeżdża 5 z 32 na main i 0 z 32 po zmianie.

## Dowód
- `pnpm dowod` na `police-one-way`, `police-round-lane`, `police-round-wreck` i `police-round-parked`: padają bez zmiany, przechodzą z nią. Testy stoją na prawdziwych ulicach (Grafa, Prusa, Biernackiego), z autem z przeciwka i bez.
- Mutacje z progami automatycznymi (`--ci`): `docs/mutacje/radiowoz-przeszkody.json` 98/98 zgodnie z oczekiwaniem, w tym dwie dotyczą gęstości szukania i mają przechodzić; `docs/mutacje/g1799.json` 30/30. Wpisy powtórzone w `g1805.json` są usunięte.
- Wszystkie testy `police*`, `traffic*` i `determinism*`: 762/762. Złote hashe i migawki bez zmian względem main.
- `pnpm gates`: 7/7. `tools/test-related/test/select.test.ts` przechodzi.
- Chmielna (trasa 114), 8 przejazdów z ruchem: main i po tak samo, 8 dojazdów, 5 przejazdów ze zderzeniem, 113,5 kJ.
- Nie sprawdzono: e2e.

## Znane ograniczenia
- Grafa S 290, porzucony sedan przy dużym ruchu: na ziarnach kontroli radiowóz dojechał 1 raz na 4 (main 0 na 4), w pozostałych stał do końca pomiaru; przyczyna nieustalona.
- Przy ciele leżącym tuż przed zakrętem Grafa (S 215) radiowóz schodzi z jezdni na ok. 1 s. To omijanie ciał, którego ta zmiana nie obejmuje; nie porównałem go z main.
- Auto, które w ogóle nie hamuje, nadal może uderzyć w radiowóz na lewym pasie (scena wymuszona na jednokierunkowej Grafa).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
