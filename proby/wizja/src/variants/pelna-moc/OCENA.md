# Pełna moc: ocena drugiego dyrektora artystycznego

## Stan zastany (22.12, 15:33)
**Werdykt: robi wrażenie rzemiosłem, ale zgubił NOC.** Na miniaturze 200 px dzisiejsza gra to czerń z kilkoma mocnymi plamami, a „Pełna moc” to równa, śliwkowa mgiełka na całej powierzchni. Pomiar (jasność po gammie, udział pikseli):

| kadr | cień (<0,12) dziś → zastane | środek | jasne | fiolet i róż na obrazie |
|---|---|---|---|---|
| mega | 52% → 7% | 41 → 74% | 5 → 17% | 19 → 59% |
| zdobienia | 27% → 3% | 42 → 66% | 30 → 29% | 19 → 41% |
| prog | 46% → 3% | 45 → 80% | 8 → 15% | 16 → 59% |
| dachy | 66% → 9% | 30 → 80% | 2 → 10% | 23 → 78% |

Cel karty to około 60% cienia, 30% światła, 10% neonu. Zastany obraz ma prawie wszystko w środku skali.

1. **Klimat.** Zostały: miejsce, szyldy, lampiony, sznury, latarnie, mokre płyty, Seki. Nie zostały: czarne niebo, własne kolory kamienic (klinika ma być szaroniebieska) i czytelne koła światła. Ok. 2500 źródeł sumuje się na każdej ścianie, więc progi światła zlały się w jedną poświatę.
2. **Skok jakości na 200 px.** Widać go w prog i zdobieniach (gzymsy, okna, odbicia). W mega i dachach skok zjada brak kontrastu.
3. **Arkologia.** Pomysł wachlarza dobry, ale z ulicy czyta się jako DIABELSKI MŁYN: szprychy, współśrodkowe świecące łuki, okrągła piasta z dwoma pierścieniami. Okna rozsypane po całości dają szum, pióra są płaskie, brak światła i cienia na bryle.
4. **Dachy.** Wszystko ostre i równie jasne od 20 m do 1400 m. Brak mgły między Starym Miastem a wieżami, plany się sklejają.
5. **Kreska.** Dobra na bryłach. Zła: sieć na tynku obwiedziona z obu stron daje brudny kocioł kresek, Seki ma obrys grubszy niż rysy twarzy, spoiny granitu koralikowe.
6. **Postacie.** Seki ma fioletowe włosy (w grze granatowa czerń z niebieskim rimem), w prog ucięte stopy, choć dziś stoi cała. Na ławce siedzi ktoś w świecącym kombinezonie zamiast przechodnia z gry.
7. **Napisy.** Pisownia polska i japońska poprawna (診療所, 薬局, 質屋, 居酒屋, 銭湯, 焼鳥, 靴修理, 映画館). Nieczytelne z ulicy: TESSEN i KOZIOŁEK COLA na arkologii. Najbliższy szyld w mega to ucięte „SREB”, a w grze wisi tam SETKA KROTEK.

## Co poprawiono (siedem rund zrzutów, 22.12)
1. **Noc i hierarchia światła** (`gl.js`, `niebo.js`, `post.js`): prawie czarne niebo, grafitowe chmury, mgła uliczna o połowę słabsza, cztery wyraźne progi lamp zamiast pięciu niskich, 30% światła zostawia ścianie jej własną farbę, stopa krzywej tonalnej dociąża czernie.
2. **Kreska** (`post.js`): rysowana tylko po jednej stronie krawędzi i drgająca wolno, a nie co piksel. Zniknął węglowy, podwójny obrys. Postacie mają cieńszy tusz, sieć na tynku jest plamą farby bez obwódki, a stiukowe pola między oknami są ostre.
3. **Arkologia** (`arkologia.js`): każde pióro złożone wzdłuż, z twardą połową w świetle księżyca i połową w cieniu z oknami. Usunięte trzy z czterech świecących łuków, dwa neonowe pierścienie i rurki na licu. Lubelska sieć leży teraz w układzie wachlarza, oś to ciepły witraż rozety nad Bramą. TESSEN i KOZIOŁEK COLA dają się przeczytać z ulicy.
4. **Dachy**: podstawy wież toną we mgle, dachówka w nocy chłodna, bliska mgła zdjęta, tablice bez szarego odblasku.
5. **Postacie**: Seki ma granatowoczarne włosy i niebieski rim, stoi cała na tle akwarium Neon Koi. Postać na ławce to przechodzień w różowej bluzce z brązowymi włosami.
6. **Kadry i napisy**: SETKA KROTEK wróciła na miejsce z gry, APTEKA KUSURI wyszła zza latarni, pionowe mega i zdobienia mają ciaśniejszą kamerę.

Pomiar po zmianach (cień / środek / jasne; fiolet i róż): mega 24/63/12; 41%, zdobienia 19/56/23; 27%, prog 18/68/13; 39%, dachy 38/54/6; 44%.

## Koszt (jedna klatka, mapa cienia rysuje się tylko po zmianie kadru)
| jakość | trójkąty | wywołania razem z przebiegami | przebiegi pełnoekranowe |
|---|---|---|---|
| high | 2,27 do 2,74 mln | 125 do 186 | 19 (w tym 11 na poświatę) i jeden przebieg sceny na dwa cele |
| phone | 1,26 do 1,50 mln | 124 do 171 | 19, mniej próbek i mniejsze cele |

## Co nadal słabe
- Cienia jest 18 do 38%, cel karty to 60%. Obraz pozostaje jaśniejszy niż gra.
- Wachlarz z okrągłą osią nadal może się komuś skojarzyć z diabelskim młynem, zwłaszcza w kadrze dachy.
- Wieże po bokach w dachach to proste bryły z równą siatką okien.
- Pasek mgły między Starym Miastem a wieżami jest słabszy, niż planowałem.
- Pionowe mega i prog mają u góry prawie puste niebo.
- W mega SREBRNA KROPLA jest nieczytelna przez skrót, a postać na ławce ma uszy z modelu.
- Twarde koła światła na bruku, znak rozpoznawczy gry, giną w odbiciach.
