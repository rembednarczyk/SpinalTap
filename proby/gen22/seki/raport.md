# Seki w nowym stylu: trzy warianty

Repo bez zmian. Wszystko w tym katalogu. Pliki do wczytania w grze: `v1.vrm`, `v2.vrm`, `v3.vrm`.

## Arkusze
- (a) `arkusz_glowny.png` (dziś i trzy warianty: przód, 3/4, bok), skrót: `arkusz_obok_siebie.png`
- (b) `arkusz_rozmowa.png` (każdy wariant i dzisiejsza z nowym Morim B z glowa2)
- (c) `arkusz_miny.png` (spokój, mrugnięcie, usta „a”)
- (d) `arkusz_gra.png` (prawdziwy render silnika, shader bez zmian, dzień i noc), `arkusz_shader.png` (moje przybliżenie shadera)
- (e) `arkusz_porty.png` (wariant 2 z portami na karku)
- (f) `arkusz_odleglosci.png` (render silnika, 3 i 10 m)
- dodatkowo `arkusz_ruch_wlosow.png`, `arkusz_magenta.png`; obiegi w `obiegi/` (v1: 6, v2: 7, v3: 7)

## Warianty
1. Blisko dziś: ta sama siatka odkształcona, żuchwa pełniejsza, broda niżej o 1 cm, nos i usta wyraźniejsze. Oczy −12% szerokości, −20% wysokości (w planie 10–15%; wysokość zeszła niżej, bo przy −15% twarz dalej była dziecięca).
2. Pośrodku: nowa twarz z parametrycznej rzeźby. Oczy −21% szerokości, −35% wysokości (3,24 × 1,73 cm).
3. Pełny styl: ta sama metoda i proporcje bliżej Moriego. Oczy −24% szerokości, −52% wysokości (3,11 × 1,27 cm).
Dziś otwór oka ma ok. 4,1 × 2,65 cm. Fryzura w 2 i 3 to jej własna siatka włosów dopasowana do nowej czaszki; spinka po tej samej stronie. Tęczówki w 2 i 3 są w całości pomarańczowe z ciemną źrenicą; dziś i w 1 pomarańczowy jest tylko dół tęczówki.

## Zmierzone
| | dziś | 1 | 2 | 3 |
|---|---|---|---|---|
| trójkąty razem | 34 395 | 34 395 | 34 838 | 34 810 |
| głowa bez włosów | 3 150 | 3 150 | 4 407 | 4 379 |
| włosy | 19 994 | 19 994 | 19 600 | 19 600 |
| materiały w pliku | 17 | 17 | 10 | 10 |
| siatki w grze po scaleniu | 16 | 16 | 10 | 10 |
| kształty twarzy (blink, a, i, u, e, o) | 6 | 6 | 6 | 6 |
| plik, MB | 7,05 | 7,02 | 5,65 | 5,65 |
- Eksport działa: wszystkie trzy pliki wczytują się do silnika, miny są rozpoznane, sprężyny włosów włączone (podgląd zgłosił `springs: true`, bez błędów strony).
- Włosy dalej mogą się ruszać: 14 łańcuchów jak dziś. Test obrotu stawów o 7° przesuwa grzywkę do 3,6 cm w dzisiejszym modelu, 2 i 3. Boki i tył idą razem z nią (widać na arkuszu).
- W 1 siatka i wagi są bez zmian, więc obrotu nie testowałem osobno.

## Wada znaleziona w grze (nie w moich plikach)
Dzisiejsza Seki ma w silniku magentowe białka oczu i skórę głowy przy spince. `npr/toon-shader.ts:318` maluje przezroczyste piksele na magentę i nic ich potem nie wycina. To ta sama przyczyna co zgłoszony G-493 (klamra paska Kaito, S4), tylko tu trafia w twarz głównej bohaterki.
Wariant 1 ma to samo, bo używa tych samych tekstur. Warianty 2 i 3 tego nie mają.
`arkusz_magenta.png` pokazuje próbę z `discard` w mojej kopii podglądu: magenta znika. Tej poprawki w grze nie ma, a skutków dla innych postaci nie sprawdzałem.
Porównanie 1 z 2 i 3 w `arkusz_gra.png` jest przez to dla 1 niekorzystne; do oceny stylu lepszy jest arkusz główny.

