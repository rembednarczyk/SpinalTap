# Próba: modyfikacje ciała w stylu z karty STYL.md (22.12)
Trzy modyfikacje zbudowane kodem i założone na `ganger.vrm` (proteza lewego ramienia, głowa i szyja) oraz `base-female.vrm` (kręgosłup z kablami). Projekty własne. W repo nic nie zmieniłem.

## Wyniki do obejrzenia (w tym katalogu)
- `arkusz-ramie-glowa.png`, `arkusz-kregoslup.png`: przód, trzy czwarte, tył, bok, zbliżenia, łokieć 90 stopni, plecy pochylone o 60 stopni.
- `arkusz-odleglosci.png`: 3, 10 i 25 m, z modyfikacją i bez niej, oraz kręgosłup w wariancie z teksturą.
- `obiegi/`: baza, obiegi 1–5, porównanie kresek z odległości (6) i arkusze końcowe (7), z wersjami `czesci.py`.

## Jak to działa
- `bryly.py` (jawne siatki w numpy: toczenie, skorupa otwarta z grubością, klocek ze ściętą krawędzią, rura), `czesci.py` (trzy modyfikacje), `atlas.py` (rysowany kodem atlas 1024 px, 94 KB), `postac.py` (cięcie ciała, ubranie z siatki ciała, wagi), `scena.py` (Cycles, 1 próbka, tony i kontur w numpy), `przenik.py`, `koncowy.py`, `pomiary.py`.
- Wymiary części liczą się z pozycji kości `J_Bip_*`, więc ten sam kod powinien siąść na innym ciele VRoid (każdą modyfikację sprawdziłem na jednym ciele).
- Ramię: każda część ma wagę 1 na jednej kości. Skórę ucina płaszczyzna w barku, brzeg zakrywa kołnierz liczony z obrysu cięcia, a wagi ramienia przy cięciu przechodzą na obojczyk.
- Kręgosłup: segment ma jeden zestaw wag na wszystkich wierzchołkach, wzięty ze skóry pod nim. Porusza się prawie sztywno i idzie za plecami, bez skoków na granicy czterech kości. Łoże ma wagi skóry, kable przechodzą wagą od gniazda do bioder.
- Głowa: szew jest rzutowany promieniami na siatkę i rysowany w teksturze skóry (0 trójkątów). Gniazdo za uchem, płytka skroni i złącze szyi są geometrią.

## Zmierzone: koszt
| | trójkąty | materiały | cała postać |
|---|---|---|---|
| Proteza ramienia | 4 884 (w tym palce 1 620, widelec łokcia 360) | 1 | 18 088 razem z głową |
| Głowa i szyja | 354 | ten sam | jak wyżej |
| Kręgosłup, geometria | 5 448 | 1 | 18 826 |
| Kręgosłup, segmenty w teksturze | 1 224 (kable 936, pas skóry 288) | 2 (do połączenia w atlasie) | 14 602 |

- Obie postacie mieszczą się w 20 000. Suma wszystkich trzech na jednym ciele (szacunek: ok. 12 850 + 10 686 = 23 500) już się nie mieści, z kręgosłupem w teksturze byłoby ok. 19 300.
- Celu 5 materiałów **próba nie osiągnęła**: postać ma 17, z czego mechanika 1. Resztę daje VRoid (twarz, oczy, włosy) i osobne ubrania. Propozycja: skóra z twarzą, oczy i rzęsy, włosy, ubranie z dodatkami, mechanika. Tego łączenia nie zrobiłem.
- GLB samych modyfikacji ze szkieletem: 514 KB (ramię i głowa), 576 KB (kręgosłup), w tym atlas; po jednym prymitywie na siatkę, wagi zapisane. W grze pliku nie wczytywałem.
- Powtarzalność: skrót siatki i wag ten sam w dwóch osobnych procesach (ramię z głową `f1af3e03…`, kręgosłup `cc9bf5d3…`). Bajtów GLB nie porównywałem.
- Czas przy obciążeniu maszyny 15–20 na 4 rdzenie: wczytanie i budowa postaci 2,4 s, widok 420 × 820 ok. 4,5 s, pełny obieg (dwie postacie, 7–12 widoków) 54–98 s.

