## Audyt kodu na nowym modelu (22.12, polecenie użytkownika)
Dodatkowy agent (ponad limit 3 ciężkich) robi audyt samego kodu: tylko odczyt, kolejno zapis, symulacja, zasoby i praca w klatce, kontrakty, martwy i zdublowany kod. Znaleziska idą do rejestru glitchy po sprawdzeniu przez orkiestratora. Audyt luk z 31.10 dotyczył funkcji gry, nie kodu.

## Audyt kodu, część druga: reszta repozytorium (22.12, polecenie użytkownika)
Sześciu równoległych audytorów tylko do odczytu: AI i policja, ruch i świat, miasto i NPR, postacie z kamerą i wejściem, app z UI, narzędzia z CI i testami. Zapis tak samo jak w części pierwszej: raporty w docs/plany/, znaleziska w rejestrze glitchy po sprawdzeniu przez orkiestratora. Audytorzy są lekcy, poza limitem 3 ciężkich; sondy przechodzą przez wspólny zamek.

## GitHub Actions może otwierać PR-y (22.12, użytkownik)
Użytkownik włączył w ustawieniach repozytorium „Allow GitHub Actions to create and approve pull requests” (G-1904). Cotygodniowe odświeżenie mapy otworzy PR dopiero po naprawie kroków wypieku (G-1906); wtedy jeden przebieg z ręki to sprawdza.

## God object i god hook hunt per obszar gry (22.12, użytkownik)
Polecenie: „Puść jednego agenta robiącego God Hook/God object Hunt w kodzie per obszar gry”. Jeden agent, tylko odczyt, 14 obszarów gry przez wszystkie pakiety. Szuka tego, czego nie łapie zapadka `tools/code-health` (ADR-0031): skupienia odpowiedzialności mimo rozmiaru w limicie. Kandydat wymaga konkretnego kosztu i próby obalenia. Raport trafi do `docs/plany/`, podział kodu dopiero po decyzji użytkownika o kolejności. Wynik 22.12: 15 kandydatów, god hooka brak, `docs/plany/god-object-hunt-22-12.md`; proponowana kolejność H8 → H10 → H3 → H9, potem H1, H4 i H5 po otwartych gałęziach. Czeka na decyzję użytkownika.

## Podział god objectów: kolejność H8, H10, H3, H9 (22.12, użytkownik)
„Tak, zacznij podział god objectów w tej kolejności”. Po jednym małym PR-ze bez zmiany zachowania, między naprawami błędów: H8 (`main.tsx`: lista modeli, efekty gry, klawisze, tryb referencyjny), H10 (rejestr paneli, potem G-1877), H3 (`dealDamage`, potem osobno G-1172 i G-1964), H9 (`focus.ts`). Strażnik `tools/code-health` dostaje pola klas, pola interfejsów, instrukcje na poziomie modułu i liczbę zależności, z bazą początkową, która może tylko spadać. H1, H4 i H5 po scaleniu otwartych gałęzi, osobna rozmowa. Lista i liczby: `docs/plany/god-object-hunt-22-12.md`.

## Jedna funkcja obrażeń H3: cztery rozstrzygnięcia (22.12)

Polecenie użytkownika: „H3: jedna funkcja obrażeń - jeśli widzisz jakieś braki sobie nieścisłości w obecnej logice zadaj mi pytania i osądzimy”. Odpowiedzi:

1. **Sprawca śmierci:** „Ostatni cios”. Cudze auto kasuje udział Seki: bez morderstwa, doświadczenia i spadku reputacji (G-1964, G-1172).
2. **Wybuch w W-3:** „Przestępstwo jak strzał”. Pracownik, który z nią nie walczył, to napaść albo morderstwo, jeśli ktoś to zobaczy.
3. **Obrażenia Seki:** „Tylko wybuch”. Wybuch uwzględnia pancerz i trudność, upadek zostaje stały.
4. **Alarm wroga:** „Rozgląda się”. Cudze trafienie każe gangerowi szukać tam, gdzie stoi; trafienia Seki alarmują jak dotąd.

Kolejność: najpierw H3 bez zmiany zachowania, potem te poprawki osobnymi małymi PR-ami.

## Auta potrącają Seki, gdy idzie pieszo (22.12, użytkownik)

Dziś kod pomija ją celowo (`world-car.ts`, `run-over.ts`), bez uzasadnienia w ADR-ach. Na pytanie, czy tak ma zostać, czy radiowóz i rozpędzone auto mają ją potrącać, odpowiedź: „Tak, radiowóz i rozpędzone auto mają ją potrącać”. Nowa funkcja, więc najpierw ADR (rozszerza ADR-0118), potem etapy po H3 (`dealDamage`).

## Paczki zależnych glitchy (22.12, użytkownik)

„Tak, przyjmijmy jako zasadę że agent glitchy dobiera całe paczki zależnych od siebie glitchy.” Jedno zlecenie naprawy obejmuje wszystkie otwarte glitche, które od siebie zależą: wspólna przyczyna, te same pliki albo jedna poprawka zmienia test przyjęcia drugiej. Paczkę robi jeden agent, sprawdza jeden weryfikator. Zgoda obejmuje też workflow z paczkami „obrażenia” (po H3) i „okna i HUD” (po H10).

## Potrącenia Seki: cztery odpowiedzi (22.12, użytkownik)

„Co do pytań tak na wszystko (zgodnie z rekomendacjami)”:

1. **Śmierć:** jedno auto nie zabija zdrowej Seki, na żadnym poziomie trudności, także własnym; ginie tylko osłabiona. Limit pilnowany w kodzie po trudności i po uderzeniu w ścianę.
2. **Tessen:** radiowóz nie wjeżdża w nią celowo, zawsze hamuje. Celowe taranowanie może być później osobnym etapem.
3. **Pancerz i trudność** zmniejszają obrażenia od auta, jak przy strzale i wybuchu.
4. **Pierwsza osoba w locie:** spokojny, wypoziomowany obraz z jej oczu, bez koziołkowania.

Projekt i uwagi recenzentów: `docs/plany/projekt-auta-potracaja-seki-22-12.md`.

## Złoty hash przy poprawce G-1890 (22.12)
- Pytanie: poprawka strażnika bez drogi do tropu (G-1890) zmienia złoty hash `packages/sim/test/reinforcement-sidestep.test.ts`; zgoda z 18.12 dotyczyła tylko ADR-ów.
- Użytkownik: „Zgadzam się na złoty hash dla G-1890, kontynuuj”.
- Zakres: tylko ten hash i tylko ta poprawka, ręcznie, po PRZYJĘTE weryfikatora, z regułą w commicie.

## Plan H1, klawisz radia, deszcz, policja i cel paranoid (22.12)
Odpowiedzi użytkownika na pytania orkiestratora (AskUserQuestion), 22.12:
- **H1 (sprzątanie po starej grze):** „Ruszaj całość”: K1–K4 i P1–P4 z `docs/plany/plan-h1-reset-22-12.md`, po scaleniu paczki okien i HUD, po jednym małym PR-ze. H6 i H14 dopiero po H1.
- **Po wczytaniu gry:** „Bez zmian”: skrzynka telefonu jest pusta, podpowiedzi samouczka przechodzą jak dziś.
- **Klawisz B (G-1982):** „Radio na N, klakson na B”.
- **Deszcz (G-1939):** „Lekko śliska jezdnia”: 10–20% mniej przyczepności, tylko auto Seki, wartość z pomiaru.
- **Obława W-3 (G-1869):** „Pościg, gdy ją widzą”: załoga, która zobaczy Seki w aucie, zostaje w radiowozie i zaczyna pościg na poziomie 1; kto jej nie widzi, szuka pieszo.
- **Tempo pościgu (G-1839):** „Szybciej zawsze” (wariant spoza rekomendacji): radiowóz trzyma tempo Seki już od poziomu 1; ucieczka autem wymaga skrętów i zgubienia wzroku.
- **Wzrok policji (G-1390):** „Widzą głowę nad dachem”: stojąca Seki jest widoczna ponad autami, kucnięcie ją chowa.
- **Cel paranoid (G-1851):** „Tak, zawsze okno”: cicha droga istnieje w każdym układzie, strażnik zostaje czujniejszy.
- Zgody na złoty hash w tych odpowiedziach nie ma; jeśli któraś poprawka go zmieni, pytanie wraca do użytkownika.

## Przegląd otwartych ADR-ów: osiem odpowiedzi (22.12)
Użytkownik po przeglądzie `docs/plany/przeglad-adr-22-12.md`: „Zgadzam się że wszystkimi rekomendacjami z przeglądów adr.” Znaczy to:
1. **Wyróżnik:** najpierw prognoza pogody Golema w oknie czekania, potem wspomnienie świadka jako 1–3 nieruchome kadry w telefonie.
2. **Zamykamy:** grafikę realistyczną (0123), przebudowę parkingu Alchemii (0093) i plan 1200 mieszkańców (0081). W zamian 12 stałych bywalców, zaczynając od siedmiu osób z gotowym planem dnia.
3. **Złoty hash, zgoda z góry na cztery zmiany:** tempo radiowozu (G-1839), śliska jezdnia (G-1939), cicha droga (G-1851), wersja zapisu przy Golemie (0135). Każda ręcznie, z opisem w commicie i po PRZYJĘTE weryfikatora. Inne zmiany hasha wracają do użytkownika.
4. **Generator postaci (0132):** Mori pierwszy skróconą drogą: jeden styl, włosy i dłonie z szablonu, ocena użytkownika na zrzutach z gry zamiast progu 90%; styl wampirów później.
5. **Walka z grupą (0089):** bez zmian do czasu gry użytkownika w W-3; bezwładne ciała tylko przy potrąceniach (0075, 0132).
6. **Światła na skrzyżowaniach (0133):** razem z pierwszeństwem, w drugim PR-ze tego samego etapu (zmienia ustalenie z 19.12).
7. **Mapa (0114):** najpierw jedna scena i jedno zlecenie w każdej z czterech nowych dzielnic; rozrost po naprawie importu i skończeniu gruntu Starego Miasta.
8. **Telefon (0079):** cel 30 klatek na sekundę, 60 jako opcja; 15 minut z telefonem użytkownika, gdy przycisk pomiaru będzie gotowy.
Przyjęte są też połączenia i domknięcia z sekcji 4, liczby robocze z sekcji 3 (bez pomiaru, do sprawdzenia przy budowie) i kolejność z sekcji 6. Wybory z nocy 20.12 (postój 2 m/s, kopnięcie z biegu, ciężki cios z przytrzymania, unik nie chroni przed kulami, ekipa 11–15 m od wraku) obowiązują do uwag użytkownika.

