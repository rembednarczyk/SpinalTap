# Projekt techniczny: jak zbudować katalog modyfikacji (22.12)

Zakres: zestaw części, karta modyfikacji, poziomy, miejsce w repo, atlas, kości, wagi, ubrania, pomiary, partie pracy. Dobór pozycji katalogu, proporcje zamożności i technika tłumu są w sąsiednich projektach.

Oznaczenia: **[fakt]** to rzecz odczytana z kodu albo z raportu próby, z plikiem i linią; **[rachunek]** to wynik mojego skryptu z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/katalog/technika-pomiar/`; **[propozycja]** to moja decyzja projektowa do przyjęcia. Ścieżki `renderer/…` i `npr/…` są w `packages/engine/src/`. `S` = `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22`.

## 0. Decyzje w skrócie [propozycja]

1. Modyfikacja to karta JSON złożona z ośmiu rodzajów części. Poziom to drugi JSON z parametrami. Budowniczy dostaje już połączone parametry i nie zna numeru ani nazwy poziomu, więc warunku na poziom nie da się napisać.
2. Kod w nowym katalogu `tools/blender/characters/mods/`, sam numpy. Nie dotyka plików etapów E3, E4 i E6; łączą go z nimi dwa pliki danych: gniazda ciała i układ atlasu.
3. Części trzymają się ciała przez znormalizowane gniazda. Jedna modyfikacja pasuje na każde ciało z tej samej klasy rozmiaru po przesunięciu na kość.
4. Pierwsze partie nie mają kości pomocniczych. Zginanie widać dzięki zamkniętym bębnom, taśmom i mieszkom, a siłownik łokcia da się zrobić zwykłymi wagami do 120° (pkt 5).
5. Jeden atlas 1024 dla wszystkich modyfikacji i poziomów. Kolor poziomu i dzielnicy wybiera przesunięcie UV w polu próbek.
6. Skórę i ubranie pod modyfikacją wycina generator przy składaniu osoby. Gra musi to umieć dopiero dla wszczepów z ekwipunku (E12).
7. Pomiary działają bez Blendera i bez przeglądarki. Podgląd w grze jest raz na partię.
8. Jedenaście partii po 1 do 2 godzin (P0 do P10) na dzisiejszych ciałach, dalsze czekają na E3c, E4 i E6. Pierwsze widoczne pozycje są po P3.

## 1. Zestaw części

### 1.1 Osiem rodzajów [propozycja]
Bryły bazowe już są w `S/modyfikacje/v2/bryly.py`: `Frame` (:5), `Mesh` z numerem części i wagami (:11), `grid` (:25), `lathe` (:36), `shell` z brzegiem skośnym (:49), `shell2` ze szczeliną (:60), `slab` (:64), `oval` (:74), `block` (:76), `tube` (:91), `bez` (:98) **[fakt]**. Rodzaj części to funkcja nad tymi bryłami.

| Rodzaj | Co robi | Główne parametry | Wzór w próbach |
|---|---|---|---|
| `kolnierz` | domyka cięcie: pierścień od skóry do metalu, zasłania brzeg skóry i różnicę obwodów | gniazdo, szerokość, występ, szpara, styk (`klamry`, `sruby`, `opaska`, `bizuteria`, `szew`) | `proteza.py:29 pierscien`, `czesci.py:10 ramie` |
| `skorupa` | osłona z obrysu zdrowej ręki albo nogi i odsunięcia | odcinek osi, kąty, odsunięcie, grubość, fasety, szczelina płyt, zwężenie po stronie ciała | `proteza.py:9 Obrys`, `:18 oslona` |
| `przegub` | staw: oś poprzeczna, bęben, widelec, mieszek, sfera barku | oś, promień, szerokość, typ (`beben`, `widelec`, `mieszek`, `kula`), zakres kąta | `czesci.py:10`, parametr `beben_lokcia` |
| `silownik` | cylinder i tłoczysko między dwoma sworzniami na dwóch kościach | kotwa, dźwignia, kąt, średnice, napęd (`wagi`, `kosci`) | `czesci.py:6 silownik` |
| `kabel` | rura po krzywej, taśma, cięgno, wiązka | punkty zaczepu, średnica, liczba, zapas, przekrój (`okragly`, `tasma`) | `kable.py`, `proteza.py:31 tasma` |
| `port` | gniazdo, złącze, szczelina na kartę, wylot powietrza | obrys, głębokość, liczba, świecenie | `czesci.py:117 glowa` |
| `plyta` | płat po powierzchni ciała: panel czoła, tarcza barku, karwasz, płytka szwu | obrys w układzie gniazda, wysokość, fazowanie, przyleganie | `slab`, `czesci.py:67 kregoslup` |
| `oprawa` | trzyma coś okrągłego: oko, obiektyw, ucho, głośnik, lampkę | pierścień, wkład, daszek, świecenie | `czesci.py:117 glowa` |

Dłoń, stopa i kręgosłup to **złożenia**: karta z listą części i powtórzeniem po kościach (`"po": ["Index","Middle","Ring","Little"]`). Nie potrzebują dziewiątego rodzaju.

### 1.2 Reguły w kodzie części [propozycja]
- `silownik` bez dwóch zaczepów na dwóch różnych kościach zwraca błąd. W próbie dwa siłowniki niczego nie poruszały i trzeba je było usunąć (`S/poziomy/raport.md:88`) **[fakt]**.
- `skorupa` i `kabel` wymagają na każdym końcu płyty, kołnierza albo portu. Wolny koniec to błąd.
- `skorupa` bierze promień z obrysu ciała, więc zmiana ciała zmienia osłonę bez ręcznych liczb.
- Strona wewnętrzna ręki (kąt 270° w układzie `parametry.py:2`) ma osobny limit odsunięcia (pkt 6.3).
- Każda część ma `znak: true` albo `false`. Znak rozpoznawczy to część, po której poznaje się modyfikację. Uproszczenie dla odległości nigdy go nie usuwa.

### 1.3 Gęstość jest parametrem [propozycja]
Budowniczy przyjmuje `gestosc` (podziały obwodu, liczba przekrojów, wnętrza skorup, palce osobno albo razem) i na tej podstawie robi trzy wersje z tej samej karty. Nie używamy decymacji, bo zjada krawędzie i nie wie, co jest znakiem.

| Wersja | Cała ręka | Element głowy | Co znika |
|---|---|---|---|
| A, blisko | 2,5 do 4 tys. | 300 do 900 | nic |
| B | 1,0 do 1,4 tys. | 120 do 300 | wnętrza skorup, śruby z geometrii, fazowania |
| C | 250 do 400 | 30 do 80 | palce scalone w dłoń, kable w jednej wiązce, szczeliny przechodzą w kreskę atlasu |

Punkt odniesienia **[fakt]**: cztery poziomy ręki z prób mają 5366, 4776, 3736 i 2475 trójkątów, ręka v2 4900, kręgosłup 5532, głowa 1420. Pierwsze dwa poziomy i ręka v2 przekraczają limit 4000, więc już w wersji A trzeba zejść o około jedną czwartą: palce (1620 w v2) na 6 zamiast 8 boków, widelec (360) i wnętrza skorup. Odległości przełączania ustala projekt tłumu; generator tylko dostarcza wersje i raport różnic w pikselach.

## 2. Karta modyfikacji i poziom jako dane

### 2.1 Karta [propozycja]
Plik `mods/karty/<id>.json`. Przykład:

```json
{
  "id": "reka-od-lokcia",
  "nazwa": {"pl": "Przedramię i dłoń", "en": "Forearm and hand"},
  "grupa": "proteza-czesciowa",
  "miejsce": "przedramie", "strony": ["L", "P"],
  "gniazdo": "nad-lokciem", "usuwa_skore_od_gniazda": true,
  "kosci": ["LowerArm", "Hand", "palce"],
  "droga": "mechaniczna",
  "czesci": [
    {"id": "mankiet", "rodzaj": "kolnierz", "kosc": "UpperArm", "szerokosc": 0.022},
    {"id": "lokiec",  "rodzaj": "przegub", "od": "UpperArm", "do": "LowerArm", "promien": 0.030},
    {"id": "oslona",  "rodzaj": "skorupa", "kosc": "LowerArm", "odcinek": [0.18, 0.92], "znak": true},
    {"id": "dlon",    "rodzaj": "zlozenie", "uzyj": "dlon-plytowa"},
    {"id": "przewod", "rodzaj": "kabel", "od": "mankiet", "do": "oslona", "przekroj": "tasma"}
  ],
  "ubranie": {"rekaw": "wyciecie-nad-gniazdem", "rekawiczka": "wyklucza"},
  "wyklucza": ["cala-reka", "karwasz"],
  "poziomy": {
    "odzysk":     {"oslona": {"katy": [-70, 215]}, "palce": {"brak": ["Little"]}},
    "sluzbowy":   {},
    "seryjny":    {},
    "na-miare":   {"karta": "reka-skorna"}
  },
  "budzet": {"A": 2800, "B": 1000, "C": 260},
  "widocznosc": {"klasa": "duza", "z": [3, 10, 25]}
}
```
Wymiary w metrach, odcinki wzdłuż kości jako ułamek długości. Pole `poziomy` mówi, w jakich poziomach pozycja istnieje, i niesie tylko wyjątki tej karty. Mapowanie na `katalog.json`: `id`, `nazwa`, `grupa`, `miejsce`, `poziomy`, `wyklucza`, `ubranie`, `budzet` i `widocznosc` przechodzą bez zmian, `czesci` powstają dopiero w partii budującej pozycję.

### 2.2 Poziom [propozycja]
Plik `mods/poziomy/<nazwa>.json`: `odzysk`, `seryjny`, `sluzbowy`, `na-miare-skora`, `na-miare-porcelana`. Grupy: `domyslne` na każdy z ośmiu rodzajów części, `paleta` (wiersz próbek), `kreska`, `zuzycie`, `naprawy`, `oznaczenie`.

Łączenie parametrów, od najsłabszego: wartość domyślna rodzaju, poziom, część z karty, wyjątek karty dla poziomu, ziarno egzemplarza. Potem `zbuduj(czesci, gniazdo, gestosc)`. Nazwa poziomu zostaje w pliku, który łączy słowniki, i nie trafia do budowniczych.

Zamiana dzisiejszych warunków. **[fakt]** `S/poziomy/parametry.py` ma 34 parametry i 16 ról koloru na poziom, ale `proteza.py` ma nadal 29 warunków `lv ==`/`lv !=`, a `atlas.py` 6.

| Dziś | Po zmianie |
|---|---|
| `if lv == 1:` klamry, blizna | `styk: "klamry"`, funkcja wzięta ze słownika `STYKI` |
| `if lv != 3:` dwa siłowniki | `silowniki: [ … ]`, pętla po liście, lista bywa pusta |
| `if lv == 3:` zamknięty bęben | `przegub.typ: "beben"` |
| `if lv == 4:` powłoka ze skóry | `karta: "reka-skorna"`, `droga: "z-ciala"` |
| napisy i odpryski w atlasie | lista warstw rysunku w danych poziomu |

Testy: (1) w `mods/*.py` nie ma nazw poziomów ani porównania z liczbą poziomu (skan AST); (2) sztuczny piąty poziom z wymieszanymi wartościami buduje się na każdej karcie bez błędu; (3) zmiana kolejności kluczy w JSON daje te same bajty.

### 2.3 Dwie drogi budowy [propozycja]
- `mechaniczna`: części z pkt 1, poziomy 1 do 3.
- `z-ciala`: siatka zdrowej kończyny z jej wagami, cienkie linie podziału, opaski i biżuteria, poziom 4. **[fakt]** w próbie rękaw miał 1703 trójkąty i biżuteria 772, a wagi zostały z ciała (`proteza.py:137 rekaw_skorny`), więc łokieć zgina się jak skóra i nie ma luzów do pilnowania.

Dla projektu katalogu znaczy to: pozycja istniejąca na czterech poziomach kosztuje dwie budowy zamiast czterech.

### 2.4 Różnice między egzemplarzami [propozycja]
Ziarno egzemplarza wybiera z zakresów w danych (`rozrzut`): przesunięcie odprysków, numer na tabliczce, kolor wymienionej płyty, który kabel jest inny. Liczba wariantów na kartę i poziom jest stała (2 lub 3), bo osoby powstają z góry i muszą się mieścić w pamięci. Funkcja `hashf(ziarno, część)` jak w ADR-0132, bez `random` zależnego od kolejności.

## 3. Miejsce w repo i kolizje z E3, E4, E6

### 3.1 Pliki [propozycja]
```
tools/blender/characters/mods/
  README.md        karta, poziom, jak dodać pozycję
  bryly.py         z v2/bryly.py, bez skrótów _uv zależnych od starego atlasu
  czesci.py        osiem rodzajów i słowniki (STYKI, OZNACZENIA, PRZEGUBY)
  zlozenia.py      dłoń, stopa, kręgosłup
  zciala.py        droga „z ciała” (poziom 4)
  gniazda.py       pomiar gniazd i obrysu z pliku VRM
  polacz.py        łączenie parametrów (jedyne miejsce z nazwą poziomu)
  atlas.py         układ i rysunek atlasu z danych
  zapis.py         odczyt i zapis GLB (z S/cien/glowaB/vrmio.py)
  pomiar/          pozy.json, przenikanie, piksele, odroznialnosc, raster.py + gb.c
  karty/*.json  poziomy/*.json  gniazda/<cialo>.json
tools/blender/test/mods.test.ts
```
Pliki do 500 linii i funkcje do 120, jak w `CLAUDE.md`. Dzisiejsza `proteza()` to jedna funkcja na około 100 linii o bardzo gęstym zapisie (`proteza.py:34-134`), więc przenosi się ją częściami do `czesci.py`, z porównaniem do siatki z próby.

Źródło przeniesienia: gałąź `origin/proby/generator-22-12`, katalogi `proby/gen22/modyfikacje/v2`, `proby/gen22/poziomy` i `proby/gen22/cien/glowaB` **[fakt]**. Uwaga: rasteryzator `gb.c` (16 linii) leży tylko w `S/glowa2/gb.c` i nie ma go na tej gałęzi; `gbr.py:5-6` ładuje go po ścieżce scratchpada. Skopiowałem go do `S/katalog/technika-pomiar/gb.c`; trzeba go wypchnąć razem z partią P2, inaczej zniknie z kontenerem.

Nie przenosimy: `scena.py`, `postac.py`, `stroje.py`, `widoki.py`, `koncowy.py`, `arkusze*.py` i kopii w `obiegi/`. To rusztowanie prób w Blenderze.

### 3.2 Kto czego dotyka
Pliki etapów z tabeli „Etapy” w ADR-0132 (`docs/adr/0132-generator-postaci-z-szesciu-widokow.md:176-196`) **[fakt]**, a sposób uniknięcia kolizji to **[propozycja]**.

| Etap | Jego pliki | Styk z `mods/` |
|---|---|---|
| E3 | `chars/mori/`, `styles/cyberpunk.json` | karta postaci dostanie listę `modyfikacje: [{id, poziom, strona, ziarno}]`; my tylko opisujemy format w README |
| E3b | `head.py`, `paint.py`, `mech.py` | ucho z portami Moriego: E3b może je zbudować po swojemu; po scaleniu przepisujemy je na kartę i sprawdzamy, że wygląd się zgadza. Nie zakładamy `mech.py` u siebie |
| E3c, E3d | `body.py`, `karta.py`, `chars/*/karta.json` | `gniazda.py` czyta gotową siatkę z pliku. Zmiana ciała to ponowny pomiar gniazd |
| E4 | `template.py`, `build.py`, `body.py`, `dress.py` | jedno wywołanie `mods.zloz(osoba, lista)` po zbudowaniu ciała i ubrania, dopisuje je właściciel E4 |
| E6 | atlas całej postaci, łączenie materiałów | E6 bierze nasz atlas jako gotowy prostokąt (pkt 4.4) |
| E9 | w tabeli: `parts.json`, `mech.py`, karty | **do zmiany w ADR:** E9 to teraz `mods/` i ten katalog; `parts.json` zostaje przy częściach ciała |
| E10 | nowe `tools/blender/garments/` | wspólna reguła wycięć (pkt 6.4) |
| E12 | `mech.py`, `parts.json`, `loadout.ts` | wszczepy Seki biorą te same karty |

Zakaz importu w obie strony pilnuje test: `mods/` nie importuje `body`, `dress`, `build` ani `partsobj`, a one nie importują `mods` poza jednym wywołaniem.

### 3.3 CI [fakt i propozycja]
CI nie ma ani Blendera, ani numpy, więc testy generatora się pomijają (`tools/blender/test/characters.test.ts:12-18`). Dlatego w CI działa tylko to, co da się sprawdzić w TypeScripcie: schemat kart i poziomów, istnienie gniazd, brak nazw poziomów w kodzie, zgodność `wyklucza`, budżety trójkątów odczytane z zapisanych GLB, skróty plików. Reszta działa u autora partii, a raport liczbowy trafia do repo jako mały JSON obok karty.

## 4. Atlas i materiały pod cieniowanie arkuszowe

### 4.1 Stan silnika [fakt]
- Rola idzie z nazwy materiału (`renderer/model-library.ts:149-150`); nieznana nazwa daje `null`. Materiał mechaniki nazywamy `Mech_00`; nie wolno użyć fragmentów `_SKIN`, `_HAIR`, `tops`, `bottoms`, `_accessory`, `brow`, `face`, `eye`.
- Kolory wierzchołków z plików VRM są usuwane (`model-library.ts:207-210`), a mapy normalnych, emisji i occlusion zwalniane (`:264-273`). Paleta w wierzchołkach nie zadziała dziś w pliku VRM.
- Świecenie jest jedno na materiał (`npr/toon-material-factory.ts:107`).
- Kreski w grze powstają z krawędzi głębi i normalnych (`npr/line-art.ts:35-76`). Kontur-kadłub na postaciach z pliku jest domyślnie wyłączony (`model-library.ts:310-312`).
- ADR-0142: rodzaj powierzchni z danych modelu, nieznany dostaje ton ubrania.

### 4.2 Układ atlasu 1024 [propozycja]
| Pole | Rozmiar | Zawartość |
|---|---|---|
| próbki | 256 × 512 | 16 ról w kolumnach po 16 px, 32 palety w wierszach po 16 px |
| paski | 768 × 512 | rdzeń, żebra, wąż, mieszek, perforacja, siatka, taśma, plecionka, kratka wylotu, szew skóry, biegną przez całą szerokość pola |
| panele | 1024 × 384 | karwasz, tarcza barku, grzbiet dłoni, panel czoła, łopatka |
| oznaczenia | 1024 × 128 | tabliczki, numery, znaki zmyślonych producentów, piktogramy |

Jeden plik na wszystkie poziomy. **[fakt]** cztery poziomy ręki mieściły się w jednym 1024, a 512 zamiast 1024 zmieniało z 3 m tylko 6 do 23 pikseli.

Zasady:
- **Próbka to jeden punkt.** Cała ściana o jednym kolorze ma stałe UV w środku próbki, tak jak dziś (`S/poziomy/atlas.py:9 uv`) **[fakt]**. Stałe UV nie ma pochodnych, więc karta graficzna nie sięga po zmniejszone poziomy tekstury i kolor nie rozmywa się z daleka. Próbki mogą więc być małe.
- **Paleta to przesunięcie.** Ta sama siatka w innym poziomie albo kolorze dzielnicy ma UV próbek przesunięte o wiersz. Zmiana koloru nie kosztuje pliku ani materiału.
- **Panele bez koloru poziomu.** Panel rysujemy w neutralnych odcieniach z kreską i odpryskami; tło panelu na poziom to osobny prostokąt tylko tam, gdzie rysunek naprawdę się różni. To najdroższy fragment atlasu, dlatego jest go mało.
- **Kreska.** Linia w teksturze biegnie wzdłuż U albo V, bez skosów. Prostopadłe linie w UV zachowują ostry brzeg przy powiększeniu; to publicznie opisana technika z Guilty Gear Xrd (Motomura, GDC 2015, przywołana w ADR-0142). Szerokość kreski z 3 m co najmniej 8 mm na modelu, węższa ginie.
- **Skóra.** Powłoka poziomu 4 w kolorze skóry używa materiału `_SKIN`, więc dostaje ton osoby i cieniowanie skóry. Porcelana idzie w `Mech_00`.
- **Napisy.** Czcionka i PIL bywają różne między maszynami. Atlas budujemy jedną ustaloną wersją i zapisujemy w repo PNG z `pngio.py`; test sprawdza sam skrót obrazu.

### 4.3 Role powierzchni [propozycja]
Każda rola ma stałą kolumnę: `oslona`, `oslona2`, `rdzen`, `rdzen2`, `stal`, `guma`, `akcent`, `akcent2`, `miedz`, `czern`, `swiatlo`, `swiatlo2`, `tasma`, `styk-skory`, `zloto`, `wymiana` (16, tyle co dziś). Dla cieniowania arkuszowego rola daje trzy liczby: próg cienia, odcień cienia, siłę odbicia. Do czasu tekstury sterującej wszystkie idą tonem ubrania.

Później, po C1 do C4 z ADR-0142: `occlusionTexture` w kanale R trzyma próg cienia, tak jak dla twarzy. Kanały G (świecenie) i B (ton) to moje rozszerzenie i wymagają zgody właściciela renderingu, bo zwalnianie tekstur i shader trzeba zmienić.

### 4.4 Materiały na osobie [propozycja]
- Dziś próby dają 17 materiałów przy limicie 5 **[fakt]**. Modyfikacje dokładają najwyżej jeden: `Mech_00`. Światełko na początek jest jasnym kolorem w atlasie. Osobny materiał z emisją tylko dla znaków, które mają się świecić z 10 m, i tylko w wersji A.
- W E6 atlas osoby 1024 dostaje mniejszą wersję: przepisujemy tylko użyte panele i jeden wiersz próbek. Tłum korzysta z jednego atlasu wspólnego dla wszystkich, bez kopii na osobę.
- Numer części zapisujemy w dodatkowym atrybucie wierzchołka `_CZESC` w plikach roboczych. Potrzebują go pomiary, bo narzędzie podglądu nie widzi przenikania w obrębie jednego materiału. Z pliku do gry go usuwamy.

### 4.5 Styk z projektem tłumu [propozycja]
`projekt-tlum.md` i `projekt-triki.md` proponują jeden wspólny atlas i kolor z palety, a `projekt-tlum.md:118` trzyma kolor w wierzchołku. U mnie kolor wybiera przesunięcie UV. Obie drogi da się obsłużyć z jednej siatki, jeśli budowniczy zapisze **numer roli** przy każdym wierzchołku:
- pliki VRM postaci nazwanych: rola zamienia się na UV próbki, bo gra usuwa tam kolory wierzchołków;
- bufor tłumu, który nie jest plikiem VRM: rola zamienia się na kolor z palety osoby, a UV wskazuje rysunek w odcieniach szarości. Dlatego panele i paski (4.2) rysujemy w neutralnych odcieniach.

Tłum ma cztery wersje (L0 do L3), ja opisuję trzy. Gęstość jest liczbą, więc czwarta wersja to czwarty wiersz w danych. Budżety wersji ustala projekt tłumu i on ma pierwszeństwo przed tabelą z 1.3.

## 5. Kości pomocnicze: gra czy klipy

### 5.1 Klipy odpadają [fakt]
Klipy w grze są danymi dla własnego riga i nie mają ścieżek kości pliku. `renderer/model-rig.ts:231-254` co klatkę liczy obroty 9 kości (`:12`), dłoni (`:188-198`) i palców (`finger-curl.ts:6-12`) i wpisuje je do modelu. Nie ma ścieżki, do której można wypiec kość siłownika. Gdy tłum dostanie ruch zapisany w teksturze, kości pomocnicze wejdą do niej tak jak pozostałe, policzone przez generator.

Skutki dla konstrukcji **[fakt]**, z listy kości prowadzonych i z `clips/pose-lay.ts:31`:
- tułów jest jedną sztywną bryłą, więc segmenty kręgosłupa i kable plecy-pas nie muszą się dziś rozciągać. Trzeba je jednak projektować z zapasem, na wypadek gdy klatka zacznie się zginać;
- kołnierz przy barku stoi względem tułowia;
- stopa jest sztywna z podudziem: przegub kostki jest dziś ozdobą i nie pracuje;
- głowa rusza się względem szyi, więc kabel głowa-szyja musi mieć zapas.

### 5.2 Pierwsze partie bez kości pomocniczych [propozycja]
| Potrzeba | Rozwiązanie bez kości |
|---|---|
| napęd łokcia, kolana, nadgarstka | silnik w osi stawu: bęben z boku stawu, waga 1 na dolnej kości, nakładka na górnej |
| ruch, który widać | dwa krążki z kreskami przesuwają się względem siebie przy zgięciu |
| przewód przez staw | taśma o końcach z wagą 1 na dwóch kościach, szerokość równoległa do osi stawu |
| osłona stawu | mieszek z 4 do 6 pierścieni o wagach rosnących równomiernie, wewnątrz twardy bęben |
| naramiennik | jedna sztywna płyta z wagami 0,18 `Shoulder` i 0,82 `UpperArm` |

**Taśma zamiast rurki [rachunek, `tasma.py`]:** przy mieszaniu wag rurka przy sworzniu traci grubość do 37 % przy 60° i do 9 % przy 90°, a szerokość wzdłuż osi stawu zostaje 100 %. Przewód przez łokieć ma więc być płaski albo zakończony tulejką, która zasłania zwężenie.

**Siłownik łokcia zwykłymi wagami [rachunek, `silownik.py`]:** cylinder stoi na ramieniu, tłoczysko to graniastosłup z dwóch pierścieni: jeden w dnie cylindra (waga ramienia), drugi na sworzniu (waga przedramienia). Tłoczysko jest wtedy zawsze proste i zawsze trafia w sworzeń. Zostaje błąd kierunku cylindra:

| Ustawienie | Zakres zgięcia | Długość | Odchyłka kierunku | Rozjazd u wylotu cylindra |
|---|---|---|---|---|
| jak w próbie v2: kotwa (−112, 37), dźwignia 34 mm, 140° | 0 do 120° | 87 do 146 mm | ±4,2° | 5,6 mm |
| nowe: kotwa (−80, 35), dźwignia 27 mm, 135° | 0 do 120° | 63 do 110 mm | ±4,6° | 4,1 mm |
| nowe: kotwa (−80, 30), dźwignia 24 mm, 125° | 0 do 90° | 67 do 101 mm | ±2,5° | 2,4 mm |
| jakiekolwiek z przeszukanych | 0 do 150° | | | brak rozwiązania: siłownik zahacza o oś stawu |

Cztery milimetry przykrywa kołnierz na wylocie cylindra. To znaczy, że siłownik, który naprawdę pcha, da się mieć od razu, bez zmiany silnika, dla osób, które nie zginają łokcia powyżej 120°. Rachunek jest w płaszczyźnie i nie obejmuje kolizji z rdzeniem; potwierdza go partia P6.

**Kto zgina łokieć mocniej [rachunek, `strony.py`]:** telefon przy uchu: prawa 150°, lewa 114 do 119°; pisanie na telefonie: lewa 132°, prawa 121°; papieros: lewa 145°, prawa 135°; tablet 93° i 109°; skrzynka 69°; rozmowy do 47°, jedna 123° (prawa). Stąd zasada doboru: otwarty siłownik najpierw na lewej ręce, a palacz i osoba z telefonem dostają zamknięty bęben. Jeśli czynność osoby może się zmieniać w trakcie życia, wtedy zamknięty bęben dostają wszyscy poza stałymi postaciami.

**Naramiennik [rachunek, `licz.py`]:** sztywna płyta na mieszanych wagach kurczy się przy obrocie. Względem 78° opuszczenia ręki ma 105,5 % przy 60°, 98,7 % przy 82°, 95,9 % przy 90°, 85 % przy 120° i 114 % w pozie T. Ręce w staniu i rozmowie wiszą przy 70 do 84°, więc płytę projektujemy w tej pozie, a do pozy T cofamy ją odwrotnością mieszanki wag. W ruchu różnica jest wtedy do 5 % w codziennych klipach.

### 5.3 Później: kości liczy gra [propozycja]
Kiedy: po partii P6, jeśli siłownik na wagach nie przejdzie oceny z 3 m, i na pewno dla Seki oraz postaci nazwanych. Jak:
- w pliku `extras` na węźle kości: `{"pomoc": "celuj", "w": "J_Mod_L_Tloczysko"}` albo `{"pomoc": "ulamek", "z": "J_Bip_L_UpperArm", "ile": 0.82}`;
- nowy mały plik `renderer/mod-bones.ts`, wywołany zaraz po `retarget.update()` w `renderer/character-models.ts:228` i w `preview-stage.ts:208`;
- tylko w wersji A. Wersje B i C mają siłownik na wagach, bo z 10 m różnicy 4 mm nie widać (piksel to tam 8,7 mm);
- to zmiana w cudzym pakiecie, więc osobny mały PR z testem: odległość tłoczyska od sworznia poniżej 1 mm w klipach.

Sprężyste kości `J_Sec_*` dla luźnych kabli i zawieszek działają już dziś, o ile kość ma dziecko (`renderer/spring-bones.ts:111-112`) **[fakt]**. Dokładamy je oszczędnie i tylko postaciom nazwanym.

## 6. Wagi, skóra, ubrania

### 6.1 Wagi [propozycja]
- Część sztywna: waga 1 na jednej kości. Wyjątki są wpisane w rodzaj części: taśma, mieszek, naramiennik, segment kręgosłupa.
- Najwyżej 4 wagi, kwantyzacja 1/255, suma równa 1 (ADR-0132 pkt 7).
- Zabronione jest usuwanie kości: szkielet bez `LowerArm` albo `LowerLeg`, albo z kończyną krótszą niż 3 cm, gra odrzuca (`model-rig.ts:77-107`) **[fakt]**. Brak palca albo stopy to brak siatki, a kość zostaje.

### 6.2 Gniazda i przenoszenie między ciałami [propozycja]
Gniazdo to układ współrzędnych, obrys co 10° i dozwolony występ na zewnątrz i do środka. Lista: `bark`, `nad-lokciem`, `srodek-przedramienia`, `nadgarstek`, `biodro`, `nad-kolanem`, `srodek-podudzia`, `kostka`, `skron`, `ucho`, `oczodol`, `potylica`, `szczeka`, `krtan`, `kark`, `mostek`, `lopatka`, `kregoslup`.

Trzy klasy rozmiaru (S, M, L) na gniazda kończyn. Powód w liczbach **[fakt, `S/katalog/protezy-pomiar/konczyny.txt`]**: `ganger.vrm` ma przedramię 249 mm, `base-female.vrm` 214; ramiona prawie równe (220 i 219); udo 388 i 353, podudzie 457 i 415. Długość wyrównuje strefa rozciągania w środku osłony (od 30 do 70 % odcinka), obwód klasa rozmiaru, a resztę kołnierz.

Kości szablonów nie mają obrotów spoczynkowych, więc przeniesienie to suma przesunięć kości ważona wagami wierzchołka. Tak samo działa dziś dopasowanie ubrań (`renderer/garment-fit.ts`) **[fakt]**. To ogólna metoda gier z modułowymi postaciami: ciało w miejscu łączenia ma stały kształt, dzięki czemu części pasują do siebie bez poprawek. Nie przypisuję jej konkretnej grze, bo nie sprawdzałem źródła.

**Prośba do E3c:** ciała z suwakami mają zachować w gniazdach obrys klasy S, M albo L z dokładnością do 3 mm. Budowa ciała zmienia się między gniazdami.

### 6.3 Ręka przy ciele [rachunek, `luzy.txt`]
Ręka w staniu jest odchylona od pionu o 8 do 14°. Przy prostej ręce i 8° od pionu na `ganger.vrm` od osi kości do tułowia jest 44 do 62 mm, a promień skóry od strony ciała sięga 47 mm przy barku. Na `base-female.vrm` jest gorzej: 18 mm przy łokciu, a na przedramieniu i dłoni od 13 mm do −15 mm, czyli dłoń w prostej pozie już dziś wchodzi w spódnicę albo biodro.

Stąd dwie zasady: strona wewnętrzna osłony ma odsunięcie najwyżej równe skórze (0 mm), a cała masa idzie na zewnątrz, do przodu i do tyłu. Pomiar porównuje protezę ze zdrową ręką tej samej osoby; próg „zero przenikania” oblewa już dzisiejsze ciała. W próbie osłona wchodziła w tułów na 18 do 19 mm przy 75° opuszczenia **[fakt]**, czyli przy pozie częstszej niż dowolna inna.

### 6.4 Skóra i ubranie [propozycja]
Skóra:
- karta mówi `usuwa_skore`: `od-gniazda` (cała kończyna dalej), `pod-czescia` (skrócony obrys części minus 4 mm) albo `nic`;
- wycina generator przy składaniu osoby, na trójkątach, z brzegiem przeciętym na płaszczyźnie gniazda, żeby nie było ząbków;
- skóra pod wycięciem znika też z wersji B i C, więc wierzchołków ubywa: cała ręka ze skórą to w szablonie około 1,9 tys. trójkątów (dłoń 1078, przedramię 307, ramię 471).

Ubranie, trzy wyniki na parę modyfikacja i krój:
| Wynik | Kiedy | Co robi generator |
|---|---|---|
| `zakrywa` | płaska część do 8 mm nad skórą, rękaw luźny | modyfikacja znika pod materiałem poza odsłoniętym kawałkiem |
| `wyciecie` | duża część albo znak rozpoznawczy | rękaw albo nogawka ucięte na gnieździe, brzeg podwinięty, pasek 12 mm zakrywa krawędź |
| `wyklucza` | rękawiczka na mechanicznej dłoni, golf na panelu szyi | generator nie losuje tej pary |

Tabela par wynika z klas, bez ręcznego wypełniania 60 × liczba krojów: klasa wystawania modyfikacji (0 do 8, 8 do 20, powyżej 20 mm) i klasa luzu ubrania. Karta może wynik nadpisać.

**Dziś w grze [fakt]:** ubrania zakładane w locie znają tylko role `skin`, `legs`, `torso`, `tie` (`renderer/garment-assets.ts:93-126`). Mechanika z rolą `null` nie jest ani chowana pod kurtką, ani odpychana, więc przebije rękaw. Mieszkańców to nie dotyczy, bo mają ubranie z generatora. Dotyczy Seki i E12: potrzebna rola `mech` i wycięcie zapisane w pliku ubrania.

## 7. Pomiary automatyczne

### 7.1 Pozy bez przeglądarki [propozycja]
Jeden raz uruchamiamy prawdziwy retarget gry i zapisujemy `pomiar/pozy.json`: macierze kości dla 24 póz, dla każdego szablonu. Dalej liczy Python. `figureShape(worn, "posed")` w `tools/character-preview` już oddaje pozowane siatki z prawdziwego retargetu, więc brakuje tylko zapisu macierzy. Test w TypeScripcie przelicza jedną pozę i porównuje, żeby plik nie rozjechał się z silnikiem.

Pozy muszą pochodzić z klipów: stanie (ręka 82°), stanie z ręką przy ciele, chód i bieg w dwóch fazach, rozmowa z gestem, telefon przy uchu (łokieć 150°), pisanie, papieros (145°), tablet, skrzynka, torba, siad, kucanie (kolano 151°, łokieć 110°), drabina, skok, upadek, skłon głowy (do 62° w przód) i skręt (do 76°).

### 7.2 Co mierzymy [propozycja]
| Pomiar | Jak | Próg startowy |
|---|---|---|
| przenikanie między częściami | numer części, parzystość promieni i odległość od powierzchni | 3 mm na widoku, 8 mm zasłonięte; pary stykające się w spoczynku są wpisane na listę |
| przenikanie z ciałem i ubraniem | to samo, minus wynik zdrowej kończyny w tej samej pozie | przyrost do 3 mm |
| szczelina | odległość kołnierza od skóry w 24 pozach | brak dziury powyżej 1 mm z żadnej z 8 stron |
| rozciąganie | długość krawędzi taśm i mieszków w pozie do spoczynku | 0,75 do 1,35, grubość co najmniej 60 % |
| trójkąty, kości, materiały | z pliku | budżet z karty; osoba 20 tys. albo 24 tys. z całą ręką |
| widoczność w pikselach | piksele zmienione względem tej samej osoby bez modyfikacji, 8 kierunków, z 3, 10 i 25 m | niżej |
| odróżnialność | jak wyżej, między dwiema modyfikacjami tego samego miejsca | niżej |
| wersje A, B, C | różnica pikseli w odległości przełączenia | nie więcej niż różnica między dwiema kolejnymi klatkami tej samej wersji w ruchu |
| skala | element na głowie do 70 mm, chyba że karta mówi inaczej | 5 mm zapasu |
| powtarzalność | dwa procesy, ten sam skrót | równe bajty |

Progi 3 i 8 mm są z prób; narzędzie gry ma 5 mm (`tools/character-preview/src/measure/report.ts`) **[fakt]**. Pomiar „minus zdrowa ręka” jest konieczny z powodu z pkt 6.3.

### 7.3 Widoczność i odróżnialność [propozycja]
Piksel liczy się jako zmieniony przy różnicy ponad 10 w Lab, jak w próbach. Kadr 1920 × 1080, 80°: piksel to 2,6 mm z 3 m, 8,7 mm z 10 m i 21,9 mm z 25 m.

Wyniki z prób jako skala **[fakt]**, piksele z 3, 10 i 25 m: cała ręka 7468 do 10617, 524 do 784, 45 do 113; ręka w kolorze skóry 1000, 109, 20; element głowy 1411, 119, 16; pary poziomów tej samej ręki 8532 do 10691, 558 do 793, 67 do 102.

| Klasa z karty | 3 m | 10 m | 25 m |
|---|---|---|---|
| duża (ręka, noga, plecy) | 4000 | 400 | 40 |
| średnia (przedramię, dłoń, pół głowy) | 1200 | 120 | 15 |
| mała (port, oko, szew) | 150 | nie wymagamy | nie wymagamy |

Wymagane co najmniej z 3 z 8 kierunków. Klasa `mała` sprawdza się w rozmowie, z 1,2 m.

**Odróżnialność.** Najpierw szum: ta sama karta z innym ziarnem i na sąsiednim rozmiarze. Para przechodzi, gdy różnica jest co najmniej trzy razy większa od szumu z 3 m, a dla klasy dużej także z 10 m. Do tego liczymy podobieństwo samych sylwetek (IoU), bo dwie ręce różniące się tylko kolorem z daleka są jedną ręką. Wynik to macierz z listą par „za podobne”; każdą taką parę łączymy w jedną kartę z wariantem albo zmieniamy znak rozpoznawczy. Progi są startowe: kalibrujemy je w P2 na sześciu ocenionych już częściach (cztery poziomy, ręka v2, głowa v2) i na jednej ślepej ocenie.

**Granica pomiaru:** piksele mówią, że coś widać. O tym, czy jest ładne i zrozumiałe, decyduje oko. Na koniec partii jest arkusz 3, 10 i 25 m obejrzany okiem i ślepa ocena „co to jest i z jakiego poziomu” (`pnpm ocena:slepa`).

### 7.4 Czym rysować [propozycja]
- Na co dzień rasteryzator `gb.c` z `gbr.py`: geometria w C, cieniowanie w numpy, bez Blendera i przeglądarki. gcc jest na maszynie **[fakt]**. Daje sylwetki, piksele i przybliżony wygląd.
- Raz na partię `pnpm podglad:postac` na VRM z modyfikacjami: prawdziwy shader gry i raport przenikania.
- Blender tylko tam, gdzie potrzebny jest dokładny BVH do kontroli własnego pomiaru (P1) albo zdjęcie do dyskusji.

## 8. Zapis plików i rozmiary

**[fakt]** GLB prób: ręka 622, 481, 362 i 205 KB, z czego obraz 192, 104, 41 i 63 KB; ręka z głową v2 549 KB (8192 wierzchołki, 6320 trójkątów).

**[propozycja]** Biblioteka części jest wejściem generatora i zostaje poza paczką gry. Do gry idą gotowe osoby. Zapis z kwantyzacją: położenie 8 bajtów, normalna 4, UV 4, kości 4, wagi 4, razem 24 bajty na wierzchołek. Cała ręka poziomu 1 (7551 wierzchołków, 5366 trójkątów) to wtedy około 213 KB zamiast 430 KB bez obrazu. Loader Babylona w repo ma `KHR_mesh_quantization` i `EXT_meshopt_compression` **[fakt]**; meshopt wymaga dekodera, którego obecności w paczce nie sprawdzałem.

Wspólny atlas modyfikacji to 5,3 MB pamięci karty na całą grę przy 1024 z mipmapami. Na telefonie bierzemy 512 (1,3 MB).

## 9. Partie pracy

Zasady [propozycja]:
- Partia ma 1 do 2 godzin. Miara **[fakt z prób]**: budowa 0,5 do 2 s, komplet widoków w Blenderze 40 do 50 s, cały obieg 54 do 98 s. Dwadzieścia obiegów w Blenderze to 18 do 33 minut maszyny, reszta to praca nad kształtem.
- Jeden Blender naraz pilnuje blokada: `flock <scratchpad>/blender.lock blender -b …`. Podgląd w przeglądarce używa tej samej blokady. Partie bez Blendera mogą iść obok.
- Każda partia kończy się commitem na własnej gałęzi: karty, raport JSON, arkusz w scratchpadzie. Partia, która nie zdążyła, oddaje mniej kart tej samej jakości.
- Nowa część w `czesci.py` ma jednego właściciela naraz. Partie z samymi kartami mogą iść równolegle.
- Partia ma najwyżej trzy obiegi poprawek na pozycję, potem pozycja wypada z niej z opisem powodu.

| Partia | Treść | Blender | Zależy od | Odbiór |
|---|---|---|---|---|
| P0 | szkielet `mods/`: bryły v2, zapis GLB, karta, łączenie parametrów, gniazda z dwóch ciał, testy schematu | nie | nic | siatka ręki v2 z karty zgodna z próbą co do trójkątów i do 0,1 mm; sztuczny piąty poziom się buduje |
| P1 | `pozy.json` i pomiar przenikania | raz, do porównania | P0 | wykrywa znane wady: 6,8 mm w poziomie 3 przy 110°, 2 mm w v2 przy 125°, 18 mm osłony w tułowiu |
| P2 | rasteryzator, atlas 1024 z rolami i paletami, piksele i macierz odróżnialności | nie | P0 | odtwarza liczby prób z 3 i 10 m w granicy 10 %; progi z pkt 7.3 poprawione |
| P3 | głowa i szyja, części sztywne na `Head` i `Neck`: 10 do 14 kart | nie | P2 | arkusz, macierz par, włosy i czapka bez kolizji |
| P4 | tors, kark, łopatka, bark bez przegubu: 8 do 10 kart | nie | P2 | to samo i ubranie: trzy klasy wyniku na jednym kroju |
| P5 | dłoń, przedramię, karwasz, lewa ręka: 6 do 8 kart | nie | P1, P2 | 24 pozy, telefon i papieros w tym |
| P6 | cała ręka i od łokcia, poziomy 1 do 3, siłownik na wagach, naramiennik | raz | P5 | do 4000 trójkątów; ręka przy ciele nie gorsza od zdrowej o więcej niż 3 mm |
| P7 | podudzie, stopa, od kolana, sportowa sprężyna | raz | P1, P2 | kolano 151°, stopa na podłodze do 2 cm |
| P8 | cała noga i biodro | raz | P7 | siad i kucanie; luz między udami |
| P9 | poziom 4 z siatki ciała: ręka, noga, szyja, biżuteria | nie | P0, P2 | wagi ze zdrowej kończyny, ton skóry zmienia się z osobą |
| P10 | wersje B i C, osiem złożonych osób, podgląd w grze | przeglądarka | P3 do P9 | przełączenie niewidoczne w pikselach; znak został w każdej wersji |
| P11 | ponowny pomiar gniazd na ośmiu ciałach, klasy S, M, L | nie | E3c | każda karta na każdym ciele przechodzi pkt 7 |
| P12 | wpięcie w złożenie osoby i atlas całości | nie | E4, E6 | 5 materiałów, 1,6 MiB na plik osoby nazwanej |
| P13 | kości pomocnicze w grze, rola `mech` przy ubraniach | przeglądarka | P6, E10, E12 | osobne PR-y w `packages/engine` |

Kolejność przy małej ilości czasu: P0, P2, P3, P4, P1, P5. Te sześć partii daje 24 do 32 pozycje, które działają na obecnych ciałach i nie zależą od nikogo. Pełny katalog 40 do 60 pozycji potrzebuje całej listy do P10.

## 10. Co da się zbudować teraz na `ganger.vrm` i `base-female.vrm`

**[fakt]** Oba pliki to CC0 z szablonu VRoid z tymi samymi nazwami kości; `ganger.vrm` ma 15 176 trójkątów, `base-female.vrm` 14 804. Dłoń ma w obu 1078.

| Można teraz | Dlaczego jest bezpieczne |
|---|---|
| wszystko na głowie, szyi, karku, plecach i mostku | jedna kość, tułów w grze się nie zgina; po E3b trzeba dopasować ucho i skroń do nowej głowy |
| ręka od barku, od łokcia, od nadgarstka | szkielet i proporcje z szablonu, którego użyje E4 |
| noga od kolana i od biodra | jak wyżej; na `ganger.vrm` pod spodniami, na `base-female.vrm` na gołym udzie |
| poziom 4 z siatki ciała | siatka szablonu zostaje w E4 |
| atlas, pomiary, macierz odróżnialności, wersje odległości | nie zależą od ciała |

| Lepiej poczekać | Na co |
|---|---|
| dopasowanie oka i szczęki co do milimetra | nowa głowa z E3b |
| osoby o innej tuszy | suwaki z E3c |
| wycięcia w prawdziwych krojach | ubrania z E10; do tego czasu dwa zastępcze: krótki rękaw i nogawka |
| ostateczny kolor i cień | C1 do C4 z ADR-0142 i E6 |

Ryzyko przeróbki po E3b, E3c i E4 ogranicza to, że karta odwołuje się do gniazd i ułamków długości kości, nigdy do współrzędnych. Po zmianie ciała uruchamia się pomiar gniazd i budowę od nowa, a pomiary wskazują pozycje do poprawy.

## 11. Sztuczki, które biorę do katalogu [propozycja]
Ogólne techniki, bez przypisywania ich konkretnej grze, poza jedną ze źródłem w ADR-0142.
1. Stały kształt ciała w miejscach łączenia, swoboda pomiędzy nimi (6.2).
2. Jeden atlas z paskami i próbkami, kolor przez przesunięcie UV (4.2).
3. Kreska prostopadła w UV (Guilty Gear Xrd, GDC 2015, w ADR-0142).
4. Skóra pod osłoną nie istnieje, więc nie może przebić (6.4).
5. Kształt projektowany dla pozy, którą widać najczęściej (5.2).
6. Uproszczenie z tej samej karty, które wie, co jest znakiem rozpoznawczym (1.3).
7. Dobór konstrukcji do czynności: palacz i rozmawiający przez telefon mają zamknięty łokieć (5.2).
8. Asymetria i lustro: jedna karta na obie strony, napisy bez odbicia. Lustro odwraca kolejność wierzchołków w ścianach, co musi złapać test normalnych.

## 12. Pytania
1. **Siłownik na wagach w pierwszej wersji, kości pomocnicze później?** Rekomendacja: tak. Rozjazd 4 mm do 120° jest pod kołnierzem, a silnik zostaje bez zmian.
2. **Zmiana wierszy E9 i E12 w ADR-0132** z `parts.json` i `mech.py` na `mods/`. Rekomendacja: tak, w PR partii P0. ADR należy do architekta.
3. **Czy czynność mieszkańca jest znana przy doborze wyglądu i stała?** Od tego zależy zasada z zamkniętym łokciem. Odpowiedź należy do projektu tłumu; bez niej przyjmujemy zamknięte bębny dla wszystkich poza postaciami nazwanymi.
4. **Klasy S, M i L z obrysem gniazd do 3 mm jako warunek dla E3c.** Rekomendacja: tak, zanim E3c zacznie; później będzie to przeróbka.

## 13. Czego nie sprawdziłem
- Niczego nie zbudowałem ani nie uruchomiłem w Blenderze, przeglądarce i testach. Rachunki 5.2 i 6.3 to geometria w Pythonie.
- Siłownik na wagach nie był narysowany. Możliwa kolizja z rdzeniem i widelcem łokcia.
- Luzy z 6.3 liczone dla prostej ręki odchylonej w bok; w klipach łokieć jest lekko zgięty, a ręka bywa z przodu. Nie rozdzieliłem spódnicy od ciała.
- Progi z 7.3 są ustawione na podstawie ośmiu znanych części z jednego kadru i światła.
- Nie sprawdziłem, czy loader pomija atrybut `_CZESC` bez ostrzeżenia; dlatego usuwamy go z plików do gry.
- Rozmiar GLB po kwantyzacji to wyliczenie z liczby bajtów na wierzchołek.
- Liczby kart w partiach P3 do P5 to plan.
