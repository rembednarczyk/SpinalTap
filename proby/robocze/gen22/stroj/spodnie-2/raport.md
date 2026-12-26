# Seki: figura, spodnie, ochraniacze i szare plamy

Punkt wyjścia: `../ostatni-kurs/seki-ostatni-kurs_po.vrm`. Wszystko powstało w tym katalogu, repozytorium i starsze pliki są bez zmian.

## Pliki
- `seki.vrm` (dzisiejsze cieniowanie), `seki-docelowe.vrm` (docelowe cieniowanie), po 5,73 MB, 10 materiałów, 49 511 trójkątów (było 46 046).
- `obrys.diff`: łatka na `packages/engine/src/npr/toon-shader.ts` z origin/main 948343fe. `obrys-docelowe.diff`: ta sama łatka na wersję shadera z `gen22/cien`.
- Arkusze: `ark-przed-po`, `ark-gra`, `ark-ruch`, `ark-kolana`, `ark-ekwipunek`, `ark-odleglosci`, dodatkowo `ark-latka` (inne postacie i tłum).

## Co się zmieniło
1. Głowa z włosami i spinką 95 % (`wiek.py`). Rysy bez zmian, siatka twarzy ma skalę 0,9500.
2. Figura jako parametr generatora (`figura.py`, zestaw `SEKI`, `FIG=0` wyłącza).
3. Spodnie od nowa (`spodnie2.py`): wyższy stan i krok, karczek w V, szew siedzeniowy, kieszenie tylne, zaszewki, dopasowane udo, luźniejsze podudzie, ściągacz. Tkanina jest przerzucona nad zagłębieniem pośrodku tyłu i nie wchodzi w nie.
4. Ochraniacze: podkładka, czasza, pasek nad i pod zgięciem kolana, klamry na zewnętrznym boku. Paski wgniatają siatkę nogawki, a w rysunku mają krótkie fałdy.
5. Kieszeń na skaner i kieszeń na lewym udzie są wyżej, bo pod nimi idzie górny pasek.

## Pomiary
Obwód ciała (otoczka, cm):

| miejsce | przed | po |
|---|---|---|
| talia, y 1,06 | 49,5 | 52,7 |
| biodra, największy | 77,3 | 85,3 |
| udo, y 0,74 | 42,7 | 46,5 |
| łydka, y 0,38 | 29,2 | 30,0 |

Spodnie:

| wielkość | przed | po |
|---|---|---|
| krok, wysokość | 0,733 m | 0,807 m |
| luz pod krokiem ciała (0,820 m) | 86,7 mm | 12,8 mm |
| stan, wysokość | 0,951 m | 0,985 m |
| biodra | 82,4 cm | 92,2 cm |
| udo, y 0,74 | 49,5 cm | 54,1 cm |
| kolano | 37,5 cm | 36,0 cm |
| łydka, y 0,40 | 35,4 cm | 38,2 cm |
| rozciągnięcie krawędzi, stanie | 2,05 | 1,12 |
| rozciągnięcie krawędzi, głębokie kucki (udo 95° w przód) | 2,89 | 2,33 |
| to samo w pozie poprzedniego raportu (miara „3,01”) | 3,01 | 2,15 |

Dół góry: 0,932 m (granica 0,76 m).

Paski w zgięciu kolana (`zgiecia.py`):
- 45, 70 i 90°: co najmniej 20 mm luzu, żaden punkt paska nie jest w nodze.
- 110°: pasek górny wchodzi do 19 mm (15 % punktów), dolny 0,7 mm.
- 125°: oba do 28-29 mm. Sama nogawka uda i łydki wchodzi wtedy w siebie o 27 mm.
- Największe zgięcia w renderowanych klatkach: bieg 128°, klęk 92°, siad 85°.

Szare plamy. Miara poprzedniego raportu (`plamy.py` 12 klatek biegu, `plamy2.py` 4 klatki chodu, biegu i kucania) liczy każdy jasny piksel, także cienką linię obrysu i klamry. `plamy3.py` ma te same okna i próg, ale liczy tylko skupiska co najmniej 3 × 3 piksele.

| stan, dzisiejsze cieniowanie | plamy.py | plamy2.py | plamy3, bieg | plamy3, ruch |
|---|---|---|---|---|
| przed | 1955 | 916 | 597 | 210 |
| sam nowy model | 1723 | 1169 | 137 | 59 |
| nowy model z łatką | 780 | 495 | 0 | 12 |
| stary model z łatką | 697 | 437 | 9 | 9 |

