# „Ostatni kurs”: dopracowanie stroju Seki

Ciało, szyja i głowa pochodzą z wybranej twarzy „blisko dziś” (`gen22/seki/blisko-dzis/seki-glowa.vrm`). Siatka i tekstury głowy w pliku na dzisiejsze cieniowanie są identyczne z tym modelem (`sprawdz.py`). Praca tylko w `gen22/stroj/ostatni-kurs`; repo i starsze pliki bez zmian.

## Co się zmieniło

| Było | Jest | Powód |
|---|---|---|
| Kurtka gładka, pudełkowa | Matowa skóra w dwóch tonach, skośny karczek, zamek poza osią z listwą od wiatru, dół na taśmie ze ściągaczem po bokach | Kurtka robocza, noszona latami |
| Ślad po pasie jak naklejona taśma | Starta skóra z przypalonymi brzegami, zamsz tylko na barku i biodrze, gdzie pas trzymał | Widać, że pas ciął i palił materiał |
| Cały pas ostrzegawczy w jednym pomarańczu | Srebrna linia odblaskowa, nadpalona po lewej | Jedyny jasny akcent: kurier jeździ nocą, a lewa strona ucierpiała w wypadku |
| Logo z pęknięciem | Większy znak paczki z wypaloną ćwiartką i osmaloną skórą dookoła | Pasuje do opisu „Skórzana kurtka z wypalonym logo kuriera” |
| Znaczek na lewym rękawie | Puste miejsce po plakietce z nazwiskiem na piersi, ze ślepym szwem | Amnezja: ktoś odpruł nazwisko |
| Równe barki | Pikowany prawy bark pod pasek torby | Ślad zawodu, łamie symetrię |
| Stójka równa dookoła | Stójka wycięta z tyłu, cienka pomarańczowa lamówka | Oba porty na karku odsłonięte |
| Gładkie spodnie | Płótno na kolanach (przetarcie inne na każdej nodze), pusta kieszeń na skaner, pasek i ściągacz nad kostką | Praca na klękach i w biegu |
| Wysokie brązowe kozaki | Niskie buty z gumowym noskiem, jasną podeszwą i pomarańczową piętą | Wygodniejsze do biegania po schodach |

Prawy rękaw jest podwinięty nad wszczep, lewy ma zszyte rozcięcie. Światło na przodzie kurtki układa się płasko, żeby nie podkreślało biustu.

## Kolory w dwóch zestawach

Dzisiejsze cieniowanie wzmacnia błękit ok. 1,25 raza, a słońce rozjaśnia ok. 2 razy (zmierzone na renderach). Dlatego są dwa pliki.

| Część | Docelowe cieniowanie (kolor wprost) | Dzisiejsze cieniowanie (mnożniki RGB) |
|---|---|---|
| Skóra kurtki | `#31304f`, boki `#1f1e33` | 0,69 / 0,67 / 0,57 |
| Spodnie, płótno kolan | `#6a5f53`, `#423c39` | 0,78 / 0,76 / 0,72 |
| Pomarańcz | `#f0641e` | 0,78 / 0,76 / 0,72 |
| Odblask | `#eef2f5` | bez przyciemnienia |

Dzisiejsze wartości są potem zapisane z krzywą 1/2,2, bo gra dekoduje teksturę i nie koduje jej z powrotem. Po zmianie cieniowania w grze trzeba podmienić plik na `seki-ostatni-kurs-docelowe.vrm`.

## Pomiary

| | Przed (A po poprawkach) | Po |
|---|---|---|
| Plik | 5,51 MB | 5,33 MB |
| Trójkąty razem | 40 408 | 43 982 (ciało i strój 21 095, włosy nowej głowy 19 994) |
| Dół góry (warunek: nie niżej niż 0,76 m) | 0,934 m | 0,932 m |
| Najwyższy punkt stójki z tyłu; środek niższego portu 1,3715 m | 1,341 m | 1,330 m |
| Prawy rękaw kończy się nad nadgarstkiem | 13,4 cm | 14,6 cm (obręcze wszczepu na 5 i 11 cm) |
| Szerokość w talii / u dołu kurtki | 25,4 / 28,3 cm | 27,4 / 27,8 cm (talia mniej wcięta) |
| Największe rozciągnięcie krawędzi góry, stanie | 3,69 raza | 1,93 raza |
| Krawędzie spodni rozciągnięte ponad 1,5 raza w głębokim kucki | 3,6 % | 2,2 % |
| Kontrast tors i tło, dzień 3 / 10 / 25 m (ΔE) | 21 / 22 / 61 | 11 / 13 / 57 |
| Kontrast tors i tło, noc 3 / 10 / 25 m (ΔE) | 11 / 10 / 25 | 4 / 4 / 24 |

Materiałów jest 10, nazwy Tops, Bottoms, Accessory i Shoes zostały. Różnica koloru kurtki: do Tessen `#2f4a6b` ΔE 13, do munduru `#22324a` ΔE 8.

## Obiegi i co było źle

