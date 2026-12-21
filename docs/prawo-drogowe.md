# Prawo drogowe w grze: wyciąg przepisów i zgodność ruchu

Wyciąg polskich przepisów ruchu drogowego, które da się przełożyć na zachowanie kierowców w symulacji (`packages/sim`), oraz tabela zgodności z kodem. Podstawa ADR-0133 (polecenie użytkownika 19.12: „Reguły odstępów samochodów oraz ruch drogowy powinien polegać na polskim prawie drogowym”). Stan przepisów i kodu: 19.12.2026, kod `origin/main` fd796cba.

Plik nie przepisuje ustawy. Cytaty są dosłowne, ale skrócone do zdania, które steruje zachowaniem; pełne brzmienie pod linkiem. Każdy etap ADR-0133 aktualizuje kolumnę „Gra dziś” w tabeli zgodności.

## Źródła

| Akt | Tekst użyty | ISAP | Pobrany z |
|---|---|---|---|
| Ustawa z dnia 20 czerwca 1997 r. Prawo o ruchu drogowym (dalej PoRD) | tekst jednolity Dz.U. 2024 poz. 1251 (obwieszczenie Marszałka Sejmu z 21.06.2024) | [WDU20240001251](https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20240001251), akt pierwotny [WDU19970980602](https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU19970980602) | [api.sejm.gov.pl/eli/acts/DU/2024/1251/text.html](https://api.sejm.gov.pl/eli/acts/DU/2024/1251/text.html) |
| Rozporządzenie Ministrów Infrastruktury oraz Spraw Wewnętrznych i Administracji z dnia 31 lipca 2002 r. w sprawie znaków i sygnałów drogowych (dalej rozp. o znakach) | tekst jednolity Dz.U. 2019 poz. 2310 | [WDU20190002310](https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20190002310) | [api.sejm.gov.pl/eli/acts/DU/2019/2310/text.pdf](https://api.sejm.gov.pl/eli/acts/DU/2019/2310/text.pdf) |
| Ustawa z dnia 25 lutego 2021 r. o zmianie ustawy Prawo o ruchu drogowym (piesi, odstęp na autostradzie, 50 km/h całą dobę) | Dz.U. 2021 poz. 463, w życie 1.06.2021 | [WDU20210000463](https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20210000463) | [api.sejm.gov.pl/eli/acts/DU/2021/463/text.pdf](https://api.sejm.gov.pl/eli/acts/DU/2021/463/text.pdf) |

- **Skąd tekst.** Strona ISAP zwróciła automatowi 403, więc tekst pobrano z API ELI Sejmu (`api.sejm.gov.pl`), które udostępnia te same akty co ISAP (Dziennik Ustaw). Linki ISAP w tabeli prowadzą do tych samych pozycji.
- **Aktualność na 19.12.2026.** API wskazuje Dz.U. 2024 poz. 1251 jako najnowszy tekst jednolity PoRD. Sprawdzone zmiany po nim (Dz.U. 2025 poz. 820, 1006, 1676, 1734, 1843, 1872; 2026 poz. 180, 875, 982, 1073, 1466, 1646): żadna nie zmienia art. 3–5, 9, 13, 16–29, 46–49 ani art. 53 ust. 2. Dotyczą ich tylko: art. 2 pkt 37 i art. 53 ust. 1 (nowe podmioty z pojazdami uprzywilejowanymi, 2026 poz. 180 i 1646), nowy art. 53a (karetka może jechać buspasem, 2025 poz. 1676), art. 2 pkt 88–90 (definicja pojazdu zautomatyzowanego, 2025 poz. 1843). Zmiany rozp. o znakach po 2019 (2021 poz. 433 i 2065, 2022 poz. 2372, 2026 poz. 133) nie dotyczą § 5, 21, 36, 43, 95–99.
- **Niepotwierdzone:** od kiedy obowiązuje korytarz życia (art. 9 ust. 2); w tekście jednolitym 2024 jest, ale nowelizacji, która go wprowadziła, nie odszukano. Rozporządzenie o kolumnach pojazdów uprzywilejowanych (art. 53 ust. 4) nie było czytane: gra nie ma kolumn.

## Wyciąg przepisów

### Zasady ogólne
- **Art. 3 ust. 1 PoRD:** uczestnik ruchu jest obowiązany „zachować ostrożność albo gdy ustawa tego wymaga - szczególną ostrożność, unikać wszelkiego działania, które mogłoby spowodować zagrożenie bezpieczeństwa lub porządku ruchu drogowego”.
- **Art. 4 PoRD (zasada ograniczonego zaufania):** uczestnik ruchu ma prawo liczyć, że inni przestrzegają przepisów, „chyba że okoliczności wskazują na możliwość odmiennego ich zachowania”.
- **Art. 5 ust. 1–3 PoRD (hierarchia):** polecenia osoby kierującej ruchem przed sygnałami świetlnymi, sygnały świetlne przed znakami regulującymi pierwszeństwo, znaki przed przepisami ogólnymi.
- **Art. 2 pkt 23 PoRD:** ustąpienie pierwszeństwa to „powstrzymanie się od ruchu, jeżeli ruch mógłby zmusić kierującego do zmiany kierunku lub pasa ruchu albo istotnej zmiany prędkości, pieszego - do zatrzymania się, zwolnienia lub przyspieszenia kroku”.
- **Art. 2 pkt 27 i 28 PoRD:** omijanie to przejeżdżanie obok nieporuszającego się pojazdu, uczestnika ruchu lub przeszkody; wyprzedzanie to przejeżdżanie obok poruszającego się w tym samym kierunku.

### Prędkość
- **Art. 19 ust. 1:** prędkość „zapewniająca panowanie nad pojazdem, z uwzględnieniem warunków”, m.in. widoczności, stanu drogi, ładunku i natężenia ruchu.
- **Art. 19 ust. 2 pkt 1–2:** jechać z prędkością nieutrudniającą jazdy innym; hamować w sposób niepowodujący zagrożenia ani utrudnienia.
- **Art. 20 ust. 1:** na obszarze zabudowanym 50 km/h (od 1.06.2021 także w nocy: Dz.U. 2021 poz. 463 uchylił ust. 1a z 60 km/h w godz. 23–5).
- **Art. 20 ust. 2:** w strefie zamieszkania 20 km/h.

### Odstępy
- **Art. 19 ust. 2 pkt 3:** kierujący jest obowiązany „utrzymywać odstęp niezbędny do uniknięcia zderzenia w razie hamowania lub zatrzymania się poprzedzającego pojazdu”. Przepis nie podaje liczby.
- **Art. 19 ust. 3a (od 1.06.2021):** na autostradzie i drodze ekspresowej odstęp od pojazdu przed sobą na tym samym pasie, „wyrażony w metrach (...) nie mniejszy niż połowa liczby określającej prędkość pojazdu (...) wyrażonej w kilometrach na godzinę”; nie dotyczy wyprzedzania. Przeliczenie: v[km/h] / 2 m = 1,8 · v[m/s] m, czyli **odstęp czasowy 1,8 s**. W mieście nie obowiązuje, ale to jedyna liczba odstępu w ustawie dla ruchu z dowolną prędkością.
- **Art. 19 ust. 3:** poza obszarem zabudowanym pojazd dłuższy niż 7 m (i z indywidualnym ograniczeniem prędkości) na jezdni dwukierunkowej o dwóch pasach zostawia lukę, w którą wyprzedzający może bezpiecznie wjechać.
- **Art. 19 ust. 4:** w tunelach dłuższych niż 500 m poza obszarem zabudowanym co najmniej 50 m (do 3,5 t i autobus) albo 80 m (pozostałe).
- **Art. 23 ust. 1 pkt 1–2:** przy wymijaniu i omijaniu „bezpieczny odstęp”, w razie potrzeby zmniejszyć prędkość lub zatrzymać się; omijanie pojazdu sygnalizującego skręt w lewo tylko z prawej.
- **Art. 23 ust. 1 pkt 3:** przy cofaniu „ustąpić pierwszeństwa innemu pojazdowi lub uczestnikowi ruchu i zachować szczególną ostrożność”; art. 23 ust. 2: zakaz cofania w tunelu, na moście, wiadukcie, autostradzie i drodze ekspresowej.
- **Art. 24 ust. 2:** przy wyprzedzaniu bezpieczny odstęp; przy wyprzedzaniu roweru, motoroweru, motocykla, hulajnogi elektrycznej, UTO, osoby z urządzeniem wspomagającym ruch lub kolumny pieszych „odstęp ten nie może być mniejszy niż 1 m”.
- **Zatrzymanie za innym pojazdem:** ustawa nie podaje odstępu w metrach; obowiązuje art. 19 ust. 2 pkt 3 i art. 3 ust. 1. Odstęp w kolejce jest regułą gry (bez przepisu z liczbą).

### Włączanie się do ruchu, zmiana pasa, suwak
- **Art. 17 ust. 1–2:** włączanie się do ruchu to ruszenie po postoju lub zatrzymaniu niewynikającym z warunków ruchu oraz wjazd z nieruchomości, drogi wewnętrznej, pobocza, drogi dla pieszych itd.; włączający się „jest obowiązany zachować szczególną ostrożność oraz ustąpić pierwszeństwa innemu pojazdowi lub uczestnikowi ruchu”. Koniec pasa i zmianę pasa reguluje art. 22.
- **Art. 18 ust. 1:** na obszarze zabudowanym, zbliżając się do oznaczonego przystanku autobusowego (trolejbusowego), kierujący zmniejsza prędkość, a w razie potrzeby zatrzymuje się, aby autobus (trolejbus) sygnalizujący kierunkowskazem mógł włączyć się do ruchu.
- **Art. 22 ust. 1:** zmiana kierunku jazdy lub pasa „tylko z zachowaniem szczególnej ostrożności”.
- **Art. 22 ust. 4:** zmieniający pas ustępuje pierwszeństwa pojazdowi jadącemu po pasie, na który wjeżdża (z wyjątkiem ust. 4a i 4b), oraz pojazdowi wjeżdżającemu na ten pas z prawej strony.
- **Art. 22 ust. 4a (jazda na suwak):** „w warunkach znacznego zmniejszenia prędkości” na jezdni z więcej niż jednym pasem w tym samym kierunku, gdy pas się kończy albo jest na nim przeszkoda, kierujący sąsiednim pasem jest obowiązany „bezpośrednio przed miejscem (...) zanikania pasa ruchu umożliwić jednemu pojazdowi (...) zmianę tego pasa ruchu”. Ust. 4b: przy dwóch kończących się pasach po obu stronach środkowego najpierw jeden z prawej, potem jeden z lewej.
- **Art. 22 ust. 5:** kierunkowskaz zawczasu i wyraźnie.
- **Art. 16 ust. 4:** jechać możliwie blisko prawej krawędzi jezdni, przy wyznaczonych pasach nie zajmować więcej niż jednego.

### Wyprzedzanie
- **Art. 24 ust. 7 pkt 3:** zakaz wyprzedzania pojazdu silnikowego na skrzyżowaniu, z wyjątkiem ronda i skrzyżowania o ruchu kierowanym.
- **Art. 24 ust. 11:** zakaz wyprzedzania pojazdu uprzywilejowanego na obszarze zabudowanym.
- **Art. 26 ust. 3 pkt 1–2:** zakaz wyprzedzania na przejściu dla pieszych i bezpośrednio przed nim (poza ruchem kierowanym) oraz omijania pojazdu, który zatrzymał się, by ustąpić pierwszeństwa pieszemu.

### Pierwszeństwo na skrzyżowaniach i rondach
- **Art. 25 ust. 1:** zbliżając się do skrzyżowania, kierujący ustępuje pierwszeństwa pojazdowi nadjeżdżającemu z prawej strony, a skręcając w lewo także jadącemu z przeciwka na wprost lub skręcającemu w prawo.
- **Art. 25 ust. 3:** to samo „w razie przecinania się kierunków ruchu poza skrzyżowaniem”.
- **Art. 25 ust. 4 pkt 1:** zakaz wjazdu na skrzyżowanie, „jeżeli na skrzyżowaniu lub za nim nie ma miejsca do kontynuowania jazdy”.
- **§ 5 ust. 5 rozp. o znakach (A-7):** znak A-7 „ustąp pierwszeństwa” ostrzega o skrzyżowaniu z drogą z pierwszeństwem; w obrębie skrzyżowania dotyczy tylko najbliższej jezdni.
- **§ 21 ust. 1 rozp. o znakach (B-20 „stop”):** zakaz wjazdu bez zatrzymania się przed drogą z pierwszeństwem i obowiązek ustąpienia pierwszeństwa.
- **§ 43 ust. 1 rozp. o znakach (D-1):** znak D-1 „droga z pierwszeństwem” oznacza początek lub kontynuację drogi z pierwszeństwem; § 43 ust. 3: D-2 jej koniec.
- **§ 36 rozp. o znakach (C-12):** ust. 1: C-12 „ruch okrężny” oznacza ruch dookoła wyspy w kierunku wskazanym na znaku; ust. 2: „Znak C-12 występujący łącznie ze znakiem A-7 oznacza pierwszeństwo kierującego znajdującego się na skrzyżowaniu przed kierującym wjeżdżającym (wchodzącym) na to skrzyżowanie”. **Wniosek (nie cytat):** rondo bez A-7 na wlocie jest zwykłym skrzyżowaniem równorzędnym w rozumieniu art. 25 ust. 1, więc wjeżdżający z prawej ma pierwszeństwo przed jadącym po rondzie.
- **Art. 2 pkt 10:** skrzyżowanie to połączenie dróg albo jezdni jednej drogi w jednym poziomie (bez połączenia z drogą gruntową lub wewnętrzną).

### Pojazdy szynowe, tramwaje, trolejbusy
- **Art. 25 ust. 2:** pojazd szynowy ma pierwszeństwo „bez względu na to, z której strony nadjeżdża” (z zastrzeżeniem znaków i sygnałów).
- **Art. 16 ust. 6:** kierujący na części jezdni, po której jeżdżą pojazdy szynowe, ustępuje miejsca nadjeżdżającemu pojazdowi szynowemu.
- **Art. 24 ust. 4:** pojazd szynowy wyprzedza się z prawej strony (chyba że tory na to nie pozwalają albo jezdnia jest jednokierunkowa).
- **Art. 13 ust. 1a i art. 26 ust. 1a:** pieszy wchodzący na przejście ma pierwszeństwo przed pojazdem z wyłączeniem tramwaju; tramwaj ustępuje pieszemu znajdującemu się na przejściu.
- **Art. 26 ust. 6:** przy przystanku tramwajowym bez wysepki kierujący zatrzymuje się, gdy tramwaj wjeżdża lub stoi; „stosuje się odpowiednio przy ruchu innych pojazdów komunikacji publicznej”.
- **Art. 2 pkt 83:** „trolejbus - autobus przystosowany do zasilania energią elektryczną z sieci trakcyjnej”. Trolejbus nie jest pojazdem szynowym i nie ma pierwszeństwa z art. 25 ust. 2; dotyczy go art. 18 (przystanek).
- **Lublin:** nie ma dziś tramwajów; gra też ich nie ma (`VEHICLE_SIZE`, `packages/core/src/ports/types.ts:380–391`). Przepisy o pojazdach szynowych są w wyciągu na wypadek decyzji o tramwajach.

### Piesi
- **Art. 13 ust. 1:** pieszy przechodzący przez jezdnię zachowuje szczególną ostrożność i korzysta z przejścia.
- **Art. 13 ust. 1a (od 1.06.2021):** „Pieszy znajdujący się na przejściu dla pieszych ma pierwszeństwo przed pojazdem. Pieszy wchodzący na przejście dla pieszych ma pierwszeństwo przed pojazdem, z wyłączeniem tramwaju.”
- **Art. 13 ust. 2–3:** poza przejściem wolno przechodzić, gdy przejście jest dalej niż 100 m (albo na skrzyżowaniu bliżej niż 100 m od przejścia), bez zagrożenia i utrudnienia; pieszy ustępuje wtedy pojazdom i idzie najkrótszą drogą prostopadle do osi jezdni.
- **Art. 26 ust. 1 (od 1.06.2021):** kierujący, zbliżając się do przejścia, „jest obowiązany zachować szczególną ostrożność, zmniejszyć prędkość tak, aby nie narazić na niebezpieczeństwo pieszego znajdującego się na tym przejściu albo na nie wchodzącego i ustąpić pierwszeństwa pieszemu znajdującemu się na tym przejściu albo wchodzącemu na to przejście”.
- **Art. 26 ust. 2:** skręcający w drogę poprzeczną ustępuje pieszemu przechodzącemu na skrzyżowaniu przez jezdnię drogi, na którą wjeżdża.
- **Art. 26 ust. 4–5:** przejeżdżając przez drogę dla pieszych albo plac bez wyodrębnionej jezdni, jechać powoli i ustąpić pieszemu.
- **§ 47 ust. 1 rozp. o znakach:** D-6 oznacza miejsce przeznaczone do przechodzenia pieszych w poprzek drogi.

### Pojazdy uprzywilejowane
- **Art. 2 pkt 38:** pojazd uprzywilejowany to pojazd „wysyłający sygnały świetlne w postaci niebieskich świateł błyskowych i jednocześnie sygnały dźwiękowe o zmiennym tonie, jadący z włączonymi światłami mijania lub drogowymi”.
- **Art. 9 ust. 1:** uczestnik ruchu jest obowiązany ułatwić przejazd pojazdu uprzywilejowanego, „w szczególności przez niezwłoczne usunięcie się z jego drogi, a w razie potrzeby zatrzymanie się”.
- **Art. 9 ust. 2 (korytarz życia):** przy zwiększonym natężeniu ruchu na jezdni z dwoma pasami w tym samym kierunku jadący lewym pasem zjeżdża „jak najbliżej lewej krawędzi pasa ruchu”, jadący prawym „jak najbliżej prawej krawędzi pasa ruchu”; przy więcej niż dwóch pasach skrajny lewy w lewo, pozostałe w prawo.
- **Art. 9 ust. 3:** zakaz korzystania z tak utworzonej drogi przejazdu przez inne pojazdy; po przejeździe uprzywilejowanego można jechać dalej zajmowanym pasem. Ust. 4: nie dotyczy pomocy drogowej i pojazdów zarządcy drogi w akcji ratowniczej.
- **Art. 53 ust. 1 pkt 3:** pojazdem uprzywilejowanym może być pojazd samochodowy Policji (lista podmiotów w pkt 1–12; zmiany 2026 dodają m.in. ratownictwo wodne i górskie oraz Frontex).
- **Art. 53 ust. 2:** kierujący pojazdem uprzywilejowanym może, „pod warunkiem zachowania szczególnej ostrożności, nie stosować się do przepisów o ruchu pojazdów, zatrzymaniu i postoju oraz do znaków i sygnałów drogowych” tylko gdy uczestniczy w akcji (ratowanie życia, zdrowia, mienia, bezpieczeństwo lub porządek publiczny, kolumna, ochrona osób), pojazd wysyła jednocześnie sygnały świetlny i dźwiękowy (po zatrzymaniu dźwiękowy niewymagany) i ma włączone światła mijania lub drogowe.
- **Art. 53 ust. 3:** pojazd uprzywilejowany stosuje się do poleceń osób kierujących ruchem.
- **Art. 53a (od 3.03.2026, Dz.U. 2025 poz. 1676):** pojazd zespołu ratownictwa medycznego może jechać wyznaczonym buspasem.

### Zatrzymanie i postój
- **Art. 2 pkt 29–30:** zatrzymanie to unieruchomienie do 1 minuty (oraz każde wynikające z warunków lub przepisów ruchu), postój dłużej niż 1 minutę.
- **Art. 46 ust. 1–2:** zatrzymanie i postój tylko tam, gdzie pojazd jest widoczny z dostatecznej odległości i nie powoduje zagrożenia ani utrudnienia; na jezdni jak najbliżej jej krawędzi i równolegle do niej.
- **Art. 47 ust. 1–2:** postój na chodniku kołami jednego boku albo całym samochodem osobowym (DMC do 2,5 t), gdy chodnik ma co najmniej 1,5 m i nie ma zakazu.
- **Art. 49 ust. 1 (zakaz zatrzymania):** pkt 1: na skrzyżowaniu, przejeździe kolejowym i tramwajowym oraz bliżej niż 10 m od nich; pkt 2: na przejściu dla pieszych i przejeździe dla rowerów oraz bliżej niż 10 m przed nim, a na drodze dwukierunkowej o dwóch pasach ruchu także za nim; pkt 3: w tunelu, na moście, wiadukcie; pkt 6: bliżej niż 10 m przed znakiem lub sygnałem, gdyby go zasłonił; pkt 7: przy lewej krawędzi (wyjątek: jednokierunkowa i dwukierunkowa o małym ruchu w obszarze zabudowanym); pkt 9: bliżej niż 15 m od słupka lub tablicy przystanku, a przy zatoce na całej jej długości; pkt 10: bliżej niż 15 m od krańców wysepki, gdy z prawej jest jeden pas.
- **Art. 49 ust. 2 (zakaz postoju):** m.in. pkt 1: utrudniając wjazd lub wyjazd z bramy, garażu, parkingu; pkt 2: utrudniając wyjazd innemu prawidłowo zaparkowanemu pojazdowi.
- **Art. 49 ust. 4:** zakaz nie dotyczy unieruchomienia wynikającego z warunków lub przepisów ruchu (stanie w korku nie jest zatrzymaniem w zakazanym miejscu).

### Sygnały dźwiękowe
- **Art. 29 ust. 1–2:** sygnał dźwiękowy tylko „w razie gdy zachodzi konieczność ostrzeżenia o niebezpieczeństwie”; zakaz nadużywania i zakaz używania go na obszarze zabudowanym, „chyba że jest to konieczne w związku z bezpośrednim niebezpieczeństwem”.

### Sygnalizacja świetlna (rozp. o znakach)
- **§ 95 ust. 1:** S-1: zielony zezwala na wjazd za sygnalizator; żółty zakazuje, „chyba że w chwili zapalenia tego sygnału pojazd znajduje się tak blisko sygnalizatora, że nie może być zatrzymany przed nim bez gwałtownego hamowania”; czerwony zakazuje; czerwony z żółtym zakazuje i zapowiada zielony.
- **§ 95 ust. 2:** zielony nie zezwala na wjazd, jeżeli ruch utrudniłby pieszym lub rowerzystom opuszczenie jezdni albo opuszczenie skrzyżowania nie byłoby możliwe przed końcem zielonego.
- **§ 96 ust. 1–3 (strzałka warunkowa S-2):** czerwony z zieloną strzałką zezwala skręcić w kierunku strzałki w najbliższą jezdnię „pod warunkiem, że kierujący zatrzyma się przed sygnalizatorem i nie spowoduje utrudnienia ruchu innym jego uczestnikom”; strzałka w lewo zezwala też zawrócić z lewego skrajnego pasa (chyba że B-23).
- **§ 97 ust. 3:** zielony sygnalizatora kierunkowego S-3 oznacza jazdę bez kolizji z innymi uczestnikami ruchu.
- **§ 99 ust. 1:** zatrzymanie przed linią zatrzymania, a bez niej przed sygnalizatorem.

## Przepis → reguła w grze (docelowo, ADR-0133)

Liczby bez przepisu są regułami gry z uzasadnieniem; każda zmiana tej tabeli przechodzi przez ADR-0133 albo jego następcę.

| Przepis | Reguła kierowcy w grze | Liczba w grze i jej źródło | Etap |
|---|---|---|---|
| art. 19 ust. 2 pkt 3, art. 3 ust. 1 | Odstęp od pojazdu przed sobą liczony z prędkości: czas reakcji T i hamowanie obu (model Gippsa), do tego odstęp w kolejce s0 | T z profilu kierowcy (pytanie 3 ADR-0133, rekomendacja 1,0 s dla cywila), s0 = 2,2 m (dzisiejszy `FOLLOW_GAP`); porównanie: art. 19 ust. 3a daje 1,8 s na autostradzie, zalecenie szkół jazdy „2 sekundy” | P2 |
| art. 19 ust. 1, art. 20 ust. 1–2 | Prędkość docelowa nie przekracza limitu miejsca, przed łukiem zwolnienie | 50 km/h (13,9 m/s) w obszarze zabudowanym, 20 km/h w strefie zamieszkania, łuk 4 m/s (`TURN_SPEED`) | P2 |
| art. 23 ust. 1 pkt 2, art. 24 ust. 2 | Omijanie stojącego pieszego, wraku i przeszkody z odstępem bocznym | 1 m (przez analogię do art. 24 ust. 2, przepis o omijaniu nie podaje liczby) | P2 |
| art. 25 ust. 1, § 5 ust. 5, § 21, § 43 rozp. | Pierwszeństwo na skrzyżowaniu: droga z pierwszeństwem przed podporządkowaną, przy równych prawa ręka, lewoskręt ustępuje z przeciwka | Klasa drogi z OSM jako przybliżenie D-1 i A-7, tagi `highway=give_way` i `highway=stop` tam, gdzie są | P3 |
| § 36 ust. 2 rozp. | Na rondzie jadący po rondzie przed wjeżdżającym | Założenie: każde rondo ma A-7 na wlotach (pytanie 4) | P3 |
| art. 25 ust. 4 pkt 1 | Nie wjeżdża na skrzyżowanie, gdy za nim nie ma miejsca na całe auto | Miejsce = długość auta + s0 | P3 |
| art. 22 ust. 4, 4a | Zmieniający pas ustępuje; przy korku na końcu pasa naprzemiennie po jednym | Korek: prędkość poniżej progu (np. 5 m/s) | P3 |
| art. 9 ust. 1–3 | Usunięcie się z drogi radiowozu z syreną; korytarz życia: lewy pas w lewo, pozostałe w prawo; nikt nie jedzie korytarzem | Zjazd do 2,8 m (`MAX_ASIDE`), pełzanie 2 m/s (`CRAWL`) | P4 |
| art. 53 ust. 2 | Radiowóz z syreną może przekroczyć limit i nie ustępować, ale ze szczególną ostrożnością: odstęp z prędkości jak P2, przejazd przez skrzyżowanie tylko, gdy ruch poprzeczny stoi | T radiowozu z profilu Tessenu (rekomendacja 0,8 s), dziś 1,4 × prędkość pasa | P4 |
| art. 13 ust. 1a, art. 26 ust. 1–3 | Przed przejściem zwolnienie; pieszy na przejściu albo wchodzący ma pierwszeństwo; bez objazdu pieszego na przejściu i bez omijania auta, które mu ustąpiło | Strefa „wchodzący”: pas chodnika przy wejściu na zebrę (`CROSSING_EXIT`, 1,5 m) | P5 |
| art. 46, art. 49 ust. 1 pkt 1, 2, 9 | Postój i zatrzymanie (zaparkowane, radiowóz na wezwaniu, dostawy) poza strefami zakazu | 10 m od skrzyżowania, 10 m przed przejściem (i za nim na dwukierunkowej dwupasowej), 15 m od przystanku | P6 |
| art. 18 ust. 1 | Trolejbus odjeżdżający z przystanku: auto za nim i na sąsiednim pasie zwalnia i go wpuszcza | Trolejbus sygnalizuje odjazd na koniec postoju (`TROLLEY_DWELL` 12 s) | P7 |
| art. 25 ust. 2, art. 16 ust. 6, art. 24 ust. 4 | Pojazd szynowy z pierwszeństwem | Nie dotyczy, dopóki w grze nie ma tramwajów | P7 (warunkowo) |
| art. 29 ust. 2 pkt 2 | Klakson tylko przy bezpośrednim niebezpieczeństwie | Odstępstwo: klakson na graczkę stojącą na pasie zostaje (tabela odstępstw ADR-0133) | brak |
| art. 4 | Kierowca zakłada, że inni przestrzegają przepisów, chyba że widzi inaczej (auto, które nie zdąży się zatrzymać, jedzie pierwsze) | Dzisiejsze `cannotStop` | bez zmiany |

## Zgodność gry dziś

Odwołania do `origin/main` fd796cba (19.12). Ruch uliczny jest kinematyczny (ADR-0050): pojazd jedzie po linii pasa (`TRAFFIC_ROUTES`), prędkość wybiera `drive` w `packages/sim/src/systems/traffic-system.ts`, ograniczenia czyta `lookAhead` (`traffic-system.ts:302`). Pasy nie zmieniają się w czasie jazdy, nie ma wyprzedzania, sygnalizacji świetlnej ani znaków pionowych w danych ruchu.

| Przepis | Co robi gra dziś | Różnica |
|---|---|---|
| art. 19 ust. 2 pkt 3 (odstęp) | Pojazd przed sobą na tej samej drodze (`leaderAt`, `traffic-system.ts:241`; `onItsWay`, `:198`) czyta się jak ścianę: najwyższa prędkość √(2 · `BRAKE` · (odstęp − `FOLLOW_GAP`)), `BRAKE` = 6 m/s² (`:26`), `FOLLOW_GAP` = 2,2 m (`:42`), liczone w `:220–221` i `:361–362`. Bez czasu reakcji; hamuje do 9 m/s² (`BRAKE * 1.5`, `:707`). Wychodzi: 5 m/s → 4,3 m (0,86 s), 8 m/s → 7,5 m (0,94 s), 13,5 m/s → 17,4 m (1,29 s). Ten sam wzór dla aut graczki (`roomBeforePlayerCars`, `traffic-player-cars.ts:21`, opisany jako Gipps 1981) | Litera przepisu spełniona w symulacji (pojazd zatrzyma się nawet przed stojącym), ale bez czasu reakcji odstęp przy małych prędkościach jest poniżej 1 s, a w korku zderzaki prawie się stykają. Brak związku z regułą 2 s ani z 1,8 s z art. 19 ust. 3a. Najazdy G-1647 (0,93 m/s na stojące auto tej samej trasy) i G-1648 na łuku Andersa pokazują, że odstęp liczony po łuku bywa za mały Od ADR-0133 P2a (20.12): odstęp z prędkości według Gippsa, `safeSpeed` w `traffic-headway.ts`, T = 1,0 s (`CIVIL_REACTION`) i prędkość poprzednika wzdłuż kierunku jazdy (`leaderAt`, `onItsWay`, auta graczki), przed stojącym (ciało, wrak) v_l = 0; ostatni metr pełzaniem do 2 m/s (`CRAWL`, reguła gry). Przy równych prędkościach odstęp s0 + v·T: 5 m/s → 7,2 m, 10 m/s → 12,2 m, 13,5 m/s → 15,7 m (test `traffic-headway`; `onItsWay` czyta poprzednika po drodze z zapasem obu szerokości, więc w praktyce do ok. 2 m więcej). Od P2b1: auto pojawia się albo wraca na rozkład tylko z odstępem s0 + v·T + v²/(2b) przed stojącym (`stopWay`, G-1849); sondy G-1647 i G-1648 w opisie PR P2b1 |
| art. 20 ust. 1 (50 km/h) | Prędkość pasa z klasy drogi: `primary` 13,5 m/s (48,6 km/h) do `residential` 8 m/s (`traffic-net.ts:32–40`), trolejbus 8,5 m/s (`:55`), dostawy 3,5 m/s (`:57`), rozrzut 0,88–1,0 (`world/traffic.ts:72`). Nadrabianie rozkładu do `HURRY` = 1,3 × (`traffic-system.ts:32`, `:662`): na `primary` 17,6 m/s (63 km/h). Ucieczka po strzale `FLEE` = 1,7 × (`:46`): 23 m/s (83 km/h) | Nadrabianie rozkładu przekracza 50 km/h na drogach `primary` i `secondary`. Ucieczka po strzale to świadome odstępstwo (panika), do wpisania w tabelę odstępstw. Od ADR-0133 P2a (20.12) nadrabianie rozkładu najwyżej do 50 km/h (`CITY_LIMIT`, `traffic-headway.ts`); ucieczka po strzale bez zmiany (tabela odstępstw ADR-0133) |
| art. 19 ust. 1 (prędkość bezpieczna) | Przed łukiem zawracania zwolnienie do `TURN_SPEED` = 4 m/s (`traffic-lane.ts:23`) na `TURN_BRAKE` = 12 m przed nim (`traffic-system.ts:30`, `:663`) | Zgodne co do zasady; prędkość na łukach skrzyżowań (ADR-0055) wynika z geometrii łuku, bez limitu liczonego z promienia |
| art. 23 ust. 1 pkt 2 (omijanie) | Graczkę stojącą na pasie pojazd objeżdża po `PASS_AFTER` = 2,5 s (`:50`, `:694`) z zapasem `PASS_ROOM` = 0,5 m (`:52`), mijając ją bokiem bliżej niż zwykle (0,1 m zamiast `SIDE_MARGIN` 0,35 m, `:317`). Wrak auta ruchu (ADR-0130 etap 4, `traffic-wrecks.ts`) objeżdża tak samo po 2,5 s, najpierw z lewej, z zapasem 0,5 m od wraku, tylko gdy objazd mieści się na jezdni (`onRoad`, 0,2 m od krawędzi) i jest wolny: bez pojazdu jadącego z tyłu w jego drodze hamowania i bez pojazdu z przeciwka w ciągu 6 s jazdy; inaczej czeka na pasie i trąbi co 3,5 s. Radiowóz na wezwaniu (`world/police-driver.ts`, `goRound`) objeżdża ciało po 2,5 s z zapasem 0,9 m, a zaparkowany radiowóz (G-1799) jak ruch wrak, ale tylko z lewej (z prawej stoją auta wyjeżdżające z przecznic), najwyżej 3,5 m w bok (`ROUND_MAX`), gdy bok auta zostaje na jezdni i nikt nie wjedzie na drogę objazdu w czasie przejazdu z 2 m/s; inaczej czeka. Zaczyna objazd radiowozu tylko zatrzymany przez niego (nie z rozpędu po objeździe ciała) i tylko w zasięgu, w którym widzi ciało (na postoju 10,8 m od miejsca, w którym przed nim staje); po minięciu przeszkody wraca na swój pas (0,6 m/s), także przed radiowozem, którego nie objeżdża. Wraku ruchu ani auta bez kierowcy radiowóz nie objeżdża Od ADR-0133 P2b1 (20.12): `PASS_ROOM` = 1 m od ciała graczki i od wraku (test `traffic-pass-room`, `traffic-wreck`); auto z boku pasa wraca na środek, gdy graczka obok jego drogi jest dalej niż `reach` (G-1850); radiowóz bez zmian do P4 | Przepis nie podaje liczby; do P2b1 0,1–0,5 m to mniej niż 1 m z art. 24 ust. 2, od P2b1 ruch omija z 1 m (przy ciele graczki co najmniej 0,9 m w teście). Objazd działa także, gdy graczka stoi na przejściu (różnica z art. 26 ust. 1). Klakson za wrakiem to odstępstwo od art. 29 ust. 2 pkt 2 jak klakson na graczkę (decyzja użytkownika 2 do ADR-0130) |
| art. 23 ust. 1 pkt 3 (cofanie) | Ruch nie cofa (`st.v` nie spada poniżej 0, `:707–708`) | Zgodne. Cofanie radiowozu na wezwaniu nie sprawdzone |
| art. 25 ust. 1 i 3 (prawa ręka, lewoskręt) | Przecinające się kierunki (`yieldAtCrossing`, `:148–176`): pierwszy jedzie ten, kto jest bliżej punktu przecięcia, przy remisie niższe id. Bryły na łukach (`giveWayToBody`, `:264`; `goesFirst`, `traffic-bodies.ts:202–212`): pierwszy ten, kto nie zdąży się zatrzymać, potem ten, kto już stoi w miejscu spotkania, potem bliższy o więcej niż `HOLD` = 2 m (`traffic-bodies.ts:183`), potem niższe id. Strażnik wzajemnego czekania `standsForBody` (`traffic-system.ts:282`, G-1458) | Brak prawej ręki, brak obowiązku ustąpienia przy skręcie w lewo, brak hierarchii dróg. Kolejność zależy od odległości i numeru encji, więc ta sama sytuacja drogowa daje różne pierwszeństwo. Wzajemne czekanie (G-1458, G-1597, G-1640) to skutek reguły „bliższy jedzie”, którą każda strona czyta z innego miejsca |
| § 5, § 21, § 43 rozp. (A-7, B-20, D-1) | Dane ruchu nie mają znaków ani klasy pierwszeństwa; mapa rysuje tylko oznakowanie poziome, w tym linię zatrzymania P-14 (`core/src/world/city-geo.ts:104–113`, ADR-0052) | Pierwszeństwo ze znaków nie istnieje w symulacji |
| § 36 ust. 2 rozp. (rondo z A-7) | Brak osobnej reguły; jezdnia ronda to jezdnia jednokierunkowa (`isCarriageway`, `traffic-net.ts:157`). Kolejność na wlocie wychodzi z `onItsWay` (dalszy z tyłu ustępuje, `traffic-system.ts:198–229`) i z `goesFirst` | Pierwszeństwo jadącego po rondzie jest częste, ale nie gwarantowane: wjeżdżający bliżej punktu spotkania jedzie pierwszy. Decyzja #1880 (gałąź `fix/g1597-melgiewska`) opisuje kolejność na rondzie Cybulskiego jako „poprawną” po zmianie tras; osobnej reguły ronda nie ma |
| art. 25 ust. 4 pkt 1 (miejsce za skrzyżowaniem) | Brak. Pojazd staje za poprzednikiem, także na łuku skrzyżowania (G-999, G-1458) | Kolejki blokują skrzyżowania; to jedna z przyczyn postojów G-1597 |
| art. 17 (włączanie się do ruchu) | Pojazdy pojawiają się poza wzrokiem graczki, w miejscu sprawdzonym (`crowded`, `clearOfBodies`, `mayLand`, `:545–627`); zaparkowane nie ruszają | Przepis w ruchu gry prawie nie występuje; koniec pasa reguluje art. 22 |
| art. 22 ust. 4, 4a (zmiana pasa, suwak) | Pasy nie zmieniają się w jeździe; gdzie dwa pasy się zbiegają, `onItsWay` daje pierwszeństwo temu, kto jest dalej z przodu (`:198–229`). Gałąź `fix/g1597-melgiewska` (PR #1880) dodaje włączanie końca pasa w środek innego (`ontoLanes`, `content/traffic-merges.ts`) | Brak zasady „zmieniający ustępuje”; zamiast suwaka „kto z przodu”, niezależnie od tego, który pas znika i czy jest korek |
| art. 9 ust. 1–2 (ustąpienie, korytarz życia) | `giveWayToSirens` (`traffic-siren.ts:123`): radiowóz z syreną do 40 m za pojazdem (`BEHIND`, `:30`) sprawia, że pojazd zjeżdża w prawo o tyle, ile pozwala jezdnia (`roomRight`, `:81`, do `MAX_ASIDE` 2,8 m) i pełznie 2 m/s (`CRAWL`, `:38`); na przecięciu staje przed drogą radiowozu (`crossingAhead`, `:100`) | Wszyscy zjeżdżają w prawo, także z lewego pasa jezdni dwupasowej jednego kierunku; art. 9 ust. 2 każe lewemu pasowi zjechać w lewo |
| art. 53 ust. 2 (uprzywilejowany) | Radiowóz na wezwaniu z syreną (`sirenOn`, `world/police-siren.ts:22`) jedzie 1,4 × prędkość drogi (`SIREN_SPEED`, `:13`; `paceOf`, `:25`), ruch mu ustępuje; bez syreny jak inne (`paceOf` 1). Patrol na trasie (pojazd ruchu z `patrol`) podlega regułom ruchu | Zgodne z art. 53 ust. 2 co do prędkości i pierwszeństwa; „szczególna ostrożność” nie ma liczby: radiowóz staje 2,5 m przed przeszkodą (`STOP_GAP`, `world/police-driver.ts:28`) i hamuje 4 m/s² (`:21`) |
| art. 19 ust. 2 pkt 3 dla radiowozów (odstęp między nimi) | Radiowóz staje `SEPARATION` = 6 m za innym radiowozem Tessenu (`world/police-pursuit.ts:33`, `police-call-system.ts:237–238`); w police-chase próg 5 m, wynik 4,57 m w ziarnach 1 i 3 po G-1597; decyzja nocna #1880: nowa reguła odstępu bocznego ≥ 5 m (gałąź, nie na `main`) | Stałe metry zamiast odstępu z prędkości; boczny odstęp przy przejeździe obok nie ma przepisu (art. 23 ust. 1 pkt 1: „bezpieczny odstęp”) |
| art. 24 ust. 11 (zakaz wyprzedzania uprzywilejowanego) | Ruch nie wyprzedza | Zgodne |
| art. 13 ust. 1a, art. 26 ust. 1 (piesi) | Pojazd staje przed każdym ciałem na swoim pasie, z odstępem `STOP_GAP` = 1,2 m (`traffic-system.ts:41`, `:307–324`), bez względu na przejście. Nie zwalnia przed przejściem i nie widzi pieszego, który dopiero wchodzi. Czy statyści przechodzą tylko po przejściach: nie sprawdzone | Brak „zmniejszyć prędkość” przed przejściem i pierwszeństwa wchodzącego; objazd graczki działa też na przejściu |
| art. 26 ust. 3 pkt 2 (omijanie auta, które ustąpiło pieszemu) | Ruch omija tylko wrak auta ruchu (ADR-0130 etap 4, `traffic-wrecks.ts`), czyli pojazd unieruchomiony, a nie stojący przed przejściem; innych pojazdów nie omija ani nie wyprzedza. Wrak stojący na przejściu albo tuż przed nim omija tak samo, bo objazd nie zna przejść | Zgodne co do aut, które ustąpiły pieszemu. Omijanie unieruchomionego wraku na przejściu nie jest wyprzedzaniem (pkt 1 dotyczy pojazdu w ruchu) ani omijaniem auta, które ustąpiło pieszemu (pkt 2); różnica: objazd nie zna przejść, więc nie rozróżnia, czy wrak stoi na przejściu, jak objazd graczki (wiersz art. 23) |
| art. 29 ust. 2 pkt 2 (klakson) | Klakson na graczkę blokującą pas po `HORN_AFTER` = 1 s i co 3,5 s (`:48–49`, `:686`) | Niezgodne z przepisem; świadome zachowanie gry (do tabeli odstępstw) |
| art. 49 ust. 1 pkt 2 (przejście) | Zaparkowane: zakaz na zebrze i 10 m przed nią w kierunku jazdy (`ZEBRA_AHEAD`, `content/parked-street-rules.ts:27–32`, `clearOfZebras`, `:52`) | Brak zakazu za przejściem na drodze dwukierunkowej o dwóch pasach |
| art. 49 ust. 1 pkt 9 (przystanek) | Zaparkowane: 15 m od słupka przed i za nim (`STOP_CLEAR`, `parked-street-rules.ts:117–122`, `clearOfStops`, `:167`) | Zgodne; zatoki nie są odróżniane |
| art. 49 ust. 1 pkt 1 (skrzyżowanie) | Zaparkowane: poza jezdnią innej ulicy liczoną od jej osi (`offOtherRoads`, `parked-street-rules.ts:109`, `CARRIAGEWAY_REACH` 10 m, `:76`). Radiowóz na wezwaniu ustawia się poza przejściami i narożnikami (`lineUp`, `police-call-system.ts:76–90`) | Przybliżenie: 10 m od osi innej jezdni to nie 10 m od krawędzi skrzyżowania |
| art. 18 ust. 1 (przystanek trolejbusu) | Trolejbus staje na swoim pasie na `TROLLEY_DWELL` = 12 s (`world/traffic.ts:23`), pojazdy za nim czekają w kolejce; brak zatok | Przepis nie ma dziś czego dotyczyć (trolejbus nie zjeżdża z pasa); wróci z zatokami |
| art. 25 ust. 2 (pojazdy szynowe) | Brak pojazdów szynowych; trolejbus (`trolleybus`) bez pierwszeństwa, jak autobus | Zgodne (art. 2 pkt 83) |
| art. 5, § 95–99 (sygnalizacja) | Brak sygnalizacji w symulacji: „the city has no traffic lights (the traffic yields at the junctions, ADR-0050)” (`world/reckless.ts:7–12`) | Świadome uproszczenie ADR-0050; skrzyżowania ze światłami w Lublinie działają w grze jak równorzędne |
| art. 4 (ograniczone zaufanie) | `cannotStop` (`traffic-bodies.ts:186`): kto nie zdąży wyhamować, jedzie pierwszy, inni na to liczą | Zgodne co do ducha |

Brief z 19.12 wymieniał `traffic-trolley-ends.ts` i `lineAlong`: na `origin/main` ani na wypchniętych gałęziach 19.12 ich nie ma; trolejbus w ruchu to zwykły pojazd pasa `use: "trolley"` (`traffic-body-stretches.ts:27`, `world/traffic.ts:74`, `:113–118`).
