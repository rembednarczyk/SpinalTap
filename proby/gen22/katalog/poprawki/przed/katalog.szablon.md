# Katalog modyfikacji ciała do generatora postaci (ADR-0132, rozszerzone E9)

Stan na 22.12: projekt. Nic z tego katalogu nie zostało jeszcze zbudowane ani zmierzone poza częściami z dwóch prób (ręka w czterech poziomach oraz ucho, panel skroni i kręgosłup v2).

- **Fakt** ma plik i linię albo raport próby. Wszystko inne w tym dokumencie to **propozycja**, także wymiary, trójkąty i czytelność z 10 m.
- Skróty: `rnd/` = `packages/engine/src/renderer/`, `npr/` = `packages/engine/src/npr/`, `sim/` = `packages/sim/src/`, `P/` = `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/`. L i P to lewa i prawa strona ciała.
- Dane do budowy są w `P/katalog/katalog.json`. Opisy kart w rozdziale 4 powstają z tych samych danych (`P/katalog/scalenie/buduj.py`), więc plik MD i JSON się nie rozjadą, dopóki zmienia się dane, a nie wynik.

## 1. W skrócie

1. **@N@ pozycji:** 37 elementów, 12 protez częściowych, 9 całych. Każda ma cztery poziomy, a dwie pary dzielą poziom 4, więc różnych wykonań jest @W@. Projekty miały razem 71 pozycji i 3 kolejne wzięte z przepisów mieszkańców: 11 połączyłem, 5 idzie do rezerwy.
2. **Jeden zestaw:** osiem rodzajów części, jeden atlas, jeden materiał. Poziom to zestaw liczb i nazw w danych. Budowniczy nie zna numeru poziomu.
3. **Pierwsza partia (K1)** to sześć pozycji o różnych sylwetkach: płoza, trzpień, ręka z bębnem, pokrywa ciemienia, grzebień na głowie i stelaż na plecach. Żadna nie wymaga zmian w silniku.
4. **Tłum z generatora:** jedna wspólna siatka i jedna tekstura kości, składanie osób z części w grze. O wykonalności rozstrzyga próba T0 na telefonie, którą można zrobić przed biblioteką części.
5. **Najsłabsze miejsca:** czytelność nóg i twarzy oceniona tylko z wymiarów, koszt na telefonie nieznany, trójkąty rąk zwykle wychodzą w budowie o ok. 40% wyższe niż w rozpisie.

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

## 3. Rozstrzygnięte sprzeczności

