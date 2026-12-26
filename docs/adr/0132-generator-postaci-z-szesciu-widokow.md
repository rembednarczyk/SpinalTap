# ADR-0132: Generator postaci i NPC z sześciu widoków w Blenderze

Status: Przyjęty (19.12), przepisany 22.12 po próbach zleconych przez użytkownika. E1 (#1879) i E2 (#1883) w main, w grze nie ma jeszcze postaci z generatora. Dłuższa historia prototypu, E1 i E2 jest w gicie (wersja `4556db07`). Właściciele: Infra / Build (`tools/blender/characters/`, umiejętność `generator-postaci`), Rendering / NPR (`packages/engine/src/renderer`), Architekt (manifest obsady). Dotyczy ADR-0076 (obsada, manifest, limit pamięci), ADR-0086 (ubrania), ADR-0075 §4 i ADR-0118 (ragdoll), ADR-0098 (Blender bez okna, te same bajty), ADR-0063 (licencje), ADR-0041 (tłum, tylko styk). Bez zmian w zapisie i złotym hashu.

## Cel
**Generator ma dać Lublinowi 2077 dorosłych, starych i młodych ludzi, których gracz rozpozna po twarzy, sylwetce i modyfikacji ciała, a każda następna postać ma być tańsza od poprzedniej.** Dziś gra takich ludzi nie ma: 34 wpisy obsady stoją na 6 plikach VRoid, w siatkach są dwie twarze (różnice w obrębie płci średnio 0,6–3,2 mm), a pięć z siedmiu plików to ta sama kamizelka szkolna (pomiar plików i `manifest.json`, 22.12).

| Cel | Miara | Źródło liczby |
|---|---|---|
| dla kogo | gracz w rozmowie (ok. 1,6 m) i na ulicy (3, 10 i 25 m) | kamera gry, 80° w poziomie; 1,6 m to założenie próby |
| ile postaci | najpierw 8 nazwanych: Mori, Kaito, Ume, Ren, Oyaji, Kurosawa, Genzō, Nao; dalsi z biblioteki 7 głów, 6 ciał, 8 krojów | 8 pierwszych: słowa dialogów, wątek główny, miejsce; biblioteka: ocena z tabeli obsady, bez próby |
| rozpoznanie | niezależny agent przypisuje 8 portretów do ról 8/8, a 8 czarnych sylwetek co najmniej 6/8; potem to samo ogląda użytkownik | propozycja bez pomiaru |
| wiek i rola | ktoś bez podpisu podaje wiek w granicach ±10 lat od karty i trafia zawód albo zajęcie | propozycja bez pomiaru |
| modyfikacja | widoczna w rozmowie, a u poziomów 1–3 także z 10 m | życzenie użytkownika 22.12; odległość to propozycja |
| koszt jednej postaci | do 20 000 trójkątów, 1,6 MiB, 5,3 MiB w GPU; od trzeciej postaci jeden PR rozmiaru S i żadnych zmian w kodzie narzędzia | „Wartości” niżej; rozmiar PR-a: propozycja bez pomiaru |

**Procent zgodności sześciu widoków jest narzędziem pomocniczym.** Porównuje model z rysunkiem tego samego agenta, więc 100% znaczy tylko „zbudował to, co narysował”. Przód i tył, lewy i prawy, góra i dół to te same sylwetki w lustrze, czyli trzy pomiary zamiast sześciu. Twarzy i wklęsłości sylwetka nie widzi: głowa bez oczu i brwi ma 100% IoU, a głowa spłaszczona o 40% ma 100% z przodu i 88,3% dopiero w skosie 35° (pomiar 22.12). Zostaje tam, gdzie działa: proporcje ciała, długości kończyn, obrys ubrania i wykrycie, że poprawka ruszyła coś poza swoją częścią.

## Decyzje użytkownika
**19.12, polecenie:** „Nowe zadanie: stworzenie generatora postaci i npców w grze. Opiera się na skillu. Tworzy 6 widoków postaci i nakłada je na viewport. Chcesz, żeby tworzyło jeden obraz na każdy widok, czyli 6 obrazów rozmieszczonych na sześcianie wokół modelowanego obiektu w blenderze. Procentowo porównujesz dopasowanie każdego widoku. Ma całą listę części ciała. Dla ułatwienia twojej pracy zgodnie z listą tworzy każdą część ciała oddzielnie jako pustą formę bez koloru, a na końcu składa całość i riguje, daje fizykę elementom - najlepiej w sposób deterministyczny.”

**19.12, odpowiedzi:**
1. Skąd obrazy referencyjne: „Czerpiesz inspiracje z internetu, przełączniki stylu stwórz na cyberpunk i wampiry”.
2. Poza T czy A: „Co jest dla Ciebie lepsze, żeby później dodać to do gry”.
3. Próg 90% IoU w każdym widoku: „Tak”.
4. Tylko tło czy też postacie nazwane: „Tło i postacie nazwane”.
5. Kolor: „Rzutowany z obrazów wzmacnia paletę ról”.
6. Fizyka z ragdollem: „Tak”.
7. Pierwsza postać: „Zaczynamy od Moriego”.
8. Przełącznik stylu w grze: „Styl tylko w generatorze”.
9. Wampiry w świecie gry: „wampiry to wygląd”.

- **19.12, elementy K1–K7:** „Tak, dopisz etapy do ADR i przekaż agentowi E2”.
- **22.12, przegląd ADR-ów:** „Zgadzam się że wszystkimi rekomendacjami z przeglądów adr.” Dla generatora znaczy to: Mori pierwszy skróconą drogą, jeden styl, włosy i dłonie z szablonu, ocena użytkownika na zrzutach z gry zamiast progu 90%, wampiry później, bezwładne ciała tylko przy potrąceniach.
- **22.12, kierunek stylu:** „Dla generatora: Styl ghost in The Shell, widoczne modyfikacje ciała, dorzucam kilka grafik”.
- **22.12, zamożność:** „Generator: zależnie od stopnia zamożności będą też mieszkańcy którzy mają lepiej wkomponowane wszczepy i modyfikacje - to pewnie połączymy z żywą grą i planem na ich cykl dnia etc”.
- **22.12, próba jednej protezy ręki w czterech poziomach zamożności:** „Zgoda”.
- **22.12, po pierwszych arkuszach:** „Super, modele idą w dobrą stronę i zgadzam się z uwagami, pracujemy dalej”. Uwagi: nowa głowa w stylu z grafik; zaokrąglona, podzielona dłoń; siłownik poza pachą; kable na łańcuchu `J_Sec_*`; łączenie materiałów do 5 jest warunkiem odbioru.
- **22.12, cieniowanie:** „Na daną chwilę nowy Mori w cieniowaniu arkuszowym to dobry kierunek, czekam na Seki”. Wskazuje kierunek; przyjęcie postaci i zmiana renderu całej gry czekają na osobną zgodę (pytanie 3).
- **22.12, Seki:** użytkownik zamówił próbę jej twarzy w trzech wariantach (w toku). Styl całej obsady jest otwarty do jej wyniku (pytanie 1). **Wynik (22.12):** „Tak, przyjmuję wszystkie trzy punkty, Seki w wariancie Pośrodku”: nowy styl dla całej obsady, porty na karku, osobny projekt dojrzalszego stroju. Źródło: `proby/gen22/seki/po/` na gałęzi `proby/generator-22-12`. **Zmiana (22.12, później):** użytkownik po ponownym obejrzeniu wybrał twarz „Blisko dziś” (wariant 1); styl reszty obsady bez zmian.
- **22.12, pytania 2, 4, 5 i 6:** „Zgadzam się na hash radiowozów i wszystkie cztery punkty generatora”. Własne pasma włosów Moriego, ciało z siatki CC0, tabela modyfikacji ósemki i E0 przed generatorem.
- **22.12, więcej modyfikacji:** „znacznie więcej modyfikacji - pojedyncze elementy jak i całe/częściowe protezy kończyn [...] urozmaici generowanie mieszkańców zgodnie ze stopniem zamożności”. Rozszerza E9; katalog i zestaw wspólnych części gotowe jako projekt (niżej, „Katalog modyfikacji i tłum”).
- **22.12, mieszkańcy:** „Zakładamy, że wszystkie modele mieszkańców nie będą uproszczone, tylko będą wychodziły z tego generatora”. Generator robi więc także cały tłum; zastępuje figury z ADR-0041 i cel etapu 6 z ADR-0076.
- **22.12, wdrożenie i parametry:** „Tak, wdrażaj próby do generatora w tej kolejności. Proponuję jeszcze dodać parametryzację oraz wielkość biustu oraz bioder (atrybuty płciowe)”. Kolejność: E0, E2b, głowa Moriego (E3, E3b), ciało z mechaniką i 5 materiałami (E4, E6, E7), Kaito (E8a), poziomy zamożności (E9).
- **22.12, ta wersja ADR-u:** „W ADR z generatorem postaci uwzględnij swoje obecne większe możliwości modelu, oraz dodaj dodatkowe rzeczy które pomogą Ci pracować. Daj mi znać co mogłem pominąć, czy coś dodać, czy coś zrobiłbyś lepiej. Napisz mi też jaki wg Ciebie jest cel tego generatora”.

## Katalog modyfikacji i tłum z generatora (projekt 22.12, wersja 2 po krytyce)
Pełny projekt: `proby/gen22/katalog/katalog.md` i `katalog.json` na gałęzi `proby/generator-22-12`. Nic z niego nie jest zbudowane; trójkąty, pamięć i czytelność to rachunki.
- **61 pozycji:** 40 elementów, 12 protez częściowych, 9 całych, każda w czterech poziomach (242 wykonania, 212 różnych brył). Osiem rodzajów części, jeden atlas, jeden materiał; poziom to dane, budowniczy nie zna jego numeru.
- **Osiem rodzin kończyn** rozpoznawalnych po bryle: Blok, Żebro, Resor, Imadło, Rewolwer, Powłoka, Cięgno, Harmonia. Sąsiednie poziomy 1–3 różni bryła, a nie tylko kolor. Mechanizm, który nic nie pcha, jest błędem.
- **Kto co nosi:** 21 zawodów, 9 powodów, 24–46% osób bez wszczepu zależnie od miejsca, 14–23% z dużą modyfikacją. Poziom wszczepu i poziom stroju są osobne; różnica zawsze ma powód.
- **Tłum:** 32/18/6 osób na kafel i zasięg 90/70/40 m (`high`/`medium`/`low`, z kodu; ADR-0041 podaje starsze liczby). Jedna wspólna siatka i tekstura kości, cztery wersje odległości L0–L3 tej samej osoby. Zakres obejmuje też 453 nieruchome figury i 44 sprzedawców.
- **Warunki dla tłumu:** pamięć tekstur (obsada ma 299 MiB przy limicie 300, który sami ustaliliśmy) i zapas trójkątów na `low`, ok. 41 tys. na wszystkie przebiegi. Pamięć: najpierw próba kompresji KTX2 (w rachunku ok. 75 MiB bez zmniejszania obrazu), komplet twarzy 512 px jest zapasem. Rozmiar paczki (biblioteka 27,5 MB w rachunku) na razie nie wstrzymuje prac (użytkownik, 23.12).
- **Kolejność:** T0 (próba 46 i 128 różnych osób w grze za `?tlum=proba`, wynik z telefonu użytkownika) i K1 (`noga-ploza`, `pokrywa-ciemienia`, `stelaz-plecowy`; mierzy, ile trwa partia). Potem K1b–K15 i T1–T7. E9 realizuje K0–K15.
- **Wynik T0 z telefonu użytkownika (23.12; tabela w ADR-0079 §3):** 46 osób 32,2 ms na klatkę (dzisiejszy tłum 31,1), procesor tłumu 0,60 ms przy progu 3: mieści się w 33,3 ms. 128 osób 37,7 ms, procesor 1,50 ms: ponad próg. Szacunek liniowy z dwóch punktów: ok. 60 osób. 12 wywołań zamiast najwyżej 10: do poprawy w T1. **T1 rusza z celem 46 osób w pobliżu**; 128 wraca po odchudzeniu miasta, liczby osób nie obniżamy bez zgody użytkownika. Osoby próby są zastępcze (dwa stroje), więc postacie z generatora trzeba zmierzyć ponownie.
- **Tryb nocny, rozstrzygnięcia:** dzieci w tłumie ulicznym poza tym zadaniem; przy braku mocy najpierw schodzi szczegół najbliższych i cień tłumu, a liczba ludzi na końcu i tylko po pytaniu do użytkownika; twarze 512 px na telefonie tylko, gdy kompresja nie wystarczy, i po obejrzeniu zrzutu rozmowy.

## Co obecny model robi sam, a co musi zmierzyć narzędzie
Wszystko z prób 22.12; skrypty i raporty leżą na gałęzi `proby/generator-22-12` (katalog `proby/gen22/`, bez scalania do main), arkusze obrazów tylko w scratchpadzie sesji. **Test oka:** 14 arkuszy tej samej postaci, 10 z jedną wsadzoną wadą i 4 czyste, po jednym sędzim na wariant. Wady wstawił i ocenił ten sam model.

| Metoda | trafienia (z 10) | przeoczenia | fałszywe alarmy (z 4 czystych) |
|---|---|---|---|
| agent ze wzorcem obok | 10 | 0 | 0 |
| agent bez wzorca | 10 | 0 | 0 |
| próg IoU ≥ 90% (najgorszy z sześciu paneli arkusza; odległości konturów nie mierzono) | 0 | 10 | 0 |

- Wykryte zostały też wady małe: oko niżej o 3 mm, ramię grubsze o 5 mm promienia, policzek wklęsły do 10 mm. Każda z dziesięciu ma IoU od 98,79% wzwyż, a cztery równo 100% (oko 3 i 8 mm, odwrócone normalne, przesunięta tekstura).
- **Granice testu.** Przy tej liczbie prób przedział 95% dopuszcza skuteczność od 69% i fałszywe alarmy do 60%. Wariant „bez wzorca” miał 14 arkuszy tej samej postaci naraz, więc służyły sobie nawzajem za wzorzec. Pojedynczego obrazu nieznanej postaci nikt jeszcze nie sprawdził, tak samo krzywych ust i zamiany lewej strony z prawą.
- **Objaw tak, przyczyna nie zawsze.** Miejsce wady było trafne za każdym razem, przyczyna myliła się w 2 z 10 (ze wzorcem) i 1 z 10 (bez): przesunięte UV uznane za odwrócone normalne, a odwrócone normalne za plamę tekstury. Agent wskazuje więc miejsce, a przyczynę sprawdza narzędzie.
- **Czego obraz nie pokazał, a pomiar tak:** skorupy protezy wchodziły w siebie na 8,3 mm przy zgięciu łokcia 110° i na obrazie wyglądało to dobrze. Odwrotnie też się zdarzyło: pomiar przepuścił siłownik, który niczego nie pchał, i bark bez podparcia, a wykrył je krytyk oglądający obraz.
- **Zbudowana głowa.** Dwie próby, dwie drogi: A, siatka `ganger.vrm` odkształcona, i B, rzeźba od zera (17 przekrojów po 11 punktów, na to nos, oczodoły, wargi, bruzdy i rysunek w centymetrach). W starym stylu wygrywała A. W stylu użytkownika wygrywa B: czystszy cień, 10 616 trójkątów wobec 14 224 z włosami, okularami i wszczepem, 7 obiegów, budowa 3–8 s, obie drogi razem ok. 40 minut zegara. Czyta się jako starszy ripperdoc, także w cieniowaniu przybliżonym do gry, ale raczej na 50–55 lat niż na zamierzone ok. 60. Droga A w tej próbie brała punkty i normalne z rzeźby B; bez nich była wyraźnie gorsza.
- **Zbudowana mechanika.** Proteza ręki od barku (4884 trójkąty), gniazda głowy i szyi (354) i kręgosłup z kablami (5448 w geometrii, 1224 w teksturze) usiadły na ciałach VRoid. Części mechaniczne w geometrii mieszczą się w jednym materiale i mają ten sam skrót siatki w dwóch procesach. Niezależny krytyk dał tej wersji 6/10 (ręka), 6/10 (kręgosłup) i 3/10 (głowa i szyja). **Wersja 2** po krytyce (4900 / 1420 / 5532, kręgosłup w teksturze 1892) ma siłownik łokcia, który działa, dłoń z dwóch płyt i duży moduł w miejscu ucha; ocenił ją tylko autor. Budowa idzie z wersji 2.
- **Czego próby nie dowiodły:** włosy z przodu wyglądają jak karbowany czepiec, ucho jest uproszczone, są dwa kształty z sześciu, których używa silnik (`blink` i `a`), a kreska powieki przy mrugnięciu jest za gruba. Nowej głowy i mechaniki nikt jeszcze nie sprawdził w grze ani w animacji. Drugiej głowy z tego samego kodu nie ma, więc tańsza kolejna postać to założenie. Wszystkie oceny wyglądu są oceną modelu, bez użytkownika.

**Pętla pracy, która z tego wynika:**
1. **Liczby (narzędzie, każda poprawka).** Każdy niespełniony warunek odrzuca wersję: te same bajty z dwóch przebiegów, komplet 9 kości prowadzonych, wagi, stopy na podłodze, trójkąty, materiały, rozmiar, przenikanie w skrajnych pozach, normalne na zewnątrz, kształty twarzy. IoU i kontur są tylko w raporcie.
2. **Autor ogląda stały arkusz** i poprawia najwyżej jedną główną wadę na obieg. Poprawka, która psuje liczby albo przegrywa w kroku 3, jest cofana.
3. **Niezależny agent ocenia na ślepo parami (co 2–3 obiegi i przed oddaniem etapu).** Dostaje „poprzedni | nowy” bez podpisów, każdą parę dwa razy z zamianą stron; różne odpowiedzi znaczą remis, a remis nie jest postępem. W zestawie są arkusze kontrolne, jeden z wsadzoną wadą i jeden czysty: kto się na nich pomyli, tego ocena się nie liczy. Drugi świeży agent szuka samych usterek bryły. Źródła: sędzia modelowy zgadza się z ludźmi w ok. 73% rozstrzygniętych par (3DCodeBench 2026) i ma błąd pozycji (GPTEval3D 2024); dwaj recenzenci podnieśli wynik agenta w Blenderze z 61,63 do 75,39 (arXiv 2612.11310, 30 przypadków, głównie przedmioty).
4. **Użytkownik na zrzutach z gry:** czy to ta osoba, czy styl jest dobry, czy postać wchodzi do gry. Agent wybiera kandydatów, decyzji o przyjęciu nie podejmuje.

## Kontekst z kodu
- **Kości i ruch:** retarget (`model-rig.ts`) wymaga 9 kości o nazwach VRoid i sprawdza same nazwy. `parts.glb` z E2 ma kości w zerze: silnik go przyjmuje bez ostrzeżenia i rozrywa postać na kawałki. Silnik nie stawia stóp na ziemi (`model-rig.ts:119`), robi to plik.
- **Twarz:** silnik używa `blink` i pięciu samogłosek losowanych w rozmowie (`vrm-meta.ts:118`, `face.ts:13`). Miny `joy`, `angry` i `sorrow` mają we wszystkich 7 plikach puste powiązania (pomiar 22.12), a patrzenia oczami w kodzie nie ma.
- **Kolor:** rolę materiału silnik zgaduje z nazwy (`partOf`, `model-library.ts:146`). `dress.skin` zamienia teksturę na jasność razy jeden kolor, więc spłaszczyłby rysunek twarzy.
- **Odległość:** modele nazwane nie mają LOD, do 60 m rysuje się cały plik (`character-lod.ts:6`). Z 25 m postać ma ok. 50–57 pikseli wysokości w 1280 × 720 (obliczone dla 1,6–1,86 m). **Pamięć:** limit liczy pliki (`quality.ts:53-55`): 11 w `medium` i `high`, z czego 6 dawców nigdy nie wypada. Zostaje 5 miejsc.
- **Tłum:** mieszkańcy z ADR-0041 to proste figury rysowane hurtem (`crowd-views.ts`), bez modeli i bez wszczepów. **Płaszcze** są usunięte z gry na polecenie użytkownika (20.11), także u postaci nazwanych; od 24.12 mogą wrócić na postaciach z generatora, z ruchomymi połami z E3f, po próbie obejrzanej przez użytkownika: Kurosawa, Ume i część mieszkańców.

## Decyzja
Numery punktów są te same co 19.12, bo odwołują się do nich pliki narzędzia. Bez dopisku „użytkownik” to decyzje orkiestratora.
1. **Narzędzie offline i umiejętność.** `tools/blender/characters/` i `generator-postaci`. Kroki: karta postaci, rysunek, części, porównanie i poprawki, głowa, złożenie i rig, kolor, eksport, arkusze. Gra dostaje gotowy plik.
2. **Sześcian widoków:** bok 2,0 m, środek na 0,95 m, sześć kamer ortograficznych, rysunki na wewnętrznych ścianach, 1024 px na widok. Do arkusza dochodzą dwa ujęcia kontrolne poza sześcianem: trzy czwarte ciała i twarz w skosie 35°.
3. **Poza T**, jak cała obsada: retarget obraca kończyny z pozy spoczynkowej, a ubrania z ADR-0086 leżą na szkielecie w T.
4. **Rysunek i styl.** Obrazy z sieci i od użytkownika są tylko inspiracją: nie trafiają do repo, nie są teksturą ani wejściem narzędzia i nie odtwarzamy z nich żadnej postaci. Sześć widoków rysujemy sami w `views.svg`. Preset jest danymi (`styles/<styl>.json`), gra stylu nie przełącza (użytkownik). **Preset `cyberpunk` dostaje kierunek z 22.12:** dorosłe proporcje, mniejsze oczy, twardy cień nosa, zarysowane usta i szyja, dwa lub trzy tony z ostrą krawędzią, cienki kontur, proste użytkowe ubranie, morska zieleń i granat z akcentem miedzianym lub bursztynowym, kość słoniowa na obudowach.
5. **Dopasowanie w procentach** zostaje w raporcie dla każdego widoku razem z konturem w milimetrach i przypisaniem błędu do części. Próg 90% jest informacją (użytkownik, 22.12), tak samo próg konturu 10 mm.
6. **Lista części** `parts.json`: każda część osobno, bez koloru, nazwana kością (użytkownik). Wyjątek od 22.12: skóra i ubranie podstawowe z siatki szablonu CC0 (pytanie 4). Geometria tylko z jawnych list wierzchołków, wymiary liczone z położenia kości. Części mechaniczne są na tej samej liście.
7. **Składanie i rig:** szkielet `J_Bip_*`, jeden prymityw na materiał. Mechanika ma wagę 1 na jednej kości, a segmenty kręgosłupa jeden wspólny zestaw wag. Skóra i ubranie mają płynne przejście w stawie: wagi ze wzoru (smoothstep w strefie 0,5 promienia części od stawu, bez wag automatycznych Blendera), najwyżej 4 kości na wierzchołek, kwantowane do 1/255 i normalizowane. Bark stroi się pod rękę opuszczoną, bo tak gra pokazuje postać prawie zawsze. Proteza nie usuwa kości `LowerLeg` ani `LowerArm`: plik bez nich silnik odrzuca.
8. **Fizyka:** ragdoll w rendererze jak dziś (ADR-0075), masy z objętości części w `extras.ragdoll` (E5). Masy liczy się z gęstości 1000 kg/m³ dla 14 cząstek ragdolla, zamiast stałych `MASS` i `RADIUS`. Kable dostają łańcuch `J_Sec_*` (parametry w `VRMC_springBone`), bo przy pochyleniu o 60° na samych wagach najgorszy odcinek rozciąga się do 2,6 raza (wersja 2: do 2,9).
9. **Determinizm:** dwa przebiegi, te same bajty; warianty tylko z `hashf(ziarno, część)`.
10. **Kolor:** rzut rysunku wzmacnia paletę ról (użytkownik) na ubraniu i dodatkach: widok liczy się z wagą `max(0, n · d)^4` i testem głębi, a detal to iloraz względem średniej barwy roli, przycięty do 0,6–1,4. Twarz jest rysowana na płótnie w centymetrach i trafia na UV przez mapę położeń, a `dress.skin` i `dress.hair` zostają puste. Linie paneli, śruby, napisy i szwy idą w teksturę. Geometria jest tylko tam, gdzie zmienia sylwetkę albo pokazuje prześwit.
11. **Głowa: droga B** (rzeźba z siatki sterującej, normalne z gęstej rzeźby wpisane w wierzchołki). Droga A jest zapasem. Granica ±15% wokół szablonu VRoid przestaje dotyczyć głowy, dziecka, osoby starszej i bardzo tęgiej: ich proporcje podaje karta, a stopy zostają na zerze.
12. **Mori pierwszy** (użytkownik), z drogą powrotu: `cast.mori` wskazuje `gen-mori-cyberpunk.glb`, okulary i fartuch są w pliku i wychodzą z `dress.accessories`. Powrót to przywrócenie dzisiejszej linii: `{ "url": "ganger.vrm", "scale": 1.06, "variant": 101, "dress": { "skin": "#d9ad8a", "hair": "#4a3326", "top": "#c9c2b0", "bottom": "#23262d", "topFrom": null, "bottomFrom": null, "accessories": ["glasses", { "id": "apron", "color": "#e8e4da" }] } }`. Klucz `ripperdoc` zostaje zapasem.
13. **Licencje:** siatki szablonów tylko z `ganger.vrm`, `base-female.vrm` i `kurosawa.vrm` (CC0 w metadanych). Nowy eksport z VRoid Studio nie wchodzi, bo jego zawartość nie jest CC0 (wytyczne pixiv, 21.12.2023).

## Modyfikacje pierwszych ośmiu postaci
Zasada (orkiestrator): jedna duża modyfikacja na osobę, z powodem w jej historii. „Dziś” to tekst gry, reszta to propozycje przyjęte przez użytkownika 22.12.

| Postać | Co mówi dziś gra | Modyfikacja | Poziom |
|---|---|---|---|
| Mori | wszczepia innym, o sobie nic (`m3-echo.ink:98-101`) | propozycja: wszczep w miejscu ucha z kablem do dwóch portów na szyi; stracił słuch, sprzęt służy mu za stetoskop | 2, z własnymi przeróbkami |
| Kaito | nic; pośredniczy w wiadomościach (`m0.ink:191`) | propozycja: łącze od skroni po żuchwę; słucha kilku rozmów naraz | 3, po dawnym pracodawcy, ze zdrapanym numerem |
| Ume | nic; „chodzi od drzwi do drzwi z chipami” z głosami bliskich (`m3-lustro.ink:154`, `m0.ink:258`) | **bez modyfikacji** (propozycja): pamięta sama, więc jej świadectwa nikt nie poprawił | brak |
| Ren | wąż Hebi na karku (`m3-lustro.ink:61`), „Ren pokazuje ci mapę na dłoni. Kropka pulsuje” (`m3-zrodlo.ink:65`) | wyświetlacz pod skórą dłoni ze świecącymi ścieżkami (odczyt tekstu) | 1 |
| Oyaji | nic; „Kupuję złom, sprzedaję naboje, łatam kurtki” (`m4-oyaji.ink`) | propozycja: proteza ręki poskładana ze złomu, który skupuje | 1 |
| Kurosawa | dział odzysku Kagami; „unosi dwa palce” i przychodzą ludzie (`m3-lustro.ink:229`) | propozycja: zbyt równa skóra, linia przy szyi, perłowe końce dwóch palców, którymi wydaje polecenia | 4 |
| Genzō | „Pływam nocą”, mgła nad rzeką (`m4-doki.ink`) | propozycja: jedno oko z widzeniem w nocy, w grubej oprawie z drona | 2 |
| Nao | dziecko; „wpina kabel w deck” (`sq-hologram.ink:118`) | **bez modyfikacji** (propozycja): ciało rośnie, więc nosi gogle i deck na pasku | brak |

- **Reguły konstrukcji (z prób, wersja 2):** siłownik przechodzi przez staw i ma dwa sworznie po jego przeciwnych stronach; część zaczyna się i kończy płytą albo kołnierzem; jedna duża bryła czytelna z 10 m (na głowie od ok. 70 mm); jedna szczelina z geometrii na skorupę i najwyżej dwie linie w teksturze; skorupa o 12–15 jednostek L ciemniejsza od skóry; skóra pod częścią znika, a brzeg cięcia ma osłonę. Siłownik łokcia i naramiennik potrzebują trzech kości pomocniczych na rękę, które dziś porusza tylko skrypt Blendera. Czy liczy je gra, czy klipy, rozstrzyga próba w Babylonie przed pierwszą postacią z protezą ręki.
- Najmocniejszy tekst o protezie ma ktoś spoza ósemki: Nobu, „starszy facet z pustym rękawem. Z ramienia sterczą mu kable”, ręka „z odzysku” wygrana przez automat (`enc-shinsekai.ink:7-10`). Rękę z próby poziomów warto najpierw dać jemu albo Oyajiemu. Brak wszczepu bywa wyborem i gra już to mówi: „Sprzedaję chrom, a we mnie ani grama. Ktoś tu musi zostać człowiekiem” (`sellers.ink:604`).
- **Sprzeczność do rozstrzygnięcia poza tym ADR-em:** skaner pozwala hakować „przez wszczepy” każdą osobę, bez sprawdzenia, czy je ma (`scanner-system.ts:56`). Ume i Nao byłyby wyjątkiem.

## Zamożność a wszczepy
**Od użytkownika:** stopień zamożności decyduje, jak dobrze wszczep jest wkomponowany w ciało; dotyczy to mieszkańców i łączy się z ich cyklem dnia. Próbę P1 użytkownik zatwierdził; pozostałe punkty to propozycje orkiestratora.
- **Cztery poziomy tej samej części:** 1 z odzysku (kable i siłowniki na wierzchu, obcy kolor, naprawy), 2 seryjny (pełne osłony, szwy, marka), 3 służbowy (jednolity, z numerem firmy), 4 na miarę (kolor skóry albo biżuteria, zdradza go zbyt równa skóra i cienka linia; z daleka ma być prawie niewidoczny, więc zamożność musi być widać też po ubraniu i postawie). Osobno ktoś bez wszczepu. Poziom jest parametrem części (osłony, szczeliny, kable, materiał, zużycie), a rdzeń i mocowanie do kości są wspólne. Jedna część daje cztery wersje.
- **Pierwszy krok, zatwierdzony przez użytkownika (P1, wykonany 22.12):** jedna proteza ręki w czterech poziomach na tym samym ciele. Przyjęcie (propozycja): ktoś bez podpisów ustawia cztery ręce od najtańszej do najdroższej z 3 m, a z 10 m wskazuje poziomy 1 i 3. **Wynik:** dwóch sędziów bez podpisów ustawiło cztery ręce w dobrej kolejności z 25, 10 i 3 m oraz z bliska. Wiedzieli, że każda osoba ma protezę, i sami oznaczyli parę 2 i 3 oraz poziom 4 z 25 m jako zgadywane. Wersji po poprawkach nikt na ślepo nie ocenił.
- **Wnioski z P1:** do 10 m poziom czyta się z samej ręki. Na 25 m niosą go ubranie i postawa: proteza różni dwa poziomy o 67–102 piksele, strój z pozą o 1052–1225 (część to samo przesunięcie sylwetki). Znak widoczny z daleka leży na barku. Trójkąty protezy 1–4: 5366 / 4776 / 3736 / 2475, więc limit 4000 trzymają dziś tylko poziomy 3 i 4. Poziom 4 powstaje z siatki zdrowej ręki, inną drogą niż 1–3.
- **Do poprawy przed grą:** ręka opuszczona o 75° wchodzi osłoną w tułów na 18–19 mm (poziomy 2 i 3), poziom 3 nie zgina się czysto powyżej 90°, 29 warunków na numer poziomu w kodzie zamiast parametrów. Światła gry, animacji i broni w dłoni nikt nie sprawdził.
- **Poziom 4, wykończenie (użytkownik, 22.12):** „Tak, przyjmuję ten podział”. Domyślnie kolor skóry ze złotą opaską, np. ludzie Kagami (z 10 m jak zdrowa ręka). Porcelana ze złotem tylko dla nielicznych, którzy chcą się pokazać.
- **Styk z żywą grą, bez budowy w tym ADR-ze.** Dwunastu stałych bywalców dostaje poziom i modyfikację z ręki; siedmioro z nich ma gotowy plan dnia (`schedules.ts`, lista w `docs/backlog.md`), więc zamożność widać po tym, gdzie i kiedy są. Tłum bierze poziom z ziarna, profilu miejsca i godziny, z osobnego strumienia losowego obok `crowd-look`, żeby nie zmienić dzisiejszych ludzi. Test mówi, że tłum nie jest zapisywany i nie zmienia wyniku gry (`determinism.test.ts`); wpływ na hash sprawdza autor przed budową. Wszczep na figurach tłumu zobaczymy dopiero po etapie 6 z ADR-0076 albo jako prosty kolor kończyny w `crowd-look.ts`. To osobna pozycja, tak samo jak marka wszczepu w skanerze. Plan 1200 mieszkańców (ADR-0081) nie wraca.

## Parametry postaci
**Od użytkownika (22.12):** „Tak, wdrażaj próby do generatora w tej kolejności. Proponuję jeszcze dodać parametryzację oraz wielkość biustu oraz bioder (atrybuty płciowe)”. Lista, zakresy i zasady niżej to propozycje orkiestratora, bez pomiaru; liczby ustala E3c.
- **Jedna karta liczb:** `chars/<id>/karta.json` ma parametry ciała, twarzy, wieku i modyfikacji z zakresem, jednostką i wartością domyślną. Kod nie pyta o nazwę postaci ani numer poziomu; w próbie poziomów zostało 29 takich warunków do usunięcia.
- **Ciało:** wzrost, długość nóg, szerokość barków, klatka, biust, talia, biodra, pośladki, brzuch, umięśnienie, masa, grubość szyi, rąk i nóg, pochylenie pleców. Wymiary w centymetrach (obwód i głębokość), a nie sam suwak 0–1, żeby dało się je zmierzyć na gotowej siatce.
- **Twarz:** wysokość i szerokość głowy, żuchwa, broda, policzki, nos, wielkość, rozstaw i powieka oczu, brwi, usta, uszy, zarost. **Wiek:** jedna liczba przesuwa domyślne wartości twarzy, szyi i postawy, a karta może nadpisać każdą z nich.
- **Budowa płciowa:** biust i biodra są osobnymi, niezależnymi parametrami. Presety `kobieca`, `męska` i `neutralna` to tylko wartości startowe; każdą można zmienić, więc wychodzą też osoby szczupłe, tęgie i nietypowe.
- **Tylko dorośli:** przy wieku poniżej 18 lat biust, biodra, pośladki i talia mają stałe wartości ciała dziecka, a karta z inną wartością jest odrzucana. Pilnuje tego test na wszystkich kartach.
- **Zakresy realne:** granice z pomiarów ludzi, a nie przesada. Różnorodność obsady jest celem, więc test wskazuje, gdy kilka postaci ma prawie te same wymiary.
- **Co musi iść za parametrem:** ubranie podstawowe odkształca się tym samym polem co skóra, kołnierze protez i kręgosłup liczą się z gotowego obrysu, wagi przy biodrach i pachach zostają gładkie, promienie ragdolla biorą się z bryły. Ruch tkanek miękkich opisuje „Ruch ciała i ubrań”.

## Ruch ciała i ubrań
**Od użytkownika (22.12):** „Zgadzam się na te etapy, do tego chyba od razu powinniśmy zadbać o fizykę ciał? Mam na myśli ruchomość atrybutów płciowych? Co przy okazji przetestuje ubrania”. Wartości i zasady niżej to propozycja orkiestratora, bez pomiaru.
- **Stan na main:** cztery pliki (`seki`, `civilian`, `mori`, `base-female`) mają kości `J_Sec_*_Bust*` ze sprężynami z VRoid, a `spring-bones.ts` je liczy. Każdy ma tę samą sztywność niezależnie od rozmiaru, pionowy ruch jest odcięty regułą dla spódnic, a ubranie z ekwipunku niczego nie tłumi.
- **Tylko dorośli.** Karta z wiekiem poniżej 18 lat nie dostaje tych kości ani sprężyn; pilnuje tego ten sam test co budowy ciała. Dziś dzieci stoją na plikach dorosłych, więc sprężyny wyłącza im już E0. Seki ma 27 lat (użytkownik, 22.12) i dostaje ruch razem z nowym modelem; do tego czasu ma go wyłączony.
- **Parametry z karty, bez osobnych suwaków:** masa z objętości, z niej sztywność, tłumienie i największe wychylenie. Biust, pośladki i brzuch liczą się tą samą metodą, u każdej budowy. Ruch ma być mały i ciężki: widać go w biegu, skoku i lądowaniu, w staniu i rozmowie znika.
- **Ubranie tłumi:** karta ubrania ma współczynnik podtrzymania. Koszula zmniejsza ruch trochę, kurtka bardziej, kamizelka z płytami prawie do zera. Ubranie jedzie na tych samych kościach co skóra, więc ruch jest zarazem próbą przenikania.
- **Ta sama metoda dla luźnych części:** poły kurtki, kaptur, paski, kable i kolczyki, z kolizją z ciałem.
- **Granice:** tylko obraz, bez wpływu na `sim`, zapis i złoty hash; stały krok, wynik niezależny od liczby klatek; liczone tylko z bliska, dalej kości stoją w spoczynku. Ragdoll zostaje przy swoich 14 cząstkach.

### Fartuch na łańcuszkach (E3f; wybór użytkownika 25.12, poprawki 26.12)
Dół fartucha Moriego wisi na trzech łańcuszkach kości po cztery stawy, które silnik rusza jak tkaninę. Użytkownik wybrał je po filmie dla wszystkich ruchów, także siadu i kucania (`docs/decyzje.md`). Płachta nieruchoma (A, `--plachta stala`) zostaje w narzędziu do porównania, a w grze daleko i na `low`. Wersja bez rzędu punktów w środku dołu (dawne B) jest usunięta: rąbek łamał się w niej o 57–74°. Mori wejdzie do gry dopiero w E7, więc gra jeszcze nie ma łańcuszków. Wzór to tkanina z Blendera na tych samych nogach, klatka po klatce; odległość liczona w punktach poniżej paska.

| ruch (pierwsza postać) | średnio najdalszy punkt od wzoru (najgorsza klatka): A / część 2 / teraz | załamanie środka rąbka, średnio (najwięcej): A / część 2 / teraz / wzór | załamanie całego rąbka, najwięcej: część 2 / teraz | szarpnięcie, 99% ruchu: A / część 2 / teraz |
|---|---|---|---|---|
| stanie | 13,9 (19,6) / 9,1 (12,9) / 11,1 (14,4) cm | 34 (50) / 36 (38) / 4 (4) / 18° | 38 / 24° | 5 / 4 / 4 mm |
| chód | 10,2 (18,9) / 7,5 (10,8) / 9,9 (15,7) cm | 53 (77) / 35 (39) / 4 (5) / 15° | 48 / 26° | 10 / 13 / 18 mm |
| bieg | 16,0 (24,2) / 12,1 (18,0) / 13,6 (23,0) cm | 67 (84) / 34 (40) / 4 (5) / 23° | 110 / 29° | 42 / 34 / 43 mm |
| zwrot w miejscu | 17,9 (27,8) / 10,8 (32,9) / 12,4 (29,8) cm | 25 (48) / 37 (43) / 4 (6) / 53° | 45 / 29° | 36 / 30 / 27 mm |
| zwrot w biegu | 17,9 (41,4) / 13,7 (26,5) / 14,5 (28,7) cm | 66 (84) / 34 (41) / 4 (5) / 31° | 112 / 30° | 39 / 31 / 47 mm |
| siad | 26,4 (28,4) / 30,4 (33,1) / 30,8 (33,3) cm | 40 (41) / 37 (40) / 3 (5) / 81° | 40 / 27° | 16 / 16 / 18 mm |
| kucanie | 25,6 (31,1) / 16,4 (21,8) / 14,8 (20,2) cm | 63 (69) / 41 (43) / 6 (6) / 58° | 112 / 31° | 5 / 6 / 5 mm |

- **Rąbek (G-2106):** próg to 15° w środku rąbka w każdej klatce, czyli najmniejsza średnia wzoru (chód). Teraz jest najwyżej 6°. Od dołu pilnuje test: w biegu ma się łamać o więcej niż 2,5°, bo prosta deska to nie tkanina. Przyczyny były dwie. Staw brał kierunek tylko z własnego łańcuszka, więc sąsiednie obracały się każdy po swojemu; teraz ramka stawu bierze też kierunek w poprzek, do sąsiadów (`sheet-skin.ts`). Wyuczony kształt spoczynkowy miał też w środku wcięcie głębokie na centymetr; dół płachty jest wygładzony w poprzek (`chains.even`).
- **Kucanie (G-2105):** płachta leży na podniesionym udzie jednym kawałkiem i zwisa z niego do środka, jak wzór; dziury przy pasku nie ma. Rąbek w klęku ma 15 cm szerokości, wzór 12–16, część 2 miała 8,5, a A rozciąga się do 46. Sprawdzone po kolei: samo tarcie płótna nie trzyma płachty na udzie; uda miały zły kształt, bo zgięte są nad kością do 3 cm cieńsze niż proste, więc noga ma teraz dwa promienie, a o drogę między nimi pyta kąt zgięcia; na końcu cel w bok, czyli płachta idzie w poprzek bioder do miejsca wersji nieruchomej (35% drogi na krok, a gdy jedno udo jest podniesione do poziomu, 5%, żeby brzeg zwisał, a nie sterczał jak deska). Nowych kości nie ma. **Zostaje rożek ok. 2 cm** przy pasku nad podniesionym udem: brzeg płachty widziany z przodu od końca, 5 cm nad udem. Próby, które go nie usunęły: cieńsze udo (spodnie wychodzą na 8–30 cm²) i oś uda obniżona o 3–4,5 cm (wzór o centymetr bliżej, spodnie do 1,3 cm²).
- **Siad:** równo na obu udach (brzegi rąbka 15 cm w prawo i 16 w lewo od środka bioder), ale 30,8 cm od wzoru, a A 26,4: **warunek 26,4 cm nie jest spełniony** u pierwszej postaci. Tam zawiódł wzór: uda podnoszą się w ćwierć sekundy i w symulacji podrzucone płótno zsunęło się całe na jedno udo (rąbek od 9 do 22 cm w lewo). U drugiej i trzeciej postaci wzór leży na obu udach (15 i 16 cm) i nasza płachta jest w bok na centymetr od niego, razem 12,8 i 12,5 cm; u czwartej i piątej 11,4 i 11,0 cm. Tak samo wzór, który opada na siedzącą postać od razu (krok `siad` z `drape.py`): najdalej 11,6 cm (A 8,2).
- **Spodnie przed płachtą (G-2107):** 0 cm² w każdej klatce wszystkich siedmiu ruchów u pięciu postaci. W części 2 zwrot pokazywał do 0,27 cm².
- **Luz 20 mm** (w części 2: 24): po poprawce kształtu ud wystarcza. Przy 18 mm pierwsza postać, schodząc na kolano, pokazywała do 0,36 cm² spodni w 6 klatkach z 75, przy 19 już nic; przy 14 mm siad pokazywał 0,36 cm², a zwrot 1,08.
- **Podwinięty rąbek:** w rzędzie punktów pasa, gdzie płachta zgina się nad udem, ma 2 mm zamiast 5. Z pełną grubością leżał za zgięciem przed płachtą i w kucaniu wystawało go 0,45 cm² przy limicie testu ubrań 0,40; teraz 0,09, a przy luzie od 18,5 do 22 mm najwyżej 0,18 (`chains.flat`).
- **Szarpnięcie:** w staniu, siadzie i kucaniu jak w części 2, w zwrocie w miejscu mniejsze. W chodzie, biegu i zwrocie w biegu większe niż w części 2: w biegu jak A, w chodzie i zwrocie w biegu większe też od A (18 wobec 10 mm i 47 wobec 39).
- **30 a 60 klatek:** od tej samej chwili startu płachta leży przy 30, 60 i 120 klatkach tak samo (0,0 mm). Start o klatkę wcześniej zmienia ją mniej niż w części 2: w zwrocie najwyżej o 20 mm zamiast 95.
- **Powrót z daleka:** tkanina opada przez 0,2 s, zanim ją widać. Przedtem ruszała z kształtu wersji nieruchomej, który w wykroku stoi w nodze.
- **Koszt procesora** (węzeł 22, jeden rdzeń maszyny dzielonej z innymi zadaniami, oba pliki mierzone na zmianę): jedna postać 0,21 ms na klatkę przy 60 klatkach (część 2: 0,15; A 0,005), dwanaście 2,5 ms (1,8); przy 30 klatkach 0,31 ms na postać. Przyjście postaci raz ok. 7 ms.
- **Kości na wierzchołek zostają cztery i cztery.** Więcej niż czterech wpływów potrzebuje 250 z 894 wierzchołków fartucha, czyli wszystkie pod paskiem. Gdy zostają same stawy, a wersję nieruchomą kładą na nich punkty łańcuszków, płachta z daleka różni się od dzisiejszej średnio o 5–13 mm, a najgorszy punkt o 55–203 mm; granicą było 2 mm. Koszt karty graficznej na telefonie trzeba zmierzyć przed E7.
- **Płachta z daleka** ma ten sam wygładzony kształt spoczynkowy, więc jej rąbek w staniu i zwrocie łamie się trochę mocniej niż w A (średnio 41 i 35° zamiast 34 i 26).
- **Zasięg:** ruch tkaniny do 12 m od kamery (`QualityTier.sheetReach`), dalej i na `low` płachta nieruchoma, z przejściem bez skoku; przy oddalaniu się dopiero od 13,8 m.
- **Zamiast `spring-bones.ts`:** tam uda mają po jednej kuli o promieniu 7,5 cm, a goleń żadnej, i łańcuszki nie trzymają się sąsiadów. Płachta ma więc własny mały solver: Verlet z więzami długości i kapsułami nóg.
- **Nie zrobione:** w czasie zwolnionym do ×0,1 płachta w biegu dalej potrafi przeskoczyć co 1/30 s, gdy krok liczy się od nowa (w części 2 do 11,5 mm na klatkę). Poprawka wymaga innego podziału kroków, więc nie jest tania.

## Stroje, ubrania z ekwipunku i modyfikacje
**Od użytkownika (22.12):** „Wydaje mi się, że generator też powinien tworzyć stroje do gry oraz assety ubraniowe, prawda? Oraz różnego rodzaju modyfikacje. Skoro będzie już miał wymiary wszystkiego?”. Podział i kolejność niżej to propozycja orkiestratora, bez pomiaru.
- **Ubranie z elementów, od użytkownika (23.12):** „podzielić ubrania na części garderoby/ciała, tak, abyś tworzył pojedyncze elementy ubioru do późniejszego scalenia dla wybranej części ciała, co zapewni więcej detalu. Dodatkowo, na postaci każdy element finalnego ubioru będzie oddzielną częścią przykład Seki: buty, spodnie, ochraniacze, kurtka, bluzka itd.”, „każde ubranie to zbiór elementów połączonych w ubranie”. Propozycja orkiestratora, bez pomiaru:
  - **Element** (np. przód, plecy, rękaw, mankiet, kołnierz, kieszeń, zamek, pasek, klamra, podeszwa) ma własną kartę: część ciała, krój, luz, grubość, brzeg, szew, rola koloru i materiału. Powstaje i jest oceniany osobno, trafia do biblioteki i wraca w innych ubraniach.
  - **Ubranie** to lista elementów i ich połączeń (szew, zakładka, zapięcie). Wspólny brzeg ma te same punkty i wagi, więc w ruchu się nie rozchodzi (lekcja z kołnierza Moriego, E3b).
  - **Postać** nosi ubrania jako osobne siatki w kolejności warstw, od skóry na zewnątrz (Seki: bluzka, spodnie, buty, ochraniacze, kurtka). Każde ma grubość brzegu i luz do warstwy pod spodem, więc rzuca na nią cień. Niewidoczne powierzchnie pod spodem są wycinane.
  - **Koszt:** osobne siatki dzielą jeden atlas i materiały z tabeli „Wartości”, więc podział nie podnosi ich limitu. Dla mieszkańców z tłumu eksport łączy warstwy w jedną siatkę.
  - **Ekwipunek (użytkownik, 23.12):** zostają trzy miejsca (`GarmentSlot`: głowa, tors, nogi). Warstwy służą wyglądowi; karta ubrania podaje miejsce, do którego należy, żeby późniejszy podział nie wymagał nowych siatek.
  - **Kolejność:** wspólny moduł `garments/` powstaje przed E4, a nie w E10, bo koszula, spodnie, fartuch i buty Moriego mają już być z elementów. E8s buduje tak strój „Ostatni kurs”, E10 dokłada pliki z ekwipunku.
- **Trzy wyniki z jednej karty:** strój wbudowany w plik postaci; ubranie z ekwipunku jako osobny plik `app/public/garments/<klucz>.glb` na szkielecie `J_Bip_*`; modyfikacja jako część z `parts.json` w czterech poziomach wykonania.
- **Co gra już ma:** 11 ubrań w katalogu w trzech miejscach (głowa, tors, nogi), wczytywanie pliku ubrania i dopasowanie go do każdej postaci (`garment-assets.ts`, `garment-fit.ts`). Własny plik ma tylko kurtka Hebi, z licencją niekomercyjną (`docs/assety-nc.md`). Osiem wszczepów w czterech gniazdach, z których widać dwa, optykę i ręce, i to jako proste bryły (`loadout.ts`).
- **Wymiary to połowa pracy.** Dają obrys, luz nad skórą, długości i położenie szwów. Osobno trzeba zaprojektować krój, grubość brzegu, fałdy, zapięcia i warstwy, a dopasowanie sprawdzić w ruchu.
- **Karta ubrania** `garments/<klucz>.json`: miejsce, warstwa, luz w milimetrach, długość rękawa i dołu, kołnierz, grubość, role koloru, znaki, zużycie. Granica z ADR-0086 zostaje dla ubrań o stałych wagach: dół najwyżej 15 cm pod kością bioder. Dłuższy dół, także płaszcz, tylko z łańcuszkami kości z E3f (użytkownik, 24.12).
- **Jedno ubranie, wiele ciał:** powstaje na ciele wzorcowym, a na innych sylwetkach odkształca się polem z „Parametry postaci”. Dopasowanie w grze zostaje jako ostatnia korekta.
- **Modyfikacja wymienia część ciała albo na niej leży.** Proteza chowa rękę, port leży na skórze. Karta mówi, które ubranie ją zakrywa, a które ma wycięcie, więc rękaw nie przebija protezy.
- **Ekwipunek steruje wyglądem:** zamontowany wszczep ma być widoczny na Seki w miejscu gniazda, w poziomie wykonania z jego klasy. Szkielet i układ nerwowy dostają porty i segmenty na karku. Mechanika przedmiotów się nie zmienia.
- **Podział z ADR-0086:** etapy U1, U2 i U6 (hełm, kamizelka z płytami, drugi krój kurtki) robi ten generator; U3–U5 (kolory i lamówki) zostają tam.

## Narzędzia dla agenta
| Narzędzie | Co daje (dowód z próby) | Rozmiar | Przyjęte, gdy | Etap |
|---|---|---|---|---|
| podgląd w stylu gry `tools/character-preview`: prawdziwy renderer bez symulacji i miasta | pokazał wady, których sylwetki nie widzą: okulary przed twarzą, zęby fartucha, szwy części; 6 ujęć w 15–25 s, 36 ujęć w 47 s, pełna gra 181 s na jedno | M | dwa świeże procesy dają 0 różnych pikseli; 6 ujęć do 30 s; `parts.glb` odrzucony z ostrzeżeniem | E2b |
| stałe arkusze: obrót, pozy, miny, rozmowa obok Seki, 3/10/25 m, „dziś i nowy” | zbliżenie i miny wykryły błędy niewidoczne w całym kadrze | w podglądzie | ustalona poza i ziarno, te same kadry dla każdej postaci | E2b |
| raport liczbowy, w tym przenikanie w pozach | wykrył 8,3 mm w łokciu, których nie było widać | S | łapie wsadzone: przenikanie 8 mm, odwrócone normalne, stopy 3 cm nad podłogą | E2b |
| zestaw do ślepej oceny: miesza pary, zamienia strony, dokłada arkusze kontrolne, klucz zapisuje osobno | test oka 10 z 10 i 0 fałszywych alarmów, ale na małej próbie | S | powtórka z nowymi wadami i trzema sędziami: co najmniej 27 z 30 trafień i najwyżej 1 fałszywy alarm na 12 czystych (propozycja) | E2b |
| szybki podgląd głowy bez Blendera | arkusz trzech widoków ok. 30 s, 7 obiegów głowy bez uruchamiania Blendera | S | jeden zrzut z gry i ten sam kadr z podglądu różnią się tylko światłem sceny (ocena okiem) | E3b |
| karta postaci: rola, wiek, cytaty z `ink` z linią, modyfikacja z powodem i poziomem, historia prób, przeciwwskazania | modele przeczą dziś tekstowi: Ren jest bez tatuażu i zarostu, Nobu ma obie ręce; przeciwwskazania zapisują pułapki, np. „bez `dress.skin`”, „bez płaszcza” | S | test sprawdza, że cytat jest w pliku i linii z karty | E3 |
| dziennik prób `chars/<id>/dziennik.md`: zmiana, wynik, przyczyna cofnięcia | u nas bez próby; w badaniu umiejętność z zapisów przebiegów dała +8,36 pkt, z samych ocen +3,62 (arXiv 2612.11310) | S | każdy obieg ma wiersz; po postaci powtarzalne poprawki trafiają do umiejętności | E3 |
| warianty obok siebie: 3 wersje głowy albo modyfikacji w jednym arkuszu | porównanie A i B dało wybór, którego jedna wersja by nie dała; budowa głowy 3–8 s, więc robi to jeden proces po kolei | S | trzy głowy w jednym arkuszu do 2 minut | E3b |
| miary odróżnialności: pary sylwetek i twarzy całej obsady | sylwetka wycinka twarzy Moriego i Kaito ma 99,7% IoU, choć to dwie osoby; potrzebne są krawędzie i najgorsze pole DINOv2 | S | wskazuje dzisiejsze powtórzenia (12 wpisów na `ganger.vrm`) i nie łączy Moriego z nowym Kaito; bez progu do kalibracji | E8a |
| biblioteka części z miniaturami | **brak dowodu:** próby zbudowały po jednej sztuce, więc nie było czego wybierać; wchodzi, gdy druga postać bierze części pierwszej | S | Kaito używa co najmniej 3 części Moriego bez zmian w kodzie | E8a |

**Odrzucone:**
- Automatyczny próg podobieństwa jako bramka twarzy (średnia ukrywa brak oczu: 0,977 na całej głowie) i samokrytyka autora jako dowód jakości (w 3DCodeBench zmiana od −0,0088 do +0,009). Detektor punktów twarzy anime: niesprawdzony na naszym renderze, a oko i tak wykryło przesunięcie o 3 mm.
- Obraz do 3D: TRELLIS.2 i UniRig wymagają karty NVIDIA, licencja Hunyuan3D wyklucza UE, usługi płatne tylko za zgodą użytkownika (reguła stopu).
- MPFB z nowszym Blenderem: wymiana 4.0.2 rusza powtarzalność bajtów miasta i aut. Dane MakeHuman (CC0) da się wczytać bez dodatku; próba dopiero, gdy starsza kobieta nie wyjdzie z rzeźby.

## Z budowy E1 i E2 (19.12): fakty potrzebne dalej
- **Osie:** w Blenderze przód postaci w −y, lewa strona w +x; VRM po imporcie patrzy w +y i narzędzie go obraca. `create_uvsphere` daje różną kolejność ścian między procesami, więc jest zakazany; ściany z powtórzonym punktem wywracają Cycles.
- **Kalibracja IoU na obecnym Morim** (`calibrate.py` odtwarza całą tabelę): 1 cm w głąb zbija boki do 89,43%, 1 cm w bok przód do 90,28%, skala 1,03 zamiast 1,06 przód do 77,02%. Inny mężczyzna obsady ma najwyżej 87,56% w jednym widoku. Miara jest czuła na proporcje i ślepa na resztę.
- **Mori z 47 rodzajów części:** 97,97–98,62% względem `ganger.vrm`, ale 50 680 trójkątów goły i 69 124 w stylu. W renderze gry widać tuszowany szew między częściami, czyli manekina. W E4 powierzchnia musi być zszyta i ok. trzy razy rzadsza. **Czasy:** `build.py` ok. 2 s, porównanie 1024 px 9–12 s, `fit.py` ok. 3 min na dwa obiegi.

## Dane do budowy (22.12)
### Stan na main
E1, E2 i E2b działają (podgląd `pnpm podglad:postac`, raport liczbowy i `pnpm ocena:slepa` od #2026, 22.12). Brakuje głowy, mechaniki, szkieletu z wagami, koloru i samej postaci w grze. Skrypty głowy, mechaniki i podglądu są na gałęzi `proby/generator-22-12`; E2b i E3b zaczynają się od przeniesienia ich do `tools/blender/characters/` z testem bajtów.

### Etapy
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| P1 | próba ręki w czterech poziomach: **wykonana 22.12**, wynik w „Zamożność a wszczepy” | S | nic | dokumenty |
| E0 | obsada bez generatora: krawaty w kolorze stroju, stałe włosy Tetsu, Hideo i Takumiego, fartuch Akane, kamizelka Tomo, Hina i Nao na `civilian.vrm`, `mori.vrm` poza pulą dzieci, wpis Archiwistki, test „każda nazwana postać z rozmową ma wpis” | S | pytanie 6; zrzut Kaito i Kojiego dla użytkownika przed zmianą ich włosów | `models/manifest.json`, `sim/src/content/cast.ts` |
| E2b | podgląd w stylu gry, stałe arkusze, raport liczbowy, ślepa ocena; silnik odrzuca szkielet o zerowych kościach | M | nic | `tools/character-preview`, `renderer/model-rig.ts`, mały jawny dostęp do twarzy i kości głowy |
| E3 | karta Moriego z cytatami i modyfikacją, `views.svg`, preset `cyberpunk` w nowym kierunku, dziennik | M | nic | `chars/mori/`, `styles/cyberpunk.json` |
| E3b | głowa Moriego drogą B z uchem i portami na dzisiejszym ciele `ganger.vrm`; włosy z własnych pasm (użytkownik, 22.12), dwa lub trzy warianty na arkuszu; zrzuty z kliniki | M | E2b, E3, pytanie 5 (wszczep Moriego) | `tools/blender/characters/{head,paint,mech}.py`, plik poza manifestem |
| E3c | parametry ciała: pole odkształceń na siatce szablonu CC0, karta liczb z zakresami, arkusz ośmiu dorosłych ciał z jednego kodu, blokada dla dzieci | M | E2b | `tools/blender/characters/{karta,bodybuild,bodywarp,bodymeasure,basewear,clothcheck,bodysheet}.py`, `chars/*/karta.json` |
| E3f (karty i wzór scalone 25.12; łańcuszki fartucha 26.12, „Fartuch na łańcuszkach”; został próbny płaszcz) | **materiały i luźne części (użytkownik, 24.12), przed E3d:** karty materiałów (grubość, ciężar, sztywność na zgięciu, tarcie), symulacja tkaniny w Blenderze jako wzór fałd i miara, łańcuszki kości w luźnych brzegach odpychane przez uda; próba na fartuchu Moriego; po niej osobny PR z próbnym płaszczem do kolan, na który Mori nie czeka | M | E3e | `tools/blender/garments/`, `materials/<klucz>.json`, `spring-bones.ts`, test w `packages/engine/test` |
| E3d | ruch tkanek miękkich dorosłych ciał z E3c: kości, sprężyny z objętości, tłumienie przez ubranie, pomiar przenikania w ruchu | M | E3c, E3f | `tools/blender/characters/karta.py`, `spring-bones.ts`, test w `packages/engine/test` |
| E3e (scalone 25.12, #2077) | moduł ubrań: element, połączenie, warstwa; biblioteka elementów i próba na jednym ubraniu z dwiema warstwami (koszula i fartuch Moriego) | M | E3c | nowe `tools/blender/garments/`, `garments/<klucz>.json` |
| E4 | ciało z siatki szablonu CC0 (skóra i ubranie podstawowe) z szyją dociętą do nowej głowy, dłonie z szablonu z wagami, koszula, spodnie, fartuch, buty, szkielet, eksport | L | E3b przyjęte przez użytkownika, E3e | `{template,build,body,dress}.py`, test w `packages/engine/test` |
| E6 | jeden atlas, rzut rysunku na ubranie, połączenie materiałów, pozostałe samogłoski | M | E4 | `tools/blender/characters`, `gen-mori-cyberpunk.glb` |
| E7 | Mori w grze z fryzurą A i kwestią o module słuchowym (przyjęte 23.12, tekst w `docs/decyzje.md`; test w `mori-opening.test.ts`), ocena użytkownika | S | E6, użytkownik | `models/{manifest.json,README.md}`, `credits.ts` |
| E8s | Seki, 27 lat, z wariantu 1 „Blisko dziś”: rysy, oczy i włosy bez zmian, płaskie plamy cienia zamiast gradientów, bez plamy nosa i smugi pod wargą, dorosłość z rysunku i światła, porty i szew, strój A „Ostatni kurs” (użytkownik, 22.12; dopracowywany, próba w `proby/gen22/stroj/ostatni-kurs`) | L | E4, E6, E7; zgoda na dopracowany strój | `chars/seki/`, `models/seki.vrm`, migawka NPR |
| E8a | Kaito z tego samego kodu: dowód różnorodności, biblioteka części, miary odróżnialności | M | E7 przyjęte | `chars/kaito/`, `parts.json` |
| E8b | po jednej postaci na PR: Ume, Ren, Oyaji, Kurosawa (garnitur, G-546; płaszcz po próbie z E3f), Genzō, Nao | M przy nowym szablonie, S przy znanym | E8a; od szóstego pliku ADR-0076 5a | `chars/<id>/`, manifest |
| E9 | poziomy zamożności jako parametr każdej części mechanicznej, bywalcy z poziomem z ręki | M | P1, E8a | `tools/blender/characters/mods/` (części, dawniej planowane w `mech.py`), `parts.json`, karty |
| E10 | kreator ubrań: karta, krój z obrysu ciała, grubość, eksport; hełm i kamizelka z ADR-0086 U1 i U2 na ośmiu ciałach z E3c | L | E3d, E3e, E4 | `tools/blender/garments/`, `app/public/garments/`, `garment-assets.ts`, `garment-addons.ts` |
| E11 | kurtka Hebi własnej roboty zamiast pliku niekomercyjnego, potem spodnie i reszta z 11 ubrań katalogu | M na partię | E10 | jak E10, `docs/assety-nc.md` |
| E12 | modyfikacje z ekwipunku: osiem wszczepów widocznych na Seki, poziom z klasy wszczepu, wycięcia w ubraniach | L | E8s, E9, E10 | `tools/blender/characters/mods/`, `parts.json`, `loadout.ts`, `AppearanceDescriptor` (zmiana kontraktu) |
| E5 | stały krok 1/60 s sprężystych kości, masy ragdolla z pliku | M | nic, nie blokuje E7 | `spring-bones.ts`, `ragdoll/skeleton.ts` |

**Dlaczego twarz jest przed ciałem:** to ona decyduje, czy postać jest sobą, próba pokazała, że da się ją zrobić, a użytkownik zobaczy ją w grze przed etapem L. Po E8b bez terminu: dalsze elementy z 19.12 (K1 fryzury, K2 dłonie z chwytami, K3 ubranie warstwami, K4 mimika, K5 akcesoria i implanty, K6 buty, K7 wersje dla tła w 512 px), styl `wampiry`. Dopisanie pliku generatora do pul tła zmienia `donorFiles`, bo pliki z pul zostają w pamięci na stałe.

### Wartości
| Wartość | Liczba | Źródło |
|---|---|---|
| trójkąty postaci nazwanej | do 20 000; z protezą całej ręki do 24 000 | 20 000: cel z 19.12; 24 000: propozycja bez pomiaru, dzisiejsza obsada ma 14 804–39 548 |
| głowa Moriego | twarz z szyją 3172, włosy do 3000, okulary i wszczep do 1200 | twarz: pomiar; reszta propozycja, próba miała razem 10 616 |
| ciało z ubraniem i dłonie | do 9500 i 2126 | `ganger.vrm` bez twarzy, włosów i dłoni ma 9474; dłonie: pomiar |
| proteza ręki od barku | do 4000 | pomiar 4884 (wersja 2: 4900) minus 800–1000 szacowanej oszczędności |
| materiały | do 5: `_SKIN` (z twarzą), `_HAIR`, `Tops`, `Bottoms` i jeden bez roli (oczy, mechanika, dodatki) | liczba uzgodniona z użytkownikiem 22.12; podział to propozycja bez próby: w próbie wyszło 17, `ganger.vrm` ma 15 |
| tekstura | jedna 1024 × 1024 px, 5,3 MiB w GPU, twarz co najmniej na 1/4 powierzchni | rozmiar z 19.12, pamięć policzona; podział to propozycja bez pomiaru |
| plik | do 1,6 MiB | po etapie 5b ADR-0076 zostaje 13,3 MiB paczki na 8 plików; wypiek niesprawdzony |
| przenikanie; stopy | do 1 cm w klipach gry; do 2 cm od podłogi | propozycja bez pomiaru; próba: łokieć 0 do 120°, przy ręce opuszczonej o 78° 13 mm, w wersji 2 7,6 mm |
| czytelność cechy | 8 mm z 3 m, 26 mm z 10 m | 3 piksele przy 1920 × 1080 i 80°, obliczone |

Zmierzona widoczność (piksele zmienione względem postaci bez modyfikacji, 3 / 10 / 25 m): ręka z głową 8140 / 601 / 71, kręgosłup z tyłu 5890 / 547 / 81, same gniazda głowy 201 / 13 / 1. Wersja 2: 10 817 / 771 / 87, 7521 / 676 / 103 i 1411 / 119 / 16. Drobne gniazda z 10 m znikają, a moduł w miejscu ucha jest tam małą plamą, więc Moriego z ulicy rozpoznaje się po sylwetce i fartuchu. Wszczepu z próby głowy nikt z tej odległości nie mierzył.

### Test przyjęcia
- **P1:** próg w „Zamożność a wszczepy”. **E0:** test obsady pada dziś na Archiwistce, po zmianie przechodzi; zrzut dzieci i czterech mężczyzn; złoty hash bez zmian. **E2b:** warunki z tabeli narzędzi; ta sama cecha (pas na linii włosów `ganger.vrm`) wygląda tak samo w podglądzie i w klinice.
- **E3:** SVG przechodzi walidację, cytaty z karty istnieją, dwa przebiegi dają te same bajty. **E3c:** obwody zmierzone na siatce różnią się od karty do 1 cm; skrajne wartości biustu, bioder i brzucha bez samoprzecięć i dziur w ubraniu w klipach stania, chodu i biegu; karta dziecka z inną budową odrzucona; wartości domyślne dają te same bajty co szablon; osiem ciał obok siebie ocenia użytkownik. **E3b:** `blink` i `a` działają w podglądzie bez rozciągania brwi i szpar w ustach; ślepa ocena wybiera nową głowę wobec dzisiejszej w obu kolejnościach; użytkownik ocenia zrzut z kliniki i kadr obok Seki. Za jego zgodą głowa na starym ciele może wejść do gry od razu.
- **E4:** test silnika na pliku z repo (działa w CI bez Blendera): kości i dłonie znalezione, najwyżej 4 wagi o sumie 1, trójkąty w limicie, w klipach stania, chodu, biegu, prostego i upadku przenikanie do 1 cm; w podglądzie bez kresek na szwach.
- **E6:** `readVrmExpressions` oddaje `blink` i pięć samogłosek; zmiana `dress.top` zmienia kolor góry, skóra zostaje; najwyżej 5 materiałów i 1,6 MiB; żaden kolor bazowy nie jest czarny (G-474).
- **E7:** plik generatora i `ganger.vrm` dają postać, brak pliku daje zapas `ripperdoc`; `credits.test.ts`; `models.spec` do 651 wywołań i 222 siatek bez podnoszenia. Użytkownik porównuje zrzuty „dziś” i „nowy”. Odrzucenie zostawia dzisiejszy wpis.
- **E3f:** fartuch w trzech wersjach obok siebie (stałe wagi, łańcuszki, wzór z symulacji) w staniu, chodzie, biegu, zwrocie, siadzie i kucaniu; łańcuszki nie gorsze od stałych wag w żadnej klatce, licząc widoczne pole spodni przed płachtą; ten sam ruch przy 30 i 60 klatkach w granicy 2 mm; brak drgań w bezruchu; koszt na postać zmierzony, z odległością wyłączenia i wersją stałą na telefon; użytkownik ogląda film i wybiera. **E3d:** w staniu ruch poniżej 1 mm; w biegu, skoku i lądowaniu żaden wierzchołek ciała nie wychodzi przed ubranie na ośmiu ciałach; ten sam wynik przy 30 i 60 klatkach w granicy 2 mm; karta dziecka z kością tkanki miękkiej odrzucona; nagranie ogląda użytkownik. **E10–E12:** na ośmiu ciałach z E3c i na Seki żaden wierzchołek ciała nie wychodzi przed ubranie w staniu, chodzie, biegu, siadzie i celowaniu; ubranie po zdjęciu nie zostawia ukrytych części; każda para modyfikacja i ubranie z katalogu ma wynik „zakrywa” albo „wycięcie” sprawdzony testem; zrzut z gry ogląda użytkownik. **E8s:** niezależny sędzia poznaje Seki na zrzucie z 3 m i na samej twarzy bez włosów; ubrania z ekwipunku (kurtki, spodnie, kamizelki, hełm) leżą bez przenikania w staniu, chodzie, biegu i kucaniu; ruch włosów jak dziś; zgoda użytkownika na zrzucie z gry. **E8a:** Kaito i Mori obok siebie; użytkownik mówi, że to dwie różne osoby. Bez tego nie ma trzeciej. **E8b (każda postać):** warunki E3b, E4, E6 i E7 na jej pliku, trafiony wiek i rola z tabeli celów, zgoda użytkownika na zrzucie z gry; po ósmej test rozpoznania 8 portretów i 8 sylwetek.
- **E9:** próg z P1 powtórzony na postaci w grze. **E5:** końcówki włosów po 1 s przy 30 i 60 kl./s różnią się do 1 mm; plik bez `extras` działa jak dziś.

### Przypadki brzegowe
- Plik się nie wczyta albo jeszcze idzie: figura riga, potem zapas roli. Rozmowa działa w obu. Gra losuje klip stania, więc zdjęcia porównawcze robi się w ustalonej pozie.
- Ręka przy ciele: powyżej 70° siłownik wchodził w pachę (wersja 1), a w wersji 2 skorupa wchodzi w koszulkę. Skrócić skorupę albo zmienić jej kształt; ogranicznika animacji nie dodajemy.
- Gęsta mechanika z 10 m zlewa się w czarną plamę, gdy kreska ma stałą grubość. Mniej krawędzi w geometrii, reszta w teksturze.
- Niesprawdzone: kabel między głową a szyją przy obrocie i w upadku, chwyt broni i telefonu protezą (próba przed Renem i Oyajim).

### Zapis i złoty hash
Bez zmian: wygląd jest polem widoku. E0 dotyka `sim/src/content/cast.ts`, więc autor potwierdza hash. Migawka NPR zmienia się w E7 i E5 i wymaga obejrzenia. Zamożność tłumu jest poza tym ADR-em.

### Czego nie wiadomo
- Czy głowa B wygląda w grze tak jak na arkuszu: „jak w grze” to przybliżenie bez świateł sceny. Rozstrzyga E3b. Czy zmiana liczb w karcie daje drugą, wyraźnie inną osobę: rozstrzyga E8a.
- Czy jedna tekstura 1024 px wystarczy na twarz w rozmowie. Zapas: osobne 1024 px na głowę, czyli 10,7 MiB na postać i mniej postaci naraz w limicie z ADR-0076.
- Czy własne pasma włosów zmieszczą się w 3000 trójkątów i nie wyjdą jak czepiec. Zapas: włosy szablonu na nowej czaszce. Trójkątów postaci nie liczy żadna bramka CI. Limit w `perf-budgets.json` dopiero po pomiarze Moriego.
- **Poza tym ADR-em (osobne pozycje):** prędkość chodu i wysokość oczu z danych postaci, klipy chodu osoby starszej, wózek, dziecięca bryła kolizji (G-518), miny i patrzenie na rozmówczynię, wszczepy na figurach tłumu.

## Reguła stopu
Obieg to budowa, liczby, arkusz i poprawka. Liczby obiegów są propozycją: w próbach czytelna głowa wyszła w 2. obiegu, a najlepsza w 7.
- **3 obiegi:** niezależny agent nie odgaduje roli i wieku z portretu. Wracamy do karty i rysunku, bez dalszego poprawiania siatki.
- **8 obiegów na element albo 3 kolejne bez wygranej w ślepej ocenie:** koniec prac nad tym elementem. Autor oddaje najlepszą wersję z dziennika i listę wad.
- **2 odrzucenia tej samej postaci przez użytkownika:** generator przestaje ją robić.
- **Zamienniki części, w tej kolejności:** głowa: droga A na `ganger.vrm` albo `base-female.vrm`, potem głowa CC0 z rysunkiem zmarszczek i zarostu; ciało i dłonie: siatka z plików CC0; mechanika: wersja w teksturze (kręgosłup 1224 trójkątów zamiast 5448).
- **Zamiennik całej postaci:** dzisiejszy plik VRoid po E0, z gotową modyfikacją jako dodatkiem na kości; przy postaci kluczowej dla fabuły, za zgodą użytkownika, płatny model albo usługa jako bryła odniesienia (np. Meshy, 20 USD za miesiąc, cena z 22.12).
- **Stop dla całego generatora:** gdy Mori i Kaito skończą na zamienniku, nie zaczynamy trzeciej postaci. Zostają E0, części mechaniczne jako dodatki do plików VRoid i podgląd, a ADR idzie do archiwum z tym wnioskiem.

## Pytania do użytkownika
Wszystkie mają odpowiedź.
1. **Styl obok obsady VRoid** (decyzja 7.11: „spójny styl VRoid”). Nowy Mori ma oko 2,9 × 0,8 cm, a dzisiejszy 3,7 × 2,1 cm; obok Seki wyglądają jak dorosły i nastolatka z dwóch filmów. **Rekomendacja:** nowe postacie od razu w nowym stylu, Seki bez zmiany modelu, wspólne cieniowanie z pytania 3, a po ósemce ocena, czy odświeżyć Seki. Część o Seki czeka na wynik próby jej twarzy w trzech wariantach. Skutek: przez czas budowy ósemki dwa style w jednym kadrze. **Odpowiedź (22.12): nowy styl dla całej obsady, stopniowo, razem z Seki.** Jej twarz: najpierw „Pośrodku”, potem zmieniona na „Blisko dziś” (22.12). Kolejność: Mori, Seki, Kaito, reszta. Zastępuje decyzję z 7.11 i rekomendację „Seki bez zmiany modelu”.
2. **Włosy z szablonu** (decyzja 22.12). Szablon to 408 trójkątów z namalowaną fryzurą, zrobionych pod inną czaszkę. **Rekomendacja:** własne pasma, do 3000 trójkątów, wybór na arkuszu z E3b. Skutek: E3b trochę dłuższe, a włosy trzeba jeszcze poprawić, bo dziś z przodu wyglądają jak czepiec. **Odpowiedź (22.12): tak.** Własne pasma, wybór na arkuszu; dłonie z szablonu zostają.
3. **Cieniowanie postaci w całej grze.** Dzisiejszy shader rozjaśnia twarz od kamery i gubi płaty cienia. Mapa cienia twarzy, słabsze dopełnienie i chłodne światło z tyłu zbliżają do grafik nawet Seki bez zmiany modelu (ocena okiem na arkuszach). Kierunek użytkownik już wskazał 22.12; otwarta jest zgoda na zmianę w całej grze. **Rekomendacja:** tak, osobnym ADR-em, po próbie w prawdziwym renderze i zrzucie z E3b. Skutek: zmienia się wygląd wszystkich postaci i migawka NPR. **Wynik próby w pełnej grze (22.12):** zmiana samych ustawień odpada (kolory dalej złe, noc nieczytelna: twarz Seki 97 → 49); zmiana shadera oceniona przez niezależną kontrolę na 7/10 (dziś 3/10), twarz Seki w nocy 87, koszt ok. +7% czasu procesora przy szumie ok. 6%, GPU niezmierzone. Główna przyczyna złych kolorów: tekstury postaci są dekodowane z sRGB i nie kodowane z powrotem. Do strojenia: szara twarz w cieniu dnia (155 → 88) i słaby wpływ neonów. Niesprawdzone: ruch, pełne słońce, tłum z bliska, ubrania barwione, wnętrza poza kliniką. Przed zmianą trzeba podzielić `toon-shader.ts` (566 linii przy limicie 500). **Odpowiedź (22.12): budować za przełącznikiem i pokazać film.** Szczegóły w ADR-0142; włączenie dla gracza po osobnej zgodzie.
4. **Ciało z siatki szablonu zamiast z listy części** (polecenie z 19.12: każda część osobno). **Rekomendacja:** skóra i ubranie podstawowe z siatki CC0, a głowa, mechanika, dodatki i stroje dalej z listy części. Skutek: bez szwów manekina i gotowe wagi; w próbie taka postać z protezą i gniazdami miała 18 088 trójkątów. Cena: tułów zależy od pliku dawcy. **Odpowiedź (22.12): tak.** Zmienia ustalenie z 19.12.
5. **Modyfikacje ośmiu postaci** z tabeli wyżej. **Rekomendacja:** przyjąć, razem z Ume i Nao bez wszczepów. Skutek: krótkie wzmianki w dialogach, osobnym PR-em narracji. **Odpowiedź (22.12): tak.** Tabela przyjęta w całości.
6. **E0 przed generatorem.** **Rekomendacja:** tak; dzieci dziś noszą odkryty strój dorosłej, a 20 mężczyzn pomarańczowy krawat szkolny. Skutek: zmiana wyglądu kilkunastu osób małym PR-em. **Odpowiedź (22.12): tak.** E0 idzie od razu.
7. **Seki.** Mori dał jej „dwa porty na karku, trochę chromu tam, gdzie było mięso” (`m3-echo.ink:100`), a na modelu portów nie ma, choć gracz ogląda ją od tyłu. **Rekomendacja:** po E3b dodać porty z tych samych części, a o reszcie jej wyglądu zdecydować po próbie twarzy. Skutek: migawka NPR do obejrzenia i sprawdzenie włosów oraz kołnierzy. **Odpowiedź (22.12): tak.** Dwa niesymetryczne porty na karku i szew za ucho; dojrzalszy strój zamiast mundurka powstaje osobnym projektem do wyboru użytkownika.

## Czego brakowało w pierwotnym pomyśle
- **Kto ma powstać i po czym go poznać.** Procent mówi tylko, czy model pasuje do rysunku. Twarzy, wieku i min sylwetka nie widzi, a rozmowa z nich żyje. **Ocena w obrazie gry i w ruchu,** sędzia inny niż autor i moment, w którym przestajemy.
- **Seki:** najczęściej widoczna postać gry, a pomysł jej nie obejmował (pytanie 7).
- **Frakcje i pamięć:** Hebi i Kagami biorą dziś ludzi z jednej męskiej puli, bez mundurów; poziom „służbowy” dałby im wspólny znak. Bez etapu 5a z ADR-0076 szósty własny plik nie mieści się w limicie.
- **Powód w fabule:** proteza bez historii jest ozdobą, dlatego karta wymaga cytatu albo zatwierdzonej propozycji.

## Wzorzec
Arkusz modelu z rzutami i analiza przez syntezę (render, porównanie, poprawka); powłoka wizualna (Laurentini, IEEE PAMI 1994) tłumaczy, czemu sylwetki nie widzą wklęsłości; IoU i odległość chamferowa (Barrow i in., IJCAI 1977). Rzeźba z siatki sterującej i normalne przeniesione z gęstej siatki. Skinning liniowy, springBone VRM, ragdoll na werletach (Jakobsen, GDC 2001) ze stałym krokiem. Rzut tekstury z kamer (Segal i in., SIGGRAPH 1992). Preset i poziom wykonania jako dane (Type Object, Nystrom). Sylwetka i kontrast na wysokości piersi jako znak postaci (Team Fortress 2, GDC 2008). Ślepe porównanie parami z zamianą stron (GPTEval3D 2024). Powtarzalne budowanie.

## Konsekwencje
- Pierwszy widoczny wynik jest wcześniej: głowa w klinice już po E3b. Nowe postacie odejdą wyglądem od obsady VRoid. Bez pytań 1 i 3 ta różnica zostanie.
- Każda mina głowy B jest do napisania, a zmiana kodu głowy dotyka wszystkich postaci, więc ich pliki i arkusze trzeba wtedy przebudować i porównać.
- Pamięć spadnie dopiero, gdy znikną pliki dawców; do tego czasu każda postać dokłada 5,3 MiB. E5 zmienia ruch włosów całej obsady i migawkę NPR.
