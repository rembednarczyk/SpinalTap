Naprawia: G-2104, G-1399, G-2092, G-2093, G-2094, G-2095, G-2096, G-2097, G-2098

Ręka, która niczego celowo nie dotyka, wisi przy ciele i nie wchodzi w ciało ani w ubranie. Kąt ramienia zależy od miejsca w kroku, a nie od najszerszego miejsca całego cyklu. Dłonie siedzących leżą na udach.

## Przyczyny i zmiany
- **G-2104** (ręce za daleko od ciała): jeden kąt na cały krok musiał minąć najszersze miejsce. `arm-clear.ts` ustawia rękę w każdej klatce według odległości od ciała, które stoi teraz (`body-now.ts`). Przy ruszaniu i stawaniu ręka przechodzi sprzed biodra płynnie.
- **G-2104, zwykły bieg 3,5 m/s** (podstawowe tempo Seki): nogi biegły z klipu już od 2 m/s, a ręce machały proste jak w chodzie. Mają teraz pozę truchtu (`jogArm`, `jogOf` w `arm-room.ts`): ramię w tył, łokieć zgięty 69 do 85 stopni, dłoń przy pasie. Przejście do niej i z niej trwa 0,3 s. Reguła działa od 2 do 5,5 m/s. Ręka z bronią zostaje przy broni.
- **G-2104, ranny idzie**: ręka omijała udo chorej nogi z zapasem trzymanym przez cały krok. Teraz odsuwa się i wraca szybciej (`LIMPS`).
- **G-2104, ranny szybszy niż chód** (Seki poniżej połowy zdrowia, 2,45 do 3,5 m/s): ramię biegnącego, trzymane w tyle, dodawało się do skłonu tułowia z klipu utykania i prawy łokieć sterczał w tył. Ranni mają przy tej prędkości własne ramię (`limpArm`, `pacedArm` w `arm-room.ts`): zwisa ze zgiętego tułowia i lekko się kołysze. Przejście idzie płynnie za tym, jak bardzo postać utyka. Lewa ręka jest z klipu utykania, jak w chodzie rannych. Przy długiej spódnicy (`BodyRoom.long`, z ośmiu mierzonych postaci tylko Hana) obie dłonie odchodzą dalej i wracają wolniej.
- **G-2092, G-2093** (znak): ogłuszenie i skok skręcały ręce do ciała. Pozy podają „o ile od ciała”, a znak stawia jedna funkcja `outBy`. Przy wybiciu ręka wychodzi ze zwisu przez cztery klatki.
- **G-2094** (daleki tłum): telefon, picie i zamiatanie miały ręce w tułowiu.
- **G-2095** (sprint z przodu): dłoń z przodu wymachu idzie do osi, nie na zewnątrz.
- **G-2096** (telefon do chodu): ręce schodzą 1,6 s, wolniej niż reszta pozy.
- **G-2097, ranny stoi**: dwa z trzech klipów zginają się do kolan i machają rękami przez brzuch i uda. Ręce biorą teraz ze spokojnego klipu, dodatkowy skłon jest o połowę mniejszy, a w spodniach obie dłonie opierają się o uda (`hands-on-thighs.ts`). Gdy ranny staje z chodu, dłoń omija udo w drodze na nie (było do 41 mm w nodze przez 8 do 20 klatek, jest do 6 mm przez jedną).
- **G-2097, siad**: dłonie leżą na udach (`restHands`), wcześniej wisiały 9 do 13 cm nad nimi.
- **G-2097, papieros**: klip był ucięty tak, że na szwie pętli lewa dłoń spadała z biodra w trzech klatkach. Koniec klipu przechodzi łagodnie w jego początek.
- **G-2098** (kurtka założona w grze): kąt liczony raz po założeniu ubrania, z grubością mankietu.
- **G-1399** (torba i skrzynka): torba wisi z prawej pięści obok nogi, skrzynka leży poziomo między dłońmi (`carried-load.ts`).
- Ręka obraca się z ciała 1,5 rad/s i trzykrotnością brakującej drogi na sekundę. Wcześniejsze 6 rad/s dawało do 12 cm w klatce.
- `spring-bones.ts`: to samo liczone bez nowych obiektów w klatce (`spring-bones-same.test.ts`).

