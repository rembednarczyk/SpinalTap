# Katalog modyfikacji ciała do generatora postaci (ADR-0132, rozszerzone E9)

Stan na 22.12: projekt, wersja 2 po niezależnej krytyce (co z niej przyjęto i czego nie, rozdział 13). Nic z tego katalogu nie zostało jeszcze zbudowane ani zmierzone poza częściami z dwóch prób (ręka w czterech poziomach oraz ucho, panel skroni i kręgosłup v2).

- **Fakt** ma plik i linię albo raport próby. Wszystko inne w tym dokumencie to **propozycja**, także wymiary, trójkąty i czytelność z 10 m.
- Skróty: `rnd/` = `packages/engine/src/renderer/`, `npr/` = `packages/engine/src/npr/`, `sim/` = `packages/sim/src/`, `P/` = `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/`. `S/` = katalog nad `P/`. L i P to lewa i prawa strona ciała.
- Dane do budowy są w `P/katalog/katalog.json`. Opisy kart w rozdziale 4 powstają z tych samych danych (`P/katalog/scalenie/buduj.py`), więc plik MD i JSON się nie rozjadą, dopóki zmienia się dane, a nie wynik.

## 1. W skrócie

1. **61 pozycji:** 40 elementów, 12 protez częściowych, 9 całych. Każda ma cztery poziomy, a dwie pary dzielą poziom 4, więc różnych wykonań jest 242. Różnych brył jest mniej, 212: `reka-powlokowa` i `noga-powlokowa` mają na wszystkich poziomach jedną siatkę w innym wykończeniu, a sześć pozycji to rysunek na skórze. Liczba 212 mówi, ile jest do zbudowania.
2. **Jeden zestaw:** osiem rodzajów części, jeden atlas, jeden materiał. Poziom to zestaw liczb i nazw w danych. Budowniczy nie zna numeru poziomu.
3. **Pierwsza partia (K1)** to trzy pozycje: noga, głowa i plecy (`noga-ploza`, `pokrywa-ciemienia`, `stelaz-plecowy`). Żadna nie wymaga zmian w silniku. Reszta planu jest liczona od nowa po zmierzeniu, ile K1 naprawdę trwała.
4. **Tłum z generatora:** jedna wspólna siatka i jedna tekstura kości, składanie osób z części w grze. O wykonalności rozstrzyga próba T0 na telefonie, którą można zrobić przed biblioteką części (zlecenie: `S/brief-tlum-proba.md`).
5. **Najsłabsze miejsca:** pamięć i rozmiar paczki (tłum nie wejdzie bez kompletu 512 px na telefonie, a biblioteka zajmie ok. dwa razy więcej, niż zostało w paczce), zapas trójkątów na telefonie w jakości `low` prawie zerowy, czytelność nóg i twarzy oceniona tylko z wymiarów.

## 2. Wspólny zestaw

**Osiem rodzajów części:** `kolnierz`, `skorupa`, `przegub`, `silownik`, `kabel`, `port`, `plyta`, `oprawa`. Dłoń, stopa i kręgosłup są złożeniami z tych części. Bryły bazowe istnieją w `P/modyfikacje/v2/bryly.py` (fakt).

**Dwie drogi budowy.** Mechaniczna dla poziomów 1–3. Z siatki zdrowego ciała, z jej wagami, dla `reka-powlokowa`, `noga-powlokowa` i dla kołnierzy poziomu 4. Pozostałe pozycje na poziomie 4 zachowują bryłę, a kołnierz i osłony dostają kolor skóry i złotą opaskę.

**Osiem rodzin kształtu kończyn.** Różni je bryła, a nie malowanie:

| Rodzina | Po czym ją poznać | Główny użytkownik |
|---|---|---|
| Blok | pełny, kanciasty, szerszy od zdrowego | ochrona, służby, dokerzy |
| Żebro | dwie szyny i pusty środek | studenci, warsztaty |
| Resor | wstęga albo łuk bez objętości | kurierzy, scena |
| Imadło | walec bez zwężenia, masa na końcu | port, magazyn |
| Rewolwer | jeden gruby pierścień albo skrzynka z boku | technicy, serwis |
| Powłoka | obrys zdrowej kończyny, zdradza ją odcień i opaska | biura, scena |
| Cięgno | cienki trzon i taśma, bez prądu | starsi, bezrobotni |
| Harmonia | karbowany wąż równej grubości | praca w wodzie |

Elementy głowy i tułowia używają tych samych nazw oraz trzech dodatkowych: Port, Oprawa i Rysunek.

**Cztery poziomy** (wartości wspólne; karta dopisuje tylko swoje):

| Parametr | 1 z odzysku | 2 seryjny | 3 służbowy | 4 na miarę |
|---|---|---|---|---|
| styk z ciałem | klamry i blizna 6–10 mm | pierścień na 2–4 śrubach | uszczelka 4 mm, bez śrub | opaska 12–30 mm albo linia 2–3 mm |
| szczelina | 8–12 mm, widać środek | 4–5 mm | do 1 mm | zakryta |
| części z innego kompletu | 1–2 | 0 | 0 | 0 |
| obrys | krzywy o 6–12°, +8 mm z jednej strony | wzorzec | ścięte krawędzie, płyty zlane | obrys ciała |
| znak | zdrapana tabliczka albo mazak | marka 6–9 mm | numer 12–60 mm na jasnym pasie | trzy złote kropki, ukryte |
| kolory (fakt z próby, `P/poziomy/parametry.py:41`) | zieleń `#5f7f78`, rdza | szary `#bcc0bb`, pomarańcz `#d9622b` | granat `#3b618f`, pas `#d5dbe0` | skóra ze złotem `#c79a4b`; porcelana u nielicznych |
| zużycie | 1,0 | 0,6 | 0,3 | 0 |

Złoto pojawia się tylko na poziomie 4. Porcelanę wybiera reguła osoby (najwyżej co dziesiąta osoba z poziomem 4), więc nie jest osobną pozycją.

**Kości.** Pozycje używają kości, które plik postaci już ma. Kości odciętej ręki albo nogi zostają w pliku, bo bez nich gra odrzuca model (fakt, `rnd/model-rig.ts:77-107`). Kości `J_Mod_*` nikt w grze dziś nie obsługuje, więc żadna karta na nich nie polega. Tułów jest dziś w grze jedną sztywną bryłą, a stopa sztywna z podudziem (fakt, `rnd/model-rig.ts:12`).

**Nowe gniazda** względem projektu technicznego: `ciemie` i `bok`. Reszta kart mieści się na jego liście.

**Czym różnią się poziomy.** Sąsiednie poziomy 1–3 każdej karty z bryłą różni co najmniej jeden wymiar bryły: o 8 mm, a w kartach dużych o 26 mm (3 piksele z 10 m). Zapis jest w polu `roznica_bryly`, a budowanie katalogu przerywa się, gdy brakuje. Kolor i zużycie są dodatkiem. Zmierzone mm to wymiar w danych; czy widać je z 3 m, rozstrzyga arkusz (rozdział 8).

**Bez udawanych mechanizmów.** Siłownik, amortyzator ani sprężyna nie pojawiają się tam, gdzie nic nie pchają. Prawdziwy siłownik ma sworznie na dwóch kościach; dziś ma go tylko lewa `reka-zebrowa` na poziomach 1 i 2 (pole `silowniki`). Nogi mają sztywne kolumny ze śrubami regulacji, bo stopa w grze jest sztywna z podudziem.

**Miejsca cięcia ubrań.** Ubranie wolno przeciąć tylko w dziesięciu miejscach: `bark` (szew rękawa); `nad-lokciem` (krótki rękaw); `nadgarstek` (mankiet); `kark` (tył kołnierza); `mostek` (rozpięcie z przodu); `lopatki` (dwa pola na plecach); `bok` (pole nad pasem, L i P); `nad-kolanem` (krótka nogawka); `srodek-podudzia` (nogawka podwinięta); `kostka` (nogawka nad kostkę). Każdy krój ma tam podział siatki i gotowy brzeg, a gra albo generator włącza lub wyłącza kawałki. Karta wskazuje miejsca z listy (pole `miejsca_ciecia`), własnego otworu nie rysuje. Rzeczy na głowę, okulary, szal i plecak nie mają wycięć: albo pasują, albo para się wyklucza.

## 3. Rozstrzygnięte sprzeczności

| Spór | Rozstrzygnięcie | Dlaczego |
|---|---|---|
| Liczby tłumu: brief 12/8/4 i 60 m, projekty podają inne | 32/18/6 na kafel, zasięg 90/70/40 m | fakt: `sim/content/crowd.ts:30`, `rnd/babylon-renderer.ts:100`; brief powtarza starszą wersję z ADR-0041 |
| Telefon: profil `low` (projekt trików) czy `high` (projekt tłumu) | Liczymy `high`, `low` jest zapasem | fakt: domyślna jakość jest `high` także na dotyku (`packages/ui/src/store/ui-vm.ts:475`) |
| Obrys modeli „6 mm” w trzech projektach | Pliki postaci nie mają dziś bryłowego obrysu, kreskę robi osobny przebieg w `medium` i `high`. Tłum ma iść tą samą drogą; w `low` cienki obrys tylko blisko | fakt: `rnd/model-library.ts:310-312` (`outline ?? false`), `npr/quality.ts`. Mniej o ok. 2 wywołania. Do sprawdzenia w T0 |
| Czy szczeliny widać z 10 m | Karta nie może liczyć na szczelinę węższą niż 26 mm | reguła briefu; kreska jeszcze ją zwęża |
| Tłok przez staw: kości w silniku, nieruchoma szyna czy zwykłe wagi | Domyślnie zamknięty bęben. Siłownik na wagach do 120° jako próba w K7, tylko na lewej ręce i tylko w `reka-zebrowa` | rachunek z projektu technicznego daje rozjazd 4 mm do 120° i brak rozwiązania dla 150° |
| Szczęki co 120° czy szczypce | Dwie równoległe szczęki na palcu wskazującym i serdecznym, naprzeciw szczęka stała na kości dłoni | rachunek na osiach z `rnd/finger-curl.ts:51-69` (`P/katalog/poprawki/szczeki.txt`): przy trzech szczękach co 120° końce rozchodzą się z 30 do 65–78 mm; w układzie z karty prześwit maleje 64, 50, 35, 18, 0 mm. Kciuk gry zgina się w poprzek, więc nie może być szczęką |
| Po której stronie dawać protezę ręki | Lewa domyślnie. Osoba z parasolem dostaje dużą modyfikację na nodze, głowie albo plecach | fakt: w pozach tłumu lewy łokieć nie przekracza 112°, a prawy dochodzi do 143° przy telefonie i 135° przy papierosie i piciu (policzone z `rnd/activity-poses.ts`, `P/katalog/scalenie/lokcie.txt`). Parasol jest zawsze w lewej (`rnd/crowd-pose.ts:119-120`) |
| Czy potrzebna jest wiedza o czynności osoby | Nie na start, bo lewa ręka mieści się w każdej pozie tłumu | wynika z wiersza wyżej; nowe pole kontraktu potrzebne jest tylko do reguły sąsiedztwa i decyduje o nim Architekt |
| Osłona od strony ciała | Najwyżej obrys zdrowej ręki, masa na zewnątrz. Przenikanie liczymy względem zdrowej kończyny tej samej osoby | fakt: w próbie osłona wchodziła w tułów na 18–19 mm (`P/poziomy/raport.md`), a na `base-female.vrm` zdrowa dłoń już dziś wchodzi w spódnicę |
| Wersje odległości: trzy (A, B, C) czy cztery (L0–L3) | Cztery, z progami w pikselach. Karta ma gęstość jako liczbę, więc czwarta wersja to czwarty wiersz danych | zasięg 90 m potrzebuje wersji lżejszej niż dla 25 m |
| Próg zmiany wersji: pół piksela czy jeden | Przyjęcie: do 1 piksela i film oceniony na ślepo. Pół piksela jest celem | 3,5 mm z 8 m przy 4 tys. trójkątów nie ma potwierdzenia w żadnej próbie |
| Kiedy część może zniknąć | Drobna i średnia, gdy jej dłuższy wymiar ma mniej niż 2 piksele (metry = mm / 1,75). Zero trójkątów w L3 ma tylko część, która znika do 45 m. Duża nigdy, a każda proteza zostawia w L3 co najmniej 40 trójkątów. Rysunek na skórze przechodzi daleko w kolor wierzchołków | zakaz gubienia dużej modyfikacji z briefu; w wersji 1 znikały dłonie i stopa, a `sciezki` i `antena` miały zero trójkątów mimo progu 91–103 m |
| Progi widoczności: 90 pikseli czy 120 i 400 | Próg z wymiaru karty: 30% pola znaku (rozdział 8) | jedna liczba dla ręki i dla gniazda zawsze jest zła dla jednego z nich |
| Trójkąty ręki: rozpis 3360, próba 4776 | Karta ma dwa rozpisy: z projektu i `spodziewane_trojkaty` (×1,4 dla brył, ×1 dla rysunku i siatki z ciała). Od spodziewanych liczą się L1–L3 i limit 4000 | `P/poziomy/tmp/liczby-po.txt`: 4776 / 3360 = 1,42 |
| Ile naraz w tłumie | Jedna duża i dwie drobne, albo jedna średnia i dwie drobne, rzadko dwie średnie i drobna | projekty różniły się o jedną średnią; wybrałem wersję z zestawami, bo da się ją sprawdzić automatycznie |
| Brak jednego poziomu w pięciu kartach | Każda karta ma cztery poziomy. Dodane: `reka-ciegnowa` 3, `noga-podporowa` 4, `listwa-ledzwiowa` 4, `stelaz-plecowy` 4, `tusz-reaktywny` 3 | dodane wykonania mają własny użytek, np. futerał instrumentu zamiast skrzynki |
| Naramiennik w dwóch projektach | Jedna karta `plyta-barku`; naramiennik protezy jest częścią `reka-plytowa` | ta sama bryła 150–165 × 120–130 mm |
| Atlas: osobny dla modyfikacji czy wspólny z tłumem | Jeden układ pól. Nazwani mają go jako arkusz 1024, tłum jako ćwiartkę atlasu ubrań (512 na telefonie) | osobny arkusz w tłumie rozbiłby jedno wywołanie |
| Pamięć na telefonie: 2 × 1024² | 1024² na ubrania i modyfikacje oraz 1024 × 512 na twarze, ok. 8 MiB; do tego telefon na każdej jakości bierze obsadę 512 px (rozdział 10.7) | z obsadą w oryginale (299,0 MiB, ADR-0076) nie mieści się żaden atlas |
| Sprzeczność ADR-0076: „`medium` i `high` zostają przy oryginałach” (w. 141) i „telefon powinien domyślnie brać komplet 512 px”, jeśli nie wytrzyma (rozdział „Czego nie wiadomo”) | Telefon bierze komplet 512 px, komputer oryginały | mniejsza ingerencja niż wyrzucanie dawców VRoid w trakcie gry; decyzję i zmianę ADR-u podejmuje Architekt |
| Kolor: wierzchołek czy tekstura | Numer roli w wierzchołku. Plik postaci zamienia go na pole próbki, bufor tłumu na kolor z palety | fakt: kolory wierzchołków z plików VRM są dziś odrzucane (`rnd/model-library.ts:420`) |
| Świecenie | W tłumie działa jak dziś przez alfę wierzchołka. W plikach postaci potrzebuje zmiany silnika, dlatego skóra świecąca jest w K13, a lampki reszty kart najpierw są tylko kolorem | fakt: `npr/toon-shader.ts:351-355` |
| Czyja jest dłoń z ekranem i para skośnych portów | Dłoń Rena i układ portów Seki są tylko ich; tłum ma szyję i przedramię oraz inny układ | rozpoznawalność ośmiorga z ADR-0132 |
| Pręt anteny 10 mm, płoza 9 mm | 14 mm z podstawą 34 × 44 mm; 16 mm | z 10 m piksel ma 8,7 mm, cienka krawędź by migotała |
| Miejsce kodu: `parts.json` i `mech.py` (ADR) czy `mods/` | `tools/blender/characters/mods/` | mniej kolizji z E3, E4 i E6; wymaga poprawki wierszy E9 i E12 w ADR, decyduje Architekt |

**Nowe wobec projektów:** `karwasz-plytowy` i `uchwyt-narzedzi` (były tylko w przepisach mieszkańców) oraz `orteza-nogi`. Orteza jest potrzebna, bo prawie każda proteza nogi wymaga krótkiej albo podwiniętej nogawki, a większość ludzi na ulicy ma długie spodnie.

**Rezerwa:** `lokiec-krazkowy` (ginie pod rękawem), `przodostopie-listwowe` (z 3 m jak stopa płytowa), `filtr-szyjny` (szczeliny nieczytelne), `zebra-listwy` (widoczne tylko w rozciętej bluzie), `przewod-do-pasa` (próba pokazała rozciąganie 2,1–2,9 raza).

