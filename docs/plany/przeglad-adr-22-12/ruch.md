# Ruch i policja: przegląd otwartych ADR-ów (22.12)

Kod: main 1429e6f0. Rejestr: gałąź rejestr-1374 (b9ccca96). Tylko odczyt, bez testów, buildów i zmian w repozytorium.
„Pomiar” = policzone teraz z plików w repozytorium. „Propozycja” = liczba do zatwierdzenia, bez pomiaru.
Otwarte PR-y (API GitHub, 22.12): #2016 (0133 P2b2), #2015 (G-1889), #2013 (code-health), #2010 (H3).

## Skrót

| ADR | Co zostało | Gotowość | Zalecenie |
|---|---|---|---|
| 0116 | przeczesywanie pasów, balans, naprawa kryteriów po decyzji o tempie | brakuje danych | uzupełnić, zbudować jeden etap domykający i do archiwum |
| 0116 + decyzje 22.12 (tempo, obława, wzrok, deszcz) | cztery decyzje bez zapisu w ADR | brakuje danych, jedna zgoda (hash) | uzupełnić i budować (niżej gotowe liczby) |
| 0131 | etap 5 (kierowcy) | założenia nieaktualne | zmienić założenia: wspólna siatka kierowców |
| 0133 | P2b2 w PR #2016, P2b3, P3-P7 | brakuje danych | uzupełnić, sygnalizację podnieść przed P3 na skrzyżowaniach głównych ulic |
| 0136 | wszystko poza sondą etapu 0 | wymaga decyzji użytkownika | uzupełnić i budować, etap 9 skrócić |
| nowy | Kierowca w tłumie | propozycja | po P3/P5 i po domknięciu 0116 |
| 0134 | nic z etapów | zamknięty | do archiwum |
| 0097 | nic | zamknięty 20.12 | już w archiwum |

---

## ADR-0116 Radiowóz Tessenu

**Zrobione:** etapy 1-5c, 6a-6h, 7a-7d, 8a-8d2 mają sekcje „Wykonanie”; ostatnie: 6e #1952, 6f #1960, 6g #1963, poprawki #1981, #1986, #1987, 6h #1993 (dc1bcf2f).

**Zostało:**
1. Przeczesywanie pasów w 150 m po utracie wzroku (§5 „Ucieczka i zgubienie”). W kodzie go nie ma (grep po police-*.ts); `HEAT_SEARCH_RADIUS = 150` (core/src/crime/rules.ts:51) służy kręgowi szukania. `afterHerCar` kończy się przy `heat.searching` (sim/src/world/police-pursuit.ts:126), a radiowozy trzymają `lastKnown`.
2. Balans z medianą ziaren: nigdy nie zmierzony (G-1395; listy „nie sprawdzono” etapów 6c-6h i 8b-8d1).
3. Cztery decyzje z 22.12 (następna sekcja).
4. Znane błędy tej samej części: G-1391, G-1893, G-1896 (jedna funkcja „załoga w środku”), G-1868, G-1856, G-1692, G-1803, G-1805, G-1894.
5. Rzeczy wyniesione już do backlogu: kamery miejskie i witryny jako obiekty, widok uszkodzeń zaparkowanego auta (backlog.md:222-225). Nie blokują zamknięcia.

**Sprzeczność do usunięcia.** §5 podaje cel „poziom 1 zgubiony autem w ≤ 60 s od startu na prostej”. Decyzja 22.12 mówi odwrotnie: radiowóz trzyma tempo od poziomu 1, a ucieczka wymaga skrętów i zgubienia wzroku. Test według ADR-u byłby dziś błędny.

**Rekomendowane kryteria (propozycja):**
- prosta, 120 s, poziomy 1-3: Seki nie gubi radiowozu, mediana 3 ziaren (3, 5, 9);
- dwa skręty z przerwaniem wzroku: `searching` w ≤ 15 s;
- poziom 1 do heat 0: 30-90 s; poziom 2 pieszo z kryjówką ≤ 90 s (jak w ADR); poziom 3: 90-240 s (jak w ADR);
- trzy trasy: al. Tysiąclecia (prosta), Grafa (łuki), Kapucyńska (gęsta sieć).