## Ocenione okiem
- Obok nowego Moriego dzisiejsza Seki i 1 wyglądają jak z innej gry, 2 i 3 jak z tej samej.
- 1 dalej wygląda na nastolatkę lub bardzo młodą kobietę. 2 i 3 czytam jako ok. 25–30 lat (wiek to propozycja, kanon go nie podaje).
- 3 jest najbliżej Moriego, ale twarz jest najsurowsza i najmniej podobna do dzisiejszej.
- Z 3 m w 2 i 3 dalej widać pomarańczowe oczy. Z 10 m wszystkie cztery różnią się głównie włosami.
- Mundurek z kokardą odmładza każdy wariant. Zostawiłem go, żeby porównywać same twarze.

## Mój wybór: 2, Pośrodku
Pasuje do Moriego, wygląda dorośle, a duże pomarańczowe oczy zostają znakiem Seki. Jeśli cała obsada ma przejść na nowy styl, 2 jest dobrą miarą dla głównych postaci. Raport glowa2 radził zostawić Seki bez zmian; po kadrze rozmowy się z tym nie zgadzam.
Modyfikacja: dwa porty na karku, z `m3-echo.ink` (Mori: „Nowe łącze neuronowe, dwa porty na karku”). Widać je pod włosami od tyłu. Kształt obręczy i sześć śladów po szwach to moja propozycja. Portów nie ma w `v2.vrm`, są tylko na arkuszu.

## Nie działa / nie sprawdzone
- W grze pod brodą 2 i 3 prawie nie ma cienia, więc żuchwa zlewa się z szyją z boku. Shader czyta tylko teksturę koloru; pomógłby cień w teksturze albo mapa cienia twarzy.
- Jasna obwódka shadera na krawędzi policzka wyszczupla twarz 2 i 3.
- Na arkuszach 2 i 3 mają drobne kreski przy kącie żuchwy, a przy mrugnięciu nierówny cień powieki.
- Usta „a” w 2 i 3 to ciemne wnętrze z górnymi zębami, bez języka. Miny i, u, e, o są w plikach, ale ich nie oglądałem.
- Bez sprawdzenia: pełna gra (tylko strona podglądu z kodem silnika), chód i inne animacje, wydajność na prawdziwym GPU.

---

# Po ocenach: trzy obiegi poprawek (22.12)

Wszystko powyżej opisuje wersję sprzed poprawek. Stare arkusze i pliki `v1.vrm`, `v2.vrm`, `v3.vrm` zostały bez zmian.
Nowe pliki: `po/v1.vrm`, `po/v2.vrm`, `po/v3.vrm`, skrypty w `po/`, obiegi w `po/obiegi/` (po 3 na wariant). Repo bez zmian.

## Arkusze po poprawkach
- `arkusz_glowny_po.png`: dziś i trzy warianty (przód, trzy czwarte, bok). Do pokazania.
- `arkusz_rozmowa_po.png`: każda wersja z nowym Morim, cieniowanie arkuszowe i obok kontrola „jak w grze”
- `arkusz_przed_po.png`: każdy wariant przed i po
- `arkusz_miny_po.png`: spokój, mrugnięcie, a, i, u, e, o
- `arkusz_gra_po.png`, `arkusz_odleglosci_po.png`: prawdziwy render silnika, shader bez zmian, dzień i noc, 3 i 10 m
- `arkusz_porty_po.png`: wariant 2 z portami i szwem za ucho (propozycja)
- `arkusz_ruch_wlosow_po.png`: włosy przy obrocie stawów

## Oceny przed poprawkami (dwaj niezależni oceniający)
| | tożsamość | zgodność ze stylem | najważniejsze zarzuty |
|---|---|---|---|
| 1. Blisko dziś | 5/10 | 3/10 | wygląda na 15–18 lat, różowa plama nosa, puste policzki, ogromne ucho |
| 2. Pośrodku | 6,5/10 | 6/10 | cała tęczówka pomarańczowa, zdziwione oczy, „pysk” w trzech czwartych, nos bez cienia |
| 3. Pełny styl | 5/10 | 5,5/10 | inna kobieta, 35–40 lat, worki pod oczami, ciężka żuchwa |

Obaj wskazali 2 jako podstawę i obaj odradzili decyzję o całej obsadzie na tamtych arkuszach.
**Moje wcześniejsze odstępstwo od zamówienia:** miał zostać ten sam kolor oczu, a w 2 i 3 zmieniłem tęczówkę na całą pomarańczową. To jest poprawione.

Poprawionych wersji nikt niezależny jeszcze nie oceniał. Nie wpisuję więc nowych punktów.