## Pomiary, main i po
Dłoń i przedramię: najgłębiej w ciele. Skok: najwięcej, ile nadgarstek przechodzi w klatce przy 30 kl./s.

**Ranny stoi, cały cykl klipu (181 klatek, ziarno 1), lewa / prawa, mm**

| postać | dłoń main | dłoń po | przedramię main | przedramię po | skok main | skok po |
|---|---|---|---|---|---|---|
| Kaito | 69 / 67 | 3 / 0 | 64 / 67 | 0 / 0 | 58 / 48 | 39 / 42 |
| Tetsu | 67 / 65 | 2 / 0 | 66 / 65 | 0 / 0 | 57 / 48 | 42 / 41 |
| Kurosawa | 64 / 61 | 1 / 0 | 66 / 72 | 4 / 30 | 56 / 49 | 41 / 40 |
| Hana | 34 / 97 | 0 / 0 | 31 / 55 | 0 / 0 | 51 / 44 | 38 / 34 |
| Seki | 10 / 48 | 0 / 0 | 17 / 55 | 1 / 2 | 52 / 43 | 35 / 39 |
| Mei | 17 / 48 | 0 / 0 | 21 / 52 | 0 / 2 | 49 / 41 | 36 / 34 |

Trzeci klip (ziarno 7): dłoń 0 mm u wszystkich (main do 49), skok 32 do 68 (main 66 do 110). Klip spokojny (ziarno 2): 0 mm, skok do 24 (main do 13).

**Zwykły bieg 3,5 m/s i chód rannego 1,4 m/s, lewa / prawa**

Odstęp to średnia odległość dłoni od ciała i ubrania, w mm. „W ciele” to najgłębsze miejsce, w mm.

| postać | bieg main | bieg po | chód 1,4 po | ranny idzie, odstęp main | odstęp po | w ciele main | w ciele po |
|---|---|---|---|---|---|---|---|
| Seki | 73 / b.d. | 22 / 24 | 26 / 28 | 27 / 31 | 31 / 31 | 31 / 0 | 3 / 0 |
| Mei | 69 / 74 | 25 / 23 | 24 / 26 | 22 / 27 | 30 / 30 | 33 / 9 | 6 / 0 |
| Hina | 53 / 57 | 19 / 18 | 18 / 20 | 17 / 21 | 23 / 23 | 25 / 6 | 4 / 0 |
| Hana | 57 / 65 | 26 / 22 | 28 / 21 | 20 / 44 | 51 / 37 | 58 / 54 | 0 / 5 |
| Ume | 49 / 68 | 15 / 21 | 27 / 26 | 72 / 37 | 55 / 27 | 0 / 0 | 0 / 0 |
| Tetsu | 88 / 93 | 18 / 20 | 25 / 20 | 80 / 36 | 58 / 32 | 18 / 6 | 6 / 0 |
| Kaito | 78 / 81 | 17 / 19 | 23 / 19 | 71 / 34 | 51 / 30 | 26 / 13 | 0 / 0 |
| Kurosawa | 105 / 110 | 17 / 20 | 32 / 26 | 62 / 72 | 73 / 36 | 18 / 0 | 0 / 0 |

