# Projekt: cały tłum z generatora postaci (22.12)

Etap projektu. Kod gry, rejestr i złoty hash bez zmian. Nic tu nie było uruchamiane w przeglądarce, w Blenderze ani na telefonie.

Oznaczenia: **[K]** fakt z kodu lub pliku, **[P]** policzone moim skryptem z kodu gry, **[S]** szacunek, **[Prop]** propozycja. Skróty ścieżek: `eng/` = `packages/engine/src/renderer/`, `sim/` = `packages/sim/src/`, `bab/` = `packages/engine/node_modules/@babylonjs/core/`. Skrypty i wyniki: `gen22/katalog/pomiar/` (`tlum_liczba`, `figury_stojace`, `koszt_cpu`, `powtorki`).

## 1. Najkrócej

1. **[Prop] Rekomendacja: jedna wspólna siatka tłumu i jedna wspólna tekstura kości.** Każda osoba jest składana raz, gdy się pojawia, z części generatora (głowa, włosy, ciało, ubranie, modyfikacje) i wpisana do wspólnego bufora. Potem procesor liczy tylko jej kości, a skórę wygina karta graficzna. To rozwinięcie dzisiejszego `CrowdViews`: zmienia się zawartość bufora, zostaje zasada „cały tłum w kilku wywołaniach”.
2. Ta droga działa na niezmienionym Babylonie 9.32 we wszystkich naszych przebiegach. Instancje z animacją w teksturze wymagają przeróbki przebiegu G-bufora i nie umieją mieszać ruchów.
3. Koszt **[S]**: z 3 do około 10 wywołań na klatkę (high), z ok. 18 tys. do ok. 80 tys. trójkątów tłumu w kadrze na przebieg, w najgorszym miejscu z figurami stojącymi do ok. 285 tys.
4. **Największa niespodzianka [P]:** oprócz 288 mieszkańców chodzących po mapie jest 453 nieruchomych ludzi, też uproszczonych, i to oni są najgęściej: do 29 osób w 20 m na jednym piętrze, gdy mieszkańców jest tam najwyżej 13. Bez nich większość ludzi na mapie (453 z 741) zostałaby uproszczona.
5. O wykonalności rozstrzyga jedna mała próba na telefonie użytkownika (rozdział 9). Można ją zrobić, zanim powstanie biblioteka części.

## 2. Co się nie zgadza między briefem a kodem

| Temat | Brief | Kod |
|---|---|---|
| Mieszkańcy na kafel | 12 / 8 / 4 | 32 / 18 / 6 (`sim/content/crowd.ts:30`), razy udział kafla 0,4–1 i pora dnia (`sim/world/crowd.ts:48-53`) |
| Zasięg rysowania | 60 m | 90 / 70 / 40 m (`eng/babylon-renderer.ts:99-100`); 60 m dotyczy pełnych postaci (`eng/character-lod.ts:6`) |
| Telefon | low, 4 osoby | domyślnie **high** (`packages/app/src/settings.ts:28-38`), rozdzielczość renderu 0,7 (`settings.ts:90,97`); cel 30 kl./s, ADR-0079 |
| Kto jest uproszczony | tłum | tłum, nieruchome figury, zastępcy sprzedawców (niżej) |

„Ok. 40 naraz” się zgadza, ale na high i dziś dotyczy też telefonu. Projekt liczy więc telefon z profilem high, a low jako zapas. Pomiaru gry na telefonie jeszcze nie było.

**Ilu ich jest [P]** (prawdziwe funkcje `crowdCount`, `residentOf`; godz. 20:00, trzy ziarna, chwila zerowa zegara; najwyższa wartość z siatki punktów co 3 m):

| Profil | na mapie | w zasięgu | w kadrze 80° | do 8 m | do 20 m | do 45 m |
|---|---|---|---|---|---|---|
| high | 288 | 46 | 26 | 6 | 13 | 26 |
| medium | 172 | 22 | 12 | 5 | 9 | 17 |
| low | 61 | 5 | 4 | 3 | 4 | 5 |

Liczby nie uwzględniają ścian ani drugiej chwili zegara, więc to przybliżenie, a nie gwarantowany górny kres.