## Zmierzone: przenikanie (pary części, które przecinają się w pozie, a w spoczynku nie)
- Łokieć: 0 nowych par przy 90, 110, 115 i 120 stopniach; przy 125 skorupy ramienia i przedramienia wchodzą w siebie na 2,5 mm. Wcześniejsza wersja miała 8,3 mm przy 110, bo wycięcie skorupy było po złej stronie; wykrył to pomiar, na obrazie wyglądało dobrze.
- Bark: ręka opuszczona o 65 stopni 0 par, 70 stopni 0,9 mm, 78 stopni do 13 mm (siłownik w pasze). Animacja z ręką przy ciele wymaga sprawdzenia albo ogranicznika kąta.
- Plecy: pochylenie 60 stopni do 0,2 mm, odchylenie 25 stopni 1,5 mm, skręt 66 stopni do 6,1 mm (sąsiednie przeguby, w środku części).
- Kurczenie segmentu od mieszania wag: najwyżej 3 % przy 60 stopniach. **Kable rozciągają się miejscami do 2,6 raza przy pochyleniu**; w grze potrzebują łańcucha kości `J_Sec_*`.

## Widoczność (1920 × 1080, 80 stopni w poziomie, kontur 6 mm i progi kreski przepisane z `line-art.ts`)
Piksele zmienione względem postaci bez modyfikacji (różnica koloru ponad 10 w Lab) i średnia różnica:
| | 3 m | 10 m | 25 m |
|---|---|---|---|
| Ramię z głową | 8 140 px / 43 | 601 / 37 | 71 / 25 |
| Kręgosłup, z tyłu | 5 890 / 47 | 547 / 43 | 81 / 38 |
| Kręgosłup, z boku | 3 979 / 29 | 291 / 24 | 33 / 17 |
| Gniazda głowy bez szwu, widok 60 stopni | 201 / 24 | 13 / 26 | 1 px |

Ocena okiem: proteza czytelna z 10 m dzięki ciemnym przerwom w łokciu i nadgarstku; z 25 m to jaśniejsza, przerywana ręka, bo kość słoniowa jest blisko koloru skóry. Kręgosłup z 10 m czytelny, z 25 m tylko ciemna smuga, z przodu niewidoczny. Głowa działa w rozmowie, z 10 m znika.

## Co w teksturę, co w geometrię
- **Tekstura:** linie paneli, śruby, kratki, paski, napisy, ślady zużycia, pasek światła, szwy na skórze, żebra węży. Segmenty kręgosłupa u postaci tłumu i w dalszym LOD: z tyłu przy 3 m wariant jest bardzo podobny, z boku traci zęby na obrysie.
- **Geometria:** wszystko, co zmienia sylwetkę albo pokazuje prześwit: naramiennik, skorupy, widelec i piasta łokcia, przerwa w nadgarstku, palce, kable, wtyki, gniazda w zbliżeniu.
- Oszczędności bez utraty wyglądu (szacunek): wnętrza skorup rzadszą siatką i ukryte ściany stawów, ok. 800–1 000 trójkątów na ramieniu.

## Co się nie udało albo zostaje
- Twarze i proporcje zostały z VRoid, więc postać wygląda młodo i nie pasuje do mechaniki ze stylu; to temat próby głowy.
- Mała szczelina skóry pod kołnierzem w pasze, drobne prześwity skóry przy dolnych segmentach, schodkowy szew na szyi (tekstura ciała ma tam mało pikseli), poszarpane pachy i kołnierz kamizelki.
- Kreska z obrazu o stałej grubości (obieg 6) zamieniła kręgosłup z 10 m w czarną plamę. Przy progach gry problem maleje, ale gęsta mechanika potrzebuje LOD z mniejszą liczbą krawędzi.
- Render to przybliżenie: bez świateł gry, deszczu i mgły. Nie sprawdzono w Babylonie, na animacjach gry ani z bronią w lewej dłoni.

# Wersja 2 po krytyce (22.12)
Trzy obiegi (`obiegi/v2_obieg1.png` do `v2_obieg3.png`). Kod w `v2/`, wersja 1 i jej arkusze zostały bez zmian. Liczby powyżej dotyczą wersji 1.
Do obejrzenia: `arkusz-przed-po.png`, `arkusz-ramie-glowa-v2.png`, `arkusz-kregoslup-v2.png`, `arkusz-odleglosci-v2.png`.

## Oceny niezależnego krytyka przed poprawkami
Proteza ramienia **6/10** (nic jej nie napędza, bark wisi w powietrzu), kręgosłup **6/10** (zbyt równy rytm, brak zakotwienia końców), głowa i szyja **3/10** (drobne naklejki). Krytyk spodziewał się po poprawkach 7,5–8, 7,5–8 i 6. Wersji 2 nikt niezależny jeszcze nie ocenił; kolumna „okiem” poniżej to ocena autora.