- W biegu dłoń jest 0 mm w ciele, a skok nadgarstka to 17 do 30 mm na klatkę (main 29 do 80).
- W chodzie ranni mają ręce szerzej niż na main tam, gdzie main ma dłoń w ubraniu. Wyjątek: prawa ręka Seki, 35 mm wobec 31 na main (pomiar kontroli; w tabeli wyżej 31 i 31), gdzie dłoń nie była w ciele. Średni kąt ramienia widziany z przodu, lewa: Hana i Kurosawa 29 stopni (main 21), Hina i Mei 24 (21), Seki 23 (21). Klip przechyla tułów w bok od chorej nogi, a jej udo wypycha spódnicę.
- Prawa ręka Seki na main, bieg: w tym pomiarze trzyma pistolet, więc b.d. Wartość 31 mm dla rannej pochodzi z pomiaru kontroli z pistoletem w kaburze.
- Ranna Hana ma prawą dłoń do 17 mm w spódnicy przez jedną klatkę innego miejsca cyklu (main 54).
- Zatrzymanie z biegu: nadgarstek do 97 mm w klatce u Kaito, Tetsu i Kurosawy, 51 do 66 u pozostałych. Przed tą zmianą 80 u Seki, 74 u Hany.

**Ranny szybszy niż chód, każda klatka przez 6 s, lewa / prawa, main i po**

Prędkość i rana jak w grze: 2,45 m/s i rana 1; 2,65 i 0,8; 2,97 i 0,5; 3,5 i 1 (tak szybko ranni biegną tylko prowadzeni). Odstęp średni, „w ciele” najgłębsze miejsce dłoni, skok na klatkę, wszystko w mm.

| postać | m/s | odstęp main | po | w ciele main | po | skok main | po |
|---|---|---|---|---|---|---|---|
| Seki | 2,45 | 44 / 47 | 55 / 55 | 11 / 6 | 0 / 0 | 17 / 44 | 38 / 42 |
| Seki | 2,65 | 40 / 43 | 55 / 49 | 20 / 17 | 0 / 0 | 14 / 50 | 32 / 34 |
| Seki | 2,97 | 42 / 53 | 62 / 46 | 13 / 9 | 0 / 0 | 22 / 59 | 41 / 32 |
| Seki | 3,5 | 50 / 62 | 72 / 52 | 13 / 14 | 1 / 0 | 26 / 72 | 46 / 40 |
| Mei | 2,45 | 38 / 43 | 52 / 53 | 12 / 12 | 0 / 0 | 20 / 46 | 33 / 42 |
| Mei | 2,65 | 37 / 41 | 53 / 54 | 23 / 10 | 0 / 0 | 15 / 45 | 38 / 30 |
| Mei | 2,97 | 34 / 49 | 63 / 50 | 17 / 11 | 0 / 0 | 22 / 56 | 38 / 33 |
| Mei | 3,5 | 42 / 59 | 71 / 49 | 21 / 13 | 0 / 0 | 29 / 67 | 42 / 37 |
| Hina | 2,45 | 25 / 32 | 38 / 39 | 9 / 9 | 0 / 0 | 18 / 39 | 31 / 31 |
| Hina | 2,65 | 26 / 30 | 40 / 37 | 20 / 9 | 0 / 0 | 20 / 44 | 23 / 25 |
| Hina | 2,97 | 26 / 37 | 48 / 36 | 13 / 9 | 0 / 0 | 20 / 50 | 33 / 27 |
| Hina | 3,5 | 32 / 45 | 54 / 36 | 16 / 10 | 0 / 0 | 22 / 57 | 32 / 34 |
| Hana | 2,45 | 19 / 45 | 74 / 80 | 71 / 24 | 5 / 3 | 25 / 55 | 56 / 54 |
| Hana | 2,65 | 9 / 54 | 83 / 76 | 74 / 19 | 0 / 0 | 22 / 47 | 57 / 38 |
| Hana | 2,97 | 27 / 44 | 84 / 68 | 71 / 47 | 0 / 1 | 28 / 62 | 55 / 38 |
| Hana | 3,5 | 35 / 61 | 84 / 77 | 63 / 26 | 0 / 0 | 34 / 71 | 55 / 45 |
| Ume | 2,45 | 90 / 41 | 77 / 57 | 0 / 14 | 0 / 0 | 30 / 43 | 37 / 44 |
| Ume | 2,65 | 90 / 42 | 77 / 47 | 0 / 9 | 3 / 0 | 36 / 42 | 38 / 44 |
| Ume | 2,97 | 92 / 44 | 80 / 37 | 0 / 10 | 1 / 0 | 24 / 42 | 33 / 42 |
| Ume | 3,5 | 91 / 44 | 84 / 35 | 0 / 16 | 0 / 0 | 40 / 42 | 40 / 40 |
| Tetsu | 2,45 | 112 / 55 | 86 / 51 | 0 / 0 | 0 / 0 | 36 / 68 | 51 / 54 |
| Tetsu | 2,65 | 116 / 51 | 85 / 49 | 0 / 0 | 0 / 0 | 35 / 58 | 56 / 45 |
| Tetsu | 2,97 | 119 / 60 | 89 / 50 | 0 / 0 | 0 / 0 | 37 / 78 | 44 / 49 |
| Tetsu | 3,5 | 122 / 71 | 92 / 53 | 0 / 0 | 0 / 0 | 44 / 91 | 47 / 51 |
| Kaito | 2,45 | 97 / 51 | 79 / 48 | 0 / 0 | 0 / 0 | 44 / 75 | 57 / 60 |
| Kaito | 2,65 | 101 / 47 | 80 / 46 | 0 / 0 | 0 / 0 | 42 / 60 | 52 / 51 |
| Kaito | 2,97 | 104 / 56 | 82 / 48 | 0 / 0 | 0 / 0 | 41 / 84 | 50 / 54 |
| Kaito | 3,5 | 107 / 65 | 87 / 50 | 0 / 0 | 0 / 0 | 50 / 94 | 51 / 56 |
| Kurosawa | 2,45 | 91 / 88 | 89 / 70 | 0 / 0 | 0 / 0 | 34 / 66 | 34 / 46 |
| Kurosawa | 2,65 | 94 / 89 | 90 / 66 | 0 / 0 | 0 / 0 | 33 / 56 | 38 / 32 |
| Kurosawa | 2,97 | 96 / 95 | 92 / 57 | 0 / 0 | 0 / 0 | 36 / 75 | 39 / 38 |
| Kurosawa | 3,5 | 97 / 103 | 95 / 56 | 0 / 0 | 0 / 0 | 42 / 87 | 42 / 41 |