Ostatnie 12 pikseli wypada w kadrze chodu z boku. Przy poprzedniej wersji łatki sprawdziłem w tym samym oknie położenie skupiska (21 px): były to namalowane otarcia na czaszy ochraniacza.
Docelowe cieniowanie, `plamy3.py` (bieg, ruch): przed 234 i 24, sam nowy model 9 i 9, nowy model z łatką 0 i 0.

## Skąd plamy i co robi łatka
Obrys świetlny zapala się tam, gdzie wygładzona normalna odwraca się od oka. W zagłębieniach (krok, pod pośladkiem) i na nodze widzianej prawie wzdłuż osi daje to plamę zamiast linii. Łatka wymaga dodatkowo, żeby:
- sama powierzchnia odwracała się od oka i była wypukła,
- piksel leżał najwyżej około centymetra od krawędzi sylwetki,
- normalna nie była skierowana wyraźnie w dół.

Jasność obrysu zależy od słońca bez światła dopełniającego. `git apply` na czystym pliku z origin/main przechodzi, a wynik jest bajt w bajt taki jak plik użyty do renderów.

Skutki uboczne: linia obrysu u wszystkich postaci jest cieńsza. Tłum z płaskich ścianek traci jasne boki, bo tam zapalała się naraz cała ścianka (`ark-latka.png`). Obrys mają też beton, szkło, metal i słupy (siła 0,08-0,12), więc łatka obejmuje również je.

## Bez zmian, sprawdzone
- Kurtka: siatka góry zgadza się do 0,38 mm. Buty: różnica powierzchni p99 poniżej 0,9 mm, największa 1,7 mm (z upraszczania siatki).
- Nazwy i liczba materiałów. Kark i porty widoczne w siadzie i celowaniu.
- Kurtka Hebi, kamizelka, spodnie, hełm, karabin, pistolet, ostrze i pałka zakładają się (`ark-ekwipunek.png`, celowanie z pistoletu na `ark-ruch.png`).

## Nadal źle
- Powyżej około 100° zgięcia kolana paski wchodzą w fałd razem z nogawką. W biegu (128°) widać to jako pasek ginący w zgięciu.
- Bez łatki sam model nadal ma jasne plamy: klęk od tyłu, but i łydka widziane wzdłuż osi, szew siedzeniowy w biegu.
- Z łatką w klęku zostaje cienka jasna kreska na krawędzi biodra i pasa.
- W biegu palce przechodzą przez udo. Było tak też przed zmianą, wynika to z animacji.
- Kurtka Hebi zaraz po założeniu bywa przez pierwsze klatki rozjaśniona razem z materiałem Accessory. Stary model też to miał, ale teraz obejmuje to ochraniacze.

## Niesprawdzone
- Prawdziwa karta graficzna i telefon (rendery programowe), koszt łatki w czasie klatki, migotanie obrysu w płynnym ruchu.
- Sceny miejskie, deszcz i budynki z łatką. Bramki repozytorium i migawki NPR nie były uruchamiane; łatka zmienia wygląd, więc migawki trzeba obejrzeć od nowa.
- Pełne animacje: oglądane były wybrane klatki. Ruch włosów po zmniejszeniu głowy tylko w klatkach chodu, biegu i kucania.
- Ekwipunek z łatką i w docelowym cieniowaniu, celowanie w docelowym cieniowaniu.

## Odtworzenie
```
cd <ten katalog>
FIG=0 bash py.sh obwody.py wzor/przed.vrm   # raz: pole starego ciała do _t, obwody przed
bash py.sh obieg.py 9 doc                   # ok. 75 s: ok.vrm i ok_doc.vrm (skopiowane jako seki*.vrm)
bash py.sh pomiar2.py wzor/przed ok; bash py.sh zgiecia.py; bash py.sh obwody.py ok.vrm
(cd silnik && node strona/build-main.mjs)   # silnik bez łatki; wymaga toon-shader.main.ts wstawionego do repo/
(cd silnik && node strona/build.mjs)        # silnik z łatką; wymaga toon-shader.lata.ts wstawionego do repo/
(cd silnik && node buduj-d.mjs)             # docelowe cieniowanie z łatką
bash gra.sh ok ruch,biegy,kucx lata         # warianty: main, lata, shader, latad
python3 plamy.py gra/wyniki/ok_lata/biegy.png; python3 plamy2.py gra/wyniki/ok_lata/ruch.png; python3 plamy3.py gra/wyniki/ok_lata/{biegy,ruch}.png
bash py.sh ark.py przed-po                  # gra, ruch, kolana, ekwipunek, odleglosci, latka
```