**Kody z przepisów mieszkańców:**

| Kod | Pozycja |
|---|---|
| `reka-bark/pancerna` | `reka-plytowa`, cięcie `bark` |
| `reka-bark/na-miare`, `reka-lokiec/na-miare`, `reka-lokiec/porcelanowa` | `reka-powlokowa` poziom 4 |
| `reka-lokiec/robocza`; `reka-lokiec/pancerna` | `reka-robocza`; `reka-plytowa`, cięcie `lokiec` |
| `przedramie/robocza`; `przedramie-plyty` | `chwytak-trojpalczasty` albo `przedramie-bebnowe`; `karwasz-plytowy` |
| `dlon/robocza`; `palce-2`, `palce-3`, `palec-sonda` | `dlon-plytowa`; `palce-mechaniczne` |
| `noga-podudzie/sportowa`, `noga-stopa/sportowa` | `noga-ploza`; u dostawcy także `stopa-plytowa` |
| `noga-kolano/szkieletowa`; `noga-biodro/pancerna` | `noga-zebrowa`; `noga-plytowa`, cięcie `biodro` |
| `kark-listwa`; `gniazdo-kark`, `port-kark` | `wtyk-glowny` z `kostka-danych`; `porty-karku` |
| `ucho-sluchawka`, `skron-odbiornik` | `ucho-cewka` |
| `skron-linia`; `skron-antena`; `port-zuchwa` | `panel-skroni` poziom 4; `antena`; `pole-gniazd` |
| `sprzet-lupa`; `obojczyk-plyta`; `gardlo-glosnik` | `szyna-skroniowa` z okularem; `klapa-mostka`; `obrecz-szyi` albo `krtan-glosnia` |
| `zebra-chlodzenie`; `gardlo-filtr` | `chlodnica-lopatkowa`; `krtan-glosnia` |
| `sciezki-przedramie`; `kregoslup-segmenty` | `sciezki`; `kregoslup` |
| `szew-naprawczy` | ślad naprawy, parametr każdej karty |

**Ośmioro nazwanych (tabela z ADR-0132, w. 95–104, przyjęta przez użytkownika, w. 254):** Mori `ucho-modul` poziom 2 (z własnym kablem do dwóch portów na szyi i własnymi przeróbkami), Kaito `panel-skroni` poziom 3 (po dawnym pracodawcy, numer zdrapany), Ume bez wszczepu, Ren `panel-skorny` poziom 1 (na dłoni, tylko on), Oyaji `reka-plytowa` poziom 1 (ze złomu, który skupuje), Kurosawa `lata-skory` poziom 4 (wariant linii przy szyi oraz perłowe końce dwóch palców (palce-mechaniczne, poziom 4)), Genzō `oko-oprawa` poziom 2 (wariant „tubus z drona”, niezależny od poziomu), Nao bez wszczepu, nosi gogle i deck.

## 4. Pozycje

Każda karta: rodzaj, rodzina, wielkość, partia; miejsce i strona; budowa; cztery poziomy; liczby. Trójkąty podaję dla najbliższej wersji, dla poziomów 1/2/3/4: najpierw rozpis, potem wartość spodziewana w budowie. Czytelność z 10 m jest przewidywaniem z wymiarów. Na poziomie 4 większość pozycji celowo przestaje być widoczna z 10 m, bo bogaty chowa; zamożność niosą wtedy strój i postawa.

### Ręka (15)

**1. `palce-mechaniczne`, Palce mechaniczne / Mechanical fingers.** Element, Żebro, drobna, K3. Jeden do trzech palców; L albo P.  
Trzy człony o boku 11 mm na sworzniach w osiach kości palca, na opasce kłykci 14 mm. Cięgno po grzbiecie chowa się pod listwą. Dłoń zostaje zdrowa. Warianty: dwa skrajne palce; kciuk, wskazujący i środkowy; sonda: długi wskazujący z końcówką 9 mm, ostatni staw sztywny.  
Poziomy: **1** jeden palec krótszy i owinięty taśmą, drugi z innego zestawu; **2** równe szare człony, miedziane opuszki; **3** czarne tulejki bez przerw, szeroka opaska kłykci 26 mm z numerem; **4** skóra i dwa złote pierścienie, perłowe opuszki.  
Trójkąty 420/380/290/230 (rozpis), spodziewane 590/530/410/320. Z 10 m: nie, poziom 4 nie (widać dopiero z 3 m i w rozmowie). Ubranie: wyklucza: rękawiczka; rękaw: dowolny. Czynności: sonda w prawej ręce: bez broni krótkiej.  
Kto: technik Tessen, technik sieci, sprzedawca, pielęgniarka, ludzie sceny, student. Powód: prasa, szkło, roleta straganu; pomiary w pracy.

**2. `dlon-plytowa`, Dłoń płytowa / Plated hand.** Proteza częściowa, Blok, średnia, K3. Dłoń; L albo P.  
Cięcie 25 mm nad nadgarstkiem. Bęben nadgarstka Ø 44 mm, dłoń z dwóch płyt, pięć pełnych palców. Wnętrze dłoni zostaje w odległości zdrowej, bo punkt chwytu w grze jest stały (loadout.ts:36). Warianty: zwykła; kuchenna: gładka, bez szczelin, ceramiczne wnętrze.  
Poziomy: **1** bez osłony grzbietu, widać trzy cięgna, jedna płyta z innej ręki; **2** jedna szara płyta grzbietu i marka; **3** płyta zlana z kłykciami, numer 30 mm; **4** skóra bez linii papilarnych i złota opaska, porcelana u nielicznych.  
Trójkąty 2280/2040/1590/1220 (częściowo z próby), spodziewane 3190/2860/2230/1710. Z 10 m: słabo, poziom 4 słabo (ciemniejsza dłoń z jasną płytą 60 × 70 mm). Ubranie: wyklucza: rękawiczka; rękaw: do nadgarstka; cięcie: `nadgarstek`.  
Kto: kucharz, mechanik, ochroniarz, ratownik. Powód: oparzenie, maszyna.

**3. `dlon-zebrowa`, Dłoń żebrowa / Ribbed hand.** Proteza częściowa, Żebro, średnia, K3b. Dłoń; L albo P.  
Pięć promieni śródręcza Ø 8 mm zbiega się w kuli nadgarstka Ø 30 mm, palce bez osłon. Podkładka 40 × 30 mm w środku dłoni daje oparcie dla trzymanych rzeczy. W wersjach dalekich prześwity zamyka ciemna płytka.  
Poziomy: **1** jeden promień z gwintowanego pręta, koniec wystaje 14 mm za nadgarstek; **2** komplet równych promieni; **3** promienie spięte poprzeczką z numerem; **4** grzbiet w kolorze skóry, promienie widać tylko od spodu, złota opaska.  
Trójkąty 1420/1270/990/760 (rozpis), spodziewane 1990/1780/1390/1060. Z 10 m: nie, poziom 4 nie (chuda ciemna dłoń, węższa o 15 mm; prześwity giną). Ubranie: wyklucza: rękawiczka; rękaw: do nadgarstka; cięcie: `nadgarstek`. Czynności: broń krótka i telefon do próby w grze.  
Kto: student, mechanik, sprzedawca. Powód: własna budowa, praca zaliczeniowa.

**4. `chwytak-trojpalczasty`, Chwytak trójpalczasty / Three-jaw gripper.** Proteza częściowa, Imadło, duża, K3b. Dłoń; L albo P.  
Układ szczypiec: dwie równoległe szczęki 60 × 26 × 18 mm, sztywne, na nasadach palca wskazującego i serdecznego, a naprzeciw jedna szczęka stała na kości dłoni, zagięta w stronę dłoni. Zwykłe zginanie palców zamyka prześwit z 64 mm do zera. Kciuk nie ma własnej części, bo jego kość ucieka w bok. Pierścień głowicy Ø 60 mm jest zamkniętą obudową i nic nie udaje. Kość palca środkowego zostaje pusta w pliku, bo gra liczy z niej chwyt.  
Poziomy: **1** jedna szczęka ruchoma krótsza o 26 mm, stała z klucza; **2** równe szczęki, gładka głowica; **3** osłona 30 mm na głowicy i żółta kreska udźwigu; **4** smukłe szczęki z polerowanej stali, mankiet w kolorze skóry ze złotą opaską.  
Trójkąty 850/760/590/460 (rozpis), spodziewane 1190/1060/830/640. Z 10 m: tak, poziom 4 tak (rozwarte szczypce: para szczęk szerokości ok. 58 mm i szczęka stała, między nimi 35–64 mm). Ubranie: wyklucza: rękawiczka; rękaw: do nadgarstka; cięcie: `nadgarstek`. Czynności: papieros: druga ręka; telefon i broń krótka do próby w grze.  
Kto: doker, mechanik, kucharz. Powód: dźwiganie, prosty chwyt zamiast palców.

**5. `hak-dwudzielny`, Hak dwudzielny / Split hook.** Proteza częściowa, Cięgno, średnia, K3b. Dłoń; L.  
Dwa zagięte pręty Ø 9 mm, jeden stały, drugi na sworzniu. Zaciska guma, otwiera linka prowadzona do opaski na ramieniu. Bez prądu.  
Poziomy: **1** guma z dętki, pręty w dwóch kolorach; **2** dwie równe gumki i osłona sworznia; **3** klips na taśmę i numer wypożyczenia; **4** ciemny brąz i drewno, mankiet w kolorze skóry ze złotą opaską.  
Trójkąty 570/510/400/310 (rozpis), spodziewane 800/710/560/430. Z 10 m: słabo, poziom 4 słabo (brak dłoni, wąski rozwidlony koniec 95 mm). Ubranie: wyklucza: rękawiczka; rękaw: dowolny. Czynności: parasol tak, miska nie (eat); bez broni.  
Kto: emeryt, sprzedawca, bezrobotny. Powód: nie chce elektroniki, prosty w naprawie.

**6. `karwasz-plytowy`, Karwasz płytowy / Plated bracer.** Element, Blok, duża, K3. Przedramię, zewnętrzna strona; L, P albo para.  
Płyta 170 × 62 mm na zewnętrznej stronie zdrowego przedramienia, wszczepiona na dwóch kołkach, dłoń i łokieć zdrowe. Nie sięga strony zgięcia ani strony ciała.  
Poziomy: **1** dwa kawałki blachy z przerwą 30 mm, jeden z tablicy rejestracyjnej; **2** jedna szara płyta na czterech śrubach; **3** kanciasta i dłuższa, 200 mm, z numerem agencji; **4** skóra z wzorem trawy wyciętym jak tatuaż bez tuszu, zapięcie jak od zegarka.  
Trójkąty 340/300/250/140 (szacunek), spodziewane 480/420/350/200. Z 10 m: tak, poziom 4 nie (jasna krawędź płyty na skrzyżowanych rękach). Ubranie: zakrywa ją: długi rękaw; rękaw: do łokcia; cięcie: `nad-lokciem`.  
Kto: ochroniarz, ratownik, technik Tessen. Powód: noże, ostre krawędzie, wymóg agencji.

**7. `przedramie-listwowe`, Przedramię listwowe / Twin-blade forearm.** Proteza częściowa, Resor, duża, K7b. Przedramię i dłoń; L albo P.  
Dwie listwy 22 × 6 mm z prześwitem 26 mm na długości 110 mm, na końcu lekka dłoń z gołymi palcami. Zdrowy łokieć, po stronie zgięcia nie ma objętości, więc mieści się także telefon przy uchu.  
Poziomy: **1** listwy z drzwi auta, dwa kolory, łata 40 mm w połowie; **2** dwie równe szare listwy; **3** jedna płyta 70 mm z otworem i numerem; **4** ciemny kompozyt, dłoń i mankiet w kolorze skóry ze złotą opaską.  
Trójkąty 1600/1430/1120/860 (rozpis), spodziewane 2240/2000/1570/1200. Z 10 m: słabo, poziom 4 słabo (podłużny prześwit 26 × 110 mm, tylko z boku). Ubranie: wyklucza: rękawiczka, długi rękaw; rękaw: do łokcia; cięcie: `nad-lokciem`.  
Kto: kurier, dostawca, student. Powód: lekkość, wypadek w ruchu.

**8. `przedramie-bebnowe`, Przedramię bębnowe / Drum forearm.** Proteza częściowa, Rewolwer, duża, K1b. Przedramię i dłoń; L albo P.  
Rdzeń Ø 32 mm i bęben narzędzi Ø 96 × 55 mm, 170–225 mm od łokcia, przesunięty 20 mm na zewnątrz, więc od strony ciała ma tylko 28 mm. Pięć gniazd na obwodzie: latarka, wkrętak, szczypce, miernik, puste. Bęben stoi, nie wymaga animacji.  
Poziomy: **1** dwa gniazda puste, jedno zaklejone, za długi wkrętak wystaje 34 mm; **2** pełny komplet pięciu narzędzi; **3** zamknięty kaptur 84 mm z numerem; **4** cienki pierścień 24 mm, narzędzia schowane, reszta w kolorze skóry ze złotem.  
Trójkąty 2790/2490/1940/1490 (rozpis, dłoń z próby), spodziewane 3910/3490/2720/2090. Z 10 m: tak, poziom 4 słabo (bęben Ø 96 mm, najgrubszy punkt ręki w połowie przedramienia; widać go też z 25 m). Ubranie: wyklucza: rękawiczka, długi rękaw; rękaw: ucięty nad łokciem; cięcie: `nad-lokciem`. Czynności: broń długa w lewej do próby.  
Kto: technik sieci, technik Tessen, mechanik, kucharz. Powód: narzędzia zawsze przy sobie.

**9. `reka-robocza`, Ręka robocza / Work arm.** Proteza cała, Imadło, duża, K7b. Ręka od łokcia; L albo P.  
Walec Ø 92 mm bez zwężenia przy nadgarstku, wysunięty 18 mm na zewnątrz, po stronie zgięcia spłaszczony do 27 mm. Na końcu szczypce z karty `chwytak-trojpalczasty`. Napęd szczęk siedzi w zamkniętej obudowie przy głowicy, bez udawanego ruchu. Łokieć w zamkniętym bębnie. Warianty: chwytak; imadło i klucz zamiast jednej szczęki.  
Poziomy: **1** przerobiona pneumatyka, spawy, skrzynka napędu 30 mm na wierzchu; **2** gładki szary walec z pomarańczowym pierścieniem; **3** graniasty, odbojnik 30 mm przy głowicy, napis udźwigu 60 mm; **4** węższy, ciemny kompozyt, kołnierz w kolorze skóry ze złotą opaską.  
Trójkąty 1550/1380/1080/830 (rozpis), spodziewane 2170/1930/1510/1160. Z 10 m: tak, poziom 4 słabo (walec równej grubości do samego końca, bez dłoni). Ubranie: wyklucza: rękawiczka, długi rękaw; rękaw: ucięty nad łokciem; cięcie: `nad-lokciem`. Czynności: telefon, papieros, picie, jedzenie: druga ręka; bez broni krótkiej.  
Kto: doker, mechanik, bezrobotny. Powód: zgniecenie, praca w porcie i magazynie.

**10. `reka-ciegnowa`, Ręka cięgnowa / Cable arm.** Proteza cała, Cięgno, duża, K7b. Ręka od łokcia; L.  
Lej na ramieniu, zewnętrzne zawiasy z krążkami Ø 40 mm po obu stronach łokcia, trzon Ø 30 mm i drewniana dłoń o stałym chwycie. Taśma 22 mm nawija się na krążek i biegnie po plecach do drugiego barku. Bez prądu. Warianty: drewniana dłoń; hak.  
Poziomy: **1** krótki skórzany lej i sznur, dłoń z wypchanej rękawicy; **2** lej z tworzywa, równa taśma; **3** ręka zapasowa z punktu pomocy, długi lej 150 mm, numer wypożyczenia; **4** drewno i czerniony metal, lej w kolorze skóry ze złotą opaską.  
Trójkąty 1460/1300/1040/780 (rozpis), spodziewane 2040/1820/1460/1090. Z 10 m: słabo, poziom 4 słabo (cienki trzon zamiast przedramienia i taśma przez ramię). Ubranie: wyklucza: rękawiczka, długi rękaw; zakrywa ją: kurtka; rękaw: krótki; cięcie: `nad-lokciem`. Czynności: jedzenie z miską: nie; bez broni.  
Kto: emeryt, bezrobotny, weteran. Powód: nie chce ani grama elektroniki.

