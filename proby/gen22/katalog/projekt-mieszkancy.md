# Kto co nosi: mieszkańcy, zawody, dzielnice

Projekt do katalogu modyfikacji (ADR-0132, rozszerzone E9), kierunek „mieszkancy”. Stan z 22.12. Fakty mają plik i linię. Wszystko z dopiskiem **(P)** oraz całe sekcje 3–9 to propozycje, bez pomiaru w grze i bez oceny użytkownika. Kodu gry i rejestru nie zmieniałem.

Ścieżki skrócone: `sim/` = `packages/sim/src/`, `engine/` = `packages/engine/src/`, `ink/` = `packages/narrative/ink/pl/`, `i18n/` = `packages/ui/src/i18n/pl/`.

## 0. Najważniejsze
1. **Dwie liczby na osobę zamiast jednej:** poziom wszczepu (brak, 1–4) i poziom stroju (S1–S4). Zwykle są równe. Tam, gdzie się różnią, jest historia: zwolniony doker w swetrze z firmową ręką, pianistka z najdroższą ręką i zwykłą sukienką. Osoba bez wszczepu też ma poziom stroju, więc bogaty i biedny bez wszczepu wyglądają inaczej.
2. **Kolejność losowania:** miejsce i zmiana, poziom, zawód, powód, modyfikacja, strój i postawa, ślady. Powód jest przed modyfikacją, więc nie powstaje ręka bez historii.
3. **Z 25 m zamożność niosą cztery układy plam,** które działają też w odcieniach szarości: S1 rozbita i ciemna, S2 jedna czysta średnia góra, S3 ciemny blok z jasnym poziomym pasem, S4 jasna albo głęboka jednolita kolumna od szyi do butów. Proteza potwierdza to z 10 m.
4. **Udziały:** bez wszczepu od 24% (nocą w bocznych ulicach, w dzień na Nabrzeżu) do 46% (Czechówka w dzień). Duża modyfikacja u 14–23% wszystkich.
5. **Losowanie warstwowe** zamiast niezależnego: na telefonie, przy 6 osobach na kafel, zawsze są 1–2 osoby bez wszczepu, a kafel bez żadnej dużej modyfikacji trafia się dwa razy rzadziej (12% zamiast 24%).
6. **24 przepisy** w sekcji 9: 12 kobiet, 12 mężczyzn, 22–78 lat, 31 kodów części.

## 1. Fakty z gry, na których to stoi

### 1.1 Liczby tłumu: brief podaje stare
- Brief mówi o 12, 8 i 4 osobach na kafel i zasięgu 60 m. To liczby z ADR-0041. **W kodzie jest 32 / 18 / 6** (`sim/content/crowd.ts:30`, zmiana z ADR-0050). Liczę na liczbach z kodu.
- Liczba osób na kafel to limit razy udział kafla razy poziom godziny (`sim/world/crowd.ts:48`). Udziały: Alchemia i cztery ruchliwe kafle 1, Nabrzeże 0,6, reszta Shinsekai 7 0,6, Stare Miasto poza rynkiem 0,8, Podzamcze 0,7, inne 0,4 (`sim/content/crowd.ts:433-444`).
- W zasięgu gracza na high jest najwyżej 43 osób, w kadrze 22, do 8 m najwyżej 4 osoby. Na telefonie w zasięgu jest najwyżej 5, a w kadrze 4 (pomiar pomocniczy `pomiar/tlum_liczba.txt`, ziarno 42, godzina 20; wziąłem go z przerwanego przebiegu, nie powtarzałem).

### 1.2 Pory
Krzywe godzinowe (`sim/content/crowd.ts:413-420`): `evening` (deptak, Rynek) 0,7 w południe i 1,0 od 18; `nightlife` 0,6 i 1,0 od 20; `market` (Alchemia) 0,9 i 1,0 od 17 do 21; `street` najwięcej o 8 i 17–18; `docks` 0 od 20 do 4, 0,9 w dzień.

### 1.3 Kto jest kim
- Osoba o danym numerze ma stały wygląd z ziarna `crowd-look:<kafel>:<numer>` (`sim/world/crowd.ts:152`) i stałą rolę. Dwie z pięciu stoją, trzy chodzą (`:83`). Gdy tłum rośnie, dochodzą kolejne numery, a ci sami ludzie zostają. **Dziś nie ma więc osobnych ludzi dziennych i nocnych.**
- Osoba pojawia się i znika tylko poza wzrokiem gracza albo dalej niż 55 m (`sim/systems/crowd-system.ts:13-17`).
- Tłum nie jest zapisywany i nie zmienia wyniku gry. Test porównuje przebieg z tłumem i bez niego i dostaje ten sam hash (`packages/sim/test/determinism.test.ts:123-127`). Osobny strumień losowy obok `crowd-look` ma precedens: `crowd-shelter` (`sim/world/crowd.ts:156`).
- Wszyscy idący w jedną stronę tej samej trasy mają jedną prędkość 1,05–1,35 m/s, żeby nikt nikogo nie dogonił (`sim/world/crowd.ts:127-129`). Postawa nie może więc zmieniać prędkości, tylko długość kroku i pochylenie.
- 35% osób na dworze ma parasol (`sim/world/crowd.ts:155`).

### 1.4 Zawody i pieniądze w tekstach
- Skaner zna 12 zawodów, 5 dochodów (900, 1400, 2300, 4100 €$ albo brak danych) i 12 cech (`i18n/world.ts:219-247`). Losuje je z numeru osoby, bez związku z wyglądem i miejscem (`packages/app/src/scan-view.ts:46-54`). Operator dźwigu może więc stać o północy na Rynku z dochodem 900 i złotą ręką.
- Ceny wszczepów gracza: 500–1150 €$ (`packages/core/src/cyberware/cyberware.ts`), czyli od połowy do całej najniższej pensji.

### 1.5 Co teksty mówią o wszczepach
| Temat | Cytat i miejsce |
|---|---|
| Raty | „Raty na sześćdziesiąt miesięcy, gwarancja na dwanaście” `ink/sellers.ink:565`; „Nie kupuj oczu na raty. Potem patrzą tylko na rachunki” `:615` |
| Demobil | „Wzmacniacze refleksu z demobilu Tessen, płytki pamięci, kolana do biegania po schodach ruchomych” `:582` |
| Oferta zwykła | „Oczy z zoomem, palce z czujnikiem, porty pod czaszką” `:580`; „sztuczna skóra w czterdziestu odcieniach” `:584` |
| Za darmo za zgodę | „Kliniki Kagami otwierają filie w każdej dzielnicy. U nich za darmo, jeśli podpiszesz zgodę” `:594` |
| Odrzut | wykupiony zapas leków `:93`, „wszczepy po odrzucie” w lombardzie `:229` |
| Własność firmy | sprzęt z nalepką Tessen `:519` |
| Skóra i chrom | „Na skórę z chromem kładę inny, bo zwykły się łuszczy” `:158`; chłodzenie, które paruje `:744` |
| Bez wszczepu z wyboru | „Sprzedaję chrom, a we mnie ani grama” `:604`; „Na razie mam obie ręce” `:949` |
| Praca, która psuje ciało | zakład na Zemborzycach zautomatyzowany `:533`, doker po dwanaście godzin `ink/metro.ink:98`, nocna pielęgniarka `:106` |
| Ręka jako stawka | Nobu przegrał rękę z odzysku `ink/enc-shinsekai.ink:7-9` |
| Skąd się bierze używane | koce z wszczepami na Placu Zamkowym `docs/lokacje/plac-zamkowy.md:8`, woreczki na giełdzie nad Bystrzycą `docs/lokacje/nabrzeze-bystrzycy.md:40`, wszczepy na raty na Targu `docs/lokacje/nowy-plac-targowy.md:14` |
| Gdzie się wstawia | klinika Moriego za gotówkę albo przysługę `docs/pomieszczenia/clinic.md:6`, gabinety NEUROTEK, CHROMEDOC, SYNAPSE, serwisy REBOOT i DATAFIX w Alchemii |