| Spór | Rozstrzygnięcie | Dlaczego |
|---|---|---|
| Liczby tłumu: brief 12/8/4 i 60 m, projekty podają inne | 32/18/6 na kafel, zasięg 90/70/40 m | fakt: `sim/content/crowd.ts:30`, `rnd/babylon-renderer.ts:100`; brief powtarza starszą wersję z ADR-0041 |
| Telefon: profil `low` (projekt trików) czy `high` (projekt tłumu) | Liczymy `high`, `low` jest zapasem | fakt: domyślna jakość jest `high` także na dotyku (`packages/ui/src/store/ui-vm.ts:475`) |
| Obrys modeli „6 mm” w trzech projektach | Pliki postaci nie mają dziś bryłowego obrysu, kreskę robi osobny przebieg w `medium` i `high`. Tłum ma iść tą samą drogą; w `low` cienki obrys tylko blisko | fakt: `rnd/model-library.ts:310-312` (`outline ?? false`), `npr/quality.ts`. Mniej o ok. 2 wywołania. Do sprawdzenia w T0 |
| Czy szczeliny widać z 10 m | Karta nie może liczyć na szczelinę węższą niż 26 mm | reguła briefu; kreska jeszcze ją zwęża |
| Tłok przez staw: kości w silniku, nieruchoma szyna czy zwykłe wagi | Domyślnie zamknięty bęben. Siłownik na wagach do 120° jako próba w K7, tylko na lewej ręce i tylko w `reka-zebrowa` | rachunek z projektu technicznego daje rozjazd 4 mm do 120° i brak rozwiązania dla 150° |
| Po której stronie dawać protezę ręki | Lewa domyślnie. Osoba z parasolem dostaje dużą modyfikację na nodze, głowie albo plecach | fakt: w pozach tłumu lewy łokieć nie przekracza 112°, a prawy dochodzi do 143° przy telefonie i 135° przy papierosie i piciu (policzone z `rnd/activity-poses.ts`, `P/katalog/scalenie/lokcie.txt`). Parasol jest zawsze w lewej (`rnd/crowd-pose.ts:119-120`) |
| Czy potrzebna jest wiedza o czynności osoby | Nie na start, bo lewa ręka mieści się w każdej pozie tłumu | wynika z wiersza wyżej; nowe pole kontraktu potrzebne jest tylko do reguły sąsiedztwa i decyduje o nim Architekt |
| Osłona od strony ciała | Najwyżej obrys zdrowej ręki, masa na zewnątrz. Przenikanie liczymy względem zdrowej kończyny tej samej osoby | fakt: w próbie osłona wchodziła w tułów na 18–19 mm (`P/poziomy/raport.md`), a na `base-female.vrm` zdrowa dłoń już dziś wchodzi w spódnicę |
| Wersje odległości: trzy (A, B, C) czy cztery (L0–L3) | Cztery, z progami w pikselach. Karta ma gęstość jako liczbę, więc czwarta wersja to czwarty wiersz danych | zasięg 90 m potrzebuje wersji lżejszej niż dla 25 m |
| Próg zmiany wersji: pół piksela czy jeden | Przyjęcie: do 1 piksela i film oceniony na ślepo. Pół piksela jest celem | 3,5 mm z 8 m przy 4 tys. trójkątów nie ma potwierdzenia w żadnej próbie |
| Kiedy część może zniknąć | Drobna i średnia, gdy jej dłuższy wymiar ma mniej niż 2 piksele (metry = mm / 1,75). Duża i każda proteza nigdy | zakaz gubienia dużej modyfikacji z briefu |
| Progi widoczności: 90 pikseli czy 120 i 400 | Próg z wymiaru karty: 30% pola znaku (rozdział 8) | jedna liczba dla ręki i dla gniazda zawsze jest zła dla jednego z nich |
| Trójkąty ręki: rozpis 3360, próba 4776 | Limit 4000 zostaje, rozpis traktujemy jako zaniżony o ok. 40% | `P/poziomy/tmp/liczby-po.txt`; sposób zejścia w rozdziale 6 |
| Ile naraz w tłumie | Jedna duża i dwie drobne, albo jedna średnia i dwie drobne, rzadko dwie średnie i drobna | projekty różniły się o jedną średnią; wybrałem wersję z zestawami, bo da się ją sprawdzić automatycznie |
| Brak jednego poziomu w pięciu kartach | Każda karta ma cztery poziomy. Dodane: `reka-ciegnowa` 3, `noga-podporowa` 4, `listwa-ledzwiowa` 4, `stelaz-plecowy` 4, `tusz-reaktywny` 3 | dodane wykonania mają własny użytek, np. futerał instrumentu zamiast skrzynki |
| Naramiennik w dwóch projektach | Jedna karta `plyta-barku`; naramiennik protezy jest częścią `reka-plytowa` | ta sama bryła 150–165 × 120–130 mm |
| Atlas: osobny dla modyfikacji czy wspólny z tłumem | Jeden układ pól. Nazwani mają go jako arkusz 1024, tłum jako ćwiartkę atlasu ubrań (512 na telefonie) | osobny arkusz w tłumie rozbiłby jedno wywołanie |
| Pamięć na telefonie: 2 × 1024² | 1024² na ubrania i modyfikacje oraz 1024 × 512 na twarze, ok. 8 MiB | obsada nazwana ma 90 MiB, a 10,7 MiB przekracza limit 100 |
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