**11. `reka-zebrowa`, Ręka żebrowa / Ribbed arm.** Proteza cała, Żebro, duża, K7. Ręka od łokcia albo od barku; L albo P.  
Dwie szyny Ø 14 mm w rozstawie 42 mm, trzy poprzeczki i pusty środek 28 mm, palce bez osłon. W wersji od barku zostaje odkryty bęben Ø 84 mm bez naramiennika. Lewa ręka może mieć siłownik na zwykłych wagach (do 120°), prawa ma bęben w osi łokcia. Cięcia: lokiec (2240/1970/1500/1180, K7); bark (2790/2440/1830/1440, K9).  
Poziomy: **1** tłok od siłownika drzwi, jedna szyna z rury; **2** komplet szyn i miedziane sworznie; **3** obie szyny w jednej ramie z numerem; **4** smukłe polerowane szyny, dłoń i kołnierz w kolorze skóry ze złotem.  
Trójkąty 2240/1970/1500/1180 (rozpis po cięciach z rozdziału 6), spodziewane 3140/2760/2100/1650. Z 10 m: słabo, poziom 4 słabo (dwie szyny i pusty środek 28 mm). Ubranie: wyklucza: rękawiczka, długi rękaw; rękaw: krótki; od barku bez rękawa; cięcie: `nad-lokciem`, `bark`. Czynności: z siłownikiem: bez telefonu i papierosa w tej ręce.  
Kto: student, mechanik, sprzedawca. Powód: zbudowana albo kupiona w częściach.

**12. `reka-plytowa`, Ręka płytowa / Plated arm.** Proteza cała, Blok, duża, K7. Ręka od łokcia albo od barku; L albo P.  
Ręka z próby P1: gruba skorupa na rdzeniu, od barku z naramiennikiem 150 × 120 mm. Naramiennik stoi na kości obojczyka, a uniesione ramię chowa się pod nim z przerwą 14 mm. Od strony ciała osłona nie wystaje poza obrys zdrowej ręki. Cięcia: lokiec (2070/1780/1350/1820, K7); bark (2770/2460/1920/2480, K9).  
Poziomy: **1** bez naramiennika, części z trzech rąk, brak dwóch członów palca; **2** szare płyty, pomarańczowy naramiennik, marka; **3** zamknięty bark, biały pas z numerem 60 mm; **4** ta sama ręka co w karcie `reka-powlokowa`, domyślnie skóra ze złotą opaską, porcelana u nielicznych.  
Trójkąty 2770/2460/1920/2480 (rozpis po cięciach z rozdziału 6 (przed nimi 3760/3360/2620); próba miała 5366/4776/3736/2475), spodziewane 3880/3440/2690/2480. Z 10 m: tak, poziom 4 słabo (naramiennik i jasne płyty; z próby 619–784 px). Ubranie: wyklucza: rękawiczka, długi rękaw, plecak; rękaw: krótki; od barku bez rękawa; cięcie: `nad-lokciem`, `bark`. Czynności: telefon do próby (150°).  
Kto: doker, ochroniarz, ratownik, weteran. Powód: zerwana lina, sprzęt firmy; poziom 1 dla Oyajiego.

**13. `reka-powlokowa`, Ręka powłokowa / Skinned arm.** Proteza cała, Powłoka, duża, K10. Ręka od łokcia albo od barku; L albo P.  
Powstaje z siatki zdrowej ręki z jej wagami, więc zgina się jak skóra i nie ma szczelin. To także wspólny poziom 4 dla ręki płytowej. Cięcia: lokiec (1820/1820/1820/1820, K10); bark (2480/2480/2480/2480, K10).  
Poziomy: **1** pożółkła powłoka w cudzym odcieniu, rozdarcie 60 mm odsłania rdzeń; **2** jednolita i trochę za gładka, inny odcień niż ciało; **3** szara powłoka techniczna z numerem; **4** skóra i złota opaska 30 mm; porcelana ze złotem u nielicznych.  
Trójkąty 2480/2480/2480/2480 (z próby (2475)). Z 10 m: słabo, poziom 4 słabo (obcy odcień od barku w dół; na poziomie 4 opaska 30 mm). Ubranie: zakrywa ją: długi rękaw; rękaw: dowolny; kończy się na opasce; cięcie: `nad-lokciem`, `bark`.  
Kto: gość z Wieniawy, urzędnik, pracownik Kagami, ludzie sceny, pielęgniarka. Powód: choroba, wypadek; ktoś chce wyglądać jak dawniej.

**14. `reka-harmonijkowa`, Ręka harmonijkowa / Bellows arm.** Proteza cała, Harmonia, duża, K12. Przedramię z dłonią albo ręka od barku; L albo P.  
Pierścienie co 32 mm na środkowej lince, między nimi szczelne fałdy. Łokieć nie ma osi: zgięcie dzielą trzy środkowe pierścienie. Jedyna karta z wagami mieszanymi na większej długości. Cięcia: przedramie (2260/1940/1480/1190, K12); bark (2760/2350/1810/1480, K12).  
Poziomy: **1** łata z dętki i dwie opaski ślimakowe; **2** równe szare fałdy; **3** fałdy pod dwoma pancernymi półpierścieniami; **4** jedwabista tkanina między złotymi pierścieniami, dłoń w kolorze skóry.  
Trójkąty 2760/2350/1810/1480 (rozpis po cięciach z rozdziału 6), spodziewane 3860/3290/2530/2070. Z 10 m: słabo, poziom 4 słabo (karbowany zarys równej grubości). Ubranie: wyklucza: długi rękaw, rękawiczka; rękaw: bez rękawa; przedramię do łokcia; cięcie: `nad-lokciem`, `bark`.  
Kto: doker, technik sieci, ratownik. Powód: praca w wodzie i kanałach, szczelność.

**15. `gniazdo-barku`, Gniazdo barku bez ręki / Open shoulder socket.** Proteza częściowa, Cięgno, duża, K9. Bark, ręki nie ma; L.  
Płyta barku z gniazdem Ø 58 mm, klapka, trzy przewody 30–120 mm. Kości ręki zostają w pliku, bo bez nich gra odrzuca model (model-rig.ts:77-107). Na podstawie tekstu o Nobu.  
Poziomy: **1** trzy kable zwinięte w taśmę; **2** zaślepka seryjna i dwa krótkie przewody; **3** zaślepka z kodem i krótki wtyk 30 mm, ręka czeka na wymianę; **4** gładki krążek w kolorze skóry ze złotą obwódką, ręka zdjęta na noc.  
Trójkąty 810/720/560/430 (rozpis), spodziewane 1130/1010/780/600. Z 10 m: tak, poziom 4 tak (brak ręki i przewody z barku). Ubranie: wyklucza: długi rękaw, plecak; wycięcie w: kurtka; rękaw: podpięty krótki rękaw; cięcie: `bark`. Czynności: tylko role bez rekwizytu w tej ręce; bez broni długiej, drabiny i skrzynki; bez parasola (parasol trzyma lewa).  
Kto: bezrobotny, doker, weteran. Powód: ręka przegrana, w naprawie albo oddana firmie.

### Noga (10)

**16. `stopa-plytowa`, Stopa płytowa / Plated foot.** Proteza częściowa, Blok, średnia, K4. Stopa; L, P albo para.  
Cięcie 60 mm nad kostką. Pięta, śródstopie i palce jako trzy bryły 250 × 95 mm. Kostka w grze nie pracuje, więc bęben Ø 56 mm ma ograniczniki i wygląda na zablokowany. Płaska podeszwa na podłodze.  
Poziomy: **1** stara podeszwa buta pod płytą; **2** komplet szarych brył; **3** stalowy nosek 30 mm przed palcami i numer; **4** niska, w kolorze skóry, ze złotą opaską nad kostką.  
Trójkąty 540/480/370/290 (rozpis), spodziewane 760/670/520/410. Z 10 m: słabo, poziom 4 słabo (kanciasty blok bez buta przy drugim zwykłym bucie). Ubranie: wyklucza: but; nogawka: podwinięta nad kostkę; cięcie: `kostka`.  
Kto: dostawca, ratownik, doker, kucharz. Powód: zgnieciona stopa.

**17. `noga-ploza`, Noga z płozą / Running blade leg.** Proteza częściowa, Resor, duża, K1. Podudzie albo noga od kolana; L albo P; para tylko dla ruchliwych ról.  
Lej z tyłu wycięty do 45 mm, dalej jedna listwa 60 × 16 mm (z projektu 9 mm, z boku tylko 1 piksel z 10 m): cofa się o 90 mm i wraca pod stopę, łuk 380 mm. Podłogi dotyka 90 mm łukowej gumy, której środek leży 60 mm przed osią kostki zamiast ok. 120 mm pod śródstopiem; przy pochyleniu 20° daje to 2 cm zamiast 4 cm różnicy wysokości. Cięcia: podudzie (720/640/500/380, K1); kolano (1140/1020/800/610, K8).  
Poziomy: **1** resor piórowy z auta: druga, krótsza blacha 160 mm na śrubach; **2** jedna szara listwa i pomarańczowa klamra; **3** szersza 88 mm, z otworem i numerem na leju; **4** ciemny kompozyt ze złotym brzegiem, lej w kolorze skóry.  
Trójkąty 720/640/500/380 (rozpis), spodziewane 1010/900/700/530. Z 10 m: tak, poziom 4 tak (pusty tył łydki i łuk 380 mm, najsilniejsza sylwetka za najmniej trójkątów). Ubranie: wyklucza: but, długie spodnie; nogawka: podwinięta albo krótka; cięcie: `srodek-podudzia`, `nad-kolanem`. Czynności: drabina i stołek do próby; kucnięcie 151°: 12 mm w udo, tylko raport.  
Kto: kurier, dostawca, ludzie sceny, student. Powód: wypadek na skuterze; od urodzenia.

**18. `noga-kolek`, Noga na trzpieniu / Pylon leg.** Proteza częściowa, Cięgno, duża, K1b. Podudzie; L albo P.  
Lej, rura Ø 34 mm bez części ruchomych i gumowa stopka Ø 70 mm pod osią kostki. Cieńsza od zdrowej nogi, więc nie koliduje w żadnej pozie. Najprostsza noga, bez prądu.  
Poziomy: **1** rura rusztowania z trójnikiem, który wystaje 40 mm, i korek; **2** anodowana, z regulacją długości na dwóch zaciskach; **3** z płytą stopy 110 mm i numerem; **4** toczone ciemne drewno i mosiężna stopka, lej w kolorze skóry ze złotą opaską.  
Trójkąty 600/540/420/320 (rozpis), spodziewane 840/760/590/450. Z 10 m: tak, poziom 4 tak (cienka rura zamiast łydki). Ubranie: wyklucza: but, długie spodnie; nogawka: podwinięta albo krótka; cięcie: `srodek-podudzia`.  
Kto: emeryt, sprzedawca, weteran, bezrobotny. Powód: tania, każdy umie ją naprawić; bez kulawego chodu i bez komentarzy w dialogach.

**19. `noga-plytowa`, Noga płytowa / Plated leg.** Proteza częściowa, Blok, duża, K4. Podudzie albo noga od biodra; L albo P.  
Pełna płyta piszczeli 90 × 260 mm z przodu i boków, tył otwarty, w nim sztywny rdzeń i wiązka trzech przewodów w uchwytach. Stopa płytowa. Od biodra dochodzą dwie płyty uda, misa pod kością biodrową i bęben po zewnętrznej stronie. Cięcia: podudzie (1010/900/700/540, K4); biodro (2140/1910/1490/1900, K12).  
Poziomy: **1** płyta z innej nogi, przykręcona 30 mm za wysoko; **2** równa szara płyta, pomarańczowa klamra i przerwa 30 mm nad stopą; **3** zlana ze stopą bez przerwy, numer 60 mm; **4** piszczel w kolorze skóry ze złotą linią, porcelana u nielicznych.  
Trójkąty 1010/900/700/540 (rozpis), spodziewane 1410/1260/980/540. Z 10 m: tak, poziom 4 słabo (jasna płyta piszczeli 90 × 260 mm; od biodra także płyta uda). Ubranie: wyklucza: but, długie spodnie, spódnica; nogawka: podwinięta albo krótka; od biodra krótka; cięcie: `srodek-podudzia`, `nad-kolanem`. Czynności: od biodra: siad do próby.  
Kto: ochroniarz, ratownik, weteran, doker. Powód: służba, demobil.

**20. `noga-podporowa`, Noga podporowa / Outrigger leg.** Proteza częściowa, Imadło, duża, K4. Podudzie; L albo P, tylko jedna.  
Rura nośna i dwie sztywne kolumny Ø 38 mm po bokach, od płyty pod lejem do stopy, ze śrubami regulacji wysokości. Nic się w nich nie rusza, bo stopa w grze jest sztywna z podudziem. Stopa 260 × 150 mm z dwiema łapami, do wewnątrz wystaje tylko 50 mm.  
Poziomy: **1** stopa z żebrowanej blachy, dwie różne kolumny, jedna z przedłużką 40 mm; **2** równy komplet, szare łapy; **3** łapy żółte i dłuższe na zewnątrz, stopa 180 mm, napis udźwigu; **4** węższa, kolumny w obrysie łydki, lej w kolorze skóry ze złotą opaską.  
Trójkąty 1270/1130/880/690 (rozpis), spodziewane 1780/1580/1230/970. Z 10 m: tak, poziom 4 słabo (szeroka stopa 150 mm i dwa pionowe walce). Ubranie: wyklucza: but, długie spodnie, spódnica; nogawka: podwinięta albo krótka; cięcie: `srodek-podudzia`. Czynności: drabina: nie.  
Kto: doker, mechanik. Powód: dźwiganie w magazynie.

**21. `kolano-krazkowe`, Wymienione kolano / Replacement knee.** Element, Blok, duża, K8. Kolano; L, P albo para.  
Bęben Ø 96 × 88 mm w osi kolana, dwa kołnierze 90 mm nad i pod osią, osłona rzepki na podudziu, z tyłu nic. Stopa i but zdrowe.  
Poziomy: **1** bez osłony rzepki, jeden kołnierz z innego kompletu; **2** osłona rzepki 70 mm, miedziany środek bębna; **3** szyna ogranicznika 60 mm w dół piszczeli i podziałka kąta; **4** złoty pierścień 14 mm w skórze, bęben zakryty.  
Trójkąty 780/690/540/420 (rozpis), spodziewane 1090/970/760/590. Z 10 m: tak, poziom 4 nie (ciemny bęben Ø 96 mm między dwoma odcinkami skóry). Ubranie: wyklucza: długie spodnie; nogawka: podwinięta albo krótka; but zostaje; cięcie: `nad-kolanem`. Czynności: tylko cywile: bieg 136° i kucnięcie wykluczone.  
Kto: emeryt, doker, dostawca, kierowca. Powód: kolana po latach noszenia.

**22. `noga-zebrowa`, Noga żebrowa / Ribbed leg.** Proteza cała, Żebro, duża, K8. Noga od kolana; L albo P.  
Dwie szyny Ø 16 mm w rozstawie 50 mm z prześwitem 34 mm na 250 mm, stopa z belek z dwoma palcami. Kolano w zamkniętym bębnie; siłownik dopiero po próbie na wagach.  
Poziomy: **1** jedna szyna z ramy roweru, części w trzech kolorach; **2** dwie równe szyny; **3** trzecia szyna i osłona kolana z numerem; **4** dwie wygięte listwy, stopa i kołnierz w kolorze skóry ze złotem.  
Trójkąty 1860/1660/1290/1000 (rozpis), spodziewane 2600/2320/1810/1400. Z 10 m: tak, poziom 4 tak (dwie szyny i prześwit 34 × 250 mm). Ubranie: wyklucza: but, długie spodnie; nogawka: podwinięta albo krótka; cięcie: `nad-kolanem`.  
Kto: sprzedawca, student, mechanik. Powód: złożona samemu z części z koca.

**23. `noga-schowkowa`, Noga ze schowkiem / Locker leg.** Proteza cała, Rewolwer, duża, K8. Noga od kolana; L albo P.  
Kolano w bębnie Ø 90 mm, na zewnętrznej stronie podudzia skrzynka 70 × 200 × 45 mm z klapką. Do środka obrys zdrowej nogi.  
Poziomy: **1** bez klapki, butelka wystaje 40 mm; **2** klapka z zatrzaskiem i marką; **3** skrzynka dłuższa, 240 mm, plomba i numer; **4** szuflada bez szczeliny, widać tylko złoty zamek, reszta w kolorze skóry.  
Trójkąty 1280/1140/890/680 (rozpis), spodziewane 1790/1600/1250/950. Z 10 m: tak, poziom 4 słabo (skrzynka 70 × 200 mm z boku łydki, widać ją od przodu i tyłu). Ubranie: wyklucza: but, długie spodnie; nogawka: podwinięta albo krótka; cięcie: `nad-kolanem`.  
Kto: kurier, technik sieci, mechanik. Powód: serwisant nosi części w nodze.