## Pytania z danych do budowy ADR-ów: pięć odpowiedzi (22.12)
Użytkownik na pytania orkiestratora po PR #2020: „1. Zgoda, 2. Tak, 3. C, 4. W porządku, 5 tak”. Znaczy to:
1. **Złoty hash przy nowej wersji zapisu:** zgoda ogólna, gdy hash zmienia wyłącznie numer `SAVE_SCHEMA_VERSION` (najbliżej G-1391, potem 0106 E3, 0135, G-1500, G-1366). Autor dowodzi, że to jedyna przyczyna, i zmienia wartość ręcznie, z regułą w commicie i po PRZYJĘTE weryfikatora. Każda inna przyczyna wraca do użytkownika.
2. **Radiowozy we mgle:** zgoda na hash dla tempa pościgu (G-1839, etap 0116 6i) obejmuje też zwalnianie we mgle w tym samym PR-ze. Oba skutki opisane w commicie.
3. **Mori o Golemie (0135):** wariant C, „Masz w głowie Golema v.XIV. Na razie tylko słucha; jak zacznie wykładać o ludzkości, przyjdź, to wyłączę.”
4. **Szkice scen** „Smak nie kłamie” (0140, z imieniem Bronka) i „Nocny Trybunał” (0141: sprawa Akane, trzy wyroki) zatwierdzone w obu językach.
5. **Ostatnich pięcioro stałych bywalców:** Sachiko, Tetsu, barman Neon Koi, Setsuko i Nao.

## Generator postaci: kierunek stylu (22.12)
- Użytkownik prosi o odświeżenie ADR-0132: „uwzględnij swoje obecne większe możliwości modelu, oraz dodaj dodatkowe rzeczy które pomogą Ci pracować”, z listą braków i celem generatora.
- Kierunek stylu, z pięcioma grafikami: „Dla generatora: Styl ghost in The Shell, widoczne modyfikacje ciała, dorzucam kilka grafik”.
- Odczyt orkiestratora: cechy kinowej anime z lat 90. (dojrzałe proporcje twarzy, mniejsze oczy, dwa lub trzy tony z ostrą krawędzią, cienki kontur, gęste linie na mechanice) i jedna duża, widoczna modyfikacja jako znak rozpoznawczy postaci. Grafiki są cudze i służą tylko za inspirację: nie trafiają do repo ani do narzędzia, a żadnej istniejącej postaci nie odtwarzamy. Zgodność z dzisiejszą obsadą VRoid (decyzja 7.11) wraca do użytkownika jako pytanie z obrazem.
- Zamożność a wszczepy (użytkownik, 22.12): „Generator: zależnie od stopnia zamożności będą też mieszkańcy którzy mają lepiej wkomponowane wszczepy i modyfikacje - to pewnie połączymy z żywą grą i planem na ich cykl dnia etc”. Wymaganie trafia do ADR-0132 jako poziom wykonania części. Udziały poziomów w tłumie według miejsca i pory oraz skaner i hakowanie to propozycje orkiestratora, do osobnej pozycji. Plan 1200 mieszkańców (ADR-0081) pozostaje zamknięty.
- Próba poziomów (użytkownik, 22.12): „Zgoda” na zaczęcie od jednej protezy ręki w czterech poziomach (z odzysku, seryjny, służbowy, na miarę), pokazanej obok siebie na jednym obrazie, zanim powstanie więcej części.
- Pierwsze arkusze modyfikacji (użytkownik, 22.12): „Super, modele idą w dobrą stronę i zgadzam się z uwagami, pracujemy dalej”. Uwagi: nowa głowa w stylu z karty, mniej kanciasta dłoń, siłownik w pasze przy opuszczonej ręce, kable z własnymi kośćmi, najwyżej 5 materiałów, obraz z rendera gry przed przyjęciem.
- Próba twarzy Seki (użytkownik, 22.12): „Tak, przygotuj próbę z twarzą Seki”. Trzy warianty obok dzisiejszej, ta sama fryzura, spinka i kolor oczu, dojrzalsza twarz. W grze nic się nie zmienia. Wybór stylu całej obsady (wszyscy stopniowo, bez Seki albo dzisiejsze proporcje) czeka na te obrazy.
- Nowy Mori i cieniowanie (użytkownik, 22.12): „Na daną chwilę nowy Mori w cieniowaniu arkuszowym to dobry kierunek, czekam na Seki”. Kierunek na teraz, bez ostatecznego przyjęcia. Cieniowanie arkuszowe w grze wymaga zmiany renderu postaci, więc idzie osobną próbą w prawdziwym renderze i osobną zgodą.

## Złoty hash radiowozów i cztery punkty generatora (22.12)
Użytkownik: „Zgadzam się na hash radiowozów i wszystkie cztery punkty generatora”. Znaczy to:
1. **Złoty hash `determinism-cars` (G-1391):** z `6aed1fa6` na `82bcf976`, bo stan radiowozu ma nowe pole `seats` z miejscami załogi. Warunek z pytania: weryfikator potwierdza, że to jedyna przyczyna, a przebieg jazdy i zderzeń zostaje ten sam. Zmiana ręczna, z regułą w commicie, po PRZYJĘTE.
2. **Modyfikacje pierwszej ósemki (ADR-0132, pytanie 5):** przyjęte według tabeli: Mori moduł zamiast ucha, Kaito łącze od skroni po żuchwę, Ren wyświetlacz w dłoni, Oyaji ręka ze złomu, Kurosawa zbyt równa skóra i perłowe końce palców, Genzō oko do widzenia w nocy; Ume i Nao bez wszczepów.
3. **Mała poprawka obsady przed generatorem (pytanie 6, etap E0):** tak, od razu.
4. **Ciało z gotowej siatki CC0 (pytanie 4):** skóra i podstawowe ubranie z siatki szablonu; głowa, mechanika, dodatki i stroje dalej z osobnych części. Zmienia ustalenie z 19.12, że każda część jest osobno.
5. **Włosy Moriego z własnych pasm (pytanie 2)** zamiast z szablonu, wybór na arkuszu porównawczym. Zmienia ustalenie z 22.12 o włosach z szablonu; dłonie z szablonu zostają.
Otwarte: styl całej obsady, cieniowanie postaci w grze i porty na karku Seki, do rozmowy po obejrzeniu próby jej twarzy.

## Najdroższa proteza: dwa wykończenia (22.12)
Pytanie po próbie czterech poziomów: kolor skóry domyślnie, a porcelana ze złotem tylko dla nielicznych? Użytkownik: „Tak, przyjmuję ten podział, czekam na Seki”.

## Wdrożenie prób do generatora i parametry ciała (22.12)
Użytkownik: „Tak, wdrażaj próby do generatora w tej kolejności. Proponuję jeszcze dodać parametryzację oraz wielkość biustu oraz bioder (atrybuty płciowe)”.
- Kolejność: poprawka obsady z G-493, podgląd z raportem i ślepą oceną, głowa Moriego, ciało z mechaniką i 5 materiałami, Mori w grze, Kaito, poziomy zamożności.
- Parametry są w ADR-0132, „Parametry postaci”, etap E3c. Zasada orkiestratora: budowę płciową zmieniają tylko karty dorosłych; dzieci mają stałą, dziecięcą budowę, pilnowaną testem.

## Styl całej obsady, Seki w wariancie „Pośrodku”, porty i nowy strój (22.12)
Użytkownik: „Tak, przyjmuję wszystkie trzy punkty, Seki w wariancie Pośrodku”.
1. Nowy styl postaci dla całej obsady, stopniowo i razem z Seki: Mori, Seki, Kaito, reszta. Zastępuje „spójny styl VRoid” z 7.11.
2. Seki dostaje dwa niesymetryczne porty na karku i szew za ucho (fabuła: `m3-echo.ink`).
3. Dojrzalszy strój zamiast mundurka z kokardą: osobny projekt, kilka wersji do wyboru. Mundurek zostaje do wyboru.
Cieniowanie arkuszowe w całej grze to nadal osobne pytanie.

## Generator robi też stroje, ubrania i modyfikacje (22.12)
Użytkownik: „Wydaje mi się, że generator też powinien tworzyć stroje do gry oraz assety ubraniowe, prawda? Oraz różnego rodzaju modyfikacje. Skoro będzie już miał wymiary wszystkiego?”.
- Zakres dopisany do ADR-0132: „Stroje, ubrania z ekwipunku i modyfikacje”, etapy E10–E12. Hełm, kamizelka i drugi krój kurtki z ADR-0086 (U1, U2, U6) powstają w tym generatorze.

## Etapy strojów i ruch ciała (22.12)
Użytkownik: „Zgadzam się na te etapy, do tego chyba od razu powinniśmy zadbać o fizykę ciał? Mam na myśli ruchomość atrybutów płciowych? Co przy okazji przetestuje ubrania”.
- Przyjęte etapy E10–E12 z ADR-0132. Ruch ciała dopisany jako E3d, przed kreatorem ubrań.
- Zasada orkiestratora: tylko dorośli. Dzieciom sprężyny z plików VRoid wyłącza E0, dzisiejszej Seki do czasu nowego modelu też.

## Seki ma 27 lat (22.12)
Użytkownik: „Tak, wpisz Seki 27 lat”. Wiek jest kanonem: trafia do karty postaci w generatorze (ADR-0132) i obowiązuje w tekstach.

