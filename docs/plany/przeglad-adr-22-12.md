# Przegląd otwartych ADR-ów Seki Senshi (22.12.2026)

ADR to zapisana decyzja projektowa z etapami budowy. Stan z kodu main (1429e6f0, sporne miejsca sprawdzone na bdee88c6) i z rejestrów na gałęzi rejestr-1374. Tylko odczyt: nie uruchamiałem gry, testów ani buildów.

Trzy pojęcia, które wracają:
- **złoty hash**: test pilnujący, że symulacja liczy się co do bitu tak samo; jego zmiana wymaga Twojej zgody,
- **propozycja**: liczba od agentów, bez pomiaru w grze,
- **H1, H4, H5**: podziały zbyt dużych części kodu z planu z 22.12 (H1 sprzątanie po starej grze, H4 wezwania policji, H5 ruch uliczny).

## 1. Najważniejsze wnioski

1. Z 49 ADR-ów w `docs/adr` 41 ma jeszcze coś do zrobienia albo do zapisania, a tylko dwa mają części gotowe do budowy bez uzupełnień: podział dużych plików (H1, po scaleniu PR #2017) i potrącanie Seki przez auta (etapy 1–4).
2. Najczęściej brakuje liczb, testu przyjęcia i przypadków brzegowych; prawie wszystko mogą dopisać agenci, a propozycje wartości są w sekcji 3.
3. Najbliżej widocznego efektu jest walka wręcz: kopnięcie i unik działają w grze od 21.12 (#1974), ale kopnięcie wygląda jak cios pięścią, a unik nie ma animacji.
4. Dziewięć ADR-ów warto połączyć z innymi albo domknąć na podstawie tego, co już jest w main, a trzy kolejne (grafika realistyczna, 1200 mieszkańców, przebudowa parkingu Alchemii) można zamknąć tylko po Twojej odpowiedzi.
5. Na wyróżnik gry proponuję pamięć i przewidywalność miasta: Golem z prawdziwą prognozą pogody jako tani początek, a potem wspomnienie świadka, w którym gracz ogląda własny czyn cudzymi oczami.

## 2. Otwarte ADR-y

Gotowość: **gotowy**; **uzupełnić** (agenci mają propozycję wartości); **decyzja** (czeka na Ciebie); **porządek** (zamknąć albo połączyć).

### Ruch i policja
| ADR | Co zostało | Gotowość | Zalecenie |
|---|---|---|---|
| 0116 Pościg policji | przeczesywanie ulic po zgubieniu Seki, wolniejsza kolumna we mgle, tempo radiowozu, obława W-3, wzrok nad dachem, śliska jezdnia, pomiar balansu | uzupełnić | dopisać liczby do Twoich decyzji z 22.12 i zbudować jako etap domykający |
| 0133 Ruch według prawa drogowego | objazdy (PR #2016), 10% agresywnych kierowców, pierwszeństwo, korytarz dla syreny, piesi na pasach, trolejbus | uzupełnić | pierwszeństwo po podziale H5; światła: pytanie 6 |
| 0136 Auta potrącają Seki | pomiar wstępny bez wyniku punktów 2 i 5, etapy 1–15 | etapy 1–4 gotowe | zacząć od 1–4, bo naprawiają dzisiejsze błędy |
| 0131 Przezroczyste szyby | kierowcy widoczni w jadących autach, jaśniejsze szyby | uzupełnić | na koniec kolejki, efekt prawie niewidoczny |

### Walka, skradanie, zlecenia
| ADR | Co zostało | Gotowość | Zalecenie |
|---|---|---|---|
| 0125 Walka wręcz | obraz kopnięcia, ciężkiego ciosu i uniku; osiłek Hebi na mapie | uzupełnić | pierwszy w kolejce |
| 0110 Starcia zleceń | biuro Tessen i nabrzeże W-3, cicha droga w każdym układzie, odstęp fal rajdu | uzupełnić | poprawić sprzeczne reguły sprawdzania, potem budować |
| 0089 AI walki i trudność | strojenie, osłony poza W-3, flankowanie, znak przed serią | decyzja | czeka na Twoją ocenę walki w W-3 (pytanie 5) |
| 0075 Chwyt i zwłoki | szybsze zabicie w chwycie (0,8 s, decyzja z 19.12), bezwładne ciała przy strzale i upadku | uzupełnić | jeden PR z czasem, reszta: pytanie 5 |
| 0135 Golem v.XIV (nazwa hakowania) | zmiana nazwy w tekstach i kodzie, kwestia Moriego | uzupełnić | budować, gdy otwartych gałęzi jest mało; kwestię Moriego wybierzesz przy wdrożeniu |
| 0091 Życie miasta | tylko strojenie po Twojej grze | porządek | strojenie do backlogu, poprawić zapis o etapie 8 (jest zrobiony), zamknąć |
| 0073 Ikony i ubrania | lamówka rzadkości, wspólne kolory, drobiazgi | porządek | połączyć z 0086 |

### Ludzie, dialogi, postacie
| ADR | Co zostało | Gotowość | Zalecenie |
|---|---|---|---|
| 0101 Sprzedawcy Alchemii | 9 stojących figur bez rozmowy, 3 puste okienka, godziny pracy | uzupełnić | budować według listy 12 stanowisk |
| 0060 Głosy i dźwięk | kroki zależne od podłoża, dźwięki na ulicy, zaczepki przechodniów; głosy odłożone | uzupełnić | rozdzielić: dźwięk i zaczepki tekstem teraz, głosy dalej odłożone |
| 0132 Generator postaci | żadna postać z generatora nie jest jeszcze w grze | decyzja | skrócić drogę do pierwszej postaci (pytanie 4) |
| 0086 Ubrania | hełm i kamizelka jako modele | uzupełnić | hełm i kamizelka z własnych skryptów Blendera |
| 0076 Modele postaci | lżejsze tekstury tła, limit pamięci, modele w tłumie | porządek | tekstury jako osobny mały PR, reszta do 0132 |
| 0081 Mieszkańcy (1200 osób) | całość, poza pogodą zrobioną gdzie indziej | decyzja | zastąpić małą grupą stałych bywalców (pytanie 2) |
| 0102 Karty lokacji | dług scen w ok. 28 kartach, spis częściowo nieaktualny | porządek | zamknąć po przeniesieniu długu do backlogu w 5 paczkach |
| 0124 Dialog kwestiami | czas kwestii z nagrań | porządek | połączyć z 0060, bez głosów nie ma co robić |

### Miasto i grunt
| ADR | Co zostało | Gotowość | Zalecenie |
|---|---|---|---|
| 0068 Zespół zamkowy | Donżon, Kaplica, detale dziedzińca, wiadukt, drzewa | uzupełnić | Kaplica pierwsza, bo przed nią kończy się akt III |
| 0104 Grunt ulic z grafu | Stare Miasto, wypełnienia, usunięcie starego kodu | uzupełnić | powtórzyć próbę na dzisiejszym main i dokończyć |
| 0078 Operacje na wielokątach | jeden etap na plikach, które usuwa 0104 | porządek | połączyć z 0104 |
| 0080 Przekrój ulicy | styk przekroju, jedna kontrola zamiast sześciu | porządek | połączyć z 0104, kontrola jako osobny mały PR |
| 0111 Plac Centrum Kultury | dźwięk, obraz filmu, detal, animacje | uzupełnić | podzielić na trzy PR-y |
| 0094 Meble miejskie | figura Sztukmistrza na linie nad Grodzką | uzupełnić | jeden mały PR zamyka ADR |
| 0087 Place budowy | drukarka 3D i koparka | uzupełnić | dom rosnący z dniami gry |
| 0084 Mokre ulice | wierniejsze odbicia, kręgi i rozbryzg pod stopą | uzupełnić | najpierw test z kałużą, skreślić drogie odbicia ekranowe (SSR) (cofnięte 22.12: wracają do próby P1c) |
| 0062 Zabytki | Trybunał Koronny, Dominikanie, Bernardyni | uzupełnić | Trybunał pierwszy, Donżon i Kaplica przechodzą do 0068 |
| 0064 Więcej danych z OSM | tablice pamięci, odjazdy, skarpy, rejestr zabytków | porządek | wybrane przez Ciebie pozycje do backlogu, potem zamknąć |
| 0114 Cały Lublin | rozrost wstrzymany przez Ciebie 20.12 | decyzja | teraz tylko narzędzia importu (pytanie 7) |
| 0093 Galeria Alchemii | parking jako pierścień wokół atrium | decyzja | skreślić parking i zamknąć (pytanie 2) |

### Wnętrza, interfejs, platforma, proces
| ADR | Co zostało | Gotowość | Zalecenie |
|---|---|---|---|
| 0099 Wyposażenie wnętrz | zestawy dla kliniki, Koi i kapsuły, ok. 30 sklepów, połysk i wilgoć | uzupełnić | próba połysku na jednej klinice |
| 0098 Karty pomieszczeń | dług zasad w kartach | porządek | jedna kolejka wnętrz w 0099 |
| 0106 Nawigacja GPS | piętra i drzwi, znacznik w zapisie, trasa dla auta | uzupełnić | najpierw drzwi, bo dziś linia przecina ścianę kliniki |
| 0107 Pad w menu | znaki przycisków pada w podpowiedziach | uzupełnić | mały PR po #2017 i zmianie klawisza radia |
| 0079 Telefon i APK | pomiar na telefonie, podpis APK | decyzja | zbudować tryb pomiaru, potem 15 minut z Twoim telefonem (pytanie 8) |
| 0057 Ekran ładowania | podgląd postaci, zacięcie przy starcie gry | uzupełnić | po H1, razem z pomiarem telefonu |
| 0031 Podział dużych plików | H1, H4, H5, reszta H9; część bez decyzji | H1 gotowy po #2017 | H5 po #2016; dopisać do ADR-u tabelę rundy 2 |
| 0123 Grafika realistyczna | całość, tylko szkic | decyzja | zamknąć (pytanie 2) |
| 0121 Kontekst agentów | wpisać pomiar, znaleźć przyczynę przekroczeń | porządek | zostaje w `docs/adr` jako obowiązująca reguła |
| 0046 Testy e2e | długie limity czasu, wydajność we wnętrzu | porządek | zostaje jako reguła, dług do backlogu |

**Bez pracy do wykonania (8):** 0134 światła aut, 0058 żywe miasto, 0063 licencje, 0056 języki i 0122 procedury mają etapy w main; pierwsze dwa i dwa ostatnie do archiwum, 0063 zostaje jako zasada licencji. 0001 warstwy, 0002 system encji i 0054 proces glitchy to stałe reguły.

## 3. Braki, które uzupełnią agenci

Wszystkie wartości to propozycje, chyba że podano inaczej.

**Pościg policji (0116)**
- Tempo według decyzji „Szybciej zawsze”: gdy radiowóz widzi Seki w aucie, jedzie z większą z dwóch prędkości: pas × 1,4 albo jej prędkość + do 5 m/s zależnie od odległości, najwyżej 36 m/s; w łukach zwalnia jak dziś. Bramka: nie więcej zderzeń na Grafa niż dziś.
- Najpierw G-1863: radiowozy z fizyką nie zwalniają przy skanerze.
- Przeczesywanie: każdy radiowóz jedzie bez syreny do innego punktu 40–150 m od ostatniego kontaktu, punkty co najmniej 60 m od siebie. Test: po 15 s dwa radiowozy są w kręgu i co najmniej 40 m od siebie.
- Czas ucieczki liczony od ostatniego kontaktu. Samo szukanie zajmuje dziś 20, 50 i 90 s dla poziomów 1, 2 i 3 (`core/src/crime/rules.ts:46`). Mediana z przeczesywaniem do 45, 80 i 120 s.
- Mgła (Twoja decyzja z 19.12): wzrok we mgle już się skraca, ale przy wolnej jeździe kolumna strzelała (pomiar z 19.12, 6 strzałów przy 6 m/s) i nie zwalnia celowo. Prędkość razy udział wzroku, najmniej 0,6; bez strzałów od gęstości mgły 0,5.
- Obława W-3: załoga, która widzi auto Seki przez 0,5 s, zaczyna pościg poziomu 1; druga szuka pieszo.
- Wzrok nad dachem: jeśli tułów jest zasłonięty, liczy się głowa (1,50 m stojąc, 1,13 m w kucnięciu). Sedan nie zasłania stojącej, van zasłania.
- Deszcz: przyczepność 1 − 0,15 × mokrość jezdni, tylko auto Seki. Test: hamowanie ze 100 km/h dłuższe o 10–22%.

**Ruch i potrącenia (0133, 0136, 0131)**
- Klasa ulicy zapisana w trasie ruchu; przy równych ulicach prawa ręka, a na głównych jadący prosto przed skręcającym (klasa nie rozstrzyga 70 ze 132 skrzyżowań). Cel: 0 zderzeń w minucie szczytu na ziarnach 1–8, koszt do +3%.
- Pieszy na pasach: auto zwalnia do 30 km/h od 25 m, staje 2 m przed zebrą, po 12 s ciągłego ruchu rusza w pierwszą lukę 3 s.
- Potrącenia: pomiar 5 powtórzyć po #2016. Cel: najwyżej 3 uderzenia na 10 minut pościgu z zygzakiem (dziś 6), w razie potrzeby przerwa ochronna 4 zamiast 2 s.
- W pomiarze radiowozy prawie nie trafiały Seki (mediana 0, jedno uderzenie w 90 minutach). Zgodnie z Twoją odpowiedzią z 22.12 radiowóz dalej zawsze hamuje, więc etap 9 skracam do uderzenia i styku. ADR każe pokazać Ci tę liczbę przed etapem 9, dlatego jest tutaj.
- Szyby: jedna wspólna siatka nieruchomych kierowców do 1500 trójkątów, tylko w autach z bliska.

**Walka i zlecenia (0125, 0110, 0075, 0135)**
- Zdarzenie ciosu dostaje pole z rodzajem ruchu (ciężki, kopnięcie), unik pole w pozycji postaci. Test: każdy ruch gra swoją animację, moment trafienia ±1 klatka, zrzuty z obu kamer.
- Klipy źródłowe leżą tylko w tym kontenerze (`/root/mixamo/combat`), więc etap trzeba zrobić w tej sesji albo od razu zapisać w repozytorium wypieczone tabele.
- Osiłek Hebi: po jednym w 3 terytoriach, zaczepka raz na walkę, z 2–6 m, 1,5 s.
- Biuro Tessen: wykrycie kończy zlecenie, więc zwolnić je z wymogu głośnego wejścia; cicha droga zostaje obowiązkowa. Nabrzeże: strażnicy nie pojawiają się w miejscu, które gracz widzi.
- Cicha droga: przerwa w patrolu 1,5 raza dłuższa niż przejście, nie rzadziej niż co 12 s, test na 20 układach (dziś 4 bez okna).
- Rajd na Oyajiego: 15 s odstępu także po limicie 45 s.
- Chwyt: zabicie 0,8 s, duszenie 1,2 s; animacja skalowana także przy przyspieszającej umiejętności (0,48 i 0,72 s). Zmiana dotknie ok. 10 plików testów.
- Golem: „quickhack” jest zapisany w stanie gry (`core/src/progression/style.ts:9`), więc zmiana podnosi wersję zapisu z 69 na 70 i, według odczytu, może ruszyć złoty hash wbrew założeniu ADR-u. Odmiana „Użyj Golema” zostaje jak przyjęta.

**Ludzie (0101, 0060, 0086, 0076)**
- Godziny: stragany i kioski 10–19, barista 7–22, bar i grill 17–3, nocny wózek 20–4. Handel tylko w kwiaciarni i serwisie telefonów, reszta rozmawia.
- Kroki: bruk, metal, kałuża, wnętrze, po 4 próbki na licencji CC0 (dziś jest tylko beton).
- Zaczepki tekstem: najwyżej jedna naraz, co 25 s, ta sama osoba raz na 5 minut, 60 kwestii. Ulica nadaje Seki jeden z 6 przydomków z tego, co naprawdę zrobiła. Test: 8–20 zaczepek w 10 minut spaceru, 0 w walce i rozmowie.
- Hełm do 1500, kamizelka do 2500 trójkątów, tekstury 512 px. Postacie tła też 512 px, z limitem pamięci 100 MiB na słabych i 300 MiB na mocniejszych urządzeniach.

**Miasto (0068, 0104, 0111, 0094, 0087, 0084, 0062)**
- Kaplica: okap ok. 7 m, kalenica 15,3 m; Donżon 16,9 m; tolerancja 0,5 m. Seki ma dojść do drzwi z dziedzińca.
- Stare Miasto: żaden rodzaj wady nie rośnie, trójkąty gruntu najwyżej +5%, chodniki bez danych brukowane przy brukowanej jezdni.
- Plac CK: PR 1 dźwięk i film, PR 2 detal i linka, PR 3 animacje. Sześć klipów słyszalnych do 25 m. Na ekranie 4–6 plansz z ostatnich czynów gracza.
- Sztukmistrz: własna sylwetka, 5,5 m nad jezdnią, przejście w 60 s, w deszczu stoi z parasolem.
- Drukarka 3D: ściana rośnie 0,4 m na dobę do 6 m, liczona z zegara bez zapisu.
- Kałuże: najpierw kadr testowy z kałużą (G-1128), odbicie latarni do 5 stopni od poprawnego kierunku.
- Trybunał: wysokości z danych lotniczych, zdjęcia tylko z czystą licencją; bez nich potrzebne będą Twoje zdjęcia czterech ścian.

**Wnętrza, interfejs, telefon (0099, 0106, 0107, 0079, 0057)**
- Połysk: 2–4 płaskie plamy na pokój z narysowanym odbiciem lampy. Próba w klinice: zmiana 0,5–3% obrazu, 0 nowych wywołań rysowania; poniżej 0,5% połysk skreślić.
- GPS: istniejący graf wnętrz, 0 odcinków przez ścianę, z Koi na podwórze najwyżej 40 m, strzałka góra lub dół. Znacznik gracza w zapisie. W aucie trasa po pasach.
- Pad: ostatnio użyte urządzenie zmienia znaki w podpowiedziach, domyślnie Xbox, dla pada Sony znaki PlayStation.
- Telefon: przycisk pomiaru w ustawieniach, 5 scen po 60 s i 10 minut na nagrzanie. Mediana klatki do 33 ms, p95 do 50 ms, spadek po 10 minutach do 20%. Start gry do 10 s.

## 4. Co połączyć, zmienić albo zamknąć

**Połączyć (5):**
- 0078 i 0080 z 0104: zostały prace na plikach, które 0104 usuwa.
- 0098 z 0099: ta sama kolejka wnętrz w dwóch dokumentach.
- 0073 z 0086: siatki ubrań robi już 0086. Nie łączę 0086 z generatorem postaci, choć tak proponowała jedna z ocen: hełm i kamizelka są małe i nie powinny czekać na generator.
- 0124 z 0060: czas kwestii z nagrań nie ma sensu bez nagrań.

**Domknąć po przeniesieniu resztek do backlogu (4):** 0091, 0102, 0064 i część 0076. Resztki z 0091 i 0064 to Twoje decyzje, więc muszą trafić do backlogu z tym dopiskiem. Przy 0102 trzeba też zgłosić błąd: Ren na dachu pawilonu jest osiągalny (test `alchemia-pavilion.test.ts` to przechodzi), ale torba z łupem obok niego według pomiaru z karty nie. Ważność S3, wpisu w rejestrze nie ma.

**Zmienić założenia:**
- 0116 ma 249 KB i zawiera plany zastąpione późniejszymi. Po ostatnim etapie do archiwum, a w `docs/adr` jedna strona „jak działa policja dziś”.
- 0133: tramwaje skreślić, bo Lublin ich nie ma.
- 0110: sprawdzanie zleceń ma uwzględniać ich rodzaj, inaczej agent poprawia wynik testu zamiast gry.
- 0084: skreślić odbicia ekranowe (drogie na telefonie, bez budżetu). Rozbryzgi deszczu już są.
- 0114: etapy rozrostu zastąpić listą warunków wznowienia.

**Zostawić jako reguły:** 0121 i 0046, bo odwołują się do nich `CLAUDE.md` i instrukcje agentów. W 0121 nie podnosiłbym budżetów od razu: budowniczy zaczyna z medianą 55 tys. tokenów przy limicie 30, weryfikator 33 przy 20, a podniesienie limitu ukryłoby przyczynę.

**Tylko po Twojej odpowiedzi:** 0123, 0081, 0093, odległe etapy 0075.

## 5. Wyróżniki

Oceniłem 14 pomysłów. Akt I ma według planu 120 minut, a bot przechodzi go w 2–5 minut bez czytania dialogów (`docs/plany/trasa-2h.md`), więc wygrywają rzeczy, które dają graczowi zajęcie na ulicy. Porównania z innymi grami pochodzą z pojedynczych wyszukiwań i pamięci.

### 1. Golem zna jutro
- **Gracz widzi:** przy czekaniu Golem pokazuje następne 24 godziny pogody i skutek dla skradania, np. „o 4:20 mgła, strażnicy widzą o połowę bliżej”. Gracz wybiera godzinę wejścia i prognoza się sprawdza.
- **Co jest:** pogoda wynika z ziarna i zegara (`core/src/world/weather.ts:122`), mgła skraca wzrok do 50% (`weather-sight.ts`), deszcz głuszy kroki, czekanie do 24 h działa.
- **Koszt:** mały. **Ryzyko:** mgła pada tylko między 3 a 11, więc gracz może zawsze czekać do świtu. Pewność obiecujemy tylko przy pogodzie, bo patrol wciągnięty w akcję schodzi z rozkładu.
- **Pierwszy PR:** pasek 24 h w oknie czekania z pogodą, wzrokiem i słuchem strażników w procentach. Test: 1000 godzin na 3 ziarnach zgodnych z późniejszym odczytem. Bez zmian w symulacji i zapisie.

### 2. Wspomnienie świadka
- **Gracz widzi:** przechodzień zadzwonił na policję. Gdy pościg ucichnie, w telefonie czeka jego wspomnienie zdarzenia, z Seki widzianą z boku. Później można je skasować albo odkupić, zanim zrobi to Kagami.
- **Dlaczego:** zamienia zwykły system przestępstw w temat gry, czyli handel pamięcią. Podobnej wydanej gry nie znaleźliśmy.
- **Co jest:** zgłoszenie ze wskazanym świadkiem (`domain-events.ts:160-162`), efekt zakłóconego wspomnienia, telefon, zrzut klatki w silniku (`frame-capture.ts`).
- **Koszt:** pełna powtórka duży: miejsce zdarzenia bywa już wyładowane z pamięci, a postacie i auta trzeba odtworzyć. Dlatego zaczynam od nieruchomych kadrów. **Ryzyko:** dodatkowa klatka może przyciąć obraz na telefonie; nie sprawdziłem, czy przy widoku z oczu Seki ma pełne ciało widoczne z zewnątrz.
- **Pierwszy PR:** gdy świadek zaczyna dzwonić, gra rysuje 1–3 małe kadry z jego oczu i pokazuje je w telefonie po pościgu, w kresce i z zakłóceniem. Test: jeden świadek daje jedno wspomnienie, po wczytaniu gry lista jest pusta. Ruchoma wersja dopiero, gdy kadry się spodobają.

### 3. Smak nie kłamie
- **Gracz widzi:** Seki je cebularz na deptaku i wraca do niej coś, czego nie ma w nagraniach Kagami, bo Kagami nagrywa obraz i dźwięk, a smaku nie umie. Może o tym powiedzieć Moriemu.
- **Co jest:** okienko z cebularzami (figura bez rozmowy), jedzenie jako przedmiot, wątek „skąd wiem, że to moje wspomnienia”.
- **Koszt:** mały. **Ryzyko:** finał opiera się na wspomnieniu z Kaplicy, którego „nikt nie nagrał” (`m3-zrodlo.ink:201`), więc smak ma dawać tylko wątpliwość, a dowód zostaje w akcie III. Cebularz w grze jest „z białka grzybowego” (`sellers.ink:296`), więc jedna osoba powinna piec prawdziwy.
- **Pierwszy PR:** rozmowa przy okienku po polsku i angielsku, pierwszy kęs za darmo, jedna dodatkowa kwestia Moriego. Może wejść razem ze sprzedawcami z 0101.

### 4. Nocny Trybunał
- **Gracz widzi:** po 23:00 pod Trybunałem na Rynku sądzą ludzie w maskach diabłów, jak w legendzie o czarciej łapie. Seki przynosi dowód, a wyrok zmniejsza urazę gangu albo obciąża ją samą.
- **Co jest:** uraza gangu 0–100 na dzielnicę, zadania poboczne z kilkoma drogami, legenda w karcie Rynku.
- **Koszt:** średni do dużego: rozmowy nie umieją dziś zmieniać urazy, a Trybunał jest zwykłą bryłą. **Ryzyko:** konkuruje z czterema zaplanowanymi zadaniami pobocznymi, których kolejności nie ustaliłeś.
- **Pierwszy PR:** zmiana urazy gangu z rozmowy, z krótkim ADR-em i testem; przyda się też „Długowi Oyajiego”. Potem jedna sprawa na placu, bez wnętrza.

### 5. Przepisowa ucieczka
- **Gracz widzi:** po zgubieniu wzroku policji zwalnia do limitu i jedzie w sznurze aut, a radiowóz go mija. Jazda pod prąd zdradza od razu.
- **Dlaczego teraz:** po decyzji „Szybciej zawsze” radiowozu nie da się zgubić na prostej, więc przyda się druga droga ucieczki. Pokrewne gry gubią pościg zmianą auta.
- **Co jest:** wykrywanie jazdy pod prąd i chodnikiem (`reckless.ts`), limity pasów, krąg szukania 150 m. Dziś załoga poznaje Seki natychmiast (`police-patrol-system.ts:56`).
- **Koszt:** średni, ok. 3 PR-y. **Ryzyko:** na poziomie 1 szukanie trwa 20 s, więc bez przeczesywania mechanika nie zdąży zadziałać.
- **Pierwszy PR (po przeczesywaniu):** podczas szukania jazda zgodna z limitem i kierunkiem daje rozpoznanie z 20 m po 3 s, wykroczenie z 40 m od razu. Test: 20 s obok patrolu na poziomie 3, przepisowo bez kontaktu, pod prąd kontakt w 1 s.

### Odrzucone albo odłożone
- **Lublin 2026 pod neonem** (zgaszenie warstwy 2077): najmocniejszy obraz, ale nadbudowy są wypieczone razem ze ścianami. Wrócić z 2–3 punktami widokowymi, gdy będą gotowe zabytki.
- **Golem odmawia** hakowania cywila: zobaczą to nieliczni, a w tłumie może wyglądać jak błąd sterowania. Dodatek po zmianie nazwy.
- **Poemat Czechowicza w radiu:** radio jest domyślnie wyłączone, a głosy odłożone. Lepiej napis w miejscu, które gracz mija; prawa do wydania niesprawdzone.
- **Latarnia Pamięci na Podwalu**, która świeci zawsze: to dług karty lokacji, warto zrobić po cichu, bez nagród. Temat Zagłady, więc sposób pokazania zatwierdzasz Ty.
- **Oświadczenie sprawcy kolizji:** zabawne i lokalne, ale bez zmiany decyzji z 18.12 działa tylko przy 9–14 km/h.
- **Trolejbus gubi odbieraki:** auta za nim mogą stanąć na stałe. Wrócić po nowym modelu trolejbusu.
- **Przejmij moją ucieczkę** (wysłanie zapisu znajomemu): gra nie ma publicznego adresu. Przyda się jako załącznik do zgłoszeń błędów.
- **Korytarz życia:** już jest w planie ruchu i znany z wielu gier.
- **Chodzenie po linie:** drogie, znane, a przy Centrum Kultury chciałeś drobnych gestów bez nowych zadań.

## 6. Proponowana kolejność

Zakłada obecny układ: dwa miejsca na ADR-y w rozłącznych częściach kodu i jedno na błędy.

1. **Teraz:** scalić #2013, #2015, #2016, #2017 (w chwili odczytu CI jeszcze trwało). Jeden PR porządkujący ADR-y według sekcji 4, w granicach Twoich odpowiedzi, z liczbami z sekcji 3.
2. **Obraz walki wręcz** (0125), przed częścią P2 planu H1, bo obie ruszają te same pliki; klipy są tylko w tym kontenerze. Obok: **prognoza Golema** (nazwa w oknie może poczekać na 0135).
3. **H1**, osiem małych PR-ów. Obok: G-1863, potem **potrącenia, etapy 1–4**.
4. **GPS przez drzwi i piętra**, **znaki pada**, **tryb pomiaru telefonu** i Twoje 15 minut z telefonem.
5. **Domknięcie pościgu** (po podziale H4): tempo, przeczesywanie, mgła, obława, wzrok, deszcz, pomiar balansu. Obok: **sprzedawcy i smak**.
6. **Pierwszeństwo na skrzyżowaniach** (po podziale H5), potem reszta potrąceń. Obok: **biuro i nabrzeże W-3**.
7. **Kaplica i Donżon**, **grunt Starego Miasta**, potem **Trybunał**; obok **dźwięk placu CK**.
8. **Wspomnienie świadka w kadrach**, **przepisowa ucieczka**, **zaczepki i przydomki**, na końcu **Nocny Trybunał**.
9. Bez pośpiechu: zmiana nazwy na Golem w kodzie, gdy otwartych gałęzi jest mało, plac budowy, Sztukmistrz, mokre ulice, szyby.

## 7. Pytania do Ciebie

1. **Który wyróżnik najpierw?** a) prognoza Golema, potem wspomnienie świadka w kadrach; b) smak i Nocny Trybunał, czyli fabuła; c) przepisowa ucieczka; d) żaden, najpierw kończymy otwarte ADR-y. **Zalecenie: a**, bo prognoza jest tania, a kadry szybko pokażą, czy główny pomysł działa.
2. **Co zamykamy?** a) grafikę realistyczną, przebudowę parkingu Alchemii i plan 1200 mieszkańców, zastąpiony 12 stałymi bywalcami, zaczynając od siedmiu osób, które już mają plan dnia; b) tylko grafikę i parking, mieszkańcy zostają odłożeni; c) nic. **Zalecenie: a.**
3. **Zgoda na złoty hash z góry?** a) tak, dla czterech zmian: tempo radiowozu, śliska jezdnia, cicha droga, wersja zapisu przy Golemie; każda ręcznie, z opisem w commicie, po przyjęciu przez weryfikatora; b) pytać przy każdej. **Zalecenie: a.** Nie wiadomo jeszcze, które z nich go naprawdę zmienią.
4. **Generator postaci: jak szybko do gry?** a) Mori zostaje pierwszy, ale skróconą drogą: jeden styl, włosy i dłonie z gotowego szablonu, ocena na zrzutach z gry, wampiry później; b) to samo z Kurosawą w garniturze zamiast Moriego; c) pełny plan bez zmian. **Zalecenie: a.** Skrót odkłada styl wampirów, a przy tej próbie Twoja ocena zastępuje próg 90%, który porównuje postać ze szkicem agenta. Wariant b zmienia też Twój wybór pilota.
5. **Walka z grupą i bezwładne ciała?** Cel „zabicie w 1,8–3 s bez większego zdrowia wrogów” nie jest osiągany: test pokazuje 0,87–1,15 s na Normalnym. a) zagraj walkę w W-3, a do tego czasu bez zmian; bezwładne ciała tylko przy potrąceniach, jak dziś; b) skreślić cel czasu; c) pozwolić na więcej zdrowia wrogów. **Zalecenie: a.** Generator postaci też zakłada bezwładne ciała, więc i tam zostaną tylko przy potrąceniach.
6. **Światła na skrzyżowaniach?** 19.12 przyjąłeś osobny ADR po pierwszeństwie. a) zrobić razem z pierwszeństwem, bo 35 świateł jest już w danych, a sygnalizatory stoją w grze i nie działają; b) osobno, jak ustalono. **Zalecenie: a**, w drugim PR-ze tego samego etapu.
7. **Mapa: treść czy powierzchnia?** a) najpierw jedna scena i jedno zlecenie w każdej z czterech nowych dzielnic, rozrost po naprawie importu i skończeniu gruntu Starego Miasta; b) od razu dalej na wschód i południe. **Zalecenie: a.**
8. **Telefon: jaki cel i kiedy pomiar?** a) 30 klatek na sekundę, 60 jako opcja, i 15 minut z telefonem, gdy przycisk pomiaru będzie gotowy; b) 60 jako cel; c) bez pomiaru na razie. **Zalecenie: a**, bo limit trójkątów dla telefonu rósł dotąd bez żadnego pomiaru na urządzeniu.

