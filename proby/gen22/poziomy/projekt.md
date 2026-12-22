# Proteza lewej ręki w czterech poziomach: projekt przed renderem (22.12)
Od użytkownika: stopień zamożności decyduje, jak dobrze wszczep jest wkomponowany w ciało; zgoda na tę próbę. Podział na cztery poziomy i cała reszta to propozycje. Niczego nie renderowano: czytelność jest niżej przewidywana, sprawdzi ją obraz.
Źródła liczb: `[P]` pomiar z tego kroku (skrypty `pomiar.py`, `promienie.py`, `luz.py`, `skora.py`, `tri.py` w tym katalogu), `[G]` tekst albo kod gry, reszta to projekt.

## 1. Skala czytelności
Kamera gry ma 80° w poziomie przy 16:9 `[G]`, więc przy obrazie 1920 × 1080 jeden piksel to **2,6 mm z 3 m, 8,7 mm z 10 m, 21,9 mm z 25 m**. Zasady: cecha z 3 m ma co najmniej 8 mm (3 px), linia rysowana co najmniej 3 mm, cecha z 10 m co najmniej 24 mm (niecałe 3 px). Napis niższy niż 25 mm z 3 m jest tylko kreską.

## 2. Część wspólna (identyczna w każdym poziomie, wymiary w mm)
Nosiciel próby: `ganger.vrm` bez skali manifestu, jak w próbie `modyfikacje`. Kości `[P]`: ramię 219,8, przedramię 248,9, dłoń do środkowego palca 73,5. Układ: x wzdłuż kości od jej początku, w pozie T e3 w górę, e2 w bok.
| część | kość | kształt |
|---|---|---|
| kołnierz | `J_Bip_L_Shoulder` | pierścień na płaszczyźnie cięcia barku z próby `modyfikacje`, szerokość 22 |
| kula barku | `J_Bip_L_UpperArm` | promień 29 |
| rdzeń ramienia | `J_Bip_L_UpperArm` | x 30–76 promień 22, x 80–168 promień 19, x 172–182 promień 21 |
| 2 siłowniki ramienia | `J_Bip_L_UpperArm` | cylinder Ø14, x 52–108 (e2 ±10, e3 −26); tłok Ø7 do x 164 (e2 ±6, e3 −22) |
| widelec łokcia | `J_Bip_L_UpperArm` | 2 płytki, e2 ±10, e3 od ±13 do ±20, oś w początku `LowerArm` |
| piasta i rdzeń przedramienia | `J_Bip_L_LowerArm` | piasta promień 22, wysokość 24; rdzeń x 45–78 promień 22, x 82–150 promień 13, x 170–205 promień 10 |
| 2 siłowniki przedramienia | `J_Bip_L_LowerArm` | cylinder Ø12, x 50–105 (e2 ±9, e3 −19); tłok Ø6 do x 170 (e2 ±7, e3 −9) |
| przegub nadgarstka | `J_Bip_L_Hand` | kula promień 12, oś Ø10 × 40 wzdłuż e2 |
| dłoń i palce | `Hand`, `Thumb/Index/Middle/Ring/Little 1–3` | klocek śródręcza grubości 22, 15 członów, osie w kościach |

**Dlaczego tak chude:** poziom 4 ma skórę dokładnie w obrysie zdrowej ręki, więc rdzeń musi się w niej zmieścić. Rdzeń z próby `modyfikacje` (promień 23 przy nadgarstku, widelec ±30) wychodziłby przez skórę: zdrowa ręka ma tam od kości tylko 14–24 mm, a w łokciu 24–37 mm `[P]`. Z wymiarami z tabeli najmniejszy luz w pozie T to 1,7 mm (widelec) i 2,1 mm (nadgarstek) `[P]`. Niesprawdzone: zgięty łokieć i nadgarstek, luz w dłoni i palcach. **Obrys wspólny O** = powierzchnia zdrowej ręki tego samego modelu + 4 mm. Osłony środkujemy na osi ręki, bo kość biegnie obok: w górze ramienia oś leży 8 mm poniżej kości i 4 mm w bok, przy łokciu 3 i 5 mm, w przedramieniu 2–4 mm powyżej `[P]`.