## Co się zmieniło
**2 i 3**
- Oczy: tęczówka w układzie z dzisiejszego modelu (grafit, granatowy brzeg u góry, pomarańczowy klin na dole, skośny błysk po tej samej stronie). Powieka zakrywa ok. 20 % (2) i 18 % (3) tęczówki. Gruba bordowa linia rzęs z jednym klinem w miejscu trzech rzęs. Oczy szerzej.
- Bryła: kość policzkowa, zagłębienie między nią a ustami, węższa i krótsza broda, wyraźniejszy spód żuchwy, wargi w przód.
- Nos z twardym cieniem po jednej stronie. Cień skóry ciemniejszy. Górna warga jaśniejsza, bez „szminki”.
- Zniknęły worki pod oczami, kreski na policzkach i brązowa łata przy mrugnięciu.
- Usta „a” okrągłe, z zębami i językiem.
- Włosy: kilka szerokich pasm i jeden pas błysku.
- Tekstura do gry: kolor skóry dobrany do ciała, cień nosa i pod brodą wpisany w teksturę.

**1**
- Powieka niżej, oczy wyżej, nos jako jeden płat cienia, usta w dwóch tonach, policzki węższe, broda krótsza o 0,5 cm, ucho mniejsze o 35 %, gładsze normalne.

## Zmierzone po poprawkach
| | dziś | 1 | 2 | 3 |
|---|---|---|---|---|
| otwór oka, cm | 3,7 × 2,5 | 3,1 × 1,7 | 3,5 × 1,6 | 3,2 × 1,4 |
| rozstaw źrenic, cm | 8,3 | 8,3 | 6,9 | 6,6 |
| trójkąty razem | 34 395 | 34 395 | 34 778 | 34 778 |
| głowa bez włosów | 3 150 | 3 150 | 4 347 | 4 347 |
| materiały w pliku | 17 | 17 | 10 | 10 |
| siatki w grze po scaleniu | 16 | 16 | 10 | 10 |
| plik, MB | 7,05 | 7,02 | 5,65 | 5,65 |
| twarz w grze z 3 m (RGB) | 228 186 196 | 230 188 198 | 220 156 153 | 207 140 132 |

- Otwór oka dziś i w 1 zmierzony tu z krawędzi siatki; w górnej części raportu było 4,1 × 2,65, bo liczyłem białko. W 2 i 3 to wymiary z parametrów.
- Nogi w tym samym obrazie mają 222 151 141. Twarz 2 pasuje teraz do ciała, 3 jest od niego ciemniejsza.
- Trzy pliki wczytują się w silniku: 6 kształtów twarzy, sprężyny włosów włączone, bez błędów strony.
- Ruch włosów sprawdzony dla wszystkich trzech: grzywka do 3,6 cm przy obrocie stawów o 7°.

## Nadal słabe
- **1:** obok Moriego dalej wygląda jak z innej gry. Okiem czytam ją na ok. 18–20 lat. Przy ustach „u” zostaje smuga pod wargą, a na czubku brody mały ząb cienia. Magentowe białka w grze jak dziś (wada shadera, opisana wyżej).
- **2:** pod żuchwą cień ma poszarpany brzeg i jeden jasny języczek, widać go w trzech czwartych. Rozstaw źrenic to 83 % dzisiejszego, więc sama twarz bez włosów nadal może nie być rozpoznana jako Seki. Tego testu nie powtórzono.
- **3:** nadal najdłuższa i najsurowsza twarz. Po poprawkach zbliżyła się do 2, różni się głównie mniejszym okiem i ciemniejszą skórą. Z boku przy nozdrzu ciemna plamka.
- **2 i 3 w prawdziwej grze:** grafit tęczówki wychodzi szaroniebieski, jaśniejszy niż dziś, choć na arkuszu jest zgodny. Powód: rozjaśniam teksturę oka pod shader zbyt mocno (jeden wykładnik w `po/buduj.py`). Zauważyłem to po trzecim obiegu, więc zostało. Cień nosa z tekstury jest w grze zbyt twardy w zwykłym świetle i nie obraca się ze światłem.
- Jasna obwódka shadera dalej wyszczupla policzek. Tego nie da się usunąć w pliku postaci.
- Przy ustach „a”, „e”, „o” w 2 i 3 pojawiają się krótkie kreski pod brodą.
- Mundurek ma nadal miękkie gradienty VRoid i odmładza każdą wersję. Przemalowania na płaskie plamy nie robiłem.
- Porty są tylko na arkuszu. Szew jest widoczny od strony ucha, od przodu nie.

