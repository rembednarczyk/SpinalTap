# Wyróżniki, kąt „Lublin i opowieść” (22.12)

Stan kodu: /home/user/SpinalTap @ 1429e6f0, tylko odczyt. Rejestry: worktree rejestr-1374. Testów i gry nie uruchamiałem. Liczby z dopiskiem „propozycja” są moje.

## Wniosek
Wątek główny pyta „skąd mam wiedzieć, że to moje wspomnienia?” (m3-echo.ink, `mori.module`), a gra nie daje graczowi żadnego narzędzia, żeby to sprawdzić. Lublin podsuwa odpowiedzi, których Kagami nie nagra: smak, wiersz bez właściciela, wyrok zamiast przelewu, latarnię, która nie gaśnie.

Kolejność: 1 Smak, 2 Golem odmawia, 3 Poemat w radiu, 4 Nocny Trybunał, 5 Szelki, 6 Latarnia, 7 Lina.
Pierwsze trzy to głównie tekst i warunki, więc prawie nie dotykają budżetu rysowania i mieszczą się w pierwszych dwóch godzinach.

## 1. Smak nie kłamie (ADR-0101, 0124)
- Zasada: Kagami nagrywa obraz i dźwięk, smaku nie umie. Jedzenie z Lublina daje krótkie wspomnienie bez zapisu. Gracz porównuje je z nagraniem i mówi o tym Moriemu, Renowi, Kurosawie.
- Zgadza się z aktem III: zapach wosku i zimny kamień to „nikt tego nie nagrał” (m3-zrodlo.ink, `plug_in` i `recall_chapel`). `recall_mirror` w m3-lustro.ink jest „za dobrze, jak w katalogu”: tu smak może zaprzeczyć nagraniu.
- Jest: Sachiko ma w tekście wczorajsze cebularze (m4-ulica.ink:127), okienko z cebularzami na deptaku (karta alchemia-deptak.md:15), jedzenie jako przedmiot (core/items/catalog.ts:69), wspomnienia (core/character/memories.ts).
- Ograniczenie: ink nie pobiera eddies (decyzje.md:145), więc pierwszy kęs jest darmowy.
- W sieci: gry o fałszywych wspomnieniach są (Remember Me, The Signifier), ModDB „Memories” używa pięciu zmysłów. Smaku jako sprawdzianu prawdziwości nie znalazłem.
- Cebularz: chronione oznaczenie geograficzne od 2014 (rozp. 844/2014, https://eur-lex.europa.eu/eli/reg/2014/844/oj).

## 2. Golem odmawia (ADR-0135)
- Uwagi Golema w skanerze zaproponował już przegląd walki (walka.md:106). Nowe tutaj: konsekwencja. Zwarcie na cywilu Golem odrzuca raz, z jednym zdaniem i bez zabrania RAM. Drugie naciśnięcie wykonuje. Po trzech takich wymuszeniach milknie na resztę gry; hacki działają dalej.
- Dziś cywil jest zwykłym celem (`hackTargetKind`, scanner-system.ts:59), a `QuickhackFailure` nie zna odmowy (core/hacking/quickhacks.ts, koniec pliku).
- Lubelski ślad: Eliasz Baal Szem z Chełma, jeden z pierwszych, którym legenda przypisuje golema, uczył się w jesziwie Salomona Lurii w Lublinie ok. 1565 (https://jewishencyclopedia.com/articles/5642-elijah-ba-al-shem-of-chelm). Lem: nawiązanie bez cytatu (ADR-0135). Wejście w tradycję żydowską: decyzja użytkownika.

## 3. Poemat, którego nikt nie sprzeda (ADR-0060, 0111, 0068)
- „Poemat o mieście Lublinie” Czechowicza (1934) powstał jako utwór dla radia i opisuje nocny spacer (https://dzieje.pl/kultura-i-sztuka/lublin-spacer-z-poematem-o-miescie-lublinie-jozefa-czechowicza). Teatr NN co roku w lipcową pełnię prowadzi tą trasą spacer.
- W grze: nocą Mama Yuki czyta w Yoru FM fragment zależny od miejsca, w którym stoi Seki. Kagami nie może go skupić, bo nie ma właściciela.
- Jest: radio.ink (Yuki pamięta niebieskie niebo), wstawka co 45 s (radio-controller.ts:6), reguły doboru z metra (narrative/src/metro-scenes.ts), start gry o 21:00 (game-clock.ts:21), pomnik i plac Czechowicza w danych (-1_-1.chunks.json). Tekstu poety w grze nie ma (git grep).
- Prawa: autor zmarł 9.09.1939, pierwszy druk 1959, więc najpewniej domena publiczna. Do potwierdzenia, razem z wydaniem, z którego bierzemy tekst. Pełnego tekstu nie widziałem (strony Teatru NN i Wikiźródeł nie odpowiedziały).

## 4. Nocny Trybunał (ADR-0062 etap 4, ADR-0110, ADR-0091)
- Legenda czarciej łapy: rok 1637, wdowa przegrywa przed przekupionym sądem, w nocy sprawę rozstrzygają diabły (https://lublin.eu/en/lublin/about-the-city/lublin-legends). Karta rynek.md:6 już ją zna.
- W grze: po 23:00 pod Trybunałem sąd zwołują ludzie w maskach. Seki wnosi dowody zebrane w mieście. Wyrok obniża urazę gangu, kasuje dług sklepikarza albo obciąża Seki.
- Jest: uraza gangu 0..100 (core/world/territories.ts:46-55, 111), zadania z warunkiem „albo” (ADR-0108), haki śladów w zleceniach (contract-intel.ts), wnętrze Trasy Podziemnej z drzwiami od Trybunału, plan „Dług Oyajiego” (docs/plany/zadania-poboczne.md, pkt 1). Kolejność zadań pobocznych po „Wiernych hologramu” jest nieustalona.
- Sądy w grach są (Tyranny, Greedfall, Paradise Killer, ArcheAge). Własne jest to, że to stała droga rozliczenia sporu z gangiem i legenda miejsca.

## 5. Szelki spadły (ADR-0133 P7, ADR-0116)
- W Lublinie jeździ ok. 110 trolejbusów; sieci mają dziś w Polsce tylko Lublin, Gdynia z Sopotem i Tychy (https://en.wikipedia.org/wiki/Trolleybuses_in_Lublin).
- W grze: trolejbusowi czasem spadają odbieraki. Staje, kierowca wysiada i zakłada je z powrotem. W etapie 2 Golem robi to na żądanie i dwunastometrowy pojazd zagradza ulicę radiowozom.
- Jest: trasy (traffic-net.ts:46), postój 12 s (world/traffic.ts:23), odbieraki w siatce modelu (vehicle-models.ts:209-213, na stałe). Brak ciągłych przewodów: niski priorytet, pomysł użytkownika (backlog.md:170). Nowy model i fizyka trolejbusu: prośba użytkownika z 6.12 (backlog.md:84).
- Rozkład jest czystą funkcją zegara, więc dłuższy postój trzeba wpisać w cykl albo oprzeć na nadrabianiu rozkładu.

## 6. Latarnia, która nie gaśnie (ADR-0084, 0064, 0060) - DECYZJA UŻYTKOWNIKA
- Prawdziwa Latarnia Pamięci na Podwalu, ocalała z dzielnicy żydowskiej, świeci dzień i noc od 2004 (https://teatrnn.pl/pamiec/latarnia-pamieci/, https://lublin.eu/turystyka/poznaj-lublin/inne-miejsca/).
- W grze stoi w dobrym miejscu (grodzka-detail.ts:29, 61), ale jako zwykły pastorał. Poświaty wszystkich lamp gasną w dzień (lamp-halos.ts:61), więc ta też. Plan mówi o świetle bez przerwy (lublin-street-plan.md:267). To rozjazd z prawdą, do poprawki niezależnie od reszty.
- Bez nagrody, zadania, znacznika i mechaniki. Opcja: w pobliżu milknie radio Seki.
- Strefa bez reklam: użytkownik odrzucił ją 29.11 dla tablic (decyzje.md:146); zostaje przy kamieniu Placu Ofiar Getta i Stolpersteinach (remembrance.ts). Latarni wtedy nie pytano osobno.
- Uwaga do fabuły: archiwum Kagami to „pięćdziesiąt tysięcy ludzi” w szufladach na Zamku (m3-zrodlo.ink), a obok, w Bramie Grodzkiej, Teatr NN prowadzi 43 tysiące teczek mieszkańców żydowskiego Lublina (https://dzieje.pl/aktualnosci/projekt-upamietnienia-kazdego-z-43-tys-zydow-przedwojennego-lublina). Zamek był w czasie wojny więzieniem. Gracz z Lublina to skojarzy. Użytkownik powinien zdecydować, czy to zamierzone.

## 7. Lina Sztukmistrza (ADR-0094 4b, 0111 3c)
- Lublin ma Carnaval Sztukmistrzów i Urban Highline Festival, z linami do 100 m na wysokości 7-40 m, m.in. przy Bramie Krakowskiej i Trybunale (https://en.wikipedia.org/wiki/Urban_Highline_Festival_Lublin).
- W grze: cyrkowcy z placu CK rozpinają linę dla Seki, jeśli im pomoże. Idzie się po niej wolno, wiatr i deszcz utrudniają. Skrót nad posterunkiem Hebi na Grodzkiej.
- Jest: program cyrku (ck-stage.ts), stan wspinania na drabinie jako wzór (ladder-system.ts), miejsce linoskoczka pominięte jako `rope` (props-art.ts:47, G-166). Przegląd miasta proponuje sam automat na linie (miasto.md:77); tu dochodzi chodzenie.
- Chodzenie po linie zna Assassin's Creed. Własna jest umowa z cyrkowcami i miejsce. Najsłabszy z siedmiu pod względem nowości, najdroższy w sim.

## Odrzucone
- Zbieranie koziołków: zwykłe znajdźki.
- Hejnał z Ratusza, który co dzień w południe zagłusza strzały: ładne, ale drobne. Do paczki dźwięków zewnętrznych (0060).
- Przydomek od ulicy, kino jako kronika, pamięć w kałuży: opisane w ludzie.md i miasto.md, nie powtarzam.
- Zadanie poboczne w scenerii getta: nie proponuję.
- Gwara lubelska: bez źródła językowego i bez głosów (0060 odłożony) brzmiałaby sztucznie.
- Muzealny skan tablic z OSM (0064 etap 7): więcej tego samego.

## Nie sprawdzono
- Czy Ume i Sachiko stoją na naturalnej drodze gracza w pierwszej godzinie (test trasy idzie najkrótszą drogą i ich nie odwiedza).
- Pełny tekst Poematu, wydanie i prawa.
- Zdjęcia Latarni Pamięci i jej wygląd.
- Czy z obecnych drabin da się wejść na dach przy Grodzkiej.
- Źródła w sieci czytałem przeważnie jako fragmenty z wyników wyszukiwania (strony Teatru NN blokują pobieranie). Przed wpisaniem do ADR-u trzeba je otworzyć.
- Legenda z 1637: miejsca stołu z odciskiem łapy nie potwierdziłem. Brak takich pomysłów w innych grach to wynik kilku wyszukiwań, nie dowód.
- Żaden pomysł nie był sprawdzony w działającej grze ani zmierzony na telefonie.