- Ramię w tył, średnio, prawa ręka przy 2,45 / 2,65 / 2,97 / 3,5 m/s: Seki 18 / 22 / 26 / 27 stopni (zdrowa 21 / 34 / 45 / 41, przed tą rundą 40 / 52 / 61 / 61), Hana 23 / 27 / 36 / 31, Kaito 23 / 27 / 30 / 31, Ume 21 / 26 / 30 / 30. Lewa u tych czterech 14 do 20. Średnio żadna nie jest dalej w tyle niż u zdrowej tej samej postaci; w najdalszej klatce tylko u Ume przy 2,45 m/s, o jeden stopień.
- Skok prawego nadgarstka jest mniejszy niż na main u siedmiu postaci. U Ume przy 2,45 i 2,65 m/s jest o 1 do 2 mm większy; na main jej dłoń wchodzi tam do 14 mm w ubranie.
- **Skok lewego nadgarstka jest większy niż na main** w 29 z 32 wierszy, najwięcej o 35 mm (Hana, 2,65 m/s). Na main lewa ręka się nie odsuwa: w spódnicy uda chorej nogi przechodzą przez dłoń (do 74 mm), a w spodniach ręka stoi dalej od ciała.
- Hana ma ręce wyraźnie szerzej niż na main (68 do 84 mm wobec 9 do 61), bo na main dłoń jest do 74 mm w spódnicy. Jej długa spódnica wylatuje poza dłoń w jednej, dwóch klatkach.
- Poprawka działa też poza tabelą: przy 5 m/s i ranie 1 prawe ramię Seki jest średnio 20 stopni w tył zamiast 37, a skok prawej dłoni 49 zamiast 76 mm; przy 4,2 m/s i ranie 0,5 to 24 stopnie zamiast 52.
- Lekko ranni (rana 0,3), pomiar kontroli: Hana przy 2,45 i 2,65 m/s ma prawą dłoń do 23 i 16 mm w spódnicy przez 6 do 7 klatek z 90. Dotyczy najwyżej przechodniów: Seki z taką raną biegnie 3,185 m/s, a tam dłoń jest najwyżej 4 mm w ciele.
- Chwila zranienia i wyleczenia w biegu wobec poprzedniej wersji tej gałęzi: zranienie, lewa ręka, skok Seki 53 do 62 mm, Tetsu 63 do 72; wyleczenie, prawa, Kaito 50 do 63, Hana 31 do 45.
- Arkusz Seki przy 2,97 m/s, przód, bok i tył: main, przed poprawką i po (`ranna-bieg.png`).

