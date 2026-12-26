# Próba „głowa”, dalszy ciąg w stylu z karty STYL.md (22.12)
Głowa Moriego (ok. 60 lat, wymyślona osoba) zbudowana kodem w dwóch drogach. W repo nic nie zmieniłem. Render: własny rasteryzator (C i numpy), bez Blendera i bez Babylona.

## Arkusze
- `arkusz_porownanie.png`: Mori dziś, A, B, Seki; przód, trzy czwarte, bok; jedno światło i kadr.
- `arkusz_miny.png`: B, spokój, mrugnięcie, „a”. `miny_A.png`: to samo dla A.
- `arkusz_shader.png`: każda głowa w cieniowaniu jak w grze i w arkuszowym. `arkusz_rozmowa.png`: Mori B i Mori dziś obok Seki, w obu cieniowaniach.
- Obiegi: `A_obieg1..6`, `B_obieg1..7` (oraz `_zbl`), `s1.png`, `s2.png` (sama bryła), `t3.png` (zbliżenie oczu i ust).

## Co zadziałało
1. **Rzeźba z siatki sterującej.** 17 przekrojów po 11 punktów (cm), krzywa sklejana, na to nos, oczodoły, wargi i bruzdy jako pola wysokości. Poprawka to zmiana kilku liczb i daje przewidywalny skutek. Już pierwszy render gołej bryły miał czyste płaty cienia.
2. **Normalne z wygładzonej gęstej rzeźby**, wpisane w wierzchołki rzadkiej siatki. To usuwa poszarpaną granicę cienia. Shader gry liczy z normalnych wierzchołka, więc nie wymaga zmiany.
3. **Mapa cienia twarzy** (szarość 1024 px): narysowane kształty pod nosem, wargą, żuchwą i w oczodole przesuwają próg światła. Wymaga zmiany shadera gry.
4. **Rysunek w centymetrach** (rzut z przodu i z boku), przenoszony na UV. Ten sam kod maluje A i B.
5. Kreski twarzy: trzy na czole, dwie między brwiami, bruzdy, kurze łapki. Okulary do czytania nisko na nosie, więc oczy są odsłonięte. Wszczep w miejscu ucha, dwie płytki na skroni, kabel i dwa porty na szyi (propozycja: stracił słuch, sprzęt służy mu też za stetoskop).

## Zmierzone
| | A: siatka ganger.vrm | B: od zera |
|---|---|---|
| Twarz, trójkąty | 1 072 w pliku, 4 288 po podziale | 3 172 (z szyją i czaszką) |
| Głowa z włosami, okularami i wszczepem | 14 224 | 10 616 |
| Obiegi | 6 | 7 |
| Budowa z teksturą (zajęta maszyna) | 16–25 s | 3–8 s (raz 23 s) |

- Tekstury 1024 px: skóra, mapa cienia, włosy i ucho; oko 768 px. Do złożenia w jeden atlas.
- Całość, z narzędziami i oboma drogami: ok. 40 minut zegara. Arkusz trzech widoków ok. 30 s.
- Otwarcie oka: ganger 3,7 × 2,1 cm, B 2,9 × 0,8 cm.
- A: 259 punktów charakterystycznych. Średnia odległość od rzeźby 1,7 mm przed przyklejeniem, 0,5 mm po nim (95 % wierzchołków do 3,2 mm).

## A i B
**A nie jest niezależna:** cele punktów, przyklejenie i normalne biorą się z rzeźby B. Obieg 1 (bez podziału, przyklejenia i jej normalnych) był wyraźnie gorszy: kanciaste cienie, prześwity skóry we włosach.
- **A:** z daleka równa B. Ma gotowe samogłoski i lepsze wnętrze ust z językiem. Wady: ząbki na granicy cienia przy nosie i policzku, rozmyte kreski przy oku, szwy szyi i tyłu głowy łatane osobno, mrugnięcie wymagało ograniczenia, bo ciągnęło brwi.
- **B:** czystsze kreski i cień, o 25 % mniej trójkątów, jedna siatka z szyją, brak zależności od pliku dawcy. Wady: każdą minę trzeba napisać (są dwie), wnętrze ust jest proste, przy mrugnięciu kreska powieki jest za gruba.
- **Lepsza jest B.** Żadnej drogi nie przerwałem.

