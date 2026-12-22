# Katalog modyfikacji ciała do generatora postaci (ADR-0132, rozszerzone E9)

Stan na 22.12: projekt, wersja 2 po niezależnej krytyce (co z niej przyjęto i czego nie, rozdział 13). Nic z tego katalogu nie zostało jeszcze zbudowane ani zmierzone poza częściami z dwóch prób (ręka w czterech poziomach oraz ucho, panel skroni i kręgosłup v2).

- **Fakt** ma plik i linię albo raport próby. Wszystko inne w tym dokumencie to **propozycja**, także wymiary, trójkąty i czytelność z 10 m.
- Skróty: `rnd/` = `packages/engine/src/renderer/`, `npr/` = `packages/engine/src/npr/`, `sim/` = `packages/sim/src/`, `P/` = `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/`. `S/` = katalog nad `P/`. L i P to lewa i prawa strona ciała.
- Dane do budowy są w `P/katalog/katalog.json`. Opisy kart w rozdziale 4 powstają z tych samych danych (`P/katalog/scalenie/buduj.py`), więc plik MD i JSON się nie rozjadą, dopóki zmienia się dane, a nie wynik.

## 1. W skrócie

1. **@N@ pozycji:** 40 elementów, 12 protez częściowych, 9 całych. Każda ma cztery poziomy, a dwie pary dzielą poziom 4, więc różnych wykonań jest @W@. Różnych brył jest mniej, @BRYL@: `reka-powlokowa` i `noga-powlokowa` mają na wszystkich poziomach jedną siatkę w innym wykończeniu, a sześć pozycji to rysunek na skórze. Liczba @BRYL@ mówi, ile jest do zbudowania.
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

**Miejsca cięcia ubrań.** Ubranie wolno przeciąć tylko w dziesięciu miejscach: @MIEJSCA@. Każdy krój ma tam podział siatki i gotowy brzeg, a gra albo generator włącza lub wyłącza kawałki. Karta wskazuje miejsca z listy (pole `miejsca_ciecia`), własnego otworu nie rysuje. Rzeczy na głowę, okulary, szal i plecak nie mają wycięć: albo pasują, albo para się wyklucza.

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

**Ośmioro nazwanych (tabela z ADR-0132, w. 95–104, przyjęta przez użytkownika, w. 254):** @NAZWANI@.

## 4. Pozycje

Każda karta: rodzaj, rodzina, wielkość, partia; miejsce i strona; budowa; cztery poziomy; liczby. Trójkąty podaję dla najbliższej wersji, dla poziomów 1/2/3/4: najpierw rozpis, potem wartość spodziewana w budowie. Czytelność z 10 m jest przewidywaniem z wymiarów. Na poziomie 4 większość pozycji celowo przestaje być widoczna z 10 m, bo bogaty chowa; zamożność niosą wtedy strój i postawa.

@KARTY@
**Pary, które są najbliżej siebie:**
- `reka-plytowa` i `reka-powlokowa` mają wspólny poziom 4, tak samo `noga-plytowa` od biodra i `noga-powlokowa`. To jedna siatka, liczona raz.
- `ucho-modul`, `ucho-cewka`, `malzowina`: puszka zamiast ucha, krążek obok ucha, ludzkie ucho z innego materiału.
- `porty-karku` i `wtyk-glowny`: drobne dołki na szyi i jedna wypukła płytka na czaszce. Jeśli arkusz K5 pokaże je jako podobne, zostaje `wtyk-glowny`.
- `dlon-plytowa` i `dlon-zebrowa` różnią się z 3 m prześwitami, a z 10 m prawie wcale.
- `noga-kolek` i `noga-zebrowa`: jedna rura i dwie szyny z oknem 34 mm.

## 5. Co się wyklucza

**Kończyny.** Po jednej stronie jest jedno zakończenie ręki, więc wszystkie dłonie, przedramiona i ręce wykluczają się między sobą po tej stronie. `karwasz-plytowy` wymaga zdrowego przedramienia. Tak samo jedna pozycja na nogę, z wyjątkami: `orteza-nogi` ze `stopa-plytowa` i `uchwyt-narzedzi` z protezą od podudzia w dół. Pozycje na skórze wymagają w tym miejscu zdrowej skóry.

**Reszta** (z = zawsze, s = po tej samej stronie):

@WYK@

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

@PARTIE@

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

**Paczka gry.** Limit obsady to 80 MiB (decyzja 7.11), po etapie 5b zajęte 66,7 MiB, wolne ok. 13,3 MiB. Pełna biblioteka wychodzi w rachunku na ok. 27,5 MB: moduły ludzi @MBO@ MB (24 głowy, 24 fryzury, 4 ciała, 16 gór, 10 dołów, 8 par butów, ×1,15 na miejsca cięcia) i modyfikacje @MBM@ MB, z L0–L3, po 40 B na trójkąt. **To dwa razy więcej niż zapas.** Kolejność oszczędzania: moduły bliskie (L0) kompresją siatek, potem wczytywanie dzielnicami, potem mniej krojów. T1 mierzy bajty na pilotowej bibliotece i dopiero wtedy ustala się liczbę krojów albo prosi o wyższy limit.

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