**Przeczesywanie: liczby (propozycja).** Każda jednostka z załogą w środku bierze inny punkt pasa 40-150 m od `lastKnown`, co najmniej 60 m od punktów pozostałych jednostek, losowany `deriveRandom(seed, "sweep:<id>:<krok wejścia w szukanie>")`. Jedzie bez syreny z prędkością pasa. Po dojeździe nowy punkt. Koniec razem z szukaniem. Test: 2 jednostki po 15 s szukania stoją lub jadą ≥ 40 m od siebie i obie w kręgu; bez zmiany stoją przy `lastKnown`. Zapis bez zmiany schematu, bo drogę jednostki już zapisujemy.

**Rozmiar pliku.** 249 KB. Agent z samym ADR-em musi czytać 1290 linii, w tym plany zastąpione późniejszymi. Po domknięciu: do archiwum, a w `docs/adr` zostaje strona „reguły policji dziś” z liczbami i plikami.

**Kolizje:** podział H4 (`police-call-system.ts`, wspólny dla wszystkich brakujących części), ADR-0136 etap 4 i 9, ADR-0133 P4. H1 nie rusza policji; P3 z H1 zamyka lukę wczytania pościgu bez poświaty (G-1520).

---

## Decyzje użytkownika z 22.12: tempo, obława, wzrok, deszcz

Zapisane tylko w `decyzje.md:611` i w wierszach glitchy. Żaden ADR nie ma ich jako wymagań. Agent dostałby sam kierunek, bez liczb i bez przypadków brzegowych. Proponowany dopisek „Etap 6i” do ADR-0116 (deszcz jako osobny mały PR).

### G-1863 najpierw
Radiowozy z fizyką nie zwalniają przy skanerze. Szybszy pościg przed tą naprawą byłby przy skanerze jeszcze szybszy względem Seki. Kolejność: G-1863 (ADR-0136 etap 4a), potem G-1839.

### G-1839 Tempo
- Dziś: prędkość pasa × `SIREN_SPEED` 1,4 (police-siren.ts:13, police-call-system.ts w `drive`). Pas 8 m/s daje 11,2; rejestr podaje 11,1 m/s wobec jej 12,8.
- Propozycja: tylko dla jednostki poziomu z kontaktem, gdy Seki prowadzi: `cel = max(pas × 1,4, v_Seki + min(5, 0,25 × (odległość − 9 m)))`, najwyżej 36 m/s (130 km/h). Łuki dalej 3,5 m/s², odstęp i hamowanie bez zmian.
- Sufit 36 m/s: planowane hamowanie 4 m/s² daje 162 m drogi; czytanie przeszkód rośnie z v² (`gapAhead`), więc trzeba zmierzyć koszt i zderzenia. Punkt odniesienia: G-1803, ok. 2 zderzenia na przejazd Grafą. Bramka: nie więcej niż dziś.
- Bez zmian: dojazd na wezwanie, szukanie, kontrola za niebezpieczną jazdę (8c2), Seki pieszo.
- Test: 60 s na al. Tysiąclecia przy 12,8, 20 i 30 m/s, odstęp na końcu ≤ odstęp po 10 s + 5 m. Na main pada przy 20 i 30 m/s na pewno (najszybszy pas 13,5 × 1,4 = 18,9 m/s).
- Hash: `determinism-cars` odtwarza scenę PIT na Grafie, 20 s po poziomie 3. Zmiana tempa prawdopodobnie go ruszy (wniosek z odczytu, nie sprawdzony). Decyzja z 22.12 wyklucza zmianę hasha bez osobnej zgody, więc potrzebne jest jedno pytanie.