**Ośmioro nazwanych (ustalenia z ADR-0132):** Mori `ucho-modul` z własnym kablem, Kaito `panel-skroni`, Ren `panel-skorny` na dłoni, Oyaji `reka-plytowa` poziom 1, Kurosawa `lata-skory` w wariancie linii i perłowe `palce-mechaniczne`, Genzō `oko-oprawa` poziom 1. Ume i Nao bez wszczepów.

## 4. Pozycje

Każda karta: rodzaj, rodzina, wielkość, partia; miejsce i strona; budowa; cztery poziomy; liczby. Trójkąty podaję dla najbliższej wersji, dla poziomów 1/2/3/4. Czytelność z 10 m jest przewidywaniem z wymiarów. Na poziomie 4 większość pozycji celowo przestaje być widoczna z 10 m, bo bogaty chowa; zamożność niosą wtedy strój i postawa.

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
- Rzecz noszona do 8 mm nad skórą leży pod luźnym rękawem, 8–20 mm wymaga luzu albo wycięcia, powyżej 20 mm wycięcia z podwiniętym brzegiem.
- Długa nogawka: tylko `orteza-nogi`, `uchwyt-narzedzi` i stopa. Dlatego osoby z protezą nogi dostają krótki dół albo jedną nogawkę podwiniętą.
- Kaptur i czapka mają dziś po ok. 12% osób (`rnd/crowd-look.ts`). Dla nich losuje się modyfikację z twarzy, kończyn albo tułowia, nigdy z czaszki.

**Zakazy bez wyjątku.** Poniżej 18 lat żadnej pozycji z katalogu; pilnuje tego narzędzie. Bez obrazu krwi i ran, bez kulawego chodu jako znaku protezy, bez komentarzy w dialogach. Tłum nie dostaje węża Hebi. Nie budujemy: pary jednolitych jasnych krążków zamiast oczu, trzech świecących punktów w trójkącie, okrągłego świecącego krążka na klatce, opaski zamiast obu oczu, irokeza z kabli, kłów i szponów, bo kojarzą się z istniejącymi postaciami.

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

- **Modyfikacja w dalszych wersjach:** L1 45% trójkątów i najwyżej 1400, L2 15% i najwyżej 350, L3 5% i najwyżej 110. Wartości startowe, w JSON policzone dla poziomu 2.
- **Ręka do 4000 trójkątów.** Trzy pozycje od barku przekroczą limit, jeśli powtórzy się nadwyżka z próby: `reka-harmonijkowa` (do 5300), `reka-plytowa` (do 5300), `reka-zebrowa` (do 4600). Cięcia w tej kolejności: człony palców z 8 na 6 boków, brak wnętrz skorup, które widać tylko z bliska, śruby w atlasie. Kształtu nie ruszamy.
- `pokrowiec` nie liczy się osobno, tylko razem z tym, co osłania.
- **Poziom na jednej osobie** różni się najwyżej o jeden. Wyjątki z powodem: zwolniony pracownik z firmową ręką, demobil, darmowa klinika, spadek.

## 7. Kolejność partii

Partia to 1–2 godziny pracy (założenie zlecenia, bez pomiaru) i jeden Blender naraz. Najwyżej trzy obiegi poprawek na pozycję, potem pozycja wypada z opisem powodu. Kolumna „Partia” podaje liczbę nowych pozycji.

@PARTIE@