**Trzy grupy uproszczonych ludzi:**
- **Tłum** (rozdział 3).
- **Nieruchome figury [K][P]:** 453 sztuki (siedzi 152, ręce na biodrach 124, stoi 73, na wysokim siedzisku 53, pali 51), pieczone w siatkę bloku z `crowd-props.glb` (`eng/mapcity/figure-models.ts`, `prop-block.ts:139`). 24 modele po 1060–1732 trójkątów i wersje `lite` po ok. 260. Najwięcej na jednym piętrze: 12 do 8 m, 29 do 20 m, 54 do 45 m, 82 do 90 m.
- **Zastępcy [K]:** 44 sprzedawców Alchemii ma pełny model bliżej niż 6 m, a figurę tłumu dalej niż 8 m (`sim/presentation/stand-in.ts:16-17`). To dwie różne osoby, czyli wprost zakazana podmiana.

Przechodnie, kierowcy i pasażerowie metra to pełne pliki VRoid, nie figury z brył, ale też nie z generatora.

## 3. Dzisiejszy koszt

**Tłum [K][P]:**
- 11 sztywnych brył, 344–512 trójkątów i 522–834 wierzchołków na osobę.
- Kości: 0. Procesor przelicza co klatkę każdy wierzchołek i wysyła pozycje z normalnymi (`eng/crowd-views.ts:153-174`, `147-148`). Przy 46 osobach ok. 0,6 MB na klatkę.
- Jedna siatka. Wywołania na high i medium: 3 (kolor, kontur `crowd-views.ts:224`, G-bufor rysunku linii), na low: 2 (bez G-bufora, `npr/quality.ts:52-55`).
- Cień: nie rzuca. Odbicia: brak, mokry asfalt odbija świecące rzeczy z osobnej listy (`eng/wet-probe.ts`).
- Trójkąty: ok. 18 tys. na przebieg w najgęstszym miejscu. Tekstur nie ma, bufory ok. 1,3 MB.

**Pełna postać VRoid, dla porównania [K]:** 14,8–39,5 tys. trójkątów, 67–159 kości, 10–15 wywołań na przebieg po scaleniu (ADR-0076), do tego cień każdej siatki (`eng/character-models.ts:310`), włosy i mimika co klatkę (`:222-232`). Tekstury 38,7–47 MiB na plik, cała obsada 299 MiB, w wersji 512 px 90 MiB.

Czterdziestu takich ludzi to 1200–1800 wywołań. Dla porównania budżet całej sceny Krakowskiego to 541, a sceny telefonu na low 239 (`tools/perf-budgets.json`). Wprost się nie da.

## 4. Cztery drogi

Liczby dla 46 osób na high, przebiegi: kolor, kontur, G-bufor, cień.

| | A. Instancje, animacja w teksturze | B. Scalanie i wyginanie na procesorze | C. Osobne szkielety, lżejsze dalej | **D. Wspólna siatka i tekstura kości** |
|---|---|---|---|---|
| Wywołania **[S]** | moduły × wersje × przebiegi, 100 i więcej | 3–10 | po scaleniu do 1 materiału 46 × 2–4 = ok. 90–180; przy 5 materiałach 460 i więcej | ok. 10 |
| Praca procesora na klatkę **[P]**, node, maszyna z obciążeniem 12 | prawie zero | 4,1 ms przy 1500 wierzch. na osobę, 12,4 ms przy 4000 | kości jak D, plus obsługa setek siatek | 0,26 ms (24 kości), 1,0 ms przy 128 osobach |
| Wysyłka na klatkę | kilka liczb na osobę | 1,7–4,4 MB | osobna tekstura kości na osobę | 71 KB, przy 128 osobach 197 KB |
| Mieszanie ruchów, kulenie, parasol, upadek | nie | tak | tak | tak |
| Każdy inny | tylko przez rozbicie na moduły | tak | tak | tak |
| Przebiegi w Babylonie 9.32 | G-bufor nie działa | wszystkie | wszystkie | wszystkie |

Czasy procesora to mediany z uproszczonego skryptu: pokazują stosunek dróg, nie czas w grze. Nie ma w nich próbkowania klipów, które w D i C dojdzie. Na telefonie będzie wolniej.

