# ADR-0079: Urządzenie docelowe, progi wydajności i APK

## Status
Zaakceptowany (12.11, decyzje użytkownika: „przygotowujemy nowe progi jako docelowe, a problem przeglądarki rozwiązujemy poprzez instalację na telefonie jako .apk”; APK przy każdym większym wydaniu). Etapy 1 (#465) i 2 (#469, #470) w main. Etap 3: siedem pomiarów w Chrome na telefonie użytkownika zrobionych (23.–29.12). Dzisiejszy wygląd trwa na Rynku ok. 29 ms na klatkę, nowy (`?look=full`) 46,4 ms przy celu 33. Zostają E3c–E3h. Cel klatek rozstrzygnięty 22.12: 30 kl./s, 60 jako opcja.

## Kontekst
- Budżety scen (ADR-0007, `tools/perf-budgets.json`) powstały z pomiaru „kilka procent powyżej tego, co jest”, a limit miliona wierzchołków miasta w pamięci (`packages/engine/test/map-city.test.ts`, 29.10) z ostrożnego założenia. Żadna z tych liczb nie wynikała z urządzenia docelowego. ADR-0007 zapowiadał rewizję po profilowaniu na GPU, której nie było.
- Po kroku 1.1 ADR-0077 miasto ma ok. 974 tys. wierzchołków, a budżet `reference` był podnoszony czterokrotnie wyjątkami (dług w ADR-0046). Dalsze mapowanie (13 komórek, drzewa, dachy) potrzebuje zapasu.
- Gra ma manifest PWA (`packages/app/public/manifest.webmanifest`), ustawienia domyślne to grafika High na każdym urządzeniu (decyzja 1.11).

## Wzorzec
Budżet wydajności dla urządzenia docelowego (target hardware / minimum spec), jak w zaleceniach Unity i Unreal dla urządzeń mobilnych: liczby wynikają z klasy sprzętu, budżet trzyma zapas na spadek wydajności po nagrzaniu (thermal throttling). Pakowanie gry webowej w aplikację natywną przez WebView: Capacitor (Ionic), jak w wielu grach i aplikacjach HTML5 na Androida.

## Decyzja
1. **Urządzenie odniesienia:** mocny telefon z Androidem klasy Xiaomi 15T Pro (flagowy SoC z 2025 r.), jakość High. Słabsze telefony dostają jakość `low` i scenę `phone-low`.
2. **Progi docelowe:**
   - wierzchołki całego miasta w pamięci: do 3 mln (użytkownik 30.12; 12.11: 2,5 mln, wcześniej 1 mln). Liczone z najcięższego zmierzonego miejsca (400; −40) z elewacjami 2077: 2 689 354. Z Placu Litewskiego, skąd test liczył do 30.12, bez elewacji: 2 480 902. Pamięci na telefonie nie zmierzono;
   - wywołania rysowania i aktywne siatki każdej sceny: +40% wobec budżetów z 12.11 (np. `reference` 199 / 85 → 279 / 119, `krakowskie-tpp` 386 / 165 → 541 / 231), zaokrąglone w górę;
   - `phone-low` bez zmian (239 / 151), bo pilnuje słabszych telefonów; sufit trójkątów podniesiony później decyzjami użytkownika (tabela wartości niżej).
   Zmiana jest decyzją o urządzeniu, nie wyjątkiem dla jednej zmiany, więc reguła „podniesienie limitu nie jest poprawką” obowiązuje dalej wobec nowych progów.
3. **APK:** gra trafia na telefon jako aplikacja Android z WebView (Capacitor): pliki gry w paczce, pełny ekran, bez paska przeglądarki. APK buduje CI przy tagu większego wydania (`v*`) i dołącza do wydania na GitHubie. Klucz podpisu tylko jako sekret repozytorium; do czasu jego dodania APK debugowy do instalacji ręcznej.
4. **Pomiar na telefonie** (etap 3): czas klatki pięciu scen, 10 minut gry dla nagrzewania, pamięć procesu. Wynik może obniżyć albo podnieść progi z punktu 2.

## Konsekwencje
- **Zapadka słabnie.** Przy progach 40% nad pomiarem test budżetu nie łapie małych przyrostów. Zmiany rysowania podają dalej pomiar przed i po (raport `reports/perf.json`), a przegląd porównuje go z poprzednim pomiarem.
- **Co APK daje, a czego nie.** Daje pliki lokalne (szybszy start, brak pobierania modeli przy każdym uruchomieniu), pełny ekran i brak zamykania karty przez przeglądarkę. Nie usuwa kosztu WebGL po stronie procesora: Android System WebView to ten sam Chromium co przeglądarka, więc koszt wywołań rysowania i limit pamięci procesu renderującego są podobne. Klatkę na Rynku trzyma dziś karta graficzna, w nowym wyglądzie najwięcej kosztuje kreska (pomiary 26. i 29.12), a na Krakowskim procesor też jest na granicy, więc budżet wywołań zostaje bramką CI; wydajność natywna wymagałaby innego silnika (np. Babylon Native), czego nie planujemy.
- **Dług w ADR-0046** dotyczący budżetu `reference` (G-052, ADR-0058 etap 7, G-556, G-522) mieści się w nowych progach; przesłanianie dla kamery we wnętrzu zostaje w backlogu jako optymalizacja.
- Doładowywanie, HLOD dalekich bloków i dłuższe ładowanie na starcie to kolejne kroki, gdy pomiar albo progi tego wymagą.

## Dane do budowy (22.12)

### 1. Stan na main (352110a1)
- Etap 1, progi (#465) i etap 2, APK (#469, #470). Workflow `.github/workflows/android.yml` buduje przy tagu `v*`, przy zmianach Androida w PR i ręcznie.
- Tagu ani wydania w repozytorium nie ma. Ostatni APK powstał 18.11 w PR, a artefakt żyje 30 dni, więc dziś nie ma czego pobrać. Trzeba uruchomić workflow ręcznie.
- Bez sekretów podpisu każdy przebieg podpisuje debugowy APK innym kluczem. Aktualizacja wymaga odinstalowania i kasuje zapisy (README, „Aplikacja na Androida”).
- Pomiar na telefonie: adresy `?koszt=` (`app/src/city-cost*.ts`, `measure-panel.ts`), wyniki w §4. Automatycznej jakości, limitu klatek i trybu baterii nie ma.

### 2. Etapy, które zostały

| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| E3a (zrobione 23.12, #2056, #2064, #2093) | Pomiar jako adresy `?koszt=`, raport do skopiowania | M | | `app/src/city-cost*.ts` |
| E3b (zrobione 23.–29.12) | Siedem pomiarów w Chrome na telefonie, Rynek i Krakowskie, bez APK | S | | |
| E3g | Pomiar z telefonem użytkownika: podział pełnej mocy na części (`?koszt=moc`), koszt dodatkowego kadru (ADR-0138 E3), czas startu (ADR-0057), wnętrze Neon Koi (ADR-0046 D6). Do tego braki E3b: 10 minut nagrzewania, pamięć procesu, `low`, klinika, Alchemia, jazda | S | użytkownik z telefonem | `app/src/city-cost*.ts` na brakujące adresy |
| E3h | Co ujmujemy z pełnej mocy, żeby klatka zeszła do 33 ms na Rynku i Krakowskim. Do tego czasu nowy wygląd nie jest domyślny (użytkownik 29.12), a jego budowa idzie dalej (24.12). Liczba ludzi w mieście zmienia się tylko za zgodą użytkownika (24.12). Mniej pikseli z wyostrzaniem tylko po zdjęciach pokazanych użytkownikowi; K2 (#2273, 2.01): przełącznik `?piksele=` do pomiaru, domyślnie wyłączony; czeka na pomiar użytkownika | M | E3g; przed P2 z ADR-0143 | `packages/engine/src/{npr,renderer}` |
| E3c | Korekta progów z raportu | S | E3g | `tools/perf-budgets.json`, ten ADR |
| E3d | Limit klatek: 30 domyślnie na telefonie, 60 jako opcja | S | E3h: klatka do 33 ms, także na Krakowskim i z nowym wyglądem | `main.tsx` (pętla), `settings.ts`, `settings-panel.tsx` |
| E3e | Automatyczna jakość: zejście o stopień, gdy klatka nie mieści się w celu. Zmiana ostrości będzie pokazana na zdjęciach razem z „mniej pikseli z wyostrzaniem” | M | E3c, E3d | `settings-controller.ts`, `packages/engine/src/renderer` |
| E3f | Pierwsze wydanie `v0.2.0` z podpisanym APK | S | klucz podpisu od użytkownika | sekrety repozytorium, tag |

### 3. Wartości

| Wartość | Liczba | Źródło |
|---|---|---|
| Cel | 30 kl./s, 60 jako opcja | użytkownik 22.12 |
| Czas klatki, mediana i p95 | do 33 ms i do 50 ms | robocze liczby przyjęte 22.12, bez pomiaru |
| Spadek po 10 minutach | do 20% | j.w. |
| Start gry | do 10 s | j.w. |
| Wierzchołki miasta | do 3 mln | użytkownik 30.12, pkt 2 decyzji |
| `reference` (wywołania / siatki) | 279 / 119 | `tools/perf-budgets.json` |
| `krakowskie-tpp`, `rynek-tpp`, `alchemia-tpp` | 541 / 231, 335 / 131, 380 / 146 | j.w. |
| `phone-low` | 239 / 151, 1,47 mln trójkątów | j.w.; sufit 1,2 → 1,4 (20.11) → 1,47 mln (17.12, decyzje użytkownika) |
| Automatyczna jakość: w dół | p95 ponad 50 ms przez 10 s | propozycja bez pomiaru: krócej reagowałaby na wczytanie dzielnicy |
| Automatyczna jakość: w górę | nie wraca sama w tej sesji | propozycja: powrót dawałby miganie jakości |

### 4. Test przyjęcia
**Pierwsze pomiary z telefonu użytkownika (23.12, zastępują część E3b).** Rynek o 20:00, `high`, obraz 1833 × 616, okno 30 s, po jednym przebiegu, telefon nieruchomo, model telefonu nieznany:

| Wariant | Średnia klatka | p95 | Najdłuższa w oknie | Wywołania | Trójkąty | Wszystkie tekstury |
|---|---|---|---|---|---|---|
| bez tłumu | 28,6 ms | 40,6 | 52 | 479 | 5,34 mln | 371,3 MiB |
| dzisiejszy tłum | 31,1 ms | 40,4 | 141 | 466 | 5,41 mln | 371,5 MiB |
| dzisiejszy tłum i KTX2 | 31,1 ms | 37,6 | 54 | 484 | 5,44 mln | 199,9 MiB |
| 46 nowych osób | 32,2 ms | 40,0 | 65 | 492 | 5,83 mln | 382,2 MiB |
| 128 nowych osób | 37,7 ms | 46,7 | 468 | 545 | 6,85 mln | 382,3 MiB |

Wnioski: cel 30 kl./s jest spełniony z zapasem 2,2 ms; samo miasto bierze 28,6 ms, więc od niego zaczyna się odchudzanie, po pomiarze, co kosztuje. Różnice rzędu 1 ms mogą być przypadkowe. Nie zmierzono nagrzewania (10 minut), profilu `low` ani pozostałych czterech scen E3a. Zacięcia: G-2042.

**Co kosztuje miasto (telefon użytkownika, 24.12, `?koszt=miasto`).** Rynek o 20:00 w deszczu, `high`, bez tłumu, obraz 1833 × 896, ekran 61 Hz, karta Mali-G925-Immortalis MC12, Android, jeden przebieg. Użytkownik otwierał „prosto z kontenera”, więc kilka klatek mogła zabrać sama aplikacja. Czasu karty telefon nie podał.

| Okno | Klatka | Różnica | Procesor | w tym krok | rysowanie | reszta | Wywołania | Trójkąty |
|---|---|---|---|---|---|---|---|---|
| cała gra, 1 | 30,8 ms | | 29,8 | 2,9 | 17,0 | 9,9 | 409 | 4,99 mln |
| bez kreski i bufora geometrii | 27,9 | -2,7 | 27,1 | 2,6 | 15,4 | 9,1 | 299 | 2,62 mln |
| bez efektów na cały obraz | 28,6 | -1,8 | 27,5 | 2,5 | 15,8 | 9,2 | 395 | 4,99 mln |
| bez cienia | 26,8 | -3,3 | 25,7 | 2,4 | 13,5 | 9,8 | 280 | 4,78 mln |
| połowa pikseli | 29,1 | -0,9 | 28,2 | 2,4 | 16,5 | 9,3 | 408 | 4,99 mln |
| cała gra, 2 | 29,7 | | 28,8 | 2,5 | 16,7 | 9,6 | 408 | 4,99 mln |
| bez mebli ulicznych | 29,6 | -0,9 | 28,7 | 2,6 | 17,0 | 9,1 | 398 | 1,94 mln |
| bez dalekiego miasta | 30,6 | -0,7 | 29,5 | 2,7 | 17,1 | 9,7 | 395 | 4,81 mln |
| bez odbić mokrego bruku | 35,9 | niepewna | 34,9 | 3,5 | 20,4 | 11,0 | 408 | 4,99 mln |
| bez obrysu | 34,5 | niepewna | 33,7 | 3,2 | 19,8 | 10,7 | 407 | 4,99 mln |
| bez symulacji | 31,6 | ok. -2 do -3 | 30,5 | 0,0 | 19,5 | 11,0 | 409 | 4,99 mln |
| cała gra, 3 | 34,5 | | 33,7 | 3,2 | 19,9 | 10,6 | 408 | 4,99 mln |

Wnioski:
- Klatkę wyznacza procesor (wątek strony): w każdym oknie zajmuje ok. 1 ms mniej niż cała klatka. Zmniejszenie obrazu o połowę prawie nic nie daje. Zapasu karty graficznej ten pomiar nie pokazuje, bo klatka zawsze czekała na procesor.
- Ok. 10 ms, jedna trzecia klatki, nie należy ani do kroku symulacji, ani do rysowania sceny. Nie zmienia się po zdjęciu żadnej części. To pierwszy cel, najpierw trzeba go rozbić (ustawianie postaci, HUD, strumień miasta, sam panel pomiaru).
- Cień (129 wywołań) i kreska z buforem geometrii (110 wywołań) kosztują razem ok. 6 ms. Meble to 3 z 5 mln trójkątów w 10 wywołaniach, prawie za darmo dla procesora; dla karty i nagrzewania nie wiadomo.
- Od okna „bez odbić” wszystkie czasy procesora wzrosły o ok. 18% i tak zostało do końca: telefon zwolnił po ok. 4 minutach, najpewniej od ciepła. Różnice trzech ostatnich części są przez to niepewne (rozrzut baz 4,8 ms). Zwolniony telefon jest poza progiem 33,3 ms już bez tłumu.
- Trzy klatki ponad 100 ms (193, 219, 144): bez nowych programów, buforów i tekstur; w dwóch dłuższych ponad 120 ms jest w „reszcie”. Podpowiedź do G-2042.

**Skąd ten czas (analiza 24.12, plan w `docs/plany/odchudzanie-miasta.md`).** Udziały zmierzone na maszynie bez karty, ta sama scena (407 wywołań, 4,99 mln trójkątów):
- Reszta: sprężyny włosów i ubrań 25%, drony 11%, strumień kafli 9%, pytanie do karty 9%, pojazdy 7%, bloki i meble 7%, retarget i pozy 13%, HUD z minimapą ok. 5%. Panel pomiaru 0,2%.
- Rysowanie: 305 z 408 wywołań to postacie (10 osób po 14–19 siatek), miasto jest już sklejone. Cały cień na postoju, 129 wywołań, to postacie.
- Zacięcia: na maszynie pełne odśmiecanie sterty 1,2–1,8 GB daje parę długich klatek bez nowych obiektów karty, tak jak na telefonie; na telefonie to domysł.
- Pięć etapów bez zmiany wyglądu powinno dać 24,0–27,1 ms na chłodnym telefonie bez tłumu (cel 26) i 30,2–33,7 ms na rozgrzanym z tłumem (cel poniżej 33,3). To przeliczenie, w gorszym wariancie cele nie są osiągnięte.

**Drugi pomiar (ten sam telefon i scena, 24.12 po południu, narzędzie 0a).** To punkt odniesienia dla etapów 1 i 2 (#2061, #2065), obu jeszcze nie ma w tej wersji.

| Okno | Klatka | Różnica | Procesor | Wywołania | Trójkąty |
|---|---|---|---|---|---|
| cała gra, siedem baz | 28,9 / 29,3 / 29,9 / 29,3 / 29,7 / 29,3 / 30,2, średnio 29,5 | | 26,1–27,1 | 405 | 4,99 mln |
| bez cienia | 26,7 | -2,4 | 23,8 | 277 | 4,78 mln |
| bez kreski i bufora geometrii | 25,6 | -4,0 | 23,5 | 295 | 2,62 mln |
| bez efektów na cały obraz | 30,0 | +0,4 | 26,9 | 390 | 4,99 mln |
| bez mebli ulicznych | 28,1 | -1,4 | 25,9 | 394 | 1,94 mln |
| bez dalekiego miasta | 29,5 | 0,0 | 26,5 | 392 | 4,81 mln |
| bez symulacji | 29,8 | +0,1 | 25,9 | 405 | 4,99 mln |

Procesor w ms: krok symulacji 2,3; rysowanie 13,5 (cień 3,18, bufor 1,61, obraz 7,93, efekty 0,80); reszta 10,7 (sprężyny 3,34, pozy 1,44, auta 1,39, kafle 1,12, drony 1,04, HUD 0,61, pytanie do karty 0,06, inne 1,70).

- Telefon zwolnił raz, po pierwszym oknie (stała pętla 1,41 → 1,6 ms), i potem trzymał tempo do końca. Rozrzut baz 1,2 ms zamiast 4,8. Rozrzut procesora po korekcie na tempo (3,1) psuje tylko pierwsze okno, zmierzone przed zwolnieniem; od drugiej bazy wynosi ok. 0,6 ms.
- Każde okno ma dopisek „przy granicy 33”: klatka czekała na procesor albo ekran, więc różnice klatki to dolne oszacowanie, a do porównań przed i po służy kolumna „Procesor” i jej części.
- Sprężyny kosztują więcej, niż wynikało z maszyny (3,34 ms, 31% reszty zamiast 25%), więc etap 1 da więcej, niż zakładał plan.
- Oczekiwanie po etapach 1 i 2: 29,5 → 25–27 ms. Sprawdza je trzeci pomiar tym samym adresem.
- Rezerwa 6 (pytanie do karty) odpada: 0,06 ms przy progu 0,3.
- Wyłączenie efektów i dalekiego miasta nic nie przyspiesza, a bez 3 mln trójkątów mebli zysk to ok. 1 ms: dziś klatkę wyznacza procesor. Kosztu tych części na karcie ten pomiar nie pokazuje, więc jej zapasu nadal nie znamy (etap 0b planu).
- Siedem klatek ponad 100 ms, każda na początku okna z wyłączoną częścią, bez nowych programów, buforów i tekstur (największa 677 ms). To przełączanie części przez pomiar i zapewne odśmiecanie, dalej w G-2042.

**Trzeci pomiar (ten sam telefon i scena, 25.12, po etapach 1–4 odchudzania: #2061, #2065, #2075, #2076).** Obraz 1833 × 616 zamiast 1833 × 896, czyli o 31% mniej pikseli (pasek przeglądarki albo inne ułożenie ekranu).

| Okno | Klatka | Różnica | p95 | Procesor | Wywołania | Trójkąty |
|---|---|---|---|---|---|---|
| cała gra, siedem baz | 30,0 / 31,5 / 30,9 / 30,7 / 30,7 / 30,6 / 30,1, średnio 30,6 | | 51–52 | 19,4–20,5 | 364 | 5,19 mln |
| bez cienia | 27,0 | -3,8 | 49,5 | 17,9 | 318 | 5,06 mln |
| bez kreski i bufora geometrii | 24,9 | -6,3 | 37,1 | 17,6 | 236 | 2,68 mln |
| bez efektów na cały obraz | 32,6 | +1,9 | 52,6 | 19,3 | 349 | 5,19 mln |
| bez mebli ulicznych | 28,7 | -1,9 | 50,7 | 19,7 | 352 | 2,13 mln |
| bez dalekiego miasta | 30,3 | -0,3 | 51,3 | 19,9 | 349 | 5,01 mln |
| bez symulacji | 31,0 | +0,6 | 52,8 | 17,9 | 365 | 5,19 mln |

| Procesor, ms | Drugi | Trzeci |
|---|---|---|
| razem (średnia baz) | 26,5 | 19,9 |
| krok symulacji | 2,3 | 1,9 |
| rysowanie: cień / bufor / obraz / efekty | 3,18 / 1,61 / 7,93 / 0,80 | 1,50 / 1,55 / 7,63 / 0,76 |
| sprężyny | 3,34 | 1,15 |
| kafle | 1,12 | 0,13 |
| drony | 1,04 | 0,40 |
| auta | 1,39 | 1,20 |
| pozy | 1,44 | 1,56 |
| HUD / pytanie do karty / inne | 0,61 / 0,06 / 1,70 | 0,66 / 0,06 / 1,43 |

- **Odchudzanie procesora działa: 6,6 ms mniej, 25%**, więcej niż górna granica planu dla etapów 1–4 (6,0). Prawie całość to cień, sprężyny, kafle i drony, czyli to, co zmieniały etapy. Części, których nikt nie ruszał, stoją w miejscu, więc szybszy telefon tego nie tłumaczy (stała pętla 1,40 wobec 1,60 ms).
- **Klatka się nie skróciła (29,5 → 30,6), a najwolniejsze są dłuższe (p95 41 → 52 ms).** Oczekiwane 25–27 ms się nie sprawdziło: plan zakładał, że klatka maleje razem z procesorem. Procesor zajmuje teraz ok. 11 ms mniej niż klatka, wcześniej 3 ms, więc już jej nie wyznacza.
- Co ją trzyma, ten pomiar nie rozstrzyga. (a) Ekran: 20 ms nie mieści się w jednym odświeżeniu (16,2 ms), więc klatka czeka na drugie, 32,4 ms; następny próg to procesor poniżej 16. (b) Karta: bez efektów i bez symulacji klatka jest dłuższa, niż każą procesor i ekran (brak dopisku „przy granicy”), a p95 to trzy odświeżenia. `GpuPacer` opuszcza całe odświeżenie, gdy karta ma jeszcze dwie klatki. Jedyna część, która skraca p95 (52 → 37), to kreska z buforem geometrii: połowa trójkątów i osobny przebieg.
- Pierwsza stała pętla (5,87 ms) jest przypadkowa, stąd rozrzut „po korekcie” 64,1. Do porównań brać procesor bez korekty.
- Cztery klatki ponad 100 ms (207–297 ms), wszystkie w procesorze, bez nowych programów, buforów i tekstur: jak dotąd, G-2042. Poprzednio siedem, największa 677 ms.
- **Decyzje:** etap 5 odchudzania nie wraca (0,3 ms procesora niczego dziś nie zmieni). Najpierw etap 0b, zapas karty. Równe 30 kl./s (E3d) ma na procesorze ok. 12 ms zapasu; czy starcza karty, powie 0b.

**Czwarty pomiar (`?koszt=karta`, ten sam telefon i scena, 26.12).** `high`, 1833 × 616, 62 Hz, dzisiejszy wygląd bez `?look=`. Rozrzut ośmiu baz 2,9 ms, próg szumu w odpowiedzi 2,2 ms.

| Okno | Klatka | Różnica | p95 | Procesor | Klatki na 1 / 2 / 3+ odświeżenia |
|---|---|---|---|---|---|
| cała gra, osiem baz | 30,2–33,1, średnio 31,5 | | 49–51 | 22,9–24,7 | 47 / 17 / 36% |
| połowa pikseli | 24,8 | -6,5 | 43,3 | 20,7 | 61 / 29 / 10% |
| dwa razy więcej pikseli | 37,3 | +6,7 | 56,9 | 26,7 | 28 / 24 / 47% |
| bez kreski i bufora geometrii | 25,0 | -6,4 | 44,3 | 20,0 | 55 / 39 / 6% |
| 3 klatki w locie | 29,7 | -2,6 | 53,6 | 22,7 | 38 / 46 / 16% |
| pytanie karty na początku | 33,1 | +1,6 | 52,4 | 20,4 | 49 / 3 / 48% |
| równe 30 kl./s | 33,2 | +1,7 | 49,8 | 20,2 | 24 / 52 / 24% |

- **Klatkę trzyma karta.** Trwa 31,5 ms, procesorowi i ekranowi wystarczyłoby 25,4. Karta zajmuje od 35,5 do 48,4 ms (dolna granica to czekanie po klatce, górna z rysowaniem, obok którego mogła pracować).
- **`GpuPacer` nie jest winny** i zostaje przy dwóch klatkach: trzecia daje 2,6 ms przy progu szumu 2,2, a p95 nie maleje. Pytanie na początku oszczędza ok. 3,5 ms procesora w pustych odświeżeniach, ale klatki nie skraca.
- **Kreska z buforem geometrii kosztuje tyle, co połowa pikseli:** miasto rysuje się drugi raz (5,29 → 2,75 mln trójkątów, 368 → 240 wywołań).
- **Równe 30 kl./s (E3d) samo nie wystarczy:** co czwarta klatka dalej trwa trzy odświeżenia. Etap wchodzi po odchudzeniu karty.
- **WebGPU odkładamy:** przyspiesza głównie procesor, a on ma zapas.
- Nie zmierzono: nowego wyglądu (`?look=`), marszu i nagrzanego telefonu.
- **Etap B1 (26.12):** auta rysują tylko pokazane trójkąty, w trzech przebiegach: Krakowskie 11,41 → 6,29 mln na klatkę, dach 11,13 → 6,02, wywołania i obraz bez zmian. Kafle mebli (B2) czekają na telefon, dwie drogi zmieniające kreskę odpadły: `docs/plany/odchudzanie-miasta.md`, „Karta”.

**Piąty pomiar (`?koszt=karta` po B1, ten sam telefon, Rynek, 26.12 wieczorem).** `high`, 1833 × 789 (28% pikseli więcej niż w czwartym), 61 Hz, dzisiejszy wygląd, bez tłumu. Rozrzut siedmiu baz 4,3 ms, próg szumu w odpowiedzi 1,7 ms.

| Okno | Klatka | Różnica | p95 | Klatki na 1 / 2 / 3+ odświeżenia |
|---|---|---|---|---|
| cała gra, siedem baz | 27,1–31,4, średnio 29,0 | | 50–54 | 44 / 38 / 19% |
| połowa pikseli | 24,7 | -5,0 | 36,2 | 52 / 47 / 1% |
| bufor geometrii stoi, kreska rysuje | 32,9 | +2,5 | 53,3 | 30 / 42 / 28% |
| bez kreski i bufora geometrii | 25,0 | -4,5 | 36,3 | 49 / 49 / 2% |
| meble tylko w kadrze, trzy razy | 27,0 / 29,6 / 27,2 | -1,1 ±0,4 | 51–53 | ok. 48 / 36 / 16% |
| 3 klatki w locie | 26,1 | -2,0 | 36,4 | 44 / 54 / 2% |
| pytanie karty na początku | 30,7 | +2,5 | 54,4 | 46 / 23 / 31% |
| równe 30 kl./s | 33,2 | +4,9 | 37,2 | 0 / 100 / 0% |

- **Drugie rysowanie miasta do bufora geometrii nie skraca klatki po wyłączeniu** (różnica w złą stronę, blisko szumu), choć odpada 2,4 mln trójkątów i 107 wywołań. Kosztują przebiegi, które ten bufor czytają: kreska i cień kontaktowy. To poprawia wniosek z czwartego pomiaru.
- **Meble spoza kadru: 1,1 ±0,4 ms**, bez kosztu 52 dodatkowych wywołań, więc kafle 64 m (B2) odpadają.
- **Równe 30 kl./s trzyma się w całym oknie** (299 klatek, każda po dwa odświeżenia). W czwartym pomiarze co czwarta trwała trzy. Bez tłumu i w miejscu; przyczyny poprawy nie rozdzielono (na Rynku B1 nic nie zdejmuje).
- **Trzecia klatka w locie** drugi raz daje ok. 2 ms, tym razem z p95 36,4 zamiast 50–54. Cena to jedna klatka opóźnienia sterowania; rozstrzygnąć po pomiarze Krakowskiego.
- Nie zmierzono: nowego wyglądu, marszu i tłumu.

**Szósty pomiar (`?koszt=karta,ulica`, Krakowskie, ten sam telefon, noc 26/27.12).** `high`, 1833 × 616, 61 Hz, bez tłumu. 562 wywołania i 6,30 mln trójkątów. Telefon cieplejszy niż na Rynku: pętla wzorcowa 1,59–1,69 zamiast 1,39–1,41, a bazy rosną w biegu z 33,2 do ok. 39. Rozrzut baz 7,1 ms, próg szumu 2,8 ms.

| Okno | Klatka | Różnica | p95 | Klatki na 1 / 2 / 3+ odświeżenia |
|---|---|---|---|---|
| cała gra, siedem baz | 33,2–40,4, średnio 37,5 | | 56–63 | 6 / 47 / 47% |
| 3 klatki w locie | 30,8 | -8,0 | 48,8 | 10 / 63 / 27% |
| połowa pikseli | 31,4 | -4,9 | 55,3 | 10 / 62 / 28% |
| bufor geometrii stoi, kreska rysuje | 36,4 | -3,4 | 59,2 | 4 / 46 / 50% |
| bez kreski i bufora geometrii | 34,1 | -5,1 | 56,9 | 6 / 54 / 40% |
| meble tylko w kadrze, trzy razy | 35,8 / 38,4 / 39,3 | +0,4 ±0,4 | 61–62 | ok. 3 / 50 / 47% |
| pytanie karty na początku | 41,6 | +3,1 | 69,2 | 3 / 48 / 49% |
| równe 30 kl./s | 44,1 | +5,9 | 75,1 | 0 / 50 / 50% |

- **Klatkę trzyma `GpuPacer`:** trzecia klatka w locie jest najlepszym oknem w obu miejscach (-8,0 tu, -2,0 na Rynku) i w trzech pomiarach z rzędu nie zaszkodziła. To zmienia decyzję z czwartego pomiaru: gra na prawdziwej karcie ma dostać trzy klatki, a rysowanie programowe (SwiftShader, G-029) zostaje przy dwóch. Koszt to opóźnienie obrazu: 2 × 37,5 = 75 ms do 3 × 30,8 = 92 ms, ok. 17 ms więcej w najgorszym razie.
- **Okno przeglądarki różniło się między pomiarami:** wysokość 271 px w czwartym i szóstym, 347 w piątym; szósty był na pewno w Chrome (słowa użytkownika). Tempo pętli nie pokazuje, żeby Chrome był szybszy. Miejsca porównywać w tej samej przeglądarce; raport ma ją podawać od C1.
- **Równe 30 kl./s (E3d) jeszcze nie wchodzi:** na Rynku trzyma się w całości, tu co druga klatka trwa trzy odświeżenia. Zmierzyć ponownie razem z trzema klatkami w locie.
- **Procesor też jest na granicy:** 28,6–32,7 ms, z tego rysowanie 18, a odświeżenia bez rysunku 5,2 (z pytaniem na początku 1,2).
- **Drugie rysowanie miasta kosztuje tu ok. 3,4 ms** (209 wywołań), tuż nad szumem; na Rynku nic. K1 zostaje w planie dla ulic.
- **Meble spoza kadru:** zero. Kafle 64 m (B2) odpadają ostatecznie.

**C1, trzecia klatka w locie (#2113, 27.12).** Trzy klatki, gdy 60 ostatnich było gotowych do 300 ms od narysowania, inaczej dwie; ekran ładowania najwyżej dwie. Liczy się czas, a nie nazwa karty, więc reguła obejmuje też słaby telefon. Obraz i symulacja bez zmian.
- **Zysk z pomiaru użytkownika:** Krakowskie 8,0 ms względem sąsiednich okien, Rynek ok. 2 ms, blisko szumu (1,7 ms).
- **Gdy klatkę trzyma sama karta**, trzecia klatka jej nie skraca, a obraz opóźnia o czas klatki karty.
- **Opóźnienie sterowania na telefonie nierozstrzygnięte:** ustawienia atrapy pasujące do pomiaru dają od 4,5 ms mniej do 14 ms więcej. Rozstrzyga użytkownik na telefonie; gdy czuć, reguła wraca do dwóch.
- **Karta 95–145 ms na klatkę** przełącza się w kółko (trzecia w 6–11% klatek, obraz średnio 4–15 ms później). Dotyczy 7–10 kl./s.
- **Pytanie karty na początku odświeżenia nie weszło:** nie skraca klatki, a puste odświeżenia i tak prawie znikają (3,0 → 0,1 ms procesora na klatkę w atrapie).
- `?koszt=karta` mierzy teraz odwrotnie („2 klatki w locie”) i podaje przeglądarkę. Następny pomiar: oba miejsca w Chrome, z przerwą na ostygnięcie telefonu.

**Tańsza kreska (#2117, 27.12).** Rozmycie cienia kontaktowego czyta głębokości tylko tam, gdzie jest cień; odczyty kreski z cieniem na `high` spadają o 28–34%, obraz bez zmian (0 innych pikseli w 61 klatkach autora i 19 kontroli). Telefon do zmierzenia. Odrzucone, bo zmieniały obraz przy nieparzystym rozmiarze telefonu: pytanie o cień z filtrem (o połowę mniej odczytów) i rozmycie w połowie rozdzielczości.

**Siódmy pomiar (`?koszt=karta&look=full`, pierwszy raz nowy wygląd, ten sam telefon, Rynek, 29.12).** `high`, 1833 × 616, Chrome 159, 63 Hz, bez tłumu, bez `elewacje`. 377 wywołań, 5,24 mln trójkątów. Pętla wzorcowa 1,60–1,66, czyli telefon ciepły jak w szóstym pomiarze (chłodny 1,39–1,41). Rozrzut baz 2,1 ms, próg szumu 1,6 ms.

| Okno | Klatka | Różnica | p95 | Klatki na 1 / 2 / 3+ odświeżenia |
|---|---|---|---|---|
| cała gra, siedem baz | 45,2–47,3, średnio 46,4 | | 93–97 | 6 / 36 / 57% |
| połowa pikseli | 32,3 | -14,4 | 58,4 | 26 / 52 / 22% |
| bez kreski i bufora geometrii | 34,7 | -12,2 | 63,3 | 17 / 58 / 25% |
| bufor geometrii stoi, kreska rysuje | 45,8 | -1,4 | 93,5 | 6 / 39 / 55% |
| meble tylko w kadrze, trzy razy | 44,6 / 44,3 / 44,1 | -2,0 ±0,5 | 90–94 | ok. 11 / 33 / 56% |
| 2 klatki w locie | 45,7 | -0,2 | 60,1 | 2 / 24 / 74% |
| pytanie karty na początku | 47,5 | +1,4 | 93,8 | 1 / 33 / 66% |
| równe 30 kl./s | 46,9 | +0,6 | 94,4 | 2 / 34 / 64% |

- **Nowy wygląd nie mieści się w 33 ms:** ok. 21,5 kl./s. Dawny miał 29,0 ms przy obrazie większym o 28 % i chłodniejszym telefonie, więc ok. 17 ms różnicy to wygląd razem z ciepłem telefonu, bez podziału.
- **Klatkę trzyma karta:** procesorowi i ekranowi wystarczy 32,4 ms.
- **Najdroższa jest kreska malowana:** 12,2 ms, z tego 10,9 to przebiegi na cały obraz (dawna kreska: 4,5). Od niej zaczyna się odchudzanie z tym samym obrazem.
- **Trzecia klatka w locie tu nie pomaga,** a p95 jest z nią gorsze (jedno okno). Reguła ma ją dawać tylko tam, gdzie klatkę trzyma `GpuPacer`.
- **Ogranicznik 30 kl./s (E3d) czeka,** aż klatka zejdzie do 33 ms.
- Nie zmierzono: podziału reszty (mokra ulica, neony, mrok, okna), Krakowskiego z `elewacje`, tłumu i marszu.

**Lżejsza pełna moc (29.12, po siódmym pomiarze; zyski w ms na telefonie jeszcze niezmierzone).**
- **Kreska malowana pyta kafel 4 × 4** (`npr/ink-reach.ts`): dwa małe przebiegi po buforze geometrii mówią, gdzie kafel z sąsiadami leży na jednej płaszczyźnie (nie ma kreski) i gdzie nie ma podłogi (nie ma cienia kontaktowego). Odczyty na piksel obrazu (kreska + rozmycie cienia + kafle), 1833 × 616, deszcz: Rynek 70,7 → 27,9, Krakowskie 73,3 → 40,4, zdobienia 63,1 → 33,8, megabudynek 65,6 → 35,2. Obraz ten sam: stary i nowy shader na wejściach zapisanych z gry dają 0 innych pikseli, z głębokością 32 i 16 bitów. W 1920 × 1080 (szerszy pierścień kreski) sprawdzony tylko Rynek, też 0. Całych klatek gry z dwóch uruchomień nie da się tak porównać: ta sama wersja różni się od siebie o 33–449 tys. pikseli.
- **Każdy kierunek osobno, bo odczyt ma podany poziom** (zgoda użytkownika 29.12 po arkuszu; zastępuje „pomijamy wszystko albo nic”). Kreska malowana czytała bufor geometrii zwykłym odczytem za warunkiem, a tam karta bierze filtr z sąsiadów, których GLSL nie określa: stąd postrzępione brzegi, a pominięcie jednego pierścienia ruszało 2–93 piksele. Teraz czyta przez `textureLod(…, 0.0)`, kafel mówi osobno o prawej, lewej, górze i dole (0, 1 albo 2 kafle płaszczyzny), pierścień w czystym kierunku odpada, a najszersze pierścienie, które ma samo załamanie, pytają o głębokość dopiero tam, gdzie ściana się obraca. Na wejściach zapisanych z gry pomijanie nie zmienia żadnego piksela wobec tego samego shadera bez pomijania, także z głębokością 16 bitów. Wobec poprzedniej kreski zmienia się 0,66 % (Rynek), 1,15 % (Krakowskie), 1,27 % (zdobienia) i 1,85 % pikseli (megabudynek), co do piksela jak na przyjętym arkuszu. Odczyty samej kreski na piksel: 17,6 → 15,9, 27,1 → 24,5, 25,6 → 23,2, 26,5 → 24,4; w 1920 × 1080 na Rynku 16,9 → 14,6 (bez drugiego kafla 23,1). Kafle i kreska razem w rysowaniu programowym krócej o 37–43 %; na telefonie niezmierzone. Ta sama scena przesuwana 8 razy co 1/8 piksela: kreska z kadru na kadr skacze o 18,3 % swojego tuszu zamiast 19,0 % (Krakowskie) i 29,1 zamiast 29,7 % (zdobienia), a samotnych punktów na kadr jest 70 zamiast 169 i 131 zamiast 164. W kilku miejscach linia blednie, najdłużej na rurze na Krakowskim (ok. 80 pikseli), a na Rynku jedna ma przerwę ok. 10 pikseli: tam rysował ją dotąd rozmyty odczyt. WebGL1 nie ma podanego poziomu i czyta jak dawniej. Kreska bez `?look=` ma program co do znaku ten sam.
- **Trzecia klatka w locie** (`renderer/third-frame.ts`): zostaje, gdy na 60 klatek najwyżej 12 trafia z procesora na pełną kolejkę albo gdy klatka jest o jedną dziesiątą krótsza niż z dwiema; inaczej schodzi na 900 klatek i wraca na próbę 60 klatek (na Rynku z `?look=full` ok. 3 s co ok. 43 s, z drążkiem wolniejszym w tym czasie o ok. 45 ms). Przy dwóch klatkach karta wolna i karta, która późno zgłasza koniec, wyglądają tak samo, więc rozstrzyga próba, a nie sam czas procesora. Gdy karta jest prawie równa procesorowi (na atrapie 31–38 ms na klatkę przy 60 Hz, od ok. 26 ms przy 90 i 120 Hz), trzecia zostaje cały czas albo jego część i opóźnia sterowanie o ok. 5–35 ms. `?koszt=` trzyma trzy zawsze, żeby okna dały się porównać z poprzednimi pomiarami.
- **Następny pomiar: `?koszt=moc`** (Rynek, jedno uruchomienie, od 1.01 z oknem samej mgły neonów, 13 okien, ok. 5 min): kreska, okna, mokra ulica, mrok i światło neonów, każde między oknami z tą częścią, z tempem pętli i ostrzeżeniem, gdy telefon zwolni ponad 10 %. Mrok i neony liczone bez mokrej ulicy, bo ona ich potrzebuje.
- **Mokra ulica** (`wet-mirror-pass.ts`) to 3,5–8,2 odczytu na piksel obrazu, czyli kilka razy mniej niż kreska. Do zdjęcia są tylko światło siatki tam, gdzie promień trafił w obraz (6 → 1–2 odczytów), i głębokość poza ulicą: razem 0,3–0,5 odczytu na piksel. Nie weszło, bo z tego samego powodu co wyżej ruszało 768–1687 pikseli odbicia.

**Ósmy pomiar (`?koszt=moc`, części pełnej mocy, ten sam telefon, Rynek, 1.01).** `high`, 1833 × 616, Chrome 159, 62 Hz, bez tłumu, bez `elewacje`, wersja gry z 1.01 (po #2252 albo #2255). 379 wywołań, 5,25 mln trójkątów, procesor 30–35 ms. Pętla wzorcowa 1,58–1,64 (ciepły telefon jak 29.12); tylko pierwsze okno 6,68, zmierzone zaraz po wczytaniu. Cztery bazy 46,5 / 49,6 / 48,0 / 50,5, średnio 48,7, p95 104–108, rozrzut 4,0, szum 2,3.

| Część | Koszt klatki | Pewność |
|---|---|---|
| światło neonów (ściany, ulica, mgła) | 8,2 ms (39,9 bez niego i bez mokrej ulicy) | wyraźnie ponad szum |
| kreska z buforem geometrii | 3,3 ms (29.12: 12,2) | nieco ponad szum |
| mrok | 1,5 | w szumie |
| okna | 0,9 | w szumie |
| mokra ulica | 0,1 (-2,9 / 1,0 / 2,2) | w szumie |

- **Nowy wygląd dalej nie mieści się w 33 ms:** 48,7 ms to ok. 20,5 kl./s, 2,3 ms więcej niż 29.12 (w granicach rozrzutu baz).
- **Odchudzenie kreski (#2198, #2202) widać w jej koszcie, ale nie w całej klatce.** Okno bez kreski urosło z 34,7 do 44,7 ms, więc ok. 10 ms przybyło gdzie indziej. Przyczyna nieustalona; między pomiarami weszły m.in. okna F1, szyldy, flora z wiatrem, pełny ruch postaci i graffiti.
- **Następny krok: światło neonów z tym samym obrazem.** Mgła neonów (`neonHaze`) czyta siatkę 3D w pętli w każdym rysowanym fragmencie, także w tych, które potem coś zasłania. Zwykła gra jest osobno od części `elewacje`, której ten pomiar nie obejmuje.
- Suma zmierzonych części (ok. 14 ms) nie wystarczy do 33 ms bez mniejszej liczby pikseli (29.12: połowa pikseli -14,4 ms); ta decyzja należy do użytkownika, po zdjęciach.
- Strona wczytuje się w tym pomiarze osiem razy, bo części są wkompilowane w shadery. Ekran tego nie zapowiada.

**Lżejsza mgła neonów (1.01, po ósmym pomiarze: światło neonów 8,2 ms z 48,7; zysk na telefonie niezmierzony).** Mgła była największą częścią: pętla z ośmioma krokami (`low`: trzema) w każdym rysowanym fragmencie, także zasłoniętym potem.
- **Mgła raz na obraz** (`npr/mist-tiles.ts`, `mist-tiles-pass.ts`): kafle 96 × 32 miejsc na 32 odległości (10–96 m) w jednej płaskiej teksturze, liczone przed sceną; fragment robi z nich 2 odczyty. Wzorzec: froxel (Wronski, SIGGRAPH 2014). Same kafle to najwyżej 0,7 odczytu siatki na piksel obrazu 1833 × 616 na `high` i 0,26 na `low`, raz na klatkę, niewliczone niżej.
- **Bliżej niż 10 m mgły nie widać**, więc fragment nic tam nie liczy. W dzień mgła, ściana i ulica niczego nie czytają, a poza znanym światłem ściana i ulica nie liczą stopni.
- **Odczyty na piksel obrazu z nadmiarem rysowania** (noc, sucho, bez tłumu i ruchu, 1833 × 616; siatka 3D przed → kafle 2D po): `high`: Rynek 5,0 → 2,5, Krakowskie 2,9 → 2,4, zdobienia 5,3 → 3,5, megabudynek 4,5 → 2,6. `low`: 2,1 → 2,8, 1,2 → 2,6, 1,8 → 3,3, 1,5 → 2,4, czyli odczytów jest tam więcej, ale z tekstury płaskiej zamiast przestrzennej. Działań na fragment ubywa w obu (test na procesorze, 12–90 m): `high` 231–876 → 46, `low` 57–193 → 46. Ściany i ulica czytają światło po jednym razie na fragment, razem 1,3–2,1 na piksel, bez zmian. Nadmiar rysowania 3,9–6,3 fragmentu na piksel.
- **Obraz:** nieruchome piksele różne o co najmniej 4 z 255 wobec dawnej pętli w tej samej sesji: `high` 0,3–1,3%, `low` 0,03–0,26% (próg 2%), o co najmniej 8 najwyżej 0,15%. Zwykłe filtrowanie (anizotropowe) rozciągało odczyt na sąsiednie kafle i rysowało linie na krawędziach, stąd anizotropia 1 i `textureLod`. Sonda mokrej ulicy ma miejsce kamery, ale nie jej piksele, więc idzie dawną pętlą.
- **Kontrola (#2265 scalony 1.01):** w deszczu z `elewacje` 1,4% przy 1833 × 616; przy obrocie i marszu obraz zmienia się z klatki na klatkę tak samo jak z dawną pętlą. W mniejszych oknach różnica rośnie (960 × 540: 1,6%, 480 × 270: 2,0%), okiem niewidoczna.
- **Zapis siatki przez procesor:** tylko gdy są bloki do zapisania, najwyżej 3 ms na klatkę (`NEON_SLICE`). Jeden rząd 16 bloków przychodzi co 16 m drogi; w próbie na maszynie deweloperskiej trwa 20–100 ms na `low` i 83–579 ms na `high` (4–30 świateł na blok), czyli rozkłada się na kilka do stu kilkudziesięciu klatek. Następny kandydat, nieruszony.
- **Skąd 10 ms poza kreską (okno „bez kreski” 34,7 → 44,7 ms od 29.12):** nie z rysowania sceny. b66f8247f wobec 69091fe10 (`high`, te same kadry): Rynek ma tyle samo odczytów (36,3 na piksel), nadmiaru rysowania (4,5) i wywołań (173), a trójkątów o 2% mniej; w pozostałych kadrach odczytów jest więcej o 0,5–3%, a trójkątów najwyżej o 14% (megabudynek, 5,19 → 5,91 mln). Okna F1, szyldy, flora i graffiti tego więc nie tłumaczą. Zostają rzeczy, których ten pomiar nie liczy: działania w shaderach, procesor (pełny ruch szkieletu, wiatr) i ciepło telefonu; podziału nie ma.
- **Obie te wersje czytały siatkę mgły 14,1–18,6 raza na piksel** (Rynek 15,3). Do ok. 5 zeszło to dopiero w #2256 (1.01), gdzie pętla przestała czytać bliskie miejsca.

**K2, mniej pikseli z wyostrzaniem (2.01): przełącznik `?piksele=1|0.85|0.7[,skala|,zwykle]`, domyślnie wyłączony.** O tym, czy i kiedy 0,85 wejdzie do gry, decyduje użytkownik po pomiarze na telefonie: `?koszt=moc&piksele=0.85` (wynik podaje udział i sposób przy ekranie).
- **Jak działa** (`npr/fewer-pixels.ts`, `renderer/canvas-size.ts`): scena i wszystkie przebiegi liczą mały obraz (udział dotyczy liczby pikseli, nie boków), a płótno ma dzisiejszy rozmiar. Ostatni przebieg powiększa obraz wzdłuż krawędzi (EASU z AMD FSR 1, MIT, nota w pliku i w „Autorach”) i wyostrza go własnym wzorem w tych samych odczytach: 12 na piksel płótna, 4 tam, gdzie nie ma krawędzi. Piksel wychodzi poza sąsiadów najwyżej o 25% ich kontrastu w ciemne i 8% w jasne, żeby tusz nie miał jasnych obwódek. `zwykle` zostaje do porównania: powiększa przeglądarka, jak przy suwaku.
- **Przebiegi na klatkę** (kamera gry bez kreski i mokrej ulicy, test): `low` i `medium` 8 → 8, `high` 13 → 12, bo ostatni przebieg przejmuje ziarno i wyostrzanie. Bez parametru przebiegi, programy i rozmiar płótna są dzisiejsze.
- **Oceny zdjęć przy 0,85 `skala`:** kreska 8, napisy 7, kable i drobne rzeczy 8, twarz 7, brak obwódek 9. Przy 0,7 giną drobne napisy i oczy. Udział 0,6 i wyostrzanie małego obrazu bez powiększania (`ostro`) odpadły i nie ma ich w kodzie.
- **Czego nie wiadomo:** ile milisekund to daje na telefonie i czy przy 0,85 coś migocze w dłuższym ruchu.

- **E3g, E3h:** raport z telefonu użytkownika wklejony do tego ADR-u; progi: tabela wyżej.
  Co ile kosztuje na telefonie, mierzą adresy deweloperskie `?koszt=miasto` (sześć części, każda między dwiema bazami, 13 okien, 5 min 51 s; czas procesora rozbity na części i tempo telefonu przed każdym oknem), `?koszt=karta` (co trzyma klatkę: ekran, karta, oboje czy `GpuPacer`, ile kosztuje bufor geometrii, a ile przebiegi kreski, i ile meble spoza kadru; 17 okien, 4 min 41 s, odpowiedzi na górze ekranu; `,ulica` stoi na Krakowskim zamiast na Rynku), `?koszt=wyglad` (wyglądy ADR-0143) i `?koszt=panel[,bez-cienia,…]` (ręcznie, z listą klatek ponad 100 ms): `packages/app/src/city-cost*.ts` (reguła odpowiedzi: `city-cost-verdict.ts`), `packages/app/src/frame-gate.ts`, `packages/engine/src/renderer/trial/city-cost.ts`, `packages/engine/src/perf/{frame-cost,frame-work}.ts`. Zwykła gra nie ma żadnego z tych liczników.
- **E3d:** pętla przy limicie 30 rysuje co drugą klatkę ekranu 60 Hz, a symulacja robi dalej 60 kroków na sekundę (test na atrapie zegara, tolerancja 1 krok na 10 s).
- **E3e:** wstrzyknięte 60 ms przez 10 s obniża jakość o jeden stopień, przez 9 s nie obniża, a pojedyncza klatka 500 ms nic nie robi.
- **E3f:** instalacja drugiego APK na pierwszym zachowuje zapis.

### 5. Przypadki brzegowe
- Aplikacja w tle w trakcie pomiaru: scena powtarza się od początku, raport to zaznacza.
- Pomiar nie rusza zapisów gracza: gra na własnej symulacji i nie zapisuje automatycznie.
- Ekran 120 Hz: limit liczy czas, nie numer klatki.
- Zmiana jakości wymaga dziś przeładowania strony (`needsReload` w `settings.ts`). E3e zmienia w trakcie gry tylko to, co działa od razu (rozdzielczość, cień, bloom), a resztę proponuje graczowi.

### 6. Zapis i złoty hash
Bez zmian. Ustawienia leżą poza zapisem gry.

### 7. Czego nie wiadomo
- Nagrzewanie przez 10 minut, pamięć procesu, `low`, czas startu, klinika, Alchemia i jazda: E3g. Czas klatki na Rynku i Krakowskim jest znany (§4).
- Czy zejść z progu +40% dla scen: E3c, na liczbach.
- Klucz podpisu: tworzy i wgrywa go użytkownik (4 sekrety z README). Bez niego E3f stoi; pomiary idą w Chrome.