- **K0 jest warunkiem.** Bez pomiaru i łączenia poziomów K1 powstałaby jak dotychczasowe próby, czyli z warunkami na numer poziomu (fakt: 29 takich warunków w `P/poziomy/proteza.py`).
- **K1 daje poziomy 1–3 dla sześciu pozycji i poziom 4 dla pięciu.** Poziom 4 w `przedramie-bebnowe` potrzebuje siatki z ciała i kończy się w K10. Gdy czasu zabraknie, z K1 wypada `przedramie-bebnowe` (jedyna z ryzykiem trójkątów), a reszta zostaje.
- **Dlaczego te sześć:** dwie nogi, ręka, dwie głowy i plecy, każda z innym obrysem, bez dopasowania do mimiki, bez świecenia. Nogi mają zdrowe kolano, więc nie budują stawu. Ryzyko: nóg nikt jeszcze nie próbował, a cięcie nogawki po jednej stronie na siatce spodni VRoid może wymagać ręcznej poprawki.
- **Przy małej ilości czasu:** K0, K1, K2, K3, K6. To 23 pozycje na głowę, szyję, plecy, ręce i nogi.
- K4–K11 nie zależą od nowych głów i strojów, ale po E3b, E3c i E10 trzeba powtórzyć pomiar gniazd. K13 i K14 czekają na kod silnika i głowę B.

## 8. Test przyjęcia

**Karta (automat, bez Blendera):**
1. Schemat, komplet czterech poziomów, żadnego numeru ani nazwy poziomu w kodzie budowniczego; sztuczny piąty poziom z wymieszanych wartości się buduje.
2. Każda część trzyma się ciała albo innej części; siłownik ma sworznie na dwóch kościach.
3. Trójkąty w limicie; ten sam wynik bajt w bajt z dwóch procesów.

**Ruch.** 24 pozy z klipów gry oraz pozy tłumu: łokieć 0, 60, 112 i 125 dla lewej ręki, do 143 dla prawej, kolano 0, 83, 117, 138, biodro 83, głowa +45°, −24°, bok 27°, ręka 8° od pionu na obu ciałach.
- Przenikanie ponad to, co ma zdrowa kończyna: do 3 mm na widoku, do 8 mm w zasłonięciu. Na głowie przy mruganiu i pięciu samogłoskach do 1 mm (żuchwa do 2).
- Szczelina przy kołnierzu: żadna dziura powyżej 1 mm. Rozciąganie taśm i mieszków 0,75–1,35.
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

- W katalogu zawód ma od 2 (turysta) do 22 pozycji (doker). Turysta ma tylko drobiazgi i to jest zamierzone. Pracownik Kagami ma 5, więc w grupie trzech osób z tej firmy części się powtórzą, a różnić je muszą ciała i głowy.
- Wygląd losuje osobny strumień obok `crowd-look`, więc zapis i złoty hash zostają bez zmian (do potwierdzenia przebiegiem).
- Losowanie warstwowe pilnuje, żeby na telefonie przy sześciu osobach na kafel nie zabrakło dużej modyfikacji.
- Próba na 10 000 osób sprawdza udziały zawodów, poziomów i braku wszczepu, z dolną i górną granicą każdego.

## 10. Tłum z generatora

**Decyzja użytkownika:** każdy mieszkaniec wychodzi z generatora. Figury z 11 brył znikają. Nie wracamy do nich po cichu i nie zmniejszamy liczby ludzi bez pytania.

### 10.1 Punkt startu (fakty)
- W godzinie 20:00 na `high`: 288 mieszkańców na mapie, do 46 w zasięgu, do 26 w kadrze, do 6 bliżej niż 8 m (`P/katalog/pomiar/tlum_liczba.txt`; policzone z kodu, bez ścian).
- Oprócz nich 453 nieruchome figury i 44 sprzedawców, którzy powyżej 8 m zamieniają się w figurę z brył (`sim/presentation/stand-in.ts:16-17`).
- Dziś cały tłum to jedna siatka i 3 wywołania na `high`. Pełna postać VRoid to 10–15 wywołań, więc 46 takich postaci nie wchodzi w grę. Budżet Krakowskiego to 541 wywołań, sceny telefonu na `low` 239 wywołań i 1,47 mln trójkątów (`tools/perf-budgets.json`).
- Czasu klatki na telefonie nikt jeszcze nie zmierzył.

### 10.2 Droga
Osoba powstaje w grze z części generatora według recepty: ciało, głowa, włosy, ubranie, do trzech modyfikacji, paleta. Jej wierzchołki trafiają raz do wspólnego bufora. Co klatkę procesor liczy tylko 24 kości na osobę, a wspólna tekstura kości podaje je karcie graficznej. Zostają wszystkie dzisiejsze czynności, kulenie i parasol.