0. Ślad pasa wyglądał jak brązowa szelka, nogawki zlewały się przy kostkach, przetarcia kolan układały się w symetryczny kształt.
1. Przypalone brzegi zamiast szelki, osobne nogawki, węższy odblask.
2. W silniku kurtka była jaskrawo niebieska. Zmierzone wzmocnienie barw i korekta.
3. Kurtka dobra, ale spodnie wyszły oliwkowe.
4. Korekta osobno dla granatu i ciepłych tkanin; przegląd ruchu, broni i ekwipunku.
5. Szczelina przy stójce, za grube nakładki kolan, światło na biuście.
6. Stójka domknięta, pas na plecach cieńszy.
7. Sznurowanie na krzyż.
8. Pomiar pokazał sześciokrotne rozciągnięcie pod pachą: wagi uśrednione. Granat o 12 % ciemniejszy, żeby odróżniał się od podłoża.
9. Przetarcie na dole pleców wyglądało jak pasek skóry ciała: zmienione na chłodny szary.

## Co nadal jest źle

- **Noc z przodu:** tors ma prawie kolor nocnego podłoża na placu testowym (ΔE 4, wcześniej 11). Postać trzyma kontur, twarz i pomarańcz. To koszt spokojniejszego granatu. Jeśli w mieście będzie za ciemno, wystarczy podnieść mnożnik kurtki w `zloz.py`.
- Mundur `#22324a` jest blisko koloru kurtki (ΔE 8). Odróżniają ją pomarańcz, logo i ciepłe spodnie.
- W biegu palce lewej dłoni przechodzą przez udo. Ta sama klatka daje to samo na starym stroju, więc winna jest animacja.
- Pod kurtką Hebi w części klatek przód stroju jest prześwietlony. Stary strój ma to samo, przyczyna leży w świetle gry.
- Na hełmie widać czarną plamę. Była i wcześniej, z grzywką nowej głowy jest większa. Wygląda na włosy przechodzące przez hełm; nie sprawdzałem kodu.
- Kark w słońcu jest w dzisiejszym cieniowaniu wypalony prawie do bieli (tekstura głowy). W docelowym jest dobry.
- Czarne kropki przy krawędziach nakładek kolan i zamka to linie rysowane przez grę.
- Gra przy kamizelce barwi całą górę na oliwkowo i odblask z pomarańczem znikają.
- Odblask nie świeci: shader postaci nie czyta świecenia z pliku. Jest najjaśniejszą plamą, prawdziwy blask wymaga zmiany w silniku.

## Niesprawdzone

Miasto, wnętrza i deszcz; prawdziwa karta graficzna i telefon; całe animacje (oglądane klatki); wydajność; siedzenie w aucie; ekwipunek w docelowym cieniowaniu (tamten podgląd go nie rysuje); wczytanie zapisu; testy i bramki repo.

## Pliki i odtworzenie

- `seki-ostatni-kurs.vrm`: na dzisiejsze cieniowanie. `seki-ostatni-kurs-docelowe.vrm`: na docelowe.
- Arkusze: `ark-przed-po.png`, `ark-detale.png`, `ark-rozmowa.png`, `ark-gra.png`, `ark-ruch.png`, `ark-ekwipunek.png`, `ark-fpp.png`, `ark-odleglosci.png`.
- Budowa: `bash py.sh obieg.py 9 doc` (ok. 50 s; daje `ok.vrm` i `ok_doc.vrm`, które kopiuje się pod nazwy końcowe). Krój i malowanie: `wok.py`. Składanie i kolory: `zloz.py`.
- Silnik: `bash gra.sh ok obrotw,ruch,ekw`, docelowe cieniowanie: `bash gra.sh ok_doc obrotw shader`. Arkusze: `bash py.sh arkusze.py gra`. Pomiary: `bash py.sh pomiar.py`.

# Dopisek: poprawki po niezależnej ocenie

Nowe pliki mają końcówkę `_po`, skrypty są w `po/`, głowa w `gen22/seki/blisko-dzis/glowa_po.py`. Stare pliki i repo bez zmian. Kształt twarzy „blisko dziś” ten sam: budowa sprawdza położenia punktów twarzy ze wzorem.

## Sprostowania do części wyżej

- Tamte obrazy „z silnika gry” powstały na kodzie gałęzi `feat/adr0132-e0-obsada`. Na `origin/main` (948343fe) stary plik wyglądał gorzej: tekstury z dziurami w przezroczystości malowały się na granatowo i różowo i zakrywały oba porty. Wszystkie nowe obrazy z gry są z kodu `origin/main`.
- W biegu przez uda przechodzą palce obu dłoni (wyżej jest „lewej”).
- Największe rozciągnięcie krawędzi spodni: 2,05 raza w staniu i 3,01 w głębokim kucki. Wyżej podany był tylko udział krawędzi. Te liczby się nie zmieniły.

## Co poprawione