### 1.6 Rozjazdy znalezione przy czytaniu
- `i18n/world.ts:268` ma napis „KIROSHI · SKAN”. To marka z Cyberpunka 2077. Do zmiany osobną pozycją. Symbol waluty „€$” też kojarzy się z tą grą.
- „NEUROTEK” jest zarejestrowanym znakiem amerykańskiej firmy od urządzeń do terapii EMDR ([Neurotek Technologies, LLC](https://trademarks.justia.com/owners/neurotek-technologies-llc-4480926)). Nazwa jest już na szyldzie w grze i na protezie z próby P1. Do decyzji, zanim trafi na setki rąk.
- Teksty nadal mówią o płaszczach (`ink/sellers.ink:738`, `ink/sq-hologram.ink:34`), a ubrania kończą się najniżej 15 cm pod biodrami (ADR-0086, linia 105, decyzja użytkownika z 20.11). Strój poziomu 4 na `poziomy/arkusz-8.png` ma poły za kolano, więc nie wejdzie do gry w tej postaci. Nowy strój S4 jest w sekcji 7.
- Nieruchome figury przy meblach i na tarasach (`packages/core/src/world/figures.ts`, `sim/content/alchemia/terrace-people.ts`) też są uproszczone. Nowa decyzja użytkownika obejmuje je tak samo jak tłum.
- Niecała, Chopina, Czechówka i Podwale nie mają dziś tras tłumu, więc udziały dla nich są na zapas.

## 2. Model osoby (P)

```
miejsce + zmiana  ->  poziom wszczepu (brak, 1, 2, 3, 4)      tabela 4
poziom + miejsce  ->  zawód                                    tabela 3
zawód + wiek      ->  powód                                    tabela 5
powód + zawód     ->  modyfikacja główna i dodatki             tabele 3 i 6
poziom ± powód    ->  strój S1–S4, postawa                     sekcja 7
czas od montażu   ->  ślady napraw, marka, numer               sekcja 6
```

- **Strumień losowy:** nowy, np. `crowd-body:<kafel>:<numer>:<zmiana>`, obok `crowd-look`. Dzisiejsze ziarno wyglądu zostaje.
- **Stałe stanowisko ma pierwszeństwo.** Ochrona przy Alchemii, technik przy ładowarce, kelner i sprzedawca biorą zawód ze stanowiska (`sim/content/crowd-spots.ts`, `sim/content/alchemia/sellers.ts`), a potem poziom z dozwolonych dla zawodu.
- **Dwie zmiany.** Każdy numer ma osobę dzienną i nocną. Zamiana między 17 a 21 oraz między 5 a 9, każdy numer o innej minucie, zawsze przez istniejącą regułę „poza wzrokiem”. Liczba ludzi się nie zmienia. Etap pierwszy może działać bez zmian: numery obecne w południe losują z tabeli dziennej, a dochodzące wieczorem z nocnej. Różnica między dniem i nocą będzie wtedy słabsza, bo dzienni ludzie zostają do rana.
- **Losowanie warstwowe.** Poziom bierze się z `frac(a + numer · 0,7549)`, a rozmiar modyfikacji z `frac(b + numer · 0,5698)`, gdzie `a` i `b` to dwie liczby z ziarna kafla. Policzone na 20 000 kafli dla nocy na Starym Mieście (`mieszkancy-pomiar/udzialy.py`):

| Osób na kafel | Bez wszczepu, niezależnie (5–95%) | Bez wszczepu, warstwowo | Kafel bez dużej modyfikacji, niezależnie | Warstwowo |
|---|---|---|---|---|
| 6 (telefon) | 0–3 | 1–2 | 23,5% | 12,3% |
| 18 | 2–8 | 4–6 | 1,3% | 0% |
| 32 | 4–13 | 8–9 | 0% | 0% |

  Na telefonie dodatkowa reguła: gdy w pierwszych sześciu numerach nie ma dużej modyfikacji, jedna średnia zamienia się na dużą.
- **Wspólne źródło ze skanerem (P, osobna pozycja).** Zawód i dochód w skanerze powinny brać się z tej samej karty osoby. Bez tego gracz zeskanuje pielęgniarkę z numerem Tessen na ręce i przeczyta „Operator dźwigu”.

## 3. Zawody, miejsca, typowe części (P)

Kody części mają postać `miejsce/rodzina`. Rodziny: szkieletowa, pancerna, sportowa, robocza, wielozadaniowa, porcelanowa, na-miare. „Poziomy” to dozwolone poziomy, pogrubiony jest najczęstszy.

| Zawód | Miejsce i zmiana | Poziomy | Typowa część | Dlaczego akurat ta |
|---|---|---|---|---|
| Doker, operator dźwigu | Nabrzeże, dzień | brak, 1, **3** | `reka-bark/pancerna`, `kregoslup-segmenty`, `gniazdo-kark` | zgniecenia, dźwiganie, złącze do kabiny |
| Technik w kombinezonie Tessen | Nabrzeże, dzień | **3** | `palec-sonda`, `kark-listwa` | pomiary i autoryzacja |
| Technik sieci miejskiej | deptak i Rynek, noc | **2**, 3 | `kark-listwa/robocza`, `palec-sonda` | skrzynki stoją w wodzie |
| Kurier dronów | deptak, Alchemia, dzień | brak, 1, **2** | `noga-podudzie/sportowa`, `skron-odbiornik` | wypadki skuterów, łączność |
| Dostawca makaronu | wszędzie, wieczór | brak, **1**, 2 | `noga-stopa/sportowa`, `szew-naprawczy` | nogi zużywa praca |
| Kucharz | food hall, Targ | brak, 1, **2** | `dlon/robocza`, `palce-2` | oparzenia, noże |
| Sprzedawca na targu | Ruska, Plac Zamkowy | brak, **1** | `palce-2/szkieletowa`, `sprzet-lupa`, `oko-oprawa` | nosi to, czego nie sprzedał |
| Pielęgniarka, lekarz | Niecała, metro nad ranem | brak, **2**, 4 | `palce-3/wielozadaniowa`, `ucho-sluchawka`, `oko-soczewka` | czucie, słuch, wzrok |
| Mechanik skuterów | Czechówka, dzień | brak, **1**, 2 | `przedramie/robocza`, `uchwyt-narzedzi` | końcówka zamiast dłoni |
| Student cybernetyki | Stare Miasto, wieczór | brak, **1**, 2 | `skron-antena`, `port-zuchwa` | własne projekty |
| Ochroniarz | Alchemia, kantor, noc | brak, 2, **3** | `przedramie-plyty/pancerna`, `skron-odbiornik` | noże, łączność; sprzęt agencji |
| Barman, wodzirej, tancerka | deptak, Rynek, noc | brak, **2** | `gardlo-glosnik`, `sciezki-przedramie`, `obojczyk-plyta` | scena i moda |
| Kierowca autobusu, taksówki | Dworzec, noc | brak, **2**, 3 | `kregoslup-segmenty`, `oko-soczewka` | plecy, podgląd lusterek |
| Pracownik Kagami | deptak, Zamek, dzień | **3**, 4 | `obojczyk-plyta/pancerna`, `ucho-sluchawka` | potwierdzanie umów, nadzór |
| Urzędnik, prawnik | Chopina, dzień | **brak**, 2, 3, 4 | `skron-odbiornik`, `oko-soczewka` | długie czytanie, dyskrecja |
| Strażak, ratownik | Podwale | brak, 2, **3** | `zebra-chlodzenie`, `gardlo-filtr`, `reka-lokiec/pancerna` | dym i gorąco |
| Weteran | Podwale, ławki | brak, 1, **3** | `noga-biodro/pancerna` | demobil |
| Emeryt | Podzamcze i Czechówka, rano | **brak**, 1, 2 | `ucho-sluchawka`, `noga-kolano`, `oko-soczewka` | wiek |
| Bezrobotny, bezdomny | Podzamcze, boczne ulice, noc | brak, **1**, 3 bez licencji | `reka-lokiec/robocza`, puste mocowanie z zaślepką | po firmie albo po lombardzie |
| Gość z Wieniawy | deptak, Centrum Kultury, wieczór | brak, **4** | `reka-lokiec/na-miare`, `skron-linia` | po prostu go stać |
| Turysta | Rynek, Zamek, dzień | **brak**, 2 | `oko-soczewka`, `ucho-sluchawka` | mapa i tłumacz |

Hebi, Tessen i Kagami jako przeciwnicy oraz ośmioro nazwanych bohaterów mają własne karty i nie losują z tej tabeli. Tłum nie dostaje węża Hebi, bo dla gracza jest to znak wroga. Wyjątek: wąż zamalowany albo przykryty płytką u osoby, która odeszła (`ink/sellers.ink:172`).

## 4. Udziały poziomów według miejsca i zmiany (P)

Kolejność w komórce: **brak / 1 / 2 / 3 / 4** w procentach. Zmiana dzienna: kto zaczyna rano. Nocna: kto zaczyna wieczorem. „Osób” to liczba na kafel w południe i o 21.

| Miejsce | Dzień | Noc | Osób na high, dzień / noc | Osób na telefonie | Z dużą modyfikacją, dzień / noc |
|---|---|---|---|---|---|
| Deptak Krakowskie | 36 / 12 / 32 / 16 / 4 | 26 / 14 / 34 / 17 / 9 | 22 / 32 | 4 / 6 | 17 / 19% |
| Stare Miasto | 40 / 20 / 28 / 9 / 3 | 26 / 30 / 30 / 10 / 4 | 22 / 32 | 4 / 6 | 17 / 21% |
| Boczne ulice Krakowskiego (Shinsekai 7) | 38 / 22 / 28 / 10 / 2 | 24 / 26 / 32 / 13 / 5 | 12 / 19 | 2 / 4 | 18 / 22% |
| Alchemia (galeria, food hall, plac) | 34 / 20 / 34 / 10 / 2 | 26 / 24 / 36 / 10 / 4 | 29 / 32 | 5 / 6 | 19 / 21% |
| Podzamcze i Ruska | 42 / 30 / 22 / 5 / 1 | 30 / 38 / 25 / 6 / 1 | 18 / 16 | 3 / 3 | 18 / 21% |
| Nabrzeże | 24 / 20 / 20 / 35 / 1 | 26 / 26 / 18 / 29 / 1 | 13 / 0 | 3 / 0 | 23 / 22% |
| Niecała (kliniki) | 38 / 8 / 32 / 16 / 6 | 36 / 12 / 32 / 18 / 2 | 10 / 9 | 2 / 2 | 16 / 18% |
| Chopina (sądy, urzędy) | 44 / 6 / 28 / 12 / 10 | 40 / 12 / 30 / 12 / 6 | 10 / 9 | 2 / 2 | 14 / 16% |
| Dolina Czechówki (mieszkalna) | 46 / 22 / 26 / 5 / 1 | 42 / 26 / 26 / 5 / 1 | 10 / 9 | 2 / 2 | 16 / 17% |
| Podwale (straż, szkoły, biura) | 40 / 16 / 28 / 15 / 1 | 36 / 20 / 28 / 15 / 1 | 10 / 9 | 2 / 2 | 17 / 19% |

Skąd takie liczby (rozumowanie, bez pomiaru):
- **Deptak** ma najwięcej poziomu 4, a wieczorem dochodzą goście z Wieniawy i ludzie Kagami.
- **Stare Miasto** w dzień to turyści i przewodnicy, wielu bez wszczepu. Nocą wchodzą studenci i ludzie z półświatka z poziomem 1 i 2.
- **Podzamcze** ma najwięcej poziomu 1, bo tu się go kupuje z koca.
- **Nabrzeże** ma najwięcej poziomu 3 i najmniej osób bez wszczepu. Od 20 do 4 nikogo tam nie ma, kolumna nocna dotyczy zmiany schodzącej między 17 a 19.
- **Niecała:** kliniki, więc dużo świeżych i porządnych części. **Chopina:** brak wszczepu bywa tu zaletą zawodową. **Czechówka:** najwięcej osób bez wszczepu, zwykli mieszkańcy. **Podwale:** służby.

Rozmiar modyfikacji głównej wśród osób z wszczepem (duża / średnia / drobna): poziom 1 35/40/25, poziom 2 25/40/35, poziom 3 30/40/30, poziom 4 10/25/65. Bogaty chowa.

Strój osób bez wszczepu losuje się w tych samych proporcjach 1:2:3:4, jakie ma miejsce i zmiana. Strój osób z wszczepem: 80% ten sam numer, 20% inny, ale tylko z powodem z listy w 6.3.

Wiek przesuwa udziały: poniżej 18 lat zawsze brak, 18–25 mniej dużych, powyżej 65 więcej braku oraz więcej słuchu, wzroku i nóg.

## 5. Powody w życiu (P)

Każda osoba z wszczepem ma jeden główny powód. Decyduje on o marce, śladach i o tym, czy część pasuje do reszty.

| Powód | Udział wśród osób z wszczepem | Kto | Co zwykle nosi | Jak to widać |
|---|---|---|---|---|
| Wypadek przy pracy | 24% | dokerzy, kucharze, mechanicy | ręka, dłoń, palce, noga | zużycie w miejscu chwytu |
| Wymóg pracy | 17% | technicy, ochrona, Kagami | port, listwa, płyty, odbiornik | numer firmy, mundur z wycięciem |
| Wiek i choroba | 18% | emeryci, kierowcy, wodzirej | słuch, wzrok, gardło, kręgosłup, noga | cicha obudowa, bez ozdób |
| Moda | 14% | barmani, studenci, artyści | ścieżki, obojczyk, oprawy oczu | wzór dobrany do ubrania |
| Dług i darmowa klinika | 9% | dłużnicy, bezrobotni | oczy, port odczytu | lampka zgody, naklejka, plaster |
| Wypadek w ruchu | 8% | kurierzy, przechodnie | noga, stopa, ręka | nowa część przy zwykłym ubraniu |
| Od urodzenia | 5% | każdy | dłoń, stopa, noga | dobrze dopasowana, własny wzór |
| Służba | 4% | weterani, ratownicy | noga, ręka, chłodzenie | piaskowy albo oliwkowy lakier, zamalowany numer |
| Pokaz | 1% | nieliczni z poziomem 4 | porcelana | celowo odsłonięta |

Suma 100%. **Powody braku wszczepu** (równie ważne): nie potrzebuje, nie stać go, organizm odrzucił, przekonanie, zawód wymaga gołych skroni, czeka na termin, był i został zdjęty. Dwa ostatnie dają ślad: opaska kliniki na nadgarstku albo gładka blizna z zaślepką.

Zasada dla tekstów i póz: proteza jest zwyczajna. Osoba z protezą pracuje, tańczy i dźwiga jak inni. Kulawego chodu, żebrania i dowcipów z brakującej ręki nie łączymy z poziomem ani z protezą.

## 6. Reguły łączenia (P)

### 6.1 Ile naraz
- Rozmiary: **duża** (cała albo częściowa kończyna od nadgarstka w górę i od kostki w górę, segmenty kręgosłupa, bryła na głowie od 70 mm), **średnia** (dłoń, palce, płyta, obręcz na szyi, moduł na skroni, ścieżki), **drobna** (port, soczewka, słuchawka, szew, linia).
- Dozwolone zestawy: jedna duża i do dwóch drobnych, albo jedna średnia i do dwóch drobnych, albo dwie średnie i jedna drobna (najwyżej 1 osoba na 20).
- Para tych samych części (dwa ostrza, dwie płyty na przedramionach) liczy się jako jedna, bo używa jednej siatki i jednego kawałka atlasu.
- W tłumie nie ma dwóch różnych dużych naraz. Zostają dla osób nazwanych, bo limit wynosi ok. 6500 trójkątów na modyfikacje.
- Najwyżej jedno miejsce świeci i w dzień jest zgaszone albo słabe.

### 6.2 Co się wyklucza
| Część | Nie łączy się z | Dlaczego |
|---|---|---|
| `reka-bark` poziomu 1–3 | długi rękaw, plecak na tym ramieniu, `obojczyk-plyta` po tej stronie | kołnierz protezy zajmuje bark |
| `kregoslup-segmenty`, `kark-listwa` | plecak, kaptur na głowie, długie rozpuszczone włosy | zasłonięcie albo przenikanie |
| `skron-antena`, `skron-odbiornik` | czapka, kask, kaptur, chusta | ta sama przestrzeń; sama `skron-linia` może zostać |
| `oko-oprawa`, `sprzet-lupa` | okulary, gogle | ta sama przestrzeń |
| `gardlo-*` | szal, golf, maska na brodzie | zasłonięcie |
| `zuchwa` | pełna broda, maska | zasłonięcie |
| `noga-kolano`, `noga-biodro` poziomu 1–3 | wąskie spodnie na tej nodze, długa spódnica | potrzebna krótsza albo rozpinana nogawka |
| `noga-podudzie/sportowa` | zwykłe buty na tej nodze | ostrze ma własną stopę |
| duża proteza ręki | parasol w tej samej ręce | uniesiony parasol zasłania bark; parasol trzyma zdrowa dłoń |
| `sciezki` poziomu 4 | widoczne światło | poziom 4 ma być cichy |

Reguła dla ubrań: gdy modyfikacja główna i ubranie się wykluczają, zmienia się ubranie. Wyjątek 1 na 10: część zostaje schowana i widać ją dopiero, gdy osoba sięgnie po coś ręką.

### 6.3 Mieszanie poziomów
Na jednej osobie części różnią się najwyżej o jeden poziom. Większa różnica tylko z jednym z tych powodów:
- **po firmie:** poziom 3 przy stroju S1, numer zeszlifowany, serwis zablokowany;
- **demobil:** poziom 3 przy S2, numer zamalowany;
- **darmowa klinika:** poziom 2 marki Kagami przy S1;
- **zbiórka, odszkodowanie, spadek:** poziom 4 przy S2;
- **oszczędność bogatego:** poziom 1 przy S4 nie występuje w tłumie, zostaje dla osób nazwanych;
- **naprawa:** szew albo wymieniona płytka zawsze może być o 1–2 poziomy niższa od części.

### 6.4 Życie części i awans
1. Nowa część schodzi z półki jako poziom 2, 3 albo 4.
2. Po trzech latach traci lakier na krawędziach, po pięciu dostaje pierwszą wymienioną płytkę.
3. Zdjęta trafia do lombardu albo na koc. Drugi właściciel ma ją jako **poziom 1 z cechą „po kimś”**: stary kolor, nowe mocowanie, zły rozmiar o jeden numer.
4. Awans właściciela wymienia najpierw to, co widać: dłoń i osłony. Rdzeń zostaje stary. Daje to czytelny stan przejściowy: szare osłony poziomu 2 na szkielecie poziomu 1.
5. Używany poziom 4 rozpoznaje się po kolorze skóry poprzedniego właściciela, innym niż reszta ciała, i po miejscu, z którego zdjęto złoto. To jedyny poziom 1 z gładką skórą.
6. Część poziomu 3 nie awansuje. Wraca do firmy, zostaje skradziona albo traci licencję.

Parametr `przejscie` 0–1 mówi, jaka część osłon pochodzi z wyższego poziomu. Bez osobnych modeli i bez warunków na numer poziomu.

### 6.5 Ślady napraw
| Poziom | Ile śladów | Jakie |
|---|---|---|
| 1 | 2–4 | taśma `#d9622b`, opaska zaciskowa, płytka z innej części, łata na nitach, śruby w trzech kolorach, klej |
| 2 | 0–2 | wymieniona płytka w innym odcieniu, starta marka, naklejka serwisu DATAFIX albo REBOOT, brud w szwie |
| 3 | 0–1 | nalepka przeglądu z datą, zadrapanie przez numer |
| 4 | 0 | wyjątek: fabryczny plaster serwisowy albo złota spoina na porcelanie |

Ślad ma przyczynę w miejscu użycia: dłoń kucharza jest przebarwiona od środka, kolano otarte od przodu. Najwięcej śladów jest tam, gdzie część ociera się o ubranie.

### 6.6 Marki i numery
Marki z gry, które mogą zostać: CHROMEDOC, SYNAPSE (salony), DATAFIX, REBOOT (serwisy), Tessen, Kagami, Hitomi, Kitsune, Tsubame, Kairos, Kumo. NEUROTEK czeka na decyzję (1.6).

Nowe nazwy, zmyślone na potrzeby gry:

| Nazwa | Co robi | Poziom | Znak graficzny | Wzór numeru |
|---|---|---|---|---|
| LUBMECH | części z Zemborzyc sprzed 2070, dziś z odzysku | 1 | sześciokąt z literą L, odlany w metalu | `L-68 · 4471` |
| KROCZYN | nogi i stopy | 2 | dwa ukośne paski | `KR-2 / 0317-B` |
| CZUWAK | słuch i odbiorniki | 2 | trzy łuki | `CZ-11` |
| SZUWAR | gardło, filtry, chłodzenie | 2 | trzy pionowe kreski | `SW-4 / F` |
| AO (Agencja Ochrony) | sprzęt ochrony galerii | 3 | jasny kwadrat | `AO-77` |
| ZT (sieć miejska) | sprzęt techników miasta | 3 | żółta kropka | `ZT-0932` |
| Tessen | dokerzy, technicy | 3 | biały pas z numerem | `T-1186` |
| Kagami Biotech | biuro, kliniki | 3, darmowe 2 | biała płytka z perłowym szkłem | `KB-20418` |
| pracownia bez nazwy | na miarę | 4 | trzy złote kropki po wewnętrznej stronie | brak numeru |

- Po jednym zwykłym wyszukaniu nazw LUBMECH, KROCZYN, CZUWAK i SZUWAR nie znalazłem firmy z tej branży. To nie jest sprawdzenie znaków towarowych.
- Numer jest krótki i powstaje z ziarna osoby. Pełny napis widać z 3 m, z 10 m działa tylko jego jasne pole. Pole numeru ma mieć co najmniej 26 mm wysokości, znaki co najmniej 8 mm na linię.
- Naklejki i napisy leżą we wspólnym atlasie. Cyfry z jednego rzędu znaków, więc każdy numer jest inny bez nowej tekstury.
- Nowy napis widoczny w grze wymaga wpisu w `i18n` albo wyjątku dla szyldów w skanie `tools/i18n-scan`; rozstrzyga autor budowy.

### 6.7 Ceny do tekstów i metek
Poziom 1: 80–400 €$. Poziom 2: 900–2600 €$, zwykle w ratach. Poziom 3: nie do kupienia, kaucja z pensji. Poziom 4: od 15 000 €$. Punkt odniesienia: pensje 900–4100 i wszczepy gracza 500–1150. Metka „214 zł” z próby P1 ma inną walutę niż gra.

## 7. Strój i postawa: zamożność z 25 m (P)

Z 25 m piksel ma 21,9 mm, a cała osoba ok. 80 pikseli wysokości w 1080p. Z próby P1: proteza różni dwa poziomy o 67–102 piksele, strój z pozą o 1052–1225 (`docs/adr/0132-generator-postaci-z-szesciu-widokow.md:113`). Każdy znak na 25 m ma więc mieć co najmniej 3 piksele, czyli **ok. 70 mm w węższym wymiarze**, i leżeć na torsie, barku albo głowie.

| Strój | Układ plam | W odcieniach szarości | Sylwetka | Wykończenie | Czego nie ma |
|---|---|---|---|---|---|
| **S1** | trzy lub więcej niedobranych plam, łata od 110 mm, warstwy różnej długości | ciemna i rozbita | nierówna: jeden bark szerszy, czapka, kaptur, tobołek | spłowiałe kolory, mat, podwinięcia, jedna nogawka krótsza | złota, jasnych butów, prostych krawędzi |
| **S2** | jedna czysta góra o średniej jasności i inny dół | średnia góra, ciemny dół, jasne buty | prosta, typowa | nasycony kolor, marka na piersi, identyfikator, torba | numeru firmy, złota, łat |
| **S3** | ciemny blok i jeden jasny poziomy pas ok. 80 mm przez pierś albo plecy | ciemna z jasną kreską | kanciasta: twardy bark, pas z wyposażeniem, ciężkie buty | dwa kolory firmy, numer, zamki przy protezie | wzorów, warstw, biżuterii |
| **S4** | jeden kolor od szyi do butów: kremowy, perłowoszary, butelkowozielony albo czarny z jasnym wąskim pasem pośrodku | jednolita kolumna bez przerw | smukła i symetryczna, góra kończy się na biodrach | gładka tkanina, wąska złota lamówka tylko z bliska | torby, nadruku, numeru, wyposażenia |

- **Test w szarości:** cztery stroje muszą się różnić bez koloru. Dla osób, które nie rozróżniają barw, i dla nocnego światła neonów.
- **S4 bez płaszcza:** luksus pokazuje ciągłość koloru zamiast długich pół. Zgodne z limitem 15 cm pod biodrami.
- **Na każdy strój cztery odmiany dzielnicowe:** deptak, Stare Miasto, Podzamcze, Nabrzeże i biura. Układ plam zostaje, zmienia się krój i paleta. Jedna ósma osób w każdej grupie ma strój celowo niejednoznaczny, bo prawdziwe miasto nie nosi mundurków.
- **Paleta:** kolory z `engine/renderer/crowd-look.ts:41-50` zostają bazą dla S1 i S2. S3 bierze dwa kolory firmy, S4 osobną krótką listę. Złoto `#c79a4b` tylko w S4 i na poziomie 4. Odcienie skóry nie są związane z poziomem: ten sam rozkład wszędzie.

### Postawa
| Strój | Tułów i głowa | Krok (prędkość bez zmian) | Ręce | Czynności z gry, które pasują |
|---|---|---|---|---|
| S1 | pochylenie 6–12° u ok. połowy osób, reszta prosto | krótszy i częstszy | blisko ciała, w kieszeniach, coś niosą | sit, smoke, lean, carry_bag, sell, sweep |
| S2 | swobodnie, ciężar na jednej nodze | zwykły | telefon, kubek, torba | phone, talk, browse, drink, eat |
| S3 | prosto, twarde barki | równy | przy pasie, skrzyżowane, za plecami | guard, terminal, carry_box |
| S4 | prosto, broda poziomo, więcej miejsca wokół | dłuższy i rzadszy | puste, nic nie niosą | talk, watch, sit |

- Nazwy czynności: `packages/core/src/world/wave2.ts:80-105`. Pochylenie u osób starszych już istnieje w `engine/renderer/model-variant.ts` i ma być z wieku, a pochylenie S1 ze zmęczenia. Nie sumować ich powyżej 0,45.
- Odstęp wokół S4: osoba stojąca dostaje miejsce bez sąsiada w promieniu 1,5 m, jeśli kafel ma wolne. Działa mocniej niż złoto.
- **Klipy a protezy ręki:** zwykłe stanie opuszcza ramię o 82° (`pomiar/katy_klipow.txt`), a osłony poziomów 2 i 3 wchodzą w tułów od ok. 70°. Do czasu poprawy osłon osoby z `reka-bark` powinny używać póz z ręką dalej od ciała, a pierwsza partia tłumu powinna brać głównie nogi, dłonie, przedramiona i głowę.

### Wycięcia
| Strój | Jak odsłania część |
|---|---|
| S1 | rękaw albo nogawka ucięte i podszyte krzywo, inny kolor nici |
| S2 | krótki rękaw, szorty, fabryczna nogawka na zatrzaski |
| S3 | zamek wokół barku, klapa na plecach, fabryczny kołnierz w kolorze firmy |
| S4 | rękaw kończy się dokładnie na złotej opasce |

## 8. Zestawy dla tłumu i reżyseria (P)

Zestaw to strój, postawa, zawody i lista części, które razem dobrze wyglądają. Losowanie wybiera zestaw, potem kolory, głowę i wzrost.

| Zestaw | Miejsce, pora | Poziom / strój | Części główne | Ubranie i postawa |
|---|---|---|---|---|
| Z1 Zmiana na Nabrzeżu | Nabrzeże, dzień | 3 / S3 | `reka-bark/pancerna`, `gniazdo-kark` | granat, pas, kask; stoi szeroko |
| Z2 Po zmianie | metro, Podzamcze, 17–20 | 3 / S1 lub S2 | jak Z1 | bluza na mundurze, siedzi |
| Z3 Koc na Zamkowym | Plac Zamkowy, dzień | 1 / S1 | `noga-kolano/szkieletowa`, `palce-2` | warstwy; siedzi przy towarze |
| Z4 Nocny Targ | Ruska, noc | 1–2 / S1 | `sprzet-lupa`, `dlon/robocza` | fartuch, chusta; pochylony nad ladą |
| Z5 Dostawy | wszędzie, 10–24 | 1–2 / S2 | `noga-podudzie/sportowa`, `skron-odbiornik` | kurtka jednego koloru, plecak, idzie |
| Z6 Biuro Kagami | deptak, dzień | 3 / S3 | `obojczyk-plyta`, `ucho-sluchawka` | biała góra z granatem; rozmawia |
| Z7 Wieczór na deptaku | Krakowskie, noc | 2 / S2 | `sciezki`, `gardlo-glosnik` | mocny kolor góry; stoi w grupie |
| Z8 Goście z Wieniawy | deptak, Centrum Kultury, noc | 4 lub brak / S4 | `skron-linia`, `reka-lokiec/na-miare` | kolumna jednego koloru; dużo miejsca |
| Z9 Klinika | Niecała, metro rano | 2 / S2 | `palce-3`, `oko-soczewka` | miętowy komplet; idzie wolno |
| Z10 Ochrona | Alchemia, kantor | 3 / S3 | `przedramie-plyty`, `skron-odbiornik` | granat i czerń; stoi na straży |
| Z11 Warsztat | Czechówka, Dworzec | 1–2 / S1 | `przedramie/robocza`, `uchwyt-narzedzi` | kombinezon na biodrach; oparty |
| Z12 Studenci | Stare Miasto, wieczór | 1–2 / S1 lub S2 | `skron-antena`, `port-zuchwa` | za duża bluza; siedzą na schodach |
| Z13 Dłużnicy | boczne ulice, noc | 2 marki Kagami / S1 | `oko-oprawa`, `port-kark` | cienka kurtka; zwinięci |
| Z14 Turyści | Rynek, dzień | brak lub 2 / S2 | `oko-soczewka` | jasna kurtka, parasol; patrzą w górę |
| Z15 Emeryci | Podzamcze, rano | brak lub 1 / S1 lub S2 | `ucho-sluchawka` | krata, koszyk; krótki krok |
| Z16 Zwykli sąsiedzi | wszędzie | brak / S1–S4 | nic | zwykły strój w proporcjach miejsca |

Reżyseria, zgodna z rozdziałem „Wolność twórcza”:
1. **Sąsiedzi się różnią.** W promieniu 8 m bez tej samej głowy, zestawu i pary „część i poziom”. Wyjątek: grupa z jednej pracy może mieć wspólny strój, ale różne ciała i różne części.
2. **Rytm:** na dziesięć osób w kadrze ok. trzy bez wszczepu, najwyżej trzy z dużą modyfikacją, reszta z drobną i średnią. Zagęszczenie samych dużych wygląda jak wystawa.
3. **Kontrast w parach:** przy ławkach i ladach dobieraj sąsiadów o stroju różnym o dwa numery. Lokacje już opisują takie pary, np. wszczep na kredyt obok babci z koszykiem na dworcu (`docs/lokacje/dworzec-autobusowy.md:14`).
4. **Przy trasie gracza** (do ok. 8 m od miejsc rozmów i sklepów) stają osoby z większą liczbą szczegółów. Dalej idą te, których znak leży na barku i w stroju.
5. **Twarze dzielnicy:** 24 przepisy z sekcji 9 to stała pula. Każda osoba ma dwa lub trzy miejsca i pory, gracz spotyka ją ponownie. W jednym kadrze ta sama osoba nigdy dwa razy. W kaflu najwyżej 3 takie osoby na high i jedna na telefonie, reszta z losowania.
6. **Deszcz** zabiera z ulicy głównie osoby bez parasola (`sim/world/crowd.ts:57-65`). Parasol nie może wtedy zasłaniać wszystkich barków: osoby z dużą protezą ręki dostają raczej kaptur, folię na protezę (Goro sprzedaje „folię na implanty”, `ink/m4-ulica.ink:161`) albo miejsce pod dachem.
7. **Modyfikacja nie znika z odległością.** Wersja dla 25 m zachowuje bryłę barku, nogi i pleców oraz strój. Drobne części mogą przejść do tekstury.

## 9. Dwudziestu czterech mieszkańców

Osoby bez imion, żeby nie kolidować z obsadą. Pokazują przegląd możliwości, a proporcje miasta są w sekcji 4: bez wszczepu są 3 osoby, w mieście byłoby ich ok. 8. Oznaczenia części jak w sekcji 3. Pięć osób ma strój o innym numerze niż wszczep (M02, M14, M20, M21, M24). U M20 różnica wynosi jeden numer, u reszty stoi za nią powód z 6.3.

### M01. Operatorka suwnicy z numerem
- **Kto i gdzie:** kobieta, 44 lata, krępa, barki szerokie; Nabrzeże, sektor W-3, 6:00–17:00. Poziom wszczepu: 3. Strój: S3.
- **Modyfikacje:** `reka-bark/pancerna` (duża, poziom 3, strona: prawa): zamknięty granatowy bark, biały pas z numerem T-1186 na ramieniu; `gniazdo-kark` (drobna, poziom 3, strona: środek): złącze do kabiny pod kołnierzem.
- **Powód:** Zerwana lina suwnicy. Tessen zapłacił za rękę i dopisał ją do umowy: przy odejściu wraca do magazynu.
- **Ubranie:** Granatowa bluza robocza z prawym rękawem odpiętym na zamku wokół barku, jasny pas 80 mm przez pierś, kask przy pasie, ciężkie buty.
- **Postawa:** Stoi szeroko, zdrowa ręka na pasie, proteza opuszczona i lekko odsunięta. Czynność: guard, w przerwie eat.
- **Co widać:** 25 m: granatowy blok na barku i biały pas. 10 m: numer jako biała plama. 3 m: starty lakier na łokciu.

### M02. Zwolniony doker z firmową ręką
- **Kto i gdzie:** mężczyzna, 58 lat, wysoki, wychudzony; Podzamcze, ławka przy pawilonie metra, 20:00–2:00. Poziom wszczepu: 3. Strój: S1.
- **Modyfikacje:** `reka-lokiec/robocza` (duża, poziom 3, strona: lewa): granat Tessen, numer zeszlifowany do metalu, blokada serwisu na nadgarstku; `szew-naprawczy` (drobna, poziom 1, strona: lewa): pomarańczowa taśma i obcy sworzeń przy łokciu.
- **Powód:** Zmianę zabrał mu algorytm, ręki nikt nie odebrał. Serwis nie wznowi licencji, więc dwa palce już się nie zginają.
- **Ubranie:** Rozciągnięty brązowy sweter z lewym rękawem uciętym nad łokciem, robocze spodnie po firmie z odprutym pasem, wełniana czapka.
- **Postawa:** Siedzi pochylony, łokcie na kolanach, zdrowa dłoń przykrywa nadgarstek protezy. Czynność: sit, smoke.
- **Co widać:** 25 m: ciemna, zgarbiona sylwetka z czapką i nierówną nogawką. 10 m: granatowe przedramię, które nie pasuje do ubrania. 3 m: zeszlifowany numer.

### M03. Kurierka dronów z biegową nogą
- **Kto i gdzie:** kobieta, 24 lata, szczupła, długie nogi; Deptak Krakowskie, 10:00–20:00. Poziom wszczepu: 2. Strój: S2.
- **Modyfikacje:** `noga-podudzie/sportowa` (duża, poziom 2, strona: prawa): szara łydka z pomarańczową klamrą, wymienna stopa ze sprężyną; `skron-odbiornik` (drobna, poziom 2, strona: lewa): płaski guzik za skronią do rozmów z dyspozytornią.
- **Powód:** Wypadek na skuterze w pierwszym miesiącu pracy. Spłaca nogę w ratach i zarabia na raty dzięki tej nodze.
- **Ubranie:** Turkusowa kurtka kurierska z krótkim rękawem, plecak na drona, szorty na prawej nodze i legginsy na lewej, jasne buty.
- **Postawa:** Lekki krok, ciężar na przodzie stopy, głowa podniesiona do nieba, bo wypatruje drona. Czynność: idzie, w postoju phone.
- **Co widać:** 25 m: jednolita turkusowa góra z kwadratem plecaka i jasna łydka. 10 m: pomarańczowa klamra pod kolanem. 3 m: marka na łydce.

### M04. Nocna pielęgniarka z czujnikami w palcach
- **Kto i gdzie:** kobieta, 37 lat, średnia budowa; wyjście z metra przy Placu Litewskim, 5:00–7:00 i 20:00–22:00. Poziom wszczepu: 2. Strój: S2.
- **Modyfikacje:** `palce-3/wielozadaniowa` (średnia, poziom 2, strona: prawa): kciuk, wskazujący i środkowy w szarej skorupie z miedzianymi opuszkami; `ucho-sluchawka` (drobna, poziom 2, strona: prawa): zamknięta perełka do odsłuchu serca.
- **Powód:** Szkło przecięło jej ścięgna trzech palców na dyżurze. Szpital wstawił palce, które mierzą tętno i gorączkę, i potrąca za nie z pensji.
- **Ubranie:** Miętowa bluza zabiegowa do bioder, spodnie w tym samym kolorze, białe buty, identyfikator na piersi, bluza z kapturem przewieszona przez ramię.
- **Postawa:** Barki opuszczone ze zmęczenia, plecy proste, trzyma kubek zdrową dłonią. Czynność: lean, idzie powoli.
- **Co widać:** 25 m: czysta miętowa plama i białe buty. 10 m: identyfikator. 3 m: trzy szare palce z miedzią.

### M05. Technik sieci miejskiej
- **Kto i gdzie:** mężczyzna, 31 lat, niski, szeroki w barkach; skrzynki na Krakowskim, 22:00–5:00. Poziom wszczepu: 3. Strój: S3.
- **Modyfikacje:** `kark-listwa/robocza` (średnia, poziom 3, strona: środek): trzy gniazda w listwie i krótki kabel do testera przy pasie; `palec-sonda` (drobna, poziom 3, strona: prawa): wskazujący z odkrytą końcówką pomiarową.
- **Powód:** Miasto płaci za wszczep, bo skrzynki stoją w wodzie i ręczny tester pada po tygodniu. Numer ZT ma w legitymacji i na karku.
- **Ubranie:** Szaroniebieska kurtka służbowa z niskim kołnierzem, jasny pas na plecach, spodnie z kieszeniami, latarka na czole.
- **Postawa:** Kuca albo stoi bokiem do ściany, głowa pochylona, listwa na karku widoczna od tyłu. Czynność: terminal.
- **Co widać:** 25 m: jasny pas na plecach i światło na czole. 10 m: kabel z karku do pasa. 3 m: numer ZT-0932.

### M06. Kucharz przy woku
- **Kto i gdzie:** mężczyzna, 49 lat, tęgi; Alchemia, food hall, 10:00–23:00. Poziom wszczepu: 2. Strój: S2.
- **Modyfikacje:** `dlon/robocza` (średnia, poziom 2, strona: lewa): matowa szara dłoń z ceramicznym wnętrzem, bez drobnych szczelin, żeby dała się umyć; `szew-naprawczy` (drobna, poziom 1, strona: lewa): wymieniona płytka kłykcia w kolorze kości.
- **Powód:** Zapalił się olej. Wybrał dłoń kuchenną, bo na skórę do gorących garów nie było go stać, a tę można trzymać nad ogniem.
- **Ubranie:** Biała kurtka kucharska z podwiniętymi rękawami, czerwony fartuch (dodatek `apron` z gry), chustka na głowie.
- **Postawa:** Stoi blisko lady, lewa dłoń na rączce woka, prawa macha łyżką. Czynność: cook, w przerwie smoke.
- **Co widać:** 25 m: biało-czerwone dwie plamy. 10 m: szara dłoń na tle białego rękawa. 3 m: przebarwienia od żaru.

### M07. Lekarka z Niecałej
- **Kto i gdzie:** kobieta, 59 lat, wysoka, siwy kok; Niecała, przed klinikami, 7:30–16:00. Poziom wszczepu: 4. Strój: S4.
- **Modyfikacje:** `oko-soczewka` (drobna, poziom 4, strona: prawe): tęczówka w jej kolorze z cienkim złotym pierścieniem; `skron-linia` (drobna, poziom 4, strona: prawa): złota linia 60 mm od kącika oka do włosów.
- **Powód:** Zaćma na jednym oku. Chirurg nie może sobie pozwolić na oprawę, której boi się pacjent.
- **Ubranie:** Perłowoszary żakiet do bioder i spodnie w tym samym kolorze, miękkie buty, żadnej torby.
- **Postawa:** Prosto, broda poziomo, ręce splecione przed sobą, ludzie schodzą jej z drogi. Czynność: talk, idzie.
- **Co widać:** 25 m: jasna jednolita kolumna od szyi do butów. 10 m: nic poza strojem. 3 m: złota linia przy oku.

### M08. Adwokat, który nie wszczepia nic
- **Kto i gdzie:** mężczyzna, 52 lata, szczupły; Chopina w dzień, deptak 18:00–21:00. Poziom wszczepu: brak. Strój: S4.
- **Modyfikacje:** brak.
- **Powód:** Bronił w sprawach o dane z cudzych implantów. Od tamtej pory nosi mechaniczny zegarek i papierowy notes.
- **Ubranie:** Butelkowozielony garnitur bez krawata, żakiet zapięty wysoko, skórzana teczka trzymana pod pachą.
- **Postawa:** Prosto, wolny krok, patrzy na ludzi, bo nie ma ekranu w oku. Czynność: idzie, sit z notesem.
- **Co widać:** 25 m: ciemnozielona kolumna z jasną koszulą pod szyją. 10 m: teczka. 3 m: gołe skronie i zegarek ze wskazówkami.

### M09. Doradczyni Kagami Kredyt
- **Kto i gdzie:** kobieta, 34 lata, średnia budowa; deptak, stolik przy klinice, 11:00–19:00. Poziom wszczepu: 3. Strój: S3.
- **Modyfikacje:** `obojczyk-plyta/pancerna` (średnia, poziom 3, strona: lewy): biała płyta z perłowym szkłem i numerem KB-20418, świeci tylko podczas rozmowy; `ucho-sluchawka` (drobna, poziom 3, strona: lewa): ukryty odsłuch skryptu sprzedaży.
- **Powód:** Płyta potwierdza umowy głosem i tętnem klienta. Firma zdejmie ją w dniu wypowiedzenia.
- **Ubranie:** Biała góra firmowa z wycięciem na lewy obojczyk, granatowa spódnica nad kolano, jasny pas z logo, czyste półbuty.
- **Postawa:** Otwarte dłonie, lekki skłon do przodu, uśmiech, stopy razem. Czynność: talk.
- **Co widać:** 25 m: biała góra, granatowy dół, poziomy jasny pas. 10 m: płyta przy szyi. 3 m: numer i logo.

### M10. Kolekcjonerka z Wieniawy
- **Kto i gdzie:** kobieta, 66 lat, drobna; deptak przed Centrum Kultury, 19:00–23:00. Poziom wszczepu: 4. Strój: S4.
- **Modyfikacje:** `reka-lokiec/porcelanowa` (duża, poziom 4, strona: prawa): porcelana ze złotymi spoinami, złoty kołnierz pod łokciem.
- **Powód:** Rękę zabrała jej choroba. Mogła mieć taką w kolorze skóry i odmówiła: skoro zapłaciła, niech wszyscy widzą.
- **Ubranie:** Kremowa tunika kończąca się na biodrach z rękawem do łokcia, kremowe spodnie, krótki czarny szal, złote kolczyki.
- **Postawa:** Stoi w wolnym miejscu, porcelanowa dłoń uniesiona na wysokość pasa. Czynność: watch, talk.
- **Co widać:** 25 m: kremowa kolumna z czarnym szalem. 10 m: biała ręka jaśniejsza od twarzy. 3 m: złote spoiny.

### M11. Zbieracz z pchlego targu
- **Kto i gdzie:** mężczyzna, 71 lat, przygarbiony; Plac Zamkowy, koc z częściami, 7:00–15:00. Poziom wszczepu: 1. Strój: S1.
- **Modyfikacje:** `noga-kolano/szkieletowa` (duża, poziom 1, strona: lewa): rura, dwa siłowniki z różnych nóg, stopa z twardej gumy; `uchwyt-narzedzi` (drobna, poziom 1, strona: lewa): zacisk na udzie na lutownicę.
- **Powód:** Nogę stracił w zakładzie na Zemborzycach, zanim go zautomatyzowali. Każdą część znalazł sam i każdą umie wymienić na chodniku.
- **Ubranie:** Dwie kamizelki jedna na drugiej, spodnie z lewą nogawką uciętą w połowie uda i podszytą, czapka z daszkiem, plecak z rurką.
- **Postawa:** Siedzi na skrzynce z wyprostowaną lewą nogą, wstaje sprawnie, bez laski. Czynność: sell, sit.
- **Co widać:** 25 m: szeroka, warstwowa góra i cienka ciemna noga. 10 m: obca zielona część przy kolanie. 3 m: trzy różne kolory śrub.

### M12. Straganiarka z lupą
- **Kto i gdzie:** kobieta, 55 lat, tęga; Targ na Ruskiej, 18:00–2:00. Poziom wszczepu: 1. Strój: S1.
- **Modyfikacje:** `palce-2/szkieletowa` (średnia, poziom 1, strona: lewa): serdeczny i mały z dwóch różnych zestawów, jeden mosiężny, jeden ciemny; `sprzet-lupa` (drobna, poziom 1, strona: prawe): lupa zegarmistrzowska na zawiasie, zdejmowana.
- **Powód:** Palce przycięła jej roleta straganu. Wzięła dwa z własnego koca, bo i tak nikt ich nie chciał kupić.
- **Ubranie:** Pikowana kamizelka w kolorze rdzy na zielonym swetrze, fartuch z kieszeniami, wełniana chusta.
- **Postawa:** Pochylona nad towarem, dłonie na widoku, bo nimi sprzedaje. Czynność: sell.
- **Co widać:** 25 m: rdzawa plama z chustą i światło straganu. 10 m: lupa nad okiem. 3 m: dwa palce z różnych zestawów.

### M13. Ochroniarz galerii
- **Kto i gdzie:** mężczyzna, 29 lat, wysoki, barczysty; Alchemia, parter i wejście z alei, 14:00–24:00. Poziom wszczepu: 3. Strój: S3.
- **Modyfikacje:** `przedramie-plyty/pancerna` (średnia, poziom 3, strona: oba): płyty na zewnętrznej stronie przedramion, skóra dłoni zostaje; `skron-odbiornik` (drobna, poziom 3, strona: prawa): łącze z kamerami galerii, czerwona kropka przy nadawaniu.
- **Powód:** Płyty dostał po trzecim nożu w tym samym roku. Należą do agencji i zdaje je po zmianie kontraktu.
- **Ubranie:** Czarno-granatowy mundur bez naszywek, krótki rękaw, jasny pas przez pierś, pas z radiem.
- **Postawa:** Ręce skrzyżowane tak, że płyty są z przodu, stopy na szerokość barków. Czynność: guard.
- **Co widać:** 25 m: ciemny blok z poziomym pasem. 10 m: dwie jasne krawędzie płyt na piersi. 3 m: numer agencji AO-77.

### M14. Weteran z demobilu
- **Kto i gdzie:** mężczyzna, 61 lat, żylasty; Podwale i ławki przy straży, 9:00–18:00. Poziom wszczepu: 3. Strój: S2.
- **Modyfikacje:** `noga-biodro/pancerna` (duża, poziom 3, strona: prawa): piaskowa wojskowa noga, numer zamalowany farbą do płotu; `zebra-chlodzenie` (drobna, poziom 2, strona: prawe): wąska kratka pod koszulą, dołożona później.
- **Powód:** Noga z wojska, po odejściu odkupiona za jedną trzecią ceny. Chłodzenie dołożył w serwisie, bo oryginalne jest dla żołnierza biegnącego.
- **Ubranie:** Wyprasowana oliwkowa koszula, spodnie z prawą nogawką rozpinaną na zamku do biodra, wypastowane buty.
- **Postawa:** Prosto mimo wieku, prawa stopa pół kroku z przodu. Czynność: sit, talk.
- **Co widać:** 25 m: porządna oliwkowa góra i jasna gruba noga. 10 m: zamalowany prostokąt na udzie. 3 m: ślady pędzla.

### M15. Student cybernetyki
- **Kto i gdzie:** mężczyzna, 22 lata, chudy; Stare Miasto, schody przy Trybunale, 16:00–1:00. Poziom wszczepu: 1. Strój: S1.
- **Modyfikacje:** `skron-antena/wielozadaniowa` (średnia, poziom 1, strona: lewa): moduł z drukarki 60 mm z krótką anteną i odkrytą płytką pod folią; `port-zuchwa` (drobna, poziom 1, strona: lewa): gniazdo z odzysku, zaślepione gumowym korkiem.
- **Powód:** Praca zaliczeniowa, którą zamontował kolega z roku. Dostał za nią czwórkę i infekcję.
- **Ubranie:** Za duża bluza z naszywką koła naukowego, podarte dżinsy, plecak z kablami, z lewej wygolone włosy.
- **Postawa:** Siedzi po turecku na schodach nad deckiem, kolana wysoko. Czynność: sit, phone.
- **Co widać:** 25 m: szeroka bluza i kolorowy plecak. 10 m: kanciasty moduł na skroni. 3 m: gumowy korek na żuchwie.

### M16. Akrobatka spod Centrum Kultury
- **Kto i gdzie:** kobieta, 28 lat, umięśniona; plac przed Centrum Kultury, 12:00–19:00. Poziom wszczepu: 2. Strój: S2.
- **Modyfikacje:** `noga-podudzie/sportowa` (duża, poziom 2, strona: para): dwa sprężyste ostrza na jednej siatce, przemalowane przez nią w paski.
- **Powód:** Urodziła się bez stóp i od dziecka nosi zdejmowane protezy, wymieniane co dwa lata. Ostrza to jej wybór na scenę, na co dzień ma zwykłe stopy.
- **Ubranie:** Żółta koszulka bez rękawów, czarne legginsy ucięte pod kolanem, taśmy na nadgarstkach.
- **Postawa:** Ciężar na przodzie, ciągle w ruchu, ręce otwarte do widzów. Czynność: perform_circus, dance.
- **Co widać:** 25 m: żółta plama i sprężysty profil nóg. 10 m: paski na ostrzach. 3 m: ręcznie malowany wzór.

### M17. Wodzirej karaoke
- **Kto i gdzie:** mężczyzna, 40 lat, pulchny; Rynek przed KARAOKE, 19:00–4:00. Poziom wszczepu: 2. Strój: S2.
- **Modyfikacje:** `gardlo-glosnik/wielozadaniowa` (średnia, poziom 2, strona: środek): szara obręcz z siatką głośnika, miedziany pierścień, świeci słabo przy mówieniu.
- **Powód:** Rak krtani. Głos z katalogu był za poważny, więc kupił estradowy i zrobił z niego zawód.
- **Ubranie:** Fioletowa marynarka do bioder, różowa koszula rozpięta pod szyją, białe buty.
- **Postawa:** Szeroki gest zdrowych rąk, broda uniesiona, żeby obręcz była wolna. Czynność: talk, perform_music.
- **Co widać:** 25 m: fioletowa plama z białymi butami. 10 m: ciemna obręcz na szyi. 3 m: siatka głośnika i marka.

### M18. Tatuażystka z tuszem reaktywnym
- **Kto i gdzie:** kobieta, 33 lata, średnia budowa; Alchemia, studio na parterze, 12:00–22:00. Poziom wszczepu: 2. Strój: S2.
- **Modyfikacje:** `sciezki-przedramie` (średnia, poziom 2, strona: oba): ciemne linie pod skórą, w nocy bladoturkusowe na najwyżej 5% powierzchni ręki; `palec-sonda` (drobna, poziom 2, strona: prawa): opuszka z igłą chowaną w obudowie.
- **Powód:** Własna reklama. Klient widzi na jej ręce, co dostanie, i jak to się starzeje.
- **Ubranie:** Czarna koszulka bez rękawów, wysokie szare spodnie, winylowy fartuch, czerwone włosy ścięte równo.
- **Postawa:** Oparta o futrynę, przedramiona odwrócone na zewnątrz. Czynność: lean, talk.
- **Co widać:** 25 m: czarno-szare dwie plamy i czerwona głowa. 10 m: linie na obu rękach. 3 m: igła w palcu.

### M19. Mechanik skuterów z garażu
- **Kto i gdzie:** mężczyzna, 45 lat, krępy; Dolina Czechówki, garaże, 8:00–18:00. Poziom wszczepu: 1. Strój: S1.
- **Modyfikacje:** `przedramie/robocza` (duża, poziom 1, strona: prawa): gruba tuleja z wymienną końcówką: klucz, imadło albo zwykły chwytak; `szew-naprawczy` (drobna, poziom 1, strona: prawa): aluminiowa łata na nitach z puszki po farbie.
- **Powód:** Kupił używane ramię magazyniera i przerobił końcówkę, bo dłoń kosztowałaby więcej niż garaż.
- **Ubranie:** Kombinezon rozpięty do pasa z rękawami zawiązanymi na biodrach, szara koszulka w plamach, chusta na głowie.
- **Postawa:** Proteza oparta na siedzeniu skutera, ciężar na lewej nodze. Czynność: lean, terminal przy skuterze.
- **Co widać:** 25 m: rękawy zawiązane na biodrach i masywne przedramię. 10 m: klucz zamiast dłoni. 3 m: nity i napis z puszki.

### M20. Kierowca nocnego autobusu
- **Kto i gdzie:** mężczyzna, 56 lat, ciężki; Dworzec, stanowiska odjazdów, 21:00–5:00. Poziom wszczepu: 2. Strój: S3.
- **Modyfikacje:** `kregoslup-segmenty/pancerna` (duża, poziom 2, strona: środek): sześć szarych segmentów od karku do łopatek z miedzianymi łącznikami; `oko-soczewka` (drobna, poziom 3, strona: lewe): firmowa soczewka z podglądem lusterek.
- **Powód:** Trzydzieści lat za kierownicą. Kręgosłup kupił sam na raty, soczewkę dał przewoźnik.
- **Ubranie:** Granatowa koszula przewoźnika z wycięciem na plecach zapinanym pod szyją, jasny pas na rękawie, kamizelka przewieszona przez krzesło.
- **Postawa:** Siedzi bardzo prosto, obraca się całym tułowiem. Czynność: drink, smoke, stoi przy drzwiach.
- **Co widać:** 25 m od tyłu: jasna linia wzdłuż pleców na granacie. 10 m: segmenty. 3 m: znak przewoźnika.

### M21. Dłużniczka z darmowymi oczami
- **Kto i gdzie:** kobieta, 41 lat, drobna; boczna ulica przy PACHINKO, 21:00–4:00. Poziom wszczepu: 2. Strój: S1.
- **Modyfikacje:** `oko-oprawa/wielozadaniowa` (średnia, poziom 2, strona: oba): płaskie szare oprawy wokół oczodołów z białą lampką zgody Kagami; `port-kark` (drobna, poziom 2, strona: środek): gniazdo odczytu, zaklejone plastrem.
- **Powód:** Wzrok wrócił jej za darmo w klinice Kagami. Zgodę podpisała, zanim mogła ją przeczytać.
- **Ubranie:** Cienka kurtka w kolorze śliwki z za długimi rękawami, sprany podkoszulek, klapki ze skarpetami.
- **Postawa:** Ramiona zwinięte, kciukiem zasłania lampkę, gdy ktoś podchodzi. Czynność: idle, smoke.
- **Co widać:** 25 m: drobna sylwetka w workowatej kurtce. 10 m: dwie jasne kropki przy oczach. 3 m: plaster na karku.

### M22. Pasażerka po odrzucie
- **Kto i gdzie:** kobieta, 78 lat, niska; Podzamcze, przystanek, 6:00–12:00. Poziom wszczepu: brak. Strój: S1.
- **Modyfikacje:** brak.
- **Powód:** Dwa razy odrzuciła zastawkę sterowaną i wszczep ucha. Lekarz rozłożył ręce, ona wróciła do aparatu na baterię.
- **Ubranie:** Wełniany kardigan w kratę, spódnica nad kolano na grubych rajstopach, chustka, koszyk, zwykły aparat słuchowy w uchu.
- **Postawa:** Drobny krok, koszyk na łokciu, zatrzymuje się, żeby pogadać. Czynność: carry_bag, talk.
- **Co widać:** 25 m: krata, chustka i koszyk. 10 m: beżowy aparat w uchu. 3 m: gładka blizna za uchem.

### M23. Przewodnik po Starym Mieście
- **Kto i gdzie:** mężczyzna, 36 lat, wysoki; Brama Krakowska i Rynek, 9:00–17:00. Poziom wszczepu: brak. Strój: S2.
- **Modyfikacje:** brak.
- **Powód:** Turyści mają mapę w oku. On ma głos i pamięć, a gołe skronie traktuje jak szyld.
- **Ubranie:** Czerwona kurtka do bioder, beżowe spodnie, duża odznaka, złożony parasol jako znak grupy, megafon na pasku.
- **Postawa:** Wyprostowany, parasol w górze, idzie tyłem do grupy. Czynność: talk.
- **Co widać:** 25 m: czerwona plama z uniesionym parasolem. 10 m: odznaka. 3 m: megafon z naklejkami.

### M24. Pianistka z ręką na miarę
- **Kto i gdzie:** kobieta, 47 lat, szczupła; Centrum Kultury i deptak, 17:00–24:00. Poziom wszczepu: 4. Strój: S2.
- **Modyfikacje:** `reka-bark/na-miare` (duża, poziom 4, strona: lewa): kolor skóry, złota opaska przy barku, zero szczelin na dłoni; `szew-naprawczy` (drobna, poziom 2, strona: lewa): fabryczny plaster serwisowy pod łokciem, bo oryginał kosztuje pensję.
- **Powód:** Rękę opłaciła zbiórka po wypadku tramwaju. Reszta życia została taka, jak była, więc nosi najdroższą rzecz na placu do zwykłej sukienki.
- **Ubranie:** Granatowa sukienka nad kolano bez rękawów, rozpinany sweter na ramionach, płaskie buty, futerał na nuty.
- **Postawa:** Lewa dłoń wolna i chroniona, futerał w prawej, palce grają o udo. Czynność: idzie, sit.
- **Co widać:** 25 m: jednolita granatowa sukienka. 10 m: cienka złota opaska przy barku. 3 m: tania łata na równej skórze.

### Zestawienie
| Osoba | Miejsce | Wszczep | Strój | Część główna | Rozmiar | Do pierwszej partii |
|---|---|---|---|---|---|---|
| M01 Operatorka suwnicy z numerem | Nabrzeże | 3 | S3 | `reka-bark/pancerna` | duża | później |
| M02 Zwolniony doker z firmową ręką | Podzamcze | 3 | S1 | `reka-lokiec/robocza` | duża | tak |
| M03 Kurierka dronów z biegową nogą | Deptak Krakowskie | 2 | S2 | `noga-podudzie/sportowa` | duża | tak |
| M04 Nocna pielęgniarka z czujnikami w palcach | wyjście z metra przy Placu Litewskim | 2 | S2 | `palce-3/wielozadaniowa` | średnia | tak |
| M05 Technik sieci miejskiej | skrzynki na Krakowskim | 3 | S3 | `kark-listwa/robocza` | średnia | tak |
| M06 Kucharz przy woku | Alchemia | 2 | S2 | `dlon/robocza` | średnia | tak |
| M07 Lekarka z Niecałej | Niecała | 4 | S4 | `oko-soczewka` | drobna | tak |
| M08 Adwokat, który nie wszczepia nic | Chopina w dzień | brak | S4 | nic | nie dotyczy | tak |
| M09 Doradczyni Kagami Kredyt | deptak | 3 | S3 | `obojczyk-plyta/pancerna` | średnia | tak |
| M10 Kolekcjonerka z Wieniawy | deptak przed Centrum Kultury | 4 | S4 | `reka-lokiec/porcelanowa` | duża | tak |
| M11 Zbieracz z pchlego targu | Plac Zamkowy | 1 | S1 | `noga-kolano/szkieletowa` | duża | tak |
| M12 Straganiarka z lupą | Targ na Ruskiej | 1 | S1 | `palce-2/szkieletowa` | średnia | tak |
| M13 Ochroniarz galerii | Alchemia | 3 | S3 | `przedramie-plyty/pancerna` | średnia | tak |
| M14 Weteran z demobilu | Podwale i ławki przy straży | 3 | S2 | `noga-biodro/pancerna` | duża | później |
| M15 Student cybernetyki | Stare Miasto | 1 | S1 | `skron-antena/wielozadaniowa` | średnia | tak |
| M16 Akrobatka spod Centrum Kultury | plac przed Centrum Kultury | 2 | S2 | `noga-podudzie/sportowa` | duża | tak |
| M17 Wodzirej karaoke | Rynek przed KARAOKE | 2 | S2 | `gardlo-glosnik/wielozadaniowa` | średnia | tak |
| M18 Tatuażystka z tuszem reaktywnym | Alchemia | 2 | S2 | `sciezki-przedramie` | średnia | tak |
| M19 Mechanik skuterów z garażu | Dolina Czechówki | 1 | S1 | `przedramie/robocza` | duża | tak |
| M20 Kierowca nocnego autobusu | Dworzec | 2 | S3 | `kregoslup-segmenty/pancerna` | duża | później |
| M21 Dłużniczka z darmowymi oczami | boczna ulica przy PACHINKO | 2 | S1 | `oko-oprawa/wielozadaniowa` | średnia | tak |
| M22 Pasażerka po odrzucie | Podzamcze | brak | S1 | nic | nie dotyczy | tak |
| M23 Przewodnik po Starym Mieście | Brama Krakowska i Rynek | brak | S2 | nic | nie dotyczy | tak |
| M24 Pianistka z ręką na miarę | Centrum Kultury i deptak | 4 | S2 | `reka-bark/na-miare` | duża | później |

„Później” dotyczy całej ręki od barku (osłona wchodzi w tułów przy ręce opuszczonej), nogi od biodra i segmentów kręgosłupa, bo te trzy najmocniej zależą od wycięć w ubraniu i siadu.

## 10. Karta osoby i odbiór (P)

```json
{
  "id": "M02", "wiek": 58, "cialo": "wysoki-wychudzony",
  "zawod": "bezrobotny-doker", "miejsca": ["podzamcze"], "zmiana": "noc",
  "wszczep": 3, "stroj": 1, "powod": "po-firmie", "przejscie": 0,
  "mody": [
    {"kod": "reka-lokiec/robocza", "strona": "L", "poziom": 3, "marka": "tessen", "numer": "zeszlifowany"},
    {"kod": "szew-naprawczy", "strona": "L", "poziom": 1}
  ],
  "zestaw": "Z2", "postawa": "s1-siedzi", "czynnosci": ["sit", "smoke"]
}
```

Sprawdzenia bez przeglądarki: sumy udziałów równe 100; żadna karta nie łamie 6.1 i 6.2; wiek poniżej 18 bez modyfikacji; złoto tylko przy poziomie 4 albo S4; różnica poziomów powyżej jednego tylko z powodem z 6.3; w tłumie z ziarna brak dwóch takich samych głów i zestawów w promieniu 8 m; hash przebiegu z tłumem i bez tłumu dalej równy.

Ślepa ocena:
1. **25 m, sam strój i postawa, zdrowe ręce,** w kolorze i w szarości. Osoba bez podpisów ustawia S1–S4 od najbiedniejszej. Tego nikt jeszcze nie sprawdził: w P1 strój oglądano razem z protezą.
2. **10 m:** kto z dziesięciu ma dużą modyfikację i jaki ma poziom.
3. **3 m:** gdzie ta osoba pracuje i dlaczego ma tę część. Zaliczone, gdy odpowiedź pasuje do karty w 7 z 10 przypadków.
4. **Film z przejścia deptakiem i Ruską:** która ulica jest bogatsza.

## 11. Pytania i wątpliwości
1. **Udziały** wynikają z tekstów i zdrowego rozsądku. Trzeba je obejrzeć w kadrze i poprawić.
2. **Zmiana dzienna i nocna** dotyka `packages/sim`. Test mówi, że tłum nie wpływa na hash, ale autor ma to potwierdzić przebiegiem. Bez niej noc różni się od dnia słabiej.
3. **NEUROTEK i „KIROSHI · SKAN”:** zmienić nazwy przed drukiem na modelach? Rekomendacja: tak, obie.
4. **Skaner:** czy zawód i dochód mają się brać z karty osoby? Rekomendacja: tak, osobna mała pozycja po pierwszej partii.
5. **Figury przy meblach i na tarasach:** wymienić razem z tłumem czy później? Rekomendacja: razem, z tej samej puli.
6. **Kolumna S4** w kremie może wyglądać jak mundurek, gdy stoją trzy takie osoby obok siebie. Reguła 8 m i cztery kolory mają temu zapobiec, niesprawdzone.
7. **Rozpinane rękawy i nogawki** wymagają wariantów ubrań. Jeśli to za drogie, S2 i S3 mogą używać zwykłego krótkiego rękawa, a S1 uciętego.
