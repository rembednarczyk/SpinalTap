# Karta wizji „Pełna moc”: liczby do przeniesienia (ADR-0143)

Źródło: kod próby `proby/wizja/` na gałęzi `proby/generator-22-12` (nasz własny, wolno przenosić wzory i liczby). Wizja stoi na mapie gry; jej `z` to w grze `−z`. Zlecenie z „Pełnej mocy” zaczyna od tej karty: odstępstwo od liczby wymaga powodu w opisie PR, a odstępstwo widoczne na obrazie wraca do użytkownika (decyzja 24.12).

## Kadry porównania (współrzędne gry)
| Kadr | oko | cel | fov | przesunięcie |
|---|---|---|---|---|
| zdobienia | 327,6 · 0,9 · −83,2 | 320,3 · 1,9 · −72,6 | 65 | 0,27 |
| prog | 321,5 · 0,75 · −73,3 | 316,4 · 1,7 · −93,6 | 62 | 0,24 |
| dachy | 282 · 29 · −82 | 440 · 20 · −92,5 | 62 | 0,24 |
| mega | 340,2 · 0,7 · −92,9 | 420 · 9,5 · −95,4 | 55 | 0,2 |

Fov jest pionowy, w stopniach; oko, bez dopisku, w metrach nad zerem mapy. Przesunięcie to część wysokości obrazu (piony budynków zostają pionowe).

## Obraz całego kadru (`variants/pelna-moc/post.js`)
Kolejność: zasłonięcie, mgła, złożenie z odbiciami, farba, tusz, poświata, film.

- **Farba (blok „gwasz”):** filtr Kuwahary, 8 wycinków, 6 próbek w każdym (4 w wersji lżejszej), promień 3,4 px (2,6) razy skala obrazu, od 60 do 300 m maleje do 0,62. Waga wycinka `1 / (1 + (1800 · wariancja)³)`. Siła na materiał: postacie i napisy zostają czyste.
- **Mgła barwna (blok „vol”):** 30 kroków (16) do 170 m, połowa rozdzielczości (0,34), rozmycie 5 × 5 z głębią. Gęstość `0,25 + 1,3 · smoothstep(0,40, 0,72, szum)`, spadek z wysokością `exp(−y/13)`, światło z siatki · 0,0032, księżyc `#8fa0d8` · 0,0009. Para: 6 słupów po 3,4–5,2 m, łapią kolor szyldów.
- **Mokry bruk (blok „zloz”):** 42 kroki (24), krok rośnie 1,20 (1,36), 5 połowień; w kałuży siła `0,12 + 0,85 · F`, na mokrym bruku `0,05 + 0,62 · F`, `F = (1 − cos)³`; rozmycie w pionie 9 próbek, poziome pasma jak od pędzla, jasność pasma 0,74 albo 1,26. Bez trafienia: niebo.
- **Kolor (blok „film”):** ekspozycja 1,16; nasycenie 1,10; stopa `l / (l + 0,017)`; krzywa `x(2,35x + 0,10) / (x(2,15x + 0,72) + 0,13)`; 30% krzywej S; cienie · (0,96, 0,94, 1,10) + `#14102c` · 0,05; światła · (1,04, 0,985, 1,0); winieta 50%.
- **Tusz:** sylwetka 1,65 px, detal 1,00 px, falowanie 0,62–1,67, kreska tylko po dalszej stronie krawędzi, w oddali barwa mgły (w grze od P1).

## Światło neonów na powierzchniach (`swiatlo.js`, `gl.js`)
- Siatka 262 × 36 × 76 m, krok 1 m, dwie tekstury 3D: kolor z natężeniem i kierunek. Wszystkie szyldy, lampiony, witryny i latarnie wpisane raz, zasłaniane budynkami; liczba źródeł nic nie kosztuje w kadrze.
- Źródło: `(1 − (d/R)³)² / (0,55d² + 0,6)`. Lampion R 3,8 m i siła 0,10; pręt kurtyny R 6 i 0,55 (co trzeci); linia gzymsu R 4,4 i 0,26.
- Na ścianie cztery twarde progi: 0,18 → 0,06; 0,46 → 0,24; 1,18 → 0,46; 3,4 → 0,80. Krawędź przesuwa pędzel (±0,21). 30% światła zostawia ścianie jej własny kolor.
- Cień to plamy śliwki `#443c66`, granatu `#344668` i `#5a3c56`.