Przejścia rannego, najwięcej skoku w klatce, main i po, mm: siada (Tetsu i Kurosawa) 118 do 145 i 96 do 115; cios (Tetsu i Kurosawa) 211 do 310 i 158 do 214, dłoń w ciele do 73 i do 46; cios, Seki i Mei: dłoń w ciele przez 3 klatki zamiast 15, ale u Seki najgłębiej 92 zamiast 68; skok (cztery postacie) 149 do 420 i 124 do 256.

**Reszta**

| miara | main | po |
|---|---|---|
| siad, dłoń nad udem | 9 do 13 cm | Kaito i Kurosawa 5 do 8 mm, Tetsu 10, Hana 18, Mei 33, Seki 36 |
| siad, przedramię Kurosawy w bluzie | 50 mm | 0 mm |
| papieros, skok na szwie pętli, lewa | 27 do 47 mm (nasza poprzednia wersja 98 do 125) | 18 do 33 mm |
| wybicie, skok | 154 do 228 mm | 82 do 180 mm |
| średnia odległość dłoni w chodzie | 35 do 87 mm | 14 do 30 mm |
| ogłuszenie, dłoń w ciele | 68 do 168 mm | do 11 mm |
| czas procesora na pozowanie, 5 par w Node, zmierzone przed ostatnimi uproszczeniami | 100% | chód 70%, siad 80%, ranny 78% |

## Odstępstwa: gdzie skok nadgarstka urósł
Najwięcej z ośmiu chwil startu, lewa / prawa, mm. Ręka omija nogę albo ubranie, w które na main wchodziła, więc w tych miejscach rusza się szybciej.

| ruch | skok main | skok po | dłoń w ciele main | po |
|---|---|---|---|---|
| chód, Seki lewa | 18 | 40 | 0 | 0 |
| chód, inni | 8 do 20 | 15 do 31 | 0 | 0 |
| krok w lewo | 7 do 20 | 8 do 46 | do 35 | 0 |
| krok w prawo | 7 do 20 | 8 do 47 | do 36 | 0 |
| ranny idzie, jedna chwila startu | 9 do 42 | 18 do 60 | do 58 | do 6 |
| kucanie, lewa: Tetsu, Kaito, Kurosawa | 19, 10, 18 | 35, 34, 41 | | Kurosawa 5 |
| kucanie i chwila po nim, pomiar drugiej kontroli: Tetsu, Kurosawa | 93, 109 | 140, 152 | | |
| torba w chodzie, lewa | 12 do 20 | 25 do 40 | do 42 | 0 |
| torba w chodzie, prawa | 24 do 40 | 13 do 19 | | |
| skrzynka odłożona, prawa | 31 do 50 | 29 do 79 | 0 | Hana 22, Kaito 7, Tetsu 4 |
| skrzynka odłożona, lewa | 82 do 124 | 70 do 95 | | |
| wstawanie z siadu | 37 do 98 | 60 do 104 | Hana 61 | 3 |
| siadanie | 50 do 109 | 62 do 108 | 0 | Hana 17 |
| obrót, Hana | 31 do 48 | 44 do 72 | 53 | 28 |
| tablet, Kurosawa i Hana prawa | 11 do 12 | 24 do 26 | 0 | 0 |