**Do potwierdzenia przy okazji** (wybory z trybu nocnego 20.12, już w grze): auta dojeżdżają do postoju z prędkością 2 m/s; kopnięcie z biegu, ciężki cios z przytrzymania, unik nie chroni przed kulami; ekipa przy bramie południowej stoi 11–15 m od wraku. Bez uwag przyjmuję je jako obowiązujące.

## 8. Czego nie sprawdzono

- Niczego w działającej grze: wyglądu, wydajności, wygody na telefonie i padzie.
- Proponowanych wartości. Wymagają pomiaru albo Twojej oceny, zwłaszcza tempo radiowozu, przeczesywanie, limity trójkątów i progi telefonu.
- Czy wymienione zmiany naprawdę ruszą złoty hash; to wniosek z czytania kodu.
- Punktów 2 i 5 pomiaru potrąceń; nie miały wyniku w chwili czytania. Wyniki pozostałych punktów podaję za notatką z logów.
- Wspomnienia świadka: kosztu dodatkowej klatki na telefonie i wyglądu Seki z zewnątrz przy widoku z oczu.
- Liczby punktów długu w kartach (ok. 170) i tego, które są już zrobione.
- Kosztów w dniach: „mały”, „średni” i „duży” to ocena z kodu.
- Innych gier poza kilkoma wyszukiwaniami oraz praw do wydań Czechowicza.
- Stanu sekretów GitHuba potrzebnych do podpisu APK.
- W całości długich ADR-ów (0116, 0114, 0058); czytane sekcjami. Fragmenty z ocen agentów sprawdziłem ponownie tylko w miejscach spornych i przy wyróżnikach.

Notatki z dowodami (plik:linia, commity, PR-y): `ruch.md`, `walka.md`, `ludzie.md`, `miasto.md`, `wnetrza.md`, `pomysly-systemy.md`, `pomysly-opowiesc.md`, `krytyka.md` w katalogu `docs/plany/przeglad-adr-22-12/`.