## Uczciwie o arkuszach
- Ciemniejszy ton cienia skóry w 2 i 3 to ustawienie rysunku arkuszowego. Kolumny „Dziś” i 1 mają poprzedni ton, bo używają starej skóry.
- W nowych arkuszach skrypt usuwa drobne okruchy konturu na skórze we wszystkich kolumnach. Gra rysuje kontur po swojemu.
- Między drugim a trzecim obiegiem dobierałem brodę na szkicach samej bryły (`po/obrys.py`, `po/szkic.py`). Nie liczę ich jako obiegów.

## Koszt przejścia całej obsady
Policzone z `manifest.json`: poza Seki są 34 wpisy obsady na 6 plikach (ganger 12, kaito 8, civilian 6, base-female 4, mori 3, kurosawa 1). Reszta różni się kolorem, dodatkami i figurą. Razem z Seki to **7 głów bazowych**. Czasu na obsadę nie mierzyłem; niżej są tylko ilości i to, co sprawdziłem na Seki.

| | 1. Blisko dziś | 2. Pośrodku | 3. Pełny styl |
|---|---|---|---|
| Kod wspólny | odkształcenie siatki, wygładzenie, malowanie nosa i ust. Pliki mori i civilian mają tyle samo wierzchołków głowy co Seki, pozostałe trochę inną liczbę | rzeźba z parametrów, rysunek twarzy, oczy, miny, wnętrze ust, wagi, scalanie materiałów, tekstury, eksport, arkusze | jak w 2 |
| Na każdą głowę | środek oka, linia ust i szczęki wpisane dziś na sztywno pod Seki: trzeba je odczytać dla każdego pliku | ok. 100 liczb kształtu i ok. 25 stylu; dopasowanie włosów do czaszki; kolor oczu z oryginału; sprawdzenie min | jak w 2 |
| Ręcznie | rysunek nosa i ust, ocena | charakter twarzy (wiek, nos, brwi), włosy męskie i krótkie, zarost, zmarszczki, ocena trzech czwartych | jak w 2, plus więcej pracy, żeby postać dalej była sobą |
| Mężczyźni i starsi | nie sprawdzone | mężczyzna sprawdzony tylko na Morim (glowa2), osobnym skryptem; do połączenia z tym | jak w 2 |
| Poza plikami postaci | poprawka magenty | render postaci: progi cienia, obwódka, kontur | jak w 2 |
| Efekt | obsada dalej w stylu VRoid, trochę doroślejsza | jeden styl z nowym Morim | jeden styl, większe ryzyko utraty tożsamości |

- Jedno przebudowanie wariantu z arkuszem kontrolnym zajmowało tu 25–35 s. Kosztem są obiegi z oceną okiem: Seki potrzebowała 7 + 3.
- 12 postaci na `ganger.vrm` dostanie jedną twarz, tak jak dziś. Osobne twarze dla ważnych osób to osobne komplety liczb i osobne oceny.
- Do każdej głowy dochodzą: ubranie przemalowane na płaskie plamy (nie próbowane) i modyfikacja z historii postaci.
- Mieszanie stylów w okresie przejściowym będzie widoczne: `arkusz_rozmowa_po.png`, wiersz „Dziś”.

## Rekomendacja: wariant 2, obsada etapami
Powód: jako jedyny jest jednocześnie dorosły, zgodny z nowym Morim i z dzisiejszym znakiem Seki (ciemne oko z pomarańczowym klinem, spinka, grzywka). Wariant 1 nie dochodzi do tego stylu, a 3 po poprawkach zmierza do 2 i traci przy tym oko, które niesie postać z 3 m.

Dla całej obsady kierunek „tak”, w tej kolejności:
1. Użytkownik wybiera wariant na `arkusz_glowny_po.png` i `arkusz_rozmowa_po.png`.
2. Próba renderu gry (cień, obwódka, kontur, magenta) na Seki 2 i nowym Morim. Bez tego gra zgubi większość tego, co widać na arkuszu.
3. Dokończenie Seki 2: tęczówka w grze, brzeg cienia żuchwy, płaskie ubranie, porty w pliku. Test samej twarzy bez włosów u kogoś, kto nie widział próby.
4. Dopiero potem pozostałe głowy, od `ganger.vrm`, bo zmienia od razu 12 postaci.

## Nie sprawdzone
Pełna gra, chód i animacje, prawdziwy GPU, ponowna niezależna ocena, próba na innej głowie niż Seki, wpływ na zapisany schemat kolorów z manifestu (`dress`, `variant`) przy 10 zamiast 17 materiałach.