## Osiem poprawek
| | Co zrobiono | Wynik |
|---|---|---|
| 1. Głowa | Panel od skroni do kąta żuchwy z dwóch płyt, ok. 90 × 33 mm, wystaje ok. 5 mm, szczelina 2 mm; moduł w miejscu lewej małżowiny; gniazdo o średnicy 37 mm na wygolonym polu; złącze szyi 40 × 28 mm z dwoma przewodami. Szwy usunięte. | Okiem: największa zmiana, teraz to modyfikacja ciała; widać ją z przodu w rozmowie. **Moduł w miejscu ucha to decyzja autora, wykracza poza uwagę krytyka.** |
| 2. Łokieć | Cylinder na ramieniu, tłoczysko na dźwigni 34 mm od osi, dwie kości pomocnicze celujące w siebie. | Rozstaw 88,7 mm przy 0 stopni, 144,3 przy 110, 148,6 przy 125: skok 56 mm do 110 stopni. Tłoczysko nie wychodzi z cylindra (przy 125 stopniach zapas tylko 1,4 mm). |
| 3. Bark | Mieszek z wagami od kołnierza do ramienia, miedziana oś usunięta, kołnierz szerszy pod pachą, skóra ścięta głębiej, naramiennik na trzeciej kości pomocniczej (82 % kąta ramienia). | Różowy klin zniknął. Otwór kołnierza nadal wygląda na ciemną wnękę, bo naramiennik nie zachodzi na kołnierz. |
| 4. Kręgosłup, rytm | 4 lędźwiowe, 5 piersiowych, 3 szyjne; miedziane gniazdo na co drugim; płyta krzyżowa pod pas, wtyk 36 × 42 mm na wygolonym karku. | Okiem: ma początek i koniec, przestał być powielonym klockiem. |
| 5. Osadzenie | Odcinek szyjny wpuszczony o 9,5 mm, skóra wycięta po szerokości łoża. | Przebicia skóry w spoczynku usunięte. |
| 6. Tony | Baza L 86 → 78 (skóra 93 według krytyka), cień 121/119/137 zmierzony na arkuszu, zamiast błysków jeden wąski pas w atlasie. | Z 10 m proteza odcina się od skóry; z 25 m nadal głównie przez ciemny łokieć. |
| 7. Proporcje | Skorupy dłuższe po zewnętrznej o 13 i 12 mm, dłoń z dwóch płyt zwężona o 26 %, nasada kciuka, palce szersze o 1,3–2 mm. | Dłoń ma jasną masę przy 3 m; z 10 m wciąż ciemna. |
| 8. Linie i kable | Jedna szczelina z geometrii na skorupę, najwyżej dwie linie; kable 14–16 mm, 10 boków, promień gięcia 85–114 mm, odgiętki 22 mm, pętla bliżej pleców. | Spokojniejszy rysunek. Rozciąganie nadal złe, patrz niżej. |

## Liczby
| | wersja 1 | wersja 2 |
|---|---|---|
| Ramię / głowa / kręgosłup, trójkąty | 4 884 / 354 / 5 448 | 4 900 / 1 420 / 5 532 |
| Cała postać: mężczyzna, kobieta | 18 088, 18 826 | 19 067, 18 522 |
| Kręgosłup w teksturze z kablami | 1 224 (postać 14 602) | 1 892 (postać 14 882) |
| Wszystkie trzy na jednym ciele (suma, nie zbudowano) | ok. 23 500; z teksturą ok. 19 300 | ok. 24 600; z teksturą ok. 21 000, **oba ponad cel 20 000** |
| Materiały postaci | 17 | 17 (mechanika 1) |
| Atlas; GLB ramię z głową, kręgosłup | 94 KB; 514, 576 KB | 77 KB; 563, 528 KB |
| Łokieć 120 / 125 stopni | 0 / 2,5 mm | 0 / 2,1 mm |
| Ręka 65 / 78 stopni | 0 / 13 mm | 0 / 7,6 mm (skorupa w koszulkę) |
| Plecy: pochylenie 60, odchylenie 25, skręt 66 | 0,2 / 1,5 / 6,1 mm | 0,3 / 3,3 / 5,0 mm |
| Piksele 3 / 10 / 25 m: ramię z głową | 8 140 / 601 / 71 | 10 817 / 771 / 87 |
| kręgosłup, tył | 5 890 / 547 / 81 | 7 521 / 676 / 103 |
| kręgosłup, bok | 3 979 / 291 / 33 | 4 172 / 320 / 34 |
| same części głowy | 201 / 13 / 1 | 1 411 / 119 / 16 (część różnicy to otwór po uchu po ukryciu modułu) |

Skrót siatki i wag identyczny w dwóch osobnych procesach dla obu postaci (`f48ddde1…`, `fd3089ef…`). Budowa 2 s, widok ok. 3,8 s, obieg 64–74 s, arkusze końcowe 69 i 110 s przy obciążeniu maszyny ok. 15.