**24. `noga-powlokowa`, Noga powłokowa / Skinned leg.** Proteza cała, Powłoka, duża, K10. Noga od biodra; L albo P.  
Obrys zdrowej nogi z jej wagami, stopa w zwykłym bucie. Wspólny poziom 4 dla nogi płytowej.  
Poziomy: **1** pożółkła, pęknięta za kolanem; **2** równa, bez cieni i pieprzyków, inny odcień; **3** szara z numerem na łydce; **4** skóra i złota opaska 30 mm nad kolanem.  
Trójkąty 1900/1900/1900/1900 (rozpis). Z 10 m: słabo, poziom 4 słabo (obcy odcień nogi przy krótkim dole; na poziomie 4 opaska 30 mm). Ubranie: wyklucza: długie spodnie, spódnica; nogawka: krótka; but zostaje; cięcie: `nad-kolanem`.  
Kto: gość z Wieniawy, ludzie sceny, urzędnik. Powód: choroba, wypadek; spódnica dopiero po naprawie szortów pod nią (model-shorts.ts).

**25. `orteza-nogi`, Szyna wspomagająca nogi / Leg brace.** Element, Imadło, duża, K4. Zdrowa noga, na spodniach; L, P albo para.  
Płaska listwa 34 mm po zewnętrznej stronie uda i łydki, bęben Ø 70 mm w osi kolana, cztery opaski i pas. Leży na nogawce, więc pasuje do zwykłych długich spodni i do buta. Dla kogoś po porażeniu albo dla dźwigającego.  
Poziomy: **1** listwa z półki sklepowej, kończy się w połowie łydki, opaski z pasów bagażowych; **2** szara listwa i cztery równe opaski; **3** szeroki pas biodrowy 64 mm, biały pas i numer; **4** wąska listwa w kolorze spodni, złote zapięcia.  
Trójkąty 760/680/560/420 (szacunek), spodziewane 1060/950/780/590. Z 10 m: tak, poziom 4 słabo (jasna listwa i opaski na ciemnej nogawce, od biodra do kostki). Ubranie: wyklucza: spódnica; nogawka: dowolna, także długa. Czynności: siad: listwa po zewnętrznej stronie, do próby.  
Kto: emeryt, doker, weteran, kierowca. Powód: porażenie, praca w dźwiganiu, słabe kolana.

### Głowa (14)

**26. `oko-soczewka`, Wymienione oko / Replacement eye.** Element, Rysunek, drobna, K5. Tęczówka jednego albo obu oczu; L, P albo para.  
Tylko rysunek w polu oka: pierścienie przysłony, ząb zamka i prostokątny błysk. Powieka i mrugnięcie bez zmian. Drobiazg na rozmowę.  
Poziomy: **1** mniejsza tęczówka w innym kolorze niż drugie oko; **2** jednakowe oczy z drobną skalą na obwodzie; **3** ciemny dysk z cienkim łukiem; **4** naturalna tęczówka, z 1 m widać przesłonę z listków i złoty pierścień.  
Trójkąty 0/0/0/0 (rysunek). Z 10 m: nie, poziom 4 nie (widać dopiero z 3 m i w rozmowie). Ubranie: zakrywa ją: wizjer. Światło: łuk 1 mm na poziomie 3, noc.  
Kto: pielęgniarka, kierowca, urzędnik, emeryt, turysta, gość z Wieniawy. Powód: wzrok, praca, darmowa klinika; bez pary jednolitych jasnych krążków.

**27. `oko-oprawa`, Tubus w miejscu oka / Eye tube.** Element, Oprawa, średnia, K5. Oczodół; L albo P, nigdy para.  
Pierścień 44 mm na krawędzi oczodołu i tubus 30 mm, wystaje 18 mm. Zastępuje oko, mruga dwiema płytkami przesłony. W pliku postaci nazwanej ruszają je kształty blink, w tłumie dwie kości powieki tylko w wersji L0. Warianty: zwykły tubus; tubus z drona, w grubej oprawie; tylko Genzō, poziom 2 (ADR-0132).  
Poziomy: **1** tubus ze starego aparatu, wystaje 28 mm, trzy różne śruby i przewód do skroni; **2** gładki pierścień, gumowa muszla, marka; **3** prostokątny i płaski, numer na kołnierzu; **4** cienki złoty pierścień i ciemne szkło w linii twarzy.  
Trójkąty 260/220/200/140 (szacunek), spodziewane 360/310/280/200. Z 10 m: słabo, poziom 4 słabo (ciemna plama 44 mm w miejscu oka). Ubranie: wyklucza: okulary, wizjer; odsuwa: długie włosy. Światło: soczewka 8 mm, noc.  
Kto: sprzedawca, mechanik, bezrobotny. Powód: wypadek, dług; Genzō: widzenie w nocy na rzece.

**28. `plyta-oczodolu`, Płyta oczodołu / Orbital plate.** Element, Blok, duża, K5. Od brwi do kości policzkowej; L albo P, nigdy obie.  
Płyta 78 × 62 mm odtwarza łuk brwiowy i policzek, w niej jedna duża i jedna mała soczewka obok siebie. Dolna krawędź 46 mm pod osią oczu, nad strefą ruchu ust.  
Poziomy: **1** za szeroka płyta z obudowy sprzętu (104 mm), nity, soczewki od dwóch producentów; **2** gładka łuska z jedną szczeliną; **3** ścięte krawędzie, zachodzi na czoło (wysokość 88 mm), numer 12 mm; **4** relief drugiej połowy twarzy, w zewnętrznym kąciku oka kamea 12 mm.  
Trójkąty 320/280/240/160 (szacunek), spodziewane 450/390/340/220. Z 10 m: tak, poziom 4 nie (jasna albo ciemna płyta na jednej czwartej twarzy). Ubranie: wyklucza: okulary, wizjer; odsuwa: długie włosy. Światło: mniejsza soczewka, noc.  
Kto: weteran, doker, bezrobotny. Powód: ciężki uraz twarzy; bez krwi i odsłoniętej tkanki.

**29. `ucho-modul`, Moduł ucha / Ear module.** Element, Oprawa, duża, K2. Zamiast małżowiny; L albo P.  
Płytka 6 mm i puszka z jedną wyraźną siatką głośnika, 70 × 92 mm. W tłumie owalna i bez kabla do szyi, bo okrągły moduł z kablem jest znakiem Moriego.  
Poziomy: **1** obudowa po radiu na obejmie 30 mm przez potylicę; **2** owalna puszka z miedzianym pierścieniem 34 mm; **3** płaski prostokąt z numerem i zaczepem 30 mm na kask; **4** niski dysk w kolorze skóry ze złotym obrzeżem.  
Trójkąty 520/420/360/260 (szacunek; w próbie v2 cała głowa miała 1420), spodziewane 730/590/500/360. Z 10 m: tak, poziom 4 słabo (puszka wielkości dłoni z boku głowy). Ubranie: wyklucza: hełm, maska, okulary; zakrywa ją: długie włosy, kaptur, chusta. Światło: kreska 3 × 14 mm.  
Kto: doker, ochroniarz, emeryt, ludzie sceny. Powód: utrata słuchu, hałas portu.

**30. `ucho-cewka`, Procesor słuchu z cewką / Hearing coil.** Element, Oprawa, drobna, K5b. Za uchem i 45 mm nad nim; L, P albo para.  
Zwykły aparat słuchowy: łuk za małżowiną, przewód 70 mm i okrągła cewka 34 mm na czaszce. Ucho zostaje. Zastępuje też odbiornik i słuchawkę z przepisów mieszkańców.  
Poziomy: **1** cewka przyklejona plastrem, łuk po naprawie; **2** kolorowa cewka z marką; **3** cewka z kodem, bez przewodu; **4** cienka złota spinka udająca kolczyk na górnej krawędzi ucha.  
Trójkąty 190/170/140/90 (szacunek), spodziewane 270/240/200/130. Z 10 m: nie, poziom 4 nie (widać dopiero z 3 m i w rozmowie). Ubranie: zakrywa ją: długie włosy, kaptur, chusta, hełm.  
Kto: emeryt, pielęgniarka, kurier, pracownik Kagami, urzędnik, turysta, kierowca. Powód: wiek, łączność w pracy.

**31. `malzowina`, Sztuczne ucho / Built ear.** Element, Żebro, średnia, K5b. Małżowina; L albo P.  
Kształt ucha 66 × 38 mm z listew albo jednej skorupy, więc obrys głowy zostaje ludzki. Pasuje pod wszystkie nakrycia jak zwykłe ucho.  
Poziomy: **1** drut i siatka, otwory na wylot, końce wystają 10 mm; **2** miękki szary odlew z jednym zatrzaskiem; **3** ażurowe ucho z antenką 20 mm; **4** rzeźbione ucho ze złotą obrączką, trochę zbyt równe.  
Trójkąty 240/220/180/160 (szacunek), spodziewane 340/310/250/220. Z 10 m: słabo, poziom 4 słabo (ucho w obcym kolorze). Ubranie: zakrywa ją: długie włosy, kaptur, chusta, hełm.  
Kto: kucharz, student, ludzie sceny, gość z Wieniawy, urzędnik, pracownik Kagami. Powód: oparzenie, uraz, od urodzenia.

**32. `panel-skroni`, Panel skroni / Temple panel.** Element, Blok, duża, K2. Od skroni po kąt żuchwy, przed uchem; L albo P.  
Dwie płytki 90 × 33 mm ze szczeliną 2 mm. Kończą się nad strefą, którą rusza mowa. Górna krawędź niżej od zausznika okularów.  
Poziomy: **1** jednej płytki brakuje (dziura 44 mm), pod nią taśma styków; **2** dwie równe płytki; **3** jedna kanciasta ze skrzydełkiem 28 mm za płatkiem ucha, numer; **4** relief kości skroniowej w kolorze skóry i mikrozawias z perłą 6 mm.  
Trójkąty 380/320/260/60 (szacunek; budowane w próbie v2), spodziewane 530/450/360/80. Z 10 m: tak, poziom 4 nie (jasny pionowy pas przed uchem). Ubranie: wyklucza: maska; zakrywa ją: długie włosy, kaptur, chusta. Światło: kreska 3 × 20 mm.  
Kto: technik Tessen, technik sieci, pracownik Kagami, urzędnik, gość z Wieniawy, ochroniarz. Powód: łącze do pracy.

**33. `szyna-skroniowa`, Szyna skroniowa z osprzętem / Temple rail.** Element, Żebro, duża, K6. 34 mm nad i przed uchem; L albo P.  
Prowadnica 46 × 14 mm z dwoma zatrzaskami. Pusta jest drobiazgiem, więc w tłumie występuje zawsze z osprzętem: ekran na ramieniu, lampa albo mikrofon. Warianty: okular: szybka 46 × 34 mm na ramieniu 90 mm, nieprzezroczysta; lampa 52 × 30 mm; mikrofon: ramię 95 mm, koniec 15 mm poza strefą ust.  
Poziomy: **1** szyna krzywo przykręcona, lupa zegarmistrza na drucie 120 mm; **2** prosty ekran w ramce; **3** krótkie ramię 60 mm w osłonie, kod, zacisk na kask; **4** bez szyny: dwa złote magnesy 6 mm i szkło na cienkim ramieniu.  
Trójkąty 340/290/260/140 (szacunek), spodziewane 480/410/360/200. Z 10 m: tak, poziom 4 słabo (jasna szybka 46 × 34 mm przed okiem; lampa i mikrofon słabo). Ubranie: wyklucza: okulary, wizjer, kaptur, chusta, hełm; odsuwa: długie włosy. Światło: szkło lampy 20 mm, noc.  
Kto: sprzedawca, mechanik, technik sieci, kurier, ochroniarz, pielęgniarka. Powód: narzędzie na głowie.

**34. `pole-gniazd`, Pole gniazd na skroni / Socket field.** Element, Port, średnia, K6. Wygolona skroń nad uchem; L albo P.  
Jedno gniazdo 14 mm i trzy po 7 mm na wygolonym polu 55 × 38 mm. Fryzura z wygolonym bokiem jest częścią karty i z 3 m działa mocniej niż same gniazda.  
Poziomy: **1** pięć różnych gniazd, jedno zaklejone taśmą; **2** cztery równe w ramce; **3** jedno prostokątne złącze 30 mm pod klapką; **4** trzy perły w rzędzie na linii włosów, bez wygolonego pola.  
Trójkąty 180/150/120/40 (szacunek), spodziewane 250/210/170/60. Z 10 m: słabo, poziom 4 nie (jasna plama wygolonej skóry w ciemnych włosach). Ubranie: zakrywa ją: kaptur, czapka, chusta, hełm; odsuwa: długie włosy.  
Kto: student, technik sieci, ludzie sceny. Powód: nauka, własne projekty.

**35. `pokrywa-ciemienia`, Pokrywa ciemienia / Cranial hatch.** Element, Blok, duża, K1. Nad uchem i za nim; L albo P.  
Płyta 112 × 80 mm po krzywiźnie czaszki, jedna szczelina, zawias i zamek, wystaje 4–7 mm. Widać ją z tyłu i z góry, czyli z kamery gry.  
Poziomy: **1** płyta za mała (84 mm), cztery klamry, szrama przez włosy; **2** owal 112 mm z zawiasem i dwiema śrubami; **3** sześciokąt schodzący niżej, 106 mm, z numerem 20 mm; **4** płytka z wzorem włosów wyciętym w żłobkach, na zamku jedna złota spinka.  
Trójkąty 340/280/240/120 (szacunek), spodziewane 480/390/340/170. Z 10 m: tak, poziom 4 nie (duża jasna płyta w ciemnych włosach). Ubranie: zakrywa ją: kaptur, czapka, chusta, hełm; odsuwa: długie włosy.  
Kto: weteran, student, technik Tessen, bezrobotny, emeryt, kierowca. Powód: operacja, implant sterujący.

**36. `grzebien-chlodzacy`, Grzebień chłodzący / Cooling crest.** Element, Żebro, duża, K1b. Środek głowy, od czoła do potylicy; środek.  
Pięć żeber co 26 mm, najwyższe (32 mm) drugie od przodu, na wygolonym pasie 40 mm. Zmienia sylwetkę głowy.  
Poziomy: **1** cztery żebra z chłodnicy procesora, jedno wygięte, drut; **2** plastikowe w dwóch kolorach; **3** dłuższy niski ciąg pod osłoną 156 mm z numerem; **4** trzy cienkie złote grzebienie wpięte we włosy.  
Trójkąty 260/240/200/90 (szacunek), spodziewane 360/340/280/130. Z 10 m: tak, poziom 4 słabo (ząbkowany zarys nad głową). Ubranie: wyklucza: kaptur, czapka, chusta, hełm; odsuwa: długie włosy.  
Kto: technik sieci, student, ludzie sceny, doker. Powód: chłodzenie wszczepu; nie jest fryzurą.

**37. `antena`, Antena za uchem / Mast antenna.** Element, Cięgno, średnia, K2b. Za uchem, wychylona 20° do tyłu; L albo P, tylko jedna.  
Podstawa 34 × 44 mm i pręt do 160 mm. Pręt z projektu miał 10 mm, czyli 1 piksel z 10 m, dlatego ma teraz 14 mm i wyraźną podstawę.  
Poziomy: **1** teleskop od radia, zgięty, z taśmą; **2** krótka gumowa 110 mm; **3** płaska płetwa 60 × 90 mm z numerem; **4** złota szpilka wzdłuż włosów.  
Trójkąty 150/130/120/60 (szacunek), spodziewane 210/180/170/80. Z 10 m: słabo, poziom 4 nie (kreska nad głową; płetwa poziomu 3 czytelna). Ubranie: wyklucza: kaptur, czapka, chusta, hełm. Światło: punkt 6 mm na poziomie 3.  
Kto: student, kurier, technik sieci, technik Tessen. Powód: łączność; dwie naraz wyglądają jak uszy, więc zakazane.

**38. `zuchwa`, Wymieniona żuchwa / Replacement jaw.** Element, Blok, duża, K14. Od kąta do kąta żuchwy, pod dolną wargą; środek.  
Skorupa przez podbródek, usta zostają żywe. Mowa rusza podbródek o 13–20 mm, więc skorupa dostaje własne kształty twarzy; w tłumie kość szczęki tylko w L0. Najwyższe ryzyko w katalogu.  
Poziomy: **1** dwa niedopasowane płaty, śruby, widoczny pręt; **2** gładka łuska z miedzianymi krążkami; **3** prosta, ramię sięga 30 mm wyżej ku uchu, numer na podbródku; **4** kształt i kolor skóry, zdradza go złota linia pod wargą.  
Trójkąty 620/540/460/240 (szacunek), spodziewane 870/760/640/340. Z 10 m: tak, poziom 4 nie (dolna trzecia twarzy w innym kolorze). Ubranie: wyklucza: maska, szal i golf; zakrywa ją: chusta.  
Kto: doker, weteran, bezrobotny. Powód: uraz, choroba; czeka na głowę B.