Zatrzymanie, telefon do chodu, odłożenie torby i wybicie mają skoki mniejsze niż na main albo równe (najwyżej 3 mm więcej).

Inne odstępstwa:
- Ranny w miejscu: prawe przedramię Kurosawy 25 do 30 mm w przodzie własnej bluzy w najgłębszym skłonie, prawe przedramię Hany 39 mm w spódnicy przez jedną klatkę trzeciego klipu, dłoń Ume przy kolanie do 18 mm przez jedną klatkę (main 31 mm przez 11 klatek).
- Wstawanie: dłoń Hany w sztywnej spódnicy do 32 mm przez trzy klatki, zależnie od chwili (main 72 mm przez sześć); przedramię Kurosawy 22 mm (main 51).
- Siadanie: przedramię Hany 26 mm (main 54).
- Ranny siada i wstaje: skok do 147 mm (main do 119), dłoń w ciele Hana 26 mm, reszta do 2 (main do 90), przedramię Hany 32 i Kurosawy 28 mm (main 68 i 55).
- Ręce w zwykłym biegu zmieniły się (brief paczki zakładał trucht bez zmian, zakres rozszerzono 26.12). Chód 1,4 m/s, sprint 5,95 m/s, stanie, siad, torba, skrzynka, kucanie, krok w bok, papieros i telefon są takie same jak przed tą poprawką (8 postaci, ta sama sonda). Po G-2097 zmieniło się wstawanie i chwila, gdy ktoś zostaje ranny: dłoń Hany 0 zamiast 24 mm w ciele, przedramię Kurosawy 0 zamiast 23. Tułów w chodzie i biegu to osobny etap.
- Hana staje z chodu ranna: prawa dłoń w spódnicy do 36 mm przez 1 do 3 klatek, zależnie od chwili (main do 80 mm przez 21 klatek).
- Przejście ze sprintu w bieg: skok nadgarstka 461 mm u Seki i 524 u Tetsu (main 443 i 511). Stary błąd, do rejestru.
- Siad Ume: jedna dłoń nad udem, druga niżej z boku, średnio 42 i 45 mm nad ubraniem.
- Najdalsze miejsce kroku: cel 60 mm, Tetsu i Kaito mają 62 do 67, Kurosawa 68.
- Ramię w staniu: cel ok. 10°. Lewe jest szersze (do 26° u Hany), bo odstawiona lewa noga klipu wypycha spódnicę albo bluzę.

## Tabela znaków kąta ręki
„Od ciała” to dodatnia wartość w `outBy`. Na osi z rigu lewa ręka od ciała ma znak ujemny, prawa dodatni.