### G-1869 Obława W-3
- Propozycja: jednostka z flagą `tessen-hunt-car`, której załoga siedzi w środku i widzi Seki za kierownicą (`crewSight`, 40 m, stożek), przez 0,5 s: heat 1 Tessen bez przestępstwa i bez zmiany reputacji, jak `wantedSighting`. Załoga nie wysiada.
- Seki wysiada z auta: działa istniejące `crewToHer` (60 m). Seki znika: zwykłe `searching`, 20 s. Heat 0: radiowóz wraca do obławy, jeśli flaga obławy trwa, inaczej na trasę.
- Załoga, która już wysiadła: idzie pieszo. Nie wraca do auta w biegu.
- Oddział 3 w dwóch radiowozach: na poziomie 1 w pościgu jest ten, który widzi; drugi szuka pieszo. To zgodne z odpowiedzią użytkownika.
- Razem z tym G-1868 (strzelec z okna, gdy w aucie jest sam kierowca).

### G-1390 Wzrok nad dachem
- Dziś `crewSight` celuje w klatkę: 1,25 m (hitscan.ts:139). Oczy załogi 1,6 m (police-sight.ts:18).
- Propozycja: pieszo promień do klatki, a gdy zasłonięty, do oczu (`eyeOf`: 1,50 m stojąc, 1,13 m w kucnięciu).
- Skutek z wymiarów `VEHICLE_SIZE`: ponad sedanem 1,45, hatchbackiem 1,40 i Datsunem 1,375 m ją widać; taksówka 1,60, van 1,95 i dostawczak 2,45 zasłaniają. W kucnięciu zasłania każde auto.
- Za kierownicą bez zmiany celu. Piesi strażnicy i gangi (`ganger-perception.ts:226`) bez zmiany: decyzja dotyczyła załogi radiowozu.
- Test: 20 m od radiowozu w środku szeregu sedanów: stojąc zgłoszenie, w kucnięciu brak, za vanem brak.

### G-1939 Deszcz
- Parametr `grip` istnieje (`step.ts:121`), nikt go nie podaje. Pogoda ma dwa kanały: `rain` 0-1 i `wetness`, które schnie godzinami (core/src/world/weather.ts:27-31).
- Propozycja: `grip = 1 − 0,15 × wetness`. Jezdnia śliska także tuż po deszczu, czyli zawsze wtedy, gdy gracz widzi mokry asfalt. Gdyby czytać sam `rain`, obraz i jazda by się rozjeżdżały.
- Zakres: auto na kołach prowadzone przez Seki. Hovercary nie mają opon, więc bez zmian. Pod dachem (P-1, P-2, W-3) 1.
- Test: droga hamowania ze 100 km/h dłuższa o 10-22%, zmiana pasa przy 60 km/h bez utraty panowania z pełną asystą.
- Hash: `determinism` nie ma aut; `determinism-cars` może się zmienić, jeśli godzina sceny ma `wetness` > 0 (niesprawdzone).

---

## ADR-0131 Przezroczyste szyby