**39. `nos-filtr`, Filtr nosowy / Nasal filter.** Element, Port, drobna, K5. Nozdrza i skrzydełka nosa; środek.  
Mostek 34 mm na skrzydełkach nosa i dwa wkłady w nozdrzach. Do górnej wargi zostaje co najmniej 8 mm, więc mowa go nie rusza. Zwykła rzecz w mieście ze smogiem, dlatego jest na liście także u zamożnych. Warianty: wkłady w nozdrzach; kaseta 46 × 40 mm w kształcie nosa, dla osoby po urazie.  
Poziomy: **1** wkład z maski przemysłowej, wystaje 20 mm, trzyma go plaster; **2** szary mostek z wymiennym wkładem i marką; **3** dwa boczne wyloty 12 mm, numer i data wymiany; **4** schowany w nozdrzach, widać złoty mostek 3 mm jak kolczyk.  
Trójkąty 180/150/140/60 (szacunek), spodziewane 250/210/200/80. Z 10 m: nie, poziom 4 nie (widać dopiero z 3 m i w rozmowie). Ubranie: zakrywa ją: maska, szal i golf.  
Kto: pracownik Kagami, urzędnik, emeryt, turysta, kurier, doker, kierowca, gość z Wieniawy. Powód: smog: „Kagami sprzedaje filtry” (ink/metro.ink:129), „filtry do płuc” (ink/sellers.ink:48).

### Szyja (4)

**40. `krtan-glosnia`, Sztuczna krtań / Voice box.** Element, Oprawa, średnia, K5b. Pod jabłkiem Adama; środek.  
Owal 46 × 34 mm z poziomą kratką głośnika, wystaje 6 mm. Zmiana głosu to osobny temat dźwięku.  
Poziomy: **1** głośnik z domofonu, za szeroki (60 mm), na opasce; **2** owal z kratką; **3** płaska, z przyciskiem i numerem; **4** trzy złote nacięcia po 14 mm w skórze.  
Trójkąty 200/170/140/70 (szacunek), spodziewane 280/240/200/100. Z 10 m: słabo, poziom 4 nie (plama na szyi, tylko od przodu). Ubranie: zakrywa ją: szal i golf.  
Kto: ludzie sceny, ratownik, emeryt, sprzedawca. Powód: choroba, smog, scena.

**41. `porty-karku`, Porty na karku / Neck ports.** Element, Port, drobna, K5b. Kark pod linią włosów; środek.  
Drobne gniazda 15–20 mm. W tłumie jedno albo dwa obok siebie w poziomie, bo skośny układ dwóch jest znakiem Seki.  
Poziomy: **1** jedno gniazdo z innego zestawu, zaślepka z korka; **2** dwa z miedzianym środkiem; **3** płaskie prostokątne z klapką; **4** dwa złote krążki 8 mm.  
Trójkąty 130/110/90/40 (szacunek), spodziewane 180/150/130/60. Z 10 m: nie, poziom 4 nie (widać dopiero z 3 m i w rozmowie). Ubranie: zakrywa ją: długie włosy, kaptur, chusta, szal i golf.  
Kto: doker, technik Tessen, student, bezrobotny. Powód: złącze do pracy, odczyt w klinice.

**42. `wtyk-glowny`, Złącze podstawy czaszki / Occipital connector.** Element, Port, średnia, K2. Podstawa czaszki; środek.  
Jedno duże gniazdo 36 × 42 mm na wygolonym karku, wystaje 14 mm.  
Poziomy: **1** złącze przemysłowe z kapslem na łańcuszku; **2** owalna płytka i miedziany pierścień; **3** kwadratowe pod klapką 52 mm, z numerem; **4** płaska perła 16 mm.  
Trójkąty 260/220/190/60 (szacunek; budowane w próbie v2), spodziewane 360/310/270/80. Z 10 m: słabo, poziom 4 nie (jasny punkt na karku, tylko od tyłu). Ubranie: zakrywa ją: długie włosy, kaptur, chusta, szal i golf; wycięcie w: kurtka; cięcie: `kark`.  
Kto: technik sieci, technik Tessen, kierowca, pracownik Kagami, urzędnik. Powód: stałe łącze z siecią albo pojazdem.

**43. `obrecz-szyi`, Podpora szyi / Cervical support.** Element, Harmonia, duża, K6b. Cała szyja; środek.  
Trzy pierścienie 48 mm wysokości: dolny na szyi, środkowy pół na pół, górny na głowie, szczeliny 4 mm. Ma wyglądać jak sprzęt medyczny, więc bez kółka, kłódki i smyczy.  
Poziomy: **1** dwie połówki z różnych obręczy, zawleczka wystaje 30 mm; **2** trzy szare pierścienie z zatrzaskiem, wersja z głośnikiem dla sceny; **3** zamknięta, kołnierz 30 mm na obojczyki, biały pas i numer; **4** stos cienkich złotych obrączek.  
Trójkąty 560/480/420/120 (szacunek), spodziewane 780/670/590/170. Z 10 m: tak, poziom 4 tak (osobny kolor między głową a tułowiem). Ubranie: wyklucza: szal i golf, chusta; wycięcie w: kurtka; odsuwa: długie włosy; cięcie: `kark`. Światło: kontrolka 4 mm na poziomie 3.  
Kto: kierowca, ludzie sceny, weteran, emeryt. Powód: operacja odcinka szyjnego, scena.

### Tułów i udo (10)

**44. `klapa-mostka`, Klapka serwisowa / Sternal hatch.** Element, Blok, średnia, K11. Mostek pod wcięciem albo obojczyk; środek; obojczyk L albo P.  
Prostokąt 58 × 76 mm z zawiasem i zamkiem powyżej linii biustu. Wariant obojczyk to płytka 124 × 30 mm. Bez okrągłego świecącego krążka na środku klatki. Warianty: mostek 58 × 76 mm; obojczyk 124 × 30 mm.  
Poziomy: **1** klapka od licznika, uszczelka z taśmy; **2** marka i symbol serca; **3** szersza o 12 mm, kod do odczytu przez ratownika, u Kagami perłowe szkło; **4** linia i jeden złoty zamek 8 mm.  
Trójkąty 180/160/140/50 (szacunek), spodziewane 250/220/200/70. Z 10 m: słabo, poziom 4 nie (plama w rozpięciu koszuli, tylko od przodu). Ubranie: zakrywa ją: kurtka; cięcie: `mostek`.  
Kto: pracownik Kagami, emeryt, ludzie sceny, urzędnik. Powód: rozrusznik, zasilanie, potwierdzanie umów.

**45. `plyta-barku`, Płyta barku / Shoulder plate.** Element, Blok, duża, K2b. Od obojczyka po bark i 60 mm na łopatkę; L albo P.  
Płyta 165 × 130 mm na barku zdrowej ręki, stoi na obojczyku, ramię chowa się pod nią. Poszerza sylwetkę po jednej stronie i czyta się z 25 m.  
Poziomy: **1** wygięta blacha na dwóch pasach pod drugą pachą; **2** skorupa z pomarańczowym polem; **3** kanciasta, schodzi 160 mm po ramieniu, biały pas i numer 34 mm; **4** relief mięśnia w kolorze skóry, w bruździe perłowa inkrustacja 60 mm.  
Trójkąty 420/360/300/110 (szacunek), spodziewane 590/500/420/150. Z 10 m: tak, poziom 4 nie (kanciasta masa na jednym barku). Ubranie: wyklucza: plecak, szal i golf; zakrywa ją: kurtka; cięcie: `bark`.  
Kto: doker, ochroniarz, ratownik, mechanik. Powód: rekonstrukcja barku, dźwiganie.

**46. `filtr-krwi`, Filtr krwi / Blood filter.** Element, Port, średnia, K11. Bok nad pasem; L albo P.  
Kaseta 70 × 46 mm z okienkiem poziomu, wystaje 12 mm. Ubranie ma nad nią wycięcie z lamówką, więc widać ją na zapiętej bluzie.  
Poziomy: **1** obcy wkład na opasce i rurka do pasa; **2** kaseta z okienkiem; **3** płaska i dłuższa, 90 mm, z datą wymiany; **4** dwa złote krążki 10 mm.  
Trójkąty 260/220/180/90 (szacunek), spodziewane 360/310/250/130. Z 10 m: słabo, poziom 4 nie (jasny prostokąt na boku, ręka często go zasłania). Ubranie: wycięcie w: kurtka; cięcie: `bok`. Światło: okienko 6 × 20 mm, bursztyn przy wymianie.  
Kto: emeryt, ludzie sceny, ratownik, gość z Wieniawy. Powód: choroba nerek, praca w dymie.

**47. `kregoslup`, Segmenty kręgosłupa / Spinal segments.** Element, Harmonia, duża, K2b. Plecy od krzyża po kark; środek.  
Rytm 4 + 5 + 3 segmentów; większość w teksturze, co trzeci dostaje garb 8 mm, żeby bok nie stracił zębów. Pełna geometria do 5500 trójkątów tylko u postaci nazwanej.  
Poziomy: **1** segmenty z dwóch zestawów, najszerszy ma 90 mm; **2** równy rytm z miedzią na co drugim; **3** zakryta listwa, między łopatkami tablica 90 mm z numerem; **4** rząd złotych punktów i delikatny relief.  
Trójkąty 1100/1000/900/420 (szacunek; próba v2 miała 1892 w teksturze), spodziewane 1540/1400/1260/590. Z 10 m: tak, poziom 4 słabo (jasny pas przez całe plecy). Ubranie: wyklucza: plecak; zakrywa ją: kurtka, długie włosy; wycięcie w: plecy bluzy; cięcie: `lopatki`.  
Kto: kierowca, doker, weteran, gość z Wieniawy. Powód: kręgosłup po latach siedzenia albo dźwigania.

**48. `listwa-ledzwiowa`, Podpora lędźwiowa / Lumbar brace.** Element, Imadło, duża, K11b. Dół pleców i boki, na ubraniu; środek.  
Płyta krzyżowa pod pasem i cztery segmenty, 150 × 110 mm z tyłu, grubość do 25 mm. Leży na koszuli, więc pasuje prawie do każdego stroju.  
Poziomy: **1** pas transportowy i dwie listwy; **2** plastikowy gorset z klamrami; **3** wysoki ciemny stelaż 110 mm z białym pasem; **4** wąski skórzany pas w kolorze stroju ze złotą klamrą.  
Trójkąty 520/460/400/260 (szacunek), spodziewane 730/640/560/360. Z 10 m: tak, poziom 4 słabo (szeroki pas i płyta na dole pleców). Ubranie: wyklucza: plecak; zakrywa ją: kurtka.  
Kto: doker, dostawca, pielęgniarka, mechanik, kierowca. Powód: dźwiganie ludzi i skrzynek.

**49. `chlodnica-lopatkowa`, Chłodnica łopatkowa / Scapular vents.** Element, Port, duża, K11. Między łopatkami; para.  
Dwie kratki 118 × 56 mm po trzy szerokie lamele 14 mm, bo gęste żebra zlewają się z 10 m. Ubranie ma nad nimi dwa wycięcia z siatki.  
Poziomy: **1** dwa różne wentylatory, mniejszy 84 mm, w siatce; **2** równe kratki w ramkach; **3** ukryte pod jedną klapą 150 mm z numerem; **4** dwie skośne linie 60 mm ze złotą krawędzią.  
Trójkąty 340/300/260/60 (szacunek), spodziewane 480/420/360/80. Z 10 m: tak, poziom 4 nie (dwa ciemne pola na plecach). Ubranie: wyklucza: plecak, kaptur; zakrywa ją: długie włosy; wycięcie w: kurtka; cięcie: `lopatki`.  
Kto: ratownik, technik sieci, kurier, ludzie sceny. Powód: praca w gorącu; bluzy, w których chłodzenie nie paruje (ink/sellers.ink:744).

**50. `ucho-asekuracyjne`, Ucho asekuracyjne / Safety loop.** Element, Imadło, średnia, K11b. U nasady karku, między łopatkami; środek.  
Kabłąk 62 × 40 mm na płytce, wystaje 30 mm, do przypięcia liny. Sylwetkę zmienia tylko z boku.  
Poziomy: **1** karabinek 80 mm przyspawany do obcej płytki; **2** składany kabłąk; **3** dłuższa płytka 84 mm, numer i czerwono-biała taśma; **4** płaski złoty zaczep w linii skóry, sama ozdoba.  
Trójkąty 190/170/160/70 (szacunek), spodziewane 270/240/220/100. Z 10 m: słabo, poziom 4 słabo (zadzior na karku, tylko z boku). Ubranie: wyklucza: plecak, kaptur; zakrywa ją: szal i golf; wycięcie w: kurtka; cięcie: `lopatki`.  
Kto: doker, technik sieci, ratownik. Powód: praca na wysokości.

**51. `uchwyt-narzedzi`, Uchwyt na udzie / Thigh clamp.** Element, Imadło, duża, K11b. Zewnętrzna strona uda, na spodniach; L albo P.  
Dwie obręcze i płytka 90 × 140 mm z zaciskiem na lutownicę, skaner albo butelkę. Leży na nogawce, więc pasuje do długich spodni.  
Poziomy: **1** ścisk stolarski, lutownica wystaje 90 mm; **2** plastikowy uchwyt ze skanerem; **3** zamknięty zestaw z plombą i numerem; **4** płaski futerał w kolorze spodni ze złotym zapięciem.  
Trójkąty 420/360/320/160 (szacunek), spodziewane 590/500/450/220. Z 10 m: tak, poziom 4 słabo (blok na udzie i coś, co z niego wystaje). Ubranie: wyklucza: spódnica.  
Kto: mechanik, technik sieci, kurier, dostawca, pielęgniarka. Powód: wolne ręce.

**52. `stelaz-plecowy`, Stelaż plecowy / Back frame.** Element, Imadło, duża, K1. Plecy, na ubraniu; środek.  
Rama 460 × 280 mm odstaje 45 mm: dwie szyny, poprzeczka nad barkami, zaczep na skrzynkę. Czytelna z 25 m od tyłu i z boku, na każdym ubraniu.  
Poziomy: **1** rama od plecaka turystycznego ze spawem i skrzynką z targu; **2** pomarańczowa poprzeczka i torba termiczna; **3** biały pas i kontener z numerem 60 mm; **4** cienka rama z futerałem instrumentu, złote zaczepy.  
Trójkąty 900/780/640/480 (szacunek), spodziewane 1260/1090/900/670. Z 10 m: tak, poziom 4 tak (rama wystająca nad barki). Ubranie: wyklucza: plecak, kaptur; odsuwa: długie włosy. Czynności: bez siedzenia i bez opierania się o ścianę; bez broni na plecach.  
Kto: dostawca, doker, kurier, sprzedawca, ludzie sceny. Powód: noszenie towaru.

**53. `czujnik-ramienia`, Czujnik i pompa leku / Arm sensor and pump.** Element, Oprawa, średnia, K6b. Zewnętrzna strona ramienia i pas; L albo P.  
Okrągły czujnik Ø 40 mm na ramieniu i płaska pompa 70 × 46 mm na pasie. Łączą się radiem, więc żaden przewód nie przechodzi przez staw.  
Poziomy: **1** czujnik pod plastrem 64 mm, pompa w etui po telefonie; **2** czujnik i pompa jednej marki; **3** opaska kliniki 30 mm z numerem, czujnik pod nią; **4** krążek w kolorze skóry ze złotą obwódką, pompa jako klamra paska.  
Trójkąty 240/200/190/90 (szacunek), spodziewane 340/280/270/130. Z 10 m: słabo, poziom 4 nie (jasny krążek na gołym ramieniu i kostka przy pasie). Ubranie: zakrywa ją: długi rękaw; rękaw: krótki; cięcie: `nad-lokciem`.  
Kto: urzędnik, pracownik Kagami, emeryt, kucharz, student, pielęgniarka, kierowca, turysta. Powód: cukrzyca, stałe leki, opieka po zabiegu.

### Skóra (5)

**54. `sciezki`, Świecące ścieżki / Subdermal traces.** Element, Rysunek, średnia, K13. Szyja i obojczyk albo przedramię; L, P albo para.  
Linie rysunkowe 3 mm, świecące odcinki jako wąskie taśmy w skórze. Dłoń zostaje dla Rena, więc tłum ma szyję i przedramię.  
Poziomy: **1** przerywane, jeden odcinek martwy, prześwitują jak siniec; **2** równe, po jednej stronie; **3** krótkie i proste pod kątem 45°; **4** w odcieniu skóry, złote tylko w użyciu.  
Trójkąty 60/60/40/30 (szacunek). Z 10 m: słabo, poziom 4 nie (w dzień nic, w nocy kreska światła). Ubranie: zakrywa ją: szal i golf, kurtka, długi rękaw. Światło: noc, do 0,8.  
Kto: ludzie sceny, student, technik sieci, gość z Wieniawy. Powód: moda, przewody pod skórą.