| Uwaga | Poprawka | Sprawdzenie |
|---|---|---|
| Porty zakryte na main | Dziury w teksturach wycięte w siatce, porty niżej o 5 mm, linia włosów wyżej | Oba porty widać z tyłu w dzień i w nocy |
| Tors znika w nocy | Jaśniejsza, śliwkowa skóra kurtki, ciemne boki | ΔE do podłoża 3 / 10 m: z 4,2 / 4,5 na 10,3 / 8,3 |
| Kurtka blisko munduru | Kolor `#433f66` | ΔE do munduru z 8 na 14, do Tessen z 13 na 12 |
| Zbyt równa sylwetka, mało opowieści z przodu | Bark wyższy o 9,5 mm, odwinięty róg z pomarańczową podszewką | Arkusze przed i po, 3 i 10 m |
| Ślad pasa jak gradient | Dwa twarde tony, zamsz tylko na barku i biodrze | Detale |
| Plama na policzku w profilu | Płaszczyzna policzka kończy się pod pasmem włosów | Lewy profil w grze |
| Kark wypalony do bieli | Ciemniejszy kark w pliku na dzisiejsze cieniowanie | Z tyłu w słońcu widać kolor skóry |
| Oczy przebarwione na main | Białka i tęczówki zapisane z tą samą krzywą co reszta | Widać biel, granat i pomarańcz |
| Czarne kropki przy kolanach i zamku | Cieńsze nakładki, wyrównane światło | W staniu zniknęły przy kolanach, kilka zostało przy stójce i w ruchu |
| Białe plamy w kroku | Osobne normalne po obu stronach szwu | Jasne piksele: bieg 4191 → 1954, arkusz ruchu 965 → 913. Tylko częściowo |

## Rozstrzygnięte sprzeczności

- Skrócić włosy, żeby odsłonić porty, czy zostawić wybraną fryzurę: włosy zostają, porty zeszły o 5 mm.
- Granat spokojny czy czytelny w nocy: wygrała czytelność. Koszt: w pełnym słońcu kurtka jest wyraźnie fioletowa, a kontrast w dzień z 3 / 10 m spadł z 10,6 / 12,6 na 9,8 / 10,1.
- Mniejsza głowa, żeby Seki wyglądała doroślej, czy proporcje z wybranego wariantu: w pliku głównym proporcje zostają. Próba 95 % jest na `ark-wiek_po.png` (`po/wiek.vrm`), do decyzji użytkownika.
- Plamy w kroku: 15 ustawień normalnych na klatkach biegu, 11 z nich także na arkuszu ruchu z chodem. Mocniejsza korekta czyściła bieg, a w chodzie robiła białą plamę pod pośladkiem albo czarną kreskę z przodu. Wybrane ustawienie jest lepsze od starego w obu zestawach.

## Błąd w silniku znaleziony przy okazji

Pod kurtką Hebi gra rysuje resztę stroju i skóry na lewą stronę: `clothRemainder` w `garment-cover.ts` nie kopiuje `sideOrientation` (model ma 0, nowa siatka 1). Stąd dziura w karku. Dzisiejsza Seki ma to samo, tylko kołnierz ją zasłania. Na kopii zbudowanej gry jedna linia, `mesh.sideOrientation = cloth.sideOrientation`, przywróciła kark i porty. Prześwietlenie torsu w części klatek zostało także z nią. W modelu jest obejście: skóra ciała rysowana dwustronnie, więc dziury nie ma już na dzisiejszym kodzie, ale kark pod Hebi jest źle oświetlony.

## Pomiary końcowe

Plik 5,47 MB (było 5,33), 46 046 trójkątów (było 43 982), ciało i strój 21 536. 10 materiałów, nazwy bez zmian. Dół góry 0,932 m, stójka z tyłu 1,330 m, prawy rękaw 14,6 cm nad nadgarstkiem.

## Nadal źle

- Szare plamy w kroku i pod pośladkiem w chodzie i biegu z profilu. Robi je obrys światłem w shaderze; do końca usunie je dopiero zmiana w silniku.
- W nocy z 10 m kontrast 8,3 jest tuż nad progiem 8, cel wynosił 9.
- Przód torsu pod Hebi bywa prześwietlony, a kark pod nią szary.
- Włosy przechodzą przez hełm, dłonie przez uda, kamizelka barwi całą górę na oliwkowo. To zachowanie gry i animacji.
- Rozciągnięcie spodni w głębokim kucki nadal do 3,01 raza.
- Skóra w widoku z oczu jest wypalona do bieli.

## Niesprawdzone

Postać w mieście z silnika (jest tylko fotomontaż `ark-miasto_po.png`), wnętrza, deszcz, prawdziwa karta graficzna i telefon, całe animacje, wydajność, auto, ekwipunek w docelowym cieniowaniu, nowy plik na gałęzi `feat/adr0132-e0-obsada`, prawy profil twarzy w silniku, głowa 95 % z hełmem i w ruchu, testy i bramki repo.

## Odtworzenie

W `gen22/seki/blisko-dzis`: `python3 -I glowa_po.py`. W `po/`: `bash py.sh obieg.py 10 doc`, skopiować `ok.*` i `ok_doc.*` pod nazwy końcowe, `bash gra.sh ok twd,biegy,ruch,ekw,hebi`, `bash py.sh arkusze.py gra`, `bash py.sh pomiar.py`, `python3 plamy.py <biegy.png>`, `python3 plamy2.py <ruch.png>`, `python3 -P alfa.py <plik.vrm>`.