**Zrobione:** etapy 0-2, 1a, 3a (#1953), 3b (#1991, ca435203). **Zostało:** etap 5, kierowcy w jadących autach; potem przyciemnienie 25/65% zamiast 85%.

**Dlaczego założenie etapu 5 jest nieaktualne.** Tekst każe wypiec kierowcę do zbliżenia auta i obiecuje „bez nowych wywołań” oraz „bez zmian w core i sim”.
- Limit zbliżenia 12 tys. trójkątów. Porsche ma 11 696, Datsun 11 489, radiowóz 11 493 (ADR, „Ryzyka”). Zostaje 304, 511 i 507 na człowieka, a radiowóz ma mieć dwoje.
- Limit zbliżeń nazwanych 1 228 800 B, zajęte 1 113 072 B (pomiar: 284 092 + 695 472 + 133 508). Zostaje 115 kB na trzy wyglądy.
- Kto siedzi w środku, zmienia się w grze: porwanie, załoga poza radiowozem, wrak bez kierowcy (ADR-0130). Renderer tego nie dostaje. Potrzebne pole widoku.
- Efekt jest mały: jadących zbliżeń jest naraz 2 na High, 1 na Medium, 0 na Low (vehicle-fleet.ts:40-43), a gdy Seki jedzie, jedno z nich to jej auto.

**Propozycja:** jedna wspólna siatka kierowców wzorem `CrowdViews` (figury tłumu w jednej siatce), nieruchoma poza siedząca z istniejącego klipu „Driving” (`car-seat-pose.ts`), tylko dla aut ze zbliżeniem. Najwyżej 4 osoby (2 auta po 2), do 1500 trójkątów na osobę, +1 wywołanie rysowania. Kontrakt `Transform.occupants?: 0 | 1 | 2`, bez zapisu, wzorem `Transform.signal`: ruch 1, wrak 0, radiowóz = załoga w środku. Low bez zmian.
**Test:** porwanie zdejmuje figurę w tym samym kroku; radiowóz po wysiadce załogi pusty; wzrost figury 1,59 m nie przebija dachu żadnej bryły (sonda `seatFaults`); auto z kierowcą ma przyciemnienie z pliku, puste jadące 0,85.
**Kolejność:** po podziale H6 (renderer). Priorytet niski. Jeżeli powstanie „Kierowca w tłumie”, widoczne osoby w autach stają się informacją dla gracza i priorytet rośnie.
**Poza ADR-em:** G-1866 (dziury w spodzie Datsuna i radiowozu), G-1867, G-1655, G-1853 mają własne wpisy.
**Niesprawdzone:** liczba trójkątów figur tłumu i modelu kierowcy z puli; obraz szyb w grze.

---

## ADR-0133 Ruch według prawa drogowego

**Stan:** P1 #1884, P2a #1970, P2b1 #1982 na main. P2b2 w PR #2016 (weryfikacja PRZYJĘTE, runda 4, sekcja stanu na gałęzi). P2b3 (10% agresywnych) czeka na dwie poprawki, opisane z warunkiem. P3-P7 niezaczęte.

**P3 nie da się zbudować z samego ADR-u. Powody:**
1. **Danych o znakach nie ma w repozytorium.** W `data/osm` jest 0 węzłów `give_way` i `stop` (pomiar, 8 plików). Import je odrzuca: `wayNodeTags` zostawia tylko przejścia, światła i bramy (tools/osm-import/src/osm.ts:155-163). Nie wiadomo więc, czy w OSM Lublina ich nie ma, czy zgubił je import.
   Propozycja: dodać oba tagi do filtra, a dane przyjdą z cotygodniowym odświeżeniem mapy (G-1906 naprawione w #2007). P3 na nie nie czeka.
2. **Trasa nie zna klasy drogi.** `TrafficRoute` i `RouteRow` (traffic-lane.ts:29, traffic-pieces.ts:17) mają nazwę i prędkość, bez klasy; klasa jest tylko w `road-chains` w czasie wypieku.
   Propozycja: pole `ranks: [od, do, 0-4][]` w `RouteRow` (primary 4, secondary 3, tertiary 2, residential i unclassified 1, living_street i dostawy 0, łącznice jak ich droga), wypiekane `pnpm osm:props`. Zmienia kafle, zapisu nie.
3. **Klasa rozstrzyga niecałą połowę skrzyżowań.** Pomiar: 132 węzły z trzema i więcej wlotami, w 70 (53%) wszystkie wloty mają tę samą klasę: 39 osiedlowych, 15 tertiary, 14 secondary, 2 primary. Rachunek po węzłach OSM; duże skrzyżowanie dwujezdniowe daje kilka węzłów. Prawa ręka na skrzyżowaniu dwóch głównych ulic w Lublinie wygląda źle i korkuje.
   Propozycja: tam, gdzie są światła, działa sygnalizacja (niżej). Bez świateł i przy równej klasie secondary lub wyższej: droga prosta przed skręcającą, potem prawa ręka.
4. **Kryterium „zero zderzeń brył” nie przejdzie na starcie.** G-1695: 1 zderzenie w minucie szczytu w ziarnach 2, 3, 5, 8, 19, 20, 21 (stan z 19.12).
   Propozycja: przed P3 pomiar na dzisiejszym main; w PR P3 cel 0 w ziarnach 1-8 i G-1694, G-1695, G-1777, G-1836, G-1746 jako jedna paczka.
5. „bench:ab w szumie” to nie próg. Propozycja: mediana 10 par ≤ +3%.

**Sygnalizacja.** Użytkownik 19.12 zgodził się: osobny ADR po P3. Dane mówią, żeby zrobić ją razem z P3: 35 węzłów `traffic_signals` w `data/osm`, wszystkie na jezdniach (pomiar). Gra już stawia sygnalizatory jako rekwizyt (`trafficSignal`, prop-street.ts:278) i rysuje linie P-14. Stoją i nic nie robią.
Propozycja na nowy krótki ADR (przed P3):
- cykl 60 s: 26 s zielone, 3 s żółte, 1 s wszystkie czerwone na każdą z dwóch faz; faza = (zegar ruchu + przesunięcie z id węzła) mod 60, więc bez zapisu i bez losowania;
- grupa = węzły świateł do 40 m od siebie; grupy sprawdza kurator topografii;
- 23:00-5:00 żółte pulsujące, wtedy działa pierwszeństwo z P3;
- radiowóz z syreną na trasie dostaje zielone 4 s wcześniej (zielona fala), co gracz widzi jako zapowiedź pościgu;
- quickhack na sygnalizator: 6 s wszystkie czerwone, 8 RAM (do strojenia); pościg i ruch stają albo jadą na syrenie;
- przejazd na czerwonym przy patrolu wchodzi do gotowej reguły `recklessDriving` (8c2), która dziś pomija światła z powodu ich braku (reckless.ts:7-12).
Test: na skrzyżowaniu ze światłami przez 5 minut nikt nie wjeżdża na czerwonym poza syreną; średni czas przejazdu 5 punktów z G-1597 nie dłuższy niż dziś o ponad 15%.

**P4 (syreny, korytarz życia).** Pkt 4 nie mówi, co robią dwa pojazdy z syreną: to G-1692 (czekają na siebie). Propozycja: między nimi obowiązują pkt 4.3-4.7. „Czas dojazdu +10%” liczyć od stanu po G-1839 i G-1863, inaczej próg porównuje różne pościgi.

**P5 (piesi).** Dane są: obrysy zebr w kaflach (`crossingBands`, content/lublin/crossing-bands.ts:54), 314 węzłów `crossing`. Brakuje liczb. Propozycja: auto zwalnia do 30 km/h od 25 m tylko wtedy, gdy ktoś stoi na zebrze albo idzie ku niej i jest do 1,5 m od wlotu (`CROSSING_EXIT`); przy pustym przejściu jedzie normalnie. Zatrzymanie 2 m przed pasami. Limit: jeśli ludzie idą ciągiem ponad 12 s, auto rusza w pierwszą lukę 3 s. Kolizja z 0136 §4 i §5: wspólny odczyt „pieszy na drodze”, jeden plik.

**P6** gotowy do budowy (reguły, liczby i próg −10% są).

**P7.** Tramwaje: Lublin nie ma ich dziś, a gra ma metro i trolejbusy. Skreślić. Zostaje jedna reguła „wpuść trolejbus z przystanku” (dane i sygnał odjazdu są, `TROLLEY_DWELL`): włączyć do P3 jako jego ostatni mały PR.

**Kolizje:** H5 (podział `traffic-system.ts`, 499 z 500 linii): `traffic-yield.ts` wydzielić przed P3, inaczej P3 dopisuje do pliku bez miejsca. 0136 etapy 1 i 10 ruszają ten sam plik: najpierw #2016, potem 0136 etap 1, potem H5, potem P3.

**Pytanie 9 z ADR-u** (wykroczenia Seki jako czyny): zastępuje je propozycja „Kierowca w tłumie”.

---

## ADR-0136 Auta potrącają Seki

**Zrobione:** nic na main (grep `playerStrikes`, `strikePlayer`: brak). Sonda etapu 0 jest na gałęzi `test/adr0136-etap0` (af1d28a0), bez PR-a; pomiary trwają. H3 w PR #2010.

**Pomiary etapu 0 (logi `0136-e0-wyniki`, ziarna 3, 5, 9):**
- Bramka 1 zaliczona: 0 uderzeń od 5 m/s na 300 prób przy ruchu i 300 przy radiowozach.
- Punkt 3, 10 minut pościgu pieszo, mediana uderzeń radiowozów: 0 we wszystkich trzech sposobach chodzenia. Łącznie jedno w 90 minutach, 19 km/h i 3 HP.
- Punkt 3, auta z ruchu: mediana 1 (środek pasa), 6 (zygzak co 8 s), 1 (zygzak na 80 m); w tym rzuty 0, 3, 1.
- Punkt 4, strzelanina: auta spłoszone przy zygzaku na 80 m mediana 2, pozostałe 1.
- Punkty 2 i 5: jeszcze bez wyniku w chwili pisania.

**Skutek.** ADR sam mówi: „Jeśli mediana to 0, etap 9 czeka na jego decyzję”. To jedyne pytanie do użytkownika.
Propozycja: radiowóz dalej zawsze hamuje, bez taranowania. Etap 9 skrócić do uderzenia i styku oraz §7.1 (bryła nie powstaje na niej i zawsze może stanąć). Wypadają §7.2-7.4 (granica 51 m, cofanie, czekanie 3 s) i §7.6. Chroniłyby przed zdarzeniem, które w pomiarze nie wystąpiło, a dają widoczne pojawienie się radiowozu na prostej ulicy i osobny stan w zapisie. Przed teleportem bryły na nią i tak chroni §1.7 (głęboki styk bez obrażeń).

**Poza tym ADR jest gotowy:** liczby z podanym źródłem (obliczone, przyjęte), przypadki brzegowe, przełącznik, testy, które padają, kontrakty.

**Braki:**
1. Napisany przed H1. Nowy stan HUD (`carWarning`) musi mieć wpis w tabeli K3, nowe oko w locie metodę czyszczącą i test K4, a pól `CameraRig` nie może przybyć (baza 40, #2013). Etapy 12 i 13 po P2 i K3 z H1. Numery linii `compose.ts` i `session-flow.ts` zmienią się po K2.
2. `vehicle-system.ts` jest na granicy (`run` 108 ze 120 linii, H13), a ruszają go etapy 1, 4, 7, 9 i 11. Wydzielić `car-boarding.ts` i `car-seat.ts` razem z etapem 3.
3. Etap 4a przed G-1839.
4. Punkt 5 zależny od wzoru spłoszonych aut z #2016 (`turnBrakeWay`): pomiar powtórzyć po scaleniu.
5. Przy zygzaku w pościgu 6 uderzeń na 10 minut po ok. 16 HP to ponad 90 HP. Cel strojenia (propozycja): mediana najwyżej 3 w 10 minut przy zygzaku, od tej liczby wydłużać karencję z 2 do 4 s.

**Kolejność:** H3 (#2010) → etapy 1-4 (naprawiają dzisiejsze błędy, włączone od razu) → 5-8 → 10, 11 → 9 skrócony → 12, 13 po H1 → 14, 15.

---

## Propozycja nowego ADR-u: Kierowca w tłumie (skradanie za kierownicą)

**Co widzi gracz.** Po zgubieniu wzroku policji w aucie nie trzeba uciekać dalej. Można wtopić się w ruch: zwolnić do limitu, włączyć kierunkowskaz przed skrętem, stanąć na czerwonym. Radiowóz przejeżdża obok i nie poznaje Seki. Przejazd pod prąd albo 80 km/h przy patrolu zdradza ją od razu.

**Dlaczego u nas.** Części już są: ruch według polskich przepisów (0133), kierunkowskazy w aucie Seki pod `[` i `]` i światła stopu (0134, dziś bez wpływu na grę), wykrywanie jazdy pod prąd i po chodniku (`reckless.ts`), przyciemnione szyby (0131), krąg szukania (6d), przebrania pieszo (0033). W znanych grach z otwartym miastem zwykle wystarcza odjechać albo przemalować auto; tu działa zachowanie na drodze. (Porównanie z wiedzy ogólnej, bez przeglądu rynku.)

**Dziś:** każda załoga w 40 m poznaje Seki natychmiast, w każdym aucie: `else if (hunted) w.seen = 1` (police-patrol-system.ts, `watch`).

**Zasady (propozycja):** tylko w `searching` i tylko za kierownicą.
| Sytuacja | Zasięg i czas rozpoznania |
|---|---|
| wykroczenie (pod prąd, chodnik, ponad 20 km/h powyżej limitu, czerwone) | 40 m, od razu, jak dziś |
| auto, w którym ją widziano, jazda zgodna z przepisami | 20 m, 3 s |
| inne auto, jazda zgodna z przepisami | 8 m, 4 s |
| skręt bez kierunkowskazu | rozpoznanie 1,5 raza szybciej przez 5 s |
| skradziony radiowóz z lokalizatorem | bez zmian, zawsze znana |
„Auto, w którym ją widziano”: flaga domeny z id auta, kasowana przy heat 0; zapis bez zmiany schematu. Wskaźnik: istniejąca sylwetka przy gwiazdkach.
**Test:** ta sama trasa 60 s w kręgu szukania z patrolem w 25 m: zgodnie z przepisami bez kontaktu, pod prąd kontakt w ≤ 1 s. Mediana 3 ziaren.
**Zależności:** przeczesywanie pasów i G-1839 (0116), limit pasa w danych trasy, najlepiej sygnalizacja. Złoty hash `determinism` bez aut, więc bez zmiany.
**Koszt:** 3 PR-y (rozpoznawanie, wykroczenia i kierunkowskaz w sim, HUD i teksty). Dziś `signal` auta Seki żyje tylko w silniku (`own-car-lamps.ts`), więc trzeba przenieść dźwignię do `InputFrame` i sim: to zmiana kontraktu.

---

## Pominięte

- **ADR-0134:** cztery etapy na main: #1894 (2e905c92), #1923 (994be3ee), #1946 (d43af321), #1961 (4b701859), poprawki #1934, #1942, #1983. Zostały pojedyncze glitche (G-1748, G-1769, G-1770, G-1779, G-1780, G-1781, G-1859, G-1860), każdy z wpisem. Do przeniesienia przy archiwizacji: pochylenie aut ruchu (decyzja 19.12, klasa G-723), przycisk pada na kierunkowskaz, pomiar snopów na prawdziwym telefonie.
- **ADR-0097:** w archiwum od 20.12 (`docs/adr/archiwum/0097-prowadzenie-aut.md:285`, „Zamknięcie 20.12”). Trzy odłożone punkty w backlogu (backlog.md:71, 73, 75).

## Pytania do użytkownika
1. ADR-0136: radiowóz w pomiarze praktycznie jej nie trafia. Zostaje „zawsze hamuje”? Rekomendacja: tak.
2. Sygnalizacja świetlna teraz, razem z pierwszeństwem, zamiast po nim? Rekomendacja: tak.
3. „Kierowca w tłumie” jako nowa mechanika? Rekomendacja: tak, po domknięciu pościgu.
4. Zgoda na ręczną zmianę hasha `determinism-cars` przy tempie pościgu (G-1839) i deszczu (G-1939), z regułą w commicie. Rekomendacja: tak, tylko te dwie poprawki.

## Czego nie sprawdzono
- Gry w przeglądarce ani na telefonie. Żadnego testu nie uruchomiono.
- Czy G-1839 i G-1939 naprawdę ruszają `determinism-cars` (wniosek z opisu sceny).
- Efekty z §7 ADR-0116 (kurz i bryzgi): są pliki `vehicle-hover-fx.ts` i `hover-hum.ts`, zakresu nie porównano z ADR-em.
- Bramki 2 i 5 ADR-0136: pomiar w toku.
- Grupowania 35 węzłów świateł w skrzyżowania.