**55. `panel-skorny`, Ekran pod skórą / Skin display.** Element, Rysunek, drobna, K13. Bok szyi, pod obojczykiem albo przedramię; L albo P.  
Pole 46 × 26 mm z 3–4 cyframi albo słupkiem. Z 3 m rozpoznaje się ekran, bez czytania. Dłoń zostaje dla Rena.  
Poziomy: **1** pół ekranu martwe, przyklejona folia; **2** zegar i bateria; **3** numer zmiany i status; **4** gładka skóra, ekran tylko w użyciu, złota ramka 1 mm.  
Trójkąty 8/8/8/2 (szacunek). Z 10 m: nie, poziom 4 nie (widać dopiero z 3 m i w rozmowie). Ubranie: zakrywa ją: szal i golf, kurtka, długi rękaw. Światło: same cyfry, do 0,6.  
Kto: kurier, technik Tessen, pracownik Kagami, pielęgniarka. Powód: zmiana, grafik, stan baterii.

**56. `tusz-reaktywny`, Tusz reaktywny / Reactive ink.** Element, Rysunek, duża, K13. Szyja, bark, ramię; L albo P.  
W dzień ciemny rysunek, w nocy kolor. Najmocniejsza różnica dnia i nocy w katalogu. Wzory własne: fale, trawy, układ scalony, siatka ulic, ptaki; bez węży, bo wąż to znak Hebi.  
Poziomy: **1** rozlany, jeden kolor, dziura po usuniętym wszczepie; **2** gotowy wzór z katalogu; **3** służbowe pasy widoczne w dymie i nocą; **4** wzór przez cały bark w dwóch kolorach.  
Trójkąty 140/140/100/140 (szacunek). Z 10 m: tak, poziom 4 słabo (w nocy kolorowe pole na barku, w dzień słabo). Ubranie: zakrywa ją: kurtka, długi rękaw. Światło: noc, zależnie od pory dnia.  
Kto: ludzie sceny, student, kucharz, ratownik, gość z Wieniawy. Powód: moda (ink/sellers.ink:158), w służbie widoczność.

**57. `lata-skory`, Łata skóry / Skin graft.** Element, Rysunek, średnia, K6b. Policzek, szyja, ramię, ciemię albo noga; dowolna.  
Wymieniony płat 70–130 mm w odcieniu liczonym z karnacji osoby. Najtańszy i najbardziej ludzki znak zamożności. Wariant linia to dawna karta szwów. Warianty: płat 70–130 mm; linia: szew albo blizna 2–6 mm, tylko z 3 m.  
Poziomy: **1** odcień o 3–4 stopnie inny, kwadratowy brzeg, ślady szycia; **2** bliski odcień, brzeg owalny; **3** szary podkład z numerem partii; **4** odcień idealny, bez porów i zmarszczek, złota linia 1 mm.  
Trójkąty 0/0/0/0 (rysunek). Z 10 m: słabo, poziom 4 nie (obca plama na ramieniu albo policzku). Ubranie: zakrywa ją: kurtka, długi rękaw.  
Kto: kucharz, bezrobotny, doker, ratownik, sprzedawca, emeryt, gość z Wieniawy. Powód: oparzenie, operacja.

**58. `plytki-podskorne`, Płytki podskórne / Subdermal plates.** Element, Rysunek, drobna, K14. Czoło, kość policzkowa albo obojczyki; środek albo para.  
Cztery do siedmiu wypukłości 24–40 mm: przesunięte wierzchołki skóry o 2–3 mm i rysunek. Czyta się z cienia, więc czeka na głowę B i cieniowanie arkuszowe.  
Poziomy: **1** nierówne, jedna prześwituje metalem; **2** równe rzędy; **3** kanciaste i symetryczne; **4** układ jak rzeźba kości policzkowych, złota kropka przy każdej.  
Trójkąty 0/0/0/0 (relief istniejącej siatki). Z 10 m: nie, poziom 4 nie (widać dopiero z 3 m i w rozmowie). Ubranie: zakrywa ją: maska.  
Kto: ochroniarz, weteran, ludzie sceny. Powód: osłona, moda; subdermal_weave gracza.

### Rzeczy noszone (3)

**59. `kostka-danych`, Kostka danych / Data cube.** Element, Port, średnia, K6. W gnieździe karku albo podstawy czaszki; środek.  
Kolorowy wtyk 44 × 58 mm z zawieszką: praca, nauka, muzyka. Bez gniazda nie istnieje.  
Poziomy: **1** owinięta taśmą; **2** z marką; **3** z numerem i smyczką 90 mm do kołnierza; **4** płaski złoty wisior.  
Trójkąty 90/80/70/40 (szacunek), spodziewane 130/110/100/60. Z 10 m: słabo, poziom 4 słabo (kolorowy punkt na karku, tylko od tyłu). Ubranie: wyklucza: kaptur, chusta, szal i golf; wycięcie w: kurtka; odsuwa: długie włosy; cięcie: `kark`. Światło: punkt 4 mm.  
Kto: student, technik sieci, technik Tessen, kurier. Powód: zmienia się z pracą i porą dnia.

**60. `pokrowiec`, Pokrowiec na wszczep / Implant cover.** Element, Harmonia, duża, K11b. Na innej modyfikacji; jak element.  
Worek z folii na deszcz albo pokrowiec z dzianiny na chłód, +6–12 mm nad element, na poziomie 1 do 46 mm. Wyklucza światło elementu pod spodem. Warianty: folia na deszcz; dzianina.  
Poziomy: **1** za duża reklamówka z taśmą albo resztki włóczki; **2** żółty pokrowiec albo kupny splot; **3** daszek 30 mm, pasek odblaskowy i numer; dzianiny brak, bo zakazuje regulamin; **4** jedwab z haftem, dopasowany do ubrania.  
Trójkąty 140/120/120/100 (szacunek), spodziewane 200/170/170/140. Z 10 m: tak, poziom 4 słabo (żółty worek z trzema fałdami; dzianina słabo). Ubranie: wyklucza: kaptur, czapka, chusta, hełm.  
Kto: emeryt, doker, dostawca, sprzedawca, gość z Wieniawy. Powód: deszcz i zimny metal; „folia na implanty” (ink/m4-ulica.ink:161).

**61. `laska-kula`, Laska i kula / Cane and crutch.** Element, Cięgno, średnia, K13b. W dłoni, do ziemi; L albo P.  
Przedmiot noszony, a nie wszczep: drążek Ø 26 mm, wysokość 860 mm, uchwyt w dłoni, guma na końcu. Potrzebuje własnej pozy, w której koniec stoi na ziemi i idzie w rytmie kroku. Chód jest wolniejszy, bez przerysowanego utykania. Warianty: laska; kula łokciowa.  
Poziomy: **1** rura z uchwytem z taśmy, bez obejmy; **2** aluminiowa kula z obejmą 90 mm; **3** wypożyczona, cztery nóżki 120 mm, numer kliniki; **4** laska z ciemnego drewna ze złotą głowicą.  
Trójkąty 220/200/240/160 (szacunek), spodziewane 310/280/340/220. Z 10 m: słabo, poziom 4 słabo (ukośna kreska od dłoni do ziemi). Ubranie: pasuje do każdego. Czynności: ta ręka nie trzyma nic innego; poza chodu i stania do zrobienia w grze, bez niej karta nie wchodzi do tłumu.  
Kto: emeryt, weteran, gość z Wieniawy, bezrobotny, turysta. Powód: wiek, uraz, rehabilitacja.

**Pary, które są najbliżej siebie:**
- `reka-plytowa` i `reka-powlokowa` mają wspólny poziom 4, tak samo `noga-plytowa` od biodra i `noga-powlokowa`. To jedna siatka, liczona raz.
- `ucho-modul`, `ucho-cewka`, `malzowina`: puszka zamiast ucha, krążek obok ucha, ludzkie ucho z innego materiału.
- `porty-karku` i `wtyk-glowny`: drobne dołki na szyi i jedna wypukła płytka na czaszce. Jeśli arkusz K5 pokaże je jako podobne, zostaje `wtyk-glowny`.
- `dlon-plytowa` i `dlon-zebrowa` różnią się z 3 m prześwitami, a z 10 m prawie wcale.
- `noga-kolek` i `noga-zebrowa`: jedna rura i dwie szyny z oknem 34 mm.

## 5. Co się wyklucza

**Kończyny.** Po jednej stronie jest jedno zakończenie ręki, więc wszystkie dłonie, przedramiona i ręce wykluczają się między sobą po tej stronie. `karwasz-plytowy` wymaga zdrowego przedramienia. Tak samo jedna pozycja na nogę, z wyjątkami: `orteza-nogi` ze `stopa-plytowa` i `uchwyt-narzedzi` z protezą od podudzia w dół. Pozycje na skórze wymagają w tym miejscu zdrowej skóry.

**Reszta** (z = zawsze, s = po tej samej stronie):

| Pozycja | Nie łączy się z (z = zawsze, s = ta sama strona) |
|---|---|
| `oko-soczewka` | `oko-oprawa` s, `plyta-oczodolu` s |
| `oko-oprawa` | `oko-soczewka` s, `plyta-oczodolu` s |
| `plyta-oczodolu` | `oko-soczewka` s, `oko-oprawa` s, `panel-skroni` s, `szyna-skroniowa` s |
| `ucho-modul` | `ucho-cewka` s, `malzowina` s |
| `ucho-cewka` | `ucho-modul` s, `malzowina` s, `pole-gniazd` s, `pokrywa-ciemienia` s, `antena` s |
| `malzowina` | `ucho-modul` s, `ucho-cewka` s |
| `panel-skroni` | `plyta-oczodolu` s, `pole-gniazd` s, `zuchwa` z |
| `szyna-skroniowa` | `plyta-oczodolu` s, `pole-gniazd` s |
| `pole-gniazd` | `ucho-cewka` s, `panel-skroni` s, `szyna-skroniowa` s, `pokrywa-ciemienia` s |
| `pokrywa-ciemienia` | `ucho-cewka` s, `pole-gniazd` s, `grzebien-chlodzacy` z, `antena` s |
| `grzebien-chlodzacy` | `pokrywa-ciemienia` z, `antena` z |
| `antena` | `ucho-cewka` s, `pokrywa-ciemienia` s, `grzebien-chlodzacy` z |
| `zuchwa` | `panel-skroni` z, `nos-filtr` z, `obrecz-szyi` z |
| `nos-filtr` | `zuchwa` z |
| `krtan-glosnia` | `obrecz-szyi` z |
| `porty-karku` | `wtyk-glowny` z, `obrecz-szyi` z |
| `wtyk-glowny` | `porty-karku` z, `obrecz-szyi` z |
| `obrecz-szyi` | `zuchwa` z, `krtan-glosnia` z, `porty-karku` z, `wtyk-glowny` z, `kostka-danych` z |
| `plyta-barku` | `reka-plytowa` s, `reka-harmonijkowa` s, `gniazdo-barku` s, `stelaz-plecowy` z |
| `filtr-krwi` | `listwa-ledzwiowa` z |
| `kregoslup` | `listwa-ledzwiowa` z, `chlodnica-lopatkowa` z, `ucho-asekuracyjne` z, `stelaz-plecowy` z |
| `listwa-ledzwiowa` | `orteza-nogi` z, `filtr-krwi` z, `kregoslup` z |
| `chlodnica-lopatkowa` | `kregoslup` z, `stelaz-plecowy` z |
| `ucho-asekuracyjne` | `kregoslup` z, `stelaz-plecowy` z |
| `uchwyt-narzedzi` | `noga-plytowa` s, `noga-schowkowa` s, `noga-powlokowa` s, `orteza-nogi` s |
| `stelaz-plecowy` | `reka-ciegnowa` z, `gniazdo-barku` z, `plyta-barku` z, `kregoslup` z, `chlodnica-lopatkowa` z, `ucho-asekuracyjne` z |
| `czujnik-ramienia` | `reka-ciegnowa` z, `reka-plytowa` s, `reka-powlokowa` s, `reka-harmonijkowa` s, `gniazdo-barku` s |
| `sciezki` | `panel-skorny` s, `tusz-reaktywny` s |
| `panel-skorny` | `sciezki` s, `tusz-reaktywny` s |
| `tusz-reaktywny` | `sciezki` s, `panel-skorny` s |
| `kostka-danych` | `obrecz-szyi` z |
| `laska-kula` | `dlon-plytowa` s, `dlon-zebrowa` s, `chwytak-trojpalczasty` s, `hak-dwudzielny` s, `reka-robocza` s, `reka-ciegnowa` s, `gniazdo-barku` s |

**Ubrania.**
- Gdy pozycja i ubranie się wykluczają, zmienia się ubranie. Jedna osoba na dziesięć zostaje z częścią zakrytą; taka część nie jest budowana i nie liczy się jako widoczna.
- Skórę i materiał pod częścią wycina generator. W grze nic się nie ściska.
- Rzecz do 8 mm nad skórą leży pod luźnym rękawem. Wyższa wymaga luźnego kroju albo cięcia w miejscu z listy w rozdziale 2; jeśli takiego miejsca nie ma, zmienia się ubranie.
- Długa nogawka: tylko `orteza-nogi`, `uchwyt-narzedzi` i stopa. Dlatego osoby z protezą nogi dostają krótki dół albo jedną nogawkę podwiniętą.
- Kaptur i czapka mają dziś po ok. 12% osób (`rnd/crowd-look.ts`). Dla nich losuje się modyfikację z twarzy, kończyn albo tułowia, nigdy z czaszki.

**Zakazy bez wyjątku.** Poniżej 18 lat żadnej pozycji z katalogu; pilnuje tego narzędzie. Bez obrazu krwi i ran, bez kulawego chodu jako znaku protezy, bez komentarzy w dialogach. Tłum nie dostaje węża Hebi. Nie budujemy: pary jednolitych jasnych krążków zamiast oczu, trzech świecących punktów w trójkącie, okrągłego świecącego krążka na klatce, opaski zamiast obu oczu, pary wystających okrągłych soczewek (na żadnym poziomie i w żadnym kolorze; `oko-oprawa` jest tylko po jednej stronie), irokeza z kabli, kłów i szponów, bo kojarzą się z istniejącymi postaciami.

## 6. Limity

| | Postać nazwana | Mieszkaniec |
|---|---|---|
| Trójkąty całej osoby, blisko | 20 000, z całą ręką 24 000 | 9–12 tys. (L0) |
| Duże | 1, wyjątkowo 2 po różnych stronach | 1 |
| Średnie | do 3 | do 2 |
| Drobne | do 4 | do 2 |
| Trójkąty elementów (bez protezy) | 2500; kręgosłup w geometrii do 5500 zamiast innych | 1200 |
| Świecące | 1 | 1, u co czwartej osoby z wszczepem |
| Materiały | do 5, jeden wspólny atlas | wspólny materiał tłumu |

- **Modyfikacja w dalszych wersjach:** L1 45% spodziewanych trójkątów i najwyżej 1400, L2 15% i najwyżej 350, L3 5% i najwyżej 110, z dolną granicą 40 dla protez i 10 dla reszty. Wartości startowe, w JSON policzone dla poziomu 2.
- **Ręka do 4000 spodziewanych trójkątów.** W `reka-plytowa`, `reka-zebrowa` i `reka-harmonijkowa` cięcia są już wpisane w rozpis: człony palców z 8 na 6 boków, bez wnętrz skorup widocznych tylko z bliska, śruby w atlasie, w harmonijce pierścień co 32 zamiast 27 mm. Najwyższa wartość po narzucie to 3910 (`reka-zebrowa` od barku, poziom 1), więc zapas jest mały. Budowanie katalogu przerywa się powyżej 4000.
- `pokrowiec` nie liczy się osobno, tylko razem z tym, co osłania.
- **Poziom na jednej osobie** różni się najwyżej o jeden. Wyjątki z powodem: zwolniony pracownik z firmową ręką, demobil, darmowa klinika, spadek.

## 7. Kolejność partii

Partia to 3–4 nowe konstrukcje i jeden Blender naraz. Najwyżej trzy obiegi poprawek na pozycję, potem pozycja wypada z opisem powodu. **Czas partii jest nieznany.** Jedyny pomiar: jedna ręka w czterech poziomach zajęła w próbie od 13:53 do 15:02 (czasy plików w `P/poziomy`), z sześcioma arkuszami i oceną. Po K1 orkiestrator przelicza cały plan z jej zmierzonego czasu.