## Nadbudowy i okna (`kit/dachy.js`, `kit/detal.js`)
- Kondygnacja 2,95 m. Oś okna ok. 1,45 m, okno łukowe węższe od osi o 0,40 m, parapet 0,75 m (co trzecie od 0,10 m), góra 0,50 m pod stropem, szyba cofnięta 0,14 m, rama 5 cm, ślemię na 0,62–0,66 wysokości, opaska łuku 10 × 7 cm.
- Między oknami słupek stalowy 12 × 9 cm z nitami co 0,36 m, na górze gzyms. Pomost 0,70 m przed ścianą na ażurowych wspornikach, kuta poręcz 0,95 m z prętem co 0,24 m.
- Wyższe piętro cofnięte o 0,70 m i węższe o 20–40%. Na szczycie blaszany dach z rąbkiem co 0,55 m albo oranżeria.
- Oranżeria: ściana 1,70 m, łuk do 2,5 m, 10 pól w łuku, pole co ok. 1,05 m, żebra 2,8 cm i co trzecie 5,5 cm, cokół 0,45 m, złote sterczyny na kalenicy; każda szyba lekko inaczej przechylona.
- Szyba (`materialy.js`): pokój 3 m w głąb (3,6 m w lokalu), lampa na 45% głębokości, trzy progi światła w pokoju, domownik w 42% okien na 0,9 m za szybą, roślina w 20%, kot w 8%, zasłona, skośny połysk szkła.

## Nad ulicą (`nad.js`)
- Kable: 15 pęków po 3–4, zwis `0,35 + 0,035 · długość`. Lampion 23 × 31 cm co 1,55 m, jeden kolor na kabel.
- Kurtyny neonów: pręt co 0,45 m, średnica 10 cm, długość `(1,0 + 3,2..3,6 · q^1,7) · (0,75..1,25)`, q to odległość od osi ulicy (0–1), na lince 9,4–9,8 m nad ulicą, zwis 0,4 m, 2–3 kolory na przemian.
- Linia neonu 0,42 m pod okapem, 0,30 m od ściany, grubość 5 cm.

## Czego z wizji nie bierzemy
- Jasności: w wizji cień to 18–38% kadru, w grze ma być 55–65% (użytkownik, 22.12, „mrok 1 i 2”).
- Postaci: zostają nasze z generatora (ADR-0132). Farba je omija, a barwne światło neonów na nich użytkownik ogląda na zrzucie przed włączeniem.
- Wachlarza Tessenu: zostają dzisiejsze megabudowle.
- Prostych brył poza kadrem i jednej stałej kamery: gra ma działać z każdego miejsca, w dzień i w ruchu.

## Ściana: farba, ubytki, zacieki, sieć (`materialy.js`, tekstury w `gl.js`)
Tekstury są kafelkowe, 1024 px, liczone raz na karcie: szum, pędzel, tynk (normalne i rysy), cegła, dachówka. `P` to metry po ścianie.
- **Farba:** kolor domu · `(0,80 + 0,40 · szum(P/11))`. Dom losuje przesunięcie szumu, więc sąsiedzi mają inne plamy.
- **Zacieki:** szum rozciągnięty w pionie `(x/1,9; y/17)`; od 0,52 do 0,80 kolor schodzi do `· (0,50, 0,46, 0,58)`, czyli w fiolet.
- **Ubytki do cegły:** suma `0,66 · szum(P/11) + 0,28 · szum(P/2,7)`, przy ziemi +0,13 malejące do 2,6 m; twarda krawędź 0,735–0,741, przed nią tynk ciemniejszy o połowę. Cegła 26 × 7,5 cm, `#5a2f33` do `#8a4a3e`, fuga `#6d6470`.
- **Wilgoć u dołu:** od 2,2 m do ziemi ciemniej o 35% i bardziej błyszcząco.
- **Lubelska sieć:** od 4,4–4,8 m w górę, na trzech czwartych domów, wypukła; żebro · 1,36, tło · 0,74.
- **Stiuk** (gzymsy, opaski, bonie): kolor domu zmieszany w 35% z szarością o tej samej jasności, potem jaśniej: opaska · 1,40, gzyms · 1,25, attyka · 1,15, bonie · 0,92; te same fioletowe zacieki.
- **Ściana nadbudowy:** `#3c4668`, `#6a3a4c` albo `#36585c`, rdza `#7a4436`, płyty 1,15 × 1,70 m ze szwem 2 cm.