## Ocena okiem
- **Dzisiejsza twarz:** B jest wyraźnie lepsza jako Mori. Widać wiek, charakter i zawód; dzisiejszy model to nastolatek w okularach.
- **Grafiki użytkownika:** kierunek trafiony (twardy cień nosa, płat cienia na policzku, szczęka, małe oczy, cienki kontur, mechanika). Do poziomu ilustracji brakuje włosów i ucha.
- **Kształt a shader:** w cieniowaniu gry B dalej jest starszym mężczyzną z tym samym charakterem, więc tożsamość daje kształt z rysunkiem. Dramat robi shader: dzisiejszy rozjaśnia twarz od kamery i gubi płaty cienia. Seki w cieniowaniu arkuszowym też mocno zbliża się do grafik, bez zmiany modelu.
- **Kadr rozmowy:** style różnią się oczami i wielkością głowy (Seki ma większą). Wspólne światło i cień łagodzą różnicę, para czyta się jak dorosły i nastolatka. W cieniowaniu gry gryzą się bardziej, bo Seki jest prawie biała.

## Słabe strony
- Włosy z przodu wyglądają jak karbowany czepiec, z boku mają równe pasy; luźne kosmyki są doklejone. Ucho uproszczone. Szyja długa. Mori wygląda raczej na 50–55 lat.
- Mapa cienia jest rysowana pod światło z przodu i boku. Światła z dołu i z tyłu nie sprawdziłem.

## Nie sprawdzono
Eksport GLB, wagi kości, Babylon, animacja, widok z góry i z dołu, powtarzalność bajtów, próg IoU z sześciu widoków. Cieniowanie „jak w grze” ma wzory z `toon-shader.ts` i progi z `line-art.ts`, a kolory świateł z poprzedniej próby; bez poświaty i świateł sceny.

## Wnioski dla ADR
1. Głowę postaci nazwanej budować drogą B; A zostaje zapasem, gdy potrzebne są wszystkie samogłoski. Dopasowanie do sylwetek nie da takiej twarzy, bo rozstrzygają kształt wnętrza, normalne i rysunek.
2. Karta głowy to przekroje, położenia oczu, nosa i ust oraz rysunek w cm. Czy nowa postać powstanie samą zmianą liczb, trzeba sprawdzić drugą głową (np. młoda kobieta).
3. Stała pętla: goła bryła, rysunek, zbliżenie oczu i ust, miny, kadr obok Seki. Zbliżenie i miny wykryły błędy niewidoczne w pełnym kadrze.
4. Osobna decyzja o renderze gry: mapa cienia twarzy, słabsze dopełnienie od kamery, chłodne światło z tyłu. Daje najwięcej całej obsadzie, więc warto zacząć od niej.
5. Pytanie do użytkownika, rekomendacja: nowe postacie w proporcjach B, Seki bez zmiany modelu, wspólne cieniowanie. Potem ocena, czy zmniejszać oczy obsadzie.

## Uwagi orkiestratora do następnego obiegu (22.12)
- Włosy z przodu mają karbowaną krawędź i układają się w regularne wałki: kosmyki różnej szerokości, wyraźny kierunek czesania, mniej równych pasm z boku.
- Ucho jest płaskim owalem: małżowina z dwoma płatami cienia.
- Kreskowanie na policzkach jest symetryczne i wygląda jak stempel: zostawić po stronie cienia albo usunąć.
- Wiek: dołożyć opadanie powieki i linię żuchwy, celem ok. 60 lat.
- Moduł słuchowy z kablem działa bardzo dobrze i niech zostanie znakiem rozpoznawczym.