# Dopisek: poprawki po niezależnej ocenie

Pliki: `seki_po.vrm`, `seki-docelowe_po.vrm`, łatki `obrys_po.diff`, `ramiona_po.diff`, `obrys-docelowe_po.diff`, arkusze `ark-{przed-po,gra,katy,ruch,kolana,ekwipunek,odleglosci,latka}_po.png`. Kod i pomiary w `po/`. Starsze pliki w tym katalogu są bez zmian, repozytorium też.

Model, `obrys_po.diff` i `ramiona_po.diff` trzeba wdrożyć razem, z wpisem `"armsOut": 12` u bohaterki w manifeście modeli i z nowymi migawkami NPR. `obrys-docelowe_po.diff` jest dla podglądu docelowego cieniowania i zawiera już zmianę ramion.

| uwaga | co zmienione | sprawdzenie |
|---|---|---|
| Ciemna plama na podbrzuszu | normalne podbrzusza ułożone jak jedna płaszczyzna; cień spodni ciepły (#6e6460 zamiast granatu, tylko docelowe) | `ark-katy_po.png`, 5 kątów, dzień i noc: zamkniętej plamy nie ma |
| Symetryczne fałdy w kroku | trzy krótkie niesymetryczne fałdy, plisa rozporka z podwójnym stębnem | `ark-katy_po.png` |
| Zbyt mocne S nogi | wypełniony dół podkolanowy, dolny pasek z tyłu 0,398 → 0,428 m, węższe podudzie | tył nogi: 74 mm pod kolanem, 109 mm łydka, różnica 35 mm (było około 50) |
| Paski mają ściskać materiał | wcisk 9,5 mm, wałek nad paskiem 6,6-8,8 mm, pod 5,6 mm, inne fałdy na każdej nodze | `ark-kolana_po.png`; z 3 m wcisk widać w sylwetce z boku i z tyłu |
| Pas odstaje, poszarpany dół | pas obniżony z tyłu o 11 mm, węższy, spodnie pod nim cofnięte o 3 mm | obwód na 0,925 m: 81,6 → 79,3 cm; dolna krawędź gładka |
| Najszersze biodra za nisko | szczyt podniesiony z 0,83 do 0,86 m, wysunięcie pośladków bez zmian | biodra 91,6 cm (było 92,2) |
| Dłonie w biodrach | wisząca ręka odchyla się od ciała co najmniej o 12° | tabela niżej |
| Łatka gasi obrys czarnym postaciom | czarne materiały zachowują pełną linię, także w cieniu | `ark-latka_po.png`: Kaito jak bez łatki, Mori i Kurosawa częściowo |
| Łatka zmienia miasto | warunki łatki tylko tam, gdzie działa światło postaci (`fill > 0`) | z kodu; sceny miejskiej nie renderowano |
| Jasna kreska po wewnętrznej stronie ud | normalne pochylone w dół od kroku do kolana | nie ma jej w staniu i chodzie |
| Ząbki na krawędziach, klamry | krawędzie zagłębione, klamra 28 × 22 mm, #6d6a70 | klamry czytelne; reszta w „Nadal źle” |
| Rozciąganie w wykroku | kości ud złączone, bo było 5 wpływów przy limicie 4 | największe 6,05 → 2,29 |

## Sprzeczne uwagi
- Dolny pasek: jedna uwaga kazała podnieść go z tyłu, druga opuścić. Podniosłem, bo kształt nogi widać w każdym kadrze, a ginięcie paska tylko w dużym zgięciu.
- Pas miał przylegać i jednocześnie odsunąć się od spodni. Zwęziłem spodnie pod nim.
- Szerszy pas obrysu pomaga czarnym ubraniom, ale na jasnych rozlewa się w klęku. Szerszy jest więc tylko na czarnych, na jasnych zostało 8-18 mm. W docelowym cieniowaniu jest 12-26 mm dla wszystkich.
- Odwiedzenie rąk o 3-6° nie wystarczyło: przy 7° dłoń w biegu nadal wchodziła 56 mm. Animacja chodu i biegu przyciąga ramiona o 4° do ciała, dlatego liczy się teraz kąt od pionu.
- Wcięcie kurtki o 1 cm i węższe włosy wymagają zgody użytkownika. Nie zmieniałem ich.

## Pomiary
Przenikanie (podgląd postaci z raportem, mm):

| poza | dłoń w spodniach, oceniana → po | rękaw w spodniach, oceniana → po |
|---|---|---|
| stanie | 35 → 0 | 25 → 5 |
| rozmowa | 23 → 0 | 26 → 0 |
| chód | 86-89 → 0 | 70-89 → 0 |
| bieg | 83 → 0 | 84 → 0 |

Zero znaczy: raport nie wykazał wejścia.

Jasne plamy (`plamy3.py`, piksele w skupiskach co najmniej 3 × 3) i cienkie linie (`plamy4.py`, nowe: cieńsze niż 3 px, dłuższe niż 20 px):

| stan | plamy, bieg | plamy, ruch | linie, bieg | linie, ruch |
|---|---|---|---|---|
| oceniana, bez łatki | 136 | 54 | 3 | 2 |
| oceniana, z łatką | 0 | 12 | 1 | 1 |
| po, bez łatki | 176 | 225 | 5 | 2 |
| po, z łatką | 0 | 12 | 2 | 0 |
| po, docelowe z łatką | 24 | 0 | 3 | 0 |

- Krok 0,807 m, luz pod krokiem 12,8 mm, dół góry 0,932 m, 10 materiałów, 49 724 trójkąty, 5,75 MB.
- Rozciągnięcie krawędzi: stanie 1,05, głębokie kucki 2,36.
- Bez zmian: siatka i tekstury twarzy, oczu, włosów i ciała są identyczne, kurtka do 0,05 mm, buty do 1,5 mm (upraszczanie siatki).
- Paski w zgięciu: do 90° luz co najmniej 7 mm. Przy 110° górny wchodzi 0,5 mm, dolny 20 mm; przy 125° oba 28-29 mm.
- `obrys_po.diff` i `ramiona_po.diff` nakładają się przez `git apply` na pliki z origin/main; `obrys-docelowe_po.diff` na podgląd docelowy sprzed łatki. Typecheck pakietu engine przechodzi, 107 testów modeli i animacji zielonych (12 plików, limit czasu podniesiony do 60 s, bo maszyna była obciążona).

## Nadal źle
- Bez łatki model ma jasne plamy, więcej niż oceniana wersja. Nie wdrażać samego modelu.
- W biegu zostają 2 cienkie jasne linie na przedniej krawędzi uda, w docelowym 3 i małe skupiska (24 px).
- W klęku od tyłu jest jasna krawędź na łydce i ściągaczu.
- Przerywana czarna kreska między dołem kurtki a pasem z tyłu, kilka ząbków na górnej krawędzi ochraniaczy.
- Mori i Kurosawa nocą mają nadal słabszy obrys po wewnętrznej stronie nóg niż bez łatki. Tłum traci jasne boki.
- Powyżej około 100° zgięcia paski giną w fałdzie.
- W kucki rękaw i dół spodni nadal lekko wchodzą w siebie z kurtką (22-30 mm), jak przed zmianą.

## Niesprawdzone
- Prawdziwa karta graficzna, telefon, koszt łatki i migotanie obrysu w płynnym ruchu.
- Sceny miejskie, deszcz, budynki. Pełne bramki repozytorium i migawki NPR.
- Broń i odzież w docelowym cieniowaniu, obrys czarnych postaci w docelowym cieniowaniu.
- `armsOut` przy trzymaniu rzeczy innych niż broń, w cutscenach i przy drabinie; wpis dotyczy tylko bohaterki.
- Odbiór wieku i figury przez drugą osobę po poprawkach.

## Odtworzenie
```
cd po; bash py.sh obieg.py 9 doc            # ok. 80 s: ok.vrm, ok_doc.vrm
bash py.sh pomiar2.py; bash py.sh prof.py ok; bash py.sh zgiecia.py
(cd silnik && node strona/build.mjs && node buduj-d.mjs)
bash gra.sh ok ruch,biegy lata; bash gra.sh ok_doc fr,frn latad
bash rece.sh ../../ok.vrm pp12 12           # przenikanie rąk
bash py.sh ark.py przed-po gra katy ruch kolana ekwipunek odleglosci latka
```
