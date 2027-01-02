# Plan odchudzania miasta (ADR-0079 E3b, pomiar z 24.12)

**Czy to wystarczy?** Prawdopodobnie tak, bez gwarancji. Klatkę wyznacza procesor, więc tniemy jego pracę.

| ms | Dziś | Etapy 1–5 | Z rezerwą (6, 7) |
|---|---|---|---|
| Chłodny, bez tłumu, cel 26 | 30,3 | 24,0–27,1 | 22,2–26,6 |
| Rozgrzany, z tłumem, cel < 33,3 | ok. 37,4 | 30,2–33,7 | 28,1–33,1 |

- 30,3 to średnia dwóch pierwszych baz. 37,4 to **wyliczenie**: 34,5 + 2,5 za tłum (pomiar 23.12) × 1,15 za ciepło.
- To postój. W marszu etap 3 da mniej, a cień miasta rysuje się co klatkę; marszu nie zmierzono.
- W gorszym wariancie etapy 1–5 nie starczą. To średnie; równych 30 kl./s (p95 do 33 ms, dziś 37,6) nie obiecuję.

Przeliczniki: „reszta” na telefonie to 9,9 ms, udziały w niej są z maszyny bez karty. Wywołanie w cieniu to ok. 27 µs, w buforze geometrii 14 µs (telefon).