## Co nadal nie działa
- **Kable przy pochyleniu 60 stopni są gorsze lokalnie.** Rozprowadzenie wag po grzbiecie nie pomogło: najbardziej rozciągnięty odcinek ma 2,1–2,9 raza długości spoczynkowej (wersja 1: 1,9–2,3), zawsze trzeci od dołu, tuż nad złączem na pasie; pojedyncza krawędź siatki do 3,1. Cały kabel wydłuża się 1,39–1,60 raza (wersja 1: 1,45–1,47). To różnica drogi między gniazdem a pasem, więc same wagi jej nie usuną.
- Przy skręcie 66 stopni kable wchodzą w siebie do 4,8 mm, a jeden segment w skórę na 5,0 mm. Przy ręce opuszczonej o 78 stopni zostaje 7,6 mm.
- Bark: patrz punkt 3. Od tyłu i w pozie 78 stopni naramiennik odstaje spiczastą krawędzią.
- Kręgosłupa nie widać z przodu. Z 10 m od tyłu nadal jest gęsty i ciemny.
- Szczelina wokół panelu głowy i złącza szyi jest w zbliżeniu poszarpana, końce dolnych wtyków kabli się strzępią, przewód szyi leży na koszulce jak czarna grudka.
- Twarz i proporcje VRoid oraz 17 materiałów bez zmian. Modyfikacje sprawdzono po jednym ciele, z lewej strony. Bez Babylonu, animacji gry, broni i świateł gry; celowanie kości działa dziś tylko w skrypcie Blendera.

## Wnioski do ADR-u
**Co budować kodem**
- Tak: protezy kończyn, kręgosłup, moduły i złącza. Części sztywne, powtarzalne, wymiarowane od kości; poprawka krytyka to zmiana kilku liczb i ponowny obieg w ok. minutę.
- Tak, ale z ręcznie podanymi punktami: panele na twarzy. Obrys musi iść po powierzchni głowy, a usunięcie ucha zależy od modelu.
- Kod daje dziś kształt główny, ale o jakości decydowała krytyka obrazu: poprzedni pomiar nie wykrył siłownika, który niczego nie pchał, ani barku bez podparcia.
- Drobny osprzęt poniżej ok. 25 mm nie jest modyfikacją rozpoznawczą. Może być dodatkiem.

**Jakie narzędzie jest potrzebne**
1. Biblioteka brył bez Blendera (toczenie, skorupa z grubością i szczeliną, płyta z obrysu, klocek, rura, płat po powierzchni), jedna siatka i jeden atlas.
2. Mocowania: cięcie ciała po obrysie części, kołnierz z obrysu cięcia, mieszek z wagami przejściowymi, usuwanie skóry i włosów pod częścią.
3. Kości pomocnicze jako część kontraktu z grą: siłownik (para celująca w siebie) i naramiennik (ułamek kąta ramienia), razem 3 na rękę. Gra liczy je po animacji albo wypieka w klipach; wybór wymaga próby w Babylonie.
4. Kable: łańcuch kości `J_Sec_*` albo rura liczona w grze, z zapasem długości co najmniej 1,6 raza odległości spoczynkowej przy 60 stopniach albo z wtykiem dolnym na tej samej części tułowia. Do rozstrzygnięcia próbą.
5. Sprawdzian: przenikanie części w stałym zestawie póz, skok siłownika, rozciąganie kabli, piksele przy 3, 10 i 25 m, liczba trójkątów, skrót siatki; potem osobny krytyk obrazu.

**Reguły konstrukcji**
1. Każdy siłownik przechodzi przez staw i ma dwa sworznie po jego przeciwnych stronach. Pręt, który niczego nie rusza, usuwamy.
2. Droga siły jest zamknięta: część zaczyna się i kończy płytą albo kołnierzem, bez pustego otworu.
3. Jedna duża bryła na modyfikację, czytelna z 10 m. Na głowie co najmniej ok. 70 mm.
4. Jedna szczelina z geometrii na skorupę (2–3 mm), najwyżej dwie linie w teksturze, śruby tylko przy krawędziach, odblask najwyżej jeden.
5. Rytm budują grupy o różnej wielkości; akcent miedziany na co drugim elemencie.
6. Jasna skorupa co najmniej 12–15 jednostek L ciemniejsza od oświetlonej skóry, cień z barwą. Miedź jako główny ciepły akcent.
7. Wszystko sztywne ma jeden zestaw wag; miękkie są tylko mieszek, łoże i kable.
8. Skóra pod częścią znika na szerokość części, a brzeg cięcia zawsze ma osłonę.
9. Odbiór w pozach: łokieć 0–125, ręka 65 i 78, pochylenie 60, odchylenie 25, skręt 66 stopni. Propozycja progu: 3 mm na widoku, 8 mm w miejscu zasłoniętym.
10. Budżet: jedna duża modyfikacja na postać (do ok. 6 500 trójkątów). Przy dwóch lub trzech potrzebny jest wariant w teksturze i LOD z mniejszą liczbą krawędzi.