| Wersja | Odległość | Trójkąty osoby | Co zostaje z modyfikacji |
|---|---|---|---|
| L0 | do 8 m, najwyżej 8 osób | 9–12 tys. | wszystko, palce, powieki |
| L1 | 8–20 m | ok. 4 tys. | bryły bez śrub i wnętrz |
| L2 | 20–45 m | ok. 1,2 tys. | bryła znaku: łuk, bęben, płyta, rama |
| L3 | 45–90 m | 350–400 | obrys i kolor dużej części |

- Wersję wybiera wysokość osoby w pikselach, więc celowanie z przybliżeniem nie pokaże lekkiej wersji.
- Szacunek kosztu na `high`: ok. 8–10 wywołań zamiast 3 i ok. 80 tys. trójkątów tłumu na przebieg w kadrze zamiast 18 tys. To rachunek, nie pomiar.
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
- Recepta zależy tylko od ziarna, kafla i numeru. Odwrócenie kamery nie może jej zmienić.
- W promieniu 25 m nie powtarza się głowa, góra stroju ani duża modyfikacja z tym samym poziomem.
- Na start 24 głowy z mieszaniem dwóch głów na osobę, 24 fryzury, 16 gór. Policzone: przy samych 24 głowach powtórka twarzy w kadrze 26 osób jest pewna, z głową, fryzurą i strojem szansa spada do 5,5% przed regułą sąsiedztwa.
- Każda osoba ma własną fazę i tempo kroku. Wymiana osób tylko poza wzrokiem gracza.

### 10.5 Etapy
| Etap | Zakres | Przejście dalej |
|---|---|---|
| T0 | próba wykonalności, niżej | wynik z telefonu |
| T1 | 4 głowy, 2 ciała, 6 fryzur, 6 strojów, 2–3 pozycje z K1, wersje L0–L3, atlas | brak szwów, zmiana wersji do 1 piksela |
| T2 | nowy tłum za parametrem startu, wszystkie czynności | liczba wywołań nie rośnie z liczbą osób; złoty hash bez zmian |
| T3 | pełna biblioteka, zamożność, reguła sąsiedztwa | 50 ziaren bez pary w 25 m; udziały w granicach |
| T4 | cień, rzadsze pozy daleko, usypianie zasłoniętych | limity z T0 |
| T5 | film z przejścia ulicą, ocena na ślepo, zgoda użytkownika, włączenie | nikt nie wskazuje zmiany wersji ani pary; film kontrolny z celowym skokiem ma zostać wykryty |
| T6 | 44 sprzedawców i 453 nieruchome figury | brak podmiany osoby przy 6–8 m |
| T7 | przechodnie, kierowcy, metro; postacie dziecięce z własnym ciałem | tło bez plików VRoid |

K0–K2 i T0 mogą iść obok siebie. Droga tłumu dotyczy silnika, więc potrzebuje osobnego ADR-u i nowych budżetów wywołań.

### 10.6 Próba wykonalności T0
**Pytanie:** czy telefon użytkownika narysuje 46 i 128 różnych osób w 30 klatkach na sekundę, z kreską i cieniem.

**Budowa,** za parametrem `?tlum=proba`, bez zmian dla gracza:
1. Szkielet z jedną tablicą macierzy (podklasa `Skeleton` z Babylona) i trzy siatki: bliska, średnia, daleka.
2. Osoby zastępcze z `base-female.vrm` i `ganger.vrm` zredukowane do ok. 10, 4, 1,2 i 0,4 tys. trójkątów, każda skopiowana osobno i z innym kolorem oraz wzrostem. Biblioteka części nie jest potrzebna.
3. Chód, siedzenie i kulenie z dzisiejszych funkcji.
4. Na ekranie: mediana i p95 klatki, czas procesora tłumu, wywołania, trójkąty.