## 3. Cztery poziomy
### Poziom 1, z odzysku
- **Nosi:** doker i operator dźwigu z Nabrzeża, dostawca makaronu, ktoś „zadłużony u Hebi” albo z „dwoma wszczepami z czarnego rynku” (zawody i cechy ze skanera `[G]`).
- **Montował:** ripperdok ze Starego Miasta `[G]`; części z lombardu SKUP („wszczepy po odrzucie”) i serwisu REBOOT („zawiasy od protez”) `[G]`.
- **Z 3 m:** (1) ramię bez osłon, widać rdzeń i dwa siłowniki; (2) przedramię po kimś większym, w obcym kolorze, ściągnięte dwiema opaskami 12 mm i pomarańczową taśmą 24 mm; (3) trzy kable Ø9 wystające pętlą 45 mm przy łokciu.
- **Z 10 m:** sylwetka na odwrót: nad łokciem ok. 55 mm, pod łokciem ok. 95 mm (6 i 11 px); zdrowa ręka ma ok. 80 i 70 mm.
- **Paleta:** przedramię `#5f7f78`, dłoń `#c9b98a`, rdzeń `#2b2f36`, siłowniki `#41474f`, rdza `#8a4b32`, taśma `#d9622b`, kable `#1b1d24` i `#a03328`, blizna `#b5655a`.
- **Styk ze skórą:** skóra zachodzi wałkiem 6 mm na kołnierz, blizna 14 mm, pięć klamer 3 × 16 mm, szpara nierówna 4–9 mm zatkana czarną uszczelką. **Oznaczenia:** zdrapana tabliczka 40 × 15 mm, numer lombardu mazakiem.

### Poziom 2, seryjna
- **Nosi:** pielęgniarka z kliniki, technik sieci miejskiej, kurier dronów, barman (zawody `[G]`); na raty (propozycja).
- **Montował:** NEUROTEK na P1 Alchemii, „wszczepy z certyfikatem” `[G]`. Karta lokalu mówi o zabiegach „drobnych” `[G]`, więc sprzedaż, osłony i serwis są tam, a operację barku robi szpital (propozycja).
- **Z 3 m:** (1) pełne skorupy w kości słoniowej z ciemnymi szwami i ośmioma śrubami Ø9; (2) pomarańczowe pole 40 × 34 mm na naramienniku; (3) miedziany krążek Ø34 w łokciu.
- **Z 10 m:** dwa jasne bloki przedzielone ciemnym łokciem 62 mm (7 px).
- **Paleta:** skorupa `#e2d8bb`, krawędzie `#b9ae92`, rdzeń `#2b2f36`, stawy `#41474f`, miedź `#c8783a`, pole `#d9622b`, kontrolka `#7dffe4` (wartości z atlasu próby `modyfikacje`).
- **Styk ze skórą:** jasny kołnierz na śrubach, równa szpara 3 mm, skóra bez blizny, lekko zaczerwieniona na 5 mm. **Oznaczenia:** NEUROTEK literami 9 mm (z 3 m kreska), seria „NR-3” (propozycja).

### Poziom 3, służbowa
- **Nosi:** strażnik i technik Tessen `[G]`, „ochroniarz na kontrakcie” `[G]`; ręka wraca do firmy po zwolnieniu (propozycja).
- **Montował:** ambulatorium zakładowe Tessen przy hali montażowej (propozycja; hala jest `[G]`).
- **Z 3 m:** (1) cała ręka z palcami w jednym granacie, bez miedzi i śrub; (2) numer „T-0417” cyframi 34 mm na ramieniu (13 px; numer to propozycja); (3) kanciasta nakładka na łokieć i cyjanowa kreska 8 × 70 mm na przedramieniu.
- **Z 10 m:** jednolicie ciemna ręka z jasnym pasem 45 mm wokół ramienia (5 px), na którym stoi numer.
- **Paleta:** skorupa `#2f4a6b` i światło `#45e8ff` (kolory Tessen `[G]`), krawędź `#5b7a9c`, cień `#223650`, stawy `#14181f`, pas `#d5dbe0`, cyfry `#14181f`.
- **Styk ze skórą:** czarna płaska opaska z polimeru 14 mm, szpara 1,5 mm, skóra czysta. **Oznaczenia:** numer, kwadrat kodu 18 mm, bez reklamy. Wariant dla Kagami Biotech: ten sam zestaw, inna para kolorów.

### Poziom 4, na miarę
- **Nosi:** „Korpo z Kagami”, zamożny sarariman `[G]`, klientka butików z górnych pięter Alchemii (propozycja).
- **Montował:** mechanikę Kagami Biotech, wykończenie skóry SYNAPSE na L2 („oczy, porty, skóra”, „faktury bez nazwisk” `[G]`); podział ról to propozycja.
- **Z 3 m:** (1) ażurowa złota opaska 24 mm w miejscu cięcia, noszona jak biżuteria; (2) zbyt równa skóra: bez rumieńca na łokciu i kostkach, bez zmarszczek, z jednym ciągłym błyskiem 9 mm od barku do nadgarstka; (3) złota linia 4 mm na nadgarstku i perłowe końce palców 14 mm.
- **Z 10 m:** tylko opaska (niecałe 3 px); reszta wygląda jak zdrowa ręka i taki jest zamiar.
- **Paleta:** skóra `#f4d6c2`, cień skóry `#e3ab93` (zdrowa ręka modelu: `#f6d2b6` i `#eaaa8e` `[P]`), złoto `#c79a4b`, cień złota `#8a6430`, perła `#efe6dc`, błysk `#fff6ec`.
- **Styk ze skórą:** szpara 0, uskok 0, przejście ukryte pod opaską, a linia barku bez blizny. **Oznaczenia:** brak na widoku, znak wytwórcy 6 mm po wewnętrznej stronie nadgarstka.