**Co sprawdziłem w Babylonie:**
- **A:** `BakedVertexAnimation` wybiera klatkę przez `floor`, bez przejścia między klatkami i między ruchami. `ShaderMaterial` i `OutlineRenderer` ją obsługują (`shaderMaterial.pure.js:629-647`, `outlineRenderer.pure.js:129-134`), ale `geometryBufferRenderer.pure.js` w ogóle jej nie ustawia, więc rysunek linii widziałby tłum w pozie spoczynkowej. Nasz cień i `toon-shader.ts` też jej nie mają.
- **D:** kości siedzą w teksturze liczb zmiennoprzecinkowych czytanej przez `texelFetch`, z zawijaniem na wiersze (`bab/Shaders/ShadersInclude/bonesDeclaration.js`, `bab/Bones/skeleton.js:446-460`). Numer kości to zwykły atrybut wierzchołka, więc „osoba 17, kość 5” zapisuje się jako 17 × 24 + 5. Limit długości tablicy uniformów nie ma znaczenia. 128 osób × 24 kości to 12,3 tys. tekseli, czyli 4 wiersze przy szerokości 4096.
- **Telefon, WebGL2:** tekstura float do odczytu w shaderze wierzchołków jest w standardzie, filtrowanie float nie, ale nie jest potrzebne. Tą samą drogą idą już dziś postacie VRoid.
- **Jedno ryzyko D:** zwykły `Skeleton` trzyma obiekt `Bone` na kość. Przy 3 tysiącach byłoby to wolne, więc trzeba małej podklasy z własną tablicą macierzy (nadpisane `prepare`, `getTransformMatrices`, `_computeTextureSize`). `_computeTextureSize` jest wewnętrzne, więc przy zmianie wersji Babylona potrzebny jest test pilnujący.

**Dlaczego nie obraz osoby (impostor) najdalej:** z 60 m osoba ma ok. 32 piksele wysokości, z 90 m ok. 22. Wersja z 350–400 trójkątami kosztuje tam tyle co dzisiejsza figura. Obraz wymagałby pamięci na kierunki i klatki, własnego światła, mgły i linii, a dodałby miejsce na skok. Odrzucam.