| plik, poza | wartość (rad) | kierunek na main | teraz | zgodne z komentarzem |
|---|---|---|---|---|
| `character-animation.ts`, chód i bieg | kąt z ubrania | od ciała | od ciała | tak |
| `character-animation.ts`, skok, obie | 0,35 | do ciała | od ciała | tak, **odwrócone** (G-2093) |
| `character-animation.ts`, śmierć, obie | 0,9 | do ciała | od ciała | bez komentarza, **odwrócone**; w grze zakrywa to klip upadku, więc gracz różnicy nie widzi |
| `character-poses.ts`, ogłuszenie, obie | 0,5 | do ciała | od ciała | tak („the arms fly out”), **odwrócone** (G-2092) |
| `character-poses.ts`, przeładowanie, lewa | -0,5 | do ciała | do ciała | tak, celowo: po magazynek przed piersią |
| `character-poses.ts`, podparcie pistoletu, lewa | -0,42 | do ciała | do ciała | tak, celowo: pod pistolet |
| `character-poses.ts`, broń nisko i przy piersi, prawa | -0,12 do -0,24 i -0,18 | do ciała | do ciała | tak, celowo |
| `melee-poses.ts`, zasłona, lewa | 0,45 | od ciała | od ciała | tak |
| `melee-poses.ts`, cios, lewa | 0,35 | do ciała | od ciała | tak („swings out for balance”), **odwrócone** |
| `melee-poses.ts`, `SwingPose`, prawa | -1,2 do 0,9 | surowy znak | bez zmian | tak, cios idzie w poprzek ciała |
| `activity-poses.ts`, czynności | pola `armLOut`, `armROut` | surowy znak | od ciała dodatnie | tak; telefon, picie i zamiatanie poprawione (G-2094) |
| `crowd-pose.ts`, tłum | jak czynności | surowy znak | przez `outBy` | tak |
| `grab-pose.ts`, trzymający, L -0,3, P 0,6 | surowe | od ciała | bez zmian | bez komentarza o kierunku |
| `knockout-pose.ts`, na kolanach, L -0,12, P 0,12 | surowe | od ciała | bez zmian | tak |
| `knockout-pose.ts`, na brzuchu, L -0,35, P 1,9 | surowe | od ciała | bez zmian | bez komentarza o kierunku |
| `knockout-pose.ts`, na ramieniu, L 0,15, P -0,1 | surowe | do ciała | bez zmian | bez komentarza o kierunku |

`joint-pose.ts` przepisuje surowe wartości z `grab-pose.ts` i `knockout-pose.ts`.

## Testy
Nowe: `arm-limp` (ranni przy 2,45 do 3,5 m/s: kąt ramienia w tył, zgięcie, odstęp i skok każdej ręki osobno u Seki, Hany, Kaito i Ume; na kodzie sprzed poprawki, a721d588d, pada 20 z 20; osobno lekko ranna Hana, zapas dłoni z obu stron), `arm-jog` (bieg 3,5 m/s, przejścia, broń i przeładowanie w biegu, chód i bieg rannych), `arm-close` (też przedramię Tetsu przy 2,5 m/s), `arm-poses`, `arm-flung`, `arm-load`, `arm-body`, `arm-rest` (cały klip rannego dla trzech klipów, siad, wstawanie, szew palenia), `arm-signs` (znaki przy przeładowaniu, podparciu, ciosie i śmierci). Zgięte plecy Ume ze skrzynką mają własny test. Na kodzie sprzed tej rundy pada 32 z 75 ówczesnych testów `arm-rest` i `arm-poses`.

Test wybicia w tej gałęzi zmieniony: wymagał otwarcia rąk w jednej klatce, a to był właśnie skok 21 do 35 cm. Teraz mierzy drogę przez cztery klatki, oba znaki i skok nadgarstka.

Zmienione oczekiwania istniejących testów: `arm-lean` (prawa dłoń przy 7 m/s ponad 1° zamiast 2°, skutek G-2095), `activities` (dłuższe czekanie, bo ręce schodzą 1,6 s), `carry-activity` (torba w prawej pięści), `spring-bones-same` (mniej odczytów macierzy), `character-inspect` (siatka sprawdzana w skoku z tym samym progiem 0,98), `characters` (nazywał chodem 4,2 m/s i wymagał tam łokcia poniżej 0,7 rad; ten sam próg pilnuje teraz chodu 1,4 m/s, a przy 4,2 m/s łokieć ma być zgięty ponad 1,2 rad).

Próg testu z tej gałęzi zmieniony w górę: w `arm-jog` średni odstęp rannej Hany w biegu z 70 na 93 mm. Bliżej jej długa spódnica co kilka kroków wchodzi w dłoń, do 21 mm przy 2,97 m/s. Tego testu nie ma na main.