| Partia | Treść | Pozycje | Nowa konstrukcja | Potrzebuje |
|---|---|---|---|---|
| **K0** (0) | Szkielet: katalog mods/, schemat karty, łączenie poziomów, gniazda z dwóch ciał, atlas, pozy, pomiar, wypiek L1–L3 | brak | brak | nic; Blender tylko do sprawdzenia wypieku |
| **K1** (3) | Pokaz: noga, głowa, plecy | `noga-ploza`, `pokrywa-ciemienia`, `stelaz-plecowy` | cięcie nogi i nogawka, płyta na czaszce, rama na ubraniu | K0 |
| **K1b** (3) | Druga noga, grzebień, bęben | `przedramie-bebnowe`, `noga-kolek`, `grzebien-chlodzacy` | rura nośna, żebra, bęben narzędzi | K1; dłoń z próby poziomów |
| **K2** (3) | Głowa z kodu próby v2 | `ucho-modul`, `panel-skroni`, `wtyk-glowny` | płyta po powierzchni ciała | K0 |
| **K2b** (3) | Plecy, bark, antena | `antena`, `plyta-barku`, `kregoslup` | segmenty, płyta na obojczyku | K2 |
| **K3** (3) | Dłoń, palce, karwasz | `palce-mechaniczne`, `dlon-plytowa`, `karwasz-plytowy` | kołnierz nadgarstka, palce | K0 |
| **K3b** (3) | Dłonie bez pełnych palców | `dlon-zebrowa`, `chwytak-trojpalczasty`, `hak-dwudzielny` | szczypce, hak | K3 |
| **K4** (4) | Stopa, podudzie, orteza | `stopa-plytowa`, `noga-plytowa`, `noga-podporowa`, `orteza-nogi` | płyta z otwartym tyłem, listwa na ubraniu | K1 |
| **K5** (4) | Oko i nos | `oko-soczewka`, `oko-oprawa`, `plyta-oczodolu`, `nos-filtr` | oprawa oka, wkłady w nozdrzach | K2 |
| **K5b** (4) | Słuch, krtań, porty | `ucho-cewka`, `malzowina`, `krtan-glosnia`, `porty-karku` | małe porty | K2 |
| **K6** (3) | Osprzęt i gniazda na skroni | `szyna-skroniowa`, `pole-gniazd`, `kostka-danych` | osprzęt na szynie | K2, K5b |
| **K6b** (3) | Szyja, łata, czujnik | `obrecz-szyi`, `czujnik-ramienia`, `lata-skory` | pierścienie szyi, rysunek na skórze | K5b |
| **K7** (2) | Dwie ręce od łokcia | `reka-zebrowa`, `reka-plytowa` | zamknięty bęben łokcia, próba siłownika na wagach | K3 |
| **K7b** (3) | Listwy, walec, cięgno | `przedramie-listwowe`, `reka-robocza`, `reka-ciegnowa` | listwy, lej z taśmą | K7, K3b |
| **K8** (3) | Nogi od kolana | `kolano-krazkowe`, `noga-zebrowa`, `noga-schowkowa`; drugie cięcia: `noga-ploza/kolano` | zamknięty bęben kolana | K1, K4 |
| **K9** (1) | Bark | `gniazdo-barku`; drugie cięcia: `reka-zebrowa/bark`, `reka-plytowa/bark` | naramiennik na obojczyku, odstęp od ciała | K7 |
| **K10** (2) | Poziom 4 z siatki ciała | `reka-powlokowa`, `noga-powlokowa` | droga z ciała, ton skóry osoby | K0; dopełnia K1b, K7 i K9 |
| **K11** (3) | Tułów: wycięcia w ubraniu | `klapa-mostka`, `filtr-krwi`, `chlodnica-lopatkowa` | pola na mostku, boku i łopatkach | K2b |
| **K11b** (4) | Rzeczy na ubraniu i pokrowce | `listwa-ledzwiowa`, `ucho-asekuracyjne`, `uchwyt-narzedzi`, `pokrowiec` | części na ubraniu | K2b |
| **K12** (1) | Trudne kończyny | `reka-harmonijkowa`; drugie cięcia: `noga-plytowa/biodro` | pierścienie z wagami mieszanymi, misa biodra | K9, K10 |
| **K13** (3) | Skóra, która świeci | `sciezki`, `panel-skorny`, `tusz-reaktywny` | świecenie z wierzchołków w plikach postaci | zmiana w pakiecie renderera |
| **K13b** (1) | Laska i kula | `laska-kula` | poza chodu z podporą | zmiana w `rnd/crowd-pose.ts` i klipach |
| **K14** (2) | Twarz na głowie B | `zuchwa`, `plytki-podskorne` | kształty twarzy na sztywnej części | głowa B i jej kształty |
| **K15** (0) | Złożenie: osiem osób z kart, wpięcie w generator | brak | brak | K1–K11b; bez pozycji |

- **K0 jest warunkiem.** Bez pomiaru i łączenia poziomów K1 powstałaby jak dotychczasowe próby, czyli z warunkami na numer poziomu (fakt: 29 takich warunków w `P/poziomy/proteza.py`).
- **K1 daje wszystkie cztery poziomy trzech pozycji**, razem 12 wersji i ich L1–L3.
- **Wypiek L1–L3 jest częścią K0 i odbioru każdej partii.** K15 już tylko składa osiem osób i wpina wynik w generator, bo odkładanie wersji dalekich na koniec ukryłoby koszt całego tłumu.
- **Dlaczego te trzy:** każda ma inny obrys i inną trudność: płoza sprawdza cięcie nogi i nogawki oraz chód, pokrywa krzywiznę czaszki i włosy, stelaż dużą rzecz na ubraniu. Żadna nie buduje stawu, nie dotyka mimiki i nie świeci. Ryzyko: nogi nikt jeszcze nie próbował, a cięcie nogawki po jednej stronie na spodniach VRoid może wymagać ręcznej poprawki.
- **Przy małej ilości czasu:** K0, K1, K2, K3, K5b, K6: 16 pozycji na głowę, szyję, plecy, dłonie i nogę.
- K4–K11 nie zależą od nowych głów i strojów, ale po E3b, E3c i E10 trzeba powtórzyć pomiar gniazd. K13 czeka na zmianę w rendererze, K13b na pozę chodu z podporą, K14 na głowę B.

## 8. Test przyjęcia

**Karta (automat, bez Blendera):**
1. Schemat, komplet czterech poziomów, żadnego numeru ani nazwy poziomu w kodzie budowniczego; sztuczny piąty poziom z wymieszanych wartości się buduje.
2. Każda część trzyma się ciała albo innej części; siłownik ma sworznie na dwóch kościach.
3. Trójkąty w limicie; ten sam wynik bajt w bajt z dwóch procesów.
4. Każda część ma wersje L1–L3; zero w L3 tylko przy progu znikania do 45 m, proteza co najmniej 40. Sprawdzian pada na wersji 1 katalogu.
5. Zapisane mm z `roznica_bryly` zgadzają się z siatką (różnica obrysów poziomów w widoku, w którym wymiar leży).
6. Żadna karta bez wpisu w `silowniki` nie ma części rodzaju `silownik`.

**Ruch.** 24 pozy z klipów gry oraz pozy tłumu: łokieć 0, 60, 112 i 125 dla lewej ręki, do 143 dla prawej, kolano 0, 83, 117, 138, biodro 83, głowa +45°, −24°, bok 27°, ręka 8° od pionu na obu ciałach.
- Przenikanie ponad to, co ma zdrowa kończyna: do 3 mm na widoku, do 8 mm w zasłonięciu. Na głowie przy mruganiu i pięciu samogłoskach do 1 mm (żuchwa do 2).
- Szczelina przy kołnierzu: żadna dziura powyżej 1 mm. Rozciąganie taśm i mieszków 0,75–1,35.
- **Chód nóg:** punkt styku z karty (`styk_z_podloga`) w klipach chodu i biegu jest do 2 cm od podłogi (granica z ADR-0132, w. 210) i w czasie podparcia nie przesuwa się po niej bardziej niż stopa zdrowej nogi tej samej osoby. To samo na schodach i pochylni. Gra liczy dziś oparcie stóp z kostki i stałych długości nogi (fakt, `rnd/clips/move-clips.ts:121-136`), nie z podeszwy, dlatego płoza ma środek styku 60 mm przed kostką, a nie pod śródstopiem.
- Szczypce: prześwit między szczękami przy zamknięciu 0, 0,5 i 1 zgodny z rachunkiem (64, 35, 0 mm) z tolerancją 3 mm.
- Podeszwa 0–2 mm nad podłogą w staniu. Łokieć 150° i kolano 151° tylko w raporcie, z wykluczeniem czynności w karcie.

**Czytelność.** Kadr 1920 px, 80°, osiem kierunków, w dzień i w nocy. Piksel jest zmieniony przy różnicy ponad 10 w Lab wobec tej samej osoby bez pozycji.

| | 3 m | 10 m |
|---|---|---|
| Duża, poziomy 1–3 | co najmniej 30% pola z karty (`px_3m`) z 3 kierunków | co najmniej 30% pola `px_10m` z 3 kierunków |
| Średnia | jak wyżej | bez progu, zapisujemy wynik |
| Drobna | co najmniej 30% z 1 kierunku | bez progu |

Jeśli wynik przekracza 200% pola, karta ma zły wymiar albo coś jeszcze się zmieniło, i też wraca do poprawki. Próg 30% to propozycja; K0 sprawdza go na ręce i głowie z prób, zanim zacznie rozstrzygać.

**Odróżnialność.** Dwie pozycje w tym samym miejscu oraz dwa poziomy tej samej pozycji różnią się z 3 m co najmniej trzy razy mocniej niż dwa egzemplarze tej samej karty. Punkt odniesienia (fakt): pary poziomów ręki dały z 10 m 558–793 piksele. Para, która nie przechodzi, zostaje jedną kartą z wariantem.

**Oko.** Arkusz 3, 10 i 25 m na jasnej i ciemnej karnacji oraz na głowie kobiecej i męskiej. Osoba, która nie zna katalogu, mówi „co to jest” i „który poziom”; zalicza 7 z 10. Na koniec partii jeden podgląd w prawdziwym rendererze gry.

## 9. Kto co nosi

Dwie osobne liczby na osobę: **poziom wszczepu** (brak, 1–4) i **strój** (S1–S4). Zwykle są równe, u co piątej osoby różnią się z powodu z listy. Udziały na dzielnicę i zmianę, stroje, postawy i 24 przepisy zostają w `P/katalog/projekt-mieszkancy.md`; nazwy części trzeba tam czytać przez tabelę z rozdziału 3.

- W katalogu zawód ma od 5 (turysta) do 23 pozycji (doker). Turysta ma tylko drobiazgi i to jest zamierzone. Pracownik Kagami ma 9, urzędnik 10 (po dodaniu `malzowina`, `wtyk-glowny`, `nos-filtr`, `czujnik-ramienia`), z tego na poziomie 4 większość jest z 10 m niewidoczna, więc w grupie z tej firmy różnić ludzi muszą też ciała i głowy.
- Wygląd losuje osobny strumień obok `crowd-look`, więc zapis i złoty hash zostają bez zmian (do potwierdzenia przebiegiem).
- Losowanie warstwowe pilnuje, żeby na telefonie przy sześciu osobach na kafel nie zabrakło dużej modyfikacji.
- **Poza katalogiem:** wózek inwalidzki. To osobne zadanie (własny układ siedzenia, koła, krawężniki, schody), a ADR-0132 (w. 237) zostawia go poza zakresem. Laska i kula są w katalogu jako przedmiot noszony, ale wchodzą dopiero z pozą chodu (K13b).
- Próba na 10 000 osób sprawdza udziały zawodów, poziomów i braku wszczepu, z dolną i górną granicą każdego.

## 10. Tłum z generatora

**Decyzja użytkownika:** każdy mieszkaniec wychodzi z generatora. Figury z 11 brył znikają. Nie wracamy do nich po cichu i nie zmniejszamy liczby ludzi bez pytania.

### 10.1 Punkt startu (fakty)
- W godzinie 20:00 na `high`: 288 mieszkańców na mapie, do 46 w zasięgu, do 26 w kadrze, do 6 bliżej niż 8 m (`P/katalog/pomiar/tlum_liczba.txt`; policzone z kodu, bez ścian).
- Oprócz nich 453 nieruchome figury i 44 sprzedawców, którzy powyżej 8 m zamieniają się w figurę z brył (`sim/presentation/stand-in.ts:16-17`).
- Dziś cały tłum to jedna siatka i 3 wywołania na `high`. Pełna postać VRoid to 10–15 wywołań, więc 46 takich postaci nie wchodzi w grę. Budżet Krakowskiego to 541 wywołań, sceny telefonu na `low` 239 wywołań i 1,47 mln trójkątów (`tools/perf-budgets.json`).
- Czasu klatki na telefonie nikt jeszcze nie zmierzył.

### 10.2 Droga
Osoba powstaje w grze z części generatora według recepty: ciało, głowa, włosy, ubranie, do trzech modyfikacji, paleta. Jej wierzchołki trafiają raz do wspólnego bufora. Co klatkę procesor liczy 24 kości na osobę w L1–L3 i ok. 60 (z palcami i powiekami) dla najwyżej ośmiu osób L0. Wspólna tekstura kości podaje je karcie graficznej. W L1–L3 palce protezy stoją w jednej pozie z karty (`poza_palcow_L1_L3`), a zmianę L0 na L1 mierzymy też z telefonem i kubkiem w tej dłoni. Zostają wszystkie dzisiejsze czynności, kulenie i parasol.

| Wersja | Odległość | Trójkąty osoby | Co zostaje z modyfikacji |
|---|---|---|---|
| L0 | do 8 m, najwyżej 8 osób | 9–12 tys. | wszystko, palce, powieki; ok. 60 kości |
| L1 | 8–20 m | ok. 4 tys. | bryły bez śrub i wnętrz |
| L2 | 20–45 m | ok. 1,2 tys. | bryła znaku: łuk, bęben, płyta, rama |
| L3 | 45–90 m | 350–400 | obrys i kolor dużej części |

- Wersję wybiera wysokość osoby w pikselach, więc celowanie z przybliżeniem nie pokaże lekkiej wersji.
- Koszt trójkątów w rozdziale 10.7, dwa przypadki: z figurami i bez.
- Szacunek wywołań na `high`: ok. 8–10 zamiast 3. To rachunek, nie pomiar.
- Osoba, z którą gracz rozmawia albo którą potrącił, przechodzi na pełną postać z tej samej recepty. Dziś `promote` przenosi `look` i parasol (`sim/world/vehicle/strike.ts:158-170`), więc numer recepty jest już dostępny.
- Mimika kształtami nie działa na jedną osobę we wspólnej siatce. W L0 powieki i szczęka ruszają się kośćmi.
- Kolejność oszczędzania na głowie i górze ciała: najpierw dodatek na głowie i modyfikacja, potem włosy, rysunek twarzy, kolor góry, a kształt twarzy na końcu.