**Co robią inni (źródła publiczne):**
- Cyberpunk 2077, dodatek Phantom Liberty, slajdy z GDC 2024: podział na złożonych i prostych NPC, instancje animacji dla dużego stojącego tłumu, brak aktualizacji animacji postaci zasłoniętych z wyjątkiem bliższych niż 5 m, 40 MB na strumień animacji. [Tremblay, Anatomy of a Frame](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Tremblay_Charles_Anatomy_of_a.pdf). O składaniu wyglądu slajdy nic nie mówią, więc tego tej grze nie przypisuję.
- Assassin's Creed Unity, GDC 2015: podmiana lekkich NPC na pełne tak, żeby gracz nie zauważył ([opis wykładu](https://www.gdcvault.com/play/1022141/Massive-Crowd-on-Assassin-s)). Według [relacji prasowej](https://game.watch.impress.co.jp/docs/news/20150307_691715.html): pełni do ok. 12 m i najwyżej 40, pośredni 12–40 m, dalej ok. 2000 trójkątów i 11 kości.
- Macierze kości w teksturze i postać z modułów, także z wersją według odległości: [GPU Gems 3, rozdz. 2](https://developer.nvidia.com/gpugems/GPUGems3/gpugems3_ch02.html).

Bierzemy z tego zasady: trzy progi, uśpienie zasłoniętych, wspólna pula. Droga D jest naszą odmianą dopasowaną do małego tłumu, w którym każdy jest inny.

## 5. Budowa osoby [Prop]

### Wersje odległości
Wybór według wysokości osoby w pikselach, nie metrów, żeby zoom broni nie odsłonił lekkiej wersji. Metry w tabeli dotyczą ekranu 1920 px bez zoomu.

| Wersja | Odległość | Trójkąty | Kości | Co ma |
|---|---|---|---|---|
| L0 | do ok. 8 m, najwyżej 8 osób | 9–12 tys. | ok. 60 | palce, powieki, szczęka, sprężyny, wszystkie detale |
| L1 | 8–20 m | ok. 4 tys. | 24 | twarz z rysunkiem, dłoń z ułożonymi palcami, modyfikacje jako bryły |
| L2 | 20–45 m | ok. 1,2 tys. | te same 24, 2 wpływy na wierzchołek | sylwetka, fryzura, strój, proteza jako bryła |
| L3 | 45–90 m | 350–400 | te same 24, część nieużywana | sylwetka i kolory, proteza jako kolor i obrys |

- 24 kości: 19 ciała (miednica, 2 kręgosłupa, szyja, głowa oraz po 7 na stronę) i 5 na dodatki (przód i tył spódnicy lub płaszcza, włosy, torba lub kaptur, przedmiot w dłoni).
- Generator wypieka wszystkie wersje z L0. Kryterium odbioru: kontur odchyla się najwyżej o pół piksela na progu, czyli 3,5 mm przy 8 m, 9 mm przy 20 m, 20 mm przy 45 m. Brzegi modułów są przy redukcji zablokowane, żeby każda głowa pasowała do każdej szyi.
- Duża modyfikacja jest częścią listy chronionej: narzędzie odmawia wypieku wersji, w której zniknęła. Drobna (do ok. 26 mm) może od 10 m przejść do tekstury.

### Siatki i przebiegi

| Siatka | Kto | Kolor | Kontur | G-bufor | Cień |
|---|---|---|---|---|---|
| bliska | L0, 8 stałych miejsc | tak | tak | tak | tak |
| średnia | L1 i L2 | tak | tak | tak | tak |
| daleka | L3 | tak | nie | tak | nie |

Razem 10 wywołań na high (dziś 3) i 7 na low (dziś 2). Kontur ma 18 mm (`npr/outline.ts:4`), od 45 m byłby węższy niż pół piksela, więc jego brak daleko nie powinien być widoczny. Cień jest nowością: dziś tłum go nie rzuca, a z prawdziwymi postaciami brak będzie rzucał się w oczy.

**Trójkąty [S]:** typowy najgorszy kadr z tłumem ok. 80 tys. na przebieg. Najgorsze miejsce razem z figurami, bez odrzucania osób za plecami: 8 × L0, 34 × L1, 38 × L2, 48 × L3 = ok. 285 tys. na przebieg i ok. 1,06 mln we wszystkich. To suma maksimów z różnych miejsc, więc zapas. Budżet całej sceny telefonu na low to 1,47 mln trójkątów (`tools/perf-budgets.json`).

**Pamięć [S]:** 48 B na wierzchołek. L1–L3 osoby to ok. 190 KB, 130 osób daje ok. 25 MB. Osiem miejsc L0 po 360 KB to 3 MB.

### Tekstury
- Jeden wspólny atlas, bez przezroczystości: włosy i rzęsy jako bryła albo rysunek, dzięki czemu kontur, G-bufor i cień nie potrzebują tekstury.
- Kolor stroju, skóry, włosów i lakieru protezy z palety w kolorze wierzchołka; atlas trzyma rysunek w odcieniach. Mnożenie jest w `toon-shader.ts`.
- Komputer: twarze 2048² i ubrania z modyfikacjami 2048², razem 42,7 MiB z mipmapami. Telefon: 2 × 1024², 10,7 MiB.
- Uwaga: na telefonie obsada nazwana (90 MiB) i tłum dają 100,7 MiB przy limicie 100. Trzeba zmniejszyć atlas albo wycofywać pliki VRoid w miarę postępu generatora.
- Cieniowanie arkuszowe (ADR-0142) bierze dla tłumu ton z koloru wierzchołka. Kod materiału w atlasie musi przyjść w tym samym etapie, żeby skóra, tkanina i metal nie wyglądały tak samo.

### Składanie w pliku czy w grze
**W grze, z biblioteki wypieczonej w pliku.** Gotowe osoby w pliku oznaczałyby setki kompletów wersji i brak nowych twarzy. Przebieg:
1. `look` mieszkańca (już istnieje, stały dla ziarna i miejsca) zasila osobny strumień losowy i daje receptę: ciało, głowa, włosy, zestaw, poziom zamożności, modyfikacje, kolory.
2. Moduły są kopiowane do bufora: proporcje twarzy i ciała mieszane raz, przy składaniu; numery kości przesunięte o numer osoby; region ciała zakryty ubraniem albo zastąpiony protezą nie trafia do bufora.
3. Kolejka z limitem 2 ms na klatkę. Kafel wprowadza dziś całą swoją grupę naraz, więc recepty sąsiednich kafli trzeba składać z wyprzedzeniem; najpierw L2 i L3, potem L1, a L0 od ok. 14 m.

**Osoby nazwane i rozmówcy** idą dalej drogą pełnych postaci (`CharacterModels`). Potrącony mieszkaniec staje się dziś innym człowiekiem: `promote` zamienia widok na `npc civilian`, ale przenosi `look` i parasol (`sim/world/vehicle/strike.ts:158-170`). Ten sam numer wystarczy, żeby silnik złożył tę samą osobę w pełnej wersji, bez zmiany symulacji.

## 6. Ilu różnych ludzi

Propozycja pierwszej biblioteki: 24 głowy (12 kobiet, 12 mężczyzn, różny wiek), 24 fryzury i nakrycia, 4 ciała z ciągłym mieszaniem wzrostu i tuszy, 16 gór, 10 dołów, 8 par butów, 12 palet, katalog modyfikacji w 4 poziomach.

Na jedną osobę pasuje tylko część: przyjmuję 6 fryzur, 8 gór, 5 dołów.

| Co widać takie samo | Wariantów | Par w kadrze (26 osób) | Szansa choć jednej |
|---|---|---|---|
| ta sama głowa | 24 | 13,5 | 100 % |
| głowa i fryzura | 144 | 2,3 | 90 % |
| oraz strój | 5760 | 0,06 | 5,5 % |
| oraz paleta | 69 120 | 0,005 | 0,5 % |

Wniosek: osób jest dość, ale twarz się powtórzy. **[Prop]** Trzy zabezpieczenia:
- **Mieszanie głów:** droga B z ADR-0132 daje wszystkim głowom te same wierzchołki. Każda osoba to mieszanka dwóch głów i 6–8 parametrów w bezpiecznych granicach. To najtańszy mnożnik.
- **Reguła sąsiedztwa:** ta sama głowa, góra ani duża modyfikacja nie pojawia się dwa razy w promieniu 25 m. Rozstrzyga kolejność miejsc w kaflu, z pierwszeństwem miejsca o niższym numerze, więc wynik jest powtarzalny. Granice kafli sprawdza się tą samą funkcją dla sąsiadów.
- **Osoby bogatsze w detal bliżej trasy:** tylko przez wybór strony chodnika przy składaniu recepty, nigdy przez podmianę widocznej osoby.

Udziały zamożności na dzielnicę i zawartość katalogu opisują osobne projekty z tej serii. Tu ważne jest jedno: na 25 m zamożność niesie strój i postawa (1052–1225 pikseli różnicy wobec 67–102 dla protezy, ADR-0132), więc poziom musi wybierać też ubranie.

## 7. Czynności, sprężyny, dzieci, przejścia

**Czynności.** Osoba liczy stawy na procesorze, więc zostaje cały dzisiejszy zestaw i można go wzbogacić.

| Czynność | Skąd dziś [K] | Po zmianie [Prop] |
|---|---|---|
| Chód | `gaitJoints`, faza z prędkości (`eng/crowd-pose.ts`) | ten sam wzór daleko, klipy nóg blisko (21 w `clips/leg-clips`); przesunięcie i drobna różnica rytmu z `look` |
| Kulenie | `COWER`, przejście 4/s | bez zmian |
| Parasol | stały kąt lewej ręki | parasol jako moduł na kości dłoni; ręka z protezą musi go utrzymać |
| Siedzenie, opieranie, rozmowa, praca | `activity-poses.ts`, zmiana 0,3 s; lista w `packages/core/src/world/wave2.ts:80-107` | te same kąty na 24 kości; w L0 klipy pełnych postaci (`clips/body-clips.generated`) |
| Telefon, papieros, jedzenie | tłum przyjmuje pozę, ale **nie trzyma przedmiotu** | przedmiot jako moduł w L0–L2 |
| Upadek po potrąceniu | przejście na pełną postać | ta sama osoba w pełnej wersji |

- Klipy mają zgięcie łokcia do 150° (rozmowa przez telefon) i 145° (palenie), a bezpieczny zakres protez zmierzono do 90°. Proteza musi mieć własny bezpieczny zakres klipów albo ułożenie osłon.
- Tempo liczenia pozy: L0 i L1 w każdej klatce, L2 co drugą, L3 co czwartą z przesunięciem między osobami. Osoby za ścianą i nieruchome figury bez przeliczania, bliższe niż 5 m zawsze.

**Sprężyny i ruch tkanek.** Włosy, poły i paski tylko w L0, z wygaszeniem przed progiem 8 m, żeby L1 zaczynało z tej samej pozy. Ruch tkanek z E3d tylko u dorosłych i tylko w L0. Najpierw próba bez niego.

**Mimika.** Morfy Babylona działają na całą siatkę, więc we wspólnej siatce nie zadziałają na jedną osobę. Mrugnięcie i ruch ust daje się w L0 kośćmi powiek i szczęki. Pełną mimikę mają rozmówcy, bo to pełne postacie.

**Dzieci.** W tłumie dzieci nie ma: wzrost figur to 1,52–1,88 m. Dziś są tylko postacie dziecięce z puli `child`, czyli dorosły model VRoid zmniejszony do 0,74–0,75 (`packages/app/public/models/manifest.json:49`).
- Generator potrzebuje własnych ciał: ok. 7 i ok. 12 lat, z większą głową i krótszymi nogami, osobną listą ubrań, bez wszczepów, bez kości i sprężyn tkanek. Zakaz sprawdza narzędzie, nie autor recepty.
- Najpierw nimi zastąpić istniejące postacie dziecięce. Dzieci w losowym tłumie to nowa treść w grze, w której można strzelać i potrącać ludzi, więc decyduje użytkownik. Moja rada: nie dodawać ich w tym zadaniu.

**Przejście między wersjami.**
- Wszystkie wersje używają tych samych 24 kości i tej samej fazy kroku, więc zmienia się tylko lista trójkątów osoby.
- Zmiana od razu, gdy różnica jest poniżej pół piksela. Zapas 15 % między progiem w jedną i w drugą stronę, nie więcej niż 2 zmiany na klatkę, w pierwszej kolejności osoby poza kadrem.
- Przenikanie kratką (jest w `npr/body-dither.ts`) dopiero, gdy film pokaże skok, bo wymaga zmiany shadera i rysuje osobę podwójnie.
- Limit 8 osób L0: gdy bliżej jest dziewiąta, najbliżej środka kadru wygrywa. Dla samego tłumu wystarcza (najwięcej 6 do 8 m), razem z figurami nie zawsze.

## 8. Etapy

| Etap | Zakres | Odbiór |
|---|---|---|
| T0 | Próba z rozdziału 9, za parametrem startu | liczby z telefonu |
| T1 | Biblioteka pilotowa: 4 głowy, 2 ciała, 6 fryzur, 6 zestawów, 2 protezy, wersje L0–L3, atlas | połączenia bez szpar, pół piksela na progach, zakazy narzędzia |
| T2 | Nowy tłum w grze za parametrem: recepta, kolejka, trzy siatki, wszystkie czynności | te same wywołania przy 6 i 46 osobach; złoty hash bez zmian |
| T3 | Pełna biblioteka, modyfikacje i zamożność, reguła sąsiedztwa | brak pary tej samej głowy w 25 m na 50 ziarnach |
| T4 | Cień, rzadsze liczenie, usypianie zasłoniętych, pomiar na telefonie | limity z tabeli niżej |
| T5 | Film z przejścia ulicą, ocena na ślepo, zgoda użytkownika, włączenie. Usunięcie figur z brył | nikt nie wskazuje zmiany wersji ani dwóch takich samych osób |
| T6 | Zastępcy sprzedawców i 453 nieruchome figury z tej samej biblioteki | brak podmiany osoby przy 6–8 m |
| T7 | Przechodnie, kierowcy, metro; postacie dziecięce | obsada tła bez plików VRoid |

T2 i T6 zmieniają wygląd NPR (nowe migawki) i budżety wywołań (o 5–7 więcej), więc wymagają ADR-u. Warto rozpisać to jako osobny ADR obok 0132, bo dotyczy silnika, a nie generatora. Zapis gry się nie zmienia: tłum nie jest zapisywany, a wygląd liczy tylko warstwa widoku.

**Limity do zmierzenia [Prop]** (oba końce, żeby zauważyć też zbyt ostrożne ustawienia):

| Miara | Dobrze | Do poprawy | Źle |
|---|---|---|---|
| Telefon, high, 46 osób: mediana / p95 klatki | do 33 / 50 ms | do 40 / 60 | powyżej |
| Przyrost klatki wobec dzisiejszego tłumu, telefon | do 3 ms | 3–6 ms | powyżej 6 ms |
| Procesor na cały tłum: komputer / telefon | do 1 / 3 ms | do 2 / 5 ms | powyżej |
| Najdłuższa klatka przy wejściu nowego kafla, telefon | do 50 ms | do 80 ms | powyżej |
| Wywołania tłumu, high | do 10 | 11–16 | powyżej 16 |
| Pamięć buforów i atlasu, telefon | do 40 MiB | do 60 MiB | powyżej |

Jeśli przyrost jest poniżej 1 ms, podnosimy L1 i L2 zamiast zostawiać zapas.

## 9. Najmniejsza próba, która rozstrzyga

**Pytanie:** czy telefon użytkownika narysuje 46 i 128 różnych osób w tej drodze w 30 kl./s, z liniami, konturem i cieniem.

**Co zbudować**, za parametrem `?tlum=proba`, bez zmiany dla gracza:
1. Podklasa szkieletu z jedną tablicą macierzy i trzy siatki z rozdziału 5.
2. Osoby zastępcze z istniejących plików `base-female.vrm` i `ganger.vrm`, zredukowane do 10, 4, 1,2 i 0,4 tys. trójkątów. Każda kopiowana do bufora osobno, z innym wzrostem i kolorem, żeby koszt był jak dla różnych ludzi. Biblioteka części nie jest potrzebna.
3. Chód, siedzenie i kulenie z dzisiejszych funkcji.
4. Napis na ekranie: mediana i p95 klatki, czas procesora tłumu, wywołania, trójkąty.

**Pomiar:** pięć wariantów, każdy po 60 s w tym samym miejscu na Rynku: bez tłumu, dzisiejszy tłum, nowy 46, nowy 128, nowy 46 bez konturu i cienia. Potem 10 minut chodzenia z wariantem 46, żeby zobaczyć nagrzewanie. Po stronie użytkownika to ok. 15 minut z telefonem.

**Przed telefonem:** na komputerze sprawdzić obrazem, że linie, kontur i cień idą za pozą. Na przeglądarce bez karty graficznej czas klatki nic nie mówi, więc tam liczą się tylko wywołania i poprawność obrazu.

**Wynik:** 46 osób w kolumnie „dobrze” otwiera T1. 128 w „dobrze” lub „do poprawy” otwiera też T6 bez dodatkowych cięć.

## 10. Gdy próba wypadnie źle

Kroki po kolei, po każdym nowy pomiar. Najpierw to, czego nie widać:

1. **Za wolna karta:** osoby za plecami i za ścianą poza listą trójkątów; kontur tylko do 20 m; cień tylko z wersji L2; L1 do 2,5 tys., L0 najwyżej 4 osoby.
2. **Za wolny procesor:** rzadsze pozy od L1, 17 kości od L2, wspólne fazy kroku w 8 grupach z przesunięciem.
3. **Zacięcia przy składaniu:** mniejszy limit na klatkę, składanie w wątku roboczym, trzymanie ostatnich 64 osób.
4. **Nadal źle:** droga A tylko dla L2 i L3, z własną poprawką G-bufora, a D dla najbliższych 20 m.
5. **Dopiero wtedy pytanie do użytkownika**, z filmem i liczbami: mniej osób na telefonie, krótszy zasięg czy osobny profil „telefon”.

Bez zgody użytkownika nie wracamy do figur z brył i nie zmniejszamy liczby ludzi. Do rozstrzygnięcia dzisiejszy tłum zostaje w grze, bo nowy jest za parametrem.

**Co przepada:** w najgorszym przypadku kod trzech siatek i podklasy szkieletu z T0. Generator, moduły, wersje odległości i katalog modyfikacji służą dalej postaciom nazwanym, sprzedawcom, rozmówcom i drodze A.

## 11. Pytania do użytkownika

1. **Nieruchome figury i sprzedawcy:** czy decyzja „wszyscy z generatora” obejmuje 453 nieruchome figury i 44 sprzedawców? Zakładam, że tak, jako etap T6.
2. **Dzieci w tłumie ulicznym:** dodawać? Radzę nie w tym zadaniu.
3. **Cień tłumu:** zgoda na nowy cień pod mieszkańcami? Radzę tak, bo bez niego prawdziwe postacie będą wyglądały, jakby unosiły się nad chodnikiem.
4. **Telefon:** 15 minut na próbę T0. Bez tego pomiaru nie zaczynałbym T1.

## 12. Czego nie wiem

- Czasu klatki na telefonie: ani dzisiejszego, ani po zmianie. Wszystkie tabele kosztów to obliczenia.
- Czy głowa po redukcji do L1 utrzyma rysunek oczu. Tego nie rozstrzyga T0, dopiero T1.
- Ile trwa złożenie osoby; 2 ms na klatkę to limit, nie pomiar.
- Ilu z 46 osób zasłaniają budynki, więc zysku z usypiania nie podaję.
- Czy 24 głowy z mieszaniem wystarczą na oko. Tabela liczy identyczność, a podobieństwo oceni dopiero ślepa próba w T5.