Mutacje przez `pnpm mutate --ci`: `docs/mutacje/rece-w-ciele.json` 183 z 183 i `docs/mutacje/rece-ranny-trucht.json` 41 z 41 zgodnych z oczekiwaniem. W pierwszym pliku 7 przechodzi i ma to wpisane jako oczekiwanie z powodem w nazwie (`CUFF` dwa razy, `OVER_JOINT` dwa razy, `HIGH` 0,3, `FIRST_STEPS` 36, `SWEEPS` 1). `RUNS.over` ma test tylko od góry (9 pada, 0,45 przechodzi).

Ta sama sonda na 8 postaciach w 26 ruchach, przed poprawką rannych w truchcie i po scaleniu main: 24 ruchy bez żadnej różnicy, zmieniły się tylko dwa ruchy rannego przy 2,97 m/s.

Czego nie pokazują testy lokalne: pierwszy test `e2e/models.spec.ts` („placeholder VRoid cast…”) nie zmieścił się w limicie czasu w żadnym z czterech lokalnych przebiegów tej gałęzi. Na czystym main, jeden przebieg na tej samej maszynie, też nie. Rozstrzyga CI. Test z migawkami Rynku przeszedł lokalnie z odświeżeniem `rynek-marsz`.

## Po pierwszym przebiegu CI
- `hurt-gait` (G-1594) znalazł błąd tej gałęzi: ranny, który kogoś trzyma, dostawał ręce utykającego. Ręce zajęte (`handsBusy`) biorą teraz ramię zdrowego, jak na main.
- `idle-hands-model`: dłoń po telefonie schodzi z ucha w ok. 0,9 s (G-2096), a test sprawdzał ją po 0,5 s. W tym jednym odcinku sprawdza po 1 s; warunki „pod barkiem” i „nie przy twarzy” bez zmian.
- Migawka `market-shopper-bag` odświeżona z obrazu CI: torba wisi z dłoni obok nogi (G-1399). Mocniejszy przechył parasola nie pochodzi z tej zmiany: pozę ręki i tułowia ma identyczną z main, a zmienił ją #2080; mieścił się w tolerancji migawki.
- Drugi przebieg: wszystkie testy zielone, czerwony tylko czas dwóch nowych testów (54% i 64% limitu, próg 50%). Próba Hany podzielona na połówki tych samych klatek z tymi samymi limitami, pierwszy model w `arm-poses` wczytywany w `beforeAll`.
- Trzeci przebieg: testy rąk zajmowały ok. 1100 s, shard 6 przekroczył 20 minut, a dwa testy w tłoku swoje 20 s. Pomiar odległości (`arm-clearance.ts`, `measure/surface.ts`) jest teraz ok. 3,4 razy szybszy, a 1024 odczyty na ośmiu postaciach są identyczne ze starą wersją.
- Piąty przebieg (z #2116): wszystkie testy jednostkowe zielone, shard 6 w 12 minut. Czerwone: czas czterech testów, które jako pierwsze w pliku czekały na wczytanie obsady (teraz w `beforeAll`), i losowa scena nocnych reflektorów (G-2125, poprawka testu z #2115, sprawdzona w grze 2 na 2).

## Znaleziska poboczne, nienaprawiane
- Podgląd postaci w menu (`preview-stage.ts`) nie woła `clearArms`.
- Przeładowanie długiej broni trzyma lewą dłoń w ciele, tak samo na main: Seki 80 do 90 mm, gangster 39 mm.
- Przewrót ma prawą dłoń 35 do 50 mm w ciele (main 37 do 49), a śmierć Seki lewą 56 mm (main 125).
- Dalecy siedzący (`crowd-pose.ts`) mają ręce ze starej pozy; różnicy przy przejściu z bliska nie porównywałem.
- Tetsu, Kaito i Kurosawa w części cyklu stania mocno schylają głowę i plecy. Kąty głowy, tułowia i nóg są identyczne z main.

Migawki `rynek-twarz` i `rynek-marsz` odświeżone w osobnych commitach: zmieniły się tylko ramiona i dłonie Seki oraz cień ręki na nodze. `rynek-marsz` ma teraz ręce z biegu.

Symulacja, zapis i złote hashe bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