**Pomiar odniesienia z 0a: 24.12, 29,5 ms** (ADR-0079, „Drugi pomiar”). Etapy 1 i 2 (#2061, #2065) wolno scalać, potem trzeci pomiar. Rezerwa 6 odpada (0,06 ms).

**Kolejność:** 1–3 pisać równolegle z 0, scalać po pomiarze telefonu z 0a (punkt odniesienia).

**Każdy PR:** `npr-perf` w progu, złoty hash bez zmian, tyle samo ludzi i aut. Te migawki nie mają modeli postaci, więc etap 2 wymaga też 0c.

**Wynik po etapach 1–4 (trzeci pomiar, 25.12, ADR-0079):** procesor 26,5 → 19,9 ms, klatka bez zmiany (29,5 → 30,6 ms), p95 gorsze (41 → 52). Procesor nie wyznacza już klatki, trzyma ją ekran albo karta. Tabela wyżej liczyła klatkę po procesorze, więc jej cele w milisekundach klatki nie obowiązują. Etap 5 nie wraca. Następny jest etap 0b.

**Wynik 0b (czwarty pomiar, 26.12, ADR-0079): klatkę trzyma karta.** Dlatego dalsze odchudzanie dotyczy karty, bez zmiany wyglądu:
- **K1. Kreska bez drugiego rysowania miasta** (do 6,4 ms, górna granica z wyłączenia całości): głębokość i normalne z tego samego przebiegu, co obraz (kilka celów naraz, WebGL2), albo tylko głębokość, a normalne z niej. Najpierw próba na jednej scenie z porównaniem pikseli i pomiarem na telefonie; kreska ma zostać taka sama.
- **K2. Rozdzielczość na telefonie** (połowa pikseli daje 6,5 ms): mniej pikseli z ostrzejszym powiększeniem, napisy HUD bez zmian. To zmienia obraz, więc zdjęcia i decyzja użytkownika. 2.01: przełącznik `?piksele=0.85` do pomiaru na telefonie, domyślnie wyłączony (ADR-0079, „K2”).
- **K3. Meble w kaflach 64 m** (rezerwa 8, warunek spełniony; warunki w „Karta”, B2): bez mebli trzeci pomiar pokazał -1,9 ms, więc zysk będzie mniejszy.
- Potem równe 30 kl./s (E3d) i piąty pomiar. Każdy nowy przebieg „Pełnej mocy” dostaje wersję na telefon z kosztem na karcie.

## Karta: co rysuje klatka i cztery drogi (próba K1/K3, 26.12)
Tysiące trójkątów, 806x271, `high`, 20:00, deszcz, przed B1. Odległość liczona od oka do środka trójkąta. Obraz i bufor geometrii mają prawie to samo, więc tabela pokazuje jeden przebieg (bufor); poświata rysowała ponadto auta.

| Rodzaj | Rynek: do 25 / 25–75 / dalej | Krakowskie | Dach |
|---|---|---|---|
| meble | 10 / 85 / 1434 | 39 / 208 / 1540 | 0 / 240 / 1607 |
| auta | 0 (siatka poza kadrem) | 0 / 0 / 1710 | 0 / 0 / 1708 |
| grunt | 4 / 28 / 550 | 3 / 20 / 483 | 0 / 23 / 594 |
| ściany | 1 / 10 / 112 | 11 / 73 / 253 | 1 / 85 / 252 |
| postacie | 91 / 75 / 18 | 34 / 224 / 20 | 0 / 4 / 20 |
| horyzont, drony, reszta | 0 / 1 / 119 | 0 / 5 / 125 | 0 / 0 / 125 |
| **Cała klatka** (cień, bufor, obraz, poświata, efekty) | 5289, 368 wywołań | 11 383, 569 wywołań | 11 173, 192 wywołania |

Z 1,5–1,8 mln trójkątów mebli w kadrze leży 0,45–0,79 mln, reszta za plecami albo z boku.

| Droga | Trójkąty na klatkę: Rynek / Krakowskie / dach | Wywołania | Obraz | Wynik |
|---|---|---|---|---|
| dziś | 5,27 / 11,41 / 11,13 mln | 385 / 570 / 193 | | |
| **auta:** tylko pokazane | bez zmian / 6,29 / 6,02 | bez zmian | 0 pikseli | **B1, zrobione** |
| auta i kafle mebli 64 m | 3,56 / 4,86 / 4,59 | 437 / 622 / 245 | 0 pikseli ponad szum | czeka na telefon (B2) |
| to samo, meble w buforze do 75 m | 3,07 / 4,21 / 3,94 | 412 / 598 / 221 | dach 3 piksele w nocy, 34 w dzień, w przejeździe 13–33 na klatkę; `full` odpada | odrzucone |
| bufor z próbek obrazu | jeden przebieg mniej | | 850–5761 pikseli | odrzucone |
| normalne z głębokości | bez zmian | | 719–6991 pikseli | odrzucone |

Kafle 32 m: 541, 726 i 335 wywołań, a tylko 0,2–0,5 mln trójkątów mniej niż 64 m.

**B2, kafle mebli, dopiero po pomiarze telefonu** (`?koszt=karta`, wiersz „Meble spoza kadru”). Szacunek to ok. 1 ms. Warunki krytyka:
1. Podział raz, przy wypiekaniu, po całym meblu, nie po trójkącie i nie przy wczytaniu dzielnicy (w próbie przebudowa trwała 72–213 ms).
2. Limit czasu przebudowy bloku z testem.
3. Kolejność mebli w bloku zachowana, bo od niej zależy, co wygrywa przy równej głębokości.
4. Kafle dodają 52–56 wywołań na klatkę. Przed decyzją o limicie zmierzyć sceny `w3-zewnatrz`, `zielona-budowa-tpp`, `alchemia-p2` i `phone-low`, bo stoją najbliżej limitu. Limitów nie podnosić bez decyzji użytkownika.

**B1 zrobione (26.12):** zaparkowane i jadące auta (`vehicle-fleet.ts`, `shown-triangles.ts`) wysyłają na kartę tylko trójkąty wersji, które widać. Dotąd 1,648 z 1,654 mln trójkątów siatki `parked` było złożonych w punkt i rysowało się w buforze geometrii, obrazie i poświacie.
- Krakowskie 11,41 → 6,29 mln trójkątów na klatkę, dach 11,13 → 6,02, Rynek bez zmian (5,27). Wywołania bez zmian. Pamięć na indeksy ok. 20 → 0,5 MB, a przy dużych parkingach do 3,4 MB (main 21,4); bufor już się nie zmniejsza.
- Obraz: ta sama zamrożona klatka z listą i ze wszystkimi trójkątami jak dawniej, 13:00 i 22:00, dziś i `full` (Krakowskie, dach, zatoka z autami; Rynek o 13:00 dziś): 0 pikseli ponad próg 0,2, poza Krakowskim w `full` w dzień (4–12, tyle samo co dwa zdjęcia bez zmiany). W tych samych miejscach pokazane trójkąty zaparkowanych aut mają te same pozycje i kolory co na main, co do bitu.
- Podmiana listy w marszu 210 m Krakowskim (712 aut, Node, 3 przejścia): 192 razy, najdłużej 3,5 ms (pierwsza), średnio 0,06 ms; sposób z próby na tej samej trasie 6,8 i 0,23 ms. W przeglądarce samo wysłanie listy na kartę trwa najwyżej 0,1 ms (do 0,5 MB, SwiftShader). Przez Podwale i Podzamcze lista rośnie do 271 tys. trójkątów (niezależna kontrola, Node, 3 przejścia): średnio 0,54 ms, 99% podmian do 1,7 ms, pojedyncze do ok. 17 ms; sposób z próby 5,7, 22 i 114 ms. Wysłanie 3,2 MB trwa zwykle 0,2 ms, najwyżej 2,7.
- `phone-low`: bez zmian, 1,33 mln trójkątów i 185 wywołań przed i po (na `low` żadne auto nie jest tam w zasięgu). Limit 1,47 mln ma 11% zapasu niezależnie od B1; obniżenie do 1,40 mln to osobna decyzja.
- Na Rynku tych aut nie ma w kadrze, więc zysku nie pokaże dzisiejsze miejsce pomiaru. Telefonu nie zmierzono.
- `?koszt=karta` mierzy teraz dwie rzeczy więcej: bufor geometrii osobno od przebiegów kreski i meble spoza kadru (trzy razy w biegu). W tych oknach obraz się nie zmienia, a trójkątów ubywa: Rynek 5,08 → 3,30 mln, Krakowskie 6,14 → 4,64 (bez deszczu, tłumu i modeli). `?koszt=karta,ulica` stoi na Krakowskim.

**Po piątym i szóstym pomiarze (26.12, Rynek i Krakowskie, ADR-0079), kolejność:**
1. **C1. Trzecia klatka w locie** na prawdziwej karcie (-8,0 ms na Krakowskim, -2,0 na Rynku), a odświeżenia bez rysunku robią tylko kroki symulacji (dziś 5,2 ms procesora na klatkę). Obraz bez zmian. **Zrobione (27.12, #2113)**, czeka na pomiar telefonu.
2. Pomiar: równe 30 kl./s razem z C1. Gdy trzyma się w obu miejscach, wchodzi E3d.
3. K1 dla ulic (drugie rysowanie miasta ok. 3,4 ms na Krakowskim) i tańsze przebiegi kreski (Rynek), z tym samym obrazem. Kreska: rozmycie zrobione (#2117). W `?look=full` kreska próbna kosztuje w SwiftShader ok. 9 razy tyle co dzisiejsza, tam szukać dalej. K1: najpierw rozdzielić procesor i kartę w oknie `still`; dwie drogi z tym samym obrazem (osobny strumień wierzchołków albo mniej wywołań w buforze) opisuje #2117.
4. Kafle mebli (B2) odpadają: -1,1 ms na Rynku, zero na Krakowskim.

## Etap 0. Pomiar (trzy PR)
Kod: `app/src/city-cost-*.ts`, `engine/src/perf/frame-cost.ts`.

**0a, `?koszt=miasto`:** baza co drugie okno (6 części, 7 baz, 5 min 51 s). Reszta rozbita: pozy, sprężyny, drony, auta, kafle, HUD, pytanie do karty, inne; rysowanie: cień, bufor, obraz, efekty. Stała pętla ok. 2 ms przed oknem pokazuje, o ile zwolnił telefon. Test: suma części równa czasowi procesora ±0,1 ms. Telefon: rozrzut baz po korekcie do 1 ms (dziś 4,8).

**0b, `?koszt=karta` (25.12, okna zmienione w B1 26.12):** co trzyma klatkę. Połowa pikseli (do 26.12 także podwójna liczba), odczyt 1 piksela po klatce, 3 klatki w locie, pytanie karty na początku odświeżenia, bez kreski, równe 30 kl./s; baza między oknami. Każde okno, także w `?koszt=miasto`, podaje udział klatek na 1, 2 i 3+ odświeżenia, wstrzymania `GpuPacer` i procesor odświeżeń bez rysunku. Odpowiedź: ekran, karta, oboje razem, ogranicznik, nic albo „nie rozstrzyga”; przy ekranie zdanie podaje też, od ilu do ilu ms trwa karta, bo szybszy procesor nie zejdzie poniżej tego czasu. Czeka na pomiar na telefonie.

**Zostaje z 0b:** `?koszt=cieplo` (10 min z tłumem, okna 30 s) i `?koszt=ruch` (stały marsz).

**0c, kadry z modelami:** `simClock`, `weather=clear`, wycinek jak w `w3-cover.spec.ts`: twarz z bliska, postać przy brzegu cienia, marsz. Najpierw dwa kadry bez zmiany: 0 różnych pikseli. Zmiana: do 0,05% pikseli ponad próg 0,2. Kadr marszu brać z pierwszej klatki po krokach, bo bez upływu czasu włosy wracają do spoczynku.

## Etap 1. Sprężyny włosów i ubrań: 0,9–1,5 ms
`engine/src/renderer/spring-bones.ts`
- Co: `create` łączy kule o tym samym **węźle i przesunięciu** (promień osobno), środek liczony raz na klatkę. Bez łączenia próba nie dała zysku: 2871 sprawdzeń, 1220 obiektów, ok. 100 różnych środków.
- `prime()` w połowie `update()` (teleport) czyści środki razem z `memo`. Kula na kości sprężyny lub pod nią liczona po staremu, bez pamięci.
- Podstawa: zmierzone 25% reszty; próba z łączeniem −37–61%, różnica 0.
- Ryzyko: małe. Test: co do bitu ze starym wzorem, 300 kroków, w tym teleport i kula pod kością sprężyny. Kilka grup dzieli kule: liczeń na klatkę najwyżej tyle, ile różnych par (węzeł, przesunięcie).
- Telefon: „sprężyny” −35%.

## Etap 2. Cień tylko tam, gdzie pada: 1,1–2,2 ms
`engine/src/npr/{moon-shadow,shadow-maps}.ts`
- Co: filtr `getCustomRenderList` na **obu** mapach (w marszu postacie są w `statics`, na postoju w `moving`).
- Granica w osiach światła `right` i `up`, względem bieżącego `extent` (6–28 m) i środka mapy, z zapasem 3 m. Nie promień: na ziemi kwadrat sięga 34 m w osi, 44 m w rogu.
- Przycinane tylko siatki z podaną postacią. Reszta zawsze: wagon metra, broń na ziemi, miasto, ciało w ragdollu. Właściciel zmienia się, gdy model wraca z puli i gdy broń wypada z ręki (powtórny `addCaster` dziś nic nie robi).
- Twarz: bez cienia materiały o nazwie na `_FACE` lub `_EYE` (usta, brwi, rzęsy, oczy). `_SKIN`, `_HAIR`, ubrania i nakrycia zostają. Flaga w `readSourceMaterial`, bo materiał jest potem podmieniany.
- Podstawa: zmierzone 408 → 325 wywołań. Bez części twarzy sylwetka głowy traci najwyżej 5 z ok. 1500 tekseli (policzone: 7 plików, 8 kierunków, głowa prosto). Ryzyko: małe.
- Test (`moon-shadow-cache`), w marszu i na postoju: przy `extent` 28 postać 40 m w stronę rogu 1 rysowanie, za bokiem i zapasem 0; przy 6 postać 10 m w osi `right` 0; duża siatka ze środkiem poza kwadratem i brzegiem w środku 1; model z puli i upuszczona broń; `passMeshes` po filtrze. Reguła twarzy na wszystkich plikach obsady. Kadry 0c.
- Limit: nowa scena `rynek-modele` w `e2e/models.spec.ts` (adres użytkownika bez `koszt`), 335 wywołań w `perf-budgets.json`.
- Telefon: „cień” z ok. 3,5 do 2,4 ms.

- **Zrobione (24.12):** `rynek-modele` 449 → 366 wywołań (cień 129 → 46, bufor geometrii 125 bez zmian), limit 378. Trzy kadry: 0 pikseli wycinka ponad próg 0,2 i ponad 0,1 najwyżej 0,0012%.
- Właściciela siatki podają jej rodzice (`npr/shadow-square.ts`), bez powtórnego `addCaster`. Zapas 3 m: najdalszy zmierzony wierzchołek 2,24 m od korzenia.
- Przy okazji: skóra twarzy w cieniu brała kości pierwszej postaci na liście (jak G-974). Po filtrze lista zmienia się w marszu, więc kości wiążą się dla każdej siatki.
- Telefonu nie zmierzono.

## Etap 3. Strumień kafli: 0,3–0,7 ms na postoju
`sim/src/content/lublin/{tiles,tile-registry,traffic-layers}.ts`
- Co: pamiętać **tylko wyniki `wanted`**, trzy osobno: treść, ruch do wczytania, ruch do zwolnienia (`whole`). Dziś na klatkę treść liczy się 5 razy, ruch 3.
- Klucz: pozycja i licznik zmian kafli treści; dla zwalniania także licznik kafli ruchu. Filtry co klatkę: `asked`, `holders`, `backoff`, `at.chunks`.
- Podstawa: cały strumień to zmierzone 9% reszty, zysk z kodu. W marszu ok. 0,1–0,3 ms (ruch 3 → 2).
- Ryzyko: średnie, nieaktualna lista zatrzyma grę. Test na 2 km trasy: listy, wynik `release` i kolejność próśb jak dziś. Postój 0 liczeń, marsz po jednym każdej listy, zmiana kafli najwyżej jedno więcej. Nieudane pobranie na postoju ponowione po 30, 60 i 120 klatkach; kafel po zdjęciu blokady znika na postoju; zmiana kafli między zwalnianiem a pytaniem w jednej klatce.
- Telefon: „kafle”.
- **Zrobione (24.12):** w Node, mediana par okien: postój 1,04 → 0,03 ms, bieg 1,14 → 0,71 ms, jazda 0,84 → 0,51 ms. Liczeń na klatkę: postój 8 → 0, marsz 8 → 3 (po jednym każdej listy). Kod: `ring-memory.ts`.
- Kluczem ruchu są same kafle treści, bez ich licznika: gdy po zmianie kafli lista treści jest ta sama, ruch do wczytania nie liczy się od nowa.
- Telefonu nie zmierzono.

## Etap 4. Drony, auta, meble: 0,8–1,6 ms
- Co: statystyka mebli na żądanie (`street-props.ts`); bez przeliczania dronów poza kadrem, wysyłka użytych zakresów (`drone-views.ts`); unoszące się auto wysyła swój zakres (`vehicle-fleet.ts`).
- Kadr liczyć dla drona **ze snopem i plamą światła**. Wychodzącego zwinąć raz, inaczej zostanie stary obraz.
- Podstawa: zmierzone 21% reszty, zysk z kodu. Ryzyko: małe.
- Test: dron ze światłem poza kadrem 0 wierzchołków; nad kadrem, świecący w kadr, rysowany; wchodzący w tej samej klatce. Telefon: „drony”, „auta”, „inne”.

- **Zrobione (24.12):** w Node, na Rynku, mediana par: drony 0,36 → 0,09 ms (w miejscach 13–20 dronów, w kadrze średnio 5–7), meble 0,21 → 0,007 ms (co klatkę liczyło się 4994 sztuk). Na kartę z dronów 1158 → 50–95 KB na klatkę.
- Kadr pyta sama scena, tymi płaszczyznami, którymi rysuje, więc dron wchodzący jest od razu. Pule światła reflektora liczą się też poza kadrem, bo od nich zależy światło sceny.
- Auta: zaparkowane w mieście (648) mają jeden bufor, ok. 100 MB. Dotąd szedł cały, gdy choć jedno auto zmieniło wersję na bliską albo daleką: w marszu 2 razy na sekundę, w jeździe 4 razy. Teraz idzie zakres tego auta. Marsz Krakowskim Przedmieściem: najwolniejszy 1% klatek od 22,9 → 3,2 ms, w jeździe 27,4 → 1,7 ms. Na postoju bez zmian (nic się nie wysyłało).
- Unoszące się radiowozy Tessen nie są „zaparkowane”, jadą w buforze aut jadących. Tam wysyłane są zakresy, ale przeliczanie zostało: 20 aut blisko kamery to 1,9 ms przed i po. W pozycji „auta” na postoju telefon może więc nie pokazać zysku.
- Telefonu nie zmierzono.

## Etap 5. Bufor geometrii do 70 m: 0,1–0,3 ms
- Co: pomijać siatki, których najbliższa **głębokość wzdłuż osi kamery** przekracza 70 m (`npr/line-art.ts`), nie dla `?look=kreska`.
- Podstawa: próba po odległości dała −24 wywołania; po głębokości będzie mniej. Ryzyko: małe.
- Test: siatka 75 m od oka przy bocznej krawędzi zostaje; `rynek-modele` co najmniej 15 wywołań mniej.
- Telefon: „bufor”.
- **Zmierzone (25.12), kod bez zmian: zysk jest, obraz się zmienia.** Próba z progiem 74,9 m, na maszynie bez karty, 806x271 (218 tys. pikseli). `rynek-modele` 363 → 339 wywołań, Krakowskie 534 → 498, dach 222 → 190, widok z góry 380 → 367. Samo sprawdzanie: 2,4 µs na klatkę przy 173 siatkach, 4,1 µs przy 282 (Node).
- Piksele ponad próg 0,2: Rynek 0 (w ruchu deszczu do 1), widok z góry najwyżej 1, Krakowskie 43 w nocy i 104 w dzień, przy zbliżeniu 92, dach 24 w nocy i 232 w dzień. Dwa kadry bez zmiany: 0, w deszczu do 1. W 1920x1080 niezależna kontrola znalazła 422 piksele różnicy poza maską szumu. Kadru z szerokim polem widzenia nie da się rozstrzygnąć (dwa kadry bez zmiany różnią się o 25 pikseli). Krawędzie na tle dalekiego miasta zyskują i tracą kropki.
- Powód: pominięta siatka zostawia w buforze głębokość 0, jak niebo, a kreska czyta bufor z filtrem dwuliniowym. Na maszynie domieszka sąsiada zamienia 0 w głębokość tuż przy oku i daleki piksel dostaje tusz. Z próbkowaniem najbliższym różnic jest 0 także na Krakowskim i na dachu. Powyżej 720 linii kreska i tak czyta między pikselami, więc tam różnica byłaby na każdej karcie. Telefonu nie sprawdzono.
- Próg wynika z kreski, nie z planu: gaśnie na 70 m, ale porównuje piksel z sąsiadem dalszym o 7%, stąd 74,9 m. Cień kontaktowy gaśnie na 70 m. Mokre odbicia, mgła i efekty bufora nie czytają. Kreska próbna (`?look=kreska`, `full`) sięga dalej.
- **Droga, gdyby etap wrócił (decyzja o wyglądzie):** czyścić głębokość bufora na 1000 m zamiast 0. Wtedy pominięcie nie zmienia obrazu (0 pikseli w tych samych kadrach, w deszczu do 1), ale raz zmieniają się kontury na tle nieba: 34–593 piksele przy 806x271 (0,02–0,27%), 3154 przy 1280x800 (0,31%). Druga droga, próbkowanie najbliższe, zmienia do 594 pikseli przy 806x271 i 11 525 przy 1920x1080 (0,56% razem z szumem). Ruchu przez granicę 74,9 m (migotanie), karty i telefonu nie sprawdzono.
- **Decyzja (25.12, tryb nocny):** etap nie wchodzi, bo zmienia obraz, a oszczędza ok. 0,3 ms na telefonie (24 wywołania po 14 µs). Wraca tylko wtedy, gdy trzeci pomiar pokaże, że brakuje właśnie tyle, i razem z inną zmianą kreski obejrzaną przez użytkownika.

**Potem pomiar `miasto` i `cieplo`, dopiero wtedy rezerwa.**

## Rezerwa
- **6. Pytanie do karty: 0–0,9 ms.** `gpu-pacer.ts`, pytać dopiero przy 2 klatkach w locie, gdy 0a pokaże od 0,3 ms.
- **7. Jedna siatka cienia na postać: 0,5–0,9 ms.** Ryzyko: pamięć, zacięcie przy wczytaniu. Test: ta sama sylwetka.
- **8. Meble w kaflach 64 m: karta i ciepło.** Ok. −2,5 z 5 mln trójkątów (domysł), procesor straci 0,1–0,4 ms. Tylko gdy 0b pokaże brak zapasu karty.
- **9. Limit 30 kl./s (E3d):** mniej ciepła, przy 26 ms ok. 1/5 pracy mniej.

**Zacięcia (G-2042):** na maszynie pełne odśmiecanie sterty 1,2–1,8 GB, na telefonie domysł. Etap 1 zmniejszy alokacje, potem osobny PR o pamięci.

**Wynik PR-a o pamięci (29.12), maszyna bez karty, `look=full,elewacje`, mediana z trzech przebiegów; telefonu nie zmierzono:**

| | Przed | Po |
|---|---|---|
| Sterta JS na Rynku | 1096 MB | 349 MB |
| Bufory poza stertą | 875 MB | 954 MB |
| Razem | 1971 MB | 1303 MB |
| Najdłuższa praca klatki w minucie marszu (procesor) | 693 ms (306) | 201 ms (183) |
| Klatki z ponad 100 ms procesora | 9 | 3 |

- Odśmiecanie tłumaczyło tylko część zacięć. Reszta to praca w jednej klatce: wszystkie auta miasta układane od nowa po wczytaniu kafla, cały atlas nazw wysyłany po każdej nazwie, nowe postacie naraz.
- Zrobione: siatki miasta w tablicach typowanych, bufory floty tylko dla aut w zasięgu rysowania (58–77 z 654), atlas nazw raz na klatkę, sprężyny bez tablicy na kulę, jeden tekst shadera.
- Uwaga: przy mniejszej stercie pełne odśmiecanie zdarza się też na postoju (raz na 20 s, przedtem wcale), za to jest krótsze.
- Zostaje: kilka nowych postaci w jednej klatce (najdłuższa z pozostałych), meble ulic w buforach (381 MB, `SlicedBake`), światło neonów w marszu (`splat`, 15% przydziałów). Potem pomiar na telefonie.

## Do ujęcia po nowych oknach (#2236, 31.12)
- **Koszt:** klatka na maszynie bez karty dłuższa o 6,3–12,5% na `low` i o 5,7% na `high` w kadrze `prog`, z `look=full,elewacje`. Próbek tekstur tyle samo; operacji na piksel frontu więcej o 2,8% na parterze i 3,6% na piętrach, co tłumaczy ok. 3–4 punkty.
- **Pierwszy krok:** los zapalonych okien (`LIT_HOMES_GLSL`), szare szkło i szprosy w `facadeGlass` liczyć tylko dla pikseli wewnątrz okna. Drugi, mniejszy: los witryny raz na piksel zamiast do 5 razy (72 z 15 944 instrukcji).
- **Bez `look`:** dwa nowe wpisy `LIGHTS` przenieść pod `NEON` albo `WORN`; dziś to 4 instrukcje.
- **Test przyjęcia:** 0 różnych pikseli na migawce `nadbudowy-2077` i sześciu kadrach wzorcowej ulicy, mniej operacji na piksel piętra.
- **Trójkąty telefonu:** po #2231 i #2236 z limitu 1,47 mln zostaje najwyżej kilka tysięcy (suma z obu pomiarów 1,465 mln, do potwierdzenia). Etap, który dokłada bryły przy klinice albo na Rynku, najpierw ujmuje gdzie indziej.
- **Testy do dopisania przy F2:** szarość SIECI tylko w dzień (`shop-fronts.ts`), filarek bez świecenia (`toon-rooms.ts`, `facadeGlow`), kierunek światła frontu na bruku (`neon-sources.ts`), szprosy na bramie z daleka, wnęka zamkniętej bramy.

## Telefon
Przed i po: `?quality=high&crowd=off&koszt=miasto`, Chrome, telefon chłodny, bez ładowarki i dotykania. Po etapach 2 i 5 także `cieplo`.

## Uwagi krytyka, obowiązują w etapach 2 i 3
1. Scena `rynek-modele` (etap 2) sama przenosi gracza na Rynek (531, -53), ustawia 20:00, widok zza pleców i `weather=rain`, zamraża grę i czeka, aż wczytają się modele. Sam adres bez `koszt` otwiera ekran tytułowy, a nowa gra klinikę.
2. Limit wywołań tej sceny ustalić po pomiarze: wynik przed i po w opisie PR, spadek co najmniej 60 wywołań, limit kilka procent nad wynikiem po zmianie. Liczba 335 jest wstępna.
3. Zapas 3 m ma test: leżenie, upadek, obalenie i ciało niesione na barku, żaden wierzchołek nie wychodzi dalej w osiach `right` i `up`.
4. Etap 3: w kluczu liczby x i z, nie obiekt pozycji (pozycja gracza zmienia się w miejscu). Test trasy przesuwa ten sam obiekt.
5. Etap 2: filtr na obu mapach także po przejściu marsz, postój, marsz; siatki liczyć po filtrze z ostatniej klatki.