### 10.3 Triki i skąd są
| Trik | Źródło |
|---|---|
| Zasłonięci nie liczą pozy, z wyjątkiem bliższych niż 5 m; osobna ścieżka dla prostych i złożonych postaci | Cyberpunk 2077: Phantom Liberty, [slajdy z GDC 2024](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Tremblay_Charles_Anatomy_of_a.pdf) |
| Wspólne szablony materiału, maska i barwienie zamiast osobnych tekstur | Cyberpunk 2077, [artykuł Adobe z CD Projekt RED](https://www.adobe.com/products/substance3d/magazine/cyberpunk-2077-a-world-full-of-substance.html) |
| Wygląd jako lista składników | Cyberpunk 2077 według [dokumentacji społeczności modderów](https://wiki.redmodding.org/cyberpunk-2077-modding/for-mod-creators-theory/files-and-what-they-do/file-formats/appearance-.app-files), bez potwierdzenia studia |
| Pełna osoba z puli tylko blisko | Hitman 2, [slajdy u Intela](https://www.intel.com/content/dam/develop/external/us/en/documents/06-create-a-scalable-and-destructible-world-in-hitman2-807276.pdf) |
| Kości w teksturze, kolor przez maskę | [GPU Gems 3, rozdział 2](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-2-animated-crowd-rendering) |
| Zawód zawęża strój i części, a rozkład trzeba testować | Watch Dogs: Legion, [relacja prasowa z GDC 2021](https://www.4gamer.net/games/464/G046433/20210726074/) |
| Głowa i góra ciała dają najwięcej różnorodności | [McDonnell i in. 2009](https://www.tara.tcd.ie/items/9ffa2d7e-2a7a-4da5-8082-071b60ca0471) |

Progi odległości, liczby osób i trójkątów są nasze. Dla Cyberpunka 2077 nie znaleźliśmy ich w publicznym źródle, więc nie wolno pisać, że są „jak w Cyberpunku”.

**Odrzucone na teraz:** animacja wypieczona w teksturze (w Babylonie nie miesza ruchów i nie działa w przebiegu linii), obraz osoby zamiast siatki (z 60 m oszczędza mało, kosztuje pamięć i dodaje miejsce na skok), instancje modułów (każda osoba jest inna), ściskanie warstw ubrań w grze (robi to generator).

### 10.4 Bez sobowtórów
- Recepta zależy tylko od ziarna gry, listy miejsc oraz kafla i numeru osoby. Odwrócenie kamery nie może jej zmienić.
- **Powtórka** to ta sama trójka: głowa po mieszaniu, fryzura i góra stroju z kolorem. W promieniu 25 m od siebie dwie osoby nie mogą mieć tej samej trójki. Pojedyncza cecha może się powtórzyć, poza dużą modyfikacją z tym samym poziomem.
- **Sąsiedzi liczą się z tras i stałych miejsc**, a nie z chwilowego położenia. Kto może spotkać kogo, wynika z listy numerów, ich tras i miejsc na mapie; przydział powstaje raz na wczytanie, dla całej mapy, z ziarna. Kamera ani godzina go nie zmieniają.
- **Bez zmiany dziennej i nocnej w pierwszej wersji.** Numery obecne w południe losują z tabeli dziennej, dochodzące wieczorem z nocnej (`P/katalog/projekt-mieszkancy.md:70`), więc `:zmiana` w ziarnie jest niepotrzebna.
- **Policzone na 50 ziarnach** (trasy z kodu gry, 240 chwil na ziarno, bez ścian i pięter, `P/katalog/poprawki/sasiedzi.txt`):

| Kto na mapie | Osób | Par w 25 m | Różnych trójek wystarcza, mediana / najwięcej | Najwięcej sąsiadów jednej osoby |
|---|---|---|---|---|
| sami mieszkańcy, `high` | 313 | 1362 | 13 / 16 | 30 |
| z 453 figurami, `high` | 766 | 5699 | 38 / 40 | 67 |
| sami mieszkańcy, `low` | 66 | 55 | 4 / 5 | 6 |

  Dla mieszkańców 16 gór wystarcza na styk, z figurami potrzeba 40 trójek. Pary góra z kolorem (16 krojów w co najmniej 3 kolorach) i mieszanie głów dają je z zapasem, ale zawód i zamożność zawężają wybór, więc rachunek trzeba powtórzyć z tym zawężeniem przed T1.
- Na start 24 głowy z mieszaniem dwóch głów na osobę, 24 fryzury, 16 gór. Policzone: przy samych 24 głowach powtórka twarzy w kadrze 26 osób jest pewna, z głową, fryzurą i strojem szansa spada do 5,5% przed regułą sąsiedztwa.
- Każda osoba ma własną fazę i tempo kroku. Wymiana osób tylko poza wzrokiem gracza.

### 10.5 Etapy
Numeracja różni się od `P/katalog/projekt-tlum.md`: tam film to T5, a figury T6.

| Etap | Zakres | Przejście dalej |
|---|---|---|
| T0 | próba wykonalności, niżej | wynik z telefonu |
| T1 | 4 głowy, 2 ciała, 6 fryzur, 6 strojów, 2–3 pozycje z K1, wersje L0–L3, atlas | brak szwów, zmiana wersji do 1 piksela |
| T2 | nowy tłum za parametrem startu, wszystkie czynności | liczba wywołań nie rośnie z liczbą osób; złoty hash bez zmian |
| T3 | pełna biblioteka, zamożność, reguła sąsiedztwa | 50 ziaren bez powtórzonej trójki w 25 m; udziały w granicach; paczka w limicie |
| T4 | cień, rzadsze pozy daleko, usypianie zasłoniętych | limity z T0 |
| T5 | 44 sprzedawców i 453 nieruchome figury z tej samej biblioteki, co najmniej na trasie filmu i w Alchemii | brak podmiany osoby przy 6–8 m; wynik 128 osób z T0 co najmniej „do poprawy” |
| T6 | film z przejścia ulicą, ocena na ślepo, zgoda użytkownika, włączenie | nikt nie wskazuje zmiany wersji ani pary; film kontrolny z celowym skokiem ma zostać wykryty; warunek pamięci z 10.7 spełniony na komputerze i telefonie |
| T7 | przechodnie, kierowcy, metro; postacie dziecięce z własnym ciałem | tło bez plików VRoid |

Figury idą przed filmem, bo inaczej obok nowych ludzi stałyby postacie z brył. Włączanie dzielnicami jest możliwe tylko tam, gdzie nie ma już ani jednej figury z brył.

K0–K2 i T0 mogą iść obok siebie. Droga tłumu dotyczy silnika, więc potrzebuje osobnego ADR-u i nowych budżetów wywołań.

### 10.6 Próba wykonalności T0
**Pytania:** czy telefon użytkownika narysuje 46 i 128 różnych osób w 30 klatkach na sekundę, z kreską i cieniem; czy mieszczą się w pamięci; ile kosztuje to na `low`. Budowa, warianty i kroki są w zleceniu `S/brief-tlum-proba.md`. Próba jest za parametrem `?tlum=proba`, bez zmian dla gracza.

| Miara (telefon, `high`) | Osób | Dobrze | Do poprawy | Źle |
|---|---|---|---|---|
| Klatka, mediana / p95 | 46 i 128 | do 33 / 50 ms | do 40 / 60 ms | więcej |
| Przyrost wobec dzisiejszego tłumu | 46 | do 3 ms | 3–6 ms | więcej |
| | 128 | do 6 ms | 6–10 ms | więcej |
| Czas procesora na tłum | 46 | do 3 ms | do 5 ms | więcej |
| | 128 | do 6 ms | do 9 ms | więcej |
| Najdłuższa klatka przy wejściu kafla | 46 i 128 | do 50 ms | do 80 ms | więcej |
| Wywołania tłumu | 46 i 128 | do 10 | 11–16 | więcej |
| Pamięć buforów i atlasu tłumu | 46 i 128 | do 40 MiB | do 60 MiB | więcej |
| Obsada i atlas tłumu w limicie profilu (10.7) | – | mieści się | – | nie mieści się |
| `low`, 5 osób: trójkąty wszystkich przebiegów | 5 | do 41 tys. | do 80 tys. | więcej |

Progi dla 128 osób i dla `low` to propozycja. Przyrost poniżej 1 ms przy 46 osobach też jest sygnałem: podnosimy szczegół L1 i L2.

**Decyzja z góry:** 46 osób w „dobrze” otwiera T1. Wynik 128 osób rozstrzyga o T5: „dobrze” albo „do poprawy” otwiera figury i sprzedawców bez dodatkowych cięć, „źle” oznacza, że przed T5 idą kroki 1–4 niżej, bo bez figur nie ma filmu ani włączenia. Jeśli gra już bez tłumu przekracza 33 ms, wynik mówi o całej grze i próba niczego nie rozstrzyga o tłumie.

**Gdy wyjdzie źle,** po kolei, z pomiarem po każdym kroku:
1. mniej tego, czego nie widać: osoby za plecami, cień z lżejszej wersji, obrys tylko blisko;
2. mniej osób w L0 (4 zamiast 8) i lżejsze L1;
3. rzadsze pozy daleko, składanie osób w wątku roboczym;
4. instancje z animacją w teksturze tylko dla L2 i L3, z własną poprawką przebiegu linii;
5. dopiero wtedy pytanie do użytkownika z filmem i liczbami.

Do czasu T6 dzisiejszy tłum zostaje w grze, bo nowy jest za parametrem.

### 10.7 Budżety: trójkąty, pamięć, paczka

**Trójkąty tłumu, rachunek z `P/katalog/projekt-tlum.md:112`:**

| Przypadek | Na jeden przebieg | We wszystkich przebiegach |
|---|---|---|
| `high`, typowy najgorszy kadr bez figur | ok. 80 tys. | nie policzono w projekcie |
| `high`, najgorsze miejsce z figurami, bez odrzucania osób za plecami | ok. 285 tys. | ok. 1,06 mln |
| `low`, 5 mieszkańców, wersje jak na `high` | ok. 35 tys. | ok. 70 tys. przy kolorze i obrysie |

- **Licznik budżetu sumuje wszystkie przebiegi** (fakt: `packages/engine/src/perf/perf-probe.ts:39` czyta `getActiveIndices`, a Babylon dolicza je przy każdym rysowaniu siatki, także obrysu i G-bufora). Dlatego porównanie jednego przebiegu z limitem, jak w `P/katalog/projekt-triki.md`, jest zbyt łagodne.
- **`phone-low`:** limit 1,47 mln, zajęte 1,429 mln, wolne ok. 41 tys. we wszystkich przebiegach, czyli ok. 20 tys. na przebieg. Tłum z wersjami jak na `high` się nie mieści. Propozycja: na `low` L0 najwyżej 2 osoby, L1 do 2,5 tys., bez drugiego przebiegu obrysu. To też jest ok. 30 tys. na przebieg, więc i tak potrzebny będzie wyższy limit. Decyzja po T0, z liczbą z pomiaru.
- **Telefon na `high`** ma budżet wywołań, ale nie ma limitu trójkątów ani żadnego pomiaru czasu klatki (rozdział 13). T0 daje pierwsze liczby.

**Pamięć tekstur obsady i atlasu tłumu** (obsada: pomiar z ADR-0076; atlas i bufory: rachunek):

| | Limit | Obsada | Atlas tłumu | Mori z E-etapów | Razem | Wniosek |
|---|---|---|---|---|---|---|
| Komputer | 300 MiB | 299,0 | 42,7 (`P/katalog/projekt-tlum.md:119`) | 5,3 | 347 | nie mieści się |
| Telefon `high` dziś | 300 MiB | 299,0 | 8 | 5,3 | 312 | nie mieści się |
| Telefon `high` z obsadą 512 px | 100 MiB | 90,0 | 8 | do 5,3 | 98–103 | mieści się bez Moriego; Mori też w 512 px |
| Telefon `low` | 100 MiB | 90,0 | 8 | do 5,3 | 98–103 | jak wyżej |

- **Telefon (propozycja, jedna droga):** na każdej jakości bierze obsadę 512 px. Komplet `packages/app/public/models/512` jeszcze nie istnieje, jego zrobienie to etap 5b z ADR-0076. Bez niego T1 nie rusza na telefonie.
- **Komputer (propozycja):** przed włączeniem tłumu (T6) znikają z pamięci co najmniej dwa pliki dawców VRoid albo przechodzą na 512 px, średnio 30,3 MiB zysku na plik, razem ok. 286 MiB. Dawcy i tak mają zniknąć w T7.
- Bufory: ok. 190 KB na osobę dla L1–L3 (48 B na wierzchołek), czyli ok. 9 MB przy 46 i 25 MB przy 130 osobach, plus 3 MB na osiem miejsc L0. Z atlasem telefonu ok. 36 MB przy 130 osobach, w progu T0.

**Paczka gry.** Limit obsady to 80 MiB (decyzja 7.11), po etapie 5b zajęte 66,7 MiB, wolne ok. 13,3 MiB. Pełna biblioteka wychodzi w rachunku na ok. 27,5 MB: moduły ludzi 13,1 MB (24 głowy, 24 fryzury, 4 ciała, 16 gór, 10 dołów, 8 par butów, ×1,15 na miejsca cięcia) i modyfikacje 14,4 MB, z L0–L3, po 40 B na trójkąt. **To dwa razy więcej niż zapas.** Kolejność oszczędzania: moduły bliskie (L0) kompresją siatek, potem wczytywanie dzielnicami, potem mniej krojów. T1 mierzy bajty na pilotowej bibliotece i dopiero wtedy ustala się liczbę krojów albo prosi o wyższy limit.

## 11. Pytania do użytkownika

1. **15 minut z telefonem na próbę T0?** Rekomendacja: tak, przed budową biblioteki tłumu. Bez tego nie wiemy, ile szczegółu telefon uniesie.
2. **Dzieci w tłumie ulicznym?** Rekomendacja: nie w tym zadaniu. Najpierw zastąpić istniejące postacie dziecięce własnym ciałem z generatora, bez wszczepów.
3. **Zmienić nazwy NEUROTEK i „KIROSHI · SKAN”, zanim trafią na modele?** Rekomendacja: tak, obie. „Kiroshi” to marka z Cyberpunka 2077 (`packages/ui/src/i18n/pl/world.ts:268`), a NEUROTEK to zarejestrowany [znak amerykańskiej firmy medycznej](https://trademarks.justia.com/owners/neurotek-technologies-llc-4480926).
4. **Jeśli telefon nie da rady, co oddać najpierw?** Rekomendacja: szczegół najbliższych osób i cień tłumu, a liczbę ludzi na końcu.
5. **Twarze obsady w 512 px na telefonie?** Rekomendacja: tak, po obejrzeniu zrzutu rozmowy z etapu 5b. Zapas: same twarze zostają w 1024 px.

**Do wiadomości:** 453 nieruchome figury i 44 sprzedawców wchodzą w zakres („wszyscy mieszkańcy” z decyzji użytkownika), jako etap T5, przed włączeniem.

## 12. Czego nie wiadomo

- Żadna noga, bęben ani element twarzy nie były zbudowane. Ich wygląd i trójkąty są najmniej pewne.
- Poziomy były sprawdzane tylko na jasnej skórze. Granat i szarość na ciemnej karnacji mogą wymagać jaśniejszego kołnierza.
- Chwyt broni i telefonu w `chwytak-trojpalczasty`, `hak-dwudzielny` i `dlon-zebrowa` trzeba sprawdzić w grze.
- Wycięcia w rękawach i nogawkach zależą od strojów z E10. Do tego czasu są dwa zastępcze: krótki rękaw i podwinięta nogawka.
- Nazwy własne części (`P/katalog/projekt-mieszkancy.md`, 6.6) nie były sprawdzone jako znaki towarowe.
- Ile trwa partia. Pierwszy pomiar da K1.
- Czy różnice 8–28 mm między poziomami widać z 3 m tak samo mocno jak w próbie ręki. Sprawdza to arkusz z rozdziału 8.
- Jak zachowają się laska i kula, bo pozy chodu z podporą nie ma.
- Rozmiar modułów ludzi to szacunek autora katalogu, bez jednej zbudowanej głowy ani kroju w tej postaci.

## 13. Odpowiedź na krytykę

Wszystkie 19 uwag jest wdrożonych. W trzech z nich jedno twierdzenie się nie potwierdziło, choć poprawka i tak była potrzebna:

| Uwaga | Co się nie zgadza | Dowód | Co zostało z uwagi |
|---|---|---|---|
| Telefon na `high` nie ma żadnego budżetu | Budżet wywołań ma | ADR-0079 (w. 15, 18–19): urządzeniem odniesienia jest mocny telefon na High, a wywołania scen high w `tools/perf-budgets.json` podniesiono pod ten cel | nie ma limitu trójkątów ani pomiaru czasu klatki; T0 je daje |
| 16 gór i 24 głowy na pewno nie wystarczą w 25 m | Dla samych mieszkańców wystarczają, choć na styk | 50 ziaren z trasami gry: najwięcej 16 (`P/katalog/poprawki/sasiedzi.txt`) | z figurami potrzeba 40, dlatego powtórką jest trójka z kolorem, a przydział powstaje raz na mapę |
| Kagami ma dostać m.in. `klapa-mostka` i `reka-powlokowa` | Już je ma | karty w `katalog.json`, pole `zawody` | zawód dostał cztery inne pozycje: `malzowina`, `wtyk-glowny`, `nos-filtr`, `czujnik-ramienia` |

**Gdzie krytyka była za łagodna:** wolne 41 tys. trójkątów na `phone-low` to suma wszystkich przebiegów, a nie jeden (rozdział 10.7), a biblioteka części nie mieści się w paczce.

**Główne zmiany w wersji 2:**
- poprawione mechanizmy: trzy nogi bez pozornych amortyzatorów, szczypce zamiast szczęk co 120°, `reka-robocza` z zamkniętą obudową napędu;
- każda proteza zostaje widoczna w L3; trójkąty z narzutem ×1,4; cięcia w trzech rękach wpisane w liczby;
- różnica bryły między poziomami 1–3 w każdej karcie z bryłą; własne motywy poziomu 4 dla `panel-skroni`, `plyta-oczodolu`, `pokrywa-ciemienia`, `plyta-barku` i `karwasz-plytowy`;
- trzy nowe pozycje: `nos-filtr`, `czujnik-ramienia`, `laska-kula`; Genzō na poziomie 2;
- K1 do trzech pozycji, żadna partia powyżej czterech, wypiek L1–L3 w K0;
- stała lista miejsc cięcia ubrań, test chodu nóg, zakaz pary soczewek;
- rachunek pamięci osobno dla komputera, telefonu `high` i `low`; figury i sprzedawcy przed filmem.