## 4. Odstępstwa od kształtu wspólnego i parametry (mm, gdy nie podano inaczej)
| parametr | zakres | 1 z odzysku | 2 seryjna | 3 służbowa | 4 na miarę |
|---|---|---|---|---|---|
| `naramiennik_od_O` | brak, −4…+6 | brak | +2 | 0 | −4 |
| `oslona_ramienia_od_O` | brak, −4…+12 | brak | 0 | −1 | −4 |
| `oslona_przedramienia_od_O` | −4…+12 | +9, przesunięta o 14 ku dłoni, obrót 12° | 0 | −1 | −4 |
| `oslona_dloni_od_O` | −4…+6 | +3, dwa palce bez osłon | −1 | −2 | −4 |
| `szczelina_lokcia` | 0–160 | 160 (całe ramię odkryte) | 62 | 24, pod nakładką | 0, ciągły rękaw |
| `szczelina_nadgarstka` | 0–40 | 32 | 14 | 5 | 0 |
| `kable_n` / `kable_sr` / `kable_petla` | 0–5 / 4–12 / 0–60 | 3 / 9 / 45 | 1 / 7 / 0 | 0 | 0 |
| `szew_szer` (rysowany) / `sruby_n` | 0–8 / 0–24 | 6 / 14, różne | 4 / 8 | 3 / 0 | 4, tylko nadgarstek / 0 |
| `kolory_oslon_n` | 1–4 | 3 | 1 + pole | 1 + pas | 1 |
| `zuzycie` / `naprawy_n` | 0–1 / 0–6 | 0,8 / 4 | 0,2 / 0 | 0,3, tylko krawędzie / 0 | 0 / 0 |
| `polysk` | 0–1 | 0,1 | 0,35 | 0,2 | 0,6, jedno pasmo |
| `styk_typ` / `styk_szpara` / `blizna` | wybór / 0–9 / 0–1 | klamry / 4–9 / 1 | śruby / 3 / 0,1 | opaska / 1,5 / 0 | biżuteria / 0 / 0 |
| `znak_typ` / `znak_wys` | wybór / 0–40 | tabliczka / 15 | marka / 9 | numer / 34 | ukryty / 6 |

Poziom 4 bierze osłony wprost z siatki zdrowej ręki modelu (stąd −4 od O), a łokieć ma płynne wagi `UpperArm` i `LowerArm` na 60 mm; poziomy 1–3 mają osłony sztywne, po jednej kości. Kable poziomu 1 mają wagi mieszane. Trójkąty: ręka z próby `modyfikacje` ma 4860 `[P]`; propozycja limitów 5500 / 4900 / 4000 / 2500 (w 4 zakryty rdzeń pomijamy).

## 5. Co ma pokazać obraz i gdzie może się nie udać
- Jeden obraz: czterech nosicieli obok siebie, to samo ciało, szary podkoszulek, ta sama poza (ręka opuszczona, łokieć lekko zgięty) i światło; niżej te same ujęcia z 10 i 25 m w prawdziwej liczbie pikseli. Osobno wersja w odcieniach szarości i w pomieszanej kolejności.
- **Ryzyko 1:** kość słoniowa i skóra mają prawie tę samą jasność (L* 86 i 88), więc w szarości i z 10 m poziomy 2 i 4 rozróżnia tylko ciemny łokieć. **Ryzyko 2:** granat (L* 31) zleje się z mundurem i ciemnym tłem; ratunkiem jest pas 45 mm. **Ryzyko 3:** seryjna kość słoniowa może wyglądać drożej niż służbowy granat; wtedy zwiększyć szwy i zużycie poziomu 2.
- **Ryzyko 4:** pod rękawem ginie opaska poziomu 4, zostaje nadgarstek i końce palców; z daleka zamożność musi nieść ubranie. Z 25 m przewiduję czytelne tylko 1 (sylwetka) i 3 (ciemna ręka przy jasnym ubraniu).
- **Warunek przyjęcia (propozycja):** ktoś bez podpisów ustawia cztery ręce od najtańszej do najdroższej poprawnie z 3 m, a z 10 m wskazuje poziomy 1 i 3. Gdy pomyli 2 z 3, poprawiamy palety; gdy nie zauważy, że 4 jest protezą nawet z 3 m, opaska rośnie do 32 mm.