## Nowe cieniowanie postaci za przełącznikiem (22.12)
Użytkownik: „Tak, zbuduj nowe cieniowanie za przełącznikiem i pokaż film”.
- ADR-0142, etapy C0–C3: wszystkie postacie z tłumem i wrogami, parametr `?shading=sheet`, bez zmian dla gracza. Włączenie (C4) dopiero po zgodzie na film.

## Skaner a auta potrącające Seki (22.12)
Użytkownik: „Tak, zgadzam się, niech skaner pozwala jej częściej zejść”.
- ADR-0136, bramka 5: próg 90% rzutów dotyczy tylko stania na pasie. Przy przechodzeniu skaner jest zaletą (zmierzone 66%). Etapy od 6 odblokowane.

## Kierunek obrazu miasta: „Pełna moc” (22.12)
Użytkownik: „Tak, przyjmuję Pełną moc, przygotuj próbę tych trzech zmian”.
- ADR-0143, etap P1: kreska, pokoje za oknami i wieże za parametrem `?look=`, zrzuty przed i po. Włączenie dopiero po osobnej zgodzie.
- Karp nad Neon Koi i patronka na klinice: zapisane jako etap P3, najpierw szkice.
- Użytkownik (22.12, później): „Chcę, aby od razu wdrażać ten styl jak na wypracowanej pracy - bez megabudowli tessenu - zostajemy z naszymi megabudowlami. […] Ta kreatywność z wycinka mi się podoba”. Etapy wchodzą do gry po niezależnej ocenie, bez osobnego pytania o włączenie. Wachlarz Tessenu odpada, megabudowle bez zmian. Nowy etap P3: nowe wersje elewacji budynków przy zachowanym obrysie, wysokości i zabytkach.
- Użytkownik (22.12): „Świetnie - wydaje mi się, że przydałoby się umrocznić styl”. ADR-0143: zasady mroku w decyzji i etap P1b. Punkt wyjścia: ulica „mrok 1”, piętra, dachy i niebo „mrok 2” z arkusza trzech stopni.
- Użytkownik (22.12): „Mrok 1 i 2 jak napisałeś. Tak, zmień włosy i buduj elewacje według szkiców”. Mrok: ulica i partery „mrok 1”, piętra, dachy i niebo „mrok 2”. Elewacje: dziesięć rodzin i pięć własnych projektów ze szkicu przyjęte, budowa od P3a-1. Włosy: Kaito szare, Koji ciemnobrązowe (w PR-ze E0, ADR-0132).
- Użytkownik (22.12): „Dopracuj jeszcze strój ostatni kurs i pokaż którą twarz wybraliśmy”. Strój Seki: wersja A „Ostatni kurs”, do dopracowania i ponownego pokazania przed wejściem do gry (E8s, ADR-0132). Wersje B i C odpadają. Twarz: bez zmian wariant „Pośrodku”, pokazana ponownie obok dzisiejszej.
- Użytkownik (22.12, po ponownym obejrzeniu twarzy): „Widzę, wybieramy twarz blisko dziś”. Twarz Seki: wariant 1 „Blisko dziś” z próby `proby/gen22/seki`, zastępuje „Pośrodku”. Zostają: 27 lat, dwa porty i szew, strój A. Do usunięcia usterki rysunku i cieni bez zmiany rysów. Styl reszty obsady (Mori, Kaito i dalej) bez zmian.
- Orkiestrator (22.12, tryb nocny): Seki dostaje ciemne szorty pod spódnicą (0125 4b2a, PR #2028), bo wysokie kopnięcie odsłaniało bieliznę. Nowy strój A ma spodnie, więc szorty dotyczą tylko mundurka.
- Stan 22.12 wieczór: strój A na twarzy „Blisko dziś” dopracowany po niezależnej ocenie (7/10 i 6,5/10 przed poprawkami), pokazany użytkownikowi, czeka na akceptację. Otwarte: głowa 95 % (rekomendacja: tak) i wejście do gry razem z nowym cieniowaniem ADR-0142 (rekomendacja), bo w dzisiejszym kurtka w słońcu jest jasnofioletowa.
- 22.12 (użytkownik): „Spodnie powinny bardziej eksponować kobiece kształty, prawdopodobnie Seki potrzebuje wydatniejszych pośladków a spodnie je podkreślać; krok wyżej (przy okazji pozbądź się problemu szarego) ochraniacze na kolanach mają paski mocujące z tyłu które mną materiał. Reszta wydaje się ok - działaj dalej”. Reszta stroju A przyjęta. „Reszta ok” odczytane jako zgoda na rekomendacje: głowa 95 % i wejście do gry razem z cieniowaniem ADR-0142.
- Wykonanie: figura dorosłej kobiety (27 lat) w dobrze skrojonych spodniach roboczych, bez obcisłości jak druga skóra i bez kadrów nastawionych na ciało. Warunek przyjęcia: postać czyta się jako dorosła także z kilku metrów. Dzieci bez zmian budowy (stały zakaz).
- 22.12 (tryb nocny, orkiestrator), ADR-0143 P3a-1: przyjęte odstępstwa: większy ruch pikseli przy kamerze (1,3 do 1,6 raza, po dopasowaniu ruchu poniżej 0,5 %; do obejrzenia na prawdziwej karcie przed włączeniem) i ciemny stiuk Pachinko. Zgaszona witryna Koi wraca w P3a-2. Część zostaje za `?look=elewacje` do końca P3a-3, bo bez dachów i malunku ulica z daleka prawie się nie zmienia.
- Stan 22.12, 22:10: figura i spodnie Seki gotowe po dwóch niezależnych ocenach (7/10 i 8/10 przed poprawkami), pokazane użytkownikowi. Biodra spodni 82 → 92 cm, krok 7,4 cm wyżej, paski ściskają nogawkę, głowa 95 %. Szare plamy to światło obrysu z shadera, znikają dopiero z łatką obrysu, więc model, łatka i odchylenie rąk (`armsOut` 12°) wchodzą razem (ADR-0132 E8s, ADR-0142). Do decyzji użytkownika: kurtka węższa w talii o 1 cm na stronę i włosy węższe o 5 mm na stronę (rekomendacja: tak, bo twarz z bliska czyta się na 21 do 25 lat).
- 22.12 (użytkownik): „Tak, zwęź kurtkę w talii i włosy”: kurtka Seki węższa w talii o 1 cm na stronę, włosy o 5 mm na stronę, rysy twarzy bez zmian. Figura i spodnie bez dalszych uwag.
- 22.12 (użytkownik), palce: „model ma stałe wyprostowane palce dłoni [...] powinny być raczej odprężone i reagować na akcje bohaterki - wydaje mi się, że w animacjach mamy wszystkie te ruchy odtworzone, pytanie czy model je bierze”. Potwierdzone (G-2017): klipy mają palce, import je gubił. Naprawa dla wszystkich postaci: palce z klipów, w spoczynku odprężone, przy czynnościach zależne od czynności.
- 22.12 (użytkownik), więcej modyfikacji: „Jeśli wystarczy mocy w naszej maszynie - chciałbym też, abyśmy w generatorze postaci stworzyli znacznie więcej modyfikacji - pojedyncze elementy jak i całe/częściowe protezy kończyn - to pewnie zadanie na kilka godzin ale urozmaici generowanie mieszkańców zgodnie ze stopniem zamożności - stopniowanie już prezentowałeś to pewnie jest w kodzie”.
  - Stan: cztery poziomy są w ADR-0132 i w skrypcie próby jednej ręki (gałąź proby/generator-22-12, gen22/poziomy), na main ich nie ma. Etap E9 rozszerzony: katalog pojedynczych elementów, protez częściowych i całych, każdy w czterech poziomach.
  - Kolejność (orkiestrator, tryb nocny): najpierw projekt katalogu i wspólnego zestawu części, potem budowa partiami, po jednym Blenderze naraz, gdy zwolnią się miejsca.
- 22.12 (użytkownik), mieszkańcy z generatora: „Zakładamy, że wszystkie modele mieszkańców nie będą uproszczone, tylko będą wychodziły z tego generatora”.
  - Skutek: figury tłumu z 11 brył (ADR-0041, `crowd-views.ts`) mają zniknąć, a dotychczasowy plan z ADR-0076 etap 6 (modele do 15–20 m, dalej figury; najwyżej 8 na komputerze i 4 na telefonie) przestaje obowiązywać jako cel.
  - Odczyt orkiestratora: każdy mieszkaniec to osoba z generatora z własną twarzą, ubraniem i modyfikacjami. Z daleka ta sama osoba ma mniej trójkątów i kości, wypieczonych przez generator, o ile różnicy nie widać w pikselach. Punkt wyjścia: do 12 mieszkańców na kafel, ok. 40 naraz na `high`, 4 na kafel na telefonie.
- 22.12 (użytkownik), sposób na tłum: „Posłużmy się trikami, które stosują takie gry jak cyberpunk 2077 aby to dowieźć - daje Ci wolność twórczą”. Odczyt: dobór technik należy do orkiestratora (składanie osób z modułów, wersje na odległość z tej samej osoby, rzadsza animacja daleko, wypieczone obrazy najdalej), pod warunkiem że wzrok gracza tego nie wychwytuje. Bez cudzych plików i projektów.
- 22.12 (użytkownik, pytanie): „Czy mogę być spokojny, że gra będzie wyglądała jak na wizji referencyjnej Pełna moc?”. Odpowiedź orkiestratora: jeszcze nie; ADR-0143 dostał bramkę zgodności z wizją i etapy P1c (mokra ulica), P3g (drzewa, mała architektura), P3h (widok z góry).
- 22.12 (użytkownik), zabytki: „Tak, zgadzam się na warstwę 2077 na zabytkach”. Bryła i detal prawdziwe, klimat w osobnej, zdejmowalnej warstwie (rusztowania, siatki, kable, lampiony, hologramy, światło, mokry bruk). Próba na Bramie Krakowskiej przed Starym Miastem (ADR-0143, P3c).
  - Uzupełnienie (użytkownik, 22.12): „I na trochę wariacji przy zabytkach aby pasowały do nowego stylu pełna moc - myślę, że dodadzą unikatowości”. Detal, materiał, kolor i światło mogą się zmienić; miejsce, obrys, główna bryła i rozpoznawalność zostają (ADR-0143).
- 22.12 (użytkownik), nadbudowy: „masz tam swobodę twórczą aby dopasować to klimatem […] klimat z wizji znacznie bardziej mi odpowiada i ma wpasowane nadbudowy, również te "przytłaczające"”. Losowe stosy brył zastępuje zestaw nadbudów z konstrukcją nośną, zgodnych z frontem i rodziną elewacji (ADR-0143, „Nadbudowy 2077”).
  - Uzupełnienie (użytkownik, 22.12): układ dachów i ulicy z wizji „jest świetny, ma dużą warstwowość i angażuje”, dotychczasowe nadbudowy „były niedoskonałe”. To wzór kompozycji dla nadbudów i całej ulicy (ADR-0143).
- 22.12 (tryb nocny), Seki, wykonanie zgody „zwęź kurtkę w talii i włosy”: kurtka 26,2 → 24,2 cm z przodu, włosy 5 mm węższe na stronę, modele `proby/gen22/stroj/talia-3/seki_po.vrm` i `seki-docelowe_po.vrm`. Po ocenie doszło 8 mm mniej głębokości talii z boku, pokazane użytkownikowi i przyjęte: „Zostaw płytszą talię z boku i działaj dalej”.
- 22.12 (użytkownik), odbicia w przestrzeni ekranu (SSR): „Możemy odkreślić decyzję jeśli ułatwi wdrożenie wizji”. Skreślenie z przeglądu ADR-ów cofnięte: własny przebieg wchodzi do próby P1c (ADR-0143, ADR-0084) na `high` i `medium`. O wyborze drogi decyduje wygląd wobec wizji i koszt klatki.
- 22.12 (tryb nocny), katalog modyfikacji: przyjęty projekt 61 pozycji w czterech poziomach i kolejność T0 (próba tłumu na telefonie) oraz K1 (trzy pierwsze pozycje). Dzieci w tłumie ulicznym poza zadaniem; liczba ludzi schodzi jako ostatnia i tylko po pytaniu do użytkownika (ADR-0132).
- 22.12, nazwy: KIROSHI i NEUROTEK znikają z gry, w ich miejsce HITOMI i SPLOT (użytkownik: „Zgadzam się na HITOMI i SPLOT, działaj dalej”; G-2022).
- 22.12, słownik gry: „Waluta to złote, lekarz to felczer”. Zamiast „eddies” i €$ są złote (zł), zamiast „ripperdoc” felczer (ang. sawbones). Ceny, klucze w kodzie i zapisy bez zmian; „kredyty” zostają tylko jako pieniądz korporacji w kantorach; doktor Mori dalej jest doktorem. „Quickhack” i „netrunner” bez zmian (G-2023).
- 23.12, pamięć i rozmiar gry: „Dobrze, dobry plan - rozmiarem gry narazie się nie przejmujemy”. Najpierw próba tekstur postaci skompresowanych w karcie graficznej (KTX2), dopiero potem zmniejszanie twarzy na telefon (ADR-0076). Limit paczki obsady 80 MiB z decyzji 7.11 na razie nie wstrzymuje generatora, katalogu ani tłumu; podniesienie progu w teście wymaga pomiaru i odwołania do tej decyzji w commicie. Rozmiar dalej mierzymy i zapisujemy.
- 23.12, wynik próby KTX2 (tryb nocny, decyzja orkiestratora na podstawie wiersza wyżej): tekstury obsady w karcie 224 → 56 MiB, twarze bez widocznej różnicy, przyjęte przez dwie niezależne oceny. Wypieczone pliki (ok. 43 MiB) wchodzą do repozytorium, żeby sprawdzić je na telefonie za `?tekstury=ktx2`; domyślnie włączone dopiero po dobrym wyniku na prawdziwym telefonie.
- 23.12, lżejsze tekstury w ustawieniach: „Możesz dać normalne i lżejsze tekstury do włączenia w ustawieniach?”. Ustawienia grafiki dostają wybór „Tekstury postaci”: zwykłe (domyślne) albo lżejsze (KTX2). Oba komplety plików zostają w grze.
- 23.12, głowa Moriego (0132 E3b): „Tak akceptuję z fryzurą A i tekstem”. Wchodzi fryzura A (zaczesana do tyłu) i kwestia Moriego o module słuchowym: „Mów do tej strony. Po drugiej słyszę już tylko to, co przepuści maszyna.” (EN: “Talk to this side. On the other I only hear what the machine lets through.”). Tekst trafia do gry razem z nową głową, bo dzisiejszy model nie ma modułu. Tym samym spełniony jest warunek E4 („E3b przyjęte przez użytkownika”). Pytanie, czy wstawić głowę od razu na dzisiejszym ciele: „Na nowym ciele”. Mori wchodzi do gry raz, w całości, w E7.
- 23.12, ubrania z generatora (0132): „każde ubranie to zbiór elementów połączonych w ubranie”, a na postaci każda część garderoby (buty, spodnie, ochraniacze, kurtka, bluzka) jest oddzielna i daje ubraniu głębię. Moduł ubrań (E3e) powstaje przed ciałem Moriego (E4). Ekwipunek zostaje na razie przy trzech miejscach (głowa, tors, nogi): „Tak, zostaw na razie trzy miejsca w ekwipunku”. Bluzka, buty i ochraniacze jako osobne miejsca najwcześniej, gdy będzie z czego wybierać, po nowym pytaniu do użytkownika.
- 23.12, Brama Krakowska (0143 P3c): „Wybieram złotą rysę z murem światła”. Wariant C (pęknięcie po metrze sklejone złotem) jest głównym znakiem, a snopy światła nad prawdziwą linią muru z wariantu B stoją w tle. Wariant A odpada jako całość; zostają trzy girlandy z planszy C. Osobna plansza połączonej wersji przed budową.
- 24.12, Pełna moc a wydajność (0143, 0079), po pomiarze `?koszt=miasto`: „I tak trzymamy się planu budowy pełnej mocy, a najwyżej będziemy ujmować”. Kolejność etapów zostaje, a wynik pomiaru ich nie wstrzymuje. Odchudzanie bez zmiany wyglądu idzie obok. Jeśli telefon nie wyrobi, ujmujemy z gotowego efektu; liczba ludzi dalej tylko za zgodą użytkownika.
- 24.12, Brama Krakowska (0143 P3c), tryb nocny: snopy muru sięgają y 29,5 (28,5 m nad placem), nie y 24. Limit y 24 był założeniem briefu; przy nim mur z Placu Łokietka jest niskim klinem nad dachem i ginie to, co było na wybranej planszy B. Kurator zgadza się pod warunkiem, że hełm zostaje czytelny z Szambelańskiej (spadek kontrastu do 20% w deszczu i 10% na sucho). Kolor snopów (koral albo srebro) wybiera użytkownik.
- 24.12, Brama Krakowska (0143 P3c), użytkownik: „Belki koralowe”: snopy muru mają kolor #f29a80. Projekt jest kompletny, budowa w swojej kolejności „Pełnej mocy”.
- 24.12, Brama Krakowska po zdjęciach użytkownika (G-2084, G-079), odpowiedzi użytkownika: (1) ganki na dziedzińcu: chodzony dolny poziom po stronie północnej z drabiną, osobna zmiana z testem skradania, szybki krok po deskach słychać na dole, wyższe poziomy tylko do patrzenia; (2) kontener i skrytka Tetsu za południową przyporę, od strony deptaka, przejazd wolny; (3) snopy muru zostają na y 29,5 także przy bramie wysokiej na 40,3 m. Kolejność: bryła i oś, dziedziniec, ganki z broną, pająk 2077, rysa i mur ze światła, chodzony ganek.
- 24.12, G-2078 (wzrok wroga na tropie), użytkownik: „Pełna wersja”: wróg idący za hałasem albo tropem widzi tak samo jak na posterunku, bez łagodniejszego tempa. Koszt przyjęty świadomie: kucająca Seki 6 m od rozglądającego się wroga ma alarm po 4–5 s zamiast 9–11 s, a mijając odciągniętego wroga przed jego twarzą w 14 z 24 prób zamiast 0. Od tyłu i z 14 m bez zmian. Dopisane po ostatniej kontroli (tej liczby nie było w pytaniu): ucieczka biegiem do tyłu z 6–8 m po wzbudzeniu podejrzeń kończy się alarmem w 48 z 48 prób zamiast 2, na posterunku w 19 z 24; wycofanie się kucając nadal bez alarmu.
- 24.12, nadbudowy i kurtyny neonów (0143 P3b), użytkownik po obejrzeniu #2072: „Nadbudowy i okna w nich chyba potrzebują tego samego efektu głębi który zyskały fasady - poprawny wzorzec widać na wizji a u nas trochę jak płytka tekstura. Zgoda, że kurtyny neonów powinny być gęstsze - trzymamy się referencji wizji”. Osobny etap P3b-2 zaraz po P1b, przed Bramą: szyby nadbudów z pokojem i wnęką jak na fasadach (G-2089), kurtyny o pełnej gęstości z wizji (G-2086). Korony odsłania niższe zawieszenie kurtyn, przerzedzanie odpada.
- 24.12, poziom referencji (0143), użytkownik: „Jak myślisz co możemy zrobić, aby trzymać się poziomu referencji?”, a na propozycję „Tak, zgadzam się na wszystkie trzy, działaj dalej. Liczby mamy już w kodzie także powinno iść szybciej”. (1) Zasada „bez nowych przebiegów obrazu” zniesiona; (2) nowy etap P1d: farba, kolor, światło neonów i barwna mgła; (3) Brama Krakowska dopiero po ukończeniu wzorcowego fragmentu ulicy od kliniki do Neon Koi (cel 8/10 w każdej cesze obok wizji). Zlecenia biorą liczby z `docs/plany/karta-wizji.md`. Odstępstwo od wizji widoczne na obrazie naprawiamy albo pytamy użytkownika; orkiestrator sam go nie przyjmuje. Po trzech rundach poprawek użytkownik dostaje kadr obok wizji z listą różnic i decyduje.
- 24.12, plan poziomu referencji przyjęty: „Zgadzam się, działaj dalej według tego planu. Rozumiem, że nasze postacie zostaną takie jak teraz nas nimi pracujemy??”. Tak: postacie idą z generatora (0132) bez zmian, z wizji nie bierzemy żadnej, farba je omija. Barwne światło neonów na postaciach (P1d-2) użytkownik dostaje na zrzucie przed włączeniem.
- 24.12, materiały i luźne części ubrań (0132 E3f), użytkownik: „Napisałeś bez symulacji tkaniny - czy po prostu tego nam brakuje? Zdefiniowania fizyki i symulacji materiałów i to by ułatwiło?”, a na propozycję „Tak, dopisz ten etap przed E3d”. Zakres: karty materiałów, symulacja tkaniny w warsztacie (Blender) jako wzór, ruch luźnych części w grze na łańcuszkach kości; próba na fartuchu Moriego z filmem i kosztem. Bez pełnej symulacji tkanin w grze (telefon ogranicza procesor). Kolejność generatora: E3e → E3f → E3d → E4 → E6 → E7 → E8s. O płaszczach: następny wpis.
- 24.12, płaszcze wracają (zmienia polecenie z 20.11 „usunąć z gry płaszcze”), użytkownik: „Wydaje mi się, że z nowymi modelami i fizyką płaszcze mogą wrócić”. Tylko na postaciach z generatora i tylko z ruchomymi połami z 0132 E3f; dawne sztywne płaszcze zostają usunięte. Pierwszy płaszcz jako próba po filmie z E3f, użytkownik ogląda go, zanim trafi do gry. Wejście Moriego na niego nie czeka. Płaszcz noszą: „Zgadzam się, Kurosawa, Ume i część mieszkańców, działaj dalej”; przed 20.11 nosiło go ok. 30% tłumu, udział ustalamy przy tłumie z generatora. Strój Seki „Ostatni kurs” bez zmian.
- 24.12, mrok w mieście (0143 P1b, decyzja orkiestratora, tryb nocny): obraz dostał 7-8 przy progu 7, ale etap nie wchodzi przed poprawą szarobiałych kałuż, jasnych chmur w deszczu i białych pasów na postaciach; drzwi z 15 m nie mniej czytelne niż dziś. Próg „światło 8-12% kadru” zastępuje wymóg widocznych wysp światła na każdej ulicy, bo wzór sam ma od 6,9 do 20,2%.
- Użytkownik (26.12, nadbudowy 0143 P3b-2, po arkuszu rundy 4 obok wizji): „Scal nadbudowy po przyjęciu”. PR z nadbudowami wchodzi do main po domknięciu rundy 4 i przyjęciu przez niezależną kontrolę, bez osobnego pytania. Różnice wobec wizji spoza etapu zostają na kolejne: ciemne ściany w P3a-3, mokra ulica w P1c, światło neonów i mgła w P1d-2.
- Użytkownik (25.12, po kadrach kliniki i deptaka z mrokiem i bez): „Zgoda, zostaw mrok i działaj dalej według planu”. Mrok (0143 P1b) zostaje z własnym przełącznikiem i wchodzi za `?look=`, ale nie jest domyślny, dopóki światło neonów (P1d-2) nie odda ścianom pięter 1-3 barwy ze szkicu „mrok 1”. Gdy po P1d-2 nadal jest za ciemno, rozjaśniamy same piętra (`DUSK_LOOK.light.high`). Po P1d-2 te same dwa kadry idą do użytkownika.
- 24.12, kolory stroju Moriego (0132): „Tak, rozjaśnij spodnie i zostaw jaśniejszą koszulę”. Koszula w kolorach biblioteki (#4c686c, #62807f) zamiast ciemniejszych z karty (#3f5558, #354a4d); spodnie o jeden stopień jaśniejsze, w E3f.
- 25.12, dół fartucha (0132 E3f), użytkownik po filmie trzech wersji: „Przyjmuje łańcuszki i rząd punktów dla obydwu”. Łańcuszki z rzędem punktów we wszystkich ruchach, także w siadzie i kucaniu (propozycja orkiestratora, żeby tam zostawić stałą płachtę, odpada). Stała płachta zostaje daleko i na `low`. Przed wejściem Moriego do gry (E7): płachta w kucaniu ma leżeć na udzie bez rozdarcia, a rąbek ma być gładki; osobny PR i nowy film. „Poprawę możemy wrzucić jako glitch”: G-2105 (kucanie) i G-2106 (brzeg), jedna paczka. „Tak, scal łańcuszki, a skrawek dopisz do paczki”: mechanizm wchodzi z niespełnionym w zwrocie warunkiem „nie gorsze od stałej”, a skrawek spodni to G-2107 w tej samej paczce. Na tym samym mechanizmie powstaje potem próbny płaszcz.
- 24.12, cudzy strzał a trop Seki (G-2068), tryb nocny: wróg, który idzie tam, gdzie słyszał albo widział Seki, idzie dalej mimo strzału obcej strony. „Rozglądają się” z 23.12 dotyczy wrogów bez tropu. Użytkownik wie i może to zmienić.
- 24.12, osiłek Hebi (0125 4b2b2), tryb nocny: liczby osiłka bez zmian (90 PŻ, dzisiejsza przerwa między ciosami). Cios co 0,7 s bez gardy kosztuje medianę 26 PŻ, co 1 s 91 PŻ, z gardą 35. Gdy użytkownik uzna walkę za zbyt trudną, osiłek dostaje przerwę 0,45 s.

## Zgody na zmiany zachowania gry (użytkownik, 23.12, odpowiedzi na pytania)
1. **Złoty hash:** „Przyjęte zmiany i naprawy”. Hash wolno zmienić bez pytania, gdy wynika z zachowania przyjętego przez użytkownika albo z naprawy błędu z rejestru: ręcznie, po PRZYJĘTE niezależnego weryfikatora, z opisem przyczyny w commicie. Nowe pomysły na rozgrywkę nadal wracają do użytkownika. Zastępuje dopiski „Złoty hash tylko za osobną zgodą” (m.in. G-1390, G-1869, 0099 W8, 0106 E5c).
2. **Podział kodu H4 i H5:** „Tak, najpierw policja”. Małe PR-y bez zmiany zachowania (hash ten sam), policja, potem ruch uliczny, każdy z weryfikatorem. Rozmowa przed startem nie jest już potrzebna.
3. **Cudzy strzał (G-2024):** „Rozglądają się”: gangerzy, którzy tylko słyszą strzał policji albo innej frakcji, szukają źródła, a walczą dopiero, gdy zobaczą wroga.
4. **Drobne zmiany, przyjęte wszystkie cztery:** meble zatrzymują Seki (0099 W8, jeden pokój na PR); Ume i Nao bez hakowania przez wszczepy; stali bywalcy tylko z imienia; datek raz na występ, zapamiętany w zapisie (G-1067).
5. **Cieniowanie arkuszowe (ADR-0142, C4):** „Włącz po dobrej ocenie”: wchodzi do gry bez czekania na użytkownika, gdy niezależna ocena da co najmniej 7/10 w każdym punkcie. Film powstaje i tak, a stary wygląd zostaje pod przełącznikiem. Zastępuje warunek osobnej zgody po filmie.
6. **Pozostałe duże klasy (H2, H7, H11, H12, H13, H15):** „Tak, gdy przeszkadzają”: podział bez zmiany zachowania, gdy klasa blokuje zaplanowaną pracę (np. H7 przed 0099 W8, H11 przed modelami z generatora). Małe PR-y z weryfikacją.
7. **Pad (0107 E4f):** krzyżak: w skanerze wybór quickhacka, w aucie lewo i prawo to kierunkowskazy. Gdy kierunek jest zajęty w tym trybie, przesuwamy drugą czynność i mówimy o tym użytkownikowi.
8. **Nowe pomysły, przyjęte wszystkie cztery, w kolejce za rzeczami umówionymi:** „Poprzednio” na ekranie wczytania (0057), cicha trasa w GPS omijająca kamery i patrole, pokoje pamiętające ślady działań, uraza gangu w dzielnicy widoczna na ekranie (razem z 0141 E1). Przed budową każdy dostaje krótki projekt z warunkami przyjęcia.
9. **Kapsuła na Jezuickiej (0063, 0099):** „Tak, kapsuła na Jezuickiej jako mieszkanie Seki”. Pokój na wynajem staje się jej domem, budowa po klinice i Neon Koi. Projekt: `docs/plany/pomysly-23-12/kapsula.md`. „Tak, zgadzam się na wszystkie cztery”: dom daje Kaito za darmo po pierwszej wypłacie; sen od 6 godzin leczy do pełna; sen przesuwa zegar i robi autozapis; cudze rzeczy znikają po pierwszej nocy. Zastępuje „bez wpływu na fabułę” z ADR-0063 (etap 3).
10. **Generator postaci (0132) ma stałe miejsce:** „Tak, oddaj generatorowi stałe miejsce i zacznij od Moriego”. Jedno z trzech miejsc na ciężkie prace należy do generatora, aż Mori i Seki będą w grze; kolejność E3, E3b, E3c, E3d, E4, E6, E7, E8s. Pozostałe dwa miejsca dzielą „Pełna moc”, KTX2, refaktor, ADR-y i glitche. Pierwsza partia katalogu modyfikacji powstaje w tym samym narzędziu.

## Próba 3D Builds przy partii K1 (użytkownik, 24.12)
„Tak zróbmy” na propozycję: przy partii K1 katalogu modyfikacji (ADR-0132 E9) ten sam łokieć protezy (`lokiec-krazkowy` z katalogu) powstaje w Blenderze i w 3D Builds. Porównanie z tych samych wymiarów karty: wygląd w rendererze gry, liczba trójkątów po odchudzeniu, czas pracy razem z przeróbką do GLB (tekstura, podpięcie do kości). Gdy 3D Builds nie wygra wyraźnie, zostajemy przy samym Blenderze. Postacie, ubrania, budynki i pokoje zostają w Blenderze bez próby. Broni w 3D Builds nie robimy (zasady narzędzia).

Wynik próby (28.12, `lokiec-krazkowy`, poziom seryjny, ciało ganger): dwie ślepe oceny są sprzeczne, po jednej za każdą wersją (3D Builds 8/5/5,5 i 7,5/8/7,5; Blender 5,5/7,5/7 i 6/6,5/6 za czytelność, staw i wykończenie). Czas budowy ten sam, ok. 7 min. Wersja z 3D Builds: 532 trójkąty (limit 550), ale siatkę do gry trzeba było zrobić od nowa skryptem (bryła CAD ma 6924 trójkąty, bez ról i kości), a przy osi zgięcia z gry bęben wchodzi w policzki do 5,6 mm. Wersja z Blendera: 744 trójkąty, bez przecięć do 104,5°. 3D Builds nie wygrał wyraźnie, więc zgodnie z regułą z 24.12 zostajemy przy samym Blenderze. Z wersji 3D Builds bierzemy jasnoszary policzek, bo czarny staw ginie na ciemnym ubraniu z 3 i 10 m.

## Szybsze etapy: pięć zmian (użytkownik, 26.12)
Pytanie: „Pomyślmy co sprawia, że poszczególne etapy zajmują tyle czasu i czy da się to zoptymalizować”. Pomiar 13 godzin: oba miejsca kolejki `seki-heavy` zajęte przez 97% czasu, z tego mutacje 51%, zdjęcia z gry 25%; agenci myślą i piszą przez 3–16% czasu; 7,5% z 2150 mutacji pokazało lukę w testach. Odpowiedź: „Tak, wprowadź wszystkie pięć zmian, zacznij od lampionów”.
1. Zmiana, którą widać: najpierw obraz i jego ocena obok wizji, testy progów, mutacje i bramki raz, po przyjęciu obrazu.
2. Mutacje na maszynach GitHuba (`pnpm mutate … --ci`), a nie na maszynie sesji.
3. Mutacja kończy się na pierwszym padającym teście, a w kolejnej rundzie rusza tylko to, co się zmieniło (`--po`).
4. Najwyżej dwie ciężkie prace naraz i dwie lekkie (dotąd do czterech ciężkich). Generator postaci zachowuje jedno z ciężkich miejsc.
5. Mniejsze porcje: jedna widoczna cecha na zlecenie i PR.
6. (ten sam dzień, „Tak, zrób wszystkie trzy, zacznij od zdjęć na GitHubie”, na pytanie o własne środowisko do szybkiego podglądu) Kolejno: zdjęcia z gry na maszynach GitHuba (`pnpm zdjecia --ci`); sandbox miasta (kawałek ulicy bez menu, przechodniów i symulacji, stale włączony, ten sam kod rysowania, zgodność z grą pilnowana testem, ostateczna ocena zawsze z pełnej gry), przed światłem neonów, mokrą ulicą i ścianami; arena mechanik (plac z przeciwnikami, osłoną, schodami i autem, gotowe sytuacje, także pod linkiem na telefon), przed paczką nóg.

Farba, ręce i fartuch, zaczęte wcześniej, kończą się po staremu. Miarą jest czas rundy autora: przed zmianą 4,5–5,5 godziny, cel 2,5–3.

**Farba P1d-1, jedna dodatkowa runda (użytkownik, 26.12):** „Tak dodatkowa runda farby”, po ostatniej niezależnej ocenie (zgodność z wizją 7, dzień 6,5) i trzech rundach naprawczych. Zakres zamknięty: rdzawe i zielonkawe łaty na ścianach (Kowalska, dom nad Setką Krotexu), ramy okien, gładkie dachy i dalekie domy, zbyt różowy cień panoramy, tło tablicy Setki w dzień oraz brakujące testy. Farba nie wchodzi do gry przed tą rundą. Jeśli ocena po niej nie da 7 na 10 w każdym punkcie, rozstrzyga użytkownik, a nie kolejna runda.

**Ręce, jedna poprawka po filmie (użytkownik, 26.12):** „Tak, puść poprawkę rąk na bieg i chód rannych”. Zakres zamknięty: zwykły bieg 3,5 m/s i chód rannych, reszta paczki rąk zostaje jak na filmie.

**Tułów w chodzie i biegu z klipów (użytkownik, 26.12):** „W zasadzie wszystkie nasze animacje powinny już to ogarnąć (pochylenie podczas biegu i ogólną pracę tułowia)”. Zmienia to punkt 4 ADR-0090 („górna część ciała zostaje proceduralna”) dla wolnych rąk i tułowia w chodzie i biegu; celowanie zostaje bez zmian. Osobny etap po paczce rąk (G-2110), najpierw film.

**Ręce, scalenie (użytkownik, 26.12):** „Tak, scal poprawkę rąk, gdy testy będą zielone”, po obejrzeniu filmu z trzeciej rundy (bieg z dłońmi przy pasie, chód rannych). Dotyczy wersji przyjętej przez niezależną kontrolę. Tułów z klipów (G-2110) jest następną paczką.

**Lampiony i fartuch Moriego (użytkownik, 26.12):** „Zgadzam się dla obydwu”, na pytanie o scalenie po zielonym CI. Lampiony nad deptakiem (0143 P3b-3) wchodzą za `?look=elewacje`. Fartuch na łańcuszkach (0132 E3f część 3) wchodzi z małym rożkiem przy pasku w kucaniu (4,6–4,9 cm nad pasem), który zostaje w rejestrze jako drobna usterka.

**Farba, decyzja odłożona do całej pełnej mocy (użytkownik, 26.12):** „Narazie nie jestem zadowolony z efektu plam farby, bo wygląd szczerze mówiąc pogarsza dla mnie miasto. Ale decyzję podejmiemy jak już będzie cała pełna moc”. Do tego czasu farba nie staje się domyślna i ma własny przełącznik. Kolejne etapy (światło, mokra ulica, ściany) mają działać i wyglądać dobrze także bez niej, a użytkownik dostaje ich zdjęcia z farbą i bez. Decyzja: farba w całości, słabsza albo wcale. Zgoda na scalenie po kontroli kodu: „Tak, scal farbę jako wyłączoną opcję”, czyli poza `?look=full`, pod `?look=full,farba`.

**Ręce naturalnie, ubranie ustępuje (propozycja użytkownika, 27.12):** odstęp rąk ma być „dopasowany do postaci / modelu”; „zamiast próbować oddalić ręce od linii ciała” zachować „naturalne ich położenie, a jeśli w drogę wchodzi materiał to po prostu go uginać”, jako „próba wyjścia z pętli zmian szkieletu w nieskończoność”. Wykonanie: próba razem z tułowiem (G-2110) na Seki, Hanie i Kurosawie: tułów i ręce z jednego klipu, jedna stała poprawka na model, ubranie wgniatane kapsułami przedramienia i dłoni, twarde zostaje tylko ciało. Film w trzech kolumnach (dziś, klip, klip z uginanym ubraniem), potem decyzja użytkownika. Paczka rąk G-2104 wchodzi zgodnie z wcześniejszą zgodą jako stan przejściowy; kolejnych poprawek kąta rąk nie zaczynamy do czasu tej próby.

**Radiowóz objeżdża wrak, wąski zakres (użytkownik, 27.12):** „Tak, zrób tę węższą próbę objazdu wraku”. Objazd (G-1802) tylko tam, gdzie nikt nie jeździ z przeciwka, i tylko gdy lewy pas jest wolny aż do powrotu na swój. Na ulicach dwukierunkowych radiowóz czeka za wrakiem jak dotąd.

**Tułów i ręce z klipu, cała obsada (użytkownik, 27.12):** „Tak, wprowadź tułów z ustępującym ubraniem dla całej obsady”, po filmie z trzema kolumnami (dziś, klip, klip z ustępującym ubraniem). Zmienia ADR-0090 pkt 4: w chodzie i biegu górna część ciała idzie z klipu, twarde jest tylko ciało, a materiał ustępuje pod ręką. Celowanie, broń, niesienie, osłona, ranni i kucanie zostają. Scalenie po obejrzeniu w grze, testach i niezależnej kontroli.

**Tułów po filmie obsady (użytkownik, 27.12):** „Ruch jest w porządku, scal tułów po poprawkach ubrań”, po filmie pierwszej wersji (dziś obok stanu po zmianie). Ruch tułowia i rąk w chodzie i biegu jest przyjęty; do poprawy zostają ubrania (plecak dzieci, rąbek spódnicy Hany). Scalenie po przyjęciu ubrań w ocenie, kontroli kodu i zielonym CI, bez ponownego pytania.

**Tułów, ostatnia wąska runda ubrań (użytkownik, 27.12):** „Tak, zrób tę wąską rundę i scal tułów”, po trzeciej ocenie obrazu, którą zatrzymały dwa przebicia: skóra uda Kurosawy w biegu z przodu i białe punkty na spódnicy przechodzącej w chodzie od tyłu. Runda poprawia tylko te dwa miejsca, ruch zostaje. Scalenie po czystej ocenie wszystkich ujęć, kontroli kodu i zielonych testach.

**Tułów po poprawce spódnic (użytkownik, 28.12):** „Tułów: scalamy po małej poprawce spódnic”, po czwartej ocenie obrazu, którą zatrzymała krótka spódnica z pliku wychodząca przez długą spódnicę Sachiko i Ume. Pod długą spódnicą nie rysujemy tego, co leży w całości pod nią. Ruch bez zmian; scalenie po czystej ocenie obrazu, kontroli kodu i zielonym CI.

**Ściany domów 2077 (użytkownik, 28.12):** „Ściany do wąskiej poprawki tak jak pisałeś - w centrum mniej zniszczeń i dodatkowe cybernetyczne/elektroniczne wstawki, obecne uszkodzenia w innych rejonach/mniej zadbanych dzielnicach. Tekstury na ścianach/wzorki bardziej wypukłe?”. Stan ściany zależy od dzielnicy i domu: Krakowskie zadbane (sieć w wypukłych polach między oknami, wstawki elektroniczne w limicie 2% światła ściany), ubytki do cegły, spękania i wilgoć w dzielnicach mniej zadbanych, zabytki bez zniszczeń. Najpierw centrum, potem reszta, obie części za `?look=elewacje` (ADR-0143 P3a-3). Chwilę później: „A może i te uszkodzenia dobrze wyglądają?”, więc centrum powstaje w dwóch wariantach, zadbanym i z połową ubytków, a wybór zapadnie na obrazie.

**Ruch ciała dorosłych postaci (użytkownik, 28.12):** po filmie: „Niech wróci jak zwolni się slot”. Etap E3d ADR-0132 kończymy z wielkością ruchu jak na filmie.

**Plecaki z generatora (użytkownik, 27.12):** „Zostaw słabszy zamach Ume, co do plecaków to trzeba będzie po prostu zrobić lepszy model generatorem”. Doraźna poprawka plecaka w G-2110 zostaje bez dalszych rund; nowy model `plecak-szkolny` powstaje w pierwszej partii katalogu (ADR-0132 K1, razem ze `stelaz-plecowy`) i zastępuje dodatek `bag` (G-2149).

**Światło neonów na bruku i w mgle (użytkownik, 27.12):** „domknąć światło na bruku w obecnej wersji i scalić je za ?look=full, a braki poprawić razem z mokrą ulicą”, po trzech ocenach obrazu (ostatnia: bruk 6, zgodność z wizją 6, pozostałe 7–9). Etap P1d-2b wchodzi po testach i niezależnej kontroli kodu, bez kolejnej rundy obrazu. Etap P1c (mokra ulica) przejmuje braki: róż witryn OBRĄCZKI na bruku, szare plamy, najsłabszy róż przy drzwiach KOI, oliwkowy ton przed RAMEN, za jasny dół kadru kliniki, piaskowa mgła na telefonie.

**Kolejność ciężkich prac (użytkownik, 27.12):** „Tak, przesuń mokrą ulicę przed ciało Moriego”. Kolejka ciężkich miejsc: tułów z ustępującym ubraniem dla całej obsady, mokra ulica (ADR-0143 P1c, z brakami światła z P1d-2b), potem ciało Moriego (ADR-0132 E4). Powód: mokra ulica daje miastu więcej z wizji niż etap generatora, a Mori wchodzi do gry i tak dopiero w E7.

**Ściany przed światłem na postaciach (użytkownik, 27.12):** „Tak, zacznij od ścian, światło na postaciach potem”. Po tułowiu w wolne ciężkie miejsce wchodzą ściany pełnej mocy w trzech porcjach (P3a-3: ubytki, wilgoć, stiuk i sieć; ściany nadbudów; zdobienia), a światło neonów na postaciach (P1d-2, porcja c, wyłączone domyślnie, najpierw arkusz z Seki) po nich. Ściany mają dobrze wyglądać bez plam farby.

**Płaszcz próbny, zamknięcie (użytkownik, 27.12):** „Tak, zrób tę jedną wąską rundę płaszcza i zamknij”. Runda obejmuje szarą plamę na połach, obrys rękawów, szew z tyłu przy pasie i róg materiału w kucaniu; poły sztywniejsze od wzoru w szybkim zwrocie i równe fałdy zostają. Płaszcz zostaje w generatorze jako narzędzie i wejdzie do gry dopiero z gotowymi postaciami.

**Karp i patronka przed oceną wzorcowego fragmentu (użytkownik, 28.12):** „Tak”, na propozycję, by karpia nad Neon Koi i patronkę na klinice (ADR-0143 P4) zrobić zaraz po ścianach i zdobieniach (P3a-3), przed oceną fragmentu klinika – Neon Koi, oraz dodać do tego etapu akwarium z neonowymi karpiami w całej witrynie Neon Koi (jest w kodzie wizji, a planu nie było). Najpierw szkice dla użytkownika. Włączenie nowego wyglądu na stałe przesuwa się o ten jeden etap.

**Plecak z generatora wchodzi do gry (użytkownik, 28.12):** „Plecak bardzo dobry, wpinamy”, po arkuszach i filmie wersji 2 (worek ściągany sznurkiem, klapa i kieszenie z plecionką). Wchodzi zaraz po tułowiu (G-2110) w miejsce dodatku `bag`, z propozycją z tego samego pytania: Nao grafitowy, koniak jako piąty kolor mieszkańców. Mori na razie bez plecaka. Przy wpięciu do poprawy: jasny wierzch klapy od przodu w ciemnych kolorach i jasna nitka na lewej kieszeni (G-2149).

**Karp nad Neon Koi (użytkownik, 28.12):** „Ryba neon koi: wariant A, a z niego co jakiś czas "wypływa" w stronę deptaku hologramowa ryba”, po trzech szkicach w scenie gry. Wariant A to rzeźba z blachy i neonu; hologram odrywa się od niej, płynie nad deptak i rozprasza się (ADR-0143 P4). Patronka i akwarium czekają na osobną odpowiedź.

**Przelot karpia przyjęty (użytkownik, 29.12):** „Tak, scalamy karpia po tych poprawkach”, po filmach z deptaka i z dachu kliniki (ocena obrazu 8/8/8/7/8). Poprawki przed scaleniem: blada głowa przy zwrocie, wyraźniejsze linie na ciele, domknięty koniec pyska rzeźby.

**Ręka leżącego po ogłuszeniu (użytkownik, 29.12):** „Tak unieś rękę”, na propozycję, by unieść rękę tylko w leżeniu po ogłuszeniu i na początku wstawania, tak żeby dłoń nie wchodziła w ziemię (G-2193). Chód, bieg i walka bez zmian; film przed scaleniem. Zgoda nie obejmuje innych póz rąk (G-2054, G-2055, G-2174, G-2179).

**Zdobienia i limit siatki (użytkownik, 29.12):** „3. Zdobienia: zwiększyć limit siatki, aby przeszły”. Pola sieci, kartusz z koziołkiem i sztuki detalu wchodzą w porcji p3a3-c, kartusz nie idzie do P4, istniejących frontów nie odchudza się przed nią (G-2222). Limit 14 frontów w `facade2077.test.ts` podnosi autor porcji po pomiarze: zmierzona wartość plus najwyżej 5 %, bez pytania do 45 000 wierzchołków (dziś 36 000), 22 500 trójkątów (18 000), 3200 w wersji telefonu i na dom (2500). Limit miasta 2,5 mln wierzchołków i 2 % światła na froncie bez zmian.

**Ręka ogłuszonego po filmie i dłoń zabitego (użytkownik, 29.12):** „Tak” na pytanie, czy scalić rękę ogłuszonego (#2190) po zielonej kontroli i testach oraz czy tak samo unieść dłoń zabitego, który osuwa się jak ogłuszony (do 8,8 cm w ziemi). Druga część osobną zmianą. Pozostałe śmierci i prawa dłoń przy zwykłym wstawaniu (do 4,5 cm) bez zgody na zmianę (G-2193).

**Dłonie zabitego w chwycie (użytkownik, 29.12):** „Tak” na pytanie, czy poprawić je tak samo, razem z dłonią zabitego osuwającego się jak ogłuszony (dziś w upadku do 33 cm w ziemi). Sam chwyt i cios bez zmian (G-2193).

**Plan po pomiarze pełnej mocy na telefonie (użytkownik, 29.12):** „Zgoda, dobry plan”. Rynek z `look=full`: 46,4 ms na klatkę, cel 33. Najpierw kreska malowana taniej z tym samym obrazem, trzecia klatka w locie tylko tam, gdzie pomaga, i pomiar części wyglądu; ta praca idzie przed ścianami nadbudów. Mniej pikseli z wyostrzaniem zmienia obraz, więc wraca do użytkownika ze zdjęciami. Do tego czasu nowy wygląd nie wchodzi domyślnie (ADR-0079, siódmy pomiar).

**Pełny ruch kości z animacji (użytkownik, 29.12):** propozycja użytkownika: najpierw dopracować szkielet, żeby animacje Mixamo miały pełnię potencjału. „Tak” na pomiar i próbę na Seki razem z płaską dłonią przy wstawaniu. Kolejność: (1) pomiar każdej animacji kość po kości względem oryginału, zostaje jako stały test; (2) próba za przełącznikiem, domyślnie wyłączona: dłonie, obojczyki, kręgosłup i stopy w chodzie, biegu, ciosie, przewrocie i wstawaniu, film oryginał | dziś | nowe; (3) reszta obsady dopiero, gdy film spodoba się użytkownikowi. Inne poprawki pojedynczych ruchów rąk czekają na wynik, poza dłońmi zabitych. Pomiar i przyczyna: G-2252.

**Nowy Mori w grze (użytkownik, 29.12):** „Tak” na pytanie, czy scalić go po kontroli i zielonych testach, po filmie rozmowy i arkuszu „wzór, dziś, nowy”. Cztery testy rąk mają tymczasowy wyjątek tylko dla Moriego (łokieć pliku zgięty w spoczynku o 26°, G-2254); poprawka w osobnej zmianie po próbie pełnego ruchu na Seki.

**Dłonie zabitych po filmie (użytkownik, 29.12):** „Tak możesz scalić dłonie”, po filmie „przed, po” (#2196), po niezależnej kontroli. Użytkownik spodziewa się, że ostateczną wersję da pełny ruch kości (G-2252): po jego wdrożeniu na całej obsadzie sprawdza się, czy reguła dłoni nad ziemią jest jeszcze potrzebna.

**Pełny ruch i lżejsza kreska (użytkownik, 29.12):** „Tak, zgoda na obydwa: pełny ruch z poprawkami i lżejsza kreska”. Ruch (G-2252): najpierw trzy poprawki z filmu (łokieć i biodra przy wstawaniu po ogłuszeniu, poślizg dłoni po powaleniu, wyjście z przewrotu), potem włączenie u Seki po testach i kontroli, potem reszta postaci z filmem przed scaleniem. Kreska: odczyt bufora geometrii z podanym poziomem (`textureLod`), zmienia 0,7–1,8 % pikseli, osobna zmiana po #2198.

**Piąty wyjątek dla dłoni Moriego (użytkownik, 29.12):** „Tak” na pytanie, czy dodać piąty tymczasowy wyjątek w teście dłoni (`dead-hands`, z #2196), tylko dla Moriego, i scalić go po zielonych testach. Zabity po obezwładnieniu: dłoń 4,8 cm nad ziemią, w chwycie 3,2 cm w ziemi. W grze nieosiągalne, bo osoby ze sklepem lub rozmową nie da się obezwładnić. Wszystkie pięć wyjątków schodzi z poprawką łokcia po pełnym ruchu (G-2254).

**Patronka na klinice (użytkownik, 28.12):** „Patronka - do przerobienia na mniej bajkową (bardziej jak postać z gry) i z modyfikacjami w ciele”, po pierwszych szkicach (płaskorzeźba i hologram). Nowe szkice bierze się z postaci i modyfikacji generatora (ADR-0132, katalog K1), w proporcjach i kresce postaci gry; budowa po wyborze użytkownika.

**Akwarium i szyld Neon Koi (użytkownik, 28.12):** „Akwarium jaśniejsze, oraz trzeba podnieść szyld "Neon Koi" i najlepiej dopasować go wizualnie”, po szkicu akwarium. Akwarium w trzech oknach wchodzi do budowy, jaśniejsze niż na szkicu i z turkusowym odbiciem na mokrym bruku. Szyld ma wisieć nad oknami, żeby nie zasłaniał akwarium, i pasować do karpia z blachy i neonu (ADR-0143 P4).

**Ruch rąk w kurtce Hebi (użytkownik, 28.12):** „2. Scalamy”, po filmie „dziś | po zmianie” (Seki i gangster, chód i bieg). Ręce w kurtce z szafy idą z klipu, trochę dalej od ciała niż bez niej; tułów (#2162, G-2110) scala się po zielonych testach.

**Ściany w centrum (użytkownik, 28.12):** „Ściany wariant 2 z wąską poprawką z Twoimi uwagami”, po arkuszu dwóch wariantów. Wariant 2 to ślady wieku (stan ok. 0,5). Poprawka przed scaleniem: pociągnięcia pędzla bez „sopli”, cegła w dzień ceglasta zamiast różowej, pas wzoru na Plastrze gaśnie równo, po 2-3 wyraźne miejsca do cegły na klinice, Plastrze i Ramen.

**Patronka i szyld Neon Koi (użytkownik, 28.12):** „Patronka 3 mural; szyld Neon Koi fala”, po arkuszach trzech wersji patronki i dwóch szyldu. Patronka „Bronka od szwów” to mural na klinice ze świecącą soczewką, igłą, nicią i szwami. Szyld to wersja B: różowe litery na falującym grzbiecie z łusek, karp na końcu.

**Tempo i tokeny (użytkownik, 28.12):** „Tak”, na siedem punktów po pomiarze pracy z 25–28.12 (337 agentów, 83 przebiegi, 65 PR-ów z kodem). Zmierzone: 148 z 246 mln tokenów zapisanych do pamięci podręcznej to ponowne zapisy po przerwach dłuższych niż 5 min, 48% czasu agentów to czekanie, 37% tokenów to rundy od drugiej w górę. Punkty: (1) godzinna pamięć podręczna w definicjach agentów; (2) uwagi do samego tekstu nie uruchamiają rundy, poprawia je orkiestrator, a opisy PR są krótsze; (3) narzędzie samo psuje zmienione linie i szuka miejsc bez testu przed kontrolą; (4) testy w CI równolegle z kontrolą; (5) zmiana agenta przy ok. 300 tys. tokenów kontekstu; (6) serie zdjęć tylko na GitHubie; (7) czasy testów odświeżają się same. Po dobie ten sam pomiar; piąty, lekki agent dopiero jako osobna propozycja, gdy maszyna się odciąży.

**Publikacja gry online (użytkownik, 29.12):** „Co do publikacji Narazie zostajemy z render i czekamy na nowy miesiąc”, na pytanie o GitHub Pages pod nowym adresem. Pages zostaje wyłączone. Do stycznia adres Render pokazuje wersję z 29.12, 05:46, bo skończyły się minuty budowania (500 w miesiącu). Zmierzone: 162 scalenia w siedem dni po ok. pół minuty każde, w tym 61 bez zmiany gry. Na pytanie, czy Render ma pomijać budowanie po zmianach samej dokumentacji, testów i narzędzi: „Tak, tak ustaw” (#2206).

**Nowy wygląd i strój Seki (użytkownik, 29.12):** „Przesyłam Ci nowe grafiki referencyjne jak zmienimy wygląd i strój Seki”, dwa arkusze widoków (postać i głowa) po arkuszach `orto` z modeli „Blisko dziś” i „Ostatni kurs”. Opis i pomiar: `docs/plany/seki-wzor-29-12.md`. Zastępuje twarz „Blisko dziś” i dwa porty; etap E8s buduje według niego, na ciele z generatora. Także 29.12, o kamerze bez perspektywy: „Jeśli kamera ortograficzna to nowość w naszym generatorze to możesz ją od razu dodać” (#2207). Na pytanie, czy wszczepy z drugiego arkusza od początku gry, czy stopniowo u Moriego: „Drugi od początku, to modyfikacje po wypadku na samym starcie”.

**Nazwy prac (użytkownik, 29.12):** „ustawiaj nazwy workflow tak, abym wiedział nad czym pracują”. Nazwa i opis każdego uruchomienia mówią, co powstaje i na jakim kroku, zamiast nazwy szablonu.

**Zdobienia kliniki, czwarta runda (użytkownik, 29.12):** „Tak, zrób czwartą rundę”, po trzech nieprzyjętych ocenach obrazu (pola sieci 7, detal 6, zgodność 6, kartusz 5,5). Zakres wąski: portal z kartuszem, łukami, kolumnami i drzwiami oraz ażurowa koronka na dachu; limit siatki bez zmian.

**Pomiar po dobie nowego trybu (29.12):** ważone tokeny na godzinę pracy agenta 1,64 → 1,12 mln, ponownie zapisywane wejście 65 % → 0 %, prace powyżej 300 tys. tokenów 62 % → 8 % zużycia, druga i dalsza runda 37 % → 21 %, na scalony PR z kodem ok. 8,0 → 3,7 mln (część tych PR-ów zaczęła się 28.12, więc zysk jest zawyżony). Czekanie 73 % → 66 % czasu. Kolejka ciężkich poleceń wzrosła z 21,5 do 34 h na dobę, więc piąty agent tylko by ją wydłużył.

**Portal kliniki (użytkownik, 30.12):** „Same okna w drzwiach muszą mieć głębię spasowaną z sąsiednimi oknami, wykonaj znalezione poprawki i wtedy możemy scalać”, po czwartej ocenie (pola sieci 7,5, detal 7, zgodność 6,5, kartusz 6). Zgoda na scalenie zdobień (ADR-0143 P3a-3 c) po poprawkach, kontroli i zielonych testach; sterczyny i arkady koronki później.

**Nowa Seki, czwarta runda (użytkownik, 30.12):** „Seki zgodnie z Twoimi uwagami, z wyjątkiem wszczepów - niech zostaną jak są”, po arkuszu wzór, dziś, nowa i trzeciej ocenie (sylwetka 8, twarz 7, włosy 6, strój 8). Czwarta runda obejmuje włosy, twarz, kark i szczegóły stroju. Wszczepy zachowują kształt, miejsce, kolor i wielkość i nie podlegają ocenie. Do gry model wchodzi po osobnej zgodzie na nowy arkusz.

**Limit wierzchołków miasta: 3 mln (użytkownik, 30.12):** „Co powiesz na 3mln na miasto przy naszych ambicjach?”, po informacji, że miasto z fasadami 2077 ma 2 502 381 wierzchołków (G-2280). Limit całego miasta w pamięci rośnie z 2,5 do 3 mln (ADR-0079). Test liczy odtąd także miasto z fasadami. Limity obrazu z jednego miejsca (wywołania rysowania, siatki, trójkąty na telefonie) i 2 % światła na front bez zmian.

**Tablica: kolumna „Weryfikacja” (użytkownik, 31.12):** „Tak, wprowadź obie grupy i popraw W toku oraz ADR-y”. W „Weryfikacji” są PR-y w trakcie niezależnej kontroli i rzeczy do obejrzenia przez użytkownika (z linkiem i jednym zdaniem, na co patrzeć; karta znika po odpowiedzi, uwagi idą do rejestru). „W toku” pokazuje tylko prace, które naprawdę trwają, glitche naprawione częściowo wracają do „Do zrobienia” z etykietą. ADR-y i ich etapy liczy skrypt z dokumentów.

**Nowa Seki, piąta runda (użytkownik, 30.12):** „Tak zgadzam się na piątą rundę Seki”. Wąska: włosy z przodu, usta, brzeg koszulki, ochraniacze kolan i punkt na kurtce Hebi. Wszczepy dalej bez zmian. Po rundzie arkusz do użytkownika.

**Wzory ścian w plikach (użytkownik, 30.12):** „Tak, zapisz wzory ścian w plikach i działaj dalej”. Farba i zużycie ścian przestają powstawać z szumu na starcie gry, a gra wczytuje gotowe obrazy, jak przy muralu (G-2282). Wygląd bez zmian.
