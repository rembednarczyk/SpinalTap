# Seki: kurtka węższa w talii, włosy węższe przy uszach

Punkt wyjścia: `../spodnie-2/seki_po.vrm` i `../spodnie-2/seki-docelowe_po.vrm`. Decyzja użytkownika: „Tak, zwęź kurtkę w talii i włosy”. Repozytorium i starsze pliki są bez zmian, wszystko nowe leży w tym katalogu.

## Pliki
- `seki.vrm` (dzisiejsze cieniowanie), `seki-docelowe.vrm` (docelowe): po 5,73 MB, 10 materiałów o tych samych nazwach, 49 723 trójkąty (było 49 724).
- `ark-przed-po.png`: rysunek i silnik z czterech stron, dzień i noc, zbliżenia kurtki, 3, 10 i 25 m.
- `ark-twarz.png`: głowa i ramiona. `ark-ruch.png`: stanie, rozmowa, chód, 6 faz biegu, kucanie, siad, celowanie, kurtka Hebi, kamizelka, hełm.
- `kod/`: generator i skrypty pomiarowe.

Bez zmian obowiązuje komplet z `spodnie-2`: łatki `obrys_po.diff` i `ramiona_po.diff` oraz `"armsOut": 12` w manifeście. Sam model bez łatek ma jasne plamy.

## Co się zmieniło
1. **Kurtka.** Po 1 cm z każdej strony na wysokości 1,04–1,08 m, z łagodnym przejściem do piersi i do dołu. Pełny centymetr się zmieścił, bo ciało ma w tym miejscu 19,6 cm szerokości. Krój: węższe boczne panele, dwie zaszewki z przodu kończące się przy kieszeniach, dwie z tyłu, kilka płytkich fałd (1–2 mm) od szwów bocznych, innych po lewej i po prawej.
2. **Włosy.** Po 5 mm z każdej strony na wysokości uszu, do zera na czubku i na końcówkach. Grzywka, spinka i pasma założone za ucho przy skórze stoją w miejscu (58 % wierzchołków bez ruchu).
3. **Czarna przerywana kreska** między dołem kurtki a pasem z tyłu zniknęła. Winne były namalowane otarcia dołu i normalne na krawędzi.

## Pomiary
Szerokość kurtki z przodu, cm:

| wysokość | przed | po |
|---|---|---|
| 1,16 m i wyżej | 27,5 | 27,5 |
| 1,14 m | 26,9 | 26,6 |
| 1,12 m | 26,5 | 25,5 |
| 1,10 m | 26,4 | 24,8 |
| 1,08 m | 26,3 | 24,4 |
| 1,06 m | 26,2 | 24,2 |
| 1,04 m | 26,3 | 24,5 |
| 1,02 m | 27,0 | 25,2 |
| 1,00 m | 27,6 | 26,5 |
| 0,94 m (dół) | 27,9 | 27,9 |

- Obwód talii w ubraniu: 76,5 → 73,2 cm. Biust 81,6 i biodra 91,9 bez zmian. Odczyt „klatka” spadł z 77,1 na 75,3 cm, bo narzędzie mierzy go w strefie przejścia pod biustem.
- Luz między ciałem a kurtką: w talii 20–25 mm, najmniej 11 mm na 1,16 m (wymagane 5 mm).
- Ramiona, klatka i rękawy (powyżej 1,165 m): różnica powierzchni 0,9 mm dla 99 % punktów, tyle co szum pomiaru. Wyjątek: jedno miejsce na wewnętrznej krawędzi lewego mankietu, do 7 mm, w renderze niewidoczne.
- Włosy na 1,45 m: 21,8 → 20,8 cm, na 1,38 m ok. 2 mm na stronę, na 1,36 m i od 1,59 m wzwyż 0.
- Twarz, oczy, skóra i buty: 0,00 mm. Spodnie do 2,7 mm i dodatki do 1,6 mm z ponownego upraszczania siatki.
- Dół góry 0,932 m (granica bez zmian).