**Pomiar:** po 60 s na Rynku: bez tłumu, dzisiejszy tłum, 46 nowych, 128 nowych, 46 z cienkim obrysem i bez cienia. Potem 10 minut chodzenia, żeby zobaczyć nagrzewanie. Użytkownik potrzebuje ok. 15 minut z telefonem. Wcześniej na komputerze sprawdzamy obrazem, że kreska i cień idą za pozą.

| Miara (telefon, `high`, 46 osób) | Dobrze | Do poprawy | Źle |
|---|---|---|---|
| Klatka, mediana / p95 | do 33 / 50 ms | do 40 / 60 ms | więcej |
| Przyrost wobec dzisiejszego tłumu | do 3 ms | 3–6 ms | więcej |
| Czas procesora na tłum | do 3 ms | do 5 ms | więcej |
| Najdłuższa klatka przy wejściu kafla | do 50 ms | do 80 ms | więcej |
| Wywołania tłumu | do 10 | 11–16 | więcej |

Przyrost poniżej 1 ms też jest sygnałem: podnosimy szczegół L1 i L2. Najpierw trzeba zmierzyć grę bez tłumu; jeśli już ona nie mieści się w 33 ms, wynik mówi o całej grze, a nie o tłumie.

**Gdy wyjdzie źle,** po kolei, z pomiarem po każdym kroku:
1. mniej tego, czego nie widać: osoby za plecami, cień z lżejszej wersji, obrys tylko blisko;
2. mniej osób w L0 (4 zamiast 8) i lżejsze L1;
3. rzadsze pozy daleko, składanie osób w wątku roboczym;
4. instancje z animacją w teksturze tylko dla L2 i L3, z własną poprawką przebiegu linii;
5. dopiero wtedy pytanie do użytkownika z filmem i liczbami.

Do czasu T5 dzisiejszy tłum zostaje w grze, bo nowy jest za parametrem.

## 11. Pytania do użytkownika

1. **15 minut z telefonem na próbę T0?** Rekomendacja: tak, przed budową biblioteki tłumu. Bez tego nie wiemy, ile szczegółu telefon uniesie.
2. **Czy „wszyscy mieszkańcy z generatora” obejmuje 453 nieruchome figury i 44 sprzedawców?** Rekomendacja: tak, jako etap T6. To większość ludzi na mapie.
3. **Dzieci w tłumie ulicznym?** Rekomendacja: nie w tym zadaniu. Najpierw zastąpić istniejące postacie dziecięce własnym ciałem z generatora, bez wszczepów.
4. **Zmienić nazwy NEUROTEK i „KIROSHI · SKAN”, zanim trafią na modele?** Rekomendacja: tak, obie. „Kiroshi” to marka z Cyberpunka 2077 (`packages/ui/src/i18n/pl/world.ts:268`), a NEUROTEK to zarejestrowany [znak amerykańskiej firmy medycznej](https://trademarks.justia.com/owners/neurotek-technologies-llc-4480926).
5. **Jeśli telefon nie da rady, co oddać najpierw?** Rekomendacja: szczegół najbliższych osób i cień tłumu, a liczbę ludzi na końcu.

## 12. Czego nie wiadomo

- Żadna noga, bęben ani element twarzy nie były zbudowane. Ich wygląd i trójkąty są najmniej pewne.
- Poziomy były sprawdzane tylko na jasnej skórze. Granat i szarość na ciemnej karnacji mogą wymagać jaśniejszego kołnierza.
- Chwyt broni i telefonu w `chwytak-trojpalczasty`, `hak-dwudzielny` i `dlon-zebrowa` trzeba sprawdzić w grze.
- Wycięcia w rękawach i nogawkach zależą od strojów z E10. Do tego czasu są dwa zastępcze: krótki rękaw i podwinięta nogawka.
- Nazwy własne części (`P/katalog/projekt-mieszkancy.md`, 6.6) nie były sprawdzone jako znaki towarowe.
- Czas partii 1–2 h jest założeniem. K0 pokaże, czy realnym.