Rozciągnięcie krawędzi, największe (granica 2,5):

| poza | kurtka przed | kurtka po |
|---|---|---|
| stanie | 1,96 | 1,89 |
| skręt z pochyleniem | 2,46 | 2,05 |
| celowanie | 2,41 | 2,41 |
| ręce w dół | 2,19 | 2,10 |

Spodnie bez zmian: stanie 1,05, wykrok 2,29, głębokie kucki 2,36. Włosy 1,0.

Przenikanie, mm (oba nowe modele dają ten sam wynik):

| para | przed | po |
|---|---|---|
| dłoń w spodniach: stanie, rozmowa, chód, bieg | 0 | 0 |
| rękaw w spodniach, stanie | 5 | 5 |
| dodatki w kurtce, stanie | 6 | 5 |
| rękaw w przedramieniu, kucanie | 30 | 28 |
| spodnie w kurtce, kucanie | 22 | 22 |
| paski ochraniaczy w nogawce, wszystkie pozy | 9–20 | 9–20 |

Zero znaczy: raport nie wykazał wejścia.

Skóra spod włosów, 36 kątów: czaszka i ucho nie przebijają. Od tyłu z lewej (120–150°) naturalna szczelina między pasmami odsłania trochę więcej skóry, najwyżej ok. 1060 pikseli w kadrze 700 × 700.

## Obejrzane i poprawione po drodze
- Pierwsza wersja włosów wciskała w ucho pasma założone za nie. Przesunięcie zależy teraz od odległości od skóry.
- Zagięty trójkąt po uproszczeniu siatki dawał kreskę na piersi. Generator wybiera teraz uproszczenie bez takich trójkątów.
- Łukowate linie na bokach kurtki, tam gdzie granica rękawa przecinała węższą talię. Granica jest przesunięta.

Kurtka Hebi i kamizelka leżą na nowej talii bez przebić, hełm mieści nowe włosy tak jak stare.

## Nadal źle (tak samo jak przed zmianą)
- Kucanie: rękaw wchodzi w przedramię na 28 mm, spodnie w dół kurtki na 22 mm.
- Paski ochraniaczy giną w fałdzie przy dużym zgięciu kolana. Podgląd liczy też ich wcisk w nogawkę jako wadę i kończy się kodem 1, dla starego modelu również.
- Hełm: na skorupie widać czarne plamy o poszarpanym brzegu. Na lewym boku nowe są trochę mniejsze, ale zostały.
- Kamizelka ma z boku grube, poszarpane czarne krawędzie.
- Z 25 m zmiany talii prawie nie widać, czytelna jest do ok. 10 m.

## Niesprawdzone
- Prawdziwa karta graficzna i telefon, sceny miejskie, deszcz.
- Pełne animacje i ruch włosów w ciągłym ruchu: oglądane były wybrane klatki.
- Broń i celowanie, kurtka Hebi, kamizelka i hełm w docelowym cieniowaniu (podgląd nie pokazuje w nim broni).
- Bramki repozytorium i migawki NPR.
- Ocena wieku i figury przez drugą osobę. Moja: z 3 i 10 m czyta się jako dorosła, węższa talia i mniejsza głowa z włosami w tym pomagają.

## Odtworzenie
Dowiązania w `kod/wzor` i `kod/_t` prowadzą do `spodnie-2`, silnik też jest stamtąd.
```
cd kod
bash py.sh obieg.py ok doc                      # ok. 80 s: ok.vrm, ok_doc.vrm (kopie: seki.vrm, seki-docelowe.vrm)
bash py.sh mier.py; bash py.sh wlosy_mier.py; bash py.sh pomiar2.py wzor/przed ok ok_doc
bash gra.sh ok biegx,ekz lata; bash gra.sh ok_doc biegx latad
bash rece.sh $PWD/ok.vrm ok                     # przenikanie
bash py.sh ark.py przed-po twarz ruch
```
